// Personajes de «Behind the screen 3D» con modelos de Quaternius (CC0):
// cuerpo con esqueleto, peinados y 24 animaciones reales (assets/modelos).
// Pedido de Junior del 3 dic 2026: «trabajemos más las animaciones, se ven
// muy simples»; eligió estos personajes (opción B) el 4 dic.
//
// Todo depende del tiempo del cuadro: cada cuadro pone cada animación en su
// segundo exacto (mixer.update(0)), sin relojes.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const RUTA = "assets/modelos/";
const loader = new GLTFLoader();
const cache = new Map();
const cargar = (n) => {
  if (!cache.has(n)) cache.set(n, loader.loadAsync(RUTA + n + ".glb"));
  return cache.get(n);
};

let CLIPS = null;
/** Carga todo lo que usan los personajes (se llama una vez desde build). */
export async function cargarPersonajes() {
  const [anim] = await Promise.all([
    cargar("animaciones"), cargar("male"), cargar("female"),
    ...["hair_beard", "hair_buzzed", "hair_simpleparted", "hair_long", "hair_buns", "eyebrows_regular", "eyebrows_female"].map(cargar),
  ]);
  CLIPS = new Map(anim.animations.map((c) => [c.name, c]));
}

// Zonas del cuerpo por el hueso que más pesa en cada vértice.
function zonaDe(nombre, o, alto) {
  if (/^(foot|ball)/.test(nombre)) return "zapatos";
  // Cintura en línea recta: la camisa termina a la misma altura en todo el contorno.
  if (/^(thigh|pelvis|root|spine_01)/.test(nombre)) return alto > (o.cintura ?? 0.565) ? "camisa" : "pantalon";
  if (/^calf/.test(nombre)) return "pantalon";
  if (/^(spine|clavicle)/.test(nombre)) return "camisa";
  if (/^upperarm/.test(nombre)) return o.manga === "ninguna" ? "piel" : "camisa";
  if (/^lowerarm/.test(nombre)) return o.manga === "larga" ? "camisa" : "piel";
  return "piel";
}
const ORDEN = ["piel", "camisa", "pantalon", "zapatos"];

/** Parte la malla del cuerpo en grupos (piel, camisa, pantalón, zapatos) y les da material. */
function vestir(cuerpo, o) {
  const geo = cuerpo.geometry.clone();
  const idx = geo.index.array;
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const huesos = cuerpo.skeleton.bones;
  const zonaV = new Array(si.count);
  geo.computeBoundingBox();
  const y0 = geo.boundingBox.min.y, alto = geo.boundingBox.max.y - y0;
  const py = geo.attributes.position;
  for (let v = 0; v < si.count; v++) {
    let best = 0, bw = -1;
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(v, k);
      if (w > bw) { bw = w; best = si.getComponent(v, k); }
    }
    zonaV[v] = ORDEN.indexOf(zonaDe(huesos[best].name, o, (py.getY(v) - y0) / alto));
  }
  const porZona = ORDEN.map(() => []);
  for (let i = 0; i < idx.length; i += 3) {
    const z = [zonaV[idx[i]], zonaV[idx[i + 1]], zonaV[idx[i + 2]]];
    // La zona que más se repite en el triángulo; si empatan, la de más ropa.
    const zona = z[0] === z[1] || z[0] === z[2] ? z[0] : z[1] === z[2] ? z[1] : Math.max(...z);
    porZona[zona].push(idx[i], idx[i + 1], idx[i + 2]);
  }
  const nuevo = [];
  geo.clearGroups();
  ORDEN.forEach((_, k) => {
    if (!porZona[k].length) return;
    geo.addGroup(nuevo.length, porZona[k].length, k);
    nuevo.push(...porZona[k]);
  });
  geo.setIndex(nuevo);
  const piel = cuerpo.material.clone();
  piel.roughness = 0.62; piel.metalness = 0;
  if (o.piel) piel.color = new THREE.Color(o.piel);
  const tela = (c, r = 0.82) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  cuerpo.geometry = geo;
  cuerpo.material = [piel, tela(o.camisa ?? "#3b82f6"), tela(o.pantalon ?? "#2b2f3a"), tela(o.zapatos ?? "#17171c", 0.55)];
  return zonaV;
}

