// Escenas 9, 10 y 11 de «Delivery Rush Florida 3D» (segundos del video):
//   9  ganancia  48.46–57.13  el 85 % de la moneda pasa a sus manos; frasco de propinas lleno.
//   10 eliges    57.13–61.72  toca una tarjeta de pedido; un reloj baja a sus manos.
//   11 caminos   61.72–71.6   camino partido: la clienta (izquierda) y el conductor (derecha).
// Todo es función de t (determinista). Las manos que sostienen algo se
// resuelven una vez al armar la escena (alcanzar + cerrarSobre del kit) y en
// update solo se mezclan las poses.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, text3d, blinkAt, cloud, coin } from "./kit.js";
import { DRC, moto, conductor, clienta, caja, cargar, palmera, edificioDeco, piso, alcanzar, cerrarSobre, pulgar } from "./drf-kit.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- poses y dedos ----------
const DEF = { shLz: 0.12, shRz: 0.12, elL: -0.15, elR: -0.15 };
function mezcla(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF[n] ?? 0, b[n] ?? DEF[n] ?? 0, k);
  return o;
}
// Foto de los dedos y el pulgar de las dos manos (para mezclar después).
function capDedos(m) {
  const out = {};
  for (const s of [-1, 1]) {
    const h = m.userData.arms[s].hand;
    out[s] = {
      f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.z]),
      tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone(),
    };
  }
  return out;
}
const _q = new THREE.Quaternion();
function ponDedos(m, A, B, k, solo = null) {
  for (const s of solo ? [solo] : [-1, 1]) {
    const h = m.userData.arms[s].hand, a = A[s], b = B[s];
    h.children.slice(2, 6).forEach((f, i) => {
      const x = a.f[i], y = b.f[i];
      f.rotation.set(lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k));
      f.children[1].rotation.set(0, 0, lerp(x[3], y[3], k));
    });
    const th = h.children[1];
    th.position.lerpVectors(a.tp, b.tp, k);
    th.quaternion.copy(_q.copy(a.tq).slerp(b.tq, k));
  }
}
// Sostener un disco (moneda, reloj) que mira a +z, por el borde a las 3 y a
// las 9: palmas contra el canto, dedos hacia abajo siguiendo la curva.
// C: centro (mundo), R: radio del canto, grosor; o.extra separa las manos (para
// la pose «abierta» antes de cerrar), o.aire: aire de la palma al canto.
function sostener(m, base, C, R, grosor, scene, o = {}) {
  const p = { ...base };
  const caja3 = new THREE.Box3(V(C.x - R, C.y - R, C.z - grosor / 2), V(C.x + R, C.y + R, C.z + grosor / 2)).expandByScalar(0.07);
  for (const s of [-1, 1]) {
    const obj = V(C.x + s * (R + 0.083 + (o.aire ?? 0.014) + (o.extra ?? 0)), C.y + (o.dy ?? 0), C.z + (o.dz ?? 0));
    const res = alcanzar(m, s, obj, V(-s, 0, 0), p, {
      wN: 1.2, dedosDir: V(0, -1, o.dedZ ?? 0.25).normalize(), wD: 0.35, fuera: [caja3],
      inicios: [[-0.9, 0, 0.1, -0.9], [-0.7, -s * 0.3, 0.05, -1.1], [-1.1, s * 0.2, 0.2, -0.6], [-0.5, -s * 0.6, 0.3, -1.4]],
    });
    if (globalThis.__dbgD) console.log("sostener", s, res.toFixed(4));
  }
  m.pose(p);
  const prox = new THREE.Mesh(new THREE.CylinderGeometry(R, R, grosor, 48), new THREE.MeshBasicMaterial());
  prox.rotation.x = PI / 2; prox.position.copy(C); prox.visible = false; scene.add(prox); prox.updateMatrixWorld(true);
  for (const s of [-1, 1]) { m.userData.dedos[s](o.cierre ?? 0.2); pulgar(m, s, "plano"); if (!o.extra) cerrarSobre(m, s, prox, { aire: o.aireDedos ?? 0.012 }); }
  scene.remove(prox);
  return p;
}

