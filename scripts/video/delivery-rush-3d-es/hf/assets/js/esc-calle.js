// Escenas 1 y 2 de «Delivery Rush Florida 3D».
// 1 · calle (0 a 3.31 s): «¿Necesitas enviar algo hoy en Miami?». Una calle
//     art déco de Miami por la mañana; la clienta (camisa coral) sale por la
//     puerta de su tienda con una caja y sobre la caja salta un reloj de
//     juguete que suena con las agujas corriendo. La cámara la empuja suave.
// 2 · vehiculos (3.31 a 8.89 s): «Delivery Rush Florida. Mensajería urgente
//     en moto, auto y van.». Ocean Drive con la playa y el mar al fondo: arriba
//     crece el cartel con el logo; por la calle entran la moto (con el
//     conductor), el auto y la van, y cada uno dobla hacia la plaza y frena en
//     tres cuartos justo en su palabra.
// update(t) recibe los segundos del video y es determinista.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, stage, walk, blinkAt, cloud, text3d } from "./kit.js";
import { DRC, moto, montar, conductor, clienta, caja, alcanzar, cerrarSobrePlano, pulgar, auto, van, palmera, edificioDeco, calle as tramoCalle } from "./drf-kit.js";

const PI = Math.PI;
// Rebote corto al crecer (2 % de más, no 10 %: el reloj crece pegado a la barbilla).
const outBackSuave = (k) => 1 + 1.8 * (k - 1) ** 3 + 0.8 * (k - 1) ** 2;
// Segundos de la voz (tiempos.json).
const V = { necesitas: 0.425, enviar: 1.065, algo: 1.545, hoy: 1.745, miami: 2.345, miamiFin: 2.905,
  delivery: 3.72, rush: 4.28, florida: 4.6, mensajeria: 5.4, urgente: 6.16, moto: 6.867, auto: 7.56, van: 8.12, vanFin: 8.52 };

// ---------------------------------------------------------------- personajes vivos
// Ronda 3 (brief, punto 4: nadie se queda quieto más de 1.5 s). Respirar: el
// pecho (el torso y la franja de la chaqueta que lo envuelve) crece 1.5 % de
// ancho y fondo y 0.75 % de alto, y vuelve, cada T segundos. Los hombros y
// las manos no se mueven: la caja y los puños siguen agarrados igual.
function pechoDe(m) {
  const sp = m.userData.spine, torso = sp.children[0];
  const franja = sp.children.filter((o) => o.isMesh && o !== torso && o.geometry.type === "CylinderGeometry" && Math.abs((o.geometry.parameters.radiusTop ?? 0) - 0.366) < 1e-3);
  return [torso, ...franja].map((o) => ({ o, s: o.scale.clone() }));
}
function respirar(pecho, t, T = 2.8, A = 0.015, fase = 0) {
  const b = A * (0.5 - 0.5 * Math.cos((2 * PI * t) / T + fase));
  for (const { o, s } of pecho) o.scale.set(s.x * (1 + b), s.y * (1 + 0.5 * b), s.z * (1 + b));
}

// ---------------------------------------------------------------- utilería común
// Maceta de baldosa con arbusto y flores (base en y = 0).
function maceta(o = {}) {
  const g = new THREE.Group(), r = prng(o.semilla ?? 5);
  const w = o.ancho ?? 0.7, h = o.alto ?? 0.42, d = o.fondo ?? 0.5;
  g.add(at(mesh(G.box(w, h, d, 0.06), mat(o.color ?? "#f6efe4", { r: 0.8 })), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.04, 0.07, d + 0.04, 0.03), mat(o.borde ?? "#f28fb0", { r: 0.75 })), 0, h - 0.02, 0));
  const hoja = [mat("#4e9a46", { r: 0.85 }), mat("#66b552", { r: 0.85 })];
  const n = Math.max(3, Math.round(w / 0.22));
  for (let i = 0; i < n; i++) {
    const rr = 0.16 + r() * 0.08, b = at(mesh(G.sph(rr, 16), hoja[i % 2]), -w / 2 + 0.12 + ((w - 0.24) * i) / Math.max(1, n - 1), h + rr * 0.55, (r() - 0.5) * d * 0.35);
    b.scale.y = 0.85; g.add(b);
  }
  const flor = ["#ff6fa8", "#ffd23f", "#ffffff", "#ff8a5c"];
  for (let i = 0; i < n * 3; i++) g.add(at(mesh(G.sph(0.045, 8), mat(flor[i % 4], { r: 0.6 }), false), (r() - 0.5) * (w - 0.1), h + 0.2 + r() * 0.12, (r() - 0.5) * d * 0.6));
  return g;
}
// Hidrante de juguete.
function hidrante() {
  const g = new THREE.Group(), m = mat("#f2c14e", { r: 0.6 }), m2 = mat("#d9a531", { r: 0.6 });
  g.add(at(mesh(G.cyl(0.16, 0.18, 0.08, 20), m2), 0, 0.04, 0));
  g.add(at(mesh(G.cyl(0.12, 0.13, 0.5, 20), m), 0, 0.33, 0));
  g.add(at(mesh(G.sph(0.13, 20), m), 0, 0.6, 0));
  g.add(at(mesh(G.cyl(0.03, 0.03, 0.08, 10), m2), 0, 0.75, 0));
  for (const s of [-1, 1]) g.add(at(mesh(G.cyl(0.055, 0.055, 0.12, 14), m2), s * 0.15, 0.42, 0)).children.at(-1).rotation.z = PI / 2;
  return g;
}
// Flamenco rosado de jardín (el adorno de Miami), sobre dos patas finas.
// Base (puntas de las patas) en y = 0, pico hacia +z. Mide unos 0.9.
function flamenco(o = {}) {
  const g = new THREE.Group();
  const rosa = mat(o.color ?? "#f47ea8", { r: 0.7 }), rosa2 = mat("#e8638f", { r: 0.7 }), osc = mat("#2b2c32", { r: 0.6 });
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.cyl(0.012, 0.012, 0.5, 8), rosa2), s * 0.035, 0.25, 0));
    g.add(at(mesh(G.box(0.05, 0.015, 0.07, 0.006), rosa2), s * 0.035, 0.008, 0.02));
  }
  const cuerpo = at(mesh(G.sph(1, 28), rosa), 0, 0.58, -0.02); cuerpo.scale.set(0.13, 0.1, 0.2); cuerpo.rotation.x = 0.25; g.add(cuerpo);
  const cola = at(mesh(new THREE.ConeGeometry(0.06, 0.14, 14), rosa2), 0, 0.63, -0.21); cola.rotation.x = -2.0; g.add(cola);
  for (const s of [-1, 1]) { const ala = at(mesh(G.sph(1, 20), rosa2), s * 0.1, 0.6, -0.04); ala.scale.set(0.035, 0.07, 0.15); ala.rotation.x = 0.3; g.add(ala); }
  // Cuello en S que sube desde el pecho hasta la cabeza.
  const cu = new THREE.CatmullRomCurve3([[0, 0.62, 0.14], [0, 0.72, 0.17], [0, 0.8, 0.09], [0, 0.88, 0.06], [0, 0.93, 0.11]].map((p) => new THREE.Vector3(...p)));
  g.add(mesh(new THREE.TubeGeometry(cu, 24, 0.022, 10, false), rosa));
  g.add(at(mesh(G.sph(0.048, 18), rosa), 0, 0.94, 0.12));
  const pico = at(new THREE.Group(), 0, 0.93, 0.16); pico.rotation.x = -0.9; g.add(pico);
  pico.add(at(mesh(new THREE.ConeGeometry(0.022, 0.06, 12), mat("#fbf6ee", { r: 0.6 })), 0, -0.02, 0)).children.at(-1).rotation.x = PI;
  pico.add(at(mesh(new THREE.ConeGeometry(0.011, 0.03, 10), osc), 0, -0.064, 0)).children.at(-1).rotation.x = PI;
  for (const s of [-1, 1]) g.add(at(mesh(G.sph(0.009, 8), osc, false), s * 0.04, 0.955, 0.14));
  return g;
}
// Farol de calle con globo cálido.
function farol(h = 3.2) {
  const g = new THREE.Group(), negro = mat("#2b2c32", { r: 0.5, m: 0.3 });
  g.add(at(mesh(G.cyl(0.12, 0.15, 0.2, 16), negro), 0, 0.1, 0));
  g.add(at(mesh(G.cyl(0.05, 0.06, h, 12), negro), 0, h / 2, 0));
  g.add(at(mesh(G.cyl(0.13, 0.08, 0.1, 16), negro), 0, h + 0.03, 0));
  g.add(at(mesh(G.sph(0.19, 20), new THREE.MeshStandardMaterial({ color: "#fff1d6", emissive: "#ffc46a", emissiveIntensity: 0.55, roughness: 0.5 }), false), 0, h + 0.25, 0));
  g.add(at(mesh(G.cyl(0.03, 0.09, 0.08, 12), negro), 0, h + 0.47, 0));
  return g;
}
// Mesa de café con sombrilla a rayas y dos sillas.
function cafe(o = {}) {
  const g = new THREE.Group(), blanco = mat("#f7f3ec", { r: 0.7 }), metal = mat("#3a3c44", { r: 0.5, m: 0.4 });
  g.add(at(mesh(G.cyl(0.36, 0.36, 0.05, 28), blanco), 0, 0.75, 0));
  g.add(at(mesh(G.cyl(0.035, 0.035, 0.72, 10), metal), 0, 0.37, 0));
  g.add(at(mesh(G.cyl(0.2, 0.22, 0.03, 20), metal), 0, 0.015, 0));
  // Sombrilla: cono bajo con gajos de dos colores.
  const n = 8, R = 1.0;
  for (let i = 0; i < n; i++) {
    const gajo = mesh(new THREE.ConeGeometry(R, 0.42, 2, 1, true, (i / n) * PI * 2, (PI * 2) / n), mat(i % 2 ? (o.c1 ?? "#ff8a5c") : "#fbf6ee", { r: 0.75, side: THREE.DoubleSide }));
    gajo.position.y = 2.05; g.add(gajo);
  }
  g.add(at(mesh(G.cyl(0.025, 0.025, 1.5, 8), metal), 0, 1.5, 0));
  g.add(at(mesh(G.sph(0.05, 10), blanco), 0, 2.28, 0));
  for (const [x, z, ry] of [[-0.58, 0.1, 0.5], [0.58, -0.05, -0.6]]) {
    const s = at(new THREE.Group(), x, 0, z); s.rotation.y = ry; g.add(s);
    s.add(at(mesh(G.box(0.38, 0.05, 0.36, 0.02), mat(o.c2 ?? "#3fae9f", { r: 0.7 })), 0, 0.46, 0));
    s.add(at(mesh(G.box(0.38, 0.4, 0.05, 0.02), mat(o.c2 ?? "#3fae9f", { r: 0.7 })), 0, 0.68, -0.17 * Math.sign(x)));
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.add(at(mesh(G.cyl(0.018, 0.018, 0.45, 6), metal), a * 0.15, 0.225, b * 0.14));
  }
  return g;
}
// La caja agarrada de verdad (auditoría v2, 0.4 a 3.1 s: con cargar() del kit
// la caja quedaba lejos del pecho, los brazos estirados no llegaban y las
// palmas quedaban abiertas arriba de la caja). Aquí la caja va pegada a la
// barriga (1.5 cm de aire), cada palma se apoya en la parte baja del costado
// (a 6 mm), la muñeca gira para que los dedos apunten adelante y los cuatro
// dedos se cierran por el borde del frente hasta quedar sobre la cara de
// adelante (a 4 a 6 mm del cartón): desde la cámara se ven los dedos por el
// borde. Medido en 3D: nada de la mano ni del brazo entra en la caja.
// o: { y, z (centro de la caja en el cuerpo), palma [sobre el fondo, detrás
// del frente], dedos [y, z] (dirección), pulgar [x, y, z] (en la mano),
// fuera (aire del antebrazo), pose }. Devuelve la pose de los brazos.
function cargarAbajo(m, cj, o) {
  const { w, h, d } = cj.userData.medidas, body = m.userData.body;
  const p = { ...(o.pose || {}) };
  body.add(cj); cj.position.set(0, o.y - h / 2, o.z); cj.rotation.set(0, 0, 0);
  for (const s of [-1, 1]) m.userData.arms[s].hand.rotation.set(0, 0, 0);
  m.pose(p); m.updateMatrixWorld(true);
  const caja3 = new THREE.Box3().setFromObject(cj.children[0]).expandByScalar(o.fuera ?? 0.08);
  const yb = o.y - h / 2, zf = o.z + d / 2;
  const qP = new THREE.Quaternion(), qW = new THREE.Quaternion(), M = new THREE.Matrix4();
  const giro = {};
  for (const s of [-1, 1]) {
    const A = m.userData.arms[s];
    // Centro de la palma: pegado al costado (4 mm), a o.palma[0] sobre el fondo
    // y a o.palma[1] detrás del frente de la caja.
    const obj = body.localToWorld(new THREE.Vector3(s * (w / 2 + 0.083 + 0.005), yb + o.palma[0], zf - o.palma[1]));
    const nrm = new THREE.Vector3(-s, 0, 0).transformDirection(body.matrixWorld);
    const dd = new THREE.Vector3(0, o.dedos[0], o.dedos[1]).normalize().transformDirection(body.matrixWorld);
    alcanzar(m, s, obj, nrm, p, { wN: 0.3, dedosDir: dd, wD: 0.3, fuera: [caja3], inicios: [[-0.9, 0, 0.1, -0.4], [-0.7, -s * 0.3, 0.05, -0.8], [-1.1, s * 0.2, 0.2, -0.2], [-0.5, -s * 0.5, 0.3, -1.0]] });
    // Muñeca: la mano queda exactamente con la palma contra el costado y los
    // dedos hacia o.dedos (ejes de la mano: palma -s·x, dedos -y, pulgar +z).
    m.pose(p); m.updateMatrixWorld(true);
    const ex = nrm.clone().multiplyScalar(-s), ey = dd.clone().negate();
    ey.addScaledVector(ex, -ey.dot(ex)).normalize();
    const ez = new THREE.Vector3().crossVectors(ex, ey);
    M.makeBasis(ex, ey, ez); qW.setFromRotationMatrix(M);
    A.el.getWorldQuaternion(qP);
    A.hand.quaternion.copy(qP.invert().multiply(qW));
    giro[s] = +(2 * Math.acos(Math.min(1, Math.abs(A.hand.quaternion.w)))).toFixed(2);
  }
  m.pose(p); m.updateMatrixWorld(true);
  for (const s of [-1, 1]) {
    m.userData.dedos[s](0);
    const th = m.userData.arms[s].hand.children[1];
    if (o.pulgar) { th.position.set(0.012 * s, -0.01, 0.1); th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(o.pulgar[0] * s, o.pulgar[1], o.pulgar[2]).normalize()); }
    else pulgar(m, s, "plano");
    cerrarSobrePlano(m, s, cj.children[0], s);
  }
  m.userData.poseCarga = p; m.userData.giroMuneca = giro;
  return p;
}

