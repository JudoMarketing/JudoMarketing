"""Une los cuadros 3D con el color, el brillo, los subtítulos y el cierre, a 1080 x 1920. python3 monta.py cuadros salida.mp4 | python3 monta.py cuadros hoja.jpg t1,t2,..."""
import sys, os, json, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W, H, FPS, N = 1080, 1920, 24, 1368; A = os.path.dirname(os.path.abspath(__file__)); CORTES = [0, 3.861, 8.612, 13.66, 24.05, 34.15, 40.388, 48.11, 51.08, 53.75, 57]; CZ = CORTES[:-1]
cl = lambda x, a=0., b=1.: max(a, min(b, x)); P = lambda t, a, b: cl((t - a) / (b - a)); out = lambda k: 1 - (1 - k) ** 3; sm = lambda k: k * k * (3 - 2 * k); back = lambda k, s=1.3: 0 if k <= 0 else 1 if k >= 1 else 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2
FU = {}
def F(s, p='Bold'): return FU.setdefault((s, p), ImageFont.truetype(f'{A}/Poppins-{p}.ttf', s))
VOZ = json.loads(open(f'{A}/tiempos.js').read().split('window.VOZ=')[1].split(';')[0]); GR = [[4, 2, 2], [4, 2, 5, 2], [3, 1, 4, 3], [2, 4, 1, 2, 3, 1, 5], [3, 3, 4, 3, 3, 3, 4, 4, 3], [4, 4, 3, 5], [3, 3, 2, 3, 4, 5], [3, 3, 3, 2, 3]]; SUB = []
for e, g in zip(VOZ, GR):
    assert sum(g) == len(e), (len(e), g); i = 0
    for n in g: SUB.append(e[i:i + n]); i += n
T_ = [(s[0][1] - .04, s) for s in SUB]; SUB = [(a, min(T_[i + 1][0] if i + 1 < len(T_) else 99, max(s[-1][2] + .28, a + .8), min(c for c in CORTES if c > s[-1][2])), s) for i, (a, s) in enumerate(T_)]
lim = lambda x: x.replace('Yudito', 'Judito').replace('vestido...', 'vestido…').replace('...', ',')
def sombra(capa, r=10, f=.75, dy=5): a = ImageChops.offset(capa.getchannel('A'), 0, dy).filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, int(v * f * 1.6))); s = Image.new('RGBA', capa.size, (12, 4, 30, 0)); s.putalpha(a); s.alpha_composite(capa); return s
SC = {}
def subt(t):
    for i, (a, b, s) in enumerate(SUB):
        if a <= t < b:
            j = max([k for k, w in enumerate(s) if t >= w[1] - .03] or [0])
            if (i, j) not in SC:
                pal = [lim(w[0]) for w in s]; f = F(66); sp = 18; an = [f.getlength(p) for p in pal]; R = list(range(len(an))); an_ = lambda l: sum(an[k] for k in l) + sp * (len(l) - 1); lin = [R] if an_(R) <= 790 else min(([R[:q], R[q:]] for q in R[1:]), key=lambda z: max(map(an_, z)))
                c = Image.new('RGBA', (1000, 250), (0, 0, 0, 0)); d = ImageDraw.Draw(c); y = 125 - 42 * (len(lin) - 1)
                for l in lin:
                    x = 500 - (sum(an[k] for k in l) + sp * (len(l) - 1)) / 2
                    for k in l:
                        if k == j: d.rounded_rectangle((x - 13, y - 41, x + an[k] + 13, y + 43), 20, fill=(125, 30, 240, 255))
                        d.text((x, y), pal[k], font=f, fill=(255, 255, 255, 255), anchor='lm'); x += an[k] + sp
                    y += 88
                SC[i, j] = sombra(c, 9, .8)
            return SC[i, j], back(P(t, a, a + .14)) * .14 + .86
    return None, 1
