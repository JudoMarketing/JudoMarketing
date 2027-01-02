// Escenas 9 a 11 (segundos internos, off 8): de cero (50.6 a 55.8), los
// escalones (55.8 a 63.0) y los engranajes que se reparan (63.0 a 69.8).
// Retoque del 4 dic (pedido de Junior y auditoría del 2 dic): el cliente entero
// recibe las tuercas, escalones a la rodilla con la tienda más grande que él,
// y engranajes viejos y cuarteados que se cambian por nuevos, sin persona.
import * as THREE from "three";
import { decoTaller, decoEscalones } from "./ambientes.js";
import { rueda, fase, perfil, ENG } from "./engrane.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, shake, blinkAt, tienda, nut, bolt, coin, roundRect, camoTex, cloud, dustPuff, capaPelo } from "./kit.js";

// ---------- personajes ----------
export function junior() {
  const t = toy({ hair: "tufts", beard: true, glasses: true, shirtMap: camoTex(7), pants: "#2a2d36", shoes: "#dcdce2", skin: "#c98f62", skin2: "#b87a4e", tag: "YO" });
  relieveNuca(t.userData.head);
  return t;
}
// Ronda 12 (auditor v12, 87.9 a 88.7, caminata: de espaldas el pelo de
// Junior era una masa marrón pareja, como un gorro). Solo los mechones de
// atrás (los que no se ven de frente): más contraste entre vecinos, uno claro
// con brillo cálido, uno en sombra casi negra y el resto del tono de siempre,
// así de lejos se leen las tejas de mechones y no una bola lisa.
function relieveNuca(head) {
  const claro = mat("#6e4a2e", { r: 0.62 }), sombra = mat("#0d0805", { r: 0.9 });
  let i = 0;
  for (const m of head.children) {
    if (!m.isMesh || Array.isArray(m.material) || m.material.vertexColors || !m.material.color) continue;
    const c = m.material.color;
    if (!(c.r < 0.08 && c.g < 0.06 && c.b < 0.05)) continue; // solo el pelo (marrón muy oscuro, en lineal)
    if (m.position.z > -0.12 || m.position.y > 0.4) continue; // solo atrás, de la coronilla para abajo
    const h = Math.abs(Math.sin(m.position.x * 91.7 + m.position.y * 47.3) * 1000) % 1;
    if (h < 0.34) m.material = claro; else if (h < 0.6) m.material = sombra;
    i++;
  }
  return i;
}
// Pelo del cliente (auditor, 5.ª pasada: con óvalos encimados se leía como una
// tapa con escamas, un casco, sobre todo de espaldas). Ahora son mechones de
// verdad: tiras que se afinan hasta una punta, acostadas sobre el cráneo y
// peinadas desde un remolino en la coronilla (hacia adelante en el flequillo,
// hacia los lados sobre las orejas y hacia abajo en la nuca). Van en capas: la
// punta de cada fila tapa la raíz de la siguiente y la última sobresale de la
// base, así la línea del pelo queda rota en la frente, en los lados y en la nuca.
// Debajo hay una capa fina y oscura (para que no se vea piel entre mechones)
// que se degrada a la piel. Exportada: la usa también esc-e.js (por cliente()).
let _peloG = null;
function peloGeo() {
  if (_peloG) return _peloG;
  let k = 29;
  const rnd = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const R0 = 0.462, SY = 1.02, SZ = 0.96, YC = 0.0, ZC = 0.0;
  const sph = (az, la) => new THREE.Vector3(Math.sin(az) * Math.sin(la), Math.cos(la), Math.cos(az) * Math.sin(la));
  const angs = (u) => [Math.atan2(u.x, u.z), Math.acos(clamp(u.y, -1, 1))];
  // Hasta dónde puede llegar una punta (latitud desde arriba) según el lado:
  // frente arriba de las cejas, lados arriba de la oreja, nuca hasta el cuello.
  const tipLim = (az) => { const c = Math.cos(az); return c > 0 ? 1.36 + (0.98 - 1.36) * Math.pow(c, 2.2) : 1.36 + (2.3 - 1.36) * Math.pow(-c, 1.1); };
  const whorl = sph(Math.PI + 0.25, 0.42);
  const pos = [], col = [], idx = [];
  const pal = [new THREE.Color("#6a4429"), new THREE.Color("#5a3920"), new THREE.Color("#7a5232"), new THREE.Color("#623f25")];
  const dark = new THREE.Color("#3a2414"), tmp = new THREE.Color();
  // Ronda 12 (auditor v12, 87.9 a 88.7: de espaldas, una masa marrón pareja):
  // los mechones de atrás alternan un tono claro y uno oscuro, y el canto de
  // abajo de cada uno se hunde más en sombra (de frente no cambia nada).
  const palB = [new THREE.Color("#8c6038"), new THREE.Color("#4a2c16"), new THREE.Color("#7a5232"), new THREE.Color("#3c2412")], darkB = new THREE.Color("#1e120a");
  const NS = 12, NR = 8;
  function lock(u0, len, w0, h0, puff, swirl, ci) {
    // Dirección: lejos del remolino, girada (peinado hacia el lado derecho).
    let d = u0.clone().sub(whorl); d.addScaledVector(u0, -d.dot(u0));
    if (d.lengthSq() < 1e-6) d.set(1, 0, 0).addScaledVector(u0, -u0.x);
    d.normalize();
    // En los lados y la nuca el pelo cae hacia abajo (y un poco atrás), no en
    // diagonal hacia la cara.
    {
      const [az0, la0] = angs(u0), c0 = Math.cos(az0);
      const wd = clamp((la0 - 0.65) / 0.45) * clamp((0.75 - c0) / 0.6);
      const dn = new THREE.Vector3(0, -1, 0).addScaledVector(u0, u0.y); dn.z -= 0.25; dn.addScaledVector(u0, -dn.dot(u0));
      if (dn.lengthSq() > 1e-6) d.lerp(dn.normalize(), wd).normalize();
      swirl *= 1 - 0.7 * wd;
    }
    // Recorre el cráneo por un círculo máximo que se curva (swirl) y corta la
    // punta si se pasa de la línea del pelo.
    const pts = [];
    let u = u0.clone(), dd = d.clone();
    const step = len / R0 / NS;
    for (let i = 0; i <= NS; i++) {
      pts.push(u.clone());
      const nu = u.clone().multiplyScalar(Math.cos(step)).addScaledVector(dd, Math.sin(step)).normalize();
      dd = dd.clone().multiplyScalar(Math.cos(step)).addScaledVector(u, -Math.sin(step));
      dd.applyAxisAngle(nu, swirl * step); dd.addScaledVector(nu, -dd.dot(nu)).normalize();
      u = nu;
    }
    let n = pts.length;
    for (let i = 1; i < pts.length; i++) { const [az, la] = angs(pts[i]); if (la > tipLim(az)) { n = i; break; } }
    if (n < 5) return;
    const base = pos.length / 3;
    const atras = Math.cos(angs(u0)[0]) < -0.2;
    const cc = atras ? palB[ci % palB.length] : pal[ci % pal.length], dk = atras ? darkB : dark;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const uc = pts[i];
      const t = (i < n - 1 ? pts[i + 1].clone().sub(uc) : uc.clone().sub(pts[i - 1])).normalize();
      const b = new THREE.Vector3().crossVectors(uc, t).normalize();
      const w = w0 * Math.pow(1 - s, 0.5) * (0.6 + 0.4 * Math.sin(Math.min(1, s * 4) * Math.PI / 2)) + 0.003;
      const h = h0 * (1 - 0.6 * s);
      const rad = R0 + h * 0.75 + puff * Math.pow(1 - s, 1.6);
      for (let j = 0; j < NR; j++) {
        const f = (j / NR) * Math.PI * 2;
        const v = uc.clone().multiplyScalar(rad).addScaledVector(b, Math.cos(f) * w).addScaledVector(uc, Math.sin(f) * h);
        pos.push(v.x, v.y * SY + YC, v.z * SZ + ZC);
        // Raíz y canto de abajo más oscuros; la cresta, del color del mechón.
        tmp.copy(dk).lerp(cc, clamp((atras ? 0.45 : 0.62) + 0.4 * s + (atras ? 0.45 : 0.3) * Math.sin(f), 0, 1));
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < NR; j++) {
      const a = base + i * NR + j, b2 = base + i * NR + ((j + 1) % NR), c = a + NR, d2 = b2 + NR;
      idx.push(a, c, b2, b2, c, d2);
    }
    // Punta cerrada
    const tipI = pos.length / 3, last = pts[n - 1];
    const tv = last.clone().multiplyScalar(R0 + 0.012);
    pos.push(tv.x, tv.y * SY + YC, tv.z * SZ + ZC); col.push(cc.r, cc.g, cc.b);
    for (let j = 0; j < NR; j++) idx.push(base + (n - 1) * NR + j, tipI, base + (n - 1) * NR + ((j + 1) % NR));
  }
  // Raíces repartidas en la zona del pelo (espiral de Fibonacci), de la
  // coronilla hacia afuera: las de afuera se dibujan primero (quedan debajo).
  const roots = [];
  const NF = 120, GA = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NF; i++) {
    const y = 1 - (i + 0.5) / NF * 1.5, la = Math.acos(clamp(y, -1, 1)), az = i * GA;
    const lim = tipLim(az);
    if (la > lim - 0.2) continue;
    // Al frente las raíces quedan detrás de la frente (el flequillo baja hasta ahí).
    if (Math.cos(az) > 0.3 && la > 0.62) continue;
    roots.push([az, la]);
  }
  roots.sort((p, q) => q[1] - p[1]);
  roots.forEach(([az, la], i) => {
    const u0 = sph(az + (rnd() - 0.5) * 0.08, la);
    const top = la < 0.75;
    const len = (top ? 0.34 : 0.28) + rnd() * 0.12;
    lock(u0, len, 0.095 + rnd() * 0.025, 0.032 + rnd() * 0.008, top ? 0.035 + rnd() * 0.025 : 0.008, 0.8 + rnd() * 0.4, Math.floor(rnd() * 4));
  });
  // Flequillo: mechones largos de largos distintos que bajan a la frente,
  // barridos a un lado (la punta de cada uno a distinta altura).
  for (let j = 0; j < 8; j++) {
    const az = -0.95 + j * 0.27 + (rnd() - 0.5) * 0.06;
    lock(sph(az - 0.25, 0.32 + (j % 3) * 0.06), 0.36 + rnd() * 0.1, 0.075 + rnd() * 0.015, 0.036, 0.04, 0.9, j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  _peloG = g;
  return g;
}
export function peloCliente(head, color = "#5a3a22") {
  // Capa de abajo: oscura y fina, se degrada a la piel en el borde.
  const fadeM = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.9 });
  const cap = capaPelo(0.468, Math.PI * 0.29, Math.PI * 0.41, Math.PI * 0.66, fadeM, 4, { piel: "#e0b088", pelo: "#4a2f1b", banda: 0.12 }); cap.scale.set(1, 1.02, 0.96); head.add(cap);
  const hm = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.78, envMapIntensity: 0.6 });
  head.add(mesh(peloGeo(), hm));
  // (Sin patillas sueltas delante de la oreja: de perfil se leían como una
  // ranura oscura; agente K, 5.ª pasada. Los mechones de los lados bajan solos.)
}
export function cliente() {
  const t = toy({ shirt: "#2fa36b", pants: "#3a3f4f", hairColor: "#5a3a22", skin: "#e0b088", skin2: "#cf9a72", shoes: "#3a2a20", tag: "TÚ" });
  peloCliente(t.userData.head, "#5a3a22");
  return t;
}

// ---------- cinemática inversa sencilla ----------
const _m4 = new THREE.Matrix4();
// Lleva la mano (centro de la esfera) del brazo s al punto del mundo `target`.
// pole: hacia dónde sale el codo, en el espacio del torso.
export function armIK(tt, s, target, pole) {
  const { spine, arms } = tt.userData; const A = arms[s];
  tt.updateMatrixWorld(true);
  const T = spine.worldToLocal(target.clone());
  const d = T.sub(A.sh.position);
  const L1 = 0.34, L2 = 0.3;
  const L = clamp(d.length(), 0.1, L1 + L2 - 0.003);
  const th = d.normalize();
  const w = new THREE.Vector3(...(pole ?? [0.45 * s, -1, -0.35]));
  w.addScaledVector(th, -w.dot(th)).normalize();
  const alpha = Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1));
  const u = th.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(w, Math.sin(alpha));
  const f = th.clone().addScaledVector(u, -th.dot(u));
  if (f.lengthSq() < 1e-8) f.copy(w).negate();
  f.normalize();
  const Y = u.clone().negate(), X = new THREE.Vector3().crossVectors(Y, f);
  A.sh.quaternion.setFromRotationMatrix(_m4.makeBasis(X, Y, f));
  const gam = Math.acos(clamp((L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2), -1, 1));
  A.el.rotation.set(-(Math.PI - gam), 0, 0);
  tt.updateMatrixWorld(true);
}
// Pierna s: la suela va al punto del mundo `foot` (plano de la marcha).
export function legIK(tt, s, foot) {
  const { hips, legs } = tt.userData; const Lg = legs[s];
  tt.updateMatrixWorld(true);
  const p = hips.worldToLocal(foot.clone());
  const dz = p.z, dy = p.y;
  const L1 = 0.3, L2 = 0.315;
  const dist = clamp(Math.hypot(dz, dy), 0.08, L1 + L2 - 0.004);
  const phi = Math.atan2(dz, -dy);
  const a = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
  const b = Math.acos(clamp((L2 * L2 + dist * dist - L1 * L1) / (2 * L2 * dist), -1, 1));
  const t1 = phi + a, t2 = phi - b;
  Lg.hip.rotation.set(-t1, 0, 0); Lg.knee.rotation.x = t1 - t2;
  tt.updateMatrixWorld(true);
}
export function handPos(tt, s) { const v = new THREE.Vector3(); tt.userData.arms[s].hand.getWorldPosition(v); return v; }
// Sombra de contacto suave (un disco oscuro sobre el piso).
let _blobT;
export function blob(size = 0.34, op = 0.5) {
  if (!_blobT) _blobT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.55, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: _blobT, transparent: true, depthWrite: false, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.userData.op = op; m.renderOrder = 2;
  return m;
}
function burstAt(sp, t, t0, c, rad = 1.2, rise = 0.3) {
  const ps = sp.geometry.attributes.position;
  sp.userData.seeds.forEach((s, i) => { const k = clamp((t - t0 - s[3] * 0.15) / 0.8); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; ps.setXYZ(i, c.x + Math.cos(a) * Math.cos(b) * k * rad, c.y + Math.sin(b) * k * rad + k * rise, c.z + Math.sin(a) * Math.cos(b) * k * rad * 0.6); });
  ps.needsUpdate = true;
  sp.material.opacity = t > t0 ? 0.8 * (1 - clamp((t - t0 - 0.35) / 0.5)) : 0;
}

