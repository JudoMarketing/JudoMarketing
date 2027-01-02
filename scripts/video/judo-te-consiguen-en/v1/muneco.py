"""Los muñequitos: cabeza grande y redonda, ojos de botón, y todo lo demás hecho como figura de colección (pelo esculpido, tela, costuras, manos con dedos). Miden 1.6; miran hacia -Y."""
from base import *
PIEL = {'miel': '#d9976a', 'canela': '#a9683f', 'cacao': '#6e412a', 'durazno': '#efbd9a', 'trigo': '#e0a67c'}
ss = lambda a, b, x: sm(cl((x - a) / (b - a)))
CZ = 1.215 # centro de la cabeza
def forma(d): # dirección -> piel de la cabeza
    x, y, z = d; j = max(0, -z); q = V((.315 * x * (1 + .05 * math.exp(-((z + .28) / .3) ** 2)) * (1 - .10 * j ** 3), .285 * y, .300 * z * (1 if z > 0 else .97)))
    if y < 0: q.y *= 1 - .04 * abs(z)
    return q
def esfera(fn, m, seg=72, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg * 3 // 4, radius=1)
    for v in bm.verts: v.co = fn(v.co.normalized())
    return de_bm(bm, m, ang=180, **k)
def mano(m, pose='suelta', s=1.): # muñeca en 0, dedos hacia -Z, palma hacia -Y, pulgar hacia +X
    a, b, ab = {'abierta': (4, 6, 17), 'suelta': (24, 30, 6), 'agarra': (60, 72, 3), 'senala': (80, 88, 2), 'taza': (20, 24, 2), 'pinza': (48, 50, 1)}[pose]; p = [bola(.050, m, 20, loc=(0, 0, -.052), esc=(1, .66, 1.05)), bola(.034, m, 16, loc=(0, 0, -.008), esc=(1, .9, 1.2))]
    for i, (x, l) in enumerate(((.034, .062), (.0115, .070), (-.0115, .067), (-.033, .054))):
        A, B = (2, 3) if pose == 'senala' and i == 0 else (a, b); q = V((x, 0, -.084)); d1 = V((sin(rad(ab * (1.5 - i))) * .7, -sin(rad(A)), -cos(rad(A)))).normalized(); q2 = q + d1 * l * .52; d2 = V((d1.x, -sin(rad(A + B)), -cos(rad(A + B)))).normalized(); q3 = q2 + d2 * l * .5
        for u, w, r in ((q, q2, .0172), (q2, q3, .0162)): p += [bola(r, m, 12, loc=u.lerp(w, k / 3)) for k in range(4)]
    t0 = V((.034, -.006, -.034)); ab_ = pose in ('abierta',); t1 = V((.074, -.012, -.056)) if ab_ else V((.062, -.030, -.066)); t2 = t1 + (V((.020, -.004, -.024)) if ab_ else V((-.006, -.022, -.024)) if pose in ('agarra', 'pinza') else V((.002, -.016, -.028)))
    for u, w in ((t0, t1), (t1, t2)): p += [bola(.0185, m, 12, loc=u.lerp(w, k / 3)) for k in range(4)]
    return funde(p, m, .0062, 3, esc=s)
def alejado(o, cond): # borra caras de una pieza
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if cond(f.calc_center_median())], context='FACES'); bm.to_mesh(o.data); bm.free(); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .009; q.offset = 1; return o
class Muneco:
    def __init__(s, piel='miel', pelo='corto', cpelo='#2a1a16', ropa='#9422f5', pant='#2a2f4a', zap='#efeaf8', mujer=0, bigote=0, barba=0, tipo='polo', camisa='#f7f3ee', delantal=None, lentes=0, tapaboca=0, aretes=None, padre=None, loc=(0, 0, 0), giro=0, esc=1., manos=('suelta', 'suelta'), falda=0):
        s.mj = mujer; mp = M(PIEL[piel], .42, coat=.12, bump=('piel', 160, .05)); tela = lambda c, f=.16: M(c, .85, sheen=.35, bump=('piel', 420, f)); mr = tela(ropa); mc = tela(camisa, .10); mpa = M(pant, .85, sheen=.25, bump=('tela', 120, .18)); mh = M(cpelo, .38, coat=.15, bump=('pelo', 42, .5)); ne = M('#140c10', .10, coat=1); hilo = M('#ffffff', .8); s.mh, s.mp = mh, mp
        s.r = vacio(padre, loc, (0, 0, giro), esc); s.t = t = vacio(s.r, (0, 0, .42)); s.an = .185 if mujer else .205
        A = [(-.058, .176, .150, 0), (0, .176, .150, 0), (.12, .172 if not mujer else .150, .146 if not mujer else .128, -.002), (.26, .178 if not mujer else .160, .142 if not mujer else .130, 0), (.38, .166 if not mujer else .150, .122, .004), (.455, .118, .096, .008), (.49, .078, .072, .010)]
        s.A = A; loft(A, mr, padre=t); loft([(-.115, .100, .098, 0), (-.05, .158, .134, 0), (.0, .166, .140, 0), (.03, .160, .136, 0)], mpa, padre=t); aro(.170, .0085, mr, padre=t, loc=(0, 0, -.052), esc=(1, .855, 1.3))
        cil(.066, .070, .12, mp, padre=t, loc=(0, .010, .50))
        front = lambda x, z, e=.002: V((x, s._f(x, z) - e, z))
        if tipo in ('polo', 'camisa'):
            for x in (-1, 1): # cuello de camisa
                o = extruye([(0, 0), (x * .088, .012), (x * .098, -.040), (x * .040, -.076)][::x], .012, mr if tipo == 'polo' else mc, .004, padre=t, loc=(x * .004, -.094, .472), rot=(-30, x * -6, x * -24))
            aro(.080, .017, mr if tipo == 'polo' else mc, padre=t, loc=(0, .010, .478), rot=(-7, 0, 0), esc=(1.04, 1, 1.3)); L = [(x_, z) for z in (.40, .32, .24, .16, .08) for x_ in (0,)]
            tubo([front(0, z, .003) for z in [.43 - .035 * i for i in range(14)]], [.0035] * 14, mr, padre=t); [cil(.0085, .0085, .006, M('#f6f0e2', .3, coat=.4), .002, padre=t, loc=front(0.0, z, .006), rot=(90, 0, 0)) for _, z in (L if tipo == 'camisa' else L[:2])]
        elif tipo == 'redondo': aro(.082, .013, mr, padre=t, loc=(0, .006, .474), rot=(-8, 0, 0), esc=(1.05, 1, 1.2))
        elif tipo == 'scrub':
            aro(.084, .010, mr, padre=t, loc=(0, .006, .474), rot=(-8, 0, 0), esc=(1.05, 1, 1.2)); o = extruye([(-.060, 0), (.060, 0), (0, -.115)], .012, mp, .003, padre=t, loc=(0, -.104, .462), rot=(-19, 0, 0)); [tubo([front(x * .064, .45, .010), front(x * .034, .40, .010), front(0, .335, .008)], [.009] * 3, mr, padre=t) for x in (-1, 1)]; placa(.075, .07, .010, mr, .010, .003, padre=t, loc=front(.082, .27, .004), rot=(4, 0, 22)); tubo([front(.092, .285, .014), front(.092, .325, .012)], [.0045] * 2, M('#e8467f', .3), padre=t)
        elif tipo == 'traje':
            s.A = A = [(a[0], a[1] + .008, a[2] + .008, a[3]) for a in A]; loft([(-.11, .182, .156, 0)] + A[:-1], mr, padre=t, exp=2.3); so = M('#0c0b11', .22, coat=.6); vx = lambda z: .078 * cl((z - .115) / .30) ** .8
            def tira(xa, xb, z0, z1, m_, e, n_=24, gr=.006):
                bm = bmesh.new(); F_ = [[bm.verts.new(front(lerp(xa(z), xb(z), i / 6), z, e + gr * sin(pi * i / 6))) for i in range(7)] for z in [lerp(z0, z1, j / n_) for j in range(n_ + 1)]]
                for a, b in zip(F_, F_[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(6)]
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = de_bm(bm, m_, ang=60, padre=t); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .007; q.offset = 0
            tira(lambda z: -vx(z), vx, .118, .452, mc, .003, gr=.002)
            for x in (-1, 1): sol = lambda z, x=x: x * (vx(z) + (.050 * sm(cl((z - .115) / .17)) if z < .315 else .038 * (1 - .55 * cl((z - .335) / .12)))); tira(lambda z, x=x: x * vx(z) * .96, sol, .118, .450, so, .008); cil(.010, .010, .008, so, .002, padre=t, loc=front(.0, .085 - .05 * (x + 1) / 2, .006), rot=(90, 0, 0))
            s.lazo = vacio(t, (0, -.108, .452), (-14, 0, 0)); ml = M('#c2123f', .35, sheen=.5); [loft([(-.004, .014, .012), (.030, .030, .016), (.062, .038, .018), (.070, .030, .014)], ml, padre=s.lazo, rot=(0, x * 90, 0)) for x in (-1, 1)]; bola(.018, ml, 16, padre=s.lazo, esc=(.9, .9, 1.1)); extruye([(-.022, 0), (0, .022), (.022, 0), (.014, -.020), (-.014, -.020)], .006, mc, .002, padre=t, loc=front(.105, .285, .018), rot=(0, 0, 24)); [cil(.006, .006, .006, so, .002, padre=t, loc=front(0, z, .006), rot=(90, 0, 0)) for z in (.36, .30, .24)]
        if delantal:
            md = M(delantal, .55, sheen=.15, coat=.10, bump=('piel', 90, .22)); B = [(-.27, .200, .176, 0), (-.14, .192, .168, 0)] + [(a[0], a[1] + .013, a[2] + .013, a[3]) for a in A if a[0] < .40]; alejado(loft(B, md, padre=t, tapa=False), lambda c: c.y > .05 or (c.z > .17 and abs(c.x) > .112)); cu = M('#8a5530', .45, coat=.2)
            for x in (-1, 1): tubo(curva([front(x * .095, .335, .018), front(x * .092, .42, .016), V((x * .082, -.02, .492)), V((x * .080, .085, .46))], 12), [.0115] * 13, cu, padre=t); cil(.012, .012, .008, M('#d8b36a', .25, 1), .002, padre=t, loc=front(x * .094, .335, .030), rot=(90, 0, 0))
            placa(.17, .10, .014, md, .016, .004, padre=t, loc=(0, -.172, .035), rot=(-3, 0, 0)); [tubo([(x, -.186, .06), (x * 1.06, -.190, .125)], [.008, .007], M(c, .25, me), padre=t) for x, c, me in ((-.045, '#dfe3ea', 1), (-.018, '#17171c', 0), (.030, '#c9a36a', 1))]; aro(.013, .004, M('#dfe3ea', .2, 1), padre=t, loc=(.052, -.188, .125), rot=(90, 0, 0), seg=20)
        s.c = vacio(t, (0, .004, .55)); s.h = h = vacio(s.c, (0, 0, CZ - .97)); N = [bola(.040, mp, 24, loc=(0, -.292, -.048), esc=(1.12, .95, .95))]; O = [bola(.066, mp, 24, loc=(x * .312, .010, -.030), rot=(0, 0, x * -16), esc=(.45, .85, 1.1)) for x in (-1, 1)]; s.cr = funde([esfera(forma, mp, 64)] + N + O, mp, .0115, 5, padre=h)
        bvh = BVHTree.FromPolygons([v.co for v in s.cr.data.vertices], [p.vertices for p in s.cr.data.polygons])
        def ro(x, z, e=.002): q = bvh.ray_cast(V((x, -.6, z)), V((0, 1, 0))); return V((x, (q[0].y if q[0] else -.2) - e, z))
        s.ro = ro; rub = M('#ea7f66' if piel not in ('cacao', 'canela') else '#b04a34', .6, alfa=.13)
        for x in (-1, 1): bola(.050, rub, 20, padre=h, loc=ro(x * .185, -.095, -.006), rot=(0, 0, x * 36), esc=(1, .14, .72)).visible_shadow = False
        s.ojos = []
        for x in (-1, 1): # ojo de botón, con párpado para parpadear
            c = ro(x * .112, .022, 0); g = vacio(h, c, (0, 0, x * 20)); e = bola(.040, ne, 28, padre=g, esc=(.92, .42, 1.22)); ir = bola(.030, M('#3a1d10', .12, coat=1), 24, padre=g, loc=(0, -.0062, -.004), esc=(.95, .38, 1.1)); bola(.0215, ne, 20, padre=g, loc=(0, -.0105, -.002), esc=(.95, .4, 1.1)); br = [bola(.0115, M('#ffffff', .2, emit=2.2), 14, padre=g, loc=(.012, -.0195, .019), esc=(1, .4, 1)), bola(.0055, M('#ffffff', .2, emit=1.4), 10, padre=g, loc=(-.012, -.0195, -.016), esc=(1, .4, 1))]
            cer = tubo(curva([ro(x * .112 + d, .012 + .012 * (1 - (d / .036) ** 2) * -1 + .008, .003) - c for d in (-.038, -.02, 0, .02, .038)], 10), [.0055] * 11, M('#24120e', .5), padre=h, loc=c); pes = []
            if mujer: pes = [tubo([(x * a, -.012, b), (x * (a + .022), -.022, b + .020)], [.0050, .0012], ne, padre=g) for a, b in ((.026, .030), (.034, .016))] + [tubo(curva([(x * -.030, -.012, .034), (0, -.018, .051), (x * .034, -.012, .030)], 10), [.002 + .0042 * sin(pi * i / 10) + .001 * i / 10 for i in range(11)], ne, padre=g)]
            ve(cer, False); s.ojos.append((g, cer))
        s.cejas = []
        for x in (-1, 1): cen = ro(x * .112, .118, .004); w = .0085 if mujer else .0150; s.cejas.append(tubo(curva([ro(x * a, b, .004) - cen for a, b in ((.062, .108), (.095, .124), (.130, .126), (.168, .104))], 12), [w * (.5 + .6 * sin(pi * (i + 1.5) / 14)) for i in range(13)], mh, padre=h, loc=cen))
        s.bo = {}; lb = M('#c8385a' if mujer else '#7a3a2c', .35, coat=.3); zb = -.145
        def fila(cv, w, z0): return [ro(x * w / 6, z0 + cv * (x / 6) ** 2, .001) for x in range(-6, 7)]
        rr = [.0035 + (.0065 if mujer else .0045) * cos(pi * x / 13.5) for x in range(-6, 7)]
        s.bo['sonrie'] = tubo(fila(.034, .070, zb - .018), rr, lb, padre=h); s.bo['triste'] = tubo(fila(-.026, .055, zb), rr, lb, padre=h); s.bo['seria'] = tubo(fila(.003, .05, zb), rr, lb, padre=h); ab = vacio(h)
        def parche(W_, zt, zb_, m_, e, cv=.02):
            bm = bmesh.new(); F_ = [[bm.verts.new(ro(W_ * i / 12 * (1 - .20 * (j / 9) ** 3), lerp(zt + cv * (i / 12) ** 2, zb_ + (zt + cv - zb_) * abs(i / 12) ** 2.6, j / 9), e)) for i in range(-12, 13)] for j in range(10)]
            for a, b in zip(F_, F_[1:]):
                for i in range(24): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm, m_, ang=180, padre=ab)
        parche(.078, zb, zb - .072, M('#4a0f1c', .5), .002); parche(.066, zb - .003, zb - .024, M('#fffdf8', .2, coat=.6), .0055); q = bola(.034, M('#e0607a', .35, coat=.3), 20, padre=ab, loc=ro(0, zb - .052, -.009), esc=(1.1, .5, .5)); s.bo['abierta'] = ab; ob = vacio(h); s.bo['o'] = ob; bola(.030, M('#4a0f1c', .5), 24, padre=ob, loc=ro(0, zb - .02, -.004), esc=(.8, .3, 1.)); aro(.027, .0055, lb, padre=ob, loc=ro(0, zb - .02, .004), rot=(90, 0, 0), esc=(.85, 1.08, 1), seg=28); s.boca('sonrie')
        # pelo
        def capa(mask, grueso, m_=mh, rayas=0, larga=0., amp=.0062):
            def f(d):
                q = forma(d); k = mask(d); e = lerp(-.028, grueso(d) if callable(grueso) else grueso, k)
                if rayas: a = math.atan2(d.x, d.y - .2); e += k * amp * sin(a * rayas + 3 * d.z) * (1 if d.z < .93 else 0)
                q = q + d * e
                if larga and d.z < .12 and d.y > -.4: u = (.12 - d.z) / 1.12; b = ss(-.4, -.1, d.y); q.z -= u * larga * b; q.x *= 1 + .12 * b * sin(pi * min(1, u * 1.1)); q.y += .03 * b * u
                return q
            return esfera(f, m_, 112, padre=h)
        en = lambda x, y, z, e=.0: (lambda d: forma(d) + d * e)(V((x, y, z)).normalized())
        lin = lambda d: .52 - .10 * abs(d.x) if d.y < -.15 else lerp(.48, -.42, ss(-.15, .45, d.y)); mech = lambda P_, r0, r1, n_=14: tubo(curva([en(*p) for p in P_], n_), [r0 + r1 * sin(pi * (i + 1) / (n_ + 2)) for i in range(n_ + 1)], mh, padre=h); K = lambda d: ss(-.05, .09, d.z - lin(d))
        if pelo == 'barbero': capa(K, lambda d: .010 + .050 * ss(.45, .85, d.z), rayas=30); [mech([(-.55 + j * .14, -.62, .60, .010), (-.28 + j * .16, -.74 + abs(j - 2) * .03, .74, .060), (.05 + j * .16, -.50, .92, .078), (.30 + j * .13, -.05, .96, .050)], .012, .030) for j in range(5)]
        elif pelo == 'corto': capa(K, lambda d: .018 + .034 * ss(.3, .85, d.z), rayas=26); [mech([(-.50 + j * .20, -.40, .88, .040), (-.58 + j * .22, -.70, .72, .046), (-.66 + j * .22, -.86, .52, .020)], .008, .032) for j in range(6)]
        elif pelo == 'canas': capa(lambda d: ss(-.05, .09, d.z - lin(d)) * (1 - ss(.62, .80, d.z) * (d.y < .3)), .020, rayas=30)
        elif pelo in ('rizado', 'afro'):
            capa(K, .024); R_ = random.Random(3); Gs = []; ga = pi * (3 - 5 ** .5); Nn = 300 if pelo == 'afro' else 230
            for i in range(Nn):
                z = 1 - 2 * (i + .5) / Nn; q = (1 - z * z) ** .5; d = V((q * cos(i * ga), q * sin(i * ga), z))
                if z > lin(d) + .02: Gs.append(bola(.046 + R_.random() * .020, mh, 12, loc=forma(d) + d * ((.10 if pelo == 'afro' else .040) + R_.random() * .024)))
            funde(Gs, mh, .0105, 2, padre=h)
        elif pelo in ('largo', 'melena'):
            capa(lambda d: ss(-.05, .09, d.z - (lin(d) if d.y < -.2 else lerp(lin(d), -1.3, ss(-.2, .12, d.y)))), lambda d: .034 + .018 * ss(.2, .8, d.z), rayas=40, larga=.26 if pelo == 'largo' else .06)
            for x in (-1, 1): [mech([(x * .03, -.60 + j * .12, .80, .036), (x * (.42 + j * .06), -.74 + j * .14, .52, .040), (x * .86, -.52 + j * .12, .04, .034), (x * .90, -.34 + j * .1, -.40, .034 - .010 * j)], .010, .030) for j in range(3)]
        elif pelo in ('mono', 'cola'):
            capa(K, lambda d: .020 + .014 * ss(.2, .8, d.z), rayas=36); mech([(.02, -.62, .78, .022), (-.40, -.78, .52, .030), (-.76, -.58, .20, .026), (-.94, -.20, .0, .012)], .006, .026); mech([(.02, -.62, .78, .022), (.44, -.74, .54, .028), (.80, -.52, .24, .022)], .006, .022); li = M('#ff6fa8' if pelo == 'mono' else '#f2b52e', .5, sheen=.3)
            if pelo == 'mono': esfera(lambda d: V((.125 * d.x, .118 * d.y, .110 * d.z)) * (1 + .055 * sin(8 * math.atan2(d.y, d.x) + 9 * d.z)), mh, 64, padre=h, loc=(0, .08, .385)); aro(.072, .017, li, padre=h, loc=(0, .065, .310), rot=(14, 0, 0))
            else: tubo(curva([(0, .26, .16), (0, .40, .14), (0, .47, -.04), (.02, .42, -.26), (0, .38, -.42)], 18), [.034 + .056 * sin(pi * min(1, (i + 1) / 17)) for i in range(19)], mh, padre=h); aro(.045, .015, li, padre=h, loc=(0, .30, .16), rot=(80, 0, 0))
        if bigote: [mech_ for x in (-1, 1) for mech_ in [tubo(curva([ro(x * .004, -.098, .010), ro(x * .045, -.092, .018), ro(x * .090, -.112, .014), ro(x * .128, -.098 if bigote == 1 else -.128, .006)], 14), [.006 + .0205 * sin(pi * (i + 2.2) / 17.5) for i in range(15)], mh, padre=h)]]
        if barba:
            bl = lambda d: ss(.0, .13, -(d.z + .16 + .24 * max(0, 1 - abs(d.x) * 2.1))) * ss(.32, -.02, d.y) if abs(d.x) < .70 else ss(.12, -.10, d.z - .20) * ss(.24, .0, d.y); boc = lambda d: 1 - math.exp(-((d.x / .34) ** 4 + ((d.z + .52) / .16) ** 4)); capa(lambda d: bl(d) * boc(d), .020 if barba == 1 else .034, rayas=52, amp=.0045)
        if lentes:
            ml = M('#1d2440', .2, coat=.8)
            for x in (-1, 1): aro(.075, .0082, ml, padre=h, loc=(x * .112, -.318, .018), rot=(90, 0, x * 9)); bola(.072, vidrio('#f3f7ff', .10), 28, padre=h, loc=(x * .112, -.318, .018), rot=(0, 0, x * 9), esc=(1, .03, 1)); tubo(curva([(x * .184, -.302, .03), (x * .285, -.15, .04), (x * .325, .0, .02)], 8), [.007] * 9, ml, padre=h)
            tubo(curva([(-.040, -.328, .03), (0, -.334, .040), (.040, -.328, .03)], 6), [.0075] * 7, ml, padre=h)
        if tapaboca:
            mt = M('#a8dbe8', .85, sheen=.2, bump=('tela', 40, .25)); capa(lambda d: ss(.05, -.05, d.z + .06 + .22 * d.x * d.x) * ss(-.30, -.46, d.y), lambda d: .026 + .034 * math.exp(-(d.x / .24) ** 2 - ((d.z + .16) / .22) ** 2), mt); [tubo(curva([en(x * .82, -.55, -.24, .02), en(x * .97, -.22, -.12, .016), en(x * .99, .02, .06, .02)], 8), [.0042] * 9, M('#ffffff', .7), padre=h) for x in (-1, 1)]
        if aretes: [bola(.017, M(aretes, .15, 1), 20, padre=h, loc=(x * .330, -.012, -.100)) for x in (-1, 1)]
        s.B, s.Pn = {}, {}; s.manos = {}
        for l, x in (('d', -1), ('i', 1)): # d: su mano derecha (izquierda de la pantalla)
            k = tubo([(0, 0, 0)] * 21, [.06] * 21, mr, padre=s.r, res=7); hh = vacio(s.r); s.B[l] = (k, hh, x); s.manos[l] = (hh, mp); s.pon_mano(l, manos[0 if l == 'd' else 1]); torno([(.040, -.004), (.052, -.002), (.053, .026), (.042, .032)], mc if tipo == 'traje' else mr, 28, padre=hh)
            p = tubo([(0, 0, 0)] * 17, [.08] * 17, mpa, padre=s.r, res=7); z = vacio(s.r); mz = M(zap, .35, coat=.35); loft([(-.050, .066, .100, -.026), (-.030, .073, .118, -.036), (-.004, .070, .110, -.032), (.026, .058, .078, -.010), (.050, .054, .060, .004), (.060, .050, .056, .004)], mz, padre=z, exp=2.3); loft([(-.070, .074, .124, -.034), (-.064, .078, .128, -.034), (-.048, .077, .127, -.034), (-.044, .073, .123, -.034)], M('#ffffff' if zap[1:3] < 'c0' else '#cfc8dd', .6), padre=z, exp=2.4, sub=False); [tubo(curva([(-.034, y, zz), (0, y - .012, zz + .012), (.034, y, zz)], 6), [.0055] * 7, hilo, padre=z) for y, zz in ((-.088, .018), (-.064, .031))]; s.Pn[l] = (p, z, x)
        if falda: loft([(-.24, .235, .215, 0), (-.13, .205, .18, 0), (-.02, .176, .150, 0), (.04, .168, .142, 0)], mpa, padre=t)
        s.de_pie()
    def _f(s, x, z): # frente de la ropa en (x, z)
        A = s.A; i = max(0, min(len(A) - 2, next((k for k in range(len(A) - 1) if A[k + 1][0] >= z), len(A) - 2))); u = cl((z - A[i][0]) / (A[i + 1][0] - A[i][0])); w, d, y = (lerp(A[i][k], A[i + 1][k], u) for k in (1, 2, 3)); return y - d * max(0, 1 - abs(x / w) ** 2.3) ** (1 / 2.3)
    def pon_mano(s, l, pose):
        hh, mp = s.manos[l]; [borra(o) for o in list(hh.children) if o.get('mano')]; m = mano(mp, pose, 1.12 if not s.mj else 1.0); m.parent = hh; m['mano'] = 1; m.scale.x *= -1 if l == 'i' else 1; return m
    def boca(s, q):
        for k, o in s.bo.items(): ve(o, k == q)
    def cara(s, boca=None, cej=0., cierra=0., mira=(0, 0)): # cej 1 alegre, -1 triste; cierra 0..1
        if boca: s.boca(boca)
        for x, c in zip((-1, 1), s.cejas): c.rotation_euler = (0, x * rad(-20) * max(0, -cej) * -1, 0); c.location.z = .118 + .020 * max(0, cej) + .004 * max(0, -cej)
        for g, cer in s.ojos: k = 1 - cierra; ve(g, k > .15); ve(cer, k <= .15); g.scale = (1 + .06 * cierra, 1, max(.12, k)); g.location.x += 0
    def cabeza(s, yaw=0, pitch=0, roll=0): s.c.rotation_euler = (rad(pitch), rad(roll), rad(yaw))
    def torso(s, lean=0, lado=0, giro=0, z=None, y=0, x=0): s.t.rotation_euler = (rad(lean), rad(lado), rad(giro)); s.t.location = (x, y, s.t.location.z if z is None else z)
    def _w(s, v): return Matrix.LocRotScale(s.t.location, s.t.rotation_euler, None) @ V(v)
    def brazo(s, l, meta, codo=(.3, .5, -1), dedos=None, palma=None): # muñeca en el espacio del muñeco; codo: x hacia afuera
        k, hh, x = s.B[l]; S = s._w((x * (s.an - .030), .006, .400)); A, B = .205, .195; T = V(meta); d = T - S; L = min(d.length, A + B - .002); d.normalize(); T = S + d * L; c = cl((A * A + L * L - B * B) / (2 * A * L), -1, 1); po = V((codo[0] * x, codo[1], codo[2])); po = (po - d * po.dot(d)).normalized(); E = S + d * A * c + po * A * math.sqrt(max(0, 1 - c * c)); In = s._w((x * (s.an - .110), .008, .385))
        mueve(k, curva([In, S.lerp(E, .08), S.lerp(E, .5), E.lerp(S, .14), E.lerp(T, .14), E.lerp(T, .55), T], 20), [lerp(.074 if not s.mj else .064, .050 if not s.mj else .045, i / 20) for i in range(21)])
        hh.location = T; z = -(V(dedos) if dedos else (T - E)).normalized(); p = V(palma) if palma else V((-x, 0, 0)); p = p - z * p.dot(z); p = p.normalized() if p.length > .05 else V((0, -1, 0)); y = -p; hh.rotation_euler = Matrix((y.cross(z), y, z)).transposed().to_euler(); s.muneca = T; return T
    def pierna(s, l, pie, rod=(0, -1, .1), punta=0, pitch=0): # tobillo
        k, z, x = s.Pn[l]; S = s._w((x * .082, 0, -.06)); A, B = .168, .168; T = V(pie); d = T - S; L = min(d.length, A + B - .001); d.normalize(); T = S + d * L; c = cl((A * A + L * L - B * B) / (2 * A * L), -1, 1); po = V(rod); po = (po - d * po.dot(d)).normalized(); E = S + d * A * c + po * A * math.sqrt(max(0, 1 - c * c)); mueve(k, curva([S + V((0, 0, .02)), S.lerp(E, .4), E.lerp(S, .16), E.lerp(T, .16), E.lerp(T, .6), T + V((0, 0, .01))], 16), [lerp(.090, .064, (i / 16) ** .8) for i in range(17)]); z.location = T; z.rotation_euler = (rad(pitch), 0, rad(punta))
    def de_pie(s): s.t.location = (0, 0, .42); s.pierna('d', (-.092, 0, .070), punta=-12); s.pierna('i', (.092, 0, .070), punta=12); s.brazo('d', (-s.an - .075, -.05, .47)); s.brazo('i', (s.an + .075, -.05, .47))
    def sentado(s, z=.46, y=0, pie=-.32, x=.10, alto=.0): s.t.location = (0, y, z + .115); s.pierna('d', (-x, y + pie, .07 + alto), (0, -.6, 1), -6); s.pierna('i', (x, y + pie - .02, .07 + alto), (0, -.6, 1), 6)
    def camina(s, f, v=1.):
        a = 2 * pi * f; s.t.location.z = .415 + .012 * cos(2 * a); s.t.rotation_euler = (rad(3), rad(3 * sin(a)), rad(5 * sin(a)))
        for l, x, p in (('d', -1, 0), ('i', 1, pi)): q = sin(a + p); up = max(0, cos(a + p)); s.pierna(l, (x * .08, -.17 * q * v, .070 + .07 * up * v), (0, -1, .1), x * 6, 24 * q * (.8 if q < 0 else -.9) * -1 * -1); s.brazo(l, (x * (s.an + .055), -.02 + .13 * q * v, .50 + .02 * abs(q)))
    def respira(s, t, f=0.): s.t.location.z += .0035 * sin(t * 2.4 + f); s.t.scale = (1, 1, 1 + .004 * sin(t * 2.4 + f))
