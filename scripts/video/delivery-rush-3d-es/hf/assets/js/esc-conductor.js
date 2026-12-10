// Escenas 9, 10 y 11 de «Delivery Rush Florida 3D» (segundos del video):
//   9  ganancia  48.46–57.13  el 85 % de la moneda pasa a sus manos (tomado por los dos bordes);
//                              la cuña gris (15 %, la app) se acuesta en el pedestal; frasco lleno.
//   10 eliges    57.13–61.72  agarra una tarjeta de pedido por el borde y se la queda; el reloj
//                              se posa en su otra mano.
//   11 caminos   61.72–71.6   camino partido: la clienta (izquierda) y el conductor (derecha).
// Ronda 1 (auditor v1) y ronda 2 (auditor v2): ver los comentarios «Ronda 1» y «Ronda 2».
// Ronda 3 (auditor v3 y Vendito): el 85 % agarrado de verdad por los bordes,
// la placa «15 % · la app» sin el ícono del teléfono, y vida en reposo
// (respirar, cambiar el peso de pie, mirar el letrero o el reloj en su palabra).
// Todo es función de t (determinista). Las manos que sostienen algo se
// resuelven una vez al armar la escena (alcanzar + cerrarSobre del kit) y en
// update solo se mezclan las poses.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, text3d, blinkAt, cloud, coin } from "./kit.js";
import { DRC, moto, conductor, clienta, caja, cargar, palmera, edificioDeco, piso, alcanzar, pulgar } from "./drf-kit.js";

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
// Cierra los cuatro dedos de la mano s contra una superficie dada por su
// distancia con signo (mundo, en metros; negativa adentro): cada dedo dobla
// sus dos falanges lo más que puede sin pasar de «aire». Es cerrarSobre del
// kit, pero contra cualquier forma (disco, tarjeta, reloj).
function cerrarSDF(m, s, dist, o = {}) {
  m.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand, gap = o.aire ?? 0.004;
  const escH = new THREE.Vector3().setFromMatrixScale(hand.matrixWorld).x;
  const w = new THREE.Vector3();
  for (const f of hand.children.slice(2, 6)) {
    const c1 = f.children[0], nud = f.children[1], c2 = nud.children[0];
    const P = c1.geometry.parameters.length, r1 = c1.geometry.parameters.radius, D = c2.geometry.parameters.length, r2 = c2.geometry.parameters.radius;
    const sx = f.rotation.x;
    const costo = (a, b) => {
      f.rotation.set(sx, 0, -s * a); nud.rotation.set(0, 0, -s * b); f.updateMatrixWorld(true);
      let pen = 0, dPunta = 0, dMedio = 0;
      for (let k = 0; k <= 4; k++) { const d = dist(f.localToWorld(w.set(0, (-k / 4) * P, 0))) - r1 * escH; if (d < gap) pen += (gap - d) ** 2; }
      for (let k = 0; k <= 5; k++) {
        const d = dist(nud.localToWorld(w.set(0, (-k / 5) * D - (k === 5 ? r2 * 0.6 : 0), 0))) - r2 * escH;
        if (d < gap) pen += (gap - d) ** 2; if (k === 5) dPunta = d; if (k === 2) dMedio = d;
      }
      return pen * 1e6 + (dPunta - gap) ** 2 * 2000 + (dMedio - gap) ** 2 * 400 + 0.0001 * (a + b);
    };
    let best = 1e9, ba = 0, bb = 0;
    for (let a = 0; a <= 2.2; a += 0.04) for (let b = 0; b <= 2.0; b += 0.04) { const c = costo(a, b); if (c < best) { best = c; ba = a; bb = b; } }
    for (let st = 0.02; st > 0.002; st /= 2) for (const [da, db] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const c = costo(ba + da, bb + db); if (c < best) { best = c; ba += da; bb += db; } }
    f.rotation.set(sx, 0, -s * ba); nud.rotation.set(0, 0, -s * bb);
  }
  hand.updateMatrixWorld(true);
}
// Distancias con signo (mundo) a formas simples puestas con una matriz de
// mundo M (sin escala): un disco de eje z local (radio R, medio grueso h,
// cantos redondeados rb) y una caja (medias medidas hx, hy, hz, radio rb).
function sdfDisco(M, R, h, rb = 0.02) {
  const inv = new THREE.Matrix4().copy(M).invert(), v = new THREE.Vector3();
  return (x) => { v.copy(x).applyMatrix4(inv); const qx = Math.hypot(v.x, v.y) - (R - rb), qy = Math.abs(v.z) - (h - rb); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rb; };
}
function sdfCaja(M, hx, hy, hz, rb = 0.02) {
  const inv = new THREE.Matrix4().copy(M).invert(), v = new THREE.Vector3();
  return (x) => { v.copy(x).applyMatrix4(inv); const qx = Math.abs(v.x) - (hx - rb), qy = Math.abs(v.y) - (hy - rb), qz = Math.abs(v.z) - (hz - rb); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rb; };
}
// Reloj: cuerpo (cilindro de eje z, radio r, fondo D) y el aro de adelante (toro).
function sdfReloj(M, r, D) {
  const cuerpo = sdfDisco(M, r, D / 2, 0.005), inv = new THREE.Matrix4().copy(M).invert(), v = new THREE.Vector3();
  return (x) => { v.copy(x).applyMatrix4(inv); const aro = Math.hypot(Math.hypot(v.x, v.y) - (r - 0.012), v.z - D / 2) - 0.035; return Math.min(cuerpo(x), aro); };
}
const sdfUnion = (...fs) => (x) => Math.min(...fs.map((f) => f(x)));
// Pega un objeto a la mano (lo que la mano agarra la sigue sin resbalar):
// guarda su matriz relativa a la mano en la pose actual y devuelve
// seguir(), que lo vuelve a poner donde toca después de cada pose().
function pegarAMano(m, s, obj) {
  m.updateMatrixWorld(true); obj.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand;
  const rel = new THREE.Matrix4().copy(hand.matrixWorld).invert().multiply(obj.matrixWorld);
  const M = new THREE.Matrix4(), pM = new THREE.Matrix4();
  return () => {
    m.updateMatrixWorld(true);
    M.multiplyMatrices(hand.matrixWorld, rel);
    if (obj.parent) M.premultiply(pM.copy(obj.parent.matrixWorld).invert());
    M.decompose(obj.position, obj.quaternion, obj.scale);
  };
}

// Pulgar hacia atrás, por detrás del canto (ronda 2: el pulgar «plano»
// apuntaba arriba y la mano en el costado de la porción se leía como un
// pulgar arriba). En la mano: la palma mira a -s·x, los dedos a -y.
function pulgarAtras(m, s) {
  const th = m.userData.arms[s].hand.children[1];
  th.position.set(-0.035 * s, 0.03, 0.07);
  th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.35 * s, 1, -0.25).normalize());
}