// ---------- utilería propia ----------
// Sector de disco extruido (cara hacia +z, centro del disco en el origen).
function sectorGeo(R, a0, a1, T, bev = 0.025) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, R - bev, a0, a1, false); sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: T - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 64 });
  g.translate(0, 0, -(T - 2 * bev) / 2);
  return g;
}
function anilloGeo(R, r, a0, a1, T, bev = 0.02) {
  const sh = new THREE.Shape(); sh.absarc(0, 0, R - bev, a0, a1, false); sh.absarc(0, 0, r + bev, a1, a0, true); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: T - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 64 });
  g.translate(0, 0, -(T - 2 * bev) / 2);
  return g;
}
// Porción de la moneda: cara y canto levantado. El origen es el centro del disco.
function porcion(R, a0, a1, T, cara, canto) {
  const g = new THREE.Group();
  const m1 = mesh(sectorGeo(R - 0.05, a0, a1, T), cara); m1.name = "cara"; g.add(m1);
  const m2 = mesh(anilloGeo(R, R - 0.11, a0, a1, T + 0.05), canto); m2.name = "canto"; g.add(m2);
  return g;
}
// Moneda chica dorada acostada (para el frasco y las manos): kit coin() mira a +z.
function monedaAcostada(r) { const c = coin(r); const g = new THREE.Group(); c.rotation.x = -PI / 2; g.add(c); return g; }
// Frasco de vidrio abierto con su relleno de monedas (sube con lleno(k)).
function frasco(o = {}) {
  const R = o.r ?? 0.3, H = o.alto ?? 0.66, g = new THREE.Group();
  const vidrio = new THREE.MeshStandardMaterial({ color: "#e6f6f8", roughness: 0.15, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const pared = mesh(new THREE.CylinderGeometry(R, R * 0.97, H, 48, 1, true), vidrio, false); pared.position.y = H / 2; pared.renderOrder = 3; g.add(pared);
  g.add(at(mesh(G.cyl(R * 0.97, R * 0.97, 0.04, 48), mat("#cfe7ea", { r: 0.4, opacity: 0.7 }), false), 0, 0.02, 0));
  const borde = mesh(new THREE.TorusGeometry(R + 0.005, 0.028, 10, 48), mat("#d8eef1", { r: 0.35 })); borde.rotation.x = PI / 2; borde.position.y = H; g.add(borde);
  // Cinta naranja con el corazoncito de la propina.
  const et = canvasTex(512, 128, (c, W, Hh) => {
    c.fillStyle = DRC.naranja; c.fillRect(0, 0, W, Hh);
    c.fillStyle = "#fff"; c.beginPath(); const x = W / 2, y = 70;
    c.moveTo(x, y + 30); c.bezierCurveTo(x - 60, y - 10, x - 30, y - 50, x, y - 22); c.bezierCurveTo(x + 30, y - 50, x + 60, y - 10, x, y + 30); c.fill();
  });
  const cinta = mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.13, 48, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: et, roughness: 0.7 }), false);
  et.colorSpace = THREE.SRGBColorSpace; cinta.position.y = H * 0.42; g.add(cinta);
  // Relleno: cilindro con rayas de cantos de monedas + monedas sueltas arriba.
  const rayas = canvasTex(64, 256, (c, W, Hh) => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? "#e0a92a" : "#f5c445"; c.fillRect(0, i * 8, W, 8); } }, { repeat: [6, 3] });
  const relleno = mesh(G.cyl(R * 0.9, R * 0.9, 1, 40), new THREE.MeshStandardMaterial({ map: rayas, roughness: 0.4, metalness: 0.5 }), false);
  g.add(relleno);
  const arriba = new THREE.Group(); g.add(arriba);
  const rr = prng(31);
  for (let i = 0; i < 7; i++) {
    const c = monedaAcostada(0.095); const a = (i / 7) * PI * 2, d = i === 0 ? 0 : R * 0.48;
    c.position.set(Math.cos(a) * d, 0.012 + rr() * 0.01, Math.sin(a) * d); c.rotation.set((rr() - 0.5) * 0.25, rr() * PI, (rr() - 0.5) * 0.25); arriba.add(c);
  }
  const fondo = 0.04;
  g.userData = {
    R, H, borde,
    lleno: (k) => {
      const h = Math.max(0.001, (H - fondo - 0.035) * clamp(k));
      relleno.scale.y = h; relleno.position.y = fondo + h / 2; relleno.visible = k > 0.005;
      arriba.position.y = fondo + h; arriba.visible = k > 0.02;
    },
    topY: (k) => fondo + Math.max(0.001, (H - fondo - 0.035) * clamp(k)),
  };
  g.userData.lleno(0);
  return g;
}
// Huacal de madera (base en y = 0).
function huacal(w = 0.8, h = 0.5, d = 0.6) {
  const g = new THREE.Group(), mad = mat("#c89a62", { r: 0.85 }), mad2 = mat("#b3864f", { r: 0.85 });
  g.add(at(mesh(G.box(w, h, d, 0.04), mad2), 0, h / 2, 0));
  for (const y of [0.1, 0.5, 0.9]) for (const s of [-1, 1]) g.add(at(mesh(G.box(w + 0.02, h * 0.2, 0.03, 0.012), mad), 0, h * y, s * (d / 2 + 0.008)));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.07, h + 0.01, d + 0.04, 0.02), mad), s * (w / 2 - 0.035), h / 2, 0));
  return g;
}
// Maceta con planta redonda.
function maceta(seed = 1, c = "#e9876a") {
  const r = prng(seed), g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.24, 0.18, 0.4, 24), mat(c, { r: 0.8 })), 0, 0.2, 0));
  g.add(at(mesh(G.cyl(0.25, 0.25, 0.06, 24), mat("#f6e6c6", { r: 0.8 })), 0, 0.4, 0));
  const hoja = [mat("#4e9a46", { r: 0.8 }), mat("#66b552", { r: 0.8 })];
  for (let i = 0; i < 5; i++) { const b = at(mesh(G.sph(0.16 + r() * 0.08, 16), hoja[i % 2]), (r() - 0.5) * 0.26, 0.55 + r() * 0.25, (r() - 0.5) * 0.2); g.add(b); }
  return g;
}
// Losas de la plaza: juntas finas (cajas sin redondear).
function juntas(g, w, d, paso, color, y = 0.002) {
  const m = mat(color, { r: 0.9 });
  for (let x = -w / 2 + paso; x < w / 2 - 0.01; x += paso) g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.004, d), m, false), x, y, 0));
  for (let z = -d / 2 + paso; z < d / 2 - 0.01; z += paso) g.add(at(mesh(new THREE.BoxGeometry(w, 0.004, 0.02), m, false), 0, y, z));
}
// Entra creciendo: 0 → 1.08 → 1.
const crece = (t, a, d = 0.45) => { const k = clamp((t - a) / d); return k <= 0 ? 0.0001 : E.outBack(k); };

