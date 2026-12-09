// Escena 12 · «llamado» (71.6 a 86.74; desde 78.35 la tarjeta HTML de cierre
// la tapa: lo que se ve va de 71.4 a 78.9).
// Voz: «Regístrate como cliente, o aplica como conductor, en delivery rush
// florida punto com.»
// Los dos caminos de la escena anterior se juntan en una plaza frente al local
// de Delivery Rush en Miami (fachada carbón con franja naranja, el logo en el
// letrero, palmeras y edificios art déco a los lados). La clienta llega por la
// izquierda con su caja y el conductor, con casco, por la derecha. Sobre cada
// uno se enciende su botón 3D («Regístrate como cliente» en 72.06, «Aplica
// como conductor» en 73.98) y en «delivery rush florida» se desenrolla bajo el
// letrero la pancarta «deliveryrushflorida.com» (75.8). Desde 78.2 la cámara
// empuja hacia el logo del letrero (los botones se quedan grandes y la cámara
// los saca del cuadro) mientras el velo de la tarjeta de cierre (78.3) entra
// encima. La moto del conductor está estacionada de perfil todo el tramo.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, walk, roundedRectShape, cloud } from "./kit.js";
import { DRC, clienta, conductor, caja, cargar, palmera, edificioDeco, piso, moto, auto, van, calle } from "./drf-kit.js";

const PI = Math.PI;
// Palabras de la voz (tiempos.json, segundos del video).
const W_REG = 72.055, W_APL = 73.975, W_DEL = 75.935, W_COM = 77.415;
const FZ = -2.4; // frente de la fachada
const PIEDRA = 0.05; // cara de arriba de las piedras del camino
// Plano general (72.3) y su deriva lenta hasta 78.3.
const CAM_POS = [0, 11.85, 22.65], CAM_TG = [0, -0.62, -1];
const CAM_POS2 = [-0.12, 11.8, 22.3], CAM_TG2 = [0, -0.58, -1.03];

// Material con textura (mate; con brillo propio si o.ei).
function matTex(tex, o = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: o.r ?? 0.7, metalness: 0, transparent: !!o.transparent, envMapIntensity: 0.8,
    ...(o.ei ? { emissive: new THREE.Color(o.emissive ?? "#ffffff"), emissiveMap: tex, emissiveIntensity: o.ei } : {}),
    ...(o.transparent ? { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}),
  });
}
function sombras(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); return g; }

// ---------- botón 3D naranja con dos líneas de texto ----------
// Píldora extruida naranja sobre una base más oscura (tecla), con una colita
// abajo que apunta al personaje. Origen: punta de la colita (abajo, al centro).
function boton(lineas, o = {}) {
  const w = o.w ?? 3.2, h = o.h ?? 1.32, prof = 0.16, cola = o.cola ?? 0.26, cx = o.colaX ?? 0;
  const g = new THREE.Group();
  const cuerpo = at(new THREE.Group(), 0, cola + h / 2, 0); g.add(cuerpo);
  // Auditor v1: blanco sobre salmón se leía poco. Cuerpo en el naranja
  // oscuro de la marca (#C94A16, bajo la luz cálida se ve como #E4571F) y la
  // base y la colita más oscuras todavía.
  const naranja = new THREE.MeshStandardMaterial({ color: o.color ?? "#c94a16", roughness: 0.62, envMapIntensity: 0.55, emissive: new THREE.Color("#e4571f"), emissiveIntensity: 0 });
  const oscuro = mat("#8f3210", { r: 0.62 });
  const sh = roundedRectShape(w, h, h * 0.42);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0, -prof / 2);
  cuerpo.add(mesh(geo, naranja));
  // Base de la tecla: más oscura, detrás y un poco abajo (se lee el grosor).
  const geoB = new THREE.ExtrudeGeometry(roundedRectShape(w + 0.06, h + 0.06, (h + 0.06) * 0.42), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 24 });
  geoB.translate(0, -0.07, -prof / 2 - 0.16);
  cuerpo.add(mesh(geoB, oscuro));
  // Colita (triángulo redondeado) que apunta al personaje.
  const t = new THREE.Shape();
  t.moveTo(cx - 0.26, 0.02); t.lineTo(cx + 0.26, 0.02); t.quadraticCurveTo(cx + 0.08, -cola * 0.55, cx, -cola); t.quadraticCurveTo(cx - 0.08, -cola * 0.55, cx - 0.26, 0.02);
  const geoT = new THREE.ExtrudeGeometry(t, { depth: prof, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 10 });
  geoT.translate(0, -h / 2 + 0.06, -prof / 2);
  cuerpo.add(mesh(geoT, oscuro));
  // Texto blanco en Poppins, lo más grande que quepa.
  const TW = 1024, TH = Math.round((1024 * h) / w);
  const tex = canvasTex(TW, TH, (c) => {
    c.fillStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 7; c.strokeStyle = "rgba(255,255,255,0.55)";
    roundRect(c, 22, 22, TW - 44, TH - 44, (TH - 44) * 0.4); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    let size = o.size ?? 150; c.font = `700 ${size}px Poppins`;
    while ((Math.max(...lineas.map((l) => c.measureText(l).width)) > TW - 110 || lineas.length * size * 1.04 > TH - 70) && size > 40) { size -= 2; c.font = `700 ${size}px Poppins`; }
    // Letra blanca gruesa: un trazo blanco la engorda y un borde oscuro fino
    // la separa del naranja (se lee en el teléfono).
    const yy = (i) => TH / 2 + 8 + (i - (lineas.length - 1) / 2) * size * 1.04;
    c.strokeStyle = "rgba(92,28,6,0.7)"; c.lineWidth = size * 0.16; lineas.forEach((l, i) => c.strokeText(l, TW / 2, yy(i) + 3));
    c.strokeStyle = "#ffffff"; c.lineWidth = size * 0.055; lineas.forEach((l, i) => c.strokeText(l, TW / 2, yy(i)));
    c.fillStyle = "#ffffff"; lineas.forEach((l, i) => c.fillText(l, TW / 2, yy(i)));
  });
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matTex(tex, { transparent: true, r: 0.6, ei: 0.3 }));
  cara.position.z = prof / 2 + 0.052; cara.castShadow = false; cuerpo.add(cara);
  sombras(g); cara.castShadow = false;
  g.userData = { cuerpo, naranja, cara, w, h, alto: cola + h };
  return g;
}

