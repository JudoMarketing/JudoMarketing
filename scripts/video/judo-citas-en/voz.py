#!/usr/bin/env python3
"""Voz de «Judo Marketing: plan Citas»: elige la toma de cada escena, la recorta y la pone en su segundo.

Copiado de delivery-rush-clientes-es/voz.py. El mismo archivo sirve para
judo-citas-es (voz «Junior v2») y judo-citas-en (voz «Junior English»):
lo que cambia está en voz-palabras-eleven.json de cada carpeta.

Tomas: hf/assets/audio/voz-tomas/NN-a.mp3 y NN-b.mp3 (eleven_v4, un clip por
escena, dos tomas; la voz no va a git). Las elegidas y los tiempos por palabra
de ElevenLabs están en voz-palabras-eleven.json.

Por cada clip: se recorta el silencio del principio hasta 0.02 s antes de la
primera palabra (con fundido de 5 ms), se lleva a -24 LUFS y se escribe
hf/assets/audio/voz-NN.mp3, un 10 % más rápida (atempo 1.1).

Después escribe tiempos.json: el segundo en que entra cada clip (offsets) y
cada palabra en segundos del video. Lo leen escenas.py, subtitulos.py y
mezcla.py.

    python3 voz.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
OBJ = -24.0
INICIO = 0.1           # la primera palabra entra aquí (el gancho ya se ve en el cuadro 0)
HUECO = 0.14           # silencio entre clips (fin de la última palabra -> primera del siguiente)
# Más aire donde la imagen lo pide: el sello «WEBSITE: DESIGN $0» antes del
# toque (4), los avisos de citas que llegan (5), el correo (9) y la barra que
# se escribe sola (10). v2: la pantalla negra de «So, what do you pay?» se
# acortó (6 y 7 casi sin hueco; las auditorías la vieron muerta).
HUECO_ESP = {4: 0.22, 5: 0.6, 6: 0.16, 7: 0.12, 9: 0.18, 10: 0.2}
# v3 (auditoría del 21 dic): el sitio de Johan se reserva completo (formulario y
# envío) y el sello del precio queda quieto 2 s, así que «books» (clip 4,
# palabra 2) se ancla a «zero» (clip 3, palabra 6) + ANCLA_BOOKS. Más aire en
# 5 (las citas llegan), 6 (corte antes de «So,»), 9 («Your $60/mo starts»
# quieto 1.5 s) y 10 (el borrador abierto se lee).
HUECO_ESP.update({5: 1.0, 6: 0.4, 9: 1.15, 10: 0.6})
# v4 (auditoría del 21 dic, v3): sin el tramo mudo de 2.24 s antes de «Your
# client books». El formulario se llena rápido y «books» queda a 1.75 s de
# «zero» (el clip 4 entra unos 0.25 s después de «dollars.»). El recibo es más
# corto: menos aire antes de «So,» y antes de «Order today».
ANCLA_BOOKS = 1.75
HUECO_ESP.update({6: 0.3, 9: 0.95})
# Tiempos por palabra medidos en la onda (envolvente cada 20 ms): ElevenLabs
# marcó «So,» del clip 6 0.65 s tarde (la voz suena desde 0.086 s), y el
# video quedaba corrido.
# v5 (auditoría de la v4): el sitio ya no se envía («Request this
# appointment»): servicio, día y hora con pausas, y el corte a «New booking» en
# «books» (0.15 s más de aire). Ningún silencio de más de 0.5 s (antes 1.04 s
# antes del clip 5 y 0.8 antes del 9): el tramo negro del recibo queda 0.5 s
# más corto. Antes de «So,» 0.4 s: el aviso «For clients who opt in» queda
# quieto 2.5 s.
ANCLA_BOOKS = 1.8
HUECO_ESP.update({5: 0.34, 6: 0.26, 9: 0.48, 10: 0.32})
# v6 (auditoría de la v5): 0.06 s más antes de «Order today» (el silencio queda
# bajo 0.5 s): el corte al correo va antes de «Order» y APPROVED sigue quieto 1.5 s.
HUECO_ESP.update({9: 0.54})
CORRIGE = {"06": [["So,", 0.08, 0.31], ["what", 0.34, 0.88], ["do", 0.96, 1.26], ["you", 1.34, 1.55], ["pay?", 1.62, 2.10]]}
COLA = 2.9   # el cierre queda quieto con la dirección después de la última palabra
ATEMPO = 1.1


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def arranque(f):
    """Primer sonido de la toma (a -50 dB): ElevenLabs marca tarde algunas vocales iniciales."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-50dB:d=0.04", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[0-9.]+).*?silence_end: ([0-9.]+)", r, re.S)
    return float(m.group(2)) if m and float(m.group(1)) <= 0.01 else 0.0


def cola_real(f):
    """Último sonido de la toma (a -45 dB): la marca de fin de la última palabra
    de ElevenLabs a veces incluye el silencio de cola."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-45dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
    dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", r).group(3))
    ss = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", r)]
    # silencio que llega hasta el final del archivo
    if ss and (len(ends) < len(ss) or ends[-1] >= dur - 0.03):
        return ss[-1]
    return dur


def main():
    d = json.load(open(AQUI / "voz-palabras-eleven.json"))
    tomas, pal = d["tomas"], d["palabras"]
    offsets, palabras, t = [], [], INICIO
    fin_anterior = 0.0
    for k in sorted(tomas, key=int):
        n = int(k)
        src = A / "voz-tomas" / f"{k}-{tomas[k]}.mp3"
        w = CORRIGE.get(k, pal[k])
        ini = max(0.0, min(w[0][1], arranque(src)) - 0.02)
        if n > 1:
            t = fin_anterior + HUECO_ESP.get(n, HUECO)
        if n == 4:
            cero = next(p for p in palabras if p["clip"] == 3 and p["w"].startswith("zero"))["a"]
            t = max(t, cero + ANCLA_BOOKS - (w[2][1] - min(w[0][1], arranque(src))) / ATEMPO)
        off = round(t - 0.02, 3)
        offsets.append(off)
        for txt, a, b in w:
            palabras.append({"clip": n, "w": txt, "a": round(off + (a - ini) / ATEMPO, 3), "b": round(off + (b - ini) / ATEMPO, 3)})
        fin_anterior = off + (min(w[-1][2], cola_real(src) + 0.04) - ini) / ATEMPO
        gain = OBJ - lufs(src)
        out = A / f"voz-{k}.mp3"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af",
                        f"atrim=start={ini},asetpts=PTS-STARTPTS,atempo={ATEMPO},afade=t=in:d=0.005,volume={gain:.2f}dB,alimiter=limit=0.94:level=false",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        print(f"voz-{k} toma {tomas[k]} entra {off:6.2f}  fin {fin_anterior:6.2f}  -> {lufs(out):.1f} LUFS")
    dur = round(fin_anterior + COLA, 2)
    json.dump({"duracion": dur, "offsets": offsets, "palabras": palabras}, open(AQUI / "tiempos.json", "w"), ensure_ascii=False, indent=1)
    print("duración", dur)


if __name__ == "__main__":
    main()
