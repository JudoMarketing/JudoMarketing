// Escenas 1 (botado), 2 (cumple) y 10 (cierre): el warehouse de los que se
// quedaron. La 10 termina exactamente en el primer cuadro de la 1 (bucle).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, stage, canvasTex } from "./kit.js";
import { palmera, caja0 } from "./drf-kit.js";
import { PI, V3, paquete, vivo, parpadea, nave, camion, humo, gorrito, pastel, regalo, suave, camara, camaraC, cuadro, salto, rebote, luz } from "./van-kit.js";
import { W, F, S, DUR } from "./tiempo.js";

export const GR = { w: 1.7, h: 1.55, d: 1.45 }, PE = { w: 0.82, h: 0.74, d: 0.72, ojo: 0.19 };
// Los dos de siempre: el grande con «PARA: ROSA» y el pequeño.
export function pareja(etq = ["PARA:", "ROSA"]) {
  const a = paquete({ ...GR, etiqueta: etq }), b = paquete({ ...PE, tono: "#dcae78" });
  return [a, b];
}
// Oscuridad: guarda las luces de la escena y las baja juntas (k 1 = normal).
export function regulador(st) {
  const ls = []; st.scene.traverse((o) => { if (o.isLight && !o.isPointLight) ls.push(o); });
  let base = null, env = null;
  return (k, amb = 0) => {
    if (!base) { base = ls.map((l) => l.intensity); env = st.scene.environmentIntensity; }
    ls.forEach((l, i) => { l.intensity = base[i] * Math.max(k, l.isHemisphereLight ? amb : amb * 0.4); }); st.scene.environmentIntensity = env * Math.max(k, amb);
  };
}
// Reflejo del camión en la pupila.
function reflejoCamion(p) {
  const tx = canvasTex(256, 256, (c) => {
    c.fillStyle = "#ffd9a0"; c.beginPath(); c.roundRect(28, 28, 200, 200, 26); c.fill();
    c.fillStyle = "#f7f9fb"; c.fillRect(66, 58, 124, 124); c.fillStyle = "#3c78b4"; c.fillRect(66, 160, 124, 24); c.fillStyle = "#ff4a2a"; c.fillRect(70, 186, 26, 14); c.fillRect(160, 186, 26, 14); c.fillStyle = "#22252c"; c.fillRect(76, 200, 26, 18); c.fillRect(154, 200, 26, 18);
  });
  return p.userData.ojos.map(({ pu }) => { const R = p.userData.h * 0.16, m = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.86, R * 0.86), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(-R * 0.03, -R * 0.04, R * 0.125); pu.add(m); return m; });
}
function afuera(g) {
  const s = mesh(new THREE.PlaneGeometry(90, 70), mat("#8d8790", { r: 0.95 }), false); s.rotation.x = -PI / 2; s.position.set(0, -0.03, -41); g.add(s);
  const r = prng(3), cs = ["#f4b183", "#f7d9b8", "#e98a6b", "#c9d8dc"].map((c) => mat(c, { r: 0.9 }));
  for (let i = 0; i < 12; i++) { const h = 3 + r() * 6; g.add(at(mesh(caja0(3 + r() * 3, h, 3), cs[i % 4], false), -26 + i * 4.6, h / 2, -52 - r() * 6)); }
  for (const x of [-7.5, 6.4, 10]) { const p = palmera({ alto: 6.4, semilla: 3 + x }); p.position.set(x, 0, -24); g.add(p); }
}

