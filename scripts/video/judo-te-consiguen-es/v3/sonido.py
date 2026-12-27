#!/usr/bin/env python3
"""Mezcla: voz de Junior + una canción real (CC0) + efectos hechos aquí, cada uno en el cuadro en que se ve.
python3 sonido.py salida.wav [medianoche|desvio]"""
import sys, subprocess, numpy as np
SR, DUR = 48000, 40.0; N = int(SR * DUR); rng = np.random.default_rng(5)
mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
T = lambda d: np.arange(int(SR * d)) / SR
def pon(p, t, x, db=0, pan=0.0):
    i = int(round(t * SR))
    if i >= N or i < 0: return
    x = x[: N - i] * 10 ** (db / 20); p[i:i + len(x), 0] += x * np.sqrt((1 - pan) / 2) * 1.41; p[i:i + len(x), 1] += x * np.sqrt((1 + pan) / 2) * 1.41
def filtra(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / hi) ** 4)), len(x))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def marimba(m, d=0.5): t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*9) + .28*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*28) + .1*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*60)) * np.minimum(1, t/.002)
def bajo(m, d=.45): t = T(d); f = hz(m); return np.tanh(1.6*(np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))) * np.exp(-t*4) * np.minimum(1, t/.006)
def bombo(): t = T(.28); return np.sin(2*np.pi*(48*t + 60*(1-np.exp(-t*32))/32)) * np.exp(-t*13)
def shaker(): t = T(.09); return filtra(rng.normal(size=len(t)), 5000, 12000) * np.exp(-t*50) * np.minimum(1, t/.008)
def colchon(ns, d): t = T(d); e = np.minimum(1, t/.25)*np.minimum(1, (d-t)/.4); return sum(np.sin(2*np.pi*hz(n)*t + k)*.5 + np.sin(2*np.pi*hz(n)*1.003*t)*.5 + .15*np.sin(4*np.pi*hz(n)*t) for k, n in enumerate(ns)) * e / len(ns)
def clic(f=1900, g=170): t = T(.12); a = filtra(rng.normal(size=len(t)), f*.6, f*2.2)*np.exp(-t*190); c = np.sin(2*np.pi*g*t)*np.exp(-t*48)*.7; r = np.zeros(len(t)); k = int(.045*SR); r[k:] = a[:-k]*.35; return a*1.4 + c + r
def pop(f=420): t = T(.14); return np.sin(2*np.pi*(f*t + f*1.1*(1-np.exp(-t*40))/40*1.0)) * np.exp(-t*34) * np.minimum(1, t/.001)
def aire(d, a, b, sube=True):
    t = T(d); x = rng.normal(size=len(t)); k = t / d; lo, hi = filtra(x, a, a * 2.2), filtra(x, b, b * 1.8); w = k if sube else 1 - k
    return (lo * (1 - w) + hi * w) * np.sin(np.pi * k) ** 1.4 * 2.2
def goma(f, d=.17): t = T(d); return np.sin(2*np.pi*(f*t + f*1.6*t*t/d/2)) * np.sin(np.pi*t/d) * (1 + .4*np.sin(2*np.pi*31*t))
def moneda(f=1500): t = T(.5); return (np.sin(2*np.pi*f*t)*np.exp(-t*11) + .6*np.sin(2*np.pi*f*1.51*t)*np.exp(-t*15) + .3*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*24)) * np.minimum(1, t/.001)
def golpe(f=95, d=.25): t = T(d); return np.sin(2*np.pi*(f*t + f*.8*(1-np.exp(-t*30))/30))*np.exp(-t*20) + filtra(rng.normal(size=len(t)), 200, 900)*np.exp(-t*60)*.5
def campana(m, d=1.4): t = T(d); f = hz(m); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r, a, k in ((1,.7,3.5),(2.76,.35,6),(5.4,.15,11)))

sm = lambda x: x * x * (3 - 2 * x)
def curva(ps): # [(seg, valor)] unida con transiciones suaves
    t = np.arange(N) / SR; r = np.full(N, float(ps[0][1]))
    for (a, u), (b, v) in zip(ps, ps[1:]): k = np.clip((t - a) / max(b - a, 1e-3), 0, 1); r = np.where(t >= a, u + (v - u) * sm(k), r)
    return r