// ---------- vida en reposo (ronda 3, punto 4 del brief) ----------
// Respira: el pecho (torso y la franja de la chaqueta) crece 1.5 % de ancho,
// 2 % de fondo y 1 % de alto, en un ciclo de 3.4 s. No mueve hombros ni
// manos: lo que la mano sostiene no se suelta.
function respirar(m, t, fase = 0) {
  const sp = m.userData.spine;
  if (!m.userData._pecho) m.userData._pecho = sp.children.filter((o) => o.isMesh && o.position.y > 0.2 && o.position.y < 0.6).map((o) => [o, o.scale.clone()]);
  const b = 0.5 - 0.5 * Math.cos(((t + fase) / 3.4) * 2 * PI);
  for (const [o, s0] of m.userData._pecho) o.scale.set(s0.x * (1 + 0.015 * b), s0.y * (1 + 0.01 * b), s0.z * (1 + 0.02 * b));
}
// Vaivén del peso de un pie al otro: cada «per» segundos pasa de un lado al
// otro en el 45 % del tramo (con curva) y se queda. Devuelve metros (± amp).
function vaiven(t, t0, per, amp) {
  const u = (t - t0) / per, k = Math.floor(u), f = u - k, a = ((k % 2) + 2) % 2 ? -1 : 1;
  return amp * lerp(-a, a, E.inOut(clamp(f / 0.45)));
}
// Cambia el peso de pie: todo el cuerpo (con lo que lleva en las manos) se
// corre w metros de lado y las piernas se inclinan para que los pies no se
// muevan del piso. El pie se ladea un poco (su canto baja hasta 0.12·sen φ);
// «sube» dice qué parte de eso sube (o baja, si es negativo) el cuerpo: el
// conductor ya tiene 5 mm de aire bajo la suela (0); la clienta, 9 mm antes
// del pasito (-0.8: baja un poco, así el canto alto no pasa de 1 cm) y 2 mm
// con el pie derecho después (0.7: sube, así el canto bajo no entra al
// piso). Escribe en la pose p y devuelve el corrimiento {x, y} del cuerpo
// (en el sistema del muñeco).
function cargarPeso(p, w, sube = 0) {
  const phi = -Math.asin(clamp(w / 0.55, -0.3, 0.3));
  p.hipzL = (p.hipzL ?? 0) - phi; p.hipzR = (p.hipzR ?? 0) + phi;
  const y = sube * 0.12 * Math.abs(Math.sin(phi)) - 0.615 * (1 - Math.cos(phi));
  p.y = (p.y ?? 0) + y;
  return { x: w, y };
}
// Aplica el corrimiento después de pose() (pose() no toca body.position.x).
const correrCuerpo = (m, d) => { m.userData.body.position.x = d.x; };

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
  c.position.set(-0.27, 0, 0.3); scene.add(c);
  scene.updateMatrixWorld(true);
  const dedos0 = capDedos(c);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18, smile: 1 };

  // Moneda gigante que flota sobre su pedestal (con un aro de luz): un pastel
  // con el 15 % gris arriba a la derecha y el 85 % naranja. El pedestal está
  // dentro de x < 960 en todo el plano (ronda 1: la cuña gris quedaba en la
  // franja de los botones).
  const R = 0.55, T = 0.15, CUT = 0.15 * PI, AB = PI / 3; // medio ángulo del 15 % y su bisectriz
  const PX = 0.78, PZ = -0.75, PS = 0.82; // pedestal: centro y escala
  const ped = new THREE.Group(); ped.position.set(PX, 0, PZ); ped.scale.setScalar(PS); scene.add(ped);
  const PH = 0.55;
  ped.add(at(mesh(G.cyl(0.5, 0.56, PH, 40), mat(DRC.carbon, { r: 0.6 })), 0, PH / 2, 0));
  ped.add(at(mesh(G.cyl(0.565, 0.565, 0.07, 40), mat(DRC.naranja, { r: 0.6 })), 0, PH - 0.16, 0));
  const aroM = new THREE.MeshStandardMaterial({ color: "#ffd2b0", emissive: "#ff8a4a", emissiveIntensity: 1.6, roughness: 0.5 });
  const aro = mesh(new THREE.TorusGeometry(0.4, 0.03, 10, 48), aroM, false);
  aro.rotation.x = PI / 2; aro.position.y = PH + 0.01; ped.add(aro);
  const Y_MON = PH * PS + 0.2 + R;
  const moneda = new THREE.Group(); moneda.position.set(PX, Y_MON, PZ); scene.add(moneda);
  const naranja = mat(DRC.naranja, { r: 0.5 }), naranja2 = mat(DRC.naranja2, { r: 0.5 });
  const pzA = porcion(R, AB + CUT, AB - CUT + 2 * PI, T, naranja, naranja2); moneda.add(pzA);
  // La cuña gris (la parte de la app) va en su propio grupo: cuando el 85 %
  // se va, baja al pedestal y se queda parada sobre su canto, más chica.
  const pzBg = new THREE.Group(); moneda.add(pzBg);
  const pzB = porcion(R, AB - CUT, AB + CUT, T, mat("#9a9da6", { r: 0.6 }), mat("#7d8089", { r: 0.6 })); pzBg.add(pzB);
  const GAP = 0.035, uB = V(Math.cos(AB), Math.sin(AB), 0);
  // Placa «15 %» (la parte de la app), gris, apoyada en el piso contra el
  // frente del pedestal (2 mm de aire). Ronda 3 (auditor v3 y Vendito: el
  // teléfono dibujado se leía como «▯ 15 %», el cuadrito de una letra que no
  // cargó): sin ícono; «15 %» grande y debajo «la app», las dos de más de 40 px.
  const P15W = 0.9, P15H = 0.6;
  const placa15Tex = canvasTex(1024, 683, (g, w, h) => {
    g.fillStyle = "#4a4d56"; roundRect(g, 0, 0, w, h, 80); g.fill();
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = "700 345px Poppins"; g.fillStyle = "#f2f3f6"; g.fillText("15 %", w / 2, 292);
    g.font = "600 300px Poppins"; g.fillStyle = "#d4d7de"; g.fillText("la app", w / 2, 570);
  });
  placa15Tex.colorSpace = THREE.SRGBColorSpace;
  // El grupo tiene el origen abajo (crece desde el piso, sin hundirse).
  const placa15 = new THREE.Group(); placa15.position.set(PX, 0.005, PZ + 0.565 * PS + 0.015 + 0.002); scene.add(placa15);
  placa15.add(at(mesh(G.box(P15W, P15H, 0.03, 0.05), mat("#3c3e46", { r: 0.7 })), 0, P15H / 2, 0));
  placa15.add(at(new THREE.Mesh(new THREE.PlaneGeometry(P15W - 0.02, P15H - 0.02), new THREE.MeshStandardMaterial({ map: placa15Tex, roughness: 0.75, transparent: true })), 0, P15H / 2, 0.017));
  // «85 %» sobre la cara naranja (crece en su palabra).
  const t85 = text3d(ctx.font, "85 %", { size: 0.34, depth: 0.04, bevel: 0.012, bevelSize: 0.008, mat: mat("#ffffff", { r: 0.5 }), side: mat("#d9d9de", { r: 0.6 }) });
  const t85g = new THREE.Group(); t85g.position.set(-0.05, -0.14, T / 2 + 0.035); t85g.add(t85); pzA.add(t85g);
  // Ronda 3 (auditor v3 y Vendito: en el video las manos seguían abiertas a
  // los lados, palmas a la cámara, «jazz hands»). La causa: el disco estaba a
  // la altura del hombro y a 47 cm de él; el antebrazo subía desde un codo más
  // bajo y los dedos apuntaban arriba (84 %). Ahora la porción es más chica
  // (0.55) y va más abajo y más adelante (pecho, 55 cm al frente del hombro):
  // los antebrazos van hacia adelante, las palmas miran al canto y los cuatro
  // dedos se doblan sobre la cara de adelante.
  const ESC_M = 0.55; // la porción se achica al llegar a las manos

  // Pose de sostener la porción: el disco frente al pecho, tomado por los dos
  // bordes (a las 3 y a las 9), con las palmas contra el canto, los dedos
  // doblados por delante y los pulgares por detrás.
  const CH = V(-0.27, 1.09, 0.89);
  const ESC_Z = 0.55; // y más delgada (de canto) en las manos: el antebrazo pasa por detrás sin tocarla
  const Rc = R * ESC_M, Hc = (T + 0.05) / 2 * ESC_M * ESC_Z;
  // Ronda 2: las manos toman la porción por los costados (a las 3 y a las 9,
  // un poco arriba del «85 %»), con la palma contra el canto y los dedos
  // doblados sobre la cara de adelante (el auditor v2 las veía abiertas debajo).
  const ANG9 = { 1: 0.14, [-1]: PI - 0.14 };
  // Centro de la palma 1.8 cm detrás del plano medio del disco: los dedos nacen
  // a la altura de la cara de adelante y se doblan sobre ella.
  const DZ9 = -0.018;
  const discoM = new THREE.Matrix4().makeTranslation(CH.x, CH.y, CH.z);
  // El rótulo «85 %» sobresale de la cara: los dedos tampoco lo pisan.
  const t85M = new THREE.Matrix4().makeTranslation(CH.x - 0.05 * ESC_M, CH.y - 0.14 * ESC_M, CH.z + (T / 2 + 0.035) * ESC_M * ESC_Z);
  const sdf9 = sdfUnion(sdfDisco(discoM, Rc, Hc, 0.015), sdfCaja(t85M, 0.36 * ESC_M, 0.15 * ESC_M, 0.035 * ESC_M * ESC_Z, 0.01));
  // Distancia del antebrazo (cápsula de radio 0.1, su punta llega más allá de
  // la palma) a la porción: el canto no puede meterse en la muñeca.
  const _w = V();
  const aireAntebrazo = (s) => { c.updateMatrixWorld(true); const el = c.userData.arms[s].el; let d = 1e9; for (let k = 0; k <= 8; k++) d = Math.min(d, sdf9(el.localToWorld(_w.set(0, -0.05 - 0.16 * k / 8, 0))) - 0.1); return d; };
  const sostenerDisco = (o) => {
    const p = { ...P0 };
    for (const s of [-1, 1]) {
      const a = ANG9[s], dir = V(Math.cos(a), Math.sin(a), 0);
      let aire = o.aire ?? 0.004, r = 0;
      for (let it = 0; it < 12; it++) {
        const obj = CH.clone().addScaledVector(dir, Rc + 0.083 + aire + (o.extra ?? 0)); obj.z += o.dz ?? DZ9; obj.y += o.dy ?? 0;
        // Dedos hacia adelante (antebrazo hacia la cámara), apenas hacia adentro y arriba.
        r = alcanzar(c, s, obj, dir.clone().negate(), p, {
          wN: 1.4, dedosDir: V(-s * 0.12, 0.18, 1).normalize(), wD: 1.0,
          inicios: [[-0.8, 0, 0.1, -0.8], [-0.6, -s * 0.2, 0.05, -1.0], [-1.0, s * 0.1, 0.1, -0.6], [-0.9, -s * 0.4, 0.2, -1.2], [-0.5, 0, 0.0, -1.3]],
        });
        c.pose(p);
        if (o.extra || aireAntebrazo(s) >= 0.004) break;
        aire += 0.005;
      }
      if (globalThis.__dbgD) console.log("disco", s, r.toFixed(4), "aire", aire.toFixed(3), "antebrazo", aireAntebrazo(s).toFixed(4));
    }
    c.pose(p);
    for (const s of [-1, 1]) { c.userData.dedos[s](o.extra ? 0.1 : 0.3); pulgarAtras(c, s); if (!o.extra) cerrarSDF(c, s, sdf9, { aire: 0.004 }); }
    return p;
  };
  const pHold = sostenerDisco({});
  const dedosHold = capDedos(c);
  const pOpen = sostenerDisco({ extra: 0.13, dy: 0.05 });
  const dedosOpen = capDedos(c);
  c.pose(P0); ponDedos(c, dedos0, dedos0, 0);

  // Frasco de propinas sobre un huacal a la izquierda.
  const JX = -1.47, JZ = -0.3;
  const hc = huacal(0.8, 0.5, 0.62); hc.position.set(JX, 0, JZ); scene.add(hc);
  const fr = frasco({ r: 0.3, alto: 0.66 }); const frG = new THREE.Group(); frG.position.set(JX, 0.5, JZ); frG.add(fr); scene.add(frG);
  const caen = [];
  const rc = prng(77);
  for (let i = 0; i < 14; i++) { const m = monedaAcostada(0.1); m.visible = false; scene.add(m); caen.push({ m, t0: 54.5 + i * 0.075 + rc() * 0.03, dx: (rc() - 0.5) * 0.2, dz: (rc() - 0.5) * 0.14, sp: 4 + rc() * 5, ph: rc() * 6 }); }
  const t100 = text3d(ctx.font, "100 %", { size: 0.33, depth: 0.08, bevel: 0.02, bevelSize: 0.012, mat: mat(DRC.naranja, { r: 0.5 }), side: mat(DRC.naranja2, { r: 0.6 }) });
  const tProp = text3d(ctx.font, "propinas", { size: 0.175, depth: 0.05, bevel: 0.012, bevelSize: 0.008, mat: mat("#ffffff", { r: 0.5 }), side: mat("#c9ccd4", { r: 0.6 }) });
  const t100g = new THREE.Group(); t100g.position.set(JX + 0.04, 2.36, JZ); t100g.add(t100); scene.add(t100g);
  const tPropG = new THREE.Group(); tPropG.position.set(JX - 0.04, 1.97, JZ); tPropG.add(tProp); scene.add(tPropG);
  // Placa oscura detrás de «100 %» (ronda 1: el naranja sobre el edificio
  // rosado se perdía).
  const placa100 = at(mesh(G.box(1.16, 0.42, 0.05, 0.12), mat(DRC.carbon, { r: 0.6 })), 0, 0, -0.08); t100g.add(placa100);
  // Placa oscura detrás de «propinas» (letra blanca sobre el cielo claro).
  const placa = at(mesh(G.box(0.95, 0.27, 0.05, 0.1), mat(DRC.carbon, { r: 0.6 })), 0, 0, -0.06); tPropG.add(placa);

  const T9 = { gira: 49.25, abre: 50.45, sube: 51.12, llega: 52.05, cierra: 52.3, jarro: 53.95, lluvia: 54.5, lleno: 55.56 };
  const pA0 = V(), pTmp = V();
  if (globalThis.__dbgD) globalThis.__dbgD.ganancia = { THREE, scene, camera, c, pzA, pzB, pzBg, placa15, moneda, ped, fr, frG, hc, caen: caen.map((q) => q.m), t100g, tPropG, cajasP };

  return {
    scene, camera, bloom: 0.4, vig: 0.26,
    update(t) {
      // Cámara: plano general desde arriba que se acerca despacio y al final
      // mira un poco hacia el frasco.
      const kz = seg(t, 48.3, 57.3, E.inOutSine), kp = seg(t, 53.6, 55.2, E.inOut);
      camera.position.set(lerp(0.05, -0.3, kp), lerp(4.75, 4.55, kz), lerp(9.5, 9.0, kz));
      camera.lookAt(lerp(-0.05, -0.36, kp), 0.28, 0);
      // Moneda: flota (sube y baja), gira una vuelta al «¿Eres conductor?» y se parte.
      const kg = seg(t, T9.gira, T9.gira + 1.0, E.inOut);
      moneda.rotation.y = kg * PI * 2;
      moneda.position.y = Y_MON + 0.04 * Math.sin(t * 2.1);
      // La cuña gris: se separa un poco y, cuando el 85 % ya está en las manos,
      // baja al pedestal (en arco), se achica y queda parada sobre su canto.
      const km = seg(t, T9.llega + 0.05, T9.llega + 0.85, E.inOut);
      const gap = GAP * seg(t, T9.abre, T9.abre + 0.35, E.outBack) * (1 - km);
      pzB.position.copy(uB).multiplyScalar(gap);
      // Queda acostada sobre el pedestal (cara arriba, la punta hacia atrás),
      // dentro del aro, como una tajada en su plato.
      const SCB = 0.6;
      pTmp.set(PX - moneda.position.x, PH * PS + (T + 0.05) / 2 * SCB + 0.004 - moneda.position.y + 0.16 * Math.sin(PI * km), PZ - 0.17 - moneda.position.z);
      pzBg.position.copy(pTmp).multiplyScalar(km);
      pzBg.rotation.set(-PI / 2 * km, 0, (-PI / 2 - AB) * km);
      pzBg.scale.setScalar(lerp(1, SCB, km));
      aroM.emissiveIntensity = lerp(1.6, 0.35, seg(t, T9.llega, T9.llega + 0.6, E.inOut));
      placa15.scale.setScalar(crece(t, T9.llega + 0.75, 0.42));
      // 85 %: se despega (anticipa hacia atrás), sube en arco y baja a las manos.
      const ks = seg(t, T9.sube, T9.llega, E.inOut);
      // Ronda 3: cambia el peso de pie cada 2.7 s (2 cm); la porción que
      // sostiene va con el cuerpo (se suma el corrimiento mientras llega).
      const pPeso = {}, dPeso = cargarPeso(pPeso, vaiven(t, 48.2, 2.7, 0.018));
      if (t < T9.sube) { pzA.position.set(0, -0.05 * Math.sin(PI * seg(t, T9.sube - 0.3, T9.sube, E.lin)), 0); pzA.rotation.set(0, 0, 0); pzA.scale.setScalar(1); }
      else {
        // En coordenadas de mundo (la moneda ya no gira: kg = 1).
        pA0.copy(moneda.position);
        // Sale hacia adelante, cruza por delante del pecho (z 1.5, lejos del
        // casco y del hombro; la cara queda a la vista) y al final se acerca a las manos.
        const u = seg(t, T9.sube, T9.llega, E.lin), u1 = clamp(u / 0.85);
        const kx = E.inOut(u1), kz1 = E.inOut(clamp(u / 0.45)), kz2 = E.inOut(seg(u, 0.85, 1, E.lin));
        pTmp.set(lerp(pA0.x, CH.x, kx), lerp(pA0.y, CH.y, kx) + 0.15 * Math.sin(PI * u1), lerp(lerp(pA0.z, 1.5, kz1), CH.z, kz2));
        const asienta = 0;
        const kPeso = E.inOut(u);
        pzA.position.set(pTmp.x + dPeso.x * kPeso - moneda.position.x, pTmp.y + dPeso.y * kPeso - moneda.position.y + asienta, pTmp.z - moneda.position.z);
        pzA.rotation.set(0, 0, Math.sin(PI * u) * 0.3 * (1 - u));
        pzA.scale.setScalar(lerp(1, ESC_M, E.inOut(u))); pzA.scale.z *= lerp(1, ESC_Z, E.inOut(u));
      }
      // Rótulo «85 %»: crece en «ochenta y cinco por ciento».
      t85g.scale.setScalar(crece(t, 51.6, 0.5));
      // Brazos: reposo → abiertos (reciben) → cerrados sobre el canto.
      const ko = seg(t, T9.sube + 0.25, T9.llega - 0.05, E.inOut), kc = seg(t, T9.llega, T9.cierra, E.inOut);
      let p = mezcla(mezcla(P0, pOpen, ko), pHold, kc);
      // Antes de recibir: mira a la cámara («¿Eres conductor?»), luego a la moneda.
      const look = key(t, [[48.3, 0.05], [49.6, 0.0], [50.3, 0.32], [51.3, 0.32], [52.0, -0.05], [54.2, -0.05], [55.0, -0.38], [56.3, -0.38], [56.9, 0.0]]);
      // Ronda 3: en «de la tarifa» baja la vista a la porción que tiene en las manos.
      const nod = key(t, [[48.3, -0.04], [49.3, 0.06], [49.8, -0.04], [51.6, 0.02], [52.25, -0.02], [52.75, 0.14], [53.35, 0.13], [53.9, -0.06], [56.6, -0.03], [57.2, -0.06]]);
      p = { ...p, look, nod, blink: blinkAt(t, 3), smile: lerp(1, 1.35, seg(t, 52.2, 52.6)), smileW: lerp(1, 1.12, seg(t, 52.2, 52.6)), brow: 0.015 * seg(t, 52.2, 52.6), ...pPeso };
      c.pose(p); correrCuerpo(c, dPeso); respirar(c, t, 0.4);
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
        // Ronda 2: arriba bajan por detrás de los letreros «100 %» y
        // «propinas» (75 cm más atrás) y se acercan al frasco al pasar bajo ellos.
        const zf = -0.75 * (1 - E.inOut(clamp((2.05 - y) / 0.6)));
        q.m.position.set(JX + q.dx, y, JZ + q.dz + zf);
        q.m.rotation.set(Math.sin(t * q.sp + q.ph) * 0.5, t * q.sp, Math.cos(t * q.sp * 0.7 + q.ph) * 0.4);
      }
      // «100 %» al llenarse; «propinas» en su palabra.
      t100g.scale.setScalar(crece(t, 54.84, 0.45));
      tPropG.scale.setScalar(crece(t, 55.92, 0.42));
      t100g.rotation.y = 0.12 * Math.sin(t * 1.3); tPropG.rotation.y = 0.1 * Math.sin(t * 1.3 + 0.6);
    },
  };
}

