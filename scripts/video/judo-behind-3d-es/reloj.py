#!/usr/bin/env python3
"""Los dos relojes de «Behind the screen 3D» en español.

Las escenas 3D siguen escritas en los segundos del video en inglés (aprobado).
Aquí se dice en qué segundo del video en español cae cada palabra y en qué
segundo de la escena tiene que estar el dibujo en ese momento. Entre anclas la
curva es suave (monótona): el dibujo nunca salta ni va hacia atrás.

    en(t_es) -> segundo de la escena    es(t_en) -> segundo del video en español

Escribe hf/assets/js/reloj.js (lo usa main.js e index.html).
"""
import bisect, json
from pathlib import Path

AQUI = Path(__file__).parent
V = json.loads((AQUI / "hf/assets/audio/voz-palabras.json").read_text())
N = 13
INICIO = 0.3
# Silencio entre el final de un clip y el comienzo del siguiente (s).
HUECO = [0.25, 0.5, 0.3, 0.3, 0.9, 0.45, 0.45, 0.5, 0.4, 0.4, 1.0, 0.7]
OFFSETS, t = [], INICIO
for i in range(N):
    OFFSETS.append(round(t, 3))
    t += V[f"{i + 1:02d}"]["fin"] + (HUECO[i] if i < N - 1 else 0)
FIN_VOZ = t

# (clip, palabra en español, cuál de las repetidas, segundo de la escena en inglés).
# «<» = comienzo del clip, «>» = final.
ANCLAS = [
    (1, "<", 0, 0.34), (1, "resultado.", 0, 4.64), (1, ">", 0, 5.16),
    (2, "<", 0, 5.45), (2, "latinos", 0, 7.07), (2, "tecnología.", 0, 8.32), (2, ">", 0, 9.05),
    (3, "<", 0, 9.56), (3, "Junior.", 0, 10.27), (3, "Venezuela,", 0, 11.45), (3, "Marketing.", 0, 13.75), (3, ">", 0, 14.52),
    (4, "<", 0, 14.94), (4, "En", 0, 16.06), (4, "Gana", 0, 19.04), (4, "impulso", 0, 20.44), (4, "favor.", 0, 22.05), (4, ">", 0, 22.62),
    (5, "<", 0, 22.89), (5, "nació", 0, 24.0), (5, "pequeños", 0, 26.4), (5, "gigantes,", 0, 28.79), (5, "tecnología,", 0, 29.55), (5, "inteligencia", 0, 30.37), (5, "estrategia", 0, 31.84), (5, "palanca.", 0, 32.85), (5, ">", 0, 33.65),
    (6, "<", 0, 34.89), (6, "frente", 0, 36.6), (6, ">", 0, 37.5),
    (7, "<", 0, 38.05), (7, "menos", 0, 40.27), (7, "más", 0, 41.38), (7, "crecer", 0, 42.65), (7, "internet.", 0, 43.75), (7, ">", 0, 44.4),
    (8, "<", 0, 45.06), (8, "noventa", 0, 45.65), (8, "reviso", 0, 46.9), (8, "hoy,", 0, 48.46), (8, "debería", 0, 49.72), (8, "estrategia.", 0, 51.25), (8, "plan", 0, 53.5), (8, "con", 0, 54.40), (8, "sin", 0, 54.79), (8, "anuncios,", 0, 55.40), (8, "crecer.", 0, 57.5), (8, ">", 0, 58.2),
    (9, "<", 0, 58.91), (9, "cero,", 0, 61.51), (9, "necesites.", 0, 62.75), (9, ">", 0, 63.45),
    (10, "<", 0, 64.07), (10, "estrategia", 0, 64.95), (10, "merece", 0, 67.35), (10, "plan", 0, 68.51), (10, "presupuesto", 0, 69.45), (10, ">", 0, 70.65),
    (11, "<", 0, 71.27), (11, "simples", 0, 73.83), (11, "crecer.", 0, 76.14), (11, ">", 0, 76.65),
    (12, "<", 0, 78.08), (12, "desaparecemos", 0, 80.95), (12, "proyecto.", 0, 82.6), (12, "seguridad,", 0, 83.64), (12, "mantenimiento,", 0, 84.33), (12, "actualizaciones", 0, 85.17), (12, "arreglos", 0, 86.14), (12, "cuenta.", 0, 88.1),
    (13, "<", 0, 89.65), (13, "prosperidad", 0, 92.05), (13, ">", 0, 93.69),
]