// ======================================================================
// 9. GANANCIA (48.46–57.13): la moneda partida; el 85 % naranja pasa a sus
// manos con «85 %»; el frasco de propinas se llena entero: «100 % propinas».
// Voz: conductor? 49.24, ochenta 51.16, ciento 52.20–52.52, viaje 53.84,
// cien 54.84, ciento 55.32–55.56, propinas 55.96–56.76.
// ======================================================================
export async function ganancia(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#f7a76f", bottom: "#ffe3c4", fog: "#ffd6b4", fogNear: 16, fogFar: 46, fov: 40,
    keyColor: "#ffe0bc", key: 2.7, keyPos: [5, 9, 8], rimColor: "#bfe1ff", rim: 1.0, rimPos: [-6, 5, -6],
    hemiTop: "#fff0de", hemiBottom: "#9a7656", hemi: 0.7, shadowSize: 7,
  });
  sol.target.position.set(0, 0, 0);
  // Plaza de Ocean Drive al atardecer: losas crema, acera, calle y edificios
  // art déco al fondo, palmeras.
  const plaza = piso({ ancho: 9, fondo: 8, color: "#f1dcc0", borde: "#c9a987" }); plaza.position.z = 1.2; scene.add(plaza);
  juntas(plaza, 9, 8, 1.0, "#dcc3a1");
  // Franja naranja pintada en el piso (zona de conductores).
  scene.add(at(mesh(new THREE.BoxGeometry(5.2, 0.006, 0.12), mat(DRC.naranja, { r: 0.8 }), false), 0, 0.004, 1.6));
  scene.add(at(mesh(new THREE.BoxGeometry(5.2, 0.006, 0.12), mat(DRC.naranja, { r: 0.8 }), false), 0, 0.004, -1.7));
  const fondo = new THREE.Group(); fondo.position.z = -5.2; scene.add(fondo);
  fondo.add(at(mesh(G.box(26, 0.1, 3.2, 0.02), mat("#3d3f47", { r: 0.95 })), 0, -0.05, 0.6));
  fondo.add(at(mesh(G.box(26, 0.14, 1.4, 0.02), mat("#efe0c8", { r: 0.9 })), 0, 0.02, -1.7));
  [["rosa", -6.2, 2.8], ["menta", -3.0, 3.3], ["crema", 0.2, 2.9], ["celeste", 3.4, 3.4], ["rosa", 6.6, 2.7]].forEach(([c, x, h], i) => {
    const e = edificioDeco({ color: c, ancho: 3.0, alto: h, fondo: 1.8, pisos: 2, letrero: i === 1 ? "HOTEL" : i === 3 ? "MIAMI" : null, neon: i === 1 }); e.position.set(x, 0, -3.3); fondo.add(e);
  });
  [[-4.6, 3, 1], [-1.4, 13, -1], [1.9, 7, 1], [5.0, 21, -1]].forEach(([x, sd, s]) => { const p = palmera({ alto: 3.3, semilla: sd, inclinacion: 0.25, dir: s > 0 ? 0.4 : 2.6 }); p.position.set(x, 0, -2.0); fondo.add(p); });
  // Utilería del frente (llena el piso sin tocar la franja de los subtítulos).
  const m1 = maceta(3); m1.position.set(-1.75, 0, 3.0); scene.add(m1);
  const m2 = maceta(8, "#3fae9f"); m2.position.set(-0.95, 0, 3.55); m2.scale.setScalar(0.8); scene.add(m2);
  const m3 = maceta(12, "#f08fae"); m3.position.set(2.25, 0, -1.2); scene.add(m3);
  const cajasP = new THREE.Group(); cajasP.position.set(-2.2, 0, -1.05); scene.add(cajasP);
  // Banca de la plaza (al frente, a la izquierda).
  const banca = new THREE.Group(); banca.position.set(-1.0, 0, 2.15); scene.add(banca);
  banca.add(at(mesh(G.box(1.3, 0.08, 0.42, 0.03), mat("#c98a52", { r: 0.75 })), 0, 0.42, 0));
  banca.add(at(mesh(G.box(1.3, 0.3, 0.06, 0.03), mat("#c98a52", { r: 0.75 })), 0, 0.68, -0.19));
  for (const x of [-0.55, 0.55]) banca.add(at(mesh(G.box(0.07, 0.42, 0.38, 0.02), mat(DRC.carbon, { r: 0.5 })), x, 0.21, 0));
  { const a = caja(); cajasP.add(a); const b = caja({ ancho: 0.48, alto: 0.32, fondo: 0.4 }); b.position.set(0.04, 0.38, 0.01); b.rotation.y = 0.25; cajasP.add(b); }
  const m4 = maceta(5, "#e9876a"); m4.position.set(1.55, 0, 2.7); scene.add(m4);
  const cono = new THREE.Group(); cono.position.set(0.85, 0, 3.3); scene.add(cono);
  cono.add(at(mesh(G.box(0.42, 0.05, 0.42, 0.02), mat(DRC.naranja2, { r: 0.6 })), 0, 0.025, 0));
  cono.add(at(mesh(new THREE.ConeGeometry(0.17, 0.55, 24), mat(DRC.naranja, { r: 0.6 })), 0, 0.32, 0));
  cono.add(at(mesh(G.cyl(0.11, 0.125, 0.08, 24), mat("#f5f5f7", { r: 0.6 })), 0, 0.3, 0));

  // Conductor (casco con el visor arriba, cara visible).
  const c = conductor({ casco: true, visorAbierto: 1 });
  c.position.set(-0.2, 0, 0.3); scene.add(c);
  scene.updateMatrixWorld(true);
  const dedos0 = capDedos(c);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18, smile: 1 };

  // Moneda gigante que flota sobre su pedestal (con un aro de luz): un pastel
  // con el 15 % gris arriba a la derecha y el 85 % naranja.
  const R = 0.55, T = 0.15, CUT = 0.15 * PI, AB = PI / 3; // medio ángulo del 15 % y su bisectriz
  const PX = 1.0, PZ = -0.45;
  const ped = new THREE.Group(); ped.position.set(PX, 0, PZ); scene.add(ped);
  const PH = 0.55;
  ped.add(at(mesh(G.cyl(0.5, 0.56, PH, 40), mat(DRC.carbon, { r: 0.6 })), 0, PH / 2, 0));
  ped.add(at(mesh(G.cyl(0.565, 0.565, 0.07, 40), mat(DRC.naranja, { r: 0.6 })), 0, PH - 0.16, 0));
  const aro = mesh(new THREE.TorusGeometry(0.4, 0.03, 10, 48), new THREE.MeshStandardMaterial({ color: "#ffd2b0", emissive: "#ff8a4a", emissiveIntensity: 1.6, roughness: 0.5 }), false);
  aro.rotation.x = PI / 2; aro.position.y = PH + 0.01; ped.add(aro);
  const Y_MON = PH + 0.2 + R;
  const moneda = new THREE.Group(); moneda.position.set(PX, Y_MON, PZ); scene.add(moneda);
  const naranja = mat(DRC.naranja, { r: 0.5 }), naranja2 = mat(DRC.naranja2, { r: 0.5 });
  const pzA = porcion(R, AB + CUT, AB - CUT + 2 * PI, T, naranja, naranja2); moneda.add(pzA);
  const pzB = porcion(R, AB - CUT, AB + CUT, T, mat("#9a9da6", { r: 0.6 }), mat("#7d8089", { r: 0.6 })); moneda.add(pzB);
  const GAP = 0.035, uB = V(Math.cos(AB), Math.sin(AB), 0);
  // «85 %» sobre la cara naranja (crece en su palabra).
  const t85 = text3d(ctx.font, "85 %", { size: 0.36, depth: 0.04, bevel: 0.012, bevelSize: 0.008, mat: mat("#ffffff", { r: 0.5 }), side: mat("#d9d9de", { r: 0.6 }) });
  const t85g = new THREE.Group(); t85g.position.set(-0.04, -0.1, T / 2 + 0.035); t85g.add(t85); pzA.add(t85g);
  const ESC_M = 0.93; // la porción se achica un poco al llegar a las manos

  // Pose de sostener la porción: el centro del disco frente al pecho.
  const CH = V(-0.2, 0.98, 0.3 + 0.48);
  const Rc = (R + 0.01) * ESC_M; // el canto (bisel incluido)
  const pHold = sostener(c, P0, CH, Rc, T + 0.05, scene, { aire: 0.016 });
  const dedosHold = capDedos(c);
  const pOpen = sostener(c, P0, V(CH.x, CH.y + 0.05, CH.z), Rc, T + 0.05, scene, { extra: 0.14 });
  const dedosOpen = capDedos(c);
  c.pose(P0); ponDedos(c, dedos0, dedos0, 0);

  // Frasco de propinas sobre un huacal a la izquierda.
  const JX = -1.35, JZ = -0.2;
  const hc = huacal(0.8, 0.5, 0.62); hc.position.set(JX, 0, JZ); scene.add(hc);
  const fr = frasco({ r: 0.3, alto: 0.66 }); const frG = new THREE.Group(); frG.position.set(JX, 0.5, JZ); frG.add(fr); scene.add(frG);
  const caen = [];
  const rc = prng(77);
  for (let i = 0; i < 14; i++) { const m = monedaAcostada(0.1); m.visible = false; scene.add(m); caen.push({ m, t0: 54.5 + i * 0.075 + rc() * 0.03, dx: (rc() - 0.5) * 0.2, dz: (rc() - 0.5) * 0.14, sp: 4 + rc() * 5, ph: rc() * 6 }); }
  const t100 = text3d(ctx.font, "100 %", { size: 0.38, depth: 0.08, bevel: 0.02, bevelSize: 0.012, mat: mat(DRC.naranja, { r: 0.5 }), side: mat(DRC.naranja2, { r: 0.6 }) });
  const tProp = text3d(ctx.font, "propinas", { size: 0.2, depth: 0.05, bevel: 0.012, bevelSize: 0.008, mat: mat("#ffffff", { r: 0.5 }), side: mat("#c9ccd4", { r: 0.6 }) });
  const t100g = new THREE.Group(); t100g.position.set(JX, 1.95, JZ + 0.05); t100g.add(t100); scene.add(t100g);
  const tPropG = new THREE.Group(); tPropG.position.set(JX, 1.58, JZ + 0.05); tPropG.add(tProp); scene.add(tPropG);
  // Placa oscura detrás de «propinas» (letra blanca sobre el cielo claro).
  const placa = at(mesh(G.box(1.08, 0.3, 0.05, 0.1), mat(DRC.carbon, { r: 0.6 })), 0, 0, -0.06); tPropG.add(placa);

  const T9 = { gira: 49.25, abre: 50.45, sube: 51.12, llega: 52.05, cierra: 52.3, jarro: 53.95, lluvia: 54.5, lleno: 55.56 };
  const pA0 = V(), pA1 = V(), pTmp = V();
  if (globalThis.__dbgD) globalThis.__dbgD.ganancia = { THREE, scene, camera, c, pzA, pzB, moneda, ped, fr, frG, hc, caen: caen.map((q) => q.m), t100g, tPropG, cajasP };

  return {
    scene, camera, bloom: 0.4, vig: 0.26,
    update(t) {
      // Cámara: plano general desde arriba que se acerca despacio y al final
      // mira un poco hacia el frasco.
      const kz = seg(t, 48.3, 57.3, E.inOutSine), kp = seg(t, 53.6, 55.2, E.inOut);
      camera.position.set(lerp(0.05, -0.15, kp), lerp(4.75, 4.55, kz), lerp(9.5, 9.0, kz));
      camera.lookAt(lerp(-0.05, -0.2, kp), 0.28, 0);
      // Moneda: flota (sube y baja), gira una vuelta al «¿Eres conductor?» y se parte.
      const kg = seg(t, T9.gira, T9.gira + 1.0, E.inOut);
      moneda.rotation.y = kg * PI * 2;
      moneda.position.y = Y_MON + 0.04 * Math.sin(t * 2.1);
      const gap = GAP * seg(t, T9.abre, T9.abre + 0.35, E.outBack);
      pzB.position.copy(uB).multiplyScalar(gap);
      // 85 %: se despega (anticipa hacia atrás), sube en arco y baja a las manos.
      const ks = seg(t, T9.sube, T9.llega, E.inOut);
      if (t < T9.sube) { pzA.position.set(0, -0.05 * Math.sin(PI * seg(t, T9.sube - 0.3, T9.sube, E.lin)), 0); pzA.rotation.set(0, 0, 0); pzA.scale.setScalar(1); }
      else {
        // En coordenadas de mundo (la moneda ya no gira: kg = 1).
        pA0.copy(moneda.position);
        const u = ks, mid = V(0.75, 2.6, 0.5);
        pTmp.copy(pA0).multiplyScalar((1 - u) * (1 - u)).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(CH, u * u);
        const asienta = Math.sin(PI * seg(t, T9.llega, T9.llega + 0.35, E.lin)) * -0.02;
        pzA.position.set(pTmp.x - moneda.position.x, pTmp.y - moneda.position.y + asienta, pTmp.z - moneda.position.z);
        pzA.rotation.set(0, 0, Math.sin(PI * u) * 0.3 * (1 - u));
        pzA.scale.setScalar(lerp(1, ESC_M, E.inOut(u)));
      }
      // Rótulo «85 %»: crece en «ochenta y cinco por ciento».
      t85g.scale.setScalar(crece(t, 51.6, 0.5));
      // Brazos: reposo → abiertos (reciben) → cerrados sobre el canto.
      const ko = seg(t, T9.sube + 0.25, T9.llega - 0.05, E.inOut), kc = seg(t, T9.llega, T9.cierra, E.inOut);
      let p = mezcla(mezcla(P0, pOpen, ko), pHold, kc);
      // Antes de recibir: mira a la cámara («¿Eres conductor?»), luego a la moneda.
      const look = key(t, [[48.3, 0.05], [49.6, 0.0], [50.3, 0.32], [51.3, 0.32], [52.0, -0.05], [54.2, -0.05], [55.0, -0.38], [56.3, -0.38], [56.9, 0.0]]);
      const nod = key(t, [[48.3, -0.04], [49.3, 0.06], [49.8, -0.04], [51.6, 0.04], [52.4, 0.12], [53.2, 0.04], [56.6, 0.08], [57.2, 0.02]]);
      p = { ...p, look, nod, blink: blinkAt(t, 3), smile: lerp(1, 1.35, seg(t, 52.2, 52.6)), smileW: lerp(1, 1.12, seg(t, 52.2, 52.6)), brow: 0.015 * seg(t, 52.2, 52.6) };
      c.pose(p);
      if (kc > 0) ponDedos(c, dedosOpen, dedosHold, kc); else ponDedos(c, dedos0, dedosOpen, ko);
      // Frasco: aparece en el huacal y se llena con la lluvia de monedas.
      frG.scale.setScalar(crece(t, T9.jarro, 0.45));
      const kl = seg(t, T9.lluvia + 0.25, T9.lleno, E.inOut);
      fr.userData.lleno(kl);
      const yTop = 0.5 + fr.userData.topY(kl);
      for (const q of caen) {
        const u = (t - q.t0) / 0.55;
        const yStart = 0.5 + 4.6;
        const y = yStart - (yStart - yTop) * clamp(u) * clamp(u);
        q.m.visible = u > 0 && u < 1 && y > yTop + 0.03;
        q.m.position.set(JX + q.dx, y, JZ + q.dz);
        q.m.rotation.set(Math.sin(t * q.sp + q.ph) * 0.5, t * q.sp, Math.cos(t * q.sp * 0.7 + q.ph) * 0.4);
      }
      // «100 %» al llenarse; «propinas» en su palabra.
      t100g.scale.setScalar(crece(t, 55.5, 0.45));
      tPropG.scale.setScalar(crece(t, 55.92, 0.42));
      t100g.rotation.y = 0.12 * Math.sin(t * 1.3); tPropG.rotation.y = 0.1 * Math.sin(t * 1.3 + 0.6);
    },
  };
}

// Provisionales (se reemplazan abajo).
function provisional(color) { return async () => { const { scene, camera } = stage({ top: color, bottom: "#0b0b0c" }); camera.position.set(0, 3, 9); camera.lookAt(0, 1, 0); scene.add(at(mesh(G.box(2, 2, 2), mat("#ff7a3d")), 0, 1, 0)); return { scene, camera, update() {} }; }; }
export const eliges = provisional("#2a2a30");
export const caminos = provisional("#2a2a30");
