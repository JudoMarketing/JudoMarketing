#!/usr/bin/env python3
"""Mezcla de «Delivery Rush: clientes»: voz + música + efectos, en su segundo.

- La voz: los 13 clips de «Junior v2» en su lugar (offsets de tiempos.json,
  que escribe voz.py).
- La música (propia, ElevenLabs, 18 dic, latin funk de caricatura) baja sola mientras hay voz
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

# (segundo, efecto, variante, dB, duración máxima o None). Los segundos salen
# de lo que pasa en cada escena (informes de los agentes de escenas, 17 dic).
CUES = [
    # flores: el ramo cae (0.24) y la moto acelera; perdido: radar con ping (2.42), la caja salta (3.56) y la maleta se cierra (4.04)
    (0.0, "petalos", 1, -20, 1.6), (0.4, "wheelie", 2, -26, None),
    (1.95, "radar", 1, -18, 1.2), (3.56, "burbuja", 2, -22, None), (4.04, "maleta", 1, -16, None),
    # ninja: aterriza con humo (5.12), patada «¡PAF!» (5.92), wheelie (6.8), el aburrido cae en el seto (8.24)
    (5.12, "humo", 2, -18, None), (5.92, "patada", 1, -18, None), (6.74, "maleta", 2, -22, None), (6.94, "wheelie", 1, -14, None), (8.24, "patada", 2, -22, 0.6),
    # abandonada: la caja rebota, la X, nuestro conductor llama
    (9.95, "maleta", 2, -20, None), (10.2, "equis", 1, -16, None), (11.6, "llamada", 1, -24, 0.7), (12.45, "burbuja", 2, -20, None), (12.72, "guino", 1, -20, None),
    # motivado: el 85 %, los puños y arranca
    (14.39, "burbuja", 1, -22, None), (16.93, "guino", 2, -20, None), (17.58, "wheelie", 1, -16, None),
    # foto: dos flashes y el check
    (19.24, "flash", 1, -16, None), (20.18, "flash", 2, -16, None), (20.54, "guino", 1, -22, None),
    # contacto: globos, pausa, se voltea y guiña
    (21.0, "burbuja", 1, -24, None), (21.9, "burbuja", 2, -24, None), (22.56, "burbuja", 1, -24, None), (23.1, "burbuja", 2, -28, None), (24.62, "guino", 1, -16, None),
    # oferta: $2 / milla y enviar
    (26.77, "burbuja", 2, -20, None), (27.45, "burbuja", 1, -22, None),
    # contra: llega la oferta, la caja pesada cae, $4 / milla y la sonrisa
    (28.95, "burbuja", 1, -22, None), (31.0, "burbuja", 1, -24, None), (31.3, "guino", 2, -20, None), (32.38, "burbuja", 2, -20, None), (32.78, "guino", 2, -22, None),
    # decides: llega, «No», la oferta aceptada y el pulgar
    (33.72, "burbuja", 1, -22, None), (34.84, "equis", 2, -22, None), (37.92, "burbuja", 2, -20, None), (38.1, "guino", 1, -20, None),
    # local: pedir, frenazo, caballito, el barrio se enciende y la torre se apaga
    (39.36, "burbuja", 1, -20, None), (39.5, "wheelie", 2, -18, None), (40.66, "maleta", 1, -22, None), (40.75, "wheelie", 1, -16, None),
    (42.6, "petalos", 2, -22, None), (43.9, "humo", 2, -20, 0.8), (44.16, "patada", 2, -24, None), (44.9, "torre", 1, -18, None),
    # síguenos: aterriza, toca «Seguir», «Siguiendo» y el humo
    (45.55, "maleta", 2, -18, None), (48.33, "burbuja", 2, -18, None), (48.43, "guino", 2, -20, None), (50.78, "humo", 1, -14, None),
]


# Efectos que cuentan algo y van por el bus que baja poco bajo la voz.
CLAVE = {4.04, 5.92, 6.94, 10.2, 17.58, 24.62, 44.16, 50.78}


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
    # La música dura 74 s: se corta en DUR con un fundido de salida de 2.2 s.
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.6,afade=t=out:st={DUR - 2.2}:d=2.2,volume=-15dB[mus0]")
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
