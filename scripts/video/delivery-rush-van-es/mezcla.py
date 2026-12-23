#!/usr/bin/env python3
"""Mezcla de «Delivery Rush: el camión se fue»: voz + música + efectos, en su segundo.

- La voz: los 11 clips de «Junior v2» en su lugar (offsets de tiempos.json,
  que escribe voz.py).
- La música (propia, ElevenLabs, 23 dic, comedia con pizzicato y groove latino) baja sola mientras hay voz
  (sidechain) y sube en los huecos.
- Cada efecto (hf/assets/audio/sfx/<nombre>-<n>.mp3, todos nuevos de este
  video) entra en su segundo (CUES). Los efectos bajan solos bajo la voz.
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

# (segundo, efecto, variante, dB de pico, duración máxima o None). Cada efecto se
# lleva primero a pico 0 dB (NIVEL) y el dB de aquí es el pico con que entra.
_V = {k: v for k, v in json.loads((AQUI / "hf/assets/js/voz-t.js").read_text().split("window.VOZ = ")[1].rstrip().rstrip(";"))["p"].items()}
W = lambda c, i: _V[str(c)][i][1]
F = lambda c, i: _V[str(c)][i][2]
R = lambda x: round(x, 2)
CUES = [
    # 1 el camión se va
    (0.0, "camion", 2, -13, 1.9), (1.62, "vuelo", 1, -24, 0.6),
    # 2 la vela se apaga y nadie vino
    (R(W(2, 4) - 0.35), "vela", 2, -12, None),
    # 3 se abre el techo, vuela al mapa, baja a Rosa, la puerta baja
    (R(W(3, 0) + 0.02), "puf", 2, -20, None), (R(W(3, 3) - 0.15), "vuelo", 1, -15, None), (R(W(3, 5)), "vuelo", 2, -18, None), (R(W(3, 7)), "persiana", 2, -12, 1.1),
    # 4 el regalo tiembla y sale el ninja; cae con humo
    (R(W(4, 0) + 0.05), "regalo", 1, -11, None), (11.05, "puf", 2, -17, None),
    # 5 la caja cae en la moto, la moto se aplasta, dos vanes en el humo y la tercera con bocina
    (R(W(5, 0) + 0.4), "caja", 1, -12, None), (R(W(5, 2) + 0.08), "acordeon", 1, -13, None), (R(W(5, 4) + 0.02), "puf", 1, -13, None), (R(W(5, 6) + 0.05), "puf", 2, -13, None), (R(W(5, 8) + 0.05), "van", 1, -14, 0.95), (R(W(5, 10) + 0.55), "caja", 2, -20, None),
    # 6 un «ding» por milla, el papel, las filas y el total
    *[(R(16.7 + 0.06 + i * 0.36), "moneda", 1 + i % 2, -19, None) for i in range(5)],
    (R(W(6, 5) - 0.1), "vuelo", 2, -21, None), (R(W(6, 7)), "moneda", 2, -20, None), (R(W(6, 9)), "moneda", 1, -20, None), (R(W(6, 11)), "moneda", 2, -20, None), (R(W(6, 13) + 0.05), "caja", 1, -11, None),
    # 7 dos correas, la van arranca y el ninja rueda; se rompe la escoba de Rosa
    (22.62, "correa", 2, -13, None), (R(F(7, 3) - 0.35), "correa", 1, -12, None), (R(W(7, 5) - 0.1), "camion", 1, -16, 1.0), (R(W(7, 5) + 0.25), "rueda", 1, -11, None), (R(F(7, 6) - 0.25), "escoba", 1, -9, None),
    # 8 carrera y frenazo
    (R(W(8, 0)), "vuelo", 1, -18, None), (R(W(8, 1) + 0.55), "camion", 2, -18, 1.3), (R(F(8, 4) - 0.2), "freno", 2, -11, None), (28.86, "moneda", 1, -14, None),
    # 9 la puerta sube
    (R(W(9, 0) - 0.05), "persiana", 1, -12, None), (R(W(9, 1)), "van", 2, -21, 0.6),
    # 10 sorpresa, foto
    (R(W(10, 1)), "fiesta", 1, -12, None), (R(W(10, 5) - 0.2), "foto", 1, -10, None),
    # 11 el cierre y el bucle
    (R(W(11, 0) + 0.05), "puf", 2, -18, None), (R(W(11, 3)), "moneda", 2, -18, None), (38.55, "vuelo", 1, -20, None),
]
# Efectos que cuentan algo y van por el bus que baja poco bajo la voz.
CLAVES = {"camion", "vela", "regalo", "acordeon", "rueda", "escoba", "freno", "fiesta", "foto"}
CLAVE = {c[0] for c in CUES if c[1] in CLAVES}


def nivel(f):
    """Cuántos dB le faltan al efecto para llegar a pico 0 (como mucho 40)."""
    import re
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    return min(40.0, -float(re.search(r"max_volume: (-?[0-9.]+)", r).group(1)))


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
        baja = ""
        filt.append(f"[{len(inputs)//2 - 1}:a]aresample=48000,aformat=channel_layouts=stereo{baja},adelay={ms}|{ms}[v{i}]")
    # Ancla de silencio desde 0 en cada amix (4 dic, 4.ª pasada): sin ella amix
    # empieza a contar desde el primer sonido y corría toda la pista. Los efectos
    # sonaban 0.93 s antes de tiempo (el primero está en 0.93) y la voz 0.3 s antes.
    filt.append("[zero]asplit=3[z1][z2][z3]")
    filt.append("[z1]" + "".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=4[voz][vozsc][vozsc2][vozsc3]")
    # Música con fundidos y baja bajo la voz
    inputs += ["-i", str(sfx / f"musica-{musica}.mp3")]
    m = len(inputs) // 2 - 1
    # La música dura 45 s: se corta en DUR con un fundido corto (0.5 s), para que el bucle no tenga un hueco.
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.05,afade=t=out:st={DUR - 0.5}:d=0.5,volume=-15dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=300:makeup=1[mus]")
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
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim},volume={db + nivel(f) + (2 if clave else 0):.1f}dB,adelay={ms}|{ms}[s{k}]")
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
