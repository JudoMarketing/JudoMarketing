// Escenas 4 (moto no, auto no, van sí) y 5 (las cajas saltan como palomitas).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, blinkAt } from "./kit.js";
import { moto, auto, caja0, palmera, alcanzar } from "./drf-kit.js";
import { PI, V3, vanCarga, VAN, suave, camaraC, cuadro, rebote, humo, parpadea } from "./van-kit.js";
import { escenario, brinca, viaje, cajita, fila } from "./barrio.js";
import { grande, chico, vivo } from "./v2-muelle.js";
import { ninjaDR } from "./ninja.js";
import { W, F, S } from "./tiempo.js";

export function cabe() {
  const st = escenario("dia", { sombra: 10, suelo: "#e6ddcc" }), { scene, camera } = st; st.key.position.set(-3, 12, 10);
  const XM = -5.4, XA = 0, XV = 5.6, T0 = S.cabe, T1 = S.palomitas; fila(scene, -15, 9, 6.4, -26);
  const g = new THREE.Group(); const mt = moto(); mt.rotation.y = PI / 2 - 0.25; g.add(mt); g.position.set(XM, 0, 0); scene.add(g);
  const ga = new THREE.Group(), au = auto(); au.rotation.y = PI / 2 - 0.45; ga.add(au); ga.position.set(XA, 0, 0); ga.scale.setScalar(1.12); scene.add(ga); const R0 = au.userData.ruedas.map((r) => [r, r.position.clone(), Math.sign(r.position.x)]), cha = au.children.filter((c) => !au.userData.ruedas.includes(c)).map((c) => [c, c.position.y]);
  const v = vanCarga(); v.rotation.y = PI; scene.add(v); const V = v.userData;
  const a = grande(), b = chico(), A = a.userData, B = b.userData; scene.add(a); const m2 = moto(), gm = new THREE.Group(); gm.add(m2); gm.position.set(XV + 1.68, 0, 0.75); gm.rotation.y = -0.95; scene.add(gm); b.userData.s = 0.92; b.position.set(0, 0.92, -0.38); b.scale.setScalar(0.92); gm.add(b);
  const nj = ninjaDR(); nj.position.set(XV - 1.7, 0, 0.9); nj.rotation.y = 0.12; scene.add(nj); const hs = [[XM, 0], [XA, 0], [XV, 1.2]].map(([x, z], i) => { const h = humo(26, 5 + i, "#fffaf0"); h.position.set(x, 0, z); scene.add(h); return h; });
  const TM = W(5, 1) + 0.16, TJ = W(5, 2) + 0.12, TA = W(5, 3) + 0.24, TS = F(5) - 0.02, TE = TS + 0.5, TP = W(6, 1) - 0.02, TV0 = W(5, 4) - 0.3, TV = F(5) - 0.32, ZV = -2.6;
  const q = (x, o = {}) => cuadro({ z: 0, y0: 0, px0: 1275, y1: 2.6, px1: 640, x, px: 520, alto: 1.7, ...o }), K = [q(XM, { ang: -0.05 }), q(XM), q(XA), q(XA, { px1: 600 }), q(XV, { y1: 3.2, px1: 705, alto: 1.8 }), q(XV, { y1: 3.2, px1: 680, alto: 1.8 })];
  // Manos delante de los ojos: el brazo es corto para esa cabeza, así que se estira un poco mientras tapa.
  const EST = 0.42, brz = nj.userData.arms, tapa = { bend: 0.14, nod: 0.3, look: 0 }; for (const s of [-1, 1]) brz[s].sh.scale.setScalar(1 + EST); nj.pose(tapa); nj.updateMatrixWorld(true);
  const oj = nj.userData.eyes.map((e) => e.eye.getWorldPosition(V3())), fr = V3(0, 0, 1).applyQuaternion(nj.userData.head.getWorldQuaternion(new THREE.Quaternion()));
  for (const s of [-1, 1]) { const o = oj.reduce((a, b) => (s * nj.worldToLocal(a.clone()).x > s * nj.worldToLocal(b.clone()).x ? a : b)), e = alcanzar(nj, s, o.clone().addScaledVector(fr, 0.15), fr.clone().negate(), tapa, { wN: 6, dedosDir: V3(-s * 0.5, 0.85, 0), wD: 0.6 }); if (e > 0.08) console.warn(`mano al ojo a ${e.toFixed(2)}`); }
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      // Moto: cae encima y la aplasta como acordeón, en tres tiempos.
      const ap = 0.56 * seg(t, TM, TM + 0.1, E.in) - 0.0 + 0.1 * rebote(t, TM + 0.1, 0.6, 1, 26) - 0.5 * seg(t, TJ, TJ + 0.16, E.outBack); g.scale.set(1.25 * (1 + ap * 0.5), 1.25 * (1 - ap), 1.25 * (1 + ap * 0.2)); mt.userData.girar(0.5 * ap * Math.sin(t * 26));
      // Auto: el techo se hunde y las cuatro ruedas se abren.
      const hu = seg(t, TA, TA + 0.12, E.in), ab = seg(t, TA + 0.04, TA + 0.2, E.outBack), sub = 0.6 * seg(t, TS, TS + 0.2, E.outBack), kk = hu * (1 - sub); for (const [c, y] of cha) c.position.y = y - 0.12 * kk; for (const [r, p, s] of R0) { r.position.set(p.x + s * 0.26 * ab, lerp(p.y, 0.2, ab), p.z); r.rotation.set(0, 0, s * 0.95 * ab); } ga.scale.y = 1.12 * (1 - 0.46 * kk - 0.05 * rebote(t, TA + 0.1, 0.5, 1, 26));
      const yM = 1.16, zM = 0.5, AL = 1.36, yA = AL * 1.12, syA = 1.12 * (1 - 0.46 * kk), techo = AL * syA - 0.05, e0 = clamp((t - T0 - 0.08) / (TM - T0 - 0.08));
      if (t < TM) { a.position.set(XM, lerp(5.4, yM, e0 * e0), zM); a.rotation.y = lerp(-0.5, 0.05, e0); }
      else if (t < TJ - 0.16) { a.position.set(XM, yM * (1 - ap) + 0.02, zM); a.rotation.y = 0.05; vivo(a, t); }
      else if (t < TA + 0.5) { const k = brinca(a, t, TJ, [XM, yM * 0.4, zM], [XA, yA, 0.1], 0.75, TA - TJ, 0, 0.05, 0.1); if (k >= 1) a.position.y = techo; }
      else if (t < TS - 0.16) { a.position.set(XA, techo, 0.1); a.rotation.y = 0.1; vivo(a, t); a.scale.set(1, 1, 1); }
      else { viaje(a, t, TS, TE - TS, [[XA, AL * 1.12 * 0.54 - 0.05, 0.1], [XV - 2.7, 1.45, 2.4], [XV, VAN.y0 + 0.12, 1.55], [XV, VAN.y0 + 0.02, ZV + 1.9]], [0, 0.46, 0.78, 1], [0.22, 0.2, 0.03], { ry: 0.1, ry1: 0, meneo: 0.15 }); }
      const go = rebote(t, TM + 0.02, 0.4, 0.12, 24); A.aplastar(go);
      const tr = seg(t, TA + 0.35, TA + 0.55) * (1 - seg(t, TS - 0.2, TS)), ok = seg(t, TP, TP + 0.2); A.animo(t < TM ? 1 : t < TJ - 0.1 ? lerp(1, -0.7, seg(t, TM + 0.06, TM + 0.2)) : t < TA ? 0.8 : lerp(lerp(0.6, -1, tr), 1, seg(t, TS - 0.1, TS))); A.boca(0.7 * (t < TM ? 1 : 0) + 0.9 * seg(t, TP + 0.35, TP + 0.5) * (0.7 + 0.3 * Math.sin(t * 9)) + 0.6 * seg(t, TS, TS + 0.1) * (1 - seg(t, TE, TE + 0.05)));
      A.brazos(t < TM ? 0.9 : t < TS ? 0.12 + 0.5 * tr * Math.abs(Math.sin((t - TA) * 3)) : lerp(0.95, 0.9 + 0.1 * Math.sin(t * 13), ok) * (t > TE && t < TP ? 0.15 : 1)); A.mirar(t < TM ? 0 : t < TJ - 0.1 ? 0 : t < TA ? 0.6 : t < TS ? 0.1 : t < TP ? -0.5 : lerp(-0.5, 0.2, ok), t < TM ? -0.4 : t < TS ? -0.35 * (1 - tr) : 0); A.parpado(t > TE - 0.12 && t < TP ? 1 - seg(t, TP - 0.14, TP) : parpadea(t, [TM + 0.45, TA + 0.4, TP + 0.7], 0.16));
      hs[0].userData.poner(clamp((t - TM) / 0.45), 2.6, 0.12); hs[1].userData.poner(clamp((t - TA) / 0.5), 2.7, 0.12); hs[2].userData.poner(clamp((t - TV + 0.1) / 0.6), 1.7, 0.25);
      // La van entra en reversa y abre.
      const kv = seg(t, TV0, TV, E.out), z = lerp(-14, ZV, kv); v.position.set(XV, 0, z); V.rodar(-z); V.puertas(1.58 * seg(t, TV - 0.04, TV + 0.2, E.out)); V.interior(0.9 * seg(t, TV, TV + 0.2)); const me = rebote(t, TE, 0.6, 0.05, 20); v.position.y = -Math.abs(me) * 0.9; v.rotation.x = me * 0.3; if (t > TE) a.position.y += v.position.y;
      // Todos se tapan los ojos, espían y celebran.
      const ta = seg(t, TS - 0.02, TS + 0.2) * (1 - seg(t, TP + 0.02, TP + 0.28)), ce = seg(t, TP + 0.3, TP + 0.5, E.outBack); for (const s of [-1, 1]) brz[s].sh.scale.setScalar(1 + EST * ta); const T = (n, a) => lerp(a, tapa[n] ?? 0, ta); nj.pose({ y: 0.16 * Math.abs(Math.sin((t - TP) * 8)) * ce, bend: T("bend", 0), nod: T("nod", 0), look: T("look", 0.75 * (1 - 0.6 * ce)), shLx: T("shLx", -0.1 - 2.5 * ce), shRx: T("shRx", -0.1 - 2.5 * ce), shLy: T("shLy", 0), shRy: T("shRy", 0), shLz: T("shLz", 0.35 + 0.1 * ce), shRz: T("shRz", 0.35 + 0.1 * ce), elL: T("elL", -0.5 + 0.3 * ce), elR: T("elR", -0.5 + 0.3 * ce), blink: Math.max(ta, blinkAt(t, 3)) }); nj.userData.ojosFelices(ce); nj.userData.viento(0.35, t);
      B.parpado(ta); B.brazos(lerp(0.35, 0.95, Math.max(ta, ce)) + 0.08 * ce * Math.sin(t * 14)); B.animo(lerp(0.2, 1, ce)); B.boca(0.8 * ce); B.mirar(-0.7 * (1 - 0.6 * ce), 0.3); vivo(b, t, 1); gm.position.y = 0.1 * Math.abs(Math.sin((t - TP) * 8 + 1)) * ce;
      camaraC(camera, t, [[T0 - 0.1, K[0]], [TJ, K[1]], [TA, K[2]], [TS - 0.05, K[3]], [TE + 0.02, K[4]], [TP, K[4]], [T1 + 0.2, K[5]]]);
      camera.position.y += 0.05 * Math.sin(t * 60) * (rebote(t, TM, 0.25, 1, 0.0001) ? 1 : 0) * 0 ;
    },
  };
}