// ---------------------------------------------------------------- escena 1
// Fachada art déco de la tienda de la clienta, con la puerta abierta de
// verdad (hueco, interior iluminado y hoja que gira). Frente en z = 0,
// la acera arriba en y = 0.1.
function tiendaDeco() {
  const g = new THREE.Group();
  const W = 6.4, H = 4.75, T = 0.34, DW = 1.56, DH = 2.95, Y0 = 0.1;
  const pared = mat("#a6dfc8", { r: 0.85 }), pared2 = mat("#93d2ba", { r: 0.85 });
  const rosa = mat("#f08fae", { r: 0.75 }), blanco = mat("#fbf6ee", { r: 0.8 });
  const vidrio = mat("#7fb6c8", { r: 0.3, m: 0.1 });
  const luz = new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: 0.35, roughness: 0.4 });
  const lw = (W - DW) / 2;
  for (const s of [-1, 1]) g.add(at(mesh(G.box(lw, H, T, 0.03), pared), s * (DW / 2 + lw / 2), H / 2, -T / 2));
  g.add(at(mesh(G.box(DW + 0.04, H - DH - Y0, T, 0.03), pared), 0, Y0 + DH + (H - DH - Y0) / 2, -T / 2));
  // Zócalo rosa y cornisa blanca escalonada (corona art déco).
  for (const s of [-1, 1]) g.add(at(mesh(G.box(lw, 0.34, 0.1, 0.03), rosa), s * (DW / 2 + lw / 2), 0.17, 0.04));
  g.add(at(mesh(G.box(W + 0.12, 0.16, T + 0.16, 0.05), blanco), 0, H + 0.02, -T / 2 + 0.04));
  g.add(at(mesh(G.box(W * 0.46, 0.5, T, 0.05), pared2), 0, H + 0.35, -T / 2));
  g.add(at(mesh(G.box(W * 0.46 + 0.1, 0.1, T + 0.12, 0.04), blanco), 0, H + 0.62, -T / 2 + 0.03));
  g.add(at(mesh(G.box(W * 0.2, 0.5, T, 0.05), rosa), 0, H + 0.92, -T / 2));
  g.add(at(mesh(G.box(W * 0.2 + 0.1, 0.1, T + 0.1, 0.04), blanco), 0, H + 1.2, -T / 2 + 0.03));
  // Rayas verticales («aletas») a los lados de la puerta, hasta la corona.
  for (const s of [-1, 1]) for (const k of [0, 1]) g.add(at(mesh(G.box(0.1, H - DH - 0.6, 0.08, 0.03), blanco), s * (0.34 + k * 0.26), Y0 + DH + 0.45 + (H - DH - 0.6) / 2, 0.04));
  // Marco de la puerta y medio sol (abanico) encima.
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.16, DH + 0.1, 0.16, 0.04), blanco), s * (DW / 2 + 0.08), Y0 + (DH + 0.1) / 2, 0.02));
  g.add(at(mesh(G.box(DW + 0.48, 0.16, 0.18, 0.04), blanco), 0, Y0 + DH + 0.08, 0.03));
  const sol = at(new THREE.Group(), 0, Y0 + DH + 0.17, 0.02); g.add(sol);
  sol.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 32, 1, false, -PI / 2, PI).rotateX(PI / 2), rosa));
  for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * PI, r = mesh(G.box(0.05, 0.42, 0.03, 0.01), blanco); r.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.04); r.rotation.z = a - PI / 2; sol.add(r); }
  // Interior: cuarto cálido con repisas de paquetes (se ve por la puerta).
  const fondo = -2.6;
  const interior = new THREE.MeshStandardMaterial({ color: "#c98a5c", emissive: "#5a2e18", emissiveIntensity: 0.55, roughness: 0.9 });
  g.add(at(mesh(G.box(DW + 1.4, DH + 0.4, 0.1, 0.02), interior), 0, Y0 + DH / 2, fondo));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.1, DH + 0.4, -fondo - T, 0.02), interior), s * (DW / 2 + 0.7), Y0 + DH / 2, (fondo - T) / 2));
  g.add(at(mesh(G.box(DW + 1.4, 0.1, -fondo - T, 0.02), interior), 0, Y0 + DH + 0.2, (fondo - T) / 2));
  g.add(at(mesh(G.box(DW + 1.6, 0.1, -fondo, 0.02), mat("#8a5a3a", { r: 0.9 })), 0, Y0 - 0.05, fondo / 2));
  const madera = mat("#7a4a2a", { r: 0.8 }), carton = mat("#c99560", { r: 0.85 });
  for (let i = 0; i < 3; i++) {
    g.add(at(mesh(G.box(1.9, 0.06, 0.4, 0.02), madera), 0, Y0 + 0.7 + i * 0.75, fondo + 0.26));
    for (let j = 0; j < 4; j++) if ((i + j) % 3) g.add(at(mesh(G.box(0.34, 0.28, 0.3, 0.03), carton), -0.7 + j * 0.46, Y0 + 0.87 + i * 0.75, fondo + 0.26));
  }
  g.add(at(mesh(G.sph(0.16, 18), new THREE.MeshStandardMaterial({ color: "#fff2d8", emissive: "#ffcf86", emissiveIntensity: 0.9 }), false), 0, Y0 + DH - 0.05, fondo + 1.0));
  // Hoja de la puerta (gira hacia afuera sobre la bisagra izquierda).
  const hoja = at(new THREE.Group(), -DW / 2 + 0.02, Y0 + 0.02, 0.05); g.add(hoja);
  const teal = mat("#2f6f73", { r: 0.6 });
  hoja.add(at(mesh(G.box(DW - 0.06, DH - 0.06, 0.07, 0.03), teal), (DW - 0.06) / 2, (DH - 0.06) / 2, 0));
  for (const z of [-0.04, 0.04]) {
    const ojo = mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 28), blanco); ojo.position.set((DW - 0.06) / 2, DH * 0.66, z); hoja.add(ojo);
    hoja.add(at(mesh(G.cyl(0.21, 0.21, 0.02, 24), vidrio), (DW - 0.06) / 2, DH * 0.66, z * 0.8)).children.at(-1).rotation.x = PI / 2;
    hoja.add(at(mesh(G.box(DW - 0.4, 0.35, 0.02, 0.01), rosa), (DW - 0.06) / 2, 0.42, z * 1.05));
    hoja.add(at(mesh(G.box(0.06, 0.26, 0.05, 0.02), mat("#e0b44a", { r: 0.4, m: 0.7 })), DW - 0.24, DH * 0.45, z * 1.6));
  }
  // Vitrinas iluminadas con toldo, y ventanas con visera arriba.
  for (const s of [-1, 1]) {
    const x = s * (DW / 2 + lw / 2 + 0.05);
    g.add(at(mesh(G.box(1.75, 1.75, 0.06, 0.04), blanco), x, 1.42, 0.02));
    g.add(at(mesh(G.box(1.55, 1.55, 0.04, 0.03), luz), x, 1.42, 0.04));
    g.add(at(mesh(G.box(0.05, 1.55, 0.04, 0.01), blanco), x, 1.42, 0.07));
    // Cajitas en la vitrina (es una tienda de envíos).
    for (let j = 0; j < 3; j++) g.add(at(mesh(G.box(0.32, 0.26 + j * 0.05, 0.05, 0.02), carton), x - 0.45 + j * 0.45, 0.8 + (0.26 + j * 0.05) / 2, 0.08));
    const toldo = at(new THREE.Group(), x, 2.55, 0.3); toldo.rotation.x = 0.42; g.add(toldo);
    const n = 7;
    for (let i = 0; i < n; i++) toldo.add(at(mesh(G.box(1.9 / n + 0.002, 0.06, 0.75, 0.01), i % 2 ? blanco : rosa), -0.95 + (1.9 / n) * (i + 0.5), 0, 0));
    toldo.add(at(mesh(G.box(1.92, 0.16, 0.05, 0.02), rosa), 0, -0.07, 0.38));
    // Arriba del toldo: visera blanca y tres ojos de buey.
    g.add(at(mesh(G.box(2.1, 0.07, 0.3, 0.02), blanco), x, 3.25, 0.15));
    for (let k = 0; k < 3; k++) {
      const ox = x + (k - 1) * 0.62;
      const ob = mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 28), blanco); ob.position.set(ox, 3.85, 0.03); g.add(ob);
      g.add(at(mesh(G.cyl(0.15, 0.15, 0.03, 24), vidrio), ox, 3.85, 0.02)).children.at(-1).rotation.x = PI / 2;
    }
  }
  g.userData = { hoja, W, H };
  return g;
}

