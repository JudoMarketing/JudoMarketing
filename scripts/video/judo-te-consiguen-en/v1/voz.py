"""Voz en inglés: aprieta las pausas de cada toma, la coloca en su escena al golpe y calza cada palabra con la escena en español.
Deja voz/voz.wav, tiempos.js (reloj del video en inglés) y calce.json (reloj inglés -> reloj español, lo usa ritmo.py)."""
import json, subprocess, wave, numpy as np
SR, B = 48000, 60 / 101.02; T = json.load(open('voz/tomas.json')); ES = json.loads(open('tiempos-es.js').read().split('window.VOZ=')[1].split(';')[0]); ME = json.loads(open('tiempos-es.js').read().split('window.MSJ=')[1].split(';')[0])
_w = T['4'][0]['w']; _w[6][2] = 2.47; _w[7][1] = 2.72 # ElevenLabs marcó tarde el silencio del chiste: medido en la onda
TOMA = {'1': 'a', '2': 'a', '3': 'b', '4': 'a', '5': 'b', '6': 'b', '7': 'b', '8': 'a', 'm': 'a'}; TEMPO = {'1': 1.06, '2': 1.05, '3': 1.07, '4': 1.04, '5': 1.0, '6': 1.03, '7': 1.0, '8': 1.05, 'm': 1.08}
CES = [0, 3.861, 8.612, 13.66, 23.467, 33.567, 39.805, 53.485, 62.375] # cortes de escena en el video en español
ff = lambda a, x=None: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error'] + a + ['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=None if x is None else x.astype('f4').tobytes(), capture_output=True, check=True).stdout, 'f4').copy()
def toma(n):
    t = next(q for q in T[n] if q['t'] == TOMA[n]); x = ff(['-i', f"voz/v{n}{TOMA[n]}.mp3"]); w = t['w']; h = SR // 200
    r = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); v = r > max(r) * 10 ** (-34 / 20); i0, i1 = int(np.argmax(v)), len(v) - int(np.argmax(v[::-1])); sal, mapa, pos, i = [], [], 0, i0
    while i < i1:
        j = i
        while j < i1 and v[j] == v[i]: j += 1
        a, b = i * h, j * h; d = b - a; q = d if v[i] else min(d, int((.28 if d > .24 * SR else .16) * SR))
        if q == d: y = x[a:b].copy()
        else: k = q // 2; s1, s2 = x[a:a + k].copy(), x[b - (q - k):b].copy(); m = min(k, int(.02 * SR)); s1[k - m:] *= np.linspace(1, 0, m); s2[:int(.006 * SR)] *= np.linspace(0, 1, int(.006 * SR)); y = np.concatenate([s1, s2])
        mapa.append((a / SR, b / SR, pos / SR, (pos + q) / SR)); sal.append(y); pos += q; i = j
    y = np.concatenate(sal); cola = x[i1 * h:i1 * h + int(.20 * SR)].copy()
    if len(cola): cola *= np.linspace(1, 0, len(cola)); y = np.concatenate([y, cola])
    def f(s):
        for a, b, c, d in mapa:
            if s < a: return c
            if s <= b: return c + (s - a) * (d - c) / (b - a)
        return mapa[-1][3]
    k = TEMPO[n]; eq = ',equalizer=f=280:t=q:w=0.9:g=-2' if n == 'm' else ''
    z = ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'rubberband=tempo={k}:formant=preserved:pitchq=quality,highpass=f={120 if n == "m" else 75},acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90{eq}'], y)
    z *= 10 ** (-20 / 20) / np.sqrt((z[np.abs(z) > .01] ** 2).mean()); return z, [(a, f(b) / k, f(c) / k) for a, b, c in w]
C = {n: toma(n) for n in TOMA}; fin = lambda w: w[-1][2]
def parte(n, tras): # parte una toma en el silencio después de una palabra
    z, w = C[n]; k = [a for a, _, _ in w].index(tras); a, b = int((w[k][2] - .02) * SR), int((w[k + 1][1] + .03) * SR); h = SR // 100; e = [np.abs(z[i:i + h]).mean() for i in range(a, max(a + 1, b - h), h // 2)]; q = a + int(np.argmin(e)) * (h // 2) + h // 2; g = int(.012 * SR); z1, z2 = z[:q].copy(), z[q:].copy(); z1[-g:] *= np.linspace(1, 0, g); z2[:g] *= np.linspace(0, 1, g)
    return (z1, w[:k + 1]), (z2, [(a_, b_ - q / SR, c_ - q / SR) for a_, b_, c_ in w[k + 1:]])
