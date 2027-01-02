# 8a · del blanco sale el formulario real: toca, toca, listo, aparece la página (48.11 a 51.20)
from plato import *
EXPO = 1.05
def arma():
    cielo('#f1e6ff', .9, '#d9c2ff'); piso(M('#e6d6fb', .35, coat=.4), 60, -.30); caja(40, .3, 24, M('#eadcff', .8), 0, loc=(0, 9, 8)); luz((-4, -6, 6), (0, 0, 1), 3.6, 1.4, '#fff0d8', 'SUN', refl=False); luz((4, -3, 4), (0, 0, 1), 260, 3, '#efe6ff', refl=False)
    for x, y, z, r, c in ((-1.9, 3.2, 1.9, .55, '#e3cdf9'), (1.8, 3.6, 2.9, .42, '#b99aec'), (1.65, 2.6, .35, .5, '#f4ecff'), (-1.6, 2.4, .1, .36, '#cdb2f3'), (-1.5, 4.5, 3.6, .3, '#ecd9ae')): bola(r, M(c, .35, coat=.6), 40, loc=(x, y, z))
    F = vacio(None); pa = [foto(f'forma-{i}.png', 1.05) for i in (1, 2, 3)] + [foto('web-tono.png', 1.05)]; T_ = Telefono(F, esc=1.0); T2 = lamina(.965, 2.02, pa[2], padre=T_.g, loc=(0, -.0580, 0)); xy = lambda x, y: ((x / 390 - .5) * .965, -.066, (.5 - y / 816) * 2.02); TA = [(48.86, xy(109, 170)), (49.20, xy(395 / 2, 734)), (49.72, xy(227, 516))]; on = cil(.055, .055, .006, M('#ffffff', .3, emit=.6, alfa=.7, unico=True), .002, padre=T_.g, loc=(0, -.066, 0), rot=(90, 0, 0)); an = aro(.085, .010, M('#ffffff', .3, emit=2.5, unico=True), padre=T_.g, loc=(0, -.066, 0), rot=(90, 0, 0))
    L = vacio(None, (.0, -.55, 0)); placa(1.36, .32, .07, M('#07663c', .5, coat=.2), .15, .02, padre=L); mo = M('#ffffff', .4, emit=.6); letra('Tu borrador, gratis', .118, mo, .004, .0007, padre=L, loc=(.09, -.040, 0)); tubo([(-.565, -.046, .0), (-.52, -.046, -.05), (-.435, -.046, .06)], [.016] * 3, mo, padre=L); R = random.Random(3); CO = [(placa(.07, .035, .006, M(R.choice(['#ffb020', '#7d14e8', '#ff5f8d', '#12a594', '#2b6de8']), .4), .006, .001), R.uniform(-1, 1), R.uniform(.4, 1.25), R.uniform(0, 6), R.uniform(-.5, .2)) for _ in range(34)]; c = Camara(50, 4.5)
    def f(t):
        e = back(P(t, 48.02, 48.45), .8); F.location = (0, 0, 1.30 - .9 * (1 - e) + .012 * sin(t * 2)); press = max(sm(P(t, a - .05, a)) - sm(P(t, a + .02, a + .18)) for a, _ in TA); gi = 360 * io(P(t, 49.84, 50.22)); F.rotation_euler = (rad(-2 + 1.6 * sin(t * 1.5) + 3 * press), 0, rad(7 * sin(t * 1.35 + .4) + gi)); F.scale = (1 + .06 * sin(pi * P(t, 50.0, 50.4)),) * 3
        k = out(P(t, 49.26, 49.44)); T_.pantalla(pa[0] if t < 48.88 else pa[1] if t < 49.44 else pa[2] if t < 50.03 else pa[3]); ve(T2, .001 < k < 1); T2.location.x = .4825 * (1 - k); T2.scale = (max(.001, k), 1, 1); uv(T2, 0, 0, max(.001, k), 1)
        i = min(range(3), key=lambda j: abs(t - TA[j][0] - .05)); a, p = TA[i]; d = P(t, a - .2, a); vis = a - .2 < t < a + .15; ve(on, vis); ve(an, a < t < a + .2 and not 49.28 < t < 49.6); on.location = p; on.scale = (max(.01, sm(d) * (1.25 - .35 * press)),) * 3; an.location = p; an.scale = (.6 + 1.5 * out(P(t, a, a + .2)),) * 3; fuerza(an.data.materials[0], 3 * (1 - P(t, a, a + .2)))
        e = elas(P(t, 50.10, 50.48)); ve(L, e > .01); L.scale = (max(.001, .92 * e),) * 3; L.location = (0, -.62, .84); L.rotation_euler = (0, rad(-3), rad(3 * sin(t * 1.6)))
        q = P(t, 50.12, 51.5); ve_ = q > 0
        for o, x, v, r, y in CO: ve(o, ve_); w = t - 50.12; o.location = (x * (.3 + 1.1 * out(q)), y, 1.2 + v * 2.3 * w - 1.5 * w * w); o.rotation_euler = (r + 7 * w, r * 2 + 5 * w, r)
        u = P(t, 48.11, 51.2); c((.35 - .7 * u, -5.0 + .25 * u, 1.45), (0, 0, 1.12), 50, foco=(0, -.1, 1.3))
    return f
