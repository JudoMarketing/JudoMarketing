// Escenas 6 (la nevera de los Pérez), 7 (el buzón), 8 (la calle de Rosa) y las llegadas de la 9.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, blinkAt, toy, walk } from "./kit.js";
import { clienta, caja0, palmera, textoTex, calco } from "./drf-kit.js";
import { PI, V3, luz, vanCarga, VAN, camion, nave, suave, camaraC, cuadro, rebote, humo, parpadea, salto } from "./van-kit.js";
import { nevera as neveraCara, sofa, paquete } from "./dulce.js";
import { escenario, brinca, cajita, casa, mata, pasto, fila, buzon as buzonCara } from "./barrio.js";
import { grande, chico, vivo } from "./v2-muelle.js";
import { ninjaDR } from "./ninja.js";
import { W, F, S } from "./tiempo.js";
// Pone un vehículo con su parte de atrás en p, mirando hacia dir (dx, dz). largo: del centro a la cola.
function cola(v, p, dir, largo) { const l = Math.hypot(...dir), dx = dir[0] / l, dz = dir[1] / l; v.rotation.y = Math.atan2(-dx, -dz); v.position.set(p[0] - dx * largo, 0, p[1] - dz * largo); return (f) => [p[0] - dx * f, p[1] - dz * f]; }