// ---------- pancarta enrollada que se desenrolla hacia abajo ----------
function pancarta(texto, w, h) {
  const g = new THREE.Group();
  const tex = canvasTex(2048, Math.round((2048 * h) / w), (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, DRC.naranja); gr.addColorStop(1, DRC.naranja2);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 10; roundRect(c, 26, 22, W - 52, H - 44, 36); c.stroke();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 260; c.font = `700 ${size}px Poppins`;
    while ((c.measureText(texto).width > W - 170 || size > H * 0.7) && size > 40) { size -= 4; c.font = `700 ${size}px Poppins`; }
    c.shadowColor = "rgba(110,36,6,0.5)"; c.shadowOffsetY = 8; c.shadowBlur = 6;
    c.fillText(texto, W / 2, H / 2 + 10);
  });
  const m = matTex(tex, { r: 0.65, ei: 0.18 });
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, -h / 2, 0);
  const tela = new THREE.Mesh(geo, m); tela.receiveShadow = true; tela.castShadow = true; g.add(tela);
  // Barra de arriba (fija) con sus soportes, y el rollo de abajo (baja al desenrollar).
  const carbon = mat("#121214", { r: 0.55 }), naranja = mat(DRC.naranja2, { r: 0.55 });
  const barra = mesh(G.cyl(0.06, 0.06, w + 0.3, 20), carbon); barra.rotation.z = PI / 2; barra.position.set(0, 0.04, 0.04); g.add(barra);
  for (const s of [-1, 1]) { const tp = mesh(G.sph(0.09, 16), naranja); tp.position.set(s * (w / 2 + 0.17), 0.04, 0.04); g.add(tp); g.add(at(mesh(G.box(0.08, 0.1, 0.16, 0.02), carbon), s * (w / 2 + 0.02), 0.06, -0.04)); }
  const rollo = new THREE.Group(); g.add(rollo);
  const rl = mesh(G.cyl(0.085, 0.085, w + 0.04, 24), mat(DRC.naranja, { r: 0.55 })); rl.rotation.z = PI / 2; rollo.add(rl);
  for (const s of [-1, 1]) { const tp = mesh(G.cyl(0.1, 0.1, 0.05, 20), carbon); tp.rotation.z = PI / 2; tp.position.x = s * (w / 2 + 0.04); rollo.add(tp); }
  sombras(g);
  g.userData = {
    tela, rollo,
    abrir: (k) => {
      const kk = Math.max(0.001, k);
      tela.scale.y = kk; tela.visible = k > 0.003;
      tex.repeat.set(1, kk); tex.offset.set(0, 1 - kk);
      rollo.position.set(0, -h * k - 0.02, 0.09);
      rollo.rotation.x = -k * h / 0.085;
      const r = 1 + (1 - k) * 0.35; rollo.scale.set(1, r, r); // el rollo adelgaza
    },
  };
  g.userData.abrir(0);
  return g;
}