// Reloj despertador de juguete: base (puntas de las patas) en y = 0, esfera
// hacia +z. userData: piv (se mece sobre una pata), min, hora, ondas.
function reloj() {
  const g = new THREE.Group();
  const piv = new THREE.Group(); g.add(piv);
  const R = 0.145, D = 0.11, yc = 0.066 + R;
  const naranja = mat(DRC.naranja, { r: 0.5 }), osc = mat("#1b1c21", { r: 0.55 }), metal = mat("#c9ccd3", { r: 0.4, m: 0.6 });
  const cuerpo = mesh(G.cyl(R, R, D, 40), naranja); cuerpo.rotation.x = PI / 2; cuerpo.position.y = yc; piv.add(cuerpo);
  const aro = mesh(new THREE.TorusGeometry(R * 0.9, 0.016, 10, 40), mat("#f5f5f7", { r: 0.5 })); aro.position.set(0, yc, D / 2 + 0.004); piv.add(aro);
  const cara = mesh(new THREE.CircleGeometry(R * 0.86, 40), mat("#fbf7ef", { r: 0.7 }), false); cara.position.set(0, yc, D / 2 + 0.003); piv.add(cara);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2, mk = mesh(G.box(0.012, i % 3 ? 0.018 : 0.03, 0.004, 0.002), osc, false);
    mk.position.set(Math.sin(a) * R * 0.7, yc + Math.cos(a) * R * 0.7, D / 2 + 0.006); mk.rotation.z = -a; piv.add(mk);
  }
  const aguja = (L, w) => { const a = at(new THREE.Group(), 0, yc, D / 2 + 0.01); const b = mesh(G.box(w, L, 0.006, 0.002), osc, false); b.position.y = L / 2 - 0.012; a.add(b); piv.add(a); return a; };
  const hora = aguja(0.065, 0.016), min = aguja(0.1, 0.011);
  piv.add(at(mesh(G.cyl(0.014, 0.014, 0.012, 12), naranja, false), 0, yc, D / 2 + 0.016)).children.at(-1).rotation.x = PI / 2;
  // Campanas, martillo y asa.
  for (const s of [-1, 1]) {
    const c = mesh(new THREE.SphereGeometry(0.07, 20, 10, 0, PI * 2, 0, PI / 2), metal); c.position.set(s * 0.085, yc + R * 0.86, 0); c.rotation.z = -s * 0.55; piv.add(c);
    piv.add(at(mesh(G.cyl(0.012, 0.012, 0.05, 8), metal), s * 0.07, yc + R * 0.8, 0)).children.at(-1).rotation.z = -s * 0.55;
  }
  const mart = at(new THREE.Group(), 0, yc + R + 0.01, 0); piv.add(mart);
  mart.add(at(mesh(G.cyl(0.007, 0.007, 0.07, 6), metal), 0, 0.035, 0));
  mart.add(at(mesh(G.sph(0.016, 10), metal), 0, 0.072, 0));
  const asa = mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 20, PI), osc); asa.position.set(0, yc + R + 0.01, 0.0); piv.add(asa);
  // Patas: dos varitas con bolita; la bolita toca y = 0.
  const patas = [];
  for (const s of [-1, 1]) {
    const pie = at(mesh(G.sph(0.022, 12), osc), s * 0.1, 0.022, 0); piv.add(pie); patas.push(pie);
    const pa = mesh(G.cyl(0.011, 0.011, 0.075, 8), osc); pa.position.set(s * 0.088, 0.058, 0); pa.rotation.z = s * 0.35; piv.add(pa);
  }
  // Ondas de sonido (arcos naranjas) a los dos lados de las campanas.
  const ondas = [];
  const om = new THREE.MeshStandardMaterial({ color: DRC.naranja, roughness: 0.6, transparent: true, opacity: 1 });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const o = mesh(new THREE.TorusGeometry(0.1 + k * 0.07, 0.011, 6, 18, 1.0), om, false);
    o.rotation.z = s > 0 ? -0.5 : PI - 0.5; o.position.set(0, yc + 0.1, 0);
    o.userData = { s, k }; g.add(o); ondas.push(o);
  }
  g.userData = { piv, min, hora, mart, ondas, om, patas, alto: yc + R + 0.09, xPata: 0.1 };
  return g;
}

