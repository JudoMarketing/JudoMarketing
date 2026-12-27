"""Engranajes de la casa (judo-behind-3d-en/engrane.js) para Blender: diente corto, ancho y plano; engranan de verdad."""
from base import *
def perfil(n, p):
    ADD, DED, HT, HP, HR = .21, .28, .13, .19, .27; rp = n * p / (2 * pi); rt, rr, A = rp + ADD * p, rp - DED * p, 2 * pi / n; pts = []; add = lambda a, r: pts.append((cos(a) * r, sin(a) * r)); an = lambda h, r: h * p / r
    for k in range(n):
        c = k * A
        for q in range(2): add(c - A / 2 + (A / 2 - an(HR, rr)) * q / 2, rr)
        for h, r, s in ((HR, rr, -1), (HP, rp, -1), (HT, rt - .03 * p, -1), (HT * .8, rt, -1), (HT * .8, rt, 1), (HT, rt - .03 * p, 1), (HP, rp, 1), (HR, rr, 1)): add(c + s * an(h, r), r)
    return pts, rp, rr
def fase(nB, nA, a, d): return d + pi + nA / nB * (d - a) + pi / nB
def rueda(n, p, m, m2, hondo=.10, **k): # llanta dentada + maza + rayos
    g = vacio(**k); pts, rp, rr = perfil(n, p); bm = bmesh.new(); ri = rr - .055; N_ = len(pts); f = [bm.verts.new((x, -hondo / 2, z)) for x, z in pts]; b = [bm.verts.new((x, hondo / 2, z)) for x, z in pts]; fi = [bm.verts.new((ri * cos(math.atan2(z, x)), -hondo / 2, ri * sin(math.atan2(z, x)))) for x, z in pts]; bi = [bm.verts.new((v.co.x, hondo / 2, v.co.z)) for v in fi]
    for i in range(N_): j = (i + 1) % N_; [bm.faces.new(q) for q in ((f[i], b[i], b[j], f[j]), (f[i], f[j], fi[j], fi[i]), (b[i], bi[i], bi[j], b[j]), (fi[i], fi[j], bi[j], bi[i]))]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); de_bm(bm, m, ang=25, padre=g); r = 5 if n > 18 else 4
    for i in range(r): a = 2 * pi * i / r; caja(ri - .05, hondo * .55, .055, m, .012, padre=g, loc=(cos(a) * (ri + .03) / 2, 0, sin(a) * (ri + .03) / 2), rot=(0, -math.degrees(a), 0))
    cil(.088, .088, hondo * 1.35, m2, .012, padre=g, rot=(90, 0, 0)); cil(.034, .034, hondo * 1.7, m, .008, padre=g, rot=(90, 0, 0)); [cil(.011, .011, hondo * 1.5, m, .003, 12, padre=g, loc=(.062 * cos(i * pi / 3), 0, .062 * sin(i * pi / 3)), rot=(90, 0, 0)) for i in range(6)]; return g, rp
