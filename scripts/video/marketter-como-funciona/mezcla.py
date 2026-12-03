#!/usr/bin/env python3.13
"""Sonido de «Así funciona Marketter»: voz por escenas, música propia y efectos.

- La voz: hf/assets/audio/voz-NN.wav, cada clip en el segundo de su escena.
- La música: un colchón de acordes sintetizado aquí (sin muestras ni derechos
  de nadie), con pulsos suaves; baja cuando hablas.
- Los efectos: sintetizados aquí, en los momentos de eventos.json (los toques
  de TP, el SL, el trailing, las monedas que llegan a la cuenta, los clics…).
- Todo a −16 LUFS: hf/assets/audio/mezcla.wav

    python3.13 mezcla.py
"""
import json, re, subprocess
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent
AUD = AQUI / "hf" / "assets" / "audio"
SR = 44100
EV = json.loads((AQUI / "eventos.json").read_text())
TOTAL = EV["total"]
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(5)
t_all = np.arange(N) / SR


def leer(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def nota(m):
    return 440 * 2 ** ((m - 69) / 12)


def env_exp(n, tau, ataque=0.005):
    t = np.arange(n) / SR
    a = np.minimum(1, t / ataque) if ataque > 0 else 1
    return a * np.exp(-t / tau)


def suave(x, k):
    """Paso bajo sencillo: media móvil de k muestras."""
    if k <= 1:
        return x
    c = np.cumsum(np.concatenate([np.zeros(k, np.float64), x.astype(np.float64), np.zeros(k, np.float64)]))
    y = (c[k:] - c[:-k]) / k
    off = k // 2
    return y[off: off + len(x)].astype(np.float32)


# ---------- Efectos ----------
def tono(f, dur, tau, amp=1.0, armonicos=((1, 1.0),), ataque=0.004):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * h * t) for h, a in armonicos)
    return amp * s * env_exp(n, tau, ataque)