export async function calle(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#7fb4e6", bottom: "#ffd9b5", fog: "#ffd9b5", fogNear: 26, fogFar: 70,
    keyColor: "#ffe0b8", key: 2.7, keyPos: [-6, 10, 9], rimColor: "#cfe0ff", rim: 1.0, rimPos: [5, 6, -6],
    hemiTop: "#dbe8ff", hemiBottom: "#b08a6a", hemi: 0.8, shadowSize: 9, fov: 38,
  });
  sol.target.position.set(0, 0, 1.5);
  const r = prng(1101);
  // Calle: la acera de la tienda va de z 0 a 4.6 (ancha: en el primer plano
  // caben los flamencos y las flores).
  const tramo = tramoCalle({ largo: 40, ancho: 3.4, acera: 4.6, baldosa: "#f1e3cc", cebra: 0 }); tramo.position.z = 6.44; scene.add(tramo);
  scene.add(at(mesh(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), mat("#e9d6b6", { r: 0.95 }), false), 0, -0.02, 0));
  // La tienda y sus vecinos.
  const tienda = tiendaDeco(); scene.add(tienda);
  const hoja = tienda.userData.hoja;
  const vecinos = [
    { color: "rosa", x: -6.35, pisos: 2, alto: 2.5 },
    { color: "celeste", x: 6.4, pisos: 2, alto: 2.6, letrero: "HOTEL", neon: true },
    { color: "crema", x: -12.5, pisos: 2, alto: 2.8 },
    { color: "menta", x: 12.6, pisos: 2, alto: 2.4 },
  ];
  for (const v of vecinos) {
    const e = edificioDeco({ color: v.color, ancho: 3.0, alto: v.alto, pisos: v.pisos, fondo: 1.8, letrero: v.letrero, neon: v.neon, puerta: false });
    e.scale.setScalar(2.0); e.position.set(v.x, 0, -1.95); scene.add(e);
  }
  // Fila de atrás (más alta y lejana) y nubes en el cielo cálido.
  const atras = ["#f6e6c6", "#f4b9c4", "#a9d8f1", "#ade6cf", "#f3cfa8"];
  for (let i = 0; i < 9; i++) {
    const w = 5 + r() * 3, h = 9 + r() * 5;
    const b = at(mesh(G.box(w, h, 4, 0.2), mat(atras[i % 5], { r: 0.9 })), -26 + i * 6.5 + r(), h / 2, -11 - r() * 3); scene.add(b);
    b.add(at(mesh(G.box(w + 0.2, 0.3, 4.2, 0.08), mat("#fbf6ee", { r: 0.85 })), 0, h / 2, 0));
  }
  for (let i = 0; i < 6; i++) { const c = cloud(1130 + i, 1.6 + r() * 0.8); c.position.set(-18 + i * 7.5, 15 + r() * 4, -30); scene.add(c); }
  // Acera de la tienda: palmeras, farol, macetas, café y un hidrante.
  const palmas = [];
  for (const [x, z, alto, sem, inc, dir] of [[-1.6, 2.25, 5.4, 11, 0.4, 2.6], [1.7, 2.3, 5.9, 23, 0.35, 0.3], [-8.6, 2.1, 5.6, 31, 0.3, 2.9], [9.0, 2.05, 5.2, 41, 0.4, 0.5]]) {
    const p = palmera({ alto, semilla: sem, inclinacion: inc, dir, largoHoja: 2.0, hojas: 9 }); p.position.set(x, 0.1, z); scene.add(p); palmas.push(p);
    scene.add(at(mesh(G.cyl(0.42, 0.42, 0.06, 24), mat("#c9b08a", { r: 0.95 })), x, 0.12, z));
  }
  scene.add(at(farol(3.6), -4.6, 0.1, 2.25));
  scene.add(at(farol(3.6), 4.8, 0.1, 2.25));
  for (const [x, z, w, sem, c] of [[-2.2, 0.36, 1.2, 3, "#f28fb0"], [2.2, 0.36, 1.2, 4, "#f28fb0"], [-8.8, 0.36, 1.6, 6, "#3fae9f"], [9.2, 0.36, 1.6, 7, "#f3b27f"]]) {
    const m = maceta({ ancho: w, semilla: sem, borde: c, fondo: 0.46 }); m.position.set(x, 0.1, z); scene.add(m);
  }
  const mesa = cafe({}); mesa.position.set(3.9, 0.1, 1.2); mesa.rotation.y = -0.3; scene.add(mesa);
  scene.add(at(hidrante(), -2.45, 0.1, 2.3));
  // Ronda 3: sin el letrero «Calle 8» (auditoría v3, 0 a 1 s: quedaba medio
  // tapado por la palmera y cortado por el borde, con letra de ~20 px; para
  // llegar a 40 px tendría que medir 2 m y taparía la tienda).
  // Primer plano (borde de la acera, abajo del cuadro): un cantero de flores
  // con dos flamencos de jardín a la izquierda y otro cantero a la derecha.
  const cant1 = maceta({ ancho: 1.7, alto: 0.3, semilla: 12, borde: "#3fae9f", fondo: 0.62 }); cant1.position.set(-1.45, 0.1, 4.05); scene.add(cant1);
  const cant2 = maceta({ ancho: 1.5, alto: 0.3, semilla: 13, borde: "#f28fb0", fondo: 0.62 }); cant2.position.set(1.75, 0.1, 4.0); scene.add(cant2);
  const flamencos = [];
  for (const [x, z, ry, e] of [[-0.55, 3.62, 0.45, 1.15], [0.1, 3.92, -0.55, 1.05]]) { const f = flamenco(); f.scale.setScalar(e); f.position.set(x, 0.1, z); f.rotation.y = ry; scene.add(f); flamencos.push(f); }
  scene.add(at(hidrante(), 1.05, 0.1, 3.4));
  // Acera de enfrente (lejos de la tienda): macetas y un banco.
  for (const [x, sem] of [[-3.4, 8], [3.6, 9]]) { const m = maceta({ ancho: 1.5, semilla: sem, borde: "#3fae9f", fondo: 0.6 }); m.position.set(x, 0.1, 9.2); scene.add(m); }
  const banco = at(new THREE.Group(), 0.2, 0.1, 9.6); scene.add(banco);
  banco.add(at(mesh(G.box(1.6, 0.08, 0.45, 0.03), mat("#e9876a", { r: 0.7 })), 0, 0.45, 0));
  banco.add(at(mesh(G.box(1.6, 0.35, 0.06, 0.03), mat("#e9876a", { r: 0.7 })), 0, 0.72, 0.2));
  for (const x of [-0.65, 0.65]) banco.add(at(mesh(G.box(0.07, 0.45, 0.4, 0.02), mat("#2b2c32", { r: 0.5 })), x, 0.22, 0));
  // La clienta con la caja y el reloj sobre la caja.
  const cl = clienta(); scene.add(cl);
  const pechoCl = pechoDe(cl);
  // Caja de envío plana (56 × 26 × 16 cm): con los brazos cortos del muñeco
  // solo así las palmas llegan al costado y los dedos al borde del frente con
  // la caja baja (el reloj no tapa la cara). CT se puede pisar al medir.
  const CT = { alto: 0.26, fondo: 0.16, y: 0.815, z: 0.39, palma: [0.115, 0.035], dedos: [-0.25, 1], pulgar: [0.1, -0.8, 0.6], rz: 0.03, nodHoy: 0.07, RS: 1.3, ...(globalThis.__cargaT || {}) };
  const cj = caja({ alto: CT.alto, fondo: CT.fondo }); const pc = cargarAbajo(cl, cj, CT);
  const { h: cjH, d: cjD } = cj.userData.medidas;
  // Reloj grande (1.3×): en pantalla mide más de 140 px desde «hoy»; con la
  // caja plana su martillo queda bajo la barbilla.
  const RS = CT.RS ?? 1.3, rl = reloj(); cl.userData.body.add(rl);
  // Pies del reloj en x 0.02 (sobre la cinta, 5 mm) y 0.22 (sobre el cartón).
  const topeCaja = new THREE.Vector3(0.12, cj.position.y + cjH + 0.0058, cj.position.z + cjD / 2 - (CT.rz ?? 0.05));
  const rlBase = new THREE.Vector3(0, 0, 0);

  const bbPie = new THREE.Box3();
  const Z0 = -1.25, Z1 = 0.95, TA = -0.45, TB = 1.15;
  function update(t) {
    // ---- Puerta: se abre hacia afuera desde el primer cuadro.
    hoja.rotation.y = key(t, [[-0.75, -0.04], [0.3, -1.72, E.inOut], [0.48, -1.63, E.inOut], [0.66, -1.67, E.inOut]]);
    // ---- La clienta sale caminando y se planta en la acera.
    const kz = seg(t, TA, TB, (k) => E.inOut(k) * 0.82 + k * 0.18);
    const z = lerp(Z0, Z1, kz);
    const dist = z - Z0, ph = dist / 0.95;
    const amp = Math.min(seg(t, TA - 0.1, TA + 0.3), 1 - seg(t, TB - 0.3, TB + 0.05));
    const w = walk(ph + 0.25, amp * 0.9);
    cl.position.set(0, 0.1, z);
    const asienta = Math.sin(seg(t, TB - 0.05, TB + 0.5, E.lin) * PI) * 0.06;
    // Mira a la cámara; en «hoy» baja la vista al reloj y en «Miami» vuelve.
    const nod = key(t, [[0, 0.05], [V.hoy + 0.12, 0.05], [V.hoy + 0.4, CT.nodHoy ?? 0.12, E.inOut], [V.miami - 0.05, (CT.nodHoy ?? 0.12) - 0.01], [V.miami + 0.3, -0.04, E.out], [V.miamiFin, 0.0]]);
    const look = key(t, [[0, -0.12], [0.9, 0.06], [V.hoy + 0.12, 0.0], [V.hoy + 0.4, 0.08], [V.miami + 0.3, -0.05], [3.6, 0.04]]);
    // Ronda 3: la cabeza nunca se queda fija (vaivén lento de 2 a 3°) y respira.
    const vivoL = 0.035 * Math.sin((2 * PI * t) / 3.1 + 0.4), vivoC = 0.03 * Math.sin((2 * PI * t) / 2.5 + 1.1);
    respirar(pechoCl, t, 2.6, 0.016);
    const brow = key(t, [[0, 0], [V.miami, 0], [V.miami + 0.25, 0.035, E.out], [3.4, 0.03]]);
    cl.pose({
      ...pc, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: w.y,
      tilt: asienta * 0.4 + amp * 0.04, nod, look: look + vivoL, cock: key(t, [[0, 0], [V.miami, 0.0], [V.miami + 0.3, 0.08], [3.5, 0.06]]) + vivoC,
      lean: Math.sin(ph * PI * 2) * 0.03 * amp, brow, blink: blinkAt(t + 1.9, 2), smile: key(t, [[0, 1.0], [V.hoy, 1.0], [V.hoy + 0.4, 0.75], [V.miami, 0.8], [V.miami + 0.3, 1.15]]),
    });
    // Pies: el más bajo queda apoyado 3 mm sobre la acera (al caminar el
    // talón ya no se hunde ni el muñeco flota).
    cl.updateMatrixWorld(true);
    let ymin = Infinity;
    for (const s of [-1, 1]) { bbPie.setFromObject(cl.userData.legs[s].knee.children[1], true); ymin = Math.min(ymin, bbPie.min.y); }
    cl.position.y += 0.103 - ymin;
    // ---- El reloj salta sobre la caja en «hoy» y suena.
    const tR = V.hoy - 0.32;
    const kc = seg(t, tR, tR + 0.42, E.lin);
    const esc = RS * (t < tR ? 0.001 : Math.max(0.001, outBackSuave(seg(t, tR, tR + 0.38, E.lin))));
    rl.scale.setScalar(esc); rl.visible = t > tR;
    // Salto en arco: sube 1.5 cm (el reloj es grande: más alto taparía la barbilla) y cae sobre la tapa
    // con un rebote corto.
    const hop = kc < 1 ? 4 * kc * (1 - kc) * 0.015 : Math.abs(Math.sin(seg(t, tR + 0.42, tR + 0.62, E.lin) * PI)) * 0.025;
    // Squash al tocar la caja.
    const sq = Math.exp(-Math.max(0, t - tR - 0.42) * 14) * (t > tR + 0.42 ? 1 : 0);
    rl.position.copy(topeCaja).add(rlBase); rl.position.y += hop;
    rl.scale.y = esc * (1 - 0.18 * sq); rl.scale.x = rl.scale.z = esc * (1 + 0.1 * sq);
    // Suena desde que aterriza: se mece de una pata a la otra.
    const ring = seg(t, tR + 0.55, tR + 0.75);
    const a = Math.sin((t - tR) * 2 * PI * 7.5) * 0.11 * ring;
    const piv = rl.userData.piv, px = (a > 0 ? -1 : 1) * rl.userData.xPata;
    piv.rotation.z = a; piv.position.set(px - px * Math.cos(a), -px * Math.sin(a), 0);
    rl.userData.mart.rotation.z = Math.sin((t - tR) * 2 * PI * 15) * 0.6 * ring;
    // Agujas que corren (el minutero da una vuelta cada 0.55 s).
    const tt = Math.max(0, t - tR);
    rl.userData.min.rotation.z = -tt * (PI * 2) / 0.55 - 0.6;
    rl.userData.hora.rotation.z = -tt * (PI * 2) / 3.3 - 2.2;
    rl.userData.om.opacity = ring;
    for (const o of rl.userData.ondas) {
      const f = ((t - tR) * 3.2 + o.userData.k * 0.5) % 1;
      const s = (0.7 + 0.5 * f) * ring; o.scale.setScalar(Math.max(0.001, s)); o.visible = ring > 0.01;
      o.position.x = o.userData.s * (0.05 + f * 0.05);
    }
    // ---- Palmeras que se mecen y cámara que empuja hacia ella.
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.012; p.rotation.x = Math.sin(t * 1.1 + i) * 0.01; });
    // Empuje casi completo para «hoy» (el reloj ya se ve grande) y deriva lenta después.
    const kc2 = seg(t, -0.3, 2.1, (k) => E.inOutSine(k) * 0.55 + E.out(k) * 0.45) * 0.93 + seg(t, 2.1, 3.6, E.lin) * 0.07;
    camera.position.set(lerp(1.4, 0.42, kc2), lerp(7.2, 4.35, kc2), lerp(17.5, 8.7, kc2));
    camera.lookAt(lerp(0.1, 0.0, kc2), lerp(0.95, 0.55, kc2), lerp(0.4, 1.2, kc2));
    camera.updateProjectionMatrix();
  }
  if (globalThis.__dbgD) globalThis.__dbgD.calle = { THREE, scene, camera, cl, cj, rl, hoja, tienda, flamencos };
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.26 };
}


