# 7 · te cobran mucho -> Judito Ads: 5 dólares al día despiertan el negocio (40.39 a 48.11)
from dia import *; from engrane import *
EXPO = .60
W7 = warp((40.39, 23.0), (42.25, 24.2), (43.40, 26.02), (45.70, 28.60), (46.15, 29.1), (46.78, 29.62), (48.11, 31.18))
DIAS = [(24.86, 'Día 1', '+$5'), (25.44, 'Día 2', '+$5'), (26.00, 'Día 3', '+$5')] + [(27.18 + 1.30 * (i / 21) ** .85, f'Día {d}', '+$5' if d < 30 else '+$10') for i, d in enumerate([4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 20, 21, 22, 24, 25, 26, 28, 29, 30])]
def moneda(p, s=1.):
    g = vacio(p, esc=s); o = M('#ffc23a', .25, .55, coat=.6, emit=.28); cil(.15, .15, .035, o, .008, padre=g, rot=(90, 0, 0)); aro(.135, .009, o, padre=g, loc=(0, -.018, 0), rot=(90, 0, 0)); aro(.135, .009, o, padre=g, loc=(0, .018, 0), rot=(90, 0, 0)); [letra('$', .19, M('#c98a1c', .25, 1), .012, .002, padre=g, loc=(0, y, 0), rot=(0, 0, r)) for y, r in ((-.018, 0), (.018, 180))]; return g
