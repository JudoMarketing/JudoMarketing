"""Taller 3D: materiales, piezas y personajes hechos con código para Blender (Cycles). Metros; el personaje mira hacia -Y."""
import bpy, bmesh, math, os, random
from math import sin, cos, pi, radians as rad
from mathutils import Vector as V, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(AQUI, 'img')
cl = lambda x, a=0., b=1.: max(a, min(b, x)); lerp = lambda a, b, k: a + (b - a) * k
def P(t, a, b): return cl((t - a) / (b - a))
sm = lambda k: k * k * (3 - 2 * k); out = lambda k: 1 - (1 - k) ** 3; inn = lambda k: k ** 3
io = lambda k: 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def back(k, s=1.5): return 0 if k <= 0 else 1 if k >= 1 else 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2
def elas(k): return back(k, 1.15) # rebote suave, cerca de 5 %
def L3(a, b, k): return tuple(lerp(x, y, k) for x, y in zip(a, b))
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); FONT.clear()
MATS, FONT = {}, {}
def hexa(c):
    if not isinstance(c, str): return tuple(c)[:3]
    c = c.lstrip('#'); c = ''.join(x * 2 for x in c) if len(c) == 3 else c
    return tuple(((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)))
def M(c='#fff', r=.5, metal=0., emit=0., coat=0., sheen=0., sss=0., bump=None, unico=False, alfa=1.):
    """bump: (tipo, escala, fuerza) con tipo tela | pelo | piel | madera"""
    k = (c, r, metal, emit, coat, sheen, sss, bump, alfa)
    if k in MATS and not unico: return MATS[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; col = (*hexa(c), 1)
    b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Alpha'].default_value = alfa
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .02
    if emit: b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = emit
    if bump:
        tipo, esc, fu = bump; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); bp = nt.nodes.new('ShaderNodeBump'); nt.links.new(tc.outputs['Object'], mp.inputs[0])
        if tipo == 'tela': tx = nt.nodes.new('ShaderNodeTexWave'); tx.inputs['Scale'].default_value = esc; tx.inputs['Distortion'].default_value = 1.5
        else:
            tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = esc; tx.inputs['Detail'].default_value = 3
            if tipo == 'pelo': mp.inputs['Scale'].default_value = (1, 1, .12)
            if tipo == 'madera': mp.inputs['Scale'].default_value = (.12, 1, 1)
        nt.links.new(mp.outputs[0], tx.inputs[0]); bp.inputs['Strength'].default_value = fu; bp.inputs['Distance'].default_value = .01
        s = tx.outputs[0]; nt.links.new(s, bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        if tipo in ('madera', 'pelo'):
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = tuple(x * (.62 if tipo == 'madera' else .7) for x in col[:3]) + (1,); mx.inputs[7].default_value = tuple(min(1, x * 1.25) for x in col[:3]) + (1,)
            nt.links.new(s, mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    MATS[k] = m; return m
def foto(archivo, emit=1., r=.25):
    k = ('foto', archivo, emit)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('f'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(archivo if '/' in archivo else os.path.join(IMG, archivo), check_existing=True); tx.extension = 'EXTEND'
    if emit: b.inputs['Base Color'].default_value = (0, 0, 0, 1); nt.links.new(tx.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit; b.inputs['Specular IOR Level'].default_value = .2
    else: nt.links.new(tx.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = r; MATS[k] = m; return m
def vidrio(tinte='#dfe8ff', brillo=.12):
    k = ('vid', tinte, brillo)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('v'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); a = nt.nodes.new('ShaderNodeBsdfTransparent'); g_ = nt.nodes.new('ShaderNodeBsdfGlossy'); x = nt.nodes.new('ShaderNodeMixShader')
    a.inputs[0].default_value = (*hexa(tinte), 1); g_.inputs['Roughness'].default_value = .03; x.inputs[0].default_value = brillo; nt.links.new(a.outputs[0], x.inputs[1]); nt.links.new(g_.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); MATS[k] = m; return m
def ladrillo(c1, c2, junta, esc=1.):
    m = bpy.data.materials.new('l'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (rad(90), 0, 0); br = nt.nodes.new('ShaderNodeTexBrick'); bp = nt.nodes.new('ShaderNodeBump')
    for i, c in ((1, c1), (2, c2), (3, junta)): br.inputs[i].default_value = (*hexa(c), 1)
    br.inputs['Scale'].default_value = esc; br.inputs['Mortar Size'].default_value = .012; br.inputs['Mortar Smooth'].default_value = .3; br.inputs['Brick Width'].default_value = .24; br.inputs['Row Height'].default_value = .085
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], br.inputs[0]); nt.links.new(br.outputs[0], b.inputs[0]); bp.invert = True; bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .012; nt.links.new(br.outputs[1], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .8; return m

# ── piezas
def liga(o, padre=None, loc=(0, 0, 0), rot=(0, 0, 0), esc=1):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [rad(a) for a in rot]; o.scale = (esc,) * 3 if isinstance(esc, (int, float)) else esc
    if padre: o.parent = padre
    return o
def vacio(padre=None, loc=(0, 0, 0), rot=(0, 0, 0), esc=1): return liga(bpy.data.objects.new('g', None), padre, loc, rot, esc)
def de_bm(bm, m, suave=True, ang=40, **k):
    me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if suave: me.shade_smooth(); me.set_sharp_from_angle(angle=rad(ang))
    return liga(bpy.data.objects.new('o', me), **k)
def caja(w, d, h, m, r=.01, seg=3, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); r = min(r, w / 2.02, d / 2.02, h / 2.02)
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    return de_bm(bm, m, **k)
def placa(w, h, d, m, r=.05, b=.01, seg=8, **k): # tablero de esquinas redondas, de pie (cara hacia -Y)
    pts = []; r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(seg + 1): a = rad(a0 + 90 * i / seg); pts.append((cx + r * cos(a), cz + r * sin(a)))
    return extruye(pts, d, m, b, **k)
def extruye(pts, d, m, b=.01, ang=35, **k):
    bm = bmesh.new(); vs = [bm.verts.new((x, d / 2, z)) for x, z in pts]; f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f]); nv = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.translate(bm, vec=(0, -d, 0), verts=nv); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).y) < 1e-6], offset=b, segments=3, profile=.5, affect='EDGES', clamp_overlap=True)
    return de_bm(bm, m, ang=ang, **k)
