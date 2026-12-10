// Escenas 3, 4 y 5 de «Delivery Rush Florida 3D» (segundos del video):
//  3 oferta   8.89 a 12.45  «Así funciona. Tú pones tu oferta.»
//  4 evaluan 12.45 a 21.05  «Nuestros conductores evalúan el tráfico, el tiempo y
//                            la distancia, y aceptan tu precio o te hacen una contraoferta.»
//  5 motivado 21.05 a 26.11 «Así tienes un conductor motivado, listo para cumplir la misión.»
// Todo es función de t (determinista). Las posturas con manos que agarran se
// resuelven una vez al armar (alcanzar de drf-kit) y en update solo se mezclan.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, dustPuff } from "./kit.js";
import {
  DRC, moto, montar, conductor, clienta, caja, cartelOferta, alcanzar, cerrarSobre, cerrarSobrePlano, pulgar,
  palmera, edificioDeco, calle, auto, casco,
} from "./drf-kit.js";

const PI = Math.PI;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- utilidades de esta escena ----------
function matT(tex, o = {}) {
  return new THREE.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.8, metalness: 0, ...(o.emissive ? { emissive: new THREE.Color(o.emissive), emissiveMap: tex, emissiveIntensity: o.ei ?? 1 } : {}) });
}
const luz = (color, ei = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: ei, roughness: 0.5 });
const caja0 = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function sombras(g) { g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; if (o.castShadow !== false) o.castShadow = true; } }); return g; }

// Posturas: valores que faltan, como los deja toy().pose().
const DEF = { shLz: 0.12, shRz: 0.12, elL: -0.15, elR: -0.15, smile: 1, smileW: 1 };
function mezclar(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF[n] ?? 0, b[n] ?? DEF[n] ?? 0, k);
  return o;
}
// [[t, pose, curva?], ...] como key() de kit.js, pero con posturas.
function poseKeys(t, ks) {
  if (t <= ks[0][0]) return { ...ks[0][1] };
  for (let i = 1; i < ks.length; i++) {
    const [t1, p1, ez] = ks[i];
    if (t <= t1) { const [t0, p0] = ks[i - 1]; return mezclar(p0, p1, (ez || E.inOut)(clamp((t - t0) / (t1 - t0)))); }
  }
  return { ...ks[ks.length - 1][1] };
}
// Dedos: leer y mezclar sus ángulos (cada dedo: [rot.x, rot.z, nudillo.z]).
const dedosDe = (m, s) => m.userData.arms[s].hand.children.slice(2, 6);
const leerDedos = (m, s) => dedosDe(m, s).map((f) => [f.rotation.x, f.rotation.z, f.children[1].rotation.z]);
function ponerDedos(m, s, A, B = A, k = 0) {
  dedosDe(m, s).forEach((f, i) => { f.rotation.set(lerp(A[i][0], B[i][0], k), 0, lerp(A[i][1], B[i][1], k)); f.children[1].rotation.set(0, 0, lerp(A[i][2], B[i][2], k)); });
}
function dedosAbiertos(m, s, k = 0.3) { m.userData.dedos[s](k); return leerDedos(m, s); }
// Ejes de la mano en el mundo: n (hacia donde mira la palma), f (hacia donde apuntan los dedos).
function ejesMano(m, s) {
  const q = new THREE.Quaternion(); m.updateMatrixWorld(true); m.userData.arms[s].hand.getWorldQuaternion(q);
  return { n: V3(-s, 0, 0).applyQuaternion(q), f: V3(0, -1, 0).applyQuaternion(q), p: m.userData.arms[s].hand.getWorldPosition(V3()) };
}
// Radio del palito del cartel y medio grueso de la palma (toy: 0.115 · 0.72).
const R_PALO = 0.03, PALMA = 0.115 * 0.72, AIRE = 0.01;
// Brazo s que agarra un palo vertical con eje en el punto Gp (mundo): la palma
// del lado n (horizontal, del palo hacia la palma), los dedos hacia f.
function agarrePalo(m, s, Gp, n, f, p, o = {}) {
  const obj = Gp.clone().addScaledVector(n, R_PALO + PALMA + AIRE).addScaledVector(f, -0.045);
  alcanzar(m, s, obj, n.clone().negate(), p, { wN: 1.6, dedosDir: f, wD: 1.2, ...o });
  return p;
}
// Brazo s con la palma apoyada en una cara horizontal (palma abajo) en el punto P.
function palmaSobre(m, s, P, f, p, o = {}) {
  alcanzar(m, s, P.clone().add(V3(0, PALMA + 0.006, 0)), V3(0, -1, 0), p, { wN: 1.4, dedosDir: f, wD: 0.6, ...o });
  return p;
}
// Desde la mano (postura ya puesta): dónde queda el eje del palo que agarra.
function ejeDesdeMano(m, s) {
  const { n, f, p } = ejesMano(m, s);
  return p.clone().addScaledVector(n, R_PALO + PALMA + AIRE).addScaledVector(f, 0.045);
}
// Copia la matriz de mundo M en un objeto hijo directo de la escena.
function ponerMatriz(o, M) { M.decompose(o.position, o.quaternion, o.scale); }
// Ronda 3: respirar. Solo las piezas del pecho (torso, franjas, chaleco: hijos
// directos de la columna entre y 0.2 y 0.6) crecen un poco hacia adelante y
// hacia arriba; la espalda no se mueve. Los brazos, el cuello y las manos no
// cambian: no rompe ningún agarre. amp 0.015 = el pecho sube y baja 1.5 %.
function respirador(m, amp = 0.015) {
  const piezas = m.userData.spine.children.filter((o) => o.isMesh && o.position.y > 0.2 && o.position.y < 0.6).map((o) => {
    const g = o.geometry; g.computeBoundingBox();
    return [o, o.scale.clone(), o.position.clone(), -g.boundingBox.min.z]; // fondo de la espalda (local)
  });
  return (k) => {
    for (const [o, s0, p0, fondo] of piezas) {
      const sz = s0.z * (1 + amp * k);
      o.scale.set(s0.x * (1 + 0.3 * amp * k), s0.y * (1 + 0.6 * amp * k), sz);
      o.position.set(p0.x, p0.y, p0.z + fondo * (sz - s0.z)); // la espalda queda donde estaba
    }
  };
}
// Ola de respiración 0..1 (periodo en segundos), suave y continua.
const ola = (t, periodo = 3.4, fase = 0) => 0.5 - 0.5 * Math.cos((2 * PI * (t + fase)) / periodo);
// Valor por llaves [[t, v], ...] con curva seno (giros de cabeza suaves).
function kv(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, E.inOutSine(clamp((t - t0) / (t1 - t0)))); }
  return ks[ks.length - 1][1];
}

// Textura de tablas de madera.
function tablasTex(c1, c2, rep = [3, 3], n = 8) {
  return canvasTex(512, 512, (g, W, H) => {
    const r = prng(9), h = H / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * h, W, h);
      g.fillStyle = "rgba(60,30,10,0.16)"; g.fillRect(0, i * h, W, 3);
      for (let k = 0; k < 2; k++) g.fillRect(r() * W, i * h, 3, h);
      g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, i * h + 6, W, 4);
    }
  }, { repeat: rep });
}
// Maceta con planta de hojas redondas.
function planta(o = {}) {
  const g = new THREE.Group(), r = prng(o.semilla ?? 3), h = o.alto ?? 0.5, rp = o.r ?? 0.22;
  g.add(at(mesh(G.cyl(rp, rp * 0.78, h, 24), mat(o.maceta ?? "#e9876a", { r: 0.75 })), 0, h / 2, 0));
  g.add(at(mesh(G.cyl(rp * 1.06, rp * 1.06, 0.06, 24), mat(o.borde ?? "#f6e6c6", { r: 0.7 })), 0, h - 0.03, 0));
  const hojas = [mat("#4e9a46", { r: 0.8 }), mat("#66b552", { r: 0.8 }), mat("#3d8a40", { r: 0.8 })];
  const n = o.n ?? 7, tam = o.tam ?? 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + r() * 0.5, rr = (0.1 + r() * 0.2) * tam, y = h + (0.15 + r() * 0.45) * tam;
    const b = at(mesh(G.sph((0.14 + r() * 0.1) * tam, 16), hojas[i % 3]), Math.cos(a) * rr, y, Math.sin(a) * rr);
    b.scale.set(1, 0.75, 1); g.add(b);
  }
  return sombras(g);
}
// Ronda 2: moneda blanca con «$» verde que va pegada en la esquina de arriba a
// la derecha del cartel «Tu oferta» (sin cifra: dice «precio» sin hablar de costos).
// Se cuelga de la tabla del cartel y la sigue en todo.
function monedaPrecio(cartel, o = {}) {
  const r = o.r ?? 0.12, gr = 0.032;
  const tex = canvasTex(256, 256, (c, W, H) => {
    c.fillStyle = "#fbfaf6"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 2, 0, PI * 2); c.fill();
    c.strokeStyle = "#1f8a4c"; c.lineWidth = 14; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 22, 0, PI * 2); c.stroke();
    c.fillStyle = "#1f8a4c"; c.font = "700 190px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", W / 2, H / 2 + 12);
  });
  const g = new THREE.Group(); g.name = "moneda";
  const canto = mesh(G.cyl(r, r, gr, 40), mat("#1f8a4c", { r: 0.6 })); canto.rotation.x = PI / 2; g.add(canto);
  const cara = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 40), matT(tex, { r: 0.65 })); cara.position.z = gr / 2 + 0.001; g.add(cara);
  const tabla = cartel.userData.tabla, gb = tabla.children[0].geometry;
  gb.computeBoundingBox(); const bw = gb.boundingBox.max.x, bh = gb.boundingBox.max.y, bz = gb.boundingBox.max.z;
  g.position.set(bw - (o.dentro ?? 0.02), bh - (o.dentro ?? 0.02), bz + gr / 2 + 0.004);
  g.rotation.z = -0.12;
  tabla.add(sombras(g));
  return g;
}

