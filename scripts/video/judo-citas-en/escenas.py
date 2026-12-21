#!/usr/bin/env python3
"""Momentos del video «Judo Marketing: plan Citas», anclados a las palabras de la voz.

Lee tiempos.json (voz.py) y escribe:
- hf/assets/js/eventos.js  (window.EV: segundo de cada momento; lo usa index.html)
- eventos.json             (lo mismo; lo usan mezcla.py y grabar-sitio.cjs)

Cada ancla es (clip, número de palabra dentro del clip, desfase en s). Las
palabras se cuentan desde 0 y sin las etiquetas de emoción. Lo único que
cambia entre español e inglés es qué palabra lleva cada momento (ANCLAS).
El idioma sale de idioma.txt.

    python3 escenas.py
"""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
LANG = (AQUI / "idioma.txt").read_text().strip()

# momento: (clip, palabra, desfase). En español y en inglés, la palabra que dice lo mismo.
ANCLAS = {
    "es": {
        "b2": (1, 5, 0.0),          # «noche»: sale «¿Me confirmas?»
        "b3": (1, 8, 0.0),          # «persiguiendo»: sale «¿Hola?»
        "tiembla": (1, 9, 0.05),    # «clientes»: «¿Hola?» tiembla
        "miami": (2, 2, 0.0),
        "aqui": (2, 3, 0.0),
        "lento": (2, 5, 0.0),
        "hunde": (2, 7, 0.0),
        "diseno": (3, 6, 0.0),
        "cero": (3, 7, 0.0),
        "reserva": (4, 2, 0.0),
        "cita": (4, 5, 0.0),
        "dos": (4, 9, 0.0),
        "llega": (5, 4, 0.0),
        "texto": (5, 6, 0.0),
        "pagas": (6, 2, 0.0),
        "sesenta": (7, 3, 0.0),
        "mes": (7, 6, 0.0),
        "aprueba": (8, 2, 0.0),
        "borrador": (8, 4, 0.0),
        "hoy": (9, 1, 0.0),
        "menos": (9, 4, 0.0),
        "u0": (10, 0, 0.0),         # la barra escribe la dirección mientras la voz la dice
        "u1": (10, 2, 0.0),
        "u2": (10, 3, 0.0),
        "u3": (10, 4, 0.0),
    },
    "en": {
        "b2": (1, 3, 0.0),          # «night» (v2: el chat ya no se ancla aquí; video.js usa tiempos fijos)
        "b3": (1, 7, 0.0),          # «chasing»
        "tiembla": (1, 8, 0.05),    # «clients»
        "miami": (2, 2, 0.0),       # «Miami,»
        "aqui": (2, 3, 0.0),        # «where»
        "lento": (2, 4, 0.0),       # «slow»
        "hunde": (2, 6, 0.0),       # «sink»
        "diseno": (3, 5, 0.0),      # «Design»
        "cero": (3, 6, 0.0),        # «zero»
        "reserva": (4, 2, 0.0),     # «books»
        "cita": (4, 5, 0.0),        # «appointment»
        "dos": (4, 8, 0.0),         # «both»
        "llega": (5, 4, 0.0),       # «get»
        "lands": (4, 6, 0.0),       # «lands» (v5: la cita cae en los dos calendarios)
        "texto": (5, 6, 0.0),       # «text»
        "pagas": (6, 4, 0.0),       # «pay»
        "hosting": (7, 2, 0.0),     # «hosting:» (v4: se imprime la línea del hosting)
        "sesenta": (7, 3, 0.0),     # «sixty»
        "mes": (7, 6, 0.0),         # «month»
        "empieza": (8, 1, 0.0),     # «starts» (v4: «Your $60/mo starts»)
        "cuando": (8, 2, 0.0),      # «when» (v4: sale el borrador)
        "aprueba": (8, 4, 0.0),     # «approve»
        "borrador": (8, 6, 0.0),    # «draft»
        "hoy": (9, 1, 0.0),         # «today»
        "menos": (9, 6, 0.0),       # «under»
        "tu9": (9, 2, 0.0),         # «Your» (draft): llega el correo
        "llega9": (9, 4, 0.0),      # «arrives»: se abre el borrador
        "u0": (10, 0, 0.0),
        "u1": (10, 2, 0.0),         # «net»
        "u2": (10, 3, 0.0),         # «slash»
        "u3": (10, 4, 0.0),         # «booking»
    },
}


