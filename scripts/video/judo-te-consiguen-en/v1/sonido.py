#!/usr/bin/env python3
"""Mezcla: voz de Junior + una canción real (CC0) + efectos hechos aquí, cada uno en el cuadro en que se ve.
python3 sonido.py salida.wav [medianoche|desvio|fiesta|tropical|suave]"""
import sys, os, json, subprocess, numpy as np, ritmo; EV = []
SR, DUR = 48000, ritmo.DUR; N = int(SR * DUR); rng = np.random.default_rng(5)
D8 = ritmo.D8; VID = 0 # 1 = los segundos que siguen ya son del video de hoy
mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
T = lambda d: np.arange(int(SR * d)) / SR
def pon(p, t, x, db=0, pan=0.0):
    if p is fx: t = ritmo.en(ritmo.nuevo(float(t)) if not VID else float(t) - (VID - 1)); EV.append((round(float(t), 3), sys._getframe(1).f_lineno, db))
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
VC = lambda ps: [(ritmo.en(ritmo.vn(a)), v) for a, v in ps]; VE = lambda ps: [(ritmo.en(a), v) for a, v in ps] # segundos del montaje del 28 dic
def lee(f, af='anull', c=2): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', str(c), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, c).astype(float)
# ── la canción, arrancada en su primer golpe fuerte. «Midnight Cruiser» y «Detour», de Zane Little (CC0)
cual = sys.argv[2] if len(sys.argv) > 2 else 'medianoche'
f, ini, af = {'medianoche': ('musica/Midnight_Cruiser.mp3', .630, 'anull'), 'desvio': ('musica/Detour.mp3', .924 / 1.0102, 'atempo=1.0102'),
    # 31 dic, tres para escoger (CC0, freemusicarchive.org): «Latin Village Party» de John Bartmann, «Mirihi» de Shaloza y «Smooth jacket» de TRG Banks. (archivo, primer golpe del compás donde entra, al tempo del video)
    'fiesta': ('musica/Latin_Village_Party.mp3', 23.465 * 94.02 / 101.02, 'rubberband=tempo=1.07445'), 'tropical': ('musica/Mirihi.mp3', 38.948 * 100 / 101.02, 'rubberband=tempo=1.0102'), 'suave': ('musica/Smooth_jacket.mp3', 40.383 * 102.49 / 101.02, 'rubberband=tempo=.98566')}[cual]
