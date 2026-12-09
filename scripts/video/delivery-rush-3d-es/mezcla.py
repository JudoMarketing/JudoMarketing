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
DUR = 98.0
# 5 dic (auditor v7): los clips se recortan menos al principio (voz-v4.py) y cada
# uno entra antes lo mismo que se recortó de menos: las palabras quedan en su segundo.
OFFSETS = [0.3, 5.40, 9.52, 14.86, 22.765, 34.81, 38.015, 44.985, 58.85, 64.04, 71.19, 78.05, 89.615]

# (segundo, efecto, variante, dB, duración máxima o None)
CUES = [
    # Auditor v13 (6 dic): el brillo, las tuercas de 60.25 y el brillo de los escalones subían la primera sílaba de «Judo», «we build» y «We can»: antes y 4 dB más bajos.
    # Auditor v10 (5 dic): el brillo de 22.66 subía 8.7 dB el arranque de «Judo Marketing»: pasa a 22.48 y 4 dB más bajo.
    # Auditor v8 (5 dic): el brillo del final del dojo tapaba «does.»: pasa a 22.66 y más bajo;
    # la música se queda baja 0.7 s en las pausas cortas entre palabras («scale», «belongs»).
    # Auditor v7 (5 dic): golpes que tapaban «Why Judo?», «momentum», «just $99»,
    # «it really», «monthly» y otras palabras: más bajos o fuera de la frase.
    # Desde el 5 dic los efectos además bajan solos bajo la voz (ver main).
    # Cantera
    # Auditor (4 dic, 3.ª pasada): el rumor de 29.2, los engranajes de 30.1 a 31.85,
    # los pasos bajo «your business» y el whoosh de 14.55 tapaban la voz: más bajos.
    # Auditor (4 dic): el lanzamiento del dojo, el engranaje de 30.85 y los pops del
    # ajedrez subían 5 a 8 dB sobre la voz; van más bajos.
    # Picos y roca bajos: el 3 dic Junior dijo que la roca «opaca la voz».
    (0.93, "pico", 1, -16, None), (1.93, "pico", 2, -16, None), (2.83, "pico", 3, -16, None), (3.70, "pico", 4, -24, None),
    (3.70, "impacto", 1, -26, None), (4.18, "roca", 1, -20, 1.0), (4.33, "brillo", 1, -16, None),
    (5.02, "whoosh", 1, -12, None), (5.08, "brillo", 2, -14, None),
    # Cuarto
    (5.35, "teclado", 1, -15, 4.0), (12.2, "teclado", 2, -17, 0.45), (9.55, "silla", 1, -9, None),
    (13.0, "subida", 1, -17, None), (14.55, "whoosh", 2, -19, None),
    # Dojo
    (14.72, "impacto", 2, -24, None), (15.95, "whoosh", 3, -15, None), (19.25, "whoosh", 4, -18, None),
    (20.83, "impacto", 3, -22, None), (20.85, "judo", 1, -25, None), (22.40, "brillo", 3, -26, None),
    # Las tiendas y el gigante
    (24.1, "ding", 1, -13, None), (26.5, "pop", 1, -9, None), (27.7, "rumor", 1, -14, 3.2),
    (30.05, "engranaje", 1, -12, None), (30.9, "engranaje", 2, -20, None), (32.3, "engranaje", 3, -20, None),  # ronda 12: cada rueda termina de crecer en su eje (TECH 29.45, AI 30.3, STRATEGY 31.7, +0.6 s)
    (32.4, "mecanismo", 1, -9, 2.4), (34.35, "whoosh", 1, -13, None),
    # Ajedrez
    (35.22, "ficha", 1, -9, None), (36.33, "boing", 1, -15, None), (37.18, "ding", 2, -7, None),
    (37.95, "subida", 2, -12, None), (40.72, "ficha", 3, -9, None), (40.74, "whoosh", 2, -15, None),
    # Ronda 11: el peón da dos saltos de caballo (despega 41.0 y 41.62, cae 41.55 y 42.17) y un saltito (cae 42.60).
    (41.02, "boing", 2, -12, None), (41.55, "ficha", 2, -11, None), (41.64, "boing", 3, -12, None), (42.17, "ficha", 4, -11, None), (42.60, "ficha", 3, -14, None),
    (42.6, "subida", 3, -7, None), (42.62, "brillo", 4, -11, None),
    (43.45, "pop", 1, -15, None), (43.8, "pop", 2, -15, None), (44.15, "pop", 3, -17, None), (44.65, "whoosh", 3, -27, None),
    # $99 (se rehace con la escena; ver CUES_99)
    # De cero
    (52.25, "tuercas", 1, -11, None), (52.95, "tuercas", 2, -10, None), (52.95, "whoosh", 1, -15, None),
    (53.15, "pop", 2, -15, None), (53.39, "pop", 3, -15, None), (53.63, "pop", 4, -15, None), (53.87, "pop", 1, -15, None),
    (53.95, "whoosh", 2, -15, None), (54.75, "brillo", 2, -10, None), (55.55, "whoosh", 3, -13, None),
    # Escalones
    (56.0, "pasos", 1, -27, 3.2), (55.8, "brillo", 1, -23, None), (58.5, "impacto", 1, -28, None), (58.55, "ding", 3, -26, None),
    # Ronda 12: el cliente pisa los escalones 2 a 6 en 65.0, 65.5, 66.0, 66.5 y 67.0 del video y cada pila brilla y suma dos monedas.
    (57.0, "pop", 2, -21, None), (57.5, "pop", 3, -21, None), (58.0, "pop", 2, -20, None), (58.5, "pop", 3, -20, None), (59.0, "pop", 2, -19, None),
    # Las cuatro monedas le caen en las manos en 69.72, 69.94, 70.16 y 70.38 del video.
    (61.72, "monedas", 2, -11, None), (61.94, "monedas", 3, -12, None), (62.16, "monedas", 2, -12, None), (62.38, "pop", 4, -14, None), (62.75, "whoosh", 4, -15, None),
    # Engranajes y chat
    (63.4, "pop", 1, -9, None), (64.2, "pop", 2, -9, None), (64.9, "pop", 3, -9, None), (65.9, "pop", 4, -9, None),
    (65.35, "brillo", 3, -13, None), (66.0, "brillo", 4, -13, None), # Ronda 7 (agente D): los oxidados saltan uno tras otro, los nuevos encajan y la máquina arranca.
    (65.31, "engranaje", 1, -18, None), (65.50, "engranaje", 2, -20, None), (65.72, "engranaje", 3, -18, None),  # ronda 9: cada oxidado se desmorona (73.31, 73.50, 73.72 del video)
    (66.40, "engranaje", 4, -17, None), (66.70, "engranaje", 4, -17, None), (67.05, "engranaje", 4, -16, None),
    (67.10, "mecanismo", 2, -11, 1.8), (68.1, "subida", 4, -11, None), (69.55, "brillo", 1, -15, None),
    # Entrega, choque de manos y caminata
    (70.9, "whoosh", 4, -15, None), (72.62, "ding", 4, -18, None), (72.6, "subida", 1, -20, None),
    (73.35, "whoosh", 1, -17, None), (74.3, "palmada", 1, -5, None), (74.3, "brillo", 2, -16, None),
    (74.85, "pasos", 2, -18, 3.0), (77.85, "pasos", 3, -18, 3.0),
    (75.9, "pop", 1, -11, None), (76.65, "pop", 2, -11, None), (77.7, "pop", 3, -11, None), (78.7, "pop", 4, -11, None),
    (85.85, "brillo", 3, -9, None), (85.9, "impacto", 2, -15, None),  # cierre (93.9 con el corrido)
]


