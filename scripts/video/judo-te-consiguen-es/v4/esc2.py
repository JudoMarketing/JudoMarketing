# 2 · boca a boca -> dominó -> tu web y las reseñas (3.86 a 8.61)
from mesa import *; from dia import warp
W2 = warp((3.86, 4.16), (5.0, 5.3), (6.64, 6.5), (8.61, 9.15))
EXPO = .35
H_, W_, D_, SEP = 1.62, .86, .24, .70
def arma():
    cafe(); hdr('studio_small_09', .75, 40); luz((-8, -7, 9), (0, 2, .8), 4.2, 1.4, '#ffe6bf', 'SUN', refl=False); luz((7, -3, 7), (0, 3, .8), 900, 3, '#eaf0ff', refl=False); luz((0, 14, 11), (0, 22, 7), 2600, 5, '#fff0d8', refl=False)
    A = Muneco('canela', 'rizado', '#1c1210', '#1fa38f', tipo='redondo', loc=(-.40, -2.15, 0), giro=62, manos=('abierta', 'suelta')); B = Muneco('durazno', 'melena', '#6b3218', '#e8436f', mujer=1, tipo='polo', aretes='#e8bd5a', loc=(.36, -2.15, 0), giro=-8)
    N = 10; T = []; mar, neg, oro = M('#f7f0df', .22, coat=.7), M('#17131f', .3, coat=.4), M('#d9ab52', .2, 1); pip = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}; R = random.Random(8)
    cam = lambda i: (.55 * sin(i * .42), -2.15 + i * SEP) # camino de las fichas
    for i in range(N):
        x, y = cam(i); g = vacio(None, (x, y, 0), (0, 0, -math.degrees(math.atan2(cam(i + .5)[0] - cam(i - .5)[0], SEP)))); q = vacio(g); placa(W_, H_, D_, mar, .12, .035, padre=q, loc=(0, -D_ / 2, H_ / 2)) ; T.append((g, q))
        for s in (-1, 1): # por delante y por detrás
            yy = -D_ - .002 if s < 0 else .002; caja(W_ * .74, .012, .022, neg, .004, padre=q, loc=(0, yy, H_ / 2)); cil(.032, .032, .02, oro, .006, padre=q, loc=(0, yy, H_ / 2), rot=(90, 0, 0))
            for zc, v in ((H_ * .745, R.randint(1, 6)), (H_ * .255, R.randint(1, 6))): [bola(.064, neg, 16, padre=q, loc=(a * .21, yy, zc + b * .20), esc=(1, .22, 1)) for a, b in pip[v]]
    ang = lambda th1: 0
    def previo(th2): # ángulo de la ficha que se recuesta de la siguiente
        lo, hi = 0., 1.5; bx, bz, n = SEP - D_ * cos(th2), D_ * sin(th2), (cos(th2), -sin(th2))
        for _ in range(26):
            m = (lo + hi) / 2; c = (H_ * sin(m) - bx) * n[0] + (H_ * cos(m) - bz) * n[1]
            if c < 0: lo = m
            else: hi = m
        return lo
    lim = previo(0); FIN = (N - 1) * SEP - 2.15; T0, PASO = 5.60, .092
    # teléfono al final
    px, py = cam(N + .35); base = vacio(None, (px, py + .95, 0)); cil(.95, 1.0, .16, M('#241b38', .25, .3, coat=.6), .03, padre=base, loc=(0, .1, .08)); el = M('#a03cff', .3, emit=0, unico=True); aro(.86, .030, el, padre=base, loc=(0, .1, .165)); Te = Telefono(base, (0, 0, 1.70), (-5, 0, 0), 1.5); ap = M('#050507', .06, coat=1); en = foto('web-tono.png', 1.0); Te.pantalla(ap); lz = luz((px, py - 1.0, 2.0), (px, py - 3, 1), 0, 1.4, '#b79bff', refl=False)
    RE = [('Excelente', -.62, 3.02, 6.55, '#9422f5', 'M'), ('Me encantó', .66, 2.62, 6.86, '#ff5b3d', 'L'), ('Volveré', -.70, 2.20, 7.22, '#0f9d8a', 'J'), ('10 de 10', .70, 1.84, 7.56, '#e8436f', 'A'), ('Recomendado', -.64, 1.42, 7.92, '#2b6de8', 'C'), ('De primera', .66, 1.04, 8.24, '#d98a00', 'R'), ('El mejor', -.10, 3.50, 8.52, '#9422f5', 'V')]
    RS = [(resena(tx, None, (px + x * 1.02, py + .55 - .05 * i, z * 1.0), 1.12, .50, av=av, ini=ini), t0, i) for i, (tx, x, z, t0, av, ini) in enumerate(RE)]; cam_ = Camara(50, 2.6)
    # con la web salen filas para todos lados
    FM = []; hh, ww, dd, se = .52, .28, .085, .27
    for r, (ang_, col) in enumerate(((198, '#9422f5'), (222, '#ff7a45'), (250, '#12a594'), (290, '#ffb020'), (318, '#e8436f'), (342, '#2b6de8'))):
        m_ = M(col, .28, coat=.6)
        for j in range(9): a_ = rad(ang_ + 1.3 * j * (1 if ang_ > 270 else -1)); d_ = 1.18 + j * se; g = vacio(None, (px + d_ * cos(a_), py + 1.05 + d_ * sin(a_), 0), (0, 0, math.degrees(a_) - 90)); q = vacio(g); placa(ww, hh, dd, m_ if j % 2 else mar, .045, .014, padre=q, loc=(0, -dd / 2, hh / 2)); [bola(.026, neg if not j % 2 else mar, 12, padre=q, loc=(0, -dd - .001, z_), esc=(1, .22, 1)) for z_ in (.15, .37)]; FM.append((g, q, 6.62 + .05 * (r % 3) + j * .105))
    def f(t):
        t = W2(t)
        for g, q, t0 in FM: e = back(P(t, 5.9, 6.25)); ve(g, e > .01); g.scale = (max(.001, e),) * 3; q.rotation_euler.x = -rad(74) * P(t, t0, t0 + .22) ** 1.7
        # susurro
        k = sm(P(t, 4.10, 4.42)); mo = P(t, 5.18, 5.50); g1 = 1 - inn(P(t, 5.22, 5.40)); ap2 = back(P(t, 5.38, 5.60))
        for m, sg in ((A, 1), (B, -1)): m.r.scale = (max(.001, g1),) * 3; ve(m.r, g1 > .02); m.t.scale = (1, 1, 1)
        if g1 > .02:
            A.boca('o' if int(t * 9) % 2 else 'seria'); B.boca('abierta' if t > 4.85 else 'sonrie'); A.r.rotation_euler.z = rad(62 + 200 * inn(mo)); B.r.rotation_euler.z = rad(-8 - 200 * inn(mo)); A.r.location.x = -.52 + .10 * k; A.torso(8 * k, 0, 0); B.torso(0, -5 * k, 0); A.cabeza(8, 0, 6 * k); B.cabeza(10 * k, 0, -7 * k + 1.5 * sin(t * 6)); A.brazo('d', L3((-.27, -.06, .48), (-.14, -.40, 1.02), k), (.9, -.2, -1), dedos=(.05, -.25, 1), palma=(1, -.1, 0)); A.brazo('i', (.28, -.08, .47)); B.brazo('d', L3((-.26, -.05, .47), (-.08, -.23, .74), sm(P(t, 4.7, 4.95)))); B.brazo('i', (.26, -.06, .47)); A.cara(None, .6, 1 if 4.62 < t < 4.72 else 0); B.cara(None, 1. * sm(P(t, 4.75, 4.95)), 1 if 4.9 < t < 4.98 else 0)
        # fichas
        n = (t - T0) / PASO; th = [0.] * N; lead = min(N - 1, int(max(0, n)))
        if n > 0:
            th[lead] = lim * min(1, (n - lead)) ** 1.6 if n < N else previo(0) + (rad(66) - lim) * sm(cl((n - N) / 2.5)) ** 1.0
            if lead == N - 1 and n >= N - 1: th[lead] = lim * min(1, n - lead) ** 1.6 if n < N else lerp(lim, rad(71), cl((n - N) / 1.8) ** 1.5)
            for i in range(lead - 1, -1, -1): th[i] = previo(th[i + 1])
        for i, (g, q) in enumerate(T):
            q.rotation_euler.x = -th[i]; e = 1. if i > 1 else ap2; g.scale = (max(.001, e),) * 3; ve(g, e > .01)
        on = P(t, 6.50, 6.62); Te.pantalla(en if on > 0 else ap); fuerza(el, 2.2 * on); lz.data.energy = 260 * on; kk = 1 + .05 * sin(pi * P(t, 6.5, 6.75)); base.scale = (kk, kk, kk)
        for g, t0, i in RS: k_ = P(t, t0, t0 + .42); e = elas(k_); ve(g, k_ > .01); hi = 1 + .05 * sin((t - t0) * 5) * (1 - P(t, t0, t0 + 1.2)); g.scale = (max(.001, e), max(.001, e * (1.6 - .6 * k_)), max(.001, e * hi)); g.rotation_euler = (0, rad((-4, 5, -3, 4, 3, -5, 2)[i] + 1.5 * sin(t * 2 + i)), rad(-3 * sin(t + i))); g.location.z = RE[i][2] + .035 * sin(t * 1.8 + i * 1.3)
        w = io(P(t, 5.2, 6.75)); w2 = sm(P(t, 6.6, 9.3)); c0, m0 = (.10 - .10 * P(t, 4.1, 5.2), -6.35 + .35 * P(t, 4.1, 5.2), 1.42), (-.02, -2.15, .80); c1, m1 = (px - .30 + .40 * w2, py - 6.35 - .25 * w2, 2.75), (px, py, 1.72); mid = (1.9 * sin(pi * w), 0, 1.5 * sin(pi * w)); c = V(L3(c0, c1, w)) + V(mid); cam_(tuple(c), L3(m0, m1, io(P(t, 5.15, 6.65))), 50, foco=L3((0, -2.3, 1), (px, py - .3, 1.9), io(P(t, 5.2, 6.6))))
    return f