// Tarjeta de pedido (frente +z, centro en el origen): blanca con franja
// naranja, una caja y una ruta corta. Sin cifras.
function tarjetaPedido(seed, o = {}) {
  const W = 0.66, H = 0.45, T = 0.05, r = prng(seed);
  const g = new THREE.Group();
  const tex = canvasTex(512, 347, (c, w, h) => {
    c.fillStyle = "#fbfaf6"; roundRect(c, 0, 0, w, h, 36); c.fill();
    c.save(); roundRect(c, 0, 0, w, h, 36); c.clip(); c.fillStyle = DRC.naranja; c.fillRect(0, 0, w, 104); c.restore();
    // Caja (ícono) en la franja.
    c.fillStyle = "#ffffff"; roundRect(c, 30, 20, 66, 62, 10); c.fill();
    c.fillStyle = DRC.naranja2; c.fillRect(57, 20, 12, 62); c.fillRect(30, 40, 66, 7);
    // Dos rayas blancas (el «texto» del pedido, sin letras).
    c.fillStyle = "rgba(255,255,255,0.95)"; roundRect(c, 122, 30, 190 + r() * 120, 18, 9); c.fill();
    c.fillStyle = "rgba(255,255,255,0.7)"; roundRect(c, 122, 60, 120 + r() * 90, 14, 7); c.fill();
    // Ruta: punto de salida, línea punteada curva y pin de llegada.
    const x0 = 70, y0 = 270, x1 = 400 + r() * 50, y1 = 170 + r() * 60, cx = 200 + r() * 80, cy = 140 + r() * 100;
    c.strokeStyle = "#2b2c32"; c.lineWidth = 12; c.lineCap = "round"; c.setLineDash([2, 26]);
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#2b2c32"; c.beginPath(); c.arc(x0, y0, 18, 0, PI * 2); c.fill();
    c.fillStyle = "#fbfaf6"; c.beginPath(); c.arc(x0, y0, 8, 0, PI * 2); c.fill();
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(x1, y1 - 22, 26, PI, 0); c.lineTo(x1, y1 + 22); c.closePath(); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x1, y1 - 22, 10, 0, PI * 2); c.fill();
  });
  // Ronda 2: todo va dentro de «lienzo», que la elegida agranda (en x e y,
  // con centro en el punto donde la agarra la mano: el canto de arriba no se
  // mueve bajo los dedos y el grueso no cambia).
  const lienzo = new THREE.Group(); g.add(lienzo);
  const cuerpo = mesh(G.box(W, H, T, 0.04), mat("#f3f0ea", { r: 0.7 })); cuerpo.name = "tarjeta"; lienzo.add(cuerpo);
  const cara = new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.12, roughness: 0.7, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.012, H - 0.012), cara); f.position.z = T / 2 + 0.002; lienzo.add(f);
  // Texto del pedido (solo la elegida): aparece mientras la tarjeta crece.
  let caraTxt = null;
  if (o.texto) {
    const tt = canvasTex(1024, 694, (c, w, h) => {
      c.fillStyle = "#fbfaf6"; roundRect(c, 0, 0, w, h, 70); c.fill();
      c.save(); roundRect(c, 0, 0, w, h, 70); c.clip(); c.fillStyle = DRC.naranja; c.fillRect(0, 0, w, 282); c.restore();
      c.textAlign = "center"; c.textBaseline = "alphabetic";
      c.fillStyle = "#ffffff"; c.font = "700 222px Poppins"; c.fillText(o.texto[0], w / 2, 210);
      // Pin naranja y el barrio.
      c.font = "700 222px Poppins"; const tw = c.measureText(o.texto[1]).width, x0 = (w - tw - 110) / 2;
      c.fillStyle = DRC.naranja; c.beginPath(); c.arc(x0 + 40, 432, 40, PI, 0); c.lineTo(x0 + 40, 518); c.closePath(); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x0 + 40, 432, 16, 0, PI * 2); c.fill();
      c.fillStyle = "#1d1e23"; c.textAlign = "left"; c.fillText(o.texto[1], x0 + 110, 518);
      // Ruta punteada corta.
      c.strokeStyle = "#2b2c32"; c.lineWidth = 16; c.lineCap = "round"; c.setLineDash([2, 34]);
      c.beginPath(); c.moveTo(150, 628); c.quadraticCurveTo(512, 570, 874, 622); c.stroke(); c.setLineDash([]);
    });
    caraTxt = new THREE.MeshStandardMaterial({ map: tt, emissive: "#ffffff", emissiveMap: tt, emissiveIntensity: 0.12, roughness: 0.7, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const ft = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.012, H - 0.012), caraTxt); ft.position.z = T / 2 + 0.003; ft.renderOrder = 2; lienzo.add(ft);
  }
  // Marco de luz (solo la elegida).
  const marco = mesh(G.box(W + 0.07, H + 0.07, T * 0.6, 0.06), new THREE.MeshStandardMaterial({ color: "#ffb085", emissive: "#ff7a3d", emissiveIntensity: 1.8, roughness: 0.5 }), false);
  marco.position.z = -0.012; marco.scale.setScalar(0.0001); lienzo.add(marco);
  // Agranda el lienzo s veces en x e y con centro en (cx, cy) (local).
  const crecer = (s, cx, cy) => { lienzo.scale.set(s, s, 1); lienzo.position.set(cx * (1 - s), cy * (1 - s), 0); };
  g.userData = { W, H, T, cuerpo, cara, caraTxt, marco, lienzo, crecer };
  return sombrasG(g);
}
function sombrasG(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); return g; }

