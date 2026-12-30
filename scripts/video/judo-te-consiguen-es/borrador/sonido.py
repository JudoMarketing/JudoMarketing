#!/usr/bin/env python3
"""Sonido del borrador: música propia y clics hechos aquí, a 100 golpes por minuto. Sin voz. -> python3 sonido.py salida.wav"""
import sys, wave, numpy as np
SR, DUR = 48000, 29.7; N = int(SR * DUR); B = 0.6; rng = np.random.default_rng(5)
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
# ── la música: una vuelta de cuatro acordes; se calla en el plantón y en el blanco
AC = [(57,60,64),(53,57,60),(48,55,64),(55,59,62)]; SI = lambda t: not (13.2 <= t < 16.5 or 22.95 <= t < 23.9)
b = 0
for i in range(int(DUR / (B/2))):
    t = i * B/2; ac = AC[int(t / (B*4)) % 4]; calma = 23.9 <= t; fin = t >= 27.6
    if not SI(t) or fin or 1.8 < t < 2.4 or 5.85 <= t < 6.25: continue
    if i % 2 == 0 and not calma: pon(mus, t, bombo(), -9)
    if not calma: pon(mus, t + (0.01 if i % 2 else 0), shaker(), -25 + 4*(i % 2), .3)
    if i % 4 in (0, 3) and not calma: pon(mus, t, bajo(ac[0]-24), -15)
    pat = [0,2,1,2,0,1,2,1][i % 8]; pon(mus, t, marimba(ac[pat] + 12*(1 + (i % 8 == 6)), .5), -17 if not calma else -20, .35*np.sin(i))
    if t > 8.4 and not calma and i % 4 == 2: pon(mus, t, marimba(ac[2]+24, .4), -25, -.4)
for t0, d in [(0,2.2),(6.3,2.3),(8.4,2.4),(10.8,2.4),(16.5,2.5),(23.9,2.9)]: pon(mus, t0, colchon(AC[int(t0/(B*4)) % 4], d), -25)
pon(mus, 27.6, colchon((45,57,60,64,67,71), 2.1), -14); [pon(mus, 27.6 + k*.05, marimba(n, 1.4), -16) for k, n in enumerate((57,64,69,72,76))]
t = T(1.8); pon(mus, 21.15, np.sin(2*np.pi*np.cumsum(180*2**(t/1.8*2.3))/SR) * (t/1.8)**2 + aire(1.8, 500, 5000)*(t/1.8), -21)
# ── los efectos, cada uno en su cuadro
for t0, f in ((0.05,2100),(0.6,1500)): pon(fx, t0, clic(f, 150), -8)
for i, t0 in enumerate((1.2,1.5,1.8)): pon(fx, t0, golpe(110 + i*18), -11, (-.3,.3,-.3)[i]); pon(fx, t0, clic(1500 + i*250), -13, (-.3,.3,-.3)[i])
pon(fx, 2.2, clic(800, 90), -7)
rev = [3.42 + 1.95*(i/32)**.62 for i in range(32)]; [pon(fx, x, goma(230 + i*17), -21 + i*.12, .5*np.sin(i*2.1)) for i, x in enumerate(rev)]
pon(fx, 5.0, aire(.85, 400, 3500), -17); pon(fx, 5.9, pop(230), -4); pon(fx, 5.9, golpe(70, .4), -8); [pon(fx, 5.93 + i*.03, pop(500 + rng.integers(0, 700)), -24, rng.uniform(-.7,.7)) for i in range(18)]
[pon(fx, 5.95 + i*.13 + .27, pop(300 + i*45), -13, .25*(-1)**i) for i in range(9)]; pon(fx, 7.6, aire(.4, 3000, 500), -17); pon(fx, 8.02, golpe(85), -7); pon(fx, 8.3, clic(1300, 120), -9)
for t0, f in ((9.3,1700),(10.2,1400),(11.7,1900),(12.3,1500)): pon(fx, t0, clic(f, 160), -6)
for t0 in (9.64,10.54): pon(fx, t0, golpe(120, .2), -12); x = T(.6); pon(fx, t0, filtra(rng.normal(size=len(x)), 3500, 9000)*np.exp(-x*6), -27)
pon(fx, 10.65, aire(.5, 500, 2500), -16)
for i in range(7): x = T(.07); pon(fx, 12.82 + i*.035 + rng.uniform(0,.01), filtra(rng.normal(size=len(x)), 2500, 7500)*np.exp(-x*50), -23, rng.uniform(-.4,.4))
pon(fx, 13.07, golpe(75, .3), -7); pon(fx, 13.08, clic(1100, 110), -13)
for k in range(2): x = T(.17); pon(fx, 14.02 + k*.26, np.sign(np.sin(2*np.pi*150*x))*np.minimum(1, (.17-x)/.02)*np.minimum(1, x/.01), -29, .3)
pon(fx, 14.27, goma(260, .3), -14); pon(fx, 14.55, pop(380), -9)
[pon(fx, 14.85 + i*.15, marimba(76 - i*2 - (i > 3), .7), -14, .4*np.sin(i)) for i in range(7)]; pon(fx, 16.08, pop(190), -13)
for t0, f, g in ((16.9,1700,180),(17.45,1300,140),(18.0,900,100)): pon(fx, t0, clic(f, g), -5); pon(fx, t0, golpe(g*.8, .16), -13)
pon(fx, 18.1, aire(.35, 700, 2600), -18); [pon(fx, 18.56, campana(m, 1.0), -17, p) for m, p in ((81,-.4),(88,.4))]
D = [19.35, 20.25, 20.85]; d, x = .42, 20.85
while len(D) < 29: d = max(.045, d*.8); x += d; D.append(x)
k = (22.75-20.85)/(D[28]-20.85); D = [q if i < 3 else 20.85 + (q-20.85)*k for i, q in enumerate(D)] + [22.95]
for i, t0 in enumerate(D): pon(fx, t0, moneda(1250 + i*38), -15 if i < 3 else -20 if i < 29 else -11, .3*np.sin(i)); pon(fx, t0, golpe(80 + i*2, .2), -9 if i < 3 or i == 29 else -18)
g, x = 19.4, 0
while g < 22.9: pon(fx, g, clic(700, 220), -21, .3*(-1)**x); g += .3 if g < 20.25 else .15 if g < 20.85 else max(.05, .13*(1 - (g-20.85)/3)); x += 1
q = T(1.0); pon(fx, 22.97, aire(1.0, 6000, 900, True)*np.exp(-q*2), -13)
pon(fx, 24.35, campana(84, 1.3), -20, .4); pon(fx, 24.42, campana(88, 1.3), -21, .4)
for i in range(4): t0 = 24.3 + i*.6; pon(fx, t0, clic(3600, 500), -20, -.2); pon(fx, t0 + .09, clic(4300, 500), -22, -.2)
pon(fx, 26.7, aire(.4, 600, 2400), -18); pon(fx, 27.6, clic(1500, 150), -6)
def eco(p, w): # un cuarto pequeño, para que no suene seco
    s = p.copy()
    for ms, a in ((23,.22),(41,.17),(67,.12),(97,.08)): k = int(ms*SR/1000); s[k:] += p[:-k, ::-1]*a*w
    return s
m = eco(mus, .8) + eco(fx, .6); m *= .84 / np.abs(m).max(); m[-int(.05*SR):] *= np.linspace(1, 0, int(.05*SR))[:, None]
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m*32767).astype('<i2').tobytes()); w.close()