def segundo(c, w, k):
    d = V[f"{c:02d}"]
    if w == "<":
        x = d["palabras"][0][1]
    elif w == ">":
        x = d["fin"]
    else:
        x = [p[1] for p in d["palabras"] if p[0] == w][k]
    return OFFSETS[c - 1] + x


X = [0.0] + [segundo(c, w, k) for c, w, k, _ in ANCLAS]
Y = [0.0] + [y for *_, y in ANCLAS]
COLA = 98.0 - Y[-1]                 # del final de la voz al final del video, a velocidad normal
X.append(X[-1] + COLA); Y.append(98.0)
DUR = round(round((X[-1]) * 30) / 30, 4)
Y[-1] = Y[-2] + (DUR - X[-2]); X[-1] = DUR


def pendientes(x, y):
    # Fritsch-Carlson (PCHIP): curva suave que no se pasa de las anclas.
    h = [b - a for a, b in zip(x, x[1:])]
    d = [(b - a) / k for a, b, k in zip(y, y[1:], h)]
    m = [d[0]]
    for i in range(1, len(x) - 1):
        w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        m.append((w1 + w2) / (w1 / d[i - 1] + w2 / d[i]))
    return m + [d[-1]], d


M, D = pendientes(X, Y)


def en(t):
    t = min(max(t, 0), DUR)
    i = min(max(bisect.bisect_right(X, t) - 1, 0), len(X) - 2)
    h = X[i + 1] - X[i]; s = (t - X[i]) / h
    return (2*s**3 - 3*s**2 + 1) * Y[i] + (s**3 - 2*s**2 + s) * h * M[i] + (3*s**2 - 2*s**3) * Y[i + 1] + (s**3 - s**2) * h * M[i + 1]


def es(y):
    a, b = 0.0, DUR
    for _ in range(50):
        m = (a + b) / 2
        if en(m) < y: a = m
        else: b = m
    return (a + b) / 2


CORTES = [5.2, 14.8, 22.7, 34.6, 45.0, 58.6, 63.8, 71.0, 77.8]

if __name__ == "__main__":
    js = "// Generado por reloj.py: no se edita a mano.\nwindow.RELOJ = " + json.dumps({"dur": DUR, "x": [round(v, 4) for v in X], "y": [round(v, 4) for v in Y], "m": [round(v, 4) for v in M], "cortes": [round(es(c), 3) for c in CORTES]}) + """;
window.RELOJ.en = (t) => {
  const { dur, x, y, m } = window.RELOJ;
  t = Math.min(Math.max(t, 0), dur);
  let i = 0; while (i < x.length - 2 && t >= x[i + 1]) i++;
  const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * y[i + 1] + (s3 - s2) * h * m[i + 1];
};
window.RELOJ.es = (v) => { let a = 0, b = window.RELOJ.dur; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (window.RELOJ.en(c) < v) a = c; else b = c; } return (a + b) / 2; };
"""
    (AQUI / "hf/assets/js/reloj.js").write_text(js)
    print("dura", DUR, "OFFSETS", OFFSETS)
    for (c, w, *_), a, b, v in zip(ANCLAS, X[1:], Y[1:], D[1:]):
        print(f"{c:2d} {w:15s} es {a:6.2f}  escena {b:6.2f}  velocidad {v:4.2f}" + ("  <<<" if not 0.55 <= v <= 1.5 else ""))
