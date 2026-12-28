# 8b · el mismo cliente busca otra vez: ahora sale Don Toño, y entra (51.08 a 53.75)
from dia import *
EXPO = 1.25
def arma():
    b = Barberia(); calle(pbr('concrete_pavement', 2.2, brillo=1.25)); vecinos(); b.luces(.25); sol(); dentro_claro(); adornos()
    T = tono((-.72, .55, .06), manos=('abierta', 'abierta')); C = cliente((-.02, -1.35, 0), 16); te = Telefono(C.r, esc=.15)
    B = vacio(None, (.05, -3.2, 1.90), esc=.88); placa(1.30, .24, .06, M('#ffffff', .3, coat=.5), .115, .016, padre=B); placa(.21, .165, .035, M('#7d14e8', .3, coat=.5), .075, .012, padre=B, loc=(.515, -.040, 0)); lupa(B, (.515, -.066, 0), .72); letra('barbería cerca de mí', .098, M('#160d28', .5), .004, .0006, al='LEFT', peso='SemiBold', padre=B, loc=(-.58, -.0318, -.004))
    g = vacio(B, (0, 0, -.335)); placa(1.36, .37, .06, M('#ffffff', .3, coat=.5, emit=.1), .07, .014, padre=g); placa(1.40, .41, .04, M('#7d14e8', .3, coat=.5), .085, .012, padre=g, loc=(0, .014, 0)); m = M('#7d14e8', .3, coat=.5); torno([(.004, -.105), (.030, -.063), (.070, .0), (.078, .05), (.058, .098), (.0, .115)], m, 24, padre=g, loc=(-.55, -.05, 0), esc=(1, .5, 1)); letra('Barbería Don Toño', .112, M('#160d28', .5), .004, .0008, al='LEFT', padre=g, loc=(-.42, -.0318, .075)); [estrella(.048, M('#ffab00', .3, coat=.5), .02, padre=g, loc=(-.375 + j * .102, -.042, -.085)) for j in range(5)]; letra('Reservar', .078, M('#5206a8', .5), .003, .0007, padre=g, loc=(.42, -.0318, -.085))
    flota(B)
    # la puerta: una hoja que se abre hacia adentro y lo que se ve detrás
    c = Camara(41, 5.6)
    def f(t):
        e = back(P(t, 50.95, 51.25)); s = inn(P(t, 52.34, 52.66)); ve(B, s < 1); B.scale = (max(.001, .82 * e),) * 3; B.location = (.0, -3.2, 2.34 + 2.0 * s); B.rotation_euler = (rad(1.5 * sin(t * 1.6) - 14 * s), 0, rad(3 * sin(t * 1.1))); k = elas(P(t, 51.36, 51.74)); ve(g, k > .01); g.scale = (max(.001, k),) * 3
        w = sin(t * 11.5); al = sm(P(t, 52.7, 53.0)); T.brazo('d', L3((-.36 + .05 * w, -.16, 1.00), (-.40, -.14, 1.06 + .03 * w), al), (.7, .2, -1), dedos=(-.05 + .42 * w, -.05, 1), palma=(0, -1, 0)); T.brazo('i', L3((.27, -.10, .47), (.40, -.14, 1.06 - .03 * w), al), (.7, .2, -1), dedos=(.2, 0, 1) if al > .5 else None, palma=(0, -1, 0)); T.cara('abierta', .9, 1 if 52.0 < t < 52.08 else 0); T.cabeza(14 + 24 * P(t, 52.6, 53.6), 2, 5 * sin(t * 3)); T.torso(0, 2 * w, 0, z=.42 + .03 * al * abs(sin(t * 9)))
        gi = sm(P(t, 52.36, 52.62)); k = P(t, 52.5, 53.75); q = V((-.02, -1.35, 0)).lerp(V((1.30, -.30, 0)), min(1, k * 1.25)); q = q.lerp(V((1.32, .75, .02)), sm(P(t, 53.28, 53.8))); b.p.rotation_euler.z = rad(82 * io(P(t, 52.95, 53.3))); C.r.location = q; C.r.rotation_euler.z = rad(lerp(lerp(16, 112, gi), 180, sm(P(t, 53.2, 53.45))))
        if k > 0: C.camina(1.85 * k / .60, .95)
        else: C.de_pie(); C.respira(t)
        if gi < .4: mira_tel(C, te); te.g.location.z += C.t.location.z - .42
        ve(te.g, gi < .4); ab = sm(P(t, 51.85, 52.05)); C.cara('seria' if t < 51.75 else 'abierta', .2 + .7 * ab, 1 if 51.4 < t < 51.48 else 0); C.cabeza(-6 * (1 - ab), lerp(14, 2, ab), 4 * sin(t * 3))
        u = P(t, 51.2, 53.7); z = io(P(t, 52.3, 53.6)); c(L3((.20 - .1 * u, -6.05, 1.46), (.42, -5.35, 1.44), z), L3((-.06, 0, 1.36), (.46, 0, 1.36), z), 41, foco=L3((-.05, -2.4, 1.4), (.5, -.4, 1.2), sm(P(t, 52.2, 52.6))))
    return f