// Despertador naranja (frente +z, centro del disco en el origen): campanas
// arriba (a las 11 y a la 1), patas abajo; el canto libre a las 3 y a las 9.
function reloj(o = {}) {
  const R = o.r ?? 0.4, D = o.fondo ?? 0.2, g = new THREE.Group();
  const nar = mat(DRC.naranja, { r: 0.5 }), nar2 = mat(DRC.naranja2, { r: 0.5 }), metal = mat("#c9ccd4", { r: 0.4, m: 0.6 }), osc = mat("#1b1c21", { r: 0.5 });
  const cuerpo = mesh(G.cyl(R, R, D, 48), nar); cuerpo.rotation.x = PI / 2; cuerpo.name = "cuerpo"; g.add(cuerpo);
  const aro = mesh(new THREE.TorusGeometry(R - 0.012, 0.035, 12, 48), nar2); aro.position.z = D / 2; g.add(aro);
  const tex = canvasTex(512, 512, (c, w) => {
    c.fillStyle = "#fbfaf6"; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, PI * 2); c.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2, l = i % 3 ? 26 : 50, wd = i % 3 ? 10 : 18;
      c.save(); c.translate(w / 2, w / 2); c.rotate(a); c.fillStyle = i % 3 ? "#5a5d66" : "#17181c"; roundRect(c, -wd / 2, -w / 2 + 30, wd, l, wd / 2); c.fill(); c.restore();
    }
  });
  const caraM = new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.1, roughness: 0.7 });
  const cara = new THREE.Mesh(new THREE.CircleGeometry(R - 0.045, 48), caraM); cara.position.z = D / 2 + 0.004; g.add(cara);
  const aguja = (l, w, z) => { const p = new THREE.Group(); p.position.z = D / 2 + z; const a = mesh(G.box(w, l, 0.014, 0.006), osc, false); a.position.y = l / 2 - 0.03; p.add(a); g.add(p); return p; };
  const horario = aguja(R * 0.45, 0.04, 0.016), minutero = aguja(R * 0.68, 0.03, 0.03);
  g.add(at(mesh(G.cyl(0.035, 0.035, 0.03, 20), nar2, false), 0, 0, D / 2 + 0.04)).children.at(-1).rotation.x = PI / 2;
  for (const s of [-1, 1]) {
    const a = PI / 2 + s * 0.72, p = V(Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), -0.01);
    const cam = mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, PI * 2, 0, PI / 2), metal); cam.position.copy(p); cam.rotation.z = a - PI / 2; g.add(cam);
    const base = mesh(G.cyl(0.13, 0.13, 0.025, 24), metal); base.position.copy(p); base.rotation.z = a - PI / 2; g.add(base);
    const pata = mesh(G.cyl(0.035, 0.05, 0.12, 12), osc); const b = -PI / 2 + s * 0.62; pata.position.set(Math.cos(b) * (R + 0.03), Math.sin(b) * (R + 0.03), 0); pata.rotation.z = b + PI / 2; g.add(pata);
  }
  g.add(at(mesh(G.box(0.06, 0.12, 0.06, 0.02), metal), 0, R + 0.06, -0.01));
  g.add(at(mesh(G.sph(0.045, 16), metal), 0, R + 0.13, -0.01));
  g.userData = { R: R + 0.023, D, horario, minutero, caraM };
  return sombrasG(g);
}

