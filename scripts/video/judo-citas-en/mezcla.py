#!/usr/bin/env python3
"""Mezcla de «Judo Marketing: plan Citas»: voz + música + efectos, en su segundo.

Copiado de delivery-rush-clientes-es/mezcla.py. El mismo archivo sirve para
español e inglés: los efectos se ponen en los momentos de eventos.json
(escenas.py), que salen de las palabras de la voz.

- La voz: los 10 clips en su lugar (offsets de tiempos.json, voz.py).
- La música (propia, ElevenLabs eleven_music_v2_5, 21 dic) baja sola bajo la
  voz (sidechain) y se hunde en el negro de «¿Y cuánto pagas?».
- Cada efecto (hf/assets/audio/sfx/<nombre>-<n>.mp3, todos nuevos de este
  video) se lleva a -20 LUFS y entra en su momento (CUES) con su nivel. La
  pista de efectos baja sola bajo la voz (ataque de 5 ms).
- Sale a -16 LUFS con pico -1.5 dBTP.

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

# (momento, desfase, efecto, variante, dB sobre -20 LUFS, duración máxima o None)
# Los tiempos son los mismos que usa video.js (v2): el gancho con tiempos fijos,
# los toques de la grabación (sitio.json), las citas cada 0.3 s y el recibo que
# empieza a imprimirse mientras se pregunta.
SITIO = json.load(open(AQUI / "sitio.json"))
TOQUES = [E["c3"] + q["t"] for q in SITIO.get("toques", [])]
# v3: los mismos tiempos que video.js (empujes entre escenas, citas cada 0.3 s,
# el recibo de cinco renglones, el correo que entra y se abre).
T4 = [E["c4"] + 0.3 + i * 0.3 for i in range(4)]     # las cuatro citas
B2, B3, TIEMBLA = E["b2"], E["b3"], E["tiembla"]      # v6: el chat del gancho sigue la voz (igual que video.js)
T_SMS = E["c5"] + 0.5
IMP = E["imp"]                                        # v4: los cinco renglones del recibo (escenas.py)
T_EMP = E["precio_fuera"]                             # v5: «Your $60/mo starts» empuja al precio (igual que video.js)
T_OK = E["ok"]                                        # v6: el sello APPROVED (escenas.py, igual que video.js)
T_CORREO, T_ABRE = E["tu9"] - 0.35, E["llega9"] + 0.15
CUES = [
    # 1. chat: sale «Can you confirm?», sale «Hello?», el teléfono vibra.
    # v5 (auditoría de la v4): el toque de 0.3 s pisaba «It's» (8 dB sobre la voz):
    # ahora va bajo la voz, igual que el de «Hello?».
    (B2, 0, "toque", 1, -24, None), (B3, 0, "toque", 2, -18, None), (TIEMBLA, 0, "vibra", 1, -4, 0.6),
    # 2. empuje y tres avisos de otros negocios
    (E["c2"], 0, "desliza", 1, -8, None), (E["miami"], 0.1, "ding", 1, -13, None), (E["aqui"], 0.1, "ding", 2, -14, None),
    (E["hunde"], 0.0, "ding", 3, -14, None),
    # 3. empuje al sitio, los toques (piezas, día, hora) y la franja del precio
    (E["c3"], 0, "desliza", 2, -12, None), (E["sello"][0], 0.2, "sello", 2, -4, None),
    *[(t, 0, "toque", 2 if k == len(TOQUES) - 1 else 1, -24 if k == len(TOQUES) - 1 else -18, None) for k, t in enumerate(TOQUES)],
    # 4. empuje a tus citas: vibra y un ding por cita
    (E["c4"], 0, "desliza", 1, -12, None), (T4[0], 0, "vibra", 2, -6, 0.6),
    (T4[0], 0.1, "ding", 1, -15, None), (T4[1], 0.1, "ding", 2, -11, None), (T4[2], 0.1, "ding", 3, -14, None), (T4[3], 0.1, "ding", 1, -12, None),
    # 5. el teléfono del cliente y el texto que llega
    (E["c5"], 0, "desliza", 1, -16, None), (T_SMS, 0.1, "ding", 3, -8, None),
    # 6–7. empuje al negro; el recibo se imprime renglón por renglón
    (E["c6"], 0, "desliza", 2, -16, None),
    (IMP[0], 0, "imprime", 1, -9, 0.9), (IMP[1], 0, "imprime", 2, -9, 0.5), (IMP[2], 0, "imprime", 2, -10, 0.6), (IMP[3], 0, "imprime", 1, -10, 0.5), (IMP[4], 0, "imprime", 2, -15, 0.5),
    # 7. el precio grande; 8. «Your $60/mo starts» y el sello de APPROVED
    # v5: la pregunta y el precio se empujan (desliza) y el precio golpea en «sixty»
    (E["precio"], 0, "desliza", 2, -16, None), (E["sesenta"], 0.05, "ding", 2, -14, None), (T_EMP, 0, "desliza", 1, -16, None),
    (T_OK, 0.25, "sello", 1, -15, None),
    # 9. empuje, llega el correo, se abre el borrador
    (E["c9"], 0, "desliza", 1, -10, None), (T_CORREO, 0.3, "correo", 1, -13, None), (T_ABRE, 0, "desliza", 2, -16, None), (E["menos_chip"], 0.05, "ding", 2, -8, None), (E["cambios_chip"], 0.05, "ding", 3, -12, None),
    # 10. el cierre: la barra escribe y aparece «Get your draft»
    (E["c10"], 0, "desliza", 2, -16, None), (E["u0"], 0, "teclea", 2, -15, None), (E["u2"], 0.15, "teclea", 1, -21, None),
    (E["fin_u"], -0.05, "ding", 3, -4, None),
]
# Efectos que cuentan algo: bajan poco bajo la voz.
CLAVE = {"sello", "correo"}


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
    for i, o in enumerate(OFFSETS):
        inputs += ["-i", str(A / f"voz-{i + 1:02d}.mp3")]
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
    a, b = E["c6"], E["c7"]
    dip = f"volume='if(between(t,{a},{b}),0.35,if(between(t,{a - 0.3},{a}),1-(t-{a - 0.3})/0.3*0.65,if(between(t,{b},{b + 0.3}),0.35+(t-{b})/0.3*0.65,1)))':eval=frame"
    filt.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{DUR},apad=whole_dur={DUR},{dip},afade=t=in:st=0:d=0.3,afade=t=out:st={DUR - 2.0}:d=2.0,volume={g:.2f}dB[mus0]")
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
    filt.append("[pre]loudnorm=I=-16:TP=-1.5:LRA=11[out]")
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