// ======================================================================
// Escena 3 · oferta (8.89 a 12.45): la clienta clava «Tu oferta» en la mesa
// ======================================================================
export async function oferta(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#86bdf0", bottom: "#ffe2c4", fog: "#f7d2bb", fogNear: 16, fogFar: 46,
    keyColor: "#ffe2c0", key: 2.7, keyPos: [3.5, 8, 7], rimColor: "#c8dcff", rim: 0.9, rimPos: [-5, 5, -3],
    hemiTop: "#fff1e2", hemiBottom: "#a87c5c", hemi: 0.75, shadowSize: 5, fov: 34,
  });
  sol.target.position.set(0.3, 0.6, -0.3);
  const MESA = 0.72; // cara de arriba de la mesa
  // --- sala: piso, alfombra, pared con ventana ---
  scene.add(at(mesh(new THREE.BoxGeometry(16, 0.1, 14), matT(tablasTex("#d4a271", "#c8955f", [4, 7]), { r: 0.85 })), 0, -0.05, 2));
  const alf = canvasTex(512, 384, (g, W, H) => {
    g.fillStyle = "#e9876a"; roundRect(g, 0, 0, W, H, 40); g.fill();
    g.strokeStyle = "#f6e6c6"; g.lineWidth = 14; roundRect(g, 24, 24, W - 48, H - 48, 28); g.stroke();
    g.fillStyle = "#f6e6c6"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W / 2 + (i - 2) * 80, H / 2, 16, 0, PI * 2); g.fill(); }
  });
  const alfombra = at(mesh(new THREE.PlaneGeometry(4.4, 3.3), new THREE.MeshStandardMaterial({ map: alf, roughness: 0.95, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })), 0.25, 0.004, 0.4);
  alfombra.rotation.x = -PI / 2; alfombra.castShadow = false; scene.add(alfombra);
  const ZP = -2.0, pared = mat("#f7c3b0", { r: 0.9 }), zocalo = mat("#fff1e4", { r: 0.85 }), marco = mat("#fbf6ee", { r: 0.8 });
  const VX0 = 0.55, VX1 = 3.1, VY0 = 1.05, VY1 = 3.35; // hueco de la ventana
  for (const [x0, x1, y0, y1] of [[-7, VX0, 0, 6], [VX1, 8, 0, 6], [VX0, VX1, 0, VY0], [VX0, VX1, VY1, 6]]) {
    scene.add(at(mesh(caja0(x1 - x0, y1 - y0, 0.2), pared), (x0 + x1) / 2, (y0 + y1) / 2, ZP));
  }
  // zócalo alto (blanco) y moldura
  for (const [x0, x1] of [[-7, VX0], [VX1, 8]]) {
    scene.add(at(mesh(caja0(x1 - x0, 0.9, 0.04), zocalo), (x0 + x1) / 2, 0.45, ZP + 0.12));
    scene.add(at(mesh(G.box(x1 - x0, 0.06, 0.08, 0.02), marco), (x0 + x1) / 2, 0.92, ZP + 0.14));
  }
  scene.add(at(mesh(caja0(VX1 - VX0, VY0, 0.04), zocalo), (VX0 + VX1) / 2, VY0 / 2, ZP + 0.12));
  // marco de la ventana, travesaños y repisa
  const mv = new THREE.Group(); scene.add(mv);
  mv.add(at(mesh(G.box(VX1 - VX0 + 0.2, 0.12, 0.3, 0.04), marco), (VX0 + VX1) / 2, VY1 + 0.04, ZP + 0.04));
  mv.add(at(mesh(G.box(VX1 - VX0 + 0.3, 0.1, 0.42, 0.04), marco), (VX0 + VX1) / 2, VY0 - 0.02, ZP + 0.1));
  for (const x of [VX0, VX1]) mv.add(at(mesh(G.box(0.12, VY1 - VY0 + 0.1, 0.3, 0.04), marco), x, (VY0 + VY1) / 2, ZP + 0.04));
  mv.add(at(mesh(G.box(0.06, VY1 - VY0, 0.1, 0.02), marco), (VX0 + VX1) / 2, (VY0 + VY1) / 2, ZP));
  mv.add(at(mesh(G.box(VX1 - VX0, 0.06, 0.1, 0.02), marco), (VX0 + VX1) / 2, VY0 + (VY1 - VY0) * 0.62, ZP));
  sombras(mv);
  // afuera: playa, mar, palmeras y un hotel pastel
  scene.add(at(mesh(new THREE.BoxGeometry(60, 0.1, 6), mat("#f1d9a8", { r: 0.95 })), 0, -0.6, -8));
  scene.add(at(mesh(new THREE.BoxGeometry(160, 0.1, 80), mat("#3fb3cf", { r: 0.5 })), 0, -0.7, -51));
  for (let i = 0; i < 4; i++) scene.add(at(mesh(caja0(80, 0.02, 0.08), mat("#bfe9f2", { r: 0.6 })), 0, -0.64, -12 - i * 3.5));
  for (const [x, z, s] of [[0.9, -4.2, 21], [2.4, -5.2, 22], [3.6, -3.8, 23], [-0.6, -5.5, 24]]) { const p = palmera({ semilla: s, alto: 3.3 }); p.position.set(x, -0.55, z); scene.add(p); }
  const hotel = edificioDeco({ color: "menta", ancho: 3.2, alto: 3.0, letrero: "HOTEL" }); hotel.position.set(4.4, -0.55, -9.5); scene.add(hotel);
  const hotel2 = edificioDeco({ color: "rosa", ancho: 2.6, alto: 2.4 }); hotel2.position.set(1.2, -0.55, -10.5); scene.add(hotel2);
  // repisa con plantas y libros (izquierda) y un cuadro
  const rep = at(new THREE.Group(), -1.55, 2.25, ZP + 0.24); scene.add(rep);
  rep.add(mesh(G.box(1.9, 0.07, 0.32, 0.02), mat("#c98d5a", { r: 0.8 })));
  for (const s of [-1, 1]) rep.add(at(mesh(G.box(0.05, 0.16, 0.24, 0.015), mat("#8a6236", { r: 0.8 })), s * 0.7, -0.11, -0.02));
  const lib = ["#ff7a3d", "#3fae9f", "#f3b27f", "#2e3038", "#e2557a"];
  lib.forEach((c, i) => { const b = at(mesh(G.box(0.08, 0.3 - (i % 2) * 0.05, 0.22, 0.015), mat(c, { r: 0.75 })), -0.82 + i * 0.09, 0.18 - (i % 2) * 0.025, 0); if (i === 4) { b.rotation.z = -0.35; b.position.x += 0.06; b.position.y -= 0.03; } rep.add(b); });
  const p1 = planta({ semilla: 4, alto: 0.2, r: 0.1, n: 5, tam: 0.5 }); p1.position.set(0.15, 0.035, 0); rep.add(p1);
  const p2 = planta({ semilla: 6, alto: 0.24, r: 0.11, n: 6, tam: 0.55, maceta: "#3fae9f" }); p2.position.set(0.62, 0.035, 0); rep.add(p2);
  sombras(rep);
  const cuadroT = canvasTex(256, 320, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#ffb38a"); gr.addColorStop(0.55, "#ffd9a0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ff7a3d"; g.beginPath(); g.arc(W / 2, H * 0.52, 62, PI, 0); g.fill();
    g.fillStyle = "#3fb3cf"; g.fillRect(0, H * 0.52, W, H * 0.48);
    g.fillStyle = "#bfe9f2"; for (let i = 0; i < 4; i++) g.fillRect(30 + i * 20, H * 0.6 + i * 26, W - 60 - i * 40, 6);
  });
  const cuadro = at(new THREE.Group(), -1.3, 3.25, ZP + 0.12); scene.add(cuadro);
  cuadro.add(mesh(G.box(0.62, 0.76, 0.05, 0.02), mat("#fbf6ee", { r: 0.7 })));
  cuadro.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), matT(cuadroT)), 0, 0, 0.028));
  // planta grande en el piso (izquierda) y lámpara de pie (derecha, encendida)
  const pg = planta({ semilla: 8, alto: 0.55, r: 0.28, n: 11, tam: 1.5 }); pg.position.set(-1.95, 0, -1.25); scene.add(pg);
  const lamp = at(new THREE.Group(), 3.05, 0, -1.35); scene.add(lamp);
  lamp.add(at(mesh(G.cyl(0.22, 0.26, 0.05, 24), mat("#2e3038", { r: 0.6 })), 0, 0.025, 0));
  lamp.add(at(mesh(G.cyl(0.025, 0.025, 2.1, 10), mat("#2e3038", { r: 0.5 })), 0, 1.07, 0));
  lamp.add(at(mesh(G.cyl(0.2, 0.32, 0.4, 24, 1), luz("#ffd9a6", 0.55)), 0, 2.2, 0));
  sombras(lamp);
  const pl = new THREE.PointLight("#ffc58a", 1.2, 5, 2); pl.position.set(3.05, 2.0, -1.2); scene.add(pl);
  // --- mesa ---
  const mesa = new THREE.Group(); scene.add(mesa);
  // Ronda 2: la mesa llega más hacia la cámara (el borde de atrás no se mueve):
  // con la cámara más cerca, su tapa llena la parte de abajo en vez del piso.
  const MX = 0.25, MW = 2.7, MD = 1.75, MZ = -0.245 + MD / 2;
  const tapa = at(mesh(G.box(MW, 0.08, MD, 0.03), matT(tablasTex("#e0b07c", "#d9a66f", [1, 1], 6), { r: 0.8 })), MX, MESA - 0.04, MZ); tapa.name = "tapa"; mesa.add(tapa);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesa.add(at(mesh(G.cyl(0.045, 0.035, MESA - 0.08, 12), mat("#b07a48", { r: 0.8 })), MX + sx * (MW / 2 - 0.16), (MESA - 0.08) / 2, MZ + sz * (MD / 2 - 0.12)));
  // taza en la esquina de adelante
  const taza = at(new THREE.Group(), -0.62, MESA, 1.02); mesa.add(taza);
  taza.add(at(mesh(G.cyl(0.075, 0.065, 0.16, 20), mat("#fbf6ee", { r: 0.7 })), 0, 0.08, 0));
  taza.add(at(mesh(G.cyl(0.066, 0.066, 0.005, 20), mat("#6b4524", { r: 0.6 })), 0, 0.157, 0));
  const asa = mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16, PI), mat("#fbf6ee", { r: 0.7 })); asa.rotation.z = -PI / 2; asa.position.set(0.075, 0.08, 0); taza.add(asa);
  const sucu = planta({ semilla: 12, alto: 0.12, r: 0.08, n: 5, tam: 0.35, maceta: "#f3b27f" }); sucu.position.set(-0.12, MESA, 1.22); mesa.add(sucu);
  // Ronda 2: una moto de juguete de Delivery Rush en la parte de adelante de la mesa.
  const motito = moto({ escala: 0.3 }); motito.position.set(0.74, MESA, 1.24); motito.rotation.y = -2.2; mesa.add(motito);
  sombras(mesa);
  // en el piso: dos cajas apiladas (izquierda). (Ronda 2: sin el puf turquesa, que no se entendía.)
  for (const [x, y, z, ry] of [[-0.75, 0, 2.05, 0.3], [-0.72, 0.38, 2.02, -0.1], [-0.15, 0, 2.25, -0.35]]) { const b = caja(); b.position.set(x, y, z); b.rotation.y = ry; scene.add(b); }

  // --- clienta, caja y cartel ---
  const cl = clienta({ camisa: "coral" }); cl.position.set(-0.05, 0, -0.66); scene.add(cl);
  const cj = caja(); cj.position.set(-0.72, MESA, 0.05); cj.rotation.y = 0.12; scene.add(cj);
  // Ronda 2: tabla más ancha (0.82 → 0.96): la letra medía 37 a 41 px; ahora 42 a 46 px.
  const cartel = cartelOferta("Tu oferta", { ancho: 0.96, altoCartel: 0.54, palo: 0.62 });
  scene.add(cartel);
  const palo = cartel.children[1], tabla = cartel.userData.tabla;
  // la tabla, más ancha, va corrida 4 cm hacia afuera en el palo: al clavar no roza la cabeza
  tabla.position.x += 0.04;
  const moneda = monedaPrecio(cartel, { dentro: 0.05 });
  const HUNDE = 0.05; // la punta entra en la madera
  const n = V3(-0.78, 0, -0.62).normalize(), f = V3(-0.62, 0, 0.78).normalize();
  // Mano izquierda (s = -1) apoyada en la tapa de la caja.
  cl.updateMatrixWorld(true); cj.updateMatrixWorld(true);
  const topeCaja = cj.localToWorld(V3(0.02, cj.userData.medidas.h + 0.008, -0.03));
  const fCaja = V3(0.25, -0.42, 1).normalize(); // dedos un poco hacia abajo: el antebrazo queda alto, sobre la caja
  const resolver = (cuerpo, Gp, sube = 0) => {
    const p = { ...cuerpo };
    palmaSobre(cl, -1, topeCaja.clone().add(V3(0, sube + 0.012, 0.045)), fCaja, p);
    agarrePalo(cl, 1, Gp, n, f, p);
    return p;
  };
  const CU = { bend: 0.04, nod: 0.04, hipL: 0, hipR: 0 };
  // Postura del clavado: decide dónde queda el cartel (desde la mano real).
  const PP = resolver({ ...CU, bend: 0.22, side: -0.02 }, V3(0.98, MESA - HUNDE + 0.3, -0.08));
  cl.pose(PP); cl.updateMatrixWorld(true);
  const eje = ejeDesdeMano(cl, 1);
  const PLANT = V3(eje.x, MESA - HUNDE, eje.z);
  cartel.position.copy(PLANT); cartel.rotation.set(0, -0.12, 0); cartel.updateMatrixWorld(true);
  cl.userData.dedos[1](1); cerrarSobre(cl, 1, palo);
  const GRIP = leerDedos(cl, 1);
  cerrarSobrePlano(cl, -1, cj.children[0], 1);
  const APOYO = leerDedos(cl, -1);
  const OFF = new THREE.Matrix4().copy(cl.userData.arms[1].hand.matrixWorld).invert().multiply(cartel.matrixWorld);
  const OFFq = new THREE.Quaternion(), OFFp = V3(), OFFs = V3(); OFF.decompose(OFFp, OFFq, OFFs);
  const ejePP = ejesMano(cl, 1);
  // Las otras posturas: con el cartel al costado y en alto (anticipación);
  // la mano mira casi igual que al clavar (lo que falta lo pone la muñeca).
  const resolver2 = (cuerpo, Gp, sube = 0) => {
    const p = { ...cuerpo };
    palmaSobre(cl, -1, topeCaja.clone().add(V3(0, sube, 0)), fCaja, p);
    const obj = Gp.clone().addScaledVector(ejePP.n, -(R_PALO + PALMA + AIRE)).addScaledVector(ejePP.f, -0.045);
    alcanzar(cl, 1, obj, ejePP.n, p, { wN: 5, dedosDir: ejePP.f, wD: 5 });
    return p;
  };
  const PH = resolver2(CU, V3(1.02, 1.0, -0.44));
  const PHup = resolver2(CU, V3(1.02, 1.0, -0.44), 0.05);
  const PR = resolver2({ ...CU, bend: -0.04, side: 0.02 }, V3(0.95, 1.38, -0.26));
  // Después del golpe no lo suelta: se endereza un poco con la mano en el palo
  // (la mano queda donde está; la muñeca mantiene el agarre).
  cl.pose(PP); cl.updateMatrixWorld(true);
  const manoPP = ejesMano(cl, 1);
  const PE = { ...CU, bend: 0.19, side: -0.05 };
  palmaSobre(cl, -1, topeCaja.clone().add(V3(0, 0.006, 0.02)), fCaja, PE);
  alcanzar(cl, 1, manoPP.p, manoPP.n, PE, { wN: 3, dedosDir: manoPP.f, wD: 3 });
  // Dedos de la mano de la caja: cerrados sobre la tapa en cada postura.
  const apoyo = (q) => { cl.pose(q); cl.updateMatrixWorld(true); cerrarSobrePlano(cl, -1, cj.children[0], 1); return leerDedos(cl, -1); };
  const AP = { PH: apoyo(PH), PHup: apoyo(PHup), PR: apoyo(PR), PP: apoyo(PP), PE: apoyo(PE) };
  // Polvo de astillas donde entra la punta.
  const polvo = dustPuff(5, "#e7c49a", 31); polvo.position.copy(PLANT).add(V3(0, HUNDE + 0.01, 0)); polvo.scale.setScalar(0.35); scene.add(polvo);

  const T_IMP = 11.42;
  const respCl = respirador(cl);
  const MT = new THREE.Matrix4(), qEl = new THREE.Quaternion(), qC = new THREE.Quaternion(), qH = new THREE.Quaternion(), eC = new THREE.Euler();
  const mano = cl.userData.arms[1].hand;
  let muneca = 0;
  const update = (t) => {
    // Postura del cuerpo y de los brazos.
    const p = poseKeys(t, [
      [9.42, PH], [9.56, PHup, E.out], [9.72, PH, E.inOut],
      [10.92, PH], [11.24, PR, E.out], [T_IMP, PP, E.in], [11.7, PP], [12.2, PE, E.inOut],
    ]);
    const dL = poseKeys(t, [
      [9.42, AP.PH], [9.56, AP.PHup, E.out], [9.72, AP.PH, E.inOut],
      [10.92, AP.PH], [11.24, AP.PR, E.out], [T_IMP, AP.PP, E.in], [11.7, AP.PP], [12.2, AP.PE, E.inOut],
    ].map(([tt, d, ez]) => [tt, Object.fromEntries(d.flat().map((v, i) => [i, v])), ez]));
    // Mirada: a la cámara; al cartel mientras lo clava; sonrisa al final.
    p.look = lerp(-0.05, 0.3, seg(t, 10.85, 11.15)) * (1 - seg(t, 11.65, 12.05)) - 0.08 * seg(t, 11.65, 12.05);
    p.nod = (p.nod ?? 0) + 0.1 * seg(t, 10.9, 11.2) * (1 - seg(t, 11.7, 12.1));
    p.smile = 1 + 0.3 * seg(t, 11.6, 11.95, E.outBack);
    // Clavado: el brazo vuelve a resolverse en cada cuadro para que la mano no se mueva del palo.
    mano.quaternion.identity(); // la muñeca se pone después; el brazo no depende del cuadro anterior
    if (t > 11.7) alcanzar(cl, 1, manoPP.p, manoPP.n, p, { wN: 3, dedosDir: manoPP.f, wD: 3, inicios: [[p.shRx, p.shRy, p.shRz, p.elR]] });
    p.blink = blinkAt(t, 3);
    p.cock = 0.03 * Math.sin(t * 2.2) * (1 - seg(t, 10.8, 11.0));
    // Ronda 3: nunca quieta. La cabeza se mece apenas (periodos de 2.6 a 4 s) y
    // el pecho respira; las manos siguen en el palo y en la caja.
    p.look += 0.035 * Math.sin((2 * PI * t) / 3.9 + 0.6);
    p.nod += 0.022 * Math.sin((2 * PI * t) / 2.7 + 1.9);
    cl.pose(p);
    respCl(ola(t, 3.2, 0.4));
    // Dedos de la mano del cartel: agarran hasta soltar en 11.66.
    ponerDedos(cl, 1, GRIP);
    const dLa = [0, 1, 2, 3].map((i) => [dL[i * 3], dL[i * 3 + 1], dL[i * 3 + 2]]);
    ponerDedos(cl, -1, dLa);
    // Orientación del cartel: derecho, con un vaivén al levantarlo.
    const ax = -0.1 * seg(t, 10.92, 11.24, E.out) * (1 - seg(t, 11.24, T_IMP, E.in)) + 0.015 * Math.sin(t * 2.1) * (1 - seg(t, 10.8, 11.0));
    const az = 0.12 * seg(t, 10.92, 11.24, E.out) * (1 - seg(t, 11.24, T_IMP, E.in)) + 0.02 * Math.sin(t * 1.7 + 1) * (1 - seg(t, 10.8, 11.0));
    qC.setFromEuler(eC.set(ax, -0.12, az, "YXZ"));
    // Muñeca: la mano gira lo justo para que el agarre no cambie.
    cl.updateMatrixWorld(true);
    mano.parent.getWorldQuaternion(qEl);
    qH.copy(qC).multiply(OFFq.clone().invert());
    const qLoc = qEl.clone().invert().multiply(qH);
    mano.quaternion.copy(qLoc);
    muneca = 2 * Math.acos(Math.min(1, Math.abs(qLoc.w)));
    cl.updateMatrixWorld(true);
    // Cartel: en la mano hasta el golpe; después clavado, con rebote (la mano sigue en el palo).
    if (t < T_IMP) {
      MT.multiplyMatrices(mano.matrixWorld, OFF);
      ponerMatriz(cartel, MT); cartel.scale.set(1, 1, 1);
      tabla.rotation.set(0, 0, 0);
    } else {
      const u = t - T_IMP;
      cartel.position.copy(PLANT); cartel.rotation.set(0, -0.12, 0);
      // aplasta un poco y rebota (resorte que se apaga)
      const sq = 0.07 * Math.exp(-u * 9) * Math.cos(u * 34);
      cartel.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      tabla.rotation.set(0.05 * Math.exp(-u * 6) * Math.sin(u * 24), 0, 0.06 * Math.exp(-u * 5) * Math.sin(u * 19));
    }
    polvo.update(seg(t, T_IMP, T_IMP + 0.55, E.lin));
    // Cámara: alta (mesa de diorama) y acercamiento lento.
    const k = seg(t, 8.6, 12.7, E.inOut);
    // Ronda 1: más baja y más cerca (la mitad de abajo era solo alfombra); abajo, utilería en primer plano.
    // Ronda 2: más cerca de la clienta (antes la mitad de abajo era piso, cajas y el puf);
    // la mesa más honda llena la parte de abajo con la taza, la planta y la moto de juguete.
    camera.position.set(lerp(-0.25, -0.15, k), lerp(4.0, 3.85, k), lerp(7.4, 7.05, k));
    camera.lookAt(0.52, lerp(0.95, 1.0, k), -0.3);
    if (globalThis.__dbgD && globalThis.__dbgD.oferta) globalThis.__dbgD.oferta.muneca = muneca;
  };
  update(8.9);
  if (globalThis.__dbgD) globalThis.__dbgD.oferta = { THREE, scene, camera, cl, cj, cartel, palo, tabla, mesa, tapa, moneda, motito };
  return { scene, camera, update, bloom: 0.4, envI: 0.6 };
}