// Montaje común de la 1 y la 10.
function muelle() {
  const st = stage({ top: "#ff9d6a", bottom: "#ffe2b4", hemiTop: "#ffe9d2", hemiBottom: "#5b6a7a", hemi: 0.95, key: 2.7, keyColor: "#ffe6c6", keyPos: [2.4, 8.5, 8], rim: 2.4, rimColor: "#ffb27a", rimPos: [1.5, 5, -9], shadowSize: 8, fov: 50 });
  const { scene, camera } = st;
  const n = nave(scene, { ancho: 11, px: 1.0, pw: 4.6, ph: 4.7 }); n.userData.puerta.abrir(1); n.userData.lamparas(0.7);
  afuera(scene);
  const cm = camion(); cm.rotation.y = PI; scene.add(cm);
  const [a, b] = pareja(); scene.add(a, b);
  const hs = [-1, 1].map((s, i) => { const h = humo(30, 4 + i, "#f1ece4"); scene.add(h); return h; });
  return { st, scene, camera, n, cm, a, b, hs };
}
const CAM0 = cuadro({ z: 0.72, y0: 0, px0: 1400, y1: 2.31, px1: 375, x: -0.1, px: 480, alto: 1.7 });
const zCamion = (t) => -11.1 - 0.9 * t - 3.6 * t * t;
// Estado de los dos en el segundo t de la escena 1 (t = 0 es el empalme).
function actua1(o, t) {
  const { a, b, cm, hs } = o, A = a.userData, B = b.userData;
  const z = zCamion(t); cm.position.set(1.45, 0, z); cm.userData.rodar(-z); cm.userData.luces(0.6);
  const vi = seg(t, 0.35, 0.9) * (1 - seg(t, 1.5, 2.2)), j = Math.sin(t * 38) * 0.09 * vi;
  vivo(a, t); vivo(b, t, 1);
  a.position.set(-0.1, 0, 0); a.rotation.y = 0;
  A.mirar(suave(t, [[0, 0.55], [0.7, 0.6], [1.15, 0]]), suave(t, [[0, 0.35], [0.7, 0.35], [1.15, 0.05]])); A.animo(-0.75); A.parpado(parpadea(t, [2.44], 0.24));
  A.solapa(-1, 0.2 + 0.1 * vi + j, 0); A.solapa(1, 0.2 + 0.16 * vi - j, 0); A.tapar(0, 0);
  // El pequeño: de medio lado, con la solapa hacia el camión; después la baja.
  const ba = seg(t, 1.0, 1.7);
  b.position.set(0.02, GR.h + 0.05, 0.02); b.rotation.y = lerp(0.72, 0.1, seg(t, 1.05, 1.6));
  B.mirar(lerp(0.9, 0.0, seg(t, 1.05, 1.5)), 0.25 - 0.3 * ba); B.animo(-0.9); B.parpado(parpadea(t, [0.85, 2.44], 0.2));
  B.solapa(1, lerp(1.95 + 0.12 * Math.sin(t * 9), 0.2, ba), 0, lerp(0.15, 0, ba)); B.solapa(-1, 0.25 + 0.1 * vi - j); B.tapar(0, 0.3 + 0.8 * vi - j * 2);
  hs.forEach((h, i) => { const k = clamp((t - 0.05 - i * 0.12) / 2.1); h.position.set(i ? 1.75 : -1.75, -0.05, lerp(-5.5, 0.9, E.out(k))); h.userData.poner(k, 0.9, 0.5); });
}

export function botado() {
  const o = muelle(), rf = reflejoCamion(o.a);
  const C1 = cuadro({ z: 0.72, y0: 0, px0: 1402, y1: 2.31, px1: 325, x: -0.1, px: 500, alto: 1.6 }), C2 = cuadro({ z: 0.72, y0: 0.654, px0: 1530, y1: 1.4, px1: 720, x: -0.1, px: 540, alto: 1.35 }), C3 = cuadro({ z: 0.72, y0: 0.654, px0: 1590, y1: 1.4, px1: 660, x: -0.1, px: 540, alto: 1.3 });
  return {
    scene: o.scene, camera: o.camera,
    update(t) {
      actua1(o, t);
      rf.forEach((m) => { m.material.opacity = seg(t, 0.9, 1.35); m.visible = t > 0.9; m.scale.setScalar(lerp(1.15, 0.34, seg(t, 1.0, 2.5, E.out))); });
      camaraC(o.camera, t, [[0, CAM0], [1.5, C1], [2.2, C2], [S.cumple + 0.2, C3]]);
    },
  };
}

