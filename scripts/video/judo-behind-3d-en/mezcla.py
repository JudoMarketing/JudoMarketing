#!/usr/bin/env python3
"""Mezcla de «Behind the screen 3D»: voz + música + efectos, en su segundo.

- La voz: los 13 clips de Junior English en su lugar (OFFSETS). Desde el
  2 dic 2026 son de eleven_v4, uno por escena y con emociones (voz-v4.py).
- La música baja sola mientras hay voz (sidechain) y sube en los huecos.
- Cada efecto (hf/assets/audio/sfx/<nombre>-<n>.mp3) entra en su segundo.
- Por defecto sale la mezcla completa con voz, a -16 LUFS (un poco más baja
  que el -14 de antes: Junior dijo que el audio estaba muy alto) y la voz 2 dB
  por encima de los efectos, para que cada escena se entienda.
- Con --sin-voz sale la cama (música y efectos): la voz solo baja la música
  donde va a hablar y no sale en la mezcla. Queda a -20 LUFS con pico de
  -3 dB, para poner otra voz encima.

    python3 mezcla.py [variante_de_musica] [--sin-voz]
"""
import subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
DUR = 97.3
OFFSETS = [0.3, 5.45, 9.55, 14.9, 22.85, 34.85, 38.05, 45.0, 59.85, 65.05, 72.25, 79.05, 90.65]