// ---------- el local de Delivery Rush ----------
function local(ctx) {
  const g = new THREE.Group();
  const W = 7.0, H = 6.5, D = 2.0;
  const carbon = mat(DRC.carbon, { r: 0.85 }), carbon2 = mat("#24252b", { r: 0.8 }), naranja = mat(DRC.naranja, { r: 0.55 }), naranja2 = mat(DRC.naranja2, { r: 0.6 });
  const crema = mat("#f4eadb", { r: 0.8 });
  g.add(at(mesh(G.box(W, H, D, 0.1), carbon), 0, H / 2, FZ - D / 2));
  // Zócalo, cornisa y remate art déco escalonado en el centro.
  g.add(at(mesh(G.box(W + 0.08, 0.26, D + 0.08, 0.06), carbon2), 0, 0.13, FZ - D / 2));
  g.add(at(mesh(G.box(W + 0.16, 0.2, D + 0.16, 0.06), carbon2), 0, H + 0.02, FZ - D / 2));
  g.add(at(mesh(G.box(W + 0.18, 0.07, 0.06, 0.02), naranja), 0, H - 0.14, FZ + 0.04));
  g.add(at(mesh(G.box(2.6, 0.5, 1.2, 0.08), carbon), 0, H + 0.33, FZ - 0.7));
  g.add(at(mesh(G.box(1.5, 0.42, 1.0, 0.08), carbon2), 0, H + 0.76, FZ - 0.72));
  g.add(at(mesh(G.box(2.62, 0.07, 0.06, 0.02), naranja), 0, H + 0.42, FZ - 0.08));
  // Pilastras con aletas naranjas a los lados (líneas de velocidad).
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.5, H - 0.3, 0.22, 0.06), carbon2), s * (W / 2 - 0.25), H / 2, FZ + 0.08));
    for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(0.06, 1.6 - i * 0.3, 0.05, 0.02), naranja), s * (W / 2 - 0.37 + i * 0.12), H - 1.25 + i * 0.15, FZ + 0.2));
  }
  // Franja naranja a lo ancho, sobre la planta baja.
  g.add(at(mesh(G.box(W - 0.9, 0.16, 0.08, 0.03), naranja), 0, 2.72, FZ + 0.04));
  g.add(at(mesh(G.box(W - 0.9, 0.05, 0.08, 0.02), naranja2), 0, 2.56, FZ + 0.04));
  // Letrero grande con el logo (caja de luz) y su marco.
  const LW = 3.6, LH = LW * (360 / 760), LY = 4.97;
  g.add(at(mesh(G.box(LW + 0.34, LH + 0.34, 0.22, 0.1), mat("#0e0e10", { r: 0.6 })), 0, LY, FZ + 0.12));
  for (const [x, y, w, h] of [[0, LH / 2 + 0.11, LW + 0.16, 0.045], [0, -LH / 2 - 0.11, LW + 0.16, 0.045], [LW / 2 + 0.11, 0, 0.045, LH + 0.26], [-LW / 2 - 0.11, 0, 0.045, LH + 0.26]]) {
    g.add(at(mesh(G.box(w, h, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: DRC.naranja, emissive: DRC.naranja, emissiveIntensity: 0.55, roughness: 0.5 }), false), x, LY + y, FZ + 0.245));
  }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshStandardMaterial({ map: ctx.logo, emissive: new THREE.Color("#ffffff"), emissiveMap: ctx.logo, emissiveIntensity: 0.62, roughness: 0.6 }));
  logo.position.set(0, LY, FZ + 0.235); g.add(logo);
  // Planta baja: puerta de vidrio con marco naranja, toldo y dos vitrinas con cajas.
  const vidrio = new THREE.MeshStandardMaterial({ color: "#2c3a44", emissive: "#ffb35c", emissiveIntensity: 0.12, roughness: 0.25 });
  const luzDentro = new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: "#ffbe6a", emissiveIntensity: 0.45, roughness: 0.6 });
  g.add(at(mesh(G.box(1.42, 2.36, 0.12, 0.05), naranja), 0, 1.18 + 0.12, FZ + 0.03));
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.58, 2.12, 0.06, 0.03), vidrio), s * 0.31, 1.18 + 0.06, FZ + 0.1));
    g.add(at(mesh(G.box(0.05, 0.36, 0.06, 0.02), mat("#d9dde3", { r: 0.35, m: 0.6 })), s * 0.08, 1.2, FZ + 0.16));
  }
  g.add(at(mesh(G.box(0.05, 2.2, 0.1, 0.02), naranja), 0, 1.24, FZ + 0.12));
  const toldo = at(mesh(G.box(1.9, 0.1, 0.7, 0.04), naranja), 0, 2.62 - 0.22, FZ + 0.34); toldo.rotation.x = 0.28; g.add(toldo);
  g.add(at(mesh(G.box(1.92, 0.12, 0.05, 0.02), naranja2), 0, 2.27, FZ + 0.68));
  for (const s of [-1, 1]) {
    const x = s * 2.15;
    g.add(at(mesh(G.box(2.0, 1.75, 0.1, 0.05), crema), x, 1.32, FZ + 0.03));
    g.add(at(mesh(G.box(1.8, 1.55, 0.06, 0.04), luzDentro), x, 1.32, FZ + 0.02));
    // Repisa con cajas de reparto detrás del vidrio.
    g.add(at(mesh(G.box(1.7, 0.06, 0.3, 0.02), mat("#8a6a4a", { r: 0.8 })), x, 0.82, FZ + 0.2));
    for (const [dx, sc, ry] of [[-0.5, 0.75, 0.2], [0.05, 0.95, -0.1], [0.55, 0.65, 0.35]]) { const cj = caja({ ancho: 0.56 * sc, alto: 0.38 * sc, fondo: 0.3 * sc }); cj.position.set(x + dx, 0.85, FZ + 0.22); cj.rotation.y = ry * 0.4; g.add(cj); }
    const cj2 = caja({ ancho: 0.4, alto: 0.3, fondo: 0.26 }); cj2.position.set(x - 0.48, 0.85 + 0.285, FZ + 0.2); g.add(cj2);
    g.add(at(mesh(G.box(1.86, 0.08, 0.14, 0.03), crema), x, 0.4, FZ + 0.12));
    // Aplique de luz junto a la puerta.
    g.add(at(mesh(G.box(0.16, 0.28, 0.12, 0.05), mat("#121214", { r: 0.5 })), s * 0.98, 1.95, FZ + 0.08));
    g.add(at(mesh(G.box(0.1, 0.2, 0.06, 0.04), new THREE.MeshStandardMaterial({ color: "#fff0d4", emissive: "#ffd08a", emissiveIntensity: 0.9, roughness: 0.5 }), false), s * 0.98, 1.95, FZ + 0.15));
  }
  // Escalón de la entrada.
  g.add(at(mesh(G.box(1.9, 0.1, 0.5, 0.04), mat("#d8cbb6", { r: 0.85 })), 0, 0.05, FZ + 0.25));
  g.userData = { logo, LY, LW, LH };
  return sombras(g);
}

