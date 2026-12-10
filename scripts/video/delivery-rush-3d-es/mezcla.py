#!/usr/bin/env python3
"""Mezcla de «Delivery Rush Florida 3D»: voz + música + efectos, en su segundo.

- La voz: los 13 clips de «Junior v2» en su lugar (offsets de tiempos.json,
  que escribe voz.py).
- La música (propia, ElevenLabs, 9 dic) baja sola mientras hay voz
  (sidechain) y sube en los huecos.
- Cada efecto (hf/assets/audio/sfx/<nombre>-<n>.mp3, todos nuevos: ninguno es
  de Behind) entra en su segundo (CUES). Los efectos bajan solos bajo la voz.
- Con voz sale a -16 LUFS (pico -1.5) y la voz 2 dB arriba; con --sin-voz,
  la cama a -20 LUFS (pico -3) para la Biblioteca.

    python3 mezcla.py [variante_de_musica] [--sin-voz]
"""
import json, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
_T = json.load(open(AQUI / "tiempos.json"))
DUR = _T["duracion"]
OFFSETS = _T["offsets"]

# (segundo, efecto, variante, dB, duración máxima o None). Los segundos salen
# de lo que pasa en cada escena (informes de los agentes de escenas).
CUES = [
    # 1 · calle: el reloj crece sobre la caja y suena
    (1.43, "pop", 1, -20, None), (1.98, "reloj", 1, -22, 1.2),
    # corte y 2 · vehículos: cartel, «FLORIDA», moto, auto y van frenan en su palabra
    (3.15, "swoosh", 1, -16, None), (3.64, "pop", 2, -20, None), (4.55, "pop", 1, -22, None),
    (5.0, "moto", 1, -20, None), (6.08, "auto", 1, -21, None), (6.12, "van", 1, -22, None),
    # 3 · oferta: el cartel se clava
    (11.42, "estaca", 1, -16, None),
    # 4 · evalúan: ruta, fichas, cámara, palomita y contraoferta
    (12.6, "swoosh", 2, -24, None), (14.58, "pop", 1, -21, None), (15.7, "reloj", 2, -23, 0.9), (16.5, "pop", 2, -21, None),
    (17.05, "swoosh", 1, -22, None), (18.42, "check", 1, -18, None), (19.56, "pop", 1, -20, None),
    # 5 · motivado: visor y arranque
    (22.8, "pop", 2, -20, None), (24.9, "moto", 2, -14, None),
    # 6 · pago: caja, billetes, tarjeta, candado, clic y palomita
    (26.62, "swoosh", 2, -24, None), (29.0, "billetes", 1, -16, None), (31.3, "pop", 1, -20, None),
    (31.75, "estaca", 2, -22, None), (33.92, "candado", 1, -16, None), (34.5, "check", 2, -18, None),
    # 7 · chat: globos y el muro que baja
    (36.2, "chat", 1, -18, None), (37.35, "chat", 2, -18, None), (38.12, "cortina", 2, -24, 1.0), (38.95, "chat", 1, -20, None),
    # 8 · local: el local se enciende, monedas y la torre cierra
    (41.75, "pop", 2, -20, None), (44.2, "monedas", 1, -18, None), (45.4, "monedas", 2, -20, None), (46.55, "cortina", 1, -20, None),
    # 9 · ganancia: moneda gira, se parte, 85 %, frasco, propinas y 100 %
    (49.25, "swoosh", 1, -20, None), (50.45, "pop", 1, -20, None), (51.6, "pop", 2, -21, None),
    (53.95, "pop", 1, -21, None), (54.5, "monedas", 2, -18, None), (55.0, "monedas", 1, -20, None), (55.5, "check", 1, -18, None),
    # 10 · eliges: toca la tarjeta, las demás se apartan, el reloj llega a sus manos
    (57.88, "pop", 2, -20, None), (58.15, "swoosh", 2, -23, None), (59.3, "swoosh", 1, -23, None), (60.2, "reloj", 1, -24, 0.8),
    # 11 · caminos: la cámara cruza, monedas, palomita y se abre
    (65.85, "swoosh", 1, -18, None), (67.1, "monedas", 1, -19, None), (67.8, "monedas", 2, -21, None), (69.25, "check", 2, -18, None), (69.85, "swoosh", 2, -22, None),
    # 12 · llamado: botones, pancarta, empuje al logo, cierre y la web
    (72.06, "pop", 1, -18, None), (73.98, "pop", 2, -18, None), (75.75, "swoosh", 2, -20, None), (77.5, "swoosh", 1, -22, None),
    (78.4, "moto", 1, -18, None), (81.9, "pop", 1, -16, None),
]


