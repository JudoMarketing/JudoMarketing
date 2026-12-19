// Escenas 7 a 10 de «Delivery Rush: clientes» (agente C, 18 dic 2026; guion v5).
//  contacto 20.82 a 25.45 «Y siempre estás en contacto directo con él… …o ella.»
//           De espaldas, al teléfono, con globos de chat que van y vienen. En
//           «él» (22.95) se queda quieta; pausa; desde 23.92 se voltea (0.66 s): es
//           una conductora con gorra DR y pelo corto, maquillada, que sonríe y guiña en
//           «ella» (24.6). Junior: «quiero que la gente vea que también hay
//           mujeres en nuestro staff» (linda y profesional, nunca caricatura).
//  oferta   25.45 a 28.2  «Inicia tu oferta desde dos dólares la milla.»
//           La clienta, en su pastelería, escribe en el teléfono y manda
//           «$2 / milla» (sale en «dos», 26.77; vuela fuera de cuadro en «milla»).
//  contra   28.2 a 33.7   «Los conductores ven tu oferta y, según la tarea, la
//           aceptan o te dan una contraoferta.» Junto a su moto estacionada le
//           llega «$2 / milla»; piensa («?» en «según», 30.23), mira la caja
//           enorme (golpe y gota de sudor), escribe y manda «$4 / milla» con una
//           sonrisa pícara en «contraoferta» (32.78).
//  decides  33.7 a 38.98  «Tú la aceptas o la niegas. Y si puedes esperar, haces
//           tu entrega dentro de tu presupuesto.» Ve «Aceptar» y «No»; en
//           «niegas» (34.84) toca «No» con un gesto de «nah»; en «esperar»
//           (36.15) gira el reloj de arena y ella toma café frío con pajita; en «presupuesto»
//           (38.1) llega «$2 / milla · Aceptada» y levanta el pulgar.
// Todo es función de t (segundos del video): determinista, sin azar ni reloj.
// Las posturas con manos que sostienen o tocan algo se resuelven una vez al
// armar (alcanzar de drf-kit) y en update solo se mezclan.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, mechonGeo, pielZ, PALMA, dotTex } from "./kit.js";
import { DRC, conductor, clienta, moto, casco, palmera, edificioDeco, calle, alcanzar, cerrarSobre, cerrarSobrePlano, pulgar } from "./drf-kit.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NAR = DRC.naranja, TINTA = "#141417";

// ---------------------------------------------------------------------
// Posturas
// ---------------------------------------------------------------------
// Valores que faltan, como los deja toy().pose().
const DEF = (k) => (/^sh[LR]z$/.test(k) ? 0.12 : /^el[LR]$/.test(k) ? -0.15 : k === "smile" || k === "smileW" ? 1 : 0);
function mezcla(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF(n), b[n] ?? DEF(n), k);
  return o;
}
// [[t, pose, curva?], ...]: la curva es la del tramo que termina en ese punto.
function poseKeys(t, ks) {
  if (t <= ks[0][0]) return { ...ks[0][1] };
  for (let i = 1; i < ks.length; i++) {
    const [t1, p1, ez] = ks[i];
    if (t <= t1) { const [t0, p0] = ks[i - 1]; return mezcla(p0, p1, (ez || E.inOut)(clamp((t - t0) / (t1 - t0)))); }
  }
  return { ...ks[ks.length - 1][1] };
}
// Valor por llaves [[t, v, curva?], ...] (número o arreglo).
function kv(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    const [t1, v1, ez] = ks[i];
    if (t <= t1) {
      const [t0, v0] = ks[i - 1], k = (ez || E.inOutSine)(clamp((t - t0) / (t1 - t0)));
      return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k);
    }
  }
  return ks[ks.length - 1][1];
}
// Cuaternión por llaves [[t, q, curva?], ...].
function qKeys(t, ks, out) {
  if (t <= ks[0][0]) return out.copy(ks[0][1]);
  for (let i = 1; i < ks.length; i++) {
    const [t1, q1, ez] = ks[i];
    if (t <= t1) { const [t0, q0] = ks[i - 1]; return out.copy(q0).slerp(q1, (ez || E.inOut)(clamp((t - t0) / (t1 - t0)))); }
  }
  return out.copy(ks[ks.length - 1][1]);
}
// Los cuatro valores de un brazo («L» es s = -1, «R» es s = 1).
const BR = (n) => ["sh" + n + "x", "sh" + n + "y", "sh" + n + "z", "el" + n];
function brazo(p, n) { const o = {}; for (const k of BR(n)) o[k] = p[k] ?? DEF(k); return o; }
// Respirar: el pecho sube y baja 1.5 % (ciclo de 3.4 s).
const respira = (m, t, f = 0) => { m.userData.spine.scale.y = 1 + 0.015 * Math.sin((t * 2 * PI) / 3.4 + f); };
const peso = (t, f = 0) => 0.02 * Math.sin((t * 2 * PI) / 3.8 + f);
// Apoya la suela más baja a 2 mm del piso (y del piso en el mundo).
const _bp = new THREE.Box3();
function apoyar(m, piso = 0) {
  m.updateMatrixWorld(true);
  const y = Math.min(_bp.setFromObject(m.userData.legs[-1].hip, true).min.y, _bp.setFromObject(m.userData.legs[1].hip, true).min.y);
  m.userData.body.position.y += piso + 0.002 - y; m.updateMatrixWorld(true);
}
// Pulso 0→1→0 entre a y b (seno).
const pulso = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * PI));
// outBack con rebote propio (s chico = rebote corto).
const outBack = (k, s = 1.70158) => { const c3 = s + 1; return 1 + c3 * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
// Escala que crece desde casi 0 (three no dibuja bien la escala 0).
const crece = (k, s = 1.5) => Math.max(0.001, k <= 0 ? 0.001 : outBack(clamp(k), s));

// ---------------------------------------------------------------------
// Manos
// ---------------------------------------------------------------------
// Marco de la mano (toy): la palma mira a -s·x, los dedos van a -y y el pulgar a +z.
// Cuaternión de la mano s con la palma hacia n y los dedos hacia f (mundo).
function quatMano(s, n, f) {
  const x = n.clone().multiplyScalar(-s).normalize();
  let y = f.clone().multiplyScalar(-1);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
// Objeto plano (teléfono) en la palma: su frente (+z) mira hacia donde mira la
// palma y su arriba (+y) hacia el pulgar. grosor = espesor del objeto.
function enPalma(s, grosor, o = {}) {
  const z = V(-s, 0, 0), y = V(0, 0, 1), x = new THREE.Vector3().crossVectors(y, z);
  const M = new THREE.Matrix4().makeBasis(x, y, z);
  M.setPosition(V(-s * ((o.cara ?? 0.083) + grosor / 2 + (o.aire ?? 0.006)), o.dy ?? -0.02, o.dz ?? 0));
  return M;
}
// Mano que agarra (ronda 4; auditor caras v4: el teléfono y el vaso quedaban
// apoyados sobre el puño, sin dedos alrededor). La palma de toy() es gruesa
// (16 cm) y los dedos nacen en el medio de su grosor: un objeto apoyado en la
// cara de la palma quedaba 7 cm por delante de los dedos y estos se cerraban en
// un puño detrás de él. Aquí, solo para esta mano, la palma es más delgada y
// va corrida hacia el dorso, y los dedos nacen un poco más hacia la palma: el
// objeto apoyado en la palma queda contra los dedos y estos lo rodean.
const CARA_AGARRE = 0.0465; // del centro de la mano a la cara de la palma (antes 0.083)
function manoDeAgarre(m, s) {
  const h = m.userData.arms[s].hand, palma = h.children[0];
  palma.position.x = s * 0.025; palma.scale.x = PALMA[0] * 0.62;
  h.children.slice(2, 6).forEach((f) => { f.position.x = -s * 0.015; });
}
// Pulgar pegado al canto largo de un objeto plano (teléfono) en la palma
// (enPalma con cara CARA_AGARRE, grosor d, corrimiento dy y ancho w): nace junto
// a la palma, del lado del pulgar, y corre a lo largo del canto (no lo atraviesa).
function pulgarCanto(m, s, d, dy, w, aire) {
  const th = m.userData.arms[s].hand.children[1];
  const x = -s * (CARA_AGARRE + aire + d * 0.5), y = dy + w / 2 + 0.036 + 0.002;
  const raiz = V(x * 0.8, y, 0.055), punta = V(x, y - 0.004, 0.155);
  const dir = punta.clone().sub(raiz).normalize();
  th.position.copy(raiz).addScaledVector(dir, 0.0375); th.quaternion.setFromUnitVectors(V(0, 1, 0), dir.negate());
}
function ponerMatriz(o, M) { M.decompose(o.position, o.quaternion, o.scale); }
// Resuelve el brazo s para que el objeto (hijo de la mano, con matriz local
// L) quede en la matriz de mundo M. Devuelve la pose y el giro de la muñeca.
function sostener(m, s, M, L, p, o = {}) {
  const A = m.userData.arms[s];
  A.hand.quaternion.identity();
  const Mh = M.clone().multiply(L.clone().invert());
  const pos = V(), q = new THREE.Quaternion(), sc = V(); Mh.decompose(pos, q, sc);
  const n = V(-s, 0, 0).applyQuaternion(q), f = V(0, -1, 0).applyQuaternion(q);
  const P = { ...p };
  alcanzar(m, s, pos, n, P, { wN: o.wN ?? 1.2, dedosDir: f, wD: o.wD ?? 1.2, ...(o.ik || {}) });
  m.pose(P); m.updateMatrixWorld(true);
  const wq = A.el.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);
  const err = A.hand.getWorldPosition(V()).distanceTo(pos);
  return { p: P, wq, err };
}
// La mano s (centro de la palma) en pos, con la palma hacia n y los dedos hacia f; la muñeca corrige el resto.
function manoEn(m, s, pos, n, f, p, o = {}) {
  const M = new THREE.Matrix4().makeRotationFromQuaternion(quatMano(s, n, f)); M.setPosition(pos);
  return sostener(m, s, M, new THREE.Matrix4(), p, o);
}
// Dedos: índice estirado y los otros tres cerrados (para tocar una pantalla).
function dedoIndice(m, s) {
  m.userData.arms[s].hand.children.slice(2, 6).forEach((f, i) => {
    const k = i === 3 ? 0.05 : 1;
    f.rotation.set(-0.075 * (i - 1.5) * (1 + (1 - k) * 1.2), 0, -s * (0.1 + k * 1.4));
    f.children[1].rotation.set(0, 0, -s * (0.12 + k * 1.25));
  });
  pulgar(m, s, "normal");
}
// Puño con el pulgar arriba (hacia +z de la mano).
function pulgarArriba(m, s) {
  const h = m.userData.arms[s].hand;
  h.children.slice(2, 6).forEach((f, i) => {
    f.rotation.set(-0.06 * (i - 1.5), 0, -s * 1.55);
    f.children[1].rotation.set(0, 0, -s * 1.45);
  });
  const th = h.children[1];
  th.position.set(-0.035 * s, 0.005, 0.105);
  th.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.12 * s, 0.22, 1).normalize());
}
// Pulgar metido entre la palma y el teléfono que sostiene (no se para como
// «pulgar arriba» ni sale del canto).
function pulgarDentro(m, s) {
  const th = m.userData.arms[s].hand.children[1];
  th.position.set(-s * 0.03, 0.02, 0.075); th.quaternion.setFromUnitVectors(V(0, 1, 0), V(-s * 0.2, -1, 0.3).normalize());
}
// Pulgar sobre la pantalla del teléfono que sostiene (enPalma con grosor d,
// corrimiento dy y ancho w): rodea el canto del lado del pulgar y apoya la
// yema en la pantalla (auditor caras v3: el teléfono descansaba sobre el puño).
function pulgarPantalla(m, s, d, dy, w, aire = 0.006) {
  const th = m.userData.arms[s].hand.children[1];
  const x = -s * (0.083 + d + aire + 0.026);
  const raiz = V(x, dy + w / 2 - 0.012, -0.01), punta = V(x, dy + w / 2 - 0.07, 0.07);
  const dir = punta.clone().sub(raiz).normalize();
  th.position.copy(raiz).addScaledVector(dir, 0.0375); th.quaternion.setFromUnitVectors(V(0, 1, 0), dir.negate());
}
// Estado de los dedos y el pulgar (para guardarlo y volver a ponerlo).
function leerDedos(m, s) {
  const h = m.userData.arms[s].hand;
  return { f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.z]), tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone() };
}
const _qd = new THREE.Quaternion();
function ponDedos(m, s, A, B = A, k = 0) {
  const h = m.userData.arms[s].hand;
  h.children.slice(2, 6).forEach((f, i) => {
    const a = A.f[i], b = B.f[i];
    f.rotation.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    f.children[1].rotation.set(0, 0, lerp(a[3], b[3], k));
  });
  h.children[1].position.lerpVectors(A.tp, B.tp, k);
  h.children[1].quaternion.copy(_qd.copy(A.tq).slerp(B.tq, k));
}
// Punta del índice (mundo).
function puntaIndice(m, s) {
  const f = m.userData.arms[s].hand.children[5], nud = f.children[1], c2 = nud.children[0];
  nud.updateMatrixWorld(true);
  return nud.localToWorld(V(0, -c2.geometry.parameters.length - c2.geometry.parameters.radius * 0.8, 0));
}
// Brazo s que lleva la punta del índice a «punta», con el dedo hacia «dir»:
// se calcula dónde va la palma (con su giro) y la muñeca corrige el resto.
function tocar(m, s, punta, dir, p, o = {}) {
  const A = m.userData.arms[s];
  A.hand.quaternion.identity(); m.pose(p); m.updateMatrixWorld(true);
  const tipL = A.hand.worldToLocal(puntaIndice(m, s));
  const n0 = o.palma ?? V(-s, -0.4, 0);
  const n = n0.clone().addScaledVector(dir, -n0.dot(dir)).normalize();
  const q = quatMano(s, n, dir);
  const pos = punta.clone().sub(tipL.applyQuaternion(q));
  const r = sostener(m, s, new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(pos), new THREE.Matrix4(), p, { wN: 0.25, wD: 0.25, ...o });
  m.pose(r.p); A.hand.quaternion.copy(r.wq); m.updateMatrixWorld(true);
  r.err = puntaIndice(m, s).distanceTo(punta);
  A.hand.quaternion.identity();
  return r;
}
// Llaves de un brazo con su muñeca: [[t, K, curva?], ...] con K = { p, wq } o
// una pose sola (muñeca derecha). Devuelve la pose y deja el giro en outQ.
const QI = new THREE.Quaternion();
function llaves(t, ks, outQ) {
  const P = (K) => K.p ?? K, Q = (K) => K.wq ?? QI;
  if (t <= ks[0][0]) { outQ.copy(Q(ks[0][1])); return { ...P(ks[0][1]) }; }
  for (let i = 1; i < ks.length; i++) {
    const [t1, K1, ez] = ks[i];
    if (t <= t1) { const [t0, K0] = ks[i - 1], k = (ez || E.inOut)(clamp((t - t0) / (t1 - t0))); outQ.copy(Q(K0)).slerp(Q(K1), k); return mezcla(P(K0), P(K1), k); }
  }
  const K = ks[ks.length - 1][1]; outQ.copy(Q(K)); return { ...P(K) };
}

