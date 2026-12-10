// Escenas 6, 7 y 8 de «Delivery Rush Florida 3D» (segundos del video):
//  6 pago   26.11 a 35.56  En la puerta: la clienta entrega la caja y paga en
//                          efectivo; él dobla los billetes y los guarda en su
//                          bolsillo; luego la tarjeta, en un globo de
//                          pensamiento de ella, con un candado que solo se
//                          abre cuando los dos carteles de precio encajan.
//  7 chat   35.56 a 39.86  Dos teléfonos grandes (cada uno con el nombre de
//                          quien está debajo) separados por el muro gris del
//                          intermediario (con un candado); los globos lo saltan
//                          y con «sin» (38.11) el muro se hunde: el último va recto.
//  8 local  39.86 a 48.46  Un barrio de Miami se enciende con monedas grandes
//                          que caen en el local y circulan; con «bolsillos» la
//                          torre de vidrio cierra su ranura, la moneda rebota y
//                          vuelve al local, y la torre se apaga.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, walk, coin, sparkles, dotTex, toy } from "./kit.js";
import { DRC, moto, conductor, clienta, caja, billetes, tarjeta, candado, telefono, palmera, edificioDeco, calle, alcanzar, pulgar } from "./drf-kit.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- ayudas de postura ----------
// Mezcla dos poses (los campos que faltan valen lo mismo que en toy().pose).
const DEF = (k) => (/^sh[LR]z$/.test(k) ? 0.12 : /^el[LR]$/.test(k) ? -0.15 : k === "smile" || k === "smileW" ? 1 : 0);
function mezcla(a, b, k) {
  const out = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) out[n] = lerp(a[n] ?? DEF(n), b[n] ?? DEF(n), k);
  return out;
}
// Estado de los dedos y el pulgar de una mano (para mezclarlos sin saltos).
function dedosDe(m, s) {
  const h = m.userData.arms[s].hand;
  return {
    f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.x, f.children[1].rotation.y, f.children[1].rotation.z]),
    tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone(),
  };
}
const _q = new THREE.Quaternion();
function ponDedos(m, s, A, B, k = 1) {
  const h = m.userData.arms[s].hand;
  h.children.slice(2, 6).forEach((f, i) => {
    const a = A.f[i], b = B.f[i];
    f.rotation.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    f.children[1].rotation.set(lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k));
  });
  h.children[1].position.lerpVectors(A.tp, B.tp, k);
  h.children[1].quaternion.copy(_q.copy(A.tq).slerp(B.tq, k));
}
// Dedos estirados en el plano de la palma (para llevar algo en la mano abierta).
function dedosPlanos(m, s) {
  const h = m.userData.arms[s].hand;
  h.children.slice(2, 6).forEach((f, i) => { f.rotation.set(-0.03 * (i - 1.5), 0, s * 0.02); f.children[1].rotation.set(0, 0, s * 0.02); });
  pulgar(m, s, "plano");
}
// Cierra los dedos de la mano s contra la caja (malla con caja): cada dedo se
// dobla de a poco desde estirado hasta quedar a «aire» de la caja (sin la
// vuelta completa que da cerrarSobrePlano: así abrir y cerrar no la cruza).
function cerrarSuave(m, s, box, aire = 0.004) {
  m.updateMatrixWorld(true); box.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(box.matrixWorld).invert(), esc = new THREE.Vector3().setFromMatrixScale(box.matrixWorld).x;
  box.geometry.computeBoundingBox(); const bb = box.geometry.boundingBox, v = V(), w = V();
  const sdf = (x) => { v.copy(x).applyMatrix4(inv); const dx = Math.max(bb.min.x - v.x, v.x - bb.max.x), dy = Math.max(bb.min.y - v.y, v.y - bb.max.y), dz = Math.max(bb.min.z - v.z, v.z - bb.max.z); const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)); return (out > 0 ? out : Math.max(dx, dy, dz)) * esc; };
  const hand = m.userData.arms[s].hand, escH = new THREE.Vector3().setFromMatrixScale(hand.matrixWorld).x;
  for (const f of hand.children.slice(2, 6)) {
    const c1 = f.children[0], nud = f.children[1], c2 = nud.children[0];
    const P = c1.geometry.parameters.length, r1 = c1.geometry.parameters.radius, D = c2.geometry.parameters.length, r2 = c2.geometry.parameters.radius;
    const sx = f.rotation.x;
    const dmin = (a) => {
      f.rotation.set(sx, 0, -s * a); nud.rotation.set(0, 0, -s * 0.8 * a); f.updateMatrixWorld(true);
      let d = 9;
      for (let k = 0; k <= 4; k++) d = Math.min(d, sdf(f.localToWorld(w.set(0, (-k / 4) * P, 0))) - r1 * escH);
      for (let k = 0; k <= 5; k++) d = Math.min(d, sdf(nud.localToWorld(w.set(0, (-k / 5) * D - (k === 5 ? r2 * 0.6 : 0), 0))) - r2 * escH);
      return d;
    };
    let a = 0;
    if (dmin(0) >= aire) { for (let x = 0.01; x <= 1.3; x += 0.01) { if (dmin(x) < aire) break; a = x; } }
    dmin(a);
  }
  hand.updateMatrixWorld(true);
}
// Mano s del muñeco m en el centro de la caja cj (mundo), por la cara del
// lado que le toca, desplazada «dz» a lo largo de la caja (en z de la caja).
// Resuelve el brazo, apoya los dedos a 4 mm de la cara y devuelve la pose.
function agarrarCaja(m, cj, p, dz, o = {}) {
  const { w, h } = cj.userData.medidas;
  m.pose(p); m.updateMatrixWorld(true); cj.updateMatrixWorld(true);
  const body = m.userData.body;
  const der = V(1, 0, 0).transformDirection(body.matrixWorld);
  const ejeX = V(1, 0, 0).transformDirection(cj.matrixWorld);
  const caja3 = new THREE.Box3().setFromObject(cj.children[0]).expandByScalar(0.1);
  const objs = {};
  for (const s of [-1, 1]) {
    // La cara de la caja que queda del lado s del muñeco.
    const f = Math.sign(ejeX.dot(der)) * s;
    const obj = cj.localToWorld(V(f * (w / 2 + 0.083 + 0.006 + (o.fuera ?? 0)), h / 2 - 0.01 + (o.arriba ?? 0), dz));
    const nrm = ejeX.clone().multiplyScalar(-f);
    const dd = V(0, -1, o.dz ?? 0.35).normalize().transformDirection(body.matrixWorld);
    const dist = alcanzar(m, s, obj, nrm, p, { wN: o.wN ?? 2.0, dedosDir: dd, wD: 0.3, fuera: [caja3], inicios: o.desde ? [[o.desde["sh" + (s < 0 ? "L" : "R") + "x"], o.desde["sh" + (s < 0 ? "L" : "R") + "y"] ?? 0, o.desde["sh" + (s < 0 ? "L" : "R") + "z"] ?? 0.12, o.desde["el" + (s < 0 ? "L" : "R")]]] : [[-0.9, 0, 0.1, -0.9], [-0.7, -s * 0.3, 0.05, -1.1], [-1.1, s * 0.2, 0.2, -0.6], [-0.5, -s * 0.6, 0.3, -1.4]] });
    objs[s] = f;
  }
  m.pose(p);
  if (!o.sinDedos) for (const s of [-1, 1]) { m.userData.dedos[s](0.2); pulgar(m, s, "plano"); cerrarSuave(m, s, cj.children[0], o.aire ?? 0.004); }
  return p;
}
// Palma de la mano s hacia arriba con el centro en «obj» y los dedos hacia «dir».
function palmaArriba(m, s, obj, dir, p, o = {}) {
  const d = alcanzar(m, s, obj, V(0, 1, 0), p, { wN: 2.5, dedosDir: dir.clone().normalize(), wD: 1.2, ...o });
  return d;
}
// Centro de la palma y su normal (mundo).
function palma(m, s) {
  const h = m.userData.arms[s].hand; h.updateMatrixWorld(true);
  return { c: h.getWorldPosition(V()), n: V(-s, 0, 0).transformDirection(h.matrixWorld), y: V(0, -1, 0).transformDirection(h.matrixWorld) };
}
// Al caminar, walk() hunde el pie de apoyo hasta 2 cm en el piso: se sube el
// cuerpo lo justo para que la suela más baja quede a 5 mm (como de pie).
const _bp = new THREE.Box3();
function pisar(m) {
  m.updateMatrixWorld(true);
  const y = Math.min(_bp.setFromObject(m.userData.legs[-1].hip, true).min.y, _bp.setFromObject(m.userData.legs[1].hip, true).min.y);
  if (y < 0.005) { m.userData.body.position.y += 0.005 - y; m.updateMatrixWorld(true); }
}
// Ronda 3 (punto 4 del brief: nadie quieto más de 1.5 s). Respirar: el
// pecho sube y baja 1.5 % (ciclo de 3.4 s); se llama después de pose().
function respira(m, t, f = 0, amp = 1) { m.userData.spine.scale.y = 1 + 0.015 * amp * Math.sin((t * 2 * PI) / 3.4 + f); }
// Cambiar el peso de pie: el cuerpo se inclina 1.3° a un lado y a otro (ciclo
// de 3.8 s) y la columna compensa, así la cabeza queda derecha.
const peso = (t, f = 0) => 0.022 * Math.sin((t * 2 * PI) / 3.8 + f);
// Asentir una vez (baja y sube la cabeza en 0.7 s) desde t0.
const asiente = (t, t0, a = 0.16) => { const k = clamp((t - t0) / 0.7); return a * Math.sin(k * PI) ** 2; };
// Apoya la suela más baja a 2 mm del piso (y del piso en el mundo): la otra,
// al cambiar el peso, sube menos de 1 cm.
function apoyar(m, piso = 0) {
  m.updateMatrixWorld(true);
  const y = Math.min(_bp.setFromObject(m.userData.legs[-1].hip, true).min.y, _bp.setFromObject(m.userData.legs[1].hip, true).min.y);
  m.userData.body.position.y += piso + 0.002 - y; m.updateMatrixWorld(true);
}
const ANCHO_PALMA = 0.115 * 0.72; // medio grueso de la palma (en la dirección de su normal)

// Matriz de un objeto respecto de otro (para «pegarlo» y moverlo con él).
function relativa(obj, padre) { obj.updateMatrixWorld(true); padre.updateMatrixWorld(true); return new THREE.Matrix4().copy(padre.matrixWorld).invert().multiply(obj.matrixWorld); }
function pegar(obj, padre, rel) { obj.matrix.multiplyMatrices(padre.matrixWorld, rel); obj.matrixWorldNeedsUpdate = true; }
function libre(obj) { obj.matrixAutoUpdate = false; return obj; }

// Sombra de contacto suave (disco oscuro) para objetos que flotan o se apoyan.
let _sombraTex;
function sombraTex() {
  return (_sombraTex ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }));
}
function blob(r = 0.5, op = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, opacity: op, toneMapped: false }));
  m.position.y = 0.004; m.renderOrder = 1; return m;
}

// ---------- utilería propia ----------
function maceta(o = {}) {
  const g = new THREE.Group(), r = prng(o.semilla ?? 3);
  const H = o.alto ?? 0.42, R = o.radio ?? 0.24;
  g.add(at(mesh(G.cyl(R, R * 0.78, H, 24), mat(o.color ?? "#e07a52", { r: 0.8 })), 0, H / 2, 0));
  g.add(at(mesh(G.cyl(R * 1.08, R * 1.08, 0.07, 24), mat(o.color ?? "#e07a52", { r: 0.8 })), 0, H - 0.03, 0));
  g.add(at(mesh(G.cyl(R * 0.95, R * 0.95, 0.02, 24), mat("#5a3b24", { r: 0.95 })), 0, H - 0.01, 0));
  const hm = [mat("#4f9b48", { r: 0.85 }), mat("#67b455", { r: 0.85 })];
  const n = o.hojas ?? 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + r() * 0.5, L = (o.largo ?? 0.55) * (0.8 + r() * 0.4);
    const hj = mesh(G.sph(1, 16), hm[i % 2]); hj.scale.set(0.09, L / 2, 0.035);
    hj.position.set(Math.cos(a) * 0.1, H + L * 0.42, Math.sin(a) * 0.1); hj.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.5 * -1); g.add(hj);
  }
  return g;
}
function taburete(alto, o = {}) {
  const g = new THREE.Group();
  const madera = mat(o.color ?? "#c58b52", { r: 0.8 }), oscura = mat("#9a6638", { r: 0.8 });
  const W = o.ancho ?? 0.56, D = o.fondo ?? 0.5;
  g.add(at(mesh(G.box(W, 0.07, D, 0.03), madera), 0, alto - 0.035, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(mesh(G.box(0.06, alto - 0.07, 0.06, 0.02), oscura), sx * (W / 2 - 0.06), (alto - 0.07) / 2, sz * (D / 2 - 0.06)));
  g.add(at(mesh(G.box(W - 0.1, 0.04, 0.04, 0.015), oscura), 0, alto * 0.35, D / 2 - 0.06));
  g.add(at(mesh(G.box(W - 0.1, 0.04, 0.04, 0.015), oscura), 0, alto * 0.35, -D / 2 + 0.06));
  return g;
}
function farol(o = {}) {
  const g = new THREE.Group();
  const neg = mat("#2a2b31", { r: 0.6 });
  const luz = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffcf7a", emissiveIntensity: o.ei ?? 1.0, roughness: 0.5 });
  g.add(at(mesh(G.box(0.08, 0.3, 0.12, 0.02), neg), 0, 0, -0.04));
  g.add(at(mesh(G.box(0.2, 0.28, 0.2, 0.04), neg), 0, 0.02, 0.1));
  g.add(at(mesh(G.box(0.15, 0.2, 0.15, 0.03), luz, false), 0, 0.02, 0.1));
  g.add(at(mesh(G.box(0.24, 0.05, 0.24, 0.02), neg), 0, 0.17, 0.1));
  g.userData.luz = luz;
  return g;
}
// Ficha de rompecabezas (cartel de precio partido en dos que encaja).
// lado -1: la de la izquierda (con la lengüeta); lado 1: la de la derecha (con
// el hueco). x de 0 hacia afuera; el borde que encaja en x = 0.
function fichaPrecio(lado, texto, o = {}) {
  const W = o.ancho ?? 1.05, H = o.alto ?? 0.56, R = 0.1, kx = 0.055, hueco = 0.04, r = 0.07;
  const sh = new THREE.Shape();
  if (lado < 0) {
    const yk = Math.sqrt(R * R - kx * kx), a = Math.atan2(yk, -kx);
    sh.moveTo(-W + r, -H / 2); sh.lineTo(0, -H / 2); sh.lineTo(0, -yk);
    sh.absarc(kx, 0, R, -a, a, false);
    sh.lineTo(0, H / 2); sh.lineTo(-W + r, H / 2); sh.quadraticCurveTo(-W, H / 2, -W, H / 2 - r);
    sh.lineTo(-W, -H / 2 + r); sh.quadraticCurveTo(-W, -H / 2, -W + r, -H / 2);
  } else {
    const Rh = R + hueco, x0 = hueco, yk = Math.sqrt(Rh * Rh - (kx - x0) ** 2), a = Math.atan2(yk, x0 - kx);
    sh.moveTo(x0, -H / 2); sh.lineTo(W - r, -H / 2); sh.quadraticCurveTo(W, -H / 2, W, -H / 2 + r);
    sh.lineTo(W, H / 2 - r); sh.quadraticCurveTo(W, H / 2, W - r, H / 2); sh.lineTo(x0, H / 2); sh.lineTo(x0, yk);
    sh.absarc(kx, 0, Rh, a, -a, true);
    sh.lineTo(x0, -H / 2);
  }
  const prof = 0.08;
  const geo = new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 });
  geo.translate(0, 0, -prof / 2);
  const g = new THREE.Group();
  const color = lado < 0 ? DRC.naranja : "#25262c";
  g.add(mesh(geo, mat(color, { r: 0.55 })));
  // El texto va en una calcomanía que no llega al borde que encaja.
  const PW = W - 0.24;
  const tex = canvasTex(1024, Math.round((1024 * H * 0.9) / PW), (c, w, h) => {
    c.fillStyle = lado < 0 ? "#ffffff" : DRC.naranja; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 220; c.font = `700 ${size}px Poppins`;
    while (c.measureText(texto).width > w * 0.9 && size > 40) { size -= 6; c.font = `700 ${size}px Poppins`; }
    c.fillText(texto, w / 2, h / 2 + 10);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(PW, H * 0.9), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  pl.position.set(lado < 0 ? -(0.04 + PW / 2) : 0.2 + PW / 2, 0, prof / 2 + 0.021); g.add(pl);
  g.traverse((x) => { if (x.isMesh) { x.castShadow = x !== pl; x.receiveShadow = true; } });
  return g;
}
// Insignia redonda con una palomita (se posa sobre la tarjeta al abrirse).
function palomita(r = 0.17) {
  const g = new THREE.Group();
  g.add(mesh(G.cyl(r, r, 0.05, 32).rotateX(PI / 2), mat("#3fb86b", { r: 0.55 })));
  const tex = canvasTex(256, 256, (c) => { c.strokeStyle = "#ffffff"; c.lineWidth = 34; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(66, 134); c.lineTo(110, 178); c.lineTo(192, 86); c.stroke(); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.7, r * 1.7), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.7 }));
  p.position.z = 0.027; g.add(p);
  return g;
}

