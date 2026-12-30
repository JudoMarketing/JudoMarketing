# 1 · te buscan y no sales (0 a 4.16)
from barberia import *
EXPO = .9
def arma():
    b = Barberia(); calle(); vecinos(); b.luces(0); cielo('#1a2150', .85, '#2b3170')
    luz((-5, -7, 7), (0, 0, 1), 1100, 1.2, '#b4c0ff', refl=False); luz((3.4, -2.6, 4.2), (.2, .2, 1.0), 900, .5, '#ffb877', 'SPOT', 80, refl=False); lt = luz((-1.6, -2.6, 2.3), (-.55, .6, 1.25), 330, .5, '#dfe5ff', 'SPOT', 40, refl=False); luz((-1.9, 1.6, 2.6), (-.5, .7, 1.2), 60, .5, '#8ea2ff'); luz((.9, 2.9, 2.4), (-.4, 2.6, .8), 38, 1.2, '#7f93ff')
    trae('planter_box_01', None, (-1.98, -.42, 0), alto=.45); trae('street_lamp_01', None, (2.75, -2.1, 0), alto=4.4); trae('potted_plant_04', None, (2.05, -.42, 0), alto=.85)
    T = Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', manos=('abierta', 'suelta'), loc=(-.55, .62, .06))
    # buscador
    B = vacio(None, (-.30, -3.0, 1.62)); placa(1.12, .23, .06, M('#ffffff', .22, coat=.6, emit=.22), .112, .016, padre=B); q = placa(.30, .165, .035, M('#9422f5', .25, coat=.6, emit=.35), .08, .012, padre=B, loc=(.385, -.040, 0)); lupa(B, (.385, -.066, 0), .8); tx = letra('', .078, M('#1c1330', .5), .004, .0006, al='LEFT', peso='SemiBold', padre=B, loc=(-.49, -.0318, -.004)); cu = caja(.007, .004, .10, M('#9422f5', .4, emit=1), 0, padre=B, loc=(0, -.038, 0)); K = cursor(B, (.42, -.12, -.03), .55)
    C = vacio(B, (0, -.01, -.395)); placa(1.12, .44, .05, M('#ffffff', .25, coat=.5, emit=.18), .06, .014, padre=C); letra('0 resultados', .076, M('#7d0ee0', .5), .002, .0004, peso='SemiBold', padre=C, loc=(0, -.0266, .128)); letra('Don Toño no aparece\nen internet', .084, M('#1c1330', .5), .004, .0006, padre=C, loc=(0, -.0268, -.050), linea=1.02)
    F = 'barbería Don Toño'; c = Camara(50, 3.2)
    def f(t):
        n = int(cl((t - .16) / 1.25) * len(F) + .001); tx.data.body = F[:n]; bpy.context.view_layer.update(); cu.location.x = -.485 + (tx.dimensions.x if n else 0) + .012; cu.hide_render = (t * 2.2) % 1 > .6 and t > 1.4
        k = sm(P(t, 1.25, 1.72)); pr = sm(P(t, 1.72, 1.80)) - sm(P(t, 1.84, 1.98)); K.location = L3((.62, -.16, -.42), (.385, -.12, .02), k); K.location.y += .035 * pr; q.scale = (1 - .08 * pr,) * 3
        a = out(P(t, 1.98, 2.34)); C.location = (0, .03 - .04 * a, -.395 + .20 * (1 - a)); C.scale = (1, 1, max(.001, a)); ve(C, a > .01); s_ = io(P(t, 2.82, 3.8)); B.location = (-.30, -3.0, 1.62 + 1.9 * inn(P(t, 2.66, 3.12))); B.rotation_euler = (rad(2 * sin(t * 1.4)), 0, rad(3 * sin(t * .9 + .5))); ve(K, t > 1.2)
        w = sin((t - 2.2) * 9.2) * sm(P(t, 2.2, 2.6)); T.brazo('d', (-.36 + .035 * w, -.16, .98 + .01 * w), (.7, .2, -1), dedos=(-.12 + .34 * w, -.05, 1), palma=(0, -1, 0)); T.brazo('i', (.27, -.10, .47)); T.cara('seria' if t < 3.0 else 'triste', -.8, 1 if 3.38 < t < 3.50 or .9 < t < 1.0 else 0); T.cabeza(4 * sin(t * 1.1), 2, 5 * sin(t * 1.6)); T.torso(0, 1.5 * w)
        p0 = (-.30 + .10 * (1 - out(P(t, 0, 2.2))), -6.35 + .55 * out(P(t, 0, 2.6)), 1.38); c(L3(p0, (-.70, -2.85, 1.40), s_), L3((-.30, -3, 1.36), (-.55, .5, 1.02), s_), 43, foco=L3((-.3, -3, 1.4), (-.55, .55, 1.2), s_))
    return f