m = lee(f, af)[int(ini * SR):][:N]; mus[:len(m)] = m; mus *= 10 ** (-19 / 20) / np.sqrt((mus ** 2).mean())
F = np.stack([np.convolve(mus[:, c], np.ones(1), 'same') for c in (0, 1)], 1)
def bajo_paso(x, hz_): X = np.fft.rfft(x, axis=0); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (1 / (1 + (q / hz_) ** 4))[:, None], len(x), axis=0)
sorda = bajo_paso(mus, 520); w = curva(VE([(0, 0), (15.4, 0), (15.9, 1), (19.95 - D8, 1), (20.3 - D8, .6), (21.18 - D8, .6), (21.33 - D8, 0)]) + VC([(41.3, 0), (41.6, .8), (42.2, .8), (42.3, 0), (47.7, 0), (48.05, 1), (48.4, .7), (48.8, 0)]))[:, None]
mus = mus * (1 - w) + sorda * w * 1.25
# ── efectos (segundos de esc1.py … esc8.py)
R_ = lambda d, lo, hi: filtra(rng.normal(size=int(SR * d)), lo, hi)
def clics(a, b, n, db=-18, f=1500): [pon(fx, a + (b - a) * i / n, clic(f + 180 * (i % 4), 150), db + (i % 3), .15 * (-1) ** i) for i in range(n)]
def paso(t, db=-20, pan=0): pon(fx, t, golpe(140, .09), db, pan)
# 1 · busca, salen otros, se va
clics(.06, .52, 10)
for i in range(3): pon(fx, .66 + i * .20, pop(360 + 60 * i), -11, -.2 + .2 * i)
pon(fx, 1.94, aire(.42, 600, 3200), -18); [paso(2.30 + i * .23, -19, min(.9, .2 + i * .15)) for i in range(7)]; pon(fx, 3.0, goma(300, .5)[::-1], -24, -.3)
# 2 · al oído, dominó, página, filas y reseñas (reloj de esc2 pasado al nuevo)
V2 = lambda u: np.interp(u, [4.16, 5.3, 6.5, 9.15], [3.861, 5.0, 6.64, 8.61])
x = T(.62); pon(fx, 4.12, R_(.62, 2500, 7000) * np.sin(np.pi * x / .62) * (.6 + .4 * np.sin(2 * np.pi * 9 * x)), -29, -.3); pon(fx, V2(5.18), aire(.34, 500, 2600), -19); pon(fx, V2(5.46), golpe(110, .2), -13)
for i in range(10): t0 = V2(5.60 + (i + .9) * .092); pon(fx, t0, clic(1000 + i * 80, 210 + i * 12), -7, -.4 + i * .08); pon(fx, t0, golpe(130 + i * 7, .14), -13, -.4 + i * .08)
pon(fx, V2(6.52), pop(330), -12); [pon(fx, V2(6.52) + i * .06, campana(76 + (0, 7)[i], 1.0), -22) for i in range(2)]
for r in range(3): [pon(fx, V2(6.62 + .05 * r + j * .105 + .18), clic(1300 + 90 * j + 200 * r, 230), -19, (-.7, 0, .7)[r]) for j in range(9)]
for i, t0 in enumerate((6.55, 6.86, 7.22, 7.56, 7.92, 8.24, 8.52)): pon(fx, V2(t0), goma(240 + i * 30, .2), -19, .5 * (-1) ** (i + 1)); pon(fx, V2(t0) + .10, pop(420 + i * 45), -16, .5 * (-1) ** (i + 1))
# 3 · mensajes, menú, tienda, pedido
for i, t0 in enumerate((8.627, 8.776, 8.924, 9.072, 9.221)): pon(fx, t0, pop(320 + i * 55), -12, .4 * (-1) ** i)
pon(fx, 9.518, pop(200), -9); pon(fx, 9.518, golpe(75, .3), -11); [pon(fx, 9.667 + i * .13, marimba(67 - 4 * i, .5), -17) for i in range(2)]
pon(fx, 10.3, aire(.26, 3000, 500), -17); pon(fx, 10.46, aire(.34, 700, 2600), -19); pon(fx, 11.0, golpe(85), -10); x = T(1.9); pon(fx, 10.52, R_(1.9, 3500, 9000) * np.minimum(1, np.minimum(x / .1, (1.9 - x) / .12)) * (rng.random(len(x)) ** 6 + .1), -25)
for t0, q_ in ((11.55, 1700), (12.07, 1350), (12.70, 1900), (12.98, 2400)): pon(fx, t0, clic(q_, 160), -4 + 4 * (q_ == 2400)); pon(fx, t0, golpe(110, .14), -14)
pon(fx, 12.22, aire(.42, 600, 3000), -16); pon(fx, 13.06, pop(520), -10); [pon(fx, 13.08 + i * .07, campana(81 + (0, 7)[i], 1.0), -17) for i in range(2)]
# 4 · reloj, vibra, silencio y se escribe; flores; reserva; recordatorio
[pon(fx, 13.80 + i * .42, clic(3200 - 500 * (i % 2), 500), -15, -.5) for i in range(5)]; pon(fx, 13.86, pop(480), -15, .3)
VID = 1 # vibra en su mano, el teléfono viene al frente, la clienta lee mientras se escribe, y vuelve a la mano
for k in range(2): x = T(.13); pon(fx, 15.02 + k * .17, np.sign(np.sin(2 * np.pi * 150 * x)) * np.minimum(1, (.13 - x) / .02) * np.minimum(1, x / .01), -18, .2)
pon(fx, 15.36, aire(.60, 500, 2800), -17); pon(fx, 15.92, golpe(62, .4), -10); pon(fx, 15.94, pop(520), -15)
MS = [(w_, ritmo.es(a_), ritmo.es(b_)) for w_, a_, b_ in json.loads(open('tiempos.js').read().split('window.MSJ=')[1].split(';')[0])]
for j, (w_, p_, q_) in enumerate(MS):
    for i in range(0, len(w_), 2): pon(fx, p_ + (q_ - p_) * .8 * i / len(w_), clic(2100 + 260 * ((i + j) % 5), 240), -19 + (i % 3), .12 * (-1) ** i) # teclas suaves, por debajo de su voz