// Agarre rígido: el objeto obj (hijo de la escena) sigue a la mano s de m con
// la relación que tiene ahora (postura de referencia ya puesta). La muñeca gira
// lo que haga falta para que el objeto mire como se pida.
function rigido(m, s, obj) {
  m.updateMatrixWorld(true); obj.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand;
  const OFF = new THREE.Matrix4().copy(hand.matrixWorld).invert().multiply(obj.matrixWorld);
  const q = new THREE.Quaternion(); OFF.decompose(V3(), q, V3());
  return { m, s, hand, OFF, OFFqi: q.clone().invert() };
}
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mm = new THREE.Matrix4(), Q0 = new THREE.Quaternion();
// suelta 0: agarra (el objeto sigue a la mano); 0..1: la muñeca vuelve a su sitio.
function seguir(R, obj, qObj, suelta = 0) {
  R.m.updateMatrixWorld(true);
  R.hand.parent.getWorldQuaternion(_qa);
  const loc = _qa.invert().multiply(_qb.copy(qObj).multiply(R.OFFqi));
  loc.slerp(Q0, suelta);
  R.hand.quaternion.copy(loc); R.m.updateMatrixWorld(true);
  if (suelta === 0 && obj) ponerMatriz(obj, _mm.multiplyMatrices(R.hand.matrixWorld, R.OFF));
  return 2 * Math.acos(Math.min(1, Math.abs(loc.w)));
}
// Postura con la mano s en handPos y mirando como pide qObj (por R); la muñeca corrige el resto.
function resolverRigido(R, cuerpo, handPos, qObj, extra) {
  const p = { ...cuerpo };
  if (extra) extra(p);
  const qH = qObj.clone().multiply(R.OFFqi);
  alcanzar(R.m, R.s, handPos, V3(-R.s, 0, 0).applyQuaternion(qH), p, { wN: 5, dedosDir: V3(0, -1, 0).applyQuaternion(qH), wD: 5 });
  return p;
}
// Muñeca: la mano s mira exactamente con la palma hacia P y los dedos hacia F (mundo).
function orientarMano(m, s, P, F) {
  const X = P.clone().normalize().multiplyScalar(-s), Y = F.clone().normalize().negate();
  Y.addScaledVector(X, -Y.dot(X)).normalize();
  const Z = X.clone().cross(Y);
  const Qd = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  m.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand; hand.parent.getWorldQuaternion(_qa);
  hand.quaternion.copy(_qa.invert().multiply(Qd)); m.updateMatrixWorld(true);
}
// Escala un objeto (hijo de la escena) alrededor de un punto suyo (local): crece desde la mano.
function crecerDesde(o, local, k) {
  o.scale.setScalar(1); o.updateMatrixWorld(true);
  const gp = o.localToWorld(local.clone());
  o.scale.setScalar(Math.max(0.001, k));
  o.position.sub(gp).multiplyScalar(Math.max(0.001, k)).add(gp);
}
// Mano s de m por una ruta en el mundo ([[t, Vector3, curva?], ...]); el brazo
// se resuelve en cada cuadro desde la postura mezclada (sin saltos entre soluciones).
function ikRuta(m, s, p, t, ruta, o = {}) {
  if (t <= ruta[0][0] || t >= ruta[ruta.length - 1][0]) return false;
  let pos = null;
  for (let i = 1; i < ruta.length; i++) if (t <= ruta[i][0]) { const [t0, a] = ruta[i - 1], [t1, b, ez] = ruta[i]; pos = a.clone().lerp(b, (ez || E.inOut)(clamp((t - t0) / (t1 - t0)))); break; }
  const n = s < 0 ? "L" : "R";
  // o.q: cómo debe mirar la mano (mundo); así la muñeca casi no gira y el antebrazo no cruza lo que lleva
  const qq = o.q, nn = qq ? V3(-s, 0, 0).applyQuaternion(qq) : null;
  alcanzar(m, s, pos, nn, p, { inicios: [[p["sh" + n + "x"] ?? 0, p["sh" + n + "y"] ?? 0, p["sh" + n + "z"] ?? 0.12, p["el" + n] ?? -0.15]], ...(qq ? { wN: o.w ?? 2, dedosDir: V3(0, -1, 0).applyQuaternion(qq), wD: o.w ?? 2 } : {}) });
  return true;
}
const qEuler = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));