// ---------------------------------------------------------------------
// Utilería propia
// ---------------------------------------------------------------------
function sombras(g) { g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; if (o.castShadow !== false) o.castShadow = true; } }); return g; }
const caja0 = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function matT(tex, o = {}) {
  return new THREE.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.8, metalness: 0, transparent: !!o.transparent, ...(o.emissive ? { emissive: new THREE.Color(o.emissive), emissiveMap: tex, emissiveIntensity: o.ei ?? 1 } : {}) });
}
let _sombraTex;
function blob(r = 0.5, op = 0.45) {
  _sombraTex ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: _sombraTex, transparent: true, depthWrite: false, opacity: op, toneMapped: false }));
  m.position.y = 0.004; m.renderOrder = 1; return m;
}
// Texto que cabe en un ancho (baja la letra hasta que entra).
function ajustar(c, txt, size, max, peso = 700) {
  let s = size; c.font = `${peso} ${s}px Poppins`;
  while (c.measureText(txt).width > max && s > 20) { s -= 2; c.font = `${peso} ${s}px Poppins`; }
  return s;
}
// Teléfono de mano (de pie, pantalla hacia +z, centro en el origen). La
// pantalla es un lienzo: userData.dibujar(clave, pintar) solo repinta si la clave cambia.
function celu(o = {}) {
  const w = o.w ?? 0.2, h = o.h ?? 0.4, d = o.d ?? 0.032;
  const g = new THREE.Group();
  const cuerpo = mesh(G.box(w, h, d, Math.min(0.03, w * 0.14)), mat(o.color ?? "#1d1e24", { r: 0.45 }));
  g.add(cuerpo);
  g.add(at(mesh(G.box(0.008, h * 0.16, d * 0.55, 0.003), mat(NAR, { r: 0.5 })), w / 2 + 0.002, h * 0.2, 0));
  const sw = w - Math.max(0.024, w * 0.07), sh = h - Math.max(0.03, w * 0.08);
  const CW = o.cw ?? 256, CH = Math.round((CW * sh) / sw);
  const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: o.brillo ?? 0.55, roughness: 0.6 }));
  scr.position.z = d / 2 + 0.0015; scr.castShadow = false; g.add(scr);
  let clave = null;
  const dibujar = (k, pintar) => {
    if (k === clave) return; clave = k;
    const c = cv.getContext("2d");
    c.clearRect(0, 0, CW, CH); c.save(); roundRect(c, 0, 0, CW, CH, CW * 0.07); c.clip();
    pintar(c, CW, CH); c.restore(); tex.needsUpdate = true;
  };
  g.userData = { cuerpo, scr, dibujar, w, h, d, sw, sh, CW, CH };
  return sombras(g);
}
// Cabecera de chat en una pantalla de lienzo.
function cabeceraChat(c, W, nombre, o = {}) {
  const hh = o.alto ?? 64;
  c.fillStyle = "#17181c"; c.fillRect(0, 0, W, hh);
  c.fillStyle = o.color ?? NAR; c.beginPath(); c.arc(hh * 0.55, hh * 0.55, hh * 0.32, 0, 2 * PI); c.fill();
  c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle";
  ajustar(c, nombre, hh * 0.38, W - hh * 1.2); c.fillText(nombre, hh * 1.0, hh * 0.56);
}
// Globo de chat en 3D (con su colita). mio: naranja con letra casi negra
// (contraste > 7:1); si no, blanco con letra oscura. Frente hacia +z.
function globo(texto, o = {}) {
  const mio = !!o.mio, W = o.W ?? 0.7, H = o.H ?? 0.32, r = Math.min(0.12, H * 0.4), dep = o.prof ?? 0.05;
  const g = new THREE.Group();
  const col = mio ? NAR : "#ffffff";
  const sh = new THREE.Shape();
  sh.moveTo(-W / 2 + r, -H / 2); sh.lineTo(W / 2 - r, -H / 2); sh.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r);
  sh.lineTo(W / 2, H / 2 - r); sh.quadraticCurveTo(W / 2, H / 2, W / 2 - r, H / 2); sh.lineTo(-W / 2 + r, H / 2);
  sh.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - r); sh.lineTo(-W / 2, -H / 2 + r); sh.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2);
  const bev = Math.min(0.018, dep * 0.35);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 });
  geo.translate(0, 0, -dep / 2);
  const mt = mat(col, { r: 0.6, unique: true });
  g.add(mesh(geo, mt));
  // Colita abajo, del lado o.cola (-1 izquierda, 1 derecha).
  const lado = o.cola ?? (mio ? 1 : -1), cw = H * 0.32;
  const cola = new THREE.Shape(); cola.moveTo(0, 0); cola.lineTo(cw, 0); cola.lineTo(lado > 0 ? cw * 1.25 : -cw * 0.25, -cw * 0.85); cola.closePath();
  const cg = new THREE.ExtrudeGeometry(cola, { depth: dep, bevelEnabled: false }); cg.translate(lado > 0 ? W / 2 - r - cw * 1.1 : -W / 2 + r * 0.9, -H / 2 + 0.008, -dep / 2);
  g.add(mesh(cg, mt));
  const tex = canvasTex(1024, Math.round((1024 * H) / W), (c, w, h) => {
    c.fillStyle = mio ? TINTA : "#1b1c21"; c.textAlign = "center"; c.textBaseline = "middle";
    const s = ajustar(c, texto, Math.round(h * (o.alto ?? 0.62)), w * (o.fill ?? 0.86));
    c.fillText(texto, w / 2, h / 2 + s * 0.06);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.7 }));
  pl.position.z = dep / 2 + bev + 0.003; g.add(pl);
  g.userData = { W, H, mt, pl };
  return sombras(g);
}
// Mensaje de chat (estilo app de mensajería) que sale del teléfono (ronda 4;
// auditor caras v4: los globos flotaban junto a la palmera sin nadie que
// hablara). El origen del grupo es la punta de la colita, que se pone en el
// teléfono: el cuerpo queda arriba a la derecha (esquina de abajo a la
// izquierda en (dx, dy)) y el globo crece desde la punta, como si saliera de él.
function globoChat(texto, o = {}) {
  const mio = !!o.mio, W = o.W ?? 0.8, H = o.H ?? 0.34, r = H * 0.42, dep = 0.05, cx = o.dx ?? 0.12, cy = o.dy ?? 0.14;
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(cx + r * 0.35, cy + r * 0.05, cx + r * 1.35, cy);
  sh.lineTo(cx + W - r, cy); sh.quadraticCurveTo(cx + W, cy, cx + W, cy + r);
  sh.lineTo(cx + W, cy + H - r); sh.quadraticCurveTo(cx + W, cy + H, cx + W - r, cy + H);
  sh.lineTo(cx + r, cy + H); sh.quadraticCurveTo(cx, cy + H, cx, cy + H - r);
  sh.lineTo(cx, cy + r * 1.25);
  sh.quadraticCurveTo(cx - r * 0.02, cy + r * 0.35, 0, 0);
  const bev = 0.016;
  const geo = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -dep / 2);
  const mt = mat(mio ? NAR : "#ffffff", { r: 0.6, unique: true });
  g.add(mesh(geo, mt));
  const tex = canvasTex(1024, Math.round((1024 * H) / W), (c, w, h) => {
    c.fillStyle = mio ? TINTA : "#1b1c21"; c.textAlign = "center"; c.textBaseline = "middle";
    const s = ajustar(c, texto, Math.round(h * (o.alto ?? 0.62)), w * (o.fill ?? 0.86));
    c.fillText(texto, w / 2, h / 2 + s * 0.06);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.7 }));
  pl.position.set(cx + W / 2, cy + H / 2, dep / 2 + bev + 0.003); g.add(pl);
  g.userData = { W, H, mt, pl };
  return sombras(g);
}
// Polvo que levanta un golpe (ronda 4; auditor caras v4: bolitas beige sólidas
// que quedaban pegadas a la caja). Motas chicas, suaves y transparentes que
// nacen en el piso a lo largo de una base (ancho w, centrada en el origen del
// grupo y de fondo d, frente hacia +z), salen rasantes hacia afuera y se desvanecen. Nunca
// suben más de 12 cm. update(u): u = segundos desde el golpe.
function polvoPiso(n, color, w, d, semilla = 41) {
  const g = new THREE.Group(), r = prng(semilla), tex = dotTex();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0 }));
    const lado = i % 3; // 0 frente, 1 y 2 los costados
    const x0 = lado ? (lado === 1 ? -1 : 1) * (w / 2 + 0.02) : (r() - 0.5) * w;
    const dir = lado ? V((lado === 1 ? -1 : 1), 0, (r() - 0.3) * 0.8) : V((r() - 0.5) * 0.7, 0, 1);
    m.userData.d = { x0, z0: lado ? (r() - 0.45) * d * 0.9 : d / 2 + 0.02, dir: dir.normalize(), lejos: 0.18 + r() * 0.3, alto: 0.03 + r() * 0.08, tam: 0.07 + r() * 0.07, demora: r() * 0.05 };
    m.visible = false; g.add(m);
  }
  g.update = (u) => {
    g.children.forEach((m) => {
      const D = m.userData.d, k = clamp((u - D.demora) / 0.5);
      m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      const e = E.out(k);
      m.position.set(D.x0 + D.dir.x * D.lejos * e, 0.02 + D.alto * Math.sin(k * PI * 0.8), D.z0 + D.dir.z * D.lejos * e);
      m.scale.setScalar(D.tam * (0.5 + 0.7 * e));
      // Entra en 6 cuadros y se va en 9 (sin aparecer ni desaparecer de golpe).
      m.material.opacity = 0.5 * clamp(k / 0.4) * (1 - clamp((k - 0.4) / 0.6));
    });
  };
  g.update(-1);
  return g;
}
// Boca y labios pegados a la piel también con la escala de la sonrisa (ronda 4;
// auditor caras v4, 24.22: de perfil los labios salían del contorno). toy()
// pega la boca a la piel sin escala y la sonrisa la estira en x e y: el borde
// de abajo quedaba hasta 2 cm por fuera de la barbilla. Cada cuadro se vuelve a
// poner la z de cada vértice sobre la piel en su lugar ya escalado.
function bocaPegada(m) {
  const mouth = m.userData.mouth, cx = mouth.position.x, cy = mouth.position.y, z0 = pielZ(cx, cy);
  const piezas = [mouth, ...mouth.children].filter((o) => o.isMesh).map((o) => {
    const p = o.geometry.attributes.position, dz = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) dz[i] = p.getZ(i) - (pielZ(cx + p.getX(i), cy + p.getY(i)) - z0);
    return { o, dz };
  });
  let clave = "";
  return () => {
    const sx = mouth.scale.x, sy = mouth.scale.y, k = sx.toFixed(3) + "," + sy.toFixed(3);
    if (k === clave) return; clave = k;
    for (const { o, dz } of piezas) {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, pielZ(cx + p.getX(i) * sx, cy + p.getY(i) * sy) - z0 + dz[i]);
      p.needsUpdate = true; o.geometry.computeVertexNormals();
    }
  };
}
// Hombro de la manga corta de clienta() (ronda 4; auditor caras v4, 34.0, 37.0,
// 38.3: la punta de arriba del brazo, de piel, asomaba por encima de la manga):
// una media esfera del color de la camisa tapa la punta del brazo en el hombro.
function mangaHombro(cl, color = "#ff6f61") {
  for (const s of [-1, 1]) {
    const c = mesh(new THREE.SphereGeometry(0.132, 24, 12, 0, PI * 2, 0, PI * 0.55), mat(color, { r: 0.65 }));
    c.position.y = -0.045; c.scale.set(1, 0.95, 1); cl.userData.arms[s].sh.add(c);
  }
}
// Estela de velocidad: tres rayas detrás de algo que vuela.
function estela(color = "#ffffff") {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false });
  for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.018, 0.018), m));
  g.userData.m = m;
  // pos: punto de cola del objeto; dir: hacia donde va; largo y fuerza 0..1.
  g.poner = (pos, dir, largo, k, ancho = 0.2) => {
    g.visible = k > 0.02;
    if (!g.visible) return;
    const d = dir.clone().normalize(), up = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), lat = new THREE.Vector3().crossVectors(d, up).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d);
    g.children.forEach((r, i) => {
      const L = largo * (i === 1 ? 1 : 0.7);
      r.quaternion.copy(q); r.scale.set(L, 1, 1);
      r.position.copy(pos).addScaledVector(d, -L / 2 - 0.04).addScaledVector(up, (i - 1) * ancho * 0.5).addScaledVector(lat, 0);
    });
    m.opacity = 0.7 * k;
  };
  g.visible = false;
  return g;
}
// Fuerza de la estela según el avance del vuelo b (0..1): entra y se va suave (no de golpe).
const fuerzaEstela = (b) => (b <= 0 || b >= 1 ? 0 : clamp(b / 0.3) * (1 - b * 0.5) * (1 - clamp((b - 0.8) / 0.2)));
// Estrellita de brillo (cuatro puntas), frente +z.
function chispa(r = 0.12, color = "#fff4c2") {
  const sh = new THREE.Shape();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 2, rr = i % 2 ? r * 0.3 : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1, roughness: 0.4, transparent: true }));
  m.castShadow = false;
  return m;
}
// Signo de pregunta en 3D (extruido desde un lienzo no: con formas).
function pregunta(color = NAR) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 320, (c, W, H) => {
    c.font = "700 300px Poppins"; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 26; c.strokeStyle = "#ffffff"; c.lineJoin = "round"; c.strokeText("?", W / 2, H / 2 + 14);
    c.fillStyle = color; c.fillText("?", W / 2, H / 2 + 14);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.375), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.25, roughness: 0.6 }));
  g.add(pl);
  return g;
}
// Gota de sudor celeste.
function gota() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: "#8fd3ff", emissive: "#4fb3ff", emissiveIntensity: 0.25, roughness: 0.2, transparent: true, opacity: 0.92 });
  const b = mesh(G.sph(0.05, 18), m, false); b.scale.set(1, 1.05, 0.6); g.add(b);
  const p = mesh(new THREE.ConeGeometry(0.043, 0.08, 18), m, false); p.position.y = 0.06; p.scale.z = 0.6; g.add(p);
  const br = mesh(G.sph(0.013, 8), mat("#ffffff", { emissive: "#ffffff", ei: 0.8 }), false); br.position.set(-0.018, 0.012, 0.03); g.add(br);
  return g;
}
// Planta en maceta (hojas redondas).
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
// Baldosas (textura repetida).
function baldosasTex(c1, c2, junta, rep, n = 4, cuadros = false) {
  return canvasTex(512, 512, (g, W, H) => {
    const s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cuadros ? ((i + j) % 2 ? c1 : c2) : (i * 7 + j * 3) % 5 === 0 ? c2 : c1; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = junta; g.lineWidth = 5;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, H); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
  }, { repeat: rep });
}
function tablasTex(c1, c2, rep = [3, 3], n = 8) {
  return canvasTex(512, 512, (g, W, H) => {
    const r = prng(9), h = H / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * h, W, h);
      g.fillStyle = "rgba(60,30,10,0.16)"; g.fillRect(0, i * h, W, 3);
      for (let k = 0; k < 2; k++) g.fillRect(r() * W, i * h, 3, h);
    }
  }, { repeat: rep });
}

