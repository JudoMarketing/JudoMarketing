#!/usr/bin/env python3
"""Subtítulos de «Detrás de la pantalla 3D»: tiempos de cada frase en el video.

Cada frase empieza cuando se dice su primera palabra (tiempos de ElevenLabs ya
corregidos por voz.py, en voz-palabras.json) y el corte se pega a la pausa real
más cercana si está a menos de 0.3 s. Escribe hf/assets/js/subs.js.

    python3 subtitulos.py
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

AQUI = Path(__file__).parent
from reloj import OFFSETS
# Frases de 2 a 5 palabras. *palabra* = resaltada.
FRASES = [
    ["Todos saben que", "los *latinos*", "trabajamos duro,", "y que siempre vamos", "por el *mejor resultado.*"],
    ["Pero pocos hablan", "de los *latinos*", "que trabajamos", "en *tecnología.*"],
    ["Me llamo *Junior.*", "Soy de *Venezuela,*", "y soy el director", "de *Judo Marketing.*"],
    ["*¿Por qué Judo?*", "En el judo no gana", "el *más grande.*", "Gana el que usa", "el *impulso* del otro", "*a su favor.*"],
    ["De esa filosofía", "nació *Judo Marketing.*", "Ayudamos a negocios", "*pequeños y medianos*", "a competir", "contra *gigantes,*", "usando *tecnología,*", "*inteligencia artificial*", "y *estrategia*", "como palanca."],
    ["No tratamos de chocar", "*de frente* con los grandes."],
    ["Creamos *estrategias*", "para que tu negocio", "tenga *menos fricción,*", "*más agilidad,*", "y haga *crecer* su", "*presencia en internet.*"],
    ["Por solo *$99,*", "reviso dónde está", "tu negocio *hoy,*", "y dónde *debería estar.*", "Esa es tu *estrategia.*", "Y dentro de esa estrategia", "va nuestro *plan mensual,*", "con o sin presupuesto", "para *anuncios,*", "para ayudar a tu negocio", "a *crecer.*"],
    ["Si todavía", "no tienes nada,", "lo construimos", "*desde cero,*", "según lo que *necesites.*"],
    ["Creamos una *estrategia*", "para poner tu negocio", "donde de verdad", "*merece estar,*", "con un *plan claro*", "y un *presupuesto honesto.*"],
    ["Dime qué *necesita*", "tu negocio,", "y te propongo", "*soluciones simples*", "y *prácticas,*", "enfocadas en *crecer.*"],
    ["Nuestros servicios son", "por *suscripción mensual,*", "así que *no desaparecemos*", "después de entregar", "el proyecto.", "La *seguridad,*", "el *mantenimiento,*", "las *actualizaciones*", "y los *arreglos*", "van por *nuestra cuenta.*"],
    ["Queremos *crecer contigo,*", "porque tu *prosperidad*", "también es *la nuestra.*"],
]


def pausas(mp3):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp3), "-af", "silencedetect=noise=-38dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    e = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", out).groups()[2])
    return list(zip(s, e)), dur


PALABRAS = AQUI / "hf" / "assets" / "audio" / "voz-palabras.json"


def tokens(texto):
    return [t for t in re.split(r"\s+", texto.replace("*", "")) if t]


def main():
    palabras = json.loads(PALABRAS.read_text()) if PALABRAS.exists() else {}
    subs = []
    for i, frases in enumerate(FRASES):
        mp3 = AQUI / "hf" / "assets" / "audio" / f"voz-{i + 1:02d}.mp3"
        gaps, dur = pausas(mp3)
        ini = gaps[0][1] if gaps and gaps[0][0] < 0.05 else 0.02
        fin = gaps[-1][0] if gaps and gaps[-1][1] > dur - 0.05 else dur - 0.05
        medios = [(a + b) / 2 for a, b in gaps if a > ini + 0.1 and b < fin - 0.1]
        ws = palabras[f"{i + 1:02d}"]["palabras"]
        ws = ([["$99,", ws[2][1], ws[5][2]]] if i == 7 else []) and ws[:2] + [["$99,", ws[2][1], ws[5][2]]] + ws[6:] or ws  # «noventa y nueve dólares» se lee $99
        cuenta = [len(tokens(f)) for f in frases]
        if ws and sum(cuenta) == len(ws):
            # Cada corte: justo antes de la primera palabra de la frase siguiente.
            cortes, k = [], 0
            fin_palabra, ini_palabra = [], []
            for n in cuenta[:-1]:
                k += n
                c = ws[k][1] - 0.04
                cerca = min(medios, key=lambda m: abs(m - c), default=None)
                if cerca is not None and abs(cerca - c) < 0.3:
                    c = cerca
                # Nunca antes de que termine la palabra anterior (ronda 5:
                # «Junior.» y «the project.» se iban 0.2 s antes de tiempo).
                c = min(max(c, ws[k - 1][2]), ws[k][1] - 0.02)
                cortes.append(c)
                fin_palabra.append(ws[k - 1][2])
                ini_palabra.append(ws[k][1])
        else:
            raise SystemExit(f"clip {i + 1}: {len(ws)} palabras y el texto tiene {sum(cuenta)}")
        # El último bloque se queda hasta 0.2 s después de la última palabra:
        # silencedetect corta la cola suave de la voz (ronda 5: seis bloques se
        # apagaban 0.15–0.26 s antes de que terminara la palabra).
        if ws:
            fin = min(dur, max(fin, ws[-1][2]) + 0.2)
        bordes = [ini] + cortes + [fin]
        # Ninguno dura menos de 0.85 s (auditor v10: «The one who turns»,
        # «we help small» y «and can scale» duraban 0.62–0.69 s). Se toma hasta
        # 0.12 s de cada vecino, si al vecino le queda 1 s o más: entra un poco
        # antes de su palabra y el siguiente entra como mucho 0.1 s tarde.
        for j in range(len(frases)):
            falta = 0.85 - (bordes[j + 1] - bordes[j])
            if falta <= 0:
                continue
            # Nunca antes de que termine la última palabra del anterior
            # (auditor v11: «fighter doesn't win.» se iba 0.12 s antes de «win.»).
            if j > 0 and bordes[j] - bordes[j - 1] > 1.0:
                tope = bordes[j] - fin_palabra[j - 1] if fin_palabra else 0.12
                d = max(0, min(0.12, falta, bordes[j] - bordes[j - 1] - 1.0, tope))
                bordes[j] -= d
                falta -= d
            if falta > 0 and j + 2 < len(bordes) and bordes[j + 2] - bordes[j + 1] > 1.0:
                # Nunca después de que empiece la primera palabra del siguiente
                # (auditor v12: «the opponent's momentum» y «and medium
                # businesses» entraban 0.13 s tarde).
                tope = ini_palabra[j] + 0.07 - bordes[j + 1] if ini_palabra else 0.0  # 2 cuadros como mucho
                bordes[j + 1] += max(0, min(0.15, falta, bordes[j + 2] - bordes[j + 1] - 1.0, tope))
        for j, f in enumerate(frases):
            subs.append({"t0": round(OFFSETS[i] + bordes[j], 2), "t1": round(OFFSETS[i] + bordes[j + 1], 2), "txt": f, "clip": i + 1})
    # Un subtítulo nunca se queda encima del siguiente.
    for a, b in zip(subs, subs[1:]):
        a["t1"] = min(a["t1"], b["t0"])
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}")


if __name__ == "__main__":
    main()