// ======================================================================
// 10. ELIGES (57.13–61.72): en «eliges» agarra una tarjeta de pedido por el
// borde de arriba, se ilumina y se la queda (las demás se apartan); en «tu
// tiempo» un reloj se posa en la palma de su otra mano.
// Voz: eliges 57.67–58.07, entregas 58.31–59.15, tiempo 59.67, pertenece 60.47–61.35.
// ======================================================================
export async function eliges(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#2f3470", bottom: "#ff9f82", fog: "#c98d93", fogNear: 13, fogFar: 42, fov: 40,
    keyColor: "#ffd2ad", key: 2.5, keyPos: [-5, 8, 7], rimColor: "#a9bcff", rim: 1.3, rimPos: [6, 5, -6],
    hemiTop: "#b4bcff", hemiBottom: "#6a4444", hemi: 0.7, shadowSize: 6,
  });
  sol.target.position.set(0, 0, 0);
  // Azotea al anochecer: piso de concreto con rayas de estacionamiento,
  // pretil con guirnalda de focos y la ciudad atrás.
  const az = piso({ ancho: 10, fondo: 8, color: "#6b6d78", borde: "#33343b" }); az.position.z = 0.8; scene.add(az);
  const rayaM = mat(DRC.naranja, { r: 0.8 });
  for (const x of [-3.3, -1.7, 1.7, 3.3]) scene.add(at(mesh(new THREE.BoxGeometry(0.08, 0.006, 3.0), rayaM, false), x, 0.004, -0.6));
  scene.add(at(mesh(new THREE.BoxGeometry(8.0, 0.006, 0.08), rayaM, false), 0, 0.004, -2.1));
  const pretil = mat("#e3cfbb", { r: 0.85 });
  scene.add(at(mesh(G.box(12, 0.85, 0.3, 0.06), pretil), 0, 0.42, -3.2));
  scene.add(at(mesh(G.box(12.1, 0.08, 0.38, 0.03), mat("#f3e3d0", { r: 0.8 })), 0, 0.87, -3.2));
  const focoM = new THREE.MeshStandardMaterial({ color: "#fff1c9", emissive: "#ffc46a", emissiveIntensity: 1.6, roughness: 0.5 });
  const posteM = mat("#2b2c32", { r: 0.5, m: 0.4 });
  const postes = [-4.2, -1.4, 1.4, 4.2];
  for (const x of postes) scene.add(at(mesh(G.cyl(0.04, 0.05, 2.6, 10), posteM), x, 1.3 + 0.85, -3.25));
  for (let i = 0; i < postes.length - 1; i++) {
    const a = postes[i], b = postes[i + 1], pts = [];
    for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push(V(lerp(a, b, u), 3.35 - 0.45 * Math.sin(PI * u), -3.25)); }
    const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 6, false), posteM, false); scene.add(cable);
    for (let k = 1; k < 8; k++) { const u = k / 8; scene.add(at(mesh(G.sph(0.055, 12), focoM, false), lerp(a, b, u), 3.35 - 0.45 * Math.sin(PI * u) - 0.07, -3.25)); }
  }
  const ciudad = new THREE.Group(); ciudad.position.z = -14; scene.add(ciudad);
  const rcd = prng(9);
  const torreTex = (c0) => canvasTex(128, 512, (c, W, H) => { c.fillStyle = c0; c.fillRect(0, 0, W, H); for (let y = 12; y < H - 8; y += 22) for (let x = 10; x < W - 8; x += 22) { const on = rcd() < 0.45; c.fillStyle = on ? "#ffd28a" : "#3a3f6a"; c.fillRect(x, y, 12, 12); } });
  const cols = ["#5a5f9a", "#6a5a8e", "#4e5a8a", "#76608e"];
  for (let i = 0; i < 14; i++) {
    const w = 1.6 + rcd() * 1.6, h = 3 + rcd() * 7, x = -14 + i * 2.1 + rcd() * 0.6, z = -rcd() * 5;
    const tx = torreTex(cols[i % 4]); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(w / 1.6, h / 6);
    ciudad.add(at(mesh(G.box(w, h, 1.6, 0.06), new THREE.MeshStandardMaterial({ map: tx, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0.35, roughness: 0.8 }), false), x, h / 2 - 1, z));
  }
  for (const [x, sd] of [[-5.2, 4], [3.6, 9], [6.0, 17]]) { const p = palmera({ alto: 3.0, semilla: sd, inclinacion: 0.25, dir: 1.2 }); p.position.set(x, 0, -6.5); scene.add(p); }
  // Utilería: la moto estacionada, un aire acondicionado, cajas y una maceta.
  const mt = moto(); mt.position.set(-2.1, 0, -1.7); mt.rotation.y = PI / 2 - 0.35; scene.add(mt);
  const ac = new THREE.Group(); ac.position.set(2.3, 0, -2.2); scene.add(ac);
  ac.add(at(mesh(G.box(1.0, 0.75, 0.6, 0.06), mat("#d9dbe0", { r: 0.7 })), 0, 0.4, 0));
  const rej = mesh(G.cyl(0.25, 0.25, 0.02, 32), mat("#8d919b", { r: 0.6 })); rej.rotation.x = PI / 2; rej.position.set(0.18, 0.42, 0.31); ac.add(rej);
  const aspa = new THREE.Group(); aspa.position.set(0.18, 0.42, 0.33); ac.add(aspa);
  for (let i = 0; i < 3; i++) { const b = mesh(G.box(0.07, 0.2, 0.01, 0.005), mat("#5a5d66", { r: 0.6 }), false); b.position.y = 0.1; const pv = new THREE.Group(); pv.rotation.z = (i / 3) * PI * 2; pv.add(b); aspa.add(pv); }
  const cj1 = caja(); cj1.position.set(1.65, 0, -1.5); cj1.rotation.y = -0.3; scene.add(cj1);
  const cj2 = caja({ ancho: 0.46, alto: 0.3, fondo: 0.38 }); cj2.position.set(1.62, 0.38, -1.52); cj2.rotation.y = 0.15; scene.add(cj2);
  const mc = maceta(21, "#3fae9f"); mc.position.set(-2.6, 0, 1.9); scene.add(mc);
  const mc2 = maceta(4, "#e9876a"); mc2.position.set(-1.3, 0, 3.1); mc2.scale.setScalar(0.85); scene.add(mc2);
  const cj3 = caja({ ancho: 0.5, alto: 0.34, fondo: 0.4 }); cj3.position.set(-1.55, 0, 2.2); cj3.rotation.y = 0.4; scene.add(cj3);
  const mc3 = maceta(33, "#f3b27f"); mc3.position.set(-2.1, 0, 1.0); scene.add(mc3);
  // Conos. Ronda 2: sin la flecha pintada ni el banco rojo (no querían decir
  // nada); al frente, una pila de paquetes por entregar.
  for (const [x, z] of [[1.3, 2.1], [1.55, 2.75]]) {
    const cn = new THREE.Group(); cn.position.set(x, 0, z); scene.add(cn);
    cn.add(at(mesh(G.box(0.4, 0.05, 0.4, 0.02), mat(DRC.naranja2, { r: 0.6 })), 0, 0.025, 0));
    cn.add(at(mesh(new THREE.ConeGeometry(0.16, 0.52, 24), mat(DRC.naranja, { r: 0.6 })), 0, 0.3, 0));
    cn.add(at(mesh(G.cyl(0.105, 0.12, 0.08, 24), mat("#f5f5f7", { r: 0.6 })), 0, 0.28, 0));
  }
  const pila = new THREE.Group(); pila.position.set(0.35, 0, 3.0); pila.rotation.y = -0.15; scene.add(pila);
  { const a = caja(); pila.add(a); const b = caja({ ancho: 0.62, alto: 0.4, fondo: 0.44 }); b.position.set(-0.68, 0, 0.06); b.rotation.y = 0.2; pila.add(b);
    const d = caja({ ancho: 0.44, alto: 0.3, fondo: 0.36 }); d.position.set(0.03, 0.38, 0.0); d.rotation.y = 0.3; pila.add(d); }

  // Conductor.
  const c = conductor({ casco: true, visorAbierto: 1 });
  c.position.set(0, 0, 0.3); scene.add(c);
  scene.updateMatrixWorld(true);
  const dedos0 = capDedos(c);
  const P0 = { shLx: 0.05, shRx: -0.04, shLz: 0.14, shRz: 0.1, elL: -0.22, elR: -0.3, smile: 1 };
  c.pose(P0); c.updateMatrixWorld(true);

  // Tarjetas: dos a cada lado, entre la cadera y la cabeza, un poco al frente.
  // La elegida (abajo a la derecha) queda al alcance de su mano derecha y de
  // frente a la cámara.
  // Ronda 2: las otras tres, más chicas (0.8) y adentro del cuadro (x 60–960).
  const BASE = [
    { p: V(-0.9, 2.1, 0.85), ry: 0.3, ph: 0.3, s: 0.8 }, { p: V(-0.92, 1.25, 0.95), ry: 0.38, ph: 2.1, s: 0.8 },
    { p: V(0.92, 2.24, 0.85), ry: -0.3, ph: 4.0, s: 0.8 }, { p: V(0.84, 1.02, 0.82), ry: 0.0, ph: 1.2, s: 1 },
  ];
  const ELEG = 3;
  const cards = BASE.map((b, i) => { const g = tarjetaPedido(40 + i * 7, i === ELEG ? { texto: ["Entrega", "Brickell"] } : {}); g.position.copy(b.p); g.rotation.y = b.ry; g.scale.setScalar(b.s); scene.add(g); return g; });
  const sel = cards[ELEG];
  const TW = sel.userData.W, TH = sel.userData.H, TT = sel.userData.T;
  // Ronda 1: la mano derecha la agarra de verdad por el borde de arriba
  // (palma encima del canto, dedos doblados por delante de la cara) y se la
  // queda; la tarjeta sigue a la mano (pegarAMano) hasta el final.
  const palmaAbajo = V(0, -1, 0), dedosAdelante = V(-0.1, -0.4, 1).normalize();
  const pGrab = { ...P0 };
  sel.updateMatrixWorld(true);
  const sdfT = sdfCaja(sel.matrixWorld.clone(), TW / 2, TH / 2, TT / 2, 0.04);
  // La palma sube de a 5 mm hasta que el antebrazo (cápsula gruesa, su punta
  // pasa la palma) no toque el canto.
  const _wT = V(), elT = c.userData.arms[1].el;
  let rGrab = 0;
  for (let it = 0, dy = 0.01; it < 12; it++, dy += 0.005) {
    rGrab = alcanzar(c, 1, sel.localToWorld(V(-0.16, TH / 2 + 0.083 + dy, 0.035)), palmaAbajo, pGrab, { wN: 1.5, dedosDir: dedosAdelante, wD: 0.8,
      inicios: [[-0.9, 0, 0.1, -0.9], [-1.1, -0.3, 0.05, -1.0], [-0.7, 0.2, 0.2, -1.4], [-1.3, 0.5, 0.3, -0.6]] });
    c.pose(pGrab); c.updateMatrixWorld(true);
    let d = 1e9; for (let k = 0; k <= 8; k++) d = Math.min(d, sdfT(elT.localToWorld(_wT.set(0, -0.05 - 0.16 * k / 8, 0))) - 0.1);
    if (d >= 0.008) break;
  }
  c.pose(pGrab); c.userData.dedos[1](0.2); pulgar(c, 1, "plano");
  cerrarSDF(c, 1, sdfT, { aire: 0.006 });
  const dedosGrab = capDedos(c);
  const seguirT = pegarAMano(c, 1, sel);
  // Abierta, un poco antes de cerrar (llega con los dedos estirados).
  c.userData.dedos[1](0.05); const dedosGrabA = capDedos(c);
  // Antes de agarrarla: la misma mano 9 cm más arriba (baja derecho al canto).
  const pAbove = { ...pGrab };
  alcanzar(c, 1, sel.localToWorld(V(-0.16, TH / 2 + 0.083 + 0.01 + 0.09, 0.035)), palmaAbajo, pAbove, { wN: 1.5, dedosDir: dedosAdelante, wD: 0.8, inicios: [[pGrab.shRx, pGrab.shRy ?? 0, pGrab.shRz ?? 0.12, pGrab.elR]] });
  // Y antes, por dentro del borde izquierdo de la tarjeta (la mano sube por
  // fuera de ella, no la atraviesa).
  const pMid = { ...pAbove };
  alcanzar(c, 1, V(0.36, 1.42, 0.8), palmaAbajo, pMid, { wN: 1.0, dedosDir: dedosAdelante, wD: 0.6, inicios: [[pAbove.shRx, pAbove.shRy ?? 0, pAbove.shRz ?? 0.12, pAbove.elR], [-1.0, 0, 0.1, -1.0]] });
  // Y al arrancar, sube por delante del cuerpo (por dentro, lejos del canto).
  const pUp = { ...pMid };
  alcanzar(c, 1, V(0.26, 1.12, 0.62), palmaAbajo, pUp, { wN: 0.6, dedosDir: dedosAdelante, wD: 0.3, inicios: [[pMid.shRx, pMid.shRy ?? 0, pMid.shRz ?? 0.12, pMid.elR], [-0.8, 0, 0.1, -1.2]] });
  // La muestra: la sube frente al hombro derecho, de frente a la cámara.
  // Ronda 2: 18 cm más adentro y 12 cm más abajo (crece y no debe pasar de x 960 ni tapar la cara).
  const pShow = { ...pGrab };
  const rShow = alcanzar(c, 1, V(0.38, 1.38, 0.84), palmaAbajo, pShow, { wN: 1.5, dedosDir: V(-0.1, -0.4, 1).normalize(), wD: 0.8,
    inicios: [[-1.2, 0, 0.1, -1.2], [-1.4, -0.3, 0.05, -1.0], [-1.0, 0.2, 0.2, -1.6]] });
  if (globalThis.__dbgD) console.log("tarjeta", rGrab.toFixed(4), rShow.toFixed(4));
  c.pose(P0); ponDedos(c, dedos0, dedos0, 0);
  sel.position.copy(BASE[ELEG].p); sel.rotation.set(0, BASE[ELEG].ry, 0); sel.scale.setScalar(1);

  const _w10 = V();
  // Reloj: entra por la izquierda y se posa en la palma izquierda (hacia
  // arriba), con los dedos doblados por delante del aro. Ronda 1: la derecha
  // ya tiene la tarjeta.
  const rl = reloj({ r: 0.29, fondo: 0.2 }); scene.add(rl);
  const pClock = { ...P0 };
  const PALMA_I = V(-0.72, 0.95, 0.74);
  const rClock = alcanzar(c, -1, PALMA_I, V(0, 1, 0), pClock, { wN: 1.5, dedosDir: V(0.15, 0.1, 1).normalize(), wD: 0.8,
    inicios: [[-0.9, 0, 0.1, -0.9], [-1.1, 0.3, 0.05, -1.0], [-0.7, -0.2, 0.2, -1.4], [-1.2, 0.8, 0.2, -0.9]] });
  c.pose(pClock); c.updateMatrixWorld(true);
  const hI = c.userData.arms[-1].hand, hIp = hI.getWorldPosition(V());
  // Centro del reloj: derecho, sobre la palma. Sube de a 5 mm hasta que ni la
  // palma (elipsoide) ni el antebrazo (cápsula de radio 0.1) toquen el reloj.
  const CR = hIp.clone(); CR.z = hIp.z + 0.09; CR.y = hIp.y + 0.083 + 0.004 + 0.29;
  const palmaPts = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const d = V(x, y, z).normalize(); palmaPts.push(V(d.x * 0.083, d.y * 0.098, d.z * 0.104)); }
  const elI = c.userData.arms[-1].el;
  let sdfR = null;
  for (let it = 0; it < 30; it++) {
    rl.position.copy(CR); rl.rotation.set(0, 0, 0); rl.updateMatrixWorld(true);
    sdfR = sdfReloj(rl.matrixWorld.clone(), rl.userData.R - 0.023, rl.userData.D);
    let d = 1e9;
    for (const q of palmaPts) d = Math.min(d, sdfR(hI.localToWorld(_w10.copy(q))));
    for (let k = 0; k <= 8; k++) d = Math.min(d, sdfR(elI.localToWorld(_w10.set(0, -0.05 - 0.16 * k / 8, 0))) - 0.1);
    if (d >= 0.004) break;
    CR.y += 0.005;
  }
  c.userData.dedos[-1](0.25); pulgar(c, -1, "plano");
  cerrarSDF(c, -1, sdfR, { aire: 0.006 });
  const dedosClock = capDedos(c);
  const seguirR = pegarAMano(c, -1, rl);
  c.userData.dedos[-1](0.08); const dedosClockA = capDedos(c);
  // Abierta y 7 cm más abajo, esperando (el reloj llega cuando la mano ya está quieta debajo).
  const pClockA = { ...pClock };
  alcanzar(c, -1, hIp.clone().add(V(0, -0.07, 0)), V(0, 1, 0), pClockA, { wN: 1.5, dedosDir: V(0.15, 0.1, 1).normalize(), wD: 0.8, inicios: [[pClock.shLx, pClock.shLy ?? 0, pClock.shLz ?? 0.12, pClock.elL]] });
  const pClockB = { ...pClock, shLx: pClock.shLx - 0.04, shLz: (pClock.shLz ?? 0.12) + 0.05 };
  if (globalThis.__dbgD) console.log("reloj", rClock.toFixed(4), "sube", (CR.y - hIp.y - 0.397).toFixed(3), "palma", hIp.toArray().map((x) => x.toFixed(2)).join(","));
  c.pose(P0); ponDedos(c, dedos0, dedos0, 0);

  const CREC = 1.45;
  const T10 = { toca0: 57.12, agarra: 57.86, sube: 58.12, arriba: 58.85, aparta: 58.15, reloj0: 59.3, llega: 60.2, cierra: 60.4 };
  const RIN = V(-2.7, 1.5, 1.35);
  const pTmp = V();
  if (globalThis.__dbgD) globalThis.__dbgD.eliges = { THREE, scene, camera, c, cards, sel, rl, mt };

  return {
    scene, camera, bloom: 0.55, vig: 0.3,
    update(t) {
      const kz = seg(t, 56.9, 61.9, E.inOutSine);
      camera.position.set(lerp(0.2, 0.05, kz), lerp(4.3, 4.15, kz), lerp(8.5, 8.1, kz));
      camera.lookAt(0, 0.3, 0.3);
      aspa.rotation.z = -t * 7;
      // Brazo derecho: anticipa, alcanza la tarjeta, la agarra y la sube.
      const kA = key(t, [[T10.toca0, 0], [T10.toca0 + 0.12, -0.08, E.inOut], [T10.agarra - 0.3, 1, E.lin]]), kA2 = seg(t, T10.agarra - 0.14, T10.agarra, E.inOut);
      const kS = seg(t, T10.sube, T10.arriba, E.inOut);
      const kM = seg(t, T10.agarra - 0.3, T10.agarra - 0.14, E.inOut);
      let p = kA < 0 ? mezcla(P0, { ...P0, shRx: P0.shRx + 0.12, elR: P0.elR + 0.08 }, -kA / 0.08) : kA < 0.5 ? mezcla(P0, pUp, kA / 0.5) : mezcla(pUp, pMid, (kA - 0.5) / 0.5);
      if (kM > 0) p = mezcla(pMid, pAbove, kM);
      if (kA2 > 0) p = mezcla(pAbove, pGrab, kA2);
      if (kS > 0) p = mezcla(pGrab, pShow, kS);
      // Brazo izquierdo: se abre abajo, recibe el reloj y lo sube un poco.
      const kO = seg(t, T10.reloj0 + 0.2, 59.95, E.inOut), kU = seg(t, 59.95, T10.llega, E.inOut), kR = seg(t, T10.llega, T10.cierra, E.inOut), kB = seg(t, 60.5, 61.2, E.inOut);
      const pI = kB > 0 ? mezcla(pClock, pClockB, kB) : kU > 0 ? mezcla(pClockA, pClock, kU) : mezcla(P0, pClockA, kO);
      for (const n of ["shLx", "shLy", "shLz", "elL"]) p[n] = pI[n] ?? DEF[n] ?? 0;
      const look = key(t, [[56.9, 0.0], [57.4, 0.28], [58.3, 0.3], [58.9, 0.05], [59.4, -0.25], [60.1, -0.08], [60.6, 0.0]]);
      const nod = key(t, [[56.9, 0.02], [57.5, 0.12], [58.0, 0.12], [58.7, 0.0], [59.5, -0.06], [60.3, 0.02], [61.2, -0.06], [61.9, -0.04]]);
      // Ronda 3: respira todo el tiempo y, ya con la tarjeta arriba, cambia el
      // peso de pie (la tarjeta y el reloj van pegados a sus manos; el reloj
      // vuela hacia la mano ya corrida).
      const pPeso = {}, dPeso = cargarPeso(pPeso, vaiven(t, 59.0, 2.3, 0.018) * seg(t, 59.0, 59.6, E.inOut));
      p = { ...p, look, nod, blink: blinkAt(t, 1), smile: lerp(1, 1.35, seg(t, 58.3, 58.8)), smileW: lerp(1, 1.12, seg(t, 58.3, 58.8)), ...pPeso };
      c.pose(p); correrCuerpo(c, dPeso); respirar(c, t, 1.3);
      // Dedos: derecha abierta mientras llega, se cierra en el borde; izquierda igual con el reloj.
      if (kA >= 1 || kS > 0) ponDedos(c, dedosGrabA, dedosGrab, seg(t, T10.agarra - 0.04, T10.agarra + 0.1, E.inOut), 1);
      else ponDedos(c, dedos0, dedosGrabA, clamp(kA), 1);
      if (kR > 0) ponDedos(c, dedosClockA, dedosClock, kR, -1); else ponDedos(c, dedos0, dedosClockA, kO, -1);
      c.updateMatrixWorld(true);
      // Tarjetas: flotan; la elegida se queda quieta cuando la mano llega,
      // se ilumina al agarrarla y sigue a la mano; las demás se apartan.
      const kAp = seg(t, T10.aparta, T10.aparta + 0.85, E.inOut), kSel = seg(t, T10.agarra, T10.agarra + 0.25, E.out);
      cards.forEach((g, i) => {
        const b = BASE[i];
        if (i === ELEG) {
          if (t >= T10.agarra) seguirT();
          else {
            const quieto = 1 - seg(t, 57.2, 57.55, E.inOut);
            g.position.copy(b.p); g.position.y += 0.035 * Math.sin(t * 1.7 + b.ph) * quieto;
            g.rotation.set(0.04 * Math.sin(t * 1.3 + b.ph) * quieto, b.ry, 0); g.scale.setScalar(1);
          }
          // Ronda 2: al subirla crece 1.45 veces (desde donde la agarra) y
          // aparece su texto «Entrega · Brickell».
          const kG = seg(t, 58.3, 58.9, E.inOut);
          g.userData.crecer(lerp(1, CREC, kG), -0.16, TH / 2);
          g.userData.caraTxt.opacity = seg(t, 58.5, 58.9, E.inOut);
          g.userData.cara.emissiveIntensity = lerp(0.12, 0.45, kSel);
          g.userData.caraTxt.emissiveIntensity = lerp(0.12, 0.3, kSel);
          g.userData.marco.scale.setScalar(kSel <= 0 ? 0.0001 : lerp(0.9, 1, kSel));
          g.userData.marco.material.emissiveIntensity = 1.5 + 0.3 * Math.sin(t * 4);
        } else {
          // Ronda 2: se apartan hacia atrás (poco hacia los bordes) y se achican
          // (sin pasar por el casco ni salirse del cuadro).
          const out = V(0, (b.p.y > 1.6 ? 0.25 : -0.1), -0.75);
          g.position.copy(b.p).addScaledVector(out, kAp); g.position.y += 0.04 * Math.sin(t * 1.6 + b.ph);
          g.rotation.set(0.05 * Math.sin(t * 1.2 + b.ph), b.ry + kAp * Math.sign(b.p.x) * 0.5, 0);
          const sc = 1 - E.inOut(seg(t, T10.aparta + 0.1, T10.aparta + 0.75, E.lin));
          g.scale.setScalar(Math.max(0.0001, sc * b.s)); g.visible = sc > 0.001;
        }
      });
      // Reloj: entra por la izquierda (por fuera, delante de la mano abierta),
      // baja meciéndose y se posa en la palma; después sigue a la mano.
      if (t < T10.reloj0) rl.visible = false;
      else if (t >= T10.llega) { rl.visible = true; seguirR(); }
      else {
        rl.visible = true;
        const u = seg(t, T10.reloj0, T10.llega, E.lin), ux = E.out(clamp(u / 0.8)), uy = E.inOut(u);
        pTmp.set(lerp(RIN.x, CR.x + dPeso.x, ux), lerp(RIN.y, CR.y + dPeso.y, uy) + 0.12 * Math.sin(PI * ux), lerp(RIN.z, CR.z, E.inOut(seg(u, 0.5, 1, E.lin))));
        rl.position.copy(pTmp);
        rl.rotation.set(0, 0.3 * (1 - ux), 0.4 * Math.sin(ux * PI * 1.5) * (1 - ux));
        rl.scale.setScalar(1);
      }
      const kGlow = seg(t, 60.35, 60.8, E.out);
      rl.userData.caraM.emissiveIntensity = lerp(0.1, 0.45, kGlow);
      rl.userData.minutero.rotation.z = -t * 1.4 - seg(t, 60.3, 61.2, E.inOut) * PI * 2;
      rl.userData.horario.rotation.z = -t * 0.12 - 0.8;
    },
  };
}