// ---------------------------------------------------------------------
// La conductora: uniforme de Delivery Rush, pelo corto (pixie con flequillo
// de lado), maquillaje (delineado, pestañas, rubor y labios) y aretes.
// ---------------------------------------------------------------------
// Pega a la piel (cráneo de toy) los vértices de una geometría plana
// centrada en (cx, cy) de la cara: z relativo al punto (cx, cy) + dz.
function curvar(geo, cx, cy, dz) {
  const p = geo.attributes.position, z0 = pielZ(cx, cy);
  for (let i = 0; i < p.count; i++) p.setZ(i, pielZ(cx + p.getX(i), cy + p.getY(i)) - z0 + dz + p.getZ(i));
  geo.computeVertexNormals();
  return geo;
}
// Punto sobre la cabeza en (azimut desde el frente, ángulo desde arriba) a radio R.
const sobreCabeza = (az, th, R) => V(Math.sin(az) * Math.sin(th) * R, Math.cos(th) * R + 0.015, Math.cos(az) * Math.sin(th) * R - 0.012);
// Normales de largo 0 (vértices juntados) → hacia afuera desde el centro c.
function normalesSanas(geo, c = V()) {
  const pa = geo.attributes.position, na = geo.attributes.normal, v = V();
  for (let i = 0; i < na.count; i++) { v.fromBufferAttribute(na, i); if (!(v.lengthSq() > 1e-8) || !isFinite(v.x)) { v.fromBufferAttribute(pa, i).sub(c).normalize(); na.setXYZ(i, v.x, v.y, v.z); } }
  na.needsUpdate = true;
  // Colores NaN (capaPelo con puntas, en la costura de la nuca) → el vecino anterior.
  const ca = geo.attributes.color;
  if (ca) { for (let i = 0; i < ca.count; i++) if (!isFinite(ca.getX(i) + ca.getY(i) + ca.getZ(i))) { const j = Math.max(0, i - 1); ca.setXYZ(i, ca.getX(j) || 0.2, ca.getY(j) || 0.12, ca.getZ(j) || 0.08); } ca.needsUpdate = true; }
  return geo;
}
function conductora() {
  const PIEL = "#d9a37c", PIEL2 = "#c98a62", PELO = "#3a1f14", CLARO = "#71402a", OSC = "#2a150d";
  const m = conductor({ peinado: "ninguno", piel: PIEL, piel2: PIEL2, pelo: PELO });
  const head = m.userData.head;
  // Rubor más rosado y visible.
  for (const o of head.children) if (o.isMesh && Math.abs(Math.abs(o.position.x) - 0.26) < 1e-4 && Math.abs(o.position.y + 0.1) < 1e-4) { o.material = mat("#f07c8e", { r: 0.75, opacity: 0.4 }); o.scale.set(1.15, 0.66, 0.3); }
  // Cejas finas y arqueadas; delineado con la punta hacia afuera y pestañas.
  const delin = mat("#1d0f10", { r: 0.5 });
  for (const e of m.userData.eyes) {
    const bp = e.brow.geometry.attributes.position;
    for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) + 0.006 - y * y * 2.0); }
    bp.needsUpdate = true; e.brow.geometry.computeVertexNormals();
    e.brow.rotation.z = PI / 2 - 0.14 * e.s; e.brow.scale.x = 0.68;
    const lin = mesh(new THREE.TorusGeometry(0.057, 0.0085, 6, 28, PI), delin, false);
    lin.scale.set(1, 1.27, 0.6); lin.position.z = 0.008; e.eye.add(lin);
    // Pestañas: tres en la esquina de afuera, inclinadas hacia arriba y afuera.
    for (const [a, l] of [[0.22, 0.034], [0.55, 0.036], [0.9, 0.03]]) {
      const px = e.s * Math.cos(a) * 0.057, py = Math.sin(a) * 0.072;
      const dir = V(e.s * Math.cos(a) * 0.75 + e.s * 0.35, Math.sin(a) + 0.45, 0.25).normalize();
      const p = mesh(G.cap(0.006, l, 6), delin, false);
      p.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      p.position.set(px, py, 0.009).addScaledVector(dir, l / 2 + 0.004); e.eye.add(p);
    }
    e.lin = lin;
  }
  // Labios: boca color vino, labio de abajo y de arriba en rosa (pegados a la piel).
  const mouth = m.userData.mouth, cx = mouth.position.x, cy = mouth.position.y;
  mouth.material = mat("#6b1d2b", { r: 0.55 });
  const labio = mat("#d4506a", { r: 0.45 });
  const inf = new THREE.Mesh(curvar(new THREE.RingGeometry(0.071, 0.09, 28, 1, PI, PI), cx, cy, 0.0008), labio); inf.castShadow = false; mouth.add(inf);
  const s1 = new THREE.Shape();
  s1.moveTo(-0.09, -0.003); s1.quadraticCurveTo(-0.06, 0.017, -0.026, 0.019); s1.quadraticCurveTo(-0.01, 0.02, 0, 0.011);
  s1.quadraticCurveTo(0.01, 0.02, 0.026, 0.019); s1.quadraticCurveTo(0.06, 0.017, 0.09, -0.003); s1.quadraticCurveTo(0, 0.004, -0.09, -0.003);
  const sup = new THREE.Mesh(curvar(new THREE.ShapeGeometry(s1, 10), cx, cy, 0.0008), labio); sup.castShadow = false; mouth.add(sup);
  // Dientes: una franja blanca arriba, dentro de la boca.
  const s2 = new THREE.Shape(); s2.moveTo(-0.066, -0.001); s2.lineTo(0.066, -0.001); s2.quadraticCurveTo(0.05, -0.03, 0, -0.03); s2.quadraticCurveTo(-0.05, -0.03, -0.066, -0.001);
  const di = new THREE.Mesh(curvar(new THREE.ShapeGeometry(s2, 10), cx, cy, 0.0004), mat("#fbf7f2", { r: 0.4 })); di.castShadow = false; mouth.add(di);
  // Aretes en el lóbulo de cada oreja (hijos de la oreja: un botón y una gota dorada).
  const oro = mat("#f1c75b", { r: 0.3, m: 0.8 });
  for (const o of head.children) if (o.isGroup && Math.abs(Math.abs(o.position.x) - 0.43) < 1e-3 && Math.abs(o.position.y + 0.03) < 1e-3) {
    const s = Math.sign(o.position.x);
    // Oreja un poco más afuera y girada hacia el frente: de frente se ve el
    // lóbulo junto a la mejilla (antes quedaba tapado y el arete parecía colgar en el aire).
    o.position.x = 0.448 * s; o.rotation.y = 0.6 * s;
    // Ronda 3 (auditor: de frente colgaban por debajo de la oreja, en el aire):
    // botón sobre la cara de afuera del lóbulo y una gotita corta pegada a él.
    o.add(at(mesh(G.sph(0.015, 12), oro), 0.036 * s, -0.064, 0.022));
    o.add(at(mesh(G.cyl(0.0035, 0.0035, 0.018, 6), oro), 0.038 * s, -0.079, 0.022));
    o.add(at(mesh(G.sph(0.016, 12), oro), 0.04 * s, -0.093, 0.022));
  }
  // --- gorra de Delivery Rush y pelo corto (ronda 3; auditor caras v3: de
  // espaldas se leía una melena tipo casco, de perfil pelo largo y de frente
  // pelo corto peinado atrás: parecían tres personas, y el bob ya decía
  // «mujer» antes de voltear). Ahora lleva la gorra negra de la marca (franja
  // naranja y «DR») y debajo el mismo pelo corto en las tres vistas: nuca
  // corta en puntitas, patillas cortas delante de la oreja y una franja fina
  // sobre la oreja (la oreja queda libre: el pelo no la atraviesa). De espaldas
  // no se sabe si es hombre o mujer; al voltear se ven el maquillaje, las
  // pestañas y los aretes. Una sola malla de pelo y una de gorra, hijas de la
  // cabeza: idénticas en cada cuadro del giro.
  const SKC = [0.46, 0.46 * 1.02, 0.46 * 0.96];
  const sobreC = (az, th, T) => {
    const d = V(Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az));
    return d.multiplyScalar(1 / Math.sqrt((d.x / SKC[0]) ** 2 + (d.y / SKC[1]) ** 2 + (d.z / SKC[2]) ** 2) + T);
  };
  // Curva periódica en el azimut por llaves [grados, valor] (Catmull-Rom).
  const periodica = (K) => {
    const azs = K.map((q) => (q[0] * PI) / 180), vs = K.map((q) => q[1]), n = K.length;
    return (az) => {
      let a = az; while (a < azs[0]) a += 2 * PI; while (a >= azs[0] + 2 * PI) a -= 2 * PI;
      let i = 0; while (i < n - 1 && a >= azs[i + 1]) i++;
      const a0 = azs[i], a1 = i + 1 < n ? azs[i + 1] : azs[0] + 2 * PI, k = (a - a0) / (a1 - a0);
      const p0 = vs[(i - 1 + n) % n], p1 = vs[i], p2 = vs[(i + 1) % n], p3 = vs[(i + 2) % n];
      return 0.5 * (2 * p1 + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (-p0 + 3 * p1 - 3 * p2 + p3) * k * k * k);
    };
  };
  const simetrica = (K) => periodica([...K.slice(1).reverse().filter((q) => q[0] < 180).map((q) => [-q[0], q[1]]), ...K].sort((a, b) => a[0] - b[0]));
  // Capa sobre el cráneo: anillos de th0(az) a th1(az), sin costura en el azimut.
  const capa = (NA, NT, th0, th1, T, tono) => {
    const pos = [], col = [], idx = [], cc = new THREE.Color();
    for (let j = 0; j <= NT; j++) for (let i = 0; i < NA; i++) {
      const az = -PI + (2 * PI * i) / NA, a = th0(az), b = th1(az), u = j / NT, th = a + (b - a) * u;
      const p = sobreC(az, th, T(az, th, b)); pos.push(p.x, p.y, p.z);
      tono(az, th, b, cc); col.push(cc.r, cc.g, cc.b);
    }
    const id = (j, i) => j * NA + ((i + NA) % NA);
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) idx.push(id(j, i), id(j + 1, i), id(j, i + 1), id(j, i + 1), id(j + 1, i), id(j + 1, i + 1));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals(); normalesSanas(geo);
    return geo;
  };
  const pelo = new THREE.Group(); pelo.name = "pelo"; head.add(pelo);
  // Borde de la gorra (th desde arriba): alta al frente (deja la frente y las
  // cejas libres bajo la visera) y más baja atrás.
  const LC = simetrica([[0, 0.86], [40, 0.92], [70, 1.06], [95, 1.2], [130, 1.4], [180, 1.48]]);
  // Pelo corto: un filo bajo la visera, patilla corta delante de la oreja,
  // franja fina sobre la oreja y nuca corta en puntitas.
  const LP0 = simetrica([[0, 1.0], [35, 1.06], [52, 1.24], [62, 1.56], [69, 1.66], [75, 1.52], [81, 1.35], [92, 1.32], [103, 1.35], [113, 1.6], [126, 1.86], [150, 1.98], [180, 2.02]]);
  const LP = (az) => { const b = Math.abs(az); return LP0(az) + 0.05 * Math.pow(0.5 + 0.5 * Math.cos(az * 21), 3) * clamp((b - 2.05) / 0.35); };
  {
    const cB = new THREE.Color(PELO), cL = new THREE.Color(CLARO), cO = new THREE.Color(OSC);
    const T = (az, th, b) => {
      const surco = Math.pow(0.5 + 0.5 * Math.cos(az * 46 + 1.5 * Math.sin(th * 4)), 4);
      let t = 0.017 + 0.004 * (0.4 - surco);
      const e = (b - th) / 0.07; if (e < 1) t *= Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))); // canto redondo hasta la piel
      return t + 0.0015;
    };
    const tono = (az, th, b, cc) => {
      const surco = Math.pow(0.5 + 0.5 * Math.cos(az * 46 + 1.5 * Math.sin(th * 4)), 4);
      cc.copy(cB).lerp(cL, 0.3 * (1 - surco) * clamp((b - th) / 0.15)).lerp(cO, 0.45 * surco);
    };
    pelo.add(mesh(capa(240, 46, () => 0.5, LP, T, tono), new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.62, side: THREE.DoubleSide })));
  }
  const gorra = new THREE.Group(); gorra.name = "gorra"; head.add(gorra);
  {
    // Copa de seis paneles: frente alto y armado, borde enrollado que se apoya en el pelo.
    const TG = (az, th, b) => {
      const fr = Math.max(0, Math.cos(az));
      let t = 0.042 + 0.012 * Math.cos(Math.min(th, 1.4)) + 0.05 * fr * fr * Math.exp(-(((th - 0.5) / 0.38) ** 2));
      const e = clamp((th - (b - 0.07)) / 0.07); t = lerp(t, 0.022, e * e);
      return t;
    };
    const negro = new THREE.Color("#1c1d22"), costura = new THREE.Color("#2c2e35");
    const tono = (az, th, b, cc) => {
      let d = 1; for (let k = 0; k < 6; k++) { const a = az - (k * PI) / 3; d = Math.min(d, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * Math.sin(Math.max(th, 0.05))); }
      cc.copy(negro).lerp(costura, Math.exp(-((d / 0.007) ** 2)) * clamp((th - 0.12) / 0.1) * (1 - clamp((th - (b - 0.16)) / 0.04)));
    };
    const copa = mesh(capa(200, 44, () => 0.0, LC, TG, tono), new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.58, side: THREE.DoubleSide }));
    gorra.add(copa);
    // Franja naranja alrededor, justo arriba del borde.
    const nar = new THREE.Color(NAR);
    gorra.add(mesh(capa(200, 4, (az) => LC(az) - 0.15, (az) => LC(az) - 0.075, (az, th) => TG(az, th, LC(az)) + 0.0022, (az, th, b, cc) => cc.copy(nar)), new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })));
    // Botón de arriba.
    const bt = mesh(G.sph(0.034, 16), mat("#1c1d22", { r: 0.55 })); bt.scale.set(1, 0.45, 1); bt.position.copy(sobreC(0, 0, TG(0, 0, LC(0)))); gorra.add(bt);
    // Visera: sale del borde de adelante, recta hacia el frente con una caída
    // suave y los lados curvados hacia abajo; canto naranja.
    const NAv = 44, NR = 10, AZV = 1.32, pos = [], idx = [], canto = [];
    const pv = (az, s, abajo) => {
      const P0 = sobreC(az, LC(az), 0.022), h = V(P0.x, 0, P0.z).normalize();
      const largo = 0.25 * Math.pow(Math.max(0, Math.cos((az / AZV) * PI * 0.5)), 0.55);
      const g = 0.016 * Math.min(1, largo / 0.06);
      // Ronda 4 (auditor caras v4, 24.15 a 24.22: de tres cuartos la visera
      // cortaba la ceja): cae menos al frente y se curva menos a los lados.
      return P0.addScaledVector(h, s * largo).add(V(0, -s * largo * 0.04 - 0.035 * (az / AZV) ** 2 * s - (abajo ? g : 0), 0));
    };
    for (const abajo of [0, 1]) for (let i = 0; i <= NAv; i++) for (let j = 0; j <= NR; j++) { const p = pv(-AZV + (2 * AZV * i) / NAv, j / NR, abajo); pos.push(p.x, p.y, p.z); }
    const id = (k, i, j) => k * (NAv + 1) * (NR + 1) + i * (NR + 1) + j;
    for (let i = 0; i < NAv; i++) for (let j = 0; j < NR; j++) { idx.push(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j), id(0, i + 1, j), id(0, i, j + 1), id(0, i + 1, j + 1)); idx.push(id(1, i, j), id(1, i + 1, j), id(1, i, j + 1), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1)); }
    const gv = new THREE.BufferGeometry(); gv.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gv.setIndex(idx); gv.computeVertexNormals();
    const visera = mesh(gv, mat("#1c1d22", { r: 0.55, side: THREE.DoubleSide })); visera.castShadow = false; gorra.add(visera);
    for (let i = 0; i <= 48; i++) { const az = -AZV * 0.97 + (2 * AZV * 0.97 * i) / 48, a = pv(az, 1, 0), b = pv(az, 1, 1); canto.push(a.add(b).multiplyScalar(0.5)); }
    const ct = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(canto), 80, 0.0095, 8, false), mat(NAR, { r: 0.5 })); ct.castShadow = false; gorra.add(ct);
    // «DR» al frente de la copa (proyectado de frente: se lee igual desde la cámara).
    const tex = canvasTex(256, 160, (c) => {
      c.clearRect(0, 0, 256, 160); c.font = "800 118px Poppins"; c.textAlign = "center"; c.textBaseline = "middle";
      c.lineJoin = "round"; c.lineWidth = 10; c.strokeStyle = "#f5f5f7"; c.strokeText("DR", 128, 86); c.fillStyle = NAR; c.fillText("DR", 128, 86);
    });
    const gl = new THREE.PlaneGeometry(0.21, 0.13, 16, 10), lp = gl.attributes.position, cy = 0.43;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i), y = lp.getY(i) + cy; let z = 0.3;
      for (let k = 0; k < 8; k++) { const d = V(x, y, z).normalize(), th = Math.acos(clamp(d.y, -1, 1)), az = Math.atan2(d.x, d.z), r = sobreC(az, th, TG(az, th, LC(az)) + 0.003).length(); z = Math.sqrt(Math.max(0, r * r - x * x - y * y)); }
      lp.setXYZ(i, x, y, z);
    }
    gl.computeVertexNormals();
    const logo = new THREE.Mesh(gl, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    logo.renderOrder = 2; gorra.add(logo);
  }
  sombras(pelo); sombras(gorra);
  m.userData.pelo = pelo; m.userData.gorra = gorra;
  return m;
}
// Guiño: el ojo del lado s se cierra (k 0..1) y su ceja baja un poco.
// La ceja es hija del ojo: se compensa el aplastado para que siga a la vista.
function guinar(m, s, k) {
  for (const e of m.userData.eyes) if (e.s === s) {
    const y0 = e.brow.position.y, w = Math.max(0.08, 1 - 0.92 * k); // solo el guiño se compensa (el parpadeo, como en los demás)
    e.eye.scale.y *= w; e.brow.position.y = (y0 - 0.03 * k) / w;
    e.brow.scale.x = (e.brow.userData.sx ??= e.brow.scale.x) / w;
  }
}

// ---------------------------------------------------------------------
// Fondos
// ---------------------------------------------------------------------
// Calle de Miami (contacto): acera ancha, calle, fachadas art déco y palmeras.
function fondoCalle(scene) {
  const tex = baldosasTex("#f1e2c9", "#e9d6b8", "#d7c3a3", [7, 5], 4);
  scene.add(at(mesh(G.box(24, 0.1, 14, 0.02), matT(tex, { r: 0.9 })), 0, 0.05, 6.3));
  scene.add(at(mesh(G.box(24, 0.16, 0.14, 0.03), mat("#d4cdc0", { r: 0.85 })), 0, 0.03, -0.78));
  const c = calle({ largo: 24, ancho: 3.4, acera: 1.6, aceras: "atras" }); c.position.z = -2.55; scene.add(c);
  for (const [x, col, w, h, pisos] of [[-3.9, "celeste", 3.2, 3.3, 3], [-0.6, "rosa", 3.6, 3.7, 3], [3.0, "menta", 3.6, 3.2, 3], [6.4, "crema", 3.0, 3.5, 3]]) {
    const e = edificioDeco({ color: col, ancho: w, alto: h, fondo: 1.6, pisos }); e.position.set(x, 0.1, -6.9); scene.add(e);
  }
  for (const [x, z, s, a] of [[1.25, -5.15, 31, 3.6], [-2.4, -5.25, 32, 3.3], [4.6, -5.2, 33, 3.4]]) { const p = palmera({ semilla: s, alto: a }); p.position.set(x, 0.1, z); scene.add(p); }
  // Un bolardo y una maceta en la acera, a los lados (dan profundidad).
  const mc = planta({ semilla: 7, alto: 0.55, r: 0.3, n: 9, tam: 1.2, maceta: "#e07a52" }); mc.position.set(-1.9, 0.1, -0.2); scene.add(mc);
  const mc2 = planta({ semilla: 9, alto: 0.5, r: 0.26, n: 8, tam: 1.0, maceta: "#3fae9f" }); mc2.position.set(2.5, 0.1, -0.35); scene.add(mc2);
}
// Pastelería de la clienta (oferta): pared durazno, ventana con palmeras,
// repisas con pasteles, vitrina y piso de cuadros.
function fondoPasteleria(scene) {
  scene.add(at(mesh(new THREE.BoxGeometry(16, 0.1, 14), matT(baldosasTex("#fbefe6", "#f2a7a0", "#e9d8cc", [10, 9], 4, true), { r: 0.85 })), 0, -0.05, 3));
  const ZP = -1.8, pared = mat("#ffd6c6", { r: 0.9 }), zoc = mat("#9fd8c6", { r: 0.85 }), marco = mat("#fbf6ee", { r: 0.8 });
  // Pared con hueco de ventana (arco: rectángulo y medio círculo).
  const VX0 = -1.45, VX1 = -0.1, VY0 = 1.15, VY1 = 2.75;
  for (const [x0, x1, y0, y1] of [[-8, VX0, 0, 6], [VX1, 8, 0, 6], [VX0, VX1, 0, VY0], [VX0, VX1, VY1 + 0.68, 6]]) scene.add(at(mesh(caja0(x1 - x0, y1 - y0, 0.2), pared), (x0 + x1) / 2, (y0 + y1) / 2, ZP));
  // Tímpano del arco (pared con medio hueco redondo).
  { const sh = new THREE.Shape(); const w = VX1 - VX0, r = w / 2; sh.moveTo(VX0, VY1); sh.lineTo(VX0, VY1 + 0.68); sh.lineTo(VX1, VY1 + 0.68); sh.lineTo(VX1, VY1); sh.absarc((VX0 + VX1) / 2, VY1, r, 0, PI, false);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); g.translate(0, 0, ZP - 0.1); scene.add(mesh(g, pared));
    const ar = mesh(new THREE.TorusGeometry(r, 0.05, 8, 32, PI), marco); ar.position.set((VX0 + VX1) / 2, VY1, ZP + 0.1); scene.add(ar); }
  for (const x of [VX0, VX1]) scene.add(at(mesh(G.box(0.1, VY1 - VY0, 0.22, 0.03), marco), x, (VY0 + VY1) / 2, ZP + 0.03));
  scene.add(at(mesh(G.box(VX1 - VX0 + 0.3, 0.08, 0.36, 0.03), marco), (VX0 + VX1) / 2, VY0 - 0.02, ZP + 0.1));
  scene.add(at(mesh(G.box(0.05, VY1 - VY0 + 0.6, 0.06, 0.02), marco), (VX0 + VX1) / 2, (VY0 + VY1 + 0.6) / 2, ZP));
  // zócalo menta
  scene.add(at(mesh(caja0(16, 1.0, 0.04), zoc), 0, 0.5, ZP + 0.12));
  scene.add(at(mesh(G.box(16, 0.06, 0.08, 0.02), marco), 0, 1.02, ZP + 0.14));
  // Afuera: cielo claro, palmeras y una casa menta.
  scene.add(at(mesh(new THREE.BoxGeometry(30, 0.1, 10), mat("#e9d6b0", { r: 0.95 })), 0, -0.1, -8));
  for (const [x, z, s] of [[-1.2, -4.2, 41], [0.2, -5.5, 42]]) { const p = palmera({ semilla: s, alto: 3.4 }); p.position.set(x, -0.05, z); scene.add(p); }
  { const e = edificioDeco({ color: "menta", ancho: 3.0, alto: 2.6 }); e.position.set(-2.2, -0.05, -8.5); scene.add(e); }
  // Repisas con pasteles y cupcakes (derecha, arriba).
  const rep = new THREE.Group(); rep.position.set(1.35, 0, ZP + 0.26); scene.add(rep);
  const madera = mat("#fbf6ee", { r: 0.75 });
  const glaseado = ["#ff9fb8", "#fff1d6", "#9fd8c6", "#ffcf7a"];
  for (const y of [2.35, 3.05]) {
    rep.add(at(mesh(G.box(2.2, 0.07, 0.36, 0.02), madera), 0, y, 0));
    for (let i = 0; i < 4; i++) {
      const x = -0.8 + i * 0.53, c = glaseado[(i + (y > 2.5 ? 1 : 0)) % 4];
      if ((i + (y > 2.5 ? 1 : 0)) % 2 === 0) {
        // pastel de dos pisos con una cereza
        rep.add(at(mesh(G.cyl(0.2, 0.2, 0.18, 28), mat("#f3d2a2", { r: 0.7 })), x, y + 0.125, 0));
        rep.add(at(mesh(G.cyl(0.205, 0.205, 0.05, 28), mat(c, { r: 0.6 })), x, y + 0.2, 0));
        rep.add(at(mesh(G.cyl(0.13, 0.13, 0.14, 24), mat(c, { r: 0.6 })), x, y + 0.29, 0));
        rep.add(at(mesh(G.sph(0.04, 12), mat("#d8283f", { r: 0.4 })), x, y + 0.39, 0));
      } else {
        for (const dx of [-0.1, 0.1]) {
          rep.add(at(mesh(G.cyl(0.07, 0.05, 0.09, 16), mat("#e98b6d", { r: 0.7 })), x + dx, y + 0.08, 0));
          rep.add(at(mesh(G.sph(0.075, 16), mat(c, { r: 0.6 })), x + dx, y + 0.15, 0));
        }
      }
    }
  }
  sombras(rep);
  // Vitrina (derecha, adelante de la pared).
  const vit = new THREE.Group(); vit.position.set(1.75, 0, -0.95); scene.add(vit);
  vit.add(at(mesh(G.box(2.0, 0.85, 0.8, 0.05), mat("#9fd8c6", { r: 0.8 })), 0, 0.425, 0));
  vit.add(at(mesh(G.box(2.04, 0.06, 0.84, 0.02), marco), 0, 0.88, 0));
  vit.add(at(mesh(G.box(1.96, 0.42, 0.76, 0.02), new THREE.MeshStandardMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.28, roughness: 0.15, depthWrite: false })), 0, 1.12, 0));
  for (const [x, c] of [[-0.55, "#ff9fb8"], [0.05, "#fff1d6"], [0.6, "#ffcf7a"]]) {
    vit.add(at(mesh(G.cyl(0.16, 0.16, 0.14, 24), mat("#f3d2a2", { r: 0.7 })), x, 0.98, 0));
    vit.add(at(mesh(G.cyl(0.165, 0.165, 0.05, 24), mat(c, { r: 0.6 })), x, 1.07, 0));
  }
  sombras(vit);
  // Lámparas colgantes.
  for (const x of [-0.4, 1.4]) {
    scene.add(at(mesh(G.cyl(0.008, 0.008, 1.2, 6), mat("#2e3038")), x, 4.0, -0.6));
    scene.add(at(mesh(new THREE.ConeGeometry(0.26, 0.24, 24, 1, true), mat(NAR, { r: 0.6, side: THREE.DoubleSide })), x, 3.32, -0.6));
    scene.add(at(mesh(G.sph(0.08, 12), mat("#fff1d0", { emissive: "#ffcf7a", ei: 1.2 }), false), x, 3.22, -0.6));
  }
  const pl = new THREE.PointLight("#ffc58a", 1.0, 6, 2); pl.position.set(0.5, 3.0, -0.3); scene.add(pl);
  const pg = planta({ semilla: 8, alto: 0.55, r: 0.28, n: 11, tam: 1.4 }); pg.position.set(-1.9, 0, -1.2); scene.add(pg);
}
// Malecón frente a la playa (contra): baldosas rosadas, muro bajo, arena,
// mar turquesa, torre de salvavidas y palmeras.
function fondoPlaya(scene) {
  const ondas = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = "#f4dccb"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#e9c3ad"; g.lineWidth = 22;
    for (let y = -64; y < H + 64; y += 128) { g.beginPath(); for (let x = 0; x <= W; x += 8) { const yy = y + Math.sin((x / W) * PI * 4) * 28; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
  }, { repeat: [8, 6] });
  scene.add(at(mesh(new THREE.BoxGeometry(30, 0.1, 15), matT(ondas, { r: 0.9 })), 0, -0.05, 5.3));
  // muro bajo blanco con tapa
  scene.add(at(mesh(G.box(30, 0.5, 0.3, 0.05), mat("#f6efe4", { r: 0.85 })), 0, 0.2, -2.35));
  scene.add(at(mesh(G.box(30, 0.06, 0.4, 0.02), mat("#9fd8c6", { r: 0.8 })), 0, 0.47, -2.35));
  // arena y mar
  scene.add(at(mesh(new THREE.BoxGeometry(60, 0.1, 9), mat("#f1d9a8", { r: 0.95 })), 0, -0.35, -7));
  scene.add(at(mesh(new THREE.BoxGeometry(200, 0.1, 90), mat("#36b6c9", { r: 0.45 })), 0, -0.42, -56));
  for (let i = 0; i < 5; i++) scene.add(at(mesh(caja0(120, 0.02, 0.1), mat("#c9f0f5", { r: 0.6 })), 0, -0.36, -12 - i * 3.6));
  scene.add(at(mesh(caja0(120, 0.03, 0.5), mat("#fbf6ee", { r: 0.7 })), 0, -0.33, -11.3));
  // Torre de salvavidas (rosa y turquesa) sobre pilotes.
  const tw = new THREE.Group(); tw.position.set(3.2, -0.3, -6.4); tw.rotation.y = -0.35; scene.add(tw);
  for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) tw.add(at(mesh(G.cyl(0.07, 0.07, 1.4, 10), mat("#fbf6ee", { r: 0.8 })), x, 0.7, z));
  tw.add(at(mesh(G.box(1.6, 1.1, 1.4, 0.08), mat("#ff9fb8", { r: 0.8 })), 0, 1.95, 0));
  tw.add(at(mesh(G.box(0.9, 0.5, 0.05, 0.03), mat("#36b6c9", { r: 0.6 })), 0, 2.0, 0.72));
  tw.add(at(mesh(G.box(1.9, 0.12, 1.7, 0.05), mat("#ffcf7a", { r: 0.7 })), 0, 2.56, 0));
  tw.add(at(mesh(G.box(1.8, 0.08, 1.8, 0.03), mat("#fbf6ee", { r: 0.8 })), 0, 1.38, 0.2));
  { const r = at(mesh(G.box(0.7, 0.06, 1.7, 0.02), mat("#fbf6ee", { r: 0.8 })), 0, 0.7, 1.5); r.rotation.x = 0.75; tw.add(r); }
  sombras(tw);
  for (const [x, z, s, a] of [[-2.9, -1.75, 51, 3.6], [4.3, -2.0, 52, 3.3], [-3.6, -5.2, 53, 3.0]]) { const p = palmera({ semilla: s, alto: a }); p.position.set(x, z < -3 ? -0.3 : 0, z); scene.add(p); }
}
// Sala de la clienta (decides): pared celeste con ventanal, cortinas,
// lámpara de pie, cuadro, plantas, alfombra y piso de madera.
function fondoSala(scene) {
  scene.add(at(mesh(new THREE.BoxGeometry(16, 0.1, 14), matT(tablasTex("#d9a874", "#cf9a64", [5, 8]), { r: 0.85 })), 0, -0.05, 3));
  const ZP = -1.75, pared = mat("#cfe6f2", { r: 0.9 }), marco = mat("#fbf6ee", { r: 0.8 });
  const VX0 = -2.4, VX1 = -0.35, VY0 = 0.85, VY1 = 3.1;
  for (const [x0, x1, y0, y1] of [[-8, VX0, 0, 6], [VX1, 8, 0, 6], [VX0, VX1, 0, VY0], [VX0, VX1, VY1, 6]]) scene.add(at(mesh(caja0(x1 - x0, y1 - y0, 0.2), pared), (x0 + x1) / 2, (y0 + y1) / 2, ZP));
  const mv = new THREE.Group(); scene.add(mv);
  mv.add(at(mesh(G.box(VX1 - VX0 + 0.2, 0.12, 0.3, 0.04), marco), (VX0 + VX1) / 2, VY1 + 0.04, ZP + 0.04));
  mv.add(at(mesh(G.box(VX1 - VX0 + 0.3, 0.1, 0.4, 0.04), marco), (VX0 + VX1) / 2, VY0 - 0.02, ZP + 0.1));
  for (const x of [VX0, VX1, (VX0 + VX1) / 2]) mv.add(at(mesh(G.box(x === (VX0 + VX1) / 2 ? 0.06 : 0.12, VY1 - VY0 + 0.1, 0.3, 0.03), marco), x, (VY0 + VY1) / 2, ZP + 0.04));
  sombras(mv);
  // cortinas
  for (const x of [VX0 - 0.3, VX1 + 0.3]) { const c = at(mesh(G.box(0.42, 3.2, 0.14, 0.06), mat("#f6e3a8", { r: 0.9 })), x, 1.75, ZP + 0.22); scene.add(c); }
  { const barra = at(mesh(G.cyl(0.025, 0.025, 3.2, 8), mat("#c9a46a", { r: 0.5 })), (VX0 + VX1) / 2, 3.42, ZP + 0.24); barra.rotation.z = PI / 2; scene.add(barra); }
  // afuera: cielo, mar a lo lejos, palmeras y edificios
  scene.add(at(mesh(new THREE.BoxGeometry(40, 0.1, 10), mat("#e9d6b0", { r: 0.95 })), 0, -0.6, -7));
  scene.add(at(mesh(new THREE.BoxGeometry(120, 0.1, 60), mat("#3fb3cf", { r: 0.5 })), 0, -0.7, -42));
  for (const [x, z, s] of [[-1.8, -4.0, 61], [-0.9, -5.4, 62]]) { const p = palmera({ semilla: s, alto: 3.4 }); p.position.set(x, -0.55, z); scene.add(p); }
  { const e = edificioDeco({ color: "rosa", ancho: 2.6, alto: 3.4 }); e.position.set(-3.2, -0.55, -9.5); scene.add(e); }
  // cuadro y repisa
  const cuadroT = canvasTex(256, 320, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#ffb38a"); gr.addColorStop(0.55, "#ffd9a0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = NAR; g.beginPath(); g.arc(W / 2, H * 0.52, 62, PI, 0); g.fill();
    g.fillStyle = "#3fb3cf"; g.fillRect(0, H * 0.52, W, H * 0.48);
  });
  const cuadro = at(new THREE.Group(), 1.35, 2.6, ZP + 0.12); scene.add(cuadro);
  cuadro.add(mesh(G.box(0.8, 0.98, 0.05, 0.02), marco));
  cuadro.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.84), matT(cuadroT)), 0, 0, 0.028));
  // lámpara de pie (izquierda) y plantas
  const lamp = at(new THREE.Group(), -1.3, 0, -1.2); scene.add(lamp);
  lamp.add(at(mesh(G.cyl(0.2, 0.24, 0.05, 24), mat("#2e3038", { r: 0.6 })), 0, 0.025, 0));
  lamp.add(at(mesh(G.cyl(0.022, 0.022, 2.0, 10), mat("#2e3038", { r: 0.5 })), 0, 1.02, 0));
  lamp.add(at(mesh(G.cyl(0.2, 0.3, 0.38, 24, 1), mat("#fff1d0", { emissive: "#ffcf7a", ei: 0.6 })), 0, 2.1, 0));
  sombras(lamp);
  const pg = planta({ semilla: 18, alto: 0.6, r: 0.3, n: 12, tam: 1.5, maceta: "#3fae9f" }); pg.position.set(2.2, 0, -1.2); scene.add(pg);
  // alfombra
  const alf = at(mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.012, 48), mat("#f3b27f", { r: 0.95 })), 0.3, 0.006, 0.4); alf.scale.z = 0.7; alf.castShadow = false; scene.add(alf);
}