# (segundo, efecto, variante, dB, duración máxima o None)
CUES = [
    # Cantera
    # Más bajos desde el 4 dic: la roca tapaba la voz (pedido de Junior).
    (0.93, "pico", 1, -12, None), (1.93, "pico", 2, -12, None), (2.83, "pico", 3, -12, None), (3.70, "pico", 4, -10, None),
    (3.70, "impacto", 1, -19, None), (4.10, "roca", 1, -17, 1.2), (4.33, "brillo", 1, -14, None),
    (5.02, "whoosh", 1, -12, None), (5.08, "brillo", 2, -14, None),
    # Cuarto
    (5.35, "teclado", 1, -15, 3.8), (5.5, "teclado", 2, -15, 0.3), (9.15, "silla", 1, -12, None), (9.55, "silla", 1, -9, None), (11.72, "pop", 2, -12, None),
    (13.45, "subida", 1, -11, None), (14.55, "whoosh", 2, -9, None),
    # Dojo
    (15.05, "impacto", 2, -6, None), (15.95, "whoosh", 3, -15, None), (19.25, "whoosh", 4, -11, None),
    (20.83, "impacto", 3, -5, None), (20.85, "judo", 1, -12, None), (20.87, "palmada", 1, -12, None), (16.95, "whoosh", 1, -17, None), (17.55, "whoosh", 2, -17, None), (22.15, "brillo", 3, -13, None),
    # Las tiendas y el gigante
    (24.1, "ding", 1, -13, None), (26.5, "pop", 1, -9, None), (27.7, "rumor", 1, -7, 3.2),
    (30.1, "engranaje", 1, -7, None), (30.85, "engranaje", 2, -7, None), (32.35, "engranaje", 3, -6, None),
    (32.75, "mecanismo", 1, -9, 1.8), (29.55, "pop", 2, -12, None), (32.85, "subida", 2, -11, None), (34.35, "whoosh", 1, -13, None),
    # Ajedrez
    (35.22, "ficha", 1, -9, None), (36.33, "boing", 1, -7, None), (37.18, "ding", 2, -7, None),
    (37.95, "subida", 2, -12, None), (40.72, "ficha", 3, -9, None), (40.74, "whoosh", 2, -15, None),
    (41.36, "boing", 2, -10, None), (41.84, "boing", 3, -10, None), (42.28, "ficha", 4, -13, None),
    (42.6, "subida", 3, -7, None), (42.62, "brillo", 4, -11, None),
    (43.45, "pop", 1, -11, None), (43.8, "pop", 2, -11, None), (44.15, "pop", 3, -11, None), (45.15, "whoosh", 3, -11, None),
    # $99 (rehecho el 4 dic: evaluación, meta, estrategia, plan mensual, anuncios sí o no)
    (45.9, "impacto", 4, -6, None), (45.95, "monedas", 1, -14, None), (46.95, "whoosh", 4, -16, None),
    (47.1, "whoosh", 1, -17, None), (47.75, "pop", 4, -14, None), (48.1, "pop", 1, -14, None), (48.5, "pop", 2, -14, None),
    (49.3, "subida", 2, -15, None), (50.0, "brillo", 1, -16, None),
    (50.85, "whoosh", 2, -16, None), (51.4, "ding", 1, -13, None),
    (53.3, "whoosh", 3, -15, None), (54.5, "pop", 3, -13, None), (54.8, "pop", 4, -16, None), (54.98, "pop", 1, -16, None), (55.16, "pop", 2, -16, None), (55.34, "pop", 3, -16, None),
    (55.45, "boing", 1, -16, None), (55.55, "monedas", 2, -14, None), (56.1, "boing", 2, -16, None),
    (57.05, "ding", 2, -13, None), (57.7, "whoosh", 4, -16, None), (58.7, "subida", 3, -13, None), (58.76, "brillo", 4, -12, None),
    # De cero (4 dic: Junior le tira las piezas al cliente y se arma la tienda en sus manos)
    (61.95, "whoosh", 1, -13, None), (62.6, "tuercas", 1, -8, None), (62.85, "tuercas", 2, -11, None), (62.8, "whoosh", 2, -16, None),
    (62.98, "pop", 2, -15, None), (63.1, "pop", 3, -15, None), (63.22, "pop", 4, -15, None), (63.34, "pop", 1, -15, None),
    (63.75, "brillo", 2, -10, None), (63.85, "pop", 1, -13, None), (64.55, "whoosh", 3, -13, None),
    # Escalones (4 dic: sube cinco escalones, una moneda por paso, la tienda más grande que él)
    (64.6, "pasos", 1, -12, 3.2), (67.7, "pasos", 2, -13, 2.0), (65.05, "pop", 1, -14, None), (65.27, "pop", 2, -14, None), (65.49, "pop", 3, -14, None),
    (65.71, "monedas", 2, -15, 0.5), (66.29, "monedas", 3, -15, 0.5), (66.87, "monedas", 2, -15, 0.5), (67.45, "monedas", 3, -15, 0.5), (68.03, "monedas", 2, -15, 0.5),
    (67.0, "whoosh", 4, -14, None), (67.25, "impacto", 1, -12, None), (68.6, "ding", 3, -11, None), (69.1, "pop", 2, -13, None), (69.65, "pop", 3, -15, None),
    (70.1, "pop", 4, -15, None), (70.75, "monedas", 2, -9, None), (71.2, "monedas", 3, -10, None), (71.25, "ding", 2, -13, None), (71.75, "whoosh", 4, -15, None),
    # Engranajes (4 dic: sin persona; los rotos se traban y los nuevos los reemplazan)
    (72.37, "engranaje", 1, -11, None), (73.19, "engranaje", 2, -12, None), (74.01, "engranaje", 3, -12, None), (74.83, "engranaje", 1, -14, None), (75.65, "engranaje", 2, -15, None),
    (74.25, "whoosh", 1, -14, None), (74.95, "whoosh", 2, -14, None), (75.6, "whoosh", 3, -14, None),
    (74.85, "brillo", 3, -13, None), (75.55, "brillo", 4, -13, None), (76.1, "brillo", 1, -13, None),
    (75.35, "impacto", 2, -18, None), (76.05, "impacto", 2, -18, None), (76.5, "mecanismo", 2, -9, 2.2), (76.75, "subida", 4, -11, None), (78.55, "brillo", 1, -15, None),
    # Entrega, choque de manos y caminata
    (79.90, "whoosh", 4, -15, None), (80.50, "ding", 4, -11, None), (80.55, "subida", 1, -15, None),
    (81.25, "brillo", 1, -17, None), (83.30, "palmada", 1, -5, None), (83.30, "brillo", 2, -16, None),
    (84.0, "pasos", 2, -18, 3.0), (86.85, "pasos", 3, -18, 3.0), (90.95, "pasos", 3, -19, 3.0),
    (84.90, "pop", 1, -11, None), (85.65, "pop", 2, -11, None), (86.70, "pop", 3, -11, None), (87.70, "pop", 4, -11, None),
    (94.35, "brillo", 3, -9, None), (94.40, "impacto", 2, -15, None),
]


