# Subtítulos de «Cinco centavos» con la voz de Junior (v3, 22 dic 2026).
#
# Lee salida/tiempos.json (calzar-voz.py: cada palabra en segundos del video) y
# arma una placa por trozo de frase, en el carril fijo de la casa (y 1356 a
# 1484, x 60 a 920: arriba de los botones de Reels y TikTok y a la izquierda de
# los de la derecha). Las escenas no tienen nada en ese carril.
#   - Cada trozo entra cuando se dice su primera palabra y se cambia por el
#     siguiente en el mismo instante (sin cuadro vacío) mientras siga la misma
#     escena; al cambiar de escena se va con un fundido de 0.2 s que termina
#     con el corte, y el primero de la escena nueva espera a que acabe el
#     empuje (0.25 s), para no ir encima de una escena que se mueve.
#   - Dice lo mismo que la voz, palabra por palabra, con la marca bien escrita:
#     la voz dice «Yudito» (así se pronuncia) y el subtítulo «Judito» /
#     «JuditoADS». Los números van en cifras («5 centavos», «$40 al mes»,
#     «14 días»); el número que sigue a cada texto
#     es cuántas palabras habladas cubre. «|» parte la línea. *así* = resaltado.
#   - Ninguna línea pasa de 860 px con la letra real (Poppins Bold 50 px),
#     medido en el navegador con la fuente cargada.
#
# Uso: python3 subtitulos.py   → salida/subs.json y salida/subs/NN.png (placas-subs.mjs), para montar.py
import json, os, subprocess, sys

D = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(D, "salida")
MIN = 0.8
Y_CANVAS = 1340      # la imagen de cada placa va de y 1340 a 1500
FRASES = [
    [("Te llegué por menos", 4), ("de *5 centavos.*", 3)],
    [("Quédate, te enseño", 3), ("a hacerlo *sin gurús,*", 4)],
    [("y sin comerte", 3), ("*10 cursos carísimos.*", 3)],
    [("Lo logré en *Miami,*", 4), ("una de las ciudades", 4), ("más competitivas.", 2)],
    [("*JuditoADS,*", 2), ("*5 años* de experiencia.", 4)],   # la voz dice «Yudito Ads» (dos palabras)
    [("Judito encuentra", 2), ("a quien *sí te compra.*", 5)],
    [("Y no es *lo más loco.*", 6)],
    [("*Tú solo,* en 4 pasos.", 5)],
    [("*Uno,* entras a la app.", 5)],
    [("*Dos,* conectas tu Facebook.", 4)],
    [("*Tres,* algo nuevo,", 3), ("o un post que ya tienes.", 6)],
    [("*Cuatro,* tu presupuesto,", 3), ("y *tú decides* cuánto.", 4)],
    [("*Listo.*", 1), ("Tu anuncio ya está en *Meta.*", 6)],
    [("Y *casi nadie* te lo dice.", 6)],
    [("Judito *sí te lo dice.*", 5)],
    [("Consejos que funcionan,", 3), ("y vigila tus anuncios *por ti.*", 6)],
    [("*$40 al mes.*", 4)],
    [("Mucho menos de lo que", 5), ("le pagarías a una compañía", 5), ("que maneja tus anuncios.", 4)],
    [("*Aquí lo haces tú.*", 4)],
    [("Si llegaste aquí,", 3), ("*pruébalo gratis.*", 2)],
    [("*14 días.*", 2)],
    [("¿Necesitas ayuda?", 2), ("*Escríbeme.*", 1)],
]


def tiempos_subs():
    t = json.load(open(os.path.join(P, "tiempos.json"), encoding="utf-8"))
    cortes = {e["id"]: e["t0"] for e in t["escenas"]}
    orden = [e["id"] for e in t["escenas"]]
    if len(FRASES) != len(t["frases"]):
        sys.exit(f"FRASES tiene {len(FRASES)} frases y la voz {len(t['frases'])}")
    subs = []
    for trozos, fr in zip(FRASES, t["frases"]):
        ws = fr["palabras"]
        if sum(n for _, n in trozos) != len(ws):
            sys.exit(f"«{fr['texto']}»: los trozos cubren {sum(n for _, n in trozos)} palabras y la voz tiene {len(ws)}")
        k = 0
        for txt, n in trozos:
            subs.append({"txt": txt, "t0": round(ws[k][1] - 0.02, 3), "fin_voz": ws[k + n - 1][2], "escena": fr["escena"]})
            k += n
    for i, s in enumerate(subs):
        sig = subs[i + 1] if i + 1 < len(subs) else None
        if sig and sig["escena"] == s["escena"]:
            s["t1"] = sig["t0"]; s["pegado"] = True
        else:
            fin = s["fin_voz"] + 0.3
            if sig:
                corte = cortes[sig["escena"]]
                fin = min(fin, max(corte + 0.02, s["fin_voz"] + 0.1), sig["t0"] - 0.02)
            s["t1"] = round(fin, 3); s["pegado"] = False
    # El primero de cada escena espera a que termine el empuje (0.25 s): no entra sobre la escena que se mueve
    for i, s in enumerate(subs):
        if i == 0 or subs[i - 1]["escena"] == s["escena"]:
            continue
        corte = cortes[s["escena"]]
        if s["t0"] < corte + 0.25:
            s["t0"] = round(min(corte + 0.25, s["t0"] + 0.15), 3)
    # Ninguno dura menos de 0.8 s: se corre el cambio hacia el siguiente o el anterior (sin pisar la voz más de 0.1 s)
    for i, s in enumerate(subs):
        falta = MIN - (s["t1"] - s["t0"])
        if falta > 0 and s["pegado"] and i + 1 < len(subs):
            sig = subs[i + 1]
            d = min(falta, max(0, sig["t1"] - sig["t0"] - MIN), 0.12)
            s["t1"] += d; sig["t0"] += d; falta -= d
        if falta > 0 and i > 0 and subs[i - 1]["pegado"]:
            ant = subs[i - 1]
            d = min(falta, max(0, ant["t1"] - ant["t0"] - MIN), 0.1)
            s["t0"] -= d; ant["t1"] -= d
    for i, s in enumerate(subs):
        s["entra"] = 0.0 if i > 0 and subs[i - 1]["pegado"] else 0.2
        s["sale"] = 0.0 if s["pegado"] else 0.2
        s["t0"], s["t1"] = round(s["t0"], 3), round(s["t1"], 3)
    return subs


def main():
    subs = tiempos_subs()
    ruta = os.path.join(P, "subs.json")
    json.dump({"y": Y_CANVAS, "subs": subs}, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # Las placas las dibuja Chromium con la letra real (placas-subs.mjs), y mide cada línea
    subprocess.run(["node", os.path.join(D, "placas-subs.mjs")], check=True)
    subs = json.load(open(ruta, encoding="utf-8"))["subs"]
    for s in subs:
        corto = "  < 0.8 s" if s["t1"] - s["t0"] < MIN - 1e-6 else ""
        print(f"{s['t0']:6.2f} {s['t1']:6.2f} {s['ancho']:4d}px  {s['txt']}{corto}")


if __name__ == "__main__":
    main()
