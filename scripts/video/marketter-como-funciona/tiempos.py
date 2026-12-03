#!/usr/bin/env python3.13
"""Voz, tiempos y subtítulos del video «Así funciona Marketter».

1. Toma la toma elegida de cada escena (hf/assets/audio/tomas/NN-x.mp3),
   le quita el silencio del principio y empareja el volumen:
   hf/assets/audio/voz-NN.wav. Desde la versión 2 no se corta ni se alarga
   nada: las pausas son las de la voz (eleven_v4 las hace solas).
2. Saca el tiempo de cada palabra del guion (los tiempos que da ElevenLabs,
   tomas/NN-x.palabras.json) y arma la línea de tiempo de las escenas. La
   escena 01 no tiene voz: es la presentación de Marketter.
3. Corta los subtítulos por frase y escribe:
   - hf/assets/js/datos.js  (escenas, palabras y subtítulos para el dibujo)
   - salida/marketter-como-funciona.vtt

    python3 tiempos.py
"""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent
AUD = AQUI / "hf" / "assets" / "audio"
TOMAS = AUD / "tomas"
SR = 44100
GUION = json.loads((AQUI / "voz-escenas.json").read_text())

# La toma de cada escena (voz-revisar.py: las dos dicen bien el texto; se
# queda la más pausada o la que suena más natural).
ELEGIDAS = {"02": "b", "03": "a", "04": "a", "05": "a", "06": "a", "07": "a",
            "08": "a", "09": "a", "09b": "a", "10": "a", "11": "a"}

# Segundos de imagen antes de que empiece la voz de cada escena (la escena
# entra, se acomoda y después habla) y de cola al final del video. La 01 no
# tiene voz: dura SIN_VOZ segundos.
ANTES = {"02": 0.5, "03": 0.7, "04": 0.6, "05": 1.3, "06": 1.6, "07": 0.9,
         "08": 0.9, "09": 0.8, "09b": 0.8, "10": 0.8, "11": 0.8}
SIN_VOZ = {"01": 2.6}
COLA = 5.0
VOZ_LUFS = -19.0


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return "".join(re.findall(r"[a-z0-9]+", s))


def leer(mp3):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def lufs(wav):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def escribir(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-i", "-", str(path)],
                   input=pcm, check=True)


def alinear(guion_palabras, whisper):
    """Tiempo de cada palabra del guion a partir de las palabras de Whisper."""
    a = [norm(w) for w in guion_palabras]
    b = [norm(w["text"]) for w in whisper]
    out = [None] * len(a)
    for op, a1, a2, b1, b2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(a2 - a1):
                w = whisper[b1 + k]
                out[a1 + k] = [w["start"], w["end"]]
        elif op == "replace":
            t0, t1 = whisper[b1]["start"], whisper[b2 - 1]["end"]
            n = a2 - a1
            pesos = [max(1, len(x)) for x in a[a1:a2]]
            tot, acc = sum(pesos), 0
            for k in range(n):
                s = t0 + (t1 - t0) * acc / tot
                acc += pesos[k]
                out[a1 + k] = [s, t0 + (t1 - t0) * acc / tot]
    # Las que quedaron sin tiempo (Whisper no las oyó): entre sus vecinas.
    for i, v in enumerate(out):
        if v is None:
            prev = next((out[j][1] for j in range(i - 1, -1, -1) if out[j]), 0.0)
            nxt = next((out[j][0] for j in range(i + 1, len(out)) if out[j]), prev + 0.3)
            out[i] = [prev, max(prev + 0.05, nxt)]
    return out


DEBILES = {"de", "la", "el", "y", "en", "un", "una", "que", "con", "a", "por", "del", "los", "las", "tu", "su",
           "al", "se", "lo", "no", "es", "si", "mas", "más", "o", "ni"}


def largo(ws):
    return len(" ".join(x[0] for x in ws))


def partir(frase, maximo):
    """Parte una frase en trozos parejos: ninguno pasa del máximo, ninguno
    queda con una palabra suelta y no se corta después de «de», «la», «y»…"""
    if largo(frase) <= maximo:
        return [frase]
    from itertools import combinations
    n = len(frase)
    mejor, mejor_p = None, 1e9
    for k in range(2, 6):
        for cortes in combinations(range(1, n), k - 1):
            trozos = [frase[a:b] for a, b in zip((0,) + cortes, cortes + (n,))]
            ls = [largo(t) for t in trozos]
            if max(ls) > maximo:
                continue
            p = max(ls) - min(ls) * 0.5
            for t in trozos[:-1]:
                ult = t[-1][0].lower().strip(",.:;")
                if ult in DEBILES:
                    p += 40
                if t[-1][0].endswith(","):
                    p -= 12
            if min(ls) < 14:
                p += 30
            if p < mejor_p:
                mejor, mejor_p = trozos, p
        if mejor:
            return mejor
    return [frase]


