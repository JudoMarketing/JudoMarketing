// Escenas 4 y 5: el dojo (14.8 a 22.7 s) y las tiendas contra el gigante (22.7 a 34.6 s).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, shake, blinkAt, text3d, walk, gearGeo, cloud, tienda, tuboLuz, roundRect, capaPelo } from "./kit.js";
import { logo3d, polvo } from "./esc-a.js";
import { perfil, fase, ENG } from "./engrane.js";
import { decoDojo, decoGigantes } from "./ambientes.js";

function judoka(belt, gi, scale, o = {}) {
  const t = toy({ shirt: gi, pants: gi, shoes: o.feet ?? "#c98f62", belt, gi: belt, hair: o.hair ?? "short", skin: o.skin ?? "#c98f62", skin2: o.skin2 ?? "#b57a4c", hairColor: o.hairColor });
  t.scale.setScalar(scale);
  return t;
}

// Pelo en capas para el judoka de blanco (auditor, 5.ª pasada: el «wavy» de
// kit era una tapa lisa, un casco). Base fina con degradado a la piel en los
// lados y la nuca (como «tufts») y encima mechones afilados, curvados sobre el
// cráneo, que nacen de un remolino atrás y caen en capas: los de adelante bajan
// a la frente con largos distintos y puntas sueltas, así el borde de la frente
// no es una línea. Cada mechón lleva userData.mechon (para medir choques con
// pocos puntos).
const _mechonGeo = new Map();
function mechonGeo(len) {
  const k = Math.round(len * 100);
  if (_mechonGeo.has(k)) return _mechonGeo.get(k);
  const pts = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(Math.max(0.001, Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.35 + 0.08)), 0.55) * (1 - 0.75 * u)), u)); }
  const g = new THREE.LatheGeometry(pts, 9);
  g.rotateX(Math.PI / 2); // el eje va en +z (raíz en 0, punta en 1)
  // Curvado sobre el cráneo (radio ~0.5): la punta baja hacia la cabeza.
  const p = g.attributes.position;
  // Ancho 0.11 y grosor 0.05 ya puestos (la escala del mesh no aplasta la curva).
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * len; p.setZ(i, z); p.setX(i, p.getX(i) * 0.064); p.setY(i, p.getY(i) * 0.03 + 0.012 - (z * z) / (2 * 0.52)); }
  g.computeVertexNormals();
  _mechonGeo.set(k, g);
  return g;
}
function peloCapas(U, o) {
  const head = U.head;
  const fade = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.95 });
  const base = capaPelo(0.478, Math.PI * 0.3, Math.PI * 0.45, Math.PI * 0.78, fade, 4, { piel: o.skin, pelo: o.color2, banda: 0.24 });
  base.castShadow = true; base.position.set(0, 0, -0.01); head.add(base);
  const mA = mat(o.color, { r: 0.72 }), mB = mat(o.color2, { r: 0.78 });
  let k = 11;
  const rnd = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const V = THREE.Vector3;
  // Remolino arriba y un poco atrás; la raya del flequillo cae hacia la derecha.
  const whorl = new V(0.04, 0.44, -0.16).normalize();
  for (const [lat, n, len, cap] of [[0.2, 4, 0.3, 0], [0.45, 8, 0.34, 0], [0.72, 12, 0.34, 1], [0.98, 15, 0.28, 2], [1.22, 17, 0.2, 3], [1.44, 15, 0.15, 5], [1.62, 12, 0.12, 6]]) {
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + rnd() * 0.35 + cap * 0.21;
      const front = Math.cos(az);
      // Al frente el pelo nace más atrás (frente libre) y en las filas bajas
      // solo hay pelo atrás y a los lados (la cara queda limpia).
      if (cap >= 3 && front > -0.05) continue;
      if (cap >= 5 && front > -0.45) continue;
      if (cap >= 6 && rnd() < 0.3) continue;
      const la = lat + (front > 0.3 ? (front - 0.3) * 0.32 : 0);
      const r = 0.47;
      const pos = new V(Math.sin(az) * Math.sin(la), Math.cos(la), Math.cos(az) * Math.sin(la)).multiplyScalar(r);
      const nrm = pos.clone().normalize();
      // Dirección: lejos del remolino, por la superficie; al frente se va de lado (flequillo).
      const flow = nrm.clone().sub(whorl).addScaledVector(nrm, -nrm.clone().sub(whorl).dot(nrm));
      if (flow.lengthSq() < 1e-4) flow.set(0, 0, 1);
      flow.normalize();
      if (front > 0.4) flow.add(new V(0.45 + (rnd() - 0.5) * 0.3, -0.15, 0)).addScaledVector(nrm, -flow.dot(nrm)).normalize();
      else flow.add(new V((rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.2, 0)).addScaledVector(nrm, -flow.dot(nrm)).normalize();
      const side = new V().crossVectors(nrm, flow).normalize();
      // Largos distintos: al frente unos más largos que otros (puntas sueltas).
      let L = len * (0.75 + rnd() * 0.55);
      if (front > 0.5 && cap <= 2) L *= 0.9 + rnd() * 0.25;
      if (front > 0.5 && cap === 2) L *= 0.75; // la fila más baja del frente no llega a las cejas
      const mat2 = rnd() < 0.3 ? mB : mA;
      const sx = (cap <= 2 ? 1.1 : 0.9) * (0.85 + rnd() * 0.35), sy = 0.85 + rnd() * 0.3, rz = (rnd() - 0.5) * 0.5;
      // (9.ª pasada, auditor v9: al girar a cámara, dos mechones le cruzaban
      // los ojos como una X.) Flequillo siempre por encima de las cejas: en la
      // zona de la cara (|x| < 0.34, z > 0.12 de la cabeza) ningún punto del
      // mechón baja de y 0.25 (cejas en ~0.18). Si baja, se acorta; si ni
      // así, ese mechón no va.
      let m = null;
      for (let tries = 0; tries < 8 && L >= 0.08; tries++, L *= 0.82) {
        const c = new THREE.Mesh(mechonGeo(Math.round(L * 50) / 50), mat2);
        c.position.copy(pos).addScaledVector(nrm, 0.005);
        c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, flow));
        c.scale.set(sx, sy, 1);
        c.rotateZ(rz);
        c.updateMatrix();
        const P = c.geometry.attributes.position, v = new V();
        let ok = true;
        for (let j = 0; j < P.count && ok; j++) {
          v.fromBufferAttribute(P, j).applyMatrix4(c.matrix);
          if (v.z > 0.12 && Math.abs(v.x) < 0.34 && v.y < 0.25) ok = false;
        }
        if (ok) { m = c; break; }
      }
      if (!m) continue;
      m.castShadow = true;
      m.userData.mechon = true;
      head.add(m);
    }
  }
}