export function nevera() {
  const st = escenario("tarde", { sombra: 9, suelo: "#d9d0c0" }), { scene, camera } = st, T0 = S.nevera, T1 = S.buzon; pasto(scene, 1.2, -1.2, 9, 5.4, -0.01); scene.add(at(mesh(G.box(1.5, 0.05, 4.4, 0.02), mat("#f3eadb", { r: 0.95 })), 1.0, 0.02, 0.2)); fila(scene, -14, 8, 6.6, -22, 3);
  const cs = casa({ px: 0.0, pared: "#cfeee2", techo: "#ef8a5a", puerta: "#ff7a3d", w: 5.6 }); cs.position.set(1.0, 0, -4.2); scene.add(cs); for (const [x, z] of [[-1.3, -2.1], [3.3, -2.0]]) scene.add(mata(x, z, 1.1)); const pl = palmera({ alto: 5.4, semilla: 5 }); pl.position.set(4.0, 0, -2.6); scene.add(pl);
  const v = vanCarga(), V = v.userData; scene.add(v); const en = cola(v, [-1.05, 1.35], [0.86, 0.5], 3.04); V.puertas(1.38); V.interior(1.3);
  const n = neveraCara({ etiqueta: "PARA: LOS PÉREZ" }), N = n.userData; scene.add(n); const a = grande(), b = chico(), A = a.userData, B = b.userData; scene.add(a, b); const e2 = en(2.6), e1 = en(1.3); a.position.set(e2[0], VAN.y0 + 0.02, e2[1]); a.rotation.y = 0.95; b.position.set(e1[0] - 0.28, VAN.y0 + 0.02, e1[1] + 0.35); b.rotation.y = 0.8;
  const fam = [[toy({ shirt: "#f2b632", pants: "#3b5b8c", hair: "short", hairColor: "#2a1a12" }), 3.45, 0.15, 1], [clienta({ camisa: "coral", pelo: "#5a3520" }), 2.65, -0.75, 0.96], [toy({ shirt: "#7ac74f", pants: "#8a5a34", hair: "tufts", hairColor: "#2a1a12" }), 2.55, 0.85, 0.66]].map(([m, x, z, s], i) => { m.scale.setScalar(s); m.position.set(x, 0.02, z); scene.add(m); return [m, x, z, s, i]; }), hu = humo(28, 8, "#fff6e6"); hu.position.set(1.0, 0.05, -0.6); scene.add(hu); const h1 = humo(20, 3, "#fff6e6"); h1.position.set(0.1, 0, 1.0); scene.add(h1);
  const J1 = W(8, 3) - 0.32, L1 = J1 + 0.46, J2 = L1 + 0.12, L2 = W(8, 7) - 0.02, p0 = en(0.62), P0 = [p0[0], VAN.y0 + 0.02, p0[1]], P1 = [0.1, 0.03, 1.0], P2 = [1.15, 0.05, -0.6];
  const K0 = cuadro({ z: 0.8, y0: 0, px0: 1285, y1: 3.0, px1: 640, x: -0.1, px: 520, alto: 1.8 }), K1 = cuadro({ z: 0.4, y0: 0, px0: 1290, y1: 3.0, px1: 660, x: 1.3, px: 520, alto: 1.9 }), K2 = cuadro({ z: 0.2, y0: 0, px0: 1300, y1: 3.0, px1: 630, x: 1.6, px: 520, alto: 1.8 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      let k = 0; if (t < L1 + 0.02) { k = brinca(n, t, J1, P0, P1, 1.0, L1 - J1, 0, 0.7, 0.3); } else k = brinca(n, t, J2, P1, P2, 1.7, L2 - J2, 1, 0.3, 0.0); if (t < J1 - 0.2) { vivo(n, t); n.position.y += 0.07 * Math.abs(Math.sin(t * 8)); }
      N.animo(1); N.brazos(t < J1 ? 0.45 + 0.4 * Math.sin(t * 12) : t < L2 ? 0.95 : 0.85 + 0.12 * Math.sin(t * 13)); N.boca(t < J1 ? 0.55 : 0.9); N.mirar(t < J1 ? 0.4 : 0, 0.1); N.parpado(parpadea(t, [T0 + 0.5, L2 + 0.4], 0.16));
      const re = clamp((t - L2) / 0.4), al = seg(t, L1 - 0.3, L1), fe = seg(t, L2 + 0.02, L2 + 0.14); fam.forEach(([m, x, z, s, i]) => { m.position.y = 0.02 + (re < 1 ? (0.62 - 0.1 * i) * 4 * re * (1 - re) : 0) + 0.1 * Math.abs(Math.sin((t - L2 - 0.4) * 9 + i)) * (re >= 1 ? 1 : 0); m.rotation.y = x < 1 ? 0.55 : -0.55; m.pose({ shLx: lerp(-0.2, -2.6, Math.max(al * 0.5, fe)), shRx: lerp(-0.2, -2.6, Math.max(al * 0.5, fe)), shLz: 0.3 + 0.12 * Math.sin(t * 12 + i), shRz: 0.3 - 0.12 * Math.sin(t * 12 + i), elL: -0.5 + 0.3 * fe, elR: -0.5 + 0.3 * fe, smile: 1 + 0.2 * fe, brow: 0.05 * al, nod: -0.05, blink: blinkAt(t, i + 1) }); });
      hu.userData.poner(clamp((t - L2) / 0.6), 1.7, 0.35); h1.userData.poner(clamp((t - L1) / 0.5), 1.1, 0.25); cs.userData.puerta(seg(t, T0 + 0.1, T0 + 0.6)); vivo(a, t); vivo(b, t, 1); A.animo(1); B.animo(0.2); A.mirar(0.3, 0.1); B.mirar(0.5, 0.2); B.brazos(0.3 + 0.4 * seg(t, L1, L1 + 0.2) + 0.1 * Math.sin(t * 12)); v.position.y = -Math.abs(rebote(t, J1, 0.5, 0.05, 20));
      camaraC(camera, t, [[T0 - 0.1, K0], [J1, K0], [L2 - 0.1, K1], [T1 + 0.2, K2]]);
    },
  };
}