def bola(r, m, seg=32, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg * 2 // 3, radius=r); return de_bm(bm, m, ang=180, **k)
def cil(r1, r2, h, m, b=.004, seg=40, **k):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=max(r2, 1e-4), depth=h)
    if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len([f for f in e.link_faces if len(f.verts) > 4]) == 1], offset=b, segments=3, profile=.5, affect='EDGES')
    return de_bm(bm, m, ang=35, **k)
def torno(perfil, m, seg=48, ang=50, **k): # perfil [(radio, z)]
    bm = bmesh.new(); A = [[bm.verts.new((r * cos(2 * pi * i / seg), r * sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in perfil]
    for a, b in zip(A, A[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    for q in (A[0], A[-1]): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm, m, ang=ang, **k)
def aro(R, r, m, seg=48, arco=360, **k): return tubo([(R * cos(rad(a)), R * sin(rad(a)), 0) for a in [arco * i / seg for i in range(seg + (arco < 360))]], [r] * (seg + (arco < 360)), m, cierra=arco >= 360, **k)
def tubo(pts, rs, m, cierra=False, res=5, **k):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res; cu.use_fill_caps = True; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cierra; s.use_smooth = True; cu.materials.append(m)
    o = bpy.data.objects.new('t', cu); mueve(o, pts, rs); return liga(o, **k)
def mueve(o, pts, rs=None):
    s = o.data.splines[0]
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); 
    if rs is not None:
        for i, r in enumerate(rs): s.points[i].radius = r
def curva(pts, n_=16): # catmull-rom
    p = [V(x) for x in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; r = []; K = len(p) - 3
    for i in range(n_ + 1):
        u = i / n_ * K; j = min(int(u), K - 1); f = u - j; a, b, c, d = p[j:j + 4]; r.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return r
def loft(an, m, seg=40, tapa=True, exp=2.3, sub=True, **k): # anillos (z, ancho, fondo, dy[, dx])
    if sub: # más anillos con curva suave
        q = curva([(a[1], a[2], a[3] if len(a) > 3 else 0) for a in an], len(an) * 5); z = curva([(a[0], a[4] if len(a) > 4 else 0, 0) for a in an], len(an) * 5); an = [(b.x, a.x, a.y, a.z, b.y) for a, b in zip(q, z)]
    bm = bmesh.new(); A = []
    for a in an:
        zz, w, d = a[:3]; dy = a[3] if len(a) > 3 else 0; dx = a[4] if len(a) > 4 else 0; f = []
        for i in range(seg): u = 2 * pi * i / seg; c, s = cos(u), sin(u); f.append(bm.verts.new((dx + w * abs(c) ** (2 / exp) * (1 if c >= 0 else -1), dy + d * abs(s) ** (2 / exp) * (1 if s >= 0 else -1), zz)))
        A.append(f)
    for a, b in zip(A, A[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    if tapa: [bm.faces.new(q) for q in (A[0], A[-1])]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm, m, ang=60, **k)
TI = {}
def tinta(m): # letra oscura sobre tarjeta: sin brillo y más honda, para que el sol no la lave
    if m not in TI:
        b = m.node_tree.nodes.get('Principled BSDF'); v = lambda k: b.inputs[k].default_value; c = v('Base Color')[:]; es = b and v('Emission Strength') * max(v('Emission Color')[:3]) < .01 and v('Metallic') < .3 and v('Coat Weight') < .1 and v('Alpha') > .99 and .3 * c[0] + .6 * c[1] + .1 * c[2] < .30
        TI[m] = M('#000000', 1., unico=True) if es else m
        if es: q = TI[m].node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*[x * .38 for x in c[:3]], 1); q.inputs['Specular IOR Level'].default_value = 0
    return TI[m]
def flota(g): # tarjeta que flota: no echa sombra en el piso
    g.visible_shadow = False; [flota(h) for h in g.children]
def letra(s, tam, m, d=.01, b=.002, al='CENTER', peso='Bold', linea=1., **k): # texto con relieve, de pie, mirando a -Y
    if peso not in FONT: FONT[peso] = bpy.data.fonts.load(os.path.join(AQUI, f'Poppins-{peso}.ttf'))
    c = bpy.data.curves.new('x', 'FONT'); c.body = s; c.font = FONT[peso]; c.size = tam; c.extrude = d / 2; c.bevel_depth = b; c.bevel_resolution = 1; c.align_x = al; c.align_y = 'CENTER'; c.space_line = linea; c.materials.append(tinta(m)); o = bpy.data.objects.new('x', c); r = k.pop('rot', (0, 0, 0)); return liga(o, rot=(90 + r[0], r[1], r[2]), **k)
def lamina_r(w, h, m, r=.115, **k): # como lamina, con esquinas redondas (pantallas de teléfono)
    me = bpy.data.meshes.new('p'); P_ = [(sx * (w / 2 - r) + r * cos(rad(a0 + a)), 0, sz * (h / 2 - r) + r * sin(rad(a0 + a))) for sx, sz, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for a in range(0, 91, 15)]; me.from_pydata(P_, [], [tuple(range(len(P_)))]); u = me.uv_layers.new(); [setattr(u.data[i], 'uv', (x / w + .5, z / h + .5)) for i, (x, _, z) in enumerate(P_)]; me.materials.append(m); return liga(bpy.data.objects.new('p', me), **k)
def lamina(w, h, m, **k): # imagen de pie, mirando a -Y, con uv
    me = bpy.data.meshes.new('p'); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); 
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
    me.materials.append(m); return liga(bpy.data.objects.new('p', me), **k)
def uv(o, x0, y0, x1, y1):
    for d, q in zip(o.data.uv_layers[0].data, ((x0, y0), (x1, y0), (x1, y1), (x0, y1))): d.uv = q
def piso(m, tam=60, z=0, **k):
    me = bpy.data.meshes.new('p'); s = tam / 2; me.from_pydata([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], [], [(0, 1, 2, 3)]); me.materials.append(m); return liga(bpy.data.objects.new('p', me), **k)
def luz(loc, mira, w, tam=2., c='#fff', tipo='AREA', tamy=None, padre=None, refl=True):
    d = bpy.data.lights.new('l', tipo); d.energy = w; d.color = hexa(c)
    if tipo == 'AREA': d.size = tam; d.shape = 'RECTANGLE' if tamy else 'DISK'; d.size_y = tamy or tam
    elif tipo == 'SUN': d.angle = rad(tam)
    else: d.shadow_soft_size = tam
    if tipo == 'SPOT': d.spot_size = rad(tamy or 60); d.spot_blend = .6
    o = liga(bpy.data.objects.new('l', d), padre, loc); o.visible_glossy = refl; o.visible_camera = False; o.rotation_euler = (V(mira) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def cielo(c='#8890c0', f=.5, arriba=None): # color parejo o degradado (abajo c, arriba)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; b.inputs[0].default_value = (*hexa(c), 1); b.inputs[1].default_value = f
    if arriba:
        tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs[0]); rp.color_ramp.elements[0].color = (*hexa(c), 1); rp.color_ramp.elements[1].color = (*hexa(arriba), 1); rp.color_ramp.elements[1].position = .55
    return b
class Camara:
    def __init__(s, lente=50, f=None): s.d = bpy.data.cameras.new('c'); s.o = liga(bpy.data.objects.new('c', s.d)); s.d.lens = lente; s.d.sensor_fit = 'VERTICAL'; s.d.sensor_height = 36; bpy.context.scene.camera = s.o; s.f = f; s.d.dof.use_dof = bool(f); s.d.dof.aperture_fstop = f or 8
    def __call__(s, loc, mira, lente=None, foco=None, giro=0):
        s.o.location = loc; q = (V(mira) - V(loc)).to_track_quat('-Z', 'Y'); s.o.rotation_euler = (q @ Euler((0, 0, rad(giro))).to_quaternion()).to_euler(); s.d.dof.focus_distance = (V(foco or mira) - V(loc)).length
        if lente: s.d.lens = lente
def horneado(o): # aplica modificadores
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def funde(obs, m, voxel=.006, lisa=4, **k): # varias piezas en una sola superficie orgánica
    bm = bmesh.new()
    for o in obs:
        t = o.data.copy(); t.transform(Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)); bm.from_mesh(t); bpy.data.objects.remove(o)
    o = de_bm(bm, m, ang=180, **k); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    if lisa: s = o.modifiers.new('s', 'SMOOTH'); s.iterations = lisa; s.factor = .5
    bpy.context.view_layer.update(); horneado(o); o.data.shade_smooth(); return o
def borra(o):
    for h in list(o.children): borra(h)
    bpy.data.objects.remove(o)
def ve(o, si=True): # muestra u oculta con todo lo que cuelga
    o.hide_render = not si
    for h in o.children: ve(h, si)