// Curva suave por puntos (Hermite con tangentes de Catmull-Rom): sin los
// frenazos que deja una curva con «ease» en cada punto. Arranca quieta y, con
// «golpe», llega con su velocidad (la caída al tatami).
function curva(t, P, golpe = false) {
  const n = P.length;
  if (t <= P[0][0]) return P[0][1];
  if (t >= P[n - 1][0]) return P[n - 1][1];
  const m = P.map((p, i) => (i === 0 ? 0 : i === n - 1 ? (golpe ? (p[1] - P[i - 1][1]) / (p[0] - P[i - 1][0]) : 0) : (P[i + 1][1] - P[i - 1][1]) / (P[i + 1][0] - P[i - 1][0])));
  let i = 0;
  while (t > P[i + 1][0]) i++;
  const h = P[i + 1][0] - P[i][0], s = (t - P[i][0]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * P[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * P[i + 1][1] + (s3 - s2) * h * m[i + 1];
}

// La cámara de esta escena se escribe como debe verse: escenas.js la aleja
// 1.25 veces de su punto de mira (dolly), y aquí se descuenta.
const DOLLY_DOJO = 1.25;

// Dedos: cuatro dedos por mano que se cierran al agarrar (auditor, 4 dic: «las
// manos son mitones»). Nacen del lado de afuera y se doblan hacia la palma.
// Ahora los dedos vienen en toy() (kit.js) para todos los muñecos.
function dedos(U) { return U.dedos; }

export async function dojo(ctx) {
  const { scene, camera } = stage({ top: "#1d120c", bottom: "#3b2416", fog: "#2a1a10", fogNear: 12, fogFar: 28, keyColor: "#ffe0b8", key: 2.5, keyPos: [3, 9, 6], rimColor: "#a77bff", rim: 1.5, rimPos: [-5, 4, -4], hemiTop: "#ffd9b0", hemiBottom: "#3a2414", hemi: 0.5, shadowSize: 7 });
  // Tatami: el área de combate morada llega hasta los alumnos que miran, y el
  // borde es oscuro (detrás del subtítulo solo va algo oscuro).
  const matA = mat("#8f8757", { r: 0.85 }), matB = mat("#837b4d", { r: 0.85 }), matP = mat("#5b35b8", { r: 0.75 }), matP2 = mat("#4f2ea6", { r: 0.75 });
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 6; j++) {
    const inside = Math.abs(i) <= 4 && j >= -2 && j <= 3;
    const tm = at(mesh(G.box(0.98, 0.16, 0.98, 0.05), inside ? ((i + j) % 2 ? matP : matP2) : (i + j) % 2 ? matA : matB), i * 1.0, -0.08, j * 1.0 + 0.5);
    scene.add(tm);
  }
  // Paredes de madera con shoji
  const woodM = mat("#7a4a2a", { r: 0.6 }), paperM = new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffcf8f", emissiveIntensity: 0.45, roughness: 0.9 });
  scene.add(at(mesh(G.box(14, 6, 0.3, 0.05), woodM), 0, 3, -3.8));
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const p = at(new THREE.Group(), i * 2.0, 2.3, -3.6); scene.add(p);
    p.add(mesh(G.box(1.6, 2.6, 0.05, 0.02), paperM));
    for (let k = -1; k <= 1; k++) p.add(at(mesh(G.box(0.05, 2.6, 0.08, 0.01), woodM), k * 0.53, 0, 0.03));
    for (let k = -2; k <= 2; k++) p.add(at(mesh(G.box(1.6, 0.05, 0.08, 0.01), woodM), 0, k * 0.52, 0.03));
  }
  // Estandarte con el logo (7.ª pasada: ya colgado al empezar la escena, no
  // se desenrolla de golpe; y más bajo y más corto: la vara queda por debajo
  // de los 220 px de arriba en todo el dojo). Se mece con el golpe de 15.05 s.
  const banPiv = at(new THREE.Group(), 0.6, 3.72, -3.55); scene.add(banPiv);
  const ban = at(new THREE.Group(), 0, -1.12, 0); banPiv.add(ban);
  ban.add(mesh(G.box(1.42, 2.16, 0.05, 0.02), mat("#2a1d4a", { r: 0.75 })));
  const lg = logo3d(ctx.logo, 1.2); lg.position.z = 0.06; lg.scale.setScalar(0.84); ban.add(lg);
  lg.children.forEach((m) => m.material.color.multiplyScalar(0.8));
  const rod = at(mesh(G.cyl(0.05, 0.05, 1.8, 10), woodM), 0, 0, 0.05); rod.rotation.z = Math.PI / 2; banPiv.add(rod);
  scene.add(at(mesh(new THREE.PlaneGeometry(30, 14), mat("#5a3920", { r: 0.7 })), 0, -0.21, 13.5)).children.at(-1).rotation.x = -Math.PI / 2;
  const antes = scene.children.length;
  decoDojo(scene);
  // Bonsáis a las esquinas; los postes de adelante se van (quedaban en cuadro).
  scene.children.slice(antes).forEach((o) => {
    if (o.isGroup && Math.abs(Math.abs(o.position.x) - 3.8) < 0.01 && Math.abs(o.position.z + 2.9) < 0.01) o.position.set(Math.sign(o.position.x) * 5.2, 0, -3.1);
    if (o.isMesh && Math.abs(o.position.z - 2.5) < 0.01 && Math.abs(Math.abs(o.position.x) - 5.2) < 0.01) o.visible = false;
  });

  // Judokas: el pequeño (cinturón morado) y el grande (judogi azul). El grande
  // mide 1.4 veces al pequeño de cuerpo entero (piernas y torso más largos),
  // no solo de cabeza (auditor, 4 dic).
  const small = toy({ shirt: "#f4f4f6", pants: "#f4f4f6", shoes: "#c98f62", belt: C.purple, gi: C.purple, hairColor: "#231710", skin: "#c98f62", skin2: "#b57a4c" });
  peloCapas(small.userData, { color: "#2a1a11", color2: "#3a2516", skin: "#c98f62" });
  scene.add(small);
  const S = small.userData;
  // (13.ª pasada, auditor v13: «del costado del pequeño sale una barra blanca
  // recta», la solapa de fábrica, una tabla rígida que al doblarse en la
  // carga se despegaba del torso.) El pequeño va sin esa solapa.
  for (const m of [...S.spine.children]) if (m.isMesh && Math.abs(m.rotation.z - 0.35) < 1e-6 && m.position.distanceTo(new THREE.Vector3(0.05, 0.38, 0.3)) < 1e-6) S.spine.remove(m);
  const BIG = 1.32, HIPB = 0.745, PIER = 1.2; // escala, alto de la cadera y largo de las piernas del grande
  const bigRoot = new THREE.Group(); scene.add(bigRoot); // en la cadera; gira sobre z al volar
  // Pelo de mechones con degradado a la nuca (auditor, 4.ª pasada: el «short»
  // era una media esfera, un casco) y solapa azul oscura (la blanca de fábrica
  // se leía como una tabla suelta sobre el gi azul).
  const big = toy({ shirt: "#2f5fd0", pants: "#2f5fd0", shoes: "#e0b088", belt: "#141414", gi: "#141414", lapel: "#1f3f94", hair: "tufts", hairColor: "#1b130e", fadeColor: "#2a1d15", skin: "#e0b088", skin2: "#cf9a72" });
  const B = big.userData;
  // (11.ª pasada, auditor v11: «el pelo del grande le tapa la cara: no se le
  // ven los ojos, parece un casco».) Ningún mechón baja a la zona de la cara:
  // delante de las orejas (z > 0) nada pasa de y 0.31 (las cejas están en
  // ~0.18 y el ojo en 0.05). Si un mechón baja, se acorta; si ni así, no va.
  {
    const cuenta = new Map();
    B.head.children.forEach((m) => { if (m.isMesh) cuenta.set(m.geometry, (cuenta.get(m.geometry) || 0) + 1); });
    const geoM = [...cuenta.entries()].sort((x, y) => y[1] - x[1])[0][0];
    const v = new THREE.Vector3();
    const baja = (m) => { m.updateMatrix(); const P = m.geometry.attributes.position; for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j).applyMatrix4(m.matrix); if (v.z > 0.0 && v.y < 0.31) return true; } return false; };
    for (const m of [...B.head.children]) {
      if (!m.isMesh || m.geometry !== geoM) continue;
      let k = 0;
      while (baja(m) && k < 8) { m.scale.z *= 0.82; k++; }
      if (baja(m)) B.head.remove(m);
    }
  }
  for (const s of [-1, 1]) {
    const L = B.legs[s], thigh = L.hip.children[0], shin = L.knee.children[0], foot = L.knee.children[1];
    thigh.scale.y = PIER; thigh.position.y = -0.16 * PIER; L.knee.position.y = -0.3 * PIER;
    shin.scale.y = PIER; shin.position.y = -0.1 * PIER; foot.position.y = -0.25 * PIER;
  }
  B.hips.position.y = HIPB; B.spine.scale.setScalar(1.08); B.head.scale.setScalar(0.78);
  big.scale.setScalar(BIG); big.rotation.y = -Math.PI / 2; big.position.y = -HIPB * BIG; bigRoot.add(big);
  const dS = dedos(S), dB = dedos(B);
  // Mangas largas del judogi: el antebrazo va de tela (como un gi de verdad),
  // así cada mano que agarra la manga cierra sobre tela y no sobre piel.
  for (const U of [S, B]) for (const s of [-1, 1]) {
    const A = U.arms[s], tela = A.sh.children[0].material;
    A.el.add(mesh(G.sph(0.118, 20), tela), at(mesh(G.cyl(0.118, 0.124, 0.22, 20), tela), 0, -0.11, 0));
  }
  // Sombras de contacto bajo los pies (discos oscuros suaves).
  const sombraM = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.35, depthWrite: false });
  const sombra = (r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), sombraM.clone()); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; scene.add(m); return m; };
  const shS = sombra(0.42), shB = sombra(0.66);

  // Alumnos sentados en seiza al borde del tatami, de espaldas: llenan la
  // parte de abajo del cuadro, siguen la pelea con la cabeza y reaccionan a la
  // caída.
  // (7.ª pasada: con siete en fila, alguno quedaba partido por el borde en
  // los planos quietos.) Tres alumnos puestos donde la cámara los ve enteros:
  // dos en el plano del saludo y el agarre (14.8 a 19.4) y uno en el de la
  // caída (20.9 a 22.7); entre los dos planos entran y salen con el paneo.
  // (8.ª pasada, auditor v8: dos tenían el pelo liso de una pieza, «de casco».)
  // Los tres llevan el pelo de mechones de kit (el mismo de Junior), cada uno
  // con su color y su degradado a la nuca.
  const alumnos = [[1.62, 6.3, "#e2b33c", "#2a1a12", "#3a281c"], [2.4, 6.32, "#ff7a2a", "#4a2c18", "#5a3a24"], [-0.05, 6.42, "#2fa36b", "#1d140e", "#2a1d15"]].map(([x, z, belt, hc, fc], i) => {
    const k = toy({ shirt: "#e4e4ea", pants: "#e4e4ea", shoes: "#c98f62", belt, gi: belt, hair: "tufts", hairColor: hc, fadeColor: fc, skin: i % 2 ? "#c98f62" : "#e0b088", skin2: "#b57a4c" });
    k.scale.setScalar(0.5); k.position.set(x, 0, z); k.rotation.y = Math.PI;
    scene.add(k);
    return { k, U: k.userData, x, ph: i * 0.9 };
  });

  // Anillo, polvo y chispas bajos alrededor de la caída.
  const ring = mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(1.4), transparent: true, depthWrite: false }), false);
  ring.rotation.x = Math.PI / 2; scene.add(ring);
  const dustL = polvo(40, "#e8dcc0", 91, 0.14), dustR = polvo(40, "#e8dcc0", 92, 0.14); scene.add(dustL, dustR);
  const sp = sparkles(14, "#e6d4ff", 0.07, 5); scene.add(sp);
  // Flecha del impulso (7.ª pasada): arco más bajo y más estrecho, siempre
  // dentro del cuadro y por debajo de los 220 px de arriba.
  const arrow = tuboLuz([new THREE.Vector3(1.75, 2.35, -0.6), new THREE.Vector3(1.05, 3.12, -0.7), new THREE.Vector3(-0.1, 3.3, -0.7), new THREE.Vector3(-1.2, 2.72, -0.6), new THREE.Vector3(-1.85, 1.65, -0.5)], C.lilac, 0.035);
  scene.add(arrow);

  // Brazo de dos huesos: lleva la mano al punto T con el codo hacia «pole».
  const V3 = THREE.Vector3, Q = THREE.Quaternion;
  const wp = (o) => o.getWorldPosition(new V3());
  const DOWN = new V3(0, -1, 0);
  function alcanzar(A, T, pole) {
    A.sh.parent.updateWorldMatrix(true, false);
    A.sh.updateWorldMatrix(false, true);
    const Sp = wp(A.sh), Ep = wp(A.el), Hp = wp(A.hand);
    const L1 = Sp.distanceTo(Ep), L2 = Ep.distanceTo(Hp);
    const toT = T.clone().sub(Sp); let d = toT.length();
    d = clamp(d, Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.995);
    const dir = toT.normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const n = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const El = Sp.clone().add(dir.clone().multiplyScalar(a)).add(n.multiplyScalar(h));
    const Hd = Sp.clone().add(dir.clone().multiplyScalar(d));
    const pq = A.sh.parent.getWorldQuaternion(new Q());
    const u = El.clone().sub(Sp).normalize().applyQuaternion(pq.clone().invert());
    A.sh.quaternion.setFromUnitVectors(DOWN, u);
    A.sh.updateWorldMatrix(false, false);
    const sq = A.sh.getWorldQuaternion(new Q());
    const f = Hd.clone().sub(El).normalize().applyQuaternion(sq.invert());
    A.el.quaternion.setFromUnitVectors(DOWN, f);
    A.sh.updateWorldMatrix(false, true);
  }
  // Ajuste fino: baja o sube el muñeco hasta que el pie más bajo toque el piso.
  const caja = new THREE.Box3();
  function plantar(U, mover) {
    let lo = 9;
    for (const s of [-1, 1]) { U.legs[s].knee.updateWorldMatrix(true, true); caja.setFromObject(U.legs[s].knee.children[1]); lo = Math.min(lo, caja.min.y); }
    mover(-lo);
  }

  // Momentos (voz del 4 dic): «Why» 14.94, «judo?» 15.25, «In» 16.06,
  // «biggest» 17.17, «fighter» 17.63, «win» 18.71, «turns» 19.46,
  // «opponent's» 20.13, «momentum» 20.44, «advantage» 21.49, «does» 22.17.
  // Efectos de mezcla.py: golpe 15.05, soplido 15.95 y 19.25, caída 20.83.
  const HY_LAND = 0.45;
  // Esferas que envuelven cada parte del muñeco (para que nadie atraviese a
  // nadie). «sin» deja afuera partes: "manos" (antebrazos y manos), "brazoD"
  // (el brazo derecho entero, el de la manga), "brazos".
  const HEADR = 0.5; // la cabeza (sin el pelo: el pelo lo mide penB punto a punto)
  function esferas(U, legY, sin = "") {
    const L = [[U.head, [0, 0.03, 0.02], HEADR], [U.spine, [0, 0.12, 0], 0.36], [U.spine, [0, 0.5, 0], 0.36], [U.hips, [0, -0.02, 0], 0.32]];
    for (const s of [-1, 1]) {
      const fuera = sin === "brazos" || (sin === "brazoD" && s === 1);
      if (!fuera) L.push([U.arms[s].sh, [0, 0, 0], 0.12], [U.arms[s].sh, [0, -0.15, 0], 0.12], [U.arms[s].sh, [0, -0.3, 0], 0.12]);
      if (!fuera && sin !== "manos") L.push([U.arms[s].el, [0, -0.14, 0], 0.1], [U.arms[s].hand, [0, 0, 0], 0.115]);
      L.push([U.legs[s].hip, [0, -0.06 * legY, 0], 0.15], [U.legs[s].hip, [0, -0.26 * legY, 0], 0.15], [U.legs[s].knee, [0, 0, 0], 0.14], [U.legs[s].knee, [0, -0.12 * legY, 0], 0.14], [U.legs[s].knee, [0, -0.25 * legY, 0.06], 0.14], [U.legs[s].knee, [0, -0.25 * legY, 0.18], 0.1]);
    }
    return L.map(([o, c, r]) => ({ o, c: new V3(...c), r0: r, r: 0 }));
  }
  const _s = new V3();
  const escalar = (L) => { L.forEach((e) => { e.o.updateWorldMatrix(true, false); e.r = e.r0 * e.o.getWorldScale(_s).x; }); return L; };
  small.updateWorldMatrix(true, true); big.updateWorldMatrix(true, true);
  const esS = escalar(esferas(S, 1)), esSm = escalar(esferas(S, 1, "manos")), esSc = escalar(esferas(S, 1, "brazos"));
  const esSb = esSc.slice(1, 4); // espalda y cadera del pequeño
  const esB = escalar(esferas(B, PIER)), esBm = escalar(esferas(B, PIER, "brazoD")), esBc = escalar(esferas(B, PIER, "brazos"));
  const _a = new V3(), _b = new V3();
  // Cuánto se meten uno en el otro (>0 = se tocan, <0 = distancia) y en qué
  // dirección (del pequeño al grande, en el plano de la pelea).
  function choque(A, Bs) {
    let worst = -9; const dir = new V3();
    for (const a of A) { a.o.localToWorld(_a.copy(a.c));
      for (const b of Bs) { b.o.localToWorld(_b.copy(b.c)); const d = _a.distanceTo(_b); const pen = a.r + b.r - d; if (pen > worst) { worst = pen; dir.copy(_b).sub(_a); } } }
    dir.z = 0; if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0); dir.normalize();
    return { pen: worst, dir };
  }
  // ---- agarres sin atravesar ----
  // Colisionadores de cada muñeco (cápsulas, esferas, cilindros y cajas, en el
  // espacio de cada pieza). Los mechones de pelo no cuentan: los cubre el cráneo.
  function colisionadores(root) {
    const L = [];
    root.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry, P = g.parameters || {};
      if (g.type === "CapsuleGeometry") L.push({ m, k: 0, r: P.radius, h: P.length / 2 });
      else if (g.type === "SphereGeometry" && P.radius < 0.99 && P.thetaLength >= Math.PI - 0.01 && P.phiLength >= Math.PI * 2 - 0.01) L.push({ m, k: 1, r: P.radius });
      else if (g.type === "CylinderGeometry") { const f = Math.cos(Math.PI / P.radialSegments); L.push({ m, k: 2, r: Math.max(P.radiusTop, P.radiusBottom), rt: P.radiusTop * f, rb: P.radiusBottom * f, h: P.height / 2 }); }
      else if (P.width !== undefined) { g.computeBoundingBox(); const b = g.boundingBox; L.push({ m, k: 3, c: b.getCenter(new V3()), e: b.getSize(new V3()).multiplyScalar(0.5) }); }
    });
    // (10.ª pasada) Las piezas de la mano se marcan: entre las manos de los dos
    // queda aire visible (MANO_AIRE); con la ropa, contacto sin meterse.
    const manos = Object.values(root.userData.arms).map((A) => A.hand);
    L.forEach((c) => { c.inv = new THREE.Matrix4(); c.sc = 1; c.smin = 1; c.smax = 1; let o = c.m; while (o && !c.mano) { c.mano = manos.includes(o); o = o.parent; } });
    return L;
  }
  const colS = colisionadores(small), colB = colisionadores(big);
  // La cabeza del grande con sus mechones, como una sola esfera.
  // (centrada un poco arriba: los mechones; abajo manda el cráneo).
  const centroPelo = at(new THREE.Object3D(), 0, 0.08, -0.02); B.head.add(centroPelo);
  const cabezaB = { m: centroPelo, k: 1, r: 0.56, inv: new THREE.Matrix4(), sc: 1 };
  // (10.ª pasada, auditor v10: dedos metidos 2 a 3 cm en la manga.) Con
  // escalas distintas por eje (palma, torso aplanado) la distancia medida en el
  // espacio de la pieza se pasa al mundo del lado seguro: afuera con la escala
  // menor, adentro con la mayor (nunca dice «afuera» si está adentro).
  const _sv = new V3();
  const preparar = (L) => L.forEach((c) => { c.inv.copy(c.m.matrixWorld).invert(); const e = c.m.matrixWorld.elements; const sx = _sv.set(e[0], e[1], e[2]).length(), sy = _sv.set(e[4], e[5], e[6]).length(), sz = _sv.set(e[8], e[9], e[10]).length(); c.smin = Math.min(sx, sy, sz); c.smax = Math.max(sx, sy, sz); c.sc = c.smax; });
  const _q3 = new V3();
  let SEGURO = false; // las manos se miden del lado seguro; los cuerpos, como antes
  function distancia(c, p) {
    const q = _q3.copy(p).applyMatrix4(c.inv);
    let d;
    if (c.k === 0) d = Math.hypot(q.x, q.y - clamp(q.y, -c.h, c.h), q.z) - c.r;
    else if (c.k === 1) d = q.length() - c.r;
    else if (c.k === 2) { const rr = c.rt !== undefined ? lerp(c.rb, c.rt, clamp((q.y + c.h) / (2 * c.h))) : c.r; const dx = Math.hypot(q.x, q.z) - rr, dy = Math.abs(q.y) - c.h; d = Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); }
    else { const dx = Math.abs(q.x - c.c.x) - c.e.x, dy = Math.abs(q.y - c.c.y) - c.e.y, dz = Math.abs(q.z - c.c.z) - c.e.z; d = Math.min(Math.max(dx, dy, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)); }
    return d * (!SEGURO ? c.sc : d > 0 ? c.smin : c.smax);
  }
  // Puntos de muestra de una mano: palma, pulgar y los cuatro dedos (con su radio).
  // (10.ª pasada) Puntos sobre la superficie real de la palma (elipsoide), el
  // pulgar y las dos falanges de cada dedo (antes la palma era una esfera más
  // grande que la mano, que quedaba flotando, y la punta de los dedos no se
  // medía y se metía en la tela).
  const DIRS = [];
  // 98 direcciones (cuadrícula de 5 por eje sobre un cubo, llevada a la
  // esfera): entre dos muestras la palma no deja pasar un borde de la tela.
  for (const x of [-1, -0.5, 0, 0.5, 1]) for (const y of [-1, -0.5, 0, 0.5, 1]) for (const z of [-1, -0.5, 0, 0.5, 1]) if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === 1) DIRS.push(new V3(x, y, z).normalize().multiplyScalar(0.115));
  function puntosMano(A, conDedos) {
    const H = A.hand, sc = H.getWorldScale(_s).x, out = [];
    const palma = H.children[0];
    for (const d of DIRS) out.push([palma.localToWorld(d.clone()), 0.006 * sc]);
    const th = H.children[1], Lt = th.geometry.parameters.length / 2;
    for (const y of [-Lt, -Lt / 2, 0, Lt / 2, Lt]) out.push([th.localToWorld(new V3(0, y, 0)), th.geometry.parameters.radius * 1.02 * sc]);
    if (conDedos) for (let i = 2; i < H.children.length; i++) for (const f of [H.children[i].children[0], H.children[i].children[1].children[0]]) { const L = f.geometry.parameters.length / 2, rf = f.geometry.parameters.radius * 1.02; for (const y of [-L, -L / 2, 0, L / 2, L]) out.push([f.localToWorld(new V3(0, y, 0)), rf * sc]); }
    return out;
  }
  const MANO_AIRE = 0.015, HOLGURA = 0.001; // aire entre manos; holgura mínima con la ropa
  function penetra(pts, cols) {
    let w = -9;
    SEGURO = true;
    // Un brazo no se mide contra las manos del otro: si una mano toma esa
    // manga, la que se cuida de no entrar es la mano (si no, el brazo huiría
    // del agarre).
    for (const [p, r, brazo] of pts) for (const c of cols) { if (brazo && c.mano) continue; const d = r - distancia(c, p) + (c.mano ? MANO_AIRE : 0); if (d > w) w = d; }
    SEGURO = false;
    return w;
  }
  // Gira la mano sobre el eje del antebrazo para que la palma mire hacia «dir».
  function rolar(A, s, dir, w) {
    A.hand.rotation.set(0, 0, 0);
    const d = dir.clone().applyQuaternion(A.el.getWorldQuaternion(new Q()).invert());
    A.hand.rotation.y = Math.atan2(s * d.z, -s * d.x) * w;
    A.hand.updateWorldMatrix(true, true);
  }
  // Agarre: la mano de U (lado s) va al punto P de la tela (n = normal hacia
  // afuera), la palma mira a la tela y los dedos se cierran hasta tocarla, sin
  // entrar. «w» mezcla desde donde estaba la mano.
  function agarrar(U, s, P, n, pole, cols, w, rest, kMax = 0.95) {
    if (w <= 0) return;
    const A = U.arms[s];
    A.sh.updateWorldMatrix(true, true);
    const rH = 0.115 * A.hand.getWorldScale(_s).x;
    preparar(cols);
    const poner = (off, extra, k) => {
      alcanzar(A, rest.clone().lerp(P.clone().addScaledVector(n, off), w).addScaledVector(n, extra), pole);
      rolar(A, s, n.clone().negate(), w);
      U.dedos[s](k); A.hand.updateWorldMatrix(false, true);
      return penetra(puntosMano(A, true), cols);
    };
    // (10.ª pasada) Contacto sin meterse: la mano queda a HOLGURA de la tela
    // (antes se aceptaban 2 mm adentro, y la punta de los dedos no se medía).
    let off = rH * 0.92;
    for (let it = 0; it < 12; it++) { const pen = poner(off, 0, 0.15); if (pen <= -HOLGURA) break; off += pen + HOLGURA + 0.002; }
    let k = 0.15;
    for (let kk = kMax; kk >= 0.15; kk -= 0.05) { if (poner(off, 0, kk) <= -HOLGURA) { k = kk; break; } }
    // Ya cerrada, la mano se acerca hasta tocar la tela (queda a HOLGURA).
    for (let vuelta = 0; vuelta < 2; vuelta++) {
      for (let it = 0; it < 10; it++) { const pen = poner(off, 0, k); const d = -(pen + HOLGURA); if (d < 0.0008) break; if (poner(off - d, 0, k) <= -HOLGURA) off -= d; else if (poner(off - d / 2, 0, k) <= -HOLGURA) off -= d / 2; else if (poner(off - d / 4, 0, k) <= -HOLGURA) off -= d / 4; else break; }
      for (let kk = k + 0.05; kk <= kMax + 1e-6; kk += 0.05) { if (poner(off, 0, kk) <= -HOLGURA) k = kk; else break; }
    }
    // A medio camino tampoco: si al mezclar un dedo toca, se abre un poco más
    // y, si aun así toca (la mano viene de donde estaba), se aparta de la tela.
    let kf = lerp(0.3, k, w), extra = 0;
    for (let it = 0; it < 24; it++) { const pen = poner(off, extra, kf); if (pen <= -HOLGURA) break; if (kf > 0) kf = Math.max(0, kf - 0.1); else extra += pen + HOLGURA + 0.002; }
  }
  // Brazo (manga y antebrazo con su tela), como esferas sobre el eje.
  function puntosBrazo(A) {
    const sc = A.sh.getWorldScale(_s).x, out = [];
    for (const y of [-0.06, -0.14, -0.22, -0.3]) out.push([A.sh.localToWorld(new V3(0, y, 0)), 0.112 * sc, true]);
    for (const y of [0, -0.07, -0.14, -0.2]) out.push([A.el.localToWorld(new V3(0, y, 0)), 0.125 * sc, true]);
    return out;
  }
  // Red de seguridad: si una mano o un brazo (agarre o no) queda metido en el
  // otro, la mano se aparta por el camino más corto (gradiente medido) y el
  // brazo la sigue, sin cambiar el lado del codo.
  function despegar(U, s, cols) {
    const A = U.arms[s];
    preparar(cols);
    const pts = () => { A.hand.updateWorldMatrix(true, true); return penetra(puntosMano(A, true).concat(puntosBrazo(A)), cols); };
    for (let it = 0; it < 14; it++) {
      const pen = pts(); if (pen <= -HOLGURA) return;
      const H0 = wp(A.hand), pole = wp(A.el).sub(wp(A.sh)), g = new V3();
      for (const [i, e] of [[0, new V3(0.01, 0, 0)], [1, new V3(0, 0.01, 0)], [2, new V3(0, 0, 0.01)]]) { alcanzar(A, H0.clone().add(e), pole); g.setComponent(i, (pts() - pen) / 0.01); }
      if (g.lengthSq() < 1e-8) g.set(0, 1, 0);
      alcanzar(A, H0.clone().addScaledVector(g.normalize(), -(pen + HOLGURA + 0.003)), pole);
    }
  }
  // Aire en pantalla entre manos (11.ª pasada). Siluetas aproximadas por los
  // puntos de muestra de cada mano con su radio, proyectados con la cámara
  // final (escenas.js la aleja DOLLY_DOJO de su punto de mira).
  const AIRE_PX = 6, AIRE_CARGA = 7; // px (7 px ≈ 2.5 cm a esta distancia)
  const camF = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 100);
  const _pp = new V3();
  function aPantalla(L) {
    const tg = camera.userData.tg || new V3();
    camF.position.copy(camera.position).sub(tg).multiplyScalar(DOLLY_DOJO).add(tg); camF.fov = camera.fov; camF.updateProjectionMatrix(); camF.lookAt(tg); camF.updateMatrixWorld(true);
    const f = 960 / Math.tan((camF.fov * Math.PI) / 360);
    return L.map(([p, r]) => { const d = _pp.copy(p).applyMatrix4(camF.matrixWorldInverse).z; _pp.copy(p).project(camF); return [(_pp.x + 1) * 540, (1 - _pp.y) * 960, (r * f) / Math.max(0.1, -d)]; });
  }
  function aireEnPantalla(A, otras) {
    const P = aPantalla(puntosMano(A, true)); let m = 1e9;
    for (const B2 of otras) for (const q of aPantalla(puntosMano(B2, true))) for (const p of P) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1]) - p[2] - q[2]);
    return m;
  }
  function apartarEnPantalla(A, otras, aire = AIRE_PX) {
    A.hand.updateWorldMatrix(true, true);
    for (let it = 0; it < 16; it++) {
      const m = aireEnPantalla(A, otras); if (m >= aire) return;
      // Hacia afuera: del centro de las otras manos a esta, en el plano de la pantalla (y un poco hacia abajo).
      const c = new V3(); otras.forEach((B2) => c.add(wp(B2.hand))); c.multiplyScalar(1 / otras.length);
      const H0 = wp(A.hand), dir = H0.clone().sub(c);
      const vista = H0.clone().sub(camF.position).normalize();
      dir.addScaledVector(vista, -dir.dot(vista)); dir.y -= 0.3 * dir.length(); dir.normalize();
      const pole = wp(A.el).sub(wp(A.sh));
      alcanzar(A, H0.addScaledVector(dir, 0.012 + Math.max(0, aire - m) * 0.002), pole);
      A.hand.updateWorldMatrix(true, true);
    }
  }
  // Punto de agarre sobre un tramo de brazo (eje de la pieza «o», a la altura y
  // local), del lado que mira hacia «hacia».
  function sobreBrazo(o, y, r, hacia) {
    o.updateWorldMatrix(true, false);
    const a = o.localToWorld(new V3(0, y, 0)), ax = o.localToWorld(new V3(0, y - 0.1, 0)).sub(a).normalize();
    const n = hacia.clone().sub(a); n.addScaledVector(ax, -n.dot(ax)).normalize();
    return { P: a.addScaledVector(n, r * o.getWorldScale(_s).x), n };
  }

  // Puntos de la superficie de la cabeza del pequeño (con el pelo), en el
  // espacio de la cabeza: para que el pelo tampoco entre en el grande.
  const puntosCabeza = [];
  small.updateWorldMatrix(true, true);
  {
    const inv = S.head.matrixWorld.clone().invert();
    S.head.traverse((m) => {
      if (!m.isMesh || m.geometry.type === "CircleGeometry") return;
      const pos = m.geometry.attributes.position, mm = inv.clone().multiply(m.matrixWorld);
      for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / (m.userData.mechon ? 9 : 160)))) { const q = new V3().fromBufferAttribute(pos, i).applyMatrix4(mm); if (q.length() > 0.44) puntosCabeza.push(q); }
    });
  }
  // Partes duras del grande (cuerpo y cabeza con pelo; los brazos los
  // resuelven los agarres) contra la cabeza y el torso del pequeño.
  const durosB = colB.filter((c) => !B.arms[-1].sh.getObjectById(c.m.id) && !B.arms[1].sh.getObjectById(c.m.id)).concat([cabezaB]);
  function penB() {
    small.updateWorldMatrix(true, true); big.updateWorldMatrix(true, true); preparar(durosB);
    const hs = S.head.getWorldScale(_s).x;
    const pts = [[S.head.localToWorld(new V3(0, 0, 0)), 0.45 * hs], ...puntosCabeza.map((q) => [S.head.localToWorld(q.clone()), 0.01]), [S.spine.localToWorld(new V3(0, 0.55, 0)), 0.3], [S.spine.localToWorld(new V3(0, 0.25, 0)), 0.3]];
    let pen = -9;
    for (const [p, r] of pts) for (const c of durosB) { const d = r - distancia(c, p); if (d > pen) pen = d; }
    return pen;
  }
  // Cuánto hay que subir (o bajar, si debe quedar apoyado) al grande para que
  // apenas toque al pequeño.
  function medirAlto(contacto) {
    const y0 = bigRoot.position.y;
    const f = (dy) => { bigRoot.position.y = y0 + dy; return penB(); };
    let dy = 0;
    if (f(0) > 0.002) { while (dy < 2.5 && f(dy) > 0.002) dy += 0.03; let lo = dy - 0.03; for (let k = 0; k < 5; k++) { const m = (lo + dy) / 2; if (f(m) > 0.002) lo = m; else dy = m; } }
    else if (contacto) { while (dy > -0.45 && f(dy - 0.03) <= 0.002) dy -= 0.03; }
    bigRoot.position.y = y0;
    return contacto ? dy : Math.max(0, dy);
  }
  let tablaAlto = null;
  const ALTO_PASO = 1 / 60;
  function elevacion(t) {
    if (!tablaAlto) return [0, 0];
    const x = (t - T0A) / ALTO_PASO, i = Math.floor(x), f = x - i;
    const a = tablaAlto[clamp(i, 0, tablaAlto.length - 1)], b = tablaAlto[clamp(i + 1, 0, tablaAlto.length - 1)];
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  }

  // (6.ª pasada: el giro del pequeño dura 0.55 s, de 18.95 a 19.5; antes eran
  // 180° en 0.3 s. El agarre llega antes, en 18.7.)
  const T = { ban: 14.95, bow: 15.15, guard: 16.05, adj: 16.75, flex: 16.95, run: 17.75, grip: 18.7, giro0: 18.45, turn: 18.95, load: 19.5, off: 20.2, land: 20.83, suelta: 19.84, up: 21.05, bow2: 21.75 };
  const T0A = T.grip - 0.45; // desde aquí la distancia entre los dos sale de una tabla suave (ver abajo)
  const SX0 = 0.75, BX0 = 3.15; // 8.ª pasada: más separados en el saludo (las cabezas se tocaban)
  // Agarre: YG_B/YG_S = alto del agarre en el antebrazo del otro (0 = codo,
  // -0.3 = muñeca; 6.ª pasada: cerca del puño, lejos de la cara del pequeño);
  // SEP = corrección de la distancia de llegada; YS_DIR < 0 = el pequeño toma
  // la manga por debajo (su mano queda baja, lejos de su boca).
  const YG_B = -0.03, YG_S = -0.2, SEP = -0.25, YS_DIR = 0.3, SL_Z = 0.9;
  // (11.ª pasada, auditor v11: las manos de los dos, del mismo color de piel,
  // se juntaban y no se veía quién agarraba qué.) En la carga el pequeño toma
  // la manga del grande a media manga (YG_C), lejos de la mano del grande.
  const YG_C = 0.0;
  const YG_SH = -0.2; // la mano de adelante: en la manga, arriba del codo (13.ª)
  const LAP = [-0.05, 0.3, 0.27, -0.2, 0.1]; // punto de la solapa (espacio del torso del grande) y su normal (x, y)

  // Cámara: dónde mirar y desde dónde (como se verá, ya con el dolly descontado).
  function ponCamara(t) {
    const tg = key(t, [[14.8, [1.75, 0.3, 0.6]], [16.4, [1.88, 0.3, 0.6], E.inOutSine], [18.9, [1.92, 0.3, 0.6], E.inOutSine], [19.45, [1.5, 0.45, 0.6], E.inOut],
      [20.45, [-0.45, 0.5, 0.6], E.inOutSine], [21.05, [-1.0, 0.4, 0.6], E.inOutSine], [22.7, [-0.9, 0.35, 0.6], E.inOut]]);
    // (8.ª pasada: el proyectado caía cortado por el borde izquierdo.) La
    // cámara acompaña la caída más a la izquierda y un poco más abierta.
    const d = key(t, [[14.8, 9.4], [16.4, 9.2], [18.9, 9.0], [19.45, 9.4, E.inOut], [20.45, 11.5, E.inOutSine], [21.05, 11.5, E.inOutSine], [22.7, 11.3, E.inOut]]);
    // (13.ª pasada, auditor v13: en 20.0 a 20.2 un alumno quedaba cortado por
    // el borde derecho.) Medido: abrir el encuadre un 5 % lo deja cortado más
    // tiempo (de 20.0 a 20.5), porque el paneo lo lleva al borde igual y más
    // despacio en pantalla. Al revés, cerrándolo un 6 % el alumno sale del
    // cuadro más rápido y ya no está en 20.2 (el proyectado sigue a más de
    // 130 px del borde izquierdo).
    const abre5 = 1 - 0.06 * seg(t, 19.6, 19.95, E.inOutSine) * (1 - seg(t, 20.2, 20.5, E.inOutSine));
    const hgt = key(t, [[14.8, 2.45], [19.45, 2.5], [20.45, 3.0, E.inOutSine], [21.05, 2.6, E.inOutSine], [22.7, 2.45, E.inOut]]);
    const [sx, sy] = shake(t, T.land, 0.08, 0.5);
    const tgt = new V3(tg[0] + sx * 0.3, tg[1], tg[2]);
    const pos = new V3(tg[0] + sx, hgt + sy, tg[2] + d * abre5);
    pos.sub(tgt).multiplyScalar(1 / DOLLY_DOJO).add(tgt);
    camera.position.copy(pos);
    camera.lookAt(tgt);
    camera.fov = 50;
    camera.updateProjectionMatrix();
  }

  function update(t, medir = false) {
    // ---- cámara primero ----
    ponCamara(t);

    // ---- estandarte ----
    banPiv.rotation.x = Math.sin(clamp((t - T.ban - 0.1) / 1.6) * Math.PI * 3) * 0.035 * (1 - clamp((t - T.ban - 0.1) / 1.6));

    // ---- el pequeño ----
    const br = Math.sin(t * 2.3); // respiración
    const bow = 0.85 * Math.sin(clamp((t - T.bow) / 0.85) * Math.PI);
    const guard = seg(t, T.guard, T.guard + 0.35, E.outBack) * (1 - seg(t, T.grip - 0.3, T.grip));
    const bote = Math.sin((t - T.guard) * 7.2) * guard * (1 - seg(t, 18.1, 18.4)); // rebota en la punta de los pies
    // Paso de ajuste (16.75): adelanta el pie izquierdo y el derecho lo sigue.
    const ajK = seg(t, T.adj, T.adj + 0.42, E.inOut), ajL = Math.sin(clamp((t - T.adj) / 0.24) * Math.PI), ajR = Math.sin(clamp((t - T.adj - 0.18) / 0.24) * Math.PI);
    // Se planta cuando el grande carga: baja la cadera y abre las manos.
    const planta = seg(t, 18.05, 18.55, E.inOut) * (1 - seg(t, T.grip, T.grip + 0.25));
    const reach = seg(t, T.grip - 0.3, T.grip, E.out);
    // (10.ª pasada, auditor v10: de perfil a frente en menos de 0.4 s.) Gira
    // durante el agarre: 180° en 1.05 s (de perfil a frente en 0.53 s), con
    // arranque y frenado suaves.
    const turn = seg(t, T.giro0, T.load, E.inOutSine);
    // Entra con las rodillas dobladas (carga) y se estira para levantarlo.
    const carga = seg(t, T.turn + 0.05, T.load + 0.05, E.out) * (1 - seg(t, T.load + 0.12, 20.05, E.inOut));
    const tira = seg(t, T.load, 20.15, E.inOut) * (1 - seg(t, 20.95, 21.25, E.inOut));
    const rise = seg(t, T.up, T.up + 0.45, E.inOut);
    const bow2 = Math.sin(clamp((t - T.bow2) / 0.65) * Math.PI);
    // Al soltar, remata el tirón: puños cerrados que bajan hacia su pecho
    // (se lee que él tiró al grande, no que se agachó).
    const tiron = seg(t, T.suelta, T.suelta + 0.35, E.inOut) * (1 - seg(t, 20.85, 21.35, E.inOut));
    const paso = 1 - seg(t, 15.95, 16.4, E.inOut), pasoK = Math.sin(clamp((t - 15.95) / 0.45) * Math.PI);
    const sx0 = SX0 - 0.3 * paso + 0.14 * ajK + 0.12 * seg(t, T.grip - 0.35, T.grip, E.inOut);
    // Grande: dónde está su cadera en x antes de volar.
    const GRIPX = SX0 + 0.26 + 0.95 + SEP; // cerca: con estos brazos cortos, las manos llegan a la tela
    const runK = seg(t, T.run, T.grip, (k) => k * k * (2.2 - 1.2 * k)); // arranca, acelera, llega con impulso
    // (8.ª pasada) Saluda medio cuerpo más lejos y, al ponerse en guardia, da
    // un paso corto adelante (así los brazos abiertos de 17 s quedan en cuadro).
    let bx = lerp(lerp(BX0, 2.9, seg(t, 16.05, 16.6, E.inOut)), GRIPX, runK);
    bx -= 0.14 * seg(t, T.grip, T.load, E.out); // su impulso lo sigue llevando
    const backX = bx - 0.86; // espalda del pequeño contra su frente
    // Al soltar, el pequeño da un paso atrás (remata el tirón y deja sitio a la caída).
    const atras = seg(t, 20.4, 20.85, E.inOut);
    small.position.set(lerp(sx0, backX, turn) + 0.25 * atras, 0, 0.6);
    small.rotation.y = lerp(Math.PI / 2, -Math.PI / 2, turn);
    const g2 = guard * (1 - turn);
    const abre = Math.sin(Math.PI * clamp((t - T.turn) / 0.45));
    // (12.ª pasada, auditor v12: en 19.9 a 20.1 el pequeño quedaba doblado a
    // 90°, tieso, con brazos y piernas rectos.) Pose de seoi-nage mientras el
    // grande pasa por encima: rodillas dobladas y cadera baja (la espalda se
    // dobla menos), la cadera gira y los codos se doblan tirando hacia abajo.
    const seoi = seg(t, 19.6, 19.85, E.inOut) * (1 - seg(t, 20.3, 20.75, E.inOut));
    small.pose({
      bend: bow * 0.6 + g2 * 0.12 + planta * 0.12 - reach * 0.2 * (1 - turn) + carga * 0.3 + tira * (1.0 - 0.8 * seg(t, T.off - 0.3, 20.4, E.inOut)) - rise * 0.02 + bow2 * 0.35 + br * 0.015 - seoi * 0.3,
      nod: -g2 * 0.08 + reach * 0.12 * (1 - turn) + bow * 0.2 + carga * 0.2 - tira * 0.25 + bow2 * 0.25 + br * 0.01 - seoi * 0.1,
      shLx: -g2 * (0.95 + bote * 0.06) + planta * 0.85 + ajR * 0.2 - tiron * 0.55, shRx: -g2 * (0.85 - bote * 0.06) + planta * 0.8 - ajL * 0.2 - tiron * 0.55,
      // Al girar abre un poco los codos: las manos no rozan su propio gi.
      shLz: g2 * 0.22 + br * 0.025 + 0.1 + abre * 0.35 + tiron * 0.15, shRz: g2 * 0.18 + br * 0.025 + 0.1 + abre * 0.35 + tiron * 0.15,
      elL: -0.3 - g2 * 0.85 + planta * 0.2 - tiron * 1.5 - seoi * 0.7, elR: -0.3 - g2 * 0.75 + planta * 0.2 - tiron * 1.5 - seoi * 0.7,
      hipL: -g2 * 0.3 - planta * 0.25 - carga * 0.75 - tira * 0.2 - bow2 * 0.1 - pasoK * 0.45 - ajL * 0.55 - seoi * 0.55, hipR: g2 * 0.25 - planta * 0.2 - carga * 0.75 - tira * 0.1 - bow2 * 0.1 + pasoK * 0.15 - ajR * 0.4 - seoi * 0.4,
      knL: g2 * 0.42 + planta * 0.35 + carga * 1.15 + tira * 0.25 + pasoK * 0.5 + ajL * 0.8 + seoi * 0.85, knR: g2 * 0.32 + planta * 0.35 + carga * 1.15 + tira * 0.2 + ajR * 0.6 + seoi * 0.7,
      twist: carga * 0.25 + tira * 0.2 + seoi * 0.3, side: Math.sin((t - T.guard) * 3.6) * 0.03 * g2,
      blink: blinkAt(t, 1), smile: 1 + seg(t, T.up, T.up + 0.4) * 0.5, brow: -carga * 0.03 - g2 * 0.02 - planta * 0.03,
      y: 0,
    });
    plantar(S, (dy) => { S.body.position.y = dy + Math.max(0, bote) * 0.035; });
    // (12.ª) Durante la carga y el tirón los puños quedan cerrados (antes la mano se abría al soltar y parecía saludar).
    for (const s of [-1, 1]) dS[s](Math.max(lerp(0.35 * g2 + 0.15, 1, reach) * (1 - seg(t, T.suelta, T.suelta + 0.15)), 0.9 * tiron, 0.95 * seoi));

    // ---- el grande ----
    const brB = Math.sin(t * 1.9 + 1);
    const bowB = 0.85 * Math.sin(clamp((t - T.bow - 0.05) / 0.9) * Math.PI);
    const kamae = seg(t, 16.1, 16.45, E.outBack) * (1 - seg(t, T.flex - 0.05, T.flex + 0.15));
    const flex = seg(t, T.flex, T.flex + 0.3, E.outBack) * (1 - seg(t, T.run - 0.35, T.run));
    const stomp = Math.sin(clamp((t - T.flex - 0.32) / 0.22) * Math.PI);
    const running = t >= T.run && t < T.grip + 0.1;
    const runPh = (t - T.run) * 1.75;
    const rp = running ? walk(runPh, 1.3) : {};
    const runIn = seg(t, T.run, T.run + 0.3) * (1 - seg(t, T.grip - 0.1, T.grip + 0.1));
    // Al cargar estira los dos brazos hacia el pequeño, con los codos doblados.
    const garra = seg(t, T.run + 0.2, T.grip - 0.15, E.inOut) * (1 - 0.5 * seg(t, T.grip - 0.05, T.grip + 0.35, E.inOut)) * (1 - seg(t, T.load, T.load + 0.2));
    const bp = {
      bend: bowB * 0.55 + runIn * 0.2 - flex * 0.12 + brB * 0.02 + kamae * 0.06,
      nod: flex * -0.15 + bowB * 0.2 - runIn * 0.1,
      shLz: flex * 1.35 + 0.1 + kamae * 0.25 + brB * 0.03 + garra * 0.35 + runIn * 0.32, shRz: flex * 1.35 + 0.1 + kamae * 0.25 + brB * 0.03 + garra * 0.35 + runIn * 0.32,
      elL: -0.3 - flex * 1.7 - kamae * 0.9, elR: -0.3 - flex * 1.7 - kamae * 0.9,
      shLx: (rp.shLx ?? 0) * 0.9 * (1 - garra) - kamae * 0.7 - garra * 0.28, shRx: (rp.shRx ?? 0) * 0.9 * (1 - garra) - kamae * 0.6 - garra * 0.28, // (10.ª) brazos más bajos al cargar: la mano no pasa por la cara del pequeño
      hipL: (rp.hipL ?? 0) - runIn * 0.18 - kamae * 0.15, hipR: (rp.hipR ?? 0) - runIn * 0.18 + kamae * 0.1,
      knL: (rp.knL ?? 0) * 1.2 + kamae * 0.2, knR: (rp.knR ?? 0) * 1.2 + kamae * 0.15,
      blink: blinkAt(t, 3), brow: -0.05, smile: 0.7, smileW: 1, y: 0,
    };
    if (running) { bp.elL = lerp(-1.25, -0.95, garra); bp.elR = lerp(-1.25, -0.95, garra); }
    // Pesos del agarre del grande (ver «agarre» abajo). Al agarrar dobla un
    // poco las rodillas (guardia de judo).
    // (10.ª pasada) El pequeño empieza a girar durante el agarre y su brazo
    // izquierdo se va hacia afuera: ese par de agarres (su izquierda en la
    // manga del grande y la derecha del grande en su manga) se suelta antes.
    const kBR = 0; // (10.ª pasada) la derecha del grande no agarra: su manga la toma el pequeño
    // (11.ª pasada, auditor v11: «la mano del pequeño se funde con la manga y la
    // mano del grande: no se ve quién agarra qué».) El grande ya no toma la
    // manga del pequeño (su mano quedaba pegada a la del pequeño, del mismo
    // color): agarra solo el pequeño, en la solapa, y las manos del grande se
    // apartan en pantalla (ver apartarEnPantalla).
    const kBL = 0;
    const kGB = Math.max(kBR, kBL);
    const kumi = seg(t, T.grip - 0.5, T.grip, E.inOut) * (1 - seg(t, T.turn + 0.1, T.load, E.inOut));
    bp.hipL -= 0.38 * kumi; bp.hipR -= 0.38 * kumi; bp.knL += 0.7 * kumi; bp.knR += 0.7 * kumi;
    const flying = t >= T.load;
    // ---- la proyección ----
    // 19.5 a 20.2: el grande se apoya con la panza en la espalda y la cadera
    // del pequeño y gira sobre ella (siempre en contacto: ver «pegado» abajo).
    // 20.2 a 20.83: el pequeño lo sigue tirando de la manga y cae de espaldas.
    const xt = backX; // dónde quedó el pequeño
    // Trayectoria de la cadera del grande, ya libre de choques (medida con las
    // formas reales): sube por la espalda del pequeño, pasa alto por encima,
    // gira de cabeza lejos de su cara y cae de espaldas delante de él.
    // (auditor, 5.ª pasada: en 20.4 a 20.6 el pelo del grande, cabeza abajo,
    // tocaba la cara del pequeño: el arco va ~13 cm más alto y un poco más lejos).
    // (8.ª pasada, auditor v8: en 20.3 la cabeza del grande, boca abajo, pasaba
    // pegada a la cara del pequeño y caía cortada por el borde izquierdo.) Va
    // más despacio mientras el pequeño todavía lo sujeta (hasta ~20.1), el arco
    // sube más y gira la cabeza hacia abajo recién lejos del pequeño; cae más
    // cerca (dentro del cuadro).
    const hx = curva(t, [[T.load, bx], [19.75, xt + 0.85], [20.0, xt + 0.05], [20.12, xt - 0.4], [20.27, xt - 1.35], [20.41, xt - 2.35], [20.53, xt - 2.85], [20.67, xt - 3.12], [T.land, xt - 3.06]]);
    const hy = curva(t, [[T.load, HIPB * BIG], [19.75, 2.0], [20.0, 2.8], [20.12, 3.0], [20.27, 3.25], [20.41, 3.32], [20.53, 3.05], [20.67, 1.9], [T.land, HY_LAND]], true);
    const th = t < T.load ? key(t, [[T.grip, 0], [T.load, 0.25, E.inOut]]) : curva(t, [[T.load, 0.25], [19.75, 0.9], [20.0, 1.55], [20.12, 1.85], [20.27, 2.35], [20.41, 2.85], [20.53, 3.25], [20.67, 4.1], [T.land, 4.71]]);
    const bounce = t > T.land ? Math.sin(clamp((t - T.land) / 0.25) * Math.PI) * 0.06 : 0;
    if (flying) {
      bigRoot.position.set(hx, hy + bounce, 0.6 - 0.12 * Math.sin(clamp((t - T.load) / (T.land - T.load)) * Math.PI));
      bigRoot.rotation.z = th;
      const fk = Math.sin(clamp((t - T.load) / 1.25) * Math.PI);
      // Al pasar de cabeza se hace bolita (barbilla al pecho, rodillas
      // recogidas): se lee como una voltereta y no como un muñeco clavado.
      const bola = 0.3 * Math.exp(-Math.pow((th - Math.PI) / 0.75, 2)); // poco: la barbilla al pecho llevaba la cabeza hacia el pequeño
      Object.assign(bp, {
        bend: 0.25 * (1 - seg(t, T.land - 0.1, T.land + 0.1)) + 0.4 * bola, nod: (t > T.land - 0.15 ? 0.55 - Math.max(0, Math.sin((t - 21.3) * 2.2)) * 0.25 * seg(t, 21.3, 21.6) : -0.25) + 0.45 * bola,
        hipL: -0.35 - 0.9 * fk - 0.45 * bola, hipR: -0.2 - 0.8 * fk - 0.45 * bola, knL: 0.35 + 1.0 * fk + 0.5 * bola, knR: 0.25 + 0.9 * fk + 0.5 * bola,
        // El brazo libre se abre y golpea el tatami al caer (ukemi).
        shLx: -0.4 - 0.8 * fk, shLz: lerp(0.9 + fk * 0.4, 1.25, seg(t, T.land - 0.15, T.land)), elL: -0.2 - 0.5 * fk,

        blink: 0, brow: 0.07, smile: 0.35, smileW: 0.7,
      });
      // (9.ª pasada, auditor v9: en 20.10 a 20.23 la mano del grande, aún
      // tomada, pasaba pegada a la cabeza del pequeño.) El pequeño suelta
      // antes (19.74 a 20.06) y el grande abre los dos brazos en cruz, a la
      // altura de sus hombros, mientras pasa por encima: las manos cruzan
      // por arriba del pelo, con aire, y luego vuelven a la pose de caída.
      const cruz = seg(t, 19.84, 20.12, E.inOut) * (1 - seg(t, 20.3, 20.6, E.inOut));
      Object.assign(bp, {
        shLx: lerp(bp.shLx, 0.05, cruz), shLz: lerp(bp.shLz, 1.55, cruz), elL: lerp(bp.elL, -0.15, cruz),
        shRx: lerp(bp.shRx ?? 0, 0.05, cruz), shRz: lerp(bp.shRz ?? 0.1, 1.55, cruz), elR: lerp(bp.elR ?? -0.3, -0.15, cruz),
      });
    } else {
      const lean = runIn * 0.12 - flex * 0.05;
      bigRoot.rotation.z = th + lean;
      bigRoot.position.set(bx, HIPB * BIG, 0.6);
    }
    big.pose(bp);
    if (!flying) plantar(B, (dy) => { bigRoot.position.y += dy + (running ? Math.abs(Math.sin(runPh * Math.PI * 2)) * 0.06 : 0) + stomp * 0.04; });

    // ---- agarre ----
    const pegado = t >= T.load && t < T.off;
    // (6.ª pasada) Agarre de frente: el pequeño con la izquierda en la manga
    // derecha del grande y la derecha en su solapa; el grande, con las dos
    // manos en las mangas del pequeño junto al puño (con sus brazos cortos y
    // la cabeza grande del pequeño, la solapa le queda fuera de alcance y la
    // manga junto al puño queda a más de 30 cm de la cara). Al girar, el
    // grande suelta y el pequeño le toma las dos muñecas detrás de sus
    // hombros: lo carga a la espalda y tira.
    // (kBR, kBL y kGB están arriba, antes de la pose del grande.)
    const agarrados = (reach > 0 || kGB > 0) && t < T.suelta + 0.35;
    // Nadie atraviesa a nadie. De pie: el grande se queda atrás. En la
    // proyección: el grande queda apoyado (ni se mete ni se separa). Después:
    // pasa por arriba; en el piso, el pequeño da el paso.
    const resolver = () => {
      for (let it = 0; it < 14; it++) {
        small.updateWorldMatrix(true, true); big.updateWorldMatrix(true, true);
        const c = choque(agarrados ? esSc : esS, agarrados ? esBc : esB);
        if (pegado) {
          const cc = choque(esSb, esBc);
          if (c.pen > 0.004) bigRoot.position.addScaledVector(c.dir, Math.min(c.pen + 0.006, 0.12));
          else if (cc.pen < -0.03) bigRoot.position.addScaledVector(cc.dir, Math.max(cc.pen + 0.01, -0.12));
          else break;
          continue;
        }
        if (c.pen <= -0.01) break;
        const m = Math.min(c.pen + 0.012, 0.08);
        if (t < T.load) bigRoot.position.x += m;
        else if (t < T.land - 0.05) bigRoot.position.addScaledVector(c.dir.add(new V3(0, 0.5, 0)).normalize(), m);
        else small.position.x += m;
      }
    };
    // En el aire (de la carga a la caída) la trayectoria manda; solo se ajusta
    // la altura para que quede apoyado sin entrar en el pequeño (ni en su pelo):
    // ese ajuste se mide al armar la escena y se suaviza, así no tiembla.
    if (t >= T0A && t < T.land) {
      if (medir) {
        if (flying) return [0, medirAlto(pegado)];
        const x0 = bigRoot.position.x;
        resolver();
        for (let it = 0; it < 12; it++) { const pen = penB(); if (pen <= 0.003) break; bigRoot.position.x += pen + 0.004; }
        const dx = bigRoot.position.x - x0; bigRoot.position.x = x0;
        return [dx, 0];
      }
      const [ex, ey] = elevacion(t);
      bigRoot.position.x += ex; bigRoot.position.y += ey;
    } else resolver();
    // Y nadie queda bajo el tatami.
    if (flying) { big.updateWorldMatrix(true, true); let lo = 9; for (const e of esB) { e.o.localToWorld(_a.copy(e.c)); lo = Math.min(lo, _a.y - e.r); } if (lo < 0) bigRoot.position.y -= lo; }
    big.updateWorldMatrix(true, true); small.updateWorldMatrix(true, true);

    for (const U of [S, B]) for (const s of [-1, 1]) U.arms[s].hand.rotation.set(0, 0, 0);
    dB[-1](0.3); dB[1](0.3);
    if ((reach > 0 || kGB > 0) && t < T.suelta + 0.35) {
      const giro = small.rotation.y - Math.PI / 2;
      const polo = (x, y, z) => new V3(x, y, z).applyAxisAngle(new V3(0, 1, 0), giro);
      const u = seg(t, T.turn, T.load - 0.05, E.inOut);
      const suelta = 1 - seg(t, T.suelta, T.suelta + 0.32, E.inOut);
      // De frente (antes del giro): el pequeño con la izquierda en la manga
      // derecha del grande y la derecha en su solapa izquierda.
      const wSL1 = reach * (1 - seg(t, T.grip + 0.02, T.grip + 0.24, E.inOut));
      const wSR1 = reach * (1 - seg(t, T.grip + 0.05, T.grip + 0.3, E.inOut));
      // De espaldas (después del giro): el grande baja los brazos hacia
      // atrás de los hombros del pequeño, que le toma las dos muñecas y tira:
      // lo carga a la espalda. Ninguna mano del grande toca al pequeño.
      const kSh = seg(t, T.turn + 0.24, T.load, E.inOut) * suelta;
      const wS2 = seg(t, T.turn + 0.32, T.load + 0.04, E.inOut) * suelta;
      const rB = { 1: wp(B.arms[1].hand), [-1]: wp(B.arms[-1].hand) };
      // Al cambiar de agarre, las manos del pequeño pasan recogidas junto a su pecho.
      const wP = clamp(1 - Math.abs(u - 0.45) / 0.28) * reach;
      if (wP > 0) for (const s of [-1, 1]) alcanzar(S.arms[s], wp(S.arms[s].hand).lerp(S.spine.localToWorld(new V3(0.3 * s, 0.34, 0.42)), wP), polo(0, -1, -0.35 * s));
      const rS = { 1: wp(S.arms[1].hand), [-1]: wp(S.arms[-1].hand) };
      // Punto donde se encuentran (de espaldas): detrás del hombro del
      // pequeño y a su altura (como quien toma las correas de una mochila).
      // Visto desde la cámara queda detrás de la nuca, no encima de la cara
      // ni de la oreja.
      // (8.ª pasada) Mientras el grande pasa por encima, el punto se abre hacia los
      // lados y sube: sus manos no rozan la cabeza del pequeño.
      const u2 = seg(t, 19.85, 20.25, E.inOut);
      const enlace = (s) => S.spine.localToWorld(new V3(lerp(0.6, 1.0, u2) * s, lerp(0.55, 0.8, u2), lerp(-0.72, -0.45, u2)));
      // Desde dónde llega la mano del grande a la manga del pequeño: por debajo y por fuera.
      const desdeB = (sS, sB, y) => { const e = S.arms[sS].el, a = e.localToWorld(new V3(0, y, 0)); return a.clone().add(e.localToWorld(new V3(sS, y, 0)).sub(a).normalize().multiplyScalar(0.45)).add(new V3(0, -0.8, 0)).add(wp(B.arms[sB].sh).sub(a).normalize().multiplyScalar(0.35)); };
      for (let pasada = 0; pasada < 3; pasada++) {
        small.updateWorldMatrix(true, true); big.updateWorldMatrix(true, true);
        const qB = B.spine.getWorldQuaternion(new Q());
        // a) El pequeño, derecha: la solapa izquierda del grande, en el pecho.
        // (7.ª pasada: la mano quedaba tapada por el brazo del grande y se leía
        // hundida en la chaqueta.) Más arriba y al centro del pecho, sobre la
        // solapa oscura: se ve la mano encima de la tela, por fuera.
        if (wSR1 > 0) agarrar(S, 1, B.spine.localToWorld(new V3(LAP[0], LAP[1], LAP[2])), new V3(LAP[3], LAP[4], 1).normalize().applyQuaternion(qB), polo(0.2, -1, -0.5), colB, wSR1, rS[1]);
        // b) El pequeño, izquierda: la manga derecha del grande, cerca del
        // puño, tomada por debajo (la mano queda baja, lejos de su boca).
        // (10.ª pasada, auditor v10: en 18.5 las dos manos de adelante se
        // fundían.) Medido: con estos brazos cortos, el pequeño no alcanza la
        // manga de adelante del grande ni el grande la del pequeño; las dos
        // manos se juntaban en el aire. Ahora las manos de adelante no
        // agarran: el pequeño cierra el puño junto a su pecho (listo para
        // girar) y el grande baja el suyo junto a su cinturón. Agarran las de
        // atrás: el pequeño la solapa y el grande la manga del pequeño.
        if (wSL1 > 0) {
          alcanzar(S.arms[-1], rS[-1].clone().lerp(S.spine.localToWorld(new V3(-0.3, 0.32, 0.44)), wSL1), polo(0, -1, 0.35));
          dS[-1](lerp(0.4, 0.95, wSL1));
          alcanzar(B.arms[1], rB[1].clone().lerp(B.spine.localToWorld(new V3(0.42, -0.02, 0.42)), wSL1), new V3(0.3, -1, 0.5));
          dB[1](lerp(0.3, 0.9, wSL1));
          big.updateWorldMatrix(true, true);
        }
        small.updateWorldMatrix(true, true);
        // c) El grande (de frente): cada mano en la manga del pequeño, junto
        // al puño, por debajo y por fuera. Con sus brazos cortos y la cabeza
        // grande del pequeño, es lo que alcanza sin tocarle la cara.
        if (kBR > 0) { const g = sobreBrazo(S.arms[-1].el, YG_B, 0.124, desdeB(-1, 1, YG_B)); agarrar(B, 1, g.P, g.n, new V3(0.3, -1, 0.5), colS, kBR, rB[1]); }
        if (kBL > 0) { const g = sobreBrazo(S.arms[1].el, YG_B, 0.124, desdeB(1, -1, YG_B)); agarrar(B, -1, g.P, g.n, new V3(0.3, -1, -0.5), colS, kBL, rB[-1]); }
        // d) De espaldas: los brazos del grande bajan al punto de encuentro
        // y el pequeño le toma las dos muñecas.
        if (kSh > 0) for (const s of [1, -1]) alcanzar(B.arms[s], rB[s].clone().lerp(enlace(s), kSh), new V3(s, 0.6, -0.4).applyQuaternion(S.spine.getWorldQuaternion(new Q())));
        big.updateWorldMatrix(true, true);
        if (wS2 > 0) for (const s of [1, -1]) {
          // (13.ª pasada, auditor v13: en 19.5 la mano izquierda del pequeño,
          // la de adelante, quedaba en el cinturón y la cadera del grande.) La
          // de adelante toma la manga del grande arriba del codo, por el lado
          // de la cámara: la mano queda entera a la vista, sobre la tela.
          const m = s === 1 ? sobreBrazo(B.arms[s].sh, YG_SH, 0.112, camera.position.clone())
            : sobreBrazo(B.arms[s].el, YG_C, 0.124, S.spine.localToWorld(new V3(0.9 * s, 0.2, 0.1)));
          // La de adelante llega por arriba (en arco), no por el cinturón del grande.
          agarrar(S, s, m.P, m.n, polo(0, -1, -0.35 * s), colB, wS2, s === 1 ? rS[s].clone().add(new V3(0, 1.0 * wS2, 0.8 * wS2)) : rS[s]);
        }
        small.updateWorldMatrix(true, true);
      }
    }
    // (11.ª pasada, auditor v11: en 18.1 a 18.9 la mano del pequeño y la del
    // grande, del mismo color de piel, se juntaban en pantalla y no se veía
    // quién agarraba qué.) Mientras no agarra, cada mano del grande se aparta
    // EN PANTALLA de las manos del pequeño: entre las dos siluetas queda aire
    // (AIRE_PX), medido con la cámara final (con el dolly).
    if (t > 17.9 && t < T.turn + 0.15) {
      for (const s of [1, -1]) if (!(s === -1 && kBL > 0.002)) apartarEnPantalla(B.arms[s], [S.arms[1], S.arms[-1]]);
      big.updateWorldMatrix(true, true);
    }
    // (10.ª pasada) Ninguna mano dentro del otro, ni un cuadro: se mide con la
    // punta de los dedos y, si hace falta, la mano se aparta.
    // (13.ª pasada, auditor v13: en 19.9 la mano del grande se fundía con la
    // mano levantada del pequeño.) Durante la carga y la suelta, la mano de
    // del grande quedan a 2–3 cm de la del pequeño de adelante, en pantalla.
    if (t > 19.3 && t < 20.1) { for (const sb of [1, -1]) apartarEnPantalla(B.arms[sb], [S.arms[1]], AIRE_CARGA); big.updateWorldMatrix(true, true); }
    if (t > T.grip - 0.7 && t < 20.35) for (let pasada = 0; pasada < 2; pasada++) {
      for (const s of [1, -1]) despegar(S, s, colB);
      big.updateWorldMatrix(true, true);
      for (const s of [1, -1]) despegar(B, s, colS);
      small.updateWorldMatrix(true, true);
    }

    // ---- sombras de contacto ----
    shS.position.set(small.position.x, 0.006, 0.6); shS.material.opacity = 0.32;
    big.updateWorldMatrix(true, true);
    const bh = wp(B.hips);
    const alto = Math.max(0, bh.y - HIPB * BIG);
    shB.position.set(bh.x, 0.006, bh.z); shB.scale.setScalar(flying && t < T.land ? clamp(1 - alto * 0.25, 0.4, 1) : 1);
    shB.material.opacity = 0.34 * (flying && t < T.land ? clamp(1 - alto * 0.3, 0.3, 1) : 1);
    if (t >= T.land) { shB.scale.set(2.5, 1, 1); }

    // ---- alumnos: siguen la pelea y saltan con la caída ----
    const accX = flying ? bh.x : (small.position.x + bx) / 2;
    const wow = Math.sin(clamp((t - T.land - 0.05) / 0.7) * Math.PI);
    alumnos.forEach(({ k, U, x, ph }, i) => {
      const dx = accX - x, dz = 0.6 - k.position.z;
      const mira = clamp(Math.atan2(-dx, -dz), -0.6, 0.6);
      const r2 = Math.sin(t * 2.1 + ph);
      const salta = wow * (0.7 + (i % 3) * 0.15);
      k.pose({
        hipL: -1.5, hipR: -1.5, knL: 2.95, knR: 2.95,
        bend: 0.12 + r2 * 0.02 - salta * 0.25, nod: -0.08 - salta * 0.15, look: mira,
        shLx: -0.25 - salta * (i % 2 ? 2.2 : 1.4), shRx: -0.25 - salta * (i % 2 ? 1.4 : 2.2), shLz: 0.12 + salta * 0.3, shRz: 0.12 + salta * 0.3,
        elL: -0.9 + salta * 0.5, elR: -0.9 + salta * 0.5,
        blink: blinkAt(t, 4 + i), y: 0,
      });
      U.body.position.y = -0.36 + salta * 0.06;
    });

    // ---- flecha del impulso, anillo, polvo y chispas ----
    const ak = seg(t, 19.3, 20.6, E.inOut);
    arrow.reveal(ak);
    // (8.ª pasada: la punta salía sola antes que el arco.) La punta nace con el
    // arco: crece mientras se dibuja el primer tramo y el arco entra con un fundido.
    arrow.children[1].scale.setScalar(Math.max(0.001, E.out(clamp(ak / 0.22))));
    arrow.children.forEach((m) => { m.material.transparent = true; m.material.opacity = 0.85 * seg(t, 19.3, 19.6) * (1 - seg(t, 21.0, 21.5)); });
    const LX = bh.x;
    const ik = clamp((t - T.land) / 0.6);
    ring.visible = t > T.land && ik < 1;
    ring.position.set(LX, 0.03, 0.6); ring.scale.setScalar(0.6 + E.out(ik) * 2.0); ring.material.opacity = 0.6 * (1 - ik);
    dustL.position.set(LX - 1.6, 0.1, 0.5); dustR.position.set(LX + 1.2, 0.1, 0.5);
    dustL.update(clamp((t - T.land) / 0.9), 0.7); dustR.update(clamp((t - T.land) / 0.9), 0.7);
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => {
      const k = clamp((t - T.land - s[3] * 0.1) / 0.6);
      const a = s[0] * Math.PI * 2;
      ps.setXYZ(i, LX + Math.cos(a) * (0.8 + k * 1.2), 0.05 + s[1] * 0.5 * Math.sin(k * Math.PI), 0.6 + Math.sin(a) * (0.3 + k * 0.6) * 0.6 - 0.2);
    });
    ps.needsUpdate = true;
    sp.material.opacity = t > T.land ? 0.8 * (1 - clamp((t - T.land - 0.2) / 0.4)) : 0;
  }
  // Tabla de separación: cuánto se corre el grande hacia atrás (de pie) o hacia
  // arriba (en el aire) para no entrar en el pequeño. Se mide cada 1/60 s con
  // las formas reales, se toma el máximo cercano (nunca queda corto) y se
  // suaviza: así no hay tirones de un cuadro a otro.
  {
    const n = Math.round((T.land - T0A) / ALTO_PASO) + 1, crudo = [];
    for (let i = 0; i < n; i++) crudo.push(update(T0A + i * ALTO_PASO, true) ?? [0, 0]);
    const w = [1, 2, 3, 4, 3, 2, 1], sw = 16;
    const suave = (v, r) => {
      const env = v.map((_, i) => Math.max(...v.slice(Math.max(0, i - r), i + r + 1)));
      let out = env;
      for (let pasada = 0; pasada < Math.ceil(r / 3); pasada++) out = out.map((_, i) => w.reduce((acc, wk, k) => acc + wk * out[clamp(i + k - 3, 0, n - 1)], 0) / sw);
      return out;
    };
    const sx = suave(crudo.map((c) => c[0]), 9), sy = suave(crudo.map((c) => c[1]), 4);
    // Al caer, llega a 0 (en el piso ya no hay nada debajo).
    tablaAlto = sx.map((x, i) => { const k = 1 - seg(T0A + i * ALTO_PASO, T.land - 0.12, T.land); return [x * k, (sy[i] + (sy[i] > 0 ? 0.006 : 0)) * k]; });
  }
  // Para medir choques desde la prueba (?dbg=1); en el video no hace nada.
  if (typeof location !== "undefined" && /[?&]dbg=/.test(location.search)) globalThis.__dojo = { THREE, S, B, small, big, camera, update };
  return { scene, camera, update, bloom: 0.4, envI: 0.45 };
}

