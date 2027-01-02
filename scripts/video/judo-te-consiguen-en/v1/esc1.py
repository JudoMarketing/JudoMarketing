# 1 · te buscan y salen otros (0 a 3.86)
from dia import *
EXPO = 1.25
def arma():
    b = Barberia(); calle(pbr('concrete_pavement', 2.2, brillo=1.25)); vecinos(); b.luces(.25); sol(); dentro_claro(); adornos()
    T = tono((-.72, .55, .06)); C = cliente((.46, -1.25, 0), -28); te = Telefono(C.r, esc=.15)
    # buscador: salen otras, Don Toño no
    B = vacio(None, (-.24, -3.2, 1.86), esc=.80); placa(1.30, .24, .06, M('#ffffff', .3, coat=.5), .115, .016, padre=B); placa(.21, .165, .035, M('#7d14e8', .3, coat=.5), .075, .012, padre=B, loc=(.515, -.040, 0)); lupa(B, (.515, -.066, 0), .72); tx = letra('', .098, M('#160d28', .5), .004, .0006, al='LEFT', peso='SemiBold', padre=B, loc=(-.58, -.0318, -.004)); fi = []
    for i, (n, c) in enumerate((('City Barbershop', '#e2574c'), ('Fresh Fades', '#2b6de8'), ('Corner Cuts', '#0f9d8a'))):
        g = vacio(B, (0, 0, -.27 - i * .235)); placa(1.30, .205, .05, M('#ffffff', .3, coat=.5), .05, .012, padre=g); m = M(c, .3, coat=.5); torno([(.004, -.075), (.022, -.045), (.050, .0), (.056, .035), (.042, .070), (.0, .082)], m, 24, padre=g, loc=(-.54, -.045, 0), esc=(1, .5, 1)); letra(n, .098, M('#160d28', .5), .004, .0006, al='LEFT', peso='SemiBold', padre=g, loc=(-.43, -.0268, .0)); [estrella(.034, M('#ffab00', .3, coat=.5), .016, padre=g, loc=(.27 + j * .073, -.034, 0)) for j in range(5)]; fi.append(g)
    flota(B); RO = vacio(None, (.66, -.66, .05), (-8, 0, -6), .9); placa(.62, .86, .05, pbr('oak_veneer_01', 1.2, '#e2b98f', coat=.2), .03, .01, padre=RO, loc=(0, 0, .42)); placa(.54, .76, .03, M('#b3261e', .6), .02, .006, padre=RO, loc=(0, -.03, .42)); [letra(x_, .118, M('#ffffff', .5, emit=.35), .004, .0006, padre=RO, loc=(0, -.050, z_)) for x_, z_ in (('FRESH', .66), ('FADES', .52))]; extruye([(-.17, -.04), (.03, -.04), (.03, -.11), (.18, 0), (.03, .11), (.03, .04), (-.17, .04)], .012, M('#ffffff', .5, emit=.35), .002, padre=RO, loc=(0, -.050, .26)) # la de al lado
    F = 'barbershop near me'; c = Camara(41, 5.6)
    def f(t):
        n = int(cl((t + .25) / .75) * len(F) + .001); tx.data.body = F[:n]
        for i, g in enumerate(fi): k = back(P(t, .62 + i * .20, .84 + i * .20)); ve(g, k > .01); g.scale = (max(.001, k),) * 3
        s = inn(P(t, 1.92, 2.34)); B.location = (-.24, -3.2, 2.36 + 2.0 * s); B.rotation_euler = (rad(1.5 * sin(t * 1.6) - 14 * s), 0, rad(3 * sin(t * 1.1 + .6)))
        # Don Toño saluda; el cliente no lo ve y se va; la mano baja despacito
        w = sin(t * 11.5); ba = io(P(t, 3.0, 3.72)); T.brazo('d', L3((-.36 + .05 * w, -.16, 1.00), (-.28, -.10, .52), ba), (.7, .2, -1), dedos=(-.05 + .42 * w, -.05, 1) if ba < .45 else None, palma=(0, -1, 0)); T.brazo('i', (.27, -.10, .47)); T.cara('abierta' if t < 2.95 else 'triste', .9 - 1.8 * ba, 1 if .9 < t < .98 else 0); T.cabeza(12 + 26 * sm(P(t, 2.4, 3.2)), 2 + 5 * ba, 5 * sin(t * 3) * (1 - ba)); T.torso(0, 2 * w * (1 - ba))
        k = P(t, 2.14, 3.95); gi = sm(P(t, 2.0, 2.3)); C.r.location = (.46 + 2.0 * k, -1.25 - .1 * k, 0); C.r.rotation_euler.z = rad(lerp(-28, 82, gi))
        if k > 0: C.camina(2.0 * k / .60, .95)
        else: C.de_pie(); C.respira(t)
        mira_tel(C, te); C.cara('seria' if t < 1.9 else 'sonrie', -.2, 1 if 1.3 < t < 1.38 else 0); C.cabeza(-10 * (1 - gi) + 3 * sin(t * 2), 14, -4 * (1 - gi)); te.g.location.z += C.t.location.z - .42
        u = out(P(t, 0, 2.2)); z = io(P(t, 1.9, 3.7)); c(L3((-.42 + .12 * u, -6.25 + .25 * u, 1.46), (-.46, -5.25, 1.42), z), L3((-.18, 0, 1.36), (-.20, 0, 1.42), z), 41, foco=L3((-.2, -2.6, 1.4), (-.6, .4, 1.2), sm(P(t, 1.8, 2.4))))
    return f
