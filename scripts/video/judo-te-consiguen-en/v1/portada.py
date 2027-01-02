# portada.py <cuadros> <salida.jpg>  la portada: Don Toño triste en su barbería y la pregunta del gancho
import sys; from PIL import Image, ImageDraw, ImageFilter; from monta import F
im = Image.open(f'{sys.argv[1]}/0088.jpg').convert('RGB').resize((1080, 1920)); L = [('When people search online,', 46, 'SemiBold', 1302, 0), ('do they', 108, 'Bold', 1352, 0), ('find you?', 108, 'Bold', 1476, 1)]
so = Image.new('L', im.size); d = ImageDraw.Draw(so)
for t, s, p, y, c in L: d.text((64, y + 6), t, font=F(s, p), fill=235)
im.paste((20, 8, 40), mask=so.filter(ImageFilter.GaussianBlur(14)).point(lambda v: min(255, int(v * 1.7)))); d = ImageDraw.Draw(im)
for t, s, p, y, c in L:
    b = d.textbbox((64, y), t, font=F(s, p))
    if c: d.rounded_rectangle((b[0] - 22, b[1] - 20, b[2] + 22, b[3] + 20), 28, fill='#6d1fe0')
    d.text((64, y), t, font=F(s, p), fill='white')
im.save(sys.argv[2], quality=93)