/**
 * Ropa de verdad: una capa sobre la zona (camisa, pantalón, zapatos) hecha
 * con la misma malla, suavizada (sin músculos) e inflada hacia afuera. Se
 * mueve con el mismo esqueleto. grosor en metros del modelo.
 */
function capa(cuerpoOrig, cuerpo, zonasVert, zona, grosor, material, iter = 12, corte = null) {
  const g = cuerpoOrig.geometry;
  const pos = g.attributes.position, idx = g.index.array;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  // Soldar vértices por posición (las costuras de la textura los duplican).
  const clave = new Map(), soldado = new Int32Array(pos.count);
  const P = [];
  for (let v = 0; v < pos.count; v++) {
    const k = `${Math.round(pos.getX(v) * 1e4)},${Math.round(pos.getY(v) * 1e4)},${Math.round(pos.getZ(v) * 1e4)}`;
    if (!clave.has(k)) { clave.set(k, P.length / 3); P.push(pos.getX(v), pos.getY(v), pos.getZ(v)); }
    soldado[v] = clave.get(k);
  }
  const tris = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const usa = (v) => zonasVert[v] === zona || (corte?.extra && corte.extra(v, pos));
    const n = usa(a) + usa(b) + usa(c);
    if (n >= 2) tris.push(soldado[a], soldado[b], soldado[c]);
  }
  if (!tris.length) return null;
  const nU = P.length / 3;
  const vec = Array.from({ length: nU }, () => new Set());
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]];
    vec[a].add(b).add(c); vec[b].add(a).add(c); vec[c].add(a).add(b);
  }
  const usados = [...new Set(tris)];
  // Suavizado de Taubin: quita el detalle (músculos) sin encoger la prenda.
  let Q = Float64Array.from(P);
  for (let it = 0; it < iter * 2; it++) {
    const f = it % 2 === 0 ? 0.5 : -0.53;
    const R = Float64Array.from(Q);
    for (const v of usados) {
      const vs = vec[v];
      if (vs.size < 3) continue;
      let x = 0, y = 0, z = 0;
      for (const u of vs) { x += Q[u * 3]; y += Q[u * 3 + 1]; z += Q[u * 3 + 2]; }
      const m = vs.size;
      R[v * 3] = Q[v * 3] + f * (x / m - Q[v * 3]);
      R[v * 3 + 1] = Q[v * 3 + 1] + f * (y / m - Q[v * 3 + 1]);
      R[v * 3 + 2] = Q[v * 3 + 2] + f * (z / m - Q[v * 3 + 2]);
    }
    Q = R;
  }
  // Normales de la prenda suavizada, para inflarla hacia afuera.
  const N = new Float64Array(nU * 3);
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]];
    const ux = Q[b * 3] - Q[a * 3], uy = Q[b * 3 + 1] - Q[a * 3 + 1], uz = Q[b * 3 + 2] - Q[a * 3 + 2];
    const vx = Q[c * 3] - Q[a * 3], vy = Q[c * 3 + 1] - Q[a * 3 + 1], vz = Q[c * 3 + 2] - Q[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; }
  }
  // Un representante original por vértice soldado (para el peso de los huesos).
  const rep = new Int32Array(nU).fill(-1);
  for (let v = 0; v < pos.count; v++) if (rep[soldado[v]] < 0) rep[soldado[v]] = v;
  const nuevoDe = new Int32Array(nU).fill(-1);
  const pos2 = [], si2 = [], sw2 = [];
  for (const v of usados) {
    nuevoDe[v] = pos2.length / 3;
    const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
    pos2.push(Q[v * 3] + (N[v * 3] / l) * grosor, Q[v * 3 + 1] + (N[v * 3 + 1] / l) * grosor, Q[v * 3 + 2] + (N[v * 3 + 2] / l) * grosor);
    const o = rep[v];
    for (let k = 0; k < 4; k++) { si2.push(si.getComponent(o, k)); sw2.push(sw.getComponent(o, k)); }
    // Borde recto en la cintura: lo que pasa del corte se queda en el corte.
    if (corte) {
      const i = pos2.length - 2;
      if (corte.min !== undefined && Math.abs(pos2[i - 1]) < corte.ancho) pos2[i] = Math.max(pos2[i], corte.min);
      if (corte.max !== undefined && Math.abs(pos2[i - 1]) < corte.ancho) pos2[i] = Math.min(pos2[i], corte.max);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos2, 3));
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si2, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw2, 4));
  geo.setIndex(tris.map((v) => nuevoDe[v]));
  geo.computeVertexNormals();
  material.side = THREE.DoubleSide;
  material.shadowSide = THREE.FrontSide;
  const m = new THREE.SkinnedMesh(geo, material);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  m.position.copy(cuerpo.position); m.quaternion.copy(cuerpo.quaternion); m.scale.copy(cuerpo.scale);
  cuerpo.parent.add(m);
  m.bind(cuerpo.skeleton, cuerpo.bindMatrix);
  return m;
}

