"""Aprieta las pausas de cada clip, lo acelera un poco y lo coloca al golpe. Deja voz/voz.wav y tiempos.js"""
import json, subprocess, wave, numpy as np
SR, P, TEMPO = 48000, 60/101.02, 1.0; import ritmo; TOT = ritmo.DUR
PAL = json.load(open('voz/palabras.json')); res = []
def lee(f, af='anull'): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy()
def aprieta(x):
    n = SR//200; r = np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0, len(x)-n, n)]); v = r > 10**(-37/20)
    i0, i1 = np.argmax(v), len(v)-np.argmax(v[::-1]); tramos, i = [], i0
    while i < i1:
        j = i
        while j < i1 and v[j] == v[i]: j += 1
        tramos.append((i*n, j*n, bool(v[i]))); i = j
    sal, mapa, pos = [], [], 0; F = int(.006*SR)
    for a, b, voz in tramos:
        d = b-a; q = d if voz else min(d, int((.30 if d > .24*SR else .16)*SR))
        if q == d: y = x[a:b].copy()
        else: m = q//2; s1, s2 = x[a:a+m].copy(), x[b-(q-m):b].copy(); k1, k2 = min(m, int(.02*SR)), min(q-m, F); s1[m-k1:] *= np.linspace(1, 0, k1); s2[:k2] *= np.linspace(0, 1, k2); y = np.concatenate([s1, s2]) # unión sin corte seco
        mapa.append((a/SR, b/SR, pos/SR, (pos+q)/SR)); sal.append(y); pos += q
    y = np.concatenate(sal); y[:F] *= np.linspace(0,1,F); e = x[i1*n:i1*n+int(.22*SR)].copy(); k = len(e); global COLA; COLA = k/SR; e *= np.minimum(1, np.linspace(1, 0, k)/.4) if k else 1; y = np.concatenate([y, e]) # la cola natural de la última palabra, sin cortarla
    def f(t):
        for a, b, c, d in mapa:
            if t < a: return c
            if t <= b: return c + (t-a)*(d-c)/(b-a)
        return mapa[-1][3]
    return y, f
clips = []; colas = []; COLA = 0; PAUSA = {4: ('vestido...', 3.35 - P)}; AIRE = {1: .35, 2: .25, 3: .55, 5: .45, 6: .45, 7: .35} # silencio dentro de la frase (se escribe el mensaje) y aire al final de la escena
for c in PAL:
    y, f = aprieta(lee(f"voz/v{c['id']}.mp3"))
    if c['id'] in PAUSA: # corta en el silencio más hondo después de la palabra
        w_, d_ = PAUSA[c['id']]; k = [w for w, _, _ in c['w']].index(w_); a_, b_ = int((f(c['w'][k][2]) - .10) * SR), int((f(c['w'][k + 1][1]) + .06) * SR); h = SR // 100; e_ = [np.abs(y[i:i + h]).mean() for i in range(a_, b_ - h, h // 2)]; q_ = a_ + int(np.argmin(e_)) * (h // 2) + h // 2; print('corte de la pausa', q_ / SR, 'nivel', min(e_)); y = np.concatenate([y[:q_] * np.minimum(1, np.arange(q_, 0, -1) / (.02 * SR)), np.zeros(int(d_ * SR), 'f4'), y[q_:] * np.minimum(1, np.arange(len(y) - q_) / (.008 * SR))]).astype('f4'); f0 = f; f = lambda t, f0=f0, q=q_ / SR, d=d_: f0(t) + (d if f0(t) > q else 0)
    colas.append(COLA); y.tofile('voz/t.f32')
    z = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','voz/t.f32','-af',f'rubberband=tempo={TEMPO}:formant=preserved:pitchq=quality,highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90','-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy()
    z *= 10**(-20/20)/np.sqrt((z[np.abs(z) > .01]**2).mean()); clips.append((z, [(w, f(a)/TEMPO, f(b)/TEMPO) for w, a, b in c['w']]))
t, ini = .10, []
for k, (z, w) in enumerate(clips):
    ini.append(t); fin = t + len(z)/SR - colas[k]
    g = np.ceil((fin + .20 + AIRE.get(k + 1, 0) - .15)/(P/2))*(P/2); t = g + .12   # el corte cae en medio golpe; la voz entra 6 centésimas después
    print(k+1, 'voz %.2f a %.2f  dura %.2f' % (ini[-1], fin, len(z)/SR), 'corte %.2f' % g)
tot = TOT; print('total', tot); out = np.zeros(int(tot*SR)); W = []
for (z, w), i in zip(clips, ini):
    a = int(i*SR); z = z[:len(out)-a]; out[a:a+len(z)] += z; W.append([(x, round(i+p, 3), round(i+q, 3)) for x, p, q in w])
# la clienta lee el mensaje en voz alta apenas termina «vestido…»
MW = json.load(open('voz/mensaje.json')); y, f = aprieta(lee('voz/mensaje.mp3', 'highpass=f=120,acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90')); y.tofile('voz/t.f32'); y = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','voz/t.f32','-af','equalizer=f=280:t=q:w=0.9:g=-3,equalizer=f=1500:t=q:w=0.7:g=2.5,equalizer=f=3200:t=q:w=1:g=2','-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy(); y = y * 10**(-20/20)/np.sqrt((y[np.abs(y) > .01]**2).mean()); a = next(q for x, p, q in W[3] if x == 'vestido...') + .10; i = int(a*SR); out[i:i+len(y)] += y; MW = [(w, round(a+f(p), 3), round(a+f(q), 3)) for w, p, q in MW]; print('mensaje', MW[0][1], MW[-1][2], 'sigue la voz en', next(p for x, p, q in W[3] if x == 'y'))
out *= .7/np.abs(out).max(); o = wave.open('voz/voz.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out*32767).astype('<i2').tobytes()); o.close()
open('tiempos.js', 'w').write('window.VOZ=' + json.dumps(W, ensure_ascii=False) + ';\nwindow.MSJ=' + json.dumps(MW, ensure_ascii=False) + ';\n')
for w in W: print('  '.join(f'{x} {p:.2f}' for x, p, q in w))