def lee(f, af='anull', c=2): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', str(c), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, c).astype(float)
# ── la canción, arrancada en su primer golpe fuerte. «Midnight Cruiser» y «Detour», de Zane Little (CC0)
cual = sys.argv[2] if len(sys.argv) > 2 else 'medianoche'
f, ini, af = {'medianoche': ('musica/Midnight_Cruiser.mp3', .630, 'anull'), 'desvio': ('musica/Detour.mp3', .924 / 1.0102, 'atempo=1.0102')}[cual]
m = lee(f, af)[int(ini * SR):][:N]; mus[:len(m)] = m; mus *= 10 ** (-19 / 20) / np.sqrt((mus ** 2).mean())
F = np.stack([np.convolve(mus[:, c], np.ones(1), 'same') for c in (0, 1)], 1)
def bajo_paso(x, hz_): X = np.fft.rfft(x, axis=0); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (1 / (1 + (q / hz_) ** 4))[:, None], len(x), axis=0)
sorda = bajo_paso(mus, 520); w = curva([(0, 0), (15.8, 0), (16.0, 1), (17.25, 1), (17.42, 0), (19.55, 0), (19.75, .75), (22.5, .75), (22.7, 0), (30.75, 0), (31.0, 1), (31.7, .8), (32.4, 0)])[:, None]
mus = mus * (1 - w) + sorda * w * 1.25
# ── efectos (segundos de esc1.py … esc8.py)
R_ = lambda d, lo, hi: filtra(rng.normal(size=int(SR * d)), lo, hi)
for i in range(16): pon(fx, .16 + i * .078, clic(1500 + 180 * (i % 4), 150), -18 + (i % 3), .15 * (-1) ** i)
pon(fx, 1.80, clic(1200, 120), -7); pon(fx, 2.02, golpe(80, .3), -11); pon(fx, 2.08, pop(210), -12); pon(fx, 2.74, aire(.42, 600, 3200), -19); pon(fx, 3.05, aire(.7, 400, 1500), -25)
x = T(.62); pon(fx, 4.46, R_(.62, 2500, 7000) * np.sin(np.pi * x / .62) * (.6 + .4 * np.sin(2 * np.pi * 9 * x)), -29, -.3); pon(fx, 5.18, aire(.34, 500, 2600), -19); pon(fx, 5.46, golpe(110, .2), -13)
for i in range(10): t0 = 5.60 + (i + .9) * .092; pon(fx, t0, clic(1000 + i * 80, 210 + i * 12), -7, -.4 + i * .08); pon(fx, t0, golpe(130 + i * 7, .14), -13, -.4 + i * .08)
pon(fx, 6.52, pop(330), -13); [pon(fx, 6.52 + i * .06, campana(76 + (0, 7)[i], 1.0), -23) for i in range(2)]
for i, t0 in enumerate((6.55, 6.86, 7.22, 7.56, 7.92, 8.24, 8.52)): pon(fx, t0, goma(240 + i * 30, .2), -18, .5 * (-1) ** (i + 1)); pon(fx, t0 + .13, pop(420 + i * 45), -16, .5 * (-1) ** (i + 1))
for i in range(7): t0 = 9.42 + i * .20 - .010 * i * i; pon(fx, t0 + .04, pop(320 + i * 45), -13, .4 * (-1) ** i)
pon(fx, 11.10, aire(.34, 3000, 500), -17); pon(fx, 11.44, aire(.3, 700, 2600), -20); pon(fx, 11.72, golpe(85), -11)
for t0, q_ in ((12.02, 1700), (12.44, 1350), (13.20, 1900), (13.62, 1450)): pon(fx, t0, clic(q_, 160), -4); pon(fx, t0, golpe(110, .14), -14)
x = T(1.3); pon(fx, 11.47, R_(1.3, 3500, 9000) * np.minimum(1, np.minimum(x / .1, (1.3 - x) / .12)) * (rng.random(len(x)) ** 6 + .1), -25); pon(fx, 12.56, aire(.42, 600, 3000), -16); pon(fx, 13.02, pop(560), -19)
for i in range(9): pon(fx, 14.02 + i * .022, golpe(95 + 9 * i, .16), -15, -.4 + i * .1)
pon(fx, 14.34, golpe(82, .3), -8); pon(fx, 14.36, clic(900, 140), -12); x = T(.24); pon(fx, 14.62, R_(.24, 1800, 6000) * np.sin(np.pi * x / .24), -23, .1); pon(fx, 15.16, pop(480), -17, -.2)
for k in range(2): x = T(.12); pon(fx, 15.62 + k * .17, np.sign(np.sin(2 * np.pi * 150 * x)) * np.minimum(1, (.12 - x) / .02) * np.minimum(1, x / .01), -28, .2)
pon(fx, 15.90, pop(340), -10); [pon(fx, 16.22 + i * .15, marimba(76 - i * 2 - (i > 2), .7), -15, .3 * np.sin(i)) for i in range(5)]
pon(fx, 17.40, clic(2300, 260), -6); [pon(fx, 17.42 + i * .05, campana(81 + (0, 4, 7)[i], 1.0), -20) for i in range(3)]; [pon(fx, 17.68 + i * .13, campana(88 + 5 * i, .9), -16, .2) for i in range(2)]
for i in range(4): pon(fx, 18.32 + i * .18, golpe(150, .1), -19, .6 - i * .1)
pon(fx, 19.04, pop(640), -10); [pon(fx, 19.06 + i * .07, marimba(69 + (0, 4, 7, 12)[i], .6), -17, .2) for i in range(4)]
for i in range(15): pon(fx, 19.66 + i * .215, golpe(140 + 12 * (i % 2), .09), -21, .6 * np.sin(i * .9 - 1))
pon(fx, 22.66, clic(900, 100), -5); pon(fx, 22.67, golpe(62, .4), -8); [pon(fx, 22.72 + i * .06, campana(76 + (0, 3, 7)[i], 1.2), -21) for i in range(3)]; pon(fx, 22.76, aire(.4, 900, 4200), -18); pon(fx, 23.12, pop(480), -10, .4); pon(fx, 23.24, pop(560), -10, -.4)
pon(fx, 23.92, aire(.3, 600, 3000), -20); pon(fx, 24.34, pop(330), -12); pon(fx, 26.08, pop(440), -11); pon(fx, 26.12, campana(86, 1.0), -21); pon(fx, 26.48, pop(620), -18)
MON = [24.86, 25.44, 26.00] + [27.18 + 1.30 * (i / 21) ** .85 for i in range(22)]
for i, t0 in enumerate(MON): pon(fx, t0, moneda(1250 + i * 38), -14 if i < 3 else -21, .3 + .2 * np.sin(i)); pon(fx, t0 + .05, golpe(80 + i * 2, .2), -11 if i < 3 else -20, .2)
g, i = 25.0, 0
while g < 30.7: pon(fx, g, clic(700, 220), -24 if g < 28.7 else -28, .3 * (-1) ** i); g += .26 if g < 25.6 else .17 if g < 27.2 else max(.055, .15 - (g - 27.2) * .07) if g < 28.7 else .085; i += 1
x = T(1.5); pon(fx, 27.18, np.sin(2 * np.pi * np.cumsum(180 * 2 ** (x / 1.5 * 2.3)) / SR) * (x / 1.5) ** 2 * .7 + aire(1.5, 500, 5000) * (x / 1.5), -23)
pon(fx, 28.72, golpe(64, .45), -7); pon(fx, 28.80, pop(300), -10); [pon(fx, 29.64 + i * .06, campana(84 + (0, 4, 7)[i], 1.1), -20) for i in range(3)]
q = T(.9); pon(fx, 30.66, aire(.9, 900, 6000), -17); pon(fx, 31.36, campana(84, 1.2), -22, .3); [pon(fx, 31.5 + i * .11, clic(3800, 700), -28, -.3) for i in range(5)]
pon(fx, 32.1, aire(1.0, 2200, 450), -20); [pon(fx, 32.62 + i * .09, pop(420 + 45 * i), -21, -.5 + i * .2) for i in range(6)]
pon(fx, 33.58, aire(.36, 600, 2800), -18); pon(fx, 33.98, golpe(68, .45), -8); pon(fx, 34.34, pop(330), -13); pon(fx, 35.04, pop(440), -15); pon(fx, 35.42, clic(1500, 150), -5); pon(fx, 36.0, pop(520), -14); pon(fx, 38.36, campana(88, 1.6), -21, .3)
def eco(p, w): # un cuarto pequeño
    s = p.copy()
    for d, a in ((.021, .32), (.037, .24), (.059, .17), (.083, .11)): k = int(d * SR); s[k:] += w * a * p[:-k, ::-1]
    return s