// ---------------------------------------------------------------------
// Cámara: mira a T desde la distancia d (yaw alrededor de y, pitch hacia arriba).
// Con fov 34, 1 m a la distancia d mide 3140 / d px de alto en el cuadro.
function ponerCam(cam, T, d, yaw = 0, pitch = 0.08) {
  cam.position.set(T.x + Math.sin(yaw) * Math.cos(pitch) * d, T.y + Math.sin(pitch) * d, T.z + Math.cos(yaw) * Math.cos(pitch) * d);
  cam.lookAt(T.x, T.y, T.z);
}
// Cámara por llaves: [[t, [Tx, Ty, Tz, d, yaw, pitch], curva?], ...]
function camKeys(cam, t, ks, extra = [0, 0, 0]) {
  const v = kv(t, ks);
  ponerCam(cam, V(v[0] + extra[0], v[1] + extra[1], v[2] + extra[2]), v[3], v[4], v[5]);
}
// Temblor de cámara determinista (golpe en t0).
const temblor = (t, t0, amp = 0.03, dur = 0.35) => (t < t0 || t > t0 + dur ? 0 : amp * Math.sin((t - t0) * 70) * (1 - (t - t0) / dur));

// =====================================================================
// 7 · contacto (20.82 a 25.45)
// =====================================================================
export async function contacto(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#7ec3f2", bottom: "#ffe3c6", fog: "#ffdcc0", fogNear: 14, fogFar: 42,
    keyColor: "#ffe2c0", key: 2.6, keyPos: [3.0, 8, 8], rimColor: "#ffd2b0", rim: 0.9, rimPos: [-4, 5, -6],
    hemiTop: "#fff0e0", hemiBottom: "#a07a5a", hemi: 0.8, shadowSize: 5, fov: 34,
  });
  sol.target.position.set(0.3, 1.2, 0);
  fondoCalle(scene);
  const PISO = 0.1;
  const m = conductora(); m.position.set(0, PISO, 0); scene.add(m);
  m.add(blob(0.5, 0.4));
  // El teléfono es hijo de la mano del lado -x (su derecha): no flota ni desaparece.
  // Ronda 3 (auditor: de frente se veía la pantalla y el teléfono quedaba al
  // costado del puño): más chico, corrido hacia los dedos (que lo rodean por el
  // canto) y con la pantalla contra la oreja, un poco hacia atrás: desde la
  // cámara se ve el dorso negro del teléfono, no la pantalla.
  // Ronda 4 (auditor caras v4, 21.0 a 25.4: el teléfono iba pegado al frente
  // del puño): mano de agarre (palma delgada) y el teléfono corrido hacia los
  // dedos, que se apoyan en su dorso y doblan la punta sobre el canto de
  // adelante; el pulgar corre por el canto de atrás. Desde la cámara se ven los
  // dedos encima del teléfono.
  const tel = celu({ w: 0.16, h: 0.32 });
  const hand = m.userData.arms, manoT = hand[-1].hand;
  manoDeAgarre(m, -1);
  const DYT = -0.075, AIRE_T = 0.003;
  const LT = enPalma(-1, tel.userData.d, { dy: DYT, cara: CARA_AGARRE, aire: AIRE_T });
  manoT.add(tel); ponerMatriz(tel, LT);
  tel.userData.dibujar("llamada", (c, W, H) => {
    c.fillStyle = "#1f2128"; c.fillRect(0, 0, W, H);
    c.fillStyle = NAR; c.beginPath(); c.arc(W / 2, H * 0.3, W * 0.2, 0, 2 * PI); c.fill();
    c.fillStyle = "#fff"; c.font = "700 44px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", W / 2, H * 0.3 + 3);
    c.fillStyle = "#e8493f"; c.beginPath(); c.arc(W / 2, H * 0.8, W * 0.11, 0, 2 * PI); c.fill();
  });
  // Teléfono junto a la oreja -x, pantalla hacia la cabeza, arriba atrás y abajo
  // hacia la boca (inclinado): los dedos quedan hacia arriba, sobre el canto de
  // arriba del teléfono, y la mano tapa la oreja (lejos de los ojos).
  const telEnCabeza = (a, y0, z0, b = 0.35) => {
    const y = V(0, Math.cos(a), -Math.sin(a)), z = V(Math.cos(b), -Math.sin(b) * Math.sin(a), -Math.sin(b) * Math.cos(a)), x = new THREE.Vector3().crossVectors(y, z);
    const M = new THREE.Matrix4().makeBasis(x, y, z); M.setPosition(V(-0.535, y0, z0)); return M;
  };
  const MTC = telEnCabeza(0.9, -0.085, 0.06);
  const oreja = (p) => { const P = { ...p }; m.pose(P); m.updateMatrixWorld(true); return sostener(m, -1, m.userData.head.matrixWorld.clone().multiply(MTC), LT, P); };
  const KA = oreja({});
  // Después del giro la cabeza se inclina hacia el teléfono: el brazo la acompaña.
  // Ronda 5 (auditor caras v5, 24.37 a 25.37: de frente el teléfono quedaba de
  // canto, una barra negra fina junto a la mano, y entre él y la cabeza se veían
  // la oreja y el arete: parecía flotar). De frente el teléfono va apoyado en la
  // oreja y girado unos 35° más: el canto de adelante junto a la mejilla y el de
  // atrás afuera, así que se ve su dorso negro, que tapa la oreja y el arete. La
  // cara de la pantalla se pone justo sobre lo que haya debajo (oreja, arete,
  // pelo, cráneo): se mide en los vértices de la cabeza (sin atravesarlos).
  const CAB_G = { cock: 0.08, nod: 0.03 };
  const telEnOreja = () => {
    const nS = V(0.8, -0.12, -0.58).normalize(); // de la pantalla hacia la cabeza
    const yP = V(-0.27, 0.66, -0.7); yP.addScaledVector(nS, -yP.dot(nS)).normalize(); // hacia arriba del teléfono
    const xP = new THREE.Vector3().crossVectors(yP, nS);
    const C0 = V(-0.5, -0.045, 0.01); // centro deseado (sobre la oreja)
    const H = m.userData.head; m.updateMatrixWorld(true);
    const inv = H.matrixWorld.clone().invert(), v = V(), w2 = tel.userData.w / 2 + 0.01, h2 = tel.userData.h / 2 + 0.01;
    let c = Infinity;
    H.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const pa = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(M).sub(C0);
        if (Math.abs(v.dot(xP)) < w2 && Math.abs(v.dot(yP)) < h2) c = Math.min(c, v.dot(nS));
      }
    });
    const ctr = C0.clone().addScaledVector(nS, c - 0.003 - tel.userData.d / 2);
    return new THREE.Matrix4().makeBasis(xP, yP, nS).setPosition(ctr);
  };
  m.pose({ ...CAB_G }); m.updateMatrixWorld(true);
  const MTC2 = telEnOreja();
  const KB = (() => { const P = { ...CAB_G }; m.pose(P); m.updateMatrixWorld(true); return sostener(m, -1, m.userData.head.matrixWorld.clone().multiply(MTC2), LT, P); })();
  // Dedos alrededor del teléfono (la relación mano-teléfono no cambia).
  m.pose(KA.p); manoT.quaternion.copy(KA.wq); m.userData.dedos[-1](0.15); pulgarCanto(m, -1, tel.userData.d, DYT, tel.userData.w, AIRE_T); cerrarSobrePlano(m, -1, tel.userData.cuerpo, 1);
  // Mano libre (+x): en la cadera durante la pausa y saludo de frente al final.
  // Muñeca de la mano que saluda: la palma un poco más gruesa y más metida en el antebrazo (no parece separada).
  hand[1].hand.position.y = -0.285; hand[1].hand.children[0].scale.set(0.86, 0.9, 0.92);
  // Muñequera negra con raya naranja (como los puños de la manga) sobre la
  // unión de la palma y el antebrazo (auditor caras v5, 24.55 a 25.37: en el
  // saludo se veía una costura ondulada en la muñeca, como un guante pegado).
  { const mu = new THREE.Group(); mu.position.y = -0.218; hand[1].el.add(mu);
    mu.add(mesh(G.cyl(0.112, 0.108, 0.078, 28), mat("#1b1c21", { r: 0.7 })));
    mu.add(mesh(G.cyl(0.1145, 0.1145, 0.016, 28), mat(NAR, { r: 0.6 }))); sombras(mu); }
  const KHIP = manoEn(m, 1, V(0.47, PISO + 0.9, 0.04), V(-1, 0.1, 0).normalize(), V(0, -0.55, 0.85).normalize(), { ...KA.p }, { wN: 1.5, wD: 1.0 });
  const KW = manoEn(m, 1, V(0.64, PISO + 1.78, 0.24), V(0, 0, 1), V(0.1, 1, 0.05).normalize(), { ...KB.p });
  // Ronda 4 (auditor caras v4): al voltearse la mano libre salía del costado
  // del torso sin brazo (24.25), subía al saludo en 2 cuadros (24.5) y el
  // antebrazo quedaba de frente a la cámara, como una cápsula (24.4). Ahora:
  // de la cadera baja a colgar al costado mientras gira (de perfil queda detrás
  // del cuerpo, entero), y de frente sube por el costado, en el plano del
  // cuerpo (codo afuera, antebrazo parado, palma a la cámara) en 10 cuadros.
  const CUELGA = { p: { shRx: 0.2, shRy: 0, shRz: 0.1, elR: -0.12 }, wq: new THREE.Quaternion() };
  // Codo en el plano del cuerpo (z del mundo cerca de 0, con el cuerpo de frente).
  const frontal = { reg: () => 60 * hand[1].el.getWorldPosition(V()).z ** 2, inicios: [[KW.p.shRx, KW.p.shRy, KW.p.shRz, KW.p.elR], [-0.4, -0.3, 0.6, -0.6]] };
  const KLOW = manoEn(m, 1, V(0.68, PISO + 1.0, 0.05), V(0.2, 0, 1).normalize(), V(0.5, -1, 0).normalize(), { ...KB.p }, { wN: 0.6, wD: 0.6, ik: frontal });
  const KMID = manoEn(m, 1, V(0.8, PISO + 1.4, 0.07), V(-0.1, 0, 1).normalize(), V(0.45, 1, 0).normalize(), { ...KB.p }, { wN: 0.8, wD: 0.8, ik: frontal });
  m.userData.dedos[1](0.08); const DW = leerDedos(m, 1);
  m.userData.dedos[1](0.3); const DH = leerDedos(m, 1);
  const HABLA = { shRx: -0.35, shRy: 0.2, shRz: 0.85, elR: -1.5 };
  if (globalThis.__dbgC3) console.log("DBG contacto err", KA.err.toFixed(3), KB.err.toFixed(3), KHIP.err.toFixed(3), KW.err.toFixed(3), KMID.err.toFixed(3), KLOW.err.toFixed(3), JSON.stringify(brazo(KLOW.p, "R")), JSON.stringify(brazo(KMID.p, "R")), JSON.stringify(brazo(KW.p, "R")));
  // De 24.28 a 24.64 (11 cuadros) el tiempo se curva una sola vez (seno): la
  // mano sube a velocidad pareja por las tres llaves, sin tirones.
  const KR = [[23.92, KHIP], [24.2, CUELGA], [24.28, CUELGA], [24.4, KLOW, E.lin], [24.52, KMID, E.lin], [24.64, KW, E.lin]];
  const tSube = (t) => (t <= 24.28 ? t : 24.28 + 0.36 * E.inOutSine(clamp((t - 24.28) / 0.36)));
  const qR = new THREE.Quaternion();
  // Mensajes de chat que salen de su teléfono (la colita apunta a él), uno
  // a la vez: crecen desde el teléfono en 7 cuadros y vuelven a él en 6.
  const B = [
    globoChat("¿Ya vienes?", { W: 0.86, H: 0.36, fill: 0.9, alto: 0.66 }),
    globoChat("¡Ya voy!", { mio: true, W: 0.74, H: 0.36, fill: 0.9, alto: 0.66 }),
    globoChat("¡Genial!", { W: 0.76, H: 0.36, fill: 0.9, alto: 0.66 }),
  ];
  for (const g of B) scene.add(g);
  const VIDA = [[21.0, 21.7, 21.9], [21.9, 22.36, 22.56], [22.56, 23.1, 23.3]]; // aparece, empieza a volver, ya no está
  // Destello del guiño junto al ojo que guiña (antes quedaba pegado a la visera).
  const brillo = chispa(0.055); m.userData.head.add(brillo); brillo.position.set(0.33, 0.115, 0.3);
  const boca = bocaPegada(m);
  const _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), qWave = new THREE.Quaternion();
  // Giro (ronda 3; auditor: daba 180° en 5 cuadros con los pies fijos): dura
  // 0.66 s, empieza en la pausa (23.92) y la cara queda de frente en 24.5,
  // antes del guiño (24.62). El torso va adelante (twist) y la cadera lo sigue
  // con tres pasitos; el pie que está en el piso no gira con el cuerpo.
  const T = { gira: [23.92, 24.58], ella: 24.6 };
  const suave = (k) => k * k * k * (k * (6 * k - 15) + 10);
  const PASOS = [[-1, 24.0, 24.2], [1, 24.16, 24.38], [-1, 24.34, 24.54]];
  // De espaldas pero de tres cuartos (se ve el teléfono en la mano); gira con
  // el lado del teléfono hacia la cámara: la mano libre pasa por detrás.
  const TB = PI - 0.42;
  const update = (t) => {
    const vida = 1 - seg(t, 23.8, 23.98);
    const giroL = (x) => TB * (1 - seg(x, 24.0, T.gira[1], suave)); // cadera y pies
    const giroU = TB * (1 - seg(t, T.gira[0], 24.5, suave)); // torso, brazos y cabeza
    const turn = giroL(t) + 0.05 * Math.sin(t * 1.3) * vida;
    const kB = seg(t, 24.3, 24.64);
    const pT = mezcla(KA.p, KB.p, kB);
    // Mano libre: gestos al hablar → a la cadera en «él» → saludo al final.
    const habla = { ...HABLA, shRx: HABLA.shRx + 0.25 * Math.sin(t * 4.1) + 0.1 * Math.sin(t * 7.3 + 1), shRz: HABLA.shRz + 0.16 * Math.sin(t * 3.2 + 0.5), elR: HABLA.elR + 0.35 * Math.sin(t * 5.1 + 0.4) };
    const kH = seg(t, 22.85, 23.2), kW = seg(t, 24.28, 24.64);
    const pR = t < KR[0][0] ? mezcla(brazo(habla, "R"), brazo(KHIP.p, "R"), kH) : brazo(llaves(tSube(t), KR, qR), "R");
    // Peso de una pierna a la otra y la cadera que se mueve al hablar.
    const w = 0.045 * Math.sin((t * 2 * PI) / 2.6);
    const p = { ...pT, ...pR, turn, lean: w * 0.5 * vida, side: -w * 0.9 * vida, twist: giroU - giroL(t) + 0.05 * Math.sin(t * 2.1) * vida };
    // Pasitos: cada pie se levanta (cadera y rodilla) mientras el cuerpo gira.
    // Ronda 5 (auditor caras v5, 24.23 a 24.30: de perfil los zapatos rotaban en
    // el sitio y uno se montaba sobre el otro): mientras gira abre un paso
    // (un pie adelante y el otro atrás, 11 cm cada uno) y las piernas se separan
    // a los lados; los pasitos levantan menos el pie; de perfil los pies quedan uno delante del otro, no encima.
    // El paso es más ancho justo de perfil (24.25) y de tres cuartos los pies se separan a los lados.
    const abre = pulso(t, 24.15, 24.47), ancho = pulso(t, 23.98, 24.6);
    p.hipL = (p.hipL ?? 0) + 0.17 * abre; p.hipR = (p.hipR ?? 0) - 0.2 * abre;
    p.hipzL = (p.hipzL ?? 0) + 0.11 * ancho; p.hipzR = (p.hipzR ?? 0) + 0.11 * ancho;
    const pieYaw = { [-1]: TB, [1]: TB };
    for (const [s, a, b] of PASOS) {
      const n = s < 0 ? "L" : "R", k = pulso(t, a, b);
      p["hip" + n] = (p["hip" + n] ?? 0) - 0.12 * k; p["kn" + n] = (p["kn" + n] ?? 0) + 0.32 * k;
      if (t > a) pieYaw[s] = lerp(pieYaw[s], giroL(b), suave(clamp((t - a) / (b - a))));
    }
    // Cabeza: asiente al hablar; en la pausa escucha («ajá»: dos cabeceos) y se inclina.
    p.nod = (p.nod ?? 0) + (0.04 * Math.sin(t * 5.2) * (1 - kH) + 0.06 * pulso(t, 23.35, 23.6) + 0.06 * pulso(t, 23.7, 23.95)) * vida - 0.05 * pulso(t, 24.05, 24.45);
    p.cock = (p.cock ?? 0) + 0.06 * seg(t, 23.1, 23.4) * vida;
    p.blink = t > 24.45 && t < 25.2 ? 0 : blinkAt(t, 4);
    p.smile = 1 + 0.3 * seg(t, 24.45, 24.75, E.out);
    p.smileW = 1 + 0.12 * seg(t, 24.45, 24.75, E.out);
    // Cejas 6 mm más abajo (lejos del borde de la visera, ronda 4).
    p.brow = -0.006 + 0.012 * seg(t, 24.5, 24.7);
    m.pose(p); boca();
    respira(m, t);
    apoyar(m, PISO);
    // El pie apoyado no gira con el cuerpo (hasta 0.35 rad); al final se acomoda.
    for (const s of [-1, 1]) m.userData.legs[s].hip.rotation.y = clamp(pieYaw[s] - turn, -0.22, 0.22) * (1 - seg(t, 24.54, 24.74));
    manoT.quaternion.copy(_q.copy(KA.wq).slerp(KB.wq, kB));
    // Mano libre: muñeca y dedos (abiertos al hablar, en la cadera, abiertos al saludar).
    const mR = hand[1].hand;
    qWave.setFromAxisAngle(V(1, 0, 0), 0.22 * Math.sin((t - 24.75) * 13) * seg(t, 24.75, 24.95) * (1 - seg(t, 25.25, 25.45)));
    if (t < KR[0][0]) mR.quaternion.copy(_qw.identity().slerp(KHIP.wq, kH)); else mR.quaternion.copy(qR);
    mR.quaternion.multiply(qWave);
    if (t >= KR[0][0]) ponDedos(m, 1, DH, DW, kW); else ponDedos(m, 1, DW, DH, kH);
    // Guiño en «ella» con el ojo del lado libre (+x): se cierra y se abre en 6 cuadros.
    const kGu = seg(t, 24.62, 24.82) * (1 - seg(t, 25.0, 25.2));
    guinar(m, 1, kGu);
    for (const e of m.userData.eyes) if (e.s === -1) e.eye.scale.y *= 1 - 0.12 * seg(t, 24.6, 24.82);
    // Brillo del guiño, junto al ojo: crece en 7 cuadros y se apaga en 6.
    const kb = clamp((t - 24.7) / 0.55);
    brillo.visible = kb > 0 && kb < 1;
    brillo.scale.setScalar(crece(kb * 2.4) * (1 - kb * 0.4));
    brillo.rotation.z = kb * 1.6; brillo.material.opacity = 1 - seg(t, 25.05, 25.25);
    // Mensajes: la punta de la colita sigue al teléfono (sale de él y vuelve a él).
    m.updateMatrixWorld(true);
    const telW = tel.getWorldPosition(V());
    B.forEach((g, i) => {
      const [a, b, c] = VIDA[i];
      g.visible = t > a && t < c;
      if (!g.visible) return;
      const kIn = clamp((t - a) / 0.24), kOut = seg(t, b, c, E.in);
      g.position.copy(telW).add(V(0.07, 0.05, 0.1));
      g.scale.setScalar(Math.max(0.001, crece(kIn, 1.2) * (1 - kOut)));
      g.rotation.set(0, 0, 0.03 * Math.sin(t * 2.3 + i));
    });
    // Cámara: de espaldas, a la izquierda del cuadro (lugar para los globos);
    // en la pausa se acerca y la centra para el giro; al final, casi quieta.
    // Ronda 5: se acerca más y antes (los zapatos salen por abajo del cuadro
    // en 23.85, antes de que empiece el giro): la vuelta se cuenta con el
    // torso, la cara y las rodillas, y la cara queda más grande para el guiño.
    camKeys(camera, t, [
      [20.6, [0.62, PISO + 1.62, 0, 8.3, 0.04, 0.09]],
      [22.95, [0.58, PISO + 1.64, 0, 7.95, 0.03, 0.09]],
      [23.1, [0.58, PISO + 1.64, 0, 7.95, 0.03, 0.09]],
      [24.15, [0.06, PISO + 1.9, 0, 5.5, 0.0, 0.07], E.inOut],
      [25.6, [0.05, PISO + 1.92, 0, 5.35, -0.03, 0.07]],
    ]);
  };
  update(20.9);
  if (globalThis.__dbgC3) globalThis.__dbgC3.contacto = { THREE, scene, camera, m, tel, KA, KB, KW, B };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// =====================================================================