// ---------- tiendas contra el gigante ----------
// Rehecha el 4 dic (pedido de Junior: «Leverage se ve muy washed y parece un
// pedazo de tierra flotante»): una ciudad de juguete que sigue hasta el
// horizonte, sol de lado con sombras largas y un cielo azul de verdad.
// (12.ª pasada, auditor v12: «TECH tapa a AI y AI a STRATEGY; flotan en el
// cielo sobre una grúa y la tienda sube en un bloque que nada empuja».) Las
// ruedas salen de engrane.js (dientes cortos, anchos y de cabeza plana: 16 o
// más por rueda) y van ATORNILLADAS a una placa de máquina parada en la acera,
// junto a las tiendas, con su eje y su tapa a la vista. STRATEGY engrana con
// una cremallera amarilla grande fijada al costado del edificio de las
// tiendas: cuando las ruedas giran, la cremallera sube y con ella la
// plataforma (piñón y cremallera, como un gato). Las ruedas no se mueven de
// su sitio; lo que sube es la plataforma.
// (13.ª pasada) Rueda y cremallera de engrane.js con la cabeza del diente más
// corta. Con el paso más chico (0.24) el aire entre la cabeza de un diente y
// el fondo del hueco de enfrente (0.07·p) quedaba en 1 a 2 px en el video.
// Mismo perfil, misma fase, mismo radio de paso y mismos ejes; solo la parte
// del diente por fuera de la línea de paso se acorta (g = 0.7) y el diente
// se afina un poco (f = 0.93): el aire sube a 0.13·p (unos 4 px).
const CABEZA = 0.62, FINO = 0.88;
function ruedaFina(n, p, { depth = 0.12, eje = 0.1 } = {}) {
  const pr = perfil(n, p);
  const s = new THREE.Shape();
  pr.pts.forEach(([x, y], i) => {
    let r = Math.hypot(x, y), a = Math.atan2(y, x);
    if (r > pr.rr + 1e-6) { const c = Math.round(a / pr.P) * pr.P; a = c + (a - c) * FINO; }
    if (r > pr.rp) r = pr.rp + (r - pr.rp) * CABEZA;
    const X = Math.cos(a) * r, Y = Math.sin(a) * r;
    if (i) s.lineTo(X, Y); else s.moveTo(X, Y);
  });
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, Math.min(eje, pr.rp * 0.22), 0, Math.PI * 2, true); s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return { geo, rp: pr.rp, rt: pr.rp + (pr.rt - pr.rp) * CABEZA, rr: pr.rr, P: pr.P, n, p };
}
// La cremallera de engrane.js con la misma cabeza corta (dientes hacia -x,
// línea de paso en x = 0, dientes en y0 + k·p).
function cremalleraFina(nDientes, p, { espalda = 0.25 * p + 0.12, y0 = 0 } = {}) {
  const { ADD, DED, HT, HP, HR } = ENG;
  const xt = -ADD * p * CABEZA, xr = DED * p, ht = HT * FINO, hp = HP * FINO;
  const s = new THREE.Shape();
  const yA = y0 - p / 2, yB = y0 + (nDientes - 0.5) * p;
  s.moveTo(xr + espalda, yA); s.lineTo(xr, yA);
  for (let k = 0; k < nDientes; k++) {
    const yc = y0 + k * p;
    s.lineTo(xr, yc - HR * p); s.lineTo(0, yc - hp * p); s.lineTo(xt + 0.03 * p, yc - ht * p);
    s.lineTo(xt, yc - ht * 0.8 * p); s.lineTo(xt, yc + ht * 0.8 * p);
    s.lineTo(xt + 0.03 * p, yc + ht * p); s.lineTo(0, yc + hp * p); s.lineTo(xr, yc + HR * p);
  }
  s.lineTo(xr, yB); s.lineTo(xr + espalda, yB); s.closePath();
  return s;
}
// Rótulo fijo en la tapa del eje (no gira con la rueda): se lee siempre derecho.
function gearLabel(txt, r, o) {
  const tex = canvasTex(512, 512, (g, w) => {
    g.fillStyle = o.bg; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, Math.PI * 2); g.fill();
    g.lineWidth = 16; g.strokeStyle = o.ring; g.stroke();
    // Cuatro pernos de la tapa, en el borde (no tocan la palabra).
    g.fillStyle = o.ring;
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * (w / 2 - 44), w / 2 + Math.sin(a) * (w / 2 - 44), 13, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = o.color; g.textAlign = "center"; g.textBaseline = "middle";
    const size = txt.length > 8 ? 150 : txt.length > 4 ? 175 : txt.length > 2 ? 230 : 260; // (13.ª) ruedas más chicas: letra más alta
    g.font = `800 ${size}px Poppins`;
    const sx = Math.min(1, (w - 70) / g.measureText(txt).width);
    g.save(); g.translate(w / 2, w / 2 + size * 0.05); g.scale(sx, 1);
    g.fillText(txt, 0, 0); g.restore();
  });
  // (13.ª pasada, auditor v13: un arco fino sobre la «A».) Era el canto del eje
  // que asomaba por la tapa: con polygonOffset la tapa gana siempre en profundidad.
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
}
function ventanasTex(base, seed) {
  const r = prng(seed);
  return canvasTex(128, 256, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let y = 14; y < H - 12; y += 30) for (let x = 12; x < W - 12; x += 28) { c.fillStyle = r() > 0.8 ? "#ffd98a" : "rgba(20,24,40,0.55)"; c.fillRect(x, y, 16, 18); }
  });
}
function sueloTex() {
  // Manzana de 8 x 8: calle oscura, acera clara, pasto y un poco de plaza.
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#34333d"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#b8ae9f"; g.fillRect(56, 56, w - 112, h - 112);
    g.fillStyle = "#3f8a43"; g.fillRect(84, 84, w - 168, h - 168);
    g.fillStyle = "#357a3a"; for (let i = 0; i < 6; i++) g.fillRect(84, 84 + i * 58, w - 168, 24);
    // Senderos en cruz, fuente y canteros con flores (se ve vivido desde arriba).
    g.fillStyle = "#c9b99c"; g.fillRect(w / 2 - 14, 84, 28, h - 168); g.fillRect(84, h / 2 - 14, w - 168, 28);
    g.beginPath(); g.arc(w / 2, h / 2, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#4f8fd6"; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, Math.PI * 2); g.fill();
    const fl = ["#ff5a1f", "#ffd23f", "#c06bff", "#ffffff"];
    for (let i = 0; i < 4; i++) { const cx = i % 2 ? w * 0.68 : w * 0.32, cy = i < 2 ? h * 0.32 : h * 0.68; g.fillStyle = "#2c6a31"; g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 18; k++) { g.fillStyle = fl[(k + i) % 4]; g.beginPath(); g.arc(cx + Math.cos(k * 2.4) * (12 + k * 2), cy + Math.sin(k * 2.4) * (12 + k * 2), 5, 0, Math.PI * 2); g.fill(); } }
    g.strokeStyle = "#e9d27a"; g.lineWidth = 5; g.setLineDash([22, 18]);
    g.beginPath(); g.moveTo(0, 28); g.lineTo(w, 28); g.moveTo(28, 0); g.lineTo(28, h); g.stroke();
  }, { repeat: [40, 40] });
}

