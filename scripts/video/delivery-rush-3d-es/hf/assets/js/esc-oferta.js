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
  const MX = 0.25, MZ = 0.33, MW = 2.7, MD = 1.15;
  const tapa = at(mesh(G.box(MW, 0.08, MD, 0.03), matT(tablasTex("#e0b07c", "#d9a66f", [1, 1], 6), { r: 0.8 })), MX, MESA - 0.04, MZ); tapa.name = "tapa"; mesa.add(tapa);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesa.add(at(mesh(G.cyl(0.045, 0.035, MESA - 0.08, 12), mat("#b07a48", { r: 0.8 })), MX + sx * (MW / 2 - 0.16), (MESA - 0.08) / 2, MZ + sz * (MD / 2 - 0.12)));
  // taza en la esquina de adelante
  const taza = at(new THREE.Group(), -0.75, MESA, 0.68); mesa.add(taza);
  taza.add(at(mesh(G.cyl(0.075, 0.065, 0.16, 20), mat("#fbf6ee", { r: 0.7 })), 0, 0.08, 0));
  taza.add(at(mesh(G.cyl(0.066, 0.066, 0.005, 20), mat("#6b4524", { r: 0.6 })), 0, 0.157, 0));
  const asa = mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16, PI), mat("#fbf6ee", { r: 0.7 })); asa.rotation.z = -PI / 2; asa.position.set(0.075, 0.08, 0); taza.add(asa);
  const sucu = planta({ semilla: 12, alto: 0.12, r: 0.08, n: 5, tam: 0.35, maceta: "#f3b27f" }); sucu.position.set(1.32, MESA, 0.7); mesa.add(sucu);
  sombras(mesa);

  // --- clienta, caja y cartel ---
  const cl = clienta({ camisa: "coral" }); cl.position.set(-0.05, 0, -0.66); scene.add(cl);
  const cj = caja(); cj.position.set(-0.72, MESA, 0.05); cj.rotation.y = 0.12; scene.add(cj);
  const cartel = cartelOferta("Tu oferta", { ancho: 0.82, altoCartel: 0.48, palo: 0.62 });
  scene.add(cartel);
  const palo = cartel.children[1], tabla = cartel.userData.tabla;
  const HUNDE = 0.05; // la punta entra en la madera
  const n = V3(-0.78, 0, -0.62).normalize(), f = V3(-0.62, 0, 0.78).normalize();
  // Mano izquierda (s = -1) apoyada en la tapa de la caja.
  cl.updateMatrixWorld(true); cj.updateMatrixWorld(true);
  const topeCaja = cj.localToWorld(V3(0.02, cj.userData.medidas.h, -0.06));
  const fCaja = V3(0.25, 0, 1).normalize();
  const resolver = (cuerpo, Gp, sube = 0) => {
    const p = { ...cuerpo };
    palmaSobre(cl, -1, topeCaja.clone().add(V3(0, sube, 0)), fCaja, p);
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
  const PE = (() => { const p = { ...CU, bend: 0.06, shRx: -0.25, shRy: 0.15, shRz: 0.42, elR: -0.55 }; palmaSobre(cl, -1, topeCaja, fCaja, p); return p; })();
  const ABIERTOS = dedosAbiertos(cl, 1, 0.3);
  // Polvo de astillas donde entra la punta.
  const polvo = dustPuff(5, "#e7c49a", 31); polvo.position.copy(PLANT).add(V3(0, HUNDE + 0.01, 0)); polvo.scale.setScalar(0.35); scene.add(polvo);

  const T_IMP = 11.42;
  const MT = new THREE.Matrix4(), qEl = new THREE.Quaternion(), qC = new THREE.Quaternion(), qH = new THREE.Quaternion(), eC = new THREE.Euler(), Q0 = new THREE.Quaternion();
  const mano = cl.userData.arms[1].hand;
  let muneca = 0;
  const update = (t) => {
    // Postura del cuerpo y de los brazos.
    const p = poseKeys(t, [
      [9.42, PH], [9.56, PHup, E.out], [9.72, PH, E.inOut],
      [10.92, PH], [11.24, PR, E.out], [T_IMP, PP, E.in], [11.66, PP], [12.15, PE, E.inOut],
    ]);
    // Mirada: a la cámara; al cartel mientras lo clava; sonrisa al final.
    p.look = lerp(-0.05, 0.3, seg(t, 10.85, 11.15)) * (1 - seg(t, 11.7, 12.1)) - 0.06 * seg(t, 11.7, 12.1);
    p.nod = (p.nod ?? 0) + 0.1 * seg(t, 10.9, 11.2) * (1 - seg(t, 11.7, 12.1));
    p.smile = 1 + 0.3 * seg(t, 11.6, 11.95, E.outBack);
    p.blink = blinkAt(t, 3);
    p.y = 0.012 * Math.sin(t * 2.4) * (t < 10.9 ? 1 : 0);
    cl.pose(p);
    // Dedos de la mano del cartel: agarran hasta soltar en 11.66.
    ponerDedos(cl, 1, GRIP, ABIERTOS, seg(t, 11.62, 11.82));
    ponerDedos(cl, -1, APOYO);
    // Orientación del cartel: derecho, con un vaivén al levantarlo.
    const ax = -0.1 * seg(t, 10.92, 11.24, E.out) * (1 - seg(t, 11.24, T_IMP, E.in)) + 0.015 * Math.sin(t * 2.1) * (1 - seg(t, 10.8, 11.0));
    const az = 0.12 * seg(t, 10.92, 11.24, E.out) * (1 - seg(t, 11.24, T_IMP, E.in)) + 0.02 * Math.sin(t * 1.7 + 1) * (1 - seg(t, 10.8, 11.0));
    qC.setFromEuler(eC.set(ax, -0.12, az, "YXZ"));
    // Muñeca: la mano gira lo justo para que el agarre no cambie (se suelta en 11.62 a 11.9).
    cl.updateMatrixWorld(true);
    mano.parent.getWorldQuaternion(qEl);
    qH.copy(qC).multiply(OFFq.clone().invert());
    const qLoc = qEl.clone().invert().multiply(qH);
    qLoc.slerp(Q0, seg(t, 11.62, 12.0));
    mano.quaternion.copy(qLoc);
    muneca = 2 * Math.acos(Math.min(1, Math.abs(qLoc.w)));
    cl.updateMatrixWorld(true);
    // Cartel: en la mano hasta el golpe; después clavado, con rebote.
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
    camera.position.set(lerp(-0.75, -0.45, k), lerp(5.7, 5.3, k), lerp(9.4, 8.6, k));
    camera.lookAt(0.36, lerp(0.92, 0.95, k), -0.35);
    if (globalThis.__dbgD && globalThis.__dbgD.oferta) globalThis.__dbgD.oferta.muneca = muneca;
  };
  update(8.9);
  if (globalThis.__dbgD) globalThis.__dbgD.oferta = { THREE, scene, camera, cl, cj, cartel, palo, tabla, mesa, tapa };
  return { scene, camera, update, bloom: 0.4, envI: 0.6 };
}

// Provisionales (se reemplazan abajo cuando estén listas).
function provisional(color) { return async () => { const { scene, camera } = stage({ top: color, bottom: "#0b0b0c" }); camera.position.set(0, 3, 9); camera.lookAt(0, 1, 0); scene.add(at(mesh(G.box(2, 2, 2), mat("#ff7a3d")), 0, 1, 0)); return { scene, camera, update() {} }; }; }
export const evaluan = provisional("#2a2a30");
export const motivado = provisional("#2a2a30");
