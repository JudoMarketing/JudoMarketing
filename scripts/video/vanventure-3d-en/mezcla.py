#!/usr/bin/env python3
"""Mezcla de «VanVenture MIA 3D»: voz + música + efectos, en su segundo.

- La voz: los 10 clips de «Junior English» en su segundo (tiempos.json, voz.py).
- La música (propia, ElevenLabs, 10 dic, variante 1): tropical y animada,
  termina sola a los 40 s. Baja sola mientras hay voz.
- Cada efecto (hf/assets/audio/sfx/<nombre>.mp3, todos nuevos) cae en la
  acción que suena. Bajan solos bajo la voz para no taparla.
- Con voz sale a -16 LUFS (pico -1.5); con --sin-voz, la cama a -20 LUFS
  para la Biblioteca.

    python3 mezcla.py [--sin-voz]
"""
import json, re, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
DUR = 40.7
OFFSETS = json.loads((AQUI / "tiempos.json").read_text())["offsets"]

# (segundo, efecto, dB, duración máxima o None)
CUES = [
    (2.0, "frena", -9, None),       # la van llega y frena junto al grupo
    (2.78, "puerta", -7, None),     # la puerta corrediza se abre
    (3.50, "swoosh", -13, None),     # entra a la van
    (7.55, "festejo", -11, None),   # los diez festejan
    (10.15, "reloj", -14, None),      # el reloj corre de 10 a 5
    (11.50, "swoosh", -13, None),
    (12.75, "olas", -13, 1.6),      # la playa
    (15.62, "neon", -9, None),      # se encienden las luces de la van
    (19.66, "pin", -9, None),       # las chinchetas caen en el mapa
    (20.12, "pin", -10, None),
    (20.54, "pin", -10, None),
    (20.96, "pin", -9, None),
    (21.70, "moneda", -8, None),     # la moneda gira y se parte (día)
    (25.50, "moneda", -9, None),     # y de noche
    (28.15, "nevera", -8, None),    # la nevera y la lata
    (32.25, "swoosh", -16, None),    # antes de «Nobody» (auditor v3)
    (33.65, "foto", -16, None),     # el flash del teléfono de la de amarillo (bajo: va sobre «drives»)
    (35.80, "sello", -15, None),      # el sello del reembolso
    (36.60, "pasa", -8, None),       # la van pasa hacia el atardecer
    (37.65, "logo", -10, None),     # entra el logo, después de «before.»
]


def inicio(f):
    """Segundo donde empieza a sonar el efecto (salta el silencio del principio)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "silencedetect=noise=-40dB:d=0.02", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[0-9.]+)", r)
    e = re.search(r"silence_end: ([0-9.]+)", r)
    if m and e and float(m.group(1)) <= 0.01:
        return min(float(e.group(1)), 0.4)
    return 0.0


def ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def main():
    con_voz = "--sin-voz" not in sys.argv
    sfx = A / "sfx"
    out = A / ("mezcla.wav" if con_voz else "mezcla-sin-voz.wav")
    inputs, filt = [], []
    for i, o in enumerate(OFFSETS):
        inputs += ["-i", str(A / f"voz-{i + 1:02d}.mp3")]
        ms = int(round(o * 1000))
        filt.append(f"[{len(inputs)//2 - 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
    filt.append("[zero]asplit=2[z1][z2]")
    filt.append("[z1]" + "".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=3[voz][vozsc][vozsc2]")
    inputs += ["-i", str(A / "musica-1.mp3")]
    m = len(inputs) // 2 - 1
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=out:st={DUR - 0.8}:d=0.8,volume=-16dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=500:makeup=1[mus]")
    labels = []
    for k, (t, name, db, dmax) in enumerate(CUES):
        f = sfx / f"{name}.mp3"
        inputs += ["-i", str(f)]
        idx = len(inputs) // 2 - 1
        ms = int(round(t * 1000))
        ini = inicio(f)
        trim = f",atrim={ini}:{ini + dmax},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, dmax - 0.25)}:d=0.25" if dmax else f",atrim={ini},asetpts=PTS-STARTPTS"
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim},volume={db}dB,adelay={ms}|{ms}[s{k}]")
        labels.append(f"[s{k}]")
    filt.append("[z2]" + "".join(labels) + f"amix=inputs={len(labels) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fx0]")
    filt.append("[fx0][vozsc2]sidechaincompress=threshold=0.015:ratio=6:attack=5:release=250:makeup=1[fx]")
    zi = len(inputs) // 2
    inputs += ["-f", "lavfi", "-t", str(DUR), "-i", "anullsrc=r=48000:cl=stereo"]
    filt.insert(0, f"[{zi}:a]anull[zero]")
    if con_voz:
        filt.append("[voz]volume=2dB[vozf]")
        filt.append(f"[vozf][mus][fx]amix=inputs=3:normalize=0,atrim=0:{DUR}[pre]")
        filt.append("[pre]loudnorm=I=-16:TP=-1.5:LRA=11[out]")
    else:
        filt.append("[voz]anullsink")
        filt.append(f"[mus][fx]amix=inputs=2:normalize=0,atrim=0:{DUR}[pre]")
        filt.append("[pre]loudnorm=I=-20:TP=-3.0:LRA=11[out]")
    tmp = A / "_mezcla_pre.wav"
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ar", "48000", "-ac", "2", str(tmp)])
    lim = 0.79 if con_voz else 0.7
    ff(["-i", str(tmp), "-af", f"alimiter=limit={lim}:level=false", "-ar", "48000", str(out)])
    tmp.unlink()
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    resumen = [l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))]
    print(out, *resumen[-3:], sep="\n")


if __name__ == "__main__":
    main()