def barrido(f0, f1, dur, tau, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.geomspace(f0, f1, n)
    fase = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(fase) * env_exp(n, tau)


def ruido(dur, k, forma):
    n = int(dur * SR)
    x = suave(rng.standard_normal(n).astype(np.float32), k)
    x /= np.max(np.abs(x)) + 1e-9
    return x * forma(np.linspace(0, 1, n))


def mezclar(*partes):
    n = max(len(p) for p in partes)
    out = np.zeros(n, np.float32)
    for p in partes:
        out[: len(p)] += p
    return out


def clics(n_clics, dur, amp):
    out = np.zeros(int(dur * SR) + 2000, np.float32)
    for i in range(n_clics):
        k = int(i * dur / n_clics * SR)
        c = tono(2400 + 300 * (i % 3), 0.02, 0.004, amp * (1 - 0.5 * i / n_clics))
        out[k: k + len(c)] += c
    return out


SFX = {
    "tp": lambda: mezclar(tono(1318.5, 1.0, 0.28, 0.5, ((1, 1), (2, 0.35), (3, 0.12))), tono(1975.5, 0.8, 0.18, 0.25),
                          ruido(0.4, 3, lambda u: np.exp(-u * 12)) * 0.05),
    "trail": lambda: mezclar(tono(1046.5, 1.0, 0.3, 0.45, ((1, 1), (2, 0.3))), tono(1568, 0.7, 0.2, 0.2)),
    "llega": lambda: mezclar(tono(2093, 0.3, 0.08, 0.28), clics(9, 0.55, 0.12)),
    "llega-roja": lambda: barrido(330, 180, 0.6, 0.25, 0.35),
    "sl": lambda: mezclar(barrido(110, 42, 0.9, 0.35, 0.9), ruido(0.3, 30, lambda u: np.exp(-u * 10)) * 0.35,
                          tono(185, 0.8, 0.3, 0.18)),
    "abre": lambda: mezclar(ruido(0.45, 25, lambda u: np.sin(np.pi * u) ** 2) * 0.12, tono(523.3, 0.3, 0.1, 0.25)),
    "click": lambda: mezclar(ruido(0.01, 1, lambda u: 1 - u) * 0.25, tono(2200, 0.06, 0.012, 0.3)),
    "pop": lambda: mezclar(tono(660, 0.09, 0.03, 0.35), np.concatenate([np.zeros(int(0.07 * SR), np.float32), tono(990, 0.12, 0.04, 0.35)])),
    "lock": lambda: mezclar(ruido(0.03, 2, lambda u: 1 - u) * 0.35, tono(330, 0.3, 0.08, 0.35, ((1, 1), (1.5, 0.5), (2.76, 0.25)))),
    "corte": lambda: barrido(880, 200, 0.4, 0.15, 0.3),
    "check": lambda: tono(1174.7, 0.18, 0.05, 0.22, ((1, 1), (2, 0.2))),
    "cross": lambda: tono(311, 0.2, 0.06, 0.25, ((1, 1), (2, 0.3))),
    "whoosh": lambda: ruido(0.65, 18, lambda u: np.sin(np.pi * u) ** 3) * 0.16,
    "paso": lambda: ruido(0.55, 40, lambda u: np.sin(np.pi * u) ** 3) * 0.07,
    "impacto": lambda: mezclar(barrido(70, 45, 1.6, 0.6, 0.7), ruido(1.2, 60, lambda u: np.exp(-u * 4)) * 0.12),
    "flip": lambda: mezclar(clics(2, 0.08, 0.2), np.concatenate([np.zeros(int(0.1 * SR), np.float32), tono(1568, 0.5, 0.15, 0.3)])),
    "cuenta": lambda: clics(14, 0.9, 0.11),
    "sello": lambda: mezclar(barrido(120, 60, 0.5, 0.12, 0.7), ruido(0.12, 4, lambda u: np.exp(-u * 8)) * 0.25),
    "brillo": lambda: mezclar(*[np.concatenate([np.zeros(int(i * 0.09 * SR), np.float32), tono(nota(76 + d), 1.2, 0.35, 0.12)])
                                for i, d in enumerate((0, 4, 7, 11, 14))]),
    "logo": lambda: mezclar(*[np.concatenate([np.zeros(int(i * 0.16 * SR), np.float32), tono(nota(69 + d), 2.0, 0.6, 0.11, ((1, 1), (2, 0.2)))])
                              for i, d in enumerate((0, 7, 12, 16, 19, 24))]),
}
NIVEL = {"tp": 0.9, "trail": 0.8, "llega": 0.7, "llega-roja": 0.8, "sl": 0.9, "abre": 0.6, "click": 0.8, "pop": 0.7,
         "lock": 0.8, "corte": 0.6, "check": 0.6, "cross": 0.6, "whoosh": 0.7, "paso": 0.6, "impacto": 0.8, "flip": 0.7,
         "cuenta": 0.6, "sello": 0.8, "brillo": 0.7, "logo": 0.8}


def musica():
    """Colchón de acordes que respira (8 s por acorde) y un pulso suave."""
    acordes = [(45, (57, 60, 64, 67, 71)), (41, (53, 57, 60, 64, 69)), (48, (55, 59, 64, 67, 72)), (43, (55, 59, 62, 64, 71))]
    dur = 8.0
    L = np.zeros(N, np.float32)
    R = np.zeros(N, np.float32)
    n_ac = int(np.ceil(TOTAL / dur)) + 1
    for i in range(n_ac):
        bajo, voces = acordes[i % 4]
        t0 = i * dur - 1.5
        a, b = max(0, int(t0 * SR)), min(N, int((t0 + dur + 3.0) * SR))
        if a >= b:
            continue
        t = (np.arange(a, b) / SR) - t0
        envl = np.sin(np.pi * np.clip(t / (dur + 3.0), 0, 1)) ** 1.5
        for j, m in enumerate((bajo - 12, bajo) + voces):
            f = nota(m)
            amp = (0.05 if j < 2 else 0.032) * (1 + 0.25 * np.sin(2 * np.pi * 0.07 * t + j))
            det = 1.0015
            L[a:b] += amp * envl * (np.sin(2 * np.pi * f * t) + 0.18 * np.sin(4 * np.pi * f * t))
            R[a:b] += amp * envl * (np.sin(2 * np.pi * f * det * t + 0.5) + 0.18 * np.sin(4 * np.pi * f * det * t))
    # Pulso: notas cortas del acorde cada medio segundo, muy bajito.
    paso = 0.5
    for k in range(int(TOTAL / paso)):
        tk = k * paso
        bajo, voces = acordes[int(tk // dur) % 4]
        m = voces[(k * 3) % len(voces)] + 12
        p = tono(nota(m), 0.5, 0.12, 0.035 if k % 4 else 0.05, ((1, 1), (2, 0.25)))
        a = int(tk * SR)
        b = min(N, a + len(p))
        pan = 0.5 + 0.3 * np.sin(k * 0.7)
        L[a:b] += p[: b - a] * (1 - pan)
        R[a:b] += p[: b - a] * pan
    fade = np.clip(t_all / 2.5, 0, 1) * np.clip((TOTAL + 0.5 - t_all) / 4.0, 0, 1)
    return L * fade, R * fade


def lufs_de(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def escribir(path, L, R):
    st = np.stack([L, R], axis=1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ac", "2", "-ar", str(SR), "-i", "-", str(path)], input=pcm, check=True)


def main():
    voz = np.zeros(N, np.float32)
    for v in EV["voz"]:
        x = leer(AUD / f"voz-{v['n']}.wav")
        a = int(v["t"] * SR)
        voz[a: a + len(x)] += x[: N - a]
    # La música baja cuando hablas (envolvente suave de la voz).
    act = suave((np.abs(voz) > 0.02).astype(np.float32), int(0.35 * SR))
    act = np.clip(act * 3, 0, 1)
    mL, mR = musica()
    duck = 1 - 0.45 * act
    mL *= duck
    mR *= duck
    fxL = np.zeros(N, np.float32)
    fxR = np.zeros(N, np.float32)
    for e in EV["graf"] + EV["ui"]:
        tipo = e["tipo"]
        if tipo not in SFX:
            continue
        s = SFX[tipo]() * NIVEL[tipo]
        a = int(e["t"] * SR)
        b = min(N, a + len(s))
        pan = 0.68 if tipo in ("llega", "llega-roja") else 0.5
        fxL[a:b] += s[: b - a] * (1 - pan) * 1.4
        fxR[a:b] += s[: b - a] * pan * 1.4
    # Niveles: la música bastante por debajo de la voz.
    L = voz * 0.95 + mL * 0.55 + fxL * 0.55
    R = voz * 0.95 + mR * 0.55 + fxR * 0.55
    L, R = L[: int(TOTAL * SR)], R[: int(TOTAL * SR)]
    tmp = AUD / "mezcla-tmp.wav"
    escribir(tmp, L, R)
    g = 10 ** ((-16.0 - lufs_de(tmp)) / 20)
    out = AUD / "mezcla.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", f"volume={g:.4f},alimiter=limit=0.92:level=false", str(out)], check=True)
    tmp.unlink()
    print(f"mezcla.wav  {TOTAL:.2f} s  {lufs_de(out):.1f} LUFS")
    # La música sola, por si hace falta otra voz encima.
    escribir(AUD / "musica-sola.wav", mL[: int(TOTAL * SR)] * 0.55, mR[: int(TOTAL * SR)] * 0.55)


if __name__ == "__main__":
    main()
