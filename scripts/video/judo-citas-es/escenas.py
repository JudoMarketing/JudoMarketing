#!/usr/bin/env python3
"""Momentos del video «Judo Marketing: plan Citas» v5 «Dos recibos», anclados a la voz.

Lee tiempos.json (voz.py) y escribe:
- hf/assets/js/eventos.js  (window.EV: segundo de cada momento; lo usa video.js)
- eventos.json             (lo mismo; lo usan mezcla.py y grabar-sitio.cjs)
- hf/assets/js/sitio.js    (de sitio.json: los toques de la grabación real)
y pone la duración en index.html.

Cada ancla es (clip, número de palabra dentro del clip, desfase en s). Las
palabras se cuentan desde 0 y sin las etiquetas de emoción. Lo único que
cambia entre español e inglés es qué palabra lleva cada momento (ANCLAS).
El idioma sale de idioma.txt. Si opciones.json quita el recordatorio
(clip 06), sus momentos no se escriben y la escena 6 no se arma.

    python3 escenas.py
"""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
LANG = (AQUI / "idioma.txt").read_text().strip()

# Escenas: 1 gancho · 2 sigue imprimiendo · 3 las apps · 4 el sitio real ·
# 5 la reserva de noche · 6 el texto (se puede quitar) · 7 los dos recibos ·
# 8 por qué hoy · 9 cierre. Clip NN = escena N.
ANCLAS = {
    "es": {
        "cinco": (1, 3, 0.0), "ochocientos": (1, 8, 0.0), "van": (1, 13, 0.0),
        "noche": (2, 3, 0.0), "manana": (2, 7, 0.0), "otro": (2, 10, 0.0),
        "plantilla": (3, 5, 0.0), "armarla": (3, 7, 0.0), "toca": (3, 9, 0.0),
        "hacemos": (4, 3, 0.0), "nombre": (4, 6, 0.0), "servicios": (4, 8, 0.0), "reservar": (4, 12, 0.0),
        "cliente": (5, 1, 0.0), "reserva": (5, 2, 0.0), "hasta": (5, 6, 0.0), "dos": (5, 9, 0.0),
        "calendario": (5, 17, 0.0), "suyo": (5, 21, 0.0),
        "llega": (6, 4, 0.0), "texto": (6, 6, 0.0),
        "precio": (7, 1, 0.0), "diseno": (7, 2, 0.0), "cero": (7, 3, 0.0), "sesenta": (7, 5, 0.0), "mes": (7, 7, 0.0),
        "empiezan": (7, 11, 0.0), "apruebas": (7, 13, 0.0),
        "formulario": (8, 2, 0.0), "maximo": (8, 6, 0.0), "dias": (8, 8, 0.0), "borrador": (8, 12, 0.0),
        "u0": (9, 0, 0.0), "u1": (9, 2, 0.0), "u2": (9, 3, 0.0), "u3": (9, 4, 0.0),
    },
    # Inglés (voz «Junior English», guion v5): por revisar con las palabras reales de sus tomas.
    "en": {
        "cinco": (1, 3, 0.0), "ochocientos": (1, 8, 0.0), "van": (1, 12, 0.0),
        "noche": (2, 3, 0.0), "manana": (2, 8, 0.0), "otro": (2, 11, 0.0),
        "plantilla": (3, 5, 0.0), "armarla": (3, 7, 0.0), "toca": (3, 9, 0.0),
        "hacemos": (4, 4, 0.0), "nombre": (4, 6, 0.0), "servicios": (4, 8, 0.0), "reservar": (4, 11, 0.0),
        "cliente": (5, 0, 0.0), "reserva": (5, 1, 0.0), "hasta": (5, 4, 0.0), "dos": (5, 6, 0.0),
        "calendario": (5, 13, 0.0), "suyo": (5, 15, 0.0),
        "llega": (6, 4, 0.0), "texto": (6, 6, 0.0),
        "precio": (7, 1, 0.0), "diseno": (7, 2, 0.0), "cero": (7, 3, 0.0), "sesenta": (7, 5, 0.0), "mes": (7, 7, 0.0),
        "empiezan": (7, 12, 0.0), "apruebas": (7, 15, 0.0),
        "formulario": (8, 4, 0.0), "maximo": (8, 11, 0.0), "dias": (8, 10, 0.0), "borrador": (8, 6, 0.0),
        "u0": (9, 0, 0.0), "u1": (9, 2, 0.0), "u2": (9, 3, 0.0), "u3": (9, 4, 0.0),
    },
}


