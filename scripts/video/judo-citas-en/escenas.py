#!/usr/bin/env python3
"""Momentos del video «Judo Marketing: plan Citas» v7 «Dos recibos», anclados a la voz.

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
        "noche": (2, 3, 0.0), "manana": (2, 7, 0.0), "otro": (2, 10, 0.0), "otro_": (2, 12, 0.0),
        "plantilla": (3, 5, 0.0), "armarla": (3, 7, 0.0), "toca": (3, 9, 0.0),
        "hacemos": (4, 2, 0.0), "website": (4, 4, 0.0), "con": (4, 5, 0.0), "nombre": (4, 7, 0.0), "servicios": (4, 9, 0.0), "listo": (4, 11, 0.0), "reservar": (4, 13, 0.0),
        "cliente": (5, 1, 0.0), "reserva": (5, 2, 0.0), "hora": (5, 5, 0.0), "hasta": (5, 6, 0.0), "dos": (5, 9, 0.0), "manana_": (5, 12, 0.0),
        "calendario": (5, 17, 0.0), "suyo": (5, 21, 0.0),
        "llega": (6, 4, 0.0), "texto": (6, 6, 0.0),
        "precio": (7, 1, 0.0), "diseno": (7, 2, 0.0), "cero": (7, 3, 0.0), "sesenta": (7, 5, 0.0), "mes": (7, 7, 0.0),
        "empiezan": (7, 11, 0.0), "apruebas": (7, 13, 0.0),
        "formulario": (8, 2, 0.0), "maximo": (8, 6, 0.0), "dias": (8, 8, 0.0), "borrador": (8, 12, 0.0),
        "u0": (9, 0, 0.0), "u1": (9, 2, 0.0), "u2": (9, 3, 0.0), "u3": (9, 4, 0.0),
    },
    # Inglés (voz «Junior English» v6, tomas de voz-tomas-v6): «somewhere else», «The work» (el tachón), «approve».
    "en": {
        "cinco": (1, 3, 0.0), "ochocientos": (1, 8, 0.0), "van": (1, 12, 0.0),
        "noche": (2, 3, 0.0), "manana": (2, 8, 0.0), "otro": (2, 12, 0.0), "otro_": (2, 13, 0.0),
        "plantilla": (3, 5, 0.0), "armarla": (3, 7, 0.0), "toca": (3, 9, 0.0),
        "hacemos": (4, 1, 0.0), "website": (4, 4, 0.0), "con": (4, 5, 0.0), "nombre": (4, 6, 0.0), "servicios": (4, 8, 0.0), "listo": (4, 9, 0.0), "reservar": (4, 11, 0.0),
        "cliente": (5, 0, 0.0), "reserva": (5, 1, 0.0), "hora": (5, 3, 0.0), "hasta": (5, 4, 0.0), "dos": (5, 6, 0.0), "manana_": (5, 7, 0.0),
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
    ev["c2"] = round(ini[2] - 0.12, 3)          # mismo plano: «Sigue imprimiendo…», la impresora acelera y la cámara baja
    ev["c3"] = round(ini[3] - 0.22, 3)          # -> papel: el editor de plantillas
    ev["c4"] = round(ini[4] - 0.24, 3)          # -> morado: el teléfono alto con el sitio real de Johan (sin precio)
    ev["tel4"] = ev["c4"]                       # la grabación empieza con el empuje
    # 2. El plano abierto del recibo: la cámara se abre en «mañana» y llega a lo más abierto en «otro lado».
    ev["abre0"] = round(ev["manana"] + 0.05, 3)
    ev["abre1"] = round(max(ev["otro_"], ev["abre0"] + 1.2), 3)
    # v9: la grabación empieza en la PORTADA de Johan. Baja a los servicios (despacio), se acerca
    # 1.3x en «servicios», se aleja (0.35 s) y DESPUÉS baja al botón (0.65 s, 20 cuadros), que se toca
    # en «reservar». La página cambia con un corte limpio cuando el anillo ya se fue; el empuje a la
    # escena 5 llega 0.25 s después y el scroll al calendario empieza cuando el empuje terminó.
    ev["s1a"] = round(ev["website"] - 0.15, 3)
    ev["s1b"] = round(ev["servicios"] - 0.25, 3)
    ev["zin"] = round(ev["servicios"] - 0.3, 3)          # se acerca en 0.35 s (EN: 0.1 s antes)
    ev["zout"] = round(ev["zin"] + 0.65, 3)              # se aleja en 0.35 s
    ev["s2a"] = round(ev["zout"] + 0.35, 3)              # baja al botón en 0.6 s
    ev["s2b"] = round(ev["s2a"] + 0.6, 3)
    # EN: la voz en inglés es más corta: el toque y el cambio de página se aprietan (el anillo ya se fue al cambiar)
    ev["tb"] = round(max(ev["reservar"] + 0.04, ev["s2b"] + 0.1), 3)
    ev["nav"] = round(ev["tb"] + 0.36, 3)        # corte limpio a /appointment
    ev["c5"] = round(max(ini[5] - 0.26, ev["nav"] + 0.2), 3)   # -> negro: el mismo teléfono sigue (calendario)
    # EN: el scroll y los dos toques más juntos, para que «2:13 AM» caiga en «two AM»
    ev["s3a"] = round(ev["c5"] + 0.35, 3)          # baja al calendario al final del empuje
    ev["s3b"] = round(ev["s3a"] + 0.45, 3)
    ev["t22"] = round(max(ev["cliente"] + 0.02, ev["s3b"] + 0.2), 3)
    ev["thora"] = round(max(ev["hora"] + 0.05, ev["t22"] + 0.4), 3)
    ev["reloj"] = round(max(ev["hasta"] - 0.12, ev["thora"] + 0.4), 3)     # corte directo a 2:13 AM
    if rec:
        ev["c6"] = round(ini[6] - 0.24, 3)      # -> papel: el texto 1 hora antes
    # 7. v10: el recibo largo cuelga de la ranura (85 % del ancho); unas tijeras grandes entran por la derecha
    # y lo cortan en la ranura (un «snip»); el recibo cae entero y sale por abajo (12 cuadros, golpe sordo).
    # Por la misma ranura sale el corto de $60, el protagonista, a golpes con la voz: la cabecera en
    # «precio», «Diseño $0» en «diseño» (golpe en «cero»), «Hosting $60/mes» en «sesenta», las tres líneas
    # chicas después; APROBADO en «apruebas». El corte a la escena 8 llega con su voz («Llenas»).
    # v12: el corte a la escena 7 espera a que termine «le llega un texto» (nunca antes del 27.45); el «snip» llega
    # cuando el empuje ya cubrió el cuadro, antes de «¿El precio?» (el clip 07 entra 0.9 s después del 06).
    ev["c7"] = round(fin[6] + 0.04 if 6 in fin else ini[7] - 1.1, 3)   # v14: justo al terminar «texto» (con la voz v6 eso cae antes del 27.45)
    ev["corte"] = round(ev["c7"] + 0.55, 3)      # el «snip»
    ev["snip1"] = ev["corte"]
    ev["cae"] = round(ev["corte"] + 0.42, 3)    # el recibo largo ya salió por abajo
    ev["t7p"] = round(max(ev["precio"], ev["corte"] + 0.3), 3)   # el corto empieza a salir
    ev["c8"] = round(ini[8] - 0.1, 3)           # con «Llenas»
    # 5. El recibo largo vuelve con el corte (ranura arriba) e imprime el renglón morado; la cámara se acerca a él.
    ev["t5p"] = round(ev["reloj"] + 0.3, 3)
    ev["zin5"] = round(ev["t5p"] + 0.45, 3)
    ev["zout5"] = round(ev["zin5"] + 0.5, 3)   # v12: vuelve antes: las fichas de los calendarios quedan quietas 1.2 s
    ev["c9"] = round(ini[9] - 0.3, 3)           # -> cierre
    ev["fin_u"] = round(fin[9], 3)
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
    for k in ["c2", "abre0", "abre1", "c3", "c4", "s1a", "s1b", "zin", "zout", "s2a", "s2b", "tb", "nav", "c5", "s3a", "t22", "thora", "reloj", "c6", "t5p", "zin5", "zout5", "c7", "corte", "cae", "t7p", "apruebas", "c8", "c9", "fin_u", "dur"]:
        if k in ev:
            print(f"{k:11s} {ev[k]:6.2f}")


if __name__ == "__main__":
    main()
