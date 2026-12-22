#!/usr/bin/env python3
"""Mezcla de «Judo Marketing: plan Citas» v5 «Dos recibos»: voz + música + efectos.

El mismo archivo sirve para español e inglés: los efectos se ponen en los
momentos de eventos.json (escenas.py), que salen de las palabras de la voz, y
en los toques de la grabación real (sitio.json).

- La voz: un clip por escena en su lugar (offsets de tiempos.json, voz.py).
  Si opciones.json quita el recordatorio, el clip 06 y sus efectos no entran.
- La música (propia, ElevenLabs, 21 dic) va baja y baja sola bajo la voz.
- Los efectos (hf/assets/audio/sfx/<nombre>-<n>.mp3): la impresora térmica
  larga («brrrt», nueva del 22 dic) en el gancho, «imprime» en cada renglón de
  los recibos cortos, «tijera» (nueva) en el corte, «sello» en DISEÑO $0 y en
  APROBADO, «toque» en cada toque del sitio real. Cada uno se lleva a -20 LUFS
  y entra con su nivel; la pista de efectos baja sola bajo la voz (5 ms).
- Sale a -16 LUFS con pico real bajo -1 dBTP.

    python3 mezcla.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
SFX = A / "sfx"
_T = json.load(open(AQUI / "tiempos.json"))
DUR = _T["duracion"]
OFFSETS = _T["offsets"]
E = json.load(open(AQUI / "eventos.json"))
SITIO = json.load(open(AQUI / "sitio.json"))
TOQ = [SITIO["t0"] + q["t"] for q in SITIO["toques"]]

# (momento, desfase, efecto, variante, dB sobre -20 LUFS, duración máxima o None)
CUES = [
    # 1 y 2. La impresora térmica no para (dos tomas de 5 s seguidas) y se apaga al cortar
    (0.0, 0, "brrrt", 1, -9, 5.0), (4.9, 0, "brrrt", 2, -13, E["c3"] + 0.3 - 4.9),
    # 3. Entra el papel; el plumón tacha
    (E["c3"], 0, "desliza", 1, -12, None), (E["toca"], -0.05, "desliza", 2, -6, None),
    # 4. Entra el sitio real; el sello DISEÑO $0; el toque en «Book an appointment»
    (E["c4"], 0, "desliza", 2, -12, None), (E["hacemos"], 0.45, "sello", 2, -4, None), (TOQ[0], -0.02, "toque", 1, -6, None),
    # 5. Se centra el teléfono; toques en el 22 y en 11:00 AM; el reloj; el recibo corto; los dos calendarios
    (E["c5"], 0, "desliza", 1, -12, None), (TOQ[1], -0.02, "toque", 2, -6, None), (TOQ[2], -0.02, "toque", 1, -5, None),
    (E["reloj"], 0.12, "ding", 1, -9, None), (E["reloj"], 0.6, "imprime", 1, -5, 0.9),
    (E["calendario"], -0.2, "ding", 2, -14, None), (E["calendario"], -0.05, "ding", 3, -14, None),
    # 7. Entra el recibo largo; tijeras; el corto imprime renglón por renglón; APROBADO
    (E["c7"], 0, "desliza", 2, -12, None), (E["corte"], -0.06, "tijera", 1, -3, None),
    *[(t0, 0, "imprime", 1 + (i % 2), -5, max(0.25, (b - a) / 240 + 0.05)) for i, (t0, a, b) in enumerate(E["imp7"])],
    (E["apruebas"], 0.12, "sello", 1, -3, None),
    # 8. Día 1, día 2 y el borrador listo
    (E["c8"], 0, "desliza", 1, -12, None), (E["formulario"], 0, "teclea", 1, -10, 0.7), (E["dias"], 0.12, "correo", 1, -7, None),
    # 9. Cierre
    (E["c9"], 0, "desliza", 2, -12, None), (E["c9"], 0.62, "ding", 3, -8, None),
]
if E.get("recordatorio") and "c6" in E:
    CUES += [(E["c6"], 0, "desliza", 1, -12, None), (E["c6"], 0.45, "ding", 2, -7, None)]
# Efectos que cuentan algo: bajan poco bajo la voz.
CLAVE = {"sello", "tijera"}


def medir(f, filtro):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", filtro, "-f", "null", "-"], capture_output=True, text=True).stderr


def lufs(f):
    r = medir(f, "ebur128")
    v = float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])
    return v if v > -70 else -40.0


def inicio(f):
    """Segundo donde empieza a sonar el efecto (salta el silencio del principio)."""
    r = medir(f, "silencedetect=noise=-45dB:d=0.02")
    m = re.search(r"silence_start: (-?[0-9.]+)", r)
    e = re.search(r"silence_end: ([0-9.]+)", r)
    if m and e and float(m.group(1)) <= 0.01:
        return min(float(e.group(1)), 0.5)
    return 0.0


def ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def main():
    out = A / "mezcla.wav"
    inputs, filt = [], []
    for i, (k, o) in enumerate(sorted(OFFSETS.items())):
        inputs += ["-i", str(A / f"voz-{k}.mp3")]
        ms = int(round(o * 1000))
        filt.append(f"[{len(inputs)//2 - 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
    # Ancla de silencio desde 0 en cada amix (CEREBRO, «todos los efectos sonaban 0.93 s antes»).
    filt.append("[zero]asplit=3[z1][z2][z3]")
    filt.append("[z1]" + "".join(f"[v{i}]" for i in range(len(OFFSETS))) + f"amix=inputs={len(OFFSETS) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=4[voz][vozsc][vozsc2][vozsc3]")
    # Música: fundidos, se hunde 9 dB en el negro (c6 -> c7) y baja sola bajo la voz.
    musica = SFX / "musica-1.mp3"
    inputs += ["-i", str(musica)]
    m = len(inputs) // 2 - 1
    g = -20 - lufs(musica) - 8          # la cama queda unos 8 dB por debajo de los efectos
    g -= 3                               # v5: más baja y espaciada
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},afade=t=in:st=0:d=0.3,afade=t=out:st={DUR - 2.0}:d=2.0,volume={g:.2f}dB[mus0]")
    filt.append("[mus0][vozsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=300:makeup=1[mus]")
    labels, claves = [], []
    for k, (t, dt, name, var, db, dmax) in enumerate(CUES):
        f = SFX / f"{name}-{var}.mp3"
        inputs += ["-i", str(f)]
        idx = len(inputs) // 2 - 1
        ms = int(round((t + dt) * 1000))
        ini = inicio(f)
        gain = -20 - lufs(f) + db
        trim = f",atrim={ini}:{ini + dmax},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, dmax - 0.2)}:d=0.2" if dmax else f",atrim={ini},asetpts=PTS-STARTPTS"
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim},volume={gain:.2f}dB,adelay={ms}|{ms}[s{k}]")
        (claves if name in CLAVE else labels).append(f"[s{k}]")
    filt.append("[z2]" + "".join(labels) + f"amix=inputs={len(labels) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fx0]")
    filt.append("[fx0][vozsc2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=250:makeup=1[fxa]")
    filt.append("[z3]" + "".join(claves) + f"amix=inputs={len(claves) + 1}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[fk0]")
    filt.append("[fk0][vozsc3]sidechaincompress=threshold=0.03:ratio=3:attack=5:release=250:makeup=1[fk]")
    filt.append("[fxa][fk]amix=inputs=2:normalize=0[fx]")
    zi = len(inputs) // 2
    inputs += ["-f", "lavfi", "-t", str(DUR), "-i", "anullsrc=r=48000:cl=stereo"]
    filt.insert(0, f"[{zi}:a]anull[zero]")
    filt.append("[voz]volume=2dB,asplit=2[vozf][vozp]")
    filt.append("[fx]asplit=2[fxm][fxp]")
    filt.append(f"[vozf][mus][fxm]amix=inputs=3:normalize=0,atrim=0:{DUR}[pre]")
    filt.append("[pre]loudnorm=I=-16:TP=-2:LRA=11[out]")
    tmp = A / "_mezcla_pre.wav"
    # Las pistas sueltas de voz y efectos (mismo nivel relativo) para medir efectos contra voz.
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ar", "48000", "-ac", "2", str(tmp),
        "-map", "[vozp]", "-ar", "48000", str(A / "_voz.wav"), "-map", "[fxp]", "-ar", "48000", str(A / "_fx.wav")])
    # Segunda pasada: se corrige lo que loudnorm dejó corto y un limitador deja el pico real bajo -1.5 dBTP.
    g = -16.0 - lufs(tmp)
    for k in range(4):
        ff(["-i", str(tmp), "-af", f"volume={g + 0.1:.2f}dB,alimiter=limit=0.79:level=false", "-ar", "48000", str(out)])
        dif = -16.0 - lufs(out)
        if abs(dif) < 0.15:
            break
        g += dif
    tmp.unlink()
    r = medir(out, "ebur128=peak=true")
    print(out, *[l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))][-3:], sep="\n")


if __name__ == "__main__":
    main()