def logo(w):
    im = Image.open(f'{A}/img/logo.png').convert('RGBA'); m = Image.new('L', (im.width + 80, im.height + 80)); m.paste(im.getchannel('A'), (40, 40)); m = ImageChops.multiply(m, Image.new('L', m.size, 255)); den = m.filter(ImageFilter.GaussianBlur(7)); ci = m.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(13)); fr = den.point(lambda v: 255 if v > 118 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.5)); fr = ImageChops.multiply(fr, ci)
    o = Image.new('RGBA', m.size, (0, 0, 0, 0)); a = Image.new('RGBA', m.size, (58, 12, 130, 255)); a.putalpha(ci.filter(ImageFilter.GaussianBlur(1.2))); o.alpha_composite(a); b = Image.new('RGBA', m.size, (132, 34, 246, 255)); b.putalpha(fr); o.alpha_composite(b); l = Image.new('RGBA', m.size, (255, 255, 255, 255)); l.putalpha(m); o.alpha_composite(l); return sombra(o.resize((w, w * o.height // o.width), Image.LANCZOS), 16, .55, 8)
def texto(ls, w=1000): # [(texto, tam, peso, color)]
    h = sum(int(s * 1.32) for _, s, _, _ in ls) + 30; c = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c); y = 15
    for tx, s, p, co in ls: d.text((w / 2, y + s * .66), tx, font=F(s, p), fill=co, anchor='mm'); y += int(s * 1.32)
    return sombra(c, 9, .95, 3)
BL = (255, 255, 255, 255); LI = (226, 205, 255, 255); LOGO = logo(640); URL = texto([('Llena la forma. Sin tarjeta.', 45, 'SemiBold', BL), ('judomarketing.net', 80, 'Bold', BL)]); PRO = texto([('Promo solo para Venezuela y Colombia.', 40, 'Bold', (255, 222, 110, 255)), ('Estos no son nuestros precios regulares.', 36, 'SemiBold', BL)]); DIR = texto([('66 W Flagler St, Suite 900', 38, 'SemiBold', BL), ('Miami, FL 33130', 38, 'SemiBold', BL)])
PAN = Image.new('RGBA', (1000, 620), (0, 0, 0, 0)); ImageDraw.Draw(PAN).rounded_rectangle((60, 60, 940, 560), 60, fill=(40, 6, 96, 205)); PAN = PAN.filter(ImageFilter.GaussianBlur(26))
def pega(im, c, x, y, e=1., a=1.): # centro x, y
    if a <= 0 or e <= .01: return
    if abs(e - 1) > .002: c = c.resize((max(1, int(c.width * e)), max(1, int(c.height * e))), Image.BICUBIC)
    if a < 1: c = c.copy(); c.putalpha(c.getchannel('A').point(lambda v: int(v * a)))
    im.paste(c, (int(x - c.width / 2), int(y - c.height / 2)), c)
x = np.linspace(0, 1, 256); q = np.clip(x / .925, 0, 1.2); q = np.where(q > .82, .82 + .18 * np.tanh((q - .82) / .18), q); q = q + .055 * np.sin(2 * np.pi * (q - .5)) * 1.0 * (q < 1); LUT = (np.clip(q, 0, 1) * 255).astype('u1')
yy, xx = np.mgrid[0:H // 4, 0:W // 4]; VI = Image.fromarray((255 * (1 - .26 * np.clip((((xx / (W / 4) - .5) / .72) ** 2 + ((yy / (H / 4) - .5) / .72) ** 2), 0, 1) ** 1.4)).astype('u1')).resize((W, H), Image.BICUBIC); VI = Image.merge('RGB', (VI,) * 3)
def TINTA(im, k): # la tarjeta de los $0.10: las letras más oscuras, sin tocar lo demás
    a = np.asarray(im.crop((60, 240, 1050, 890))).astype('f4'); m = np.clip((a.mean(2, keepdims=True) - 110) / 50, 0, 1); b = 255 * np.clip(a / 236, 0, 1) ** 2.7; im = im.copy(); im.paste(Image.fromarray((a + (b - a) * k * m).clip(0, 255).astype('u1')), (60, 240)); return im
def cuadro(n, D):
    t = n / FPS; im = Image.open(f'{D}/{n:04d}.jpg').convert('RGB'); c0 = max(c for c in CORTES if c <= t + .02); k = 1 + .045 * (1 - out(P(t, c0, c0 + .30))) * (c0 > 0)
    if k > 1.001: w, h = im.size; dx, dy = w * (1 - 1 / k) / 2, h * (1 - 1 / k) / 2; im = im.resize((W, H), Image.LANCZOS, (dx, dy, w - dx, h - dy))
    else: im = im.resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(1.6, 55, 2)); a = LUT[np.asarray(im)].astype('f4'); g = a @ np.array([.3, .59, .11], 'f4'); a = np.clip(g[..., None] + (a - g[..., None]) * 1.13, 0, 255); im = Image.fromarray(a.astype('u1'))
    ch = im.resize((W // 6, H // 6), Image.BOX); b = np.asarray(ch).astype('f4'); l = b.max(2); b = b * np.clip((l - 205) / 50, 0, 1)[..., None]; b = Image.fromarray(b.astype('u1')); f = .13 + (.45 * P(t, 44.5, 45.7) if 43 <= t < 45.80 else 0); gl = np.asarray(b.filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC)).astype('f4') * .55 + np.asarray(b.filter(ImageFilter.GaussianBlur(16)).resize((W, H), Image.BICUBIC)).astype('f4') * .8
    if 45.80 <= t < 48.11: f = .45 - .40 * sm(P(t, 45.80, 46.03)) + .5 * sm(P(t, 47.55, 47.9)); im = TINTA(im, sm(P(t, 45.83, 46.03)))
    s = np.asarray(im).astype('f4'); s = 255 - (255 - s) * (1 - np.clip(gl * f, 0, 255) / 255); im = ImageChops.multiply(Image.fromarray(s.astype('u1')), VI)
    if t >= 53.745:
        k = P(t, 53.80, 54.15); pega(im, LOGO, 512, 470, .82 + .18 * back(k), sm(P(t, 53.80, 53.98))); pega(im, PAN, 505, 1272, 1, sm(P(t, 54.24, 54.44))); k = back(P(t, 54.32, 54.54)); pega(im, URL, 510, 1128, k, P(t, 54.32, 54.42)); k = back(P(t, 54.62, 54.84)); pega(im, PRO, 505, 1286, k, P(t, 54.62, 54.72)); pega(im, DIR, 505, 1426, 1, sm(P(t, 54.86, 55.05)))
    c, e = subt(t)
    if c and t < 53.745: pega(im, c, 510, 1386, e, P(t, 0, .01) if t else 1)
    w = sm(P(t, 47.72, 48.07)) if t < 48.10 else 1 - sm(P(t, 48.12, 48.5)) if t < 48.6 else 0
    if w: im = Image.blend(im, Image.new('RGB', (W, H), (255, 252, 248)), w)
    return im
def _p(a): return cuadro(*a).tobytes()
if __name__ == '__main__':
    D, S = sys.argv[1:3]
    if S.endswith('.jpg'):
        T = [float(v) for v in sys.argv[3].split(',')]; w = 432; o = Image.new('RGB', (len(T) * (w + 6), 768))
        for i, t in enumerate(T): o.paste(cuadro(round(t * FPS), D).resize((w, 768), Image.LANCZOS), (i * (w + 6), 0))
        o.save(S, quality=92)
    else:
        from multiprocessing import Pool
        p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', S], stdin=subprocess.PIPE)
        with Pool(4) as po:
            for b in po.imap(_p, [(n, D) for n in range(N)], 4): p.stdin.write(b)
        p.stdin.close(); p.wait()
