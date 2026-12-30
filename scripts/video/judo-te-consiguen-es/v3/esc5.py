# 5 · el negocio no alcanza -> publicidad en redes (19.60 a 24.05)
from barberia import *
EXPO = .8
def anuncio(padre=None, s=1.):
    g = vacio(padre, esc=s); placa(.62, .84, .05, M('#ffffff', .22, coat=.5, emit=.12), .07, .014, padre=g); lamina(.56, .50, foto('tono.jpg', 1.0), padre=g, loc=(0, -.027, .115)); placa(.56, .12, .02, M('#9422f5', .25, coat=.5), .055, .006, padre=g, loc=(0, -.028, -.330)); letra('Reservar mi cita', .056, M('#fff', .4, emit=.4), .003, .0004, padre=g, loc=(0, -.041, -.330)); h = vacio(g, (-.20, -.030, -.205)); mr = M('#ff3b6b', .25, coat=.7); extruye([(.048 * 16 * sin(a) ** 3 / 16, .048 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16) for a in [2 * pi * i / 30 for i in range(30)]][::-1], .02, mr, .004, padre=h); letra('Anuncio', .044, M('#8d84a6', .5), .002, .0003, peso='SemiBold', al='LEFT', padre=g, loc=(-.11, -.030, -.205)); return g, h
def arma():
    b = Barberia(); calle(); vecinos(); cielo('#232a63', .9, '#3a3f8c'); luz((-5, -7, 7), (0, 0, 1), 900, 1.4, '#b4c0ff', refl=False); luz((4.4, -3.2, 4.2), (.4, -1.2, .9), 420, .5, '#ffb877', 'SPOT', 80, refl=False); fr = luz((-1.8, -5.4, 3.2), (-.2, -1.0, 1.0), 260, 1.2, '#e8e6ff', refl=False)
    trae('planter_box_01', None, (-1.98, -.42, 0), alto=.45); trae('street_lamp_01', None, (2.75, -2.1, 0), alto=4.4)
    T = Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', manos=('suelta', 'suelta'), loc=(-.42, -.95, 0))
    PA = [Muneco('durazno', 'largo', '#7a3d1c', '#e2574c', mujer=1, tipo='polo', pant='#2d3558', aretes='#e8bd5a', manos=('suelta', 'agarra')), Muneco('cacao', 'corto', '#140e0f', '#2f8f83', tipo='redondo', pant='#c9b594', manos=('agarra', 'suelta')), Muneco('trigo', 'rizado', '#3a2015', '#6b56d8', tipo='polo', pant='#23263c', manos=('agarra', 'suelta'))]
    TL = [Telefono(m.r, esc=.16) for m in PA]; lz = [luz((0, -.3, .85), (0, 0, 1.2), 0, .15, '#c3b1ff', padre=m.r, refl=False) for m in PA]; AN = [anuncio() for _ in range(2)]; c = Camara(50, 3.4)
    def camina(m, t, x0, x1, t0, t1, y, tel):
        k = P(t, t0, t1); s = 1 if x1 > x0 else -1; m.r.location = (lerp(x0, x1, k), y, 0); m.r.rotation_euler.z = rad(s * 78); l = 'i' if tel == 'i' else 'd'
        if 0 < k < 1: m.camina(abs(x1 - x0) * k / .62, .9)
        else: m.de_pie()
        x = 1 if l == 'i' else -1; m.brazo(l, (x * .10, -.33, .76), (.9, .2, -.8), dedos=(-x * .5, -.35, .35), palma=(-x * .2, 1, .3)); m.cabeza(0, 13, 0); return k
    def f(t):
        on = 0 if t < 22.66 else .25 if t < 22.72 else 0 if t < 22.77 else 1; b.luces(on * 1.0, .9 * max(0, t - 22.7)); fr.data.energy = 260 + 200 * on
        al = sm(P(t, 22.75, 23.0)); T.de_pie(); T.respira(t); de = sm(P(t, 20.6, 21.3)) * (1 - al); T.cara('triste' if t < 22.75 else 'abierta', -1 + 1.9 * al, .35 * de + (1 if 20.2 < t < 20.3 or 21.9 < t < 22.0 else 0)); x1 = PA[0].r.location.x if t < 21.4 else 0; T.cabeza(cl(lerp(-32, 34, P(t, 19.6, 21.5)), -32, 34) * (1 - sm(P(t, 21.4, 21.8))) , 14 * de, 5 * de + 4 * sin(t * 6) * al); T.torso(6 * de, 0, 0, z=.42 - .015 * de + .03 * abs(sin(t * 7)) * al)
        up = al; T.brazo('d', L3((-.27, -.05, .46), (-.42, -.10, 1.05), up), (.7, .2, -1)); T.brazo('i', L3((.27, -.05, .46), (.42, -.10, 1.05), up), (.7, .2, -1))
        camina(PA[0], t, -1.9, 1.75, 19.5, 21.7, -1.95, 'i'); k1 = camina(PA[1], t, 2.6, .52, 20.7, 22.75, -1.75, 'd'); k2 = camina(PA[2], t, -2.6, -1.00, 21.55, 22.85, -1.55, 'd'); ve(PA[0].r, t < 21.75); [m.cara('seria', 0, 0) for m in PA]
        for i, (m, t1, gi) in enumerate(((PA[1], 23.12, -18), (PA[2], 23.24, 22))): # llega el anuncio, voltean
            a, h = AN[i]; k = P(t, 22.72 + .10 * i, t1); ve(a, 0 < k); p0 = V((-.3, -.5, 1.4)); p1 = V(((.46, -.80)[i], -2.15, 1.97)); q = p0.lerp(p1, io(k)) + V((0, -.5 * sin(pi * k), .5 * sin(pi * k))); a.location = q + V((0, 0, .015 * sin(t * 3 + i))); e = .22 + .54 * out(k); a.scale = (e,) * 3; a.rotation_euler = (0, rad(3 * sin(t * 2 + i)), rad(300 * (1 - out(k)))); h.scale = (1 + .35 * max(0, sin(t * 9)) * (k >= 1),) * 3
            r = sm(P(t, t1 - .25, t1 + .1)); m.r.rotation_euler.z = lerp(m.r.rotation_euler.z, rad(gi), r); m.cara('abierta' if t > t1 else 'o' if t > t1 - .2 else 'seria', r, 0); m.cabeza(0, lerp(13, -6, r), 3 * sin(t * 4 + i) * r)
        for m, tl, l_, x in zip(PA, TL, lz, (1, -1, -1)): tl.g.location = V(m.muneca) + V((-x * .055, -.055, .075)); tl.g.rotation_euler = (rad(35), 0, rad(180)); l_.data.energy = 3.5; l_.hide_render = m.r.hide_render
        u = P(t, 19.6, 24.05); z0 = sm(P(t, 22.6, 23.5)); c((.55 - .7 * u, -7.25 + .55 * u, 1.62), (-.20, -.6, 1.36), 50, foco=(-.3, -1.3, 1.1))
    return f