// ---------------------------------------------------------------- escena 2
// Torre de salvavidas de Miami Beach: caseta de colores sobre patas, con rampa.
function torreSalvavidas(o = {}) {
  const g = new THREE.Group();
  const c1 = mat(o.c1 ?? "#f4a6c0", { r: 0.75 }), c2 = mat(o.c2 ?? "#ffd86b", { r: 0.75 }), c3 = mat(o.c3 ?? "#5fc4c0", { r: 0.75 }), blanco = mat("#fbf6ee", { r: 0.8 });
  for (const x of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) g.add(at(mesh(G.box(0.12, 1.5, 0.12, 0.03), blanco), x, 0.75, z));
  g.add(at(mesh(G.box(1.6, 0.1, 1.4, 0.03), blanco), 0, 1.55, 0.1));
  g.add(at(mesh(G.box(1.3, 1.1, 1.1, 0.06), c1), 0, 2.15, 0));
  g.add(at(mesh(G.box(1.32, 0.22, 1.12, 0.04), c2), 0, 1.75, 0));
  g.add(at(mesh(G.box(0.7, 0.5, 0.04, 0.03), mat("#2f5f66", { r: 0.4 })), 0, 2.25, 0.56));
  const techo = at(mesh(new THREE.ConeGeometry(1.15, 0.5, 4), c3), 0, 2.95, 0); techo.rotation.y = PI / 4; g.add(techo);
  const rampa = at(mesh(G.box(0.6, 0.06, 2.0, 0.02), blanco), 0, 0.8, 1.55); rampa.rotation.x = 0.78; g.add(rampa);
  // baranda
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.05, 0.4, 1.4, 0.01), blanco), s * 0.78, 1.8, 0.1));
  return g;
}
// Sombrilla de playa a gajos (base en y = 0).
function sombrilla(c1, c2, r = 0.9) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.025, 0.025, 1.7, 8), mat("#f7f3ec", { r: 0.7 })), 0, 0.85, 0));
  for (let i = 0; i < 8; i++) g.add(at(mesh(new THREE.ConeGeometry(r, 0.38, 2, 1, true, (i / 8) * PI * 2, PI / 4), mat(i % 2 ? c1 : c2, { r: 0.75, side: THREE.DoubleSide })), 0, 1.75, 0));
  return g;
}
// Cartel de la marca: panel negro con marco naranja y el logo, sobre dos postes.
// El panel crece desde su centro (userData.panel); los postes, desde el suelo.
function cartelLogo(logo, alto = 5.4) {
  const g = new THREE.Group();
  const W = 6.2, H = (W * 360) / 760;
  const postes = new THREE.Group(); g.add(postes);
  const gris = mat("#2b2c32", { r: 0.5, m: 0.3 });
  for (const x of [-1.9, 1.9]) {
    postes.add(at(mesh(G.cyl(0.1, 0.13, alto, 14), gris), x, alto / 2, -0.25));
    postes.add(at(mesh(G.cyl(0.22, 0.26, 0.18, 16), gris), x, 0.09, -0.25));
  }
  const panel = at(new THREE.Group(), 0, alto + H / 2 + 0.05, 0); g.add(panel);
  panel.add(mesh(G.box(W + 0.36, H + 0.36, 0.3, 0.12), mat(DRC.naranja, { r: 0.55 })));
  panel.add(at(mesh(G.box(W + 0.12, H + 0.12, 0.32, 0.06), mat("#0d0d0f", { r: 0.7 })), 0, 0, 0.01));
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: logo, toneMapped: false }));
  cara.position.z = 0.175; panel.add(cara);
  // Focos que iluminan el cartel desde abajo.
  for (const x of [-1.5, 1.5]) {
    const f = at(new THREE.Group(), x, -H / 2 - 0.2, 0.45); panel.add(f);
    f.add(at(mesh(G.cyl(0.02, 0.02, 0.4, 6), gris), 0, 0, -0.2)).children.at(-1).rotation.x = PI / 2;
    const cono = mesh(G.cyl(0.07, 0.11, 0.16, 12), gris); cono.rotation.x = -0.9; f.add(cono);
  }
  g.userData = { panel, postes, W, H, yPanel: alto + H / 2 + 0.05 };
  return g;
}
// Baldosas de la plaza (textura de canvas repetida).
function baldosasTex() {
  return canvasTex(256, 256, (c, W) => {
    const cols = ["#f6e7cf", "#f2dcc0"];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = cols[(i + j) % 2]; c.fillRect(i * 64, j * 64, 64, 64); }
    c.strokeStyle = "#e0c7a4"; c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, W); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(W, i * 64); c.stroke(); }
    c.fillStyle = "#f3b6c3"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) { c.save(); c.translate(i * 64 + 32, j * 64 + 32); c.rotate(PI / 4); c.fillRect(-7, -7, 14, 14); c.restore(); }
  }, { repeat: [12, 6] });
}

