#!/usr/bin/env python3
"""Alarga la música repitiendo compases: busca el empalme donde la canción más se parece a sí misma.

    python3 alarga-musica.py <entrada.mp3> <salida.mp3> <segundos>
"""
import subprocess, sys
import numpy as np
SR = 48000
ent, sal, meta = sys.argv[1], sys.argv[2], float(sys.argv[3])
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", ent, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
falta = meta - len(x) / SR + 0.3
H = 480
m = x.mean(1); n = (len(m) - 2048) // H
E = np.abs(np.fft.rfft(np.stack([m[i * H:i * H + 2048] for i in range(n)]) * np.hanning(2048), axis=1))[:, 2:300]
E = np.log1p(E * 20); E -= E.mean(1, keepdims=True); E /= np.linalg.norm(E, axis=1, keepdims=True) + 1e-9
mejor = (-1,)
V = 100  # 1 s a cada lado del empalme
for L in range(int(falta * 100), int(falta * 100) + 700):
    s = (E[L:] * E[:-L]).sum(1); c = np.convolve(s, np.ones(2 * V) / (2 * V), "valid")
    c[: 800] = -1; c[max(0, len(c) - 600):] = -1
    k = int(c.argmax())
    if c[k] > mejor[0]: mejor = (float(c[k]), L, k + V)
p, L, k = mejor
# Ajuste fino a la muestra, por correlación de la onda.
a = (k + L) * H; w = 9600; ref = m[a - w:a + w]; d = max(range(-600, 601, 2), key=lambda q: float(ref @ m[k * H - w + q:k * H + w + q])); b = k * H + d
f = 1440; r = np.linspace(0, 1, 2 * f)[:, None]
y = np.concatenate([x[:a - f], x[a - f:a + f] * np.cos(r * np.pi / 2) + x[b - f:b + f] * np.sin(r * np.pi / 2), x[b + f:]])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "256k", sal], input=y.astype(np.float32).tobytes(), check=True)
print(f"parecido {p:.3f}, repite {L/100:.2f} s, salta de {a/SR:.2f} a {b/SR:.2f}; ahora dura {len(y)/SR:.2f} s")