export function buzon() {
  const st = escenario("dia", { sombra: 10, suelo: "#e0d7c7" }), { scene, camera } = st, T0 = S.buzon, T1 = S.calle; st.key.position.set(-3, 11, 10);
  // La tienda de muebles.
  const g = new THREE.Group(); g.position.set(0.6, 0, -4.4); scene.add(g); g.add(at(mesh(G.box(9.5, 4.3, 3, 0.1), mat("#ffd9a8", { r: 0.9 })), 0, 2.15, -1.5), at(mesh(G.box(9.8, 0.3, 3.2, 0.06), mat("#ffffff", { r: 0.8 })), 0, 4.35, -1.5)); for (const x of [-3.1, 2.6]) { g.add(at(mesh(G.box(3.1, 1.9, 0.1, 0.04), mat("#ffffff", { r: 0.7 })), x, 1.45, 0.02), at(mesh(G.box(2.85, 1.66, 0.12, 0.03), mat("#a9dbe8", { r: 0.35 })), x, 1.45, 0.03)); const s = sofa({ color: x < 0 ? "#e2764b" : "#f2b632", cojin: "#ffe3c2" }); s.userData.cara.g.visible = false; s.scale.setScalar(0.7); s.position.set(x, 0.62, 0.35); g.add(s); }
  for (let i = 0; i < 12; i++) { const t = at(mesh(G.box(0.8, 0.07, 1.1, 0.02), mat(i % 2 ? "#ffffff" : "#ff7a3d", { r: 0.8 })), -4.4 + i * 0.8, 2.72, 0.45); t.rotation.x = 0.35; g.add(t); } const le = calco(textoTex("MUEBLES", { w: 1024, h: 220, size: 190, color: "#ffffff", bg: "#1fa88a", radius: 60 }), 4.2, 0.9); le.position.set(-0.6, 3.55, 0.02); g.add(le); scene.add(at(mesh(G.box(24, 0.1, 5.4, 0.03), mat("#f1e8d9", { r: 0.95 })), 0, 0.0, -1.4));
  const bz = buzonCara(), BZ = bz.userData; bz.scale.setScalar(1.12); bz.position.set(-1.75, 0.04, 0.4); scene.add(bz); const so = sofa(), SO = so.userData; scene.add(so);
  const du = toy({ shirt: "#ffffff", pants: "#3a4660", apron: "#1fa88a", hair: "short", hairColor: "#3a2418" }); scene.add(du); const v = vanCarga(), V = v.userData; scene.add(v); const RP = [3.35, 0.75], DIR = [-0.78, 0.626], ng = [0.78, -0.626]; const hu = humo(26, 4, "#fffaf0"), he = humo(14, 9, "#d8f0c8"); scene.add(hu, he); const nj = ninjaDR(); scene.add(nj);
  const TL = W(9, 8) + 0.36, TE = W(9, 9) + 0.12, TC = TE + 0.62, TU = TC + 0.38, x0 = -1.75 + 0.76, Y0 = 0.42;
  const K0 = cuadro({ z: 0.8, y0: 0, px0: 1290, y1: 2.3, px1: 770, x: -0.15, px: 540, alto: 1.7 }), K1 = cuadro({ z: 0.8, y0: 0, px0: 1300, y1: 2.3, px1: 740, x: -0.2, px: 540, alto: 1.6 }), K2 = cuadro({ z: 0.8, y0: 0, px0: 1255, y1: 3.2, px1: 750, x: 0.8, px: 530, alto: 1.9 }), K3 = cuadro({ z: 0.8, y0: 0, px0: 1258, y1: 3.2, px1: 740, x: 0.8, px: 530, alto: 1.8 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      const em = (1 - seg(t, TL - 0.1, TL + 0.1)), fz = Math.sin((t - T0) * 11), em1 = Math.max(0, fz) * em, me = 0.62 + 0.1 * em1; // cuánto entra el sofá
      const kv = seg(t, TL - 0.75, TL, E.out), f = 12 * (1 - kv), en = cola(v, [RP[0] + ng[0] * f, RP[1] + ng[1] * f], DIR, 3.04); V.rodar(f); V.puertas(1.38 * seg(t, TL - 0.25, TL + 0.05, E.outBack)); V.interior(1.3);
      const in1 = cola(v, [RP[0] + ng[0] * f, RP[1] + ng[1] * f], DIR, 3.04)(1.42), k = clamp((t - TE) / (TC - TE)), A = [x0 + 1.3 - me, Y0, 0.42], B = [in1[0], VAN.y0 + 0.02, in1[1]];
      so.position.set(lerp(A[0], B[0], k), lerp(A[1], B[1], k) + 4 * 1.75 * k * (1 - k), lerp(A[2], B[2], k)); so.rotation.set(0, lerp(0, -PI * 2 + 0.45, E.inOut(k)), k > 0 && k < 1 ? 0.25 * Math.sin(k * PI) : 0.03 * fz * em); const q = rebote(t, TC, 0.45, 0.16, 22) + 0.05 * em1; so.scale.set(1 - 0.35 * q, 1 - q * (k >= 1 ? 1 : -1), 1);
      if (k <= 0) { SO.animo(-0.8); SO.boca(0.45 * em1); SO.mirar(0.3, 0.2); SO.parpado(0); } else { SO.animo(1); SO.boca(k < 1 ? 0.95 : 0.5); SO.mirar(-0.2, 0.1); SO.parpado(parpadea(t, [TC + 0.5], 0.16)); }
      // El buzón: se infla, escupe, queda aliviado y eructa.
      const in2 = seg(t, TE - 0.4, TE - 0.04) * (1 - seg(t, TE, TE + 0.07)), er = seg(t, TU, TU + 0.05) * (1 - seg(t, TU + 0.26, TU + 0.36)); BZ.hinchar(0.32 * (k > 0 ? 0 : 1) + 0.12 * em1 + 0.7 * in2 - 0.25 * rebote(t, TE, 0.5, 1, 24) + 0.35 * er); bz.rotation.z = 0.035 * fz * em + 0.16 * in2 - 0.1 * er; BZ.cara.animo(k > 0 ? 0.9 : -0.9); BZ.cara.mirar(k > 0 ? 0.2 : 0.8, 0); BZ.cara.parpado(k > 0 ? parpadea(t, [TE + 0.35], 0.2) + er * 0.9 : 0.35 * em1 + 0.9 * in2); BZ.cara.boca(k > 0 ? (er ? 1 : 0.0) : 0.75 * em1); he.position.set(-1.8, 0.95, 1.15); he.userData.poner(clamp((t - TU) / 0.6), 0.65, 0.7);
      hu.position.set(x0 + 0.3, 0.3, 0.4); hu.userData.poner(clamp((t - TE + 0.02) / 0.5), 1.1, 0.6);
      // El dueño empuja; se agacha cuando el sofá le pasa por encima; celebra.
      const ag = seg(t, TE - 0.14, TE) * (1 - seg(t, TC + 0.02, TC + 0.25)), fe = seg(t, TC + 0.15, TC + 0.35), xs = A[0] + 1.62, w = walk((t - T0) * 1.6, 0.6 * em); du.position.set(xs + 0.12 * (1 - em), 0.05 - 0.3 * ag + 0.13 * Math.abs(Math.sin((t - TC) * 9)) * fe, 0.6 + 0.35 * (1 - em)); du.rotation.y = lerp(-PI / 2, 0.15, seg(t, TC, TC + 0.25)); du.pose({ ...w, bend: 0.55 * em + 0.9 * ag, shLx: lerp(-1.5 * em - 2.3 * ag, -2.7, fe), shRx: lerp(-1.5 * em - 2.3 * ag, -2.7, fe), shLz: 0.18 + 0.2 * fe, shRz: 0.18 + 0.2 * fe, elL: -0.35, elR: -0.35, knL: (w.knL ?? 0) + 1.2 * ag, knR: (w.knR ?? 0) + 1.2 * ag, hipL: (w.hipL ?? 0) - 1.1 * ag, hipR: (w.hipR ?? 0) - 1.1 * ag, nod: -0.3 * em, smile: lerp(0.4, 1.25, fe), brow: 0.05 * fe, blink: Math.max(blinkAt(t, 2), 0.7 * em1) });
      nj.position.set(5.1, 0, 2.0); nj.visible = false; camaraC(camera, t, [[T0 - 0.1, K0], [TL - 0.75, K1], [TE - 0.02, K2], [T1 + 0.2, K3]]);
    },
  };
}
// ---------- la calle de Rosa ----------
function cuadra(hora) {
  const st = escenario(hora, { sombra: 10, suelo: "#cfe0b4" }), { scene } = st; const as = mesh(new THREE.PlaneGeometry(4.6, 90), mat("#8f959e", { r: 0.95 }), false); as.rotation.x = -PI / 2; as.position.set(-3.4, 0.004, -20); scene.add(as); for (let i = 0; i < 18; i++) scene.add(at(mesh(caja0(0.16, 0.012, 1.4), mat("#ffe9b0", { r: 0.8 }), false), -3.4, 0.01, 10 - i * 3.6)); scene.add(at(mesh(G.box(1.1, 0.1, 90, 0.02), mat("#efe4d3", { r: 0.95 })), -0.45, 0.02, -20));
  const cs = casa({ px: -0.5, pared: "#ffe0b8", techo: "#e2764b", puerta: "#1fa88a", w: 5.2 }); cs.position.set(2.0, 0, -2.9); scene.add(cs); scene.add(at(mesh(G.box(1.5, 0.05, 3.2, 0.02), mat("#f6ecdd", { r: 0.95 })), 1.5, 0.02, 0.4)); for (const [x, z, s] of [[3.6, -0.7, 1.1], [0.2, -0.9, 0.8]]) scene.add(mata(x, z, s)); const cs2 = ["#cfe6f5", "#f9d3c8", "#d5efdc"]; for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) { if (s > 0 && i === 0) continue; const q = casa({ pared: cs2[(i + (s > 0 ? 1 : 0)) % 3], techo: i % 2 ? "#4aa0b5" : "#d96f4e", puerta: "#ff7a3d" }); q.position.set(s > 0 ? 3.2 : -9.2, 0, -3 - i * 7.2); q.rotation.y = s > 0 ? -0.4 : 0.9; scene.add(q); } const p = palmera({ alto: 5.8, semilla: i + 2 }); p.position.set(i % 2 ? 0.7 : -6.3, 0, -5.5 - i * 6.2); scene.add(p); }
  const rosa = clienta({ camisa: "turquesa" }); scene.add(rosa); return { st, scene, camera: st.camera, cs, rosa };
}
export function calle() {
  const o = cuadra("ocaso"), { scene, camera, cs, rosa } = o, T0 = S.calle, T1 = S.nave, v = vanCarga(), V = v.userData; scene.add(v); const c = new THREE.CatmullRomCurve3([V3(-24, 0, -19), V3(-10, 0, -18.6), V3(-4.6, 0, -16.4), V3(-3.3, 0, -11), V3(-3.2, 0, -4), V3(-3.2, 0, 2)], false, "centripetal"), L = c.getLength(), p = V3(), q = V3();
  const sol = mesh(G.sph(1.7, 32), new THREE.MeshBasicMaterial({ color: "#ffe2a0" }), false); sol.position.set(-6.2, 4.6, -52); scene.add(sol); const nj = ninjaDR(); scene.add(nj);
  const TG = F(10, 3) - 0.05, TV = W(10, 4) - 0.5, K0 = cuadro({ z: 0.4, y0: 0, px0: 1290, y1: 2.28, px1: 690, x: 0.35, px: 540, alto: 1.7, ang: 0.06 }), K1 = cuadro({ z: 0.4, y0: 0, px0: 1300, y1: 2.28, px1: 740, x: -0.35, px: 540, alto: 1.8, ang: 0.02 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      // Rosa mira el reloj, suspira y se voltea para entrar; oye la van.
      const gi = seg(t, TG - 0.25, TG + 0.2), oy = seg(t, W(10, 5) - 0.1, W(10, 5) + 0.18, E.outBack), al = seg(t, W(10, 6) - 0.05, W(10, 6) + 0.2, E.outBack); rosa.position.set(1.25, 0.06 + 0.16 * Math.abs(Math.sin((t - W(10, 6)) * 9)) * al, lerp(0.7, 0.35, gi)); rosa.rotation.y = lerp(0.1, 2.5, gi) * (1 - oy) + -0.75 * oy;
      rosa.pose({ shLx: lerp(-1.15 * (1 - gi), -2.7, al), shLz: lerp(-0.25 * (1 - gi) + 0.15 * gi, 0.4 + 0.25 * Math.sin(t * 14), al), elL: lerp(-1.5 * (1 - gi) - 0.3, -0.3, al), shRx: -2.5 * al, shRz: 0.35, elR: lerp(-0.6, -0.3, al), nod: lerp(0.3, 0.15, gi) * (1 - oy), look: -0.2 * (1 - gi), smile: lerp(0.35, 1.25, oy), brow: 0.06 * oy, blink: blinkAt(t, 3) }); cs.userData.puerta(lerp(0.95, 0.35, seg(t, T0 + 0.1, TG + 0.4)) + 0.4 * oy);
      const k = 0.1 + 0.72 * suave(t, [[TV - 0.5, 0], [TV, 0.1], [T1 + 0.2, 1]]); c.getPointAt(k, p); c.getTangentAt(k, q); v.position.set(p.x, 0.02 * Math.abs(Math.sin(t * 18)), p.z); v.rotation.y = Math.atan2(q.x, q.z); V.rodar(k * L); v.rotation.z = -0.05 * Math.sin(PI * clamp((k - 0.4) / 0.35)); V.puertas(0); v.updateMatrixWorld(true);
      nj.position.set(0, 3.2, 0.7).applyMatrix4(v.matrixWorld); nj.rotation.y = v.rotation.y; nj.pose({ shLx: -2.7, shRx: -0.1, shRz: 0.6, elR: -1.7, shLz: 0.35 + 0.3 * Math.sin(t * 13), elL: -0.3, knL: 0.25, knR: 0.25, hipL: -0.15, hipR: -0.15 }); nj.userData.ojosFelices(1); nj.userData.viento(0.9, t);
      camaraC(camera, t, [[T0 - 0.1, K0], [TG, K0], [T1 + 0.2, K1]]);
    },
  };
}
// ---------- 9 · llegadas ----------
export function llegaNave() {
  const st = escenario("tarde", { sombra: 9 }), { scene, camera } = st, T0 = S.nave, T1 = S.casa; st.hemi.intensity = 1.5; const n = nave(scene, { ancho: 12, fondo: 3.4, pw: 4.6, ph: 4.5, piso: "#c9cfd4", pared: "#6fb7c9", zocalo: "#4a93a8" }); n.userData.puerta.abrir(1); n.userData.lamparas(1);
  const v = vanCarga(), V = v.userData; v.rotation.y = PI; scene.add(v); V.puertas(1.3); V.interior(1.3); const r = prng(5), cs = []; for (let i = 0; i < 13; i++) { const c = cajita(i + 40), a = [(-0.7 + (i % 3) * 0.7), VAN.y0 + 0.02 + (Math.floor(i / 3) % 2) * 0.65, -3.6 - Math.floor(i / 6) * 0.8], b = [-2.3 + ((i * 5) % 9) * 0.58, 0, 0.2 + (i % 4) * 0.72]; scene.add(c); cs.push([c, a, b, T0 - 0.02 + i * 0.05, 1.1 + r() * 1.2, i % 2 ? 1 : -1, (r() - 0.5) * 0.6]); }
  const nj = ninjaDR(); nj.position.set(2.3, 0, -2.4); nj.rotation.y = -0.35; scene.add(nj); const K0 = cuadro({ z: 0, y0: 0, px0: 1235, y1: 3.2, px1: 640, x: 0, px: 530, alto: 2.6 }), K1 = cuadro({ z: 0, y0: 0, px0: 1245, y1: 3.2, px1: 610, x: 0, px: 530, alto: 2.4 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      const z = lerp(-9.2, -6.2, seg(t, T0 - 0.35, T0 + 0.12, E.out)); v.position.set(0, 0, z); V.rodar(-z); for (const [c, a, b, t0, h, g, ry] of cs) { const k = brinca(c, t, t0, a, b, h, 0.45, g, 0, ry); if (k <= 0) c.position.z += z + 6.2; else if (k >= 1 && t > t0 + 0.65) c.position.y = 0.2 * Math.abs(Math.sin((t - t0) * 9)); }
      nj.pose({ shLx: -2.6, shRx: -2.6, shLz: 0.35 + 0.2 * Math.sin(t * 13), shRz: 0.35 - 0.2 * Math.sin(t * 13), elL: -0.3, elR: -0.3 }); nj.userData.ojosFelices(1); nj.userData.viento(0.3, t); camaraC(camera, t, [[T0 - 0.1, K0], [T1 + 0.2, K1]]);
    },
  };
}
export function llegaRosa() {
  const o = cuadra("ocaso"), { scene, camera, cs, rosa } = o, T0 = S.casa, T1 = S.camion; cs.userData.puerta(0.8); const v = vanCarga(), V = v.userData; scene.add(v); cola(v, [-1.75, -0.15], [0.62, 0.78], 3.04); V.puertas(1.3); V.interior(1.3);
  const a = grande(), b = chico({ atras: ["TAMBIÉN PARA:", "ROSA"], anchoAt: 0.94 }), A = a.userData, B = b.userData; scene.add(a, b); const hu = humo(24, 6, "#fff0dc"); hu.position.set(-0.45, 0, 0.7); scene.add(hu); const J = T0 + 0.02, L = J + 0.36, J2 = T0 + 0.24, L2 = J2 + 0.4, pa = [-0.45, 0.05, 0.7], pb = [0.82, 0.05, 3.3];
  const K0 = cuadro({ z: 1, y0: 0, px0: 1240, y1: 2.35, px1: 590, x: 0.25, px: 530, alto: 2.0 }), K1 = cuadro({ z: 1, y0: 0, px0: 1262, y1: 2.35, px1: 560, x: 0.3, px: 530, alto: 1.8 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      brinca(a, t, J, [-1.95, VAN.y0, -0.5], pa, 1.0, L - J, 0, 0.6, 0.3); vivo(a, t); A.animo(1); A.boca(0.85); A.brazos(0.85 + 0.12 * Math.sin(t * 14)); A.mirar(0.4, 0.1); hu.userData.poner(clamp((t - L) / 0.5), 1.4, 0.3);
      // El pequeño cae de espaldas: por fin se lee su etiqueta, quieta un segundo.
      brinca(b, t, J2, [-1.6, VAN.y0, -0.3], pb, 1.5, L2 - J2, 1, 0, PI + 0.06); B.animo(1); B.brazos(t > L2 ? 0.8 : 0.95);
      const fe = seg(t, L - 0.05, L + 0.2, E.outBack), ab = seg(t, L2 + 0.05, L2 + 0.35); rosa.position.set(lerp(1.45, 1.12, ab), 0.06 + 0.13 * Math.abs(Math.sin((t - L) * 8)) * fe * (1 - 0.6 * ab), lerp(0.5, 0.75, ab)); rosa.rotation.y = lerp(-0.5, -0.35, ab); rosa.pose({ shLx: lerp(-2.6 * fe, -1.35, ab), shRx: lerp(-2.6 * fe, -1.2, ab), shLz: lerp(0.4, 0.75, ab), shRz: lerp(0.4, 0.3, ab), elL: -0.35, elR: lerp(-0.4, -0.7, ab), bend: 0.18 * ab, side: 0.12 * ab, nod: 0.25 * ab, look: lerp(-0.2, 0.15, ab), smile: 1.3, smileW: 1.15, brow: 0.05, blink: blinkAt(t, 1) });
      camaraC(camera, t, [[T0 - 0.1, K0], [T1 + 0.2, K1]]);
    },
  };
}
export function llegaCamion() {
  const st = escenario("ocaso", { sombra: 11, suelo: "#dccdb8" }), { scene, camera } = st, T0 = S.camion, T1 = S.cierre; st.key.position.set(-3, 9, 11); const pa = mat("#8ed3c7", { r: 0.9 }); scene.add(at(mesh(caja0(44, 5.6, 0.6), pa), 0, 2.8, -11.5), at(mesh(caja0(44, 0.4, 0.9), mat("#fffaf0", { r: 0.8 })), 0, 5.7, -11.5)); for (const x of [-6, 0.4, 7]) { const p = palmera({ alto: 6.8, semilla: 4 + x }); p.position.set(x, 0, -10); scene.add(p); }
  const cm = camion(), C = cm.userData; scene.add(cm); const ec = cola(cm, [1.55, -0.5], [-0.66, 0.75], 3.62); C.persiana(1); const v = vanCarga(), V = v.userData; scene.add(v); V.puertas(1.3); V.interior(1.3); const vp = [-1.7, 0.1], vd = [0.72, 0.7]; const ev = cola(v, vp, vd, 3.04);
  const cs = []; for (let i = 0; i < 12; i++) { const c = cajita(i + 60), f = 0.4 + Math.floor(i / 4) * 0.6, o = -0.6 + (i % 3) * 0.6, l1 = Math.hypot(...vd), a = ev(f), g = ec(0.75 + Math.floor((11 - i) / 4) * 0.8 * 0 + (i % 4 < 2 ? 0.9 : 0)), oo = (-0.75 + (i % 3) * 0.75); cs.push([c, [a[0] + (vd[1] / l1) * o, VAN.y0 + 0.02 + (Math.floor(i / 3) % 2) * 0.62, a[1] - (vd[0] / l1) * o], [g[0] + 0.75 * oo, C.piso + 0.01 + Math.floor(i / 6) * 0.66, g[1] + 0.66 * oo], T0 + 0.1 + i * 0.115, 1.75 + (i % 3) * 0.3, i % 2 ? 1 : -1]); scene.add(c); }
  const nj = ninjaDR(); nj.position.set(-0.05, 0, -0.5); scene.add(nj); const K0 = cuadro({ z: 0, y0: 0, px0: 1255, y1: 4.2, px1: 640, x: -0.1, px: 530, alto: 2.2 }), K1 = cuadro({ z: 0, y0: 0, px0: 1275, y1: 4.2, px1: 610, x: 0.0, px: 530, alto: 2.0 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      for (const [c, a, b, t0, h, g] of cs) brinca(c, t, t0, a, b, h, 0.46, g, 0.5, -0.35); const si = W(12, 3), q = rebote(t, si, 0.6, 0.05, 18); cm.scale.set(1 + q * 0.4, 1 - q, 1); C.luces(0.35 + 0.65 * (parpadea(t, [si, si + 0.32], 0.26))); 
      nj.pose({ y: 0.05 * Math.abs(Math.sin(t * 8)), shLx: -2.2 + 0.5 * Math.sin(t * 9), shRx: -2.2 + 0.5 * Math.sin(t * 9 + 1), shLz: 0.6, shRz: 0.6, elL: -0.4, elR: -0.4, blink: blinkAt(t, 5) }); nj.userData.ojosFelices(1); nj.userData.viento(0.4, t); camaraC(camera, t, [[T0 - 0.1, K0], [T1 + 0.2, K1]]);
    },
  };
}