// Baldosas de la acera (las tiendas están a nivel de la calle).
function baldosaTex(base, linea, rep) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = prng(12);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = `rgba(0,0,0,${(r() * 0.07).toFixed(3)})`; g.fillRect(x, y, 64, 64); }
    g.strokeStyle = linea; g.lineWidth = 5;
    for (let k = 0; k <= w; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
  }, { repeat: rep });
}
// Asfalto con grano, parches y grietas finas (la calle de abajo ya no es negro liso).
function asfaltoTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#3c3b47"; g.fillRect(0, 0, w, h);
    const r = prng(31);
    for (let i = 0; i < 2600; i++) { const v = 40 + Math.floor(r() * 50); g.fillStyle = `rgba(${v},${v},${v + 8},.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(20,20,28,.35)"; g.fillRect(r() * w, r() * h, 40 + r() * 80, 20 + r() * 30); }
    g.strokeStyle = "rgba(15,15,22,.6)"; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.3) * 30; y += (r() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [10, 1] });
}
// El gigante: «MEGA CORP», una torre de oficinas con cientos de ventanas
// encendidas, letrero luminoso, vestíbulo de vidrio y corona en el techo.
// Marca inventada (ninguna real).
function megaCorp(w = 2.6) {
  const g = new THREE.Group();
  const h = 12, d = 2.6;
  const pinta = (emis) => (c, W, H) => {
    c.fillStyle = emis ? "#000" : "#26304c"; c.fillRect(0, 0, W, H);
    const rr = prng(808);
    const cols = 6, rows = 30;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const on = rr() < 0.62;
      const x = 14 + (i * (W - 28)) / cols, y = 12 + (j * (H - 24)) / rows;
      c.fillStyle = on ? (emis ? "#ffcf7a" : "#ffe6ae") : emis ? "#000" : "#3c4868";
      c.fillRect(x + 3, y + 4, (W - 28) / cols - 8, (H - 24) / rows - 12);
    }
  };
  const tex = canvasTex(256, 1024, pinta(false)), etex = canvasTex(256, 1024, pinta(true));
  const facM = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: etex, emissive: "#ffffff", emissiveIntensity: 0.6, roughness: 0.5, metalness: 0.25 });
  g.add(at(mesh(G.box(w, h - 1.6, d, 0.06), facM), 0, 1.6 + (h - 1.6) / 2, 0));
  // Vestíbulo de vidrio (planta baja, más alto que las tiendas: da la escala).
  const lobbyTex = canvasTex(256, 128, (c, W, H) => {
    c.fillStyle = "#1a2236"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffe2a4"; c.fillRect(8, 20, W - 16, H - 28);
    c.fillStyle = "#1a2236"; for (let x = 8; x < W; x += 40) c.fillRect(x, 20, 6, H - 20);
  });
  const lobM = new THREE.MeshStandardMaterial({ map: lobbyTex, emissiveMap: lobbyTex, emissive: "#ffffff", emissiveIntensity: 0.35, roughness: 0.4 });
  g.add(at(mesh(G.box(w - 0.1, 1.6, d - 0.1, 0.04), lobM), 0, 0.8, 0));
  const trimM = mat("#aab4c8", { r: 0.45, m: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(mesh(G.box(0.12, h, 0.12, 0.03), trimM), sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02)));
  g.add(at(mesh(G.box(w + 0.12, 0.14, d + 0.12, 0.04), trimM), 0, 1.62, 0));
  // Letrero «MEGA / CORP» en la fachada que mira a la cámara, cargado a la
  // izquierda (así entra entero en el plano con las tiendas y los engranajes).
  const signTex = canvasTex(640, 512, (c, W, H) => {
    c.fillStyle = "#0e1428"; roundRect(c, 0, 0, W, H, 40); c.fill();
    c.lineWidth = 14; c.strokeStyle = "#7fb2ff"; roundRect(c, 10, 10, W - 20, H - 20, 34); c.stroke();
    c.fillStyle = "#e9f1ff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "800 190px Poppins"; c.fillText("MEGA", W / 2, H * 0.3 + 6); c.fillText("CORP", W / 2, H * 0.7 + 6);
  });
  const signM = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.5 });
  // (8.ª pasada: «MEGA CORP» medía ~25 px.) Letrero casi del ancho de la torre.
  g.userData.sign1 = at(mesh(G.box(w * 0.8, w * 0.64, 0.1, 0.04), signM.clone()), 0, 3.75, d / 2 + 0.06); g.add(g.userData.sign1);
  // Otro más arriba, fuera del cuadro hasta que la cámara sube con las
  // tiendas: entra por arriba mientras el de abajo sale por abajo.
  g.userData.sign2 = at(mesh(G.box(w * 0.8, w * 0.64, 0.1, 0.04), signM.clone()), 0, 10.6, d / 2 + 0.06); g.add(g.userData.sign2);
  for (const m of [g.userData.sign1, g.userData.sign2]) m.material.transparent = true;
  g.add(at(mesh(G.box(w * 0.72, 0.7, d * 0.72, 0.06), mat("#1d2438", { r: 0.5 })), 0, h + 0.35, 0));
  g.add(at(mesh(G.box(w * 0.4, 0.5, d * 0.4, 0.05), trimM), 0, h + 0.95, 0));
  g.add(at(mesh(G.cyl(0.04, 0.04, 1.6, 8), trimM), 0, h + 2.0, 0));
  g.add(at(mesh(G.sph(0.08, 12), new THREE.MeshBasicMaterial({ color: "#ff4a4a" }), false), 0, h + 2.8, 0));
  return g;
}

export async function gigantes(ctx) {
  const { scene, camera, key: sol } = stage({ top: "#1652d8", bottom: "#a9d4ff", fog: "#b4d6f6", fogNear: 26, fogFar: 80, keyColor: "#ffd9a6", key: 3.6, keyPos: [11, 7.5, 4], rimColor: "#8fb4ff", rim: 1.0, rimPos: [-7, 5, -5], hemiTop: "#b9cfff", hemiBottom: "#3a3346", hemi: 0.55, shadowSize: 11 });
  sol.target.position.set(-0.5, 2, -0.5);
  sol.shadow.camera.far = 50;
  const r = prng(55);
  const JARD = { x: -2.78, z: 5.72, w: 2.1 };
  // Suelo de ciudad continuo: llega al horizonte y la niebla lo funde.
  const suelo = mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: sueloTex(), roughness: 0.9 }), false);
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(4, 0, 4); scene.add(suelo);
  // La cuadra de las tiendas: acera de baldosas a los dos lados del hueco del
  // elevador (x -4.05 a 0.55, z -0.8 a 1.75), cordón y calle con detalles.
  const aceraM = new THREE.MeshStandardMaterial({ map: baldosaTex("#a39886", "#857a69", [14, 2]), roughness: 0.85 });
  scene.add(at(mesh(G.box(16, 0.08, 2.55, 0.01), aceraM, false), -12.05, 0.04, 0.475));
  scene.add(at(mesh(G.box(17.4, 0.08, 2.55, 0.01), aceraM, false), 7.84, 0.04, 0.475)); // 10.ª pasada: el hueco del elevador; 14.ª: termina en DECKR (-0.86)
  const acera2 = new THREE.MeshStandardMaterial({ map: baldosaTex("#a39886", "#857a69", [40, 1]), roughness: 0.85 });
  scene.add(at(mesh(G.box(40, 0.08, 0.6, 0.01), acera2, false), 0, 0.04, 2.05));
  scene.add(at(mesh(G.box(40, 0.1, 0.09, 0.02), mat("#8d8794", { r: 0.8 }), false), 0, 0.05, 2.36));
  scene.add(at(mesh(G.box(40, 0.02, 3.2, 0.005), new THREE.MeshStandardMaterial({ map: asfaltoTex(), roughness: 0.92 }), false), 0, 0.01, 3.97));
  // (12.ª pasada, auditor v12: en el plano abierto la raya amarilla caía en
  // la franja del subtítulo y se leía «— compete against giants, —».) La
  // raya se apaga (26.6 a 27.15) justo antes de que la cámara, al retroceder, la lleve a la franja.
  const rayaM = new THREE.MeshStandardMaterial({ color: "#e9d27a", roughness: 0.8, transparent: true });
  const raya = new THREE.Group(); scene.add(raya);
  for (let x = -18; x < 18; x += 1.6) if (Math.abs(x - 2.1) > 1.0) raya.add(at(mesh(G.box(0.8, 0.025, 0.09, 0.005), rayaM, false), x, 0.012, 3.9));
  // Paso de cebra (lejos de la tienda: detrás del subtítulo no va nada claro),
  // tapas de alcantarilla y flechas pintadas.
  const blancoM = mat("#e9e6df", { r: 0.8 });
  for (let k = 0; k < 8; k++) scene.add(at(mesh(G.box(0.85, 0.022, 0.22, 0.005), blancoM, false), 2.1, 0.013, 2.62 + k * 0.4));
  for (const [x, z] of [[-5.6, 3.3], [0.9, 4.75]]) { // fuera del primer plano (auditor: «asfalto con una alcantarilla»)
    const tapa = at(mesh(G.cyl(0.22, 0.22, 0.02, 24), mat("#24232c", { r: 0.6, m: 0.4 }), false), x, 0.022, z); scene.add(tapa);
    scene.add(at(mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 24), mat("#55535e", { r: 0.5, m: 0.5 }), false), x, 0.03, z)).children.at(-1).rotation.x = Math.PI / 2;
  }
  const flecha = new THREE.Shape(); flecha.moveTo(-0.35, -0.05); flecha.lineTo(0.12, -0.05); flecha.lineTo(0.12, -0.14); flecha.lineTo(0.35, 0); flecha.lineTo(0.12, 0.14); flecha.lineTo(0.12, 0.05); flecha.lineTo(-0.35, 0.05); flecha.closePath();
  for (const x of [-7.4, 5.2]) { const f = at( // lejos de la línea del subtítulo (auditor, 27.0: «medium businesses →»)
    mesh(new THREE.ShapeGeometry(flecha), blancoM, false), x, 0.024, 3.0); f.rotation.x = -Math.PI / 2; scene.add(f); }
  // Mobiliario de la acera: hidrante, papelera, banca y dos faroles.
  const hid = at(new THREE.Group(), -7.75, 0.08, 2.05); // (12.ª) fuera de la máquina de engranajes scene.add(hid);
  const rojo = mat("#d23a2c", { r: 0.5 });
  hid.add(at(mesh(G.cyl(0.07, 0.08, 0.3, 14), rojo), 0, 0.15, 0), at(mesh(G.sph(0.075, 14), rojo), 0, 0.31, 0), at(mesh(G.cyl(0.03, 0.03, 0.2, 8), rojo), 0, 0.2, 0));
  hid.children.at(-1).rotation.z = Math.PI / 2;
  const pap = at(new THREE.Group(), 2.5, 0.08, 2.1); scene.add(pap); // fuera del plano abierto (no tapa las tiendas)
  pap.add(at(mesh(G.cyl(0.11, 0.1, 0.32, 14), mat("#2f7d5a", { r: 0.6 })), 0, 0.16, 0), at(mesh(G.cyl(0.12, 0.12, 0.04, 14), mat("#255f45", { r: 0.6 })), 0, 0.34, 0));
  const banca = at(new THREE.Group(), -9.4, 0.08, 2.1); scene.add(banca);
  const maderaB = mat("#8a5a36", { r: 0.7 }), fierro = mat("#2b2a33", { r: 0.5, m: 0.5 });
  banca.add(at(mesh(G.box(0.9, 0.05, 0.28, 0.02), maderaB), 0, 0.22, 0), at(mesh(G.box(0.9, 0.2, 0.04, 0.02), maderaB), 0, 0.38, -0.13));
  for (const x of [-0.38, 0.38]) banca.add(at(mesh(G.box(0.05, 0.22, 0.26, 0.01), fierro), x, 0.11, 0));
  const faroles = [];
  for (const x of [-8.5, 2.7]) { // (12.ª) el de la izquierda, fuera de la máquina; el de la derecha, fuera del plano abierto (quedaba delante de la torre)
    const f = at(new THREE.Group(), x, 0.08, 2.2); scene.add(f);
    f.add(at(mesh(G.cyl(0.035, 0.05, 1.9, 10), fierro), 0, 0.95, 0));
    f.add(at(mesh(G.box(0.2, 0.08, 0.2, 0.03), fierro), 0, 1.92, 0));
    const vidrio = at(mesh(G.box(0.16, 0.2, 0.16, 0.03), new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffd27a", emissiveIntensity: 0.25, roughness: 0.4 })), 0, 1.78, 0); f.add(vidrio);
    faroles.push(vidrio);
  }
  // Ciudad: edificios que llenan el fondo hasta la niebla (nada flotando).
  const colores = ["#c4553b", "#3a5cb8", "#c98f22", "#5a3db0", "#2b8a74", "#8c8274", "#a3374f"];
  const texs = colores.map((c, i) => ventanasTex(c, 90 + i));
  for (let i = 0; i < 140; i++) {
    const x = (r() - 0.5) * 90, z = -6 - r() * 60;
    const lateral = Math.abs(x) > 7.5;
    if (!lateral && z > -7) continue;
    const h = 1.5 + r() * (Math.abs(x) < 12 && z > -20 ? 4.5 : 9), w = 1.4 + r() * 2.2, d = 1.4 + r() * 2;
    const b = at(mesh(G.box(w, h, d, 0.06), new THREE.MeshStandardMaterial({ map: texs[i % texs.length], roughness: 0.75 })), x, h / 2, z);
    scene.add(b);
  }
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1, x = s * (7 + r() * 9), z = 3 - r() * 9;
    if (z > -0.9) continue; // detrás de la acera de las tiendas
    const h = 1.2 + r() * 3, w = 1.6 + r() * 1.6;
    scene.add(at(mesh(G.box(w, h, w, 0.06), new THREE.MeshStandardMaterial({ map: texs[(i + 3) % texs.length], roughness: 0.75 })), x, h / 2, z));
  }
  // Árboles en la acera (lejos del elevador y de la torre).
  const troncoM = mat("#6a4226", { r: 0.8 }), copaM = mat("#3f8f45", { r: 0.8 }), copa2 = mat("#57a64a", { r: 0.8 });
  for (const x of [-8.9, -10.2, 4.6, 6.0, 7.6]) { // (12.ª) lejos de la máquina de engranajes
    const tr = at(new THREE.Group(), x, 0.08, 2.0); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.07, 0.1, 0.7, 8), troncoM), 0, 0.35, 0));
    tr.add(at(mesh(G.sph(0.42, 16), x > 0 ? copaM : copa2), 0, 0.95, 0));
  }
  // (12.ª pasada) Detrás de la acera de enfrente, un prado liso hasta z 11.3:
  // en el plano abierto ocupa la franja del subtítulo (y 1040 a 1210) sin
  // ninguna raya horizontal (la calle de la ciudad que pasaba por ahí queda
  // debajo). Franjas de corte de pasto a lo largo (se ven como líneas que se
  // van hacia el fondo, no de lado a lado).
  {
    const prado = canvasTex(512, 512, (g, w, h) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#3d8741" : "#45934a"; g.fillRect((i * w) / 8, 0, w / 8, h); }
      const rp = prng(612), fl = ["#ff5a1f", "#ffd23f", "#c06bff", "#ffffff", "#ff7aa8"];
      for (let k = 0; k < 5; k++) { // canteros redondos sueltos (ninguna fila de lado a lado)
        const cx = 50 + rp() * (w - 100), cy = 60 + rp() * (h - 120), R = 34 + rp() * 22;
        g.fillStyle = "#2c6a31"; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
        for (let q = 0; q < 16; q++) { g.fillStyle = fl[(q + k) % 5]; g.beginPath(); g.arc(cx + Math.cos(q * 2.4) * (6 + q * 1.6), cy + Math.sin(q * 2.4) * (6 + q * 1.6), 4.5, 0, Math.PI * 2); g.fill(); }
      }
    }, { repeat: [8, 1] });
    scene.add(at(mesh(G.box(40, 0.03, 5.0, 0.005), new THREE.MeshStandardMaterial({ map: prado, roughness: 0.9 }), false), 0, 0.015, 8.75));
  }
  // (13.ª pasada, auditor v13: de 26.8 a 27.9 la cámara sube y deja media
  // pantalla de césped plano vacío, con la jardinera flotando.) El prado es
  // ahora una placita: un sendero hacia las tiendas con setos bajos a los
  // lados, canteros redondos con arbustos y flores, dos bancas y balizas de
  // luz. Todo bajo (0.45 m o menos) y a lo largo del sendero: en el plano
  // abierto queda dentro de la franja del prado sin subir a las tiendas y sin
  // ninguna raya de lado a lado.
  const plaza = new THREE.Group(); scene.add(plaza);
  {
    const PX = -2.62, Z0 = 6.27, Z1 = 11.2;
    const senderoM = mat("#cbbb9e", { r: 0.9 }), bordeM = mat("#9c8f7c", { r: 0.85 });
    plaza.add(at(mesh(G.box(0.72, 0.014, Z1 - Z0, 0.004), senderoM, false), PX, 0.034, (Z0 + Z1) / 2));
    for (const sx of [-1, 1]) plaza.add(at(mesh(G.box(0.05, 0.03, Z1 - Z0, 0.01), bordeM, false), PX + sx * 0.385, 0.04, (Z0 + Z1) / 2));
    const setoM = mat("#2f6f33", { r: 0.85 }), seto2 = mat("#3a7f3b", { r: 0.85 });
    for (const sx of [-1, 1]) for (let z = 6.75; z < 10.9; z += 1.25) {
      const sg = at(mesh(G.box(0.26, 0.24, 0.95, 0.09), sx > 0 ? setoM : seto2), PX + sx * 0.62, 0.15, z + 0.47); plaza.add(sg);
    }
    // Balizas de luz entre los setos.
    const postM = mat("#2b2a33", { r: 0.5, m: 0.5 }), luzM = new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffd27a", emissiveIntensity: 0.55, roughness: 0.4 });
    for (const sx of [-1, 1]) for (let z = 8.45; z < 11; z += 1.25) { // fuera del plano cerrado (no quedan cortadas en el borde)
      plaza.add(at(mesh(G.cyl(0.035, 0.045, 0.3, 10), postM), PX + sx * 0.62, 0.18, z));
      plaza.add(at(mesh(G.sph(0.06, 12), luzM, false), PX + sx * 0.62, 0.36, z));
    }
    // Canteros redondos con borde de piedra, arbustos y flores.
    const piedraM = mat("#a39886", { r: 0.85 }), tierraM = mat("#3a2a1c", { r: 0.95 });
    const verdes = [mat("#2f6f33", { r: 0.85 }), mat("#3f8a3c", { r: 0.85 }), mat("#285c2c", { r: 0.85 })];
    const flores = ["#ff5a1f", "#ffd23f", "#c06bff", "#f4f1ea", "#ff7aa8"].map((c) => mat(c, { r: 0.7 }));
    const rp = prng(1313);
    for (const [x, z, R] of [[-3.95, 7.35, 0.46], [-1.3, 7.95, 0.46], [-4.25, 9.55, 0.5], [-1.0, 10.1, 0.5], [-5.4, 8.2, 0.42], [0.15, 8.9, 0.42]]) {
      const cg = at(new THREE.Group(), x, 0.03, z); plaza.add(cg);
      cg.add(at(mesh(new THREE.CylinderGeometry(R, R, 0.12, 32), piedraM), 0, 0.06, 0));
      cg.add(at(mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, 0.02, 32), tierraM, false), 0, 0.12, 0));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + rp(), rr = (R - 0.17) * (i ? 1 : 0), r = 0.1 + rp() * 0.05;
        const b = at(mesh(G.sph(1, 14), verdes[i % 3]), Math.cos(a) * rr, 0.13 + r * 0.6, Math.sin(a) * rr); b.scale.set(r * 1.2, r, r * 1.2); cg.add(b); }
      for (let i = 0; i < 22; i++) { const a = rp() * Math.PI * 2, rr = rp() * (R - 0.08);
        cg.add(at(mesh(G.sph(0.026 + rp() * 0.012, 8), flores[i % 5], false), Math.cos(a) * rr, 0.22 + rp() * 0.08, Math.sin(a) * rr)); }
    }
    // Dos bancas mirando al sendero.
    const maderaP = mat("#8a5a36", { r: 0.7 }), fierroP = mat("#2b2a33", { r: 0.5, m: 0.5 });
    for (const [x, z, ry] of [[PX - 1.05, 8.75, Math.PI / 2], [PX + 1.05, 9.95, -Math.PI / 2]]) {
      const bk = at(new THREE.Group(), x, 0.03, z); bk.rotation.y = ry; plaza.add(bk);
      bk.add(at(mesh(G.box(0.8, 0.05, 0.26, 0.02), maderaP), 0, 0.22, 0), at(mesh(G.box(0.8, 0.18, 0.04, 0.02), maderaP), 0, 0.37, -0.12));
      for (const bx of [-0.34, 0.34]) bk.add(at(mesh(G.box(0.05, 0.22, 0.24, 0.01), fierroP), bx, 0.11, 0));
    }
  }
  // Acera de enfrente con arbolitos.
  scene.add(at(mesh(G.box(40, 0.08, 0.7, 0.02), acera2), 0, 0.04, 5.92));
  // (11.ª) -1.05 y -0.2: llenan la parte de abajo del plano abierto (fuera del plano cerrado de la tienda).
  for (const x of [-9.8, -11.4, -13.0, -1.05, -0.2, 4.2, 5.8, 7.4]) { // (12.ª) los de la izquierda, lejos de la máquina de engranajes
    const tr = at(new THREE.Group(), x, 0.08, 5.92); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.05, 0.07, 0.45, 8), troncoM), 0, 0.22, 0));
    tr.add(at(mesh(G.sph(0.3, 14), x > 1 ? copaM : copa2), 0, 0.62, 0));
  }
  // Jardinera de la acera de enfrente: primer plano de 22.4 a 27.5 (llena la
  // parte de abajo del cuadro; auditor, 5.ª pasada). Madera oscura, arbustos y
  // flores; baja, para que no suba a la línea del subtítulo. Queda a la
  // izquierda de todo lo que se ve desde 28.8 (no aparece en el plano de la torre).
  const jard = at(new THREE.Group(), JARD.x, 0.08, JARD.z); scene.add(jard);
  // Mientras la cámara se abre (27.6 a 28.6) la jardinera sale por la izquierda
  // junto con el resto del primer plano: así no queda cortada en el borde después.
  const maderaJ = mat("#4a2f1c", { r: 0.75 }), tierraJ = mat("#2e1f15", { r: 0.95 });
  jard.add(at(mesh(G.box(JARD.w, 0.2, 0.44, 0.03), maderaJ), 0, 0.1, 0));
  for (const x of [-JARD.w / 2 + 0.04, JARD.w / 2 - 0.04]) jard.add(at(mesh(G.box(0.08, 0.24, 0.5, 0.02), maderaJ), x, 0.12, 0));
  jard.add(at(mesh(G.box(JARD.w - 0.08, 0.02, 0.38, 0.005), tierraJ, false), 0, 0.2, 0));
  {
    const rj = prng(404), verdes = [mat("#2f6f33", { r: 0.85 }), mat("#3f8a3c", { r: 0.85 }), mat("#285c2c", { r: 0.85 })];
    const flores = ["#ff5a1f", "#ffd23f", "#c06bff", "#f4f1ea", "#ff7aa8"].map((c) => mat(c, { r: 0.7 }));
    for (let i = 0; i < 19; i++) {
      const x = -JARD.w / 2 + 0.12 + (i / 18) * (JARD.w - 0.24) + (rj() - 0.5) * 0.06, z = (rj() - 0.5) * 0.2, r = 0.09 + rj() * 0.05;
      const b = at(mesh(G.sph(1, 14), verdes[i % 3]), x, 0.2 + r * 0.55, z); b.scale.set(r * 1.2, r, r); jard.add(b);
    }
    for (let i = 0; i < 36; i++) {
      const x = -JARD.w / 2 + 0.1 + rj() * (JARD.w - 0.2), z = (rj() - 0.5) * 0.3;
      jard.add(at(mesh(G.sph(0.028 + rj() * 0.014, 8), flores[i % 5], false), x, 0.3 + rj() * 0.05, z));
    }
  }
  // Sin autos que pasen (auditor, 4 dic: un taxi y un camión pasaban pegados a
  // la cámara entre 25.4 y 27 s).
  for (let i = 0; i < 9; i++) { const c = cloud(60 + i, 1.2 + r() * 0.9); c.position.set((r() - 0.5) * 50, 13 + r() * 7, -30 - r() * 14); scene.add(c); }

  // El gigante: MEGA CORP. (12.ª) Detrás de las tiendas: sale del suelo a
  // sus espaldas y la plataforma sube por delante de él, hacia su altura. A
  // la izquierda de las tiendas va la máquina de engranajes; así todo entra
  // en el cuadro con ruedas grandes (dientes que se leen en el teléfono).
  const TW = 1.5; // ancho de la torre (angosta y alta: se lee como gigante)
  const DECKR = -0.86; // borde derecho de la losa de las tiendas (14.ª: justo después del café; nada pasa de x 960 en pantalla)
  const WL = -2.36; // pared izquierda de la torre (14.ª: el letrero queda sobre el café, a la izquierda de x 960)
  const TX = WL + TW / 2, TZ = -2.7;
  const tower = megaCorp(TW); at(tower, TX, 0, TZ); scene.add(tower);
  // (14.ª, auditor v14: plano abierto más cerrado.) Letrero un poco más chico
  // (mide lo mismo en pantalla que antes) y más bajo: entero bajo los 220 px
  // de arriba y por encima del café aun con la plataforma arriba.
  const SIGNY = 4.47; // alto del letrero en la fachada
  tower.userData.sign1.scale.setScalar(0.75);

  // ---- Engranajes (12.ª pasada, con engrane.js) ----
  // Mismo paso en las tres ruedas y en la cremallera; ejes a la suma de los
  // radios de paso; todas en el plano z = GZ, de frente a la cámara; sin
  // bisel; no echan ni reciben sombra (ninguna oscurece a otra).
  // (13.ª pasada, auditor v13: «sube un panel negro gigante sin engranajes,
  // tan alto como MEGA CORP».) Paso más chico (0.24) y las tres ruedas en
  // fila baja: la máquina mide ~3.5 m (antes 6) y el rascacielos es, lejos,
  // lo más alto del cuadro.
  // (14.ª pasada, auditor v14: «OPEN y el café miden ~90 px y casi la mitad
  // de abajo es parque».) Para cerrar el plano hacía falta una máquina más
  // angosta: paso 0.2 (antes 0.24) y las ruedas en zigzag hacia arriba
  // (STRATEGY abajo, AI arriba a la izquierda, TECH encima) en vez de en fila.
  // La máquina mide 3.9 m de alto, ~2.5 de ancho; así el plano abierto
  // entra con el lente más cerrado y las tiendas miden ~240 px.
  const PASO = 0.2, GZ = 1.2, GD = 0.12;
  const ESP = 0.3; // espalda (lomo) de la cremallera: barra gruesa, se ve de lejos
  const XR = -4.05 - (ENG.DED * PASO + ESP); // línea de paso: el lomo queda contra el costado de la losa (x = -4.05)
  const gearDef = [
    { txt: "TEC", n: 18, color: "#8a4bff", lab: { bg: "#4a17b8", ring: "#d9c2ff", color: "#ffffff" }, at: 29.45 },
    // (13.ª, auditor v13: el guion dice morado, negro y plata.) AI en gris
    // casi negro, con el aro claro.
    { txt: "IA", n: 16, color: "#34323d", lab: { bg: "#17151e", ring: "#eceaf4", color: "#ffffff" }, at: 30.3 },
    { txt: "ESTRATEGIA", n: 24, color: "#cfd6e3", lab: { bg: "#f6f7fa", ring: "#4d5466", color: "#1b1928" }, at: 31.7 },
  ];
  gearDef.forEach((d) => { d.R = ruedaFina(d.n, PASO, { depth: GD, eje: 0.1 }); d.rp = d.R.rp; d.r = d.R.rt; });
  const [gT, gA, gS] = gearDef;
  // STRATEGY abajo a la derecha (muerde la cremallera), AI arriba a su
  // izquierda y TECH encima de AI (lejos de STRATEGY y de la cremallera).
  // dir = dirección del eje siguiente.
  const DIR_SA = (115 * Math.PI) / 180, DIR_AT = (85 * Math.PI) / 180;
  const cS = new THREE.Vector3(XR - gS.rp, 0.08 + 0.14 + gS.r, GZ);
  const cA = cS.clone().add(new THREE.Vector3(Math.cos(DIR_SA), Math.sin(DIR_SA), 0).multiplyScalar(gS.rp + gA.rp));
  const cT = cA.clone().add(new THREE.Vector3(Math.cos(DIR_AT), Math.sin(DIR_AT), 0).multiplyScalar(gA.rp + gT.rp));
  const centers = [cT, cA, cS]; // mismo orden que gearDef
  const YC = cS.y; // altura del contacto STRATEGY-cremallera

  // Elevador: la acera de las tiendas (losa de 0.6 m hundida en el suelo: su
  // cara de arriba queda al ras de la acera hasta que sube).
  const lift = new THREE.Group(); scene.add(lift);
  const DH = 0.6; // alto de la losa
  const BASE = 0.08 - DH - 0.03; // la cara de arriba de la losa, al ras de la acera (y = 0.08)
  const TOPE = DH + 0.03; // cara de arriba de la losa, en el espacio del elevador
  const RISE = 2.0; // cuánto sube la plataforma
  const DW = DECKR + 4.05, DX = (DECKR - 4.05) / 2; // ancho y centro de la losa (de -4.05 a DECKR)
  // El negocio crece como un edificio (pedido de Junior: «que no parezca un
  // pedazo de tierra flotante»): debajo de las tiendas salen pisos del suelo,
  // uno sobre otro, y el edificio siempre se apoya en la calle.
  const HB = 6.6, PISO = 0.6;
  const fachadaTex = canvasTex(512, 128, (c, W, H) => {
    c.fillStyle = "#2b1f5c"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#211849"; c.fillRect(0, H - 14, W, 14);
    for (let i = 0; i < 7; i++) { const x = 22 + i * 70; c.fillStyle = "#150f30"; c.fillRect(x - 4, 26, 52, 70); c.fillStyle = i % 3 === 1 ? "#6a4f8a" : "#8a6a52"; c.fillRect(x, 30, 44, 62); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x, 30, 44, 8); }
  }, { repeat: [1, HB / PISO] });
  const fachadaM = new THREE.MeshStandardMaterial({ map: fachadaTex, emissiveMap: fachadaTex, emissive: "#ffffff", emissiveIntensity: 0.06, roughness: 0.8 });
  lift.add(at(mesh(G.box(DW, HB, 2.55, 0.03), fachadaM), DX, DH - HB / 2, 0.475));
  const cornisaM = mat("#4a3d78", { r: 0.7 });
  for (let k = 1; k <= HB / PISO - 1; k++) lift.add(at(mesh(G.box(DW + 0.06, 0.05, 2.61, 0.01), cornisaM), DX + 0.03, DH - k * PISO, 0.475)); // (12.ª) la cornisa no asoma por el lado de la cremallera
  lift.add(at(mesh(G.box(DW - 0.04, 0.04, 2.51, 0.01), aceraM.clone()), DX, DH + 0.01, 0.475));
  lift.children.at(-1).material.map = baldosaTex("#ada08c", "#8b7f6d", [5, 3]);
  // Baranda de la azotea: sube justo antes de que el edificio crezca.
  const barM = mat("#d9cdf5", { r: 0.5, m: 0.3 });
  const baranda = new THREE.Group(); baranda.position.y = DH + 0.03; lift.add(baranda);
  baranda.add(at(mesh(G.box(DW - 0.1, 0.05, 0.05, 0.02), barM), DX, 0.26, 1.68));
  for (let x = -3.95; x <= DECKR - 0.08; x += 0.5) baranda.add(at(mesh(G.cyl(0.025, 0.025, 0.26, 6), barM), x, 0.13, 1.68));
  baranda.add(at(mesh(G.box(0.05, 0.05, 2.45, 0.02), barM), -3.98, 0.26, 0.475));
  for (let z = -0.7; z <= 1.6; z += 0.57) baranda.add(at(mesh(G.cyl(0.025, 0.025, 0.26, 6), barM), -3.98, 0.13, z));

  // La cremallera: barra amarilla grande, fijada al costado del edificio de
  // las tiendas (sube con él), con los dientes hacia la rueda STRATEGY. Sale
  // del suelo por una ranura de la acera antes de que lleguen las ruedas.
  // Dientes en y = RY + k·PASO (espacio del elevador); el diente K0 queda a
  // la altura del eje de STRATEGY cuando la plataforma no ha subido.
  const NR = 12, K0 = 10; // con paso 0.2 la losa sube 10 dientes: el contacto pasa del diente 10 al 0
  const RY = YC - BASE - K0 * PASO;
  const rackM = new THREE.MeshStandardMaterial({ color: "#ffc02e", emissive: "#ff9a00", emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.15 });
  const rkGeo = new THREE.ExtrudeGeometry(cremalleraFina(NR, PASO, { espalda: ESP }), { depth: GD, bevelEnabled: false });
  rkGeo.translate(0, 0, -GD / 2);
  const rk = new THREE.Group(); lift.add(rk);
  const rkMesh = mesh(rkGeo, rackM, false); rkMesh.receiveShadow = false; rk.add(rkMesh);
  // Pernos del lomo (dentro de la silueta de la barra) y tapa de arriba.
  const pernoM = mat("#8a5a10", { r: 0.5, m: 0.4 });
  for (let k = 0; k < NR; k += 2) { const b = at(mesh(G.cyl(0.035, 0.035, 0.03, 10), pernoM, false), ENG.DED * PASO + ESP * 0.55, k * PASO, GD / 2 + 0.012); b.rotation.x = Math.PI / 2; rk.add(b); }
  // Ranura de la acera por donde sale la cremallera.
  scene.add(at(mesh(G.box(0.5, 0.012, 0.3, 0.004), mat("#1d1c24", { r: 0.9 }), false), XR + 0.1, 0.086, GZ));

  // La máquina: una caja de engranajes de acero parada en la acera. (13.ª
  // pasada, auditor v13: la placa rectangular, oscura y alta, se leía como un
  // panel negro gigante sin explicación.) Ahora la tapa abraza las tres
  // ruedas (la envolvente de sus círculos, como la carcasa de un reductor),
  // gris acero más claro que las ruedas oscuras, sobre un zócalo con patas.
  // Las ruedas giran en ejes fijos a la tapa; la tapa de cada eje lleva el
  // rótulo. Crece desde la acera y las ruedas aparecen a medida que la tapa
  // las alcanza (nunca hay tapa vacía).
  const PZ = GZ - GD / 2 - 0.08; // centro de la placa (0.1 de grueso, detrás de las ruedas)
  const placaM = mat("#4f6d8e", { r: 0.55, m: 0.35 }), zocaloM = mat("#2f3a4a", { r: 0.6, m: 0.35 }), remacheM = mat("#d5dae4", { r: 0.45, m: 0.6 });
  const maquina = new THREE.Group(); scene.add(maquina);
  const PM = 0.11, py0 = 0.26;
  const xs = gearDef.flatMap((d, i) => [centers[i].x - d.r - PM, centers[i].x + d.r + PM]), ys = gearDef.map((d, i) => centers[i].y + d.r + PM);
  const px0 = Math.min(...xs), px1 = Math.max(...xs), py1 = Math.max(...ys);
  {
    // Envolvente convexa de los círculos (radio exterior + PM), cortada en el zócalo.
    const P = [];
    gearDef.forEach((d, i) => { const c = centers[i], R = d.r + PM;
      for (let k = 0; k < 96; k++) { const a = (k / 96) * Math.PI * 2, y = c.y + Math.sin(a) * R; if (y >= py0) P.push([c.x + Math.cos(a) * R, y]); }
      if (c.y - R < py0) { const h = Math.sqrt(R * R - (py0 - c.y) ** 2); P.push([c.x - h, py0], [c.x + h, py0]); } });
    P.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const cruz = (o, u, v) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]);
    const lo = [], hi = [];
    for (const q of P) { while (lo.length >= 2 && cruz(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of [...P].reverse()) { while (hi.length >= 2 && cruz(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    const H = lo.slice(0, -1).concat(hi.slice(0, -1));
    const sh = new THREE.Shape(); H.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); geo.translate(0, 0, PZ - 0.05);
    maquina.add(mesh(geo, placaM));
    // Remaches a lo largo del borde, 9 cm adentro, cada ~0.32 m.
    const borde = (x, y) => { const b = mesh(G.cyl(0.032, 0.032, 0.03, 8), remacheM, false); b.rotation.x = Math.PI / 2; b.position.set(x, y, PZ + 0.06); maquina.add(b); };
    const cx = H.reduce((acc, q) => acc + q[0], 0) / H.length, cy = H.reduce((acc, q) => acc + q[1], 0) / H.length;
    let largo = 0; const L = H.map((q, i) => { const r = H[(i + 1) % H.length]; const l = Math.hypot(r[0] - q[0], r[1] - q[1]); largo += l; return l; });
    const nR = Math.round(largo / 0.32);
    for (let k = 0; k < nR; k++) { let d = (k / nR) * largo, i = 0; while (d > L[i]) { d -= L[i]; i++; } const q = H[i], r = H[(i + 1) % H.length], f = d / L[i];
      const x = lerp(q[0], r[0], f), y = lerp(q[1], r[1], f), dx = cx - x, dy = cy - y, n = Math.hypot(dx, dy); borde(x + (dx / n) * 0.09, y + (dy / n) * 0.09); }
  }
  // Zócalo y patas hasta la acera.
  maquina.add(at(mesh(G.box(px1 - px0 - 0.3, py0 - 0.08, 0.1, 0.02), zocaloM), (px0 + px1) / 2, (py0 + 0.08) / 2, PZ));
  for (const x of [px0 + 0.45, px1 - 0.45]) maquina.add(at(mesh(G.box(0.55, 0.08, 0.36, 0.02), zocaloM), x, 0.12, PZ + 0.01));
  // Ejes: un perno grueso de la placa a la tapa (se ve por el borde de la tapa).
  const ejeM = mat("#e2b33c", { r: 0.45, m: 0.5 });
  { const z0 = PZ + 0.05, z1 = GZ + GD / 2 + 0.006; // de la placa a la tapa (no la atraviesa; 13.ª: termina 3 cm detrás del rótulo, su canto asomaba como un arco sobre la «A»)
    centers.forEach((c) => { const e = mesh(G.cyl(0.13, 0.13, z1 - z0, 20), ejeM, false); e.rotation.x = Math.PI / 2; e.position.set(c.x, c.y, (z0 + z1) / 2); maquina.add(e); }); }
  const ESC = 0.85; // tiendas más grandes: se leen en el teléfono
  const shop = tienda({ sign: "ABIERTO", w: 1.6, lit: 0.05 }); shop.scale.setScalar(ESC); at(shop, -3.08, DH + 0.03, 0.55); lift.add(shop);
  const cafe = tienda({ sign: "CAFÉ", w: 1.6, h: 2.05, wall: "#ffd9b8", aw1: "#ff5a1f", signBg: "#ff5a1f", lit: 0.6 }); cafe.scale.setScalar(ESC); at(cafe, -1.62, DH + 0.03, 0.45); lift.add(cafe);
  // Puertas más altas que la gente (la de fábrica medía 0.54 m a esta escala).
  for (const tt of [shop, cafe]) { const door = tt.children[3]; door.scale.y = 1.38; door.position.y = 0.38 * 1.38; }
  const CAFE_H = new THREE.Box3().setFromObject(cafe).max.y - cafe.position.y + 0.02; // alto del café entero (para que nazca justo bajo la acera)
  // (11.ª pasada, auditor v11: «la vitrina brilla crema parejo, sin detalle
  // adentro».) Vitrina con estantes y productos de colores, luz más tibia.
  {
    const vt = canvasTex(256, 232, (c, W, H) => {
      c.fillStyle = "#f6d9a0"; c.fillRect(0, 0, W, H);
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,255,255,.25)"); gr.addColorStop(1, "rgba(120,70,20,.25)"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const cols = ["#7a3fe0", "#ff5a1f", "#2fa36b", "#ffd23f", "#3a6fd8", "#e2465f"];
      const rr = prng(707);
      for (const y of [92, 178]) {
        c.fillStyle = "#8a5a36"; c.fillRect(10, y, W - 20, 10);
        for (let x = 18; x < W - 30;) { const w = 16 + rr() * 18, h = 26 + rr() * 34; c.fillStyle = cols[Math.floor(rr() * cols.length)]; c.fillRect(x, y - h, w, h); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x + 3, y - h + 4, 4, h - 8); x += w + 6 + rr() * 6; }
      }
      c.strokeStyle = "#5a3a22"; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
    });
    const wm = shop.userData.win; wm.map = vt; wm.emissiveMap = vt; wm.color.set("#ffffff"); wm.emissive.set("#ffd9a0"); wm.roughness = 0.5; wm.needsUpdate = true;
  }
  const shopLight = new THREE.PointLight("#ffc46a", 0, 3, 1.8); shopLight.position.set(-3.0, DH + 0.6, 1.4); lift.add(shopLight);
  // La dueña de la tienda, con su escoba: más chica que su tienda y su puerta.
  const duena = toy({ shirt: "#ff5a1f", pants: "#2b2f3a", hair: "tufts", hairColor: "#2a1a12", apron: "#f3e6d6", skin: "#c98b5c" });
  const DS = 0.3; duena.scale.setScalar(DS); lift.add(duena);
  const D = duena.userData;
  const escoba = new THREE.Group(); D.arms[1].hand.add(escoba);
  escoba.add(at(mesh(G.cyl(0.035, 0.035, 1.05, 8), mat("#a8743f", { r: 0.7 })), 0, -0.38, 0));
  escoba.add(at(mesh(G.box(0.36, 0.06, 0.13, 0.02), mat("#c0392b", { r: 0.6 })), 0, -0.92, 0));
  escoba.add(at(mesh(G.box(0.34, 0.22, 0.1, 0.03), mat("#d9b35c", { r: 0.9 })), 0, -1.06, 0));
  const puntaEscoba = at(new THREE.Object3D(), 0, -1.17, 0); escoba.add(puntaEscoba);
  const sombraM = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.3, depthWrite: false });
  const sombraD = mesh(new THREE.CircleGeometry(0.16, 20), sombraM, false); sombraD.rotation.x = -Math.PI / 2; lift.add(sombraD);
  // Polvo donde el edificio sale de la calle.
  const polvoBase = polvo(70, "#cdbda6", 6, 0.26); scene.add(polvoBase);
  // Ruedas: fijas a la placa (no suben). Cada una con 8 pernos en la cara
  // (giran con ella: se ve que gira) y su tapa con el rótulo (fija).
  const gears = gearDef.map((d, i) => {
    const g = new THREE.Group();
    const wheel = mesh(d.R.geo, mat(d.color, { r: 0.5, m: 0.3 }), false); wheel.receiveShadow = false; g.add(wheel);
    const LR = d.R.rr * 0.8; // radio de la tapa (13.ª: más grande, la palabra mide 40 px o más)
    const oscura = new THREE.Color(d.color).getHSL({}).l < 0.25; // en la rueda oscura, pernos claros
    const dotM = mat(oscura ? "#7a7786" : new THREE.Color(d.color).multiplyScalar(0.55).getStyle(), { r: 0.5, m: 0.4 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const b = mesh(G.cyl(0.04, 0.04, 0.02, 10), dotM, false); b.receiveShadow = false; b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * (LR + d.R.rr) / 2, Math.sin(a) * (LR + d.R.rr) / 2, GD / 2 + 0.008); wheel.add(b); }
    const lab = gearLabel(d.txt, LR, d.lab); lab.position.z = GD / 2 + 0.036; g.add(lab);
    g.position.copy(centers[i]); scene.add(g);
    g.userData = { wheel, d, lab };
    return g;
  });
  // Cuándo la tapa (que crece de 28.85 a 29.75 con inOutSine) llega al eje de cada rueda.
  gearDef.forEach((d, i) => { d.t0 = 28.85 + (0.9 * Math.acos(1 - 2 * clamp(centers[i].y / py1))) / Math.PI; });
  // Giros: STRATEGY rueda sobre la cremallera (cuando ella sube «rise», la
  // rueda gira rise/rp en sentido antihorario: su lado derecho sube con la
  // barra) y tiene un hueco frente al diente K0 cuando rise = 0. AI y TECH
  // salen de fase(): giran al revés de la anterior, en proporción inversa a
  // los dientes, con un hueco frente a cada diente sobre la línea de ejes.
  const giros = (rise) => {
    const aS = gS.R.P / 2 + rise / gS.rp;
    const aA = fase(gA.n, gS.n, aS, DIR_SA);
    const aT = fase(gT.n, gA.n, aA, DIR_AT);
    return [aT, aA, aS];
  };
  const dust = polvo(110, "#cdbda6", 5, 0.32); scene.add(dust);
  const V = new THREE.Vector3();

  const T = { lights: 24.1, wave: 26.1, cafe: 26.3, rise: 27.3, giants: 28.85, spin: 32.55 };
  // Plano abierto. (12.ª pasada) La cámara se para frente a la máquina de
  // engranajes (el ojo cerca de los contactos: los cantos de las ruedas casi
  // no se ven) y mira apenas a la derecha y hacia abajo (menos de 10° con la
  // normal de las ruedas). En el cuadro: la máquina a la izquierda, las
  // tiendas al centro y la torre entera a la derecha, todo por encima de la
  // franja del subtítulo; abajo, la calle y el parque. No sube con la
  // plataforma: las ruedas quedan quietas y se ve subir a las tiendas.
  // (14.ª) Lente más cerrado (18.6°, antes 22.6°) y ojo más alto (mira 7°
  // hacia abajo): tiendas de ~240 px, todo entre x 40 y 955 y por encima de
  // la franja del subtítulo; abajo entra más placita y menos parque.
  // Valores como se ven (ya con el dolly 1.12 de escenas.js); pre() los
  // convierte a los de antes del dolly.
  const DOLLY_G = 1.12;
  const pre = (E, Tg) => Tg.map((v, i) => v + (E[i] - v) / DOLLY_G);
  // El ojo va donde los tres contactos casi no muestran canto (x de la
  // cremallera, y entre los dos contactos de rueda con rueda).
  const WTG = [[-3.3, 0.47, GZ], [-3.3, 0.47, GZ], [-3.3, 0.48, GZ]];
  const WEYE = [[-4.6, 5.2, GZ + 36.4], [-4.6, 5.2, GZ + 36.0], [-4.6, 5.21, GZ + 35.8]];
  const WIDE = { p0: pre(WEYE[0], WTG[0]), p1: pre(WEYE[1], WTG[1]), p2: pre(WEYE[2], WTG[2]), t0: WTG[0], t1: WTG[1], t2: WTG[2], fov: 18.6 };
  const GRUA = [-3.2, 12.0, 15.0], GRUA_F = 1.6; // punto de control de la curva (como se ve) y curva del lente
  const CAM = {
    p0: [-3.05, 1.6, 8.6], p1: [-3.0, 1.55, 9.0], p2: [-2.68, 1.5, 9.3], p3: [-2.6, 1.48, 9.6],
    t0: [-3.0, 0.16, 1.0], t1: [-2.95, 0.18, 1.0], t2: [-2.58, 0.2, 0.8], t3: [-2.4, 0.2, 0.7],
    f0: 30, f2: 38, f3: 39,
  };
  function update(t) {
    // Cámara primero (todo lo demás la puede usar). Valores antes del dolly de
    // escenas.js (1.12). Desde 28.8 s, plano abierto (6.ª pasada: antes la
    // tienda OPEN salía cortada a la izquierda y MEGA CORP era una franja en
    // el borde derecho): las tiendas enteras a la izquierda (x ≥ 60 px) y la
    // torre entera a la derecha, que sale por arriba del cuadro como un
    // gigante, con el letrero lejos del borde. La cámara mira un poco hacia
    // abajo: las tiendas quedan arriba de la línea del subtítulo. Al crecer
    // el edificio la cámara sube un poco menos que él, para que se vea que
    // los pisos salen de la calle.
    // (10.ª pasada) La plataforma sube RISE en 1.85 s, con arranque y frenado,
    // empujada por la columna dentada; la cámara baja CAMB a la vez.
    const rise = RISE * E.inOutSine(clamp((t - T.spin) / 1.85));
    // (auditor, 5.ª pasada: de 23 a 27.5 la mitad de abajo era asfalto vacío.)
    // Hasta 27.5 la cámara está baja, del otro lado de la calle, con lente más
    // cerrado: la tienda y la dueña llenan la parte de arriba, la calle oscura
    // queda detrás del subtítulo y abajo entra la jardinera de la acera de
    // enfrente (primer plano). Después se abre al plano de la torre.
    // (7.ª pasada: el retroceso de 27.6 a 28.2 era un latigazo de 0.5 s.)
    // Ahora dura 1.4 s, de 27.1 a 28.5, con arranque y frenado suaves.
    // (8.ª pasada, auditor v8: «todo es diminuto y la mitad de abajo es parque
    // vacío».) Plano abierto más cerca y casi horizontal: la calle queda abajo
    // (y ≈ 1500), las tiendas en la mitad de abajo, los engranajes encima y la
    // torre sale por arriba del cuadro. Ver WIDE.
    const p = key(t, [[22.4, CAM.p0], [24.0, CAM.p1, E.inOut], [26.3, CAM.p2, E.inOutSine],
      [27.1, CAM.p3, E.inOutSine], [28.5, WIDE.p0, E.inOutSine], [32.5, WIDE.p1, E.inOutSine],
      [34.6, WIDE.p2, E.inOutSine]]);
    const tg = key(t, [[22.4, CAM.t0], [24.0, CAM.t1, E.inOut], [26.3, CAM.t2, E.inOutSine],
      [27.1, CAM.t3, E.inOutSine], [28.5, WIDE.t0, E.inOutSine], [32.5, WIDE.t1, E.inOutSine],
      [34.6, WIDE.t2, E.inOutSine]]);
    // (14.ª pasada, auditor v14: de 27.0 a 27.6 la cámara retrocedía rasante
    // sobre el seto, una banca y las balizas, que pasaban grandes por delante.)
    // De 27.1 a 28.5 la cámara va por una curva: primero sube mirando hacia
    // abajo a las tiendas (el borde de abajo del cuadro no pasa de la placita
    // que ya se veía) y recién arriba retrocede y baja al plano abierto. Así
    // nada del primer plano entra grande por abajo.
    let fovT = null;
    if (t > 27.1 && t < 28.5) {
      const s = E.inOutSine((t - 27.1) / 1.4);
      const A = CAM.t3.map((v, i) => v + (CAM.p3[i] - v) * DOLLY_G), B = WEYE[0];
      const s1 = 1 - s, ojo = A.map((v, i) => s1 * s1 * v + 2 * s * s1 * GRUA[i] + s * s * B[i]);
      const mira = CAM.t3.map((v, i) => lerp(v, WTG[0][i], s));
      mira[1] -= 0.22 * Math.sqrt(Math.sin(Math.PI * s)); // al subir mira un poco más abajo: la acera de las tiendas no baja a la franja del subtítulo
      p.splice(0, 3, ...pre(ojo, mira)); tg.splice(0, 3, ...mira);
      fovT = lerp(CAM.f3, WIDE.fov, Math.pow(s, GRUA_F));
    }
    const [sx, sy] = shake(t, T.rise + 0.1, 0.06, 1.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(tg[0], tg[1], tg[2]);
    // (12.ª) Plano abierto con tele (cámara lejos, lente cerrado): los cantos
    // de las ruedas casi no se ven. La niebla se corre con la cámara para que
    // el cuadro no se lave.
    { const dz = Math.max(0, Math.hypot(p[0] - tg[0], p[1] - tg[1], p[2] - tg[2]) * DOLLY_G - 15); scene.fog.near = 26 + dz; scene.fog.far = 80 + dz; }
    camera.fov = fovT ?? key(t, [[22.4, CAM.f0], [26.3, CAM.f2], [27.1, CAM.f3, E.inOutSine], [28.5, WIDE.fov, E.inOutSine]]);
    camera.updateProjectionMatrix();

    rayaM.opacity = 1 - seg(t, 26.6, 27.15, E.inOutSine); raya.visible = rayaM.opacity > 0.002; // se apaga antes de entrar en la franja (27.15)
    jard.position.x = JARD.x + 0.55 * seg(t, 27.1, 28.4, E.inOutSine); // (11.ª) queda entera en el plano abierto (llena la parte de abajo)

    // Luces de la tienda y café que aparece
    const lk = seg(t, T.lights, T.lights + 0.4);
    shop.userData.win.emissiveIntensity = 0.05 + lk * 0.42; // (11.ª) vitrina sin lavar: se ven los estantes
    shopLight.intensity = lk * 1.0;
    faroles.forEach((f) => { f.material.emissiveIntensity = 0.25 + lk * 0.5; });
    shop.userData.awning.rotation.x = 0.35 + Math.sin(t * 3) * 0.03;
    // (7.ª pasada: brotaba en menos de 0.4 s.) (11.ª, auditor v11: «nace de
    // cero en 0.2 s».) Sube desde debajo de la acera en 0.9 s, con arranque y
    // frenado suaves: primero asoma el techo y después el resto.
    // (14.ª pasada, auditor v14: «salta de bajo a alto entre 26.8 y 27.0».)
    // Ahora asoma en 26.5 (el «pop» de la mezcla) y crece a ritmo parejo
    // durante 0.75 s: lo que se ve sobre la acera sube casi a velocidad
    // constante (de 0.78 a 1.22 veces el promedio), sin salto en el medio.
    const cu = clamp((t - (T.cafe + 0.2)) / 0.75), ck = cu - 0.035 * Math.sin(2 * Math.PI * cu);
    cafe.position.y = TOPE - (1 - ck) * CAFE_H;
    cafe.visible = cu > 0.0001;

    // ---- la dueña ----
    // 22.4 barre la acera (peso de un pie al otro); 23.7 se agacha y en 24.1
    // salta con los brazos arriba cuando se prenden las luces; mira a la
    // cámara orgullosa; saluda con «small» (26.1); se echa atrás cuando sale
    // el gigante; se agarra de la baranda al subir y festeja con «leverage».
    const barre = 1 - seg(t, 23.45, 23.75);
    const sw = Math.sin((t - 22.4) * Math.PI * 2 * 1.35);
    const agacha = seg(t, 23.6, 23.95, E.out) * (1 - seg(t, 24.0, 24.12, E.in));
    const salto = Math.sin(clamp((t - 24.02) / 0.42) * Math.PI);
    const brazosArriba = seg(t, 23.98, 24.15, E.out) * (1 - seg(t, 24.55, 24.95));
    const aterriza = Math.sin(clamp((t - 24.42) / 0.3) * Math.PI);
    const saluda = seg(t, T.wave - 0.3, T.wave + 0.05, E.outBack) * (1 - seg(t, T.wave + 1.25, T.wave + 1.6));
    const mira = seg(t, T.rise, T.rise + 0.45, E.out) * (1 - seg(t, 29.6, 30.2));
    const gira = seg(t, 30.0, 30.6) * (1 - seg(t, 32.2, 32.5));
    const agarra = seg(t, T.spin - 0.2, T.spin + 0.15, E.out) * (1 - seg(t, 33.5, 33.8));
    const festeja = seg(t, 33.55, 33.85, E.outBack);
    const respira = Math.sin(t * 2.4) * 0.015;
    // (13.ª pasada, auditor v13: el café nacía atravesando a la dueña: el toldo
    // y el letrero le pasaban por las piernas y la escoba entraba en el café.)
    // Antes de que crezca, la dueña se corre dos pasitos a la izquierda, frente
    // a su tienda (25.45 a 26.1): el café crece donde no hay nadie.
    const corre = seg(t, 25.45, 26.1, E.inOutSine);
    const pasito = Math.sin(clamp((t - 25.45) / 0.65) * Math.PI * 2) * (t > 25.45 && t < 26.1 ? 1 : 0);
    const stepL = Math.max(0, pasito), stepR = Math.max(0, -pasito);
    const dx = lerp(-2.32, -2.12, seg(t, 22.4, 23.6, E.inOutSine)) - 0.55 * corre - mira * 0.06;
    duena.position.set(dx, DH + 0.03, 1.46 - mira * 0.06 - agarra * 0.08); // (10.ª) al agarrarse, sus manos quedan en la baranda, no por fuera
    duena.rotation.y = lerp(0.35 + sw * 0.25, -0.12, seg(t, 23.45, 23.9)) + gira * 0.9 - mira * 0.1;
    const hop = Math.max(0, salto) * 0.55;
    const extraY = hop + Math.abs(Math.sin((t - T.wave) * 7)) * 0.05 * saluda + Math.abs(Math.sin((t - 33.6) * 8)) * 0.06 * festeja * (1 - seg(t, 34.3, 34.6));
    duena.pose({
      // Brazo derecho con la escoba: barre de lado a lado; arriba al saltar.
      shRx: lerp(-0.75, -0.55, 1 - barre) - brazosArriba * 2.0 - agarra * 0.15 - festeja * 1.9 + sw * 0.08 * barre,
      shRz: 0.15 + sw * 0.32 * barre + brazosArriba * 0.35 + festeja * 0.2,
      elR: -0.35 - barre * 0.2 + brazosArriba * 0.15,
      shLx: -0.95 * barre - brazosArriba * 2.4 - saluda * 2.5 - agarra * 0.95 + mira * -0.55 - (1 - barre) * 0.08,
      shLz: -0.35 * barre + 0.12 + brazosArriba * 0.4 + saluda * (0.45 + Math.sin((t - T.wave) * 13) * 0.3) + mira * 0.15,
      elL: -0.5 * barre - 0.2 - saluda * 0.5 - mira * 0.6 - agarra * 0.2,
      twist: sw * 0.3 * barre,
      bend: 0.18 * barre + agacha * 0.3 - mira * 0.16 + agarra * 0.25 - festeja * 0.1 + respira,
      lean: -sw * 0.05 * barre,
      nod: 0.25 * barre + agacha * 0.15 - mira * 0.55 - brazosArriba * 0.2 + saluda * 0.08 - festeja * 0.2,
      look: gira * 0.3,
      hipL: -agacha * 0.6 - agarra * 0.35 - aterriza * 0.35 + sw * 0.08 * barre - stepL * 0.45, hipR: -agacha * 0.6 - agarra * 0.35 - aterriza * 0.35 - sw * 0.08 * barre - stepR * 0.45,
      knL: agacha * 1.0 + agarra * 0.6 + aterriza * 0.6 + stepL * 0.8, knR: agacha * 1.0 + agarra * 0.6 + aterriza * 0.6 + stepR * 0.8,
      y: 0,
      blink: blinkAt(t, 2), smile: 1 + brazosArriba * 0.4 + saluda * 0.3 - mira * 0.5 + festeja * 0.5, smileW: 1 + festeja * 0.3, brow: mira * 0.04 + brazosArriba * 0.03,
    });
    // Escoba: si la punta se mete en el piso, se inclina hacia adelante.
    escoba.rotation.set(0, 0, 0);

    // El gigante sale del suelo con temblor y polvo
    const tk = seg(t, T.rise, T.giants, E.inOutSine); // sube parejo, sin salir disparada del suelo
    tower.position.y = lerp(-14.5, 0, tk);
    tower.visible = tk > 0.001;
    // Un solo letrero «MEGA CORP», siempre entero y a la vista.
    // (9.ª pasada, auditor v9: el de abajo se fundía a media torre, faltaba
    // de 32.9 a 33.1 y el de arriba entraba cortado por arriba, «CORP» en los
    // 220 px de la app.) Un solo letrero, que con calma sube 0.35 por la
    // fachada, lejos de la franja del subtítulo (10.ª pasada: la cámara ya no
    // sube con la losa, así que el letrero queda fijo en la torre). El de
    // arriba ya no se usa.
    const { sign1, sign2 } = tower.userData;
    // (11.ª pasada) Fijo en la fachada: la torre sale del suelo por encima de
    // la franja del subtítulo y el letrero nunca la cruza.
    sign1.position.y = SIGNY;
    sign1.material.opacity = 1; sign1.visible = true;
    sign2.visible = false;
    dust.position.set(TX - 0.3, 0.1, TZ + 1.6); dust.update(clamp((t - T.rise) / 1.8), 2.2);
    // Engranajes: entran a su eje, engranan y suben la losa con la cremallera
    lift.position.y = rise + BASE;
    baranda.scale.y = Math.max(0.001, seg(t, T.spin - 0.65, T.spin - 0.1, E.outBack)); baranda.visible = t > T.spin - 0.65; // 0.55 s
    // (13.ª) La máquina crece desde la acera (0.9 s) y cada rueda crece en su
    // eje en cuanto la tapa la alcanza (0.55 s, sin salirse de la tapa): ya
    // en 29.3 se ven las tres ruedas. La cremallera sale de su ranura a la vez.
    // El rótulo de cada rueda aparece con su palabra (TECH 29.45, AI 30.3,
    // STRATEGY 31.7).
    const mk = seg(t, T.giants, T.giants + 0.9, E.inOutSine);
    maquina.scale.y = Math.max(0.001, mk); maquina.visible = mk > 0.001;
    const rkk = seg(t, 28.75, 29.3, E.inOutSine); // (13.ª) quieta antes de que STRATEGY llegue a su tamaño
    rk.position.set(XR, RY - 2.6 * (1 - rkk), GZ); rk.visible = rkk > 0.001;
    // Giros: sentidos opuestos y velocidades en proporción inversa al número
    // de dientes. Cada rueda crece ya en su fase, sin girar: achicada en su eje
    // queda dentro de su silueta final, así nunca pisa a la vecina.
    const gr = giros(rise);
    gears.forEach((g, i) => {
      const d = g.userData.d, c = centers[i];
      const kk = Math.min(seg(t, d.t0, d.t0 + 0.55, E.out), clamp((mk * py1 - c.y) / d.r));
      g.visible = kk > 0.001;
      g.scale.setScalar(Math.max(0.001, kk));
      g.position.copy(c);
      g.userData.wheel.rotation.z = gr[i];
      const lk = seg(t, d.at, d.at + 0.5);
      const lab = g.userData.lab; lab.rotation.z = 0; lab.scale.setScalar(Math.max(0.001, E.outBack(lk))); lab.visible = lk > 0.001;
    });
    polvoBase.position.set(-1.75, 0.05, 1.75); polvoBase.update(clamp((t - T.spin) / 1.6), 2.6);
    // Pies de la dueña en la losa y escoba sin atravesar el piso.
    {
      const piso = rise + BASE + DH + 0.03;
      duena.updateWorldMatrix(true, true);
      let lo = 9;
      for (const s of [-1, 1]) { D.legs[s].knee.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(D.legs[s].knee.children[1]); lo = Math.min(lo, b.min.y); }
      D.body.position.y += (piso - lo) / DS + extraY;
      duena.updateWorldMatrix(true, true);
      // (10.ª pasada, auditor v10: en la azotea la escoba pasaba por delante de
      // la baranda.) La escoba entera queda detrás de la baranda (z 1.68) y
      // sobre el piso: se inclina hacia donde se corrija.
      const cajaE = new THREE.Box3(), ZMAX = 1.68 - 0.025 - 0.02;
      const falla = () => { escoba.updateWorldMatrix(true, true); puntaEscoba.getWorldPosition(V); cajaE.setFromObject(escoba); return Math.max(0, piso + 0.003 - cajaE.min.y) + (t > T.spin - 0.65 ? Math.max(0, cajaE.max.z - ZMAX) : 0); };
      if (falla() > 0) {
        // Busca el giro más chico de la escoba (en x y en z) que la deje bien.
        let mejor = [9, 0, 0];
        for (let ax = -1.4; ax <= 1.401; ax += 0.1) for (let az = -1.0; az <= 1.001; az += 0.1) {
          escoba.rotation.set(ax, 0, az); const f = falla(), c = f * 100 + Math.abs(ax) + Math.abs(az);
          if (c < mejor[0]) mejor = [c, ax, az];
        }
        escoba.rotation.set(mejor[1], 0, mejor[2]);
      }
      escoba.updateWorldMatrix(true, true);
      sombraD.position.set(duena.position.x, DH + 0.035, duena.position.z);
      sombraD.scale.setScalar(1 - clamp(hop * DS * 2));
    }
  }
  if (typeof location !== "undefined" && /[?&]dbg=/.test(location.search)) globalThis.__gig = { THREE, scene, camera, plaza, gears, gearDef, centers, lift, maquina, rk, rkMesh, shop, cafe, tower, duena, escoba, baranda, GZ, XR, YC, PASO, giros, update };
  return { scene, camera, update, bloom: 0.3, envI: 0.5 };
}