/** Pone una malla con esqueleto (pelo, cejas) sobre el esqueleto del personaje, por nombre de hueso. */
function pegarAlEsqueleto(gltf, porNombre, padre, color) {
  let orig = null;
  gltf.scene.traverse((x) => { if (x.isSkinnedMesh && !orig) orig = x; });
  if (!orig) return null;
  const m = new THREE.SkinnedMesh(orig.geometry, orig.material.clone());
  if (color) m.material.color = new THREE.Color(color);
  m.material.roughness = 0.85;
  m.castShadow = true;
  const huesos = orig.skeleton.bones.map((b) => porNombre[b.name] ?? null);
  if (huesos.some((b) => !b)) return null;
  m.bind(new THREE.Skeleton(huesos, orig.skeleton.boneInverses.map((b) => b.clone())), orig.bindMatrix.clone());
  padre.add(m);
  return m;
}

/**
 * Un personaje. Opciones:
 *  cuerpo: "male" | "female"; piel, camisa, pantalon, zapatos, manga ("corta" | "larga" | "ninguna");
 *  pelo: "buzzed" | "simpleparted" | "long" | "buns" | null; barba: true; colorPelo;
 *  alto: alto final en unidades de la escena (2.3 por defecto, como los muñecos de antes);
 *  cabeza: escala de la cabeza (1.3: un poco de juguete).
 * Devuelve { root, hueso(n), anima(capas), mano(lado) }.
 */