// ======================================================================
// 9. DE CERO: Junior le lanza tuercas y tornillos al cliente y en sus manos
// se arma una tienda pequeña.
// Voz (internos): If 50.91, anything 51.77, yet 52.32, build 52.77,
// scratch 53.51, based 54.19, need 54.87.
// ======================================================================
function plankTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const r = prng(5);
    for (let i = 0; i < 8; i++) { const c = 92 + Math.floor(r() * 22); g.fillStyle = `rgb(${c + 24},${c - 6},${c - 34})`; g.fillRect(0, i * 64, w, 64); g.fillStyle = "rgba(30,18,10,.55)"; g.fillRect(0, i * 64, w, 3); g.fillRect(Math.floor(r() * w), i * 64, 3, 64); }
  }, { repeat: [3, 3] });
}
// Tuerca o tornillo grande y claro (dorado, acero o lila satinado): se tienen
// que ver en el aire contra la camisa verde y el taller oscuro.
const PIEZA_COL = ["#f2c65a", "#e3e6ee", "#c9a5ff", "#f2c65a", "#e3e6ee", "#c9a5ff"];
function pieza(i, k = 1) {
  const col = PIEZA_COL[i % PIEZA_COL.length];
  const p = i % 2 ? nut(0.11 * k, col) : bolt(0.32 * k, col);
  if (i % 2 === 0) p.scale.setScalar(k);
  const m = mat(col, { r: 0.45, m: 0.55, env: 1.0 });
  p.traverse((o) => { if (o.isMesh) o.material = m; });
  return p;
}
function cajon() {
  const g = new THREE.Group();
  const wood = mat("#b07a45", { r: 0.75 }), dark = mat("#7a4f2a", { r: 0.8 });
  g.add(at(mesh(G.box(0.46, 0.03, 0.28, 0.01), dark), 0, 0.015, 0));
  for (const [x, z, w, d] of [[0, 0.13, 0.46, 0.03], [0, -0.13, 0.46, 0.03], [0.215, 0, 0.03, 0.28], [-0.215, 0, 0.03, 0.28]]) g.add(at(mesh(G.box(w, 0.16, d, 0.01), wood), x, 0.08, z));
  // Piezas adentro (asoman por arriba)
  const r = prng(17);
  g.userData.piezas = [];
  for (let i = 0; i < 7; i++) {
    const p = pieza(i, 0.6);
    p.position.set(-0.15 + r() * 0.3, 0.13 + r() * 0.03, -0.08 + r() * 0.16); p.rotation.set(r() * 3, r() * 3, r() * 3); g.add(p);
    g.userData.piezas.push(p);
  }
  return g;
}
const TOOL_Y = 1.95; // borde de arriba de las herramientas (local del tablero)
export async function deCero(ctx) {
  const { scene, camera } = stage({ top: "#241a40", bottom: "#4a3168", fog: "#33244f", fogNear: 12, fogFar: 34, keyColor: "#ffe6c8", key: 2.5, keyPos: [3.5, 7, 5], rimColor: "#b48cff", rim: 1.5, rimPos: [-5, 5, -5], hemiTop: "#c9b8ff", hemiBottom: "#3a2450", hemi: 0.5, shadowSize: 4 });
  // Taller: piso de tablas, banco y tablero de herramientas al fondo.
  const back = at(new THREE.Group(), 0, 1.725, -2.0); scene.add(back); decoTaller(back);
  // Herramientas del tablero (auditor, 5.ª pasada: las de arriba quedaban
  // cortadas en el borde de arriba del cuadro): se bajan dentro del cuadro.
  // Se esconden y se ponen otras, más cortas, colgadas más abajo y lejos de
  // los bordes de los lados (más de 60 px).
  back.children.forEach((o) => { if (o.isMesh && Math.abs(o.position.z + 2.08) < 1e-6 && o.position.y > 2) o.visible = false; });
  {
    const toolM = mat("#2a2735", { r: 0.45, m: 0.5 }), toolP = mat(C.purple, { r: 0.45, m: 0.25 }), toolO = mat("#ff5a1f", { r: 0.55 }), hookM = mat("#6a5a4a", { r: 0.6 });
    for (const [x, w, h, m] of [[-2.05, 0.1, 0.62, toolO], [-1.72, 0.42, 0.1, toolM], [-1.38, 0.1, 0.5, toolP], [0.92, 0.1, 0.55, toolM], [1.25, 0.38, 0.1, toolP], [1.55, 0.1, 0.6, toolO]]) {
      back.add(at(mesh(G.box(w, h, 0.07, 0.03), m), x, TOOL_Y - h / 2, -2.08));
      back.add(at(mesh(G.cyl(0.025, 0.025, 0.12, 8), hookM, false), x, TOOL_Y + 0.03, -2.1)).children.at(-1).rotation.x = Math.PI / 2;
    }
  }
  scene.add(at(mesh(G.box(14, 0.2, 12, 0.02), mat("#ffffff", { map: plankTex(), r: 0.85, unique: true })), 0, -0.1, -1));
  scene.add(at(mesh(G.box(8.2, 1.9, 0.1, 0.02), mat("#9c7a55", { r: 0.9 })), 0, 0.95, -4.25));
  // Junior (izquierda) con su cajón de piezas; el cliente (derecha) entero.
  const jr = junior(); at(jr, -0.84, 0, -0.15); jr.rotation.y = 0.45; scene.add(jr);
  const cl = cliente(); at(cl, 0.68, 0, 0.32); cl.rotation.y = -0.5; scene.add(cl);
  for (const ch of [jr, cl]) { const b = blob(1.0, 0.45); b.position.set(ch.position.x, 0.006, ch.position.z); scene.add(b); }
  // Etiquetas ME/YOU más bajas: con la cámara más cerca quedaban en los 220 px de arriba.
  for (const ch of [jr, cl]) ch.userData.tag.position.y = 2.5;
  const crate = cajon(); at(crate, 0.02, 0.0, 0.47); jr.userData.spine.add(crate);
  // Ronda 13 (auditor v13, 59.0 a 63.8: la caja nunca se vaciaba). Con cada
  // lanzamiento sale de la caja un tornillo y una tuerca (los más cercanos a
  // donde mete la mano), en el mismo cuadro en que aparecen en su mano.
  const sacar = (() => {
    const g = new THREE.Vector3(0.1, 0.13, 0.02), ps = crate.userData.piezas;
    const by = (par) => ps.filter((_, i) => i % 2 === par).sort((a, b) => a.position.distanceTo(g) - b.position.distanceTo(g));
    const bolts = by(0), nuts = by(1);
    return [0, 1, 2].map((k) => [bolts[k], nuts[k]]);
  })();
  // Seis piezas grandes y claras (auditor v3: las de antes eran chicas y
  // oscuras). Cada una llega a las manos del cliente y después se va a una
  // parte de la tienda, que se arma pieza por pieza.
  const r = prng(41);
  const NP = 6;
  const parts = [];
  for (let i = 0; i < NP; i++) { const p = pieza(i); scene.add(p); parts.push({ p, seed: [r(), r(), r(), r()] }); }
  // La tienda: base, paredes que suben, puerta, ventana, techo, toldo y letrero.
  const shop = tienda({ sign: "ABIERTO", lit: 0.7 }); const SS = 0.235; shop.scale.setScalar(SS); scene.add(shop);
  // Ronda 9 (auditor v9: las piezas esperaban flotando delante de sus manos).
  // La base es una bandeja de madera que el cliente sostiene desde que junta
  // las manos: más honda hacia adelante, así las piezas aterrizan en ella,
  // delante de donde suben las paredes, y se quedan acostadas ahí (tocándola)
  // hasta que les toca ir a su parte de la tienda.
  const TRAY_Z0 = -0.85, TRAY_Z1 = 2.05;
  const slab = at(mesh(G.box(2.6, 0.12, TRAY_Z1 - TRAY_Z0, 0.04), mat("#8a6a4a", { r: 0.8 })), 0, -0.06, (TRAY_Z0 + TRAY_Z1) / 2); shop.add(slab);
  const [wallsM, roofM, awnM, doorM, winM, signM] = shop.children;
  const bases = shop.children.map((m) => ({ pos: m.position.clone(), rot: m.rotation.clone() }));
  // Orden de armado (internos) y qué pieza (tuerca/tornillo) se va a cada parte.
  // La base (bandeja) sale cuando junta las manos, antes del primer lanzamiento.
  const B = { slab: 51.95, walls: 53.85, door: 54.1, win: 54.22, roof: 54.38, awn: 54.6, sign: 54.82 };
  const feed = [["walls", 0], ["walls", 1], ["door", 2], ["win", 3], ["roof", 4], ["awn", 5]];
  const feedM = { walls: wallsM, door: doorM, win: winM, roof: roofM, awn: awnM };
  // Dónde se atornilla cada pieza (espacio de la tienda, sin escala): punto de
  // la superficie de afuera y su normal. Las dos de las paredes van en las
  // esquinas de adelante de la base, fuera de donde suben las paredes.
  // Ronda 10 (auditor v10, 62.0: el perno entraba de lado en el bloque y una
  // tuerca quedaba en la arista; medido, las piezas se hundían 0.02 en la
  // pared y el tornillo del techo pasaba a 5 mm de la cara). Las dos de las
  // paredes van más afuera de la esquina (la cabeza ya no toca la pared), la
  // de la puerta arriba de la puerta (pasa por encima del tornillo acostado de
  // al lado) y la del techo al frente, arriba a la derecha (no sube a la cara).
  const SURF = [[0.93, 0, 0.92, 0, 1, 0], [-0.95, 0, 1.0, 0, 1, 0], [-0.45, 0.92, 0.7, 0, 0, 1], [0.36, 0.55, 0.7, 0, 0, 1], [0.5, 1.32, 0.7, 0, 0, 1], [0, 1.15, 0.7, 0, 0, 1]];
  const SCREW = 0.15, _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
  // (La tarjeta «Your Business» de arriba se quitó: duraba 0.8 s, no se leía en
  // el teléfono y entraba en la franja de 220 px de la app.)
  const sp = sparkles(36, "#e7d4ff", 0.1, 3); scene.add(sp);
  const sp2 = sparkles(26, "#fff1b8", 0.1, 9); scene.add(sp2);

  // Ronda 8 (auditor v8: Junior tenía los brazos quietos y las piezas volaban
  // solas). Tres lanzamientos de 0.45 s: mete la mano en el cajón, saca dos
  // piezas (se ven en su mano), echa el brazo atrás girando el torso y lanza
  // por abajo; las piezas salen de su mano. El cliente estira el cuenco hacia
  // cada par y lo baja un poco al recibirlo.
  const T = { shrug: 51.35, cup: 51.8, toss0: 51.7, gap: 0.45, build: 53.4, done: 55.0, lift: 55.12 };
  const FLY = 0.48, REL_U = 0.62;
  const NT = NP / 2; // lanzamientos de dos piezas
  // Puntos del cuerpo del cliente (en su espacio local) para las manos.
  const cLocal = (x, y, z) => cl.localToWorld(new THREE.Vector3(x, y, z));
  const jLocal = (x, y, z) => jr.localToWorld(new THREE.Vector3(x, y, z));
  function tossPhase(t) {
    // Devuelve en qué lanzamiento va y su fase 0..1.
    const i = Math.floor((t - T.toss0) / T.gap);
    if (i < 0 || i > NT - 1) return null;
    return { i, u: (t - T.toss0 - i * T.gap) / T.gap };
  }
  // Punto de suelta del lanzamiento (fijo: Junior no se desplaza).
  // Tiro por abajo, suave (antes salía a la altura del hombro y el arco pasaba
  // delante de la cara y del pecho del cliente).
  const RELEASE_LOCAL = [0.5, 1.02, 0.56];
  const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
  // Ronda 11: agarre de la bandeja por los lados (ver «Ronda 11» en update).
  const SLAB_HX = 1.3, GRIP_Z = -0.05, GRIP_K = 0.85, GRIP_TILT = [0.94, 0.34], TH_R = 0.036;
  const _qG = new THREE.Quaternion(), _qE = new THREE.Quaternion(), _mG = new THREE.Matrix4(), _iS = new THREE.Matrix4(), _p = new THREE.Vector3();
  // Distancia (mundo) de la palma y los dedos (sin el pulgar) a la tabla;
  // negativa si se meten. Con los vértices de cada pieza.
  // Ronda 13 (auditor v13, 59.93 a 60.00 del video: la tabla aparecía de
  // golpe en sus manos, a lo ancho completo). Ahora nace entre sus palmas,
  // chica y fina, y crece en 0.45 s: a lo ancho (las manos la toman por los
  // cantos desde que llega a ellas y se abren con ella), a lo hondo y a lo
  // grueso (la cara de arriba queda siempre en el mismo lugar).
  const SLAB_T = 0.45, KX0 = 0.35;
  const slabK = (t) => { const u = clamp((t - B.slab) / SLAB_T), g = u * u * (3 - 2 * u); // (parejo: se ve crecer los 0.45 s)
    return { x: lerp(0.03, 1, g), y: lerp(0.25, 1, g), z: Math.max(0.001, g) }; };
  const slabGrow = (k) => { slab.scale.set(k.x, k.y, k.z); slab.position.y = -0.06 * k.y; slab.position.z = lerp(GRIP_Z, (TRAY_Z0 + TRAY_Z1) / 2, k.z); };
  function handToSlab(hand, k) {
    // (en el espacio de la tienda, sin la escala de la tabla que crece)
    slabGrow(k); shop.updateWorldMatrix(true, false); _iS.copy(shop.matrixWorld).invert();
    const hx = SLAB_HX * k.x, hy = 0.06 * k.y, hz = ((TRAY_Z1 - TRAY_Z0) / 2) * k.z, cz = slab.position.z, cy = slab.position.y;
    let m = 1e9;
    hand.traverse((o) => {
      if (!o.isMesh || o === hand.children[1]) return;
      const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        _p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(_iS);
        const dx = Math.abs(_p.x) - hx, dy = Math.abs(_p.y - cy) - hy, dz = Math.abs(_p.z - cz) - hz;
        const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)), ins = Math.min(Math.max(dx, dy, dz), 0);
        m = Math.min(m, (out + ins) * SS);
      }
    });
    return m;
  }
  // (ronda 10: solo para medir choques con números; no hace nada en el video)
  if (globalThis.__dbgD) globalThis.__dbgD.deCero = { cl, jr, shop, slab, parts: parts.map((o) => o.p), wallsM, roofM, awnM, doorM, winM, signM };
  function update(t) {
    // ---- Cámara primero (todo lo demás no depende de ella)
    // Más cerca que antes (CAM): los dos más grandes, las manos y las piezas
    // arriba del subtítulo y los pies debajo de él (y no un piso vacío abajo).
    const CAM = 0.9;
    // (auditor v6: de 62.0 a 63.0 del video ME quedaba pegado al borde
    // izquierdo. La cámara ya no se corre a la derecha: el punto de mira se
    // queda entre los dos y el acercamiento final es más suave.)
    const p0 = key(t, [[50.3, [0.0, 2.3, 6.3]], [52.1, [0.03, 2.25, 6.1], E.inOutSine], [53.8, [0.06, 2.17, 5.95], E.inOutSine], [56.1, [0.08, 2.1, 5.85], E.inOutSine]]);
    const tg = key(t, [[50.3, [-0.1, 0.8, 0.05]], [52.1, [-0.09, 0.8, 0.05], E.inOutSine], [53.8, [-0.08, 0.84, 0.1], E.inOutSine], [56.1, [-0.07, 0.9, 0.15], E.inOutSine]]);
    const p = p0.map((v, i) => tg[i] + (v - tg[i]) * CAM);
    camera.position.set(...p); camera.lookAt(...tg); camera.fov = 46; camera.updateProjectionMatrix();

    // ME y YOU se van antes del fundido de 63.8 (que no se vean dos YOU a la vez).
    for (const ch of [jr, cl]) { const tg2 = ch.userData.tag, k = 1 - seg(t, 55.2, 55.6); tg2.visible = k > 0.01; tg2.material.opacity = k; }
    // ---- Cliente
    const shrug = Math.sin(clamp((t - T.shrug) / 0.75) * Math.PI);
    const cup = seg(t, T.cup - 0.25, T.cup + 0.2, E.inOut);
    const lift = seg(t, T.lift, T.lift + 0.45, E.outBack);
    const lookShop = seg(t, T.build - 0.1, T.build + 0.3) * (1 - seg(t, T.lift + 0.3, T.lift + 0.7));
    const breathe = Math.sin(t * 2.1) * 0.008;
    cl.pose({ y: breathe + shrug * 0.025, nod: -0.05 + lookShop * 0.2 - lift * 0.08, look: -0.35 * (1 - lookShop) + lift * 0.25, cock: shrug * 0.12, blink: blinkAt(t, 4), brow: shrug * 0.04 + lift * 0.03, smile: 0.9 + lift * 0.5 - shrug * 0.2, smileW: 1 + lift * 0.25, bend: lookShop * 0.06 });
    // Manos: caídas, se abren en el encogimiento, se juntan en cuenco y suben la tienda.
    // Recibe: el cuenco va al encuentro de cada par (hacia Junior y arriba) y
    // cede al recibirlo.
    let catchDip = 0, reach = 0;
    for (let k = 0; k < NT; k++) {
      const tl = landT(2 * k) + 0.03;
      reach = Math.max(reach, Math.sin(clamp((t - (tl - 0.32)) / 0.42) * Math.PI));
      catchDip += Math.max(0, Math.sin(clamp((t - tl) / 0.26) * Math.PI)) * 0.04;
    }
    // Ronda 11 (auditor v11, 60.4 a 63.8: la bandeja parecía flotar delante
    // de la panza, apoyada en los antebrazos, con las manos colgando debajo).
    // Ahora la bandeja va en su lugar fijo delante de él (sube, baja y se
    // adelanta con cada recibida) y las manos la toman por los lados: la palma
    // mira hacia adentro y arriba, apoyada en el canto de abajo, los dedos se
    // doblan por debajo y el pulgar queda encima de la tabla. La mano se
    // acerca hasta tocar la tabla (a 0.003) sin meterse; se mide con los
    // vértices de la palma y de los dedos contra la caja de la tabla.
    const boardL = [0, 1.03 + lift * 0.05 - catchDip + reach * 0.05, 0.57 + lift * 0.1 + reach * 0.06];
    shop.position.copy(cLocal(...boardL)); shop.rotation.y = cl.rotation.y; shop.updateMatrixWorld(true);
    const gw = E.inOut(clamp((t - (B.slab - 0.4)) / 0.4)) * cup;
    const axW = new THREE.Vector3(1, 0, 0).applyQuaternion(cl.quaternion), azW = new THREE.Vector3(0, 0, 1).applyQuaternion(cl.quaternion);
    for (const s of [-1, 1]) {
      const A = cl.userData.arms[s];
      const rest = [0.36 * s, 0.68, 0.12], sh = [0.5 * s, 0.98, 0.22], cp = [0.13 * s, 0.72, 0.56];
      const qc = rest.map((v, j) => lerp(lerp(v, sh[j], shrug), cp[j], cup));
      // Palma de canto contra el canto de la tabla (un poco hacia arriba),
      // dedos hacia adelante: el índice estirado a lo largo del canto, los
      // otros tres doblados por debajo; el pulgar nace arriba y se acuesta
      // encima de la tabla, hacia adentro.
      const n = axW.clone().multiplyScalar(-s * GRIP_TILT[0]).add(new THREE.Vector3(0, GRIP_TILT[1], 0)).normalize();
      const f = azW.clone().addScaledVector(n, -azW.dot(n)).normalize();
      const X = n.clone().multiplyScalar(-s), Y = f.clone().negate(), Z = new THREE.Vector3().crossVectors(X, Y);
      _qG.setFromRotationMatrix(_mG.makeBasis(X, Y, Z));
      const out = axW.clone().multiplyScalar(s);
      const root = shop.localToWorld(new THREE.Vector3(s * SLAB_HX * Math.max(slabK(t).x, KX0), 0, GRIP_Z)).addScaledVector(out, TH_R + 0.002).add(new THREE.Vector3(0, TH_R + 0.003, 0));
      const grip = root.clone().sub(A.hand.children[1].userData.p0.clone().applyQuaternion(_qG));
      const tgt = cLocal(...qc).lerp(grip, gw);
      for (let it = 0; it < 10; it++) { // (ronda 13: 10 vueltas; con la tabla creciendo, 4 no alcanzaban)
        armIK(cl, s, tgt, [0.9 * s, -1, -0.2]);
        A.el.updateWorldMatrix(true, false); A.el.getWorldQuaternion(_qE);
        A.hand.quaternion.identity().slerp(_qE.invert().multiply(_qG), gw);
        cl.userData.dedos[s](lerp(0.35, GRIP_K, gw));
        // (el índice casi estirado, a lo largo del canto)
        { const fi = A.hand.children[5]; fi.rotation.z = lerp(fi.rotation.z, -s * 0.2, gw); fi.children[1].rotation.z = lerp(fi.children[1].rotation.z, -s * 0.15, gw); }
        cl.updateMatrixWorld(true);
        if (t <= B.slab) break; // (antes de que nazca la tabla no hay con qué chocar)
        const d = handToSlab(A.hand, slabK(t));
        if (d < 0.004) tgt.addScaledVector(out, 0.005 - d); else break;
      }
      // Pulgar: desde su raíz, acostado encima de la tabla (a 0.003), hacia
      // adelante y adentro.
      const th = A.hand.children[1];
      A.hand.updateWorldMatrix(true, false);
      const rootW = th.userData.p0.clone(); A.hand.localToWorld(rootW);
      const ta = azW.clone().multiplyScalar(0.6).addScaledVector(axW, -s * 0.8).normalize();
      const yTop = shop.localToWorld(new THREE.Vector3(s * SLAB_HX, 0, GRIP_Z)).y;
      // El centro va 0.07 adelante de la raíz (así el pulgar queda sobre la tabla); si la raíz quedó más alta, el
      // pulgar baja hacia la punta y es la punta la que se apoya (a 0.004).
      const thC = rootW.clone().addScaledVector(ta, 0.07);
      let a2 = ta.clone();
      for (let k = 0; k < 4; k++) { thC.y = yTop + TH_R + 0.004 - Math.min(0, a2.y) * 0.0375; thC.copy(rootW).addScaledVector(a2, 0.07).setY(yTop + TH_R + 0.004 - Math.min(0, a2.y) * 0.0375); a2 = thC.clone().sub(rootW).normalize(); if (a2.y > 0) a2 = ta.clone(); }
      ta.copy(a2);
      const thL = A.hand.worldToLocal(thC.clone());
      A.hand.getWorldQuaternion(_qE);
      const thQ = _qE.invert().multiply(new THREE.Quaternion().setFromUnitVectors(_Y, ta.clone().negate()));
      const tw = gw * E.inOut(clamp((t - B.slab) / 0.3)); // (con la tabla ya a la vista)
      th.position.copy(th.userData.p0).lerp(thL, tw);
      th.quaternion.setFromEuler(th.userData.r0).slerp(thQ, tw);
    }
    cl.updateMatrixWorld(true);
    const az = azW;
    const onPalm = (o) => shop.localToWorld(new THREE.Vector3(0, 0, 0)).addScaledVector(axW, o[0]).add(new THREE.Vector3(0, o[1] - 0.2, 0)).addScaledVector(azW, o[2] - 0.15);

    // ---- Junior: abraza el cajón con la izquierda y lanza con la derecha
    const tp = tossPhase(t);
    const ready = Math.sin(clamp((t - 51.55) / 0.5) * Math.PI);
    // Torso: se tuerce hacia atrás al echar el brazo y hacia el cliente al soltar.
    const twistK = tp ? key(tp.u, [[0.3, [0]], [0.52, [-0.26], E.inOut], [0.68, [0.22], E.inOut], [1.0, [0.02], E.inOut]])[0] : 0;
    const dipK = tp ? Math.sin(clamp((tp.u - 0.4) / 0.35) * Math.PI) : 0;
    jr.pose({ y: Math.sin(t * 2.3) * 0.008 + ready * 0.03 - dipK * 0.025, bend: -ready * 0.07 + dipK * 0.06, cock: ready * -0.1, look: 0.45 - twistK * 0.4, nod: 0.05 - ready * 0.12, blink: blinkAt(t, 9), smile: 1.25, smileW: 1.15, twist: twistK, side: -twistK * 0.15 });
    jr.updateMatrixWorld(true);
    const crateTop = new THREE.Vector3(0.1, 0.18, 0.02); crate.localToWorld(crateTop);
    armIK(jr, -1, (() => { const v = new THREE.Vector3(-0.2, -0.02, 0.05); crate.localToWorld(v); return v; })(), [-0.9, -1, -0.3]);
    {
      const inCrate = crateTop.clone().add(new THREE.Vector3(0, 0.02, 0));
      // Atrás y abajo, detrás de la cadera (el brazo se ve echar atrás), y
      // adelante por abajo hasta la suelta; después sigue hacia arriba.
      const back = jLocal(0.45, 0.72, -0.3), rel = jLocal(...RELEASE_LOCAL), follow = jLocal(0.48, 1.42, 0.56);
      let tgt;
      if (!tp) tgt = t < T.toss0 ? jLocal(0.46, 0.75, 0.15).lerp(inCrate, seg(t, T.toss0 - 0.4, T.toss0)) : jLocal(0.46, 0.75, 0.15).lerp(follow, 1 - seg(t, T.toss0 + NT * T.gap, T.toss0 + NT * T.gap + 0.4, E.inOut));
      else {
        const u = tp.u;
        if (u < 0.25) tgt = (tp.i === 0 ? inCrate.clone() : follow.clone().lerp(inCrate, E.inOut(u / 0.25)));
        else if (u < 0.32) tgt = inCrate.clone();
        else if (u < 0.5) tgt = inCrate.clone().lerp(back, E.inOut((u - 0.32) / 0.18));
        else if (u < REL_U) tgt = back.clone().lerp(rel, E.in((u - 0.5) / (REL_U - 0.5)));
        else tgt = rel.clone().lerp(follow, E.out((u - REL_U) / (1 - REL_U)));
      }
      armIK(jr, 1, tgt, [0.8, -1, -0.5]);
    }
    const relW = jLocal(...RELEASE_LOCAL);
    const handJ = handPos(jr, 1);
    sacar.forEach((par, k) => { const tGrab = T.toss0 + k * T.gap + 0.3 * T.gap; for (const q of par) q.visible = t <= tGrab; });

    // ---- Piezas: salen de la mano en la suelta, vuelan en arco y caen en las
    // palmas; al empezar el armado flotan sobre las manos y cada una entra en
    // su parte de la tienda (se encoge al encajar y la parte aparece ahí).
    function landT(i) { return T.toss0 + Math.floor(i / 2) * T.gap + REL_U * T.gap + (i % 2) * 0.06 + FLY; }
    // (en fila delante de la tienda y más arriba que su techo, a 0.6 de su
    // tamaño: así ninguna toca la caja mientras espera su turno)
    // (auditor, 5.ª pasada: la fila quedaba a la altura de la boca, pegada a la
    // cara). Ahora flota en arco delante de las manos, del lado de Junior y por
    // fuera de la silueta del torso, a la altura del pecho; desde ahí cada pieza
    // va a su parte por delante de la tienda.
    // Ronda 8 (auditor v8: la tuerca se metía en la cabeza del tornillo; con
    // dos piezas sueltas por lanzamiento se encimaban en la mano, en el aire y
    // en las palmas). Ahora cada lanzamiento es un tornillo con su tuerca
    // enroscada en la rosca (debajo de la cabeza): vuelan juntos como una sola
    // pieza. En las palmas el tornillo sube a su lugar de espera, parado, y la
    // tuerca se desenrosca girando hasta salir por la punta y baja a su lugar,
    // justo debajo. Lugares separados 0.17 (antes 0.07).
    // (en arco delante de las manos, del lado de Junior, más adelante que el
    // camino por donde llegan los lanzamientos; el primero va al lugar más
    // lejano, así los que suben después no pasan por un lugar ocupado)
    // (en el arco quedan los tres tornillos con su tuerca puesta; la tuerca se
    // desenrosca justo antes de que su tornillo o ella se vayan a la tienda y
    // espera debajo)
    // Ronda 9: cada lanzamiento (tornillo con su tuerca enroscada) aterriza en
    // la bandeja que sostiene en las palmas y se queda acostado ahí, apuntando
    // hacia adelante, uno al lado del otro (el primero en el lado más lejano,
    // así los que llegan después no pasan por encima de uno ya puesto). Justo
    // antes de irse a su parte, la tuerca se desenrosca girando hasta salir
    // por la punta y queda parada en la bandeja, delante del tornillo.
    const _qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    const NUT_ON = -0.02, NUT_OFF = -0.24, UNS = 0.24, LIE = 0.55, LIE_H = 0.059;
    const REST_X = [0.65, 0.05, -0.55], REST_Z = 1.3; // (ronda 10: corridas 0.05, la tuerca de la esquina izquierda ya no toca la de al lado)
    const restQ = new THREE.Quaternion().setFromUnitVectors(_Y, new THREE.Vector3(0, 0, -1)).premultiply(shop.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(_Y, Math.PI / 6));
    const restW = (k) => shop.localToWorld(new THREE.Vector3(REST_X[k], 0, REST_Z)).add(new THREE.Vector3(0, LIE_H, 0));
    // Pose del tornillo k (con su tuerca) y su escala antes del armado.
    function unitPose(k, seed) {
      const tGrab = T.toss0 + k * T.gap + 0.3 * T.gap, t0 = T.toss0 + k * T.gap + REL_U * T.gap, tl = t0 + FLY;
      const pos = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
      let sc = 1;
      const dest = restW(k);
      if (t < t0) {
        // En la mano de Junior, desde que lo saca del cajón hasta soltarlo.
        pos.copy(handJ).add(new THREE.Vector3(0, 0.07, 0.03));
        q.setFromEuler(e.set(0.4 + seed[2], seed[3] * 3, 0.3));
      } else if (t < tl) {
        // Curva que entra a la bandeja por delante y desde arriba (el punto de
        // control queda delante de las manos: nunca cruza el torso ni la cara).
        const k2 = clamp((t - t0) / FLY);
        // (ronda 11: con las manos en los cantos de la tabla, el arco pasa más
        // alto y más adelante, por encima de la mano del lado de Junior)
        const ctrl = cLocal(-0.22, 0, 1.12); ctrl.y = Math.max(relW.y, dest.y) + 0.42;
        const a = (1 - k2) * (1 - k2), b = 2 * k2 * (1 - k2), c = k2 * k2;
        pos.set(a * relW.x + b * ctrl.x + c * dest.x, a * relW.y + b * ctrl.y + c * dest.y, a * relW.z + b * ctrl.z + c * dest.z);
        q.setFromEuler(e.set(t * 7 + seed[2] * 6, t * 5 + seed[3] * 6, 0));
        // Ya acostado al tocar la bandeja (gira a su pose en el último tramo).
        q.slerp(restQ, E.inOut(clamp((k2 - 0.55) / 0.45)));
        sc = lerp(1, LIE, k2);
      } else {
        // Rebote corto en la bandeja y queda acostado.
        const ub = (t - tl) / 0.2;
        pos.copy(dest); if (ub < 1) pos.y += Math.abs(Math.sin(ub * Math.PI)) * 0.025 * (1 - ub);
        q.copy(restQ);
        sc = LIE;
      }
      // Cuándo se desenrosca la tuerca: antes de que salga el primero de los dos.
      const tGoMin = Math.min(...[2 * k, 2 * k + 1].map((j) => { const [pc, f] = feed[j]; return (pc === "walls" ? 53.98 + f * 0.08 : B[pc]) - 0.34; }));
      return { pos, q, sc, tGrab, t0, tl, tU: Math.max(tl + 0.25, tGoMin - UNS - 0.02) };
    }
    parts.forEach(({ p, seed }, i) => {
      const k = Math.floor(i / 2), U = unitPose(k, parts[2 * k].seed);
      const [piece, fi] = feed[i];
      // (fi es el número de la pieza: antes sumaba hasta 0.3 s y el tornillo
      // seguía afuera cuando la parte ya había salido)
      const tIn = piece === "walls" ? 53.98 + fi * 0.08 : B[piece], tGo = tIn - 0.34;
      let sH = U.sc;
      if (i % 2 === 0) { p.position.copy(U.pos); p.quaternion.copy(U.q); }
      else {
        // Tuerca: enroscada en la rosca del tornillo; se desenrosca girando por
        // el eje hasta salir por la punta y baja a su lugar.
        // (gira dos vueltas exactas: queda parada sobre una cara, como al llegar)
        const uns = seg(t, U.tU, U.tU + UNS, E.inOut), off = lerp(NUT_ON, NUT_OFF, uns);
        const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(U.q);
        p.position.copy(U.pos).addScaledVector(axis, off * U.sc);
        // (ronda 10: al girar, la punta del hexágono bajaba 0.009 dentro de la
        // bandeja; sube lo que sobresale la punta en cada ángulo)
        { const ph = (uns * Math.PI * 4) % (Math.PI / 3); p.position.y += 0.1188 * U.sc * (Math.cos(Math.PI / 6 - ph) - Math.cos(Math.PI / 6)); }
        // (ronda 10: girada 30°, apoyada en una cara y no en una punta: la punta
        // se metía 0.009 en la bandeja)
        p.quaternion.copy(U.q).multiply(_qx).multiply(new THREE.Quaternion().setFromAxisAngle(_Z, Math.PI / 6 - uns * Math.PI * 4));
      }
      const vis0 = U.tGrab;
      // Y entran en su parte de la tienda (auditor, 4.ª pasada: atravesaban la
      // caja). Se acercan a la superficie de afuera, se alinean con ella y se
      // atornillan: giran y se hunden mientras se achican, y se esconden antes
      // de que aparezca la parte. Nunca cruzan una pared de lado.
      const go = seg(t, tGo, tIn - SCREW, E.inOut), sc = clamp((t - (tIn - SCREW)) / SCREW);
      const s0 = piece === "walls" ? 0.24 : 0.3, sG = lerp(sH, s0, go) * (1 - 0.9 * E.in(sc));
      p.scale.setScalar(sG);
      if (go > 0) {
        const [sx, sy, sz, nx, ny, nz] = SURF[i];
        const n = new THREE.Vector3(nx, ny, nz).applyQuaternion(shop.quaternion).normalize();
        const surf = shop.localToWorld(new THREE.Vector3(sx, sy, sz));
        const half = (i % 2 ? 0.055 : 0.16) * sG;
        // Centro: la punta toca la superficie y se hunde hasta 0.022.
        // (ronda 10: la punta toca la superficie, a 0.004, y ahí se achica; antes
        // se hundía 0.022)
        const pre = surf.clone().addScaledVector(n, half + 0.004 + 0.02 * (1 - sc));
        p.position.lerp(pre, go);
        // (ronda 8: sale hacia adelante en arco; en línea recta pasaba por el
        // lugar de la pieza de al lado)
        // (ronda 9: desde la bandeja sube primero, así no roza la tuerca que
        // queda delante ni las piezas acostadas de al lado)
        // (ronda 10: sube 0.14, lo justo para pasar sobre las acostadas; con 0.3
        // el tornillo del techo pasaba delante de la boca)
        { const bu = Math.pow(Math.sin(go * Math.PI), 0.3); p.position.addScaledVector(az, 0.12 * bu).y += 0.14 * bu; }
        const qa = new THREE.Quaternion().setFromUnitVectors(i % 2 ? _Z : _Y, n);
        const qs = new THREE.Quaternion().setFromAxisAngle(n, sc * Math.PI * 5);
        p.quaternion.slerp(qs.multiply(qa), go);
      }
      p.visible = t > vis0 && t < tIn;
    });
    // ---- La tienda se arma pieza por pieza sobre las palmas
    const pop = (t0, d = 0.24) => clamp((t - t0) / d);
    // Bandeja: crece en 0.5 s en sus manos (ronda 9).
    // (ronda 11: la tabla sale de entre sus manos, a lo ancho completo, y
    // crece hacia adelante; las manos ya la toman por los cantos)
    slab.visible = t > B.slab; slabGrow(slabK(t));
    {
      // Paredes: suben desde la base (no aparece un cubo entero de golpe).
      const k = E.out(pop(B.walls, 0.45)), b = bases[0].pos;
      wallsM.visible = k > 0.001; wallsM.scale.set(1, Math.max(0.001, k), 1); wallsM.position.set(b.x, b.y * k, b.z);
    }
    for (const [m, t0, idx, dz] of [[doorM, B.door, 3, 0.6], [winM, B.win, 4, 0.6]]) {
      const k = E.outBack(pop(t0, 0.22)), b = bases[idx].pos;
      m.visible = k > 0.001; m.position.set(b.x, b.y, b.z + (1 - Math.min(1, k)) * dz); m.scale.setScalar(Math.max(0.001, Math.min(1.15, k)));
    }
    {
      // Techo: baja desde arriba y rebota al encajar.
      const k = E.outBounce(pop(B.roof, 0.32)), b = bases[1].pos;
      // (baja poco: desde 1.6 cruzaba la cara del cliente; auditor, 5.ª pasada)
      roofM.visible = t > B.roof; roofM.position.set(b.x, b.y + (1 - k) * 0.12, b.z + (1 - E.out(pop(B.roof, 0.32))) * 0.4); // (ronda 10: desde arriba rozaba la barbilla; ahora baja desde adelante)
    }
    {
      // Toldo: se despliega girando sobre su borde.
      const k = E.outBack(pop(B.awn, 0.3)), b = bases[2];
      awnM.visible = t > B.awn; awnM.rotation.set(lerp(-1.5, b.rot.x, k), b.rot.y, b.rot.z); awnM.scale.set(1, 1, Math.max(0.001, Math.min(1, k * 1.2)));
    }
    { const k = E.outBack(pop(B.sign, 0.25)); signM.visible = k > 0.001; signM.scale.setScalar(Math.max(0.001, k)); }
    shop.userData.win.emissiveIntensity = 0.15 + seg(t, T.done, T.done + 0.3) * 0.8;
    burstAt(sp, t, B.roof + 0.2, onPalm([0, 0.35, 0]), 0.45);
    burstAt(sp2, t, T.done, onPalm([0, 0.35, 0]), 0.6);
  }
  return { scene, camera, update, bloom: 0.3, envI: 0.6 };
}