// ---------- 10 · cierre ----------
export function cierre() {
  const o = muelle(), T0 = S.cierre, fin = DUR;
  const { a, b, cm, hs } = o, A = a.userData, B = b.userData;
  const LEJ = cuadro({ z: 0.72, y0: 0, px0: 1315, y1: 2.31, px1: 690, x: -0.1, px: 500, alto: 2.2 });
  return {
    scene: o.scene, camera: o.camera,
    update(t) {
      const s = t - T0, r = fin - t; // r: lo que falta para el bucle
      actua1(o, 0); hs.forEach((h) => h.userData.poner(0));
      vivo(a, -r); vivo(b, -r, 1);
      // El camión: parado; prende las luces en 1.0; arranca al final y llega a su sitio del cuadro 0.
      const z = lerp(-10.55, zCamion(0), E.in(clamp((1.1 - r) / 1.1))); cm.position.z = z + (s > 1 && r > 1.1 ? Math.sin(t * 40) * 0.008 : 0); cm.userData.rodar(-z); cm.userData.luces(0.6 * seg(s, 1.0, 1.15));
      // Miradas: al público, al camión (1.2), al público (2.2), al camión (3.4).
      const mc = suave(t, [[T0 + 1.15, 0], [T0 + 1.5, 1], [T0 + 2.1, 1], [T0 + 2.45, 0], [T0 + 3.3, 0], [T0 + 3.7, 1]]);
      b.rotation.y = lerp(0.05, 0.72, mc); B.mirar(lerp(0, 0.9, mc), lerp(-0.1, 0.25, mc)); B.animo(lerp(0.3, -0.9, seg(s, 1.2, 1.5)));
      B.parpado(parpadea(s, [0.7, 2.55, 2.9], 0.17)); B.solapa(1, lerp(0.25, 1.95, seg(t, fin - 1.0, fin - 0.35, E.outBack)), 0, 0.15 * seg(t, fin - 1, fin - 0.35)); B.solapa(-1, 0.25); B.tapar(0, 0.3);
      const mg = suave(t, [[T0 + 1.3, 0], [T0 + 1.65, 1], [T0 + 2.4, 1], [T0 + 2.7, 0], [T0 + 3.5, 0], [T0 + 3.9, 1]]);
      A.mirar(0.55 * mg, 0.35 * mg); A.animo(lerp(0.2, -0.75, seg(s, 1.3, 1.7))); A.parpado(parpadea(s, [0.4, 2.8], 0.17));
      // Mientras se lee el teléfono los dos van abajo; al final la cámara vuelve al cuadro 0.
      const v = seg(t, fin - 1.15, fin, E.inOut), lej = [LEJ.P, LEJ.T];
      camara(o.camera, 0, [[0, lej[0].map((q, i) => lerp(q + (i === 2 ? 0.35 * (1 - clamp(s / 4)) : 0), CAM0.P[i], v))]], [[0, lej[1].map((q, i) => lerp(q, CAM0.T[i], v))]]);
    },
  };
}

