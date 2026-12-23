#!/usr/bin/env python3
"""Subtítulos de «Ahora también lo grande»: tiempos de cada frase en el video.

Lee tiempos.json (lo escribe voz.py con los tiempos por palabra de
ElevenLabs, ya en segundos del video). Cada frase entra cuando se dice su
primera palabra y se queda hasta que entra la siguiente; ninguna dura menos de
0.8 s. Escribe hf/assets/js/subs.js.

    python3 subtitulos.py

FRASES: (texto, palabras habladas). Si el número no se da, es el número de
palabras del texto. «$6» se dice «seis dólares» (2 palabras).
*palabra* = resaltada en naranja.
"""
import json
from pathlib import Path

AQUI = Path(__file__).parent
FRASES = {
    1: ["El camión *se fue.*", "Tu paquete *grande* se quedó."],
    2: ["*No te preocupes.*"],
    3: ["Delivery Rush", "*ahora tiene vanes*", "para *lo grande.*"],
    4: ["*Rosa* lo espera", ("a *5 millas.*", 3)],
    5: ["¿En moto?", "¿En auto?", "Antes *no podíamos.*"],
    6: ["En van, *ahora sí.*"],
    7: ["Económico y *responsable:*", "*tú ofertas,*", ("desde *$6 la milla.*", 5)],
    8: ["¿Compraste *una nevera?*", "Del warehouse *a tu casa.*"],
    9: ["¿Tu compañía vende", "*cosas grandes*", "y no tiene *delivery?*", "Piensa en *nosotros.*"],
    10: ["¿Y el de *Rosa?*", "*El mismo día.*"],
    11: ["Misión *cumplida.*"],
    12: ["Y este camión *sí esperó.*"],
    13: ["¿Va *más lejos?*"],
    14: ["*Negociamos.*"],
    15: ["Tu paquete *grande*", "ya tiene *van.*", "Cotiza por *WhatsApp.*"],
}
MIN = 0.8  # regla de video-3d.md: ningún subtítulo dura menos de 0.8 s


def main():
    d = json.load(open(AQUI / "tiempos.json"))
    por_clip = {}
    for w in d["palabras"]:
        por_clip.setdefault(w["clip"], []).append(w)
    subs = []
    for clip, frases in FRASES.items():
        ws = por_clip[clip]
        fr = [(f, len(f.replace("*", "").split())) if isinstance(f, str) else f for f in frases]
        if sum(n for _, n in fr) != len(ws):
            raise SystemExit(f"clip {clip}: el texto tiene {sum(n for _, n in fr)} palabras y la voz {len(ws)}")
        k, bloques = 0, []
        for txt, n in fr:
            bloques.append({"t0": ws[k]["a"] - 0.02, "fin_pal": ws[k + n - 1]["b"], "txt": txt, "clip": clip})
            k += n
        for j, b in enumerate(bloques):
            b["t1"] = bloques[j + 1]["t0"] if j + 1 < len(bloques) else b["fin_pal"] + 0.2
        # Ninguno dura menos de MIN: se adelanta un poco su entrada (hasta 0.1 s,
        # sin salir antes de que termine la palabra del anterior) o se atrasa la
        # del siguiente (hasta 2 cuadros).
        for j, b in enumerate(bloques):
            falta = MIN - (b["t1"] - b["t0"])
            if falta <= 0:
                continue
            if j > 0:
                a = bloques[j - 1]
                dd = max(0, min(0.1, falta, b["t0"] - a["fin_pal"], (b["t0"] - a["t0"]) - MIN))
                b["t0"] -= dd; a["t1"] = b["t0"]; falta -= dd
            if falta > 0 and j + 1 < len(bloques):
                c = bloques[j + 1]
                dd = max(0, min(0.067, falta, (c["t1"] - c["t0"]) - MIN))
                c["t0"] += dd; b["t1"] = c["t0"]
        subs += [{"t0": round(b["t0"], 3), "t1": round(b["t1"], 3), "txt": b["txt"], "clip": b["clip"]} for b in bloques]
    for a, b in zip(subs, subs[1:]):
        a["t1"] = min(a["t1"], b["t0"])
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        flag = "  <0.85" if s["t1"] - s["t0"] < MIN - 1e-6 else ""
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}{flag}")


if __name__ == "__main__":
    main()
