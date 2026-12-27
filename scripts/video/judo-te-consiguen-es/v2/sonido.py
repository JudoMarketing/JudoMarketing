#!/usr/bin/env python3
"""Mezcla: voz de Junior + una canción real (CC0) + efectos hechos aquí, cada uno en el cuadro en que se ve.
python3 sonido.py salida.wav [medianoche|desvio]"""
import sys, subprocess, numpy as np
SR, DUR = 48000, 30.0; N = int(SR * DUR); rng = np.random.default_rng(5)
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
sorda = bajo_paso(mus, 520); w = curva([(0, 0), (12.5, 0), (12.75, 1), (13.7, 1), (13.86, 0), (15.75, 0), (15.95, .75), (17.8, .75), (17.95, 0), (22.9, 0), (23.1, 1), (24.0, .8), (24.6, 0)])[:, None]
mus = mus * (1 - w) + sorda * w * 1.25
# ── efectos
for i in range(9): pon(fx, .16 + i * .13, clic(1500 + 180 * (i % 4), 150), -17 + (i % 3), .15 * (-1) ** i)
pon(fx, 1.5, clic(1200, 120), -8); pon(fx, 2.42, golpe(80, .3), -12); pon(fx, 2.5, pop(210), -12)
pon(fx, 3.22, aire(.36, 600, 3200), -20)
x = T(.6); pon(fx, 3.44, filtra(rng.normal(size=len(x)), 2500, 7000) * np.sin(np.pi * x / .6) * (.6 + .4 * np.sin(2 * np.pi * 9 * x)), -31, -.3)
pon(fx, 3.98, aire(.4, 500, 2200), -21)
for i in range(7): t0 = 4.36 + (i + 1) * .098; pon(fx, t0, clic(1000 + i * 90, 210 + i * 14), -8, -.45 + i * .15); pon(fx, t0, golpe(130 + i * 8, .14), -13, -.45 + i * .15)
pon(fx, 5.04, aire(.3, 700, 3600), -19)
for i in range(13): t0 = 5.18 + 1.75 * (i / 13) ** .8; pon(fx, t0, goma(240 + i * 22, .2), -19, .5 * np.sin(i * 2.1)); pon(fx, t0 + .13, pop(420 + i * 30), -21, .5 * np.sin(i * 2.1))
pon(fx, 7.22, pop(230), -7); pon(fx, 7.22, golpe(75, .35), -10); [pon(fx, 7.24 + i * .02, pop(500 + rng.integers(0, 700)), -26, rng.uniform(-.7, .7)) for i in range(12)]
for i, t0 in enumerate((7.44, 7.6, 7.76, 7.9, 8.03, 8.16, 8.29, 8.41, 8.52, 8.63, 8.74)): pon(fx, t0 + .03, pop(320 + i * 38), -14, .4 * (-1) ** i)
pon(fx, 8.84, aire(.32, 3000, 500), -17); pon(fx, 9.12, golpe(85), -10)
for t0, q in ((9.6, 1700), (9.89, 1350), (10.62, 1900), (10.95, 1450)): pon(fx, t0, clic(q, 160), -5); pon(fx, t0, golpe(110, .14), -15)
x = T(.9); pon(fx, 9.15, filtra(rng.normal(size=len(x)), 3500, 9000) * np.sin(np.pi * x / .9) * (rng.random(len(x)) ** 6 + .1), -25)
pon(fx, 9.96, aire(.32, 600, 3000), -17)
pon(fx, 11.2, aire(.3, 700, 3000), -20); pon(fx, 11.52, golpe(90, .3), -9); pon(fx, 11.6, golpe(105, .25), -11); pon(fx, 11.68, golpe(75, .3), -9)
x = T(.24); pon(fx, 11.64, filtra(rng.normal(size=len(x)), 1800, 6000) * np.sin(np.pi * x / .24), -24, .2); pon(fx, 12.14, pop(520), -18, -.3); pon(fx, 12.08, pop(430), -21, .3)
for k in range(2): x = T(.12); pon(fx, 12.2 + k * .17, np.sign(np.sin(2 * np.pi * 150 * x)) * np.minimum(1, (.12 - x) / .02) * np.minimum(1, x / .01), -29, .2)
pon(fx, 12.32, pop(360), -11); [pon(fx, 12.66 + i * .13, marimba(76 - i * 2 - (i > 2), .7), -16, .3 * np.sin(i)) for i in range(5)]
pon(fx, 13.9, clic(2300, 260), -7); [pon(fx, 13.92 + i * .05, campana(81 + (0, 4, 7)[i], 1.0), -20) for i in range(3)]
[pon(fx, 14.06 + i * .13, campana(88 + 5 * i, .9), -17, .3) for i in range(2)]
for i in range(4): pon(fx, 14.2 + i * .17, golpe(150, .1), -20, .5 - i * .12)
[pon(fx, 14.4 + i * .08, marimba(69 + (0, 4, 7, 12)[i], .6), -18, .2) for i in range(4)]; pon(fx, 15.14, pop(640), -11); pon(fx, 15.2, campana(93, .8), -21)
pon(fx, 15.7, aire(.35, 2600, 500), -19)
for i in range(11): pon(fx, 15.95 + i * .19, golpe(140 + 12 * (i % 2), .09), -23, .5 * np.sin(i * 1.7))
pon(fx, 17.86, clic(900, 100), -6); pon(fx, 17.88, golpe(62, .4), -9); [pon(fx, 17.92 + i * .06, campana(76 + (0, 3, 7)[i], 1.2), -21) for i in range(3)]
pon(fx, 17.98, aire(.36, 900, 4200), -19); pon(fx, 18.18, pop(480), -11, -.4); pon(fx, 18.36, pop(560), -11, .4)
pon(fx, 19.24, aire(.34, 600, 3000), -19); pon(fx, 19.46, pop(330), -15); pon(fx, 20.34, pop(440), -13)
MON = [19.86, 20.44, 20.95] + [21.28 + 1.12 * (i / 21) ** .8 for i in range(22)]
for i, t0 in enumerate(MON): t0 += .26; pon(fx, t0, moneda(1250 + i * 38), -16 if i < 3 else -22, .3 * np.sin(i)); pon(fx, t0, golpe(80 + i * 2, .2), -11 if i < 3 else -20)
g, i = 20.12, 0
while g < 22.95: pon(fx, g, clic(700, 220), -23, .3 * (-1) ** i); g += .3 if g < 20.7 else .15 if g < 21.2 else max(.05, .12 * (1 - (g - 21.2) / 3)); i += 1
x = T(1.75); pon(fx, 21.3, np.sin(2 * np.pi * np.cumsum(180 * 2 ** (x / 1.75 * 2.3)) / SR) * (x / 1.75) ** 2 * .8 + aire(1.75, 500, 5000) * (x / 1.75), -23)
q = T(.9); pon(fx, 23.02, aire(.9, 6000, 900) * np.exp(-q * 2), -16)
pon(fx, 23.4, campana(84, 1.2), -23, .4); [pon(fx, 23.5 + i * .1, clic(3800, 700), -29, -.3) for i in range(4)]
pon(fx, 23.98, aire(.6, 2600, 500), -19); [pon(fx, 24.24 + i * .05, pop(420 + 45 * i), -20, -.6 + i * .17) for i in range(8)]
pon(fx, 25.16, aire(.36, 600, 2800), -18); pon(fx, 25.36, golpe(70, .4), -10); pon(fx, 26.34, clic(1500, 150), -7); pon(fx, 26.84, pop(300), -13); pon(fx, 27.32, campana(88, 1.4), -23, .4)
def eco(p, w): # un cuarto pequeño
    s = p.copy()
    for d, a in ((.021, .32), (.037, .24), (.059, .17), (.083, .11)): k = int(d * SR); s[k:] += w * a * p[:-k, ::-1]
    return s
