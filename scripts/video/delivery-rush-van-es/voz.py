#!/usr/bin/env python3
"""Voz de «Ahora también lo grande» (vanes, guion v8): elige la toma de cada clip, la recorta y la pone en su segundo.

Voz «Junior v2» de ElevenLabs (eleven_v4, español, [confident], stability 0.7),
13 clips, dos tomas (voz/NN-a.mp3 y NN-b.mp3; la voz no va a git). Las tomas
elegidas y sus tiempos por palabra están en voz-palabras-eleven.json.

Por clip: se recorta el silencio hasta 0.02 s antes del primer sonido (fundido
de 5 ms), va a -24 LUFS y un 10 % más rápido (atempo 1.1, el mismo en todos), y
las pausas largas de adentro se recortan a PAUSA.
Escribe tiempos.json (segundo de cada clip y de cada palabra): lo leen
mezcla.py, subtitulos.py y las escenas.

    python3 voz.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
OBJ = -24.0
INICIO = 0.08          # la primera palabra entra aquí
HUECO = 0.28           # silencio de verdad entre clips (último sonido -> primera palabra del siguiente)
# v6 (Junior: «hay muchas pausas de una escena a otra»): el hueco se mide desde el
# último sonido, no desde la marca de ElevenLabs (que llega 0.25 s tarde). Los
# largos cuentan algo: los faros (2), la puerta sube (3), los ojos tapados (6),
# «TAMBIÉN PARA: ROSA» (12), las 100 millas (14) y el letrero gira a $400 (15).
HUECO_ESP = {2: 0.5, 3: 0.4, 5: 0.26, 6: 0.48, 9: 0.32, 10: 0.36, 12: 1.18, 13: 0.32, 14: 1.2, 15: 1.02}
PAUSA = 0.2
PAUSA_ESP = {5: 0.27}   # «¿En moto? ¿En auto?»: cada golpe necesita su subtítulo de 0.8 s
# ninguna pausa dentro de un clip dura más que esto
COLA = 1.5             # el teléfono se lee y el camión arranca: empalma con el primer cuadro
ATEMPO = 1.1


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def arranque(f):
    """Primer sonido de la toma (a -50 dB): ElevenLabs marca tarde algunas vocales
    iniciales («Así» del clip 05 empezaba 0.15 s antes de su marca)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-50dB:d=0.04", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[0-9.]+).*?silence_end: ([0-9.]+)", r, re.S)
    return float(m.group(2)) if m and float(m.group(1)) <= 0.01 else 0.0


def silencios(f):
    """Tramos callados del clip ya nivelado (a -48 dB, desde 0.1 s)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "silencedetect=noise=-48dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    return [(float(a), float(b)) for a, b in re.findall(r"silence_start: (-?[0-9.]+).*?silence_end: ([0-9.]+)", r, re.S)]


def main():
    d = json.load(open(AQUI / "voz-palabras-eleven.json"))
    tomas, pal = d["tomas"], d["palabras"]
    offsets, palabras, t = [], [], INICIO
    for k in sorted(tomas, key=int):
        n = int(k)
        src = AQUI / "voz" / f"{k}-{tomas[k]}.mp3"
        w = pal[k]
        ini = max(0.0, min(w[0][1], arranque(src)) - 0.02)
        if n > 1:
            t = fin_anterior + HUECO_ESP.get(n, HUECO)
        # el clip recortado entra de modo que su primer sonido caiga en t
        off = round(t - 0.02, 3)
        offsets.append(off)
        gain = OBJ - lufs(src)
        out, crudo = A / f"voz-{k}.mp3", A / f"_voz-{k}.wav"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af",
                        f"atrim=start={ini},asetpts=PTS-STARTPTS,atempo={ATEMPO},afade=t=in:d=0.005,volume={gain:.2f}dB,alimiter=limit=0.94:level=false",
                        "-ar", "44100", "-ac", "1", str(crudo)], check=True)
        fin_pal = (w[-1][2] - ini) / ATEMPO
        sil = silencios(crudo)
        # Último sonido: donde empieza el silencio que toca la marca de la última palabra.
        ult = min([a for a, b in sil if b > fin_pal - 0.15 and a > (w[-1][1] - ini) / ATEMPO + 0.1] + [fin_pal])
        PZ = PAUSA_ESP.get(n, PAUSA)
        # Cortes: el centro de cada pausa larga (queda PAUSA, con aire a los dos lados).
        cortes = [(a + PZ / 2, b - PZ / 2) for a, b in sil if a > 0.1 and b < ult and b - a > PZ + 0.02]
        corre = lambda x: x - sum(min(max(x, a), b) - a for a, b in cortes)
        partes, pos = [], 0.0
        for a, b in [*cortes, (ult + 0.06, None)]:
            partes.append((pos, a)); pos = b
        filt = ";".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st={b - a - 0.02:.4f}:d=0.02[p{i}]" for i, (a, b) in enumerate(partes))
        filt += ";" + "".join(f"[p{i}]" for i in range(len(partes))) + f"concat=n={len(partes)}:v=0:a=1[o]"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(crudo), "-filter_complex", filt, "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        crudo.unlink()
        for txt, a, b in w:
            a, b = (a - ini) / ATEMPO, (b - ini) / ATEMPO
            b = min([x for x, y in sil if a + 0.05 < x < b] + [b])  # la palabra termina donde se deja de oír
            palabras.append({"clip": n, "w": txt, "a": round(off + corre(a), 3), "b": round(off + corre(b), 3)})
        fin_anterior = off + corre(ult)
        print(f"voz-{k} toma {tomas[k]} entra {off:6.2f}  fin {fin_anterior:6.2f}  pausas recortadas {len(cortes)}  -> {lufs(out):.1f} LUFS")
    dur = round(fin_anterior + COLA, 2)
    json.dump({"duracion": dur, "offsets": offsets, "palabras": palabras}, open(AQUI / "tiempos.json", "w"), ensure_ascii=False, indent=1)
    # Lo mismo para la página: window.VOZ.p[clip] = [[palabra, inicio, fin], ...]
    p = {}
    for w in palabras:
        p.setdefault(w["clip"], []).append([w["w"], w["a"], w["b"]])
    (AQUI / "hf/assets/js/voz-t.js").write_text("// Generado por voz.py: no se edita a mano.\nwindow.VOZ = " + json.dumps({"dur": dur, "p": p}, ensure_ascii=False) + ";\n")
    print("duración", dur)


if __name__ == "__main__":
    main()