// 8 · oferta (25.45 a 28.2)
// =====================================================================
export async function oferta(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#ffd9c7", bottom: "#fff1e4", fog: "#ffe6d6", fogNear: 12, fogFar: 36,
    keyColor: "#ffe6c8", key: 2.5, keyPos: [2.5, 7, 7], rimColor: "#c8e6ff", rim: 0.8, rimPos: [-4, 5, -4],
    hemiTop: "#fff1e2", hemiBottom: "#a87c5c", hemi: 0.8, shadowSize: 5, fov: 34,
  });
  sol.target.position.set(0.3, 1.0, -0.3);
  fondoPasteleria(scene);
  const cl = clienta(); scene.add(cl); cl.add(blob(0.45, 0.35)); mangaHombro(cl);
  // Ronda 4 (auditor caras v4, 25.6 a 28.2: el teléfono seguía apoyado sobre el
  // puño y la otra mano no lo tocaba). Mano de agarre (palma delgada): el
  // teléfono acostado en la palma, con la pantalla hacia arriba (un poco hacia la
  // cámara); los dedos lo rodean por el canto de adentro y doblan la punta sobre
  // la pantalla, y el pulgar corre por el canto de afuera. El índice de la otra
  // mano queda sobre la pantalla toda la escena (escribe, se apoya y toca «enviar»).
  const tel = celu({ w: 0.18, h: 0.4 });
  manoDeAgarre(cl, 1);
  const DYT = -0.08, AIRE_T = 0.003;
  const LT = enPalma(1, tel.userData.d, { dy: DYT, cara: CARA_AGARRE, aire: AIRE_T });
  cl.userData.arms[1].hand.add(tel); ponerMatriz(tel, LT);
  // Teléfono en la mano derecha del cuadro (+x), a la altura del pecho, con
  // la pantalla hacia su cara (ella la lee al derecho: la punta de arriba del
  // teléfono va hacia adelante). Ronda 5 (auditor v5, 26.3 a 27.7: la pantalla
  // miraba a la cámara con el texto al revés y ella tecleaba en algo que no
  // veía): desde la cámara se ve el dorso del teléfono y el dedo que teclea.
  const nT = V(-0.08, 0.72, -0.69).normalize(), yT0 = V(0.12, 0.5, 0.85), yT = yT0.addScaledVector(nT, -yT0.dot(nT)).normalize(), xT = new THREE.Vector3().crossVectors(yT, nT);
  const MT = new THREE.Matrix4().makeBasis(xT, yT, nT); MT.setPosition(V(0.06, 1.22, 0.42));
  const CU = { nod: 0.26, look: 0.04, shLz: 0.1 };
  // Codos abajo, cerca del cuerpo (los antebrazos suben al teléfono; no se cruzan en bloque).
  const CODO = { reg: (v) => 0.6 * Math.max(0, v[2] - 0.15) ** 2 };
  const KH = sostener(cl, 1, MT, LT, CU, { ik: CODO });
  cl.userData.dedos[1](0.15); pulgarCanto(cl, 1, tel.userData.d, DYT, tel.userData.w, AIRE_T); cerrarSobrePlano(cl, 1, tel.userData.cuerpo, 1);
  // Puntos de la pantalla que toca el índice izquierdo: dos teclas, el lugar
  // donde apoya el dedo mientras mira el globo y «enviar».
  cl.userData.dedos[-1](0.6); const DREL = leerDedos(cl, -1);
  dedoIndice(cl, -1); const DIND = leerDedos(cl, -1);
  const enPant = (u, v, h) => { const p = V(u, v, tel.userData.d / 2 + h); return p.applyMatrix4(MT); };
  const dirT = V(0.35, -0.9, 0.3).normalize(); // de arriba, desde su lado: hacia abajo, a la derecha y adelante
  const PTS = [[0.025, -0.08], [0.01, -0.115], [0.03, -0.045], [0.045, -0.15]]; // tecla, tecla, apoyo, «enviar»
  const KUP = [], KDN = [];
  const OT = { palma: V(0.2, -1, -0.1), ik: { reg: (v) => 0.2 * Math.max(0, v[2] - 0.5) ** 2 } };
  for (const [u, v] of PTS) { KUP.push(tocar(cl, -1, enPant(u, v, 0.04), dirT, KH.p, OT)); KDN.push(tocar(cl, -1, enPant(u, v, 0.009), dirT, KH.p, OT)); }
  const REPOSO = KDN[2];
  const qH = KH.wq, qL = new THREE.Quaternion();
  // Pantalla: chat con «Conductores» y lo que escribe.
  const pintar = (n, enviado) => (c, W, H) => {
    c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, W, H);
    cabeceraChat(c, W, "Conductores", { alto: 70 });
    const txt = "$2 / milla".slice(0, n);
    if (enviado) { c.fillStyle = NAR; roundRect(c, W * 0.3, H * 0.45, W * 0.62, 56, 26); c.fill(); c.fillStyle = TINTA; c.font = "700 34px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$2 / milla", W * 0.61, H * 0.45 + 30); }
    c.fillStyle = "#ffffff"; roundRect(c, 12, H - 86, W - 96, 64, 30); c.fill(); c.strokeStyle = "#d6d0c6"; c.lineWidth = 3; c.stroke();
    c.fillStyle = TINTA; c.font = "700 34px Poppins"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(enviado ? "" : txt, 30, H - 52);
    c.fillStyle = NAR; c.beginPath(); c.arc(W - 46, H - 54, 30, 0, 2 * PI); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(W - 58, H - 68); c.lineTo(W - 30, H - 54); c.lineTo(W - 58, H - 40); c.closePath(); c.fill();
  };
  // Globo «$2 / milla».
  const gb = globo("$2 / milla", { mio: true, W: 0.54, H: 0.26 }); scene.add(gb);
  const est = estela("#ffffff"); scene.add(est);
  const HOV = V(0.84, 2.1, 0.8), FUERA = V(1.55, 4.1, 1.1);
  const T = { dos: 26.77, envia: 27.45 };
  const update = (t) => {
    // Escribe con dos toques, apoya el dedo en la pantalla mientras mira el
    // globo y toca «enviar» en «milla» (cada movimiento dura 6 cuadros o más).
    const pL = llaves(t, [
      [25.4, KUP[0]], [25.6, KDN[0]], [25.8, KUP[1]], [26.0, KDN[1]], [26.2, KUP[1]], [26.45, REPOSO],
      [27.05, REPOSO], [27.25, KUP[3]], [T.envia, KDN[3], E.in], [27.65, KUP[3], E.out], [27.95, REPOSO],
    ], qL);
    const n = Math.min(10, Math.floor(clamp((t - 25.6) / 0.75) * 10.99));
    tel.userData.dibujar(n + "|" + (t > T.envia), pintar(n, t > T.envia));
    const mira = kv(t, [[25.4, 0], [26.6, 0], [26.85, 1], [27.05, 1], [27.25, 0], [27.5, 0], [27.72, 1.4], [27.95, 1.4], [28.15, 0.6]]);
    const p = { ...KH.p, ...brazo(pL, "L") };
    // Mira el teléfono; luego el globo (arriba a la derecha) y al final la cámara.
    p.nod = lerp(KH.p.nod, -0.08, clamp(mira)) + 0.03 * Math.sin(t * 2.1) - 0.08 * clamp(mira - 1);
    p.look = lerp(0.04, 0.32, clamp(mira)) + 0.2 * clamp(mira - 1) - 0.3 * seg(t, 27.92, 28.2);
    p.cock = 0.04 * Math.sin(t * 1.7) + 0.05 * seg(t, 26.8, 27.0);
    p.blink = blinkAt(t, 2);
    p.smile = 1 + 0.25 * seg(t, 26.75, 27.0) + 0.1 * seg(t, 27.6, 27.9);
    p.brow = 0.03 * seg(t, 26.75, 26.95) - 0.015 * seg(t, 27.2, 27.4) + 0.02 * seg(t, 27.6, 27.8);
    const w = peso(t, 0.5); p.lean = w * 0.4; p.side = -w * 0.6;
    cl.pose(p); respira(cl, t, 0.6); apoyar(cl, 0);
    cl.userData.arms[1].hand.quaternion.copy(qH);
    cl.userData.arms[-1].hand.quaternion.copy(qL);
    ponDedos(cl, -1, DIND, DREL, 0);
    // Globo: sale del teléfono en «dos», flota y vuela fuera en «milla».
    const telP = tel.getWorldPosition(V()).add(V(0, 0.08, 0));
    const a = seg(t, T.dos - 0.04, T.dos + 0.22, E.out), b = seg(t, T.envia + 0.03, T.envia + 0.5, E.in);
    gb.visible = t > T.dos - 0.04 && b < 1;
    const hov = HOV.clone().add(V(0, 0.02 * Math.sin(t * 3.1), 0));
    // Sale hacia la derecha y después sube (no pasa por delante de la cara).
    const sube = new THREE.QuadraticBezierCurve3(telP, V(hov.x + 0.05, telP.y + 0.12, lerp(telP.z, hov.z, 0.6)), hov);
    gb.position.copy(sube.getPoint(a)).lerp(FUERA, b);
    gb.scale.setScalar(crece(a, 1.4) * (1 - 0.25 * b) * (1 + 0.06 * pulso(t, T.envia - 0.1, T.envia + 0.1)));
    gb.rotation.set(0, -0.1, 0.04 * Math.sin(t * 2.4) + 0.12 * b);
    est.poner(gb.position.clone().add(V(0.0, -0.13, 0)), FUERA.clone().sub(HOV), 0.4, fuerzaEstela(b), 0.18);
    camKeys(camera, t, [[25.35, [0.42, 1.66, 0, 6.15, 0.05, 0.06]], [28.3, [0.38, 1.68, 0, 5.85, -0.03, 0.06]]]);
  };
  update(25.5);
  if (globalThis.__dbgC3) console.log("DBG oferta err", KH.err.toFixed(3), KUP.map((k) => k.err.toFixed(3)).join(" "), KDN.map((k) => k.err.toFixed(3)).join(" "));
  if (globalThis.__dbgC3) globalThis.__dbgC3.oferta = { THREE, scene, camera, cl, tel, gb, KH, KUP, KDN };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// =====================================================================
