"""Utilería y decorado: texturas y muebles reales de Poly Haven (CC0), teléfono, globos, tarjetas, avisos."""
from muneco import *
PH = '/opt/b/ph'
def pbr(n, esc=1., tinte=None, r=None, nor=1., sat=1., brillo=1., rot=0, coat=0, metal=0): # textura real proyectada en caja: esc = metros que cubre
    k = ('pbr', n, esc, tinte, r, sat, brillo, rot)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / esc,) * 3; mp.inputs['Rotation'].default_value = tuple(rad(a) for a in (rot if isinstance(rot, tuple) else (0, 0, rot))); Lk(tc.outputs['Object'], mp.inputs[0])
    def im(s, col): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{PH}/t/{n}_{s}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = .15; t.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; Lk(mp.outputs[0], t.inputs[0]); return t
    d = im('d', 1); h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = brillo; Lk(d.outputs[0], h.inputs['Color']); o = h.outputs[0]
    if tinte: mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; Lk(o, mx.inputs[6]); mx.inputs[7].default_value = (*hexa(tinte), 1); o = mx.outputs[2]
    Lk(o, b.inputs['Base Color']); rr = im('r', 0)
    if r is None: Lk(rr.outputs[0], b.inputs['Roughness'])
    else: q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = r; Lk(rr.outputs[0], q.inputs[0]); Lk(q.outputs[0], b.inputs['Roughness'])
    if nor: x = im('n', 0); sp = N.new('ShaderNodeSeparateColor'); bw = N.new('ShaderNodeBump'); bw.inputs['Strength'].default_value = .35 * nor; bw.inputs['Distance'].default_value = .02; Lk(d.outputs[0], bw.inputs['Height']); Lk(bw.outputs[0], b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Metallic'].default_value = metal; MATS[k] = m; return m
def trae(n, padre=None, loc=(0, 0, 0), giro=0, alto=None, esc=1, rot=None): # mueble real; alto en metros
    f = f'{PH}/m/{n}/{n}.blend'
    with bpy.data.libraries.load(f, link=False) as (a, b): b.objects = list(a.objects)
    for im in bpy.data.images:
        if im.filepath.startswith('//') : im.filepath = os.path.join(PH, 'm', n, os.path.basename(os.path.dirname(im.filepath[2:])), os.path.basename(im.filepath))
    g = vacio(padre, loc, rot or (0, 0, giro)); O = [o for o in b.objects if o and o.type == 'MESH' and '_LOD' not in o.name.upper().replace('_LOD0', '')]
    for o in O:
        if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update(); P_ = [o.matrix_world @ V(c) for o in O for c in o.bound_box]; lo = V(min(p[i] for p in P_) for i in range(3)); hi = V(max(p[i] for p in P_) for i in range(3)); k = alto / (hi.z - lo.z) if alto else esc; c = vacio(g, (-(lo.x + hi.x) / 2 * k, -(lo.y + hi.y) / 2 * k, -lo.z * k), esc=k)
    for o in O:
        if o.parent is None or o.parent not in O: mw = o.matrix_world.copy(); o.parent = c; o.matrix_parent_inverse.identity(); o.matrix_basis = mw
    g['alto'] = (hi.z - lo.z) * k; g['ancho'] = (hi.x - lo.x) * k; g['obs'] = len(O); g['fondo'] = (hi.y - lo.y) * k; return g
def hdr(n, f=1., giro=0): # luz real de un lugar (no se ve de fondo si se tapa)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; t = nt.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{PH}/h/{n}.hdr', check_existing=True); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rad(giro)); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], b.inputs[0]); b.inputs[1].default_value = f; return b
def fuerza(m, v): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v
class Telefono: # 1 de ancho x 2.05 de alto, de pie, pantalla hacia -Y
    def __init__(s, padre=None, loc=(0, 0, 0), rot=(0, 0, 0), esc=1., m_pant=None):
        s.g = vacio(padre, loc, rot, esc); placa(1.06, 2.12, .10, M('#1a1a22', .22, .9), .155, .022, padre=s.g); placa(1.02, 2.08, .012, M('#050507', .06, coat=1), .14, .003, padre=s.g, loc=(0, -.050, 0)); s.p = lamina_r(.965, 2.02, m_pant or M('#f5f2fb', .3, emit=.9), padre=s.g, loc=(0, -.0575, 0)); placa(.26, .062, .008, M('#050507', .1), .03, .002, padre=s.g, loc=(0, -.060, .95)); [caja(.02, .034, h, M('#2a2a33', .25, .9), .008, padre=s.g, loc=(.538 * x, 0, z)) for x, h, z in ((1, .20, .35), (-1, .13, .52), (-1, .13, .34))]
        c = vacio(s.g, (-.30, .055, .80)); placa(.36, .38, .03, M('#22222b', .2, .7), .09, .01, padre=c); [cil(.066, .066, .03, M('#0a0a10', .08, coat=1), .006, padre=c, loc=(x, .022, z), rot=(90, 0, 0)) for x, z in ((-.08, .09), (-.08, -.09), (.08, .0))]
    def pantalla(s, m): s.p.data.materials.clear(); s.p.data.materials.append(m)
def globo(tx, w, h, c, ct='#ffffff', tam=.12, padre=None, loc=(0, 0, 0), cola=-1, peso='SemiBold', linea=1.05, emit=0., **k): # globo de chat con texto en relieve
    g = vacio(padre, loc, **k); m = M(c, .28, coat=.5, emit=emit); placa(w, h, .10, m, min(h / 2.05, .16), .028, padre=g)
    if cola: extruye([(cola * w * .28, -h / 2 + .03), (cola * w * .28 + cola * .11, -h / 2 + .03), (cola * w * .28 + cola * .13, -h / 2 - .12)][::-cola], .05, m, .008, padre=g)
    if tx: letra(tx, tam, M(ct, .4, emit=.25 if ct[1] in 'fF' else 0), .004, .0006, peso=peso, linea=linea, padre=g, loc=(0, -.0515, 0))
    return g
def estrella(r, m, d=.05, **k): return extruye([(rr * sin(i * pi / 5), rr * cos(i * pi / 5)) for i in range(10) for rr in [r if i % 2 == 0 else r * .48]][::-1], d, m, r * .09, **k)
def resena(tx, padre=None, loc=(0, 0, 0), w=1.12, h=.50, c='#ffffff', av='#9422f5', ini='M', **k): # reseña genérica
    g = vacio(padre, loc, **k); placa(w, h, .07, M(c, .25, coat=.4), .11, .02, padre=g); cil(.105, .105, .03, M(av, .3, coat=.4), .008, padre=g, loc=(-w / 2 + .17, -.045, 0), rot=(90, 0, 0)); letra(ini, .12, M('#ffffff', .4), .01, .001, padre=g, loc=(-w / 2 + .17, -.066, 0)); [estrella(.062, M('#ffb000', .22, .35, coat=.6), .028, padre=g, loc=(-w / 2 + .37 + i * .125, -.050, .095)) for i in range(5)]; letra(tx, .125 if len(tx) < 12 else .108, M('#241a3a', .5), .003, .0005, al='LEFT', peso='SemiBold', padre=g, loc=(-w / 2 + .31, -.038, -.095)); return g
def lupa(padre, loc, s=1., c='#ffffff'): g = vacio(padre, loc, esc=s); aro(.058, .013, M(c, .3), padre=g, loc=(-.012, 0, .012), rot=(90, 0, 0)); tubo([(.030, 0, -.030), (.075, 0, -.075)], [.015, .015], M(c, .3), padre=g); return g
def cursor(padre=None, loc=(0, 0, 0), s=1.): g = vacio(padre, loc, esc=s); extruye([(0, 0), (0, -.30), (.066, -.236), (.112, -.335), (.156, -.316), (.112, -.220), (.205, -.215)], .045, M('#ffffff', .2, coat=.6), .012, padre=g); extruye([(-.020, .038), (-.020, -.345), (.060, -.270), (.100, -.372), (.186, -.334), (.140, -.238), (.252, -.232)], .032, M('#17112a', .3), .010, padre=g, loc=(0, .012, 0)); return g
def bombillo(padre=None, loc=(0, 0, 0), s=1.): # devuelve grupo, material que alumbra, luz
    g = vacio(padre, loc, esc=s); m = M('#ffd36b', .1, emit=0, coat=1, unico=True); v = vidrio('#fff4d8', .18); torno([(.055, -.16), (.062, -.10), (.115, .0), (.150, .11), (.140, .19), (.095, .255), (.03, .283)], v, padre=g); tubo(curva([(-.03, 0, -.10), (-.045, 0, .06), (-.02, 0, .10), (0, 0, .05), (.02, 0, .10), (.045, 0, .06), (.03, 0, -.10)], 20), [.0055] * 21, m, padre=g); torno([(.058, -.27), (.064, -.26), (.058, -.245), (.064, -.23), (.058, -.215), (.064, -.20), (.058, -.185), (.060, -.155)], M('#c9ccd6', .25, 1), padre=g); cil(.03, .045, .03, M('#17171c', .4), padre=g, loc=(0, 0, -.285)); l = luz((0, 0, .1), (0, 0, 0), 0, .08, '#ffc766', 'POINT', padre=g); return g, m, l
def marco(w, h, m, g=.05, d=.05, **k): # marco vacío
    c = vacio(**k); [caja(w + 2 * g if v else g, d, g if v else h, m, .008, padre=c, loc=(x, 0, z)) for v, x, z in ((1, 0, h / 2 + g / 2), (1, 0, -h / 2 - g / 2), (0, -w / 2 - g / 2, 0), (0, w / 2 + g / 2, 0))]; return c
def viento(t, f=0, a=1): return a * (sin(t * 1.7 + f) * .6 + sin(t * 2.9 + f * 2.1) * .4)
def tecla(o, t, a, b, e0=0., e1=1., fn=back): o.scale = (max(1e-4, lerp(e0, e1, fn(P(t, a, b)))),) * 3
