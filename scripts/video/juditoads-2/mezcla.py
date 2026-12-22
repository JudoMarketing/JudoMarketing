# La mezcla final: la voz de Junior (salida/voz-calzada.wav, de calzar-voz.py),
# la música (salida/musica.wav, de musica.py) y los efectos (salida/sonido.wav,
# de sfx.py). Sale salida/mezcla.wav, que montar.py pone en el video.
#
# - La voz: sin graves de más (80 Hz), compresión suave. Cada toma ya viene al
#   mismo volumen (calzar-voz.py) y con un solo ritmo.
# - La música queda unos 11 dB debajo de la voz mientras ella habla. No se
#   agacha bajo la voz: con agachado subía en cada pausa y tapaba el arranque
#   de las frases cortas («Aquí lo haces tú»). Pareja, sigue ahí en cada pausa.
# - Los efectos bajan solos bajo la voz (ataque de 5 ms): ninguno tapa una palabra.
# - Un silencio que empieza en 0 entra en cada amix (CEREBRO, «todos los efectos
#   sonaban 0.93 s antes»).
# - Sale a -16 LUFS con el pico real en -1.5 dBTP o menos.
#
# Uso: python3 mezcla.py   → salida/mezcla.wav y la tabla de niveles
import json, os, re, subprocess
import numpy as np
from scipy.io import wavfile

D = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(D, "salida")
FF = subprocess.run(["python3", "-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"], capture_output=True, text=True).stdout.strip() or "ffmpeg"
SR = 48000
VOZ_SOBRE_MUSICA = 11.3   # dB, mediana por frase mientras la voz habla
EFECTOS_DB = -6.0         # el bus de efectos respecto a como sale de sfx.py
OBJETIVO, PICO = -16.0, -1.5

escenas = json.load(open(os.path.join(P, "escenas.json"), encoding="utf-8"))
DUR = round(sum(e["dur"] for e in escenas) + 0.25, 3)   # lo que dura el video (la última escena lleva 0.25 s de más)
tiempos = json.load(open(os.path.join(P, "tiempos.json"), encoding="utf-8"))


def ff(args):
    subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def medir(f, filtro):
    return subprocess.run([FF, "-hide_banner", "-nostats", "-i", f, "-af", filtro, "-f", "null", "-"], capture_output=True, text=True).stderr


def lufs(f):
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", medir(f, "ebur128"))[-1])


def pico_real(f):
    return float(re.findall(r"Peak:\s+(-?[0-9.]+) dBFS", medir(f, "ebur128=peak=true"))[-1])


def pistas(musica_db):
    """Arma las tres pistas ya procesadas y su suma, al nivel relativo de la mezcla."""
    entradas = ["-i", f"{P}/voz-calzada.wav", "-i", f"{P}/musica.wav", "-i", f"{P}/sonido.wav",
                "-f", "lavfi", "-t", str(DUR), "-i", f"anullsrc=r={SR}:cl=stereo"]
    f = [
        f"[3:a]asplit=2[z1][z2]",
        f"[0:a]aresample={SR},aformat=channel_layouts=stereo,highpass=f=80,"
        "acompressor=threshold=-24dB:ratio=2.5:attack=5:release=120:makeup=2,asplit=3[voz][vsc2][vozp]",
        # La música se comprime un poco antes: así queda pareja debajo de la voz (la batería que se va en los bucles sigue notándose)
        f"[1:a]aresample={SR},aformat=channel_layouts=stereo,acompressor=threshold=-26dB:ratio=3:attack=60:release=500:makeup=1,volume={musica_db:.2f}dB[m1]",
        f"[z1][m1]amix=inputs=2:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=2[mus][musp]",
        f"[2:a]aresample={SR},aformat=channel_layouts=stereo,volume={EFECTOS_DB:.2f}dB[x0]",
        "[x0][vsc2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=250:makeup=1[x1]",
        f"[z2][x1]amix=inputs=2:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR},asplit=2[fx][fxp]",
        f"[voz][mus][fx]amix=inputs=3:normalize=0,atrim=0:{DUR}[out]",
    ]
    ff([*entradas, "-filter_complex", ";".join(f),
        "-map", "[out]", "-ar", str(SR), f"{P}/_mezcla_pre.wav",
        "-map", "[vozp]", "-ar", str(SR), f"{P}/_voz.wav",
        "-map", "[musp]", "-ar", str(SR), f"{P}/_mus.wav",
        "-map", "[fxp]", "-ar", str(SR), f"{P}/_fx.wav"])


def rms_db(x, a, z):
    seg = x[int(a * SR):int(z * SR)]
    return 20 * np.log10(np.sqrt(np.mean(seg.astype(np.float64) ** 2)) + 1e-9)


def leer(f):
    sr, x = wavfile.read(f)
    x = x.astype(np.float64)
    if x.ndim > 1:
        x = x.mean(axis=1)
    return x / (32768.0 if np.abs(x).max() > 2 else 1.0)


def niveles():
    """Voz contra música mientras se habla (por frase), y la música en cada pausa."""
    v, m, x = leer(f"{P}/_voz.wav"), leer(f"{P}/_mus.wav"), leer(f"{P}/_fx.wav")
    dif = [rms_db(v, fr["t0"], fr["t1"]) - rms_db(m, fr["t0"], fr["t1"]) for fr in tiempos["frases"]]
    pausas = [rms_db(m, a["t1"] + 0.05, b["t0"] - 0.05) for a, b in zip(tiempos["frases"], tiempos["frases"][1:])]
    # efectos contra voz cada 50 ms donde la voz suena
    peor = -99
    for t in np.arange(0, DUR - 0.05, 0.05):
        lv, lx = rms_db(v, t, t + 0.05), rms_db(x, t, t + 0.05)
        if lv > -40:
            peor = max(peor, lx - lv)
    return dif, pausas, peor


def main():
    musica_db = 0.0
    for _ in range(3):   # se ajusta la música hasta que la voz quede ~11 dB arriba
        pistas(musica_db)
        dif, pausas, peor = niveles()
        med = float(np.median(dif))
        if abs(med - VOZ_SOBRE_MUSICA) < 0.4:
            break
        musica_db += med - VOZ_SOBRE_MUSICA
    pre = f"{P}/_mezcla_pre.wav"
    out = f"{P}/mezcla.wav"
    g = OBJETIVO - lufs(pre)
    for _ in range(5):
        ff(["-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit={10 ** ((PICO - 0.4) / 20):.4f}:attack=2:release=60:level=false", "-ar", str(SR), out])
        d = OBJETIVO - lufs(out)
        if abs(d) < 0.15:
            break
        g += d
    print(f"música {musica_db:+.1f} dB · voz sobre música (por frase): mediana {np.median(dif):.1f} dB, de {min(dif):.1f} a {max(dif):.1f}")
    print(f"música en las pausas: de {min(pausas):.1f} a {max(pausas):.1f} dBFS (antes del volumen final)")
    print(f"efectos contra voz (peor ventana de 50 ms): {peor:+.1f} dB")
    print(f"{out}: {lufs(out):.1f} LUFS, pico real {pico_real(out):.1f} dBTP, {DUR} s")
    for f in ("_mezcla_pre.wav",):
        os.remove(f"{P}/{f}")


if __name__ == "__main__":
    main()