pon(fx, 19.92 - D8, aire(.42, 2800, 500), -18); pon(fx, 20.32 - D8, golpe(120, .12), -15); VID = 0
[pon(fx, 19.78 + i * .13, marimba(76 - i * 2 - (i > 2), .7), -14, .3 * np.sin(i)) for i in range(6)]
pon(fx, 20.70, pop(330), -17); pon(fx, 21.26, clic(1700, 170), -5); pon(fx, 21.76, clic(2300, 150), 0); pon(fx, 21.76, golpe(105, .14), -13); [pon(fx, 22.44 + i * .14, campana(88 + 5 * i, .7), -21, .2) for i in range(2)]; [paso(22.30 + i * .2, -19, .6 - .1 * i) for i in range(4)]; pon(fx, 23.0, goma(260, .24), -19); pon(fx, 23.22, golpe(120, .16), -14, .3); [pon(fx, 23.3 + i * .07, marimba(69 + (0, 4, 7, 12)[i], .6), -17, .2) for i in range(4)]
# 5 · la arma él y se cae; Judo la trae; precio
x = T(.3); pon(fx, 25.5, goma(420, .3)[::-1], -17); pon(fx, 26.12, golpe(120, .25), -8, .2); pon(fx, 26.12, clic(700, 160), -8, .2); pon(fx, 26.24, golpe(150, .12), -16, .2); pon(fx, 26.46, golpe(100, .28), -7); pon(fx, 26.46, clic(560, 140), -8); pon(fx, 26.60, golpe(140, .12), -15)
pon(fx, 26.06, pop(300), -13); pon(fx, 26.92, pop(420), -14); pon(fx, 27.28, pop(220), -10); pon(fx, 27.86, aire(.3, 2600, 600), -20)
[paso(28.095 + i * .2, -16, .7 - .12 * i) for i in range(5)]; pon(fx, 28.84, aire(.42, 500, 2400), -18); pon(fx, 29.27, golpe(78, .32), -7); pon(fx, 29.27, clic(1000, 140), -8)
pon(fx, 29.50, clic(2300, 260), -8); pon(fx, 29.60, clic(2300, 260), -7); [pon(fx, 29.60 + i * .07, campana(76 + (0, 4, 7, 12)[i], 1.3), -17, .1) for i in range(4)]
pon(fx, 30.26, aire(.26, 600, 3200), -18); pon(fx, 30.44, golpe(64, .45), -8); pon(fx, 30.98, pop(440), -12); [pon(fx, 31.0 + i * .06, campana(84 + (0, 7)[i], 1.0), -20) for i in range(2)]; pon(fx, 32.38, pop(560), -10); pon(fx, 32.40, campana(88, 1.0), -19)
# 6 · consultorio, tarjetas, sala, precio
pon(fx, 34.0, aire(.4, 500, 2600), -18); [pon(fx, 34.7 + i * .11, clic(3800, 700), -27, -.3) for i in range(5)]
for i in range(3): pon(fx, 35.58 + i * .28, pop(400 + 70 * i), -12, -.3 + .3 * i); [pon(fx, 35.55 + i * .28 + (k + 1) / 9, clic(2600 + 200 * i, 400), -22, -.3 + .3 * i) for k in range(9)]
pon(fx, 37.05, aire(1.3, 2200, 450), -18); [pon(fx, 37.46 + i * .084, pop(420 + 45 * i), -19, -.5 + i * .2) for i in range(6)]; pon(fx, 38.324, golpe(54, .5), -8); pon(fx, 38.324, clic(420, 110), -12); pon(fx, 38.621, pop(350), -12); [pon(fx, 38.63 + i * .06, campana(79 + (0, 5)[i], 1.2), -20) for i in range(2)]
# 7 · el fajo se va; monedas y engranajes; diez centavos; blanco
x = T(.2); pon(fx, 41.0, R_(.2, 1800, 6500) * np.sin(np.pi * x / .2), -17, .1); [paso(41.38 + i * .2, -17, min(.9, .2 + .15 * i)) for i in range(5)]; pon(fx, 41.5, pop(210), -13); [pon(fx, 41.62 + i * .14, marimba(64 - 3 * i, .6), -17) for i in range(3)]
VID = 1 + D8; VB = 45.749 + ritmo.S7 + D8; V7 = lambda u: VB - (28.778 - u) / 1.275 # reloj de esc7 -> segundo del video
pon(fx, 43.03, pop(330), -11); pon(fx, 43.06, golpe(85, .25), -13); pon(fx, 44.14, pop(410), -13); pon(fx, 44.18, campana(81, 1.0), -21)
for i, t0 in enumerate((45.73, 46.33, 46.92)): # moneda que entra, anuncio que sale
    pon(fx, t0, moneda(1250 + i * 38), -14, .4); pon(fx, t0 + .05, golpe(80 + i * 2, .2), -11, .2); pon(fx, t0 + .19, aire(.26, 700, 3000), -20, -.3 + .3 * i); pon(fx, t0 + .42, pop(440 + 70 * i), -13, -.4 + .4 * i)
