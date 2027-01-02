# 4 · ¿das citas? -> la dejan vestida (se escribe el mensaje) -> horario, reserva y recordatorio (13.66 a 24.05)
from plato import *; import ritmo, json
EXPO = .95; D8 = ritmo.D8
def tulipan(padre, m, mv, i): # tallo que se dobla; f(d): 0 despierta, 1 dormida
    T_ = tubo([(0, 0, 0)] * 13, [.0075] * 13, mv, padre=padre); c = vacio(padre); a = i * 2.4; h = .34 + .06 * ((i * 5) % 3)
    for j in range(6): o = bola(.05, m, 16, padre=c, loc=(.022 * cos(j * pi / 3 + (j % 2) * .2), .022 * sin(j * pi / 3 + (j % 2) * .2), .045), rot=(0, 0, j * 60 + 90), esc=(.72, .38, 1.25)); o.rotation_euler.x = rad(-10)
    ho = loft([(0, .004, .003, 0), (.08, .022, .005, .01), (.18, .020, .005, .03), (.26, .003, .002, .06)], mv, padre=padre, loc=(0, 0, .02), rot=(18, 0, i * 71), sub=True)
    def f(d, t):
        dx, dy = cos(a), sin(a); r = .05 + .035 * (i % 3) + .012 * sin(t * 1.6 + i); P_ = []
        for k in range(13): u = k / 12; ang = u * u * (rad(18) + d * rad(150)); P_.append(ang)
        p = V((0, 0, 0)); L_ = [p.copy()]
        for k in range(12): g = P_[k + 1] * 1.0 + rad(10) * r * 6; p = p + V((dx * sin(g), dy * sin(g), cos(g))) * h / 12; L_.append(p.copy())
        mueve(T_, L_); c.location = L_[-1]; z = (L_[-1] - L_[-2]).normalized(); c.rotation_euler = z.to_track_quat('Z', 'Y').to_euler(); s_ = 1 - .12 * d; c.scale = (s_ * (1 - .15 * d), s_ * (1 - .15 * d), s_)
    return f
def esmalte(padre, loc, c, s=1.): g = vacio(padre, loc, esc=s); torno([(.030, 0), (.034, .006), (.034, .045), (.014, .058), (.013, .066), (0, .066)], M(c, .08, coat=1), 18, padre=g); torno([(.0155, .062), (.0145, .125), (.010, .13), (0, .13)], M('#18151b', .25, coat=.5), 14, padre=g); return g
ROS = ['#e02a5a', '#f58fb0', '#b3123f', '#ffc2d2', '#7d1535', '#ff5f8d', '#f2e3da', '#d94f8a', '#3a1626', '#ff8a6b', '#c9a0dc', '#e8b04a']
def mesa(padre, loc, giro=0, w=1.25): # mesa de manicure con mármol y dorado
    g = vacio(padre, loc, (0, 0, giro)); mm = bpy.data.materials.get('marmol') or marmol(); oro = M('#dcae68', .18, 1); placa(w, .52, .045, mm, .06, .012, padre=g, loc=(0, 0, .62), rot=(90, 0, 0)); [tubo([(x, y, .60), (x * .92, y * .9, .0)], [.013, .010], oro, padre=g) for x in (-w / 2 + .09, w / 2 - .09) for y in (-.19, .19)]; placa(.36, .15, .05, M('#f7a9c0', .8, sheen=.6), .06, .022, padre=g, loc=(.0, -.02, .665), rot=(90, 0, 0)); return g
