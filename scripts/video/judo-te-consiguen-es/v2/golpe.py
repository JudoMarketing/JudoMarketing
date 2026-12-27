"""Tempo y primer golpe exactos de una canción. python3 golpe.py cancion.mp3"""
import subprocess, sys, numpy as np
SR = 22050; h = 128
m = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4')
def onda(lo, hi):
    W = np.lib.stride_tricks.sliding_window_view(m, 1024)[::h]; F = np.abs(np.fft.rfft(W*np.hanning(1024).astype('f4'))); f = np.fft.rfftfreq(1024, 1/SR)
    L = np.log1p(20*F[:, (f >= lo) & (f < hi)]).mean(1); d = np.maximum(0, np.diff(L, prepend=L[0])); return np.maximum(0, d - np.convolve(d, np.ones(80)/80, 'same'))
k, s = onda(30, 160), onda(1500, 6000); fr = SR/h; t = (np.arange(len(k))*h + 512)/SR
a = k/k.std() + s/s.std(); best = (0,)
for bpm in np.arange(96, 106, .02):
    P = 60/bpm; z = np.abs((a*np.exp(-2j*np.pi*t/P)).sum()) + .5*np.abs((a*np.exp(-4j*np.pi*t/P)).sum())
    if z > best[0]: best = (z, bpm)
P = 60/best[1]; ph = [(sum(np.interp(o + np.arange(0, t[-1]-1, P), t, a)), o) for o in np.arange(0, P, .004)]; o = max(ph)[1]
print('bpm %.2f golpe %.4f primero %.3f' % (best[1], P, o)); B = o + np.arange(int((t[-1]-o)/P))*P
kv, sv = np.interp(B, t, np.convolve(k, np.ones(5), 'same')), np.interp(B, t, np.convolve(s, np.ones(5), 'same'))
print('bombo por tiempo del compás', [round(float(kv[i::4].mean()/kv.mean()), 2) for i in range(4)], 'caja', [round(float(sv[i::4].mean()/sv.mean()), 2) for i in range(4)])
r = [20*np.log10(np.sqrt((m[int(x*SR):int((x+4*P)*SR)]**2).mean())+1e-6) for x in B[::4]]; print('nivel por compás', ' '.join('%.0f' % v for v in r)); print('compases en s', [round(float(x), 2) for x in B[::4]][:32])