// Maceta con arbusto redondo.
function maceta(seed, s = 1) {
  const g = new THREE.Group(), r = prng(seed);
  g.add(at(mesh(G.cyl(0.26 * s, 0.2 * s, 0.42 * s, 24), mat(r() < 0.5 ? "#e9876a" : "#f4eadb", { r: 0.8 })), 0, 0.21 * s, 0));
  g.add(at(mesh(G.cyl(0.28 * s, 0.28 * s, 0.06 * s, 24), mat("#d4705a", { r: 0.8 })), 0, 0.42 * s, 0));
  const hoja = mat(r() < 0.5 ? "#5e9e48" : "#6fb256", { r: 0.85 });
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph((0.2 + r() * 0.08) * s, 16), hoja), (r() - 0.5) * 0.22 * s, (0.6 + r() * 0.18) * s, (r() - 0.5) * 0.22 * s));
  return sombras(g);
}
function arbusto(seed, s = 1) {
  const g = new THREE.Group(), r = prng(seed);
  const hoja = [mat("#5e9e48", { r: 0.85 }), mat("#72b55a", { r: 0.85 })];
  for (let i = 0; i < 5; i++) g.add(at(mesh(G.sph((0.22 + r() * 0.12) * s, 16), hoja[i % 2]), (r() - 0.5) * 0.6 * s, (0.16 + r() * 0.12) * s, (r() - 0.5) * 0.4 * s));
  // Flores coral y crema.
  for (let i = 0; i < 6; i++) g.add(at(mesh(G.sph(0.045 * s, 10), mat(i % 2 ? "#ff7f6e" : "#fff1d6", { r: 0.7 })), (r() - 0.5) * 0.6 * s, (0.33 + r() * 0.1) * s, (r() - 0.2) * 0.3 * s));
  return sombras(g);
}
function banca() {
  const g = new THREE.Group(), madera = mat("#c98a55", { r: 0.75 }), hierro = mat("#2a2b30", { r: 0.5 });
  for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(1.5, 0.05, 0.13, 0.02), madera), 0, 0.46, -0.16 + i * 0.16));
  for (let i = 0; i < 2; i++) { const b = at(mesh(G.box(1.5, 0.12, 0.05, 0.02), madera), 0, 0.68 + i * 0.17, -0.26); g.add(b); }
  for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.06, 0.46, 0.42, 0.02), hierro), s * 0.66, 0.23, -0.02)); g.add(at(mesh(G.box(0.06, 0.5, 0.05, 0.02), hierro), s * 0.66, 0.7, -0.27)); }
  return sombras(g);
}
function farol() {
  const g = new THREE.Group(), hierro = mat("#1d1e22", { r: 0.5 });
  g.add(at(mesh(G.cyl(0.16, 0.2, 0.2, 20), hierro), 0, 0.1, 0));
  g.add(at(mesh(G.cyl(0.05, 0.06, 2.9, 14), hierro), 0, 1.6, 0));
  g.add(at(mesh(G.cyl(0.2, 0.14, 0.38, 6), new THREE.MeshStandardMaterial({ color: "#fff2d6", emissive: "#ffcf86", emissiveIntensity: 0.8, roughness: 0.5 }), false), 0, 3.2, 0));
  g.add(at(mesh(new THREE.ConeGeometry(0.28, 0.2, 6), hierro), 0, 3.48, 0));
  g.add(at(mesh(G.sph(0.05, 10), mat(DRC.naranja, { r: 0.5 })), 0, 3.6, 0));
  return sombras(g);
}

// Camino de piedras a lo largo de una curva (bezier cuadrática en xz).
function bez(a, c, b, u) { const v = 1 - u; return new THREE.Vector3(v * v * a.x + 2 * v * u * c.x + u * u * b.x, 0, v * v * a.z + 2 * v * u * c.z + u * u * b.z); }
function camino(scene, a, c, b, n, seed, ancho = 1.0) {
  const r = prng(seed);
  const tonos = [mat("#f6efe2", { r: 0.9 }), mat("#ece2cf", { r: 0.9 }), mat("#f1e6d2", { r: 0.9 })];
  const borde = mat(DRC.naranja, { r: 0.6 });
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = bez(a, c, b, u), q = bez(a, c, b, Math.min(1, u + 0.01));
    const ang = Math.atan2(q.x - p.x, q.z - p.z);
    const L = a.distanceTo(b) / n;
    const s = mesh(G.box(ancho * (0.92 + r() * 0.06), 0.05, L * 0.86, 0.04), tonos[i % 3]);
    s.position.set(p.x + (r() - 0.5) * 0.03, 0.025, p.z); s.rotation.y = ang + (r() - 0.5) * 0.04; scene.add(s);
    for (const sd of [-1, 1]) {
      const e = mesh(new THREE.BoxGeometry(0.05, 0.035, L * 0.9), borde, false);
      e.position.set(p.x + Math.cos(ang) * sd * (ancho / 2 + 0.06), 0.018, p.z - Math.sin(ang) * sd * (ancho / 2 + 0.06)); e.rotation.y = ang; scene.add(e);
    }
  }
}