// Muñeca: toy() no gira el antebrazo, así que la palma siempre mira hacia
// dentro. Aquí la mano gira sobre el eje del antebrazo (su y) con la clave
// twL / twR de la pose (el giro no mueve la mano ni la dirección de los dedos).
// Además, hc<L|R><x|y|z> (posición) y hr<L|R><x|y|z> (giro pequeño, eje·ángulo)
// corrigen la mano unos milímetros para que la toma quede exacta.
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _va = new THREE.Vector3(), _ejeY = new THREE.Vector3(0, 1, 0);
function posar(m, p) {
  m.pose(p);
  for (const s of [-1, 1]) {
    const n = s < 0 ? "L" : "R", h = m.userData.arms[s].hand;
    h.position.set(p["hc" + n + "x"] ?? 0, -0.3 + (p["hc" + n + "y"] ?? 0), p["hc" + n + "z"] ?? 0);
    h.quaternion.setFromAxisAngle(_ejeY, p["tw" + n] ?? 0);
    _va.set(p["hr" + n + "x"] ?? 0, p["hr" + n + "y"] ?? 0, p["hr" + n + "z"] ?? 0);
    const ang = _va.length(); if (ang > 1e-9) h.quaternion.premultiply(_qa.setFromAxisAngle(_va.divideScalar(ang), ang));
  }
}
const CORR = ["hcLx", "hcLy", "hcLz", "hrLx", "hrLy", "hrLz", "hcRx", "hcRy", "hcRz", "hrRx", "hrRy", "hrRz"];
// Mano s en «obj» con los dedos hacia «dir» y la palma mirando a «N» (mundo).
function alcanzarM(m, s, obj, N, dir, p, inicios, exacta) {
  const nn = s < 0 ? "L" : "R", A = m.userData.arms[s];
  for (const k of CORR) if (k[2] === nn) delete p[k];
  A.hand.position.set(0, -0.3, 0); A.hand.quaternion.identity();
  const e = alcanzar(m, s, obj, null, p, { dedosDir: dir, wD: 3, ...(inicios ? { inicios } : {}) });
  m.pose(p); m.updateMatrixWorld(true);
  const Nl = N.clone().transformDirection(new THREE.Matrix4().copy(A.el.matrixWorld).invert());
  p["tw" + nn] = Math.atan2(s * Nl.z, -s * Nl.x);
  if (exacta) {
    // La mano exactamente en la matriz «exacta» (mundo): corrige lo que le
    // faltó al brazo (unos milímetros, unos grados) en la muñeca.
    const L = new THREE.Matrix4().copy(A.el.matrixWorld).invert().multiply(exacta), pos = V(), q = new THREE.Quaternion(), sc = V();
    L.decompose(pos, q, sc);
    p["hc" + nn + "x"] = pos.x; p["hc" + nn + "y"] = pos.y + 0.3; p["hc" + nn + "z"] = pos.z;
    _qb.setFromAxisAngle(_ejeY, p["tw" + nn]).invert(); q.multiply(_qb); if (q.w < 0) { q.x = -q.x; q.y = -q.y; q.z = -q.z; q.w = -q.w; }
    const ang = 2 * Math.acos(clamp(q.w, -1, 1)), sn = Math.sqrt(Math.max(1e-12, 1 - q.w * q.w));
    p["hr" + nn + "x"] = (q.x / sn) * ang; p["hr" + nn + "y"] = (q.y / sn) * ang; p["hr" + nn + "z"] = (q.z / sn) * ang;
    if (globalThis.__dbgD) (globalThis.__dbgD.correccion ??= []).push({ mm: +(pos.distanceTo(V(0, -0.3, 0)) * 1000).toFixed(1), grados: +(ang * 180 / PI).toFixed(1) });
  }
  posar(m, p); m.updateMatrixWorld(true);
  return e;
}
// Lo más alto (en n, la normal de la palma) de la palma y los dedos de la mano
// s bajo la huella [e0, e0 + w] × [-d/2, d/2] (coordenadas de la mano: n = -s·x,
// f = -y hacia los dedos, l = z). solo = "dedos" mira solo los dedos.
function apoyoFajo(m, s, w, d, e0, solo) {
  const hand = m.userData.arms[s].hand; m.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(hand.matrixWorld).invert(), v = V();
  let top = -1;
  for (const parte of solo === "dedos" ? hand.children.slice(2, 6) : [hand.children[0], ...hand.children.slice(2, 6)]) parte.traverse((o) => {
    if (!o.isMesh) return; const pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const n = -s * v.x, f = -v.y, l = v.z; if (f >= e0 && f <= e0 + w && Math.abs(l) <= d / 2) top = Math.max(top, n); }
  });
  return top;
}
// Matriz (mano → fajo): el fajo sobre los dedos, a lo largo de ellos, desde e0
// hasta e0 + w, con su cara de abajo en n = base.
function relFajo(s, base, e0, w) {
  const X = V(0, -1, 0), Y = V(-s, 0, 0), Z = V().crossVectors(X, Y);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z);
  M.setPosition(V().addScaledVector(Y, base).addScaledVector(X, e0 + w / 2));
  return M;
}
// Pinza: los dedos estirados por debajo de la punta del fajo (pasada la palma)
// y el pulgar encima. Deja los dedos y el pulgar puestos y devuelve
// { rel (mano → fajo), e0, pinza, alto (pulgar levantado) } (estados de dedos).
function pinza(m, s, w, d, grueso) {
  dedosPlanos(m, s); m.updateMatrixWorld(true);
  // Desde dónde la palma ya no sobresale de los dedos.
  let e0 = 0.07;
  for (; e0 < 0.14; e0 += 0.002) if (apoyoFajo(m, s, w, d, e0) <= apoyoFajo(m, s, w, d, e0, "dedos") + 0.0005) break;
  e0 += 0.014; // los billetes del fajo no están perfectamente alineados (±1 cm)
  const base = apoyoFajo(m, s, w, d, e0) + 0.0045, techo = base + grueso;
  const th = m.userData.arms[s].hand.children[1], R = 0.036, L2 = 0.075 / 2;
  // Pulgar paralelo al fajo, apenas inclinado hacia la muñeca; se sube hasta
  // que entre él y la cara de arriba del fajo queden 3 mm.
  const ponPulgar = (nU, dn) => {
    const U = V(-s * nU, -(e0 + 0.03), 0.03), Lw = V(-s * (nU - 0.012 - dn), -(e0 - 0.038), 0.055);
    th.position.copy(U).add(Lw).multiplyScalar(0.5); th.quaternion.setFromUnitVectors(V(0, 1, 0), U.clone().sub(Lw).normalize());
  };
  const holgura = () => { // distancia mínima del eje del pulgar a la caja del fajo, menos el radio
    th.updateMatrixWorld(true); let dm = 9; const q = V();
    for (let k = -1; k <= 1.0001; k += 0.1) {
      q.set(0, k * L2, 0).applyQuaternion(th.quaternion).add(th.position);
      const n = -s * q.x, f = -q.y, l = q.z;
      const dx = Math.max(e0 - f, f - (e0 + w), 0), dy = Math.max(base - n, n - techo, 0), dz = Math.max(Math.abs(l) - d / 2, 0);
      dm = Math.min(dm, Math.hypot(dx, dy, dz) - R);
    }
    return dm;
  };
  let nU = techo + R + 0.003;
  ponPulgar(nU, 0); for (let i = 0; i < 40 && holgura() < 0.003; i++) { nU += 0.001; ponPulgar(nU, 0); }
  const dPinza = dedosDe(m, s);
  ponPulgar(nU + 0.04, -0.01); const dAlto = dedosDe(m, s);
  ponDedos(m, s, dPinza, dPinza);
  return { rel: relFajo(s, base, e0, w), e0, base, pinza: dPinza, alto: dAlto, holgura: (ponPulgar(nU, 0), holgura()) };
}
// Igual, pero la mano sigue exactamente la matriz H desplazada en línea recta
// «delta» (la orientación no cambia: los dedos se deslizan sin rozar).
function rectaExacta(m, s, H, delta, n, p0) {
  const out = [p0], nn = s < 0 ? "L" : "R", o = V().setFromMatrixPosition(H), N = V(-s, 0, 0).transformDirection(H), dir = V(0, -1, 0).transformDirection(H);
  for (let i = 1; i <= n; i++) {
    const p = { ...out[i - 1] }, pos = o.clone().addScaledVector(delta, i / n), Hi = H.clone().setPosition(pos);
    alcanzarM(m, s, pos, N, dir, p, [[p["sh" + nn + "x"], p["sh" + nn + "y"] ?? 0, p["sh" + nn + "z"] ?? 0.12, p["el" + nn]]], Hi);
    out.push(p);
  }
  return out;
}
// Posturas a lo largo de una recta (mundo), cada una partiendo de la anterior.
function recta(m, s, desde, hasta, n, N, dir, p0) {
  const out = [p0], nn = s < 0 ? "L" : "R";
  for (let i = 1; i <= n; i++) {
    const p = { ...out[i - 1] };
    alcanzarM(m, s, desde.clone().lerp(hasta, i / n), N, dir, p, [[p["sh" + nn + "x"], p["sh" + nn + "y"] ?? 0, p["sh" + nn + "z"] ?? 0.12, p["el" + nn]]]);
    out.push(p);
  }
  return out;
}
function poseEn(lista, k) {
  const x = clamp(k) * (lista.length - 1), i = Math.min(lista.length - 2, Math.floor(x));
  return mezcla(lista[i], lista[i + 1], x - i);
}

