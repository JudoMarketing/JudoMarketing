#!/usr/bin/env python3
"""Acercamiento de la grabación del sitio de Johan (v8) y el MP4 de las escenas 4 y 5.

grabar-sitio.cjs graba a 3x (1170 x 1218) y escribe en sitio.json el acercamiento:
1.3x sobre los títulos de los servicios (Z1: se acerca en 0.4 s) y se aleja en S2
mientras la página baja al botón (la misma curva que el scroll). Se hace aquí,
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
    (a0, a1), (b0, b1), s = z["Z1"], z["S2"], z["s"]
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
    for f in sorted(d.glob("f*.png")):
        n = int(f.stem[1:])
        s = escala(n / FPS, z)
        im = Image.open(f).convert("RGB")
        if s > 1.0001:
            W, H = im.size
            ox, oy = z["ox"] * k, z["oy"] * k
            # El punto o queda fijo: un punto p de la salida viene de o + (p - o) / s.
            im = im.transform((W, H), Image.AFFINE, (1 / s, 0, ox * (1 - 1 / s), 0, 1 / s, oy * (1 - 1 / s)), resample=Image.BICUBIC)
        im.save(out / f.name, compress_level=1)
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-framerate", str(FPS), "-i", str(out / "f%04d.png"),
                    "-c:v", "libx264", "-crf", "14", "-g", "30", "-pix_fmt", "yuv420p", str(AQUI / "hf" / "assets" / "video" / "sitio.mp4")], check=True)
    print("sitio.mp4", info["frames"], "cuadros, acercamiento", z)


if __name__ == "__main__":
    main()