export async function persona(o = {}) {
  const base = await cargar(o.cuerpo ?? "male");
  const escena = SkeletonUtils.clone(base.scene);
  const root = new THREE.Group();
  root.add(escena);
  const porNombre = {};
  let cuerpo = null;
  escena.traverse((x) => {
    if (x.isBone) porNombre[x.name] = x;
    if (x.isMesh) {
      x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false;
      if (x.material) {
        x.material = x.material.clone();
        x.material.roughness = Math.max(x.material.roughness ?? 0.6, 0.55);
      }
      if (x.isSkinnedMesh && x.material?.name === "MI_Superhero_" + (o.cuerpo === "female" ? "Female" : "Male")) cuerpo = x;
    }
  });
  // El pelo que trae el cuerpo (MI_Hair) se quita: se pone el peinado elegido.
  escena.traverse((x) => { if (x.isMesh && /Hair/.test(x.material?.name ?? "")) x.visible = false; });
  if (!cuerpo) escena.traverse((x) => { if (x.isSkinnedMesh && !cuerpo && x.geometry.index && x.geometry.attributes.skinIndex.count > 3000) cuerpo = x; });
  const zonaV = vestir(cuerpo, o);
  cuerpo.geometry.computeBoundingBox();
  const bb = cuerpo.geometry.boundingBox, altoM = bb.max.y - bb.min.y;
  const cintura = bb.min.y + (o.cintura ?? 0.565) * altoM;
  // Solo el tronco (cerca del centro en x): los brazos no se cortan.
  const tronco = 0.13 * altoM;
  // Ropa de verdad encima: camisa, pantalón y zapatos (sin músculos marcados).
  const [, mCamisa, mPantalon, mZapatos] = cuerpo.material;
  // Cada prenda toma un poco de la vecina y se recorta en la línea: borde recto.
  const zC = ORDEN.indexOf("camisa"), zP = ORDEN.indexOf("pantalon");
  const corteC = cintura - 0.04 * altoM, corteP = cintura + 0.012 * altoM;
  capa(cuerpo, cuerpo, zonaV, zP, o.holgura ?? 0.022, mPantalon, 45, {
    max: corteP, ancho: tronco,
    extra: (v, ps) => zonaV[v] === zC && Math.abs(ps.getX(v)) < tronco && ps.getY(v) <= corteP + 0.06 * altoM,
  });
  capa(cuerpo, cuerpo, zonaV, zC, (o.holgura ?? 0.022) * 1.4, mCamisa, 60, {
    min: corteC, ancho: tronco,
    extra: (v, ps) => zonaV[v] === zP && Math.abs(ps.getX(v)) < tronco && ps.getY(v) >= corteC - 0.06 * altoM,
  });
  capa(cuerpo, cuerpo, zonaV, ORDEN.indexOf("zapatos"), 0.016, mZapatos, 10);
  const padre = cuerpo.parent;
  const colorPelo = o.colorPelo ?? "#2a1d16";
  if (o.pelo) pegarAlEsqueleto(await cargar("hair_" + o.pelo), porNombre, padre, colorPelo);
  if (o.barba) pegarAlEsqueleto(await cargar("hair_beard"), porNombre, padre, colorPelo);
  pegarAlEsqueleto(await cargar(o.cuerpo === "female" ? "eyebrows_female" : "eyebrows_regular"), porNombre, padre, colorPelo);

  // Escala: de metros a la escena, y cabeza un poco más grande (juguete).
  const k = (o.alto ?? 2.3) / 1.82;
  escena.scale.setScalar(k);
  const cabeza = porNombre.Head;
  const escCabeza = o.cabeza ?? 1.3;

  const mixer = new THREE.AnimationMixer(escena);
  const acciones = new Map();
  const accion = (n) => {
    if (!acciones.has(n)) {
      const c = CLIPS?.get(n);
      if (!c) throw new Error("No hay animación " + n);
      const a = mixer.clipAction(c);
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = true;
      acciones.set(n, a);
    }
    return acciones.get(n);
  };
  const dur = (n) => CLIPS?.get(n)?.duration ?? 1;

  /**
   * Pone el cuerpo en el instante pedido. capas: [[animación, segundo, peso, enBucle?], ...].
   * Si una capa no es en bucle, su segundo se queda en el último cuadro.
   */
  function anima(capas) {
    mixer.stopAllAction();
    let total = 0;
    for (const [n, , w = 1] of capas) total += w;
    for (const [n, s, w = 1, bucle = true] of capas) {
      const a = accion(n);
      a.reset();
      a.play();
      a.weight = total > 0 ? w / total : 1;
      const d = dur(n);
      a.time = bucle ? ((s % d) + d) % d : Math.min(Math.max(s, 0), d - 0.001);
    }
    mixer.update(0);
    cabeza.scale.setScalar(escCabeza);
    for (const n of ["hand_l", "hand_r"]) porNombre[n].scale.setScalar(o.manos ?? 1.12);
  }
  anima([["Idle_Loop", 0, 1]]);

  // Un objeto en la mano: se pega al hueso con un ajuste fino por objeto.
  function mano(lado = "r") {
    return porNombre["hand_" + lado];
  }
  // Qué eje del hueso de la cabeza apunta hacia la cara (para casco y lentes).
  root.updateMatrixWorld(true);
  const qh = cabeza.getWorldQuaternion(new THREE.Quaternion());
  const frenteCabeza = new THREE.Vector3(0, 0, 1).applyQuaternion(qh.invert());
  return { root, escena, hueso: (n) => porNombre[n], anima, mano, dur, k, frenteCabeza };
}