// Franja plana que sigue una curva (camino de diorama), a la altura y.
function franja(puntos, ancho, y, material) {
  const cur = new THREE.CatmullRomCurve3(puntos), N = 48, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = cur.getPointAt(i / N), tg = cur.getTangentAt(i / N), n = V(-tg.z, 0, tg.x).normalize();
    for (const s of [-1, 1]) pos.push(p.x + n.x * s * ancho / 2, y, p.z + n.z * s * ancho / 2);
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, material); m.receiveShadow = true;
  return { m, cur };
}
// Casita pastel con puerta que se abre (frente +z, base en y = 0).
function casita(o = {}) {
  const g = new THREE.Group(), w = o.ancho ?? 1.9, h = o.alto ?? 1.95, d = o.fondo ?? 1.3;
  const pared = mat(o.color ?? "#f4b9c4", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 }), acento = mat(o.acento ?? "#3fae9f", { r: 0.75 });
  g.add(at(mesh(G.box(w, h, d, 0.1), pared), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.1, 0.14, d + 0.1, 0.05), blanco), 0, h + 0.05, 0));
  g.add(at(mesh(G.box(0.7, 0.4, d * 0.7, 0.06), acento), 0, h + 0.3, 0));
  g.add(at(mesh(G.box(w + 0.06, 0.2, d + 0.06, 0.06), acento), 0, 0.1, 0));
  // Marco, interior oscuro y la puerta con bisagra a la izquierda.
  g.add(at(mesh(G.box(0.66, 1.12, 0.06, 0.03), blanco), 0, 0.56 + 0.04, d / 2 + 0.01));
  g.add(at(mesh(G.box(0.5, 0.98, 0.02, 0.01), mat("#3a2a2a", { r: 0.9 })), 0, 0.53, d / 2 + 0.035));
  const bis = at(new THREE.Group(), -0.25, 0.04, d / 2 + 0.05); g.add(bis);
  const puerta = at(mesh(G.box(0.48, 0.96, 0.045, 0.02), mat(o.puerta ?? "#2f5f66", { r: 0.55 })), 0.24, 0.49, 0); bis.add(puerta);
  puerta.add(at(mesh(G.sph(0.03, 12), mat("#e3b341", { r: 0.35, m: 0.8 })), 0.17, -0.02, 0.035));
  puerta.add(at(mesh(G.box(0.28, 0.34, 0.02, 0.01), mat("#7fb6c8", { r: 0.3 })), 0, 0.2, 0.026));
  // Toldo y ventanas.
  const toldo = at(mesh(G.box(0.86, 0.06, 0.4, 0.025), acento), 0, 1.26, d / 2 + 0.2); toldo.rotation.x = 0.3; g.add(toldo);
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.42, 0.5, 0.04, 0.03), blanco), s * 0.62, 1.15, d / 2 + 0.01));
    g.add(at(mesh(G.box(0.32, 0.4, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: 0.3, roughness: 0.4 })), s * 0.62, 1.15, d / 2 + 0.025));
    g.add(at(mesh(G.box(0.48, 0.05, 0.12, 0.02), blanco), s * 0.62, 0.88, d / 2 + 0.05));
  }
  // Escalón.
  g.add(at(mesh(G.box(0.86, 0.08, 0.36, 0.03), mat("#e8dccb", { r: 0.85 })), 0, 0.04, d / 2 + 0.18));
  g.userData = { abrir: (k) => { bis.rotation.y = -1.6 * clamp(k); }, puertaZ: d / 2 };
  return sombrasG(g);
}
// Letrero de la bifurcación. Ronda 2: un poste con las dos tablas a la misma
// altura, lado a lado: «Enviar» apunta a la izquierda (el camino de la
// clienta) y «Ganar» a la derecha (el del conductor). Cada tabla es su propio
// grupo (tablas.enviar / tablas.ganar) y crece desde el poste. La espalda de
// las tablas queda a 2 mm del poste (no lo atraviesa).
function letrero(font) {
  const g = new THREE.Group(), mad = mat("#d9b98c", { r: 0.8 });
  const HB = 0.88, L = 0.9, H = 0.3, ZB = 0.077; // altura del centro de las tablas, largo, alto y z de la tabla
  g.add(at(mesh(G.cyl(0.05, 0.06, HB + 0.2, 12), mad), 0, (HB + 0.2) / 2, 0));
  g.add(at(mesh(G.sph(0.062, 12), mad), 0, HB + 0.2, 0));
  const tablas = {};
  const flecha = (nombre, txt, s, bg) => {
    const grp = new THREE.Group(); grp.position.set(s * 0.02, HB, ZB); g.add(grp); // el bisel (1.5 cm) no cruza a la otra tabla
    const sh = new THREE.Shape(); sh.moveTo(0, -H / 2); sh.lineTo(L - 0.2, -H / 2); sh.lineTo(L, 0); sh.lineTo(L - 0.2, H / 2); sh.lineTo(0, H / 2); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    const b = mesh(geo, mat(bg, { r: 0.6 })); b.scale.x = s; grp.add(b);
    const tx = text3d(font, txt, { size: 0.165, depth: 0.02, bevel: 0.006, bevelSize: 0.004, mat: mat("#ffffff", { r: 0.5 }) });
    tx.position.set(s * (L - 0.2) / 2, -0.005, 0.05 + 0.015 + 0.017); grp.add(tx);
    tablas[nombre] = grp;
  };
  flecha("enviar", "Enviar", -1, DRC.naranja);
  flecha("ganar", "Ganar", 1, DRC.carbon);
  g.userData = { tablas, HB, L, ZB };
  return sombrasG(g);
}
// Palomita verde en un círculo (para el reloj que «se paga»).
function palomita() {
  const g = new THREE.Group();
  const disco = mesh(G.cyl(0.15, 0.15, 0.06, 32), new THREE.MeshStandardMaterial({ color: "#3fbf6a", emissive: "#2fae5a", emissiveIntensity: 0.9, roughness: 0.5 })); disco.rotation.x = PI / 2; g.add(disco);
  const blanco = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.6, roughness: 0.5 });
  const a = mesh(G.box(0.045, 0.11, 0.03, 0.012), blanco, false); a.position.set(-0.04, -0.015, 0.04); a.rotation.z = 0.75; g.add(a);
  const b = mesh(G.box(0.045, 0.2, 0.03, 0.012), blanco, false); b.position.set(0.035, 0.025, 0.04); b.rotation.z = -0.65; g.add(b);
  return g;
}
function arbusto(seed, s = 1) {
  const r = prng(seed), g = new THREE.Group(), hm = [mat("#4e9a46", { r: 0.85 }), mat("#5fae52", { r: 0.85 }), mat("#3f8a3e", { r: 0.85 })];
  for (let j = 0; j < 4; j++) { const rr = (0.22 + r() * 0.14) * s; const b = at(mesh(G.sph(rr, 18), hm[j % 3]), (r() - 0.5) * 0.4 * s, rr * 0.8, (r() - 0.5) * 0.3 * s); b.scale.y = 0.85; g.add(b); }
  const fc = ["#ff6fa8", "#ffd23f", "#ffffff", "#ff8a3d"];
  for (let j = 0; j < 5; j++) { const a = r() * PI * 2, rr = (0.15 + r() * 0.2) * s; g.add(at(mesh(G.sph(0.045 * s, 8), mat(fc[j % 4], { r: 0.6 }), false), Math.cos(a) * rr, (0.38 + r() * 0.12) * s, Math.sin(a) * rr * 0.7)); }
  return g;
}