def arma():
    b = Barberia(dentro=False); calle(pbr('concrete_pavement', 2.2, brillo=1.25)); vecinos(); sol(1.15); fr = luz((-1.8, -5.4, 3.2), (-.2, -1.0, 1.0), 120, 1.2, '#fff6ea', refl=False); [borra(o) for o in [b.poste[0]]]
    # mecanismo detrás de la vitrina
    I = vacio(None); caja(4.4, .08, 3.2, pbr('metal_plate', 1.1, '#3d5560', brillo=1.4, metal=.6), 0, padre=I, loc=(0, 1.25, 1.6)); lat, cob, ace = M('#e0a63c', .34, .75, coat=.3), M('#c9602c', .36, .7, coat=.3), M('#aebacb', .32, .75, coat=.3); p = .13; ej = (-.52, 1.28); R0 = lambda n: n * p / 2 / pi; RU = [(28, None, 0, lat, cob), (16, 0, 152, cob, lat), (20, 0, 14, ace, cob), (16, 2, 262, lat, ace), (16, 0, 214, ace, lat), (16, 0, 72, cob, ace)]; G = []; pos = []
    for n, pa, d, m, m2 in RU: q = ej if pa is None else (pos[pa][0] + (R0(RU[pa][0]) + R0(n)) * cos(rad(d)), pos[pa][1] + (R0(RU[pa][0]) + R0(n)) * sin(rad(d))); pos.append(q); G.append(rueda(n, p, m, m2, padre=I, loc=(q[0], .86, q[1]))[0]); cil(.045, .045, .5, ace, .004, padre=I, loc=(q[0], 1.05, q[1]), rot=(90, 0, 0))
    [tubo(curva(P_, 14), [.030] * 15, cob, padre=I) for P_ in ([(-2, 1.1, 1.0), (-1.2, 1.1, 1.05), (-1.0, 1.1, 2.4)], [(1, 1.1, 1.75), (.45, 1.1, 1.85), (.3, 1.1, 2.4)])]
    LI = [luz((x, .45, z), (x, 1.2, 1.3), 0, .25, c, 'POINT', refl=False) for x, z, c in ((-1.2, 2.0, '#ffb45a'), (.35, 1.9, '#ffd08a'), (-.4, .7, '#ff9a4a'))]; at = luz((-.5, 1.16, 1.3), (-.5, 0, 1.3), 0, 1.6, '#ffd9a0', padre=None, refl=False)
    de = luz((-.5, .22, 1.9), (-.5, .9, 1.25), 0, 1.3, '#ffcf8e', refl=False)
    BU = [] # bombillos alrededor de la vitrina y del letrero
    for i, (x, z, y) in enumerate([(-1.66, .66 + .17 * k, -.02) for k in range(8)] + [(.68, .66 + .17 * k, -.02) for k in range(8)] + [(-1.74 + .188 * k, 2.86, -.10) for k in range(19)]): m = M('#ffd27a', .25, emit=0, unico=True); bola(.040, m, 16, loc=(x, y - .02, z)); torno([(.030, 0), (.034, .012), (.026, .02)], ace, 16, loc=(x, y + .01, z), rot=(90, 0, 0)); BU.append(m)
    # entrada de monedas
    E_ = vacio(None, (.82, -.40, 1.50)); torno([(.055, -.02), (.060, .02), (.205, .16), (.215, .165), (.21, .175), (.195, .165), (.045, .02), (.040, -.02)], lat, padre=E_); vi = vidrio('#e9f2ff', .16); tubo([(0, 0, -.02), (0, 0, -.55)], [.062] * 2, vi, padre=E_); tubo(curva([(0, 0, -.55), (0, .02, -.70), (0, .12, -.78), (0, .45, -.80)], 10), [.062] * 11, lat, padre=E_); [aro(.066, .012, lat, padre=E_, loc=(0, 0, z), seg=28) for z in (-.03, -.28, -.54)]
    CO = [moneda(None) for _ in range(5)]; dia = vacio(None, (.50, -.95, 2.02)); placa(.78, .40, .06, M('#ffffff', .22, coat=.5, emit=.25), .12, .018, padre=dia); d1 = letra('', .125, M('#6b5a8a', .5), .003, .0004, peso='SemiBold', padre=dia, loc=(0, -.032, .085)); d2 = letra('', .20, M('#12925c', .4), .003, .0008, padre=dia, loc=(0, -.032, -.062))
    J = vacio(None, (-.14, -.70, 3.13)); placa(1.62, .42, .08, M('#7d0ee0', .30, coat=.5), .21, .025, padre=J); letra('Judito Ads', .275, M('#ffffff', .3, emit=.8), .02, .002, padre=J, loc=(0, -.048, .005)); K = vacio(None, (-.14, -.78, 2.76)); placa(1.40, .29, .06, M('#ffffff', .22, coat=.6, emit=.3), .13, .018, padre=K); letra('14 días gratis', .185, M('#6a06c0', .5), .003, .0008, padre=K, loc=(0, -.032, .002)); K2 = vacio(None, (-.09, -.80, 2.42)); placa(1.66, .34, .04, M('#17102a', .4, coat=.3), .075, .012, padre=K2); letra('Después, $40 USD al mes,\nmás lo que pagas a Meta', .108, M('#ffffff', .4, emit=.5), .002, .0002, peso='SemiBold', padre=K2, loc=(0, -.022, 0))
    T = Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', manos=('abierta', 'abierta'), loc=(-.88, -1.15, 0), giro=14)
    Q = vacio(None, (-.28, -2.45, 2.14)); placa(1.52, 1.02, .08, M('#ffffff', .2, coat=.7, emit=.30), .14, .025, padre=Q); letra('Llegué a ti por', .125, M('#4b3a6b', .5), .003, .0005, peso='SemiBold', padre=Q, loc=(0, -.042, .335)); letra('menos de', .135, M('#1c1330', .5), .003, .0006, padre=Q, loc=(0, -.042, .165)); n10 = letra('$0.10 USD', .300, M('#4a0596', .45), .010, .002, padre=Q, loc=(0, -.050, -.070)); letra('por persona que ve el anuncio', .090, M('#4b3a6b', .5), .002, .0003, peso='SemiBold', padre=Q, loc=(0, -.042, -.335))
    # el que cobra mucho: traje, se lleva el fajo y el local sigue vacío
    Z = Muneco('durazno', 'melena', '#8a8078', '#2a2f45', tipo='traje', pant='#2a2f45', zap='#15131a', manos=('agarra', 'suelta'), loc=(.62, -1.35, 0), giro=-40); Z.pon_mano('d', 'agarra'); FA = vacio(None); ver = [M(c_, .7) for c_ in ('#4f9e6b', '#6db584')]; [placa(.30, .15, .012, ver[i % 2], .008, .002, padre=FA, loc=(.004 * ((i * 7) % 3), 0, -.05 + i * .013), rot=(90, 0, (i * 5) % 7 - 3)) for i in range(9)]; caja(.05, .158, .125, M('#f3e6c8', .7), .004, padre=FA, loc=(0, 0, .002)); letra('$', .10, M('#f3f7ee', .6), .002, .0004, padre=FA, loc=(.09, 0, .064), rot=(-90, 0, 0))
    IN = vacio(None, (-.02, -.55, 1.62)); placa(.98, .27, .04, M('#fff3dc', .6), .03, .008, padre=IN); letra('Sin clientes', .135, M('#8a2036', .5), .003, .0006, padre=IN, loc=(0, -.023, 0)); c = Camara(50, 4.0)
    def nivel(t): return sum((.13 if i < 3 else .61 / 22) * sm(P(t, a + .05, a + .30)) for i, (a, _, _) in enumerate(DIAS))
    # giro acumulado
    G_ = [0.]; 
    for i in range(1, 24 * 12 + 1): G_.append(G_[-1] + (7.5 * nivel(24 + i / 24) ** 1.35) / 24)
    def giro(t): x = cl((t - 24) * 24, 0, len(G_) - 1.001); i = int(x); return lerp(G_[i], G_[i + 1], x - i)
    def f(t):
        T0 = t; t = W7(t)
        n = nivel(t); a = giro(t); A_ = [a]
        for i, (N_, pa, d, _, _) in enumerate(RU): A_ += [fase(N_, RU[pa][0], A_[pa], rad(d))] if pa is not None else []
        for g, x in zip(G, A_): g.rotation_euler = (0, -x, 0)
        late = 1 + .10 * sin(t * 20) * n; [setattr(l.data, 'energy', 150 * n ** 1.3 * late) for l in LI]; de.data.energy = 14 + 620 * n ** 1.4; at.data.energy = 520 * n ** 1.3; b.luces(min(1, n * 1.3)); b.rell.data.energy = 60 * n
        for i, m in enumerate(BU): on = cl(n * 1.35 * len(BU) - ((i * 13) % len(BU))) ; fuerza(m, on * (9 + 15 * n) * (.72 + .28 * sin(t * 11 + i * 1.3)))
        act = [(j, d) for j, d in enumerate(DIAS) if d[0] - .34 <= t < d[0] + .22][-5:]; [ve(g, False) for g in CO]
        for j, (t0, _, _) in act: g = CO[j % 5]; ve(g); k = P(t, t0 - .34, t0); z = 1.72 + 2.6 * (1 - k ** 1.7); q = P(t, t0, t0 + .22); z -= .62 * q * q + .1 * q; g.location = (.82 + .03 * sin(j * 2.4) * (1 - k), -.40, z); s_ = 1.35 - .98 * sm(P(t, t0 - .06, t0 + .03)); g.scale = (s_,) * 3; g.rotation_euler = (rad(20 * sin(j)), rad(12 * sin(j * 3)), rad(j * 70 + 600 * k))
        ul = [d for d in DIAS if t >= d[0]]
        if ul: t0, x, y = ul[-1]; d1.data.body = x; d2.data.body = y; e = back(P(t, DIAS[0][0], DIAS[0][0] + .2)) * (1 + .12 * (1 - P(t, t0, t0 + .16))) * (1 - inn(P(t, 28.62, 28.8)))
        else: e = 0
        ve(dia, e > .01); dia.scale = (max(.001, e),) * 3; ti = P(t, ul[-1][0], ul[-1][0] + .16) if ul else 1; E_.scale = (1 + .06 * (1 - ti), 1 + .06 * (1 - ti), 1 - .05 * (1 - ti))
        fu = 1 - inn(P(t, 28.56, 28.78)); e = elas(P(t, 24.28, 24.66)) * fu; ve(J, e > .01); J.scale = (max(.001, e),) * 3; J.rotation_euler = (0, rad(1.5 * sin(t * 1.8)), rad(5 * sin(t * 1.2))); e = elas(P(t, 26.02, 26.38)) * fu; ve(K, e > .01); K.scale = (max(.001, e),) * 3; e = back(P(t, 26.42, 26.62)) * fu; ve(K2, e > .01); K2.scale = (max(.001, e),) * 3
        e = back(P(t, 28.70, 28.98), 1.2); ve(Q, e > .01); Q.scale = (max(.001, .94 * e),) * 3; Q.rotation_euler = (rad(1.2 * sin(t * 1.6)), 0, rad(5 * sin(t * 1.25 - .4) + 40 * (1 - out(P(t, 28.70, 29.1))))); n10.scale = (1 + .10 * sin(pi * P(t, 29.60, 29.88)),) * 3
        ju = sm(cl(n * 1.6)); h = abs(sin(t * (5 + 3 * n))) * .10 * ju; T.de_pie(); T.t.location.z = .42 + h; T.pierna('d', (-.092, 0, .07 + h * .9)); T.pierna('i', (.092, 0, .07 + h * .9)); up = sm(P(t, 25.4, 25.9)); s_ = .05 * sin(t * 9); T.brazo('d', L3((-.27, -.06, .48), (-.40, -.12, 1.08 + s_), up), (.7, .2, -1), dedos=(-.2, 0, 1) if up > .5 else None, palma=(0, -1, 0)); T.brazo('i', L3((.27, -.06, .48), (.40, -.12, 1.08 - s_), up), (.7, .2, -1), dedos=(.2, 0, 1) if up > .5 else None, palma=(0, -1, 0)); T.cara('o' if t < 25.0 else 'abierta', .4 + .6 * up, 1 if 25.7 < t < 25.78 or 27.0 < t < 27.08 else 0); T.cabeza(12 * (1 - up) + 5 * sin(t * 4), -4, 4 * sin(t * 5))
        # problema: entrega el fajo, el otro se va, él queda viendo el piso
        if T0 < 43.0:
            en = sm(P(T0, 40.62, 41.05)); sale = P(T0, 41.35, 42.45); tr = sm(P(T0, 41.3, 41.7)) * (1 - sm(P(T0, 42.35, 42.6))); T.brazo('i', L3(L3((.20, -.32, .62), (.34, -.36, .74), en), (.27, -.06, .48), sm(P(T0, 41.15, 41.45))), (.7, .2, -1), dedos=(.7, -.6, .1) if T0 < 41.3 else None, palma=(0, -.3, 1)); T.cabeza(lerp(38, 0, tr), 2 + 12 * tr, 5 * tr); T.cara('seria' if T0 < 41.3 else 'triste' if T0 < 42.45 else 'o', -.8 * tr, .3 * tr)
        ve(Z.r, T0 < 42.6); ve(FA, T0 < 42.6); e = back(P(T0, 41.45, 41.68)) * (1 - inn(P(T0, 42.22, 42.40))); ve(IN, e > .01); IN.scale = (max(.001, e),) * 3; IN.rotation_euler = (0, rad(-4 + 3 * sin(T0 * 5) * (1 - P(T0, 41.45, 42.1))), 0)
        if T0 < 42.6:
            Z.r.location = (.52 + 1.75 * sale, -1.30, 0); Z.r.rotation_euler.z = rad(lerp(-52, 82, sm(P(T0, 41.2, 41.5))))
            if sale > 0: Z.camina(1.75 * sale / .55, .9)
            else: Z.de_pie(); Z.respira(T0)
            to = sm(P(T0, 40.6, 41.0)); Z.brazo('d', L3(L3((-.27, -.06, .50), (-.10, -.40, .76), to), (-.14, -.32, .86), sm(P(T0, 41.15, 41.4))), (.7, .2, -1), dedos=(.1, -1, .2), palma=(0, -.2, 1)); Z.cara('sonrie', .7, 1 if 41.0 < T0 < 41.08 else 0); Z.cabeza(0, -4, 0)
            bpy.context.view_layer.update(); a_ = T.r.matrix_basis @ V(T.muneca) + V((.05, -.06, .06)); b_ = Z.r.matrix_basis @ V(Z.muneca) + V((0, -.05, .07)); FA.location = a_.lerp(b_, sm(P(T0, 40.98, 41.18))); FA.rotation_euler = (rad(48), 0, rad(8))
        u = P(t, 24.05, 28.6); z = io(P(t, 28.45, 29.1)); v = P(t, 28.9, 31.2); bpy.context.scene.view_settings.exposure = .88 + .25 * n ** 2; c(L3((.30 - .45 * u, -7.05 + .55 * u, 1.72), (-.28, -6.55 + .35 * v, 1.72), z), (lerp(-.12, -.28, z), -.4, L3((1.62,), (1.50,), z)[0]), 50, foco=L3((-.3, .4, 1.5), (-.28, -2.45, 1.8), z), giro=.5 * sin(t * 34) * max(0, n - .55) * (t < 28.7))
    return f
