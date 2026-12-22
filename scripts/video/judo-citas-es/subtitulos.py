#!/usr/bin/env python3
"""Subtítulos de «Judo Marketing: plan Citas» v7 «Dos recibos»: tiempos de cada frase.

v8: el subtítulo dice lo mismo que la voz, «hasta a las dos de la mañana»
(auditoría v7). La escena 8 no lleva subtítulo: la tira «Día 1: llenas el
formulario / Día 2: tu borrador» y el titular «Tu borrador en máximo 2 días» ya
lo dicen (dirección v7: ningún subtítulo repite el titular de su escena).

Lee tiempos.json (voz.py, tiempos por palabra de ElevenLabs ya en segundos
del video). Cada frase entra cuando se dice su primera palabra y se queda
hasta que entra la siguiente; ninguna dura menos de 0.8 s. Escribe
hf/assets/js/subs.js. Si opciones.json quita el recordatorio, el clip 06 no
está en tiempos.json y su frase no sale.

    python3 subtitulos.py

FRASES[idioma][clip]: (texto, palabras habladas). Si el número no se da, es el
número de palabras del texto. «|» parte la línea ahí (no es palabra).
«~» al principio: la frase no sale en pantalla porque ya está escrita en
grande en la escena (v6: «y empiezan cuando apruebas tu borrador»). «$800» se dice «ochocientos» (1 palabra en
español). *palabra* = resaltada. El clip 9 (la dirección) no lleva
subtítulo: la dirección está escrita en grande.
"""
import json
from pathlib import Path

AQUI = Path(__file__).parent
LANG = (AQUI / "idioma.txt").read_text().strip()
FRASES = {
    "es": {
        1: ["¿Contestas tarde | a *5 clientes* por semana?", "Son *$800 al mes* que se van."],
        2: ["Te escriben de noche,", "contestas en la mañana,", "y ya reservaron *en otro lado.*"],
        3: ["Las apps te dan *una plantilla,*", "y armarla *te toca a ti.*"],
        4: ["Nosotros te hacemos *tu website.*", "Con tu nombre, tus servicios,", "y *listo para reservar.*"],
        5: ["Tu cliente reserva *a cualquier hora,*", "hasta a las *dos de la mañana,*", "y cae en *tu calendario*", "*y en el suyo.*"],
        6: ["Una hora antes,", "le llega *un texto.*"],
        7: ["¿El precio?", "Diseño: *$0.*", "Solo *$60 al mes* de hosting,", "~y empiezan cuando *apruebas tu borrador.*"],
        8: ["~Llenas un formulario corto,", "~y en *máximo 2 días*", "~te llega tu borrador."],
    },
    # Inglés (guion v5): por revisar contra las palabras reales de las tomas de «Junior English».
    "en": {
        1: ["Reply late to *5 clients* a week?", ("That's *$800 a month,* gone.", 6)],
        2: ["They text at night.", "You answer in the morning.", "They already booked *somewhere else.*"],
        3: ["Booking apps hand you *a template.*", "*The work is on you.*"],
        4: ["We build it *for you:*", "your name, your services,", "*ready to book.*"],
        5: ["Clients book *any time,*", ("even at *2 AM,*", 4), "and it lands in *your calendar*", "*and theirs.*"],
        6: ["An hour before,", "they get *a text.*"],
        7: ["The price?", "Design: *$0.*", ("Just *$60 a month* for hosting,", 6), "~and it starts when you *approve your draft.*"],
        8: ["Fill out a short form.", "Your draft arrives", ("in *2 days, max.*", 4)],
    },
}[LANG]
MIN = 0.8


def main():
    d = json.load(open(AQUI / "tiempos.json"))
    por_clip = {}
    for w in d["palabras"]:
        por_clip.setdefault(w["clip"], []).append(w)
    subs = []
    for clip, frases in FRASES.items():
        if clip not in por_clip:
            continue
        ws = por_clip[clip]
        fr = [(f, len([x for x in f.replace("*", "").lstrip("~").split() if x != "|"])) if isinstance(f, str) else f for f in frases]
        if sum(n for _, n in fr) != len(ws):
            raise SystemExit(f"clip {clip}: el texto tiene {sum(n for _, n in fr)} palabras y la voz {len(ws)}")
        k, bloques = 0, []
        for txt, n in fr:
            bloques.append({"t0": ws[k]["a"] - 0.02, "fin_pal": ws[k + n - 1]["b"], "txt": txt, "clip": clip})
            k += n
        for j, b in enumerate(bloques):
            b["t1"] = bloques[j + 1]["t0"] if j + 1 < len(bloques) else b["fin_pal"] + 0.2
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
        subs += [{"t0": round(b["t0"], 3), "t1": round(b["t1"], 3), "txt": b["txt"].lstrip("~").replace(" | ", "|"), "clip": b["clip"], **({"oculto": True} if b["txt"].startswith("~") else {})} for b in bloques]
    for a, b in zip(subs, subs[1:]):
        a["t1"] = min(a["t1"], b["t0"])
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        flag = "  <0.8" if s["t1"] - s["t0"] < MIN - 1e-6 else ""
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}{flag}")


if __name__ == "__main__":
    main()
