#!/usr/bin/env python3
"""Subtítulos de «Behind the screen 3D»: tiempos de cada frase en el video.

Cada clip de voz va en su lugar (OFFSETS). Dentro del clip, cada frase
empieza cuando se dice su primera palabra (tiempos de Whisper, guardados en
hf/assets/audio/voz-palabras.json) y el corte se pega a la pausa real más
cercana (ffmpeg silencedetect) si está a menos de 0.3 s. Si un clip no tiene
palabras (o no cuadran con el texto), sus frases se reparten por sílabas.
Escribe hf/assets/js/subs.js.

    python3 subtitulos.py --transcribir   # cuando cambia la voz (Whisper, unos minutos)
    python3 subtitulos.py                 # solo vuelve a calcular los tiempos
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

AQUI = Path(__file__).parent
# Igual que en mezcla.py (5 dic: los clips se recortan menos y entran antes).
OFFSETS = [0.3, 5.40, 9.52, 14.86, 22.765, 34.81, 38.015, 44.985, 58.85, 64.04, 71.19, 78.05, 89.615]
# Frases de 2 a 5 palabras. *palabra* = resaltada.
FRASES = [
    ["Everyone knows", "*Latinos* work hard,", "and we always go", "for the *best result.*"],
    ["But few people talk", "about the *Latinos*", "who work in *tech.*"],
    ["My name is *Junior.*", "I'm from *Venezuela,*", "and I'm the director", "of *Judo Marketing.*"],
    ["*Why Judo?*", "In judo, the *biggest*", "fighter doesn't win.", "The one who turns", "the opponent's *momentum*", "to their advantage does."],
    ["Judo Marketing was born", "from that philosophy:", "we help *small* and", "*medium businesses*", "compete against *giants,*", "using *technology,*", "*artificial intelligence*", "and *strategy* as leverage."],
    ["We don't try to stop", "the big players *head-on.*"],
    ["We build *strategies*", "so your business has", "*less friction,*", "*more agility,* and can *scale*", "its online presence."],
    ["For just *$99,*", "I'll evaluate where", "your business is *today,*", "and where it *should be.*", "That's your *strategy.*", "And inside that strategy", "is our *monthly plan,*", "with or without", "a *paid ads* budget,", "to help your business *scale.*"],
    ["If you don't have", "anything yet,", "we build it *from scratch,*", "based on what *you need.*"],
    ["We can create a *strategy*", "to position your business", "where it *really belongs,*", "with a *clear plan*", "and an *honest budget.*"],
    ["Just tell me what", "your business *needs,*", "and I'll propose *simple,*", "*practical* solutions", "focused on *growth.*"],
    ["Our services run on", "a *monthly subscription,*", "so we *don't disappear*", "after we deliver", "the project.", "*Security, maintenance,*", "*updates* and *fixes*", "are *on us.*"],
    ["We want to *grow with you,*", "because your *prosperity*", "is *ours too.*"],
]


def silabas(texto):
    t = texto.lower().replace("$99", "ninety nine dollars").replace("*", "")
    n = 0
    for p in re.findall(r"[a-z']+", t):
        g = re.findall(r"[aeiouy]+", p)
        k = len(g) - (1 if p.endswith("e") and len(g) > 1 and not p.endswith("le") else 0)
        n += max(1, k)
    return n + (0.8 if re.search(r"[,.:?]$", texto.replace("*", "")) else 0)


def pausas(mp3):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp3), "-af", "silencedetect=noise=-38dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    e = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", out).groups()[2])
    return list(zip(s, e)), dur


PALABRAS = AQUI / "hf" / "assets" / "audio" / "voz-palabras.json"


def transcribir():
    """Tiempos de cada palabra de cada clip (Whisper small.en de HyperFrames)."""
    todo = {}
    with tempfile.TemporaryDirectory() as tmp:
        for i in range(len(FRASES)):
            mp3 = AQUI / "hf" / "assets" / "audio" / f"voz-{i + 1:02d}.mp3"
            subprocess.run(["npx", "--yes", "hyperframes@0.10.7", "transcribe", str(mp3), "-d", tmp, "-m", "small.en", "-e", "whisper", "--json"], capture_output=True, check=True)
            w = json.loads((Path(tmp) / "transcript.json").read_text())
            w = w.get("words", w) if isinstance(w, dict) else w
            todo[f"{i + 1:02d}"] = [[x.get("text", x.get("word", "")).strip(), round(x.get("start", 0), 3), round(x.get("end", 0), 3)] for x in w]
            print(f"{i + 1:02d}", " ".join(p[0] for p in todo[f"{i + 1:02d}"]))
    PALABRAS.write_text(json.dumps(todo, ensure_ascii=False, indent=0) + "\n")


def tokens(texto):
    return [t for t in re.split(r"[\s-]+", texto.replace("*", "")) if t]


def main():
    if "--transcribir" in sys.argv:
        transcribir()
    palabras = json.loads(PALABRAS.read_text()) if PALABRAS.exists() else {}
    subs = []
    for i, frases in enumerate(FRASES):
        mp3 = AQUI / "hf" / "assets" / "audio" / f"voz-{i + 1:02d}.mp3"
        gaps, dur = pausas(mp3)
        ini = gaps[0][1] if gaps and gaps[0][0] < 0.05 else 0.02
        fin = gaps[-1][0] if gaps and gaps[-1][1] > dur - 0.05 else dur - 0.05
        medios = [(a + b) / 2 for a, b in gaps if a > ini + 0.1 and b < fin - 0.1]
        # «head-on» puede venir en una palabra o en dos: se cuenta igual en los dos lados.
        ws = [[p, a, b] for w, a, b in palabras.get(f"{i + 1:02d}", []) for p in w.split("-") if p]
        cuenta = [len(tokens(f)) for f in frases]
        if ws and sum(cuenta) == len(ws):
            # Cada corte: justo antes de la primera palabra de la frase siguiente.
            cortes, k = [], 0
            fin_palabra, ini_palabra = [], []
            for n in cuenta[:-1]:
                k += n
                c = ws[k][1] - 0.04
                cerca = min(medios, key=lambda m: abs(m - c), default=None)
                if cerca is not None and abs(cerca - c) < 0.3:
                    c = cerca
                # Nunca antes de que termine la palabra anterior (ronda 5:
                # «Junior.» y «the project.» se iban 0.2 s antes de tiempo).
                c = min(max(c, ws[k - 1][2]), ws[k][1] - 0.02)
                cortes.append(c)
                fin_palabra.append(ws[k - 1][2])
                ini_palabra.append(ws[k][1])
        else:
            fin_palabra = ini_palabra = None
            if ws:
                print(f"aviso: el clip {i + 1} tiene {len(ws)} palabras y el texto {sum(cuenta)}; se reparte por sílabas")
            pesos = [silabas(f) for f in frases]
            total = sum(pesos)
            cortes, acc = [], 0
            for p in pesos[:-1]:
                acc += p
                c = ini + (fin - ini) * acc / total
                cerca = min(medios, key=lambda m: abs(m - c), default=None)
                if cerca is not None and abs(cerca - c) < 0.35:
                    c = cerca
                cortes.append(c)
        # El último bloque se queda hasta 0.2 s después de la última palabra:
        # silencedetect corta la cola suave de la voz (ronda 5: seis bloques se
        # apagaban 0.15–0.26 s antes de que terminara la palabra).
        if ws:
            fin = min(dur, max(fin, ws[-1][2]) + 0.2)
        bordes = [ini] + cortes + [fin]
        # Ninguno dura menos de 0.85 s (auditor v10: «The one who turns»,
        # «we help small» y «and can scale» duraban 0.62–0.69 s). Se toma hasta
        # 0.12 s de cada vecino, si al vecino le queda 1 s o más: entra un poco
        # antes de su palabra y el siguiente entra como mucho 0.1 s tarde.
        for j in range(len(frases)):
            falta = 0.85 - (bordes[j + 1] - bordes[j])
            if falta <= 0:
                continue
            # Nunca antes de que termine la última palabra del anterior
            # (auditor v11: «fighter doesn't win.» se iba 0.12 s antes de «win.»).
            if j > 0 and bordes[j] - bordes[j - 1] > 1.0:
                tope = bordes[j] - fin_palabra[j - 1] if fin_palabra else 0.12
                d = max(0, min(0.12, falta, bordes[j] - bordes[j - 1] - 1.0, tope))
                bordes[j] -= d
                falta -= d
            if falta > 0 and j + 2 < len(bordes) and bordes[j + 2] - bordes[j + 1] > 1.0:
                # Nunca después de que empiece la primera palabra del siguiente
                # (auditor v12: «the opponent's momentum» y «and medium
                # businesses» entraban 0.13 s tarde).
                tope = ini_palabra[j] + 0.07 - bordes[j + 1] if ini_palabra else 0.0  # 2 cuadros como mucho
                bordes[j + 1] += max(0, min(0.15, falta, bordes[j + 2] - bordes[j + 1] - 1.0, tope))
        for j, f in enumerate(frases):
            subs.append({"t0": round(OFFSETS[i] + bordes[j], 2), "t1": round(OFFSETS[i] + bordes[j + 1], 2), "txt": f, "clip": i + 1})
    # Un subtítulo nunca se queda encima del siguiente.
    for a, b in zip(subs, subs[1:]):
        a["t1"] = min(a["t1"], b["t0"])
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}")


if __name__ == "__main__":
    main()
