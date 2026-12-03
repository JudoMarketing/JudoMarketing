#!/usr/bin/env python3.13
"""Escribe las dos composiciones de HyperFrames con la duración de datos.js.

    python3.13 composiciones.py            # hf/index.html (horizontal 1920×1080)
    python3.13 composiciones.py DIR        # además, DIR/ con la vertical (1080×1920)

HyperFrames pide una sola composición por carpeta: la vertical se arma en
otra carpeta con una copia de hf/assets (sin la voz).
"""
import json, shutil, sys
from pathlib import Path

AQUI = Path(__file__).parent
HF = AQUI / "hf"


def html(w, h, total):
    fuentes = "\n".join(
        f'      @font-face {{ font-family: "{fam}"; font-weight: {wt}; src: url("assets/fonts/{fam.replace(" ", "")}-{wt}.ttf") format("truetype"); }}'
        for fam, wts in (("Space Grotesk", (600, 700)), ("Inter", (400, 500, 600, 700, 800))) for wt in wts)
    return f'''<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={w}, height={h}" />
    <title>Así funciona Marketter</title>
    <script src="assets/lib/gsap.min.js"></script>
    <style>
{fuentes}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {w}px; height: {h}px; overflow: hidden; background: #04070d; }}
      #root {{ position: relative; width: {w}px; height: {h}px; overflow: hidden; background: #04070d; }}
      #gl {{ position: absolute; inset: 0; width: {w}px; height: {h}px; display: block; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{w}" data-height="{h}">
      <canvas id="gl" width="{w}" height="{h}"></canvas>
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
      tl.set({{}}, {{}}, {total});
    </script>
    <script src="assets/js/datos.js"></script>
    <script src="assets/js/base.js"></script>
    <script src="assets/js/velas.js"></script>
    <script src="assets/js/escenas.js"></script>
    <script src="assets/js/main.js"></script>
  </body>
</html>
'''


def main():
    datos = json.loads((HF / "assets/js/datos.js").read_text()[len("window.DATOS = "):-2])
    total = datos["total"]
    (HF / "index.html").write_text(html(1920, 1080, total))
    if len(sys.argv) > 1:
        dst = Path(sys.argv[1])
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(HF, dst, ignore=shutil.ignore_patterns("audio", ".hyperframes", "renders", "node_modules"))
        (dst / "index.html").write_text(html(1080, 1920, total))
        print("vertical en", dst)
    print("duración", total)


if __name__ == "__main__":
    main()