// 9 · contra (28.2 a 33.7)
// =====================================================================
// Caja enorme y pesada (para el chiste), base en y = 0.
function cajaEnorme() {
  const w = 1.35, h = 1.7, d = 1.2;
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  const carton = mat("#c99560", { r: 0.85 }), cinta = mat("#e2bd84", { r: 0.5 });
  cuerpo.add(at(mesh(G.box(w, h, d, 0.05), carton), 0, h / 2, 0));
  cuerpo.add(at(mesh(caja0(0.24, 0.012, d + 0.012), cinta), 0, h + 0.004, 0));
  for (const s of [-1, 1]) cuerpo.add(at(mesh(caja0(0.24, 0.3, 0.012), cinta), 0, h - 0.15, s * (d / 2 + 0.005)));
  cuerpo.add(at(mesh(caja0(0.012, 0.004, d - 0.04), mat("#8a6236", { r: 0.9 })), 0, h + 0.012, 0));
  const tex = canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = "#fbfaf6"; roundRect(c, 10, 10, W - 20, H - 20, 30); c.fill();
    c.strokeStyle = "#d8283f"; c.lineWidth = 18; roundRect(c, 26, 26, W - 52, H - 52, 22); c.stroke();
    // Mancuerna (barra y dos discos por lado) y la palabra (ronda 4: sin «lb»
    // suelto, que sin número se veía raro).
    const yM = H * 0.36;
    c.fillStyle = "#1b1c21";
    roundRect(c, 96, yM - 13, W - 192, 26, 10); c.fill();
    for (const s of [-1, 1]) {
      roundRect(c, W / 2 + s * 118 - 24, yM - 74, 48, 148, 14); c.fill();
      roundRect(c, W / 2 + s * 166 - 20, yM - 54, 40, 108, 12); c.fill();
      roundRect(c, W / 2 + s * 200 - 12, yM - 20, 24, 40, 8); c.fill();
    }
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#d8283f"; ajustar(c, "PESADO", 124, W - 80); c.fillText("PESADO", W / 2, H * 0.72);
  });
  const et = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), matT(tex, { r: 0.7, transparent: true })); et.position.set(-0.2, h * 0.7, d / 2 + 0.014); et.castShadow = false; cuerpo.add(et);
  // Flechas «este lado arriba» en el costado.
  const fl = canvasTex(256, 256, (c, W, H) => { c.fillStyle = "#1b1c21"; for (const x of [70, 186]) { c.fillRect(x - 14, 90, 28, 120); c.beginPath(); c.moveTo(x - 46, 100); c.lineTo(x, 36); c.lineTo(x + 46, 100); c.closePath(); c.fill(); } });
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), matT(fl, { transparent: true })); f2.position.set(-w / 2 - 0.004, h * 0.72, 0.1); f2.rotation.y = -PI / 2; f2.castShadow = false; cuerpo.add(f2);
  g.userData = { cuerpo, w, h, d };
  return sombras(g);
}
export async function contra(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6cbff0", bottom: "#ffe6c8", fog: "#ffe2c4", fogNear: 16, fogFar: 60,
    keyColor: "#ffe2c0", key: 2.7, keyPos: [4, 9, 7], rimColor: "#ffd9b0", rim: 0.9, rimPos: [-5, 5, -6],
    hemiTop: "#fff0e0", hemiBottom: "#a07a5a", hemi: 0.8, shadowSize: 6, fov: 34,
  });
  sol.target.position.set(0.4, 0.8, -0.3);
  fondoPlaya(scene);
  // Moto estacionada (detenida, sobre su pata) con el casco en el asiento.
  const mt = moto(); mt.position.set(-1.55, 0, -1.05); mt.rotation.set(0, PI / 2 + 0.3, 0.05); scene.add(mt); mt.add(blob(1.1, 0.3));
  { const c = casco({ abierto: 0.5 }); mt.add(c); c.position.copy(mt.userData.asiento).add(V(0, 0.52, 0.05)); c.rotation.set(-0.1, -1.2, 0); c.scale.setScalar(0.8); }
  const cj = cajaEnorme(); cj.position.set(1.18, 0, -0.4); cj.rotation.y = -0.28; scene.add(cj); cj.add(blob(1.05, 0.35));
  // Polvo del golpe: nace en el piso, junto a la base de la caja, y sale rasante.
  const polvo = polvoPiso(24, "#e3c9ad", cj.userData.w, cj.userData.d); cj.add(polvo);
  const co = conductor({ casco: false }); co.rotation.y = -0.12; scene.add(co); co.add(blob(0.45, 0.4));
  // Peinado sin cuernos: fuera los mechones rebeldes largos (salían del contorno
  // como púas) y los del borde de la frente (tapaban la ceja al levantarla).
  {
    const H0 = co.userData.head, mg = mechonGeo();
    for (const o of [...H0.children]) if (o.isMesh && o.geometry === mg) {
      const rebelde = Math.abs(o.scale.x - 0.058) < 1e-6 && Math.abs(o.scale.y - 0.04) < 1e-6;
      const frente = o.position.z > 0.2 && o.position.y < 0.34;
      if (rebelde || frente) H0.remove(o);
    }
    // Boca: un poco más adelante (al angostarla, el centro ya no se hunde en la cara).
    co.userData.mouth.position.z += 0.006;
    // Cejas un poco arqueadas hacia afuera (rectas e inclinadas al centro se leían enojadas).
    for (const e of co.userData.eyes) e.brow.rotation.z = PI / 2 - 0.05 * e.s;
  }
  // Sombra de contacto bajo cada pie (sigue al pie y se aclara si sube).
  const sombraPie = [-1, 1].map(() => { const b = blob(0.2, 0.5); b.scale.set(1, 1, 1.35); scene.add(b); return b; });
  // Ronda 3: más angosto y corrido hacia los dedos, que rodean el canto; el pulgar en la pantalla.
  const tel = celu({ w: 0.18, h: 0.4 });
  const LT = enPalma(1, tel.userData.d, { dy: -0.05 });
  co.userData.arms[1].hand.add(tel); ponerMatriz(tel, LT);
  // Teléfono en la mano derecha del cuadro (+x), con la pantalla hacia él.
  const base = { shLz: 0.1, nod: 0.22 };
  co.pose(base); co.updateMatrixWorld(true);
  const enCuerpo = (x, y, z) => co.localToWorld(V(x, y, z));
  const dirC = (x, y, z) => V(x, y, z).transformDirection(co.matrixWorld);
  // A la altura del pecho, inclinado hacia su cara: la palma lo sostiene por
  // detrás y los dedos rodean el canto (agarrado, no apoyado en los nudillos).
  const nT = dirC(-0.1, 0.88, -0.46).normalize(), yT = dirC(0.05, 0.46, 0.88); yT.addScaledVector(nT, -yT.dot(nT)).normalize();
  const MT = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(yT, nT), yT, nT); MT.setPosition(enCuerpo(0.04, 1.3, 0.42));
  const CODO = { reg: (v) => 0.6 * Math.max(0, v[2] - 0.15) ** 2 };
  const KH = sostener(co, 1, MT, LT, base, { ik: CODO });
  co.userData.dedos[1](0.4); pulgarPantalla(co, 1, tel.userData.d, -0.05, 0.18); cerrarSobrePlano(co, 1, tel.userData.cuerpo, 1);
  const DH = leerDedos(co, 1);
  // Mano en la barbilla (pensando): nudillos bajo el mentón.
  co.pose({ ...KH.p, nod: -0.1, look: -0.12 }); co.updateMatrixWorld(true);
  const H = co.userData.head;
  // Puño frente al mentón: la palma mira a la cara y los nudillos quedan bajo la boca.
  const barb = H.localToWorld(V(-0.04, -0.46, 0.42));
  co.userData.dedos[-1](0.85);
  const hq = H.getWorldQuaternion(new THREE.Quaternion());
  const KM = manoEn(co, -1, barb, V(0.15, 0.35, -1).normalize().applyQuaternion(hq), V(0.35, 1, 0.15).normalize().applyQuaternion(hq), { ...KH.p, nod: -0.1, look: -0.12 });
  const DM = leerDedos(co, -1);
  // Toques en la pantalla con el índice izquierdo.
  dedoIndice(co, -1); const DI = leerDedos(co, -1);
  const enPant = (u, v, h) => V(u, v, tel.userData.d / 2 + h).applyMatrix4(MT);
  const dirT = nT.clone().multiplyScalar(-1).add(dirC(0.3, 0, 0)).normalize();
  const PTS = [[0.03, -0.07], [-0.005, -0.11], [0.06, -0.15]];
  const KUP = [], KDN = [];
  for (const [u, v] of PTS) { KUP.push(tocar(co, -1, enPant(u, v, 0.055), dirT, KH.p, { ik: CODO })); KDN.push(tocar(co, -1, enPant(u, v, 0.01), dirT, KH.p, { ik: CODO })); }
  // Pulgar arriba rápido en «la aceptan» (puño junto al pecho, pulgar al cielo).
  pulgarArriba(co, -1); const DT = leerDedos(co, -1);
  const KTU = manoEn(co, -1, enCuerpo(-0.44, 1.42, 0.36), dirC(1, 0, 0.25).normalize(), dirC(0.1, 0, 1).normalize(), { ...KH.p });
  co.userData.dedos[-1](0.3); const DR = leerDedos(co, -1);
  if (globalThis.__dbgC3) console.log("DBG contra err", KH.err.toFixed(3), KTU.err.toFixed(3), KUP.map((k) => k.err.toFixed(3)).join(" "), KDN.map((k) => k.err.toFixed(3)).join(" "));
  const LIBRE = { shLx: 0.05, shLz: 0.12, elL: -0.25 };
  const qLc = new THREE.Quaternion();
  // Pantalla: chat con la clienta.
  const pintar = (k2, k4) => (c, W, H) => {
    c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, W, H);
    cabeceraChat(c, W, "Clienta", { alto: 70, color: "#3fae9f" });
    if (k2 > 0) { c.globalAlpha = k2; c.fillStyle = "#ffffff"; roundRect(c, 14, 100, W * 0.62, 56, 26); c.fill(); c.strokeStyle = "#d6d0c6"; c.lineWidth = 3; c.stroke(); c.fillStyle = TINTA; c.font = "700 32px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$2 / milla", 14 + W * 0.31, 129); c.globalAlpha = 1; }
    if (k4 > 0) { c.globalAlpha = k4; c.fillStyle = NAR; roundRect(c, W * 0.34, 176, W * 0.6, 56, 26); c.fill(); c.fillStyle = TINTA; c.font = "700 32px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$4 / milla", W * 0.64, 205); c.globalAlpha = 1; }
  };
  const g2 = globo("$2 / milla", { W: 0.56, H: 0.27 }); scene.add(g2);
  const g4 = globo("$4 / milla", { mio: true, W: 0.6, H: 0.29 }); scene.add(g4);
  const est = estela("#ffffff"); scene.add(est);
  const preg = pregunta(); scene.add(preg);
  const sudor = gota(); H.add(sudor);
  // Ondas del aviso (vibra el teléfono).
  const ondas = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: NAR, transparent: true, depthWrite: false })); scene.add(r); return r; });
  const T = { ping: 28.42, llega: [28.95, 29.35], adentro: [30.02, 30.24], segun: 30.23, mira: 30.72, golpe: 30.98, vuelve: 31.45, sale4: 32.38, picara: 32.78, vuela: [32.98, 33.45] };
  const HOV2 = V(0.9, 1.98, 0.85), HOV4 = V(1.1, 2.1, 0.9), PREG = V(0.92, 2.06, 0.6);
  const qI = new THREE.Quaternion(), _q = new THREE.Quaternion();
  const update = (t) => {
    // Brazo izquierdo: libre → barbilla → libre → toques → libre.
    const pL = llaves(t, [
      // (Ronda 4: cada movimiento dura 6 cuadros o más; dos toques y el de «enviar» en 32.38.)
      [28.2, LIBRE], [30.0, LIBRE], [30.28, KM, E.out], [30.7, KM], [31.0, LIBRE], [31.1, LIBRE], [31.3, KTU, E.out], [31.56, KTU],
      [31.76, KUP[0]], [31.96, KDN[0]], [32.16, KUP[2]], [32.38, KDN[2]], [32.58, KUP[2], E.out], [32.82, LIBRE],
    ], qLc);
    // Dedos de esa mano: sueltos, en la barbilla, pulgar arriba o el índice para tocar.
    const kM = seg(t, 30.0, 30.28) * (1 - seg(t, 30.7, 31.0)), kT = seg(t, 31.1, 31.3) * (1 - seg(t, 31.56, 31.76)), kI = seg(t, 31.56, 31.76) * (1 - seg(t, 32.58, 32.82));
    if (kM > 0) ponDedos(co, -1, DR, DM, kM);
    else if (t < 31.56) ponDedos(co, -1, DR, DT, kT);
    else if (t < 32.58) ponDedos(co, -1, DT, DI, seg(t, 31.56, 31.76));
    else ponDedos(co, -1, DR, DI, kI);
    // Cabeza: lee; mira arriba pensando; mira la caja; vuelve; mira a cámara pícaro.
    const look = kv(t, [[28.2, 0.05], [29.0, 0.05], [29.25, 0.2], [29.85, 0.2], [30.05, 0.05], [30.25, 0.24], [30.62, 0.24], [30.85, 0.62], [31.35, 0.6], [31.6, 0.06], [32.52, 0.06], [32.72, 0.14]]);
    const nod = kv(t, [[28.2, 0.24], [28.4, 0.26], [29.0, 0.2], [29.25, -0.02], [29.85, -0.02], [30.05, 0.2], [30.25, -0.1], [30.62, -0.1], [30.85, 0.02], [31.35, 0.02], [31.6, 0.24], [32.52, 0.24], [32.72, -0.02]]);
    const p = { ...KH.p, ...brazo(pL, "L"), look, nod: nod + 0.02 * Math.sin(t * 2.3) };
    p.cock = 0.08 * seg(t, 30.1, 30.3) * (1 - seg(t, 30.65, 30.85)) - 0.07 * seg(t, 32.65, 32.85);
    p.blink = t > 30.85 && t < 31.4 ? 0 : blinkAt(t, 1);
    // Cara: lee (cejas arriba), piensa, asustado (ojos grandes, boca chica), pícaro.
    const susto = seg(t, 30.88, 31.08) * (1 - seg(t, 31.12, 31.32)), acepta = seg(t, 31.12, 31.32) * (1 - seg(t, 31.55, 31.75));
    const picaro = seg(t, 32.6, 32.82, E.out);
    p.brow = 0.02 * pulso(t, 28.95, 29.7) + 0.045 * susto + 0.02 * picaro;
    p.smile = 1 - 0.45 * susto + 0.35 * picaro + 0.3 * acepta - 0.15 * seg(t, 30.1, 30.3) * (1 - seg(t, 30.65, 30.85));
    // La boca no se angosta de más (angosta, el centro se hundía y quedaban dos picos como colmillos).
    p.smileW = Math.max(0.9, 1 - 0.1 * susto + 0.25 * picaro + 0.15 * acepta - 0.08 * seg(t, 30.1, 30.3) * (1 - seg(t, 30.65, 30.85)));
    const w = peso(t, 1.1); p.lean = w * 0.5 + 0.1 * susto; p.side = -w * 0.7 - 0.06 * susto;
    co.pose(p); respira(co, t, 1.4); apoyar(co, 0);
    // Salto del susto (todo el cuerpo) en el golpe.
    co.userData.body.position.y += 0.06 * pulso(t, T.golpe + 0.02, T.golpe + 0.32);
    co.updateMatrixWorld(true);
    sombraPie.forEach((b, i) => {
      const f = co.userData.legs[i ? 1 : -1].knee.children[1], pw = f.getWorldPosition(V());
      b.position.set(pw.x, 0.006, pw.z + 0.02); b.rotation.y = co.rotation.y;
      const alto = Math.max(0, pw.y - 0.065); b.material.opacity = Math.max(0.24, 0.5 * clamp(1 - alto * 4)); b.scale.setScalar(1 + alto * 2).multiply(V(1, 1, 1.35));
    });
    co.userData.arms[-1].hand.quaternion.copy(qLc);
    // Mano del teléfono: vibra en el aviso.
    const vib = t > T.ping && t < T.ping + 0.4 ? 0.06 * Math.sin((t - T.ping) * 90) * (1 - (t - T.ping) / 0.4) : 0;
    co.userData.arms[1].hand.quaternion.copy(KH.wq).multiply(_q.setFromAxisAngle(V(0, 0, 1), vib));
    // Ojos: grandes en el susto; pícaro: un ojo entrecerrado y una ceja arriba; sonrisa ladeada.
    for (const e of co.userData.eyes) {
      e.eye.scale.x = 1 + 0.15 * susto; e.eye.scale.y *= 1 + 0.18 * susto;
      if (e.s === 1) { e.eye.scale.y *= 1 - 0.38 * picaro; e.brow.position.y -= 0.02 * picaro; }
      else e.brow.position.y += 0.03 * picaro * (1 + 0.6 * Math.max(0, Math.sin((t - 32.85) * 14)) * seg(t, 32.85, 32.9) * (1 - seg(t, 33.2, 33.3)));
    }
    co.userData.mouth.rotation.z = 0.14 * picaro;
    // Pantalla del teléfono.
    const k2 = seg(t, T.llega[1], T.llega[1] + 0.2), k4 = seg(t, T.sale4 - 0.1, T.sale4 + 0.1);
    tel.userData.dibujar(Math.round(k2 * 10) + "|" + Math.round(k4 * 10), pintar(k2, k4));
    // Aviso: dos ondas naranjas desde el teléfono.
    const telP = tel.getWorldPosition(V());
    ondas.forEach((r, i) => {
      const k = clamp((t - T.ping - i * 0.14) / 0.5);
      r.visible = k > 0 && k < 1; r.position.copy(telP); r.lookAt(camera.position);
      r.scale.setScalar(0.45 + 0.9 * E.out(k)); r.material.opacity = 0.85 * clamp(k / 0.4) * (1 - k);
    });
    // «$2 / milla»: llega de la derecha, flota y entra al teléfono.
    {
      const a = seg(t, T.llega[0], T.llega[1], (k) => outBack(k, 1.2)), b = seg(t, ...T.adentro, E.in);
      g2.visible = t > T.llega[0] && b < 1;
      g2.position.set(lerp(3.0, HOV2.x, a), lerp(2.6, HOV2.y, a) + 0.02 * Math.sin(t * 3), HOV2.z).lerp(telP, b);
      g2.scale.setScalar(Math.max(0.001, 1 - 0.92 * b));
      g2.rotation.z = 0.05 * Math.sin(t * 2.2) - 0.25 * (1 - a);
    }
    // «?» al lado de la cabeza en «según».
    {
      const k = clamp((t - T.segun) / 0.3), out = seg(t, 30.6, 30.8);
      preg.visible = t > T.segun && out < 1;
      preg.position.copy(PREG).add(V(0, 0.02 * Math.sin(t * 4), 0));
      preg.scale.setScalar(1.5 * crece(k, 2.2) * (1 - out));
      preg.rotation.z = 0.15 * Math.sin((t - T.segun) * 9) * Math.exp(-(t - T.segun) * 3);
    }
    // La caja: se asienta con un golpe (salta y aplasta), polvo y temblor.
    {
      const u = t - T.golpe, cu = cj.userData.cuerpo;
      // Sube despacio y cae de golpe (como un yunque).
      // (Ronda 4: sube en 7 cuadros y cae en 6, no en 3.)
      const kS = clamp((t - (T.golpe - 0.42)) / 0.42);
      const salto = kS > 0 && kS < 1 ? 0.15 * (kS < 0.52 ? E.out(kS / 0.52) : 1 - E.in((kS - 0.52) / 0.48)) : 0;
      const sq = u > 0 ? 0.11 * Math.exp(-u * 7) * Math.cos(u * 28) : 0;
      cu.position.y = salto; cu.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      polvo.update(u);
    }
    // Gota de sudor en la sien (del lado que da a la cámara cuando mira la caja).
    {
      const k = clamp((t - 31.05) / 0.6);
      sudor.visible = k > 0 && k < 1;
      sudor.position.set(-0.4, 0.2 - 0.16 * E.inOut(k), 0.2);
      sudor.scale.setScalar(1.8 * crece(clamp(k * 3), 1.6) * (1 - seg(t, 31.45, 31.65)));
    }
    // «$4 / milla»: sale del teléfono, flota y se va volando a la derecha.
    {
      const a = seg(t, T.sale4, T.sale4 + 0.25, E.out), b = seg(t, ...T.vuela, E.in);
      const FUERA = V(3.6, 2.7, 1.2);
      g4.visible = t > T.sale4 && b < 1;
      const hov = HOV4.clone().add(V(0, 0.02 * Math.sin(t * 3.3), 0));
      // Sale hacia la derecha y después sube (no pasa por delante de la cara).
      const sube = new THREE.QuadraticBezierCurve3(telP.clone().add(V(0.05, 0.08, 0)), V(hov.x, telP.y + 0.1, hov.z), hov);
      g4.position.copy(sube.getPoint(a)).lerp(FUERA, b);
      g4.scale.setScalar(crece(a, 1.4) * (1 + 0.08 * pulso(t, T.picara - 0.05, T.picara + 0.2)));
      g4.rotation.z = 0.04 * Math.sin(t * 2.5) - 0.18 * b;
      est.poner(g4.position.clone().add(V(-0.28, 0.04, 0)), FUERA.clone().sub(HOV4), 0.38, fuerzaEstela(b), 0.14);
    }
    // Cámara: plano medio; se abre para mostrar la caja; vuelve a medio-abierto.
    const sh = temblor(t, T.golpe, 0.06, 0.4);
    camKeys(camera, t, [
      [28.1, [0.46, 1.59, 0, 6.75, 0.08, 0.06]],
      [30.55, [0.44, 1.61, 0, 6.45, 0.06, 0.06]],
      [30.95, [0.8, 1.18, -0.2, 10.9, 0.07, 0.07], E.inOut],
      [31.45, [0.82, 1.2, -0.2, 10.7, 0.07, 0.07]],
      [31.95, [0.55, 1.52, 0, 7.4, 0.1, 0.06], E.inOut],
      [33.8, [0.5, 1.56, 0, 7.0, 0.06, 0.06]],
    ], [sh, sh * 0.6, 0]);
  };
  update(28.3);
  if (globalThis.__dbgC3) globalThis.__dbgC3.contra = { THREE, scene, camera, co, tel, cj, g2, g4, KH, KM, KUP, KDN, mt };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// =====================================================================