export function palomitas() {
  const st = escenario("dia", { sombra: 11, suelo: "#e6ddcc" }), { scene, camera } = st; st.key.position.set(-4, 13, 10); fila(scene, -17, 9, 6.4, -26, 7); const T0 = S.palomitas, T1 = S.abanico, ZR = -1.2, XS = [-2.9, 0, 2.9];
  const vs = XS.map((x, i) => { const v = vanCarga(); v.rotation.y = PI; v.position.set(x, 0, ZR - 3); v.userData.puertas(2.4); v.userData.interior(1.5); scene.add(v); return v; });
  const r = prng(21), cs = []; for (let i = 0; i < 26; i++) { const c = cajita(i, { w: 0.54 + (i % 3) * 0.05, h: 0.5 + (i % 4) * 0.03, d: 0.56 }), lado = i % 2 ? 2 : 0, n = Math.floor(i / 2), fila_ = Math.floor(n / 3), celda = (n * 7) % 16, p = [(lado ? 1 : -1) * (0.86 + (celda % 4) * 0.74 + (r() - 0.5) * 0.06), 0, 0.72 + Math.floor(celda / 4) * 0.76 + (r() - 0.5) * 0.06]; const pila = [...Array(fila_ % 3)].reduce((s, _, j) => s + 0.51 + ((i - 6 * (j + 1)) % 4) * 0.03, 0), q = [XS[lado] - 0.7 + (n % 3) * 0.7, VAN.y0 + 0.02 + pila, ZR - 0.5 - Math.floor(fila_ / 3) * 0.7]; cs.push({ c, p, q, t0: T0 + 0.1 + i * 0.066, h: 1.0 + r() * 0.9, g: r() > 0.5 ? 1 : -1, ry: (r() - 0.5) * 0.22, f: r() * 6 }); scene.add(c); }
  const a = grande(), b = chico(), A = a.userData, B = b.userData; b.userData.s = 0.84; b.scale.setScalar(0.84); scene.add(a, b); const pa = [0, VAN.y0 + 0.02, ZR - 0.75], pb = [0, 0, 2.7], TB = T1 - 1.0; const nj = ninjaDR(); nj.visible = false; scene.add(nj);
  const K0 = cuadro({ z: 1.5, y0: 0, px0: 1205, y1: 3.2, px1: 690, x: 0, px: 530, alto: 3.6 }), K1 = cuadro({ z: 1.5, y0: 0, px0: 1212, y1: 3.2, px1: 670, x: 0, px: 530, alto: 3.4 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      for (const o of cs) { const k = viaje(o.c, t, o.t0, 0.56, [o.p, [o.q[0], o.q[1] + 0.05, ZR + 0.5], o.q], [0, 0.72, 1], [o.h, 0.02], { ry: o.ry, ry1: 0, meneo: 0.3 * o.g }); if (k <= 0) { const y = 0.22 * Math.abs(Math.sin(t * 9 + o.f)); o.c.position.y = y; } }
      vs.forEach((v, i) => { v.position.y = -0.03 * Math.abs(Math.sin(t * 22 + i)) * (i === 1 ? 0.2 : 1); });
      const es = seg(t, TB - 0.4, TB - 0.12) * (1 - seg(t, TB + 0.3, TB + 0.5)); a.position.set(pa[0], pa[1], pa[2]); vivo(a, t); A.animo(1); A.brazos(0.35 + 0.6 * seg(t, TB - 0.2, TB + 0.1));  A.mirar(0, lerp(-0.5, 0.7, seg(t, TB, TB + 0.35))); A.boca(0.8 * es);
      // El pequeño se busca la etiqueta por todos lados; el grande lo sube al final.
      const k = viaje(b, t, TB, 0.46, [pb, [0, pa[1] + 1.52, ZR + 0.45], [0, pa[1] + 1.5, pa[2] + 0.1]], [0, 0.74, 1], [1.0, 0], { meneo: 0.2 }); if (k <= 0) { b.position.y = 0.1 * Math.abs(Math.sin(t * 11)); b.rotation.y = 0.75 * Math.sin((t - T0) * 6.5); b.rotation.z = 0.12 * Math.sin((t - T0) * 6.5 + 1); } else b.rotation.z = 0; B.mirar(0.9 * Math.sin((t - T0) * 6.5), -0.8 * (1 - k)); B.animo(lerp(-0.7, 1, seg(t, TB, TB + 0.1))); B.brazo(1, 0.4 + 0.4 * Math.sin(t * 9)); B.brazo(-1, 0.4 - 0.4 * Math.sin(t * 9)); B.boca(k > 0 ? 0.9 : 0.4);
      nj.rotation.y = 0.2; nj.pose({ y: 0.02 * Math.sin(t * 6), shLx: -2.4, shRx: -2.4 + 1.2 * Math.sin(t * 10), shLz: 0.35, shRz: 0.35, elL: -0.3 + 0.5 * Math.sin(t * 10), elR: -0.4, blink: blinkAt(t, 1) }); nj.userData.ojosFelices(1); nj.userData.viento(0.4, t);
      camaraC(camera, t, [[T0 - 0.1, K0], [T1 + 0.2, K1]]);
    },
  };
}