// Mapa de Miami para la mesa: tierra, calles, parques, la bahía, Miami Beach y
// el mar. x de -1.5 a 1.5, z de -1 (arriba) a Z1 (abajo). (Ronda 2: el mapa
// llega más hacia la cámara, Z1 = 1.9, para llenar la parte de abajo del plano cenital.)
const COSTA = (z) => 1.18 + 0.05 * Math.sin(z * 3.1 + 0.6);
const MIAMI = [-1.0, -0.84, 0, 240]; // x, z (en el mapa), -, tamaño de letra en el lienzo de 2048
function mapaTex(Z1 = 1) {
  const W = 2048, H = Math.round((2048 * (Z1 + 1)) / 3);
  return canvasTex(W, H, (g) => {
    const X = (x) => ((x + 1.5) / 3) * W, Z = (z) => ((z + 1) / (Z1 + 1)) * H;
    g.fillStyle = "#f2e6cc"; g.fillRect(0, 0, W, H);
    // parques
    g.fillStyle = "#b9dc9a";
    for (const [x0, z0, x1, z1] of [[-1.25, -0.75, -1.0, -0.5], [-0.5, -0.75, -0.25, -0.5], [-1.25, 0.75, -1.0, 1.0], [0.25, 1.25, 0.5, 1.5], [-1.25, 1.5, -1.0, 1.75], [0.75, 1.0, 1.0, 1.25]]) g.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    // calles
    g.fillStyle = "#ffffff";
    for (let x = -1.25; x < 1.2; x += 0.25) g.fillRect(X(x) - 7, 0, 14, H);
    for (let z = -0.75; z < Z1; z += 0.25) g.fillRect(0, Z(z) - 7, W, 14);
    g.fillStyle = "#fbe2b4"; g.fillRect(X(-1.0) - 12, 0, 24, H); g.fillRect(0, Z(0.25) - 12, W, 24); g.fillRect(0, Z(1.25) - 12, W, 24);
    // bahía y mar
    g.fillStyle = "#6cc6dc"; g.beginPath(); g.moveTo(W, 0);
    for (let i = 0; i <= 80; i++) { const z = -1 + ((Z1 + 1) * i) / 80; g.lineTo(X(COSTA(z)), Z(z)); }
    g.lineTo(W, H); g.closePath(); g.fill();
    g.fillStyle = "#f2e6cc"; g.beginPath(); // Miami Beach
    for (let i = 0; i <= 60; i++) { const z = -1 + ((Z1 + 1) * i) / 60; g.lineTo(X(1.33 + 0.02 * Math.sin(z * 4)), Z(z)); }
    for (let i = 60; i >= 0; i--) { const z = -1 + ((Z1 + 1) * i) / 60; g.lineTo(X(1.42 + 0.02 * Math.sin(z * 4)), Z(z)); }
    g.closePath(); g.fill();
    g.fillStyle = "#4fb2cf"; g.fillRect(X(1.45), 0, W - X(1.45), H);
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 6;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(X(1.22), Z(-0.8 + i * 0.32)); g.lineTo(X(1.3), Z(-0.8 + i * 0.32)); g.stroke(); }
    // nombre: MIAMI grande (ronda 2: medía ~30 px en el video; ahora pasa de 40 px).
    // «MIAMI BEACH» se quitó: no cabía a 40 px.
    g.fillStyle = "rgba(228,87,31,0.8)"; g.font = `700 ${MIAMI[3]}px Poppins`; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText("MIAMI", X(MIAMI[0]), Z(MIAMI[1]));
    // borde del mapa
    g.strokeStyle = "#e7d2a8"; g.lineWidth = 24; g.strokeRect(0, 0, W, H);
  });
}
// Autito de juguete chico (frente +z).
function autito(color) {
  const g = new THREE.Group();
  g.add(at(mesh(G.box(0.07, 0.035, 0.13, 0.015), mat(color, { r: 0.6 })), 0, 0.034, 0));
  g.add(at(mesh(G.box(0.058, 0.03, 0.065, 0.012), mat(color, { r: 0.6 })), 0, 0.062, -0.01));
  g.add(at(mesh(G.box(0.06, 0.018, 0.05, 0.006), mat("#4a6578", { r: 0.4 })), 0, 0.064, 0.005));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = mesh(G.cyl(0.018, 0.018, 0.016, 12), mat("#1b1c21", { r: 0.8 })); w.rotation.z = PI / 2; w.position.set(sx * 0.036, 0.018, sz * 0.042); g.add(w); }
  return sombras(g);
}
function cono(alto = 0.13) {
  const g = new THREE.Group();
  g.add(at(mesh(G.box(0.1, 0.014, 0.1, 0.005), mat(DRC.naranja2, { r: 0.6 })), 0, 0.007, 0));
  g.add(at(mesh(new THREE.ConeGeometry(0.038, alto, 20), mat(DRC.naranja, { r: 0.55 })), 0, 0.014 + alto / 2, 0));
  g.add(at(mesh(G.cyl(0.024, 0.029, 0.022, 20), mat("#f5f5f7", { r: 0.6 })), 0, 0.014 + alto * 0.45, 0));
  return sombras(g);
}
// Ficha de la mesa: base redonda (o alargada) con un aro que se enciende.
function ficha(o = {}) {
  const g = new THREE.Group(), r = o.r ?? 0.17;
  const base = o.largo ? mesh(G.box(o.largo, 0.035, 2 * r, r * 0.9), mat("#26272d", { r: 0.6 })) : mesh(G.cyl(r, r, 0.035, 36), mat("#26272d", { r: 0.6 }));
  base.position.y = 0.0175; g.add(base);
  const aroM = new THREE.MeshStandardMaterial({ color: "#5a4a40", emissive: DRC.naranja, emissiveIntensity: 0, roughness: 0.5 });
  const aro = o.largo
    ? mesh(G.box(o.largo + 0.012, 0.012, 2 * r + 0.012, r * 0.9), aroM, false)
    : mesh(new THREE.TorusGeometry(r - 0.004, 0.011, 8, 48), aroM, false);
  if (!o.largo) aro.rotation.x = PI / 2;
  aro.position.y = 0.036; g.add(aro);
  const arriba = new THREE.Group(); arriba.position.y = 0.035; g.add(arriba);
  g.userData = { aroM, arriba };
  return sombras(g);
}
function reloj() {
  const g = new THREE.Group();
  const cara = canvasTex(256, 256, (c, W) => {
    c.fillStyle = "#fbfaf6"; c.beginPath(); c.arc(128, 128, 124, 0, PI * 2); c.fill();
    c.fillStyle = "#2e3038"; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; c.beginPath(); c.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, i % 3 ? 6 : 11, 0, PI * 2); c.fill(); }
  });
  const cu = at(new THREE.Group(), 0, 0.15, 0); g.add(cu);
  const cuerpo = mesh(G.cyl(0.12, 0.12, 0.05, 40), mat(DRC.naranja, { r: 0.55 })); cuerpo.rotation.x = PI / 2; cu.add(cuerpo);
  const fr = new THREE.Mesh(new THREE.CircleGeometry(0.1, 40), matT(cara, { r: 0.7 })); fr.position.z = 0.026; cu.add(fr);
  const manM = mat("#17181c", { r: 0.6 });
  const hh = new THREE.Group(), mm = new THREE.Group(); hh.position.z = mm.position.z = 0.03; cu.add(hh, mm);
  hh.add(at(mesh(caja0(0.014, 0.055, 0.006), manM), 0, 0.026, 0)); mm.add(at(mesh(caja0(0.01, 0.08, 0.006), manM), 0, 0.038, 0));
  cu.add(at(mesh(G.cyl(0.012, 0.012, 0.012, 12), mat(DRC.naranja2)), 0, 0, 0.034)).children.at(-1).rotation.x = PI / 2;
  for (const s of [-1, 1]) { const b = mesh(G.sph(0.032, 14), mat(DRC.naranja2, { r: 0.55 })); b.position.set(s * 0.075, 0.27, 0); g.add(b); }
  for (const s of [-1, 1]) { const pt = mesh(G.box(0.025, 0.05, 0.025, 0.008), mat("#26272d")); pt.position.set(s * 0.07, 0.025, 0); g.add(pt); }
  g.userData = { hh, mm, cu };
  return sombras(g);
}
// Ronda 2: regla gruesa (la de antes era una franja fina que no se leía en el teléfono).
function regla(largo = 1.0, ancho = 0.22, grosor = 0.05) {
  const g = new THREE.Group();
  const tex = canvasTex(1024, Math.round((1024 * ancho) / largo), (c, W, H) => {
    c.fillStyle = "#ffd75e"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#3a2a0c"; for (let i = 0; i <= 20; i++) { const x = 22 + (i * (W - 44)) / 20; c.fillRect(x - 5, 0, 10, i % 5 ? H * 0.32 : H * 0.62); }
    c.fillStyle = "#e4571f"; c.fillRect(0, H - 22, W, 22);
  });
  const cuerpo = mesh(G.box(largo, grosor, ancho, 0.015), mat("#ffd75e", { r: 0.6 })); cuerpo.position.y = grosor / 2; g.add(cuerpo);
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(largo - 0.03, ancho - 0.03), matT(tex, { r: 0.6 })); cara.rotation.x = -PI / 2; cara.position.y = grosor + 0.0012; g.add(cara);
  return sombras(g);
}
function pin() {
  const g = new THREE.Group(), m = mat(DRC.naranja, { r: 0.5 });
  g.add(at(mesh(new THREE.ConeGeometry(0.06, 0.16, 24).rotateX(PI), m), 0, 0.08, 0));
  g.add(at(mesh(G.sph(0.085, 28), m), 0, 0.2, 0));
  g.add(at(mesh(G.sph(0.034, 16), mat("#ffffff", { r: 0.6 })), 0, 0.21, 0.06));
  return sombras(g);
}
// Distintivo verde con palomita blanca (se pega en el cartel).
function distintivo() {
  const tex = canvasTex(256, 256, (c, W, H) => {
    c.fillStyle = "#2fb36b"; roundRect(c, 0, 0, W, H, 70); c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 30; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(66, 134); c.lineTo(110, 178); c.lineTo(192, 84); c.stroke();
  });
  const g = new THREE.Group();
  const caja1 = mesh(G.box(0.32, 0.32, 0.04, 0.07), mat("#2fb36b", { r: 0.6 })); caja1.name = "distintivo"; g.add(caja1);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  f.position.z = 0.0205; g.add(f);
  return sombras(g);
}
// ======================================================================
// Escena 4 · evaluan (12.45 a 21.05): el mapa de mesa y los dos conductores
// ======================================================================
export async function evaluan(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#3a3d46", bottom: "#24252b", fog: "#2b2d34", fogNear: 18, fogFar: 40,
    keyColor: "#ffe0bc", key: 2.9, keyPos: [3, 9, 7], rimColor: "#9fc0ff", rim: 1.0, rimPos: [-5, 6, -5],
    hemiTop: "#f2e6d8", hemiBottom: "#6a5a4c", hemi: 1.05, shadowSize: 6, fov: 38,
  });
  sol.target.position.set(1.0, 0.5, -0.6);
  // --- la base de Delivery Rush: piso, pared, logo, persiana, repisas ---
  const piso0 = canvasTex(512, 512, (g, W, H) => { g.fillStyle = "#8e8a84"; g.fillRect(0, 0, W, H); const r = prng(3); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,30,20"},0.05)`; g.fillRect(r() * W, r() * H, 3 + r() * 8, 3 + r() * 8); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, W, 4); g.fillRect(0, 0, 4, H); }, { repeat: [6, 5] });
  scene.add(at(mesh(new THREE.BoxGeometry(18, 0.1, 15), matT(piso0, { r: 0.9 })), 1, -0.05, 2));
  for (const x of [-2.4, 4.9]) scene.add(at(mesh(caja0(0.09, 0.006, 5), mat(DRC.naranja, { r: 0.7 }), false), x, 0.003, 0.6));
  scene.add(at(mesh(caja0(7.2, 0.006, 0.09), mat("#f2c14e", { r: 0.7 }), false), 1.25, 0.003, -1.95));
  const ZP = -3.0;
  scene.add(at(mesh(caja0(18, 6, 0.2), mat("#33353d", { r: 0.85 })), 1, 3, ZP));
  scene.add(at(mesh(caja0(18, 1.1, 0.06), mat("#26272d", { r: 0.85 })), 1, 0.55, ZP + 0.13));
  scene.add(at(mesh(caja0(18, 0.14, 0.07), mat(DRC.naranja, { r: 0.6 })), 1, 1.18, ZP + 0.14));
  // Ronda 3: en la placa iba el logo de Delivery Rush y salía cortado en los dos
  // planos (arriba en el cenital, a la izquierda en el abierto): «RUSH»,
  // «ELIVERY RUSH», la moto sola. Ningún encuadre de esta escena lo deja entero,
  // así que la placa lleva ahora un afiche de Miami sin letras (atardecer, mar y
  // palmeras): cortado por el borde se lee como lo que es, un cuadro de fondo.
  const afiche = canvasTex(760, 360, (g, W, H) => {
    const cielo = g.createLinearGradient(0, 0, 0, H * 0.62);
    cielo.addColorStop(0, "#3b2a4a"); cielo.addColorStop(0.55, "#e4571f"); cielo.addColorStop(1, "#ffb36b");
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffd59a"; g.beginPath(); g.arc(W * 0.72, H * 0.62, 74, PI, 0); g.fill();
    g.fillStyle = "#1f6f8b"; g.fillRect(0, H * 0.62, W, H * 0.38);
    g.fillStyle = "rgba(255,213,154,0.75)"; for (let i = 0; i < 5; i++) g.fillRect(W * 0.72 - 90 + i * 14, H * 0.66 + i * 18, 180 - i * 28, 5);
    g.fillStyle = "#f1c98e"; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.8); g.quadraticCurveTo(W * 0.3, H * 0.74, W * 0.5, H); g.closePath(); g.fill();
    // palmeras en sombra
    g.strokeStyle = "#17181c"; g.fillStyle = "#17181c"; g.lineCap = "round";
    for (const [x, h, inc] of [[W * 0.42, 210, 26], [W * 0.92, 250, -30], [W * 0.15, 190, 18]]) {
      g.lineWidth = 9; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + inc * 0.4, H - h * 0.5, x + inc, H - h); g.stroke();
      for (let k = 0; k < 6; k++) { const a = -PI / 2 + (k - 2.5) * 0.55, L = 62; g.lineWidth = 7; g.beginPath(); g.moveTo(x + inc, H - h); g.quadraticCurveTo(x + inc + Math.cos(a) * L * 0.6, H - h + Math.sin(a) * L * 0.6 - 14, x + inc + Math.cos(a) * L, H - h + Math.sin(a) * L + 22); g.stroke(); }
    }
  });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.28), new THREE.MeshStandardMaterial({ map: afiche, roughness: 0.75, emissive: "#ffffff", emissiveMap: afiche, emissiveIntensity: 0.12 }));
  const placa = at(new THREE.Group(), -0.2, 3.0, ZP + 0.12); scene.add(placa);
  placa.add(mesh(G.box(2.9, 1.45, 0.06, 0.06), mat("#0f0f11", { r: 0.7 })));
  logo.position.z = 0.035; placa.add(logo);
  // persiana del garaje (derecha) con franjas
  const per = at(new THREE.Group(), 3.7, 0, ZP + 0.12); scene.add(per);
  per.add(at(mesh(G.box(2.9, 0.16, 0.2, 0.04), mat("#26272d")), 0, 3.0, 0.02));
  for (let i = 0; i < 14; i++) per.add(at(mesh(G.box(2.7, 0.19, 0.05, 0.03), mat(i % 2 ? "#5a5d66" : "#646771", { r: 0.75 })), 0, 0.12 + i * 0.205, 0));
  for (const s of [-1, 1]) per.add(at(mesh(G.box(0.12, 3.0, 0.14, 0.03), mat("#26272d")), s * 1.4, 1.5, 0.02));
  per.add(at(mesh(G.box(2.7, 0.1, 0.06, 0.02), mat(DRC.naranja, { r: 0.6 })), 0, 0.35, 0.04));
  sombras(per);
  // repisa con cascos y cajas (izquierda)
  const rp = at(new THREE.Group(), -2.75, 0, ZP + 0.45); scene.add(rp);
  for (const y of [0.9, 1.75]) rp.add(at(mesh(G.box(1.9, 0.06, 0.6, 0.02), mat("#4a4d55", { r: 0.7 })), 0, y, 0));
  for (const s of [-1, 1]) rp.add(at(mesh(G.box(0.06, 2.1, 0.06, 0.015), mat("#26272d")), s * 0.92, 1.05, 0.26));
  for (const [x, y, ry] of [[-0.45, 0.93, 0.4], [0.45, 0.93, -0.3]]) { const c = casco({ abierto: 0.3 }); c.scale.setScalar(0.55); c.position.set(x, y + 0.3, 0); c.rotation.y = ry; rp.add(c); }
  for (const [x, y, s2] of [[-0.5, 1.78, 0.9], [0.05, 1.78, 0.8], [0.55, 1.78, 0.9], [0.3, 2.08, 0.7]]) { const b = caja(); b.scale.setScalar(s2); b.position.set(x, y, 0); rp.add(b); }
  sombras(rp);
  // moto estacionada al fondo a la izquierda
  const mp = moto(); mp.position.set(-1.6, 0, -2.25); mp.rotation.y = 1.25; scene.add(mp);
  // cajas apiladas y un cono (derecha, adelante)
  for (const [x, y, z, ry] of [[4.4, 0, -0.4, 0.2], [4.45, 0.38, -0.42, -0.1], [3.9, 0, 0.1, 0.5]]) { const b = caja(); b.position.set(x, y, z); b.rotation.y = ry; scene.add(b); }
  for (const [x, z, sc] of [[-1.9, 0.9, 1.8], [1.95, 2.55, 1.7], [3.55, 1.9, 1.5]]) { const cn = cono(0.5); cn.scale.setScalar(sc); cn.position.set(x, 0, z); scene.add(cn); }
  // pila de llantas y tarima con cajas (adelante, llenan el piso)
  const llantas = at(new THREE.Group(), 3.45, 0, 0.75); scene.add(llantas);
  for (let i = 0; i < 3; i++) { const ll = mesh(new THREE.TorusGeometry(0.3, 0.13, 14, 32), mat("#1b1c21", { r: 0.85 })); ll.rotation.x = PI / 2; ll.position.y = 0.13 + i * 0.25; llantas.add(ll); const rin = mesh(G.cyl(0.19, 0.19, 0.12, 24), mat("#4a4d55", { r: 0.5, m: 0.3 })); rin.position.y = 0.13 + i * 0.25; llantas.add(rin); }
  sombras(llantas);
  const tarima = at(new THREE.Group(), 2.45, 0, 1.5); tarima.rotation.y = 0.12; scene.add(tarima);
  tarima.add(at(mesh(G.box(1.2, 0.14, 0.9, 0.02), mat("#b07a48", { r: 0.85 })), 0, 0.07, 0));
  for (const [x, y, z, ry] of [[-0.3, 0.14, -0.15, 0.1], [0.28, 0.14, -0.12, -0.15], [0.0, 0.14, 0.24, 0.3], [-0.05, 0.52, -0.1, -0.2]]) { const b = caja(); b.position.set(x, y, z); b.rotation.y = ry; tarima.add(b); }
  sombras(tarima);
  const flecha = canvasTex(256, 256, (g) => { g.fillStyle = DRC.naranja; g.beginPath(); g.moveTo(40, 100); g.lineTo(150, 100); g.lineTo(150, 50); g.lineTo(230, 128); g.lineTo(150, 206); g.lineTo(150, 156); g.lineTo(40, 156); g.closePath(); g.fill(); });
  // carretilla con cajas y un casco en el piso (abajo del mapa)
  const carro = at(new THREE.Group(), -0.55, 0, 3.15); carro.rotation.y = 0.35; scene.add(carro);
  carro.add(at(mesh(G.box(0.8, 0.06, 0.6, 0.02), mat("#4a4d55", { r: 0.6 })), 0, 0.22, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = mesh(G.cyl(0.09, 0.09, 0.06, 16), mat("#1b1c21", { r: 0.8 })); w.rotation.z = PI / 2; w.position.set(sx * 0.32, 0.09, sz * 0.22); carro.add(w); }
  carro.add(at(mesh(G.cyl(0.02, 0.02, 0.9, 8), mat("#26272d")), -0.38, 0.65, 0)).children.at(-1).rotation.z = 0.15;
  carro.add(at(mesh(G.box(0.05, 0.05, 0.5, 0.02), mat(DRC.naranja)), -0.45, 1.1, 0));
  for (const [x, y, ry] of [[-0.08, 0.25, 0.1], [0.2, 0.25, -0.2], [0.05, 0.63, 0.3]]) { const b = caja(); b.position.set(x, y, 0); b.rotation.y = ry; carro.add(b); }
  sombras(carro);
  // (ronda 1: el casco suelto en el piso se leía como una cabeza sin cuerpo; ahora, dos cajas)
  for (const [x, y, z, ry] of [[0.85, 0, 3.3, -0.5], [0.9, 0.38, 3.26, -0.25]]) { const b = caja(); b.position.set(x, y, z); b.rotation.y = ry; scene.add(b); }
  for (const [x, z] of [[0.2, 3.9], [-2.15, 1.5]]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: flecha, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 })); fl.rotation.x = -PI / 2; fl.position.set(x, 0.004, z); scene.add(fl); }
  // lámparas sobre la mesa
  // apliques encendidos en la pared (las lámparas colgantes tapaban el plano cenital)
  for (const x of [-3.9, 1.7]) { const ap = at(new THREE.Group(), x, 2.6, ZP + 0.14); ap.add(mesh(G.box(0.36, 0.2, 0.12, 0.05), mat("#26272d"))); ap.add(at(mesh(G.box(0.3, 0.08, 0.05, 0.03), luz("#fff1d6", 1.5), false), 0, -0.04, 0.06)); scene.add(sombras(ap)); }
  const pl = new THREE.PointLight("#ffd9a8", 2.6, 8, 2); pl.position.set(-0.2, 4.0, -0.2); scene.add(pl);

  // --- mesa con el mapa ---
  // Ronda 2: el mapa llega hasta Z1 (antes hasta z = 1): el plano cenital
  // se llena hasta abajo con el mapa en vez de piso vacío. El borde de atrás
  // (donde se apoya A) no cambia; las coordenadas del mapa siguen siendo las del mundo.
  const MESA = 0.95, TX = 0, TZ = 0, Z1 = 2.3, ZC = (Z1 - 1) / 2, MDP = Z1 + 1;
  const mesa = new THREE.Group(); scene.add(mesa);
  const tapa = at(mesh(G.box(3.16, 0.1, MDP + 0.16, 0.04), mat("#8a6236", { r: 0.8 })), TX, MESA - 0.05, TZ + ZC); tapa.name = "tapa"; mesa.add(tapa);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesa.add(at(mesh(G.box(0.12, MESA - 0.1, 0.12, 0.03), mat("#26272d", { r: 0.6 })), TX + sx * 1.4, (MESA - 0.1) / 2, TZ + ZC + sz * (MDP / 2 - 0.1)));
  const mapa = new THREE.Mesh(new THREE.PlaneGeometry(3.0, MDP), matT(mapaTex(Z1), { r: 0.85 }));
  mapa.rotation.x = -PI / 2; mapa.position.set(TX, MESA + 0.002, TZ + ZC); mapa.receiveShadow = true; mesa.add(mapa);
  sombras(mesa); mapa.castShadow = false;
  const M = (x, z, y = 0) => V3(TX + x, MESA + 0.002 + y, TZ + z);
  // ruta: de la caja (abajo, cerca de la cámara) al destino (arriba, junto al conductor), por las calles
  const RUTA = [[-0.5, 1.75], [-0.5, 1.25], [0, 1.25], [0, 0.25], [1.0, 0.25], [1.0, -0.5]];
  const camino = new THREE.CurvePath();
  for (let i = 1; i < RUTA.length; i++) camino.add(new THREE.LineCurve3(M(RUTA[i - 1][0], RUTA[i - 1][1], 0.016), M(RUTA[i][0], RUTA[i][1], 0.016)));
  const rutaM = new THREE.MeshStandardMaterial({ color: DRC.naranja, emissive: DRC.naranja, emissiveIntensity: 0.25, roughness: 0.5 });
  const rutaGeo = new THREE.TubeGeometry(camino, 400, 0.024, 8, false);
  const ruta = new THREE.Mesh(rutaGeo, rutaM); ruta.castShadow = false; mesa.add(ruta);
  const RN = rutaGeo.index.count, LRUTA = camino.getLength();
  const esquinas = RUTA.slice(1, -1).map(([x, z]) => { const e = mesh(G.sph(0.024, 12), rutaM, false); e.position.copy(M(x, z, 0.016)); mesa.add(e); return e; });
  const cajita = caja(); cajita.scale.setScalar(0.5); cajita.position.copy(M(-0.5, 1.93)); cajita.rotation.y = 0.15; mesa.add(cajita);
  const destino = pin(); destino.scale.setScalar(1.3); destino.position.copy(M(1.0, -0.5)); mesa.add(destino);
  // Distancia: hitos (discos blancos con borde naranja) cada 0.5 a lo largo de la
  // ruta, que saltan uno tras otro desde la caja hasta el destino en «distancia».
  const hitos = [];
  for (let d = 0.5; d < LRUTA - 0.2; d += 0.5) {
    const h = new THREE.Group(), P = camino.getPointAt(d / LRUTA);
    h.add(at(mesh(G.cyl(0.06, 0.06, 0.03, 28), mat(DRC.naranja, { r: 0.55 })), 0, 0.015, 0));
    h.add(at(mesh(G.cyl(0.04, 0.04, 0.012, 28), mat("#fbfaf6", { r: 0.6 })), 0, 0.034, 0));
    h.position.set(P.x, MESA + 0.002, P.z); h.userData.k = d / LRUTA; mesa.add(sombras(h)); hitos.push(h);
  }
  // fichas: tráfico, tiempo y distancia (ronda 2: el doble de grandes)
  // Ronda 3: el reloj tapaba la última «I» de «MIAMI» y su campana pisaba la mano
  // derecha de A. El reloj (la ficha más alta) baja a la izquierda, debajo del
  // título y lejos de las manos; el tráfico (bajo) pasa a la esquina de la ruta.
  const P_TRAF = [0.45, -0.16], P_TIEM = [-0.58, 0.35], P_DIST = [0.66, 0.53];
  // edificios chicos de colores en las manzanas (lejos de la ruta, las fichas, los hitos y las manos)
  // lugares libres: las fichas, la regla, la caja, el destino, las manos de A y la ruta con sus hitos
  const LIBRE = [[...P_TRAF, 0.45], [...P_TIEM, 0.4], [-0.5, 1.93, 0.25], [1.0, -0.5, 0.2], [0.59, -0.86, 0.3], [1.31, -0.86, 0.3]];
  const dRuta = (x, z) => { let d = 9; for (let i = 1; i < RUTA.length; i++) { const [ax, az] = RUTA[i - 1], [bx, bz] = RUTA[i], vx = bx - ax, vz = bz - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); d = Math.min(d, Math.hypot(x - ax - vx * k, z - az - vz * k)); } return d; };
  const colores = ["#f4b9c4", "#ade6cf", "#f6e6c6", "#a9d8f1", "#f3b27f"];
  const rb = prng(17), edif = [];
  for (let x = -1.375; x < 1.1; x += 0.25) for (let z = -0.625; z < Z1 - 0.1; z += 0.25) {
    if (x > COSTA(z) - 0.15) continue;
    if (LIBRE.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.1)) continue;
    if (Math.abs(x - P_DIST[0]) < 0.7 && Math.abs(z - P_DIST[1]) < 0.3) continue; // la regla
    if (dRuta(x, z) < 0.2) continue;
    if (rb() < 0.35) continue;
    const h = 0.04 + rb() * 0.1, w = 0.1 + rb() * 0.05;
    const e = mesh(G.box(w, h, w, 0.012), mat(colores[Math.floor(rb() * 5)], { r: 0.8 })); e.position.copy(M(x, z, h / 2)); mesa.add(e); edif.push(e);
    if (rb() < 0.25) { const ar = mesh(G.sph(0.045, 12), mat("#5fae4e", { r: 0.8 })); ar.position.copy(M(x + 0.08, z + 0.08, 0.045)); mesa.add(ar); }
  }
  const fTraf = ficha(); fTraf.position.copy(M(...P_TRAF)); mesa.add(fTraf);
  // Ronda 3: la ficha pasa a la esquina de la ruta, delante de la mano derecha de A:
  // los autos y el cono van en la mitad de adelante (lo alto queda hacia la
  // cámara y en pantalla no sube hasta la mano).
  const a1 = autito("#f4b9c4"); a1.position.set(-0.075, 0, 0.035); a1.rotation.y = 1.4; fTraf.userData.arriba.add(a1);
  const a2 = autito("#a9d8f1"); a2.position.set(0.03, 0, -0.005); a2.rotation.y = 1.75; fTraf.userData.arriba.add(a2);
  const cn2 = cono(0.13); cn2.position.set(0.075, 0, 0.09); fTraf.userData.arriba.add(cn2);
  const fTiem = ficha(); fTiem.position.copy(M(...P_TIEM)); mesa.add(fTiem);
  const rel = reloj(); rel.rotation.x = -0.12; fTiem.userData.arriba.add(rel);
  const fDist = ficha({ largo: 0.86, r: 0.13 }); fDist.position.copy(M(...P_DIST)); mesa.add(fDist);
  const reg = regla(0.8, 0.2, 0.05); fDist.userData.arriba.add(reg);
  // Cada ficha entera nace creciendo en su palabra (ronda 1); ronda 2: el doble
  // de grande y con un salto (sube, cae y asienta) en su palabra.
  // Ronda 3: el reloj, 1.75 (antes 2.2): con 2.2 era tan alto que de cualquier lugar
  // de la mesa tapaba «MIAMI» o la mano de A. Su cara sigue midiendo más de 100 px.
  // El tráfico, 2.1 (antes 2.4): entra en la esquina de la ruta con aire bajo la mano de A.
  const FICHAS = [[fTraf, 14.58, [2.1, 2.1, 2.1]], [fTiem, 15.7, [1.75, 1.75, 1.75]], [fDist, 16.5, [1.25, 1.25, 1.25]]];
  for (const [fc] of FICHAS) { fc.userData.y0 = fc.position.y; fc.scale.setScalar(0.001); }
  sombras(mesa); mapa.castShadow = false; ruta.castShadow = false;

  // --- conductores, cartel «Tu oferta» y el de la contraoferta ---
  const A = conductor({ casco: true, visorAbierto: 1 }); A.position.set(0.95, 0, -1.56); scene.add(A);
  const B = conductor({ casco: true, visorAbierto: 1, piel: "#8f5c3c", piel2: "#7d4f33" }); B.position.set(3.12, 0, -1.62); B.rotation.y = -0.1; scene.add(B);
  // Ronda 1: cejas rectas y finas (las inclinadas de toy() con el parpadeo se leían como ceño fruncido).
  for (const e of B.userData.eyes) { e.brow.rotation.z = PI / 2 - 0.05 * e.s; e.brow.scale.x = 0.8; }
  const baseC = at(new THREE.Group(), 2.16, 0, -1.2); scene.add(baseC);
  baseC.add(at(mesh(G.cyl(0.26, 0.3, 0.14, 32), mat("#26272d", { r: 0.6 })), 0, 0.07, 0));
  baseC.add(at(mesh(G.cyl(0.305, 0.305, 0.03, 32), mat(DRC.naranja, { r: 0.55 })), 0, 0.03, 0));
  sombras(baseC);
  // Ronda 2: en el plano de frente la letra medía 30 px («Tu oferta») y 27 px
  // («Contraoferta»). Los dos van ahora en dos líneas, con letra más grande,
  // en tablas apenas más anchas (más anchas chocaban con los brazos de A y B).
  const TUO_W = 1.1, TUO_H = 0.62;
  const tuO = cartelOferta(["Tu", "oferta"], { ancho: TUO_W, altoCartel: TUO_H, size: 240 }); tuO.position.set(2.16, 0.14 - 0.05, -1.2); tuO.rotation.y = 0.04; scene.add(tuO);
  monedaPrecio(tuO, { r: 0.135, dentro: 0.07 }); // ronda 2: el mismo «$» que en la escena de la oferta
  tuO.updateMatrixWorld(true);
  const TUO_P = tuO.position.clone();
  const dis = distintivo(); scene.add(dis);
  // dónde queda pegado: esquina de arriba a la izquierda del cartel
  const DIS_M = new THREE.Matrix4().multiplyMatrices(tuO.userData.tabla.matrixWorld, new THREE.Matrix4().compose(V3(-TUO_W / 2 + 0.07, TUO_H / 2 - 0.04, 0.03 + 0.02 + 0.004), qEuler(0, 0, 0.14), V3(1, 1, 1)));
  const disP = V3(), disQ = new THREE.Quaternion(); DIS_M.decompose(disP, disQ, V3());
  const disX = V3(1, 0, 0).applyQuaternion(disQ), disZ = V3(0, 0, 1).applyQuaternion(disQ);
  ponerMatriz(dis, DIS_M);
  // A: inclinado sobre el mapa con las palmas en la mesa
  const MANO_Z = -0.86; // (ronda 3: más atrás, el antebrazo entraba 5 mm en el borde de la mesa)
  const manoMesa = (s) => M(A.position.x - TX + s * 0.36, MANO_Z - TZ);
  const PA0 = { bend: 0.3, nod: -0.08, hipL: -0.04, hipR: -0.04 };
  for (const s of [-1, 1]) palmaSobre(A, s, manoMesa(s), V3(-s * 0.15, 0, 1).normalize(), PA0, { inicios: [[-1.2, 0, 0.2, -0.4], [-0.9, -s * 0.3, 0.1, -0.7]] });
  A.pose(PA0); A.updateMatrixWorld(true);
  for (const s of [-1, 1]) cerrarSobrePlano(A, s, tapa, 1);
  const MESA_D = [leerDedos(A, -1), leerDedos(A, 1)];
  // manos que se levantan de la mesa antes de enderezarse
  const PA0up = { ...PA0, bend: 0.24 };
  for (const s of [-1, 1]) palmaSobre(A, s, manoMesa(s).add(V3(0, 0.14, 0.02)), V3(-s * 0.15, 0, 1).normalize(), PA0up, { inicios: [[PA0["sh" + (s < 0 ? "L" : "R") + "x"], PA0["sh" + (s < 0 ? "L" : "R") + "y"], PA0["sh" + (s < 0 ? "L" : "R") + "z"], PA0["el" + (s < 0 ? "L" : "R")]]] });
  // A: pega el distintivo (postura de referencia del agarre)
  const BRAZO_L = { shLx: 0.08, shLy: 0, shLz: 0.16, elL: -0.25 };
  const CUA = { bend: 0.03, turn: 0.32, nod: 0.02, ...BRAZO_L };
  const PA2 = { ...CUA };
  alcanzar(A, 1, disP.clone().addScaledVector(disX, -(0.16 + 0.006 + PALMA)), disX, PA2, { wN: 2, dedosDir: disZ, wD: 1.5 });
  A.pose(PA2); orientarMano(A, 1, disX, disZ);
  // el distintivo queda donde está la mano de verdad (sobre el plano del cartel)
  {
    const H = ejesMano(A, 1).p, q = H.clone().addScaledVector(disX, 0.16 + 0.011 + PALMA);
    q.addScaledVector(disZ, -q.clone().sub(disP).dot(disZ));
    disP.copy(q); DIS_M.compose(disP, disQ, V3(1, 1, 1)); ponerMatriz(dis, DIS_M); dis.updateMatrixWorld(true);
  }
  pulgar(A, 1, "plano"); cerrarSobrePlano(A, 1, dis.children[0], 1, { aire: 0.003 }); // ronda 2: 3 mm (antes 8: quedaba 1 cm de aire)
  const DIS_D = leerDedos(A, 1);
  const RA = rigido(A, 1, dis);
  // A suelta la mesa: la izquierda vuelve atrás por encima del borde; la derecha sube junto al cartel
  const PA0b = { ...PA0up, bend: 0.12 };
  for (const k of ["shLx", "shLy", "shLz", "elL"]) PA0b[k] = lerp(PA0up[k], BRAZO_L[k], 0.5);
  palmaSobre(A, 1, V3(A.position.x + 0.42, 1.22, -1.12), V3(-0.1, 0, 1).normalize(), PA0b);
  // Ronda 2: A muestra la palomita en alto, sobre el hombro (17.85 a 18.1), toma
  // impulso hacia arriba y atrás y la estampa en el cartel en «precio» (18.42).
  // (Antes la recogía ya pegada al cartel y no se veía que él la pusiera.)
  const PA1 = resolverRigido(RA, CUA, V3(1.4, 1.68, -1.04), disQ);
  const PA1up = resolverRigido(RA, CUA, V3(1.42, 1.8, -0.98), disQ);
  const PA1b = resolverRigido(RA, CUA, disP.clone().add(V3(0, 0.06, 0.2)).addScaledVector(disX, -0.28), disQ);
  const H2 = ejesMano(A, 1).p;
  const manoAtA = (p, s) => { A.pose(p); A.updateMatrixWorld(true); return A.userData.arms[s].hand.getWorldPosition(V3()); };
  const PA2out = resolverRigido(RA, CUA, H2.clone().addScaledVector(disX, -0.12).addScaledVector(disZ, -0.13).add(V3(0, 0.06, 0)), disQ);
  const PA3 = { ...CUA };
  alcanzar(A, 1, V3(1.26, 0.9, -1.52), null, PA3, { reg: (v) => 0.02 * (v[3] + 0.3) ** 2 });
  const hL0 = manoAtA(PA0, -1), hL3 = manoAtA(PA1, -1);
  const RUTA_L = [[17.18, hL0], [17.38, hL0.clone().add(V3(0, 0.15, 0)), E.out], [17.62, V3(hL0.x - 0.04, 1.14, -1.34)], [17.85, hL3]];
  const hR0 = manoAtA(PA2out, 1), hR3 = manoAtA(PA3, 1);
  // el golpe de la palomita: la mano va en línea recta (no por mezcla de posturas, que la hacía rozar el cartel)
  // (Para alcanzar el cartel por delante, A se inclina un poco hacia él: la palomita
  // sube sobre el borde de arriba, baja 5 cm por delante de la cara del cartel y
  // entra los últimos centímetros en «precio».) Puntos del centro de la palomita
  // en el espacio de la tabla, pasados a la mano.
  const qManoPega = disQ.clone().multiply(RA.OFFqi);
  const H2p = manoAtA(PA2, 1), offH = H2p.clone().sub(disP), tablaTu = tuO.userData.tabla;
  const enTabla = (x, y, z) => tablaTu.localToWorld(V3(x, y, z)).add(offH);
  const RUTA_PEGA = [[18.1, manoAtA(PA1, 1)], [18.24, enTabla(-TUO_W / 2 + 0.16, TUO_H / 2 + 0.28, 0.09), E.inOut], [18.36, enTabla(-TUO_W / 2 + 0.08, TUO_H / 2 - 0.03, 0.085), E.inOut], [18.42, H2p, E.in], [18.76, H2p]];
  const RUTA_R = [[18.95, hR0], [19.15, V3(hR0.x - 0.16, hR0.y - 0.06, -1.42)], [19.35, hR3]];
  const ABIERTA_A = dedosAbiertos(A, 1, 0.1), ABIERTA_L = dedosAbiertos(A, -1, 0.12);
  // B: levanta su cartel con la mano de adentro, por encima del de la clienta
  // Ronda 3: «Contraoferta» en una línea (antes «Contra-» / «oferta», partida).
  // Para que la letra pase de 40 px la tabla es más ancha y más baja, y el palo
  // más largo: el borde de abajo sube y no roza los cascos de A ni de B.
  const contra = cartelOferta("Contraoferta", { ancho: 1.96, altoCartel: 0.46, palo: 1.22, size: 128 }); scene.add(contra);
  const nB = V3(0.96, 0, -0.29).normalize(), fB = V3(0.29, 0, 0.96).normalize();
  // Ronda 2: en el muñeco los dedos nacen en la mitad del grosor de la palma y no
  // alcanzaban a dar la vuelta al palo (el puño quedaba al lado). En esta mano los
  // nudillos se corren hacia la cara de la palma: los dedos rodean el palo y sus
  // puntas lo cruzan por delante, a la vista de la cámara.
  for (const f of dedosDe(B, -1)) f.position.x += 0.05;
  const CUB = { bend: 0.0, nod: -0.02, shRx: 0.06, shRz: 0.16, elR: -0.3, shLx: 0.08, shLz: 0.14, elL: -0.28 };
  const PB2 = { ...CUB, bend: -0.05, nod: -0.1, side: -0.05, cock: -0.06 };
  agarrePalo(B, -1, V3(2.38, 1.72, -1.32), nB, fB, PB2);
  B.pose(PB2); orientarMano(B, -1, nB.clone().negate(), fB);
  const ejeB = ejeDesdeMano(B, -1);
  const GRIPB = 0.3;
  const qCa = qEuler(0, 0.06, 0);
  contra.position.set(ejeB.x, ejeB.y - GRIPB, ejeB.z); contra.quaternion.copy(qCa); contra.updateMatrixWorld(true);
  B.userData.dedos[-1](1); pulgar(B, -1, "plano"); cerrarSobre(B, -1, contra.children[1]);
  const GRIP_B = leerDedos(B, -1), ABIERTA_B = dedosAbiertos(B, -1, 0.35);
  const RB = rigido(B, -1, contra);
  // Crece en dos partes: el palito sale de la mano y el cartel crece hacia arriba desde su punta.
  const cPunta = contra.children[0], cPalo = contra.children[1], cTabla = contra.userData.tabla;
  const Y0 = { punta: cPunta.position.y, palo: cPalo.position.y, tabla: cTabla.position.y }, TOPE = contra.userData.palo;
  const crecerContra = (k1, k2) => {
    k1 = Math.max(0.001, k1); k2 = Math.max(0.001, k2);
    cPalo.scale.y = k1; cPalo.position.y = GRIPB + (Y0.palo - GRIPB) * k1;
    cPunta.scale.setScalar(k1); cPunta.position.y = GRIPB + (Y0.punta - GRIPB) * k1;
    const tope = GRIPB + (TOPE - GRIPB) * k1;
    cTabla.scale.setScalar(k2); cTabla.position.y = tope + (Y0.tabla - TOPE) * k2;
    cTabla.visible = k2 > 0.002;
  };
  const qBaja = qEuler(0, 0.06, 0.32);
  const PB1 = resolverRigido(RB, { ...CUB, bend: 0.04, nod: 0.04 }, V3(2.74, 0.98, -1.46), qBaja);
  const PB0 = { ...CUB };
  const manoAt = (m, s, p) => { m.pose(p); m.updateMatrixWorld(true); return m.userData.arms[s].hand.getWorldPosition(V3()); };
  const manoB1 = manoAt(B, -1, PB1), manoB2 = manoAt(B, -1, PB2);

  // Ronda 1: el giro de la vista de arriba a la de frente dura 1.0 s con curva
  // seno (antes 0.8 s con curva cúbica: el tramo rápido duraba 0.4 s).
  const T_CAM0 = 16.85, T_CAM1 = 17.85;
  const respA = respirador(A), respB = respirador(B);
  const update = (t) => {
    // ruta que se dibuja y fichas que se encienden
    const kr = seg(t, 12.6, 13.6, E.inOut);
    rutaGeo.setDrawRange(0, Math.floor((RN * kr) / 6) * 6);
    esquinas.forEach((e, i) => { e.visible = kr > (i + 1) / (RUTA.length - 1) - 0.01; });
    destino.scale.setScalar(Math.max(0.001, E.outBack(seg(t, 13.45, 13.85, E.lin))));
    rutaM.emissiveIntensity = 0.25 + 1.2 * seg(t, 16.5, 16.8) * (1 - 0.6 * seg(t, 17.3, 17.8));
    for (const [fc, tw, S] of FICHAS) {
      const k = Math.max(0.001, E.outBack(seg(t, tw - 0.12, tw + 0.3, E.lin)));
      if (fc === fTraf) {
        // Ronda 3: la ficha del tráfico queda delante de la mano derecha de A; con
        // el salto (sube 12 cm y se pasa de tamaño) la tapaba en pantalla. Crece sin
        // pasarse a lo ancho y, en vez de saltar, se estira hacia arriba y asienta.
        const kk = Math.max(0.001, E.out(seg(t, tw - 0.12, tw + 0.3, E.lin)));
        const est = 1 + 0.22 * Math.sin(PI * seg(t, tw - 0.04, tw + 0.4, E.lin)) * (1 - 0.5 * seg(t, tw + 0.2, tw + 0.4));
        fc.scale.set(S[0] * kk, S[1] * kk * est, S[2] * kk); fc.visible = kk > 0.002;
        fc.position.y = fc.userData.y0;
      } else if (fc === fTiem) {
        // Ronda 3: el reloj quedó justo debajo de «MIAMI»: si salta, las campanas
        // tapan el título. Crece sin pasarse y suena: se mece de lado a lado y se apaga.
        const kk = Math.max(0.001, E.out(seg(t, tw - 0.12, tw + 0.3, E.lin)));
        fc.scale.set(S[0] * kk, S[1] * kk, S[2] * kk); fc.visible = kk > 0.002;
        fc.position.y = fc.userData.y0;
        const u = t - (tw + 0.05);
        rel.rotation.z = u > 0 ? 0.13 * Math.exp(-u * 2.2) * Math.sin(u * 2 * PI * 2.2) : 0;
      } else {
        fc.scale.set(S[0] * k, S[1] * k, S[2] * k); fc.visible = k > 0.002;
        fc.position.y = fc.userData.y0 + 0.12 * Math.sin(PI * seg(t, tw - 0.04, tw + 0.32, E.lin)) ** 1.5; // salta en su palabra
      }

      fc.userData.aroM.emissiveIntensity = 2.2 * seg(t, tw - 0.08, tw + 0.15) * (1 - 0.45 * seg(t, tw + 0.5, tw + 1.0));
    }
    // cartel «Tu oferta» y su base: crecen desde el piso durante el giro de cámara
    // Ronda 3: crecían con outBack (de casi nada a su tamaño en 0.13 s, en pleno giro
    // de cámara). Ahora crecen parejo, con curva seno: la base en 0.45 s y el cartel en 0.5 s.
    const kb = Math.max(0.001, E.inOutSine(seg(t, 17.1, 17.55, E.lin))), kt = Math.max(0.001, E.inOutSine(seg(t, 17.2, 17.7, E.lin)));
    baseC.scale.setScalar(kb); baseC.visible = kb > 0.002;
    tuO.scale.setScalar(kt); tuO.position.set(TUO_P.x, TUO_P.y * kt, TUO_P.z); tuO.visible = kt > 0.002;
    rel.userData.mm.rotation.z = -Math.max(0, t - 15.62) * 5.5; rel.userData.hh.rotation.z = -0.8 - Math.max(0, t - 15.62) * 0.46;
    reg.scale.x = Math.max(0.001, seg(t, 16.42, 16.85, E.out));
    // hitos de la distancia: saltan uno tras otro de la caja al destino (16.5 a 17.0)
    for (const h of hitos) { const kh = Math.max(0.001, E.outBack(seg(t, 16.5 + h.userData.k * 0.5, 16.5 + h.userData.k * 0.5 + 0.25, E.lin))); h.scale.setScalar(kh); h.visible = kh > 0.002; }
    // A: mira cada ficha; después se endereza y pega el distintivo
    const pA = poseKeys(t, [[17.18, PA0], [17.38, PA0up, E.out], [17.58, PA0b, E.inOut], [17.85, PA1, E.inOut], [18.1, PA1], [18.22, PA1up, E.inOut], [18.35, PA1b, E.in], [18.42, PA2, E.out], [18.76, PA2], [18.95, PA2out, E.out], [19.35, PA3, E.inOut]]);
    // Ronda 3: mira cada ficha en su palabra con giros de 0.5 s (antes 0.3 s) y,
    // entre una y otra, la cabeza nunca queda quieta (vaivén de 3 a 4 s).
    const miraS = kv(t, [[14.1, -0.15], [14.6, -0.36], [15.3, -0.36], [15.8, -0.62], [16.15, -0.62], [16.65, -0.2], [17.2, -0.2]]);
    pA.look = lerp(miraS, -0.05, seg(t, 17.2, 17.7)) + 0.42 * seg(t, 19.5, 20.0) * (1 - seg(t, 20.55, 21.05)) + 0.035 * Math.sin((2 * PI * t) / 3.6);
    pA.nod = (pA.nod ?? 0) + 0.04 * seg(t, 17.9, 18.3) * (1 - seg(t, 18.7, 19.0)) + 0.02 * Math.sin((2 * PI * t) / 2.9 + 1.1);
    pA.blink = blinkAt(t, 5);
    // ya suelto, después de pegar la palomita: pasa el peso de un pie al otro
    pA.side = (pA.side ?? 0) + 0.028 * Math.sin((2 * PI * (t - 19.35)) / 3.0) * seg(t, 19.35, 19.9);
    // la izquierda sale de la mesa hacia arriba y atrás; la derecha baja por detrás del borde
    // ronda 2: se inclina hacia el cartel para alcanzarlo por delante al pegar la palomita
    pA.bend = (pA.bend ?? 0) + 0.12 * seg(t, 18.12, 18.27) * (1 - seg(t, 18.3, 18.42));
    ikRuta(A, -1, pA, t, RUTA_L);
    ikRuta(A, 1, pA, t, RUTA_R);
    ikRuta(A, 1, pA, t, RUTA_PEGA, { q: qManoPega, w: 4 });
    A.pose(pA);
    respA(ola(t, 3.4, 0.9));
    ponerDedos(A, -1, MESA_D[0], ABIERTA_L, seg(t, 17.38, 17.55));
    // Ronda 1: los dedos se ponen en su lugar antes de que exista el distintivo
    // (al cerrarse con el distintivo ya en la mano, a mitad de camino lo cruzaban
    // 1 cm) y se abren cuando la mano ya se apartó del cartel.
    if (t < 17.5) ponerDedos(A, 1, MESA_D[1], ABIERTA_A, seg(t, 17.38, 17.5));
    else if (t < 18.8) ponerDedos(A, 1, ABIERTA_A, DIS_D, seg(t, 17.5, 17.6));
    else ponerDedos(A, 1, DIS_D, ABIERTA_A, seg(t, 18.8, 18.95));
    // muñeca: de suelta a agarre (17.38 a 17.6); el distintivo crece en la mano
    // (ronda 2: de 17.78 a 18.1, con la mano ya en alto; antes crecía mientras subía el brazo y lo cruzaba)
    if (t < 17.6) { seguir(RA, null, disQ, 1 - seg(t, 17.38, 17.6)); dis.visible = false; }
    else if (t < 18.42) { dis.visible = t > 17.785; seguir(RA, dis, disQ, 0); crecerDesde(dis, V3(-0.16, 0, 0), E.out(seg(t, 17.78, 18.1, E.lin))); }
    else {
      dis.visible = true;
      seguir(RA, null, disQ, seg(t, 18.95, 19.3));
      ponerMatriz(dis, DIS_M); const u = t - 18.42, w = 0.02 * Math.exp(-u * 8) * Math.sin(u * 30); // ronda 2: rebote más chico (con 0.07 crecía hasta los dedos)
      dis.scale.set(1 + w, 1 + w, 1 - w);
    }
    // B: mira el distintivo; en «contraoferta» sube su cartel más alto que el de la clienta
    const pB = poseKeys(t, [[19.3, PB0], [19.56, PB1, E.inOut], [19.98, PB2, E.out]]);
    pB.look = (pB.look ?? 0) - 0.3 * seg(t, 18.1, 18.4) * (1 - seg(t, 19.3, 19.5)) + 0.08 * seg(t, 20.1, 20.4);
    pB.blink = blinkAt(t, 2); // parpadea en 17.78 y no durante la contraoferta
    pB.smile = 1 + 0.4 * seg(t, 19.9, 20.25);
    pB.brow = 0.018 * seg(t, 19.85, 20.15); // cejas arriba: amable y seguro
    pB.smileW = 1 + 0.12 * seg(t, 19.9, 20.25);
    pB.nod = (pB.nod ?? 0) - 0.08 * seg(t, 19.9, 20.25); // la cara un poco arriba: se ve la sonrisa
    // Ronda 3: B nunca queda quieto. Mientras espera, pasa el peso de un pie al
    // otro y la cabeza se mece; con el cartel en alto el vaivén es mínimo.
    const vaivenB = lerp(1, 0.25, seg(t, 19.25, 19.6)) ;
    pB.side = (pB.side ?? 0) + 0.03 * vaivenB * Math.sin((2 * PI * (t - 16.6)) / 3.3);
    pB.look += 0.04 * Math.sin((2 * PI * t) / 4.1 + 2.0) * (1 - 0.6 * seg(t, 18.0, 18.3) * (1 - seg(t, 19.3, 19.6)));
    pB.nod += 0.02 * Math.sin((2 * PI * t) / 3.1 + 0.4);
    if (t > 19.56 && t < 19.98) {
      // la mano sube en línea recta (por detrás del cartel de la clienta), el brazo se resuelve en cada cuadro
      const k = E.out(seg(t, 19.56, 19.98, E.lin)), pos = manoB1.clone().lerp(manoB2, k);
      pos.z -= 0.08 * Math.sin(k * PI);
      alcanzar(B, -1, pos, null, pB, { inicios: [[pB.shLx, pB.shLy, pB.shLz, pB.elL]] });
    }
    B.pose(pB);
    respB(ola(t, 3.0, 1.7));
    ponerDedos(B, -1, ABIERTA_B, GRIP_B, seg(t, 19.42, 19.6));
    const ov = t > 19.98 ? 0.07 * Math.exp(-(t - 19.98) * 6) * Math.sin((t - 19.98) * 20) : 0;
    const qB = qBaja.clone().slerp(qCa, seg(t, 19.56, 19.98, E.out));
    if (ov) qB.multiply(qEuler(0, 0, ov));
    if (t < 19.86) { seguir(RB, null, qB, 1 - seg(t, 19.4, 19.7)); contra.visible = false; }
    else { contra.visible = true; seguir(RB, contra, qB, 0); crecerContra(E.out(seg(t, 19.86, 20.0, E.lin)), E.outBack(seg(t, 19.96, 20.22, E.lin))); }
    // cámara: del mapa a los conductores, sin corte
    const kc = seg(t, T_CAM0, T_CAM1, E.inOutSine);
    const k1 = seg(t, 12.25, T_CAM0, E.lin);
    // Ronda 2: más baja y más atrás (el casco llegaba a y 140 y tapaba la cara):
    // se ve la cara bajo el casco y el mapa, más hondo, llena hasta abajo.
    const P0 = V3(lerp(0.35, 0.39, k1), lerp(5.6, 5.5, k1), lerp(6.6, 6.45, k1)), L0 = V3(lerp(0.35, 0.38, k1), 0.95, 0.05);
    const P1 = V3(2.3, 4.1, 9.25), L1 = V3(2.3, 0.98, -1.1);
    const k2 = seg(t, T_CAM1, 21.3, E.lin);
    P1.z -= 0.35 * k2; P1.x -= 0.05 * k2;
    camera.position.lerpVectors(P0, P1, kc); camera.position.y += Math.sin(kc * PI) * 0.6;
    const L = L0.clone().lerp(L1, kc); camera.lookAt(L.x, L.y, L.z);
  };
  update(12.6);
  if (globalThis.__dbgD) globalThis.__dbgD.evaluan = { THREE, scene, camera, A, B, tuO, contra, dis, mesa, tapa, fTraf, fTiem, fDist, ruta, edif, baseC, hitos, cajita, destino, rel, reg, miami: [MIAMI[0], MIAMI[1], 0, MIAMI[3], Z1] };
  return { scene, camera, update, bloom: 0.7, envI: 0.55 };
}