def subtitulos(palabras, maximo):
    """Un subtítulo por frase (punto, signo o dos puntos); la frase larga se
    parte en trozos parejos."""
    frases, actual = [], []
    for w in palabras:
        actual.append(w)
        if re.search(r"[.?!:]$", w[0]):
            frases.append(actual)
            actual = []
    if actual:
        frases.append(actual)
    cues = []
    for f in frases:
        for t in partir(f, maximo):
            cues.append({"t0": t[0][1], "t1": t[-1][2], "txt": " ".join(x[0] for x in t)})
    return cues


def vtt_t(t):
    h, r = divmod(t, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"


def main():
    escenas, t = [], 0.0
    for n in sorted(GUION):
        esc = GUION[n]
        if n in SIN_VOZ:
            escenas.append({"n": n, "titulo": esc["titulo"], "t0": round(t, 3), "voz": round(t, 3), "durVoz": 0,
                            "palabras": []})
            t += SIN_VOZ[n]
            print(f"{n} {esc['titulo'][:34]:34s} t0 {escenas[-1]['t0']:7.2f}  sin voz {SIN_VOZ[n]:5.2f}")
            continue
        mp3 = TOMAS / f"{n}-{ELEGIDAS[n]}.mp3"
        ws = json.loads(mp3.with_suffix(".palabras.json").read_text())
        x = leer(mp3)
        # Recorte del principio: hasta 60 ms antes de la primera palabra.
        ini = max(0.0, ws[0]["start"] - 0.06)
        x = x[int(ini * SR):]
        ws = [dict(w, start=max(0.0, w["start"] - ini), end=w["end"] - ini) for w in ws]
        # Final: 250 ms después de la última palabra, con caída suave.
        fin = min(len(x), int((ws[-1]["end"] + 0.25) * SR))
        x = x[:fin]
        x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
        tmp = AUD / f"voz-{n}.wav"
        escribir(tmp, x)
        gain = 10 ** ((VOZ_LUFS - lufs(tmp)) / 20)
        escribir(tmp, x * gain)
        dur = len(x) / SR
        guion = esc["sub"].split()
        tiempos = alinear(guion, ws)
        t_voz = t + ANTES[n]
        palabras = [[w, round(t_voz + s, 3), round(t_voz + e, 3)] for w, (s, e) in zip(guion, tiempos)]
        escenas.append({"n": n, "titulo": esc["titulo"], "t0": round(t, 3), "voz": round(t_voz, 3), "durVoz": round(dur, 3),
                        "palabras": palabras})
        t = t_voz + dur + 0.25
        print(f"{n} {esc['titulo'][:34]:34s} t0 {escenas[-1]['t0']:7.2f}  voz {t_voz:7.2f}  dura {dur:5.2f}")
    total = round(t + COLA, 2)
    for i, e in enumerate(escenas):
        e["t1"] = escenas[i + 1]["t0"] if i + 1 < len(escenas) else total
    print(f"TOTAL {total:.2f} s = {int(total // 60)}:{total % 60:05.2f}")

    todas = [p for e in escenas for p in e["palabras"]]
    cues_h = subtitulos(todas, 52)
    cues_v = subtitulos(todas, 40)
    # Un subtítulo se queda hasta que entra el siguiente si el hueco es corto.
    for cues in (cues_h, cues_v):
        for a, b in zip(cues, cues[1:]):
            a["t1"] = round(b["t0"] if b["t0"] - a["t1"] < 0.6 else a["t1"] + 0.3, 3)
        cues[-1]["t1"] = round(cues[-1]["t1"] + 0.6, 3)
    datos = {"total": total, "escenas": escenas, "subsH": cues_h, "subsV": cues_v}
    (AQUI / "hf" / "assets" / "js" / "datos.js").write_text("window.DATOS = " + json.dumps(datos, ensure_ascii=False) + ";\n")
    (AQUI / "salida").mkdir(exist_ok=True)
    lineas = ["WEBVTT", ""]
    for i, c in enumerate(cues_h, 1):
        lineas += [str(i), f"{vtt_t(c['t0'])} --> {vtt_t(c['t1'])}", c["txt"], ""]
    (AQUI / "salida" / "marketter-como-funciona.vtt").write_text("\n".join(lineas))
    print(f"{len(cues_h)} subtítulos (horizontal), {len(cues_v)} (vertical)")
    # El guion por escenas con sus tiempos (para la web y la Biblioteca).
    mmss = lambda x: f"{int(x // 60)}:{x % 60:04.1f}".replace(".", ",")
    g = ["# Así funciona Marketter · guion por escenas", "",
         "Voz «Junior v2» de ElevenLabs (eleven_v4, español, tono tranquilo), un clip por escena.",
         f"Duración total: {mmss(total)}. Los tiempos son los del video.", ""]
    for e in escenas:
        g += [f"## {e['n']} · {e['titulo']} ({mmss(e['t0'])} a {mmss(e['t1'])})", ""]
        if e["durVoz"]:
            g += [f"Voz desde {mmss(e['voz'])}: {GUION[e['n']]['sub']}", ""]
        else:
            g += ["Sin voz: el logo de Marketter y el título.", ""]
    (AQUI / "salida" / "marketter-como-funciona-guion.md").write_text("\n".join(g))


if __name__ == "__main__":
    main()