// ---------- 2 · cumple ----------
export function cumple() {
  const st = stage({ top: "#0d1830", bottom: "#1b2b4a", hemiTop: "#cfe0ff", hemiBottom: "#3c4654", hemi: 0.75, key: 2.0, keyColor: "#ffdcae", keyPos: [2.6, 8.5, 8], rim: 1.7, rimColor: "#7fb1ff", rimPos: [-4, 6, -5], shadowSize: 7, fov: 50 });
  const { scene, camera } = st, n = nave(scene, { ancho: 16, px: 0 }); n.userData.puerta.abrir(0);
  const [a, b] = pareja(), A = a.userData, B = b.userData; scene.add(a, b);
  const go = gorrito({ r: 0.3, h: 0.66 }), gp = gorrito({ r: 0.19, h: 0.42, color: "#39b5b0" }); A.gorro.add(go); B.gorro.add(gp);
  const ca = new THREE.Group(); scene.add(ca);
  ca.add(at(mesh(G.box(0.95, 0.42, 0.95, 0.04), mat("#b98550", { r: 0.85 })), 0, 0.21, 0)); const pa = at(pastel(), 0, 0.42, 0); ca.add(pa);
  const re = regalo(0.95); scene.add(re); const hu = humo(10, 9, "#8fa3c4"); scene.add(hu);
  // Hilo de humo de la vela apagada.
  const hv = [0, 1, 2, 3, 4].map((i) => { const m = mesh(G.sph(0.05, 10), mat("#d5dbe6", { r: 1 }), false); scene.add(m); return m; });
  const K = [
    { y1: 2.9, px1: 430, px0: 1310, x: -0.45, px: 470, alto: 2.4, ang: -1.15 }, { y1: 2.6, px1: 480, px0: 1310, x: -0.1, px: 430, alto: 2.2, ang: -0.7 },
    { y1: 2.25, px1: 610, px0: 1310, x: 0.1, px: 535, alto: 2.0, ang: -0.16 }, { y1: 2.25, px1: 560, px0: 1330, x: 0.1, px: 535, alto: 1.8, ang: 0.04 }, { y1: 2.25, px1: 640, px0: 1290, x: 0.1, px: 535, alto: 2.2, ang: 0.1 },
  ].map((c) => cuadro({ z: 0.75, y0: 0, ...c }));
  const luzs = regulador(st);
  const T0 = S.cumple, TS = W(2, 5) + 0.02, TR = TS + 0.72, T1 = S.mapa; // soplan; cae el regalo
  return {
    scene, camera,
    update(t) {
      const osc = 1 - seg(t, TS + 0.1, TS + 0.45), ll = 1 - seg(t, TS, TS + 0.12, E.in);
      luzs(osc, 0.13); n.userData.lamparas(osc);
      pa.userData.encender(ll, t); pa.userData.llama.rotation.z += -0.9 * seg(t, TS - 0.12, TS); pa.userData.llama.visible = ll > 0.02;
      hv.forEach((m, i) => { const k = clamp((t - TS - 0.06 - i * 0.05) / 0.7); m.visible = k > 0 && k < 1; m.position.set(ca.position.x + Math.sin(k * 7 + i) * 0.05, 1.05 + k * 0.75, ca.position.z); m.scale.setScalar(Math.max(0.01, Math.sin(PI * k) * (1 + i * 0.12))); });
      // El pequeño salta del grande (ya le puso el gorrito), sale y vuelve empujando el pastel.
      const [p1, k1] = salto(t, T0 + 0.42, T0 + 0.85, [0.35, GR.h + 0.02, 0.1], [2.0, 0, 0.75], 0.55);
      const emp = suave(t, [[T0 + 0.85, 0], [T0 + 1.05, 0.25], [T0 + 1.7, 1]]);
      b.position.set(lerp(p1.x, 1.18, emp), p1.y + (k1 >= 1 ? Math.abs(Math.sin((t - T0) * 15)) * 0.1 * (1 - seg(t, T0 + 1.5, T0 + 1.75)) : 0), lerp(p1.z, 0.35, emp));
      b.rotation.y = suave(t, [[T0, -0.5], [T0 + 0.4, 0.5], [T0 + 0.9, -0.6], [T0 + 1.8, -0.85]]);
      ca.position.set(lerp(3.4, 0.4, seg(t, T0 + 0.75, T0 + 1.7, E.out)), 0, 1.35);
      go.position.y = lerp(0.95, 0, seg(t, T0 - 0.05, T0 + 0.3, E.in)); go.rotation.z = 0.12 + rebote(t, T0 + 0.3, 0.5, 0.3, 24); gp.rotation.z = -0.1;
      a.position.set(-0.55, 0, 0); a.rotation.y = suave(t, [[T0, 0.1], [T0 + 1.1, 0.35], [T1, 0.35]]);
      vivo(a, t); vivo(b, t, 2);
      const so = seg(t, TS - 0.35, TS - 0.05) * (1 - seg(t, TS + 0.05, TS + 0.3)), al = seg(t, T0 + 1.0, T0 + 1.6);
      A.aplastar(rebote(t, T0 + 0.3, 0.4, 0.09, 22) - 0.05 * so); a.rotation.x = 0.09 * so; b.rotation.x = 0.13 * so;
      const os = seg(t, TS + 0.3, TS + 0.5), as = seg(t, TR, TR + 0.12);
      A.mirar(lerp(0.75, 0.55, al), lerp(0.5, -0.25, al) * (1 - as)); B.mirar(-0.7, 0.15 - 0.2 * al);
      A.animo(lerp(-0.4, 0.4, al) - 0.9 * os); B.animo(0.4 - 0.9 * os); A.ojosLuz(0.55 * os); B.ojosLuz(0.55 * os);
      const pp = parpadea(t, [TS + 0.42], 0.15); A.parpado(Math.max(so * 0.55, pp)); B.parpado(Math.max(so * 0.55, pp));
      A.solapa(1, 0.2 + 0.7 * al * (1 - os)); A.solapa(-1, 0.2 + 0.5 * so); B.solapa(-1, k1 > 0 && k1 < 1 ? 1.7 : lerp(1.35, 0.3, seg(t, T0 + 1.75, T0 + 2))); B.solapa(1, k1 > 0 && k1 < 1 ? 1.7 : 0.35);
      A.tapar(0, 0.18 + 0.5 * so); 
      // El regalo cae en lo oscuro.
      const kr = clamp((t - (TR - 0.3)) / 0.3); re.visible = kr > 0; re.position.set(-0.45, lerp(6.2, 0, kr * kr), 1.95); re.rotation.y = 0.35;
      const ap = rebote(t, TR, 0.45, 0.2, 22); re.scale.set(1 + ap * 0.5, 1 - ap, 1 + ap * 0.5); hu.position.set(-0.45, 0, 1.95); hu.userData.poner(clamp((t - TR) / 0.55), 1.1, 0.25);
      camaraC(camera, t, [[T0 - 0.1, K[0]], [T0 + 0.75, K[1]], [T0 + 1.6, K[2]], [TS - 0.05, K[3]], [T1 + 0.2, K[4]]]);
    },
  };
}