voz = np.zeros(N); v = lee('voz/voz.wav', c=1)[:, 0][:N]; voz[:len(v)] = v
# la canción baja cuando habla Junior y vuelve a subir en las pausas
n = SR // 100; e = np.array([np.sqrt((voz[i:i + n] ** 2).mean()) for i in range(0, N, n)]); a = (e > .02).astype(float); s = np.zeros(len(a)); y = 0
for i, z in enumerate(a): y += (z - y) * (.35 if z > y else .06); s[i] = y
duck = np.interp(np.arange(N), np.arange(len(s)) * n, s); gan = 10 ** ((-4 - 9 * duck) / 20)
mus *= (gan * curva([(0, .9), (.1, 1), (30.8, 1), (31.05, .4), (31.6, .9), (38.0, 1), (38.4, 1.25), (39.1, 1.2), (40, 0)]))[:, None]
fx = eco(fx, .6) * .8; total = mus + fx * 10 ** (-4 / 20) + voz[:, None]
def guarda(f, x): x = np.clip(x, -1.5, 1.5) * .5; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f], input=x.astype('f4').tobytes(), check=True)
guarda(sys.argv[1], total)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); ha = np.repeat(a, n)[:N] > .5
print(cual, 'voz', round(db(voz[ha]), 1), 'cancion bajo la voz', round(db(mus[ha]), 1), 'cancion en pausas', round(db(mus[~ha]), 1), 'efectos bajo la voz', round(db(fx[ha]), 1), 'tope', round(float(np.abs(total).max()), 2))
