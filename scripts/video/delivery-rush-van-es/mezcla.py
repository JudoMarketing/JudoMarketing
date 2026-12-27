#!/usr/bin/env python3
"""Mezcla de «Delivery Rush: ahora también lo grande» (v3): voz + música + efectos, en su segundo.

- La voz: los 15 clips de «Junior v2» en su lugar (offsets de tiempos.json,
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
S = {"vanes": W(3, 2) - 0.08, "mapa": W(4, 0) - 0.08, "cabe": W(5, 0) - 0.08, "palomitas": W(7, 0) - 0.08, "abanico": W(7, 5) - 0.08, "nevera": W(8, 0) - 0.08,
     "buzon": W(9, 0) - 0.08, "calle": W(10, 0) - 0.08, "nave": F(10, 6) + 0.12, "casa": F(11, len(_V["11"]) - 1) - 0.08, "camion": W(12, 0) - 0.12, "lejos": W(13, 0) - 0.08, "trato": W(14, 0) - 0.12, "cierre": W(15, 0) - 0.1, "bucle": DUR - 0.65}  # como cortes.js
_TT = F(14, 0) - 0.2  # el letrero gira de $700 a $400
_TP = W(2, 2) + 0.55
_TE = W(9, 9) + 0.12
_TS = F(5, len(_V["5"]) - 1) - 0.02
CUES = [
    # 1 el camión se va, el portón se cierra
    (0.0, "camion", 2, -25, 1.5), (1.9, "porton", 1, -11, 1.2), (R(F(1, len(_V["1"]) - 1) + 0.28), "moneda", 1, -26, 0.4),
    # 2 la puerta sube y ahí está el ninja
    (R(_TP - 0.1), "persiana", 1, -13, 1.0),
    # 3 tres vanes, una tras otra; la caja brinca
    *[(R(S["vanes"] + x), "van", 1 + i % 2, -16, 0.6) for i, x in enumerate((0.05, 0.32, 0.58))], (R(W(3, 7) - 0.05), "brinco", 1, -25, None), (R(F(3, 7) + 0.03), "bocina", 1, -18, 0.35),
    # 4 el mapa: se abre el techo y vuela hasta Rosa
    (R(S["mapa"] - 0.05), "puf", 2, -21, None), (R(W(4, 3) - 0.3), "vuelo", 1, -16, None),
    # 5 la moto se aplasta, el auto se aplasta
    (R(W(5, 1) + 0.16), "caja", 1, -12, None), (R(W(5, 1) + 0.24), "acordeon", 1, -15, 0.45), (R(W(5, 2) + 0.12), "brinco", 1, -17, None), (R(W(5, 3) + 0.24), "caja", 2, -14, 0.35), (R(W(5, 3) + 0.3), "acordeon", 2, -17, 0.35), (R(_TS), "brinco", 1, -14, None),
    # 6 en la van cabe
    (R(_TS + 0.5), "caja", 1, -12, None), (R(F(6, 3) + 0.02), "moneda", 2, -19, None),
    # 7 cajas como palomitas, y a repartir por el mapa
    *[(R(S["palomitas"] + 0.12 + i * 0.115), ("brinco", "caja")[i % 3 == 2], 1 + (i // 3) % 2 if i % 3 == 2 else 1, -21 + i % 2 * 2, 0.3) for i in range(15)],
    (R(S["abanico"] - 0.05), "vuelo", 2, -18, None), *[(R(S["abanico"] + x), "van", 1 + i % 2, -21, 0.6) for i, x in enumerate((0.05, 0.25, 0.6))], *[(R(S["abanico"] + x), "caja", 2, -18, None) for x in (1.13, 1.38, 1.63)], (R(W(7, 6)), "moneda", 1, -14, None), (R(W(7, 7) + 0.1), "moneda", 2, -21, None),
    # 8 la nevera salta a la casa
    (R(S["nevera"] + 0.85), "brinco", 1, -15, None), (R(W(8, 3) + 0.2), "caja", 1, -12, None), (R(W(8, 3) + 0.55), "brinco", 1, -15, None), (R(F(8, len(_V["8"]) - 1) - 0.42), "caja", 2, -11, None),
    # 9 el sofá no cabe en el buzón: lo escupe y cae en la van
    (R(S["buzon"] + 0.2), "acordeon", 1, -20, None), (R(W(9, 8) - 0.3), "van", 2, -19, 0.7), (R(_TE), "escupe", 1, -21, 0.7), (R(_TE + 0.56), "caja", 1, -11, None), (R(_TE + 0.82), "eructo", 1, -13, None),
    # 10 Rosa espera y la van llega el mismo día
    (R(W(10, 4) - 0.45), "van", 1, -23, 0.95), (R(F(10, 6) + 0.03), "bocina", 1, -17, 0.4),
    # 11 misión cumplida: la nave, la casa y el camión
    (R(S["nave"] - 0.03), "van", 2, -25, 0.5), *[(R(S["nave"] + 0.38 + i * 0.07), "brinco", 1, -25, 0.3) for i in range(6)], (R(S["casa"] - 0.02), "brinco", 1, -16, None), (R(S["casa"] + 0.34), "caja", 1, -11, None), (R(S["casa"] + 0.44), "caja", 2, -14, None), (R(S["casa"] + 0.55), "yei", 1, -16, 1.3),
    (R(S["camion"] + 0.02), "van", 1, -22, 0.45), *[(R(S["camion"] + 0.46 + i * 0.2), "brinco", 1, -20, 0.3) for i in range(5)], (R(F(12, 4) + 0.02), "bocina", 1, -18, 0.35),
    # 12 cien millas: despega, corre y se clava el alfiler con el precio
    (R(S["lejos"] - 0.03), "vuelo", 1, -19, None), (R(S["lejos"] + 0.2), "van", 1, -20, 1.0), (R(S["lejos"] + 1.15), "caja", 2, -13, None), (R(S["lejos"] + 1.22), "moneda", 2, -15, None),
    # 13 el trato: se dan la mano, se tacha el $700 y el letrero gira a $400
    (R(W(14, 0) + 0.1), "caja", 1, -19, None), (R(W(14, 0) + 0.2), "persiana", 1, -24, 0.3), (R(_TT), "puf", 2, -17, None), (R(_TT + 0.3), "moneda", 1, -11, None),
    # 14 el cierre: el grande sí se sube; y el bucle
    (R(W(15, 2) - 0.02), "brinco", 1, -18, None), (R(W(15, 5) + 0.16), "caja", 1, -16, None), (R(F(15, 5) + 0.02), "bocina", 1, -20, 0.4), (R(F(15, 8) + 0.02), "moneda", 2, -15, None), (R(DUR - 0.65), "camion", 1, -21, 0.65),
]
# Efectos que cuentan algo y van por el bus que baja poco bajo la voz.
CLAVES = {"camion", "porton", "acordeon", "escupe", "eructo", "yei", "bocina"}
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
    musica = int(args[0]) if args else 3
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
    # La música (musica-1 alargada con alarga-musica.py) se corta en DUR con un fundido corto (0.5 s), para que el bucle no tenga un hueco.
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.05,afade=t=out:st={DUR - 0.5}:d=0.5,volume=-15dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=300:makeup=1[mus1]")
    # Aire de fondo muy bajo: en los silencios de la canción el sonido caía a -54 dB y parecía un corte (auditor v2).
    filt.append(f"anoisesrc=color=brown:amplitude=0.04:sample_rate=48000:duration={DUR}:seed=7,highpass=f=90,lowpass=f=1800,aformat=channel_layouts=stereo[aire]")
    filt.append("[mus1][aire]amix=inputs=2:normalize=0[mus]")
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
        filt.append("[pre]loudnorm=I=-21:TP=-3.0:LRA=11[out]")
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