# Auditor v3 (10 dic): estos efectos cuentan algo (el cartel se clava, la moto
# arranca, los billetes, el candado, el muro que baja) y caen sobre una palabra
# a propósito. Con la compresión fuerte bajaban a -60 dB y no se oían. Van por
# un bus aparte que baja poco bajo la voz (ratio 2) y suben 3 dB.
CLAVE = {11.42, 24.9, 29.0, 33.92, 38.12}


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
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    con_voz = "--sin-voz" not in sys.argv
    musica = int(args[0]) if args else 1
    sfx = A / "sfx"
    out = A / ("mezcla.wav" if con_voz else "mezcla-sin-voz.wav")
    inputs, filt = [], []
    # Voz
    for i, o in enumerate(OFFSETS):
        inputs += ["-i", str(A / f"voz-{i + 1:02d}.mp3")]
        ms = int(round(o * 1000))
        filt.append(f"[{len(inputs)//2 - 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
    # Ancla de silencio desde 0 en cada amix (4 dic, 4.ª pasada): sin ella amix
    # empieza a contar desde el primer sonido y corría toda la pista. Los efectos
    # sonaban 0.93 s antes de tiempo (el primero está en 0.93) y la voz 0.3 s antes.
    filt.append("[zero]asplit=3[z1][z2][z3]")
    filt.append("[z1]" + "".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=4[voz][vozsc][vozsc2][vozsc3]")
    # Música con fundidos y baja bajo la voz
    inputs += ["-i", str(sfx / f"musica-{musica}.mp3")]
    m = len(inputs) // 2 - 1
    # La música dura 90 s: se corta en DUR con un fundido de salida de 2.2 s.
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.6,afade=t=out:st={DUR - 2.2}:d=2.2,volume=-15dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=700:makeup=1[mus]")
    # Efectos
    labels, claves = [], []
    for k, (t, name, var, db, dmax) in enumerate(CUES):
        f = sfx / f"{name}-{var}.mp3"
        if not f.exists():
            print("falta", f.name); continue
        inputs += ["-i", str(f)]
        idx = len(inputs) // 2 - 1
        ms = int(round(t * 1000))
        ini = inicio(f)
        trim = f",atrim={ini}:{ini + dmax},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, dmax - 0.25)}:d=0.25" if dmax else f",atrim={ini},asetpts=PTS-STARTPTS"
        clave = t in CLAVE
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim},volume={db + (3 if clave else 0)}dB,adelay={ms}|{ms}[s{k}]")
        (claves if clave else labels).append(f"[s{k}]")
    filt.append("[z2]" + "".join(labels) + f"amix=inputs={len(labels) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fx0]")
    # 5 dic (auditor v7): los efectos también bajan solos mientras hay voz, rápido
    # (5 ms), para que ningún golpe tape una palabra aunque caiga encima.
    filt.append("[fx0][vozsc2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=250:makeup=1[fxa]")
    filt.append("[z3]" + "".join(claves) + f"amix=inputs={len(claves) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fk0]")
    filt.append("[fk0][vozsc3]sidechaincompress=threshold=0.03:ratio=2:attack=5:release=250:makeup=1[fk]")
    filt.append("[fxa][fk]amix=inputs=2:normalize=0[fx]")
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
    # Segunda pasada: limitador de pico (-1.6 dB con voz, -3 dB la cama).
    # Auditor v2: con 0.84 salía -1.4 dBTP (true peak); 0.79 deja margen.
    lim = 0.79 if con_voz else 0.7
    ff(["-i", str(tmp), "-af", f"alimiter=limit={lim}:level=false", "-ar", "48000", str(out)])
    tmp.unlink()
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    resumen = [l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))]
    print(out, *resumen[-3:], sep="\n")


if __name__ == "__main__":
    main()
