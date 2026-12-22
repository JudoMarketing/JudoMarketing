#!/usr/bin/env python3
"""Voz de «Judo Marketing: plan Citas» v5 «Dos recibos»: pone cada clip en su segundo.

Tomas: hf/assets/audio/voz-tomas-v5/NN-a.mp3 y NN-b.mp3 (eleven_v4, voz
«Junior v2», un clip por escena, dos tomas; la voz no va a git). Las elegidas
y los tiempos por palabra de ElevenLabs están en voz-palabras-eleven.json
(bloque «v5»; la v1 queda en «v1»).

Por cada clip: se recorta el silencio del principio hasta 0.02 s antes de la
primera palabra (fundido de 5 ms), se lleva a -24 LUFS, se ajusta el ritmo
(ATEMPO: el gancho rápido y con fastidio, el precio tranquilo, la dirección
sin tocar) y se escribe hf/assets/audio/voz-NN.mp3.

opciones.json «recordatorio»: false quita el clip 06 (la escena del texto
1 hora antes) y el video sigue sin hueco.

Escribe tiempos.json: el segundo en que entra cada clip (offsets por clip) y
cada palabra en segundos del video. Lo leen escenas.py, subtitulos.py y
mezcla.py.

    python3 voz.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
TOMAS = A / "voz-tomas-v5"
OBJ = -24.0
INICIO = 0.12          # la primera palabra entra aquí (el gancho ya se mueve desde el cuadro 0)
HUECO = 0.26           # silencio entre clips (fin de la última palabra -> primera del siguiente)
# Más aire donde la imagen lo pide: el corte al papel (3), la prueba (4), el
# reloj de las 2:13 (5), el corte a los recibos (7) y la dirección (9).
HUECO_ESP = {"03": 0.32, "04": 0.34, "05": 0.36, "06": 0.32, "07": 0.36, "08": 0.34, "09": 0.38}
COLA = 3.1             # el cierre queda quieto con la dirección después de la última palabra
ATEMPO = {"01": 1.12, "02": 1.1, "03": 1.08, "04": 1.08, "05": 1.08, "06": 1.06, "07": 1.04, "08": 1.06, "09": 1.0}


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def arranque(f):
    """Primer sonido de la toma (a -50 dB): ElevenLabs marca tarde algunas vocales iniciales."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-50dB:d=0.04", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[0-9.]+).*?silence_end: ([0-9.]+)", r, re.S)
    return float(m.group(2)) if m and float(m.group(1)) <= 0.01 else 0.0


def cola_real(f):
    """Último sonido de la toma (a -45 dB)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-45dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
    dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", r).group(3))
    ss = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", r)]
    if ss and (len(ends) < len(ss) or ends[-1] >= dur - 0.03):
        return ss[-1]
    return dur


def clips():
    """Los clips que entran, según opciones.json."""
    op = json.loads((AQUI / "opciones.json").read_text())
    d = json.load(open(AQUI / "voz-palabras-eleven.json"))["v5"]
    ks = sorted(d["tomas"], key=int)
    if not op.get("recordatorio", True):
        ks.remove("06")
    return ks, d, op


def main():
    ks, d, op = clips()
    tomas, pal = d["tomas"], d["palabras"]
    offsets, palabras, t = {}, [], INICIO
    fin_anterior = 0.0
    for i, k in enumerate(ks):
        n = int(k)
        src = TOMAS / f"{k}-{tomas[k]}.mp3"
        w = pal[k]
        at = ATEMPO[k]
        ini = max(0.0, min(w[0][1], arranque(src)) - 0.02)
        if i > 0:
            t = fin_anterior + HUECO_ESP.get(k, HUECO)
        off = round(t - 0.02, 3)
        offsets[k] = off
        for txt, a, b in w:
            palabras.append({"clip": n, "w": txt, "a": round(off + (a - ini) / at, 3), "b": round(off + (b - ini) / at, 3)})
        fin_anterior = off + (min(w[-1][2], cola_real(src) + 0.04) - ini) / at
        gain = OBJ - lufs(src)
        out = A / f"voz-{k}.mp3"
        tempo = f",atempo={at}" if at != 1.0 else ""
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af",
                        f"atrim=start={ini},asetpts=PTS-STARTPTS{tempo},afade=t=in:d=0.005,volume={gain:.2f}dB,alimiter=limit=0.94:level=false",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        print(f"voz-{k} toma {tomas[k]} x{at}  entra {off:6.2f}  fin {fin_anterior:6.2f}  -> {lufs(out):.1f} LUFS")
    dur = round(fin_anterior + COLA, 2)
    json.dump({"duracion": dur, "recordatorio": bool(op.get("recordatorio", True)), "clips": ks, "offsets": offsets, "palabras": palabras},
              open(AQUI / "tiempos.json", "w"), ensure_ascii=False, indent=1)
    print("duración", dur, "· recordatorio", op.get("recordatorio", True))


if __name__ == "__main__":
    main()