voz = np.zeros(N); v = lee('voz/voz.wav', c=1)[:, 0][:N]; voz[:len(v)] = v
# la canción baja cuando habla Junior y vuelve a subir en las pausas
n = SR // 100; e = np.array([np.sqrt((voz[i:i + n] ** 2).mean()) for i in range(0, N, n)]); a = (e > .02).astype(float); s = np.zeros(len(a)); y = 0
for i, z in enumerate(a): y += (z - y) * (.35 if z > y else .06); s[i] = y
duck = np.interp(np.arange(N), np.arange(len(s)) * n, s); gan = 10 ** ((-4 - 9 * duck) / 20)
mus *= (gan * curva([(0, .9), (.1, 1), (22.95, 1), (23.05, .35), (23.5, .9), (28.6, 1), (28.9, 1.25), (30, 0)]))[:, None]
fx = eco(fx, .6) * .8; total = mus + fx * 10 ** (-4 / 20) + voz[:, None]
def guarda(f, x): x = np.clip(x, -1.5, 1.5) * .5; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f], input=x.astype('f4').tobytes(), check=True)
guarda(sys.argv[1], total)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); ha = np.repeat(a, n)[:N] > .5
print(cual, 'voz', round(db(voz[ha]), 1), 'cancion bajo la voz', round(db(mus[ha]), 1), 'cancion en pausas', round(db(mus[~ha]), 1), 'efectos bajo la voz', round(db(fx[ha]), 1), 'tope', round(float(np.abs(total).max()), 2))