// =====================================================================
// Escena 6 · pago (26.11 a 35.56)
// =====================================================================
export async function pago(ctx) {
  const T = {
    paso: [26.2, 26.75], alcanza: [26.62, 27.08], cierra: [27.08, 27.2], cambioCaja: 27.24, suelta: [27.27, 27.7],
    // Él da un paso atrás, gira por delante (de cara a la cámara) y baja la
    // caja al taburete que tiene a su lado; la suelta y vuelve a mirarla.
    // Cada giro dura 0.65 s con frenado suave (89°: nunca 90° en menos de 0.5 s).
    atras: [27.35, 27.95], gira: [27.38, 28.03], baja: [28.03, 28.47], abreDedos: [28.47, 28.56], deja: [28.54, 28.78],
    // Se aparta un paso del taburete mientras empieza a girar (las manos no rozan la caja).
    retro: [28.7, 29.0], vuelve: [28.92, 29.57], adelante: [29.0, 29.48],
    // Ella saca el fajo («Pagas en efectivo», 28.5 a 29.5); él lo toma por la
    // otra punta, ella abre la mano y él se lo lleva y lo sostiene.
    ofrece: [28.5, 28.98], billetesCrecen: [28.66, 28.98], cierraCl: [28.98, 29.1],
    recibe: [29.45, 29.78], cierraCo: [29.78, 29.86], cambio: 29.88, abreCl: [29.88, 29.97], saleCl: [29.97, 30.22], bajaCl: [30.22, 30.62], levanta: [30.2, 30.5],
    // Ronda 3: dobla el fajo mientras lleva la mano por afuera hasta el
    // bolsillo (0.55 s), lo mete (0.33 s) y saca la mano vacía (0.53 s).
    guarda: [30.5, 31.05], dobla: [30.55, 30.95], mete: [31.05, 31.38], saca: [31.42, 31.95],
    // La tarjeta nace en un globo de pensamiento de la clienta: primero las
    // tres burbujas (0.3 s cada una) y luego el globo con la tarjeta (0.45 s).
    grua: [30.95, 31.95], burbujas: [31.0, 31.5], tarjeta: [31.3, 31.75], candado: [31.75, 32.2], sacude: 32.2,
    fichas: [32.95, 33.35], vuelan: [33.4, 33.92], clic: 33.92, abre: [34.0, 34.6], ok: [34.5, 34.95],
  };
  const ATRAS = 0.6, RFIN = 0.7, BAJA = 0.16; // ATRAS: paso a su derecha (el taburete queda a su lado, no delante)
  const { scene, camera, key: sol } = stage({ top: "#7cc6d6", bottom: "#ffe1bd", fog: "#f6dcc0", fogNear: 14, fogFar: 40, keyColor: "#ffe0bb", key: 2.9, keyPos: [5, 9, 6], rimColor: "#a9d8ff", rim: 1.1, rimPos: [-5, 5, -6], hemiTop: "#d4ecff", hemiBottom: "#7a5a3c", hemi: 0.62, shadowSize: 7, fov: 40 });
  sol.target.position.set(0, 0, -0.5);

  // Suelo: acera de baldosas cálidas con juntas; calle detrás.
  scene.add(at(mesh(new THREE.PlaneGeometry(60, 40).rotateX(-PI / 2), mat("#ecdcc1", { r: 0.92 })), 0, 0, 0));
  const junta = mat("#d9c5a5", { r: 0.92 });
  for (let x = -8; x <= 8; x += 0.9) scene.add(at(mesh(new THREE.BoxGeometry(0.02, 0.004, 9), junta, false), x, 0.002, 0.5));
  for (let z = -3.0; z <= 5; z += 0.9) scene.add(at(mesh(new THREE.BoxGeometry(17, 0.004, 0.02), junta, false), 0, 0.002, z));
  scene.add(at(mesh(new THREE.BoxGeometry(40, 0.02, 4.2), mat("#3d3f47", { r: 0.95 })), 0, 0.0, -5.4));
  scene.add(at(mesh(new THREE.BoxGeometry(40, 0.14, 0.16), mat("#d4cdc0", { r: 0.85 })), 0, 0.02, -3.3));
  for (let x = -12; x < 12; x += 1.4) scene.add(at(mesh(new THREE.BoxGeometry(0.7, 0.012, 0.09), mat("#f2c14e", { r: 0.75 }), false), x, 0.012, -5.4));

  // La casa de la clienta (art déco menta) con su puerta detrás de ella.
  const casa = edificioDeco({ color: "menta", ancho: 3.6, alto: 4.2, fondo: 1.6, pisos: 3 });
  casa.position.set(-1.25, 0, -2.35); scene.add(casa);
  const lamp = farol({ ei: 0.9 }); lamp.position.set(-2.55, 1.9, -1.3); scene.add(lamp);
  for (const [x, z, s, c] of [[-2.35, -1.05, 1, "#e07a52"], [-2.75, -0.7, 0.8, "#f2b8a0"], [0.15, -1.15, 0.85, "#e07a52"]]) { const mc = maceta({ semilla: Math.round(x * 10), color: c }); mc.scale.setScalar(s); mc.position.set(x, 0, z); scene.add(mc); }
  // Felpudo frente a la puerta.
  scene.add(at(mesh(G.box(1.0, 0.02, 0.6, 0.01), mat("#b98a5a", { r: 0.95 })), -1.25, 0.01, -1.0));
  // Edificios y palmeras al otro lado de la calle (fondo).
  for (const [x, c, a, w] of [[1.2, "rosa", 5.2, 3.2], [4.6, "crema", 4.4, 3.0], [-4.6, "celeste", 4.8, 3.2], [8.0, "menta", 5.0, 3.2], [-8.2, "rosa", 4.4, 3.2]]) {
    const e = edificioDeco({ color: c, alto: a, ancho: w, fondo: 1.6, pisos: 3 }); e.position.set(x, 0, -9.0); scene.add(e);
  }
  for (const [x, z, h, sd] of [[2.6, -3.0, 3.3, 7], [-3.5, -3.0, 3.0, 9], [6.4, -3.1, 3.4, 12]]) { const p = palmera({ alto: h, semilla: sd }); p.position.set(x, 0, z); scene.add(p); }
  // Primer plano: jardinera baja con flores y arbustos (llena la parte de abajo).
  const jard = new THREE.Group(); jard.position.set(-0.2, 0, 4.6); scene.add(jard);
  jard.add(at(mesh(G.box(7.5, 0.42, 0.7, 0.08), mat("#f3e6cf", { r: 0.85 })), 0, 0.21, 0));
  jard.add(at(mesh(G.box(7.6, 0.08, 0.8, 0.04), mat("#e9876a", { r: 0.8 })), 0, 0.44, 0));
  jard.add(at(mesh(G.box(7.3, 0.04, 0.55, 0.02), mat("#5a3b24", { r: 0.95 })), 0, 0.47, 0));
  { const r = prng(77), verdes = ["#4f9b48", "#67b455", "#3f8a44"].map((c) => mat(c, { r: 0.85 })), flores = ["#ff6f91", "#ffd166", "#ff8f5a", "#f7f3ea"].map((c) => mat(c, { r: 0.7 }));
    for (let i = 0; i < 22; i++) { const x = -3.5 + i * 0.33 + r() * 0.1, s = 0.2 + r() * 0.12; jard.add(at(mesh(G.sph(s, 14), verdes[i % 3]), x, 0.5 + s * 0.6, (r() - 0.5) * 0.2)); if (r() > 0.35) jard.add(at(mesh(G.sph(0.06, 10), flores[i % 4]), x + (r() - 0.5) * 0.2, 0.5 + s * 1.3, 0.12 + r() * 0.1)); } }
  for (const [x, z, s] of [[-2.7, 3.4, 1.1], [2.6, 3.6, 1.2]]) { const mc = maceta({ semilla: Math.round(x * 7) + 40, color: "#e9876a", alto: 0.55, radio: 0.3, largo: 0.8 }); mc.scale.setScalar(s); mc.position.set(x, 0, z); scene.add(mc); }

  // Moto estacionada detrás del conductor.
  const mt = moto(); mt.position.set(2.15, 0, -1.85); mt.rotation.y = -2.2; scene.add(mt);
  mt.add(blob(1.0, 0.25));

  // Personajes (separados: entre las dos caras queda aire).
  const cl = clienta(); scene.add(cl);
  // Hombro redondo de la camisa: tapa la unión de la manga con el brazo
  // cuando ella levanta la mano (solo en esta escena).
  for (const s of [-1, 1]) { const h = mesh(G.sph(0.128, 24), mat("#ff6f61", { r: 0.65 })); h.scale.set(1, 0.8, 1); h.position.y = -0.015; cl.userData.arms[s].sh.add(h); }
  const co = conductor({ casco: true, visorAbierto: 1 }); scene.add(co);
  const REST_CL = { shLz: 0.16, shRz: 0.14, elL: -0.25, elR: -0.2 };
  const REST_CO = { shLz: 0.14, shRz: 0.16, elL: -0.2, elR: -0.28 };
  const dRest = { cl: { [-1]: dedosDe(cl, -1), [1]: dedosDe(cl, 1) }, co: { [-1]: dedosDe(co, -1), [1]: dedosDe(co, 1) } };

  // La caja: la clienta la sostiene por los costados (más cerca de ella) y el
  // conductor la toma por la mitad que queda de su lado.
  const XCL = -0.82, XCO = 0.66, XCL0 = -1.22, XCOB = 0.55; // XCOB: él vuelve más cerca para el pago
  const cj = caja({ ancho: 0.42, fondo: 0.64, alto: 0.46 }); // alta: los dedos quedan en la cara, sin pasar el borde de abajo
  const CY = 1.0;
  // Ella casi de perfil; él en tres cuartos hacia la cámara (se le ve la cara
  // bajo el casco), con la cabeza girada un poco hacia ella.
  const RCL = PI / 2 - 0.15, RCO = -0.85, LOOK_CO = 0.1;
  cl.position.set(XCL, 0, 0); cl.rotation.y = RCL;
  co.position.set(XCO, 0, 0); co.rotation.y = RCO;
  const clBody = cl.userData.body, coBody = co.userData.body;
  // La caja queda derecha entre los dos (su largo, a lo largo de x).
  cl.updateMatrixWorld(true); clBody.add(cj); cj.position.copy(clBody.worldToLocal(V((XCL + XCO) / 2, CY - 0.23, 0.08))); cj.rotation.y = PI / 2 - RCL; cl.updateMatrixWorld(true);
  const P_CL_CAJA = agarrarCaja(cl, cj, { ...REST_CL }, -0.205, { dz: 0.05 });
  const dCaja = { cl: { [-1]: dedosDe(cl, -1), [1]: dedosDe(cl, 1) } };
  const P_CL_ABRE = agarrarCaja(cl, cj, { ...P_CL_CAJA }, -0.205, { fuera: 0.1, arriba: 0.03, sinDedos: true, dz: 0.05 });
  // Conductor: sus manos en la otra mitad.
  const P_CO_CAJA = agarrarCaja(co, cj, { ...REST_CO }, 0.205, { dz: 0.05 });
  dCaja.co = { [-1]: dedosDe(co, -1), [1]: dedosDe(co, 1) };
  const P_CO_ABRE = agarrarCaja(co, cj, { ...P_CO_CAJA }, 0.205, { fuera: 0.14, arriba: 0.04, sinDedos: true, dz: 0.05 });
  const cacheCerca = new Map();
  // Dedos estirados (para acercar y alejar la mano sin rozar la caja).
  const dPlano = {};
  for (const s of [-1, 1]) { co.userData.dedos[s](0); pulgar(co, s, "plano"); dPlano[s] = dedosDe(co, s); }
  for (const s of [-1, 1]) { ponDedos(cl, s, dRest.cl[s], dRest.cl[s]); ponDedos(co, s, dRest.co[s], dRest.co[s]); }
  cl.pose(REST_CL); co.pose(REST_CO);
  const relCl = relativa(cj, clBody);
  const relCo = relativa(cj, coBody);
  clBody.remove(cj); scene.add(libre(cj));
  // Dónde baja la caja: él, de cara a la cámara y a su derecha, la baja 16 cm
  // al taburete. Cada postura de la bajada se resuelve con la caja en su sitio.
  co.position.x = XCO + ATRAS; co.rotation.y = RFIN; co.pose(P_CO_CAJA); co.updateMatrixWorld(true); pegar(cj, coBody, relCo); cj.updateMatrixWorld(true);
  const M0 = cj.matrix.clone(), M1 = new THREE.Matrix4().makeTranslation(Math.sin(RFIN) * 0.04, -BAJA, Math.cos(RFIN) * 0.04).multiply(M0);
  const matCaja = (k) => { const M = M0.clone(); for (const i of [12, 13, 14]) M.elements[i] = lerp(M0.elements[i], M1.elements[i], k); return M; };
  const NB = 14, bajaP = [P_CO_CAJA], bajaD = [dCaja.co];
  for (let i = 1; i <= NB; i++) {
    cj.matrix.copy(matCaja(i / NB)); cj.updateMatrixWorld(true);
    bajaP.push(agarrarCaja(co, cj, { ...bajaP[i - 1] }, 0.205, { dz: 0.05, desde: bajaP[i - 1] }));
    bajaD.push({ [-1]: dedosDe(co, -1), [1]: dedosDe(co, 1) });
  }
  cj.matrix.copy(M1); cj.updateMatrixWorld(true);
  const P_CO_ABRE_FIN = agarrarCaja(co, cj, { ...bajaP[NB] }, 0.205, { fuera: 0.14, arriba: 0.04, sinDedos: true, dz: 0.05, desde: bajaP[NB] });
  const bbFin = new THREE.Box3().setFromObject(cj.children[0]);
  const tab = taburete(bbFin.min.y - 0.003, { ancho: 0.52, fondo: 0.74 });
  tab.position.set((bbFin.min.x + bbFin.max.x) / 2, 0, (bbFin.min.z + bbFin.max.z) / 2); tab.rotation.y = RFIN; scene.add(tab);
  const tabSombra = blob(0.55, 0.3); tab.add(tabSombra);
  for (const s of [-1, 1]) ponDedos(co, s, dRest.co[s], dRest.co[s]);
  co.position.x = XCO; co.rotation.y = RCO; co.pose(REST_CO);

  // ---------- billetes ----------
  // Un fajo de tres billetes: ella lo tiene en pinza por una punta (los dedos
  // estirados por debajo, el pulgar encima) y él lo toma igual por la otra
  // punta. Las palmas miran arriba y un poco a la cámara (giro de muñeca).
  const WB = 0.5, DB = WB * 0.48, GRUESO = 3 * 0.011 + 0.0015;
  const bil = billetes({ n: 3, ancho: WB }); scene.add(libre(bil));
  const handCl = cl.userData.arms[-1].hand, handCo = co.userData.arms[1].hand;
  const NRM = V(0, 0.94, 0.34).normalize(), DIRX = V(1, 0, 0);
  const P_CL_PAGA = { ...REST_CL, look: 0 };
  const P1 = V(-0.38, 1.02, 0.36);
  alcanzarM(cl, -1, P1, NRM, DIRX, P_CL_PAGA);
  const gCl = pinza(cl, -1, WB, DB, GRUESO);
  cl.updateMatrixWorld(true);
  const S = new THREE.Matrix4().multiplyMatrices(handCl.matrixWorld, gCl.rel);
  // Su mano sale hacia atrás (los dedos se deslizan fuera, el pulgar por encima).
  const saleCl = recta(cl, -1, P1, P1.clone().addScaledVector(DIRX, -0.2).addScaledVector(NRM, -0.035), 6, NRM, DIRX, P_CL_PAGA);
  // Él: la otra punta (la misma pinza, girada media vuelta).
  co.position.x = XCOB; posar(co, REST_CO); co.updateMatrixWorld(true);
  const gCo = pinza(co, 1, WB, DB, GRUESO);
  const Hco = S.clone().multiply(new THREE.Matrix4().makeRotationY(PI)).multiply(gCo.rel.clone().invert());
  const objCo = V().setFromMatrixPosition(Hco), nrmCo = V(-1, 0, 0).transformDirection(Hco), dirCo = V(0, -1, 0).transformDirection(Hco);
  const P_CO_RECIBE = { ...REST_CO };
  const errCo = alcanzarM(co, 1, objCo, nrmCo, dirCo, P_CO_RECIBE, null, Hco);
  ponDedos(co, 1, gCo.pinza, gCo.pinza); co.updateMatrixWorld(true);
  const relBilCo = new THREE.Matrix4().copy(handCo.matrixWorld).invert().multiply(S);
  // Su mano entra derecho por debajo de la punta (16 cm, 1 cm más baja al
  // empezar), la levanta, se la acerca y la sostiene frente a la cintura.
  const entra = rectaExacta(co, 1, Hco, V().addScaledVector(dirCo, -0.16).addScaledVector(nrmCo, -0.01), 8, P_CO_RECIBE).reverse();
  const sube = rectaExacta(co, 1, Hco, V().addScaledVector(nrmCo, 0.08).addScaledVector(dirCo, -0.06), 6, P_CO_RECIBE);
  // Ronda 3 (auditor v3, 31.0 a 35.5: con el brazo estirado y los billetes
  // hacia ella parecía que le devolvía el dinero): él dobla el fajo mientras
  // baja la mano y lo mete en el bolsillo de carga de su muslo (del lado de
  // la cámara); después baja el brazo vacío.
  // Bolsillo de carga abultado (12 cm) a media pierna: la barriga del muñeco
  // (radio 36 cm) es más ancha que la cadera, así que la mano entra por fuera.
  const bolsillo = new THREE.Group(); co.userData.legs[1].hip.add(bolsillo);
  const azulB = mat("#26324a", { r: 0.75 }), azulT = mat("#1c2538", { r: 0.7 });
  bolsillo.add(at(mesh(G.box(0.12, 0.24, 0.27, 0.03), azulB), 0.19, -0.16, 0.01));
  bolsillo.add(at(mesh(G.box(0.13, 0.045, 0.285, 0.02), azulT), 0.195, -0.04, 0.01));
  bolsillo.add(at(mesh(G.box(0.02, 0.035, 0.05, 0.008), mat(DRC.naranja, { r: 0.6 })), 0.262, -0.05, 0.01));
  // El fajo se dobla hacia su mano: el extremo que él tiene queda fijo.
  const FOLD = 0.36;
  const extremo = [-1, 1].map((sx) => V(sx * WB / 2, 0, 0).applyMatrix4(relBilCo).length());
  const XA = extremo[0] < extremo[1] ? -WB / 2 : WB / 2;
  const doblar = (f) => new THREE.Matrix4().makeTranslation(XA, 0, 0).multiply(new THREE.Matrix4().makeScale(f, 1, lerp(0.75, 1, f))).multiply(new THREE.Matrix4().makeTranslation(-XA, 0, 0));
  co.updateMatrixWorld(true);
  const relPaquete = relBilCo.clone().multiply(doblar(FOLD));
  // Mano adentro: dedos hacia abajo y 18° hacia el muslo, palma hacia el
  // muslo; el paquete queda en el centro del bolsillo (x 0.355 del cuerpo).
  const bodyM = coBody.matrixWorld.clone(), TIL = 0.32, BAJA_B = 0.3;
  const dB = V(-Math.sin(TIL), -Math.cos(TIL), 0), xH = V(Math.cos(TIL), -Math.sin(TIL), 0), yH = dB.clone().negate(), zH = V().crossVectors(xH, yH);
  const Hloc = new THREE.Matrix4().makeBasis(xH, yH, zH); // mano en coordenadas del cuerpo
  const cPaq = V(0, GRUESO / 2, 0).applyMatrix4(relPaquete); // centro del paquete (mano)
  const largoPaq = WB * FOLD;
  Hloc.setPosition(V(0.355, 0.45, 0.01).sub(cPaq.clone().applyMatrix4(new THREE.Matrix4().extractRotation(Hloc))));
  const H_D = bodyM.clone().multiply(Hloc);
  const dW = dB.clone().transformDirection(bodyM);
  const P_CO_DENTRO = { ...REST_CO };
  for (const k of ["hipL", "hipR", "knL", "knR", "y"]) delete P_CO_DENTRO[k];
  alcanzarM(co, 1, V().setFromMatrixPosition(H_D), V(-1, 0, 0).transformDirection(H_D), dW, P_CO_DENTRO, [[0, 0, 0.05, -0.2], [-0.2, 0, 0.1, -0.5]], H_D);
  // Baja 30 cm a lo largo del paquete (entra derecho por la boca del bolsillo).
  const meteP = rectaExacta(co, 1, H_D, dW.clone().multiplyScalar(-BAJA_B), 6, P_CO_DENTRO).reverse();
  const H_S = H_D.clone().setPosition(V().setFromMatrixPosition(H_D).addScaledVector(dW, -BAJA_B));
  // De adelante al bolsillo: la mano da la vuelta por afuera (camino en el
  // espacio, resuelto paso a paso), sin cruzar el torso.
  posar(co, sube.at(-1)); co.updateMatrixWorld(true);
  const H_0 = handCo.matrixWorld.clone();
  const p0 = V(), q0 = new THREE.Quaternion(), p1 = V(), q1 = new THREE.Quaternion(), _s = V();
  H_0.decompose(p0, q0, _s); H_S.decompose(p1, q1, _s);
  const pm = coBody.localToWorld(V(0.72, 1.02, 0.32));
  const camino = new THREE.QuadraticBezierCurve3(p0, pm, p1);
  const giroP = [sube.at(-1)];
  for (let i = 1, N = 10; i <= N; i++) {
    const k = i / N, pos = camino.getPoint(k), q = q0.clone().slerp(q1, k), H = new THREE.Matrix4().compose(pos, q, V(1, 1, 1));
    const p = { ...giroP[i - 1] };
    alcanzarM(co, 1, pos, V(-1, 0, 0).transformDirection(H), V(0, -1, 0).transformDirection(H), p, [[p.shRx, p.shRy ?? 0, p.shRz ?? 0.12, p.elR]], H);
    giroP.push(p);
  }
  giroP[giroP.length - 1] = meteP[0];
  if (globalThis.__dbgD) globalThis.__dbgD.pagoErr = { errCo, holguraCl: gCl.holgura, holguraCo: gCo.holgura, e0: gCl.e0, base: gCl.base, bolsillo: globalThis.__dbgD.correccion?.slice(-7) };
  for (const s of [-1, 1]) { ponDedos(cl, s, dRest.cl[s], dRest.cl[s]); ponDedos(co, s, dRest.co[s], dRest.co[s]); }
  co.position.x = XCO; posar(co, REST_CO); posar(cl, REST_CL);

  // Tarjeta, candado y las dos fichas del precio (arriba, entre los dos).
  const TC = V(-0.08, 2.98, -0.95);
  // Ronda 3 (auditor v3, 31.37: la tarjeta aparecía de golpe y flotaba sin
  // soporte): la tarjeta va dentro de un globo de pensamiento de la clienta
  // (nube blanca con borde de burbujas y tres burbujas que bajan hacia ella).
  // El globo la sostiene y recibe su sombra.
  const pens = new THREE.Group(); pens.position.copy(TC); scene.add(pens);
  const nubeM = mat("#fbf6ee", { r: 0.8 });
  const NW = 2.15, NH = 1.18;
  { const sh = new THREE.Shape(), r = 0.3;
    sh.moveTo(-NW / 2 + r, -NH / 2); sh.lineTo(NW / 2 - r, -NH / 2); sh.quadraticCurveTo(NW / 2, -NH / 2, NW / 2, -NH / 2 + r);
    sh.lineTo(NW / 2, NH / 2 - r); sh.quadraticCurveTo(NW / 2, NH / 2, NW / 2 - r, NH / 2); sh.lineTo(-NW / 2 + r, NH / 2);
    sh.quadraticCurveTo(-NW / 2, NH / 2, -NW / 2, NH / 2 - r); sh.lineTo(-NW / 2, -NH / 2 + r); sh.quadraticCurveTo(-NW / 2, -NH / 2, -NW / 2 + r, -NH / 2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 16 }); geo.translate(0, 0, -0.115);
    const pl = mesh(geo, nubeM); pl.castShadow = false; pl.receiveShadow = true; pens.add(pl);
    // Borde de nube: discos que asoman 7 cm por fuera del rectángulo.
    const disco = G.cyl(0.17, 0.17, 0.05, 28).rotateX(PI / 2);
    const borde = [];
    for (let i = 0; i < 5; i++) { const x = -NW / 2 + 0.25 + i * ((NW - 0.5) / 4); borde.push([x, NH / 2 - 0.1], [x, -NH / 2 + 0.1]); }
    for (const y of [-0.22, 0.22]) borde.push([-NW / 2 + 0.1, y], [NW / 2 - 0.1, y]);
    for (const [x, y] of borde) { const d = mesh(disco, nubeM); d.position.set(x, y, -0.09); d.castShadow = false; d.receiveShadow = true; pens.add(d); }
  }
  const tj = tarjeta({ ancho: 1.6 }); pens.add(tj);
  // Burbujas del pensamiento: de la cabeza de ella (chica) al globo (grande).
  const burb = [[-0.4, 2.25, -0.15, 0.07], [-0.53, 2.37, -0.45, 0.095], [-0.68, 2.47, -0.75, 0.12]].map(([x, y, z, r]) => {
    const b = mesh(G.cyl(r, r, 0.05, 24).rotateX(PI / 2), nubeM); b.position.set(x, y, z); b.castShadow = false; scene.add(b); return b;
  });
  const brillo = new THREE.Mesh(G.box(1.72, 1.12, 0.01, 0.08), new THREE.MeshStandardMaterial({ color: DRC.naranja, emissive: DRC.naranja, emissiveIntensity: 0, roughness: 0.6 }));
  brillo.position.z = -0.02; tj.add(brillo);
  const cand = candado({ ancho: 0.56 }); scene.add(cand);
  // El arco sube claro (20 cm): su pata larga sigue dentro del cuerpo.
  const ARCO = cand.userData.arco, HC = 0.56 * 0.84, TRC = 0.56 * 0.075;
  ARCO.add(at(mesh(G.cyl(TRC, TRC, 0.26, 12), ARCO.children[0].material), 0, -0.13, 0));
  const POS_CAND = V(TC.x, TC.y - 0.62, TC.z + 0.28);
  const ok = palomita(0.17); ok.position.set(0.56, 0.24, 0.04); tj.add(ok);
  // Fichas grandes: la letra mide 40 px o más en el video.
  const FW = 1.5, fichaA = fichaPrecio(-1, "Tu oferta", { ancho: FW, alto: 0.74 }), fichaB = fichaPrecio(1, "Acepto", { ancho: FW, alto: 0.74 });
  scene.add(fichaA, fichaB);
  const META = V(TC.x, TC.y + 1.1, TC.z + 0.1);
  const chispas = sparkles(40, "#ffd9a8", 0.12, 61); scene.add(chispas);

  const vCam = V(), vTg = V();
  function update(t) {
    for (const m of [cl, co]) for (const s of [-1, 1]) { const h = m.userData.arms[s].hand; h.position.set(0, -0.3, 0); h.quaternion.identity(); }
    // ---------- caja: paso de la clienta y entrega ----------
    const kp = seg(t, ...T.paso, E.inOut);
    cl.position.x = lerp(XCL0, XCL, kp);
    const ph = clamp((t - T.paso[0]) / (T.paso[1] - T.paso[0])) * 0.5;
    const wk = kp > 0 && kp < 1 ? walk(ph, 0.55) : {};
    const piernas = { hipL: wk.hipL ?? 0, hipR: wk.hipR ?? 0, knL: wk.knL ?? 0, knR: wk.knR ?? 0, y: wk.y ?? 0 };
    // Brazos de la clienta: caja → suelta (primero se abre, luego baja) → reposo → paga → reposo.
    let pc = P_CL_CAJA;
    const ks = clamp((t - T.suelta[0]) / (T.suelta[1] - T.suelta[0]));
    if (t >= T.suelta[0]) pc = ks < 0.4 ? mezcla(P_CL_CAJA, P_CL_ABRE, E.inOut(ks / 0.4)) : mezcla(P_CL_ABRE, REST_CL, E.inOut((ks - 0.4) / 0.6));
    if (t >= T.ofrece[0]) pc = mezcla(REST_CL, P_CL_PAGA, seg(t, ...T.ofrece));
    if (t >= T.saleCl[0]) pc = poseEn(saleCl, seg(t, ...T.saleCl));
    if (t >= T.bajaCl[0]) pc = mezcla(saleCl.at(-1), { ...REST_CL, shLx: -0.2, elL: -0.5 }, seg(t, ...T.bajaCl));
    // Ronda 3 (punto 4 del brief): desde 32 s, ya sin nada en las manos, los
    // dos respiran y cambian el peso de pie mientras miran la tarjeta.
    const rp = seg(t, 32.0, 32.8), wCl = rp * peso(t, 0.5), wCo = rp * peso(t, 2.6);
    posar(cl, { ...pc, ...piernas, lean: wCl, side: -1.3 * wCl, look: 0, nod: t > 31 ? lerp(0.06, -0.32, seg(t, 31.4, 32.1)) : 0.06, blink: blinkAt(t, 2), smile: 1 + 0.25 * seg(t, 29.6, 30.1) });
    respira(cl, t, 0.4, rp); if (rp > 0) apoyar(cl, 0);
    for (const s of [-1, 1]) ponDedos(cl, s, dCaja.cl[s], dRest.cl[s], clamp((ks - 0.4) / 0.6));
    if (t >= T.ofrece[0]) {
      // Mano plana al subir; los dedos se doblan bajo el fajo cuando ya creció;
      // se abren antes de que él lo levante y vuelven al reposo al bajar.
      ponDedos(cl, -1, dRest.cl[-1], gCl.alto, seg(t, T.ofrece[0], T.ofrece[0] + 0.3));
      if (t >= T.cierraCl[0]) ponDedos(cl, -1, gCl.alto, gCl.pinza, seg(t, ...T.cierraCl));
      if (t >= T.abreCl[0]) ponDedos(cl, -1, gCl.pinza, gCl.alto, seg(t, ...T.abreCl));
      if (t >= T.bajaCl[0]) ponDedos(cl, -1, gCl.alto, dRest.cl[-1], seg(t, ...T.bajaCl));
    }
    if (kp > 0 && kp < 1) pisar(cl);
    cl.updateMatrixWorld(true);

    // ---------- conductor ----------
    // Gira por delante (de cara a la cámara) hasta RFIN y vuelve.
    const kg = seg(t, ...T.gira), kv = seg(t, ...T.vuelve);
    co.rotation.y = RCO + (RFIN - RCO) * (kg - kv);
    const kat = seg(t, ...T.atras), kre = seg(t, ...T.retro), kad = seg(t, ...T.adelante);
    const pRet = V(XCO + ATRAS - Math.sin(RFIN) * 0.3, 0, -Math.cos(RFIN) * 0.3);
    co.position.set(lerp(lerp(lerp(XCO, XCO + ATRAS, kat), pRet.x, kre), XCOB, kad), 0, lerp(lerp(0, pRet.z, kre), 0, kad));
    const enMarcha = [kat, kre, kad].find((k) => k > 0 && k < 1);
    const pasoCo = enMarcha !== undefined ? walk(enMarcha * 0.5, 0.4) : {};
    let pk = REST_CO;
    const ka = clamp((t - T.alcanza[0]) / (T.alcanza[1] - T.alcanza[0]));
    // La mano llega derecho por la normal de la cara (cada tramo resuelto con
    // la caja en su sitio; el último, en cada cuadro).
    const acerca = (k, clave, abre, cerca, desde) => {
      if (k < 0.55) return mezcla(REST_CO, abre, E.inOut(k / 0.55));
      if (k > 0.995) return cerca;
      const d = 1 - E.inOut((k - 0.55) / 0.45), q = clave + Math.round(d * 400);
      if (!cacheCerca.has(q)) { co.pose(cerca); co.updateMatrixWorld(true); cacheCerca.set(q, agarrarCaja(co, cj, { ...cerca }, 0.205, { desde, dz: 0.05, fuera: (Math.round(d * 400) / 400) * 0.14, arriba: (Math.round(d * 400) / 400) * 0.04, sinDedos: true })); }
      return cacheCerca.get(q);
    };
    // Caja: en manos de ella, de él, bajando, o sobre el taburete.
    const kb = clamp((t - T.baja[0]) / (T.baja[1] - T.baja[0])), qb = Math.round(E.inOut(kb) * NB);
    const ponCaja = () => {
      if (t < T.cambioCaja) pegar(cj, clBody, relCl);
      else if (t < T.baja[0]) pegar(cj, coBody, relCo);
      else { cj.matrix.copy(matCaja(qb / NB)); cj.matrixWorldNeedsUpdate = true; }
      cj.updateMatrixWorld(true);
    };
    ponCaja();
    if (t >= T.alcanza[0]) pk = acerca(ka, 0, P_CO_ABRE, P_CO_CAJA, P_CO_CAJA);
    if (t >= T.baja[0]) pk = bajaP[qb];
    const kd = clamp((t - T.deja[0]) / (T.deja[1] - T.deja[0]));
    if (t >= T.deja[0]) pk = acerca(1 - kd, 1000, P_CO_ABRE_FIN, bajaP[NB], bajaP[NB]);
    // Billetes: entra la mano bajo la punta, la levanta y la lleva a la cintura.
    if (t >= T.recibe[0]) { const kr = clamp((t - T.recibe[0]) / (T.recibe[1] - T.recibe[0])); pk = kr < 0.45 ? mezcla(REST_CO, entra[0], E.inOut(kr / 0.45)) : poseEn(entra, E.out((kr - 0.45) / 0.55)); }
    if (t >= T.levanta[0]) pk = poseEn(sube, seg(t, ...T.levanta));
    if (t >= T.guarda[0]) pk = poseEn(giroP, seg(t, ...T.guarda));
    if (t >= T.mete[0]) pk = poseEn(meteP, seg(t, ...T.mete));
    if (t >= T.saca[0]) pk = mezcla(P_CO_DENTRO, REST_CO, seg(t, ...T.saca));
    posar(co, { ...pk, lean: wCo, side: -1.3 * wCo, hipL: pasoCo.hipL ?? 0, hipR: pasoCo.hipR ?? 0, knL: pasoCo.knL ?? 0, knR: pasoCo.knR ?? 0, y: pasoCo.y ?? 0, look: LOOK_CO * (1 - (kg - kv)) - 0.12 * seg(t, 30.55, 31.0) * (1 - seg(t, 31.35, 31.85)), nod: lerp(0.05 + 0.22 * seg(t, 30.55, 31.0) * (1 - seg(t, 31.35, 31.85)), -0.3, seg(t, 31.5, 32.2)), blink: blinkAt(t, 4), smile: 1 + 0.25 * seg(t, 29.7, 30.2) });
    respira(co, t, 1.9, rp); if (rp > 0) apoyar(co, 0);
    // Dedos de él: llega con los dedos estirados y los cierra quieto; al soltar
    // los abre primero (quieto) y después aleja la mano.
    for (const s of [-1, 1]) {
      if (t < T.cierra[0]) ponDedos(co, s, dRest.co[s], dCaja.co[s], clamp(ka / 0.5));
      else if (t < T.baja[0]) ponDedos(co, s, dCaja.co[s], dCaja.co[s], 1);
      else if (t < T.abreDedos[0]) ponDedos(co, s, bajaD[qb][s], bajaD[qb][s], 1);
      else if (t < T.deja[0]) ponDedos(co, s, bajaD[NB][s], dPlano[s], seg(t, ...T.abreDedos));
      else ponDedos(co, s, dPlano[s], dRest.co[s], clamp((kd - 0.5) / 0.5));
    }
    if (t >= T.recibe[0]) ponDedos(co, 1, dRest.co[1], gCo.alto, seg(t, T.recibe[0], T.recibe[0] + 0.25));
    if (t >= T.cierraCo[0]) ponDedos(co, 1, gCo.alto, gCo.pinza, seg(t, ...T.cierraCo));
    // El fajo queda en el bolsillo; la mano sale y los dedos vuelven al reposo.
    if (t >= T.saca[0]) ponDedos(co, 1, gCo.pinza, dRest.co[1], seg(t, ...T.saca));
    if (enMarcha !== undefined) pisar(co);
    co.updateMatrixWorld(true);
    ponCaja();

    // Billetes: crecen en la mano de ella y pasan a la de él.
    const kbi = seg(t, ...T.billetesCrecen, E.out);
    bil.visible = kbi > 0.001 && t < T.saca[0] - 0.02; // a 31.4 ya está entero en el bolsillo
    if (t < T.cambio) pegar(bil, handCl, gCl.rel); else pegar(bil, handCo, t < T.dobla[0] ? relBilCo : relBilCo.clone().multiply(doblar(lerp(1, FOLD, seg(t, ...T.dobla)))));
    if (kbi < 1) { const s = Math.max(0.001, kbi); bil.matrix.multiply(new THREE.Matrix4().makeScale(s, s, s)); }
    bil.updateMatrixWorld(true);

    // ---------- tarjeta y candado ----------
    // El globo crece en 0.45 s desde su esquina de abajo a la izquierda (de
    // donde vienen las burbujas), con un rebote chico al final.
    const kt = seg(t, ...T.tarjeta, E.lin);
    const st = ((1 - Math.cos(kt * PI)) / 2) * (1 + 0.05 * Math.sin(kt * PI));
    pens.visible = kt > 0.001; pens.scale.setScalar(Math.max(0.001, st));
    pens.position.set(TC.x - 0.7 * (1 - st), TC.y - 0.5 * (1 - st), TC.z);
    burb.forEach((b, i) => { const k = seg(t, T.burbujas[0] + i * 0.1, T.burbujas[0] + i * 0.1 + 0.3); b.visible = k > 0.001; b.scale.setScalar(Math.max(0.001, E.out(k) * (1 + 0.04 * Math.sin(t * 2.2 + i)))); });
    const kc = seg(t, ...T.candado, E.outBounce);
    cand.visible = t > T.candado[0];
    const sac = t > T.sacude && t < T.sacude + 0.5 ? Math.sin((t - T.sacude) * 40) * 0.12 * (1 - (t - T.sacude) / 0.5) : 0;
    cand.position.set(POS_CAND.x, POS_CAND.y + 1.2 * (1 - kc), POS_CAND.z);
    cand.rotation.z = sac;
    cand.scale.setScalar(Math.max(0.001, seg(t, T.candado[0], T.candado[0] + 0.15)));
    // Abrir: el arco sube 20 cm con rebote y luego gira hacia atrás.
    const ka2 = clamp((t - T.abre[0]) / (T.abre[1] - T.abre[0]));
    ARCO.position.y = HC - 0.02 + 0.2 * E.outBack(clamp(ka2 / 0.5));
    ARCO.rotation.y = -PI * 0.62 * E.inOut(clamp((ka2 - 0.45) / 0.55));
    const kok = seg(t, ...T.ok, E.outBack);
    ok.visible = kok > 0.001; ok.scale.setScalar(Math.max(0.001, kok));
    brillo.material.emissiveIntensity = 0.9 * seg(t, T.ok[0], T.ok[1] + 0.2);

    // Fichas: crecen sobre cada cabeza, vuelan y encajan con un clic.
    const kf = seg(t, ...T.fichas, E.outBack), kvue = seg(t, ...T.vuelan, E.inOut);
    for (const [f, x0, sgn] of [[fichaA, META.x - 0.55, -1], [fichaB, META.x + 0.55, 1]]) {
      f.visible = kf > 0.001;
      const p0 = V(x0, META.y + 0.04, META.z); // nacen a los lados, arriba de la tarjeta
      const p1 = V(META.x, META.y, META.z);
      const p = p0.clone().lerp(p1, kvue); p.y += Math.sin(kvue * PI) * 0.12;
      f.position.copy(p);
      const rebote = t > T.clic ? Math.sin(clamp((t - T.clic) / 0.3) * PI) * 0.08 : 0;
      f.scale.setScalar(Math.max(0.001, kf * (0.75 + 0.25 * kvue)) * (1 + rebote));
      f.rotation.z = sgn * 0.18 * (1 - kvue);
      f.position.x += sgn * 0.08 * (1 - seg(t, T.clic - 0.12, T.clic, E.in)) * (kvue > 0.9 ? 1 : 0);
    }
    // Chispas del clic.
    const kch = clamp((t - T.clic) / 0.7);
    chispas.visible = t > T.clic && kch < 1;
    const pa = chispas.geometry.attributes.position;
    chispas.userData.seeds.forEach(([a, b, c, d], i) => {
      const ang = a * PI * 2, r = (0.2 + b * 0.8) * E.out(kch);
      pa.setXYZ(i, META.x + Math.cos(ang) * r * 1.4, META.y + Math.sin(ang) * r * 0.7 - kch * kch * 0.3, META.z + 0.1 + c * 0.2);
    });
    pa.needsUpdate = true; chispas.material.opacity = 1 - kch;

    // ---------- cámara: plano de la puerta y grúa a la tarjeta ----------
    const kcam = seg(t, ...T.grua, E.inOut);
    vCam.set(lerp(0.66, 0.4, kcam), lerp(3.2, 3.5, kcam), lerp(10.6, 10.9, kcam));
    vTg.set(lerp(0.21, 0.05, kcam), lerp(0.55, 1.62, kcam), lerp(-0.3, -0.5, kcam));
    vCam.x += Math.sin(t * 0.4) * 0.05;
    camera.position.copy(vCam); camera.lookAt(vTg.x, vTg.y, vTg.z);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.pago = { THREE, scene, camera, cl, co, cj, bil, tab, tj, cand, pens, burb, bolsillo, fichaA, fichaB, mt, casa, clManos: [cl.userData.arms[-1].hand, cl.userData.arms[1].hand], coManos: [co.userData.arms[-1].hand, co.userData.arms[1].hand] };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}