export async function llamado(ctx) {
  const { scene, camera, key: luz } = stage({
    top: "#86c9ec", bottom: "#ffe1bd", fog: "#ffe1bd", fogNear: 30, fogFar: 70, fov: 38,
    hemiTop: "#cfe6ff", hemiBottom: "#6a4a2e", hemi: 0.75, key: 2.7, keyColor: "#ffe0b8", keyPos: [6, 12, 9],
    rim: 1.0, rimColor: "#a9c8ff", rimPos: [-7, 6, -8], shadowSize: 9,
  });
  luz.shadow.camera.far = 50; luz.target.position.set(0, 0, -0.5);

  // ---------- suelo: plaza, pasto y los dos caminos que se juntan ----------
  // (el plano general nuevo ve más cerca de la cámara: el piso sigue hasta z 15)
  scene.add(at(piso({ ancho: 20, fondo: 22, color: "#efe2cc", borde: "#3a3b40" }), 0, 0, 4.2));
  const pasto = mat("#8cc46a", { r: 0.95 }), pasto2 = mat("#7db55c", { r: 0.95 });
  for (const [x, z, w, d, m] of [[-5.2, 3.15, 4.6, 2.7, pasto], [5.2, 3.15, 4.6, 2.7, pasto2], [0, 4.05, 4.6, 1.3, pasto2]]) scene.add(at(mesh(G.box(w, 0.08, d, 0.2), m), x, -0.005, z));
  // Baldosas de la plaza (juntas finas).
  const junta = mat("#ddcdb3", { r: 0.9 });
  for (let x = -9; x <= 9; x += 1.2) scene.add(at(mesh(new THREE.BoxGeometry(0.025, 0.004, 15.6), junta, false), x, 0.002, 1.2));
  for (let z = -6.4; z <= 8.8; z += 1.2) scene.add(at(mesh(new THREE.BoxGeometry(19.6, 0.004, 0.025), junta, false), 0, 0.002, z));
  // Los dos caminos (de la escena anterior) llegan de las esquinas y se juntan
  // en el medallón; de ahí sigue uno solo hasta la puerta.
  const A_L = new THREE.Vector3(-6.6, 0, -0.2), C_L = new THREE.Vector3(-3.2, 0, 2.0), J = new THREE.Vector3(0, 0, 0.75);
  const A_R = new THREE.Vector3(6.6, 0, -0.2), C_R = new THREE.Vector3(3.2, 0, 2.0);
  camino(scene, A_L, C_L, J, 12, 7);
  camino(scene, A_R, C_R, J, 12, 8);
  camino(scene, J, new THREE.Vector3(0, 0, -0.8), new THREE.Vector3(0, 0, FZ + 0.5), 4, 9, 1.3);
  const med = at(new THREE.Group(), J.x, 0, J.z); scene.add(med);
  med.add(at(mesh(G.cyl(0.95, 0.95, 0.06, 48), mat("#f6efe2", { r: 0.85 })), 0, 0.03, 0));
  med.add(at(mesh(new THREE.TorusGeometry(0.82, 0.05, 8, 48), mat(DRC.naranja, { r: 0.6 })), 0, 0.065, 0)).children.at(-1).rotation.x = PI / 2;
  const drTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = DRC.naranja; c.beginPath(); c.arc(128, 128, 120, 0, PI * 2); c.fill(); c.fillStyle = "#fff"; c.font = "700 120px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", 128, 136); });
  const drm = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), matTex(drTex, { transparent: true })); drm.rotation.x = -PI / 2; drm.position.y = 0.064; drm.receiveShadow = true; med.add(drm);

  // ---------- el local y su barrio ----------
  const loc = local(ctx); scene.add(loc);
  const banner = pancarta("deliveryrushflorida.com", 5.8, 0.8);
  banner.position.set(0, 3.83, FZ + 0.16); scene.add(banner);
  const ed1 = edificioDeco({ color: "rosa", ancho: 3.4, alto: 4.6, fondo: 2.0, pisos: 3 }); ed1.position.set(-5.35, 0, FZ - 0.9); scene.add(ed1);
  const ed2 = edificioDeco({ color: "menta", ancho: 3.4, alto: 5.0, fondo: 2.0, pisos: 3 }); ed2.position.set(5.35, 0, FZ - 0.9); scene.add(ed2);
  const ed3 = edificioDeco({ color: "celeste", ancho: 3.2, alto: 6.4, fondo: 2.0, pisos: 4 }); ed3.position.set(-8.4, 0, FZ - 2.6); scene.add(ed3);
  const ed4 = edificioDeco({ color: "crema", ancho: 3.2, alto: 6.0, fondo: 2.0, pisos: 4 }); ed4.position.set(8.4, 0, FZ - 2.6); scene.add(ed4);
  const palmas = [];
  for (const [x, z, h, sd, dir] of [[-4.0, -1.5, 4.6, 21, 2.6], [4.0, -1.5, 4.9, 22, 0.5], [-6.5, -1.4, 4.0, 23, 2.9], [6.5, -1.5, 4.2, 24, 0.2]]) {
    const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir, largoHoja: 1.6 }); p.position.set(x, 0, z); scene.add(p); palmas.push(p);
  }
  for (const [x, z, sd, s] of [[-1.45, FZ + 0.45, 31, 1], [1.45, FZ + 0.45, 32, 1], [-3.05, FZ + 0.5, 33, 0.85], [3.05, FZ + 0.5, 34, 0.85]]) { const m = maceta(sd, s); m.position.set(x, 0, z); scene.add(m); }
  for (const [x, z, sd, s] of [[-4.6, 2.6, 41, 1.2], [-3.4, 3.6, 42, 1.0], [4.7, 2.7, 43, 1.2], [3.6, 3.7, 44, 1.0], [-1.5, 4.2, 45, 1.0], [1.5, 4.3, 46, 1.0], [0, 4.4, 47, 0.9]]) { const b = arbusto(sd, s); b.position.set(x, 0, z); scene.add(b); }
  const bn = banca(); bn.position.set(-2.95, 0, -0.55); bn.rotation.y = 0.12; scene.add(bn);
  const fl = farol(); fl.position.set(-5.0, 0, -0.7); scene.add(fl);
  const fr = farol(); fr.position.set(5.0, 0, -0.7); scene.add(fr);
  // La moto del conductor, estacionada de perfil junto al local (auditor v1: de
  // tres cuartos y sin sombra de contacto parecía volar de lado). Está quieta
  // todo el tramo, de perfil (las dos ruedas a la misma altura en pantalla),
  // apoyada en su pata lateral, un poco inclinada hacia ella, con las dos
  // ruedas sobre el piso y una sombra de contacto debajo de cada rueda.
  const mtG = new THREE.Group(); mtG.position.set(3.05, 0, -0.8); mtG.rotation.y = -PI / 2; scene.add(mtG);
  const mt = moto(); mt.rotation.z = -0.075; mtG.add(mt); // se recuesta hacia su izquierda (+x local)
  {
    // Bajar o subir la moto para que la rueda más baja quede a 1 mm del piso.
    const vv = new THREE.Vector3(); let minY = 1e9;
    mtG.updateMatrixWorld(true);
    for (const r of mt.userData.ruedas) r.traverse((m) => { if (!m.isMesh) return; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); minY = Math.min(minY, vv.y); } });
    mt.position.y = 0.001 - minY;
    mtG.updateMatrixWorld(true);
    // Pata lateral: de debajo del estribo izquierdo hasta el piso.
    const gris = mat(DRC.gris, { r: 0.5, m: 0.3 });
    const arriba = mt.localToWorld(new THREE.Vector3(0.15, 0.4, -0.1)), abajo = new THREE.Vector3(0.3, 0.016, -0.24).applyMatrix4(mtG.matrixWorld);
    mtG.worldToLocal(arriba); mtG.worldToLocal(abajo);
    const largoP = arriba.distanceTo(abajo);
    const pata = mesh(G.cyl(0.016, 0.02, largoP, 12), gris);
    pata.position.copy(arriba).add(abajo).multiplyScalar(0.5);
    pata.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arriba.clone().sub(abajo).normalize());
    mtG.add(pata);
    mtG.add(at(mesh(G.box(0.06, 0.02, 0.08, 0.008), gris), abajo.x, 0.01, abajo.z));
    // Sombras de contacto (manchas suaves en el piso): una por rueda y una
    // larga bajo el cuerpo. No escriben profundidad.
    const manchaTex = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
    const mancha = (x, z, w, d, op) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: "#2a1a10", map: manchaTex, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.rotation.x = -PI / 2; m.position.set(x, 0.007, z); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 1; mtG.add(m); return m;
    };
    const zR = mt.userData.ruedas.map((r) => mtG.worldToLocal(r.getWorldPosition(new THREE.Vector3())).z);
    for (const z of zR) mancha(0.03, z, 0.34, 0.62, 0.62);
    mancha(0.06, (zR[0] + zR[1]) / 2, 0.95, 2.5, 0.34);
    mancha(abajo.x, abajo.z, 0.14, 0.14, 0.45);
  }
  // Calle de adelante con un auto y una van de Delivery Rush estacionados.
  const cal = calle({ largo: 20, ancho: 3.0, acera: 1.0, aceras: "ambas" }); cal.position.set(0, 0.012, 7.5); scene.add(cal);
  // Del otro lado de la calle: franja de pasto con arbustos (llena el borde de abajo).
  scene.add(at(mesh(G.box(20, 0.08, 2.4, 0.2), pasto), 0, -0.005, 11.35));
  for (const [x, sd, s] of [[-7.2, 51, 1.3], [-4.6, 52, 1.1], [-2.1, 53, 1.25], [0.6, 54, 1.05], [3.1, 55, 1.3], [5.7, 56, 1.15], [8.0, 57, 1.2]]) { const b = arbusto(sd, s); b.position.set(x, 0, 11.1); scene.add(b); }
  const au = auto(); au.position.set(2.45, 0.012, 7.15); au.rotation.y = PI / 2; scene.add(au);
  const vn = van(); vn.position.set(-1.35, 0.012, 7.3); vn.rotation.y = -PI / 2; scene.add(vn);
  // Nubes y sol bajo.
  for (const [x, y, z, s, sd] of [[-6, 10.5, -14, 1.6, 3], [5, 11.5, -16, 1.9, 5], [0.5, 13, -20, 1.4, 8]]) { const c = cloud(sd, s); c.position.set(x, y, z); scene.add(c); }

  // ---------- personajes ----------
  const cl = clienta(); scene.add(cl);
  const cj = caja();
  const pCarga = cargar(cl, cj, { y: 1.02 });
  const co = conductor({ casco: true, visorAbierto: 1 }); scene.add(co);
  // Recorridos: cada uno por su rama del camino hasta el lado del medallón.
  const uFin = (C, A) => { let best = 0, bd = 1e9; for (let u = 0; u <= 1; u += 0.001) { const p = bez(A, C, J, u); const d = Math.abs(Math.abs(p.x) - 1.75); if (d < bd) { bd = d; best = u; } } return best; };
  const largo = (A, C, u0, u1) => { let L = 0, p0 = bez(A, C, J, u0); for (let i = 1; i <= 200; i++) { const p = bez(A, C, J, u0 + ((u1 - u0) * i) / 200); L += p.distanceTo(p0); p0 = p; } return L; };
  const ruta = (A, C, uA, uB, tA, tB) => {
    const L = largo(A, C, uA, uB);
    return (t) => {
      // Recorrido con frenada suave al final (y paso lleno desde el principio).
      const k = clamp((t - tA) / (tB - tA));
      const kk = k < 0.75 ? k / 0.75 * 0.8 : 0.8 + 0.2 * E.out((k - 0.75) / 0.25);
      const d = L * kk;
      // u por distancia
      let acc = 0, p0 = bez(A, C, J, uA), u = uA;
      for (let i = 1; i <= 200; i++) { const uu = uA + ((uB - uA) * i) / 200, p = bez(A, C, J, uu); const s = p.distanceTo(p0); if (acc + s >= d) { u = uu - ((uB - uA) / 200) * (1 - (d - acc) / s); break; } acc += s; p0 = p; u = uu; }
      const p = bez(A, C, J, u), q = bez(A, C, J, Math.min(1, u + 0.01));
      return { p, ang: Math.atan2(q.x - p.x, q.z - p.z), d, quedan: L - d, v: k < 1 ? 1 : 0 };
    };
  };
  const uL = uFin(C_L, A_L), uR = uFin(C_R, A_R);
  const rutaCl = ruta(A_L, C_L, 0.2, uL, 70.3, 72.0);
  const rutaCo = ruta(A_R, C_R, 0.22, uR, 70.7, 73.45);

  // ---------- botones y pancarta ----------
  const btnC = boton(["Regístrate", "como cliente"], { w: 3.0, h: 1.2, colaX: 0.15, cola: 0.2 });
  btnC.position.set(-1.9, 2.74, 1.55); btnC.rotation.x = -0.36; scene.add(btnC);
  const btnD = boton(["Aplica como", "conductor"], { w: 3.0, h: 1.2, colaX: 0.2, cola: 0.2 });
  btnD.position.set(1.5, 2.8, 1.55); btnD.rotation.x = -0.36; scene.add(btnD);

  if (globalThis.__dbgD) globalThis.__dbgD.llamado = { THREE, scene, camera, cl, co, cj, btnC, btnD, banner, loc, mt, mtG, drm };

  // Aparición de un botón: crece de 0 a 1.1 y vuelve a 1; brilla al encenderse.
  function encender(b, t, t0) {
    const k = clamp((t - t0) / 0.5);
    const s = k <= 0 ? 0.001 : E.outBack(k);
    b.scale.setScalar(Math.max(0.001, s));
    b.visible = k > 0;
    // (un destello al encenderse y luego nada: el brillo fijo lo aclaraba a salmón)
    const brillo = k <= 0 ? 0 : 0.45 * Math.exp(-Math.max(0, t - t0 - 0.25) * 2.6) * clamp(k * 3);
    b.userData.naranja.emissiveIntensity = brillo;
    // Respira apenas (flota) una vez encendido.
    b.userData.cuerpo.position.y = b.userData.alto - b.userData.h / 2 + Math.sin((t - t0) * 2.4) * 0.025 * clamp(k * 2);
  }

  // Flexión de rodillas (radianes de la cadera) con su curva: baja y sube.
  const flexion = (t, t0, dur) => (t > t0 && t < t0 + dur ? Math.sin(((t - t0) / dur) * PI) ** 2 * 0.24 : 0);

  // Pies planos y apoyados: cada pie se gira al revés de su pierna (queda
  // paralelo al piso) y el muñeco se sube o baja para que el pie más bajo
  // quede a 5 mm sobre la piedra del camino.
  const _b = new THREE.Box3();
  function pisar(m) {
    m.position.y = PIEDRA;
    let min = 1e9;
    for (const s of [-1, 1]) {
      const L = m.userData.legs[s], pie = L.knee.children[1];
      pie.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x);
    }
    m.updateMatrixWorld(true);
    for (const s of [-1, 1]) { _b.setFromObject(m.userData.legs[s].knee.children[1]); min = Math.min(min, _b.min.y); }
    m.position.y += PIEDRA + 0.005 - min;
  }

  function update(t) {
    // ----- clienta -----
    const rc = rutaCl(t);
    cl.position.copy(rc.p); cl.position.y = PIEDRA; // pisa las piedras del camino
    const ampC = clamp(rc.quedan / 0.55) * 0.75 * (t < 72.0 ? 1 : 0);
    const wc = walk(rc.d / 1.05, ampC);
    // Al llegar gira hacia la cámara (un poco hacia el centro).
    const turnC = key(t, [[71.75, rc.ang], [72.35, 0.32, E.inOut]]);
    cl.rotation.y = t < 71.75 ? rc.ang : turnC;
    // «Regístrate»: mira su botón, rebota con la caja y vuelve a la cámara.
    const mira = key(t, [[72.0, 0], [72.35, 1, E.out], [73.3, 1], [73.8, 0]]);
    // Rebote de gusto sin despegar los pies: dobla las rodillas y baja.
    const dC = flexion(t, 72.1, 0.6) + flexion(t, 76.0, 0.55);
    cl.pose({ ...pCarga, hipL: wc.hipL - dC, hipR: wc.hipR - dC, knL: wc.knL + 2 * dC, knR: wc.knR + 2 * dC, y: wc.y - 0.62 * (1 - Math.cos(dC)),
      nod: -0.32 * mira + 0.04, look: 0.12 * mira, cock: 0.06 * mira, blink: blinkAt(t, 3), smile: 1 + 0.35 * mira, smileW: 1 + 0.15 * mira });
    // ----- conductor -----
    const rd = rutaCo(t);
    co.position.copy(rd.p); co.position.y = PIEDRA;
    const ampD = clamp(rd.quedan / 0.55) * 0.7 * (t < 73.45 ? 1 : 0);
    const wd = walk(rd.d / 1.0 + 0.5, ampD);
    co.rotation.y = t < 73.1 ? rd.ang : key(t, [[73.1, rd.ang], [73.7, -0.3, E.inOut]]);
    // «Aplica como conductor»: saluda con el brazo de afuera (mano abierta),
    // el otro brazo queda relajado; después lo baja.
    const sube = key(t, [[73.85, 0], [74.3, 1, E.out], [75.15, 1], [75.65, 0, E.inOut]]);
    const ola = sube * Math.sin((t - 74.1) * 9.5) * 0.18 * clamp((t - 74.1) * 3) * clamp((75.1 - t) * 3);
    const miraD = key(t, [[73.9, 0], [74.3, 1, E.out], [75.3, 1], [75.8, 0]]);
    const dD = flexion(t, 76.08, 0.55);
    co.pose({ ...wd, hipL: wd.hipL - dD, hipR: wd.hipR - dD, knL: wd.knL + 2 * dD, knR: wd.knR + 2 * dD, y: wd.y - 0.62 * (1 - Math.cos(dD)),
      shLx: wd.shLx ?? 0, shLz: 0.14, elL: lerp(wd.elL ?? -0.35, -0.25, 1 - ampD / 0.7),
      shRx: lerp(wd.shRx ?? 0, -0.8, sube), shRz: lerp(0.14, 2.3, sube) + ola, shRy: 0, elR: lerp(lerp(wd.elR ?? -0.35, -0.25, 1 - ampD / 0.7), -0.6, sube),
      nod: -0.22 * miraD - 0.06 * (1 - miraD), look: -0.1 * miraD, blink: blinkAt(t, 1), smile: 1 + 0.3 * sube });
    co.userData.dedos[1](lerp(0.35, 0.05, sube));
    pisar(cl); pisar(co);

    // ----- botones y pancarta -----
    encender(btnC, t, W_REG + 0.01);
    encender(btnD, t, W_APL + 0.01);
    // Auditor v1: al encogerse en el empuje final no se leían. Ahora se quedan
    // grandes y legibles hasta el final: el empuje de la cámara los saca por
    // los lados mientras el velo de la tarjeta de cierre los tapa (78.3 a 78.8).
    banner.userData.abrir(key(t, [[75.75, 0], [76.4, 1.04, E.out], [76.62, 1, E.inOut]]));

    // ----- cámara -----
    // 71.4: más cerca y más baja (los dos llegan); 72.5: plano general con
    // todo, con una deriva lenta; 78.2: empuje hacia el logo del letrero.
    // Auditor v1: el subtítulo (y 1096 a 1250) tapaba los pies y el emblema
    // «DR». El plano general queda un poco más abierto y más alto: pies y
    // emblema por encima de y 1040, el letrero por debajo de y 240 y los
    // botones entre x 60 y 960. El empuje arranca despacio (curva de entrada)
    // y no baja los pies a la franja del subtítulo antes de que este se vaya
    // (78.18); lo fuerte del empuje pasa con el velo de la tarjeta encima.
    const LY = loc.userData.LY;
    let pos = key(t, [[71.3, [0.3, 8.6, 17.2]], [72.3, CAM_POS, E.inOut], [78.3, CAM_POS2, E.inOut]]);
    let tg = key(t, [[71.3, [0.15, 0.6, -0.6]], [72.3, CAM_TG, E.inOut], [78.3, CAM_TG2, E.inOut]]);
    // (el subtítulo «en deliveryrushflorida.com» se apaga hacia 78.7)
    const kE = seg(t, 78.2, 79.1, E.in);
    if (kE > 0) {
      pos = pos.map((v, i) => lerp(v, [0, LY + 2.4, FZ + 13.0][i], kE));
      tg = tg.map((v, i) => lerp(v, [0, LY - 1.15, FZ][i], kE));
    }
    camera.position.set(...pos);
    camera.lookAt(tg[0], tg[1], tg[2]);
  }
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.26 };
}