P4 = parte('4', 'up...')
# (voz en inglés, palabra española a la que se ancla): mismo sentido, misma imagen
ANC = {2: [('solid', 9)], 3: [('On', 4), ('tap', 8)], 5: [('We', 13), ('sixty', 23)], 6: [('We', 4), ('You', 8), ('From', 11), ('hundred', 12)],
       7: [('Yudito', 6), ('Judo', 9), ('helps', 14), ('social', 20), ('fourteen', 23), ('no', 26), ('And', 29), ('less', 34), ('ten', 36)], 8: [('form,', 2), ('free', 7), ('You', 9), ('like', 13)]}
CAL, W, sal, c = [(0., 0.)], [], [], 0.
for s in range(1, 9):
    c0 = c; ini = c0 + (.20 if s == 1 else .14); D = CES[s] - CES[s - 1]; pon = lambda w, i: [(a, i + b, i + d) for a, b, d in w]; ver = ES[s - 1]
    if s != 4:
        z, w = C[str(s)]; w = pon(w, ini); sal.append((ini, z)); CAL += [(next(b for a, b, _ in w if a == p), ver[k][1]) for p, k in ANC.get(s, [])]; f = w[-1][2]
    else:
        (z1, w1), (z2, w2) = P4; w1 = pon(w1, ini); zm, wm = C['m']; im = w1[-1][2] + .12; wm = pon(wm, im); i2 = wm[-1][2] + .30; w2 = pon(w2, i2); sal += [(ini, z1), (im, zm), (i2, z2)]; w = w1 + w2; MSJ = wm; f = w2[-1][2]
        g = lambda ws, p, q=1: next(x[q] for x in ws if x[0] == p); CAL += [(g(w1, 'Ever'), ver[2][1]), (w1[-1][2], ver[6][2]), (wm[0][1], ME[0][1]), (wm[-1][2], ME[-1][2]), (w2[0][1], ver[7][1]), (g(w2, 'Let'), ver[9][1]), (g(w2, 'book'), ver[12][1]), (g(w2, 'reminder.'), ver[17][1])]
    minimo = D if s in (4, 5, 7) else D - .01; aire = {1: .30, 2: .22, 3: .30, 4: .30, 5: 1.1, 6: .62, 7: .55}.get(s, 0)
    c = np.ceil((f + aire) / (B / 2) - 1e-6) * (B / 2) if s < 8 else c0 + max(D, f - c0 + 4.2); CAL.append((float(c), CES[s])); W.append([(a, round(b, 3), round(d, 3)) for a, b, d in w]); print(f'{s}: {c0:6.2f} a {c:6.2f} ({c - c0:5.2f}, en español {D:5.2f})  voz hasta {f:.2f}')
CAL = [(round(float(a), 4), round(float(b), 4)) for a, b in CAL]; tot = CAL[-1][0]; tot = round(tot * 24) / 24; CAL[-1] = (tot, CES[-1]); out = np.zeros(int(tot * SR))
for i, z in sal: a = int(i * SR); z = z[:len(out) - a]; out[a:a + len(z)] += z
for (a, u), (b, v) in zip(CAL, CAL[1:]): r = (v - u) / (b - a); print(f'   {a:6.2f}-{b:6.2f}  velocidad de la imagen {r:.2f}' + ('   <<<' if not .6 < r < 1.55 else ''))
out *= .7 / np.abs(out).max(); o = wave.open('voz/voz.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out * 32767).astype('<i2').tobytes()); o.close()
json.dump(CAL, open('calce.json', 'w')); open('tiempos.js', 'w').write('window.VOZ=' + json.dumps(W) + ';\nwindow.MSJ=' + json.dumps([(a, round(b, 3), round(d, 3)) for a, b, d in MSJ]) + ';\n'); print('total', tot, 'cuadros', round(tot * 24))
