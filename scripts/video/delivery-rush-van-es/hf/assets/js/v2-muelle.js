// Escenas 1 y 2 (el camión se va; faros y puerta), «vanes» y el cierre.
// El cierre termina exactamente en el primer cuadro (bucle).
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, stage, blinkAt } from "./kit.js";
import { caja0, palmera } from "./drf-kit.js";
import { PI, V3, luz, nave, camion, vanCarga, VAN, enrollable, suave, camara, camaraC, cuadro, rebote, parpadea, humo } from "./van-kit.js";
import { paquete } from "./dulce.js";
import { escenario, brinca, cajita } from "./barrio.js";
import { ninjaDR } from "./ninja.js";
import { W, F, S, DUR } from "./tiempo.js";

export const GR = { w: 1.7, h: 1.5, d: 1.4 }, PE = { w: 0.86, h: 0.8, d: 0.76, tono: "#efc593" };
export const grande = () => paquete({ ...GR, etiqueta: "PARA: ROSA", anchoEt: 0.7 });
export const chico = (o = {}) => paquete({ ...PE, ...o });
export const vivo = (p, t, s = 0) => { const b = Math.sin(t * 3.1 + s) * 0.013; p.userData.g.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5); };
const PX = 1.6;
function plano(color, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color })); m.userData.sinSombra = true; return m; }
function muelle() {
  const st = stage({ top: "#8fc4e2", bottom: "#d9e6e6", hemiTop: "#9db8ea", hemiBottom: "#262f45", hemi: 0.3, key: 0.3, keyColor: "#ffe9cc", keyPos: [-3, 8, 7], rim: 1.0, rimColor: "#a9c8f5", rimPos: [2.5, 5, -8], shadowSize: 8, fov: 50 });
  const { scene, camera } = st, n = nave(scene, { ancho: 11, px: PX, pw: 4.6, ph: 4.7 }); n.userData.lamparas(0);
  // Afuera, de día (sin luces: no se apaga con el muelle).
  const s = plano("#c9c1b2", 90, 60); s.rotation.x = -PI / 2; s.position.set(0, -0.03, -37.2); scene.add(s);
  [["#f3cfae", -9, 5], ["#bcd9d3", -3, 3.8], ["#f0dba8", 4, 5.4], ["#e9b9a6", 10.5, 4]].forEach(([c, x, h]) => { const b = plano(c, 6, h); b.position.set(x, h / 2, -46); scene.add(b); });
  const sol = new THREE.PointLight("#fff1dd", 130, 18, 1.2); sol.position.set(PX - 2.6, 5.4, -9.4); scene.add(sol);
  const cm = camion(); cm.rotation.y = PI; scene.add(cm); const a = grande(), b = chico({ bajo: "PARA:" }); scene.add(a, b);
  const rojo = new THREE.PointLight("#ff2a18", 0, 9, 1.3); scene.add(rojo); const spo = new THREE.SpotLight("#ffdca8", 0, 14, 0.42, 0.8, 1.5); spo.position.set(0.4, 6.3, 3.4); spo.target.position.set(0.3, 0.4, 0.4); scene.add(spo, spo.target);
  // Ventanitas redondas de la puerta: se prenden con los faros y parecen ojos.
  const vm = luz("#2a3550", 0.2), vs = [-1, 1].map((q) => { const g = new THREE.Group(); g.add(mesh(new THREE.TorusGeometry(0.36, 0.06, 12, 36), mat("#8a94a3", { r: 0.6 }), false)); g.add(at(mesh(G.cyl(0.35, 0.35, 0.03, 36).rotateX(PI / 2), vm, false), 0, 0, 0)); scene.add(g); return [g, q]; });
  const puerta = (k) => { n.userData.puerta.abrir(k); vs.forEach(([g, q]) => { g.position.set(PX + q * 0.72, 2.55 + 4.7 * k, -6.82); g.visible = g.position.y < 4.4; }); };
  // Ambiente: ab = puerta abierta, d = día de verdad adentro.
  const amb = (ab, d) => { st.hemi.intensity = lerp(0.16 + 0.12 * ab, 1.25, d); st.key.intensity = lerp(0.2 + 0.08 * ab, 1.9, d); st.rim.intensity = lerp(0.28 + 0.45 * ab, 0.8, d); scene.environmentIntensity = lerp(0.06 + 0.05 * ab, 0.33, d); sol.intensity = 48 * Math.max(ab, 0.001); };
  return { st, scene, camera, n, cm, a, b, rojo, spo, vm, puerta, amb };
}
const CAM0 = cuadro({ z: 0.7, y0: 0, px0: 1310, y1: 1.5, px1: 790, x: -0.15, px: 395, alto: 1.55 });
const zCam = (t) => -11.6 - 0.8 * t - 4.2 * t * t;
const posB = [1.08, 0, 0.95];
// Todo lo del primer segundo; t = 0 es el empalme del bucle.
function actua(o, t) {
  const { a, b, cm, rojo } = o, A = a.userData, B = b.userData, z = zCam(t); cm.position.set(PX + 0.15, 0, z); cm.userData.rodar(-z); cm.userData.luces(1);
  rojo.position.set(1.7 + 0.5 * t, 1.5, lerp(2.5, -2, clamp(t / 1.2))); rojo.intensity = 17 * (1 - seg(t, 0.35, 1.25)) * (0.94 + 0.06 * Math.sin(t * 31));
  vivo(a, t); vivo(b, t, 1); a.position.set(-0.15, 0, 0); a.rotation.y = 0.16; b.position.set(...posB); b.rotation.set(0, 0.5, -0.05);
  A.mirar(0.8, 0.35); A.animo(-1); B.mirar(0.95, 0.4); B.animo(-0.9); A.brazos(0.1); B.brazo(1, 0.72 + 0.09 * Math.sin(t * 13)); B.brazo(-1, 0.15); A.fijarLagrima(0.6); if (A.et.material.color) A.et.material.color.setScalar(lerp(0.3, 1, seg(t, 0.9, 1.6)));
}
export function abre() {
  const o = muelle(), { a, b, spo, vm, scene } = o, A = a.userData, B = b.userData, T1 = S.vanes, TG = 1.12, TC = 1.92, TL = F(1) + 0.28, TP = W(2, 2) + 0.55, TA = TP + 0.62;
  const v = vanCarga(); v.position.set(PX, 0, -12.2); v.userData.puertas(0); scene.add(v); const nj = ninjaDR(); nj.position.set(PX + 0.35, 0, -7.7); scene.add(nj);
  const haz = new THREE.PointLight("#fff0cf", 0, 13, 1.1); haz.position.set(PX - 0.4, 2.2, -2.6); scene.add(haz);
  const C1 = cuadro({ z: 0.7, y0: 0, px0: 1318, y1: 1.5, px1: 780, x: 0.2, px: 460, alto: 1.5 }), C2 = cuadro({ z: 0.7, y0: 0, px0: 1380, y1: 1.5, px1: 745, x: 0.5, px: 520, alto: 1.35 }), C3 = cuadro({ z: 0.7, y0: 0, px0: 1315, y1: 1.5, px1: 790, x: 0.35, px: 520, alto: 1.5 }), C4 = cuadro({ z: 0.7, y0: 0, px0: 1315, y1: 1.5, px1: 830, x: 0.4, px: 520, alto: 1.7 });
  return {
    scene, camera: o.camera, envI: 0.15,
    update(t) {
      actua(o, Math.min(t, TG + 0.6)); const k = suave(t, [[0, 1], [TG, 1], [TC, 0], [TP, 0], [TA, 1], [T1, 1]]), d = seg(t, TP + 0.1, TA + 0.1); o.puerta(k); o.amb(t < TP ? k : 1, d); if (t > TC) o.cm.visible = false; else o.cm.visible = true; v.visible = nj.visible = t > TP - 0.05;
      vivo(a, t); vivo(b, t, 1); spo.intensity = 30 * seg(t, TC - 0.1, TC + 0.35) * (1 - 0.6 * seg(t, TL, TL + 0.3)) * (1 - d);
      // La puerta cae: los dos brincan del golpe y se quedan tristes.
      const go = rebote(t, TC, 0.4, 0.09, 24), ba = seg(t, TC - 0.3, TC + 0.2); if (go) { A.aplastar(go); B.aplastar(go); }
      A.fijarLagrima(0); if (t < 0.9) A.fijarLagrima(0.6); else if (t < 1.7) A.lagrima(lerp(0.42, 1, (t - 0.9) / 0.8)); else A.lagrima(clamp((t - 2.25) / 0.85));
      // Faros: se prenden, parpadean como ojos; los dos se abrazan y tiemblan.
      const fa = seg(t, TL, TL + 0.12), pp = parpadea(t, [TL + 0.62], 0.2), mi = seg(t, TL + 0.1, TL + 0.3), al = seg(t, TP + 0.2, TP + 0.5), br = fa * (1 - 0.85 * pp); vm.color.set("#2a3550").lerp(new THREE.Color("#fff3c9"), br); vm.emissive.set("#2a3550").lerp(new THREE.Color("#ffedb0"), br); vm.emissiveIntensity = 0.2 + 1.9 * br; haz.intensity = 5 * br * (1 - 0.6 * d);
      const te = mi * (1 - al) * Math.sin(t * 62) * 0.016;
      a.position.x = -0.15 + te; const hb = brinca(b, t, TL + 0.14, posB, [1.27, 0, 0.62], 0.35, 0.26, 0, 0.5, -0.35); b.position.x += te * -1.3; a.rotation.y = lerp(0.16, lerp(0.22, 0.5, al), ba); if (t > TA) b.rotation.y = lerp(-0.35, 0.35, seg(t, TA - 0.2, TA + 0.1)); b.rotation.z = -0.05 * (1 - ba);
      B.brazo(1, lerp(0.75, 0.12, ba) + 0.75 * mi * (1 - al) + 0.55 * al); B.brazo(-1, 0.15 + 0.7 * mi); A.brazo(1, 0.1 + 0.5 * mi); A.brazo(-1, 0.1 + 0.75 * al);
      const mx = suave(t, [[0, 0.8], [TC - 0.1, 0.8], [TC + 0.35, 0], [TL, 0], [TL + 0.15, 0.9], [TP, 0.9], [TA, 0.8]]), my = suave(t, [[0, 0.35], [TC, 0.35], [TC + 0.35, -0.55], [TL, -0.5], [TL + 0.15, 0.6], [TP, 0.6], [TA, 0.3]]); A.mirar(mx, my); B.mirar(t > TL + 0.15 ? mx : mx * 1.1, my);
      const an = lerp(-1, 1, al); A.animo(an); B.animo(an); const bo = seg(t, TL + 0.12, TL + 0.2) * (1 - seg(t, TP - 0.1, TP + 0.05)) * 0.55 + 0.9 * seg(t, TP + 0.3, TP + 0.5) * (1 - seg(t, TA + 0.1, TA + 0.25)); A.boca(bo); B.boca(bo * 0.9); A.parpado(parpadea(t, [2.45, TP + 0.12], 0.18)); B.parpado(parpadea(t, [2.6, TP + 0.16], 0.18));
      const s = Math.abs(Math.sin((t - TA) * 9)) * 0.14 * seg(t, TA, TA + 0.1); b.position.y += s;
      const ex = seg(t, TP + 0.35, TP + 0.65, E.outBack); nj.pose({ y: 0.015 * Math.sin(t * 5), shLx: -0.1, shLz: 0.6, elL: -1.7, shRx: -2.6 * ex, shRz: 0.35 + 0.25 * Math.sin(t * 12) * ex, elR: -0.35, blink: blinkAt(t, 4) }); nj.userData.ojosFelices(1); nj.userData.viento(0.4, t);
      camaraC(o.camera, t, [[0, CAM0], [TG, C1], [TL, C2], [TP, C3], [T1 + 0.2, C4]]); if (t < 0.02) camara(o.camera, 0, [[0, CAM0.P]], [[0, CAM0.T]]);
    },
  };
}
// ---------- las tres vanes, de día ----------
export function vanes() {
  const st = escenario("dia", { sombra: 10, suelo: "#e3dccd" }), { scene, camera } = st; st.key.position.set(-5, 11, 10);
  const wz = -18, pa = mat("#8ed3c7", { r: 0.9 }); scene.add(at(mesh(caja0(40, 6.4, 0.6), pa), 0, 3.2, wz), at(mesh(caja0(40, 0.45, 0.9), mat("#fffaf0", { r: 0.8 })), 0, 6.5, wz)); for (const x of [-9.6, -4.8, 0, 4.8, 9.6]) { const e = enrollable(3.2, 3.3); e.position.set(x, 0, wz + 0.34); e.userData.abrir(0); scene.add(e); } for (const x of [-2.7, 2.7]) { const p = palmera({ alto: 6.6, semilla: 9 + x }); p.position.set(x * 1.02, 0, wz + 1.3); scene.add(p); }
  const vs = [[-2.85, -5.2, -0.4], [0.15, -5.2, -0.4], [3.15, -5.2, -0.4]].map(([x, z, r], i) => { const v = vanCarga(); v.position.set(x, 0, z); v.rotation.y = r; v.userData.x = x; v.userData.z = z; v.userData.r = r; const h = humo(22, 7 + i, "#fffaf0"); h.position.set(x - 0.9, 0, z + 2.6); scene.add(h); v.userData.hu = h; scene.add(v); return v; });
  const a = grande(), b = chico(), A = a.userData, B = b.userData; scene.add(a, b); const nj = ninjaDR(); nj.position.set(1.62, 0, 2.0); nj.rotation.y = -0.22; scene.add(nj);
  const T0 = S.vanes, T1 = S.mapa, TV = [T0 + 0.3, T0 + 0.56, T0 + 0.82], TG = W(3, 7) - 0.05;
  const K0 = cuadro({ z: 2, y0: 0, px0: 1300, y1: 2.3, px1: 870, x: 0, px: 520, alto: 3.6 }), K1 = cuadro({ z: 2, y0: 0, px0: 1312, y1: 2.3, px1: 840, x: 0, px: 520, alto: 3.4 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      vs.forEach((v, i) => { const U = v.userData, f = 15 * Math.pow(1 - clamp((t - TV[i] + 0.42) / 0.42), 1.8), q = rebote(t, TV[i] - 0.04, 0.55, 0.05, 20); v.position.set(U.x - Math.sin(U.r) * -f, 0, U.z - Math.cos(U.r) * f); U.rodar(-f); v.rotation.x = q * 0.9; v.scale.set(1 + q * 0.4, 1 - q, 1); U.puertas(0); U.interior(0); U.hu.userData.poner(clamp((t - TV[i] + 0.08) / 0.6), 1.6, 0.25); });
      vivo(a, t); vivo(b, t, 1); const gr = seg(t, TG, TG + 0.2, E.outBack) * (1 - seg(t, TG + 0.75, TG + 0.95)); brinca(a, t, TG, [-0.72, 0, 1.9], [-0.72, 0, 1.9], 0.55, 0.42, 0, 0.12); A.brazos(0.25 + 0.65 * gr); A.animo(1); A.boca(0.85 * gr); A.mirar(lerp(0.5, 0, seg(t, TG - 0.3, TG)), 0.15);
      b.position.set(0.68, 0.24 * Math.abs(Math.sin((t - T0) * 7)), 2.6); b.rotation.y = -0.12; B.brazos(0.75 + 0.15 * Math.sin(t * 15)); B.animo(1); B.boca(0.8); B.mirar(-0.4, 0.4); A.parpado(parpadea(t, [T0 + 0.5], 0.16)); B.parpado(parpadea(t, [T0 + 1.3], 0.16));
      const p = seg(t, T0 + 0.05, T0 + 0.3, E.outBack); nj.pose({ y: 0.02 * Math.sin(t * 5), shRx: -0.15, shRz: 0.65, elR: -1.75, shLx: -0.35, shLz: 2.0 * p + 0.2 + 0.06 * Math.sin(t * 9), elL: -0.12, look: 0.15 * Math.sin(t * 2.2), blink: blinkAt(t, 2), brow: 0.03 }); nj.userData.ojosFelices(1); nj.userData.viento(0.35, t);
      camaraC(camera, t, [[T0 - 0.1, K0], [T1 + 0.2, K1]]);
    },
  };
}
// ---------- cierre ----------
export function cierre() {
  const o = muelle(), { a, b, cm, scene } = o, A = a.userData, B = b.userData, T0 = S.cierre, fin = DUR;
  const L0 = cuadro({ z: 0.7, y0: 0, px0: 1308, y1: 1.5, px1: 1010, x: 0.35, px: 490, alto: 2.0 }), L1 = cuadro({ z: 0.7, y0: 0, px0: 1308, y1: 1.5, px1: 985, x: 0.35, px: 490, alto: 1.95 });
  return {
    scene, camera: o.camera, envI: 0.15,
    update(t) {
      actua(o, 0); o.puerta(1); const r = fin - t, v = seg(t, fin - 1.0, fin, E.inOut); o.amb(1, lerp(0.6, 0, v)); o.spo.intensity = 0; o.vm.emissiveIntensity = 0.2;
      const s = t - T0, lu = seg(s, 1.75, 1.9); cm.userData.luces(lerp(0.05, 1, lu)); o.rojo.intensity *= lu * lerp(0.55, 1, v); const z = lerp(-10.9, zCam(0), E.in(clamp((0.9 - r) / 0.9))); cm.position.z = z + (r > 0.9 && lu ? Math.sin(t * 40) * 0.01 : 0); cm.userData.rodar(-z);
      // Llegan corriendo tarde, resoplan, y el camión prende las luces.
      vivo(a, -r); vivo(b, -r, 1); const ka = seg(s, 0.05, 1.0, E.out), kb = seg(s, 0.3, 1.35, E.out), tr = seg(s, 1.85, 2.15), al = suave(s, [[0, 0.3], [1.85, 0.3], [2.2, -1]]);
      a.position.set(lerp(-5.2, -0.15, ka), 0.34 * Math.abs(Math.sin(ka * 11)) * (1 - ka) * 1.6, 0); b.position.set(lerp(-5.6, posB[0], kb), 0.45 * Math.abs(Math.sin(kb * 13)) * (1 - kb) * 1.6, lerp(1.6, posB[2], kb)); a.rotation.y = lerp(0.7, 0.16, ka); b.rotation.y = lerp(0.9, 0.5, kb);
      A.animo(al); B.animo(lerp(0.4, -0.9, tr)); const ja = (1 - tr) * (0.35 + 0.35 * Math.abs(Math.sin(t * 8))); A.boca(ja); B.boca(ja); if (s < 1.85) { A.mirar(0.3, 0.1); B.mirar(0.4, 0.2); } A.fijarLagrima(0); if (s > 2.5) A.fijarLagrima(0.6 * seg(s, 2.5, 3.0)); B.brazo(1, lerp(0.3, 0.72, tr)); A.et.material.color.setScalar(0.3); A.et.material.opacity = seg(r, 0.75, 0.3, (x) => x);
      camara(o.camera, 0, [[0, L0.P.map((q, i) => lerp(lerp(q, L1.P[i], clamp(s / 3.4)), CAM0.P[i], v))]], [[0, L0.T.map((q, i) => lerp(lerp(q, L1.T[i], clamp(s / 3.4)), CAM0.T[i], v))]]);
    },
  };
}