// ---------- brazo con cinemática inversa (dos huesos) ----------
// Lleva la mano a un punto del mundo; el codo apunta hacia «polo». Funciona
// sin conocer los ejes de cada hueso: todo se calcula en el mundo.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qw = new THREE.Quaternion();
function apuntar(hueso, desde, hacia, nuevo) {
  // Gira «hueso» para que la dirección desde→hacia pase a desde→nuevo (en el mundo).
  const d1 = _c.subVectors(hacia, desde).normalize();
  const d2 = new THREE.Vector3().subVectors(nuevo, desde).normalize();
  if (d1.lengthSq() < 1e-8 || d2.lengthSq() < 1e-8) return;
  _q.setFromUnitVectors(d1, d2);
  hueso.getWorldQuaternion(_qw);
  _qw.premultiply(_q);
  hueso.parent.getWorldQuaternion(_qp);
  hueso.quaternion.copy(_qp.invert().multiply(_qw));
  hueso.updateMatrixWorld(true);
}
/**
 * p: un personaje de persona(); lado "l" o "r"; meta y polo en el mundo (Vector3).
 * peso 0..1 mezcla con la pose que trae la animación.
 */
export function ikBrazo(p, lado, meta, polo, peso = 1) {
  if (peso <= 0) return;
  const hom = p.hueso("upperarm_" + lado), cod = p.hueso("lowerarm_" + lado), man = p.hueso("hand_" + lado);
  p.root.updateMatrixWorld(true);
  const A = hom.getWorldPosition(new THREE.Vector3());
  const B = cod.getWorldPosition(new THREE.Vector3());
  const Cm = man.getWorldPosition(new THREE.Vector3());
  const l1 = A.distanceTo(B), l2 = B.distanceTo(Cm);
  const T = _t.copy(Cm).lerp(meta, peso);
  const dir = new THREE.Vector3().subVectors(T, A);
  const d = Math.min(dir.length(), (l1 + l2) * 0.999);
  dir.normalize();
  // Dónde va el codo: en el plano de (hombro, meta, polo).
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.acos(Math.min(1, Math.max(-1, cosA)));
  const haciaPolo = new THREE.Vector3().subVectors(polo, A);
  haciaPolo.sub(dir.clone().multiplyScalar(haciaPolo.dot(dir))).normalize();
  const codo = A.clone().add(dir.clone().multiplyScalar(Math.cos(ang) * l1)).add(haciaPolo.multiplyScalar(Math.sin(ang) * l1));
  apuntar(hom, A, B, codo);
  const B2 = cod.getWorldPosition(new THREE.Vector3());
  const C2 = man.getWorldPosition(new THREE.Vector3());
  const metaFinal = A.clone().add(dir.multiplyScalar(d));
  apuntar(cod, B2, C2, metaFinal);
}

/**
 * Ejes de la cabeza en el mundo (arriba = del cuello a la cabeza; frente = hacia
 * donde mira el personaje) y la escala de la cabeza en unidades de la escena.
 */