for i in range(6): pon(fx, 47.47 + i * .048, pop(620 + 60 * i), -20, .4 * (-1) ** i)
pon(fx, 48.02, aire(.40, 600, 3600), -18); pon(fx, 48.42, pop(440), -10); [pon(fx, 48.44 + i * .06, campana(81 + (0, 5)[i], 1.1), -18) for i in range(2)]; pon(fx, 48.72, pop(300), -17)
pon(fx, 49.90, aire(.32, 2600, 600), -18, .3); pon(fx, 50.20, golpe(100, .2), -13); [(pon(fx, 50.64 + .13 * i, R_(.11, 1500, 6000) * np.hanning(int(SR * .11)), -13, .2 * (-1) ** i), pon(fx, 50.73 + .13 * i, golpe(125 - 20 * i, .16), -10)) for i in range(2)]; pon(fx, 51.14, aire(.34, 2400, 400), -19)
for i in range(22): t0 = V7(27.18 + 1.30 * (i / 21) ** .85); pon(fx, t0, moneda(1364 + i * 38), -21, .3 + .2 * np.sin(i)); pon(fx, t0 + .05, golpe(86 + i * 2, .2), -20, .2)
g, i = 45.8, 0
while g < 52.2: pon(fx, g, clic(700, 220), -25 if g < 51.1 else -24, .3 * (-1) ** i); g += .297 if g < 46.9 else .198 if g < 51 else max(.05, .14 - (g - 51) * .08); i += 1
x = T(1.3); pon(fx, 50.98, np.sin(2 * np.pi * np.cumsum(180 * 2 ** (x / 1.3 * 2.3)) / SR) * (x / 1.3) ** 2 * .7 + aire(1.3, 500, 5000) * (x / 1.3), -23); VID = 0
pon(fx, 45.86, golpe(74, .4), -7); pon(fx, 45.86, campana(72, .9), -16); [pon(fx, 46.80 + i * .06, campana(86 + (0, 3, 7)[i], 1.1), -19) for i in range(3)]; pon(fx, 47.45, aire(.75, 900, 6000), -17)
# 8 · formulario, borrador, vuelve el cliente, cierre
pon(fx, 48.12, pop(300), -12)
for t0, q_ in ((48.86, 1700), (49.20, 1400), (49.72, 1500)): pon(fx, t0, clic(q_, 160), -4); pon(fx, t0, golpe(110, .14), -14)
pon(fx, 49.80, aire(.42, 600, 3600), -17); pon(fx, 50.12, pop(520), -9); [pon(fx, 50.14 + i * .07, campana(74 + (0, 5, 9, 14)[i], 1.3), -16, .2 * (-1) ** i) for i in range(4)]
pon(fx, 51.10, pop(360), -14); pon(fx, 51.40, pop(480), -10); pon(fx, 51.42, campana(88, 1.0), -18); pon(fx, 52.32, aire(.32, 600, 3000), -20); [paso(52.61 + i * .2, -17, .1 + .1 * i) for i in range(6)]; pon(fx, 52.98, clic(900, 130), -12, .4); [pon(fx, 53.12 + i * .16, campana(93 + 4 * (i % 2), .8), -17, .4) for i in range(2)]
pon(fx, 53.76, golpe(68, .45), -9); pon(fx, 53.915, pop(330), -13); pon(fx, 54.064, pop(440), -15); pon(fx, 54.361, pop(520), -15); pon(fx, 54.658, campana(88, 1.6), -18, .3)
def eco(p, w): # un cuarto pequeño
    s = p.copy()
    for d, a in ((.021, .32), (.037, .24), (.059, .17), (.083, .11)): k = int(d * SR); s[k:] += w * a * p[:-k, ::-1]
    return s