// Farol de calle encendido.
function farol(alto = 2.6) {
  const g = new THREE.Group(), m = mat("#2e3038", { r: 0.5 });
  g.add(at(mesh(G.cyl(0.1, 0.12, 0.12, 16), m), 0, 0.06, 0));
  g.add(at(mesh(G.cyl(0.04, 0.05, alto, 12), m), 0, alto / 2, 0));
  g.add(at(mesh(G.box(0.36, 0.06, 0.06, 0.02), m), 0.16, alto, 0));
  g.add(at(mesh(G.cyl(0.07, 0.13, 0.12, 16), m), 0.3, alto - 0.04, 0));
  g.add(at(mesh(G.sph(0.08, 16), luz("#fff0cc", 1.8), false), 0.3, alto - 0.11, 0));
  return sombras(g);
}
function banca() {
  const g = new THREE.Group(), madera = mat("#c98d5a", { r: 0.8 }), hierro = mat("#2e3038", { r: 0.5 });
  for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(1.3, 0.05, 0.12, 0.02), madera), 0, 0.42, -0.14 + i * 0.14));
  for (let i = 0; i < 2; i++) g.add(at(mesh(G.box(1.3, 0.1, 0.04, 0.02), madera), 0, 0.62 + i * 0.16, -0.24)).children.at(-1).rotation.x = -0.15;
  for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.05, 0.42, 0.4, 0.015), hierro), s * 0.55, 0.21, -0.02)); g.add(at(mesh(G.box(0.05, 0.46, 0.05, 0.015), hierro), s * 0.55, 0.65, -0.25)); }
  return sombras(g);
}
function maceteroFlores(semilla = 4) {
  const g = new THREE.Group(), r = prng(semilla);
  g.add(at(mesh(G.box(0.9, 0.36, 0.42, 0.06), mat("#f6e6c6", { r: 0.8 })), 0, 0.18, 0));
  const flores = ["#ff6f61", "#ffd23f", "#ffffff", "#ff8fb1", "#ff7a3d"];
  for (let i = 0; i < 9; i++) g.add(at(mesh(G.sph(0.11, 12), mat("#4e9a46", { r: 0.8 })), -0.32 + i * 0.08, 0.4 + r() * 0.06, (r() - 0.5) * 0.16));
  for (let i = 0; i < 10; i++) g.add(at(mesh(G.sph(0.045, 10), mat(flores[i % 5], { r: 0.6 })), -0.34 + r() * 0.68, 0.5 + r() * 0.06, (r() - 0.5) * 0.22));
  return sombras(g);
}

