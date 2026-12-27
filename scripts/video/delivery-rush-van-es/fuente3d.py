#!/usr/bin/env python3
"""Pasa Poppins Bold al formato typeface.json de three.js (texto 3D).

    python3 -m pip install fonttools   # una vez
    python3 fuente3d.py
"""
import json
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

AQUI = Path(__file__).parent
TTF = AQUI / "hf" / "assets" / "fonts" / "Poppins-Bold.ttf"
OUT = AQUI / "hf" / "assets" / "lib" / "fonts" / "poppins_bold.typeface.json"
CHARS = "".join(chr(c) for c in range(32, 127))


class Pen(BasePen):
    def __init__(self, gs):
        super().__init__(gs)
        self.o = []

    def _moveTo(self, p):
        self.o += ["m", p[0], p[1]]

    def _lineTo(self, p):
        self.o += ["l", p[0], p[1]]

    def _qCurveToOne(self, c, p):
        # El formato de three: q x y cpx cpy (primero el punto final).
        self.o += ["q", p[0], p[1], c[0], c[1]]

    def _curveToOne(self, c1, c2, p):
        self.o += ["b", p[0], p[1], c1[0], c1[1], c2[0], c2[1]]

    def _closePath(self):
        pass


def main():
    f = TTFont(TTF)
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    upm = f["head"].unitsPerEm
    glyphs = {}
    for ch in CHARS:
        name = cmap.get(ord(ch))
        if not name:
            continue
        pen = Pen(gs)
        gs[name].draw(pen)
        hm = f["hmtx"][name]
        xs = [v for i, v in enumerate(pen.o) if isinstance(v, (int, float)) and i % 1 == 0]
        glyphs[ch] = {"ha": hm[0], "x_min": 0, "x_max": hm[0], "o": " ".join(str(round(v)) if not isinstance(v, str) else v for v in pen.o)}
    head = f["head"]
    data = {
        "glyphs": glyphs, "familyName": "Poppins", "ascender": f["hhea"].ascent, "descender": f["hhea"].descent,
        "underlinePosition": f["post"].underlinePosition, "underlineThickness": f["post"].underlineThickness,
        "boundingBox": {"yMin": head.yMin, "xMin": head.xMin, "yMax": head.yMax, "xMax": head.xMax},
        "resolution": upm, "original_font_information": {"format": 0, "fontFamily": "Poppins", "fontSubfamily": "Bold"},
        "cssFontWeight": "bold", "cssFontStyle": "normal",
    }
    OUT.write_text(json.dumps(data, separators=(",", ":")))
    print(OUT, len(glyphs), "glifos")


if __name__ == "__main__":
    main()