def main():
    d = json.load(open(AQUI / "tiempos.json"))
    rec = d.get("recordatorio", True)
    por_clip = {}
    for w in d["palabras"]:
        por_clip.setdefault(w["clip"], []).append(w)
    ini = {c: ws[0]["a"] for c, ws in por_clip.items()}
    fin = {c: ws[-1]["b"] for c, ws in por_clip.items()}
    ev = {k: round(por_clip[c][i]["a"] + dt, 3) for k, (c, i, dt) in ANCLAS[LANG].items() if c in por_clip}
    ev["dur"] = d["duracion"]
    ev["recordatorio"] = rec
    # Cortes: cada escena empieza un poco antes de la primera palabra de su clip.
    ev["c2"] = round(ini[2] - 0.12, 3)          # mismo plano: cambia el titular y la cámara baja
    ev["c3"] = round(ini[3] - 0.22, 3)          # -> papel: el editor de plantillas
    ev["c4"] = round(ini[4] - 0.24, 3)          # -> morado: el sitio real de Johan
    ev["c5"] = round(ini[5] - 0.26, 3)          # -> negro: la reserva de noche
    ev["toque_hora"] = round(ev["reserva"] + 0.05, 3)        # el anillo elige 11:00 AM
    ev["reloj"] = round(ev["hasta"] - 0.12, 3)               # -> el reloj de las 2:13 AM
    if rec:
        ev["c6"] = round(ini[6] - 0.24, 3)      # -> papel: el texto 1 hora antes
    ev["c7"] = round(ini[7] - 0.26, 3)          # -> morado: los dos recibos
    ev["c8"] = round(ini[8] - 0.24, 3)          # -> negro: por qué hoy
    ev["c9"] = round(ini[9] - 0.3, 3)           # -> cierre
    ev["fin_u"] = round(fin[9], 3)
    # Escena 7: las tijeras cortan en «precio» y el recibo corto imprime a
    # velocidad constante (240 px/s: ningún tramo dura menos de 6 cuadros), frenando para que cada renglón salga en su
    # palabra. Renglones de recPlan (textos.js): cab, cab chico, sep, par, par,
    # par chico, txt chico, txt; alto de cada uno como en video.js (ALTO, PAD).
    ev["corte"] = round(ev["precio"] + 0.45, 3)
    altos = [66, 52, 30, 58, 58, 52, 52, 58]
    hasta, acc = [], 26
    for a in altos:
        acc += a
        hasta.append(acc)
    metas = [(hasta[2], ev["corte"] + 0.75), (hasta[3], ev["cero"] + 0.12), (hasta[4], ev["sesenta"] + 0.15),
             (hasta[5], ev["mes"] + 0.35), (hasta[6], 0), (acc + 26, 0)]
    V7 = 240
    imp, L, fin7 = [], 0, ev["corte"] + 0.45
    for Lm, tf in metas:
        d = (Lm - L) / V7
        t0 = max(fin7 + 0.1, tf - d)
        imp.append([round(t0, 3), L, Lm])
        fin7, L = t0 + d, Lm
    ev["imp7"] = imp
    ev["ini"] = ini
    ev["fin"] = fin
    (AQUI / "eventos.json").write_text(json.dumps(ev, indent=1, ensure_ascii=False))
    (AQUI / "hf" / "assets" / "js" / "eventos.js").write_text(
        "// Generado por escenas.py: no se edita a mano.\nwindow.LANG = " + json.dumps(LANG) + ";\nwindow.EV = " + json.dumps(ev, ensure_ascii=False) + ";\n")
    idx = AQUI / "hf" / "index.html"
    h = idx.read_text()
    h = re.sub(r'(id="root"[^>]*data-duration=")[0-9.]+', lambda m: m.group(1) + str(ev["dur"]), h)
    sj = AQUI / "sitio.json"
    if sj.exists():
        sitio = json.loads(sj.read_text())
        (AQUI / "hf" / "assets" / "js" / "sitio.js").write_text("// Generado por escenas.py desde sitio.json (grabar-sitio.cjs).\nwindow.SITIO = " + json.dumps(sitio) + ";\n")
        h = re.sub(r'(id="sitio"[^>]*data-start=")[0-9.]+(" data-duration=")[0-9.]+', lambda m: m.group(1) + str(sitio["t0"]) + m.group(2) + str(round(sitio["dur"], 3)), h)
    idx.write_text(h)
    for k in ["c2", "c3", "c4", "c5", "toque_hora", "reloj", "c6", "c7", "c8", "c9", "fin_u", "dur"]:
        if k in ev:
            print(f"{k:11s} {ev[k]:6.2f}")


if __name__ == "__main__":
    main()