// ======================================================================
// 11. CAMINOS (61.72–71.6): un camino que se parte en dos. Izquierda: la
// clienta con su caja junto a su puerta. Derecha: el conductor junto a su
// moto; le caen monedas en las manos y se enciende un reloj con palomita.
// Voz: ¿Buscas 62.10, entregar 63.62, paquetes 64.34–65.42, ¿O 66.04,
// ganar 67.22, dinero 67.54–68.18, se paga 69.06–69.70, explota 70.42–71.14.
// ======================================================================
export async function caminos(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#7fc4f2", bottom: "#e9f4ff", fog: "#d6ecfb", fogNear: 22, fogFar: 70, fov: 40,
    keyColor: "#fff0d8", key: 2.7, keyPos: [4, 10, 7], rimColor: "#cfe6ff", rim: 0.9, rimPos: [-6, 6, -7],
    hemiTop: "#e3f1ff", hemiBottom: "#6f8f4f", hemi: 0.75, shadowSize: 9,
  });
  sol.target.position.set(0, 0, -0.5);
  // Isla de diorama: pasto, camino de arena que se parte en dos, mar atrás.
  const isla = piso({ ancho: 13, fondo: 14, color: "#93cf6c", borde: "#7a5a3a" }); isla.position.z = 1.4; scene.add(isla);
  const mar = at(mesh(new THREE.PlaneGeometry(160, 80).rotateX(-PI / 2), mat("#5cc2d6", { r: 0.5 }), false), 0, -0.6, -40); scene.add(mar);
  const arena = mat("#f0d9ad", { r: 0.9 });
  // Ronda 2: los dos caminos se abren menos (la clienta y el conductor quedan
  // más juntos y caben enteros en un solo plano con el letrero).
  const tronco = franja([V(0, 0, 8.3), V(0, 0, 5.4), V(0, 0, 2.6), V(0, 0, 0.9)], 1.0, 0.003, arena);
  const izq = franja([V(0, 0, 1.0), V(-0.38, 0, 0.35), V(-0.8, 0, -0.45), V(-1.22, 0, -1.3), V(-1.75, 0, -1.85)], 0.9, 0.004, arena);
  const der = franja([V(0, 0, 1.0), V(0.38, 0, 0.35), V(0.8, 0, -0.45), V(1.22, 0, -1.3), V(1.75, 0, -1.85)], 0.9, 0.005, arena);
  scene.add(tronco.m, izq.m, der.m);
  // Piedritas en las orillas.
  const piedra = [mat("#c9c2b5", { r: 0.85 }), mat("#b5ad9f", { r: 0.85 })], rp = prng(5);
  for (const [cur, w, u0, u1, lados] of [[tronco.cur, 1.0, 0, 0.95, [-1, 1]], [izq.cur, 0.9, 0.22, 0.9, [-1, 1]], [der.cur, 0.9, 0.22, 0.9, [-1, 1]]]) {
    for (let u = u0; u <= u1; u += cur === tronco.cur ? 0.03 : 0.07) for (const s of lados) {
      const p = cur.getPointAt(u), tg = cur.getTangentAt(u), n = V(-tg.z, 0, tg.x).normalize();
      const st = mesh(G.sph(0.055 + rp() * 0.025, 10), piedra[(rp() * 2) | 0], false); st.scale.y = 0.55;
      st.position.set(p.x + n.x * s * (w / 2 + 0.06), 0.02, p.z + n.z * s * (w / 2 + 0.06)); scene.add(st);
    }
  }
  // Fondo: palmeras, arbustos y una cerca baja junto al mar.
  for (const [x, z, sd, h] of [[-4.6, -3.4, 3, 3.4], [-0.3, -3.8, 7, 3.6], [4.4, -3.2, 13, 3.3], [-5.3, 1.4, 21, 3.0], [5.4, 1.0, 29, 3.1]]) { const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir: x < 0 ? 0.3 : 2.8 }); p.position.set(x, 0, z); scene.add(p); }
  [[-3.4, -2.6, 1], [0.0, -2.2, 2], [0.85, -2.6, 3], [-0.75, -2.7, 4], [3.6, -2.4, 5], [-3.2, 1.6, 6], [3.3, 1.8, 7], [-2.0, 2.6, 8], [2.1, 3.1, 9], [-2.4, 3.6, 10], [2.5, 3.8, 11], [-1.2, 4.9, 12], [1.3, 5.4, 13], [-3.6, 4.4, 14], [3.7, 4.7, 15], [-2.2, 6.2, 16], [2.3, 6.5, 17]].forEach(([x, z, sd]) => { const b = arbusto(sd, z > 2 ? 1.15 : 1); b.position.set(x, 0, z); scene.add(b); });
  // Flores sueltas en el pasto del frente.
  const fcol = ["#ff6fa8", "#ffd23f", "#ffffff", "#ff8a3d", "#c9a5ff"], rf = prng(88);
  for (let i = 0; i < 70; i++) { const x = (rf() - 0.5) * 11, z = 1.5 + rf() * 6.5; if (Math.abs(x) < 0.75) continue; scene.add(at(mesh(G.sph(0.05, 8), mat(fcol[i % 5], { r: 0.6 }), false), x, 0.05, z)); }
  const cercaM = mat("#fbf6ee", { r: 0.8 });
  for (let x = -5.6; x <= 5.6; x += 0.5) scene.add(at(mesh(G.box(0.08, 0.55, 0.08, 0.03), cercaM), x, 0.28, -4.3));
  for (const y of [0.22, 0.45]) scene.add(at(mesh(G.box(11.4, 0.05, 0.04, 0.02), cercaM), 0, y, -4.3));
  for (let i = 0; i < 5; i++) { const cl0 = cloud(300 + i, 1.6); cl0.position.set(-14 + i * 7, 9 + (i % 2) * 2, -30); scene.add(cl0); }

  // Lado izquierdo: la casita, la clienta con su caja.
  const CASA = V(-2.05, 0, -2.4);
  const casa = casita({ color: "#f4b9c4", acento: "#3fae9f" }); casa.position.copy(CASA); scene.add(casa);
  // Reloj de pared sobre la puerta (la clienta lo mira mientras espera).
  const relP = new THREE.Group(); relP.position.set(CASA.x, 1.66, CASA.z + 0.65 + 0.03); scene.add(relP);
  { const ar = mesh(G.cyl(0.15, 0.15, 0.05, 32), mat("#3fae9f", { r: 0.7 })); ar.rotation.x = PI / 2; relP.add(ar);
    const caraTex = canvasTex(256, 256, (g, w) => { g.fillStyle = "#fbf6ee"; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, PI * 2); g.fill(); g.fillStyle = "#2b2c32"; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; g.beginPath(); g.arc(w / 2 + Math.sin(a) * 100, w / 2 - Math.cos(a) * 100, i % 3 ? 5 : 9, 0, PI * 2); g.fill(); } });
    const cf = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), new THREE.MeshStandardMaterial({ map: caraTex, roughness: 0.7 })); cf.position.z = 0.027; relP.add(cf); }
  const agP = []; for (const [l, w] of [[0.07, 0.016], [0.1, 0.011]]) { const pv = new THREE.Group(); pv.position.z = 0.032 + agP.length * 0.006; const a = mesh(G.box(w, l, 0.008, 0.004), mat("#2b2c32", { r: 0.5 }), false); a.position.y = l / 2 - 0.01; pv.add(a); relP.add(pv); agP.push(pv); }
  const CLP = V(-0.88, 0, -1.15);
  const cl = clienta({ camisa: "coral" }); cl.position.copy(CLP); cl.rotation.y = 0.18; scene.add(cl);
  const cj = caja(); cargar(cl, cj, { y: 1.0 });
  const pCl = cl.userData.poseCarga;
  const mIz = maceta(14, "#e9876a"); mIz.position.set(-3.0, 0, -1.4); scene.add(mIz);
  // Lado derecho: el conductor y su moto.
  const mt = moto(); mt.position.set(1.55, 0, -2.45); mt.rotation.y = -0.55; scene.add(mt);
  const CP = V(0.88, 0, -1.05);
  const c = conductor({ casco: true, visorAbierto: 1 });
  c.position.copy(CP); scene.add(c);
  // Ronda 2: el letrero va al frente, en el tronco justo antes de que el
  // camino se parta, y se ve en todo el plano (y 1270–1450 de la pantalla).
  const lt = letrero(ctx.font); lt.position.set(0.15, 0, 2.95); lt.scale.setScalar(0.82); scene.add(lt);
  scene.updateMatrixWorld(true);
  const dedos0 = capDedos(c);
  const P0 = { shLx: 0.04, shRx: -0.06, shLz: 0.12, shRz: 0.15, elL: -0.25, elR: -0.2, smile: 1 };
  // Manos juntas hacia adelante, palmas arriba (cuenco).
  const pCup = { ...P0, bend: 0.06 };
  const CC = V(CP.x, 0.86, CP.z + 0.44);
  for (const s of [-1, 1]) {
    const r = alcanzar(c, s, V(CC.x + s * 0.15, CC.y + (s > 0 ? 0.025 : 0), CC.z + (s > 0 ? 0.03 : 0)), V(0, 1, 0), pCup, { wN: 1.5, dedosDir: V(s * 0.5, 0.2, 1).normalize(), wD: 0.6, inicios: [[-0.9, 0, 0.1, -0.9], [-1.1, -s * 0.3, 0.05, -1.0], [-0.7, s * 0.2, 0.2, -1.4]] });
    if (globalThis.__dbgD) console.log("cuenco", s, r.toFixed(4));
  }
  c.pose(pCup);
  for (const s of [-1, 1]) { c.userData.dedos[s](0.22); pulgar(c, s, "plano"); }
  c.updateMatrixWorld(true);
  const dedosCup = capDedos(c);
  // Monedas: su lugar final sobre las palmas (pila de 7, cada una 2.6 cm más arriba).
  const hp = [-1, 1].map((s) => c.userData.arms[s].hand.getWorldPosition(V()));
  const top = Math.max(hp[0].y, hp[1].y) + 0.083 + 0.011 + 0.004;
  const cx = (hp[0].x + hp[1].x) / 2, cz = (hp[0].z + hp[1].z) / 2;
  // Ronda 2: las monedas entran por la derecha a la altura de las manos
  // (por delante de la moto, lejos de la cara) y caen sobre la pila.
  const rmo = prng(61), mons = [];
  for (let i = 0; i < 7; i++) {
    const m = monedaAcostada(0.1); scene.add(m);
    const fin = V(cx + (rmo() - 0.5) * 0.025, top + i * 0.03, cz + (rmo() - 0.5) * 0.03);
    mons.push({ m, fin, ry: rmo() * PI, t0: 67.1 + i * 0.15, ini: V(cx + 1.5 + rmo() * 0.3, 1.08 + rmo() * 0.05, cz + 0.24 + rmo() * 0.1) });
  }
  c.pose(P0); ponDedos(c, dedos0, dedos0, 0);
  // Reloj con palomita: flota arriba, entre las dos cabezas (del lado del
  // conductor); se enciende en «se paga». Ronda 2: dentro de x ≤ 960.
  const RP = V(0.0, 2.3, -1.4);
  const rp2 = reloj({ r: 0.3, fondo: 0.15 }); rp2.position.copy(RP); scene.add(rp2);
  const chk = palomita(); chk.position.set(0.25, -0.22, 0.12); rp2.add(chk);
  const halo = mesh(new THREE.TorusGeometry(0.37, 0.022, 10, 48), new THREE.MeshStandardMaterial({ color: "#c9ffd9", emissive: "#3fbf6a", emissiveIntensity: 1.4, roughness: 0.5 }), false); halo.position.z = -0.04; rp2.add(halo);

  if (globalThis.__dbgD) globalThis.__dbgD.caminos = { THREE, scene, camera, c, cl, cj, casa, mt, mons: mons.map((q) => q.m), rp2, lt };
  const CAM = {
    // Ronda 2: un solo plano con los dos caminos, la clienta, el conductor y
    // el letrero enteros (el auditor v2 no veía que el camino se parte). En la
    // 1.ª pregunta se carga un poco a la clienta; en la 2.ª, al conductor.
    a: { p: V(0.12, 3.4, 8.55), l: V(0.18, 0.35, -1.0) },
    b: { p: V(0.26, 3.35, 8.4), l: V(0.26, 0.37, -1.0) },
    c: { p: V(0.22, 3.33, 8.25), l: V(0.22, 0.37, -1.0) },
  };
  const pc = V(), lc = V();
  return {
    scene, camera, bloom: 0.45, vig: 0.24,
    update(t) {
      // Cámara: deriva lenta a → b («¿O una nueva forma») → c (los dos, al final).
      const k1 = seg(t, 65.6, 66.9, E.inOutSine), k2 = seg(t, 69.4, 71.8, E.inOutSine);
      pc.lerpVectors(CAM.a.p, CAM.b.p, k1).lerp(CAM.c.p, k2);
      lc.lerpVectors(CAM.a.l, CAM.b.l, k1).lerp(CAM.c.l, k2);
      camera.position.copy(pc); camera.lookAt(lc);
      // Clienta: la puerta se abre detrás; mira a la cámara, parpadea, sonríe.
      casa.userData.abrir(seg(t, 61.75, 62.5, E.inOut));
      // Ronda 1: espera con vida. Mira a la cámara, baja la vista a la caja,
      // mira el reloj de su puerta, vuelve a la cámara y da un pasito al frente.
      // Ronda 3 (Vendito, punto 4): en «entregar» (63.62) baja la vista al
      // letrero «Enviar»; en «¿O una nueva forma…» mira al conductor; en «tu
      // tiempo» (68.58) mira el reloj de su puerta. Respira y cambia el peso
      // de pie (menos durante el pasito).
      const look = key(t, [[61.5, -0.25], [62.2, 0.0], [63.1, 0.0], [63.62, -0.02], [64.1, -0.02], [64.6, 0.0], [65.6, 0.05], [66.15, 0.05], [66.7, 0.55], [67.7, 0.55], [68.2, 0.05], [68.3, 0.0], [68.85, -0.72], [69.6, -0.72], [70.15, 0.0], [71.0, 0.04]]);
      const nod = key(t, [[61.5, 0.0], [62.3, 0.06], [63.1, 0.06], [63.62, 0.26], [64.1, 0.26], [64.6, 0.06], [65.5, 0.03], [66.7, 0.02], [67.7, 0.04], [68.3, 0.05], [68.85, -0.1], [69.6, -0.1], [70.15, 0.06], [71.0, 0.04]]);
      const envCl = 1 - seg(t, 63.9, 64.35, E.inOut) + seg(t, 65.05, 65.6, E.inOut);
      const pPesoCl = {}, dPesoCl = cargarPeso(pPesoCl, vaiven(t, 61.4, 3.1, 0.018) * envCl, t < 64.7 ? -0.8 : 0.7);
      const kp1 = seg(t, 64.45, 64.85, E.inOut), kp2 = seg(t, 64.55, 65.0, E.inOut), lev = Math.sin(PI * seg(t, 64.45, 64.85, E.lin));
      const paso = 0.075 * kp2, th = Math.asin(0.0375 / 0.62) * kp2;
      cl.position.set(CLP.x + Math.sin(0.18) * paso, 0.004 + 0.002 * kp2, CLP.z + Math.cos(0.18) * paso); // ronda 2: pie izquierdo a 1.4 cm con +0.008
      cl.pose({ ...pCl, look, nod, cock: 0.06 * Math.sin(PI * seg(t, 63.6, 64.2, E.lin)), blink: blinkAt(t, 4), smile: lerp(1.25, 1.05, seg(t, 63.5, 63.8)) + 0.2 * seg(t, 64.3, 64.6), smileW: 1.08,
        hipL: -th - 0.22 * lev * (1 - kp2) - 0.08 * lev, knL: 0.42 * lerp(lev, Math.sin(PI * seg(t, 64.45, 64.72, E.lin)), seg(t, 64.58, 64.68, E.inOut)), hipR: th, hipzL: pPesoCl.hipzL, hipzR: pPesoCl.hipzR, y: pPesoCl.y }); // ronda 2: la rodilla se estira antes de bajar el pie (la punta rozaba el pasto, -0.45 cm)
      correrCuerpo(cl, dPesoCl); respirar(cl, t, 0.9);
      cl.userData.agarrarCaja();
      agP[0].rotation.z = -1.2 - t * 0.02; agP[1].rotation.z = -t * 0.35;
      // Conductor: junta las manos y le caen las monedas; mira el reloj al encenderse.
      const kc = key(t, [[66.55, 0], [66.7, -0.06, E.inOut], [67.15, 1, E.inOut]]);
      const p = kc < 0 ? mezcla(P0, { ...P0, elL: -0.15, elR: -0.12 }, -kc / 0.06) : mezcla(P0, pCup, kc);
      // Antes de «¿O…?» mira a la clienta; después a la cámara. Ronda 3: en
      // «ganar» (67.22) baja la vista al letrero «Ganar», luego a las monedas
      // de sus manos y en «tu tiempo se paga» (68.58) sube la vista al reloj.
      // Respira y cambia el peso de pie (las monedas van con sus manos).
      const pPeso = {}, dPeso = cargarPeso(pPeso, vaiven(t, 61.6, 2.9, 0.018));
      c.pose({ ...p, ...pPeso, look: key(t, [[61.5, -0.1], [62.6, -0.28], [64.6, -0.28], [65.3, 0.0], [66.7, 0.0], [67.22, -0.09], [67.6, -0.09], [68.05, 0.0], [68.3, 0.0], [68.8, -0.3], [70.2, -0.3], [70.75, -0.05]]), nod: key(t, [[61.5, 0.02], [65.9, -0.02], [66.7, 0.04], [67.22, 0.26], [67.6, 0.26], [68.05, 0.4], [68.3, 0.38], [68.8, -0.14], [70.2, -0.12], [70.75, 0.05]]), blink: blinkAt(t, 2), smile: lerp(1, 1.4, seg(t, 67.5, 68.0)), smileW: lerp(1, 1.12, seg(t, 67.5, 68.0)) });
      correrCuerpo(c, dPeso); respirar(c, t, 2.1);
      ponDedos(c, dedos0, dedosCup, clamp(kc));
      for (const q of mons) {
        const u = clamp((t - q.t0) / 0.62);
        if (u <= 0) { q.m.visible = false; continue; }
        q.m.visible = true;
        // Arco desde la derecha; cae y se asienta con un rebote chico.
        const x = lerp(q.ini.x, q.fin.x + dPeso.x, E.out(u)), z = lerp(q.ini.z, q.fin.z, u);
        const y = lerp(q.ini.y, q.fin.y + dPeso.y, E.in(u)) + 0.05 * Math.sin(PI * u) + 0.015 * Math.sin(PI * seg(t, q.t0 + 0.62, q.t0 + 0.8, E.lin));
        q.m.position.set(x, y, z);
        q.m.rotation.set((1 - u) * (t * 9 % (PI * 2)), q.ry + (1 - u) * 3, 0);
      }
      // Reloj con palomita: tenue hasta «se paga», luego se enciende.
      const kr = seg(t, 66.6, 67.1, E.outBack), ke = seg(t, 69.2, 69.6, E.out);
      rp2.scale.setScalar(Math.max(0.0001, kr) * 0.62);
      rp2.position.y = RP.y + 0.05 * Math.sin(t * 1.8) + 0.12 * seg(t, 69.65, 70.45, E.inOut);
      // Letrero: «Enviar» crece en «¿Buscas…?» y «Ganar» se suma antes de
      // «¿O…?»; cada tabla da un saltito en su palabra (entregar 63.62, ganar 67.22).
      lt.userData.tablas.enviar.scale.setScalar(crece(t, 61.95, 0.45));
      lt.userData.tablas.ganar.scale.setScalar(crece(t, 65.5, 0.45));
      lt.userData.tablas.enviar.position.y = lt.userData.HB + 0.025 * Math.sin(PI * seg(t, 63.55, 63.95, E.lin));
      lt.userData.tablas.ganar.position.y = lt.userData.HB + 0.025 * Math.sin(PI * seg(t, 67.15, 67.55, E.lin));
      rp2.rotation.y = 0.2 + 0.08 * Math.sin(t * 1.1);
      rp2.userData.caraM.emissiveIntensity = lerp(0.05, 0.6, ke);
      rp2.userData.minutero.rotation.z = -t * 1.6; rp2.userData.horario.rotation.z = -t * 0.14 - 1.2;
      chk.scale.setScalar(crece(t, 69.25, 0.42));
      halo.scale.setScalar(Math.max(0.0001, E.outBack(ke)));
    },
  };
}