// Recorrido de un vehículo: entra por Ocean Drive (carril z = zc) desde x0,
// dobla en xT (radio rT, queda hacia +z, la cámara) y baja hasta su lugar
// fin = [x, z] con el rumbo final psi. Si x0 > xT viene desde la derecha.
function recorrido(x0, zc, xT, rT, fin, psi, l1, l2) {
  const p = new THREE.CurvePath(), sg = Math.sign(xT - x0);
  const A = new THREE.Vector3(x0, 0, zc), B = new THREE.Vector3(xT, 0, zc), C = new THREE.Vector3(xT + sg * rT, 0, zc + rT);
  const D = new THREE.Vector3(fin[0], 0, fin[1]), dir = new THREE.Vector3(Math.sin(psi), 0, Math.cos(psi));
  p.add(new THREE.LineCurve3(A, B));
  p.add(new THREE.CubicBezierCurve3(B, new THREE.Vector3(xT + sg * rT * 0.55, 0, zc), new THREE.Vector3(xT + sg * rT, 0, zc + rT * 0.45), C));
  p.add(new THREE.CubicBezierCurve3(C, C.clone().add(new THREE.Vector3(0, 0, l1)), D.clone().addScaledVector(dir, -l2), D));
  p.L = p.getLength();
  return p;
}
// Muro bajo ondulado (serpentina de Lummus Park) a lo largo de x: tramos
// cortos que siguen la curva, cuerpo rosa y remate menta.
function muroOndulado(L, h) {
  const g = new THREE.Group(), n = 72, zf = (x) => Math.sin(x * 0.9) * 0.45;
  const rosa = mat("#f4b9c4", { r: 0.85 }), menta = mat("#8fd3bf", { r: 0.75 });
  for (let i = 0; i < n; i++) {
    const x0 = -L / 2 + (L * i) / n, x1 = x0 + L / n, z0 = zf(x0), z1 = zf(x1), l = Math.hypot(x1 - x0, z1 - z0) + 0.02, a = Math.atan2(z1 - z0, x1 - x0);
    const c = mesh(caja0(l, h, 0.28), rosa); c.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); c.rotation.y = -a; g.add(c);
    const t = mesh(caja0(l, 0.08, 0.36), menta); t.position.set((x0 + x1) / 2, h + 0.04, (z0 + z1) / 2); t.rotation.y = -a; g.add(t);
  }
  return g;
}
// Raya blanca fina en el piso, de (x1, z1) a (x2, z2).
function raya(x1, z1, x2, z2, w = 0.08) {
  const L = Math.hypot(x2 - x1, z2 - z1), m = mesh(caja0(w, 0.006, L), mat("#f3efe6", { r: 0.8 }), false);
  m.position.set((x1 + x2) / 2, 0.004, (z1 + z2) / 2); m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  return m;
}