// ======================================================================
// 10. ESCALONES: el cliente sube escalones a la altura de la rodilla hasta
// su tienda (más grande que él); el plan se palomea y las monedas le caen
// en las manos.
// Voz (internos): create 56.41, strategy 56.91, position 57.61,
// business 58.25, really 58.95, belongs 59.45, clear 60.51, plan 60.75,
// honest 61.45, budget 61.93.
// ======================================================================
// Ronda 12 (auditor v12: «Strategy / Position / Budget» medían ~22 px en el
// video). Letra de 120 sobre 720 (antes 68 sobre 560) y el tablero un 60 %
// más ancho: unos 48 px en el video. Casillas más chicas, texto casi de borde
// a borde.
const PLAN_W = 720, PLAN_H = 700, PLAN_ROW = (i) => 262 + i * 152, PLAN_BOX = 56, PLAN_TX = 108;
function planTex() {
  return canvasTex(PLAN_W, PLAN_H, (g, w, h) => {
    g.fillStyle = "#fffaf0"; roundRect(g, 0, 0, w, h, 34); g.fill();
    g.fillStyle = "#5b1fd6"; roundRect(g, 0, 0, w, 140, 34); g.fill(); g.fillRect(0, 90, w, 50);
    g.fillStyle = "#ffffff"; g.font = "700 100px Poppins"; g.textAlign = "center"; g.fillText("PLAN", w / 2, 106);
    g.textAlign = "left";
    ["Estrategia", "Posición", "Presupuesto"].forEach((txt, i) => {
      const y = PLAN_ROW(i);
      g.strokeStyle = "#7b5cc4"; g.lineWidth = 8; roundRect(g, 22, y - PLAN_BOX / 2, PLAN_BOX, PLAN_BOX, 12); g.stroke();
      // El texto empieza en PLAN_TX (el check verde no le tapa la primera
      // letra) y se achica solo si no cabe hasta el borde.
      g.fillStyle = "#1b1928"; let fs = 126; g.font = `700 ${fs}px Poppins`;
      while (g.measureText("Presupuesto").width > w - PLAN_TX - 14 && fs > 80) { fs -= 2; g.font = `700 ${fs}px Poppins`; }
      g.fillText(txt, PLAN_TX, y + fs * 0.36);
    });
  });
}
// Moneda dorada satinada con canto estriado (auditor v3: las de antes eran
// cilindros café mate que parecían galletas).
let _cantoT;
function monedaMats() {
  if (!_cantoT) _cantoT = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = "#d99a1c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = "#ffd25a"; g.fillRect(x, 0, 4, h); g.fillStyle = "#a8700e"; g.fillRect(x + 4, 0, 1, h); }
  }, { repeat: [6, 1] });
  const side = new THREE.MeshStandardMaterial({ map: _cantoT, roughness: 0.42, metalness: 0.45, envMapIntensity: 1.0 });
  const face = mat("#ffc93c", { r: 0.4, m: 0.45, env: 1.0, emissive: "#6a4200", ei: 0.25 });
  const relief = mat("#ffe07a", { r: 0.38, m: 0.45, env: 1.0, emissive: "#6a4a00", ei: 0.2 });
  return { side, face, relief };
}
function moneda(R = 0.16, H = 0.045) {
  const { side, face, relief } = monedaMats();
  const g = new THREE.Group();
  g.add(mesh(G.cyl(R, R, H, 40), [side, face, face]));
  // Borde levantado y centro con relieve en la cara de arriba.
  const ring = at(mesh(new THREE.TorusGeometry(R * 0.86, R * 0.06, 8, 40), relief, false), 0, H / 2, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.add(at(mesh(G.cyl(R * 0.45, R * 0.45, 0.008, 24), relief, false), 0, H / 2 + 0.003, 0));
  return g;
}
function checkMark(sz = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1fae5b") });
  const a = mesh(G.box(0.07 * sz, 0.16 * sz, 0.03, 0.01), m, false); a.position.set(-0.045 * sz, -0.02 * sz, 0); a.rotation.z = 0.8; g.add(a);
  const b = mesh(G.box(0.07 * sz, 0.32 * sz, 0.03, 0.01), m, false); b.position.set(0.055 * sz, 0.04 * sz, 0); b.rotation.z = -0.6; g.add(b);
  return g;
}
export async function escalones(ctx) {
  // Plano abierto final: punto de mira, giro, inclinación y distancia de la cámara.
  const FIN = [3.86, 1.68, -0.55, -0.42, 0.48, 9.4]; // (ronda 9: x 3.78 → 3.86, con la tienda más a la derecha)
  const CRX = 1.6, CRY = 0, CRD = 2.5; // cuánto más a la izquierda mira la grúa al empezar
  const PIES_Y = 990, TOP_Y = 265, DOLLY = 1.22; // DOLLY: el de escenas.js para esta escena
  const _cam = new THREE.PerspectiveCamera(55, 1080 / 1920, 0.1, 200);
  const { scene, camera } = stage({ top: "#3346c4", bottom: "#ffad80", fog: "#eab09c", fogNear: 16, fogFar: 46, keyColor: "#ffe2c0", key: 3.0, keyPos: [-3, 9, 6], rimColor: "#c9a5ff", rim: 1.3, rimPos: [6, 4, -4], hemiTop: "#c8d0ff", hemiBottom: "#6a4a3a", hemi: 0.45, shadowSize: 7 });
  decoEscalones(scene);
  const r = prng(77);
  for (let i = 0; i < 7; i++) { const c = cloud(90 + i, 0.9 + r() * 0.8); c.position.set(-8 + r() * 22, 8.5 + r() * 4, -15 - r() * 6); scene.add(c); }
  scene.add(at(mesh(G.box(26, 0.3, 18, 0.05), mat("#cfb28f", { r: 0.9 })), 2, -0.15, -2));
  for (let i = 0; i < 7; i++) scene.add(at(mesh(G.box(0.05, 0.01, 18, 0.002), mat("#b89a78", { r: 0.9 }), false), -4 + i * 2.4, 0.005, -2));
  // Escalones más hondos hacia la cámara (de z -0.9 a 2.5): con la cámara en
  // diagonal llenan la parte de abajo del cuadro (auditor, 5.ª pasada).
  // (auditor v6: con la grúa más abierta, abajo quedaba piso vacío; los
  // escalones, el descanso y la plataforma llegan hasta z 4.5.)
  const N = 6, SX = 0.5, SY = 0.24, D = 5.4, DZ = 1.8;
  const H = (k) => k * SY; // altura del escalón k (k = N + 1 es la plataforma)
  const barCols = ["#8c74d8", "#8167d4", "#765ad0", "#6b4ccc", "#6040c8", "#5634c2"];
  const treads = [];
  for (let i = 1; i <= N; i++) {
    scene.add(at(mesh(G.box(SX * 0.98, H(i), D, 0.04), mat(barCols[i - 1], { r: 0.7 })), (i - 0.5) * SX, H(i) / 2, DZ));
    const m = new THREE.MeshStandardMaterial({ color: "#e2d8fb", roughness: 0.6, emissive: "#7b2dff", emissiveIntensity: 0 });
    scene.add(at(mesh(G.box(SX * 0.98, 0.05, D, 0.02), m), (i - 0.5) * SX, H(i) + 0.005, DZ));
    treads.push(m);
  }
  // Descanso de baldosas al pie de la escalera: al principio, con la cámara
  // cerca, llena la parte de abajo del cuadro (antes era piso beige vacío).
  {
    const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#5f4a9a"; g.fillRect(0, 0, w, h); const r2 = prng(41); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = 150 + Math.floor(r2() * 14); g.fillStyle = `rgb(${c - 10},${c - 30},${c + 50})`; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); } }, { repeat: [3, 4] });
    scene.add(at(mesh(G.box(2.8, 0.024, D, 0.01), mat("#ffffff", { map: tile, r: 0.8, unique: true })), -1.4, 0.012, DZ));
  }
  const PX0 = N * SX, PW = 3.8, PY = H(N + 1);
  scene.add(at(mesh(G.box(PW, PY, 6.35, 0.05), mat("#4c2bb8", { r: 0.7 })), PX0 + PW / 2, PY / 2, 1.325));
  const topM = new THREE.MeshStandardMaterial({ color: "#e2d8fb", roughness: 0.6, emissive: "#7b2dff", emissiveIntensity: 0 });
  scene.add(at(mesh(G.box(PW, 0.05, 6.35, 0.02), topM), PX0 + PW / 2, PY + 0.005, 1.325));
  const levelAt = (x) => (x < 0 ? 0 : x >= PX0 ? PY : H(Math.floor(x / SX) + 1));
  // Monedas: una pila por escalón, cada una más alta (la gráfica que crece).
  // (auditor v8: la pila del primer escalón quedaba cortada por el borde
  // izquierdo en el plano abierto. El primer escalón queda sin monedas, «de
  // cero», y la gráfica crece desde el segundo.)
  // Ronda 10 (auditor v10, 66.0 a 70.7 del video: el subtítulo tapaba las
  // pilas de los escalones de arriba y seguían chicas; pedido de Junior: «las
  // monedas no se ven»). Tres pilas grandes (monedas de radio 0.22, antes 0.16)
  // en los escalones 4, 5 y 6, adelante (del lado de la cámara, lejos de su
  // ruta): en el plano final quedan debajo de la franja del subtítulo y arriba
  // de los 420 px de abajo. Crecen cuando la grúa ya se detuvo (durante la
  // subida pasarían por detrás del subtítulo). Sin moneda de canto (se metía
  // en la pila).
  // Ronda 12 (auditor v12, 63.9 a 68.4 del video: tres agujeros negros en
  // los escalones de la derecha, las pilas subían de ellos cuando él ya
  // estaba arriba, y él subía lejos, por el borde izquierdo). Ahora no hay
  // agujeros: una pila por escalón, del 2 al 6, a la vista desde el primer
  // cuadro, al lado de su camino (un poco adelante de sus pies, del lado de la
  // cámara), cada una más alta (la gráfica que crece). Cuando él pisa ese
  // escalón le caen dos monedas encima a la pila, que brilla con un destello.
  const stacks = [], COIN_R = 0.2, COIN_H = 0.055, PILA_Z = 1.45;
  const STK = [[2, 2, 3], [3, 2, 4], [4, 3, 5], [5, 4, 6], [6, 5, 7]]; // escalón, monedas al principio, al final
  const stackFace = [], stackCoins = [];
  for (const [i, n0, n1] of STK) {
    const st = at(new THREE.Group(), (i - 0.5) * SX, H(i) + 0.03, PILA_Z); scene.add(st);
    const faces = [], coins = [];
    for (let k = 0; k < n1; k++) {
      const c = moneda(COIN_R, COIN_H); c.position.set(Math.sin(k * 2.1) * 0.01, COIN_H / 2 + k * (COIN_H + 0.003), Math.cos(k * 1.3) * 0.008); c.rotation.y = k * 0.7; st.add(c);
      c.userData.y = c.position.y; coins.push(c);
      c.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((mm) => { if (mm.emissive && !faces.includes(mm)) faces.push(mm); }); });
    }
    faces.forEach((m) => { m.userData.ei0 = m.emissiveIntensity; });
    stacks.push(st); stackFace.push(faces); stackCoins.push(coins);
  }
  const stackSp = STK.map(([i]) => { const sp = sparkles(18, "#ffe08a", 0.08, 60 + i); scene.add(sp); return sp; });
  // Arriba: su negocio (más grande que él), el pin «aquí» y el plan.
  const SHX = PX0 + 2.3, SHZ = -0.8; // (ronda 9: 0.3 más a la derecha, con aire entre él y la puerta)
  // Tienda alta con una puerta por la que el cliente cabe (más alta que él).
  const SH = 2.3, SW = 1.6;
  const shop = tienda({ sign: "ABIERTO", lit: 0.6, w: SW, h: SH, d: 1.4 }); shop.scale.setScalar(1.32); at(shop, SHX, PY, SHZ); shop.rotation.y = -0.18; scene.add(shop);
  {
    const door = shop.children[3];
    door.geometry = G.box(0.62, 1.56, 0.06, 0.03); door.position.set(-SW * 0.25, 0.78, 0.72);
    shop.add(at(mesh(G.sph(0.035, 12), mat("#e8c46a", { r: 0.4, m: 0.7 }), false), -SW * 0.25 + 0.22, 0.8, 0.76));
    shop.userData.awning.position.y = SH * 0.82;
    const win = shop.children[4]; win.position.y = 1.02; win.scale.y = 1.45;
  }
  // Puntos que tienen que quedar dentro del cuadro (ronda 9): las esquinas del
  // techo, del toldo y de la base de la tienda, y la punta del pin.
  const shopPts = [];
  {
    shop.updateMatrixWorld(true);
    const L = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { L.push([sx * 0.86, SH + 0.16, sz * 0.76], [sx * 0.8, 0, sz * 0.7]); }
    for (const sx of [-1, 1]) L.push([sx * 0.85, SH * 0.82, 1.2]);
    for (const q of L) shopPts.push(new THREE.Vector3(...q).applyMatrix4(shop.matrixWorld));
  }
  // (más chico y más bajo: con la cámara nueva quedaba en los 220 px de arriba)
  const PIN_Y = PY + 3.1; const pin = at(new THREE.Group(), SHX, PIN_Y, SHZ); pin.scale.setScalar(0.64); scene.add(pin);
  shopPts.push(new THREE.Vector3(SHX, PIN_Y + 0.68, SHZ));
  const pm = mat(C.purple, { r: 0.45, m: 0.1, emissive: "#4a17b0", ei: 0.25 });
  pin.add(at(mesh(G.sph(0.26, 32), pm), 0, 0.72, 0));
  const pcone = at(mesh(new THREE.ConeGeometry(0.225, 0.52, 32), pm), 0, 0.36, 0); pcone.rotation.x = Math.PI; pin.add(pcone);
  pin.add(at(mesh(G.sph(0.1, 20), mat("#ffffff", { r: 0.5 })), 0, 0.74, 0.19));
  // (más a la derecha: el tablero quedaba a 20 px del borde; margen ≥ 80 px)
  const BX = 2.26, BZ = -1.2, BY = 3.05; // (ronda 12: tablero más grande, un poco más a la izquierda y más bajo)
  const board = at(new THREE.Group(), BX, 0, BZ); board.rotation.y = 0.3; scene.add(board); // (ronda 12: más girado, más angosto en pantalla con la letra igual de alta: deja pasar las monedas entre el tablero y su cabeza)
  board.add(at(mesh(G.box(0.09, BY, 0.09, 0.02), mat("#6a4128", { r: 0.8 })), 0, BY / 2, -0.06));
  const BW = 1.9, BH = BW * PLAN_H / PLAN_W;
  const face = new THREE.MeshStandardMaterial({ map: planTex(), roughness: 0.7 });
  const plate = at(new THREE.Group(), 0, BY + BH / 2, 0); board.add(plate);
  plate.add(mesh(G.box(BW + 0.08, BH + 0.08, 0.05, 0.03), [mat("#3a2a20"), mat("#3a2a20"), mat("#3a2a20"), mat("#3a2a20"), face, mat("#3a2a20")]));
  const checks = [0, 1, 2].map((i) => { const c = checkMark(0.62); c.position.set(-BW / 2 + ((22 + PLAN_BOX / 2) / PLAN_W) * BW, BH / 2 - (PLAN_ROW(i) / PLAN_H) * BH, 0.045); plate.add(c); return c; });
  // Lo que no puede salir por la izquierda cuando la cámara se corre (ronda 9).
  const leftPts = [];
  { board.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(board); for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) leftPts.push(new THREE.Vector3(bb.min.x, y, z)); }
  for (const st of stacks) leftPts.push(st.position.clone().add(new THREE.Vector3(-0.2, 0, 0)));
  const client = cliente(); client.scale.setScalar(0.78); scene.add(client);
  const CS = 0.78; // el cliente a escala: la tienda y su puerta le quedan grandes
  // Etiqueta YOU del mismo tamaño en pantalla que en las otras escenas (unos
  // 229 px de ancho, como en «de cero») y centrada justo arriba de la cabeza
  // (auditor, 4.ª pasada: aquí salía de 140 px y corrida). Se calcula al
  // dibujar, con la cámara real (ya con el dolly de escenas.js).
  {
    const tag = client.userData.tag, hw = new THREE.Vector3(), cd = new THREE.Vector3(), tw = new THREE.Vector3();
    tag.onBeforeRender = (r, sc, cam) => {
      client.userData.head.getWorldPosition(hw);
      cam.getWorldDirection(cd);
      const d = tw.copy(hw).sub(cam.position).dot(cd);
      const ws = (229 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / 960, hs = ws * 0.252 / 0.62;
      tw.copy(hw); tw.y += 0.46 * CS + 0.06 + hs * 0.5 + hs * 0.25;
      tag.position.copy(client.worldToLocal(tw));
      tag.scale.set(ws / CS, hs / CS, 1);
      tag.updateMatrixWorld();
    };
  }
  const shL = blob(0.5, 0.9), shR = blob(0.5, 0.9); scene.add(shL, shR);
  const bodyBlob = blob(0.85, 0.5); scene.add(bodyBlob);
  const FALL_R = 0.17, COIN_SIDE = -0.72, COIN_CURVA = 0.36, CUP_DX = -0.2; // (ronda 12: ~62 px en el video, antes 0.13, ~30 px; COIN_SIDE: cuánto a la izquierda de sus manos caen; ronda 14: con el cuenco corrido CUP_DX hacia ese lado, la columna queda donde estaba y la curva hacia las manos empieza 0.36 arriba de ellas, no 0.12)
  const fallC = Array.from({ length: 4 }, () => { const c = coin(FALL_R); const { side, face } = monedaMats(); c.children[0].material = [side, face, face]; c.children[1].material = mat("#ffe07a", { r: 0.38, m: 0.45, env: 1.0, emissive: "#6a4a00", ei: 0.2 }); scene.add(c); return c; });
  const glint = sparkles(26, "#ffe08a", 0.1, 5); scene.add(glint);
  const pinSp = sparkles(26, "#dcc6ff", 0.12, 8); scene.add(pinSp);
  const shopSp = sparkles(30, "#fff1b8", 0.12, 12); scene.add(shopSp);
  // Ronda 9 (auditor v9 y pedido de Junior: la tiendita saltaba de sus manos
  // a lo alto de la escalera en 2 o 3 cuadros, y arriba quedaba una miniatura,
  // más chica que su cabeza, hasta 66.6 del video). Ahora la escena empieza con
  // su tienda ya arriba, a su tamaño (más grande que él), y él al pie de la
  // escalera mirándola, con las manos libres.
  // Plan de pasos: cada uno sube un escalón con el pie que guía y el otro se junta.
  const CZ = 0.35;
  // Arriba da un solo paso y se queda al lado de su tienda, a la izquierda de
  // la puerta (ronda 9, auditor v9: llegaba hasta la puerta y en pantalla
  // quedaba con la nariz pegada a ella y al pomo, de 68.2 a 70.6 del video).
  const xs = [-0.3]; for (let k = 1; k <= N; k++) xs.push((k - 0.5) * SX); xs.push(PX0 + 0.4);
  const hs = [0]; for (let k = 1; k <= N; k++) hs.push(H(k)); hs.push(PY);
  const P = 0.5, T0 = 56.2; // pasos más lentos: sube con peso hasta 60.2 (68.2 del video)
  // (ronda 13: los pies pisan la parte de atrás de cada huella, con el talón a
  // 2 cm del borde, no el centro: desde el centro la pierna no alcanzaba la
  // huella de arriba y la espinilla rozaba la arista del escalón siguiente)
  const TRAIL_K = 1.15;
  const xsF = xs.map((x, k) => (k >= 1 && k <= N ? x - SX / 2 + 0.12 : x));
  const steps = []; for (let k = 1; k < xs.length; k++) steps.push({ t0: T0 + (k - 1) * P, x0: xs[k - 1], x1: xs[k], f0: xsF[k - 1], f1: xsF[k], h0: hs[k - 1], h1: hs[k], lead: k % 2 ? -1 : 1 });
  const TEND = T0 + steps.length * P;
  // El plano se abre justo después del corte (auditor v6: el tablero tenía que
  // verse desde 64.5 del video y YOU quedaba detrás del subtítulo mientras la
  // cámara abría en 65.8 a 67.0). Abre de 63.95 a 65.05 del video y después es
  // una grúa: el plano abierto cuyo punto de mira sube con YOU, así sus pies
  // quedan siempre arriba de y≈1000 y la tienda y el pin entran cuando él ya
  // va arriba.
  // (auditor v7: la cámara subía en unos 0.5 s de 64.1 a 64.6; ahora el
  // cambio de plano dura 1.5 s con una curva suave.)
  // Ronda 10 (auditor v10, 64.0 a 65.2 del video: el techo y el letrero OPEN
  // quedaban en los 220 px de arriba y la tienda salía cortada por la derecha
  // mientras la cámara abría). La escena empieza ya en el plano abierto (sin el
  // seguimiento de cerca): la tienda entra entera desde el primer cuadro y la
  // grúa solo se acerca y sube con él.
  // Tablero: entra en «create» (64.41) y se palomea con su palabra: strategy
  // 64.91, position 65.61, budget 69.93 (segundos del video).
  const T = { shop: 58.5, turn: TEND + 0.05, pin: 59.25, plan: 56.65, look: 60.2, c1: 56.97, c2: 57.61, c3: 61.93, coins: 61.4, cheer: 62.25 };
  const coinLand = (i) => T.coins + 0.32 + i * 0.22; // (ronda 12: más separadas, no se enciman al caer)
  function climbState(t) {
    // x, nivel y fase de cada pie (en mundo, plano de la marcha)
    if (t < T0) return { x: xs[0], y: 0, fL: [xs[0], 0], fR: [xs[0], 0], tilt: 0, arm: 0, idle: true };
    const k = Math.floor((t - T0) / P);
    if (k >= steps.length) return { x: xs.at(-1), y: hs.at(-1), fL: [xs.at(-1), hs.at(-1)], fR: [xs.at(-1), hs.at(-1)], tilt: 0, arm: 0, idle: true };
    const s = steps[k], u = (t - s.t0) / P;
    const pl = E.inOut(clamp(u / 0.42)), pb = E.inOut(clamp((u - 0.18) / 0.6)), py = E.inOut(clamp((u - 0.28) / 0.55)), pt = E.inOut(clamp((u - 0.42) / 0.5)); // (ronda 13: el de atrás despega al apoyar el de adelante; antes en 0.55 ya no alcanzaba la huella)
    const lift = s.h1 > s.h0 ? 0.26 : 0.08;
    const lead = [lerp(s.f0, s.f1, pl), lerp(s.h0, s.h1, pl) + Math.sin(pl * Math.PI) * lift];
    const trail = [lerp(s.f0, s.f1, pt), lerp(s.h0, s.h1, pt) + Math.pow(Math.sin(pt * Math.PI), 0.6) * lift * TRAIL_K]; // (ronda 13: más alto y antes, 1.15 y no 0.8: la espinilla pasa por encima de la arista)
    // Peso: baja al cargar el pie de adelante y se empuja hacia arriba.
    const dip = -0.05 * Math.sin(clamp(u / 0.35) * Math.PI) + 0.02 * Math.sin(clamp((u - 0.45) / 0.4) * Math.PI);
    return { s, pt, lift, x: lerp(s.x0, s.x1, pb) - 0.04, y: lerp(s.h0, s.h1, py) + dip, fL: s.lead < 0 ? lead : trail, fR: s.lead < 0 ? trail : lead, tilt: (s.h1 > s.h0 ? 0.22 : 0.06) * Math.sin(clamp((u - 0.05) / 0.8) * Math.PI), arm: Math.sin(u * Math.PI) * s.lead, idle: false };
  }
  // Ronda 13: pie plano sobre la huella (ver «Ronda 13» en update). El zapato
  // (hijo de la rodilla) gira al revés que la pierna sobre el tobillo, el punto
  // que legIK lleva al destino (0.315 debajo de la rodilla).
  const _qK = new THREE.Quaternion(), _qC = new THREE.Quaternion(), ANK = new THREE.Vector3(0, -0.315, 0), PIE_C = new THREE.Vector3(0, 0.065, 0.06);
  const topAt = (x) => (x < 0 ? 0.024 : levelAt(x) + 0.03); // cara de arriba de la huella (o del descanso)
  function piePlano(s) {
    const knee = client.userData.legs[s].knee, foot = knee.children[1];
    client.updateMatrixWorld(true);
    knee.getWorldQuaternion(_qK); client.getWorldQuaternion(_qC);
    foot.quaternion.copy(_qK.invert().multiply(_qC));
    foot.position.copy(ANK).add(PIE_C.clone().applyQuaternion(foot.quaternion));
    foot.updateMatrixWorld(true);
  }
  // Huella más alta debajo del zapato (de talón a punta, hacia donde mira).
  const sueloPie = (x) => { const fx = Math.sin(client.rotation.y); let f = -1; for (let k = 0; k <= 12; k++) f = Math.max(f, topAt(x + fx * lerp(-0.125, 0.245, k / 12) * CS)); return f + 0.004; };
  const RL = 0.3 + 0.315 - 0.006; // alcance de la pierna (espacio de la cadera, como legIK)
  function pie(s, x, y, z) {
    // Si la pierna no llega al destino (el pie de atrás cuando el cuerpo ya
    // avanzó), el pie se levanta hacia la cadera (como al despegar el talón)
    // y nunca baja de la huella que le queda debajo: antes legIK lo dejaba
    // donde alcanzaba, metido en la contrahuella del escalón de arriba.
    const hips = client.userData.hips;
    client.updateMatrixWorld(true);
    const w = new THREE.Vector3(x, Math.max(y, sueloPie(x)), z);
    const hip = client.userData.legs[s].hip.position;
    for (let it = 0; it < 6; it++) {
      const p = hips.worldToLocal(w.clone()), dz = p.z - hip.z, dy = p.y - hip.y, d = Math.hypot(dz, dy);
      if (d > RL) { const k = RL / d; p.z = hip.z + dz * k; p.y = hip.y + dy * k; w.copy(hips.localToWorld(p)); }
      const fl = sueloPie(w.x);
      if (w.y >= fl - 1e-4) break;
      w.y = fl;
    }
    legIK(client, s, w);
    piePlano(s);
    // Si la pierna estirada no llega por 1 a 3 cm (de pie, al respirar), el
    // zapato baja eso sobre la espinilla (lo tapa la pierna) y apoya.
    {
      const knee = client.userData.legs[s].knee, foot = knee.children[1], a = knee.localToWorld(ANK.clone()), dy = a.y - w.y;
      if (dy > 0.002 && dy < 0.03) { const fw = foot.getWorldPosition(new THREE.Vector3()); fw.y -= dy; foot.position.copy(knee.worldToLocal(fw)); foot.updateMatrixWorld(true); }
    }
    if (globalThis.__dbgD) (globalThis.__dbgD.pies ??= {})[s] = [x, y, z, w.x, w.y];
  }
  // (ronda 10: solo para medir choques con números; no hace nada en el video)
  if (globalThis.__dbgD) globalThis.__dbgD.escalones = { client, shop, stacks, fallC, board, pin, camera, scene, THREE };
  function update(t) {
    // ---- Cámara: sigue al cliente en la subida y abre en la plataforma
    const st = climbState(t);
    // Abre antes (auditor, 4.ª pasada: a los 67.0 del video la tienda quedaba
    // cortada arriba y a la derecha, con el letrero en los 220 px de arriba).
    // Cámara en diagonal desde adelante a la izquierda, mirando escaleras
    // arriba (auditor, 5.ª pasada: de frente la mitad de abajo era piso beige
    // vacío). Así los escalones de abajo, más cerca, llenan la parte de abajo
    // del cuadro y la tienda con el pin queda arriba a la derecha.
    const orbit = (tg, yaw, pit, dist) => { const d = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)]; return { p: tg.map((v, i) => v + d[i] * dist), tg }; };
    // Siguiéndolo: más cerca; los pies quedan arriba de la franja del subtítulo.
    // (auditor v7: subía en unos 0.5 s de 64.1 a 64.6. La causa: seguía cada
    // escalón a saltos.) Sigue la subida suavizada (promedio de un paso).
    let ax = 0, ay = 0;
    for (let k = 0; k <= 4; k++) { const w = k % 4 ? 0.25 : 0.125, c = climbState(t + (k / 4 - 0.5) * P); ax += c.x * w; ay += c.y * w; }
    // Abierto: la tienda entera, el pin debajo de los 220 px de arriba y los
    // escalones hasta abajo.
    // Grúa: el punto de mira sube y avanza parejo con la subida (una curva
    // suave del tiempo, no los saltos de cada escalón).
    const cu = E.inOutSine(clamp((t - T0 + 0.1) / (N * P + 0.5)));
    // Y además baja lo justo para que los pies (en su subida suavizada)
    // queden en y ≤ PIES_Y del cuadro: se mide con la cámara de verdad
    // (con el alejamiento de escenas.js) y se corrige varias veces.
    // (ronda 9, auditor v9: el pin del techo entraba en los 220 px de arriba de
    // 67.0 a 71.0 del video. Ahora la grúa también se aleja lo justo para que
    // la punta del pin quede en y ≥ TOP_Y; es una curva suave del tiempo.)
    const tg0 = [FIN[0] + (cu - 1) * CRX, FIN[1] + (cu - 1) * CRY, FIN[2]];
    let shiftY = 0, dist = FIN[5] + (1 - cu) * CRD, fin;
    {
      const A = new THREE.Vector3(ax, ay, CZ), TOPP = new THREE.Vector3(SHX, PIN_Y + 0.68, SHZ);
      const f1 = 960 / Math.tan(THREE.MathUtils.degToRad(27.5));
      for (let it = 0; it < 4; it++) {
        fin = orbit([tg0[0], tg0[1] - shiftY, tg0[2]], FIN[3], FIN[4], dist);
        const tgv = new THREE.Vector3(...fin.tg), pv = new THREE.Vector3(...fin.p);
        _cam.fov = 55; _cam.aspect = 1080 / 1920; _cam.updateProjectionMatrix();
        _cam.position.copy(pv.sub(tgv).multiplyScalar(DOLLY).add(tgv)); _cam.lookAt(tgv); _cam.updateMatrixWorld();
        const q = A.clone().project(_cam), y = (1 - q.y) / 2 * 1920;
        const d = A.clone().sub(_cam.position).length();
        shiftY += Math.max(0, y - PIES_Y) * d / f1;
        const yT = (1 - TOPP.clone().project(_cam).y) / 2 * 1920;
        if (yT < TOP_Y) dist *= (960 - yT) / (960 - TOP_Y);
      }
      fin = orbit([tg0[0], tg0[1] - shiftY, tg0[2]], FIN[3], FIN[4], dist);
    }
    const pc = fin.p.slice(), tc = fin.tg.slice();
    // (ronda 9: la tienda grande está desde el principio. Mientras la grúa
    // abre, la cámara se corre de lado y sube lo justo para que la tienda
    // quede entera: a más de 70 px del borde derecho y con el techo y el pin
    // debajo de TOP_Y, sin bajar los pies de PIES_Y. El ajuste entra poco a
    // poco, de 64.1 a 65.2 del video, así no hay saltos.)
    {
      {
        const f1 = 960 / Math.tan(THREE.MathUtils.degToRad(55 / 2));
        const feet = new THREE.Vector3(ax, ay, CZ);
        const R3 = new THREE.Vector3(), U3 = new THREE.Vector3();
        let sx = 0, sy = 0;
        for (let it = 0; it < 4; it++) {
          const tv = new THREE.Vector3(...tc).addScaledVector(R3, sx).addScaledVector(U3, sy);
          const pv = new THREE.Vector3(...pc).sub(new THREE.Vector3(...tc)).multiplyScalar(DOLLY).add(tv);
          _cam.fov = 55; _cam.aspect = 1080 / 1920; _cam.updateProjectionMatrix();
          _cam.position.copy(pv); _cam.lookAt(tv); _cam.updateMatrixWorld();
          R3.set(1, 0, 0).applyQuaternion(_cam.quaternion); U3.set(0, 1, 0).applyQuaternion(_cam.quaternion);
          let dx = 0, dy = 0, room = 1e9;
          const fwd = _cam.getWorldDirection(new THREE.Vector3());
          for (const c of shopPts) {
            const q = c.clone().project(_cam), x = (q.x + 1) / 2 * 1080, y = (1 - q.y) / 2 * 1920;
            const d = c.clone().sub(_cam.position).dot(fwd);
            if (x > 1020) dx = Math.max(dx, (x - 1020) * d / f1);
            if (y < TOP_Y) dy = Math.max(dy, (TOP_Y - y) * d / f1);
          }
          // Cuánto se puede correr sin sacar el cartel o las pilas por la izquierda.
          for (const c of leftPts) {
            const q = c.clone().project(_cam), x = (q.x + 1) / 2 * 1080;
            if (q.z < 1 && x > -200) room = Math.min(room, Math.max(0, (x - 70) * c.clone().sub(_cam.position).dot(fwd) / f1));
          }
          dx = Math.min(dx, room);
          // Los pies no bajan de PIES_Y.
          const qf = feet.clone().project(_cam), yf = (1 - qf.y) / 2 * 1920;
          const df = feet.clone().sub(_cam.position).dot(_cam.getWorldDirection(new THREE.Vector3()));
          dy = Math.min(dy, Math.max(0, (PIES_Y - yf) * df / f1));
          sx += dx; sy += dy;
        }
        for (let i = 0; i < 3; i++) { const o = R3.getComponent(i) * sx + U3.getComponent(i) * sy; pc[i] += o; tc[i] += o; }
      }
    }
    camera.position.set(...pc); camera.lookAt(...tc); camera.fov = 55; camera.updateProjectionMatrix();

    // ---- Cliente
    const turnK = seg(t, T.turn, T.turn + 0.65, E.inOut); // ~80°: 0.65 s con aceleración y frenado
    client.position.set(st.x, st.y + 0.03, CZ); // suela sobre la huella (no hundida)
    // YOU entra después del fundido de 63.8 (que no haya dos YOU a la vez) y
    // se va al llegar arriba (quedaba encima del toldo).
    // (auditor v6: con el tablero a la vista, la etiqueta pasaba por encima de
    // «Position» y «Budget»; se funde en 0.45 s antes de llegar a él.)
    // (ronda 7: entra cuando la tiendita ya pasó por encima de su cabeza; si no,
    // la tiendita cruzaba por detrás de la etiqueta.)
    // (ronda 10, auditor v10: duraba menos de 1 s, tocaba el pelo y se fundía
    // sobre el letrero PLAN. En esta escena ya no sale.)
    client.userData.tag.visible = false;
    client.rotation.y = lerp(Math.PI / 2, 0.12, turnK);
    const lookPlan = seg(t, T.look, T.look + 0.3) * (1 - seg(t, T.coins - 0.35, T.coins - 0.05));
    const catchK = seg(t, T.coins - 0.3, T.coins + 0.05, E.inOut);
    const cheer = Math.sin(clamp((t - T.cheer) / 0.7) * Math.PI);
    const lookUp = t < T0 ? seg(t, 55.6, 56.0) * (1 - seg(t, 56.0, 56.3)) : 0;
    const climbing = st.idle ? 0 : 1;
    const breathe = st.idle ? Math.sin(t * 2.2) * 0.012 : 0;
    // Cejas relajadas (auditor v6: recibía el dinero con el ceño fruncido):
    // la punta de adentro sube en vez de bajar, y suben un poco más al recibir.
    for (const e of client.userData.eyes) e.brow.rotation.z = Math.PI / 2 - 0.1 * e.s;
    client.pose({ tilt: st.tilt, twist: st.arm * 0.14, side: st.arm * 0.04, nod: climbing * 0.12 - lookUp * 0.3 + catchK * 0.22 - cheer * 0.1 - lookPlan * 0.05, look: -lookPlan * 0.75, blink: blinkAt(t, 2), smile: 1 + catchK * 0.4 + cheer * 0.2, smileW: 1 + catchK * 0.2, brow: 0.012 + catchK * 0.015 + cheer * 0.02, y: cheer * 0.05 + breathe });
    // Piernas: IK a cada pie mientras sube; de pie, rectas.
    // Ronda 13 (auditor v13, 65.0 a 66.9 del video: los pies quedaban bajo el
    // borde del escalón). El zapato va hijo de la rodilla y se inclinaba con la
    // espinilla: la punta se hundía hasta 0.07 en la huella y en el aire rozaba
    // la arista. Ahora el zapato queda siempre plano (gira al revés que la
    // pierna, sobre el tobillo), la suela apoyada a 0.004 de la huella, y en el
    // aire nunca baja de la huella más alta que tiene debajo (punta y talón).
    if (!st.idle && turnK === 0) {
      // El pie de atrás: si la pierna ya no alcanza su huella (el cuerpo
      // avanzó), despega antes y sigue su mismo arco (que pasa por encima de
      // la arista), lo justo para que la pierna llegue.
      {
        const s = st.s, tr = -s.lead, zt = CZ - 0.17 * CS * tr, hips = client.userData.hips;
        const at2 = (p) => [lerp(s.f0, s.f1, p), lerp(s.h0, s.h1, p) + Math.pow(Math.sin(p * Math.PI), 0.6) * st.lift * TRAIL_K];
        client.updateMatrixWorld(true);
        const llega = ([x, y]) => { const q = hips.worldToLocal(new THREE.Vector3(x, Math.max(y + 0.03, sueloPie(x)), zt)); return Math.hypot(q.y, q.z) <= RL; };
        let p = st.pt; while (p < 1 && !llega(at2(p))) p = Math.min(1, p + 0.01);
        if (p > st.pt) { if (tr < 0) st.fL = at2(p); else st.fR = at2(p); }
      }
      pie(-1, st.fL[0], st.fL[1] + 0.03, CZ + 0.17 * CS);
      pie(1, st.fR[0], st.fR[1] + 0.03, CZ - 0.17 * CS);
    } else {
      // De pie: cada pie apoyado en la huella debajo de su cadera (al respirar
      // o al girar no se hunde ni queda colgando).
      for (const s of [-1, 1]) { const h = client.userData.hips.localToWorld(new THREE.Vector3(0.17 * s, -0.6, 0.03)); pie(s, h.x, -1, h.z); }
    }
    // Brazos: bombean al subir; arriba se juntan en cuenco para las monedas.
    const cLocal = (x, y, z) => client.localToWorld(new THREE.Vector3(x, y, z));
    // Las manos ceden un poco con cada moneda que reciben.
    const coinDip = [0, 1, 2, 3].reduce((a, i) => a + Math.max(0, Math.sin(clamp((t - coinLand(i)) / 0.22) * Math.PI)) * 0.03, 0);
    // Ronda 14 (auditor v14, 64.8 a 68.2 del video: subía con las manos
    // juntas atrás, sin mover los brazos). Antes cada brazo salía y volvía al
    // costado dentro de cada paso (y del mismo lado que la pierna de
    // adelante), poco y casi siempre detrás de la cadera. Ahora los brazos
    // van en péndulo continuo y cruzado con las piernas: el brazo contrario a
    // la pierna que sube va adelante, con el codo doblado y la mano a la
    // altura de la barriga; el otro, un poco atrás. Entra y se apaga suave al empezar
    // y al llegar arriba.
    const ampBr = seg(t, T0 - 0.2, T0 + 0.25) * (1 - seg(t, TEND - 0.35, TEND + 0.05));
    const faseBr = st.s ? st.s.lead * Math.sin(((t - st.s.t0) / P - 0.5) * Math.PI) : 0;
    for (const s of [-1, 1]) {
      // a > 0: este brazo va adelante (la pierna de adelante es la del otro lado).
      const a = -s * faseBr * ampBr;
      // (hacia atrás poco y separado de la cadera: muy atrás se leía como
      // «manos a la espalda» con la cámara detrás de él)
      const walkArm = [lerp(0.48, 0.4, Math.max(0, a)) * s + Math.max(0, -a) * 0.04 * s, 0.77 + Math.max(0, a) * 0.26 + Math.max(0, -a) * 0.05, 0.08 + (a > 0 ? 0.4 : 0.06) * a];
      // Cuenco a la altura de la barriga, lejos de la cara (auditor v6: las
      // monedas y su destello quedaban delante de la boca).
      // (ronda 14: el cuenco más bajo, más adelante y corrido hacia el lado
      // de donde caen las monedas: queda debajo de la barbilla con espacio
      // para que la moneda entre en diagonal y se vea caer EN sus manos)
      const cupA = [0.13 * s + CUP_DX, 0.63 + cheer * 0.04 - coinDip, 0.56 + coinDip * 0.5]; // (ronda 12: 0.05 más abajo, lejos del mentón)
      const plan = [0.42 * s, 0.75, 0.1];
      const q = walkArm.map((v, i) => lerp(lerp(v, plan[i], lookPlan), cupA[i], catchK));
      armIK(client, s, cLocal(...q), [0.9 * s, -1, -0.25]);
    }
    // Sombras de contacto de los pies
    client.updateMatrixWorld(true);
    for (const [b, s] of [[shL, -1], [shR, 1]]) {
      const f = new THREE.Vector3(); client.userData.legs[s].knee.children[1].getWorldPosition(f); // (centro del zapato)
      const lv = levelAt(f.x);
      b.position.set(f.x, lv + 0.035, f.z);
      b.material.opacity = 0.9 * (1 - clamp((f.y - 0.065 - lv) / 0.25));
    }
    // Sombra del cuerpo solo de pie (subiendo quedaría colgando del borde del escalón).
    bodyBlob.position.set(st.x, levelAt(st.x) + 0.033, CZ); bodyBlob.material.opacity = st.idle ? 0.5 : 0;
    // Escalones que se encienden al pisarlos; pilas de monedas que crecen
    treads.forEach((m, i) => { m.emissiveIntensity = seg(t, steps[i].t0 + 0.15, steps[i].t0 + 0.4) * 0.28; });
    topM.emissiveIntensity = seg(t, steps[N].t0 + 0.15, steps[N].t0 + 0.4) * 0.22;
    // (ronda 12: cuando pisa el escalón de la pila, le caen dos monedas desde
    // un poco más arriba, en 0.3 s cada una, y la pila brilla.)
    stacks.forEach((st, j) => {
      const [i, n0, n1] = STK[j], tp = steps[i - 1].t0 + 0.3;
      // Las dos monedas nuevas aparecen arriba de la pila (crecen desde su
      // centro en 0.25 s, con un rebote chico): no caen desde arriba, que es
      // donde están sus pies.
      stackCoins[j].forEach((c, k) => {
        if (k < n0) return;
        const t0 = tp + (k - n0) * 0.18, u = seg(t, t0, t0 + 0.25, E.outBack);
        c.visible = t > t0;
        c.scale.setScalar(Math.max(0.001, u));
      });
      const glow = Math.max(0, Math.sin(clamp((t - tp) / 0.9) * Math.PI));
      stackFace[j].forEach((m) => { m.emissiveIntensity = m.userData.ei0 + 0.9 * glow; });
      burstAt(stackSp[j], t, tp + 0.25 + (n1 - n0 - 1) * 0.18, new THREE.Vector3((i - 0.5) * SX, H(i) + 0.03 + n1 * (COIN_H + 0.003), PILA_Z), 0.28, -0.02);
    });
    // Pin que cae sobre el techo de la tienda en «belongs»
    // Cae en 0.35 s y da un solo rebote chico (antes el rebote lo subía de
    // nuevo hasta los 220 px de arriba).
    const pu = t - (T.pin - 0.35);
    const pdy = pu < 0.35 ? 2.4 * (1 - E.in(clamp(pu / 0.35))) : pu < 0.65 ? 0.12 * Math.sin(((pu - 0.35) / 0.3) * Math.PI) : Math.sin(t * 2.4) * 0.03 * seg(t, T.pin + 0.3, T.pin + 0.8);
    pin.position.y = PIN_Y + pdy; pin.visible = t > T.pin - 0.35; pin.rotation.y = Math.sin(t * 1.6) * 0.25;
    burstAt(pinSp, t, T.pin + 0.1, new THREE.Vector3(SHX, PIN_Y + 0.25, SHZ), 0.8);
    // (ronda 9: la tienda está a su tamaño desde el principio; en «belongs» solo destella.)
    burstAt(shopSp, t, T.shop, new THREE.Vector3(SHX, PY + 0.5, SHZ + 0.4), 1.1);
    // Plan: entra en «plan» y se palomea en «clear plan» y en «budget»
    // (auditor v7: aparecía en menos de 0.4 s) Crece en 0.55 s.
    // (auditor v8: crecía de 64.1 a 64.8 cuando la cámara todavía estaba cerca
    // y salía cortado arriba, en la zona de la app. Ahora crece de 64.68 a 65.15,
    // con la grúa ya abriendo: entero debajo de y 220 (crece desde su centro
    // mientras la cámara sube). El poste está siempre.)
    const bk = seg(t, 56.68, 57.15, E.out);
    plate.scale.setScalar(Math.max(0.001, bk)); plate.visible = bk > 0.001;
    checks.forEach((c, i) => { const ti = [T.c1, T.c2, T.c3][i]; const k = seg(t, ti - 0.1, ti + 0.4, E.outBack); c.scale.setScalar(Math.max(0.001, k)); c.visible = k > 0.001; });
    // Monedas grandes que caen en sus manos y quedan apiladas
    const mid = handPos(client, -1).add(handPos(client, 1)).multiplyScalar(0.5);
    const toCam = camera.position.clone().sub(mid).setY(0).normalize();
    const camR = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize();
    let lastLand = -10;
    // Ronda 10 (medido: las monedas se quedaban 0.04 dentro de la barriga y
    // 0.01 dentro de las manos). Caen un poco más adelante de las manos, lejos
    // de la barriga, y la pila se apoya encima de lo más alto de las manos que
    // queda debajo de ella (toca la piel sin meterse).
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(client.quaternion).setY(0).normalize();
    const landC = mid.clone().addScaledVector(fwd, 0.1);
    let handTop = -1e9;
    {
      const RC = FALL_R + 0.004;
      const need = (p, r) => { const d = Math.max(0, Math.hypot(p.x - landC.x, p.z - landC.z) - RC); if (d < r) handTop = Math.max(handTop, p.y + Math.sqrt(r * r - d * d)); };
      const pv = new THREE.Vector3(), sv = new THREE.Vector3();
      for (const s of [-1, 1]) client.userData.arms[s].el.traverse((o) => {
        if (!o.isMesh) return;
        const P = o.geometry.parameters, sc = o.getWorldScale(sv), rs = Math.max(sc.x, sc.y, sc.z);
        if (o.geometry.type === "CapsuleGeometry") { for (let k = 0; k <= 10; k++) need(pv.set(0, (k / 10 - 0.5) * P.length, 0).applyMatrix4(o.matrixWorld), P.radius * rs); }
        else if (o.geometry.type === "SphereGeometry") need(pv.set(0, 0, 0).applyMatrix4(o.matrixWorld), P.radius * rs);
      });
    }
    const landY0 = Math.max(handTop, mid.y) + FALL_R * 0.11 + 0.003;
    const qCam = camera.quaternion, qFlat = new THREE.Quaternion(), camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(qCam);
    fallC.forEach((c, i) => {
      // Ronda 12 (auditor v12, 69.2 a 69.6: llegaban de lado y diminutas, y
      // una pasaba junto al poste). Ahora caen desde arriba: las cuatro
      // aparecen juntas creciendo (0.5 s), en columna, de cara a la cámara
      // (redondas, ~62 px), por el hueco entre el tablero y su cabeza. Caen
      // una tras otra, la de abajo primero (así nunca se
      // enciman en el aire), y ya a la altura de las manos entran al cuenco
      // y se acuestan encima de las anteriores. Nunca le pasan por la cara.
      // (ronda 14: ya no caen en caída libre, que en el último tramo iba a
      // 50 px por cuadro y la curva hacia las manos duraba 1 cuadro: arrancan
      // suave, bajan a velocidad pareja y en los últimos CF_H frenan, así la
      // entrada en diagonal a sus manos dura ~0.25 s. Llegan en el mismo
      // instante que antes, coinLand(i).)
      const CF_V = 2.6, CF_R = 0.25, CF_H = 0.4, CF_V2 = 1.6;
      const h0 = 1.7 + i * 0.38, d1 = (h0 - CF_H) / CF_V + CF_R / 2, F = d1 + CF_H / CF_V2, tl = coinLand(i), tf = tl - F, tg = T.coins - 0.45;
      const caida = (u) => (u < CF_R ? (CF_V * u * u) / (2 * CF_R) : u < d1 ? CF_V * (u - CF_R / 2) : h0 - CF_H + CF_V2 * (u - d1));
      const land = new THREE.Vector3(landC.x + Math.sin(i * 2.3) * 0.012, landY0 + i * FALL_R * 0.23, landC.z + Math.cos(i * 1.7) * 0.01);
      const kg = clamp((t - tg) / 0.5), df = Math.max(0, t - tf);
      c.visible = t > tg;
      c.scale.setScalar(Math.max(0.001, E.out(kg)));
      const h = Math.max(0, h0 - caida(df)); // altura sobre el punto de llegada
      // Ronda 14 (Junior, 69.8 del video: caían al lado del tablero PLAN,
      // lejos de sus manos, y entraban de lado en el último instante). La
      // columna cae más cerca de él (COIN_SIDE) y, apenas pasa la barbilla,
      // se curva hacia sus manos en un arco que se ve entero.
      // (las de arriba de la pila llegan más alto, más cerca de la barbilla:
      // empiezan la curva más abajo)
      const side = COIN_SIDE * E.inOut(clamp(h / (COIN_CURVA - i * 0.06)));
      c.position.copy(land).addScaledVector(camR, side).addScaledVector(camUp, h); // (cae por la vertical de la PANTALLA: la columna no se corre hacia la cabeza)
      const kf = clamp(df / F);
      qFlat.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, i * 0.7));
      const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (1 - kf) * 2.5 + i);
      c.quaternion.copy(qCam).multiply(spin).slerp(qFlat, E.inOut(clamp((0.16 - h) / 0.14)));
      if (t > tl) lastLand = tl;
    });
    // Destello chico encima de la pila, hacia abajo y a los lados (no sube a la cara).
    burstAt(glint, t, lastLand, mid.clone().add(new THREE.Vector3(0, 0.2, 0)), 0.22, -0.05);
  }
  return { scene, camera, update, bloom: 0.3, envI: 0.55 };
}