def inicio(f):
    """Segundo donde empieza a sonar el efecto (salta el silencio del principio)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "silencedetect=noise=-40dB:d=0.02", "-f", "null", "-"], capture_output=True, text=True).stderr
    import re
    m = re.search(r"silence_start: (-?[0-9.]+)", r)
    e = re.search(r"silence_end: ([0-9.]+)", r)
    if m and e and float(m.group(1)) <= 0.01:
        return min(float(e.group(1)), 0.6)
    return 0.0


def ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def main():
    # La 2 es la elegida: Whisper no encontró voces en ella (2 dic 2026).
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    con_voz = "--sin-voz" not in sys.argv
    musica = int(args[0]) if args else 2
    sfx = A / "sfx"
    out = A / "mezcla.wav"
    inputs, filt = [], []
    # Voz
    for i, o in enumerate(OFFSETS):
        inputs += ["-i", str(A / f"voz-{i + 1:02d}.mp3")]
        ms = int(round(o * 1000))
        filt.append(f"[{len(inputs)//2 - 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
    filt.append("".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=2[voz][vozsc]")
    # Música con fundidos y baja bajo la voz
    inputs += ["-i", str(sfx / f"musica-{musica}.mp3")]
    m = len(inputs) // 2 - 1
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.8,afade=t=out:st={DUR - 2.2}:d=2.2,volume=-15dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=420:makeup=1[mus]")
    # Efectos
    labels = []
    for k, (t, name, var, db, dmax) in enumerate(CUES):
        f = sfx / f"{name}-{var}.mp3"
        if not f.exists():
            print("falta", f.name); continue
        inputs += ["-i", str(f)]
        idx = len(inputs) // 2 - 1
        ms = int(round(t * 1000))
        ini = inicio(f)
        trim = f",atrim={ini}:{ini + dmax},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, dmax - 0.25)}:d=0.25" if dmax else f",atrim={ini},asetpts=PTS-STARTPTS"
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim},volume={db}dB,adelay={ms}|{ms}[s{k}]")
        labels.append(f"[s{k}]")
    filt.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fx]")
    if con_voz:
        filt.append(f"[voz]volume=2dB[vozf]")
        filt.append(f"[vozf][mus][fx]amix=inputs=3:normalize=0,atrim=0:{DUR}[pre]")
        filt.append("[pre]loudnorm=I=-16:TP=-1.5:LRA=11[out]")
    else:
        filt.append("[voz]anullsink")
        filt.append(f"[mus][fx]amix=inputs=2:normalize=0,atrim=0:{DUR}[pre]")
        filt.append("[pre]loudnorm=I=-20:TP=-3.0:LRA=11[out]")
    tmp = A / "_mezcla_pre.wav"
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ar", "48000", "-ac", "2", str(tmp)])
    # Segunda pasada: limitador de pico (-1.5 dB con voz, -3 dB la cama)
    lim = 0.84 if con_voz else 0.7
    ff(["-i", str(tmp), "-af", f"alimiter=limit={lim}:level=false", "-ar", "48000", str(out)])
    tmp.unlink()
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    resumen = [l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))]
    print(out, *resumen[-3:], sep="\n")


if __name__ == "__main__":
    main()