voz = np.zeros(N); v = lee('voz/voz.wav', c=1)[:, 0][:N]; voz[:len(v)] = v
# palabras que quedaron bajitas suben hasta 6.5 dB (finales de frase, los «al mes»); luego se liman los picos
W_ = [w for e_ in json.loads(open('tiempos.js').read().split('window.VOZ=')[1].split(';')[0]) for w in e_] + [(w_, ritmo.en(a_), ritmo.en(b_)) for w_, a_, b_ in MS]; me = lambda a, b: 20 * np.log10(np.sqrt((voz[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-6); NW = [me(a, b) for _, a, b in W_]; meta = np.median(NW) - 1.5; gp = np.zeros(N)
for (_, a, b), l in zip(W_, NW): gp[int((a - .01) * SR):int((b + .06) * SR)] = np.clip(meta - l, 0, 6.5)
k_ = int(.05 * SR); gp = np.convolve(gp, np.ones(k_) / k_, 'same'); voz *= 10 ** (gp / 20)
def lima(x, tope, h=.004): # limitador con anticipación
    p = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); n_ = int(h * SR); q = -(-len(p) // n_); b_ = np.array([p[i * n_:(i + 1) * n_].max() for i in range(q)]); b_ = np.maximum(b_, np.maximum(np.roll(b_, 1), np.roll(b_, -1))); g_ = np.minimum(1, tope / np.maximum(b_, 1e-9)); r_ = g_.copy()
    for i in range(1, q): r_[i] = min(g_[i], r_[i - 1] + (1 - r_[i - 1]) * .06)
    g_ = np.interp(np.arange(len(p)), (np.arange(q) + .5) * n_, r_); return x * (g_ if x.ndim == 1 else g_[:, None])
voz = lima(voz, .42)
# la canción baja cuando habla Junior y vuelve a subir en las pausas
n = SR // 100; e = np.array([np.sqrt((voz[i:i + n] ** 2).mean()) for i in range(0, N, n)]); a = (e > .008).astype(float); a = np.array([a[max(0, i - 15):i + 4].max() for i in range(len(a))]); s = np.zeros(len(a)); y = 0
for i, z in enumerate(a): y += (z - y) * (.35 if z > y else .06); s[i] = y
duck = np.interp(np.arange(N), np.arange(len(s)) * n, s); gan = 10 ** ((-4 - 11 * duck) / 20)
mus *= (gan * curva(VE([(0, .9), (.1, 1), (15.4, 1), (15.95, .55), (19.95 - D8, .55), (21.28 - D8, .8), (21.48 - D8, 1)]) + VC([(47.8, 1), (48.05, .4), (48.6, 1), (53.6, 1), (53.9, 1.3), (55.8, 1.25), (57, 0)])))[:, None]
fx = eco(fx, .6) * .8 * 10 ** (-7.5 * duck / 20)[:, None]
if cual not in ('medianoche', 'desvio'): # canciones con más percusión: baja un poco más justo en las palabras que se pierden
    r_ = lambda x: np.sqrt((x ** 2).mean()) + 1e-6; ex = np.zeros(N)
    for _, a_, b_ in W_:
        i, j = int((a_ - .02) * SR), int((b_ + .02) * SR); v_, m_, f_ = r_(voz[i:j]), r_(mus[i:j]), r_(fx[i:j] * .63); q_ = (v_ / 10 ** (7 / 20)) ** 2 - f_ ** 2
        ex[i:j] = np.maximum(ex[i:j], np.clip(20 * np.log10(m_ / np.sqrt(max(q_, 1e-12))), 0, 6))
    k_ = int(.09 * SR); mus *= 10 ** (-np.convolve(ex, np.ones(k_) / k_, 'same') / 20)[:, None]
total = mus + fx * 10 ** (-4 / 20) + voz[:, None]
def guarda(f, x): x = np.clip(x, -1.5, 1.5) * .5; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f], input=x.astype('f4').tobytes(), check=True)
total = lima(total, .80); guarda(sys.argv[1], total)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); ha = np.repeat(a, n)[:N] > .5
print(cual, 'voz', round(db(voz[ha]), 1), 'cancion bajo la voz', round(db(mus[ha]), 1), 'cancion en pausas', round(db(mus[~ha]), 1), 'efectos bajo la voz', round(db(fx[ha]), 1), 'tope', round(float(np.abs(total).max()), 2))
if os.environ.get('PISTAS'): # pistas separadas y lista de efectos, para el auditor de audio
    d = os.environ['PISTAS'] + '/'; guarda(d + 'voz.wav', np.repeat(voz[:, None], 2, 1)); guarda(d + 'musica.wav', mus); guarda(d + 'efectos.wav', fx * 10 ** (-4 / 20)); open(d + 'efectos.txt', 'w').write('segundo  linea de sonido.py  dB\n' + '\n'.join(f'{t}  {l}  {b}' for t, l, b in sorted(EV)))
D_ = [(20 * np.log10((np.sqrt((voz[int(a_ * SR):int(b_ * SR)] ** 2).mean()) + 1e-6) / (np.sqrt(((mus[int(a_ * SR):int(b_ * SR)] + fx[int(a_ * SR):int(b_ * SR)] * .63) ** 2).mean()) + 1e-6)), w_, a_) for w_, a_, b_ in W_]
print('palabras a menos de 6 dB:', sum(d < 6 for d, _, _ in D_), 'de', len(D_), ' las peores:', [(w_, round(a_, 2), round(d, 1)) for d, w_, a_ in sorted(D_)[:8]])