function partir2(c, txt, max) { const out = []; let l = ""; for (const p of String(txt).split(" ")) { const t = l ? l + " " + p : p; if (c.measureText(t).width > max && l) { out.push(l); l = p; } else l = t; } if (l) out.push(l); return out; }

// =====================================================================
// Escena 7 · chat (35.56 a 39.86)
// =====================================================================
// Globo de chat en 3D (el que viaja entre los teléfonos).
function globo3d(texto, mio) {
  const W = 1.4, H = 0.66;
  const g = new THREE.Group();
  const col = mio ? DRC.naranja : "#ffffff";
  const sh = new THREE.Shape(); const r = 0.18;
  sh.moveTo(-W / 2 + r, -H / 2); sh.lineTo(W / 2 - r, -H / 2); sh.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r);
  sh.lineTo(W / 2, H / 2 - r); sh.quadraticCurveTo(W / 2, H / 2, W / 2 - r, H / 2); sh.lineTo(-W / 2 + r, H / 2);
  sh.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - r); sh.lineTo(-W / 2, -H / 2 + r); sh.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }); geo.translate(0, 0, -0.03);
  g.add(mesh(geo, mat(col, { r: 0.6 })));
  // Colita del globo.
  const cola = new THREE.Shape(); cola.moveTo(0, 0); cola.lineTo(0.16, 0); cola.lineTo(mio ? 0.2 : -0.04, -0.14); cola.closePath();
  const cg = new THREE.ExtrudeGeometry(cola, { depth: 0.06, bevelEnabled: false }); cg.translate(mio ? W / 2 - 0.36 : -W / 2 + 0.2, -H / 2 + 0.01, -0.03);
  g.add(mesh(cg, mat(col, { r: 0.6 })));
  // Texto grande en una o dos líneas.
  const tex = canvasTex(1024, Math.round((1024 * H) / W), (c, w, h) => {
    c.fillStyle = mio ? "#ffffff" : "#1b1c21"; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 170, lineas;
    for (;;) { c.font = `700 ${size}px Poppins`; lineas = partir2(c, texto, w * 0.88); if ((lineas.length <= 2 && Math.max(...lineas.map((l) => c.measureText(l).width)) <= w * 0.88 && lineas.length * size * 1.05 <= h * 0.9) || size < 60) break; size -= 6; }
    lineas.forEach((l, j) => c.fillText(l, w / 2, h / 2 + (j - (lineas.length - 1) / 2) * size * 1.02 + 8));
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.7 }));
  pl.position.z = 0.055; g.add(pl);
  g.userData.ancho = W;
  return g;
}