# La voz del $99 dura 13 s (antes 5): todo lo que viene después corre 8 s.
CORRIDO, DESDE = 8.0, 50.6
CUES = [(t + CORRIDO if t >= DESDE else t, *r) for t, *r in CUES]
CUES_99 = [
    # $99 con la voz informativa (4 dic): golpes bajos, ninguno encima de la voz.
    # Ronda 9: el $99 chico crece en 47.4 (ronda 14: en 46.95–47.35, pop en 47.0) y la tarjeta se va de 55.9 a 56.5.
    # Segundos de la escena retocada (ronda 2 del auditor): golpe 45.55, insignia 46.9,
    # tarjeta 52.24 a 53.09, «with» 54.40, monedas 54.55, «without» 54.79, «paid ads» 55.40.
    (45.55, "impacto", 4, -25, None), (45.62, "monedas", 1, -27, None), (47.0, "pop", 4, -16, None),
    (48.4, "pop", 4, -16, None), (49.6, "subida", 2, -16, None), (51.2, "brillo", 1, -16, None),
    (52.24, "whoosh", 2, -17, None), (53.09, "pop", 1, -15, None), (54.4, "pop", 2, -24, None),
    (54.55, "monedas", 2, -18, None), (54.79, "pop", 3, -16, None), (55.4, "monedas", 3, -19, None),
    (55.95, "whoosh", 4, -17, None), (57.5, "subida", 3, -15, None), (58.35, "whoosh", 3, -15, None),
]
CUES += CUES_99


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
    # Ancla de silencio desde 0 en cada amix (4 dic, 4.ª pasada): sin ella amix
    # empieza a contar desde el primer sonido y corría toda la pista. Los efectos
    # sonaban 0.93 s antes de tiempo (el primero está en 0.93) y la voz 0.3 s antes.
    filt.append("[zero]asplit=2[z1][z2]")
    filt.append("[z1]" + "".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=3[voz][vozsc][vozsc2]")
    # Música con fundidos y baja bajo la voz
    inputs += ["-i", str(sfx / f"musica-{musica}.mp3")]
    m = len(inputs) // 2 - 1
    # La música dura 92 s y se apaga desde 88.7: se repiten 4 compases (9.6 s a 100 BPM)
    # con un fundido cruzado, para que siga sonando bajo el logo hasta 98 s (auditor, 4 dic).
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[ma][mb]")
    filt.append("[ma]atrim=0:81.6,asetpts=PTS-STARTPTS[ma2]")
    filt.append("[mb]atrim=72.0,asetpts=PTS-STARTPTS[mb2]")
    filt.append(f"[ma2][mb2]acrossfade=d=1.2:c1=tri:c2=tri,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.8,afade=t=out:st={DUR - 2.2}:d=2.2,volume=-15dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=700:makeup=1[mus]")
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
    filt.append("[z2]" + "".join(labels) + f"amix=inputs={len(labels) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fx0]")
    # 5 dic (auditor v7): los efectos también bajan solos mientras hay voz, rápido
    # (5 ms), para que ningún golpe tape una palabra aunque caiga encima.
    filt.append("[fx0][vozsc2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=250:makeup=1[fx]")
    # El silencio va al final de las entradas (con -f lavfi delante, no cuenta de a dos).
    zi = len(inputs) // 2
    inputs += ["-f", "lavfi", "-t", str(DUR), "-i", "anullsrc=r=48000:cl=stereo"]
    filt.insert(0, f"[{zi}:a]anull[zero]")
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
