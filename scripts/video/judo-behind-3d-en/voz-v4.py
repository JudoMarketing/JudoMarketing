#!/usr/bin/env python3
"""Arma los 13 clips de voz de «Behind the screen 3D» desde las tomas de eleven_v4.

Desde el 4 dic 2026 la voz es informativa (pedido de Junior: «quita tanta
emoción»): un clip por escena, todos con la misma indicación «[calm, clear,
informative tone]» y sin etiquetas de emoción. Las tomas están en
hf/assets/audio/voz-inf/NN-a.mp3 y NN-b.mp3 (las del 2 dic, con emociones,
siguen en voz-v4/). El $99 dice la evaluación y la estrategia (clip 08, 13 s).

Por cada clip se elige la toma que dice bien el texto (Whisper) y cabe en su
escena, se le quita el silencio sobrante del principio y, si hace falta, se
acorta una pausa larga dentro de un silencio (nunca se acelera la voz).
El volumen de cada clip se lleva a -24 LUFS: la voz informativa va pareja.

    python3 voz-v4.py        # escribe hf/assets/audio/voz-01.mp3 ... voz-13.mp3
"""
import re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
OBJ, PARTE = -24.0, 1.0
CARPETA = "voz-inf"

# clip: (toma, recorte del principio en s, [(desde, hasta) silencios a quitar])
# Recortes del 5 dic (auditor v7): 0.12 s se comía el comienzo de la primera
# consonante en 8 clips. Ahora cada recorte termina 0.02 s antes del primer
# sonido (medido a -55 dB) y la entrada lleva un fundido de 5 ms. mezcla.py
# adelanta cada clip lo mismo que se recortó de menos: las palabras siguen en
# su segundo.
ELEGIDAS = {
    1: ("b", 0.06, []),
    2: ("b", 0.07, []),
    3: ("a", 0.09, []),
    4: ("b", 0.08, [(1.2, 1.36)]),  # la pausa tras «Why Judo?» queda en 0.12 s menos
    5: ("a", 0.035, []),
    6: ("b", 0.08, []),
    7: ("b", 0.085, []),
    8: ("a", 0.045, []),
    9: ("b", 0.06, []),
    10: ("b", 0.11, []),
    11: ("b", 0.06, []),
    12: ("a", 0.06, []),
    13: ("b", 0.085, []),
}


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def main():
    for n, (toma, ini, quitar) in ELEGIDAS.items():
        src = A / CARPETA / f"{n:02d}-{toma}.mp3"
        gain = (OBJ - lufs(src)) * PARTE
        # Tramos que se quedan: del recorte inicial al final, saltando los silencios quitados.
        tramos, pos = [], ini
        for a, b in quitar:
            tramos.append((pos, a)); pos = b
        tramos.append((pos, None))
        filt = []
        for k, (a, b) in enumerate(tramos):
            fin = f":end={b}" if b is not None else ""
            filt.append(f"[0:a]atrim=start={a}{fin},asetpts=PTS-STARTPTS[t{k}]")
        filt.append("".join(f"[t{k}]" for k in range(len(tramos))) + f"concat=n={len(tramos)}:v=0:a=1,afade=t=in:d=0.005,volume={gain:.2f}dB,alimiter=limit=0.94:level=false[out]")
        out = A / f"voz-{n:02d}.mp3"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-filter_complex", ";".join(filt), "-map", "[out]",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)], capture_output=True, text=True).stdout)
        print(f"voz-{n:02d}  toma {toma}  {d:5.2f} s  {gain:+.1f} dB  -> {lufs(out):.1f} LUFS")


if __name__ == "__main__":
    main()
