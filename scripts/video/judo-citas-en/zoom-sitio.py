#!/usr/bin/env python3
"""Acercamiento de la grabación del sitio de Johan (v8) y el MP4 de las escenas 4 y 5.

grabar-sitio.cjs graba a 3x (1170 x 1218) y escribe en sitio.json el acercamiento:
1.3x sobre los títulos de los servicios (Z1: se acerca en 0.35 s) y se aleja en Z2
(0.35 s), antes de que la página baje al botón (v9). Se hace aquí,
cuadro por cuadro, con una transformación afín sin redondear (no tiembla), y se
codifica hf/assets/video/sitio.mp4 sin fundidos: el cambio de página es un corte limpio.

    python3 zoom-sitio.py <carpeta-de-cuadros>   (necesita Pillow; en esta máquina, python3.13)
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).parent
FPS = 30


def ease(u):
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def escala(t, z):
    (a0, a1), (b0, b1), s = z["Z1"], z["Z2"], z["s"]
    if t <= a0 or t >= b1:
        return 1.0
    if t < a1:
        return 1 + (s - 1) * ease((t - a0) / (a1 - a0))
    if t <= b0:
        return s
    return s - (s - 1) * ease((t - b0) / (b1 - b0))


def main():
    d = Path(sys.argv[1])
    info = json.loads((AQUI / "sitio.json").read_text())
    z, k = info["zoom"], info.get("dsf", 3)
    out = d / "z"
    out.mkdir(exist_ok=True)
    # v10: los cambios de pantalla de un solo cuadro (la página nueva, el formulario que se acomoda, la fila de
    # horas que aparece) se vuelven un fundido de 6 cuadros. Se buscan saltos grandes entre cuadros seguidos
    # cuando la página no se está desplazando ni acercando.
    fs = sorted(d.glob("f*.png"))
    quieto = lambda t: not any(a - 0.05 <= t <= b + 0.05 for a, b in [info["scroll"]["S1"], info["scroll"]["S2"], info["scroll"]["S3"], z["Z1"], z["Z2"]])
    peq = [Image.open(f).convert("L").resize((65, 68)) for f in fs]
    saltos = []
    for j in range(1, len(fs)):
        a, b = peq[j - 1].tobytes(), peq[j].tobytes()
        dif = sum(abs(x - y) for x, y in zip(a, b)) / len(a)
        if dif > 1.5 and quieto(j / FPS) and quieto((j - 1) / FPS):
            saltos.append(j)
    FUNDE, DESL = 6, 10
    navF = round(info["scroll"]["NAV"] * FPS)
    nav = min(saltos, key=lambda j: abs(j - navF)) if saltos else -1
    print("saltos de un cuadro (se funden):", [round(k / FPS + info["t0"], 2) for k in saltos])
    for f in fs:
        n = int(f.stem[1:])
        s = escala(n / FPS, z)
        im = Image.open(f).convert("RGB")
        if s > 1.0001:
            W, H = im.size
            ox, oy = z["ox"] * k, z["oy"] * k
            # El punto o queda fijo: un punto p de la salida viene de o + (p - o) / s.
            orig = im
            im = im.transform((W, H), Image.AFFINE, (1 / s, 0, ox * (1 - 1 / s), 0, 1 / s, oy * (1 - 1 / s)), resample=Image.BICUBIC)
            # v11: la barra fija del sitio no se acerca: queda quieta arriba (no aparece de golpe al alejarse)
            hb = round(z.get("hdr", 0) * k)
            if hb:
                im.paste(orig.crop((0, 0, W, hb)), (0, 0))
        for j in saltos:
            if j == nav and j <= n < j + DESL:
                # El cambio de página: la nueva entra deslizándose desde la derecha (9 cuadros), sin fantasmas.
                prev = Image.open(fs[j - 1]).convert("RGB")
                u = (n - j + 1) / DESL
                e = u * u                       # v13: entra suave desde 0 % (10 cuadros) y termina entera: sin franja de la página vieja
                W = im.size[0]; dx = round(W * e)
                lienzo = Image.new("RGB", im.size)
                lienzo.paste(prev.crop((dx, 0, W, im.size[1])), (0, 0))
                lienzo.paste(im.crop((0, 0, dx, im.size[1])), (W - dx, 0)) if dx else None
                im = lienzo
            elif j != nav and j <= n < j + FUNDE:
                prev = Image.open(fs[j - 1]).convert("RGB")
                im = Image.blend(prev, im, (n - j + 1) / (FUNDE + 1))
        im.save(out / f.name, compress_level=1)
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-framerate", str(FPS), "-i", str(out / "f%04d.png"),
                    "-c:v", "libx264", "-crf", "14", "-g", "30", "-pix_fmt", "yuv420p", str(AQUI / "hf" / "assets" / "video" / "sitio.mp4")], check=True)
    print("sitio.mp4", info["frames"], "cuadros, acercamiento", z)


if __name__ == "__main__":
    main()
