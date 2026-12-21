#!/usr/bin/env python3
"""Subtítulos de «Judo Marketing: plan Citas»: tiempos de cada frase en el video.

Copiado de delivery-rush-clientes-es/subtitulos.py. Lee tiempos.json (voz.py,
tiempos por palabra de ElevenLabs ya en segundos del video). Cada frase entra
cuando se dice su primera palabra y se queda hasta que entra la siguiente;
ninguna dura menos de 0.8 s. Escribe hf/assets/js/subs.js.

    python3 subtitulos.py

FRASES[idioma][clip]: (texto, palabras habladas). Si el número no se da, es el
número de palabras del texto. «$60» se dice «sesenta dólares» (2 palabras).
*palabra* = resaltada. El clip 10 (la dirección) no lleva subtítulo: la barra
del navegador la escribe en grande. En inglés, el clip 6 tampoco: la pregunta
está en grande en la pantalla.
"""
import json
from pathlib import Path

AQUI = Path(__file__).parent
LANG = (AQUI / "idioma.txt").read_text().strip()
FRASES = {
    "es": {
        1: ["Son las *diez de la noche*", "y sigues *persiguiendo clientes.*"],
        2: ["Somos de *Miami.*", "Aquí, el lento *se hunde.*"],
        3: ["Te hacemos tu *website de citas.*", "Diseño: *cero dólares.*"],
        4: ["Tu cliente *reserva*", "y la cita cae en *los dos calendarios.*"],
        5: ["Una hora antes,", "le llega *un texto.*"],
        6: ["¿Y cuánto *pagas?*"],
        7: ["Solo el *hosting:*", ("*$60 al mes.*", 4)],
        8: ["Empieza cuando *apruebas tu borrador.*"],
        9: ["*Pídelo hoy:*", "llega en *menos de un día.*"],
    },
    "en": {
        1: ["It's *ten at night*", "and you're still *chasing clients.*"],
        2: ["We're from *Miami,*", "where slow businesses *sink.*"],
        3: ["We build your *booking website.*", "Design: *zero dollars.*"],
        4: ["Your client *books,*", "and the appointment lands", "on *both calendars.*"],
        5: ["One hour before,", "they get *a text.*"],
        # 6 «So, what do you pay?» no lleva subtítulo: la pregunta ya está en grande (v2, auditoría).
        7: ["Just the *hosting:*", ("*$60 a month.*", 4)],
        8: ["It starts when you", "*approve your draft.*"],
        # v4: «Order today.» ya está en grande arriba; su subtítulo no sale («~»).
        9: ["~Order today.", "Your *draft* arrives", "in *under a day.*"],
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
        ws = por_clip[clip]
        fr = [(f, len(f.replace("*", "").replace("~", "").split())) if isinstance(f, str) else f for f in frases]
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
        subs += [{"t0": round(b["t0"], 3), "t1": round(b["t1"], 3), "txt": b["txt"], "clip": b["clip"]} for b in bloques if not b["txt"].startswith("~")]
    for a, b in zip(subs, subs[1:]):
        a["t1"] = min(a["t1"], b["t0"])
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        flag = "  <0.8" if s["t1"] - s["t0"] < MIN - 1e-6 else ""
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}{flag}")


if __name__ == "__main__":
    main()