// ======================================================================
// Escena 5 · motivado (21.05 a 26.11): esquina de Miami al atardecer; el
// conductor se baja el visor y la moto sale con estelas naranjas.
// ======================================================================
export async function motivado(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#4f6fae", bottom: "#ffb07a", fog: "#f7ae86", fogNear: 18, fogFar: 70,
    keyColor: "#ffb47a", key: 3.0, keyPos: [8, 3.6, 6], rimColor: "#ff9a6c", rim: 1.5, rimPos: [-5, 4, -9],
    hemiTop: "#9fb0e0", hemiBottom: "#8a5a44", hemi: 0.72, shadowSize: 7, fov: 38,
  });
  sol.target.position.set(0.2, 0, 0);
  // --- la esquina ---
  const via = calle({ largo: 44, ancho: 3.4, acera: 1.7, aceras: "ambas", cebra: 3.55 }); scene.add(via);
  scene.add(at(mesh(new THREE.BoxGeometry(80, 0.1, 60), mat("#e9d6b8", { r: 0.95 })), 0, -0.06, 0));
  const cruce = calle({ largo: 16, ancho: 3.0, acera: 0.01, aceras: "atras" }); cruce.rotation.y = PI / 2; cruce.position.set(5.1, 0.001, -11.6); scene.add(cruce);
  // arena, mar y el sol que se pone (se ven por la calle que cruza)
  scene.add(at(mesh(new THREE.BoxGeometry(80, 0.1, 4), mat("#f1d3a0", { r: 0.95 })), 0, -0.04, -21));
  const marM = mat("#3f8fb8", { r: 0.45 });
  scene.add(at(mesh(new THREE.BoxGeometry(260, 0.1, 120), marM), 0, -0.08, -83));
  for (let i = 0; i < 5; i++) scene.add(at(mesh(caja0(30 - i * 4, 0.02, 0.25 + i * 0.1), mat("#ffc58a", { r: 0.4, emissive: "#ff9a4a", ei: 0.5 })), 6, -0.02, -30 - i * 9));
  const solDisco = at(mesh(G.sph(4.2, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.35, 0.6), fog: false }), false), 6.5, 2.2, -95); scene.add(solDisco);
  // edificios art déco con neón y una segunda fila más atrás
  // (ronda 3: el rosa ya no dice «OCEAN», una palabra en inglés en una pieza en español)
  const ZE = -4.45;
  for (const [x, o] of [[-4.6, { color: "rosa", neon: true, ancho: 3.0, alto: 2.9 }], [-1.45, { color: "menta", ancho: 3.0, alto: 2.6 }], [1.7, { color: "crema", letrero: "HOTEL", neon: true, ancho: 3.1, alto: 3.2 }], [8.6, { color: "celeste", ancho: 3.2, alto: 2.7 }], [-7.8, { color: "celeste", ancho: 3.0, alto: 2.4 }]]) {
    const e = edificioDeco({ ...o, luz: 0.9 }); e.position.set(x, 0.1, ZE); scene.add(e);
  }
  for (const [x, c, h] of [[-3.0, "crema", 4.2], [0.4, "rosa", 4.6], [3.0, "celeste", 4.0], [9.5, "menta", 4.4], [-6.4, "menta", 4.0]]) { const e = edificioDeco({ color: c, ancho: 3.0, alto: h, pisos: 3, luz: 0.9 }); e.position.set(x, 0, -9.2); scene.add(e); }
  for (const [x, z, sd, h] of [[-2.95, -2.55, 31, 3.6], [3.75, -2.6, 32, 3.9], [6.6, -2.55, 33, 3.4], [-6.2, -2.55, 34, 3.5]]) { const p = palmera({ semilla: sd, alto: h }); p.position.set(x, 0.1, z); scene.add(p); }
  for (const x of [-0.1, 6.1]) { const f = farol(); f.position.set(x, 0.1, -2.35); scene.add(f); }
  const plF = new THREE.PointLight("#ffd49a", 1.4, 5, 2); plF.position.set(0.2, 2.4, -2.2); scene.add(plF);
  const estac = auto({ color: "#a9d8f1", acento: "#f5f5f7" }); estac.position.set(-5.3, 0, -0.95); estac.rotation.y = PI / 2; scene.add(estac);
  const ban = banca(); ban.position.set(-2.6, 0.1, 2.95); ban.rotation.y = 0; scene.add(ban);
  const mac = maceteroFlores(6); mac.position.set(2.7, 0.1, 2.9); scene.add(mac);
  const mac2 = maceteroFlores(9); mac2.position.set(-4.6, 0.1, 2.9); scene.add(mac2);
  const pf = palmera({ semilla: 37, alto: 3.4 }); pf.position.set(4.4, 0.1, 2.75); scene.add(pf);
  // adelante: muro bajo art déco y un cantero con arbustos y flores (llena la parte de abajo)
  scene.add(at(mesh(new THREE.BoxGeometry(40, 0.12, 4.0), mat("#8cc76a", { r: 0.9 })), 0, 0.06, 5.6));
  const muro = new THREE.Group(); scene.add(muro);
  muro.add(at(mesh(G.box(40, 0.42, 0.3, 0.06), mat("#f4b9c4", { r: 0.85 })), 0, 0.33, 3.85));
  muro.add(at(mesh(G.box(40, 0.08, 0.38, 0.03), mat("#fbf6ee", { r: 0.8 })), 0, 0.57, 3.85));
  for (let x = -12; x <= 12; x += 1.6) muro.add(at(mesh(G.box(0.3, 0.5, 0.36, 0.05), mat("#3fae9f", { r: 0.8 })), x, 0.37, 3.85));
  sombras(muro);
  // Ronda 1: los arbustos grandes al azar llenaban la parte de abajo como manchas.
  // Ahora un cantero ordenado: bordillo crema, tierra, una fila de bolitas
  // podadas con flores, una fila de flores bajas y dos flamencos rosados.
  const rf = prng(77), floresC = ["#ff6f61", "#ffd23f", "#ffffff", "#ff8fb1", "#ff7a3d"];
  const verdes = [mat("#4e9a46", { r: 0.85 }), mat("#5fae4e", { r: 0.85 }), mat("#3d8a40", { r: 0.85 })];
  const cant = new THREE.Group(); scene.add(cant);
  cant.add(at(mesh(G.box(40, 0.1, 1.3, 0.02), mat("#8a5a3c", { r: 0.95 })), 0, 0.14, 4.75));
  cant.add(at(mesh(G.box(40, 0.22, 0.14, 0.04), mat("#f6e6c6", { r: 0.8 })), 0, 0.17, 5.45));
  for (let x = -10.5, i = 0; x <= 10.5; x += 0.52, i++) {
    const r0 = 0.2 + rf() * 0.03;
    const b = at(mesh(G.sph(r0, 20), verdes[i % 3]), x, 0.19 + r0 * 0.78, 4.42); b.scale.y = 0.85; cant.add(b);
    for (let j = 0; j < 4; j++) { const a = rf() * PI * 2; cant.add(at(mesh(G.sph(0.045, 10), mat(floresC[(i + j) % 5], { r: 0.6 }), false), x + Math.cos(a) * r0 * 0.6, 0.19 + r0 * 1.38, 4.42 + Math.sin(a) * r0 * 0.5)); }
  }
  for (let x = -10.4, i = 0; x <= 10.4; x += 0.3, i++) {
    cant.add(at(mesh(G.sph(0.1, 12), verdes[(i + 1) % 3]), x, 0.24, 5.0 + (i % 2) * 0.12));
    cant.add(at(mesh(G.sph(0.055, 10), mat(floresC[i % 5], { r: 0.6 }), false), x + 0.02, 0.34, 5.0 + (i % 2) * 0.12));
  }
  sombras(cant);
  const flamenco = (ry) => {
    const g = new THREE.Group(), rosa = mat("#ff8fb1", { r: 0.7 }), pata = mat("#e2557a", { r: 0.7 });
    for (const [x, rz] of [[-0.035, 0.04], [0.035, -0.04]]) { const l = at(mesh(G.cyl(0.014, 0.014, 0.5, 8), pata), x, 0.25, 0); l.rotation.z = rz; g.add(l); }
    const cu = at(mesh(G.sph(0.17, 24), rosa), 0, 0.6, -0.02); cu.scale.set(0.8, 0.72, 1.25); g.add(cu);
    const cola = at(mesh(G.sph(0.07, 12), rosa), 0, 0.64, -0.22); cola.scale.set(0.7, 0.5, 1); g.add(cola);
    const cuello = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.66, 0.14), V3(0, 0.82, 0.2), V3(0, 0.98, 0.1), V3(0, 1.06, 0.14)]), 20, 0.03, 8, false), rosa); g.add(cuello);
    g.add(at(mesh(G.sph(0.06, 16), rosa), 0, 1.08, 0.16));
    const pico = at(mesh(new THREE.ConeGeometry(0.028, 0.1, 10), mat("#2e3038", { r: 0.6 })), 0, 1.05, 0.24); pico.rotation.x = PI / 2 + 0.6; g.add(pico);
    for (const s of [-1, 1]) g.add(at(mesh(G.sph(0.012, 8), mat("#17181c"), false), s * 0.045, 1.1, 0.19));
    g.rotation.y = ry; return sombras(g);
  };
  const flamencos = [];
  for (const [x, z, ry, sc] of [[1.75, 4.95, -0.5, 0.85], [2.15, 4.85, -0.95, 0.76]]) { const f = flamenco(ry); f.scale.setScalar(sc); f.position.set(x, 0.192, z); scene.add(f); flamencos.push(f); }

  // --- moto y conductor ---
  const ZM = 0.55, X0 = -0.55;
  const veh = new THREE.Group(); veh.position.set(X0, 0, ZM); veh.rotation.y = PI / 2; scene.add(veh);
  const m = moto(); const ZR = 0.7 * m.userData.escala; // contacto de la rueda de atrás
  // La suela del conductor montado entraba 6.5 mm en la punta de la última aleta
  // del motor: en esta moto las cuatro aletas son un 10 % más angostas.
  { const g0 = m.getObjectByName("motor"), hs = g0.parent.children, i0 = hs.indexOf(g0); for (let i = 1; i <= 4; i++) hs[i0 + i].scale.x = 0.9; }
  // Ronda 1: el caballito gira sobre el eje de la rueda de atrás (antes, sobre
  // el punto de apoyo: la rueda se metía 4 mm en el asfalto).
  const RA = 0.3 * m.userData.escala;
  const piv = at(new THREE.Group(), 0, RA, -ZR); veh.add(piv);
  m.position.set(0, -RA, ZR); piv.add(m);
  const c = conductor({ casco: true, visorAbierto: 1 });
  scene.updateMatrixWorld(true);
  const P_TUCK = montar(m, c, { pose: { bend: 0.72, nod: -0.5 } });
  const D_TUCK = [leerDedos(c, -1), leerDedos(c, 1)];
  // Dedos «de paso» para el cambio de postura (medido: con dedos(1) la mano no roza el puño).
  const D_PASO = [dedosAbiertos(c, -1, 1), dedosAbiertos(c, 1, 1)];
  // Respira: dos posturas de torso muy cercanas (los brazos ya resueltos en cada una).
  // Ronda 3: también respira agachado (22.9 a 24.9 se quedaba inmóvil).
  const P_TUCK_R = montar(m, c, { pose: { bend: 0.665, nod: -0.5 } });
  const P_RESP = montar(m, c, { pose: { bend: 0.6 } });
  const P_MOTO = montar(m, c);
  const D_MOTO = [leerDedos(c, -1), leerDedos(c, 1)];
  // Acelerador: puño derecho (s = -1). Eje y centro del puño para girar la mano sobre él.
  const punoD = m.userData.punos[-1].getObjectByName("puno"), manoD = c.userData.arms[-1].hand;
  const _M1 = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _M3 = new THREE.Matrix4(), _cg = V3(), _ax = V3();
  const girarAcelerador = (a) => {
    if (Math.abs(a) < 1e-4) return;
    c.updateMatrixWorld(true); punoD.updateMatrixWorld(true);
    punoD.getWorldPosition(_cg); _ax.set(0, 1, 0).transformDirection(punoD.matrixWorld);
    _M1.makeTranslation(_cg.x, _cg.y, _cg.z).multiply(_M2.makeRotationAxis(_ax, a)).multiply(_M3.makeTranslation(-_cg.x, -_cg.y, -_cg.z));
    _M1.multiply(manoD.matrixWorld);
    _M2.copy(manoD.parent.matrixWorld).invert().multiply(_M1);
    _M2.decompose(manoD.position, manoD.quaternion, manoD.scale);
    c.updateMatrixWorld(true);
  };
  const manoD0 = manoD.position.clone(), manoDq0 = manoD.quaternion.clone();
  const cas = c.userData.casco, visor = cas.userData.visor;
  // El visor se baja con un golpe de cabeza (con el casco grande, la mano de
  // juguete no llega al borde del visor abierto): echa la cabeza atrás y la
  // baja de golpe; el visor cae, rebota un poco y queda cerrado.
  cas.userData.abrir(1);
  // polvo, humo del escape y estelas
  const polvo = dustPuff(12, "#ffb27a", 51); scene.add(polvo);
  const humo = [];
  for (let i = 0; i < 5; i++) { const h = dustPuff(4, "#c9c3bd", 60 + i); h.scale.setScalar(0.35); scene.add(h); humo.push(h); }
  const estelas = [];
  const estM = new THREE.MeshBasicMaterial({ color: new THREE.Color(DRC.naranja).multiplyScalar(1.6), transparent: true, opacity: 0, depthWrite: false });
  for (const [y, z, l] of [[0.35, 0.25, 1], [0.75, 0.1, 0.8], [1.15, 0.05, 1.1], [1.55, 0.2, 0.7], [0.55, 0.95, 0.9], [1.3, 0.9, 0.75]]) {
    const e = new THREE.Mesh(G.box(1, 0.045, 0.045, 0.02), estM); e.userData = { y, z, l }; e.castShadow = false; scene.add(e); estelas.push(e);
  }
  const T_SALE = 25.18; // arranca en «misión» (25.23)
  const respC = respirador(c, 0.012);
  const xMoto = (t) => { const u = Math.max(0, t - T_SALE); return X0 + 13 * u * u + 1.2 * u; };
  const update = (t) => {
    // posición y vibración del motor
    const x = xMoto(t);
    // aceleradas: dos toques cortos en «listo» y el rugido antes de salir
    const blip = (a) => Math.sin(PI * seg(t, a, a + 0.28, E.lin)) ** 2;
    // Ronda 3: entre el visor y la salida (22.9 a 24.9) la muñeca no para: dos
    // aceleradas más, y ya agachado mantiene el puño girado con un temblor de gas.
    const gas = (0.85 + 0.15 * Math.sin((2 * PI * (t - 24.5)) / 0.62)) * seg(t, 24.3, 24.5) * (1 - seg(t, 25.15, 25.3));
    const acel = Math.max(blip(23.12), blip(23.5), 0.8 * blip(23.86), 0.7 * blip(24.08), gas);
    const rev = Math.max(acel, seg(t, 23.8, 24.3) * (1 - seg(t, 25.2, 25.4)));
    // ralentí: la moto tiembla siempre un poco, de lado sobre la línea de las dos
    // ruedas (las ruedas no dejan el piso); más al acelerar, y se mece con cada acelerada
    const vibA = (0.0035 + 0.007 * rev) * (t < 25.3 ? 1 : 0);
    veh.position.set(x, 0, ZM);
    m.userData.rodar(x - X0);
    // caballito corto al arrancar (sobre la rueda de atrás). (Ronda 1: sin la
    // «hundida» de antes: bajaba la nariz y la rueda de adelante entraba 4 cm en el piso.)
    const cab = 0.17 * seg(t, 25.18, 25.38, E.out) * (1 - seg(t, 25.45, 25.85, E.inOut));
    piv.rotation.x = -cab;
    veh.rotation.x = vibA * Math.sin(t * 2 * PI * 7.3) + 0.012 * Math.max(blip(23.12), blip(23.5));
    veh.position.y = 0.13 * Math.abs(veh.rotation.x); // al mecerse, el borde de la llanta no entra en el piso
    veh.updateMatrixWorld(true); // lo de abajo (acelerador, escape) lee matrices de este cuadro, no del anterior
    // conductor: postura (mira a la cámara, se baja el visor, se agacha para salir)
    // respira (torso) mientras espera; después se agacha para salir
    const resp = 0.5 - 0.5 * Math.cos(2 * PI * Math.max(0, t - 21.0) / 1.6);
    const p = mezclar(mezclar(P_MOTO, P_RESP, resp * (1 - seg(t, 23.6, 23.85))), mezclar(P_TUCK, P_TUCK_R, ola(t, 1.5, 0.3) * (1 - seg(t, 25.0, 25.2))), seg(t, 23.85, 24.3));
    // mira a la cámara en «Así tienes», asiente dos veces en «un conductor» y vuelve al frente
    const miraCam = -0.6 * seg(t, 21.3, 21.62) * (1 - seg(t, 22.3, 22.55));
    const asiente = 0.13 * Math.sin(PI * seg(t, 21.72, 22.0, E.lin)) ** 2 + 0.1 * Math.sin(PI * seg(t, 22.0, 22.28, E.lin)) ** 2;
    // golpe de cabeza para bajar el visor en «motivado»: anticipa hacia atrás, baja fuerte, vuelve
    const golpe = -0.07 * seg(t, 22.42, 22.6, E.out) * (1 - seg(t, 22.6, 22.74, E.in)) + 0.32 * seg(t, 22.6, 22.74, E.in) * (1 - seg(t, 22.92, 23.35, E.inOut));
    p.look = (p.look ?? 0) + miraCam - 0.2 * seg(t, 22.4, 22.6) * (1 - seg(t, 23.0, 23.3)) + 0.04 * Math.max(blip(23.12), blip(23.5));
    p.cock = (p.cock ?? 0) + 0.08 * seg(t, 22.6, 22.74) * (1 - seg(t, 22.92, 23.35));
    p.nod = (p.nod ?? -0.42) + asiente + golpe;
    // Ronda 3: con el visor ya abajo mira la calle de adelante y vuelve (giros de
    // más de 1 s), y la cabeza acompaña cada acelerada.
    const atento = seg(t, 23.2, 23.6) * (1 - seg(t, 24.95, 25.2));
    p.look += atento * (0.16 * Math.sin((2 * PI * (t - 23.2)) / 2.4));
    p.nod += atento * 0.035 * Math.sin((2 * PI * (t - 23.2)) / 1.2);
    p.smile = 1 + 0.3 * seg(t, 21.45, 21.75) * (1 - seg(t, 22.35, 22.55));
    p.blink = blinkAt(t, 7);
    c.pose(p);
    respC(ola(t, 1.6, 0.0));
    const kT = seg(t, 23.85, 24.3);
    // dedos: la izquierda suelta el puño, se aplana sobre el visor y vuelve a cerrar
    // a mitad del cambio de postura los dedos pasan por D_PASO (antes rozaban el puño 0.4 mm)
    const afloja = 0.3 * Math.sin(PI * kT);
    for (const [s, i] of [[1, 1], [-1, 0]]) {
      const A = D_MOTO[i].map((d, j) => d.map((v, q) => lerp(v, D_TUCK[i][j][q], kT)));
      ponerDedos(c, s, A, D_PASO[i], afloja);
    }
    // gira el acelerador (la mano rueda sobre el puño, sin soltarlo)
    manoD.position.copy(manoD0); manoD.quaternion.copy(manoDq0); manoD.scale.setScalar(1);
    girarAcelerador(-0.22 * acel);
    const uV = t - 23.02;
    cas.userData.abrir(t < 23.02 ? 1 - seg(t, 22.7, 23.02, E.in) : Math.max(0, 0.09 * Math.exp(-uV * 7) * Math.sin(uV * 22)));
    // humo del escape mientras acelera en el lugar
    veh.updateMatrixWorld(true);
    const esc = m.localToWorld(V3(-0.2 * m.userData.escala, 0.42, -0.62 * m.userData.escala));
    [23.16, 23.54, 24.0, 24.4, 24.8].forEach((t0, i) => { humo[i].position.copy(esc).add(V3(-0.15, 0, 0)); humo[i].update(seg(t, t0, t0 + 0.7, E.lin), 1.0); });
    // polvo naranja donde arranca y estelas detrás
    polvo.position.set(X0 - ZR, 0.05, ZM);
    polvo.update(seg(t, 25.18, 26.2, E.lin), 2.2);
    const vel = 26 * Math.max(0, t - T_SALE) + 1.2;
    const kE = seg(t, 25.22, 25.4) * (1 - seg(t, 25.95, 26.3));
    estM.opacity = 0.85 * kE;
    for (const e of estelas) {
      const { y, z, l } = e.userData, L = Math.min(3.2, vel * 0.16) * l;
      e.scale.set(Math.max(0.01, L), 1, 1);
      e.position.set(x - ZR - 0.25 - L / 2 - (1 - l) * 0.6, y, ZM + z - 0.45);
      e.visible = kE > 0.001;
    }
    // cámara: tres cuartos de lado; acompaña un poco la salida
    const k = seg(t, 20.8, 25.1, E.lin);
    const sig = seg(t, 25.2, 26.0, E.inOut);
    // Ronda 1: más cerca y más baja (la moto llena el centro; abajo, acera, muro y cantero)
    camera.position.set(lerp(4.05, 3.85, k) + 0.7 * sig, lerp(3.0, 2.88, k), lerp(8.6, 8.2, k));
    camera.lookAt(lerp(-0.42, -0.38, k) + 1.5 * sig, 0.5, 0.5);
  };
  update(21.2);
  if (globalThis.__dbgD) globalThis.__dbgD.motivado = { THREE, scene, camera, m, c, cas, veh, cant, flamencos };
  return { scene, camera, update, bloom: 0.8, envI: 0.55 };
}