def main():
    d = json.load(open(AQUI / "tiempos.json"))
    por_clip = {}
    for w in d["palabras"]:
        por_clip.setdefault(w["clip"], []).append(w)
    ini = {c: ws[0]["a"] for c, ws in por_clip.items()}
    fin = {c: ws[-1]["b"] for c, ws in por_clip.items()}
    ev = {k: round(por_clip[c][i]["a"] + dt, 3) for k, (c, i, dt) in ANCLAS[LANG].items()}
    ev["dur"] = d["duracion"]
    # Cortes de escena (cada uno un poco antes de la primera palabra de su clip)
    ev["c2"] = round(ini[2] - 0.14, 3)                    # chat -> pantalla de bloqueo
    ev["c3"] = round(ini[3] - 0.14, 3)                    # -> navegador con el sitio real
    ev["toque"] = round(ev["reserva"] - 0.05, 3)          # el dedo toca «Request this appointment» en «books»
    ev["c4"] = round(ev["toque"] + 1.3, 3)                # -> tus citas (v3: antes se ve «Request sent» con el resumen)
    ev["c5"] = round(ini[5] - 0.14, 3)                    # -> teléfono del cliente
    ev["c6"] = round(ini[6] - 0.12, 3)                    # -> negro: «¿Y cuánto pagas?» (v3: antes de que suene «So,»)
    if LANG == "en":
        # v5 (auditoría de la v4): el sitio de Johan termina en la hora tocada
        # (sin «Request this appointment») y corta a «New booking» mientras se
        # dice «Your client»; el teléfono del cliente entra 0.1 s antes de «One»
        # y se queda hasta «So,» + 0.35 (el aviso del opt-in, quieto 2.5 s).
        ev["c4"] = round(ini[4] + 0.1, 3)
        ev["c5"] = round(ini[5] - 0.1, 3)
        ev["c6"] = round(ini[6] + 0.35, 3)
        # v6 (auditoría de la v5): «So, what…» sonaba con el recordatorio en
        # pantalla. El empuje a la pregunta empieza 0.25 s antes de «So,» (a
        # media escena cuando suena); el opt-in sigue quieto 1.9 s.
        ev["c6"] = round(ini[6] - 0.25, 3)
    ev["c7"] = round(ini[7] - 0.12, 3)                    # -> el recibo se imprime
    ev["c8"] = round(ini[8] - 0.1, 3)                     # -> «hoy no pagas hosting» y la línea de tiempo
    ev["c9"] = round(ini[9] - 0.12, 3)                    # -> llega el correo
    if LANG == "en":
        ev["c9"] = round(ini[9] + 0.12, 3)                # v5: APPROVED quieto 1.5 s antes del corte
        # v6: «Order» sonaba sobre el recibo. El corte va 0.22 s antes de
        # «Order» (la escena va por la mitad cuando suena); para que APPROVED
        # siga quieto 1.5 s, el precio y la píldora llegan antes (abajo) y voz.py
        # deja 0.06 s más de aire antes del clip 9 (el silencio sigue bajo 0.5 s).
        ev["c9"] = round(ini[9] - 0.22, 3)
    ev["c10"] = round(ini[10] - 0.14, 3)                  # -> cierre: la barra escribe la dirección
    ev["fin_u"] = round(fin[10], 3)
    if LANG == "en":
        # v4: tiempos que comparten video.js, grabar-sitio.cjs y mezcla.py.
        # El sello «WEBSITE: DESIGN $0» entra en «Design», queda quieto 2 s o
        # más y sale de lado antes del toque de «Request this appointment».
        # v5: el sello ya no va encima del sitio: es una franja propia debajo de
        # la grabación («YOUR WEBSITE»), entra en «Design» y se va con la escena.
        ev["sello"] = [round(ev["diseno"] - 0.05, 3), round(ev["c4"], 3)]
        # El recibo: encabezado y «Design $0» mientras se pregunta, «Hosting» en
        # «hosting», «$20 once» en «sixty», «No minimum term» en «month».
        # v6: el encabezado sale cuando la escena llega y «Design $0» en «do»:
        # la pregunta nunca está sola más de 0.6 s.
        ev["imp"] = [round(ev["c6"] + 0.45, 3), round(ini[6] + 0.85, 3), round(ev["hosting"], 3),
                     round(ev["sesenta"] + 0.3, 3), round(ev["mes"] + 0.2, 3)]
        # v5: la pregunta y el precio se empujan (de lado, sin cuadros vacíos ni
        # texto encima de texto); el precio da un golpe en «sixty» y se empuja
        # con «Your $60/mo starts» antes de «starts».
        ev["precio"] = round(ev["hosting"] - 0.18, 3)      # «$60/mo» grande en el centro
        ev["precio_fuera"] = round(ev["empieza"] - 0.18, 3)
        # v6 (auditoría de la v5): el precio grande entra al terminar «pay?»
        # (en pantalla hacia 18.2 s), queda quieto 2 s y la píldora «Your $60/mo
        # starts when» lo empuja (empuje de 0.6 s, curva pareja). Debajo, «your
        # draft is APPROVED»: el borrador 0.42 s después y el sello 0.18 s más tarde.
        ev["precio"] = round(fin[6] - 0.14, 3)
        ev["precio_fuera"] = round(ev["precio"] + 0.6 + 2.0, 3)
        ev["bo"] = round(ev["precio_fuera"] + 0.42, 3)
        ev["ok"] = round(ev["bo"] + 0.18, 3)
        ev["menos_chip"] = round(ev["c9"] + 0.45, 3)       # «Draft in under 1 day»: quieto 2 s o más
        ev["cambios_chip"] = round(ev["c9"] + 0.6, 3)      # v5: «Up to 3 changes», quieto 2 s o más
    ev["ini"] = ini
    ev["fin"] = fin
    (AQUI / "eventos.json").write_text(json.dumps(ev, indent=1, ensure_ascii=False))
    (AQUI / "hf" / "assets" / "js" / "eventos.js").write_text(
        "// Generado por escenas.py: no se edita a mano.\nwindow.LANG = " + json.dumps(LANG) + ";\nwindow.EV = " + json.dumps(ev, ensure_ascii=False) + ";\n")
    # sitio.js (dónde caen los toques en la grabación) y los tiempos fijos de index.html
    sj = AQUI / "sitio.json"
    if sj.exists():
        sitio = json.loads(sj.read_text())
        (AQUI / "hf" / "assets" / "js" / "sitio.js").write_text("// Generado por escenas.py desde sitio.json (grabar-sitio.cjs).\nwindow.SITIO = " + json.dumps(sitio) + ";\n")
        idx = AQUI / "hf" / "index.html"
        h = idx.read_text()
        h = re.sub(r'(id="root"[^>]*data-duration=")[0-9.]+', lambda m: m.group(1) + str(ev["dur"]), h)
        h = re.sub(r'(id="sitio"[^>]*data-start=")[0-9.]+(" data-duration=")[0-9.]+', lambda m: m.group(1) + str(ev["c3"]) + m.group(2) + str(round(sitio["dur"], 3)), h)
        idx.write_text(h)
    for k in ["c2", "c3", "cero", "toque", "c4", "c5", "c6", "c7", "c8", "c9", "c10", "dur"]:
        print(f"{k:8s} {ev[k]:6.2f}")
    if LANG == "en":
        print(f"precio quieto {ev['precio_fuera'] - ev['precio'] - 0.6:.2f} s · APPROVED quieto {ev['c9'] - ev['ok'] - 0.3:.2f} s")


if __name__ == "__main__":
    main()
