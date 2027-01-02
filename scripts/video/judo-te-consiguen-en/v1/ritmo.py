"""Ajuste fino al golpe: cada par es (segundo del montaje del 28 dic, segundo de esc*.py). Mueve juntos la imagen (corre.py) y los efectos (sonido.py); en los cortes no cambia nada.
El 30 dic se alargaron dos tramos: la voz de la clienta que lee el mensaje (escena 4, +14 cuadros) y la frase nueva de Judito Ads (escena 7, +143). VN: (segundo del video de hoy, segundo del montaje del 28 dic)."""
import bisect
PAR = [(0, 0), (.30, .30), (.609, .66), (.906, .86), (1.203, 1.06), (1.94, 1.94), (3.861, 3.861), (5.0, 5.0), (5.657, 5.523), (6.548, 6.655), (8.0, 8.0), (10.46, 10.46), (10.855, 11.0), (11.300, 11.55), (11.894, 12.07), (12.488, 12.70), (12.785, 12.98), (13.082, 13.07), (13.66, 13.66),
       (15.9, 15.9), (16.348, 16.26), (16.7, 16.7), (20.66, 20.66), (21.397, 21.26), (21.694, 21.76), (22.44, 22.44), (24.05, 24.05), (25.5, 25.5), (26.148, 26.12), (26.445, 26.46), (28.0, 28.0), (29.415, 29.27), (29.712, 29.60), (30.306, 30.44), (30.900, 30.98), (32.385, 32.385), (34.15, 34.15),
       (35.3, 35.3), (35.652, 35.58), (35.949, 35.86), (36.246, 36.14), (36.95, 36.95), (42.25, 42.25), (42.779, 42.667), (43.076, 43.034), (43.373, 43.387), (45.749, 45.86), (48.11, 48.11), (48.718, 48.86), (49.163, 49.20), (49.609, 49.72), (49.906, 50.12), (51.08, 51.08), (52.3, 52.3), (52.876, 52.98), (53.75, 53.75), (57, 57)]
def _i(ps, t):
    k = max(1, min(len(ps) - 1, bisect.bisect_right([p[0] for p in ps], t))); (a, u), (b, v) = ps[k - 1], ps[k]; return u + (v - u) * (t - a) / (b - a)
D8 = 28 / 24                                       # la clienta lee más rápido (30 dic, segunda vuelta): después del mensaje todo va 28 cuadros (2 golpes) antes
S4, S7 = 14 / 24 - D8, 157 / 24 - D8; DUR = 57 + S7  # corrimiento después del mensaje y después de Judito Ads
VN = [(0, 0), (14.85, 14.85), (16.2, 14.85 + 1.35 * 4.95 / (4.95 + 14 / 24)), (19.80 + S4, 19.80), (42.25 + S4, 42.25), (45.749 + S7, 45.749), (48.11 + S7, 48.11), (57 + S7, 57)]
vn = lambda o: _i([(b, a) for a, b in VN], o)      # montaje del 28 dic -> video de hoy
viejo = lambda t: _i(PAR, _i(VN, t))               # segundo del video -> segundo de la escena
nuevo = lambda t: vn(_i([(b, a) for a, b in PAR], t))  # segundo de la escena -> segundo del video

# ── Inglés (2 ene 2027). Todo lo de arriba (y las escenas) sigue en el reloj del video en español; aquí se pasa de un reloj al otro.
# calce.json lo escribe voz.py: pares (segundo del video en inglés, segundo del video en español), unidos en las palabras que dicen lo mismo.
import json, os
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'calce.json'); CAL = json.load(open(_f)) if os.path.exists(_f) else [(0, 0), (DUR, DUR)]
DUR_ES = DUR; DUR = CAL[-1][0]
es = lambda t: _i(CAL, t)                          # segundo del video en inglés -> segundo del video en español
en = lambda t: _i([(b, a) for a, b in CAL], t)