export function marcoCabeza(p) {
  p.root.updateMatrixWorld(true);
  const h = p.hueso("Head"), n = p.hueso("neck_01");
  const pos = h.getWorldPosition(new THREE.Vector3());
  const up = pos.clone().sub(n.getWorldPosition(new THREE.Vector3())).normalize();
  // El frente: el eje que el hueso de la cabeza lleva hacia adelante en la pose de partida.
  const qh = h.getWorldQuaternion(new THREE.Quaternion());
  const fwd = (p.frenteCabeza ?? new THREE.Vector3(0, 0, 1)).clone().applyQuaternion(qh);
  fwd.sub(up.clone().multiplyScalar(fwd.dot(up))).normalize();
  const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
  const m = new THREE.Matrix4().makeBasis(right, up, fwd);
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const s = h.getWorldScale(new THREE.Vector3()).y;
  return { pos, up, fwd, right, q, s };
}

/** Casco de obra (color) que sigue a la cabeza. Devuelve el grupo; llamar .seguir(p) en cada cuadro. */
export function casco(color = "#ffc61a") {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0 });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(0.135, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
  domo.scale.set(1, 0.85, 1.08);
  const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.012, 40), m);
  ala.scale.set(1, 1, 1.12); ala.position.z = 0.02;
  const cresta = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), m);
  cresta.position.set(0, 0.11, 0);
  for (const x of [domo, ala, cresta]) { x.castShadow = true; g.add(x); }
  g.userData.alto = 0.17; g.userData.frente = 0.0;
  g.userData.escala = 0.88;
  return g;
}
/** Lentes (montura clara y cristales anaranjados) que siguen a la cabeza. */
export function lentes() {
  const g = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ color: "#f2f4f8", roughness: 0.35 });
  const lm = new THREE.MeshStandardMaterial({ color: "#ff8a1a", roughness: 0.1, transparent: true, opacity: 0.45 });
  for (const s of [-1, 1]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 8, 24), fm);
    aro.scale.set(1.25, 0.95, 1); aro.position.set(0.033 * s, 0, 0); g.add(aro);
    const cr = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), lm);
    cr.scale.set(1.25, 0.95, 1); cr.position.set(0.033 * s, 0, 0.001); g.add(cr);
    const pat = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.1), fm);
    pat.position.set(0.066 * s, 0.006, -0.05); g.add(pat);
  }
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.004), fm));
  g.userData.alto = 0.088; g.userData.frente = 0.1;
  return g;
}
/** Pone un accesorio de cabeza en su lugar para este cuadro. */
export function seguirCabeza(p, obj, ajuste = {}) {
  const c = marcoCabeza(p);
  const k = c.s;
  obj.position.copy(c.pos)
    .add(c.up.clone().multiplyScalar((obj.userData.alto + (ajuste.alto ?? 0)) * k))
    .add(c.fwd.clone().multiplyScalar((obj.userData.frente + (ajuste.frente ?? 0)) * k));
  obj.quaternion.copy(c.q);
  obj.scale.setScalar(k * (ajuste.escala ?? 1) * (obj.userData.escala ?? 1));
}

/** Gira la cabeza (y un poco el cuello) para mirar un punto del mundo. */
export function mirar(p, punto, peso = 1) {
  if (peso <= 0) return;
  const h = p.hueso("Head");
  p.root.updateMatrixWorld(true);
  const pos = h.getWorldPosition(new THREE.Vector3());
  // La cara mira hacia +Z del personaje: se usa la dirección actual de la cara.
  const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.getWorldQuaternion(new THREE.Quaternion()));
  const hacia = new THREE.Vector3().subVectors(punto, pos).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(frente, hacia);
  const qi = new THREE.Quaternion().slerp(q, Math.min(1, peso) * 0.85);
  h.getWorldQuaternion(_qw);
  _qw.premultiply(qi);
  h.parent.getWorldQuaternion(_qp);
  h.quaternion.copy(_qp.invert().multiply(_qw));
  h.updateMatrixWorld(true);
}

/** Gira un hueso (después de anima) en radianes, sobre lo que trae la animación. */
export function girar(h, x = 0, y = 0, z = 0) {
  if (!h) return;
  h.rotateX(x); h.rotateY(y); h.rotateZ(z);
}