export async function chat(ctx) {
  const { scene, camera } = stage({ top: "#ffb48f", bottom: "#ffe7cf", fog: "#ffd9bf", fogNear: 16, fogFar: 40, keyColor: "#ffe4c4", key: 2.7, keyPos: [3, 9, 7], rimColor: "#9fd0ff", rim: 1.0, rimPos: [-5, 5, -6], hemiTop: "#ffe6d6", hemiBottom: "#6a4a3a", hemi: 0.62, shadowSize: 7, fov: 40 });
  // Suelo partido: la casa de ella (madera) y la calle de él (baldosas).
  scene.add(at(mesh(new THREE.PlaneGeometry(60, 40).rotateX(-PI / 2), mat("#e9d6b8", { r: 0.92 })), 0, -0.002, 0));
  scene.add(at(mesh(new THREE.BoxGeometry(8, 0.02, 16), mat("#cf9a68", { r: 0.85 })), -4.0, 0.0, 3.5));
  for (let x = -7.8; x < 0; x += 0.42) scene.add(at(mesh(new THREE.BoxGeometry(0.015, 0.004, 16), mat("#b47f50", { r: 0.9 }), false), x, 0.012, 3.5));
  scene.add(at(mesh(new THREE.BoxGeometry(8, 0.02, 16), mat("#eadcc4", { r: 0.9 })), 4.0, 0.0, 3.5));
  for (let x = 0.6; x < 8; x += 0.8) scene.add(at(mesh(new THREE.BoxGeometry(0.02, 0.004, 16), mat("#d6c3a3", { r: 0.9 }), false), x, 0.012, 3.5));
  for (let z = -4.2; z < 11.5; z += 0.8) scene.add(at(mesh(new THREE.BoxGeometry(8, 0.004, 0.02), mat("#d6c3a3", { r: 0.9 }), false), 4.0, 0.012, z));
  // Lado de ella: pared rosa con ventana y cuadro, sofá, lámpara y alfombra.
  scene.add(at(mesh(G.box(8, 6.5, 0.3, 0.05), mat("#f4b9c4", { r: 0.85 })), -4.0, 3.25, -3.6));
  scene.add(at(mesh(G.box(8.02, 0.3, 0.36, 0.05), mat("#fbf6ee", { r: 0.85 })), -4.0, 0.15, -3.45));
  scene.add(at(mesh(G.box(1.5, 1.2, 0.06, 0.04), mat("#fbf6ee", { r: 0.8 })), -3.6, 2.4, -3.43));
  scene.add(at(mesh(G.box(1.3, 1.0, 0.04, 0.03), mat("#8fd0ea", { r: 0.5 })), -3.6, 2.4, -3.39));
  scene.add(at(mesh(G.box(0.8, 0.6, 0.05, 0.02), mat("#3fae9f", { r: 0.7 })), -1.5, 2.6, -3.42));
  const sofa = new THREE.Group(); sofa.position.set(-3.2, 0, -2.7); scene.add(sofa);
  const tela = mat("#3fae9f", { r: 0.85 });
  sofa.add(at(mesh(G.box(2.2, 0.45, 0.9, 0.12), tela), 0, 0.33, 0));
  sofa.add(at(mesh(G.box(2.2, 0.7, 0.3, 0.12), tela), 0, 0.75, -0.32));
  for (const s of [-1, 1]) sofa.add(at(mesh(G.box(0.3, 0.6, 0.9, 0.12), tela), s * 1.1, 0.45, 0));
  sofa.add(at(mesh(G.box(0.5, 0.35, 0.18, 0.08), mat("#ffd166", { r: 0.8 })), -0.5, 0.72, -0.1));
  const lamparaLuz = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffcf7a", emissiveIntensity: 0.9, roughness: 0.5 });
  scene.add(at(mesh(G.cyl(0.03, 0.03, 1.5, 10), mat("#2a2b31", { r: 0.6 })), -2.2, 0.75, -2.9));
  scene.add(at(mesh(G.cyl(0.18, 0.3, 0.36, 24), lamparaLuz, false), -2.2, 1.6, -2.9));
  scene.add(at(mesh(G.cyl(0.2, 0.2, 0.03, 20), mat("#2a2b31", { r: 0.6 })), -2.2, 0.015, -2.9));
  scene.add(at(mesh(G.box(2.2, 0.015, 1.4, 0.01), mat("#e9876a", { r: 0.95 })), -2.0, 0.015, 0.9));
  { const mc = maceta({ semilla: 5, alto: 0.5, radio: 0.28, largo: 0.8 }); mc.position.set(-4.0, 0, -1.0); scene.add(mc); }
  // Lado de él: fachada celeste, palmera, la moto.
  { const e = edificioDeco({ color: "celeste", ancho: 4.6, alto: 5.6, fondo: 1.4, pisos: 4 }); e.position.set(3.0, 0, -4.4); scene.add(e); }
  { const e = edificioDeco({ color: "crema", ancho: 3.0, alto: 4.6, fondo: 1.4, pisos: 3 }); e.position.set(6.6, 0, -4.6); scene.add(e); }
  { const p = palmera({ alto: 3.4, semilla: 21 }); p.position.set(3.4, 0, -2.6); scene.add(p); }
  const mt = moto(); mt.position.set(2.6, 0, -2.0); mt.rotation.y = -1.25; scene.add(mt); mt.add(blob(1.0, 0.22));
  // Primer plano (llena la parte de abajo): mesita con planta y taza (ella),
  // cono con cajas (él), una alfombra redonda, plantas y un buzón.
  scene.add(at(mesh(G.cyl(1.1, 1.1, 0.02, 40), mat("#ffd166", { r: 0.95 })), -1.4, 0.012, 2.6));
  { const m = taburete(0.55, { ancho: 0.7, fondo: 0.5, color: "#e0b07a" }); m.position.set(-1.25, 0, 2.7); scene.add(m); const mc = maceta({ semilla: 8, alto: 0.3, radio: 0.17, largo: 0.45 }); mc.position.set(-1.37, 0.55, 2.7); scene.add(mc); scene.add(at(mesh(G.cyl(0.07, 0.06, 0.14, 16), mat("#fbf6ee", { r: 0.7 })), -1.05, 0.62, 2.72)); }
  { const mc = maceta({ semilla: 31, alto: 0.6, radio: 0.36, largo: 1.0, hojas: 8 }); mc.position.set(-2.2, 0, 3.6); scene.add(mc); }
  { const cono = new THREE.Group(); cono.position.set(1.65, 0, 2.5); scene.add(cono); cono.add(at(mesh(new THREE.ConeGeometry(0.2, 0.6, 20), mat(DRC.naranja, { r: 0.55 })), 0, 0.33, 0)); cono.add(at(mesh(G.cyl(0.14, 0.17, 0.08, 20), mat("#ffffff", { r: 0.5 })), 0, 0.3, 0)); cono.add(at(mesh(G.box(0.5, 0.05, 0.5, 0.02), mat(DRC.naranja, { r: 0.55 })), 0, 0.025, 0));
    const cj1 = caja({ ancho: 0.5, alto: 0.36, fondo: 0.4 }); cj1.position.set(1.0, 0, 2.8); cj1.rotation.y = 0.3; scene.add(cj1); const cj2 = caja({ ancho: 0.4, alto: 0.3, fondo: 0.34 }); cj2.position.set(1.05, 0.362, 2.78); cj2.rotation.y = -0.1; scene.add(cj2); }
  { const bz = new THREE.Group(); bz.position.set(2.2, 0, 3.6); scene.add(bz); bz.add(at(mesh(G.box(0.12, 0.9, 0.12, 0.03), mat("#3a3b42", { r: 0.6 })), 0, 0.45, 0)); bz.add(at(mesh(G.box(0.6, 0.42, 0.42, 0.1), mat("#3f8fd8", { r: 0.6 })), 0, 1.05, 0)); bz.add(at(mesh(G.box(0.36, 0.04, 0.02, 0.01), mat("#1b1c21", { r: 0.6 })), 0, 1.12, 0.215)); }
  // Dueños, cada uno bajo su teléfono (que flota sobre su cabeza).
  // Teléfonos un poco más separados: entre los dos cabe un muro ancho.
  const XP = 0.95;
  const cl = clienta(); cl.position.set(-XP, 0, -0.75); cl.rotation.y = 0.28; scene.add(cl);
  const co = conductor({ casco: true, visorAbierto: 1 }); co.position.set(XP, 0, -0.75); co.rotation.y = -0.28; scene.add(co);
  for (const m of [cl, co]) m.add(blob(0.42, 0.35));
  // Teléfonos grandes (un poco más bajos de lo normal: caben sobre las cabezas).
  const ESC = 2.1, ESCY = 0.72, YTEL = 2.5;
  const telA = telefono({ ancho: 0.56 }), telB = telefono({ ancho: 0.56 });
  for (const [tl, s] of [[telA, -1], [telB, 1]]) { tl.scale.set(ESC, ESC * ESCY, ESC); tl.position.set(s * XP, YTEL, -0.2); tl.rotation.y = -s * 0.04; scene.add(tl); }
  // Pantallas propias (letra grande: 40 px o más en el video).
  const PW = 0.56 - 0.075, PH = 0.56 * 1.95 - 0.09, CW = 512, CH = Math.round((512 * PH * ESCY) / PW);
  const FT = 80, LH = 84, Y0 = 174; // ronda 3: 36 px bajo la cabecera (el globo que sale no la pisa)
  const medir = document.createElement("canvas").getContext("2d");
  function forma(texto) { medir.font = `700 ${FT}px Poppins`; const lineas = partir2(medir, texto, CW - 108); return { lineas, bh: 36 + lineas.length * LH, bw: Math.min(CW - 40, Math.max(...lineas.map((l) => medir.measureText(l).width)) + 56) }; }
  function pantallaChat(tl, nombre, inicial) {
    const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.7 }));
    pl.position.set(0, (0.56 * 1.95) / 2, 0.035 + 0.006); tl.add(pl);
    let clave = "";
    pl.userData.dibujar = (globos) => {
      const k = JSON.stringify(globos); if (k === clave) return; clave = k;
      const c = cv.getContext("2d");
      c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, CW, CH);
      // Cabecera: solo el nombre («en línea» no se leía a 40 px y se quitó).
      // El nombre, centrado y grande (sin el círculo de iniciales: no cabía a 40 px).
      c.fillStyle = "#17181c"; c.fillRect(0, 0, CW, 138);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.letterSpacing = "-3px"; let fn = 92; c.font = `700 ${fn}px Poppins`; while (c.measureText(nombre).width > CW - 20 && fn > 40) { fn -= 2; c.font = `700 ${fn}px Poppins`; }
      c.fillText(nombre, CW / 2, 74); c.textAlign = "left"; c.letterSpacing = "0px";
      let y = Y0;
      c.font = `700 ${FT}px Poppins`;
      for (const gb of globos) {
        const kk = clamp(gb.k); if (kk <= 0) continue;
        const { lineas, bh, bw } = forma(gb.texto);
        const x = gb.mio ? CW - 20 - bw : 20;
        c.save(); const ox = gb.mio ? x + bw : x; c.translate(ox, y); const e = E.outBack(kk); c.scale(e, e); c.translate(-ox, -y);
        c.globalAlpha = clamp(kk * 2);
        c.fillStyle = gb.mio ? DRC.naranja : "#ffffff"; roundRect(c, x, y, bw, bh, 38); c.fill();
        if (!gb.mio) { c.strokeStyle = "rgba(0,0,0,0.14)"; c.lineWidth = 4; c.stroke(); }
        c.fillStyle = gb.mio ? "#ffffff" : "#1b1c21"; c.textBaseline = "middle"; c.font = `700 ${FT}px Poppins`;
        lineas.forEach((l, j) => c.fillText(l, x + 28, y + 18 + LH / 2 + j * LH + 4));
        c.restore();
        y += (bh + 22) * E.out(kk);
      }
      tex.needsUpdate = true;
    };
    pl.userData.dibujar([]);
    return pl;
  }
  // Ronda 3 (auditor v3): cada teléfono lleva el nombre de quien está debajo
  // (antes era el del otro, como en los chats, y se leía al revés). El de la
  // izquierda es el de la clienta: ella escribe «¿Recoges hoy?» y «¡Gracias!».
  const scrA = pantallaChat(telA, "Clienta", "C"), scrB = pantallaChat(telB, "Conductor", "DR");
  // El muro del intermediario: una pared gris ancha con un mostrador abajo y
  // un letrero gris con un candado. Separa a los dos; con «sin» (38.11) se
  // hunde en 0.5 s. Ronda 3 (auditor v3): sin «%» (la app sí cobra el 15 %,
  // escena 9) y más bajo (2.9 m): los globos lo saltan por debajo de las
  // cabeceras de los teléfonos.
  const muro = new THREE.Group(); scene.add(muro);
  const gris = mat("#8b8e96", { r: 0.85 }), gris2 = mat("#6a6d75", { r: 0.8 }), gris3 = mat("#a3a6ad", { r: 0.85 });
  const MZ = -0.5, MD = 0.9, MH = 2.9, MW = 0.56, BW = 0.6, BH = 1.12; // las manos de los dos quedan a más de 4 cm
  muro.add(at(mesh(G.box(MW, MH, MD, 0.05), gris), 0, MH / 2, MZ));
  muro.add(at(mesh(G.box(MW + 0.04, 0.14, MD + 0.06, 0.04), gris2), 0, MH + 0.02, MZ));
  // Mostrador de abajo (más ancho), con su tapa.
  muro.add(at(mesh(G.box(BW, BH, MD, 0.05), gris3), 0, BH / 2, MZ));
  muro.add(at(mesh(G.box(BW, 0.08, MD + 0.06, 0.03), gris2), 0, BH + 0.02, MZ));
  const vz = MZ + MD / 2;
  // Ventanilla con persiana cerrada en el mostrador.
  muro.add(at(mesh(G.box(0.46, 0.5, 0.04, 0.02), gris2), 0, 0.68, vz + 0.02));
  for (let i = 0; i < 5; i++) muro.add(at(mesh(new THREE.BoxGeometry(0.4, 0.03, 0.02), mat("#585b63", { r: 0.8 }), false), 0, 0.5 + i * 0.09, vz + 0.045));
  // Letrero gris con un candado cerrado (barrera, sin cifras).
  const YL = MH - 0.72;
  { const tx = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = "#5d6068"; roundRect(c, 8, 8, w - 16, h - 16, 56); c.fill();
      c.strokeStyle = "#e9eaee"; c.lineWidth = 22; c.lineCap = "round"; c.beginPath(); c.moveTo(88, 128); c.lineTo(88, 96); c.arc(128, 96, 40, PI, 0); c.lineTo(168, 128); c.stroke();
      c.fillStyle = "#e9eaee"; roundRect(c, 64, 118, 128, 96, 18); c.fill();
      c.fillStyle = "#5d6068"; c.beginPath(); c.arc(128, 156, 13, 0, PI * 2); c.fill(); c.fillRect(122, 160, 12, 30);
    });
    muro.add(at(mesh(G.box(0.48, 0.48, 0.05, 0.06), gris2), 0, YL, vz + 0.02));
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pl.position.set(0, YL, vz + 0.05); muro.add(pl); }
  // Franjas de barrera (gris claro y oscuro) arriba del letrero.
  for (let i = 0; i < 3; i++) muro.add(at(mesh(G.box(MW, 0.08, 0.03, 0.01), i % 2 ? gris3 : gris2), 0, MH - 0.32 + i * 0.1, vz + 0.02));
  muro.traverse((x) => { if (x.isMesh) x.castShadow = true; });
  const ranura = at(mesh(new THREE.BoxGeometry(BW + 0.06, 0.004, MD + 0.06), mat("#6f7177", { r: 0.9 }), false), 0, 0.006, MZ); scene.add(ranura);
  const polvo = sparkles(36, "#d8c6aa", 0.16, 9); scene.add(polvo); polvo.material.blending = THREE.NormalBlending; polvo.material.opacity = 0.0;
  // Camino directo (se dibuja con el último globo).
  const camino = new THREE.Group(); scene.add(camino);
  // Globos que viajan.
  const MSG = [
    { txt: "¿Recoges hoy?", de: "A", sale: 36.0, vuela: [36.2, 36.95], llega: 36.95, arco: 1 },
    { txt: "¡Voy en camino!", de: "B", sale: 37.15, vuela: [37.35, 38.05], llega: 38.05, arco: 1 },
    { txt: "¡Gracias!", de: "A", sale: 38.75, vuela: [38.95, 39.45], llega: 39.45, arco: 0 },
  ];
  const g3 = MSG.map((m) => { const g = globo3d(m.txt, true); scene.add(g); return g; });
  // Dónde queda cada globo en cada pantalla (mismo orden en las dos).
  const slots = []; { let y = Y0; for (const m of MSG) { const f = forma(m.txt); slots.push({ y, ...f }); y += f.bh + 22; } }
  const enPantalla = (tl, cx, cy) => { tl.updateMatrixWorld(true); return tl.localToWorld(V((cx / CW - 0.5) * PW, (0.56 * 1.95) / 2 + (0.5 - cy / CH) * PH, 0.07)); };
  const anchoMundo = (bw) => (bw / CW) * PW * ESC;
  // Los globos viajan a la altura del cuerpo de los teléfonos (debajo de las
  // cabeceras, que empiezan en y 3.81) y saltan el muro (arriba en 2.99),
  // cerca del plano de los teléfonos (z 0.25: más adelante se verían más arriba).
  const YALTO = 3.32, ZV = 0.25;
  const linea = mesh(new THREE.BoxGeometry(1, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(DRC.naranja).multiplyScalar(1.6), transparent: true, opacity: 0.9 }), false);
  camino.add(linea);
  const T = { muro: [38.11, 38.61] };
  const bob = (t, s) => Math.sin(t * 1.6 + s) * 0.025;
  function update(t) {
    telA.position.y = YTEL + bob(t, 0); telB.position.y = YTEL + bob(t, 1.7);
    // Pantallas: cada una con lo enviado (naranja, derecha) y lo recibido.
    const gA = [], gB = [];
    for (const m of MSG) {
      const kS = seg(t, m.sale, m.sale + 0.3), kR = seg(t, m.llega - 0.05, m.llega + 0.25);
      if (m.de === "A") { gA.push({ texto: m.txt, mio: true, k: kS }); gB.push({ texto: m.txt, mio: false, k: kR }); }
      else { gB.push({ texto: m.txt, mio: true, k: kS }); gA.push({ texto: m.txt, mio: false, k: kR }); }
    }
    const fq = (a) => a.filter((x) => x.k > 0).map((x) => ({ ...x, k: Math.round(x.k * 30) / 30 }));
    scrA.userData.dibujar(fq(gA)); scrB.userData.dibujar(fq(gB));
    // Globos en vuelo: salen del globo de la pantalla que envía y entran en
    // el lugar de ese mensaje en la otra pantalla (encogiéndose a su tamaño).
    MSG.forEach((m, i) => {
      const g = g3[i], k = clamp((t - m.vuela[0]) / (m.vuela[1] - m.vuela[0]));
      g.visible = t > m.vuela[0] - 0.05 && t < m.vuela[1] + 0.02;
      if (!g.visible) return;
      const sl = slots[i], cy = sl.y + sl.bh / 2;
      const A = enPantalla(m.de === "A" ? telA : telB, CW - 20 - sl.bw / 2, cy), B = enPantalla(m.de === "A" ? telB : telA, 20 + sl.bw / 2, cy);
      const e = E.inOut(k);
      if (m.arco > 0) {
        // Sube, cruza por encima del muro y baja al otro (nunca pasa delante del muro).
        const cam = new THREE.CatmullRomCurve3([A, V(A.x * 0.6, YALTO, ZV), V(0, YALTO + 0.04, ZV), V(B.x * 0.6, YALTO, ZV), B], false, "centripetal");
        g.position.copy(cam.getPoint(e));
      } else g.position.lerpVectors(A, B, e);
      const fin = anchoMundo(sl.bw) / g.userData.ancho;
      const crece = seg(t, m.vuela[0] - 0.05, m.vuela[0] + 0.2, E.out), encoge = seg(t, m.vuela[1] - 0.25, m.vuela[1], E.inOut);
      // El último cruza recto a la altura de su renglón: no pasa de su tamaño (no tapa los de arriba).
      const tope = m.arco > 0 ? Math.min(0.6, fin * 1.05) : fin;
      g.scale.setScalar(Math.max(0.001, lerp(fin, tope, crece) * lerp(1, fin / tope, encoge)));
      if (t > m.vuela[1] - 0.06) g.scale.multiplyScalar(Math.max(0.001, 1 - seg(t, m.vuela[1] - 0.06, m.vuela[1] + 0.02)));
      g.rotation.z = 0;
    });
    // Muro: se hunde en el piso en 0.5 s (acelera; un tirón chico al empezar)
    // y desaparece; queda la ranura y una nube de polvo.
    const km = seg(t, ...T.muro, E.in), tiron = Math.sin(clamp((t - T.muro[0] + 0.12) / 0.12) * PI) * 0.04;
    muro.position.y = -(MH + 0.25) * km + tiron; muro.visible = km < 0.999;
    const kp = clamp((t - T.muro[0] - 0.05) / 0.9);
    polvo.visible = kp > 0 && kp < 1;
    const pa = polvo.geometry.attributes.position;
    polvo.userData.seeds.forEach(([a, b, c, d], i) => { pa.setXYZ(i, (a - 0.5) * 1.5 * (0.4 + E.out(kp)), 0.05 + b * 0.6 * E.out(kp), MZ + (c - 0.5) * MD); });
    pa.needsUpdate = true; polvo.material.opacity = 0.7 * (1 - kp);
    // Camino directo naranja: un puente corto entre los dos teléfonos.
    const kl = seg(t, 38.95, 39.45, E.inOut), pA = V(-0.36, YTEL + 0.06, -0.05), pB = V(0.36, YTEL + 0.06, -0.05);
    camino.visible = kl > 0.001;
    linea.scale.set(Math.max(0.001, pA.distanceTo(pB) * kl), 1, 1);
    linea.position.lerpVectors(pA, pA.clone().lerp(pB, kl), 0.5);
    // Dueños: miran su teléfono (arriba), parpadean y sonríen al recibir.
    const sonrA = seg(t, 38.05, 38.4), sonrB = Math.max(seg(t, 36.95, 37.3), seg(t, 39.45, 39.8));
    // Ronda 3 (auditor v3: brazos colgando 4 s): cada uno mira su teléfono,
    // asiente cuando le llega un mensaje, respira y cambia el peso de pie.
    const wA = peso(t, 0), wB = peso(t, 2.1);
    cl.pose({ shLz: 0.16 + 0.5 * wA, shRz: 0.11, /* el brazo del lado del muro, quieto y pegado al cuerpo */ shLx: 0.05 * Math.sin(t * 1.2), shRx: -0.04 * Math.sin(t * 1.05 + 1), elL: -0.3 - 0.06 * Math.sin(t * 1.2 + 0.5), elR: -0.25, lean: wA, side: -1.3 * wA,
      nod: -0.3 + asiente(t, 36.1, 0.12) + asiente(t, 38.12), look: 0.05 + 0.08 * seg(t, 38.2, 38.9), turn: Math.sin(t * 1.3) * 0.03, blink: blinkAt(t, 3), smile: 1 + 0.3 * sonrA });
    respira(cl, t, 0); apoyar(cl, 0);
    co.pose({ shLz: 0.11, /* el brazo del lado del muro, quieto y pegado al cuerpo */ shRz: 0.16 - 0.5 * wB, shLx: -0.04 * Math.sin(t * 1.1 + 2), shRx: 0.05 * Math.sin(t * 1.25), elL: -0.25, elR: -0.32 - 0.06 * Math.sin(t * 1.25 + 0.4), lean: wB, side: -1.3 * wB,
      nod: -0.3 + asiente(t, 37.0) + asiente(t, 39.5), look: -0.05 - 0.08 * seg(t, 38.2, 38.9), turn: Math.sin(t * 1.1 + 1) * 0.03, blink: blinkAt(t, 1), smile: 1 + 0.3 * sonrB });
    respira(co, t, 1.3); apoyar(co, 0);
    // Cámara: frente, a media altura; se acerca despacio.
    const kc = seg(t, 35.4, 40.0, E.inOut);
    const golpe = t > T.muro[1] ? Math.sin((t - T.muro[1]) * 45) * 0.018 * (1 - clamp((t - T.muro[1]) / 0.3)) : 0;
    // Ronda 3: el subtítulo bajó a y 1400; la cámara baja 0.6 m y se aleja
    // 0.45 m (la imagen sube ~170 px) para que los pies queden arriba de 1380.
    camera.position.set(0.1 + Math.sin(t * 0.5) * 0.03, 1.78 + golpe, lerp(9.55, 9.25, kc));
    camera.lookAt(0.1, 1.55, -0.2);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.chat = { THREE, scene, camera, cl, co, telA, telB, muro, g3, mt, scrA, scrB, CH, PW, PH };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// =====================================================================
// Escena 8 · local (39.86 a 48.46)
// =====================================================================
function guirnalda(n, ancho) {
  const g = new THREE.Group();
  const mats = [];
  const cable = mesh(new THREE.BoxGeometry(ancho, 0.012, 0.012), mat("#2a2b31", { r: 0.7 }), false); g.add(cable);
  for (let i = 0; i < n; i++) {
    const x = -ancho / 2 + (i + 0.5) * (ancho / n), y = -0.06 * Math.sin(((i + 0.5) / n) * PI);
    const m = new THREE.MeshStandardMaterial({ color: ["#ffe08a", "#ffb37a", "#fff1c8"][i % 3], emissive: ["#ffcf5a", "#ff9a4a", "#ffe6a0"][i % 3], emissiveIntensity: 0, roughness: 0.5 });
    g.add(at(mesh(G.sph(0.045, 10), m, false), x, y - 0.05, 0)); mats.push(m);
  }
  g.userData.mats = mats;
  return g;
}
// Iconos de las tiendas del barrio (sin letras).
function dibujoTienda(c, icono, x, y, r, tinta) {
  c.save(); c.translate(x, y); c.fillStyle = tinta; c.strokeStyle = tinta; c.lineCap = "round"; c.lineJoin = "round";
  if (icono === "cafe") {
    c.beginPath(); c.moveTo(-r * 0.75, -r * 0.2); c.lineTo(r * 0.55, -r * 0.2); c.lineTo(r * 0.42, r * 0.75); c.lineTo(-r * 0.62, r * 0.75); c.closePath(); c.fill();
    c.lineWidth = r * 0.16; c.beginPath(); c.arc(r * 0.62, r * 0.2, r * 0.26, -PI / 2, PI / 2); c.stroke();
    c.lineWidth = r * 0.12; for (const dx of [-0.35, 0, 0.35]) { c.beginPath(); c.moveTo(dx * r, -r * 0.4); c.bezierCurveTo(dx * r - r * 0.18, -r * 0.6, dx * r + r * 0.18, -r * 0.75, dx * r, -r * 0.95); c.stroke(); }
  } else if (icono === "flor") {
    c.fillStyle = "#3f8a44"; c.fillRect(-r * 0.06, 0, r * 0.12, r * 0.95);
    c.fillStyle = tinta; for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.42, -r * 0.2 + Math.sin(a) * r * 0.42, r * 0.3, r * 0.3, 0, 0, PI * 2); c.fill(); }
    c.fillStyle = "#ffd166"; c.beginPath(); c.arc(0, -r * 0.2, r * 0.26, 0, PI * 2); c.fill();
  } else if (icono === "pan") {
    c.beginPath(); c.ellipse(0, r * 0.1, r * 0.95, r * 0.55, -0.15, 0, PI * 2); c.fill();
    c.strokeStyle = "#fbf6ee"; c.lineWidth = r * 0.12; for (const dx of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(dx * r - r * 0.12, r * 0.38); c.lineTo(dx * r + r * 0.16, -r * 0.18); c.stroke(); }
  } else if (icono === "cruz") {
    c.fillStyle = "#3fae6b"; const a = r * 0.34; c.fillRect(-a, -r * 0.95, a * 2, r * 1.9); c.fillRect(-r * 0.95, -a, r * 1.9, a * 2);
  }
  c.restore();
}
function tiendaBarrio(o) {
  const e = edificioDeco({ color: o.color, ancho: o.ancho ?? 2.2, alto: o.alto ?? 2.4, fondo: 1.4, pisos: o.pisos ?? 1, luz: 0.05 });
  const vit = [];
  e.traverse((x) => { if (x.isMesh && x.material.emissive && x.material.emissive.getHex() !== 0 && x.material.color.getHexString() === "ffe3a8") vit.push(x.material); });
  // Letrero con un dibujo (taza, flor, pan, cruz): la palabra no cabía a
  // 40 px en el ancho de la tienda, así que se cambió por un icono.
  const SW = 0.82, SH = 0.62;
  const tex = canvasTex(512, Math.round((512 * SH) / SW), (c, w, h) => { c.fillStyle = "#fbf6ee"; roundRect(c, 4, 4, w - 8, h - 8, 60); c.fill(); dibujoTienda(c, o.icono, w / 2, h / 2, h * 0.4, o.tinta ?? "#e2557a"); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  sg.position.set(o.dxLetrero ?? 0, 1.68, 0.7 + 0.32); e.add(sg);
  const gu = guirnalda(9, (o.ancho ?? 2.2) - 0.2); gu.position.set(0, 1.3, 0.7 + 0.42); e.add(gu);
  e.userData.vit = vit; e.userData.gu = gu.userData.mats;
  return e;
}
// Vecinos: cada uno con su peinado, su ropa y su tono (no son la clienta).
function vecino(o) {
  return toy({ shirt: o.camisa, pants: o.pantalon, shoes: o.zapatos ?? "#3a2f2a", belt: o.cinto ?? "#5a3b24", hair: o.pelo, hairColor: o.colorPelo, skin: o.piel, skin2: o.piel2, beard: o.barba, beardColor: o.colorBarba, glasses: o.lentes, sleeve: o.manga });
}
export async function local(ctx) {
  const { scene, camera } = stage({ top: "#ff8f7a", bottom: "#ffd9a6", fog: "#f7c7a6", fogNear: 34, fogFar: 85, keyColor: "#ffd6a8", key: 2.8, keyPos: [-4, 8, 7], rimColor: "#ffd2b0", rim: 1.0, rimPos: [5, 5, -6], hemiTop: "#ffe0d0", hemiBottom: "#6a4a3a", hemi: 0.62, shadowSize: 10, fov: 29 });
  scene.add(at(mesh(new THREE.PlaneGeometry(80, 50).rotateX(-PI / 2), mat("#e7d2b2", { r: 0.92 })), 0, -0.002, -1));
  // Cielo de atardecer al fondo (telón pintado, sin niebla) con la silueta de
  // la ciudad lejana y palmeras.
  { const cielo = canvasTex(1024, 1024, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "#8f7fd0"); gr.addColorStop(0.3, "#d98ab4"); gr.addColorStop(0.55, "#ff9c86"); gr.addColorStop(0.78, "#ffbf86"); gr.addColorStop(1, "#ffdca0");
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      const so = c.createRadialGradient(w * 0.455, h * 0.66, 0, w * 0.455, h * 0.66, w * 0.03);
      so.addColorStop(0, "rgba(255,246,214,1)"); so.addColorStop(0.32, "rgba(255,232,170,0.95)"); so.addColorStop(0.34, "rgba(255,214,150,0.5)"); so.addColorStop(1, "rgba(255,200,140,0)");
      c.fillStyle = so; c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,226,214,0.55)";
      for (const [x, y, r] of [[0.43, 0.47, 0.008], [0.445, 0.465, 0.011], [0.46, 0.472, 0.007], [0.535, 0.56, 0.007], [0.55, 0.553, 0.01], [0.565, 0.56, 0.007], [0.47, 0.4, 0.006], [0.485, 0.395, 0.009], [0.52, 0.43, 0.008]]) { c.beginPath(); c.ellipse(x * w, y * h, r * w * 1.6, r * h * 0.55, 0, 0, PI * 2); c.fill(); }
    });
    const telon = new THREE.Mesh(new THREE.PlaneGeometry(90, 20), new THREE.MeshBasicMaterial({ map: cielo, fog: false, toneMapped: false }));
    telon.position.set(0, 8, -18.8); scene.add(telon);
    // Ciudad lejana (siluetas lilas) y palmeras recortadas contra el cielo.
    const lila = new THREE.MeshBasicMaterial({ color: "#b98aa8", fog: false, toneMapped: false }), lila2 = new THREE.MeshBasicMaterial({ color: "#a77c9e", fog: false, toneMapped: false });
    const r = prng(41);
    for (let x = -40; x < 40;) { const w = 1.4 + r() * 2.2, h = 0.9 + r() * 2.2; const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), r() > 0.5 ? lila : lila2); b.position.set(x + w / 2, h / 2 - 0.5, -18.6); scene.add(b); x += w + 0.2 + r() * 0.8; }
    const palmaM = new THREE.MeshBasicMaterial({ color: "#8f6a8f", fog: false, toneMapped: false });
    for (const x of [-5.6, -3.1, 5.2, 6.9]) {
      const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3.6), palmaM); tr.position.set(x, 1.3, -18.5); tr.rotation.z = 0.05 * Math.sin(x); scene.add(tr);
      for (let k = 0; k < 6; k++) { const hj = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.24), palmaM); const a = (k / 6) * PI * 2; hj.position.set(x + Math.cos(a) * 0.6, 3.1 + Math.sin(a) * 0.17 - Math.abs(Math.cos(a)) * 0.2, -18.5); hj.rotation.z = Math.atan2(Math.sin(a) * 0.17 - Math.abs(Math.cos(a)) * 0.2, Math.cos(a) * 0.6); scene.add(hj); }
    }
  }
  // Barrio: calle diagonal con tiendas del lado de atrás.
  const B = new THREE.Group(); B.rotation.y = 0.32; scene.add(B);
  const ca = calle({ largo: 18, ancho: 3.0, acera: 1.4 }); B.add(ca);
  B.add(at(mesh(G.box(18, 0.1, 6, 0.02), mat("#efe0c8", { r: 0.9 })), 0, 0.05, -5.75));
  const zT = -2.94 - 0.7 - 0.25;
  const tiendas = [
    tiendaBarrio({ color: "rosa", letrero: "Café", icono: "cafe", tinta: "#8a5a3c", ancho: 2.1, alto: 2.4, dxLetrero: 0.6 }),
    tiendaBarrio({ color: "menta", letrero: "Flores", icono: "flor", tinta: "#e2557a", ancho: 2.1, alto: 2.6, pisos: 2, dxLetrero: 0.6 }),
    null,
    tiendaBarrio({ color: "crema", letrero: "Panadería", icono: "pan", tinta: "#d98a3a", ancho: 2.3, alto: 2.4, dxLetrero: -0.62 }),
    tiendaBarrio({ color: "celeste", letrero: "Farmacia", icono: "cruz", tinta: "#ef7d5a", ancho: 2.1, alto: 2.8, pisos: 2, dxLetrero: -0.6 }),
  ];
  const XS = [-4.6, -2.3, 0, 2.4, 4.75];
  tiendas.forEach((e, i) => { if (e) { e.position.set(XS[i], 0.1, zT); B.add(e); } });
  // El local de Delivery Rush (carbón, toldo naranja, logo que se enciende).
  const dr = new THREE.Group(); dr.position.set(XS[2], 0.1, zT); B.add(dr);
  dr.add(at(mesh(G.box(2.2, 2.5, 1.4, 0.1), mat("#24252b", { r: 0.75 })), 0, 1.25, 0));
  dr.add(at(mesh(G.box(2.28, 0.14, 1.48, 0.05), mat("#3a3b42", { r: 0.7 })), 0, 2.55, 0));
  dr.add(at(mesh(G.box(2.26, 0.2, 1.46, 0.05), mat(DRC.naranja, { r: 0.6 })), 0, 0.1, 0));
  const vDR = new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: 0.05, roughness: 0.4 });
  for (const s of [-1, 1]) dr.add(at(mesh(G.box(0.62, 0.62, 0.04, 0.03), vDR), s * 0.68, 0.7, 0.71));
  dr.add(at(mesh(G.box(0.5, 0.95, 0.05, 0.03), mat(DRC.naranja2, { r: 0.6 })), 0, 0.58, 0.71));
  const toldo = at(mesh(G.box(2.2, 0.06, 0.45, 0.025), mat(DRC.naranja, { r: 0.6 })), 0, 1.3, 0.9); toldo.rotation.x = 0.3; dr.add(toldo);
  const logoM = new THREE.MeshStandardMaterial({ map: ctx.logo, emissive: "#ffffff", emissiveMap: ctx.logo, emissiveIntensity: 0.05, roughness: 0.6, transparent: true });
  const placa = at(mesh(G.box(1.9, 0.86, 0.06, 0.04), mat("#141417", { r: 0.7 })), 0, 1.98, 0.72); dr.add(placa);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.83), logoM); logo.position.set(0, 1.98, 0.755); dr.add(logo);
  // Letrero «Negocio local» grande (letra de 40 px o más en el video), sobre
  // dos postes que salen del techo (no flota).
  const hechoTex = canvasTex(1024, 200, (c, w, h) => { c.fillStyle = DRC.naranja; roundRect(c, 6, 6, w - 12, h - 12, 90); c.fill(); c.fillStyle = "#ffffff"; c.font = "700 132px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Negocio local", w / 2, h / 2 + 8); });
  const hechoM = new THREE.MeshStandardMaterial({ map: hechoTex, emissive: "#ffffff", emissiveMap: hechoTex, emissiveIntensity: 0.0, roughness: 0.6, transparent: true });
  const HW = 3.3, HH = HW * 200 / 1024, HY = 2.62 + 0.3 + HH / 2;
  const hecho = new THREE.Group(); hecho.position.set(0, HY, 0.2); dr.add(hecho);
  hecho.add(new THREE.Mesh(new THREE.PlaneGeometry(HW, HH), hechoM));
  hecho.add(at(mesh(G.box(HW - 0.5, HH - 0.2, 0.06, 0.03), mat("#c95a24", { r: 0.7 })), 0, 0, -0.04));
  for (const sx of [-1, 1]) dr.add(at(mesh(G.cyl(0.04, 0.04, 0.42, 10), mat("#2a2b31", { r: 0.6 })), sx * 0.75, 2.62 + 0.18, 0.16));
  const guDR = guirnalda(9, 2.0); guDR.position.set(0, 1.58, 1.15); dr.add(guDR);
  // Palmeras, faroles, bancos y vecinos.
  for (const [x, z, h, sd] of [[-6.6, -2.6, 3.2, 3], [6.7, -2.6, 3.0, 14], [-6.5, 2.6, 3.3, 5], [-3.9, 2.6, 3.1, 23], [6.2, 2.6, 3.2, 8]]) { const p = palmera({ alto: h, semilla: sd }); p.position.set(x, 0.1, z); B.add(p); }
  const faroles = [];
  for (const [x, z] of [[-1.15, -2.95], [1.25, -2.95], [-3.45, -2.95], [-0.2, 2.1], [5.5, 2.1]]) {
    const f = new THREE.Group(); f.position.set(x, 0.1, z); B.add(f);
    f.add(at(mesh(G.cyl(0.05, 0.07, 2.2, 10), mat("#2a2b31", { r: 0.6 })), 0, 1.1, 0));
    const lm = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffcf7a", emissiveIntensity: 0.1, roughness: 0.5 });
    f.add(at(mesh(G.sph(0.17, 16), lm, false), 0, 2.32, 0)); faroles.push(lm);
  }
  const vecinos = [];
  // Vecinos: dos a la puerta de las tiendas (miran a la calle) y dos en la
  // acera de adelante (de perfil, mirando el barrio).
  // Dos vecinos en la plaza de adelante (debajo de la franja del subtítulo y
  // dentro del cuadro), cada uno con su peinado, su ropa y su tono.
  for (const [x, z, ry, o] of [
    [-1.6, 5.3, 0.45, { camisa: "#7bc96f", pantalon: "#2d3850", pelo: "tufts", colorPelo: "#2a1b12", piel: "#c98f62", piel2: "#b07a50" }],
    [-0.4, 6.9, 0.1, { camisa: "#9c7bd8", pantalon: "#5a4a6a", pelo: "wavy", colorPelo: "#d9d6d0", piel: "#a8714a", piel2: "#94603c", lentes: true, manga: "skin" }],
  ]) {
    const v = vecino(o); v.position.set(x, z > 3 ? 0.06 : 0.1, z); v.rotation.y = ry; v.userData.ry0 = ry; B.add(v); vecinos.push(v); v.add(blob(0.5, 0.3));
  }
  // Plaza del lado de acá: baldosas rosadas, mesas de café con sombrilla,
  // carrito de frutas, jardineras y un banco.
  B.add(at(mesh(G.box(18, 0.06, 6.5, 0.02), mat("#f1d4c0", { r: 0.9 })), 0, 0.03, 6.3));
  for (let x = -8.5; x < 9; x += 0.9) B.add(at(mesh(new THREE.BoxGeometry(0.02, 0.004, 6.4), mat("#dcb9a2", { r: 0.9 }), false), x, 0.062, 6.3));
  for (let z = 3.4; z < 9.5; z += 0.9) B.add(at(mesh(new THREE.BoxGeometry(18, 0.004, 0.02), mat("#dcb9a2", { r: 0.9 }), false), 0, 0.062, z));
  const lucesPlaza = [], plaza = [];
  for (const [x, z, c1] of [[-3.3, 4.9, "#3fae9f"], [0.2, 5.6, DRC.naranja], [-5.8, 5.8, "#e2557a"]]) {
    const m = new THREE.Group(); m.position.set(x, 0.06, z); B.add(m); plaza.push(m);
    m.add(at(mesh(G.cyl(0.42, 0.42, 0.05, 28), mat("#fbf6ee", { r: 0.7 })), 0, 0.74, 0));
    m.add(at(mesh(G.cyl(0.05, 0.08, 0.72, 12), mat("#2a2b31", { r: 0.6 })), 0, 0.36, 0));
    m.add(at(mesh(G.cyl(0.03, 0.03, 1.6, 8), mat("#fbf6ee", { r: 0.6 })), 0, 1.4, 0));
    const somb = at(mesh(new THREE.ConeGeometry(1.0, 0.42, 8, 1, true), mat(c1, { r: 0.7, side: THREE.DoubleSide })), 0, 2.15, 0); m.add(somb);
    for (const s of [-1, 1]) { const si = new THREE.Group(); si.position.set(s * 0.72, 0, 0.1); m.add(si); si.add(at(mesh(G.box(0.36, 0.05, 0.36, 0.02), mat("#e0b07a", { r: 0.8 })), 0, 0.45, 0)); si.add(at(mesh(G.box(0.36, 0.4, 0.05, 0.02), mat("#e0b07a", { r: 0.8 })), 0, 0.68, -s * 0 - 0.16)); for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) si.add(at(mesh(G.cyl(0.02, 0.02, 0.45, 6), mat("#9a6638", { r: 0.8 })), dx, 0.22, dz)); }
    const gu = guirnalda(8, 1.6); gu.position.set(0, 1.92, 0.62); m.add(gu); lucesPlaza.push(...gu.userData.mats);
    m.add(blob(0.9, 0.25));
  }
  { const cart = new THREE.Group(); cart.position.set(3.4, 0.06, 5.2); cart.rotation.y = -0.3; B.add(cart); plaza.push(cart);
    cart.add(at(mesh(G.box(1.4, 0.6, 0.8, 0.06), mat("#3fae9f", { r: 0.7 })), 0, 0.62, 0));
    for (const s of [-1, 1]) { const r = at(mesh(G.cyl(0.22, 0.22, 0.08, 20), mat("#2a2b31", { r: 0.6 })), s * 0.5, 0.22, 0.42); r.rotation.x = PI / 2; cart.add(r); }
    const fr = ["#ff8f3a", "#ffd166", "#e2557a", "#7bc96f"].map((c) => mat(c, { r: 0.6 }));
    for (let i = 0; i < 14; i++) cart.add(at(mesh(G.sph(0.1, 12), fr[i % 4]), -0.55 + (i % 7) * 0.18, 0.98, i < 7 ? -0.15 : 0.12));
    for (const s of [-1, 1]) cart.add(at(mesh(G.cyl(0.025, 0.025, 1.1, 8), mat("#fbf6ee", { r: 0.6 })), s * 0.62, 1.45, -0.3));
    const to = at(mesh(G.box(1.6, 0.06, 0.9, 0.03), mat("#fbf6ee", { r: 0.7 })), 0, 2.0, -0.1); to.rotation.x = 0.15; cart.add(to);
    cart.add(at(mesh(G.box(1.62, 0.16, 0.06, 0.02), mat("#e2557a", { r: 0.7 })), 0, 1.93, 0.35)); }
  for (const x of [-6.6, -4.6, -1.9, 1.1, 5.3, 7.2]) { const j = maceta({ semilla: Math.round(x * 13) + 90, alto: 0.4, radio: 0.3, color: "#e9876a", largo: 0.6 }); j.position.set(x, 0.06, 7.1); B.add(j); plaza.push(j); }
  // La torre de la gran corporación, al fondo: rascacielos de vidrio frío,
  // altísimo (sale del cuadro), con su vestíbulo y su puerta giratoria a nivel
  // de la calle, un logo genérico (un globo) y una ranura de monedas dorada que
  // se cierra con «bolsillos» (las monedas ya no van hacia ella).
  const torreG = new THREE.Group(); torreG.position.set(1.4, 0, -15.0); scene.add(torreG);
  const TW = 5.2, TH = 24, TD = 4.0, LW = 7.0, LH = 2.9, LD = 5.0, YP = 0.22;
  // Explanada gris con escalones.
  torreG.add(at(mesh(G.box(10, YP, 7.4, 0.03), mat("#8a8f98", { r: 0.85 })), 0, YP / 2, 0.6));
  torreG.add(at(mesh(G.box(8.4, 0.11, 0.5, 0.02), mat("#9ea3ab", { r: 0.85 })), 0, 0.055, 4.45));
  // Fachada de vidrio (textura de paneles; se apaga sin cambiar de forma).
  const vidrioTex = canvasTex(512, 1024, (c, w, h) => {
    c.fillStyle = "#33465f"; c.fillRect(0, 0, w, h);
    const cols = 8, filas = 22, pw = w / cols, ph = h / filas;
    for (let r = 0; r < filas; r++) for (let k = 0; k < cols; k++) {
      const g = c.createLinearGradient(k * pw, r * ph, (k + 1) * pw, (r + 1) * ph);
      g.addColorStop(0, "#bfe0ff"); g.addColorStop(0.55, "#8fb8e0"); g.addColorStop(1, "#6f98c4");
      c.fillStyle = g; c.fillRect(k * pw + 3, r * ph + 4, pw - 6, ph - 8);
    }
    c.fillStyle = "rgba(255,255,255,0.18)"; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(k * 110 - 80, h); c.lineTo(k * 110 + 40, 0); c.lineTo(k * 110 + 70, 0); c.lineTo(k * 110 - 50, h); c.fill(); }
  });
  vidrioTex.wrapS = vidrioTex.wrapT = THREE.RepeatWrapping;
  const vidrioM = new THREE.MeshStandardMaterial({ map: vidrioTex, emissive: "#ffffff", emissiveMap: vidrioTex, emissiveIntensity: 0.32, roughness: 0.35, metalness: 0.1 });
  const shaft = mesh(new THREE.BoxGeometry(TW, TH, TD), vidrioM); shaft.position.set(0, YP + LH + TH / 2, -0.4); torreG.add(shaft);
  const acero = mat("#9aa3ae", { r: 0.5, unique: true });
  for (const sx of [-1, 1]) torreG.add(at(mesh(G.box(0.24, TH, TD + 0.12, 0.04), acero), sx * (TW / 2 + 0.06), YP + LH + TH / 2, -0.4));
  for (let k = 0; k < 6; k++) torreG.add(at(mesh(new THREE.BoxGeometry(TW + 0.1, 0.12, 0.08), acero, false), 0, YP + LH + 2 + k * 3.6, -0.4 + TD / 2 + 0.03));
  // Vestíbulo: base de piedra oscura, vidrio, marquesina y puerta giratoria.
  torreG.add(at(mesh(G.box(LW, LH, LD, 0.06), mat("#4b525d", { r: 0.7 })), 0, YP + LH / 2, 0.1));
  const lobbyM = new THREE.MeshStandardMaterial({ color: "#cfe6fb", emissive: "#bfdcf7", emissiveIntensity: 0.45, roughness: 0.35 });
  const fz = 0.1 + LD / 2;
  for (const sx of [-1, 1]) torreG.add(at(mesh(G.box(2.3, 2.0, 0.05, 0.02), lobbyM, false), sx * 2.05, YP + 1.02, fz + 0.01));
  for (const x of [-3.2, -0.9, 0.9, 3.2]) torreG.add(at(mesh(G.box(0.1, 2.1, 0.1, 0.02), acero), x, YP + 1.05, fz + 0.04));
  // Puerta giratoria (cilindro de vidrio) a ras del piso.
  torreG.add(at(mesh(G.cyl(0.8, 0.8, 2.0, 24), lobbyM, false), 0, YP + 1.0, fz + 0.15));
  torreG.add(at(mesh(G.cyl(0.86, 0.86, 0.1, 24), acero), 0, YP + 2.05, fz + 0.15));
  const hojasP = new THREE.Group(); hojasP.position.set(0, YP + 1.0, fz + 0.15); torreG.add(hojasP);
  for (let k = 0; k < 2; k++) { const h = mesh(G.box(1.5, 1.9, 0.04, 0.01), acero); h.rotation.y = k * PI / 2; hojasP.add(h); }
  // Marquesina con el logo genérico (un globo) y la ranura de monedas.
  torreG.add(at(mesh(G.box(LW + 0.3, 0.9, 0.5, 0.05), mat("#5b626d", { r: 0.6 })), 0, YP + LH - 0.25, fz + 0.2));
  const logoT = canvasTex(256, 256, (c, w, h) => { c.strokeStyle = "#e8edf3"; c.lineWidth = 16; c.beginPath(); c.arc(128, 128, 100, 0, PI * 2); c.stroke(); c.beginPath(); c.ellipse(128, 128, 45, 100, 0, 0, PI * 2); c.stroke(); for (const y of [70, 128, 186]) { const dx = Math.sqrt(100 * 100 - (y - 128) ** 2); c.beginPath(); c.moveTo(128 - dx, y); c.lineTo(128 + dx, y); c.stroke(); } });
  // Ronda 3 (auditor v3: el globo caía en los 220 px de arriba, donde va la
  // cabecera de la app): el logo va en la marquesina, a la izquierda de la
  // ranura, unos 150 px más abajo en pantalla.
  const LGX = -(LW + 0.3) / 2 + 0.78, LGR = 0.4, LGZ = fz + 0.2 + 0.25;
  const logoCorp = new THREE.Mesh(new THREE.PlaneGeometry(LGR * 2 * 0.9, LGR * 2 * 0.9), new THREE.MeshStandardMaterial({ map: logoT, transparent: true, roughness: 0.6, depthWrite: false }));
  logoCorp.position.set(LGX, YP + LH - 0.25, LGZ + 0.05); torreG.add(logoCorp);
  torreG.add(at(mesh(G.cyl(LGR, LGR, 0.06, 32).rotateX(PI / 2), mat("#3f454f", { r: 0.6 })), LGX, YP + LH - 0.25, LGZ + 0.01));
  // Ranura de monedas: boca dorada encendida en la marquesina; la tapa baja.
  const SLW = 3.0, SLH = 0.42, SLY = YP + LH - 0.25, SLZ = fz + 0.46;
  const bocaM = new THREE.MeshStandardMaterial({ color: "#ffd36a", emissive: "#ffb320", emissiveIntensity: 0.9, roughness: 0.5 });
  torreG.add(at(mesh(G.box(SLW + 0.24, SLH + 0.2, 0.05, 0.04), mat("#2f343c", { r: 0.6 })), 0, SLY, SLZ - 0.02));
  torreG.add(at(mesh(G.box(SLW, SLH, 0.04, 0.02), bocaM, false), 0, SLY, SLZ + 0.01));
  const tapa = new THREE.Group(); tapa.position.set(0, SLY + SLH / 2, SLZ + 0.05); torreG.add(tapa);
  tapa.add(at(mesh(G.box(SLW + 0.06, SLH + 0.04, 0.05, 0.02), mat("#6a707a", { r: 0.6 })), 0, -(SLH + 0.04) / 2, 0));
  tapa.add(at(mesh(new THREE.BoxGeometry(SLW - 0.2, 0.03, 0.02), mat("#4a4f57", { r: 0.7 }), false), 0, -(SLH + 0.04) / 2, 0.035));
  tapa.scale.y = 0.001;
  torreG.updateMatrixWorld(true);
  const RANURA = torreG.localToWorld(V(0, SLY, SLZ + 0.7));
  torreG.traverse((x) => { if (x.isMesh) x.receiveShadow = true; });
  // Monedas: caen sobre el barrio y circulan de tienda en tienda.
  // Diez estaciones en un circuito (ida por el carril de adelante, vuelta por
  // el de atrás). Cada moneda cae en su estación y luego todas saltan a la
  // vez a la siguiente: circulan sin alcanzarse nunca.
  B.updateMatrixWorld(true);
  // Carriles a 60 cm, más cerca de las tiendas (ronda 3: así quedan más
  // arriba en pantalla, lejos del subtítulo); los faroles quedan 23 cm detrás.
  const EST = [0, 1, 2, 3, 4].map((k) => B.localToWorld(V(XS[k], 0.1, -2.05))).concat([4, 3, 2, 1, 0].map((k) => B.localToWorld(V(XS[k], 0.1, -2.65))));
  const tiendaDe = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
  const monedas = [];
  const oro = new THREE.MeshStandardMaterial({ color: "#f7c23a", emissive: "#ffb21a", emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.2 });
  const oro2 = new THREE.MeshStandardMaterial({ color: "#ffd86a", emissive: "#ffc23a", emissiveIntensity: 0.3, roughness: 0.4, metalness: 0.2 });
  const RM = 0.375; // ronda 3 (auditor v3: tapaban las vitrinas): 0.75 del tamaño de antes (0.65 dejaba la más lejana en 69 px; así mide 80 px o más)
  const moneda = (R) => { const g = new THREE.Group(); const b = mesh(G.cyl(R, R, R * 0.24, 36), oro); b.rotation.x = PI / 2; g.add(b); for (const s of [-1, 1]) { const rr = mesh(new THREE.TorusGeometry(R * 0.78, R * 0.06, 8, 36), oro2); rr.position.z = s * R * 0.12; g.add(rr); } return g; };
  for (let i = 0; i < 10; i++) { const c = moneda(RM); scene.add(c); monedas.push(c); }
  // «Tu dinero» (43.22): las dos primeras caen sobre el local de Delivery
  // Rush; después, una por tienda; con «comunidad» (44.58) ya circulan.
  const CAE = 0.5, ORDEN = [2, 7, 0, 5, 3, 8, 1, 6, 4, 9];
  const LLEGA = [43.55, 43.85, 44.1, 44.18, 44.26, 44.34, 44.42, 44.5, 44.58, 44.66];
  const llega = (i) => LLEGA[ORDEN.indexOf(i)]; // la moneda i llega a la estación i
  const HOP = 0.6, H0 = 44.9, H_FIN = 45.95; // primer salto, cuando ya cayeron todas
  const enciende = Array(5).fill(99);
  enciende[2] = 41.8;
  for (let i = 0; i < 10; i++) enciende[tiendaDe[i]] = Math.min(enciende[tiendaDe[i]], llega(i));
  const YM = 0.1 + RM + 0.006;
  function posMoneda(i, t) {
    if (t < llega(i)) { const k = clamp((t - (llega(i) - CAE)) / CAE); const p = EST[i].clone(); p.y = lerp(7.5, YM, E.in(k)); return { p, vis: k > 0, giro: 0 }; }
    // rebote al caer
    if (t < H0) { const p = EST[i].clone(); const k = clamp((t - llega(i)) / 0.25); p.y = YM + Math.sin(k * PI) * 0.18 * (1 - k); return { p, vis: true, giro: 0 }; }
    // Circulan hasta «bolsillos» (45.95): ahí se quedan quietas en su tienda.
    const tc = Math.min(t, H_FIN), n = Math.floor((tc - H0) / HOP + 1e-9), u = (tc - H0) / HOP - n;
    const a = EST[(i + n) % 10], b = EST[(i + n + 1) % 10];
    const e = E.inOut(clamp(u / 0.75));
    const p = a.clone().lerp(b, e); p.y = YM + Math.sin(e * PI) * (a.distanceTo(b) > 1 ? 0.8 : 0.5);
    return { p, vis: true, giro: Math.sin(e * PI) * 0.2 };
  }
  // Brillo (anillo) donde toca cada moneda.
  const anillos = monedas.map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(RM, RM * 1.24, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); scene.add(r); return r; });
  const chispa = sparkles(24, "#ffe6a0", 0.35, 17); scene.add(chispa);
  // La moneda que va a la torre: la que quedó en la puerta del local de
  // Delivery Rush (la 5, en la estación 7, carril de atrás) sube hacia la
  // ranura, la ranura se cierra, rebota contra la tapa y vuelve a su lugar.
  const mTorre = monedas[5];
  const DOOR = EST[7].clone().setY(0.1 + RM + 0.006);
  // Ronda 3: arco más bajo (antes subía a los 220 px de arriba).
  const IDA = new THREE.CubicBezierCurve3(DOOR, B.localToWorld(V(0, 5.3, -2.3)), V(RANURA.x, 5.5, RANURA.z + 5), RANURA);
  const VUELTA = new THREE.CubicBezierCurve3(RANURA, V(RANURA.x, 5.0, RANURA.z + 5), B.localToWorld(V(0, 5.3, -2.3)), DOOR);
  const TILT = [0.12, 0.15]; // ronda 3: mira menos hacia arriba (las monedas no bajan al subtítulo)
  const LEJOS = 1.0, ALZA = -0.5;
  const T = { local: [41.75, 42.5], ida: [45.98, 46.62], tapa: [46.3, 46.55], vuelta: [46.68, 47.5], apaga: [46.85, 47.55] };
  function update(t) {
    // Local de Delivery Rush y «Hecho en Miami» se encienden.
    const kL = seg(t, ...T.local);
    logoM.emissiveIntensity = lerp(0.05, 0.75, kL);
    vDR.emissiveIntensity = lerp(0.05, 1.0, kL);
    hechoM.emissiveIntensity = lerp(0.0, 0.55, seg(t, 42.0, 42.6));
    hecho.scale.setScalar(Math.max(0.001, seg(t, 41.8, 42.3, E.outBack)));
    guDR.userData.mats.forEach((m, j) => (m.emissiveIntensity = 1.4 * seg(t, 42.0 + j * 0.04, 42.3 + j * 0.04)));
    // Tiendas: se encienden cuando llega la primera moneda.
    tiendas.forEach((e, k) => {
      if (!e) return; const kk = seg(t, enciende[k], enciende[k] + 0.35);
      for (const m of e.userData.vit) m.emissiveIntensity = lerp(0.05, 1.05, kk);
      e.userData.gu.forEach((m, j) => (m.emissiveIntensity = 1.4 * seg(t, enciende[k] + j * 0.03, enciende[k] + 0.25 + j * 0.03)));
    });
    faroles.forEach((m, j) => (m.emissiveIntensity = lerp(0.1, 1.2, seg(t, 44.6 + j * 0.15, 45.0 + j * 0.15))));
    lucesPlaza.forEach((m, j) => (m.emissiveIntensity = 1.3 * seg(t, 44.9 + j * 0.02, 45.2 + j * 0.02)));
    // Monedas.
    monedas.forEach((c, i) => {
      const r = posMoneda(i, t); c.visible = r.vis;
      c.position.copy(r.p); c.rotation.set(0, B.rotation.y + r.giro, 0);
      c.scale.setScalar(Math.max(0.001, seg(t, llega(i) - CAE, llega(i) - CAE + 0.3)));
      const ka = clamp((t - llega(i)) / 0.4), an = anillos[i];
      an.visible = ka > 0 && ka < 1; an.position.set(EST[i].x, 0.13, EST[i].z); an.scale.setScalar(0.8 + 1.0 * E.out(ka)); an.material.opacity = 0.85 * (1 - ka);
    });
    // Moneda hacia la torre: ida, choque con la tapa y vuelta a su lugar.
    {
      const ki = seg(t, ...T.ida, E.inOut), kv = seg(t, ...T.vuelta, E.inOut);
      if (t > T.ida[0] && t < T.vuelta[1] + 0.3) {
        if (t < T.vuelta[0]) mTorre.position.copy(IDA.getPoint(ki));
        else if (t < T.vuelta[1]) mTorre.position.copy(VUELTA.getPoint(kv));
        else { const k = clamp((t - T.vuelta[1]) / 0.25); mTorre.position.copy(DOOR); mTorre.position.y += Math.sin(k * PI) * 0.18 * (1 - k); }
        const choque = t > T.ida[1] && t < T.vuelta[0] + 0.1 ? Math.sin(clamp((t - T.ida[1]) / 0.16) * PI) : 0;
        mTorre.scale.set(1 + 0.25 * choque, 1 - 0.25 * choque, 1);
        mTorre.rotation.set(0, B.rotation.y, (ki - kv) * PI * 2);
        // Brillo al volver a tocar el piso frente al local.
        const ka = clamp((t - T.vuelta[1]) / 0.4), an = anillos[5];
        if (ka > 0) { an.visible = ka < 1; an.position.set(DOOR.x, 0.13, DOOR.z); an.scale.setScalar(0.8 + 1.0 * E.out(ka)); an.material.opacity = 0.85 * (1 - ka); }
      }
      // Chispas del choque contra la tapa.
      const kc = clamp((t - T.ida[1]) / 0.5); chispa.visible = kc > 0 && kc < 1;
      const pa = chispa.geometry.attributes.position;
      chispa.userData.seeds.forEach(([a, b2, c2], i) => { const ang = a * PI * 2, r = (0.3 + b2 * 0.9) * E.out(kc); pa.setXYZ(i, RANURA.x + Math.cos(ang) * r * 1.3, RANURA.y + Math.sin(ang) * r - kc * kc * 0.6, RANURA.z + 0.2 + c2 * 0.3); });
      pa.needsUpdate = true; chispa.material.opacity = 1 - kc;
    }
    // Torre: la tapa de la ranura baja con rebote y la boca dorada se apaga;
    // después el vidrio se apaga y se oscurece (de arriba abajo, en 0.7 s).
    tapa.scale.y = Math.max(0.001, seg(t, ...T.tapa, E.outBounce));
    bocaM.emissiveIntensity = lerp(0.9, 0.0, seg(t, ...T.tapa));
    const kap = seg(t, ...T.apaga);
    vidrioM.emissiveIntensity = lerp(0.32, 0.0, kap); vidrioM.color.set("#ffffff").lerp(new THREE.Color("#58606c"), kap);
    lobbyM.emissiveIntensity = lerp(0.45, 0.0, kap); lobbyM.color.set("#cfe6fb").lerp(new THREE.Color("#5a6370"), kap);
    hojasP.rotation.y = t * 0.6 * (1 - kap);
    // Vecinos: parpadean y miran las tiendas; sonríen cuando se encienden.
    // Ronda 3 (auditor v3: quietos 8 s). Miran el local cuando se enciende,
    // se giran de tres cuartos hacia las monedas (el señor a la derecha, la
    // abuela a la izquierda, 0.8 s), levantan la vista a la torre con
    // «bolsillos» (la abuela se gira hacia ella en 0.9 s) y vuelven a mirar el
    // barrio; todo el tiempo respiran y cambian el peso de pie.
    vecinos.forEach((v, j) => {
      const kM = seg(t, 43.35, 44.15, E.inOut), kT = seg(t, 45.95, 46.85, E.inOut), kV = seg(t, 47.55, 48.35, E.inOut);
      const giro = j === 0 ? 0.75 * kM - 0.2 * kT : -0.9 * kM + 1.35 * kT;
      v.rotation.y = v.userData.ry0 + giro * (1 - 0.6 * kV);
      const pz = peso(t, 1.2 + j * 2.4);
      const look = (j === 0 ? 0.35 : -0.35) * kM * (1 - kT) + 0.25 * kT * (1 - kV) + Math.sin(t * 0.7 + j) * 0.12 * (1 - kM) + 0.15 * seg(t, 41.7, 42.4) * (1 - kM) * (j === 0 ? 1 : -1);
      const nod = 0.08 - 0.22 * kM * (1 - kT) + asiente(t, 44.62 + j * 0.25, 0.12) * (1 - kT) - 0.42 * kT * (1 - kV) - 0.1 * kV;
      v.pose({ shLz: 0.15 + 0.45 * pz, shRz: 0.15 - 0.4 * pz, shLx: 0.04 * Math.sin(t * 1.1 + j), shRx: -0.04 * Math.sin(t * 0.95 + j * 2), elL: -0.25 - 0.05 * Math.sin(t * 1.1 + j), elR: -0.3, lean: pz, side: -1.3 * pz, nod, look, blink: blinkAt(t, 5 + j), smile: 1 + 0.3 * seg(t, 44.6, 45.2), turn: Math.sin(t * 0.9 + j * 2) * 0.03 });
      respira(v, t, j * 1.7); apoyar(v, v.position.y);
    });
    // Cámara: alta sobre el barrio; se acerca un poco y sube a la torre al final.
    // Con «bolsillos» (45.94) la cámara mira hacia arriba, a la torre (la
    // moneda sube hacia ella); el local sigue en el cuadro para la vuelta.
    const kc = seg(t, 39.7, 46.0, E.inOut), kt = seg(t, 45.7, 46.6, E.inOut);
    // Ronda 3 (auditor v3: monedas pegadas al subtítulo): la cámara mira
    // 50 cm más abajo (la imagen sube ~60 px). El globo de la torre bajó a la
    // marquesina (ya no cae en los 220 px de arriba).
    const tg = V(lerp(0.75, 0.8, kc), lerp(0.5, 0.65, kc) + ALZA, lerp(-3.0, -3.2, kc));
    camera.position.set(tg.x + 0.3, tg.y + LEJOS * lerp(11.6, 10.9, kc), tg.z + LEJOS * lerp(27.2, 25.6, kc));
    camera.lookAt(tg.x + 0.1 * kt, tg.y + TILT[0] * kt, tg.z - TILT[1] * kt);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.local = { THREE, scene, camera, monedas, vecinos, tiendas, dr, torreG, plaza, mTorre, hecho };
  return { scene, camera, update, bloom: 0.45, envI: 0.6 };
}