// 10 · decides (33.7 a 38.98)
// =====================================================================
// Reloj de arena (vidrio, marco de madera y arena que cae). Centro en el origen.
function relojArena() {
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  const madera = mat("#c98d5a", { r: 0.7 }), vidrio = new THREE.MeshStandardMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
  const arena = mat("#f2b04a", { r: 0.8 });
  const HH = 0.2, R = 0.13;
  for (const s of [-1, 1]) cuerpo.add(at(mesh(G.cyl(0.19, 0.19, 0.045, 28), madera), 0, s * (HH + 0.03), 0));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; cuerpo.add(at(mesh(G.cyl(0.016, 0.016, HH * 2 + 0.03, 8), madera), Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16)); }
  for (const s of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(R, HH, 28, 1, true), vidrio, false); c.position.y = s * HH / 2; c.rotation.x = s > 0 ? PI : 0; cuerpo.add(c); }
  // Arena: cono de arriba (se vacía) y de abajo (se llena), y el chorrito.
  const arr = mesh(new THREE.ConeGeometry(R * 0.86, HH * 0.86, 24), arena, false); arr.rotation.x = PI; cuerpo.add(arr);
  const abj = mesh(new THREE.ConeGeometry(R * 0.9, HH * 0.6, 24), arena, false); cuerpo.add(abj);
  const chorro = mesh(G.cyl(0.008, 0.008, HH, 6), arena, false); cuerpo.add(chorro);
  // k: cuánto cayó (0 lleno arriba, 1 todo abajo). Arriba = +y del cuerpo.
  g.userData.arena = (k) => {
    const a = Math.max(0.02, 1 - k), b = Math.max(0.02, k);
    arr.scale.set(a ** 0.5, a, a ** 0.5); arr.position.y = 0.006 + (HH * 0.86 * a) / 2;
    abj.scale.set(1, b, 1); abj.position.y = -HH + (HH * 0.6 * b) / 2 + 0.002;
    chorro.visible = k > 0.02 && k < 0.98; chorro.position.y = -HH / 2;
  };
  g.userData.cuerpo = cuerpo;
  g.userData.arena(0);
  return sombras(g);
}
// Café frío para llevar con pajita (ronda 5; auditor v5, 36.4 a 37.6: el vaso
// de tapa iba pegado a los dedos abiertos, subía a la barbilla en 3 cuadros con
// el brazo recto y nunca llegaba a la boca). Con los brazos cortos del muñeco y
// la boca 42 cm delante del cuello, el borde de un vaso no llega a los labios
// sin estirar el brazo del todo; con pajita el vaso se queda bajo la barbilla,
// el codo doblado, y la punta de la pajita toca el labio. Vaso más delgado (los
// dedos lo rodean): café con leche abajo, hielo arriba, faja naranja, tapa
// de cúpula y pajita naranja. Origen en el centro; eje +y.
// userData.agarre: cilindro invisible del radio del vaso donde lo agarra la mano.
// userData.pajita(dir): orienta la pajita (dir en el marco del vaso); userData.punta: su punta.
function vasoCafe() {
  const g = new THREE.Group(), h = 0.19, rt = 0.062, rb = 0.05;
  const rAt = (y) => lerp(rb, rt, (y + h / 2) / h);
  const yL = h * 0.2; // borde del café
  const cuerpo = mesh(G.cyl(rAt(yL), rb, yL + h / 2, 28), mat("#b9875a", { r: 0.35 }));
  cuerpo.position.y = (yL - h / 2) / 2; g.add(cuerpo);
  g.add(at(mesh(G.cyl(rt, rAt(yL), h / 2 - yL, 28), mat("#efe7dc", { r: 0.25 })), 0, (yL + h / 2) / 2, 0));
  g.add(at(mesh(G.cyl(rAt(0.03) + 0.004, rAt(-0.04) + 0.004, 0.07, 28), mat(NAR, { r: 0.6 })), 0, -0.005, 0));
  g.add(at(mesh(G.cyl(rt + 0.005, rt + 0.005, 0.012, 28), mat("#f7f4ef", { r: 0.3 })), 0, h / 2 + 0.004, 0));
  const domo = mesh(new THREE.SphereGeometry(rt - 0.004, 24, 10, 0, 2 * PI, 0, PI / 2), mat("#f7f4ef", { r: 0.3 }));
  domo.scale.y = 0.45; domo.position.y = h / 2 + 0.01; g.add(domo);
  const agarre = new THREE.Mesh(new THREE.CylinderGeometry(rAt(0), rAt(0), 0.12, 12), new THREE.MeshBasicMaterial());
  agarre.visible = false; g.add(agarre);
  const LP = 0.2, SOBRE = 0.125, base = V(0, h / 2 + 0.012, 0);
  const paj = mesh(G.cyl(0.0075, 0.0075, LP, 12), mat(NAR, { r: 0.45 })); g.add(paj);
  const punta = new THREE.Object3D(); g.add(punta);
  g.userData = {
    cuerpo, agarre, h,
    pajita: (dir) => {
      const d = dir.clone().normalize();
      paj.quaternion.setFromUnitVectors(V(0, 1, 0), d);
      paj.position.copy(base).addScaledVector(d, SOBRE - LP / 2);
      punta.position.copy(base).addScaledVector(d, SOBRE + 0.0075);
    },
    punta,
  };
  g.userData.pajita(V(0, 1, 0));
  return sombras(g);
}
// Teléfono grande flotante (la app): cuerpo, pantalla de lienzo y un aro de luz.
function telGrande() {
  const g = celu({ w: 0.74, h: 1.36, d: 0.07, cw: 512, brillo: 0.6 });
  return g;
}
// Botón 3D (píldora) con texto. estilo: "naranja" | "blanco".
function boton3d(texto, estilo, w = 0.5, h = 0.16) {
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  const r = h / 2, sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.absarc(w / 2 - r, 0, r, -PI / 2, PI / 2, false); sh.lineTo(-w / 2 + r, h / 2); sh.absarc(-w / 2 + r, 0, r, PI / 2, PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 12 }); geo.translate(0, 0, -0.025);
  const m = mat(estilo === "naranja" ? NAR : "#ffffff", { r: 0.55, unique: true });
  cuerpo.add(mesh(geo, m));
  const tex = canvasTex(512, Math.round((512 * h) / w), (c, W, H) => {
    c.fillStyle = estilo === "naranja" ? TINTA : "#1b1c21"; c.textAlign = "center"; c.textBaseline = "middle";
    ajustar(c, texto, Math.round(H * 0.6), W * 0.78); c.fillText(texto, W / 2, H / 2 + 4);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6 }));
  pl.position.z = 0.044; cuerpo.add(pl);
  g.userData = { cuerpo, m, w, h };
  return sombras(g);
}
// Insignia verde con palomita (aceptada).
function palomita(r = 0.15) {
  const g = new THREE.Group();
  const d = mesh(G.cyl(r, r, 0.05, 36), mat("#2fb36b", { r: 0.5 })); d.rotation.x = PI / 2; g.add(d);
  const tex = canvasTex(256, 256, (c, W, H) => { c.strokeStyle = "#ffffff"; c.lineWidth = 34; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(62, 134); c.lineTo(108, 182); c.lineTo(196, 80); c.stroke(); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.8, r * 1.8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6 }));
  pl.position.z = 0.03; g.add(pl);
  return sombras(g);
}
export async function decides(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#ffe7cc", bottom: "#fff4e6", fog: "#ffe9d6", fogNear: 12, fogFar: 40,
    keyColor: "#ffe6c8", key: 2.5, keyPos: [3, 8, 7], rimColor: "#c8e6ff", rim: 0.9, rimPos: [-5, 5, -4],
    hemiTop: "#fff1e2", hemiBottom: "#a87c5c", hemi: 0.8, shadowSize: 5, fov: 34,
  });
  sol.target.position.set(0.3, 0.8, 0);
  fondoSala(scene);
  // Clienta sentada en una butaca baja: se busca la altura en la que los pies tocan el piso.
  const cl = clienta(); scene.add(cl); mangaHombro(cl);
  const SENT = { hipL: -1.5, hipR: -1.5, knL: 1.5, knR: 1.5, hipzL: 0.1, hipzR: 0.1, shLz: 0.12, shRz: 0.12 };
  cl.pose(SENT); cl.updateMatrixWorld(true);
  const pie0 = Math.min(_bp.setFromObject(cl.userData.legs[-1].hip, true).min.y, _bp.setFromObject(cl.userData.legs[1].hip, true).min.y);
  SENT.y = 0.003 - pie0;
  cl.pose(SENT); cl.updateMatrixWorld(true);
  let asiento = 9;
  for (const s of [-1, 1]) { cl.userData.legs[s].hip.children[0].updateMatrixWorld(true); asiento = Math.min(asiento, _bp.setFromObject(cl.userData.legs[s].hip.children[0], true).min.y); }
  // Butaca: cojín cuya cara de arriba queda bajo los muslos.
  const bu = new THREE.Group(); scene.add(bu);
  const tela = mat("#e8a04a", { r: 0.85 }), tela2 = mat("#d98c3a", { r: 0.85 });
  const SY = asiento - 0.006;
  bu.add(at(mesh(G.box(1.2, SY - 0.06, 0.95, 0.1), tela2), 0, (SY - 0.06) / 2 + 0.06, -0.02));
  bu.add(at(mesh(G.box(1.1, 0.16, 0.9, 0.08), tela), 0, SY - 0.08, 0.0));
  bu.add(at(mesh(G.box(1.25, 1.0, 0.26, 0.12), tela), 0, SY + 0.35, -0.52));
  for (const s of [-1, 1]) bu.add(at(mesh(G.box(0.2, 0.42, 1.0, 0.09), tela), s * 0.66, SY + 0.1, -0.02));
  for (const [x, z] of [[-0.5, 0.38], [0.5, 0.38], [-0.5, -0.45], [0.5, -0.45]]) bu.add(at(mesh(G.cyl(0.03, 0.02, 0.06, 8), mat("#6b4524")), x, 0.03, z));
  sombras(bu); bu.add(blob(0.9, 0.3));
  // Mesa de centro adelante (tapa las piernas en parte).
  const mesa = new THREE.Group(); mesa.position.set(-0.2, 0, 1.15); scene.add(mesa);
  mesa.add(at(mesh(G.cyl(0.62, 0.62, 0.06, 40), mat("#c98d5a", { r: 0.7 })), 0, 0.4, 0));
  mesa.add(at(mesh(G.cyl(0.08, 0.12, 0.37, 16), mat("#8a6236", { r: 0.7 })), 0, 0.19, 0));
  { const p = planta({ semilla: 22, alto: 0.16, r: 0.09, n: 6, tam: 0.42, maceta: "#3fae9f" }); p.position.set(-0.3, 0.43, 0.1); mesa.add(p); }
  for (const [x, z, c, ry, y] of [[0.18, -0.05, "#ff9fb8", 0.3, 0.44], [0.2, -0.02, "#9fd8c6", -0.1, 0.46]]) { const r = at(mesh(G.box(0.32, 0.02, 0.24, 0.01), mat(c, { r: 0.7 })), x, y, z); r.rotation.y = ry; mesa.add(r); }
  sombras(mesa);
  // Teléfono grande flotante (la app), a la derecha.
  const tg = telGrande(); scene.add(tg);
  // Grande y casi de frente: la letra de la pantalla mide 45 px o más en el cuadro.
  const TGP = V(0.98, 1.4, 0.42), TGR = -0.2, TGS = 1.15;
  // Vaso de café en la mano izquierda del cuadro (-x): su eje va a lo largo
  // del pulgar y la palma lo rodea desde afuera (los dedos hacia adelante).
  // Ronda 4 (auditor caras v4, 37.0 y 38.3: solo el pulgar tocaba la tapa):
  // mano de agarre (palma delgada) y el vaso corrido hacia los dedos, que lo
  // rodean por delante (se ven desde la cámara).
  const vaso = vasoCafe();
  manoDeAgarre(cl, -1);
  // El vaso contra la base de los dedos (no contra la palma gruesa): su
  // costado queda tangente a los dedos estirados, 1 cm por debajo de donde
  // nacen, y así se pueden doblar alrededor de él (antes el centro del vaso
  // quedaba a la altura de los nudillos y los dedos se quedaban rectos al lado).
  const RV = vaso.userData.agarre.geometry.parameters.radiusTop;
  const LV = enPalma(-1, 2 * RV, { dy: -0.074, dz: 0, cara: 0.034, aire: 0.004 });
  cl.userData.arms[-1].hand.add(vaso); ponerMatriz(vaso, LV);
  const enCl = (x, y, z) => cl.localToWorld(V(x, y, z));
  // Matriz del vaso: eje «arriba» y la palma hacia n.
  const MVc = (pos, up, n) => { const y = up.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(pos); };
  const BASE = { ...SENT, nod: 0.02 };
  // La palma por delante y a la izquierda del vaso (el dorso de la mano hacia
  // la cámara): los dedos cruzan el frente del vaso y se ven.
  const N_V = V(0.8, 0, -0.6).normalize();
  const MV0 = MVc(V(-0.34, 0.6 + SENT.y + 0.34, 0.32), V(0, 1, 0), N_V);
  const KV0 = sostener(cl, -1, MV0, LV, BASE);
  cl.pose(KV0.p); cl.userData.arms[-1].hand.quaternion.copy(KV0.wq); cl.updateMatrixWorld(true);
  cl.userData.dedos[-1](0.2); cerrarSobre(cl, -1, vaso.userData.agarre);
  // Pulgar acostado sobre el costado del vaso, debajo de la tapa.
  { const th = cl.userData.arms[-1].hand.children[1]; th.position.set(0.07, 0.0, 0.035); th.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.1, 0.25, -1).normalize()); }
  // Sorbo con pajita. Cabeza fija (PRe) mientras la pajita está en la boca:
  // la punta queda entre los labios (fruncidos), 4 mm delante de la piel. El vaso,
  // casi derecho, queda bajo la barbilla y un poco a su derecha (-x).
  const PRe = { ...BASE, bend: -0.02, nod: 0.06, look: 0, cock: 0, twist: 0, lean: 0, side: 0 };
  const P0s = { ...BASE, bend: -0.04, nod: 0.02, look: 0, cock: 0, twist: 0, lean: 0, side: 0 };
  cl.pose(PRe); cl.updateMatrixWorld(true);
  const Hm = cl.userData.head.matrixWorld.clone(), aMundo = (v) => v.clone().applyMatrix4(Hm), dirMundo = (v) => v.clone().transformDirection(Hm);
  const BY = cl.userData.mouth.position.y - 0.008;
  const LABIO = aMundo(V(0, BY, pielZ(0, BY) + 0.004));
  const EJE1 = dirMundo(V(0.08, 1, -0.06)).normalize();
  const DPAJ = dirMundo(V(0.3, 1, -0.22)).normalize(); // de la tapa hacia la boca (mundo)
  const Q1 = new THREE.Quaternion().setFromRotationMatrix(MVc(V(), EJE1, dirMundo(N_V)));
  // La pajita, en el marco del vaso, apunta a la boca cuando el vaso está en Q1.
  vaso.userData.pajita(DPAJ.clone().applyQuaternion(Q1.clone().invert()));
  vaso.updateMatrixWorld(true);
  const PUNTA_L = vaso.userData.punta.position.clone();
  const MV1 = new THREE.Matrix4().makeRotationFromQuaternion(Q1);
  MV1.setPosition(LABIO.clone().sub(PUNTA_L.clone().applyQuaternion(Q1)));
  // Camino del vaso (mundo): del regazo sube por delante del pecho (curva hacia
  // adelante, no roza la camisa) hasta la boca; el giro se reparte en todo el
  // camino. Llaves densas (cada IK parte de la anterior): entre dos llaves el
  // brazo se mezcla poco y el vaso no se sale del camino.
  const Q0 = new THREE.Quaternion().setFromRotationMatrix(MV0), P0 = V().setFromMatrixPosition(MV0), P1 = V().setFromMatrixPosition(MV1);
  const PC = P0.clone().lerp(P1, 0.5).add(V(0.02, 0.0, 0.12));
  const curvaV = new THREE.QuadraticBezierCurve3(P0, PC, P1);
  const pesoS = (u) => E.inOutSine(clamp(u / 0.85)); // cuánto manda la postura del sorbo (1 desde u = 0.85)
  const poseS = (u) => mezcla(P0s, PRe, pesoS(u));
  const NS = 8, KS = [KV0];
  for (let i = 1; i <= NS; i++) {
    const u = i / NS, M = new THREE.Matrix4().makeRotationFromQuaternion(Q0.clone().slerp(Q1, u)).setPosition(curvaV.getPoint(u));
    const prev = KS[i - 1].p;
    KS.push(sostener(cl, -1, M, LV, poseS(u), { wN: 1.2, wD: 1.2, ik: { inicios: [[prev.shLx ?? -0.9, prev.shLy ?? 0, prev.shLz ?? 0.12, prev.elL ?? -0.6]] } }));
  }
  // Brazo izquierdo en el punto u (0 = regazo, 1 = pajita en la boca) del sorbo.
  const brazoSorbo = (u, outQ) => {
    const x = clamp(u) * NS, i = Math.min(NS - 1, Math.floor(x)), k = x - i;
    outQ.copy(KS[i].wq).slerp(KS[i + 1].wq, k);
    return mezcla(brazo(KS[i].p, "L"), brazo(KS[i + 1].p, "L"), k);
  };
  const KV1 = KS[NS];
  // Toque de «No» con el índice derecho (+x) y el pulgar arriba.
  dedoIndice(cl, 1); const DI = leerDedos(cl, 1);
  tg.position.copy(TGP); tg.rotation.y = TGR; tg.scale.setScalar(TGS); tg.updateMatrixWorld(true);
  const enTG = (u, v, h) => tg.localToWorld(V(u, v, tg.userData.d / 2 + h));
  const NO = V(-0.17, -0.38), SI = V(0.17, -0.38);
  const bSi = boton3d("Aceptar", "naranja", 0.32, 0.15), bNo = boton3d("No", "blanco", 0.24, 0.15);
  for (const [b, q] of [[bSi, SI], [bNo, NO]]) { tg.add(b); b.position.set(q.x, q.y, tg.userData.d / 2 + 0.05); }
  // Ronda 3 (auditor: el brazo atravesaba el panel y el puño tapaba «No»): toca
  // con la punta del índice la esquina de arriba a la izquierda del botón; la
  // mano queda arriba a la izquierda (no tapa «No») y el antebrazo por
  // delante del panel. Después del toque la mano vuelve hacia ella (no hacia el panel).
  const dirN = tg.localToWorld(V(0, 0, -1)).sub(tg.getWorldPosition(V())).normalize().add(V(0.3, -0.3, 0)).normalize();
  const KN0 = tocar(cl, 1, enTG(NO.x - 0.07, NO.y + 0.035, 0.16), dirN, { ...BASE, look: 0.3 });
  const KN1 = tocar(cl, 1, enTG(NO.x - 0.07, NO.y + 0.035, 0.09), dirN, { ...BASE, look: 0.3 });
  // «Nah»: la mano se retira hacia ella con un golpe de muñeca.
  const KN2 = { p: { ...KN0.p, shRz: (KN0.p.shRz ?? 0.12) - 0.12, shRx: (KN0.p.shRx ?? 0) + 0.12, elR: (KN0.p.elR ?? -0.15) * 1.15 }, wq: KN0.wq };
  cl.userData.dedos[1](0.25); const DL = leerDedos(cl, 1);
  pulgarArriba(cl, 1); const DP = leerDedos(cl, 1);
  // Pulgar arriba: el puño junto al hombro, dedos hacia la cámara y pulgar al cielo.
  const KP = manoEn(cl, 1, enCl(0.56, 1.64 + SENT.y, 0.42), V(-1, 0, 0.3).normalize(), V(0.3, 0.0, 1).normalize(), { ...BASE, look: -0.05 });
  const REPOSO = { shRx: -0.15, shRz: 0.2, elR: -0.75 };
  // Pantalla de la app (lienzo de 512 px de ancho: 1 px del lienzo ≈ 0.78 px
  // del cuadro). Capas que se encadenan: una entra mientras la otra sale, así
  // la pantalla nunca queda vacía. S = { e, ey, o, ox, os, k, ky, pill } (opacidades y corrimientos).
  const pintar = (S) => (c, W, H) => {
    c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, W, H);
    cabeceraChat(c, W, "Ofertas", { alto: 140 });
    const tarjeta = (y, nombre, precio, a, dx = 0, sc = 1) => {
      c.save(); c.globalAlpha = a;
      c.translate(W / 2 + dx, y + 160); c.scale(sc, sc); c.translate(-W / 2, -(y + 160));
      c.fillStyle = "#ffffff"; roundRect(c, 16, y, W - 32, 320, 40); c.fill(); c.strokeStyle = "#e3ddd3"; c.lineWidth = 4; c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#55585f"; ajustar(c, nombre, 70, W - 52); c.fillText(nombre, W / 2, y + 82);
      c.fillStyle = TINTA; ajustar(c, precio, 100, W - 60); c.fillText(precio, W / 2, y + 222);
      c.restore();
    };
    if (S.e > 0) {
      c.save(); c.globalAlpha = S.e; c.fillStyle = "#6f727a"; c.textAlign = "center"; c.textBaseline = "middle";
      ajustar(c, "Esperando…", 72, W - 50); c.fillText("Esperando…", W / 2, 238 + S.ey); c.restore();
    }
    if (S.o > 0) tarjeta(180, "Contraoferta", "$4 / milla", S.o, S.ox, S.os);
    if (S.k > 0) {
      tarjeta(180 + S.ky, "Conductor", "$2 / milla", S.k);
      if (S.pill > 0) {
        c.save(); c.translate(W / 2, 180 + S.ky + 400); c.scale(S.pill, S.pill);
        c.fillStyle = "#2fb36b"; roundRect(c, -200, -50, 400, 100, 50); c.fill();
        c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; ajustar(c, "Aceptada", 64, 360); c.fillText("Aceptada", 0, 3);
        c.restore();
      }
    }
  };
  const g4 = globo("$4 / milla", { W: 0.56, H: 0.27, cola: 1 }); scene.add(g4);
  const reloj = relojArena(); scene.add(reloj);
  const ok = palomita(0.11); scene.add(ok);
  const confeti = new THREE.Group(); scene.add(confeti);
  { const r = prng(77), cols = [NAR, "#2fb36b", "#ffcf7a", "#ff9fb8", "#36b6c9"]; for (let i = 0; i < 18; i++) { const c = mesh(G.box(0.05, 0.022, 0.006, 0.004), mat(cols[i % 5], { r: 0.6, unique: true }), false); c.material.transparent = true; c.userData.d = [r() * 2 - 1, r() * 0.8 + 0.4, r() * 0.6 - 0.3, r() * 8]; confeti.add(c); } }
  const qI = new THREE.Quaternion(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  const BOCA_Z = cl.userData.mouth.position.z;
  const T = { llega: [33.72, 34.05], botones: 34.0, acepta: 34.0, nah: 34.84, gira: 36.15, sorbo: [36.3, 36.75], baja: [37.2, 37.66], ok: 37.92, pulgar: 38.1 };
  const update = (t) => {
    // Brazo derecho: reposo → «No» (toque y sacudida) → reposo → pulgar arriba.
    const qR = _q2;
    const pR = llaves(t, [
      [33.7, REPOSO], [34.4, REPOSO], [34.64, KN0, E.out], [T.nah, KN1, E.in], [35.04, KN0, E.out], [35.24, KN2, E.out], [35.6, REPOSO],
      [37.85, REPOSO], [38.12, KP, E.out],
    ], qR);
    const kI = seg(t, 34.4, 34.64) * (1 - seg(t, 35.04, 35.24)), kP = seg(t, 37.88, 38.1);
    if (kP > 0) ponDedos(cl, 1, DL, DP, kP); else ponDedos(cl, 1, DL, DI, kI);
    // Brazo izquierdo: vaso en el regazo; sorbo en «esperar»: sube en 14
    // cuadros por el camino del vaso, la pajita en la boca 0.45 s y baja en 14.
    const uS = seg(t, T.sorbo[0], T.sorbo[1], E.inOutSine) * (1 - seg(t, T.baja[0], T.baja[1], E.inOutSine));
    const kS = clamp(uS * 4); // la postura del sorbo manda desde u = 0.25
    const qV = _q;
    const pV = brazoSorbo(uS, qV);
    // Cabeza y cuerpo.
    const look = kv(t, [[33.7, 0.3], [34.3, 0.32], [34.55, 0.38], [34.84, 0.18], [35.1, -0.1], [35.5, 0.0], [35.75, 0.3], [36.1, 0.2], [36.35, 0.0], [37.6, 0.0], [37.8, 0.32], [38.1, 0.1], [38.4, -0.02]]);
    const p = { ...BASE, ...brazo(pV, "L"), ...brazo(pR, "R"), look };
    p.bend = -0.04 * seg(t, 35.9, 36.25) * (1 - seg(t, 37.6, 37.9));
    p.nod = kv(t, [[33.7, 0.05], [34.6, 0.05], [34.84, -0.06], [35.3, 0.02], [37.6, 0.02], [38.1, -0.02]]) + 0.015 * Math.sin(t * 2.2);
    p.cock = -0.12 * seg(t, 34.55, 34.84) * (1 - seg(t, 35.2, 35.5)) + 0.08 * seg(t, 38.05, 38.3);
    p.twist = 0.06 * seg(t, 34.5, 34.8) * (1 - seg(t, 35.3, 35.6));
    // Durante el sorbo el cuerpo y la cabeza van a la postura con la que se
    // calcularon las llaves del brazo (con la pajita en la boca, exacta).
    if (kS > 0) { const PS = poseS(uS); for (const k of ["bend", "nod", "look", "cock", "twist", "lean", "side"]) p[k] = lerp(p[k] ?? 0, PS[k], kS); }
    p.blink = (t > 34.5 && t < 35.4) || (t > 36.3 && t < 37.5) ? 0 : blinkAt(t, 3);
    // «Nah»: ojos a media asta y boca fruncida de lado; sorbo con ojos cerrados; feliz al final.
    const nah = seg(t, 34.5, 34.75) * (1 - seg(t, 35.25, 35.5));
    const gusto = seg(t, 36.55, 36.78) * (1 - seg(t, 37.2, 37.42));
    const feliz = seg(t, 37.95, 38.2, E.out);
    p.smile = 1 - 0.55 * nah - 0.4 * gusto + 0.45 * feliz;
    p.smileW = 1 - 0.4 * nah - 0.45 * gusto + 0.15 * feliz;
    p.brow = 0.025 * seg(t, 33.8, 34.1) * (1 - nah) - 0.02 * nah + 0.02 * feliz;
    cl.pose(p); respira(cl, t, 0.3);
    cl.userData.spine.scale.y = 1 + (cl.userData.spine.scale.y - 1) * (1 - kS);
    // Boca: al achicarla (mueca) la media luna curvada se hundía en la piel
    // (un cuadro con muesca, 34.6): sale un poco hacia afuera mientras se achica.
    cl.userData.mouth.position.z = BOCA_Z + 0.016 * Math.max(0, 1 - p.smile) + 0.01 * nah;
    for (const e of cl.userData.eyes) e.eye.scale.y *= 1 - 0.5 * nah - 0.85 * gusto;
    cl.userData.mouth.rotation.z = -0.18 * nah;
    cl.userData.arms[-1].hand.quaternion.copy(qV);
    cl.userData.arms[1].hand.quaternion.copy(qR);
    // Teléfono grande: flota un poco.
    tg.position.copy(TGP).add(V(0, 0.02 * Math.sin(t * 1.6), 0)); tg.rotation.set(0, TGR, 0.01 * Math.sin(t * 1.2));
    // Pantalla.
    // «Esperando…» → llega la contraoferta (entra con un rebote mientras el texto sube y se va) →
    // «nah»: la tarjeta sale hacia la izquierda mientras vuelve «Esperando…» → llega «Aceptada».
    // La contraoferta se va del todo (35.12) antes de que vuelva «Esperando…» (35.14).
    const kO = seg(t, 33.96, 34.16), kF = seg(t, 34.92, 35.12, E.in), kE = seg(t, 35.14, 35.36, E.out), kOk = seg(t, T.ok - 0.2, T.ok, E.out);
    const S = {
      e: Math.max(1 - seg(t, 33.92, 34.12), kE * (1 - seg(t, T.ok - 0.24, T.ok - 0.04))),
      ey: t < 34.5 ? -40 * seg(t, 33.92, 34.12) : 30 * (1 - kE),
      o: kO * (1 - kF), ox: -420 * kF, os: kO < 1 ? 0.85 + 0.15 * outBack(kO, 2) : 1,
      k: kOk, ky: 90 * (1 - kOk),
      pill: seg(t, T.ok + 0.06, T.ok + 0.26) > 0 ? crece(seg(t, T.ok + 0.06, T.ok + 0.26), 2.2) : 0,
    };
    const clave = [S.e, S.ey / 10, S.o, S.ox / 10, S.os, S.k, S.ky / 10, S.pill].map((v) => Math.round(v * 20)).join(",");
    tg.userData.dibujar(clave, pintar(S));
    // Botones: aparecen con la oferta; «Aceptar» late en «aceptas»; «No» se hunde en «niegas».
    const kb = seg(t, 33.98, 34.25) * (1 - seg(t, 35.1, 35.35));
    bSi.visible = bNo.visible = kb > 0.001;
    bSi.scale.setScalar(crece(kb, 1.6) * (1 + 0.1 * pulso(t, 34.0, 34.4)));
    bNo.scale.setScalar(crece(kb, 1.6));
    bNo.userData.cuerpo.position.z = -0.03 * pulso(t, T.nah - 0.06, T.nah + 0.16);
    bNo.userData.cuerpo.scale.set(1 + 0.08 * pulso(t, T.nah - 0.06, T.nah + 0.16), 1 - 0.1 * pulso(t, T.nah - 0.06, T.nah + 0.16), 1);
    // «$4 / milla» llega de arriba a la derecha y entra en la pantalla.
    {
      const k = seg(t, ...T.llega, E.inOut);
      g4.visible = t < T.llega[1];
      const dest = enTG(0, 0.2, 0.05);
      g4.position.copy(V(2.4, 2.5, 1.2)).lerp(dest, k);
      g4.scale.setScalar(Math.max(0.001, 1 - 0.97 * k));
      g4.rotation.set(0, TGR * k, 0.15 * (1 - k));
    }
    // Reloj de arena: aparece en «esperar», gira y deja caer la arena.
    {
      const a = seg(t, 35.55, 35.85), z = seg(t, 37.62, 37.82);
      reloj.visible = a > 0 && z < 1;
      reloj.position.copy(enTG(0, 0.0, 0.28));
      reloj.scale.setScalar(crece(a, 1.6) * (1 - z) * 1.05);
      const gk = seg(t, T.gira - 0.05, T.gira + 0.4, (k) => outBack(k, 1.3));
      reloj.userData.cuerpo.rotation.z = PI * gk + 0.06 * Math.sin(t * 2);
      reloj.rotation.y = TGR + 0.2 * Math.sin(t * 1.1);
      // Antes de girar la arena está abajo (se ve llena abajo); al girar queda arriba y cae.
      const caida = clamp((t - (T.gira + 0.35)) / 1.6);
      reloj.userData.arena(t < T.gira + 0.15 ? 1 : 1 - caida);
    }
    // «Aceptada»: palomita verde y confeti.
    {
      const k = clamp((t - T.pulgar) / 0.35);
      ok.visible = k > 0; ok.position.copy(enTG(0.25, 0.54, 0.1)); ok.rotation.set(0, TGR, 0);
      ok.scale.setScalar(crece(k, 2.0));
      const kc = clamp((t - T.pulgar) / 0.85);
      confeti.visible = kc > 0 && kc < 1;
      // Detrás del panel: salen por los lados y por arriba, sin tapar la pantalla.
      const c0 = enTG(0, 0.3, -0.2);
      confeti.children.forEach((c) => {
        const [dx, dy, dz, rr] = c.userData.d;
        const sx = Math.sign(dx || 1) * (0.5 + 0.45 * Math.abs(dx));
        c.position.set(c0.x + sx * E.out(kc), c0.y + dy * 0.75 * E.out(kc) - 0.7 * kc * kc, c0.z + dz * 0.3);
        // Entra en 6 cuadros y se desvanece en los últimos 8 (no desaparece de golpe).
        c.rotation.set(rr + kc * 9, rr * 2 + kc * 6, 0); c.material.opacity = clamp(kc / 0.24) * (1 - clamp((kc - 0.7) / 0.3));
      });
    }
    // (Sin vapor: las esferas blancas sueltas se leían como bolitas flotando junto al brazo.)
    // Se acerca poco (el teléfono grande no se sale por la derecha: x < 1000).
    camKeys(camera, t, [[33.6, [0.52, 1.37, 0.1, 6.6, 0.06, 0.07]], [36.0, [0.53, 1.37, 0.1, 6.5, 0.03, 0.07]], [38.0, [0.55, 1.39, 0.1, 6.42, 0.0, 0.07]], [39.1, [0.56, 1.4, 0.1, 6.38, -0.01, 0.07]]]);
  };
  update(33.8);
  if (globalThis.__dbgC3) console.log("DBG decides err", KS.map((k) => k.err.toFixed(3) + "/" + (k.p.elL ?? 0).toFixed(2)).join(" "), KN0.err.toFixed(3), KN1.err.toFixed(3));
  if (globalThis.__dbgC3) globalThis.__dbgC3.decides = { THREE, scene, camera, cl, tg, vaso, KV0, KV1, LABIO, PRe, KS, KN0, KN1, KP, bu, SENT };
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}
