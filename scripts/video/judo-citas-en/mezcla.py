#!/usr/bin/env python3
"""Mezcla de «Judo Marketing: plan Citas» v7 «Dos recibos»: voz + música + efectos.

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
- v6: la música (36 s, se apaga sola desde el 33) se alarga sin costura hasta el
  final: se repite desde 12.2155 s, donde el compás coincide con el del 29.0 s
  (bajo y ritmo medidos, 16.78 s de vuelta), con un fundido cruzado de 1.5 s, y
  termina con su propio fundido en el último 1.6 s. La impresora acelera con el
  papel (1.25x y 1.5x de velocidad de lectura, sube de tono como una máquina).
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

# (momento, desfase, efecto, variante, dB sobre -20 LUFS, duración máxima o None[, velocidad o None[, "seco"]])
# "seco": termina con un fundido de 15 ms (la impresora que se calla con el «snip», el «snip» mismo).
tA, tC, tE = E["c2"] + 0.15, E["c2"] + 1.45, E["abre0"]      # la impresora pasa a 2x, a 4x y a 8x (video.js)
CUES = [
    # 1 y 2. La impresora térmica no para: normal, más rápida y más rápida todavía; se apaga en el corte a la escena 3
    (0.0, 0, "brrrt", 1, -9, 4.8), (4.72, 0, "brrrt", 2, -10, tA + 0.08 - 4.72),
    (tA - 0.04, 0, "brrrt", 1, -11, tC - tA + 0.12, 1.25), (tC - 0.04, 0, "brrrt", 2, -12, tE - tC + 0.12, 1.5),
    (tE - 0.04, 0, "brrrt", 1, -12, E["c3"] + 0.3 - tE, 1.75),
    # 3. Entra el papel; el plumón tacha
    (E["c3"], 0, "desliza", 1, -12, None), (E["toca"], -0.05, "desliza", 2, -6, None),
    # 4. Entra el teléfono alto con el sitio real; el toque en «Book an appointment»
    (E["c4"], 0, "desliza", 2, -12, None), (TOQ[0], -0.02, "toque", 1, -10, None),
    (E["nav"], 0.0, "desliza", 2, -16, None),   # v11: la página nueva del sitio entra con un roce; tapa el hueco de la música (18.5 a 18.8)
    # 5. Fondo negro; toques en el 22 y en 11:00 AM; el reloj; el recibo vuelve (frena) e imprime; los dos calendarios
    (E["c5"], 0, "desliza", 1, -12, None), (TOQ[1], -0.02, "toque", 2, -11, None), (TOQ[2], -0.02, "toque", 1, -5, None),
    (E["reloj"], 0, "ding", 1, -9, None), (E["zin5"], 0.05, "ding", 3, -8, None),
    (E["t5p"], 0, "imprime", 1, -5, 0.55),
    (E["calendario"], -0.2, "ding", 2, -14, None), (max(E["calendario"] + 0.1, E["suyo"] - 0.3), 0, "ding", 3, -14, None),
    # 7. v10: la impresora corre y se calla en seco con el «snip» en la ranura; el recibo largo cae y sale por
    # abajo (golpe sordo); el corto de Judo imprime a golpes con la voz; golpe suave en «cero»; APROBADO.
    (E["c7"], 0, "brrrt", 1, -16, E["corte"] - E["c7"] + 0.01, 1.6, "seco"),
    (E["corte"], -0.02, "tijera", 2, -2, 0.13, None, "seco"), (E["cae"], -0.12, "sello", 2, -21, None),
    # v11: el corto imprime en dos ráfagas con un «brrt» corto cada una (las mismas de video.js, GOLPES7)
    (E["diseno"], -0.45, "brrrt", 2, -19, 0.55, 1.6, "seco"), (E["cero"], -0.03, "sello", 2, -16, None),
    (E["sesenta"], -0.12, "brrrt", 1, -19, 0.45, 1.6, "seco"),
    (E["apruebas"], 0.14, "sello", 1, -3, None),
    # 8. Día 1, día 2 y el borrador listo
    (E["c8"], 0, "desliza", 1, -12, None), (E["c8"], 0.35, "teclea", 1, -11, 0.95), (E["dias"], 0.12, "correo", 1, -13, None),
    # 9. Cierre: el ticket con la dirección sale de la ranura
    (E["c9"], 0, "desliza", 2, -12, None), (E["c9"], 0.3, "imprime", 1, -7, 0.5), (E["c9"], 0.62, "ding", 3, -9, None),
]
if E.get("recordatorio") and "c6" in E:
    CUES += [(E["c6"], 0, "desliza", 1, -12, None), (E["c6"], 0.45, "ding", 2, -7, None)]
# El silencio antes de «¿El precio?»: la música baja 9 dB del «snip» a la primera palabra del clip 07.
SILENCIO = (E["corte"], E["ini"]["7"])
# La vuelta de la música: (segundo donde se salta, segundo al que vuelve, fundido cruzado).
LAZO = (29.0, 12.2155, 1.5)
# v12: la música baja sola bajo la voz (umbral, razón) para quedar unos 10 a 12 dB debajo mientras habla.
SC_MUS = (0.015, 4)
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
    r = medir(f, "silencedetect=noise=-38dB:d=0.02")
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
    # Música: se alarga sin costura hasta el final (LAZO), fundido de entrada corto y de salida en el último 1.0 s; baja sola bajo la voz.
    # v10: el lazo se arma ANTES, en su propio archivo, leyendo la música dos veces (dos entradas).
    # En la v9 se partía con asplit dentro del grafo grande y la segunda rama llegaba vacía:
    # la música se iba en el 28.1 s y el cierre quedaba en silencio digital.
    musica = SFX / "musica-1.mp3"
    T1, T2, XF = LAZO
    a_fin = T1 + XF / 2
    b_ini = T2 - XF / 2
    lazo = A / "_musica_lazo.wav"
    ff(["-i", str(musica), "-i", str(musica), "-filter_complex",
        f"[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{a_fin},asetpts=PTS-STARTPTS[a];"
        f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim={b_ini}:{b_ini + DUR - T1 + XF + 1},asetpts=PTS-STARTPTS[b];"
        f"[a][b]acrossfade=d={XF}:c1=qsin:c2=qsin,atrim=0:{DUR},apad=whole_dur={DUR}[o]", "-map", "[o]", "-ar", "48000", str(lazo)])
    inputs += ["-i", str(lazo)]
    m = len(inputs) // 2 - 1
    g = -20 - lufs(musica) - 8          # la cama queda unos 8 dB por debajo de los efectos
    g += 2 - 1.5                         # v13: release de 500 ms (sin bombeo), piso en paralelo y la cama 0.5 dB arriba de la v12; v12: 2 dB menos (la voz queda 10 a 12 dB arriba sin el loudnorm dinámico); v5: más baja y espaciada; v11: 5 dB más (sigue unos 12 dB bajo la voz) para que los huecos no bajen de -30 dB
    filt.append(f"[{m}:a]afade=t=in:st=0:d=0.05,afade=t=out:st={DUR - 1.0}:d=1.0,volume={g:.2f}dB,"
                f"volume='1-0.4*min(max((t-{SILENCIO[0]:.3f})/0.06,0),1)*min(max(({SILENCIO[1]:.3f}-t)/0.12,0),1)':eval=frame,"
                # v11: la pista tiene un respiro propio entre 18.45 y 18.80 s (sin voz encima): se sube ahí unos 8 dB
                f"volume='1+1.5*min(max((t-18.42)/0.06,0),1)*min(max(({min(18.84, E['ini']['5']):.3f}-t)/0.06,0),1)':eval=frame,"
                # v12: en el gancho (hasta el corte a la escena 3) la cama va 2 dB más baja: la impresora y la música no compiten con la voz
                f"volume='1-0.21*min(max(({E['c3']:.3f}-t)/0.3,0),1)':eval=frame,"
                # v13: 4 dB menos en la plantilla (escena 3) y en el precio (escena 7, desde «¿El precio?»)
                f"volume='1-0.37*(min(max((t-{E['c3']:.3f})/0.3,0),1)*min(max(({E['c4']:.3f}-t)/0.3,0),1)+min(max((t-{E['ini']['7'] - 0.1:.3f})/0.3,0),1)*min(max(({E['c8']:.3f}-t)/0.3,0),1))':eval=frame,"
                # EN: unos 4.7 dB menos en el sitio real (escena 4) y desde el borrador (escena 8) hasta la dirección del cierre
                f"volume='1-0.42*(min(max((t-{E['c4']:.3f})/0.3,0),1)*min(max(({E['c5']:.3f}-t)/0.3,0),1)+min(max((t-{E['c8']:.3f})/0.3,0),1)*min(max(({E['fin']['8'] + 0.05:.3f}-t)/0.2,0),1)+min(max((t-{E['ini']['9'] - 0.25:.3f})/0.2,0),1)*min(max(({E['fin_u'] + 0.2:.3f}-t)/0.3,0),1))':eval=frame[mus0]")
    # v13: un piso de música sin agachar (−20 dB) en paralelo: en las pausas cortas la cama no se hunde ni bombea
    filt.append("[mus0]asplit=2[musa][musb]")
    filt.append(f"[musa][vozsc]sidechaincompress=threshold={SC_MUS[0]}:ratio={SC_MUS[1]}:attack=30:release=500:makeup=1[musc]")
    filt.append(f"[musb]volume=0.1[musf]")
    filt.append(f"[musc][musf]amix=inputs=2:normalize=0,asplit=2[mus][musp]")
    labels, claves = [], []
    for k, (t, dt, name, var, db, dmax, *extra) in enumerate(CUES):
        vel = [extra[0]] if extra and extra[0] else []
        seco = "seco" in extra
        f = SFX / f"{name}-{var}.mp3"
        inputs += ["-i", str(f)]
        idx = len(inputs) // 2 - 1
        ms = int(round((t + dt) * 1000))
        ini = inicio(f)
        gain = -20 - lufs(f) + db
        fo = 0.015 if seco else 0.2
        trim = f",atrim={ini}:{ini + dmax},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, dmax - fo)}:d={fo}" if dmax else f",atrim={ini},asetpts=PTS-STARTPTS"
        rate = f",asetrate={int(48000 * vel[0])},aresample=48000" if vel else ""
        if vel and dmax:   # la duración máxima se cuenta en el tiempo del video (ya acelerado)
            trim = f",atrim={ini}:{ini + dmax * vel[0]},asetpts=PTS-STARTPTS"
            fo = 0.015 if seco else 0.15
            fin = f",afade=t=in:d=0.06,afade=t=out:st={max(0, dmax - fo)}:d={fo}"
        else:
            fin = ",afade=t=in:d=0.005" if name == "brrrt" else ""
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo{trim}{rate}{fin},volume={gain:.2f}dB,adelay={ms}|{ms}[s{k}]")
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
    filt.append(f"[vozf][mus][fxm]amix=inputs=3:normalize=0,atrim=0:{DUR}[out]")   # v12: sin loudnorm dinámico (aplastaba la voz contra la cama); la ganancia es lineal (abajo)
    tmp = A / "_mezcla_pre.wav"
    # Las pistas sueltas de voz y efectos (mismo nivel relativo) para medir efectos contra voz.
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ar", "48000", "-ac", "2", str(tmp),
        "-map", "[vozp]", "-ar", "48000", str(A / "_voz.wav"), "-map", "[fxp]", "-ar", "48000", str(A / "_fx.wav"), "-map", "[musp]", "-ar", "48000", str(A / "_mus.wav")])
    # Segunda pasada: se corrige lo que loudnorm dejó corto y un limitador deja el pico real bajo -1.5 dBTP.
    g = -16.0 - lufs(tmp)
    for k in range(4):
        ff(["-i", str(tmp), "-af", f"volume={g + 0.1:.2f}dB,alimiter=limit=0.75:level=false", "-ar", "48000", str(out)])
        dif = -16.0 - lufs(out)
        if abs(dif) < 0.15:
            break
        g += dif
    tmp.unlink()
    r = medir(out, "ebur128=peak=true")
    print(out, *[l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))][-3:], sep="\n")


if __name__ == "__main__":
    main()
