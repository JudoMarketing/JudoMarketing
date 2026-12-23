// Piezas de día para la v2: escenario claro, casa con puerta que abre, cajitas
// baratas (para que salten muchas), buzón con cara y el salto de caricatura.
import * as THREE from "three";
import { mat, G, mesh, at, stage, clamp, lerp, canvasTex, prng, seg, E, toy } from "./kit.js";
import { caja0, sombras, calco, prisma, palmera, textoTex, alcanzar } from "./drf-kit.js";
import { PI, V3, luz, salto, rebote } from "./van-kit.js";
import { cara, etiqueta, TONOS } from "./dulce.js";

const LUZ = {
  dia: { top: "#6fc6f0", bottom: "#eef9fc", hemiTop: "#ffffff", hemiBottom: "#e6d8c0", hemi: 1.5, key: 3.1, keyColor: "#fff3dc", keyPos: [4, 10, 8], rim: 0.9, rimColor: "#d5ecff", rimPos: [-6, 6, -7] },
  tarde: { top: "#79bdea", bottom: "#ffe6bd", hemiTop: "#fff6ea", hemiBottom: "#e2c9a4", hemi: 1.4, key: 3.1, keyColor: "#ffdca4", keyPos: [-7, 7, 8], rim: 1.1, rimColor: "#ffd9a8", rimPos: [6, 5, -7] },
  ocaso: { top: "#7db8ec", bottom: "#ffd9ae", hemiTop: "#fff2e4", hemiBottom: "#d6a98a", hemi: 1.3, key: 3.0, keyColor: "#ffcb8c", keyPos: [-8, 4.6, 7], rim: 1.4, rimColor: "#ffb070", rimPos: [5, 4, -8] },
};
export function escenario(hora = "dia", o = {}) {
  const st = stage({ ...LUZ[hora], shadowSize: o.sombra ?? 9, fov: 50 }), p = mesh(new THREE.PlaneGeometry(160, 160), mat(o.suelo ?? "#ddd3c2", { r: 0.95 }), false);
  p.rotation.x = -PI / 2; p.position.y = -0.006; st.scene.add(p); return st;
}
// Salto de caricatura: se agacha, vuela dando `giro` vueltas y cae aplastándose. Devuelve k (0..1).
export function brinca(o, t, t0, a, b, h = 1.2, d = 0.5, giro = 0, ry = 0, ry1 = ry) {
  const [p, k] = salto(t, t0, t0 + d, a, b, h), s = o.userData.s ?? 1;
  const q = 0.2 * seg(t, t0 - 0.16, t0 - 0.02) * (1 - seg(t, t0, t0 + 0.08)) - 0.1 * Math.sin(PI * k) + rebote(t, t0 + d, 0.45, 0.22, 22);
  o.position.copy(p); o.scale.set(s * (1 + q * 0.5), s * (1 - q), s * (1 + q * 0.5)); o.rotation.y = lerp(ry, ry1, k) + giro * PI * 2 * E.inOut(k); return k;
}
// Viaje por puntos, para entrar o salir por la boca de una van sin cruzar puertas ni techo.
// pts: puntos; fr: fracción de d en que pasa por cada uno; hs: altura extra de cada tramo.
// La carita siempre queda a la vista: solo se menea `meneo` radianes. Devuelve k (0..1).
export function viaje(o, t, t0, d, pts, fr, hs, { ry = 0, ry1 = ry, meneo = 0.35 } = {}) {
  const k = clamp((t - t0) / d), s = o.userData.s ?? 1; let i = 0; while (i < fr.length - 2 && k > fr[i + 1]) i++;
  const u = clamp((k - fr[i]) / (fr[i + 1] - fr[i])), a = pts[i], b = pts[i + 1];
  o.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * hs[i] * u * (1 - u), lerp(a[2], b[2], u));
  const q = 0.16 * seg(t, t0 - 0.16, t0 - 0.02) * (1 - seg(t, t0, t0 + 0.08)) - 0.08 * Math.sin(PI * k) + rebote(t, t0 + d, 0.45, 0.18, 22);
  o.scale.set(s * (1 + q * 0.5), s * (1 - q), s * (1 + q * 0.5)); o.rotation.y = lerp(ry, ry1, E.inOut(k)) + meneo * Math.sin(PI * 2 * k); return k;
}
// Deja el pie más bajo del muñeco justo en la altura y (con la pose ya puesta).
const _pie = new THREE.Vector3();
export function pisar(m, y = 0) {
  m.updateMatrixWorld(true); let b = Infinity;
  for (const s of [-1, 1]) for (const z of [-0.12, 0.24]) b = Math.min(b, m.userData.legs[s].knee.localToWorld(_pie.set(0, -0.315, z)).y);
  m.position.y += y - b; m.updateMatrixWorld(true);
}
// Reloj grande de pulsera en la muñeca derecha del muñeco (la izquierda en pantalla).
export function reloj(m) {
  const g = new THREE.Group(), ar = mat("#ff7a3d", { r: 0.5 }), tx = canvasTex(256, 256, (c) => { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = "#17171a"; c.lineCap = "round"; c.lineWidth = 12; for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; c.beginPath(); c.moveTo(128 + 98 * Math.cos(a), 128 + 98 * Math.sin(a)); c.lineTo(128 + 112 * Math.cos(a), 128 + 112 * Math.sin(a)); c.stroke(); } c.lineWidth = 20; c.beginPath(); c.moveTo(128, 60); c.lineTo(128, 128); c.lineTo(172, 150); c.stroke(); });
  const co = mesh(new THREE.TorusGeometry(0.105, 0.032, 12, 28), ar); co.rotation.x = PI / 2; g.add(co); const ca = new THREE.Group(); ca.add(mesh(G.cyl(0.15, 0.15, 0.05, 32).rotateX(PI / 2), ar)); const e = calco(tx, 0.25, 0.25); e.position.z = 0.028; ca.add(e); g.add(ca); m.userData.arms[-1].el.add(g); g.position.y = -0.17; m.userData.reloj = ca; return g;
}
// Pose de mirar la hora: el antebrazo cruza delante del pecho y la esfera del reloj da a cámara. k 1 mirando, 0 suelta.
const _rq = new THREE.Quaternion(), _rp = new THREE.Vector3(), _rm = new Map();
export function miraReloj(m, k, p, t = 0) {
  let b = _rm.get(m);
  if (!b) { const q = { elL: -1.2, shLx: -0.8, shLz: 0.1 }, rot = m.rotation.y, s = m.scale.x; m.rotation.y = 0; m.updateMatrixWorld(true); const o = m.getWorldPosition(new THREE.Vector3()); alcanzar(m, -1, new THREE.Vector3(o.x + 0.1 * s, o.y + 1.1 * s, o.z + 0.56 * s), null, q, { wD: 0.6, dedosDir: new THREE.Vector3(0.94, 0.3, 0.15).normalize() }); m.rotation.y = rot; b = q; _rm.set(m, b); }
  const f = { shLx: -0.15, shLy: 0, shLz: 0.18, elL: -0.35 }; m.pose({ shRx: -0.1, shRz: 0.55, elR: -1.7, y: 0.012 * Math.abs(Math.sin(t * 6)), ...p, ...Object.fromEntries(Object.keys(f).map((x) => [x, lerp(p[x] ?? f[x], b[x] ?? 0, k)])) });
  // La esfera se orienta hacia el frente del muñeco, un poco hacia arriba.
  const c = m.userData.reloj; if (c) { m.updateMatrixWorld(true); c.parent.getWorldQuaternion(_rq).invert(); c.quaternion.copy(_rq).multiply(m.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.25)); _rp.set(0, 0, 0.11).applyQuaternion(c.quaternion); c.position.copy(_rp); }
}
// Cajita: cartón redondeado con la carita pintada (4 mallas).
const _tx = {};
function carita(v) {
  return (_tx[v] ??= canvasTex(256, 256, (c) => {
    c.fillStyle = "#3a2418"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(128 + s * 56, 104, 20, 26, 0, 0, 7); c.fill(); }
    c.fillStyle = "#fff"; for (const s of [-1, 1]) { c.beginPath(); c.arc(128 + s * 56 + 7, 94, 7.5, 0, 7); c.fill(); }
    c.fillStyle = "rgba(255,140,122,.9)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(128 + s * 98, 142, 19, 12, 0, 0, 7); c.fill(); }
    if (v % 2) { c.fillStyle = "#7a2f2a"; c.beginPath(); c.arc(128, 136, 22, 0, PI); c.fill(); } else { c.strokeStyle = "#3a2418"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.arc(128, 128, 22, 0.3, PI - 0.3); c.stroke(); }
    c.fillStyle = "#fffdf8"; c.beginPath(); c.roundRect(62, 184, 132, 42, 9); c.fill(); c.fillStyle = "#ff7a3d"; c.fillRect(70, 191, 9, 28); c.fillStyle = "#3a2418"; c.fillRect(90, 194, 88, 8); c.fillRect(90, 209, 58, 8);
  }));
}
export function cajita(i, o = {}) {
  const r = prng(i * 17 + 3), w = o.w ?? 0.6 + r() * 0.35, h = o.h ?? 0.52 + r() * 0.38, d = o.d ?? 0.6 + r() * 0.15, raiz = new THREE.Group(), u = Math.min(w, h) * 0.98;
  raiz.add(at(mesh(G.box(w, h, d, 0.07, 3), mat(TONOS[i % TONOS.length], { r: 0.8 })), 0, h / 2, 0)); raiz.add(at(mesh(caja0(w * 0.16, 0.012, d * 0.86), mat("#f4dcb0", { r: 0.5 }), false), 0, h + 0.002, 0));
  const f = calco(carita(i % 2), u, u); f.position.set(0, h / 2, d / 2 + 0.006); raiz.add(f); raiz.userData = { w, h, d, s: 1 }; return raiz;
}
// Casa de Miami. Frente +z; la puerta (con pivote) queda en x = px. userData.puerta(k): 1 abierta hacia adentro.
export function casa(o = {}) {
  const w = o.w ?? 5.4, h = o.h ?? 3.05, d = o.d ?? 3.4, px = o.px ?? 0, pw = 1.45, ph = 2.55, g = new THREE.Group();
  const pa = mat(o.pared ?? "#ffe3c2", { r: 0.9 }), bl = mat("#fffaf2", { r: 0.8 }), te = mat(o.techo ?? "#e2764b", { r: 0.85 }), pu = mat(o.puerta ?? "#1fa88a", { r: 0.6 }), vi = mat("#8fd0e6", { r: 0.35 }), z = d / 2;
  const iz = px - pw / 2 + w / 2, de = w / 2 - px - pw / 2;
  g.add(at(mesh(caja0(iz, h, 0.2), pa), -w / 2 + iz / 2, h / 2, z - 0.1), at(mesh(caja0(de, h, 0.2), pa), w / 2 - de / 2, h / 2, z - 0.1), at(mesh(caja0(pw, h - ph, 0.2), pa), px, ph + (h - ph) / 2, z - 0.1));
  for (const s of [-1, 1]) g.add(at(mesh(caja0(0.2, h, d), pa), s * (w / 2 - 0.1), h / 2, 0)); g.add(at(mesh(caja0(w, h, 0.2), pa), 0, h / 2, -z + 0.1));
  const inn = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffc478", emissiveIntensity: 0.55, roughness: 0.9 }); g.add(at(mesh(caja0(pw + 0.6, ph + 0.2, 0.05), inn, false), px, ph / 2, z - 1.5), at(mesh(caja0(pw + 0.6, 0.04, 1.4), mat("#c98f5c", { r: 0.8 }), false), px, 0.09, z - 0.8));
  const ri = prisma([[-z - 0.4, 0], [z + 0.5, 0], [0, 1.35]], w + 0.6, 0.05, te); ri.position.y = h; g.add(ri);
  // Marco, puerta con ventanita y pomo, escalón y techito.
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.13, ph + 0.1, 0.12, 0.03), bl), px + s * (pw / 2 + 0.05), ph / 2, z + 0.04)); g.add(at(mesh(G.box(pw + 0.36, 0.16, 0.14, 0.03), bl), px, ph + 0.08, z + 0.04));
  const pv = at(new THREE.Group(), px - pw / 2 + 0.02, 0.1, z - 0.06); g.add(pv); pv.add(at(mesh(G.box(pw - 0.04, ph - 0.12, 0.09, 0.03), pu), pw / 2 - 0.02, ph / 2 - 0.06, 0), at(mesh(G.box(0.6, 0.6, 0.11, 0.05), vi), pw / 2, ph * 0.72, 0), at(mesh(G.sph(0.07, 14), mat("#ffd45a", { r: 0.4 })), pw - 0.2, ph * 0.42, 0.09));
  g.add(at(mesh(G.box(pw + 0.7, 0.12, 0.8, 0.04), mat("#f0e6d6", { r: 0.9 })), px, 0.05, z + 0.4));
  // Ventana con flores a cada lado que tenga sitio.
  for (const [x0, x1] of [[-w / 2, px - pw / 2], [px + pw / 2, w / 2]]) if (x1 - x0 > 1.4) { const x = (x0 + x1) / 2, q = Math.min(1.25, x1 - x0 - 0.5); g.add(at(mesh(G.box(q + 0.18, 1.2, 0.08, 0.03), bl), x, 1.75, z + 0.03), at(mesh(G.box(q, 1.02, 0.1, 0.02), vi), x, 1.75, z + 0.04), at(mesh(caja0(0.05, 1.02, 0.03), bl), x, 1.75, z + 0.1), at(mesh(caja0(q, 0.05, 0.03), bl), x, 1.75, z + 0.1), at(mesh(G.box(q + 0.2, 0.22, 0.28, 0.05), te), x, 1.02, z + 0.18)); for (let i = 0; i < 5; i++) g.add(at(mesh(G.sph(0.12, 12), mat(["#ff7a8a", "#ffd45a", "#ffffff"][i % 3], { r: 0.8 })), x - q / 2 + 0.1 + (i * (q - 0.2)) / 4, 1.2, z + 0.2)); }
  g.userData = { w, h, d, px, z, puerta(k) { pv.rotation.y = k * 1.75; } }; g.userData.puerta(o.abierta ?? 0); return sombras(g);
}
export function mata(x, z, s = 1) { const g = new THREE.Group(); for (const [a, b, c, r] of [[-0.3, 0.26, 0, 0.36], [0.28, 0.24, 0.06, 0.34], [0, 0.42, -0.02, 0.4]]) g.add(at(mesh(G.sph(r, 18), mat("#6fbf5e", { r: 0.9 })), a, b, c)); g.scale.setScalar(s); g.position.set(x, 0, z); return g; }
export function pasto(scene, x, z, w, d, y = 0) { const p = mesh(G.box(w, 0.06, d, 0.02), mat("#9bd383", { r: 0.95 })); p.position.set(x, y, z); scene.add(p); return p; }
export function fila(scene, z, n = 7, paso = 6.4, x0 = -20, semilla = 4) { const r = prng(semilla), cs = ["#ffd9b8", "#bfe6d8", "#ffe9b0", "#cfe0f5", "#f9c9c0"]; for (let i = 0; i < n; i++) { const h = 3 + r() * 1.6; scene.add(at(mesh(caja0(paso - 0.9, h, 4), mat(cs[i % 5], { r: 0.95 })), x0 + i * paso, h / 2, z)); const t = prisma([[-2.4, 0], [2.4, 0], [0, 1.2]], paso - 0.4, 0.05, mat(["#e2764b", "#4aa0b5", "#e2764b", "#c9695a"][i % 4], { r: 0.9 })); t.position.set(x0 + i * paso, h, z); scene.add(t); if (i % 2) { const p = palmera({ alto: 5.8, semilla: i + semilla }); p.position.set(x0 + (i + 0.5) * paso, 0, z + 2.6); scene.add(p); } } }
// Buzón azul con cara. La boca queda en +x. userData: cara, hinchar(k), tragar(k).
export function buzon() {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const az = mat("#2f6fc4", { r: 0.5 }), az2 = mat("#2559a3", { r: 0.6 }), W = 1.35, D = 1.15, H = 1.25;
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(mesh(G.box(0.14, 0.4, 0.14, 0.03), az2), x * (W / 2 - 0.12), 0.18, z * (D / 2 - 0.12)));
  b.position.y = 0.34; b.add(at(mesh(G.box(W, H, D, 0.06), az), 0, H / 2, 0)); const te = mesh(G.cyl(D / 2, D / 2, W, 40), az); te.rotation.z = PI / 2; te.position.y = H; b.add(te);
  b.add(at(mesh(G.box(0.12, 1.0, D * 0.86, 0.05), az2), W / 2, H * 0.62, 0)); b.add(at(mesh(caja0(0.13, 0.82, D * 0.72), mat("#10203a", { r: 0.9 }), false), W / 2 + 0.004, H * 0.62, 0));
  const c = cara(1.15, { ceja: "#173f78", sep: 0.24 }); c.g.position.set(-0.05, H * 0.72, D / 2 + 0.01); b.add(c.g); const l = calco(textoTex("CORREO", { w: 512, h: 130, size: 100 }), 0.86, 0.22); l.position.set(-0.05, H * 0.18, D / 2 + 0.006); b.add(l);
  sombras(g); g.userData = { cara: c, hinchar(k) { b.scale.set(1 + 0.14 * k, 1 + 0.05 * k, 1 + 0.3 * k); }, b, W }; return g;
}
export { palmera, toy };