export async function vehiculos(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6f9fe0", bottom: "#ffcf9e", fog: "#ffd2a6", fogNear: 34, fogFar: 110,
    keyColor: "#ffd9ae", key: 2.7, keyPos: [-7, 11, 9], rimColor: "#ffe7c8", rim: 1.1, rimPos: [6, 5, -9],
    hemiTop: "#d6e4ff", hemiBottom: "#c49a6c", hemi: 0.8, shadowSize: 10, fov: 50,
  });
  sol.target.position.set(0, 0, 0);
  const r = prng(2202);
  // Composición (VT se puede pisar al medir).
  const VT = {
    // Vehículos: [x, z, rumbo] del origen. Los tres en fila con los frentes a la
    // misma distancia (z ≈ 4), juntos (sin chocar: medido en 3D), la moto en
    // tres cuartos de frente hacia la cámara (unos 30°).
    // Ronda 3 (auditoría v3, 6 a 8.9 s: el auto se leía diminuto junto al
    // casco): el auto crece un 20 % (SA 1.4 → 1.68) y se corre 33 cm atrás
    // para que su frente siga en z ≈ 4; la moto se abre 20 cm a la izquierda,
    // el auto 4 cm y la van 17 cm a la derecha: en pantalla, 9 px de aire
    // entre la moto y el auto y 12 o más entre el auto y la van.
    M: [-2.05, 3.0, 0.74], A: [-0.11, 1.97, -0.05], V: [2.34, 0.7, -0.1], SA: 1.68,
    rM: [-9.5, -4.5, -3.85, 1.6, 2.0, 1.6], rA: [-12.5, -4.5, -2.35, 2.0, 1.6, 1.6], rV: [13, -5.9, 4.57, 2.4, 1.6, 1.6],
    // Cámara: el cartel arriba a la izquierda, sobre la moto y el auto, y la
    // van (la más alta) a su derecha. Ronda 3: un metro más atrás (z 17.4,
    // antes 16.45) para que quepa el auto grande entre x 60 y 960, y mirando
    // un poco más arriba (y 0.46, antes 0.3): la portada (8.4 s) baja ~60 px
    // y la placa «FLORIDA» empieza en y 330 (antes 270, se cortaba en la
    // vista 4:5 del perfil, y 285 a 1635); los vehículos quedan sobre y 1065.
    cam0: [0.13, 3.45, 17.9, 0.23, 0.46, 2.2], cam1: [0.43, 3.35, 17.4, 0.43, 0.46, 2.2],
    patio: [-3.6, 7.6], fz: -2.8, cartel: [-1.85, -13.8, 2.2], florida: 0.85, mira: -0.45, palmaHueco: 0.2, fx: 0.57,
    ...(globalThis.__vehT || {}),
  };
  // ---- Piso. Ocean Drive a lo largo de x (centro z = -5.4) con su acera
  // atrás; de la calle sale hacia la cámara un patio de asfalto con tres
  // lugares pintados, rodeado de adoquines pastel.
  const tramo = tramoCalle({ largo: 80, ancho: 3.6, acera: 2.0, aceras: "atras", baldosa: "#f1e3cc" }); tramo.position.z = -5.4; scene.add(tramo);
  const plaza = at(mesh(new THREE.PlaneGeometry(80, 24).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: baldosasTex(), roughness: 0.92 }), false), 0, -0.004, 8.4); plaza.receiveShadow = true; scene.add(plaza);
  const pL = VT.patio[1] - VT.patio[0], pZ = (VT.patio[0] + VT.patio[1]) / 2;
  const patio = at(mesh(new THREE.PlaneGeometry(10.4, pL).rotateX(-PI / 2), mat("#3d3f47", { r: 0.95 }), false), 0, 0.0, pZ); patio.receiveShadow = true; scene.add(patio);
  for (const s of [-1, 1]) scene.add(at(mesh(G.box(0.16, 0.1, pL, 0.03), mat("#d4cdc0", { r: 0.85 })), s * 5.28, 0.03, pZ));
  // Lugares: dos rayas a los lados y una al frente, girados como cada vehículo.
  // Lugares de izquierda a derecha: moto, auto y van (VT.M, VT.A, VT.V). Los
  // tres frentes quedan casi en la misma línea (z ≈ 4): misma distancia a la
  // cámara, así se leen a escala (van > auto > moto).
  // x, z: origen del vehículo; fr: del origen al frente; l: largo del lugar.
  // Escalas: el muñeco de juguete es cabezón, así que el auto y la van crecen
  // y la moto (con el conductor) baja un poco: van > auto > conductor > moto
  // (ronda 3: el auto, 20 % más grande, ya pasa al conductor montado).
  const SM = VT.SM ?? 0.88, SA = VT.SA ?? 1.4, SV = VT.SV ?? 1.6;
  const lug = (q, fr, w, l) => ({ x: q[0], z: q[1], psi: q[2], w, fr, l });
  const LUG = [lug(VT.M, 1.28 * SM, 1.4, 2.9), lug(VT.A, 1.22 * SA, 2.0, 3.8), lug(VT.V, 1.81 * SV, 2.8, 5.7)];
  for (const q of LUG) {
    const f = [Math.sin(q.psi), Math.cos(q.psi)], d = [Math.cos(q.psi), -Math.sin(q.psi)];
    const fx = q.x + f[0] * (q.fr + 0.18), fz = q.z + f[1] * (q.fr + 0.18);
    for (const s of [-1, 1]) { const cx = fx + d[0] * s * q.w / 2, cz = fz + d[1] * s * q.w / 2; scene.add(raya(cx - f[0] * q.l, cz - f[1] * q.l, cx, cz)); }
    scene.add(raya(fx - d[0] * q.w / 2, fz - d[1] * q.w / 2, fx + d[0] * q.w / 2, fz + d[1] * q.w / 2));
  }
  // Muro bajo blanco con remate menta entre la acera y la arena.
  scene.add(at(mesh(G.box(80, 0.5, 0.3, 0.06), mat("#fbf6ee", { r: 0.8 })), 0, 0.25, -9.6));
  scene.add(at(mesh(G.box(80, 0.08, 0.36, 0.03), mat("#8fd3bf", { r: 0.75 })), 0, 0.52, -9.6));
  // Arena y mar con franjas de espuma que se mueven.
  scene.add(at(mesh(new THREE.PlaneGeometry(240, 16).rotateX(-PI / 2), mat("#f3dcb0", { r: 0.95 }), false), 0, 0.0, -17.6));
  scene.add(at(mesh(new THREE.PlaneGeometry(400, 200).rotateX(-PI / 2), mat("#3fb0c6", { r: 0.6 }), false), 0, -0.05, -125));
  const espuma = [];
  for (let i = 0; i < 6; i++) { const e = at(mesh(new THREE.PlaneGeometry(240, 0.4 + i * 0.12).rotateX(-PI / 2), mat(i ? "#8fd6e2" : "#f6fbfb", { r: 0.7, opacity: i ? 0.7 : 0.95, unique: true }), false), 0, -0.03 + 0.001 * i, -26.3 - i * 3.6); scene.add(e); espuma.push(e); }
  scene.add(at(mesh(new THREE.PlaneGeometry(240, 1.6).rotateX(-PI / 2), mat("#e7cf9f", { r: 0.95 }), false), 0, 0.002, -25.4));
  // Palmeras en la acera de Ocean Drive, sombrillas y torres de salvavidas.
  const palmas = [];
  for (let i = 0; i < 9; i++) {
    let x = -15.5 + i * 3.8 + (r() - 0.5) * 0.6;
    if (Math.abs(x - VT.palmaHueco) < 3.4) { r(); r(); r(); continue; } // nada delante del cartel
    if (x > -5.4 && x < -3.4) x = -5.6; // ni detrás del conductor
    const p = palmera({ alto: 4.4 + r() * 1.3, semilla: 200 + i, inclinacion: 0.25 + r() * 0.3, dir: r() * PI * 2, largoHoja: 1.8, hojas: 9 });
    p.position.set(x, 0.1, -8.4); scene.add(p); palmas.push(p);
  }
  const t1 = torreSalvavidas({}); t1.position.set(-8.6, 0, -19); t1.rotation.y = 0.25; scene.add(t1);
  const t2 = torreSalvavidas({ c1: "#ffd86b", c2: "#5fc4c0", c3: "#f4a6c0" }); t2.position.set(7.6, 0, -20); t2.rotation.y = -0.3; scene.add(t2);
  for (const [x, z, c1, c2] of [[-3.4, -13.4, "#ff8a5c", "#fbf6ee"], [3.8, -12.6, "#5fc4c0", "#fbf6ee"], [-10.2, -14.0, "#ffd86b", "#f4a6c0"], [11.5, -13.4, "#ff8a5c", "#ffd86b"]]) scene.add(at(sombrilla(c1, c2), x, 0, z));
  for (let i = 0; i < 7; i++) { const c = cloud(2240 + i, 2.0 + r()); c.position.set(-40 + i * 13, 13 + r() * 6, -75); scene.add(c); }
  const velero = at(new THREE.Group(), -12, 0, -50); scene.add(velero);
  velero.add(at(mesh(G.box(2.2, 0.4, 0.7, 0.15), mat("#fbf6ee", { r: 0.7 })), 0, 0.15, 0));
  const vela = at(mesh(new THREE.ConeGeometry(0.9, 2.6, 3), mat("#fbf6ee", { r: 0.8 })), 0.2, 1.65, 0); vela.scale.z = 0.12; velero.add(vela);
  // Plaza: palmeras en maceteros redondos, macetas y bolardos a los lados.
  const palmas2 = [];
  for (const [x, z, sem] of [[-5.4, 8.6, 301], [5.6, 9.2, 302], [-6.6, 3.2, 303], [6.9, 3.8, 304]]) {
    scene.add(at(mesh(G.cyl(0.62, 0.55, 0.45, 28), mat("#fbf6ee", { r: 0.8 })), x, 0.22, z));
    scene.add(at(mesh(G.cyl(0.56, 0.56, 0.04, 28), mat("#7a5a3a", { r: 0.95 })), x, 0.44, z));
    const p = palmera({ alto: 4.6, semilla: sem, inclinacion: 0.3, dir: x < 0 ? 2.8 : 0.3, largoHoja: 1.9, hojas: 9 }); p.position.set(x, 0.44, z); scene.add(p); palmas2.push(p);
  }
  // Muro ondulado de Lummus Park (pastel) que cruza la plaza adelante.
  const FZ = VT.fz, FX = VT.fx;
  const muro = muroOndulado(16, 0.55); muro.position.set(0, 0, 9.4 + FZ); scene.add(muro);
  // Primer plano (abajo del cuadro, bajo los subtítulos): flamencos de jardín
  // a la izquierda y un palmito en su macetero a la derecha.
  for (const [x, z, ry, e] of [[-1.45, 11.75, 0.55, 1.25], [-0.75, 12.35, -0.4, 1.15]]) { const f = flamenco(); f.scale.setScalar(e); f.position.set(x + FX, 0, z + FZ); f.rotation.y = ry; scene.add(f); }
  scene.add(at(mesh(G.cyl(0.5, 0.42, 0.42, 28), mat("#f4b9c4", { r: 0.8 })), 1.25 + FX, 0.21, 12.0 + FZ));
  scene.add(at(mesh(G.cyl(0.52, 0.52, 0.06, 28), mat("#8fd3bf", { r: 0.75 })), 1.25 + FX, 0.43, 12.0 + FZ));
  scene.add(at(mesh(G.cyl(0.45, 0.45, 0.03, 28), mat("#7a5a3a", { r: 0.95 })), 1.25 + FX, 0.45, 12.0 + FZ));
  const palmito = palmera({ alto: 0.5, semilla: 311, inclinacion: 0.05, dir: 0, largoHoja: 1.05, hojas: 9 }); palmito.position.set(1.25 + FX, 0.45, 12.0 + FZ); scene.add(palmito);
  const flores = maceta({ ancho: 1.2, alto: 0.32, semilla: 25, borde: "#f28fb0", fondo: 0.55 }); flores.position.set(0.2 + FX, 0, 12.95 + FZ); scene.add(flores);
  for (const [x, z, sem] of [[-4.75, 7.0, 21], [4.5, 7.1, 22], [-7.8, 6.2, 23], [8.2, 6.6, 24]]) { const m = maceta({ ancho: 1.4, semilla: sem, borde: "#3fae9f", fondo: 0.7 }); m.position.set(x, 0, z); scene.add(m); }
  for (let i = 0; i < 6; i++) scene.add(at(mesh(G.cyl(0.09, 0.11, 0.6, 14), mat("#fbf6ee", { r: 0.7 })), (i < 3 ? -1 : 1) * 5.75, 0.3, -2.6 + (i % 3) * 2.6));
  // Gaviotas que cruzan el cielo (alas en V que aletean).
  const gaviotas = [0, 1, 2].map(() => {
    const g = new THREE.Group(), bl = mat("#fbfbf8", { r: 0.7 });
    g.add(at(mesh(G.cap(0.07, 0.22, 8), bl, false), 0, 0, 0)).children[0].rotation.z = PI / 2;
    const alas = [-1, 1].map((sg) => { const piv = new THREE.Group(); const w = mesh(G.box(0.42, 0.03, 0.14, 0.012), bl, false); w.position.x = sg * 0.22; piv.add(w); g.add(piv); return piv; });
    g.userData.alas = alas; scene.add(g); return g;
  });
  // ---- El cartel con el logo, plantado en la arena detrás de la calle.
  const cartel = cartelLogo(ctx.logo, VT.cartel[2]); cartel.position.set(VT.cartel[0], 0, VT.cartel[1]); scene.add(cartel);
  // «FLORIDA» con letra de 40 px o más en pantalla (regla de letra en escena).
  const FS = VT.florida, PH = FS * 1.6;
  const floridaTxt = text3d(ctx.font, "FLORIDA", { size: FS, depth: 0.14, color: "#ffffff", side: mat(DRC.naranja2, { r: 0.5 }) });
  const placa = at(new THREE.Group(), 0, cartel.userData.yPanel + cartel.userData.H / 2 + 0.22 + PH / 2, 0.05); cartel.add(placa);
  placa.add(mesh(G.box(floridaTxt.userData.w + FS * 1.33, PH, 0.16, 0.08), mat(DRC.naranja, { r: 0.55 })));
  floridaTxt.position.z = 0.12; placa.add(floridaTxt);

  // ---- Vehículos (frente +z). Cada uno va en un grupo: rumbo (y) afuera y
  // cabeceo/inclinación adentro.
  const mk = (obj) => { const o = new THREE.Group(), i = new THREE.Group(); o.add(i); i.add(obj); scene.add(o); return { o, i, obj }; };
  const mt = moto();
  const cd = conductor({ casco: true, visorAbierto: 0 });
  montar(mt, cd);
  const pechoCd = pechoDe(cd);
  const vM = mk(mt), vA = mk(auto()), vV = mk(van());
  mt.scale.setScalar(SM); vA.obj.scale.setScalar(SA); vV.obj.scale.setScalar(SV);
  // r = [x0, carril z, xT (empieza a doblar), radio, l1, l2] (ver recorrido()).
  const ruta = (r, q) => recorrido(r[0], r[1], r[2], r[3], [q.x, q.z], q.psi, r[4], r[5]);
  const rutas = {
    M: { v: vM, ruta: ruta(VT.rM, LUG[0]), ta: 5.0, tb: V.moto, zf: 0.85 * SM, zr: -0.7 * SM },
    A: { v: vA, ruta: ruta(VT.rA, LUG[1]), ta: 5.4, tb: V.auto, zf: 0.74 * SA, zr: -0.74 * SA },
    // La van llega por el otro carril, desde la derecha (no se cruza con el auto).
    V: { v: vV, ruta: ruta(VT.rV, LUG[2]), ta: 5.95, tb: V.van, zf: 1.02 * SV, zr: -1.0 * SV },
  };
  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();
  function mover(R, t, esMoto) {
    const { v, ruta, ta, tb } = R;
    // Velocidad pareja (ya viene andando desde fuera de cuadro) y frenada en
    // los últimos TF segundos: queda quieto justo en su palabra (tb).
    const TF = R.tf ?? 0.5, T = tb - ta, v0 = ruta.L / (T - TF / 2), tc = clamp(t, ta, tb);
    const s = tc < tb - TF ? v0 * (tc - ta) : ruta.L - (v0 * Math.pow(tb - tc, 2)) / (2 * TF);
    const uu = clamp(s / ruta.L, 0, 1);
    ruta.getPointAt(uu, tmpP); ruta.getTangentAt(Math.min(uu, 0.9999), tmpT);
    v.o.position.set(tmpP.x, 0, tmpP.z);
    v.o.rotation.y = Math.atan2(tmpT.x, tmpT.z);
    v.o.visible = t > ta - 0.05;
    v.obj.userData.rodar(s / v.obj.scale.x);
    const vel = t < tb - TF ? v0 : t < tb ? (v0 * (tb - t)) / TF : 0;
    // Frenada: el frente baja al final y rebota suave al quedar quieto.
    const after = Math.max(0, t - tb);
    const dip = t < tb ? 0.035 * seg(t, tb - TF, tb - TF + 0.15, E.out) : 0.035 * Math.cos(after * 14) * Math.exp(-after * 6);
    // Pivote en el contacto de la rueda de adelante: el frente no se hunde,
    // la cola se levanta un poco (frenada de juguete). En el rebote (th < 0)
    // el pivote pasa a la rueda de atrás (ronda 3: la rueda de atrás de la
    // van entraba 1 cm en el piso a los 8.4 s).
    const th = (esMoto ? 0.6 : 0.75) * dip, zp = th >= 0 ? R.zf : R.zr;
    v.i.rotation.x = th; v.i.position.set(0, zp * Math.sin(th), zp - zp * Math.cos(th));
    // La moto se inclina hacia el giro.
    if (esMoto) {
      const ds = 0.08, s2 = Math.min(ruta.L, s + ds);
      ruta.getTangentAt(Math.min(s2 / ruta.L, 0.9999), tmpP);
      let dpsi = Math.atan2(tmpP.x, tmpP.z) - v.o.rotation.y; dpsi = Math.atan2(Math.sin(dpsi), Math.cos(dpsi));
      v.i.rotation.z = clamp(-(dpsi / ds) * vel * vel * 0.012, -0.35, 0.35) * (t < tb ? 1 : 0);
      // Al inclinarse, el canto de la llanta bajaba hasta 1.8 cm dentro del
      // piso (5.7 a 7.2 s): la moto sube lo que baja el canto.
      v.i.position.y += 0.053 * Math.abs(Math.sin(v.i.rotation.z));
    }
    return { vel, s };
  }

  function update(t) {
    // ---- Cartel: postes que suben y panel que crece en «Delivery»; «FLORIDA» en su palabra.
    // Los postes ya suben al corte (3.31): el plano no abre vacío.
    const kp = seg(t, 3.1, V.delivery + 0.05, E.out);
    cartel.userData.postes.scale.y = Math.max(0.001, kp); cartel.userData.postes.visible = kp > 0.001;
    const kl = seg(t, V.delivery - 0.08, V.delivery + 0.5, E.lin);
    const el = Math.max(0.001, E.outBack(kl));
    cartel.userData.panel.scale.setScalar(el); cartel.userData.panel.visible = kl > 0;
    cartel.userData.panel.rotation.z = (1 - E.out(kl)) * 0.25;
    const kf = seg(t, V.florida - 0.05, V.florida + 0.4, E.lin);
    placa.scale.setScalar(Math.max(0.001, E.outBack(kf))); placa.visible = kf > 0;
    // ---- Los tres vehículos entran uno detrás de otro y frenan en su palabra.
    mover(rutas.M, t, true); mover(rutas.A, t, false); mover(rutas.V, t, false);
    // Conductor: parpadea, gira la cabeza hacia la cámara y sube el visor al llegar.
    const mira = key(t, [[V.moto - 0.1, 0], [V.moto + 0.55, VT.mira, E.inOut]]);
    // Ronda 3: respira y la cabeza se mueve un poco todo el tiempo (antes
    // quedaba quieto de 7.4 a 8.9 s).
    const pm = cd.userData.poseMoto;
    cd.pose({ ...pm, look: mira + 0.045 * Math.sin((2 * PI * t) / 3.3 + 0.8), cock: 0.03 * Math.sin((2 * PI * t) / 2.7 + 2.0), nod: (pm.nod ?? 0) + 0.03 * Math.sin((2 * PI * t) / 2.9 + 0.3), blink: blinkAt(t, 4) });
    respirar(pechoCd, t, 2.4, 0.016, 1.0);
    cd.userData.casco.userData.abrir(seg(t, V.moto + 0.3, V.moto + 0.75, E.inOut));
    // ---- Ambiente: palmeras, espuma del mar, velero.
    [...palmas, ...palmas2].forEach((p, i) => { p.rotation.z = Math.sin(t * 1.2 + i * 1.3) * 0.012; });
    espuma.forEach((e, i) => { e.position.z = -26.3 - i * 3.6 + Math.sin(t * 1.4 + i) * 0.3; });
    velero.position.x = -12 + t * 0.25;
    gaviotas.forEach((g, i) => {
      g.position.set(-9 + ((t * (1.1 + i * 0.15) + i * 4.5) % 22), 8.5 + i * 0.6 + Math.sin(t * 1.7 + i) * 0.25, -9 - i * 2.2);
      const a = Math.sin(t * (7 + i) + i) * 0.5; g.userData.alas[0].rotation.z = 0.25 + a; g.userData.alas[1].rotation.z = -0.25 - a;
    });
    // ---- Cámara: deriva lenta y un poco hacia adelante.
    const kc = seg(t, 3.0, 9.2, E.inOutSine);
    const c0 = VT.cam0, c1 = VT.cam1, cc = (i) => lerp(c0[i], c1[i], kc);
    camera.position.set(cc(0), cc(1), cc(2));
    camera.lookAt(cc(3), cc(4), cc(5));
    camera.updateProjectionMatrix();
  }
  if (globalThis.__dbgD) globalThis.__dbgD.vehiculos = { THREE, scene, camera, moto: mt, cd, auto: vA.obj, van: vV.obj, cartel, placa, rutas };
  return { scene, camera, update, bloom: 0.4, envI: 0.6, vig: 0.26 };
}
// Caja sin redondear (rayas finas).
function caja0(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
