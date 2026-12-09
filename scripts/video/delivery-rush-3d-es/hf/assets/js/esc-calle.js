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
import { DRC, moto, montar, conductor, clienta, caja, cargar, auto, van, palmera, edificioDeco, calle as tramoCalle } from "./drf-kit.js";

const PI = Math.PI;
// Segundos de la voz (tiempos.json).
const V = { necesitas: 0.425, enviar: 1.065, algo: 1.545, hoy: 1.745, miami: 2.345, miamiFin: 2.905,
  delivery: 3.72, rush: 4.28, florida: 4.6, mensajeria: 5.4, urgente: 6.16, moto: 6.867, auto: 7.56, van: 8.12, vanFin: 8.52 };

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
// Poste con el letrero verde de la calle (nombre en las dos caras).
function letreroCalle(txt) {
  const g = new THREE.Group(), gris = mat("#5a5d66", { r: 0.5, m: 0.4 });
  g.add(at(mesh(G.cyl(0.045, 0.05, 2.9, 12), gris), 0, 1.45, 0));
  g.add(at(mesh(G.sph(0.06, 12), gris), 0, 2.92, 0));
  const tex = canvasTex(512, 128, (c, W, H) => {
    c.fillStyle = "#1f7a4d"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#ffffff"; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20);
    c.fillStyle = "#ffffff"; c.font = "700 74px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, W / 2, H / 2 + 4);
  });
  const placa = at(new THREE.Group(), 0, 2.62, 0); g.add(placa);
  placa.add(mesh(G.box(1.0, 0.27, 0.03, 0.01), mat("#1f7a4d", { r: 0.6 })));
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.25), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); c.position.z = s * 0.017; if (s < 0) c.rotation.y = PI; placa.add(c); }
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
  const asa = mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 20, PI), osc); asa.position.set(0, yc + R + 0.01, -0.03); piv.add(asa);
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
  // Calle: la acera de la tienda va de z 0 a 2.6.
  const tramo = tramoCalle({ largo: 40, ancho: 3.4, acera: 2.6, baldosa: "#f1e3cc", cebra: 0 }); tramo.position.z = 4.44; scene.add(tramo);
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
  scene.add(at(letreroCalle("Calle 8"), 2.55, 0.1, 2.35));
  // Acera de enfrente (cerca de la cámara): macetas y un banco.
  for (const [x, sem] of [[-3.4, 8], [3.6, 9]]) { const m = maceta({ ancho: 1.5, semilla: sem, borde: "#3fae9f", fondo: 0.6 }); m.position.set(x, 0.1, 7.2); scene.add(m); }
  const banco = at(new THREE.Group(), 0.2, 0.1, 7.6); scene.add(banco);
  banco.add(at(mesh(G.box(1.6, 0.08, 0.45, 0.03), mat("#e9876a", { r: 0.7 })), 0, 0.45, 0));
  banco.add(at(mesh(G.box(1.6, 0.35, 0.06, 0.03), mat("#e9876a", { r: 0.7 })), 0, 0.72, 0.2));
  for (const x of [-0.65, 0.65]) banco.add(at(mesh(G.box(0.07, 0.45, 0.4, 0.02), mat("#2b2c32", { r: 0.5 })), x, 0.22, 0));
  // La clienta con la caja y el reloj sobre la caja.
  const cl = clienta(); scene.add(cl);
  const cj = caja(); const pc = cargar(cl, cj, { y: 0.84, z: 0.335 + 0.21 + 0.1 });
  const { h: cjH, d: cjD } = cj.userData.medidas;
  const rl = reloj(); cl.userData.body.add(rl);
  // Pies del reloj en x 0.02 (sobre la cinta, 5 mm) y 0.22 (sobre el cartón).
  const topeCaja = new THREE.Vector3(0.12, cj.position.y + cjH + 0.0058, cj.position.z + cjD * 0.2);
  const rlBase = new THREE.Vector3(0, 0, 0);

  const Z0 = -1.25, Z1 = 0.95, TA = 0.12, TB = 1.3;
  function update(t) {
    // ---- Puerta: se abre hacia afuera desde el primer cuadro.
    hoja.rotation.y = key(t, [[-0.25, -0.04], [0.5, -1.72, E.inOut], [0.68, -1.63, E.inOut], [0.86, -1.67, E.inOut]]);
    // ---- La clienta sale caminando y se planta en la acera.
    const kz = seg(t, TA, TB, (k) => E.inOut(k) * 0.82 + k * 0.18);
    const z = lerp(Z0, Z1, kz);
    const dist = z - Z0, ph = dist / 0.95;
    const amp = Math.min(seg(t, TA - 0.1, TA + 0.3), 1 - seg(t, TB - 0.3, TB + 0.05));
    const w = walk(ph + 0.25, amp * 0.9);
    cl.position.set(0, 0.1, z);
    const asienta = Math.sin(seg(t, TB - 0.05, TB + 0.5, E.lin) * PI) * 0.06;
    // Mira a la cámara; en «hoy» baja la vista al reloj y en «Miami» vuelve.
    const nod = key(t, [[0, 0.05], [V.hoy + 0.12, 0.05], [V.hoy + 0.4, 0.2, E.inOut], [V.miami - 0.05, 0.18], [V.miami + 0.3, -0.04, E.out], [V.miamiFin, 0.0]]);
    const look = key(t, [[0, -0.12], [0.9, 0.06], [V.hoy + 0.12, 0.0], [V.hoy + 0.4, 0.08], [V.miami + 0.3, -0.05], [3.6, 0.04]]);
    const brow = key(t, [[0, 0], [V.miami, 0], [V.miami + 0.25, 0.035, E.out], [3.4, 0.03]]);
    cl.pose({
      ...pc, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: w.y,
      tilt: asienta * 0.4 + amp * 0.04, nod, look, cock: key(t, [[0, 0], [V.miami, 0.0], [V.miami + 0.3, 0.08], [3.5, 0.06]]),
      lean: Math.sin(ph * PI * 2) * 0.03 * amp, brow, blink: blinkAt(t + 1.9, 2), smile: key(t, [[0, 1.0], [V.hoy, 1.0], [V.hoy + 0.4, 0.75], [V.miami, 0.8], [V.miami + 0.3, 1.15]]),
    });
    // ---- El reloj salta sobre la caja en «hoy» y suena.
    const tR = V.hoy - 0.32;
    const kc = seg(t, tR, tR + 0.42, E.lin);
    const esc = t < tR ? 0.001 : Math.max(0.001, E.outBack(seg(t, tR, tR + 0.38, E.lin)));
    rl.scale.setScalar(esc); rl.visible = t > tR;
    // salto en arco: sube 0.34 y cae sobre la tapa con un rebote corto.
    const hop = kc < 1 ? 4 * kc * (1 - kc) * 0.34 : Math.abs(Math.sin(seg(t, tR + 0.42, tR + 0.62, E.lin) * PI)) * 0.05;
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
    const kc2 = seg(t, -0.3, 3.6, (k) => E.inOutSine(k) * 0.6 + k * 0.4);
    camera.position.set(lerp(1.4, 0.5, kc2), lerp(7.2, 5.0, kc2), lerp(17.5, 10.4, kc2));
    camera.lookAt(lerp(0.1, 0.0, kc2), lerp(1.0, 0.6, kc2), lerp(0.4, 1.0, kc2));
    camera.updateProjectionMatrix();
  }
  if (globalThis.__dbgD) globalThis.__dbgD.calle = { THREE, scene, camera, cl, cj, rl, hoja, tienda };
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
  const W = 5.0, H = (W * 360) / 760;
  const postes = new THREE.Group(); g.add(postes);
  const gris = mat("#2b2c32", { r: 0.5, m: 0.3 });
  for (const x of [-1.5, 1.5]) {
    postes.add(at(mesh(G.cyl(0.1, 0.13, alto, 14), gris), x, alto / 2, -0.25));
    postes.add(at(mesh(G.cyl(0.22, 0.26, 0.18, 16), gris), x, 0.09, -0.25));
  }
  const panel = at(new THREE.Group(), 0, alto + H / 2 + 0.05, 0); g.add(panel);
  panel.add(mesh(G.box(W + 0.36, H + 0.36, 0.3, 0.12), mat(DRC.naranja, { r: 0.55 })));
  panel.add(at(mesh(G.box(W + 0.12, H + 0.12, 0.32, 0.06), mat("#0d0d0f", { r: 0.7 })), 0, 0, 0.01));
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: logo, toneMapped: false }));
  cara.position.z = 0.175; panel.add(cara);
  // Focos que iluminan el cartel desde abajo.
  for (const x of [-1.2, 1.2]) {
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

// Recorrido de un vehículo: recta por el carril (z = carril, hacia +x) desde
// x0 y curva a la derecha hasta su lugar (x, z) con el rumbo final psi.
function recorrido(x0, carril, xGiro, fin, psi, l1, l2) {
  const p = new THREE.CurvePath();
  const A = new THREE.Vector3(x0, 0, carril), B = new THREE.Vector3(xGiro, 0, carril);
  const D = new THREE.Vector3(fin[0], 0, fin[1]);
  p.add(new THREE.LineCurve3(A, B));
  p.add(new THREE.CubicBezierCurve3(B, new THREE.Vector3(xGiro + l1, 0, carril), D.clone().addScaledVector(new THREE.Vector3(Math.sin(psi), 0, Math.cos(psi)), -l2), D));
  p.L = p.getLength();
  return p;
}

export async function vehiculos(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6f9fe0", bottom: "#ffcf9e", fog: "#ffd2a6", fogNear: 30, fogFar: 95,
    keyColor: "#ffd9ae", key: 2.7, keyPos: [-7, 11, 8], rimColor: "#ffe7c8", rim: 1.1, rimPos: [6, 5, -9],
    hemiTop: "#d6e4ff", hemiBottom: "#c49a6c", hemi: 0.8, shadowSize: 11, fov: 40,
  });
  sol.target.position.set(0, 0, 2.5);
  const r = prng(2202);
  // Ocean Drive: la calle a lo largo de x, la acera y la playa detrás; la
  // plaza (adoquines pastel) adelante, a nivel de la calle.
  const tramo = tramoCalle({ largo: 70, ancho: 3.6, acera: 2.0, aceras: "atras", baldosa: "#f1e3cc" }); scene.add(tramo);
  const plaza = at(mesh(new THREE.PlaneGeometry(70, 12).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: baldosasTex(), roughness: 0.92 }), false), 0, 0.001, 7.8); plaza.receiveShadow = true; scene.add(plaza);
  scene.add(at(mesh(caja0(70, 0.012, 0.12), mat("#eeeae2", { r: 0.8 })), 0, 0.006, 1.86));
  // Muro bajo blanco con remate menta entre la acera y la arena.
  scene.add(at(mesh(G.box(70, 0.5, 0.3, 0.06), mat("#fbf6ee", { r: 0.8 })), 0, 0.25, -4.1));
  scene.add(at(mesh(G.box(70, 0.08, 0.36, 0.03), mat("#8fd3bf", { r: 0.75 })), 0, 0.52, -4.1));
  // Arena y mar con franjas de espuma que se mueven.
  scene.add(at(mesh(new THREE.PlaneGeometry(200, 14).rotateX(-PI / 2), mat("#f3dcb0", { r: 0.95 }), false), 0, 0.0, -11.2));
  const mar = at(mesh(new THREE.PlaneGeometry(260, 140).rotateX(-PI / 2), mat("#3fb0c6", { r: 0.6 }), false), 0, -0.05, -88); scene.add(mar);
  const espuma = [];
  for (let i = 0; i < 6; i++) { const e = at(mesh(new THREE.PlaneGeometry(200, 0.35 + i * 0.1).rotateX(-PI / 2), mat(i ? "#8fd6e2" : "#f6fbfb", { r: 0.7, opacity: i ? 0.7 : 0.95, unique: true }), false), 0, -0.03 + 0.001 * i, -18.3 - i * 3.2); scene.add(e); espuma.push(e); }
  scene.add(at(mesh(new THREE.PlaneGeometry(200, 1.6).rotateX(-PI / 2), mat("#e7cf9f", { r: 0.95 }), false), 0, 0.002, -17.6));
  // Palmeras en la acera de atrás, sombrillas y torres de salvavidas en la arena.
  const palmas = [];
  for (let i = 0; i < 9; i++) {
    const x = -14 + i * 3.5 + (r() - 0.5) * 0.6;
    const p = palmera({ alto: 4.6 + r() * 1.4, semilla: 200 + i, inclinacion: 0.25 + r() * 0.3, dir: r() * PI * 2, largoHoja: 1.8, hojas: 9 });
    p.position.set(x, 0.1, -3.1); scene.add(p); palmas.push(p);
  }
  const t1 = torreSalvavidas({}); t1.position.set(-5.6, 0, -12); t1.rotation.y = 0.25; scene.add(t1);
  const t2 = torreSalvavidas({ c1: "#ffd86b", c2: "#5fc4c0", c3: "#f4a6c0" }); t2.position.set(7.4, 0, -13); t2.rotation.y = -0.3; scene.add(t2);
  for (const [x, z, c1, c2] of [[-2.6, -8.6, "#ff8a5c", "#fbf6ee"], [3.4, -9.4, "#5fc4c0", "#fbf6ee"], [-9.2, -9.0, "#ffd86b", "#f4a6c0"], [11.5, -8.4, "#ff8a5c", "#ffd86b"]]) scene.add(at(sombrilla(c1, c2), x, 0, z));
  for (let i = 0; i < 7; i++) { const c = cloud(2240 + i, 1.8 + r()); c.position.set(-34 + i * 11, 12 + r() * 6, -60); scene.add(c); }
  // Velero en el mar.
  const velero = at(new THREE.Group(), -10, 0, -40); scene.add(velero);
  velero.add(at(mesh(G.box(2.2, 0.4, 0.7, 0.15), mat("#fbf6ee", { r: 0.7 })), 0, 0.15, 0));
  velero.add(at(mesh(new THREE.ConeGeometry(0.9, 2.6, 3), mat("#fbf6ee", { r: 0.8 })), 0.2, 1.65, 0)).children.at(-1).scale.z = 0.1;
  // Plaza: macetas y bolardos en los bordes.
  for (const [x, z, sem] of [[-5.6, 3.4, 21], [5.8, 3.6, 22], [-6.2, 7.6, 23], [6.6, 7.8, 24]]) { const m = maceta({ ancho: 1.3, semilla: sem, borde: "#3fae9f", fondo: 0.7 }); m.position.set(x, 0, z); scene.add(m); }
  for (let i = 0; i < 4; i++) scene.add(at(mesh(G.cyl(0.09, 0.11, 0.6, 14), mat("#fbf6ee", { r: 0.7 })), -4.6 + (i % 2) * 9.4, 0.3, 2.3 + Math.floor(i / 2) * 2.6));
  // El cartel con el logo arriba, plantado en la arena.
  const cartel = cartelLogo(ctx.logo, 5.6); cartel.position.set(0, 0, -7.4); scene.add(cartel);
  const floridaTxt = text3d(ctx.font, "FLORIDA", { size: 0.52, depth: 0.14, color: "#ffffff", side: mat(DRC.naranja2, { r: 0.5 }) });
  const placa = at(new THREE.Group(), 0, cartel.userData.yPanel - cartel.userData.H / 2 - 0.62, 0.05); cartel.add(placa);
  placa.add(mesh(G.box(floridaTxt.userData.w + 0.7, 0.86, 0.16, 0.08), mat(DRC.naranja, { r: 0.55 })));
  floridaTxt.position.z = 0.12; placa.add(floridaTxt);

  // ---- Vehículos (frente +z). Cada uno va en un grupo: rumbo (y) afuera y
  // cabeceo/inclinación adentro.
  const mk = (obj) => { const o = new THREE.Group(), i = new THREE.Group(); o.add(i); i.add(obj); scene.add(o); return { o, i, obj }; };
  const mt = moto();
  const cd = conductor({ casco: true, visorAbierto: 0 });
  montar(mt, cd);
  const vM = mk(mt), vA = mk(auto()), vV = mk(van());
  const PSI = 0.42;
  const rutas = {
    M: { v: vM, ruta: recorrido(-9, 0.85, 0.4, [2.05, 5.7], PSI, 2.6, 2.4), ta: 4.85, tb: V.moto, p: 2.1 },
    A: { v: vA, ruta: recorrido(-11, 0.85, -1.3, [-0.2, 4.15], PSI, 2.4, 2.2), ta: 5.45, tb: V.auto, p: 2.1 },
    V: { v: vV, ruta: recorrido(-13, 0.85, -3.6, [-2.55, 2.3], PSI, 2.4, 2.0), ta: 5.95, tb: V.van, p: 2.1 },
  };
  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();
  function mover(R, t, esMoto) {
    const { v, ruta, ta, tb, p } = R;
    const u = clamp((t - ta) / (tb - ta));
    const f = 1 - Math.pow(1 - u, p);
    const s = ruta.L * f, uu = clamp(s / ruta.L, 0, 1);
    ruta.getPointAt(uu, tmpP); ruta.getTangentAt(Math.min(uu, 0.9999), tmpT);
    v.o.position.set(tmpP.x, 0, tmpP.z);
    v.o.rotation.y = Math.atan2(tmpT.x, tmpT.z);
    v.o.visible = t > ta - 0.05;
    v.obj.userData.rodar(s);
    // Frenada: el frente baja al final y rebota suave al quedar quieto.
    const vel = t < tb ? (p * Math.pow(1 - u, p - 1)) * ruta.L / (tb - ta) : 0;
    const dec = t < tb ? (p * (p - 1) * Math.pow(1 - u, p - 2)) * ruta.L / Math.pow(tb - ta, 2) : 0;
    const after = Math.max(0, t - tb);
    const dip = t < tb ? Math.min(dec * 0.0016, 0.05) * seg(t, tb - 0.5, tb - 0.15) : 0.05 * Math.cos(after * 13) * Math.exp(-after * 6);
    // Pivote del cabeceo en el eje de atrás (el frente baja).
    v.i.rotation.x = (esMoto ? 0.7 : 1) * dip;
    // La moto se inclina hacia el giro.
    if (esMoto) {
      const ds = 0.05, s2 = Math.min(ruta.L, s + ds);
      ruta.getTangentAt(Math.min(s2 / ruta.L, 0.9999), tmpP);
      const dpsi = Math.atan2(tmpP.x, tmpP.z) - v.o.rotation.y;
      v.i.rotation.z = clamp(-(dpsi / ds) * vel * vel * 0.02, -0.38, 0.38) * (t < tb ? 1 : 0);
    }
    return { vel, u };
  }

  function update(t) {
    // ---- Cartel: postes que suben y panel que crece en «Delivery»; «FLORIDA» en su palabra.
    const kp = seg(t, V.delivery - 0.35, V.delivery + 0.1, E.out);
    cartel.userData.postes.scale.y = Math.max(0.001, kp); cartel.userData.postes.visible = kp > 0.001;
    const kl = seg(t, V.delivery - 0.05, V.delivery + 0.5, E.lin);
    const el = Math.max(0.001, E.outBack(kl));
    cartel.userData.panel.scale.setScalar(el); cartel.userData.panel.visible = kl > 0;
    cartel.userData.panel.rotation.z = (1 - E.out(kl)) * 0.25;
    const kf = seg(t, V.florida - 0.05, V.florida + 0.4, E.lin);
    placa.scale.setScalar(Math.max(0.001, E.outBack(kf))); placa.visible = kf > 0;
    // ---- Los tres vehículos entran uno detrás de otro y frenan en su palabra.
    mover(rutas.M, t, true); mover(rutas.A, t, false); mover(rutas.V, t, false);
    // Conductor: parpadea, gira la cabeza hacia la cámara y sube el visor al llegar.
    const mira = key(t, [[V.moto - 0.1, 0], [V.moto + 0.4, 0.5, E.inOut]]);
    cd.pose({ ...cd.userData.poseMoto, look: mira, blink: blinkAt(t, 4) });
    cd.userData.casco.userData.abrir(seg(t, V.moto + 0.25, V.moto + 0.7, E.inOut));
    // ---- Ambiente: palmeras, espuma del mar, velero.
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.2 + i * 1.3) * 0.012; });
    espuma.forEach((e, i) => { e.position.z = -18.3 - i * 3.2 + Math.sin(t * 1.4 + i) * 0.25; });
    velero.position.x = -10 + t * 0.25;
    // ---- Cámara: deriva lenta hacia la derecha y un poco hacia adelante.
    const kc = seg(t, 3.0, 9.2, E.inOutSine);
    camera.position.set(lerp(-0.6, 0.5, kc), lerp(8.2, 7.4, kc), lerp(17.0, 15.6, kc));
    camera.lookAt(lerp(-0.2, 0.1, kc), lerp(1.6, 1.3, kc), lerp(0.6, 1.2, kc));
    camera.updateProjectionMatrix();
  }
  if (globalThis.__dbgD) globalThis.__dbgD.vehiculos = { THREE, scene, camera, moto: mt, cd, auto: vA.obj, van: vV.obj, cartel, placa };
  return { scene, camera, update, bloom: 0.4, envI: 0.6, vig: 0.26 };
}
// Caja sin redondear (rayas finas).
function caja0(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