// ======================================================================
// 11. ENGRANAJES (sin persona): engranajes viejos, cuarteados y oxidados que
// giran a tirones y se traban. Entra un engranaje nuevo por cada uno: llega
// delante de su eje, se desliza por el eje y empuja al oxidado hacia adentro
// de la máquina (la reparación). Con los tres cambiados, la máquina arranca:
// el motor, la cadena y el manómetro de abajo se mueven hacia «growth».
// Voz (internos): Just 63.27, tell 63.53, business 64.36, needs 64.83,
// propose 65.59, simple 65.83, practical 66.52, solutions 66.99, growth 68.14.
// ======================================================================
// Ronda 12 (auditor v12: los oxidados y los nuevos «se montan»). Todas las
// ruedas y la cremallera salen de engrane.js: dientes de dibujo animado,
// muchos (16 a 24), cortos, anchos y de cabeza plana, el mismo paso PASO en
// todas, ejes a rp1 + rp2, fase() para el encaje, sin bisel y sin sombras
// de una rueda sobre otra. Las de antes (evolvente de 8 a 13 dientes, en
// punta) se leían como estrellas encimadas.
const PASO = 0.26, DEP = 0.16;
// Rueda rota (para los oxidados): el contorno de perfil() con dientes que
// faltan (queda un muñón bajo y quebrado) y un pedazo arrancado del borde.
// Solo se ACHICAN radios del contorno de la rueda entera: la rota queda
// siempre dentro de la sana, así nunca pisa a una vecina que la sana no pisa.
const PTS_DIENTE = 14; // puntos de perfil() por diente
// Ronda 14 (auditor v14: los oxidados y los nuevos «se montan»; medido, 0 px
// pisados pero 3 a 4 px de aire entre flancos, que el video comprimido
// cierra). Dientes un 15 % más angostos (cada punto del diente se acerca a su
// centro en ángulo; la forma, la altura y el paso son los de engrane.js) y la
// cremallera igual: el hueco entre flancos pasa de 0.12·p a ~0.2·p por lado.
const FINO = 0.85;
function perfilFino(n, p) {
  const pr = perfil(n, p), lim = (ENG.HR * p) / pr.rr + 1e-6;
  const pts = pr.pts.map(([x, y], i) => {
    const c = Math.floor(i / PTS_DIENTE) * pr.P, r = Math.hypot(x, y), a = Math.atan2(y, x);
    const da = Math.atan2(Math.sin(a - c), Math.cos(a - c));
    if (Math.abs(da) > lim) return [x, y];
    return [Math.cos(c + da * FINO) * r, Math.sin(c + da * FINO) * r];
  });
  return { ...pr, pts };
}
// rueda() de engrane.js con perfilFino(): mismo agujero del eje y ventanas.
function ruedaFina(n, p, { depth = DEP } = {}) {
  const pr = perfilFino(n, p), s = new THREE.Shape();
  pr.pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, Math.min(0.16, pr.rp * 0.22), 0, Math.PI * 2, true); s.holes.push(h);
  const nv = n >= 20 ? 5 : 0, rc = (pr.rr + pr.rp * 0.3) / 2, rv = (pr.rr - pr.rp * 0.3) * 0.36;
  for (let i = 0; i < nv; i++) {
    const a = (i / nv) * Math.PI * 2 + Math.PI / nv;
    const w = new THREE.Path(); w.absarc(Math.cos(a) * rc, Math.sin(a) * rc, rv, 0, Math.PI * 2, true); s.holes.push(w);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return { geo, rp: pr.rp, rt: pr.rt, rr: pr.rr, P: pr.P, n, p };
}
// cremalleraShape() de engrane.js con los dientes igual de angostos (FINO).
function cremalleraFina(nDientes, p, { espalda, y0 = 0 }) {
  const { ADD, DED } = ENG, HT = ENG.HT * FINO, HP = ENG.HP * FINO, HR = ENG.HR * FINO;
  const xt = -ADD * p, xr = DED * p, s = new THREE.Shape();
  const yA = y0 - p / 2, yB = y0 + (nDientes - 0.5) * p;
  s.moveTo(xr + espalda, yA); s.lineTo(xr, yA);
  for (let k = 0; k < nDientes; k++) {
    const yc = y0 + k * p;
    s.lineTo(xr, yc - HR * p); s.lineTo(0, yc - HP * p); s.lineTo(xt + 0.03 * p, yc - HT * p);
    s.lineTo(xt, yc - HT * 0.8 * p); s.lineTo(xt, yc + HT * 0.8 * p);
    s.lineTo(xt + 0.03 * p, yc + HT * p); s.lineTo(0, yc + HP * p); s.lineTo(xr, yc + HR * p);
  }
  s.lineTo(xr, yB); s.lineTo(xr + espalda, yB); s.closePath();
  return s;
}
// Cara de atrás un poco más chica (3 %): las ruedas están a la izquierda y a
// la derecha del eje de la cámara y, en perspectiva, la cara de atrás y los
// cantos asomaban 2 a 3 px hacia el centro y se comían el aire entre dientes
// (medido en pantalla: la C se montaba 27 px sobre la cremallera). Con la
// cara de atrás adentro de la de adelante, de frente solo se ve la de
// adelante: sin cantos. La de adelante es exactamente la de engrane.js.
function caraAtras(geo, k = 0.97, dx = 0) {
  const a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) if (a.getZ(i) < 0) { a.setX(i, a.getX(i) * k + dx); a.setY(i, a.getY(i) * k); }
  a.needsUpdate = true; geo.computeVertexNormals();
  return geo;
}
// Ronda 14 (auditor v14, 71.4 a 73.4 del video: el borde izquierdo y de
// abajo del grande tenía una franja de púas finas, como pelo). La causa: el
// pedazo arrancado y los muñones tomaban un radio distinto en CADA punto del
// perfil (14 por diente, alternando 0.60 y 0.74 del radio de paso), y eso
// dibujaba un peine de agujas de 2 px de ancho. Ahora el radio de la rotura
// es una función suave del ángulo: un quiebre grande por diente (picos de
// ~30 px en el video) en el pedazo arrancado, y en los muñones un corte
// inclinado y limpio (alto de un lado, bajo del otro).
function ruedaRota(n, p, { missing = [], bite = null, depth = DEP } = {}) {
  const pr = perfilFino(n, p), P = pr.P;
  const inBite = (j) => bite && ((j - bite[0] + n) % n) <= ((bite[1] - bite[0] + n) % n);
  const JAG = [0.7, 0.63, 0.73, 0.65, 0.69, 0.62];
  const biteR = (a) => {
    const u = ((((a - (bite[0] - 0.5) * P) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / P; // dientes desde el borde de la rotura
    const k = Math.floor(u), f = u - k;
    return pr.rp * lerp(JAG[k % JAG.length], JAG[(k + 1) % JAG.length], f);
  };
  const pts = pr.pts.map(([x, y], i) => {
    const k = Math.floor(i / PTS_DIENTE), r = Math.hypot(x, y), a = Math.atan2(y, x);
    let r2 = r;
    if (inBite(k)) r2 = Math.min(r, biteR(a));
    else if (missing.includes(k) && r > pr.rr + 0.001) {
      const f = clamp((Math.atan2(Math.sin(a - k * P), Math.cos(a - k * P)) / P) + 0.5); // 0 a 1 a lo ancho del diente
      r2 = Math.min(r, pr.rr + p * lerp(0.17, 0.05, f));
    }
    return [Math.cos(a) * r2, Math.sin(a) * r2];
  });
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, Math.min(0.16, pr.rp * 0.22), 0, Math.PI * 2, true); s.holes.push(h);
  // Ventanas como las de rueda(), menos las que caerían en el pedazo arrancado.
  const nv = n >= 20 ? 5 : 0;
  const biteA = bite ? (bite[0] + ((bite[1] - bite[0] + n) % n) / 2) * P : 0, biteH = bite ? (((bite[1] - bite[0] + n) % n) / 2 + 0.5) * P : 0;
  const rc = (pr.rr + pr.rp * 0.3) / 2, rv = (pr.rr - pr.rp * 0.3) * 0.36;
  for (let i = 0; i < nv; i++) {
    const a = (i / nv) * Math.PI * 2 + Math.PI / nv;
    if (bite && Math.abs(Math.atan2(Math.sin(a - biteA), Math.cos(a - biteA))) < biteH + 0.35) continue;
    const w = new THREE.Path(); w.absarc(Math.cos(a) * rc, Math.sin(a) * rc, rv, 0, Math.PI * 2, true); s.holes.push(w);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  caraAtras(geo);
  return { geo, rp: pr.rp, rt: pr.rt, rr: pr.rr };
}
function rustTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const r = prng(808);
    g.fillStyle = "#6e4a34"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 34; g.fillStyle = ["#8a4a24", "#a35a2a", "#4a3328", "#7a6a5a", "#b8692e", "#3a2a24"][i % 6]; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    // Grietas finas
    g.strokeStyle = "rgba(20,12,10,.9)"; g.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [0.9, 0.9] });
}
// Grieta de verdad: zigzag de hendiduras oscuras desde el cubo hacia el borde.
function grieta(R, ang, seed, depth) {
  const g = new THREE.Group();
  const r = prng(seed), m = mat("#140c0a", { r: 0.95 });
  let rr = R * 0.32, a = ang;
  const zf = depth / 2 + 0.016;
  for (let i = 0; i < 6; i++) {
    const rr2 = Math.min(R - (ENG.DED + 0.25) * PASO, rr + R * 0.13), a2 = a + (r() - 0.5) * 0.35;
    const p1 = new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr), p2 = new THREE.Vector2(Math.cos(a2) * rr2, Math.sin(a2) * rr2);
    const len = p1.distanceTo(p2), mid = p1.clone().add(p2).multiplyScalar(0.5);
    const b = mesh(G.box(len + 0.02, 0.045 - i * 0.004, 0.03, 0.006), m, false); b.position.set(mid.x, mid.y, zf); b.rotation.z = Math.atan2(p2.y - p1.y, p2.x - p1.x); g.add(b);
    rr = rr2; a = a2;
  }
  return g;
}
function growthTex(on) {
  return canvasTex(720, 220, (g, w, h) => {
    g.fillStyle = "#151024"; roundRect(g, 0, 0, w, h, 40); g.fill();
    g.lineWidth = 8; g.strokeStyle = on ? "#3ddc84" : "#3b3354"; roundRect(g, 6, 6, w - 12, h - 12, 36); g.stroke();
    g.fillStyle = on ? "#5ff0a0" : "#4a4262"; g.font = "700 120px Poppins"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("CRECER", w / 2 + 40, h / 2 + 6);
    g.beginPath(); g.moveTo(92, 150); g.lineTo(92, 80); g.lineTo(62, 110); g.moveTo(92, 80); g.lineTo(122, 110); g.lineWidth = 16; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = on ? "#5ff0a0" : "#4a4262"; g.stroke();
  });
}
// Sala del motor (mitad de abajo del cuadro): motor, cadena entre dos piñones,
// manómetro que sube a verde y volante de inercia. Se mueve con el motor (A).
function gaugeTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#e9e4f5"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
    g.lineWidth = 22; g.lineCap = "butt";
    [["#e2533a", 0.75, 1.25], ["#f2b33d", 1.25, 1.75], ["#2fc070", 1.75, 2.25]].forEach(([c, a0, a1]) => { g.strokeStyle = c; g.beginPath(); g.arc(128, 128, 92, a0 * Math.PI, a1 * Math.PI); g.stroke(); });
    g.fillStyle = "#2a2440"; for (let i = 0; i <= 10; i++) { const a = (0.75 + i * 0.15) * Math.PI; g.save(); g.translate(128 + Math.cos(a) * 64, 128 + Math.sin(a) * 64); g.rotate(a); g.fillRect(-8, -2, 16, 4); g.restore(); }
  });
}
function machineBay(scene) {
  const Y = -0.15, Z = 0.62;
  const darkM = mat("#120e1e", { r: 0.85 }), metM = mat("#4a4070", { r: 0.5, m: 0.5 }), lightM = mat("#6a5f94", { r: 0.5, m: 0.55 });
  // Hueco de la sala (más oscuro) con marco remachado
  scene.add(at(mesh(G.box(5.6, 1.85, 0.06, 0.05), mat("#140f24", { r: 0.9 })), 0.2, Y, 0.52));
  for (const [x, y, w, h] of [[0.2, Y + 0.95, 5.8, 0.1], [0.2, Y - 0.95, 5.8, 0.1], [-2.65, Y, 0.1, 1.95], [3.05, Y, 0.1, 1.95]]) scene.add(at(mesh(G.box(w, h, 0.1, 0.03), metM), x, y, 0.56));
  // Motor a la izquierda: carcasa con aletas y luz de estado
  const motor = at(new THREE.Group(), -1.95, Y, Z); scene.add(motor);
  motor.add(at(mesh(G.box(0.95, 1.05, 0.5, 0.08), mat("#3a3060", { r: 0.6, m: 0.35 })), 0, 0, 0));
  for (let i = 0; i < 5; i++) motor.add(at(mesh(G.box(0.7, 0.05, 0.06, 0.02), darkM, false), 0, -0.3 + i * 0.14, 0.27));
  const ledM = new THREE.MeshStandardMaterial({ color: "#3a2a3a", emissive: "#ff5a3a", emissiveIntensity: 0.8, roughness: 0.5 });
  motor.add(at(mesh(G.sph(0.06, 14), ledM, false), 0.3, 0.4, 0.27));
  // Piñones y cadena
  const RS = 0.3, x1 = -1.2, x2 = 1.6, yc = Y + 0.05;
  // (ronda 12: piñones de engrane.js, 16 dientes, puntas a ~0.29 del eje, debajo de la cadena)
  const spr = (x) => { const g = at(new THREE.Group(), x, yc, Z + 0.1); scene.add(g); const m = mesh(rueda(THREE, 16, 0.11, { depth: 0.1, ventanas: 0 }).geo, lightM, false); g.add(m); g.add(at(mesh(G.cyl(0.08, 0.08, 0.16, 16), mat("#d9d3ea", { r: 0.45, m: 0.6 })), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2; return g; };
  const s1 = spr(x1), s2 = spr(x2);
  const run = x2 - x1, Lc = 2 * run + 2 * Math.PI * RS, NL = 46, linkM = mat("#8f88a8", { r: 0.45, m: 0.6 });
  const links = Array.from({ length: NL }, () => { const l = mesh(G.box(0.11, 0.05, 0.06, 0.015), linkM, false); scene.add(l); return l; });
  const along = (u) => {
    u = ((u % Lc) + Lc) % Lc;
    if (u < run) return [x2 - u, yc + RS, Math.PI];
    u -= run; if (u < Math.PI * RS) { const a = Math.PI / 2 + u / RS; return [x1 + Math.cos(a) * RS, yc + Math.sin(a) * RS, a + Math.PI / 2]; }
    u -= Math.PI * RS; if (u < run) return [x1 + u, yc - RS, 0];
    u -= run; const a = -Math.PI / 2 + u / RS; return [x2 + Math.cos(a) * RS, yc + Math.sin(a) * RS, a + Math.PI / 2];
  };
  // Manómetro entre las dos vueltas de la cadena
  const gauge = at(new THREE.Group(), 0.2, yc, Z + 0.05); gauge.scale.setScalar(1.25); scene.add(gauge);
  // (la tapa del cilindro gira la textura: el cuadrante va en un grupo girado
  // para que quede rojo a la izquierda, amarillo arriba y verde a la derecha)
  const dial = new THREE.Group(); dial.rotation.z = Math.PI / 2; gauge.add(dial);
  dial.add(at(mesh(G.cyl(0.25, 0.25, 0.06, 40), [metM, new THREE.MeshStandardMaterial({ map: gaugeTex(), roughness: 0.7 }), metM]), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
  const needle = at(new THREE.Group(), 0, 0, 0.05); gauge.add(needle);
  needle.add(at(mesh(G.box(0.025, 0.19, 0.02, 0.008), mat("#1b1928", { r: 0.5 }), false), 0, 0.085, 0));
  needle.add(mesh(G.sph(0.035, 12), mat("#1b1928", { r: 0.5 }), false));
  // Volante de inercia con rayos a la derecha
  const fly = at(new THREE.Group(), 2.38, Y + 0.05, Z); fly.scale.setScalar(0.88); scene.add(fly);
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.06, 10, 36), metM); fly.add(ring);
  for (let i = 0; i < 4; i++) { const sp = mesh(G.box(0.05, 0.64, 0.05, 0.015), metM, false); sp.rotation.z = (i * Math.PI) / 4; fly.add(sp); }
  fly.add(mesh(G.cyl(0.09, 0.09, 0.14, 16), lightM)); fly.children.at(-1).rotation.x = Math.PI / 2;
  // Zócalo y patas (abajo, fuera de la zona importante)
  for (const x of [-2.6, 3.0]) scene.add(at(mesh(G.box(0.5, 0.5, 0.6, 0.05), mat("#100c1a", { r: 0.8 })), x, -1.55, 0.35));
  return {
    update(t, fA, T) {
      const ang = fA * 2.2; // el motor va más rápido que el engranaje grande
      s1.rotation.z = -ang; s2.rotation.z = -ang;
      const off = -ang * RS;
      links.forEach((l, i) => { const [x, y, a] = along(off + (i / NL) * Lc); l.position.set(x, y, Z + 0.17); l.rotation.z = a; });
      fly.rotation.z = -ang * 0.8;
      const on = t > T.run;
      ledM.emissive.set(on ? "#2fe07a" : "#ff5a3a"); ledM.emissiveIntensity = on ? 1.1 : 0.5 + (t < T.run ? 0.3 * Math.max(0, Math.sin(t * 9)) : 0);
      // Aguja: tiembla en rojo mientras se traba; sube a verde con el arranque.
      const up = seg(t, T.run, T.growth + 0.3, E.inOut);
      needle.rotation.z = lerp(1.65, -1.6, up) + (t < T.run ? Math.sin(t * 31) * 0.06 : 0);
    },
  };
}
export async function engranajesChat(ctx) {
  const { scene, camera } = stage({ top: "#120e22", bottom: "#2a1c48", fog: "#1a1430", fogNear: 16, fogFar: 44, keyColor: "#ffe6cc", key: 3.1, keyPos: [4, 6, 9], rimColor: "#b48cff", rim: 3.0, rimPos: [-5, 6, -4], hemiTop: "#a594e6", hemiBottom: "#2a1c40", hemi: 0.95, shadowSize: 6 });
  // Pared de la máquina: placas remachadas, tubos y la base (todo oscuro).
  const wallM = mat("#342b50", { r: 0.75, m: 0.2 }), plateM = mat("#3f3463", { r: 0.7, m: 0.3 }), rivM = mat("#5a5078", { r: 0.5, m: 0.6 });
  scene.add(at(mesh(G.box(16, 12, 0.3, 0.05), wallM), 0, 3, -0.85));
  for (const [x, y, w, h] of [[-1.3, 3.3, 3.1, 2.9], [1.35, 3.2, 2.3, 3.0], [0.2, 5.55, 5.4, 1.2]]) {
    scene.add(at(mesh(G.box(w, h, 0.08, 0.04), plateM), x, y, -0.66));
    for (const [rx, ry] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) scene.add(at(mesh(G.sph(0.045, 10), rivM, false), x + rx * (w / 2 - 0.12), y + ry * (h / 2 - 0.12), -0.6));
  }
  const pipeM = mat("#4a3f72", { r: 0.5, m: 0.5 });
  for (const y of [6.35, 6.6]) { const pp = at(mesh(G.cyl(0.07, 0.07, 12, 12), pipeM), 0, y, -0.55); pp.rotation.z = Math.PI / 2; scene.add(pp); }
  // Base de la máquina: arriba una franja lisa y oscura (detrás del subtítulo)
  // y debajo la sala del motor con la cadena, el manómetro y el volante.
  const baseM = mat("#1c1630", { r: 0.75, m: 0.2 });
  scene.add(at(mesh(G.box(7.5, 5.1, 1.4, 0.06), baseM), 0.2, -0.7, -0.2));
  scene.add(at(mesh(G.box(7.5, 0.08, 0.06, 0.02), mat("#3a3058", { r: 0.6, m: 0.4 }), false), 0.2, 1.86, 0.52));
  const bay = machineBay(scene);
  // Ranura oscura a lo largo de la base, por donde caen los engranajes viejos.
  scene.add(at(mesh(G.box(6.4, 0.03, 0.36, 0.012), mat("#08060f", { r: 0.95 }), false), 0.2, 1.86, 0.3));
  // Cajón de chatarra abajo (llena la parte de abajo del cuadro, que quedaba
  // vacía): los engranajes viejos caen adentro y su pared de adelante los tapa.
  {
    const binM = mat("#5a536c", { r: 0.55, m: 0.35 }), rivM2 = mat("#8a82a6", { r: 0.45, m: 0.6 });
    const X0 = -2.8, X1 = 3.2, Z0 = 0.7, Z1 = 2.45, YT = -1.0, YB = -3.8, w = X1 - X0, cx = (X0 + X1) / 2;
    scene.add(at(mesh(G.box(w, YT - YB, 0.08, 0.03), binM), cx, (YT + YB) / 2, Z1));
    for (const x of [X0, X1]) scene.add(at(mesh(G.box(0.08, YT - YB, Z1 - Z0, 0.03), binM), x, (YT + YB) / 2, (Z0 + Z1) / 2));
    // Borde con franjas de seguridad amarillas y negras (mate).
    const hz = canvasTex(1024, 32, (g, W, H) => { g.fillStyle = "#d9a520"; g.fillRect(0, 0, W, H); g.fillStyle = "#1a1622"; for (let x = -32; x < W; x += 64) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, H); g.fill(); } }, { repeat: [4, 1] });
    const hzM = mat("#ffffff", { map: hz, r: 0.7, unique: true });
    scene.add(at(mesh(G.box(w + 0.1, 0.16, 0.12, 0.03), [binM, binM, binM, binM, hzM, binM]), cx, YT - 0.06, Z1 + 0.01));
    for (let i = 0; i < 9; i++) scene.add(at(mesh(G.sph(0.04, 10), rivM2, false), X0 + 0.35 + i * (w - 0.7) / 8, YT - 0.32, Z1 + 0.05));
  }
  // Luz de relleno de frente y abajo (la escena se veía muy oscura).
  { const fill = new THREE.DirectionalLight("#cbbcff", 2.2); fill.position.set(0.5, 0.5, 10); scene.add(fill); }

  // Tren de engranajes (ronda 12, engrane.js): A (24 dientes) → B (16) →
  // C (18) → cremallera, todos con el mismo paso PASO y en el mismo plano
  // z = 0, de frente a la cámara. Ejes a la suma de los radios de paso; B y
  // C toman su giro de fase() (hueco frente a diente, proporción inversa).
  const TA = 24, TB = 16, TC = 18;
  const geoA = ruedaFina(TA, PASO), geoB = ruedaFina(TB, PASO), geoC = ruedaFina(TC, PASO);
  for (const g of [geoA, geoB, geoC]) caraAtras(g.geo);
  const RA = geoA.rp, RB = geoB.rp, RC = geoC.rp;
  // Ronda 14 (auditor v14, 71.0 a 73.7 y 74.5 a 77.8: «se montan»; medido,
  // 0 px pisados pero solo 3 a 4 px de aire, la holgura de pie de engrane.js,
  // que en el video comprimido se lee como contacto). Los ejes quedan a
  // rp1 + rp2 + HOLG y los dientes son más angostos (ruedaFina): el diente
  // sigue entrando hondo en el hueco (0.28·p) y el aire en pantalla sube a
  // 7.8 px o más (medido cada 1/30 s). La fase no cambia (el hueco sigue
  // centrado frente al diente sobre la línea de ejes).
  // (y el tren 0.2 más a la izquierda: la flecha de la cremallera quedaba
  // en x≈972, en la franja derecha de la app)
  const HOLG = 0.14 * PASO;
  const cA = new THREE.Vector2(-1.42, 3.25);
  const angAB = 0.44, angBC = -0.7;
  const cB = cA.clone().add(new THREE.Vector2(Math.cos(angAB), Math.sin(angAB)).multiplyScalar(RA + RB + HOLG));
  const cC = cB.clone().add(new THREE.Vector2(Math.cos(angBC), Math.sin(angBC)).multiplyScalar(RB + RC + HOLG));
  const phB = (fA) => fase(TB, TA, fA, angAB);
  const phC = (fB) => fase(TC, TB, fB, angBC);
  const rust = mat("#ffffff", { map: rustTex(), r: 0.9, m: 0.25, unique: true });
  const axleM = mat("#4a4468", { r: 0.5, m: 0.6 });
  // Colores que contrastan entre vecinas: nuevos morado / plateado / lila;
  // oxidados óxido anaranjado / óxido gris / óxido rojizo.
  const specs = [
    // Viejos de verdad rotos: al A le arrancaron un pedazo (5 dientes) y le
    // faltan 3; al B le faltan 3 y al C 3. Grietas gruesas.
    { c: cA, T: TA, geo: geoA, missOld: [7, 9, 17], bite: [10, 14], cracks: [[1.2, 11], [5.0, 12], [5.9, 17]], oldTint: "#ffffff", newM: mat(C.purple, { r: 0.5, m: 0.25 }) },
    { c: cB, T: TB, geo: geoB, missOld: [3, 4, 11], cracks: [[1.9, 13], [4.6, 14]], oldTint: "#a9b2bd", newM: mat("#d8dae6", { r: 0.42, m: 0.45, env: 1.0 }) },
    { c: cC, T: TC, geo: geoC, missOld: [5, 12, 13], cracks: [[2.6, 15], [5.5, 16], [0.9, 18]], oldTint: "#ffb894", newM: mat("#a46bff", { r: 0.5, m: 0.25 }) },
  ];
  const gears = specs.map((s, i) => {
    // Eje que sale de la pared hasta justo detrás del engranaje.
    scene.add(at(mesh(G.cyl(0.09, 0.09, 0.52, 16), axleM, false), s.c.x, s.c.y, -0.48)).children.at(-1).rotation.x = Math.PI / 2;
    scene.add(at(mesh(G.cyl(0.2, 0.2, 0.05, 20), mat("#2a2440", { r: 0.6, m: 0.5 }), false), s.c.x, s.c.y, -0.245)).children.at(-1).rotation.x = Math.PI / 2;
    const old = at(new THREE.Group(), s.c.x, s.c.y, 0); scene.add(old);
    // Material propio (se oscurece al desmoronarse). Sin sombras sobre las vecinas.
    const oldM = rust.clone(); oldM.color.set(s.oldTint);
    old.add(mesh(ruedaRota(s.T, PASO, { missing: s.missOld, bite: s.bite }).geo, oldM, false));
    for (const [a, sd] of s.cracks) old.add(grieta(s.geo.rp, a, sd, DEP));
    old.add(at(mesh(G.cyl(0.2, 0.2, DEP + 0.06, 20), mat("#4a3a30", { r: 0.8, m: 0.3 }), false), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
    const nw = at(new THREE.Group(), s.c.x, s.c.y, 0); scene.add(nw);
    nw.add(mesh(s.geo.geo, s.newM, false));
    const hub = at(mesh(G.cyl(0.19, 0.19, DEP + 0.08, 24), mat("#d9d3ea", { r: 0.45, m: 0.6 }), false), 0, 0, 0); hub.rotation.x = Math.PI / 2; nw.add(hub);
    nw.add(at(mesh(G.cyl(0.07, 0.07, DEP + 0.1, 6), mat("#2a2638", { r: 0.5, m: 0.6 }), false), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
    const spark = sparkles(24, "#e6d4ff", 0.11, 31 + i); scene.add(spark);
    const pop = dustPuff(12, "#8a5a3a", 40 + i); pop.visible = false; scene.add(pop);
    return { ...s, old, oldM, oldC0: oldM.color.clone(), oldC1: new THREE.Color("#4a3426"), nw, spark, pop, R: s.geo.rp };
  });
  // Pedazo de diente que se cae en «business» (del engranaje B)
  const chip = mesh(G.box(0.13, 0.1, DEP, 0.02), rust, false); scene.add(chip);
  const dust = dustPuff(10, "#8a6248", 4); scene.add(dust);
  const dust2 = dustPuff(8, "#6e5a6a", 6); scene.add(dust2);
  // Cremallera verde (engrane.js): dientes hacia -x, línea de paso tangente
  // al círculo de paso de C (x = cC.x + RC), mismo paso. Sube lo que gira C.
  const rackX = cC.x + RC + HOLG;
  // (ronda 14: espalda 0.22 y no 0.3, y la flecha sobresale 0.05 y no 0.08:
  // su borde derecho queda en x ≤ 960, fuera de la franja de la app)
  const RACK_N = 14, RACK_Y0 = -((RACK_N - 1) * PASO) / 2, RACK_ESP = 0.22, RACK_XR = ENG.DED * PASO, ARR_OV = 0.05;
  const rack = new THREE.Group(); scene.add(rack);
  {
    const geo = new THREE.ExtrudeGeometry(cremalleraFina(RACK_N, PASO, { espalda: RACK_ESP, y0: RACK_Y0 }), { depth: DEP, bevelEnabled: false }); geo.translate(0, 0, -DEP / 2);
    caraAtras(geo, 1, 0.03); // (cara de atrás corrida hacia la espalda: los cantos de los dientes no asoman)
    rack.add(mesh(geo, mat("#3ccf7e", { r: 0.5, m: 0.3 }), false));
    // Flecha plana arriba, en el mismo plano, sobre la espalda (no sale hacia los dientes).
    const yTop = RACK_Y0 + (RACK_N - 0.5) * PASO, x0 = 0.0, x1 = RACK_XR + RACK_ESP, xm = (x0 + x1) / 2;
    const ar = new THREE.Shape(); ar.moveTo(x0 - ARR_OV, yTop); ar.lineTo(x1 + ARR_OV, yTop); ar.lineTo(xm, yTop + 0.42); ar.closePath();
    const ag = new THREE.ExtrudeGeometry(ar, { depth: DEP, bevelEnabled: false }); ag.translate(0, 0, -DEP / 2);
    rack.add(mesh(ag, mat("#3ccf7e", { r: 0.5, m: 0.3 }), false));
  }
  // Ranura en la base por donde sale la cremallera
  scene.add(at(mesh(G.box(0.5, 0.05, 0.5, 0.02), mat("#0c0916", { r: 0.9 }), false), rackX + 0.09, 1.87, 0)); // (ronda 14: más angosta, con la cremallera más angosta)
  // Guía de la cremallera (fija, detrás de su espalda)
  scene.add(at(mesh(G.box(0.12, 4.2, 0.16, 0.03), mat("#463c66", { r: 0.6, m: 0.4 }), false), rackX + RACK_XR + RACK_ESP - 0.08, 4.0, -0.2));
  // Letrero GROWTH: apagado, se enciende en «growth»
  const signOff = new THREE.MeshBasicMaterial({ map: growthTex(false) }), signOn = new THREE.MeshBasicMaterial({ map: growthTex(true) });
  const sign = at(mesh(G.box(2.0, 0.61, 0.08, 0.04), [mat("#151024"), mat("#151024"), mat("#151024"), mat("#151024"), signOff, mat("#151024")]), 0.05, 5.55, -0.4); scene.add(sign);
  const lamps = Array.from({ length: 5 }, (_, i) => { const m = new THREE.MeshStandardMaterial({ color: "#3a2a3a", emissive: "#ff5a3a", emissiveIntensity: 0.6, roughness: 0.5 }); scene.add(at(mesh(G.sph(0.075, 14), m, false), -0.75 + i * 0.4, 5.08, -0.36)); return m; });
  const spark = sparkles(34, "#c8ffdf", 0.12, 21); scene.add(spark);

  // Tiempos (internos; video = +8)
  const T = { clank: 64.36, stall: 64.83, run: 67.1, growth: 68.14 };
  // Ronda 9 (auditor v9, GRAVE: el B oxidado caía por delante del subtítulo y
  // del panel del medidor; y los nuevos entraban mientras los oxidados seguían
  // ahí, encimados en pantalla). Ahora los oxidados ya no caen: cada uno se
  // desmorona en su eje (tiembla, se oscurece y se encoge hasta hacerse polvo
  // de óxido en 0.5 s), sin moverse de su sitio ni bajar de la caja. Su final
  // se calcula: el primer instante en que el círculo de las puntas de algún
  // nuevo llegaría a 0.03 del círculo de las puntas del oxidado entero. Así
  // ningún nuevo toca ni tapa a un oxidado, y el hueco queda libre justo
  // cuando el nuevo llega a él (el panel nunca queda vacío).
  // Entradas de los nuevos (comprobadas en las rondas 7 y 8): C sube desde la
  // ranura rodando por la cremallera; B y A llegan por la izquierda y el
  // último tramo es derecho hacia el vecino ya puesto (punta contra hueco).
  const tIn = [66.3, 65.95, 65.55], DUR = 0.7, CRUMBLE = 0.5;
  // Caminos de entrada (curva de Bézier: inicio fuera del cuadro, punto de
  // control en la recta de centros con el vecino, final en su eje).
  const uB = new THREE.Vector2(Math.cos(Math.PI + angBC), Math.sin(Math.PI + angBC)), uA = new THREE.Vector2(Math.cos(Math.PI + angAB), Math.sin(Math.PI + angAB));
  const pathIn = [
    [new THREE.Vector2(-4.7, 3.4), cA.clone().addScaledVector(uA, 0.5), cA.clone()],
    // (B también llega por la izquierda, bajo las luces del letrero: desde
    // arriba pasaba por delante del letrero GROWTH.)
    [new THREE.Vector2(-4.7, 4.3), cB.clone().addScaledVector(uB, 0.7), cB.clone()],
  ];
  const spinIn = [-1.4, 1.6];
  const RISE = 2.2; // C sube desde 2.2 debajo de su eje (dentro de la base)
  const bez = (P, s) => new THREE.Vector2(
    (1 - s) * (1 - s) * P[0].x + 2 * s * (1 - s) * P[1].x + s * s * P[2].x,
    (1 - s) * (1 - s) * P[0].y + 2 * s * (1 - s) * P[1].y + s * s * P[2].y);
  // Centro del nuevo i en el instante t (null si todavía no entra).
  const newC = (i, t) => {
    if (t <= tIn[i]) return null;
    const k = E.inOut(clamp((t - tIn[i]) / DUR));
    return i === 2 ? new THREE.Vector2(cC.x, cC.y - RISE * (1 - k)) : bez(pathIn[i], k);
  };
  const ROUT = [geoA.rt, geoB.rt, geoC.rt], cs = [cA, cB, cC];
  // tGone: el oxidado j ya es polvo; tPop: empieza a desmoronarse.
  const tGone = [0, 1, 2].map((j) => {
    for (let t = Math.min(...tIn); t < Math.max(...tIn) + DUR; t += 0.002)
      for (let i = 0; i < 3; i++) { const q = newC(i, t); if (q && q.distanceTo(cs[j]) < ROUT[i] + ROUT[j] + 0.03) return t - 0.02; }
    return tIn[j] + DUR;
  });
  const tPop = tGone.map((x) => x - CRUMBLE);
  // Ángulo del motor (A).
  // Atascado (auditor v7: los oxidados se veían quietos de 71.0 a 73.4): cada
  // 0.6 s el motor empuja, el tren avanza 9° a tirones, choca con el diente
  // roto y rebota 5° hacia atrás, temblando. Desde «needs» se traba del todo
  // (tiembla sin avanzar) y desde que sale el primer viejo queda quieto.
  function drive(t) {
    const P0 = 62.6, PER = 0.6;
    const jerk = (tt) => {
      const x = (tt - P0) / PER, c = Math.floor(x), u = x - c;
      const fwd = 0.16 * E.out(clamp(u / 0.22)), back = 0.09 * E.inOut(clamp((u - 0.3) / 0.16));
      const rattle = u > 0.2 ? 0.012 * Math.sin((u - 0.2) * 70) * Math.exp(-(u - 0.2) * 14) : 0;
      return c * 0.07 + fwd - back + rattle;
    };
    const tStop = T.stall;
    if (t < tStop) return jerk(t) + (t > T.clank ? 0.04 * Math.sin((t - T.clank) * 40) * Math.exp(-(t - T.clank) * 6) : 0);
    const base = jerk(tStop);
    if (t < T.run) {
      // Trabado: tiembla y se apaga antes de que salga el primer viejo.
      // (sigue temblando, más suave, hasta que llega el primer nuevo)
      const env = 1 - seg(t, Math.min(...tPop) - 0.1, Math.min(...tPop) + 0.05);
      return base + 0.05 * Math.sin((t - tStop) * 38) * (0.3 + 0.7 * Math.exp(-(t - tStop) * 5)) * env;
    }
    // Arranque: aceleración suave hasta 0.4 rad/s
    const W = 0.4, ramp = 0.9, u = t - T.run;
    return base + (u < ramp ? W * u * u / (2 * ramp) : W * ramp / 2 + W * (u - ramp));
  }
  // Desfase de la cremallera: múltiplo del paso, con el centro 0.55 debajo del
  // eje de C al empezar. La punta de abajo queda dentro de la base (sale por la
  // ranura) y al final la flecha no entra en los 220 px de arriba.
  // Cremallera: con C girado fC, sus dientes están en cC.y + RC·(fC + k·2π/TC);
  // los huecos de la cremallera (en RACK_Y0 + (k + ½)·PASO, locales) van ahí.
  // RACK_C (múltiplo del paso) deja su centro unos 0.55 debajo del eje de C al
  // empezar: la punta de abajo queda dentro de la base y la flecha, al final,
  // lejos de los 220 px de arriba.
  const RACK_K = -RACK_Y0 - PASO / 2;
  const RACK_C = Math.round((-0.55 - RC * phC(phB(drive(62.7))) - RACK_K) / PASO) * PASO + RACK_K;
  function update(t) {
    // ---- Cámara (primero)
    const p = key(t, [[62.7, [0.25, 2.5, 10.9]], [64.8, [0.22, 2.48, 10.6], E.inOutSine], [66.9, [0.18, 2.45, 10.3], E.inOutSine], [70.1, [0.22, 2.55, 10.5], E.inOutSine]]);
    const tg = key(t, [[62.7, [0.15, 2.15, 0]], [66.9, [0.15, 2.15, 0], E.inOutSine], [70.1, [0.18, 2.3, 0], E.inOutSine]]);
    const [s1x, s1y] = shake(t, T.clank, 0.05, 0.35), [s2x, s2y] = shake(t, T.stall, 0.035, 0.3), [s3x, s3y] = shake(t, T.growth, 0.02, 0.3);
    camera.position.set(p[0] + s1x + s2x + s3x, p[1] + s1y + s2y + s3y, p[2]); camera.lookAt(...tg); camera.fov = 50; camera.updateProjectionMatrix();

    // ---- Engranajes
    const fA = drive(t), fB = phB(fA), fC = phC(fB);
    const phs = [fA, fB, fC];
    gears.forEach((g, i) => {
      const t0 = tPop[i], tEnd = tIn[i] + DUR;
      // Oxidado: gira a tirones con el tren; al final se desmorona en su eje:
      // tiembla, se oscurece y se encoge hasta ser polvo (0.5 s, sin moverse
      // de su sitio: nunca baja de la caja ni pasa por delante de nada).
      const kc = clamp((t - t0) / CRUMBLE), sc = 1 - E.inOut(kc);
      // (ronda 12: el temblor ya no gira la rueda, que se saldría de los huecos
      // de las vecinas: late hacia adentro, solo achicándose.)
      const shiver = 1 - 0.04 * Math.abs(Math.sin((t - t0) * 55)) * Math.sin(kc * Math.PI);
      g.old.visible = sc > 0.02;
      g.old.position.set(g.c.x, g.c.y, 0);
      g.old.scale.set(sc * shiver, sc * shiver, Math.max(sc, 0.3));
      g.old.rotation.set(0, 0, phs[i]);
      g.oldM.color.copy(g.oldC0).lerp(g.oldC1, E.out(kc));
      g.pop.position.set(g.c.x, g.c.y, 0.3); g.pop.update(clamp((t - t0 - 0.05) / 0.6), 0.55 * g.R);
      g.pop.visible = t > t0 + 0.05 && t < t0 + 0.65;
      // Nuevo: entra en su plano (z = 0) y se asienta en su eje.
      const k = E.inOut(clamp((t - tIn[i]) / DUR));
      g.nw.visible = t > tIn[i]; // (entra desde fuera del cuadro o desde dentro de la base)
      if (i === 2) {
        // C sube por la ranura rodando sobre la cremallera (que está quieta):
        // gira lo que sube, así sus dientes nunca dejan los huecos de ella.
        const h = -RISE * (1 - k);
        g.nw.position.set(g.c.x, g.c.y + h, 0);
        g.nw.rotation.z = phs[2] - h / RC;
      } else {
        const s = k, q = bez(pathIn[i], s);
        g.nw.position.set(q.x, q.y, 0);
        g.nw.rotation.z = phs[i] + spinIn[i] * Math.pow(Math.max(0, 1 - s / 0.75), 3); // (ronda 12: el giro de entrada termina antes del último tramo: llega ya en fase)
      }
      burstAt(g.spark, t, tEnd - 0.04, new THREE.Vector3(g.c.x, g.c.y, 0.25), 0.9 * g.R);
    });
    // Pedazo que se desprende en «business»
    const ck = Math.max(0, t - T.clank);
    chip.visible = t > T.clank && t < T.clank + 1.4;
    // (ronda 11: caía por delante del oxidado de la derecha. Ahora se suelta
    // por abajo de B, en el plano de los engranajes, y cae derecho por el
    // hueco entre A y C hasta la ranura de la base.)
    const chipA = -Math.PI / 2;
    chip.position.set(cB.x + 0.02 * Math.sin(ck * 9), cB.y - (geoB.rt + 0.12) - 4.9 * ck * ck, 0);
    chip.rotation.set(0, 0, chipA + ck * 5);
    if (chip.position.y < 1.75) chip.visible = false; // cae dentro de la base
    dust.position.set(cB.x + 0.4, cB.y + 0.2, 0.3); dust.update(clamp((t - T.clank) / 0.9), 0.9);
    dust2.position.set(cA.x + 0.6, cA.y - 0.3, 0.3); dust2.update(clamp((t - T.stall) / 0.9), 0.8);
    // Cremallera: sube lo que gira C. Un hueco de la cremallera queda frente a
    // cada diente de C cuando RC·fC + c es múltiplo del paso (c = RACK_C).
    const yR = cC.y + RC * fC + RACK_C;
    rack.position.set(rackX, yR, 0);
    // Letrero y luces: de rojo a verde en «growth»
    const on = t > T.growth;
    sign.material[4] = on ? signOn : signOff;
    const pop = seg(t, T.growth, T.growth + 0.35, E.outBack);
    sign.scale.setScalar(on ? lerp(1.12, 1, pop) : 1);
    lamps.forEach((m, i) => { const k = seg(t, T.growth - 0.4 + i * 0.12, T.growth - 0.25 + i * 0.12); m.emissive.set(k > 0.5 ? "#2fe07a" : "#ff5a3a"); m.emissiveIntensity = k > 0.5 ? 1.2 : 0.5 + (t < T.run ? 0.25 * Math.max(0, Math.sin(t * 9)) : 0); });
    burstAt(spark, t, T.growth, new THREE.Vector3(0.05, 5.55, 0.1), 1.0);
    bay.update(t, fA, T);
  }
  // (ronda 11: solo para medir choques en pantalla; no hace nada en el video)
  if (globalThis.__dbgD) globalThis.__dbgD.engranajes = { scene, camera, gears, rack, chip, THREE };
  return { scene, camera, update, bloom: 0.3, envI: 0.5 };
}
