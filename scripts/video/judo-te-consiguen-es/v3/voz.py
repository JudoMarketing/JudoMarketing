"""Aprieta las pausas de cada clip, lo acelera un poco y lo coloca al golpe. Deja voz/voz.wav y tiempos.js"""
import json, subprocess, wave, numpy as np
SR, P, TEMPO = 48000, 60/101.02, 1.0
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
        else: m = q//2; y = np.concatenate([x[a:a+m], x[b-(q-m):b]])
        mapa.append((a/SR, b/SR, pos/SR, (pos+q)/SR)); sal.append(y); pos += q
    y = np.concatenate(sal); y[:F] *= np.linspace(0,1,F); y[-F:] *= np.linspace(1,0,F)
    def f(t):
        for a, b, c, d in mapa:
            if t < a: return c
            if t <= b: return c + (t-a)*(d-c)/(b-a)
        return mapa[-1][3]
    return y, f
clips = []
for c in PAL:
    y, f = aprieta(lee(f"voz/v{c['id']}.mp3")); y.tofile('voz/t.f32')
    z = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','voz/t.f32','-af',f'rubberband=tempo={TEMPO}:formant=preserved:pitchq=quality,highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90','-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy()
    z *= 10**(-20/20)/np.sqrt((z[np.abs(z) > .01]**2).mean()); clips.append((z, [(w, f(a)/TEMPO, f(b)/TEMPO) for w, a, b in c['w']]))
t, ini = .10, []
for k, (z, w) in enumerate(clips):
    ini.append(t); fin = t + len(z)/SR
    g = np.ceil((fin + .20)/(P/2))*(P/2); t = g + .12   # el corte cae en medio golpe; la voz entra 6 centésimas después
    print(k+1, 'voz %.2f a %.2f  dura %.2f' % (ini[-1], fin, len(z)/SR), 'corte %.2f' % g)
tot = fin + 1.9; out = np.zeros(int(tot*SR)); W = []
for (z, w), i in zip(clips, ini):
    a = int(i*SR); z = z[:len(out)-a]; out[a:a+len(z)] += z; W.append([(x, round(i+p, 3), round(i+q, 3)) for x, p, q in w])
out *= .7/np.abs(out).max(); o = wave.open('voz/voz.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out*32767).astype('<i2').tobytes()); o.close()
open('tiempos.js', 'w').write('window.VOZ=' + json.dumps(W, ensure_ascii=False) + ';\n')
for w in W: print('  '.join(f'{x} {p:.2f}' for x, p, q in w))
