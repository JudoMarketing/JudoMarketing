#!/usr/bin/env python3
"""Subtítulos de «Delivery Rush Florida 3D»: tiempos de cada frase en el video.

Lee tiempos.json (lo escribe voz.py con los tiempos por palabra de
ElevenLabs, ya en segundos del video). Cada frase entra cuando se dice su
primera palabra y se queda hasta que entra la siguiente; ninguna dura menos de
0.8 s. Escribe hf/assets/js/subs.js.

    python3 subtitulos.py

FRASES: (texto, palabras habladas). Si el número no se da, es el número de
palabras del texto. «85 %» se dice «ochenta y cinco por ciento» (5 palabras).
*palabra* = resaltada en naranja. El clip 13 no lleva subtítulo: la tarjeta
del cierre ya dice «Tú ofreces, ellos deciden.».
"""
import json
from pathlib import Path

AQUI = Path(__file__).parent
FRASES = {
    1: ["¿Necesitas enviar algo", "*hoy* en *Miami?*"],
    2: ["*Delivery Rush Florida.*", "Mensajería *urgente*", "en *moto, auto y van.*"],
    3: ["Así funciona.", "Tú pones *tu oferta.*"],
    4: ["Nuestros conductores", "evalúan el *tráfico,*", "el *tiempo* y la *distancia,*", "y *aceptan tu precio*", "o te hacen", "una *contraoferta.*"],
    5: ["Así tienes un conductor", "*motivado,* listo", "para cumplir *la misión.*"],
    6: ["Trabajamos con *confianza.*", "Pagas en *efectivo*", "al momento de la *recogida,*", "o con *tarjeta*", "solo cuando ya", "*acordaste el precio*", "con tu conductor."],
    7: ["Hablas *directo*", "con tu conductor,", "*sin intermediarios.*"],
    8: ["Y lo mejor,", "somos un *negocio local.*", "Tu dinero se queda", "en *nuestra comunidad,*", "no en los bolsillos", "de *grandes corporaciones.*"],
    9: ["¿Eres *conductor?*", ("Te quedas con el *85 %*", 9), "de la tarifa", "de cada viaje,", ("y el *100 %*", 5), "de tus *propinas.*"],
    10: ["Tú eliges *tus entregas,*", "y *tu tiempo*", "*te pertenece.*"],
    11: ["¿Buscas una nueva forma", "de *entregar tus paquetes?*", "¿O una nueva forma", "de *ganar dinero,*", "donde *tu tiempo se paga,*", "y *no se explota?*"],
    12: ["*Regístrate* como cliente,", "o *aplica* como conductor,", ("en *deliveryrushflorida.com*", 6)],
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
