#!/usr/bin/env python3
"""Voz de «Judo Marketing: plan Citas» «Dos recibos» (inglés, voz v6 de «Junior English»): pone cada clip en su segundo.

Tomas: hf/assets/audio/voz-tomas-v6/NN-a.mp3 y NN-b.mp3 (v14; antes voz-tomas-v5) (eleven_v4, voz
«Junior v2», un clip por escena, dos tomas; la voz no va a git). Las elegidas
y los tiempos por palabra de ElevenLabs están en voz-palabras-eleven.json
(bloque «v6»; la v5 y la v1 quedan como historia).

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
TOMAS = A / "voz-tomas-v6"   # v14: voz pareja ([confident], stability 0.7); la v5 queda como historia
OBJ = -24.0
INICIO = 0.12          # la primera palabra entra aquí (el gancho ya se mueve desde el cuadro 0)
# v6 (22 dic): sin huecos muertos entre clips (dirección y auditoría de la v5:
# 47.4 s contra unos 40). Silencio entre clips (fin de la última palabra ->
# primera del siguiente); un poco más antes del precio y de la dirección.
HUECO = 0.14
# v7: antes de «¿El precio?» entra el recibo enorme, las tijeras lo cortan (el «snip»
# seco) y queda medio segundo de silencio: 0.1 + 0.85 + 0.5 s desde el fin del clip 06.
# v9 (dirección y auditoría de la v8): sin huecos sin voz. El clip 07 entra 0.4 s después del 06 (el «snip»
# cae en ese respiro) y el 08 justo al terminar el 07; APROBADO sigue en pantalla mientras empieza el 08.
HUECO_ESP = {"03": 0.24, "06": 0.6, "07": 1.1, "09": 0.14}   # EN: el 06 entra 0.6 s después (las fichas de los calendarios quedan quietas 1 s); el 07, 1.1 s (el «snip» y 0.4 s antes de «The price»)
# (español) v11: el 03 entra 0.1 s más tarde («Las» no pisa «lado.»); v12: el 07 0.5 s más tarde (cabe el tijeretazo después de «texto»)
COLA = 1.3             # v9: el cierre queda quieto desde que se subraya la dirección; 1.4 s después de la última palabra
# El gancho a 1.05 como máximo (v5 iba a 1.12); los demás, como estaban (no se acelera más).
ATEMPO = {k: 1.05 for k in ["01", "02", "03", "04", "05", "06", "07", "08", "09"]}   # v14: el mismo ritmo en todos los clips (la dirección incluida): nada sube ni baja
# Pausas largas dentro de una toma que se acortan (voz.md: «se acorta una pausa
# larga dentro del silencio»): clip -> [(palabra después de la que va la pausa, pausa que queda en s)].
# Se quita solo silencio medido (-45 dB), del medio, con fundidos de 10 ms.
PAUSAS = {"01": [(6, 0.26)], "02": [(8, 0.28)], "04": [(4, 0.26)], "07": [(1, 0.32), (3, 0.28)], "08": [(4, 0.26)]}   # EN v6: solo las pausas largas de las tomas en inglés (0.34 a 0.43 s)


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


def silencios(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-45dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    return list(zip([float(x) for x in re.findall(r"silence_start: ([0-9.]+)", r)], [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", r)]))


def cortes(k, src, w):
    """Tramos de silencio que se quitan (segundos de la toma) para acortar las pausas de PAUSAS."""
    out = []
    sil = silencios(src)
    for i, queda in PAUSAS.get(k, []):
        a, b = w[i][2], w[i + 1][1]
        s = [x for x in sil if x[0] < b and x[1] > a]
        if not s:
            continue
        s0, s1 = s[0]
        quita = (s1 - s0) - queda
        if quita > 0.04:
            m = (s0 + s1) / 2
            out.append((round(m - quita / 2, 3), round(m + quita / 2, 3)))
    return out


def clips():
    """Los clips que entran, según opciones.json."""
    op = json.loads((AQUI / "opciones.json").read_text())
    d = json.load(open(AQUI / "voz-palabras-eleven.json"))["v6"]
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
        cs = cortes(k, src, w)
        def mueve(x):  # segundo de la toma -> segundo después de quitar los cortes
            return x - sum(min(max(x - c0, 0), c1 - c0) for c0, c1 in cs)
        w = [[txt, mueve(a), mueve(b)] for txt, a, b in w]
        if i > 0:
            t = fin_anterior + HUECO_ESP.get(k, HUECO)
        off = round(t - 0.02, 3)
        offsets[k] = off
        for txt, a, b in w:
            palabras.append({"clip": n, "w": txt, "a": round(off + (a - ini) / at, 3), "b": round(off + (b - ini) / at, 3)})
        fin_anterior = off + (min(w[-1][2], mueve(cola_real(src)) + 0.04) - ini) / at
        gain = OBJ - lufs(src)
        out = A / f"voz-{k}.mp3"
        tempo = f",atempo={at}" if at != 1.0 else ""
        # Tramos que quedan (sin los cortes), cada uno con fundidos de 10 ms, y se pegan.
        bordes = [0.0] + [x for c in cs for x in c] + [None]
        tramos = [(bordes[j], bordes[j + 1]) for j in range(0, len(bordes), 2)]
        fc = []
        for j, (a, b) in enumerate(tramos):
            tr = f"atrim=start={a}" + (f":end={b}" if b else "")
            fi = ",afade=t=in:d=0.01" if j else ""
            fo = f",areverse,afade=t=in:d=0.01,areverse" if b else ""
            fc.append(f"[0:a]{tr},asetpts=PTS-STARTPTS{fi}{fo}[t{j}]")
        fc.append("".join(f"[t{j}]" for j in range(len(tramos))) + f"concat=n={len(tramos)}:v=0:a=1,atrim=start={ini},asetpts=PTS-STARTPTS{tempo},afade=t=in:d=0.005,volume={gain:.2f}dB,alimiter=limit=0.94:level=false[o]")
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-filter_complex", ";".join(fc), "-map", "[o]",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        print(f"voz-{k} toma {tomas[k]} x{at} cortes {cs}  entra {off:6.2f}  fin {fin_anterior:6.2f}  -> {lufs(out):.1f} LUFS")
    dur = round(fin_anterior + COLA, 2)
    json.dump({"duracion": dur, "recordatorio": bool(op.get("recordatorio", True)), "clips": ks, "offsets": offsets, "palabras": palabras},
              open(AQUI / "tiempos.json", "w"), ensure_ascii=False, indent=1)
    print("duración", dur, "· recordatorio", op.get("recordatorio", True))


if __name__ == "__main__":
    main()