def marmol():
    m = bpy.data.materials.new('marmol'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .9; nz.inputs['Detail'].default_value = 8; nz.inputs['Distortion'].default_value = .7; rp = nt.nodes.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .485; e[0].color = (.86, .82, .82, 1); e[1].position = .515; e[1].color = (.86, .82, .82, 1); q = e.new(.50); q.color = (.60, .54, .56, 1); nt.links.new(tc.outputs['Object'], nz.inputs[0]); nt.links.new(nz.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .18; b.inputs['Coat Weight'].default_value = .6; return m
def silla(padre, loc, giro, c='#f2a2b8'):
    g = vacio(padre, loc, (0, 0, giro)); m = M(c, .85, sheen=.7, bump=('piel', 200, .15)); oro = M('#dcae68', .18, 1); placa(.50, .48, .11, m, .12, .045, padre=g, loc=(0, 0, .42), rot=(90, 0, 0)); an = [(.27 * sin(rad(a)), .02 + .22 * cos(rad(a))) for a in range(-100, 101, 20)]; [loft([(.40, .042, .042, 0), (.72, .042, .042, 0), (.90, .040, .040, 0), (.94, .02, .02, 0)], m, padre=g, loc=(x, y, 0)) for x, y in an]; [tubo([(x, y, .38), (x * 1.15, y * 1.15, 0)], [.014, .009], oro, padre=g) for x in (-.18, .18) for y in (-.16, .16)]; return g
def salon():
    g = vacio(None); caja(8, .12, 4.4, pbr('painted_plaster_wall', 2.4, '#eeb0be'), 0, padre=g, loc=(0, 3.3, 2.2)); caja(8, 9, .1, pbr('herringbone_parquet', 1.8, '#e6bfa2', brillo=1.1, coat=.3), 0, padre=g, loc=(0, -.5, -.05)); oro = M('#dcae68', .18, 1)
    for i in range(27): caja(.075, .05, 1.05, M('#c9738a', .55, coat=.1), .018, padre=g, loc=(-2.0 + i * .152, 3.21, .53))
    caja(4.6, .08, .05, oro, .01, padre=g, loc=(0, 3.20, 1.07))
    for x, w in ((-.98, 1.02), (.98, 1.02)): # repisas de esmaltes
        for z in (1.36, 1.62, 1.88): caja(w, .13, .022, pbr('oak_veneer_01', 1, '#e8c4a4'), .005, padre=g, loc=(x, 3.17, z)); [esmalte(g, (x - w / 2 + .07 + i * .087, 3.17, z + .011), ROS[(i * 5 + int(z * 10)) % 12], 1.15) for i in range(11)]
    aro(.30, .022, oro, padre=g, loc=(0, 3.20, 1.72), rot=(90, 0, 0)); cil(.29, .29, .01, M('#e8eaf2', .02, 1), .002, padre=g, loc=(0, 3.215, 1.72), rot=(90, 0, 0)); aro(.345, .010, M('#ffe3c4', .3, emit=6), padre=g, loc=(0, 3.21, 1.72), rot=(90, 0, 0))
    letra('nails', .46, M('#b00f55', .8), .03, .004, peso='SemiBold', padre=g, loc=(0, 3.17, 2.50))
    for x in (-.55, .85): tubo([(x, 1.5, 4), (x, 1.5, 2.75)], [.006] * 2, oro, padre=g); bola(.15, M('#fff1e0', .4, emit=4), 28, padre=g, loc=(x, 1.5, 2.62)); aro(.10, .012, oro, padre=g, loc=(x, 1.5, 2.745), seg=28)
    trae('pachira_aquatica_01', g, (-1.45, 2.75, 0), alto=1.45); trae('anthurium_botany_01', g, (1.55, 2.9, 0), alto=.95); return g
def reloj(padre, loc, r=.24): # reloj de pared; devuelve las agujas
    g = vacio(padre, loc); aro(r, .022, M('#dcae68', .18, 1), padre=g, rot=(90, 0, 0)); cil(r, r, .02, M('#fffaf5', .4, coat=.4), .004, padre=g, loc=(0, .01, 0), rot=(90, 0, 0)); ne = M('#3b1226', .4); [caja(.014, .008, .05 if i % 3 == 0 else .025, ne, .002, padre=g, loc=(sin(i * pi / 6) * r * .82, -.008, cos(i * pi / 6) * r * .82), rot=(0, i * 30, 0)) for i in range(12)]
    A_ = []
    for l, w, c in ((.12, .020, ne), (.185, .013, M('#e02a5a', .4))): h = vacio(g, (0, -.018, 0)); caja(w, .008, l, c, .003, padre=h, loc=(0, 0, l / 2 - .015)); A_.append(h)
    return A_
TX = 'So sorry!\nI totally forgot\nmy appointment\ntoday.'
MSJ = json.loads(open(os.path.join(AQUI, 'tiempos.js')).read().split('window.MSJ=')[1].split(';')[0]); LET = [] # segundo en que sale cada letra: la palabra se escribe mientras la clienta la dice
assert len(MSJ) == len(TX.split()), (len(MSJ), TX); MSJ = [(w_, ritmo.es(a_), ritmo.es(b_)) for w_, a_, b_ in MSJ] # al reloj de la escena
for (_, p_, q_), w_ in zip(MSJ, TX.split()): LET += [p_ + (q_ - p_) * .8 * i / len(w_) for i in range(len(w_))] + [q_]
LET = LET[:len(TX)]
def arma():
    b = hdr('brown_photostudio_02', .62, 120); S_ = salon(); ms = mesa(S_, (-.28, .02, 0)); LB = [luz((-3.4, -4.6, 4.6), (-.1, .6, .9), 2.7, 1.2, '#ffeacb', 'SUN', refl=False), luz((3.2, -2.5, 3.2), (.2, .8, 1), 230, 2.0, '#fff0f4', refl=False), luz((.4, 2.4, 3.6), (-.1, .8, 1.1), 150, 1.4, '#fff4ee', refl=False)]; E0 = [l.data.energy for l in LB]; AG = reloj(S_, (-.98, 3.18, 2.32))
    LO = [(m_, m_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value) for m_ in bpy.data.materials if m_.use_nodes and m_.node_tree.nodes.get('Principled BSDF') and m_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value > .5]
    A = Muneco('canela', 'mono', '#2a1512', '#fff4f2', mujer=1, delantal='#e8588c', tipo='redondo', aretes='#e8bd5a', padre=S_, loc=(-.30, .50, 0), manos=('suelta', 'agarra')); silla(S_, (-.30, .62, 0), 0); A.sentado(.47, 0, -.16, .09); GS = -52; PS = V((.66, .22, 0)); silla(S_, PS, GS, '#e98aa6'); [esmalte(ms, (-.46 + i * .085, .13 - .02 * (i % 2), .643), ROS[(i * 3) % 12], 1.1) for i in range(5)]
    fl = vacio(ms, (-.32, -.08, .64)); torno([(.045, 0), (.070, .02), (.075, .09), (.045, .16), (.052, .19), (.046, .19), (.038, .15)], M('#fdf3ee', .2, coat=.8), padre=fl); FL = [tulipan(vacio(fl, (.012 * cos(i * 2.4), .012 * sin(i * 2.4), .10)), M(['#ff5f8d', '#ffd0dc', '#e02a5a'][i % 3], .6, sheen=.4), M('#4b8a45', .6), i) for i in range(7)]
    te = Telefono(S_, (0, 0, 0), esc=.17)
    m2 = mesa(S_, (.96, 2.25, 0), 0, .62); B = Muneco('durazno', 'cola', '#8a4a22', '#fff4f2', mujer=1, delantal='#e8588c', tipo='redondo', padre=S_, loc=(.52, 2.28, 0), giro=62, manos=('pinza', 'pinza')); D = Muneco('cacao', 'afro', '#170f10', '#f3b13c', mujer=1, tipo='redondo', aretes='#e8bd5a', padre=S_, loc=(1.42, 2.28, 0), giro=-62, manos=('abierta', 'abierta')); [silla(S_, (x, 2.28, 0), r, '#e98aa6') for x, r in ((.46, 62), (1.48, -62))]
    for m in (B, D): m.sentado(.47, 0, -.16, .08); m.t.location.z = .585; m.cara('sonrie', .4, 0)
    B.brazo('i', (.10, -.36, .755), (.8, .2, -.5), dedos=(-.2, -.8, -.55)); B.brazo('d', (-.13, -.33, .735), (.8, .2, -.5), dedos=(.4, -.8, -.2)); D.brazo('d', (-.06, -.36, .74), (.8, .2, -.5), dedos=(.1, -1, -.05), palma=(0, 0, -1)); D.brazo('i', (.12, -.34, .74), (.8, .2, -.5), dedos=(-.1, -1, -.05), palma=(0, 0, -1))
    K = Muneco('trigo', 'largo', '#2b1712', '#7b4dff', mujer=1, tipo='polo', aretes='#ffffff', pant='#f4efe8', zap='#e9d3c0', loc=(1.6, -.55, 0), manos=('abierta', 'suelta'))
    ho = globo('3:00 PM', .84, .22, '#ffffff', '#3b1226', .120, None, (0, 0, 0), 0)
    # mensaje en grande, lo único con luz
    Q = vacio(None, (.10, -1.95, 1.50)); QT = Telefono(Q, m_pant=M('#d9c4e6', .5, emit=.42), esc=.72); QT.g.rotation_euler = (rad(-3), 0, 0); gb = vacio(QT.g, (0, -.075, .12)); placa(.90, .80, .05, M('#ffffff', .4, coat=.3, emit=.55), .10, .016, padre=gb); extruye([(-.30, -.38), (-.16, -.38), (-.33, -.52)], .04, M('#ffffff', .4, emit=.55), .008, padre=gb); qt = letra('', .122, M('#2a0f1d', .5), .003, .0008, al='LEFT', peso='SemiBold', padre=gb, loc=(-.395, -.028, .0), linea=1.16); cb_ = vacio(QT.g, (0, -.066, .72)); cil(.085, .085, .02, M('#7b4dff', .3, coat=.5), .004, padre=cb_, loc=(-.33, 0, 0), rot=(90, 0, 0)); letra('K', .095, M('#fff', .4, emit=.5), .003, .0005, padre=cb_, loc=(-.33, -.014, 0)); letra('Your 3 o’clock', .082, M('#2a0f1d', .5), .002, .0004, al='LEFT', peso='SemiBold', padre=cb_, loc=(-.21, -.0, .0)); pu = [bola(.026, M('#b58aa0', .5), 12, padre=gb, loc=(-.10 + i * .10, -.03, 0), esc=(1, .3, 1)) for i in range(3)]; lq = luz((-.7, -3.4, 2.5), (.1, -1.95, 1.4), 0, .7, '#fff0f5', refl=False)
    # horario: precio, horas y Reservar
    H = vacio(None, (.02, -1.5, 1.86)); placa(1.34, 1.06, .07, M('#ffffff', .25, coat=.5), .11, .02, padre=H); ti = M('#3b1226', .5); letra('Manicure', .125, ti, .003, .0006, al='LEFT', padre=H, loc=(-.57, -.038, .385)); letra('$25 · 45 min', .098, M('#c4164f', .5), .003, .0005, al='LEFT', peso='SemiBold', padre=H, loc=(-.57, -.038, .235)); HR = []
    for i, h_ in enumerate(('2:00', '3:00', '4:00')): q = vacio(H, (-.405 + i * .405, -.045, .025)); o = placa(.36, .20, .03, M('#fbe3ea', .4, coat=.3, unico=True), .06, .008, padre=q); letra(h_, .100, ti, .003, .0005, peso='SemiBold', padre=q, loc=(0, -.018, 0)); HR.append((q, o.data.materials[0]))
    bt = vacio(H, (0, -.05, -.30)); placa(1.15, .24, .05, M('#e02a5a', .3, coat=.6), .11, .014, padre=bt); letra('Book', .140, M('#ffffff', .4, emit=.5), .003, .0006, padre=bt, loc=(0, -.028, 0)); cu = cursor(None, (0, 0, 0), .55)
    rec = vacio(None, (.02, -1.5, 2.12)); placa(1.34, .40, .07, M('#ffffff', .22, coat=.5), .12, .02, padre=rec); ca = vacio(rec, (-.49, -.05, 0)); placa(.24, .24, .03, M('#9422f5', .3, coat=.6), .07, .01, padre=ca); cb = vacio(ca, (0, -.025, .01)); mo = M('#ffffff', .3, coat=.5); torno([(.068, -.052), (.062, -.040), (.046, -.012), (.042, .022), (.026, .048), (.0, .055)], mo, 28, padre=cb, esc=(1, .4, 1)); bola(.017, mo, 14, padre=cb, loc=(0, 0, -.064)); letra('Reminder', .120, ti, .003, .0005, al='LEFT', padre=rec, loc=(-.32, -.037, .070)); letra('Your 3:00 appointment', .088, M('#6b4a5a', .5), .003, .0005, al='LEFT', peso='SemiBold', padre=rec, loc=(-.32, -.037, -.075)); c = Camara(50, 4)
    LISTO = [(m_, v) for m_, v in LO]
    def f(t):
        nt = ritmo.nuevo(t); vu = io(P(nt, 15.34, 15.94)) * (1 - io(P(nt, 19.90 - D8, 20.32 - D8))); os_ = sm(P(nt, 15.42, 15.94)) * (1 - sm(P(nt, 19.94 - D8, 20.36 - D8))) # 1 = todo oscuro menos el teléfono
        b.inputs[1].default_value = .62 * lerp(1, .05, os_); [setattr(l.data, 'energy', e * lerp(1, .035, os_)) for l, e in zip(LB, E0)]; [fuerza(m_, v * lerp(1, .05, os_)) for m_, v in LISTO]
        n = P(t, 13.66, 15.95); mi = 60 * 15 + 22 * sm(n) if t < 19 else 60 * 15; AG[0].rotation_euler.y = rad(mi / 2 % 360); AG[1].rotation_euler.y = rad(mi * 6 % 360)
        # el mensaje se escribe letra por letra
        # el teléfono sale de su mano, viene al frente dando la vuelta y vuelve a su mano
        ve(Q, vu > .001); k = sum(nt >= x for x in LET); qt.data.body = TX[:k] + '\n ' * (TX.count('\n') - TX[:k].count('\n')); [ve(o, k == 0 and vu > .001) for o in pu]; [setattr(o, 'location', V((-.10 + i * .10, -.03, .025 * max(0, sin(t * 12 - i * .9))))) for i, o in enumerate(pu)]; lq.data.energy = 42 * os_; lq.hide_render = os_ < .01
        tr = sm(P(t, 16.4, 16.9)) * (1 - sm(P(t, 20.75, 21.3))); fe = sm(P(t, 22.9, 23.2)); br = sm(P(nt, 14.88, 15.22)) - sm(P(t, 20.2, 20.6)); lo = P(t, 14.3, 15.6)
        A.torso(6 * tr + 2 * br, 0, 0); A.t.location.z = .585; A.respira(t); A.cabeza(20 * sin(lo * 2 * pi) * (1 - br * (t < 17)) + 4 * br + 28 * fe, 3 + 11 * tr + 6 * br - 6 * fe, 7 * tr); A.cara('sonrie' if t < 14.4 else 'seria' if nt < 15.5 else 'triste' if t < 21.1 else 'o' if t < 21.5 else 'abierta', .3 * (t < 14.4) - 1. * tr + .9 * sm(P(t, 21.1, 21.5)), 1 if (14.9 < t < 15.0 or 20.1 < t < 20.22 or 22.0 < t < 22.08) else .28 * tr)
        A.brazo('d', (-.20, -.36, .735), (.8, .2, -.8), dedos=(.6, -.7, -.12), palma=(0, -.2, -1)); w = L3((.20, -.36, .735), (.25, -.40, .80), br); A.brazo('i', w, (.8, .2, -.8), dedos=(lerp(-.6, -.35, br), -.7, lerp(-.12, .5, br)), palma=(0, -.6, -1) if br < .5 else (-.3, .9, .3)); zu = .010 * sin(nt * 150) * (1 - P(nt, 15.02, 15.34)) * (nt > 15.0); gu = sm(P(br, .08, .75)); ma = V((-.30, .50, 0)) + V(w) + V((-.045 + zu, -.115 - .06 * (1 - gu) - .025 * (nt > 19.8 - D8), .12)); ve(te.g, br > .08 and vu <= .001); te.g.location = ma - V((0, 0, .16 * (1 - gu))); te.g.scale = (max(.001, .17 * gu),) * 3; te.g.rotation_euler = (rad(-25), 0, rad(168)); Q.location = ma.lerp(V((.10, -1.95, 1.50)), vu) + V((0, 0, .16 * sin(pi * vu))); Q.scale = ((.17 / .72) ** (1 - vu),) * 3; Q.rotation_euler = (rad(-25 * (1 - vu)), rad(1.5 * sin(t * 1.4) * vu), rad(168 * (1 - vu) + 4 * sin(t * .9) * vu)); [d_(sm(P(t, 19.72 + .07 * i, 20.35 + .07 * i)) * (1 - back(P(t, 22.95 + .04 * i, 23.35 + .04 * i), .9)), t) for i, d_ in enumerate(FL)]
        e = back(P(t, 13.80, 14.05)) * (1 - inn(P(nt, 15.10, 15.30))); ve(ho, e > .01); ho.scale = (max(.001, e),) * 3; ho.location = (PS.x - .21, -.08, 1.00 + .015 * sin(t * 2.2))
        e = elas(P(t, 20.66, 21.0)) * (1 - inn(P(t, 22.20, 22.42))); ve(H, e > .01); H.scale = (max(.001, .74 * e),) * 3; H.rotation_euler = (0, rad(1.2 * sin(t * 1.5)), rad(4 * sin(t * 1.3))); H.location.z = 1.99
        s3 = sm(P(t, 21.24, 21.32)); HR[1][1].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*L3(hexa('#fbe3ea'), hexa('#ff8fb0'), s3), 1); HR[1][0].scale = (1 + .10 * sin(pi * P(t, 21.22, 21.42)),) * 3; p2 = sm(P(t, 21.72, 21.80)) - sm(P(t, 21.84, 22.0)); bt.scale = (1 - .06 * p2,) * 3
        ve(cu, 20.95 < t < 22.15); q1, q2, q3 = V((.9, -1.72, 1.35)), V((.05, -1.72, 1.99)), V((.17, -1.72, 1.73)); cu.location = q1.lerp(q2, sm(P(t, 20.98, 21.24))).lerp(q3, sm(P(t, 21.42, 21.70))) + V((0, .06 * p2, 0))
        e = elas(P(t, 22.40, 22.76)); ve(rec, e > .01); rec.scale = (max(.001, .82 * e),) * 3; rec.location.z = 2.16 + .012 * sin(t * 2.1); cb.rotation_euler = (0, rad(20 * sin((t - 22.4) * 24) * (1 - P(t, 22.4, 23.3))), 0)
        B.cabeza(3 * sin(t * 1.5), 13, 3 * sin(t * 1.9)); D.cabeza(3 * sin(t * 1.5 - 1), 6, 3 * sin(t * 1.9))
        # llega la clienta y se sienta en esa silla
        ve(K.r, t > 22.1); k = P(t, 22.2, 22.95); d1 = V((1.9, -.46, 0)).lerp(V((.52, -.20, 0)), k); si = sm(P(t, 22.92, 23.3)); K.r.location = d1.lerp(PS + V((-.02, -.02, 0)), si); K.r.rotation_euler.z = rad(lerp(-80, GS, sm(P(t, 22.8, 23.2))))
        if k < 1: K.camina(t * 2.1, .85)
        else: K.sentado(lerp(.40, .47, si), 0, -.20, .09); K.t.location.z = lerp(.42, .585, si)
        sa = sm(P(t, 23.25, 23.45)); K.brazo('d', L3((-.27, -.05, .48), (-.36, -.16, 1.02), sa), (.7, .2, -1), dedos=(-.1 + .4 * sin((t - 23.3) * 12), 0, 1) if sa > .5 else None, palma=(0, -1, 0)); K.brazo('i', L3((.27, -.05, .48), (.12, -.32, .70), si)); K.cara('abierta', .9, 0); K.cabeza(18 * si, 0, 4 * sin(t * 5))
        u = P(t, 13.66, 24.05); c((.38 - .55 * u, -4.95 + .35 * sm(P(t, 13.7, 15.9)), 1.55), (.06, .3, 1.30), 50, foco=L3((-.1, .3, 1.2), (.1, -2.0, 1.4), os_)); bpy.context.scene.camera.data.dof.aperture_fstop = lerp(5.6, 1.1, os_)
    return f
