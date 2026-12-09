// Escenas 6, 7 y 8 de «Delivery Rush Florida 3D» (segundos del video):
//  6 pago   26.11 a 35.56  En la puerta: la clienta entrega la caja y paga en
//                          efectivo; luego la tarjeta con candado que solo se
//                          abre cuando los dos carteles de precio encajan.
//  7 chat   35.56 a 39.86  Dos teléfonos grandes; los globos viajan directo de
//                          uno a otro y el muro gris del medio baja y se va.
//  8 local  39.86 a 48.46  Un barrio de Miami se enciende con monedas que
//                          circulan; al fondo, la torre gris cierra y se apaga.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, walk, coin, sparkles, dotTex } from "./kit.js";
import { DRC, moto, conductor, clienta, caja, billetes, tarjeta, candado, telefono, palmera, edificioDeco, alcanzar, pulgar, cerrarSobrePlano } from "./drf-kit.js";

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
    const dd = V(0, -1, 0.35).normalize().transformDirection(body.matrixWorld);
    alcanzar(m, s, obj, nrm, p, { wN: 1.2, dedosDir: dd, wD: 0.3, fuera: [caja3], inicios: [[-0.9, 0, 0.1, -0.9], [-0.7, -s * 0.3, 0.05, -1.1], [-1.1, s * 0.2, 0.2, -0.6], [-0.5, -s * 0.6, 0.3, -1.4]] });
    objs[s] = f;
  }
  m.pose(p);
  if (!o.sinDedos) for (const s of [-1, 1]) { m.userData.dedos[s](0.2); pulgar(m, s, "plano"); cerrarSobrePlano(m, s, cj.children[0], objs[s]); }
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
  const W = o.ancho ?? 1.05, H = o.alto ?? 0.56, R = 0.1, kx = 0.055, hueco = 0.012, r = 0.07;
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
  const tex = canvasTex(1024, Math.round((1024 * H) / W), (c, w, h) => {
    c.fillStyle = lado < 0 ? "#ffffff" : DRC.naranja; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 190; c.font = `700 ${size}px Poppins`;
    while (c.measureText(texto).width > w * 0.74 && size > 40) { size -= 6; c.font = `700 ${size}px Poppins`; }
    c.fillText(texto, lado < 0 ? w * 0.47 : w * 0.56, h / 2 + 10);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.98, H * 0.9), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  pl.position.set(lado < 0 ? -W / 2 : W / 2, 0, prof / 2 + 0.021); g.add(pl);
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

// =====================================================================
// Escena 6 · pago (26.11 a 35.56)
// =====================================================================
export async function pago(ctx) {
  const T = {
    paso: [26.2, 26.75], alcanza: [26.5, 27.05], suelta: [27.3, 27.75], gira: [27.35, 27.95], deja: [27.95, 28.3], vuelve: [28.2, 28.7],
    ofrece: [28.3, 28.85], billetesCrecen: [28.45, 28.8], recibe: [28.7, 29.15], cambio: 29.3, retira: [29.4, 29.85], guarda: [29.75, 30.35],
    grua: [30.95, 31.95], tarjeta: [31.3, 31.85], candado: [31.75, 32.2], sacude: 32.2,
    fichas: [32.95, 33.35], vuelan: [33.4, 33.92], clic: 33.92, abre: [34.0, 34.6], ok: [34.5, 34.95],
  };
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
  const mt = moto(); mt.position.set(2.05, 0, -1.75); mt.rotation.y = -2.2; scene.add(mt);
  mt.add(blob(1.0, 0.25));

  // Personajes.
  const cl = clienta(); scene.add(cl);
  const co = conductor({ casco: true, visorAbierto: 1 }); scene.add(co);
  const REST_CL = { shLz: 0.16, shRz: 0.14, elL: -0.25, elR: -0.2 };
  const REST_CO = { shLz: 0.14, shRz: 0.16, elL: -0.2, elR: -0.28 };
  const dRest = { cl: { [-1]: dedosDe(cl, -1), [1]: dedosDe(cl, 1) }, co: { [-1]: dedosDe(co, -1), [1]: dedosDe(co, 1) } };

  // La caja: la clienta la sostiene por los costados (más cerca de ella) y el
  // conductor la toma por la mitad que queda de su lado.
  const XCL = -0.72, XCO = 0.56, XCL0 = -1.12;
  const cj = caja({ ancho: 0.42, fondo: 0.5, alto: 0.34 });
  const CZ = 0.6, CY = 1.0;
  const RCL = PI / 2 - 0.3, RCO = -PI / 2 + 0.3; // se miran, abiertos un poco hacia la cámara
  cl.position.set(XCL, 0, 0); cl.rotation.y = RCL;
  co.position.set(XCO, 0, 0); co.rotation.y = RCO;
  const clBody = cl.userData.body, coBody = co.userData.body;
  clBody.add(cj); cj.position.set(0, CY - 0.17, CZ); cl.updateMatrixWorld(true);
  const P_CL_CAJA = agarrarCaja(cl, cj, { ...REST_CL }, -0.13);
  const dCaja = { cl: { [-1]: dedosDe(cl, -1), [1]: dedosDe(cl, 1) } };
  const P_CL_ABRE = agarrarCaja(cl, cj, { ...P_CL_CAJA }, -0.13, { fuera: 0.1, arriba: 0.03, sinDedos: true });
  // Conductor: sus manos en la otra mitad.
  const P_CO_CAJA = agarrarCaja(co, cj, { ...REST_CO }, 0.13);
  dCaja.co = { [-1]: dedosDe(co, -1), [1]: dedosDe(co, 1) };
  const P_CO_ABRE = agarrarCaja(co, cj, { ...P_CO_CAJA }, 0.13, { fuera: 0.1, arriba: 0.03, sinDedos: true });
  for (const s of [-1, 1]) { ponDedos(cl, s, dRest.cl[s], dRest.cl[s]); ponDedos(co, s, dRest.co[s], dRest.co[s]); }
  cl.pose(REST_CL); co.pose(REST_CO);
  const relCl = relativa(cj, clBody);
  const relCo = relativa(cj, coBody);
  clBody.remove(cj); scene.add(libre(cj));
  // Dónde queda la caja cuando el conductor gira (sobre el taburete).
  co.rotation.y = -PI; co.pose(P_CO_CAJA); co.updateMatrixWorld(true); pegar(cj, coBody, relCo); cj.updateMatrixWorld(true);
  const bbFin = new THREE.Box3().setFromObject(cj.children[0]);
  const tab = taburete(bbFin.min.y - 0.003, { ancho: 0.62, fondo: 0.56 });
  tab.position.set((bbFin.min.x + bbFin.max.x) / 2, 0, (bbFin.min.z + bbFin.max.z) / 2); scene.add(tab);
  const matCajaFin = cj.matrix.clone();
  co.rotation.y = RCO; co.pose(REST_CO);

  // Billetes: de la palma izquierda de la clienta (lado de cámara) a la
  // palma derecha del conductor (también del lado de cámara).
  const bil = billetes({ n: 8, ancho: 0.44 }); scene.add(libre(bil));
  const BX = -0.08, BZ = 0.36, BY = 1.08; // centro del fajo en el traspaso (base)
  const P_CL_PAGA = { ...REST_CL, look: 0 };
  const dA = palmaArriba(cl, -1, V(BX - 0.17, BY - ANCHO_PALMA - 0.004, BZ), V(1, 0, 0), P_CL_PAGA);
  cl.pose(P_CL_PAGA); dedosPlanos(cl, -1);
  const pCl = palma(cl, -1);
  const dPlanoCl = dedosDe(cl, -1);
  // El fajo descansa sobre la palma de ella (2 mm de aire).
  const baseY = pCl.c.y + ANCHO_PALMA + 0.006;
  bil.matrix.makeTranslation(BX, baseY, BZ); bil.updateMatrixWorld(true);
  const relBilCl = relativa(bil, cl.userData.arms[-1].hand);
  const P_CO_RECIBE = { ...REST_CO };
  const dB = palmaArriba(co, 1, V(BX + 0.18, baseY - ANCHO_PALMA - 0.008, BZ), V(-1, 0, 0), P_CO_RECIBE);
  co.pose(P_CO_RECIBE); dedosPlanos(co, 1);
  const dPlanoCo = dedosDe(co, 1);
  const relBilCo = relativa(bil, co.userData.arms[1].hand);
  // Después lo lleva frente a la cintura, con la palma arriba.
  const P_CO_GUARDA = { ...REST_CO };
  const dC = palmaArriba(co, 1, V(XCO - 0.3, 0.98, 0.4), V(-0.6, 0, 0.8), P_CO_GUARDA);
  console.log('DBG palmas', dA.toFixed(3), dB.toFixed(3), dC.toFixed(3));
  ponDedos(co, 1, dRest.co[1], dRest.co[1]); co.pose(REST_CO); cl.pose(REST_CL); ponDedos(cl, -1, dRest.cl[-1], dRest.cl[-1]);

  // Tarjeta, candado y las dos fichas del precio (arriba, entre los dos).
  const TC = V(-0.08, 2.98, -0.95);
  const tj = tarjeta({ ancho: 1.6 }); tj.position.copy(TC); scene.add(tj);
  const brillo = new THREE.Mesh(G.box(1.72, 1.12, 0.01, 0.08), new THREE.MeshStandardMaterial({ color: DRC.naranja, emissive: DRC.naranja, emissiveIntensity: 0, roughness: 0.6 }));
  brillo.position.z = -0.02; tj.add(brillo);
  const cand = candado({ ancho: 0.56 }); scene.add(cand);
  const POS_CAND = V(TC.x, TC.y - 0.62, TC.z + 0.28);
  const ok = palomita(0.17); ok.position.set(0.56, 0.24, 0.04); tj.add(ok);
  const fichaA = fichaPrecio(-1, "Tu oferta"), fichaB = fichaPrecio(1, "Acepto");
  scene.add(fichaA, fichaB);
  const META = V(TC.x, TC.y + 0.98, TC.z + 0.1);
  const chispas = sparkles(40, "#ffd9a8", 0.12, 61); scene.add(chispas);

  const vCam = V(), vTg = V();
  function update(t) {
    // ---------- caja: paso de la clienta y entrega ----------
    const kp = seg(t, ...T.paso, E.inOut);
    cl.position.x = lerp(XCL0, XCL, kp);
    const ph = clamp((t - T.paso[0]) / (T.paso[1] - T.paso[0])) * 0.5;
    const wk = kp > 0 && kp < 1 ? walk(ph, 0.55) : {};
    const piernas = { hipL: wk.hipL ?? 0, hipR: wk.hipR ?? 0, knL: wk.knL ?? 0, knR: wk.knR ?? 0, y: wk.y ?? 0 };
    // Brazos de la clienta: caja → suelta → reposo → paga → reposo.
    let pc;
    const ks = seg(t, ...T.suelta);
    if (t < T.suelta[0]) pc = P_CL_CAJA;
    else if (ks < 0.45) pc = mezcla(P_CL_CAJA, P_CL_ABRE, ks / 0.45);
    else pc = mezcla(P_CL_ABRE, REST_CL, (ks - 0.45) / 0.55);
    const ko = seg(t, ...T.ofrece), kr = seg(t, ...T.retira);
    if (t >= T.ofrece[0]) pc = mezcla(REST_CL, P_CL_PAGA, ko);
    if (t >= T.retira[0]) pc = mezcla(P_CL_PAGA, { ...REST_CL, shLx: -0.25, elL: -0.6 }, kr);
    cl.pose({ ...pc, ...piernas, look: -0.12 * seg(t, 30.0, 30.6) + 0.12 * seg(t, 31.2, 31.8) * 0, nod: lerp(0.05, -0.32, seg(t, 31.4, 32.1)) * (t > 31 ? 1 : 0) + (t <= 31 ? 0.06 : 0), blink: blinkAt(t, 2), smile: 1 + 0.25 * seg(t, 29.4, 29.9) });
    // Dedos de ella.
    for (const s of [-1, 1]) {
      if (t < T.suelta[0] + 0.15) ponDedos(cl, s, dCaja.cl[s], dCaja.cl[s]);
      else ponDedos(cl, s, dCaja.cl[s], dRest.cl[s], seg(t, T.suelta[0] + 0.15, T.suelta[0] + 0.4));
    }
    if (t >= T.ofrece[0]) ponDedos(cl, -1, dRest.cl[-1], dPlanoCl, seg(t, T.ofrece[0], T.ofrece[0] + 0.3));
    if (t >= T.retira[0] + 0.15) ponDedos(cl, -1, dPlanoCl, dRest.cl[-1], seg(t, T.retira[0] + 0.15, T.retira[1]));
    cl.updateMatrixWorld(true);

    // ---------- conductor ----------
    const kg = seg(t, ...T.gira), kv = seg(t, ...T.vuelve);
    co.rotation.y = RCO + (-PI - RCO) * (kg - kv);
    let pk;
    const ka = seg(t, ...T.alcanza, E.out), kd = seg(t, ...T.deja);
    if (ka < 0.6) pk = mezcla(REST_CO, P_CO_ABRE, ka / 0.6);
    else pk = mezcla(P_CO_ABRE, P_CO_CAJA, (ka - 0.6) / 0.4);
    if (t >= T.deja[0]) pk = kd < 0.4 ? mezcla(P_CO_CAJA, P_CO_ABRE, kd / 0.4) : mezcla(P_CO_ABRE, REST_CO, (kd - 0.4) / 0.6);
    const kre = seg(t, ...T.recibe), kgu = seg(t, ...T.guarda);
    if (t >= T.recibe[0]) pk = mezcla(REST_CO, P_CO_RECIBE, kre);
    if (t >= T.guarda[0]) pk = mezcla(P_CO_RECIBE, P_CO_GUARDA, kgu);
    co.pose({ ...pk, nod: (t > 31 ? lerp(0.05, -0.3, seg(t, 31.4, 32.1)) : 0.05), blink: blinkAt(t, 4), smile: 1 + 0.25 * seg(t, 29.5, 30.0) });
    for (const s of [-1, 1]) {
      if (t < T.deja[0]) ponDedos(co, s, dRest.co[s], dCaja.co[s], seg(t, T.alcanza[1] - 0.2, T.alcanza[1]));
      else ponDedos(co, s, dCaja.co[s], dRest.co[s], seg(t, T.deja[0], T.deja[0] + 0.15));
    }
    if (t >= T.recibe[0]) ponDedos(co, 1, dRest.co[1], dPlanoCo, seg(t, T.recibe[0], T.recibe[0] + 0.3));
    co.updateMatrixWorld(true);

    // Caja: en manos de ella, de él, o sobre el taburete.
    cj.visible = true;
    if (t < 27.2) pegar(cj, clBody, relCl);
    else if (t < T.deja[0]) pegar(cj, coBody, relCo);
    else { cj.matrix.copy(matCajaFin); cj.matrixWorldNeedsUpdate = true; }

    // Billetes: crecen en la mano de ella, pasan a la de él.
    const kb = seg(t, ...T.billetesCrecen, E.outBack);
    bil.visible = kb > 0.001;
    if (t < T.cambio) pegar(bil, cl.userData.arms[-1].hand, relBilCl);
    else pegar(bil, co.userData.arms[1].hand, relBilCo);
    if (kb < 1) { const s = Math.max(0.001, kb); bil.matrix.multiply(new THREE.Matrix4().makeScale(s, s, s)); }

    // ---------- tarjeta y candado ----------
    const kt = seg(t, ...T.tarjeta, E.outBack);
    tj.visible = kt > 0.001; tj.scale.setScalar(Math.max(0.001, kt));
    tj.position.set(TC.x, TC.y - 0.6 * (1 - seg(t, ...T.tarjeta, E.out)), TC.z);
    tj.rotation.y = 0.25 * (1 - seg(t, ...T.tarjeta, E.out));
    const kc = seg(t, ...T.candado, E.outBounce);
    cand.visible = t > T.candado[0];
    const sac = t > T.sacude && t < T.sacude + 0.5 ? Math.sin((t - T.sacude) * 40) * 0.12 * (1 - (t - T.sacude) / 0.5) : 0;
    cand.position.set(POS_CAND.x, POS_CAND.y + 1.2 * (1 - kc), POS_CAND.z);
    cand.rotation.z = sac;
    cand.scale.setScalar(Math.max(0.001, seg(t, T.candado[0], T.candado[0] + 0.15)));
    cand.userData.abrir(seg(t, ...T.abre));
    const kok = seg(t, ...T.ok, E.outBack);
    ok.visible = kok > 0.001; ok.scale.setScalar(Math.max(0.001, kok));
    brillo.material.emissiveIntensity = 0.9 * seg(t, T.ok[0], T.ok[1] + 0.2);

    // Fichas: crecen sobre cada cabeza, vuelan y encajan con un clic.
    const kf = seg(t, ...T.fichas, E.outBack), kvue = seg(t, ...T.vuelan, E.inOut);
    for (const [f, x0, sgn] of [[fichaA, XCL + 0.1, -1], [fichaB, XCO - 0.1, 1]]) {
      f.visible = kf > 0.001;
      const p0 = V(x0 + sgn * 0.3, 2.85, 0.1);
      const p1 = V(META.x, META.y, META.z);
      const p = p0.clone().lerp(p1, kvue); p.y += Math.sin(kvue * PI) * 0.35;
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
    vCam.set(lerp(0.45, 0.4, kcam), lerp(3.2, 3.5, kcam), lerp(10.6, 10.9, kcam));
    vTg.set(lerp(0.0, 0.05, kcam), lerp(0.55, 1.62, kcam), lerp(-0.3, -0.5, kcam));
    vCam.x += Math.sin(t * 0.4) * 0.05;
    camera.position.copy(vCam); camera.lookAt(vTg.x, vTg.y, vTg.z);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.pago = { THREE, scene, camera, cl, co, cj, bil, tab, tj, cand, fichaA, fichaB, mt, casa, clManos: [cl.userData.arms[-1].hand, cl.userData.arms[1].hand], coManos: [co.userData.arms[-1].hand, co.userData.arms[1].hand] };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// Provisionales (se reemplazan abajo).
function provisional(color) { return async () => { const { scene, camera } = stage({ top: color, bottom: "#0b0b0c" }); camera.position.set(0, 3, 9); camera.lookAt(0, 1, 0); scene.add(at(mesh(G.box(2, 2, 2), mat("#ff7a3d")), 0, 1, 0)); return { scene, camera, update() {} }; }; }
export const chat = provisional("#2a2a30");
export const local = provisional("#2a2a30");
