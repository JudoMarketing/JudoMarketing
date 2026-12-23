// Los paquetes de cara dulce (Junior, 23 dic: «no se ven amigables, dan un poco
// de miedo»): cartón de cantos redondos, ojos de botón, cejas finas, boquita,
// mejillas, bracitos y pies. También una nevera y un sofá con la misma cara.
import * as THREE from "three";
import { mat, G, mesh, at, clamp, lerp, canvasTex } from "./kit.js";
import { sombras, calco } from "./drf-kit.js";
import { luz } from "./van-kit.js";
const PI = Math.PI, NEG = () => mat("#3a2418", { r: 0.35 }), BL = () => luz("#ffffff", 0.9);

// Cara: se pega a un plano mirando a +z. u = tamaño. Devuelve el grupo y sus mandos.
export function cara(u, o = {}) {
  const g = new THREE.Group(), R = u * 0.088, ex = u * (o.sep ?? 0.235), neg = NEG(), bl = BL(), ojos = [], est = { mx: 0, my: 0, p: 0, a: 0.6, b: 0 };
  for (const s of [-1, 1]) {
    const e = at(new THREE.Group(), s * ex, 0, 0); g.add(e);
    const p = mesh(G.sph(R, 24), neg, false); p.scale.set(1, 1.25, 0.3); e.add(p);
    const br = new THREE.Group(); e.add(br); const b1 = at(mesh(G.sph(R * 0.34, 12), bl, false), R * 0.3, R * 0.45, R * 0.26), b2 = at(mesh(G.sph(R * 0.17, 10), bl, false), -R * 0.3, -R * 0.45, R * 0.26); b1.scale.z = b2.scale.z = 0.35; br.add(b1, b2);
    const ce = mesh(new THREE.CapsuleGeometry(R * 0.13, R * 0.95, 6, 10), mat(o.ceja ?? "#9a6a3c", { r: 0.8 }), false); ce.position.set(s * ex, R * 2.3, 0.01); g.add(ce);
    const m = at(mesh(G.sph(R, 18), mat("#ff9c8a", { r: 0.8 }), false), s * ex * 1.72, -R * 1.65, -0.004); m.scale.set(1.15, 0.72, 0.08); g.add(m);
    ojos.push({ e, br, ce, s });
  }
  const bo = mesh(new THREE.TorusGeometry(u * 0.075, u * 0.017, 10, 28, PI), neg, false); g.add(bo);
  const ab = mesh(G.sph(u * 0.06, 20), mat("#7a2f2a", { r: 0.6 }), false); ab.position.set(0, -R * 1.95, 0); g.add(ab);
  const la = mesh(G.sph(R * 0.42, 16), luz("#8fd8ff", 0.35), false); la.visible = false; g.add(la);
  const pinta = () => {
    const f = est.a; // -1 triste, 1 feliz
    for (const { e, br, ce, s } of ojos) {
      e.position.set(s * ex + est.mx * R * 0.55, est.my * R * 0.45, 0); e.scale.y = 1 - 0.92 * est.p; br.position.set(est.mx * R * 0.12, est.my * R * 0.15, 0); br.visible = est.p < 0.75;
      ce.rotation.z = PI / 2 + s * lerp(-0.42, -0.2, (f + 1) / 2); ce.position.set(s * ex + est.mx * R * 0.3, R * (2.12 + 0.13 * (f + 1)) + est.my * R * 0.3 - est.p * R * 0.25, 0.01);
    }
    bo.scale.set(1 - 0.12 * Math.max(0, -f), -f * (f < 0 ? 0.72 : 1), 1); bo.position.set(est.mx * R * 0.35, lerp(-R * 2.3, -R * 1.35, (f + 1) / 2) + est.my * R * 0.25, 0.004);
    bo.visible = est.b < 0.35; ab.visible = est.b >= 0.35; ab.scale.set(0.85 + 0.3 * est.b, est.b * 1.15, 0.22); ab.position.x = bo.position.x;
  };
  pinta();
  return {
    g, R,
    mirar(x, y) { est.mx = clamp(x, -1, 1); est.my = clamp(y, -1, 1); pinta(); }, parpado(k) { est.p = clamp(k); pinta(); }, animo(k) { est.a = clamp(k, -1, 1); pinta(); }, boca(k) { est.b = clamp(k); pinta(); },
    // Lágrima: k 0 nace en el ojo, 1 se seca en la mejilla.
    fijarLagrima(y) { la.visible = y > 0; la.scale.set(0.8, 1.25, 0.4); la.position.set(ex + R * 0.5, -R * (1.1 + y), 0.012); },
    lagrima(k) { la.visible = k > 0.01 && k < 1; const c = Math.min(1, k * 5, (1 - k) * 5); la.scale.set(0.8 * c, 1.25 * c, 0.4); la.position.set(ex + R * 0.5, -R * lerp(1.1, 3.0, k * k), 0.012); },
  };
}
// Etiqueta de envío: una línea o dos.
export function etiqueta(lineas, w, o = {}) {
  const ls = [].concat(lineas), H = ls.length > 1 ? 470 : 307, h = (w * H) / 1024;
  const tx = canvasTex(1024, H, (c, W) => { c.fillStyle = "#fffdf8"; c.beginPath(); c.roundRect(0, 0, W, H, 50); c.fill(); c.fillStyle = o.franja ?? "#ff7a3d"; c.beginPath(); c.roundRect(28, 28, 26, H - 56, 13); c.fill(); c.fillStyle = "#3a2418"; c.textBaseline = "middle"; ls.forEach((t, i) => { let s = ls.length > 1 ? (i ? 175 : 130) : 150; c.font = `700 ${s}px Poppins`; const m = c.measureText(t).width; if (m > 880) { s *= 880 / m; c.font = `700 ${s}px Poppins`; } c.fillText(t, 92, ls.length > 1 ? (i ? 320 : 135) : H / 2 + 10); }); });
  const c = calco(tx, w, h); c.userData.h = h; return c;
}
function mandos(raiz, g, c, brazos, o) {
  const A = (s, k) => { const b = brazos[s]; if (b) b.rotation.z = s * lerp(0.25, 2.7, k); };
  raiz.userData = { ...o, g, cara: c, mirar: c.mirar, parpado: c.parpado, animo: c.animo, boca: c.boca, lagrima: c.lagrima, fijarLagrima: c.fijarLagrima, brazo(s, k) { A(s, k); }, brazos(k) { A(-1, k); A(1, k); }, brazoZ(s, x) { if (brazos[s]) brazos[s].rotation.x = x; }, aplastar(k) { g.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); } };
  raiz.userData.brazos(0.15); return raiz;
}
export function paquete(o = {}) {
  const w = o.w ?? 1.7, h = o.h ?? 1.5, d = o.d ?? 1.4, u = Math.min(w, h) * (o.cara ?? 1), m = Math.min(w, h, d);
  const raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); const ct = mat(o.tono ?? "#e2b27c", { r: 0.8 }), ci = mat("#f4dcb0", { r: 0.5 }), br = mat("#cf9a62", { r: 0.85 });
  g.add(at(mesh(G.box(w, h, d, m * 0.11), ct), 0, h / 2, 0)); g.add(at(mesh(G.box(w * 0.16, 0.02, d * 0.86, 0.008), ci), 0, h + 0.002, 0));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(w * 0.16, h * 0.16, 0.02, 0.008), ci), 0, h * 0.925, (s * d) / 2));
  const c = cara(u, o); c.g.position.set(0, h * (o.yc ?? 0.6), d / 2 + 0.005); g.add(c.g); const brazos = {};
  for (const s of [-1, 1]) { const p = at(new THREE.Group(), s * (w / 2 + u * 0.01), h * 0.42, d * 0.12); g.add(p); p.add(at(mesh(new THREE.CapsuleGeometry(u * 0.05, u * 0.17, 6, 14), br), 0, -u * 0.11, 0)); brazos[s] = p; g.add(at(mesh(G.sph(u * 0.09, 16), br), s * w * 0.24, u * 0.03, d * 0.42)); }
  let et = null, etA = null;
  if (o.etiqueta) { et = etiqueta(o.etiqueta, w * (o.anchoEt ?? 0.62)); et.position.set(0, h * 0.17, d / 2 + 0.006); g.add(et); }
  if (o.atras) { etA = etiqueta(o.atras, w * (o.anchoAt ?? 0.86)); etA.position.set(0, h * 0.5, -d / 2 - 0.018); etA.rotation.y = PI; g.add(etA); }
  // Etiqueta debajo de la base, con una esquinita naranja que se asoma por delante.
  let etB = null, esq = null;
  if (o.bajo) { etB = etiqueta(o.bajo, w * 0.9); etB.position.set(0, -0.012, -d * 0.04); etB.rotation.x = PI / 2; g.add(etB); esq = mesh(G.box(w * 0.2, 0.012, w * 0.2, 0.004), mat("#ff7a3d", { r: 0.6 })); esq.position.set(w * 0.02, 0.012, d / 2 + 0.02); esq.rotation.y = PI / 4; g.add(esq); }
  sombras(g); c.g.traverse((x) => { x.castShadow = false; });
  return mandos(raiz, g, c, brazos, { w, h, d, et, etA, etB, esq });
}
export function nevera(o = {}) {
  const w = 1.15, h = 2.35, d = 1.05, raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); const bl = mat(o.color ?? "#e9f1f4", { r: 0.45 }), gr = mat("#9fb0ba", { r: 0.4, m: 0.4 }), br = mat("#c3d0d7", { r: 0.6 });
  g.add(at(mesh(G.box(w, h, d, 0.12), bl), 0, h / 2 + 0.06, 0)); g.add(at(mesh(G.box(w * 0.98, 0.022, 0.02, 0.008), gr), 0, h * 0.71, d / 2)); g.add(at(mesh(G.box(0.05, 0.4, 0.07, 0.022), gr), w * 0.36, h * 0.86, d / 2 + 0.04)); g.add(at(mesh(G.box(0.05, 0.6, 0.07, 0.022), gr), w * 0.36, h * 0.3, d / 2 + 0.04));
  const c = cara(1.05, { ceja: "#7f929d", sep: 0.21 }); c.g.position.set(-0.04, h * 0.555, d / 2 + 0.006); g.add(c.g); const brazos = {};
  for (const s of [-1, 1]) { const p = at(new THREE.Group(), s * (w / 2 + 0.01), h * 0.45, 0.12); g.add(p); p.add(at(mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 14), br), 0, -0.14, 0)); brazos[s] = p; g.add(at(mesh(G.sph(0.11, 16), br), s * 0.3, 0.05, 0.4)); }
  if (o.etiqueta) { const e = etiqueta(o.etiqueta, w * 0.8); e.position.set(-0.03, h * 0.27, d / 2 + 0.012); g.add(e); }
  sombras(g); c.g.traverse((x) => { x.castShadow = false; }); return mandos(raiz, g, c, brazos, { w, h: h + 0.06, d });
}
export function sofa(o = {}) {
  const w = 2.6, raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); const a = mat(o.color ?? "#2fb0a8", { r: 0.9 }), b = mat(o.cojin ?? "#55c9c0", { r: 0.9 }), p = mat("#8a5a34", { r: 0.7 });
  g.add(at(mesh(G.box(w, 0.42, 1.05, 0.12), a), 0, 0.4, 0)); g.add(at(mesh(G.box(w * 0.94, 0.95, 0.34, 0.15), a), 0, 0.92, -0.38)); for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.36, 0.62, 1.08, 0.15), a), s * (w / 2 - 0.12), 0.66, 0.02)); g.add(at(mesh(G.box(w * 0.36, 0.22, 0.78, 0.09), b), s * w * 0.185, 0.68, 0.1)); for (const z of [-0.36, 0.38]) g.add(at(mesh(G.cyl(0.05, 0.04, 0.2, 12), p), s * (w / 2 - 0.25), 0.1, z)); }
  const c = cara(1.05, { ceja: "#14756f", sep: 0.24 }); c.g.position.set(0, 1.12, -0.2); g.add(c.g); sombras(g); c.g.traverse((x) => { x.castShadow = false; });
  return mandos(raiz, g, c, {}, { w, h: 1.4, d: 1.1 });
}
export const TONOS = ["#e2b27c", "#efc593", "#d9a46c", "#f0cc9e", "#e8b98a", "#d4a06a"];
