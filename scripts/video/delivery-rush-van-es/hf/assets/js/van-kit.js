// Piezas propias de «El camión se fue» (vanes): paquetes con ojos y solapas,
// gorrito, pastel, regalo, warehouse con puerta enrollable, van hueca, camión,
// humo y mapa del Censo. Escala: el muñeco toy() mide 2.28; la van, 3.2.
import * as THREE from "three";
import { prng, clamp, lerp, smooth, E, seg, mat, G, mesh, at, canvasTex, roundRect } from "./kit.js";
import { DRC, matTex, calco, textoTex, caja0, sombras, prisma, rueda } from "./drf-kit.js";
import { MAPA } from "./mapa-datos.js";

export const PI = Math.PI;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const luz = (color, ei = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: ei, roughness: 0.5 });
export const CARTON = "#cf9a62";

// ---------- movimiento ----------
// Curva continua por puntos [[t, v], ...] (v número o arreglo): pasa por cada
// punto sin frenar en seco (Hermite monótona: nunca se pasa del valor).
export function suave(t, ks) {
  const n = ks.length;
  if (Array.isArray(ks[0][1])) return ks[0][1].map((_, j) => suave(t, ks.map(([a, v]) => [a, v[j]])));
  if (t <= ks[0][0]) return ks[0][1];
  if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 0; while (t > ks[i + 1][0]) i++;
  const d = (k) => (ks[k + 1][1] - ks[k][1]) / (ks[k + 1][0] - ks[k][0]);
  const m = (k) => {
    if (k === 0 || k === n - 1) return 0;
    const a = d(k - 1), b = d(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = ks[i + 1][0] - ks[i][0], u = (t - ks[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ks[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * ks[i + 1][1] + (u3 - u2) * h * m(i + 1);
}
// Cámara por puntos: P posición, T a dónde mira, F campo de visión (número o puntos).
export function camara(cam, t, P, T, F = 50) {
  const p = suave(t, P), q = suave(t, T), f = Array.isArray(F) ? suave(t, F) : F;
  // Un respiro muy leve: nunca queda congelada.
  cam.position.set(p[0] + Math.sin(t * 1.7) * 0.012, p[1] + Math.sin(t * 2.3 + 1) * 0.01, p[2]);
  if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); }
  cam.lookAt(q[0], q[1], q[2]);
}
// Encuadre: en el plano z = o.z, la altura y0 queda en el píxel px0 (abajo) y y1
// en px1 (arriba); la x = o.x queda en el píxel o.px. alto: altura de la cámara;
// ang: giro alrededor de (x, z). Devuelve { P, T } para camara().
export function cuadro(o) {
  const f = o.fov ?? 50, tt = 2 * Math.tan((f * PI) / 360), s = (o.px0 - o.px1) / (o.y1 - o.y0), d = 1920 / (tt * s), H = o.alto ?? 1.8;
  const pit = Math.atan2(H - o.y0, d) - Math.atan(((o.px0 - 960) / 1920) * tt), z = o.z ?? 0, a = o.ang ?? 0, dx = ((o.px ?? 540) - 540) / s;
  const cx = (o.x ?? 0) - dx * Math.cos(a), cz = z + dx * Math.sin(a);
  return { P: [cx + Math.sin(a) * d, H, cz + Math.cos(a) * d], T: [cx, H - d * Math.tan(pit), cz] };
}
// camara() con encuadres: [[t, {P, T}], ...].
export const camaraC = (cam, t, ks, F) => camara(cam, t, ks.map(([a, c]) => [a, c.P]), ks.map(([a, c]) => [a, c.T]), F);
// Golpe elástico: 0 fuera de [t0, t0 + d]; sirve para aplastar y estirar.
export const rebote = (t, t0, d = 0.5, a = 0.18, w = 26) => (t < t0 || t > t0 + d ? 0 : Math.sin((t - t0) * w) * a * Math.pow(1 - (t - t0) / d, 2));
// Salto de a a b (altura h) entre t0 y t1. Devuelve [posición, k, altura].
export function salto(t, t0, t1, a, b, h) {
  const k = clamp((t - t0) / (t1 - t0));
  return [V3(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * h * k * (1 - k), lerp(a[2], b[2], k)), k];
}

// ---------- paquete con ojos ----------
// Base en y = 0, frente +z. o: { w, h, d, etiqueta: ["PARA:", "ROSA"], tono, ojo }.
// userData: mirar(x, y) pupilas -1..1; parpado(k); animo(k) -1 triste a 1 contento;
// solapa(lado -1|1, ang, giro): brazo, 0 pegada al costado, PI/2 al lado, PI arriba;
// tapar(k) la solapa del frente baja sobre los ojos; ojosLuz(k) brillan en lo oscuro;
// gorro (grupo donde se cuelga un gorrito), aplastar(k).
export function paquete(o = {}) {
  const w = o.w ?? 1.7, h = o.h ?? 1.55, d = o.d ?? 1.45, u = Math.min(w, h);
  const raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g);
  const carton = mat(o.tono ?? CARTON, { r: 0.85 }), canto = mat("#a87643", { r: 0.9 }), cinta = mat("#e9c891", { r: 0.5 });
  g.add(at(mesh(G.box(w, h, d, 0.05), carton), 0, h / 2, 0));
  g.add(at(mesh(caja0(w * 0.12, h * 0.98, 0.012), cinta), 0, h / 2, -d / 2 - 0.004));
  g.add(at(mesh(caja0(w * 0.12, 0.012, d * 0.96), cinta), 0, h + 0.004, 0));
  // Solapas de los lados (brazos) con un doblez a la mitad, como un codo.
  const e = 0.035, La = u * 0.5, brazos = {};
  for (const s of [-1, 1]) {
    const piv = at(new THREE.Group(), s * (w / 2 + 0.01), h - 0.03, d * 0.06); piv.rotation.order = "YZX"; g.add(piv);
    const A = Math.min(d * 0.62, La * 1.25);
    const a1 = at(mesh(G.box(e, La * 0.55, A, 0.015), carton), 0, -La * 0.27, 0); piv.add(a1);
    const cod = at(new THREE.Group(), 0, -La * 0.54, 0); piv.add(cod);
    cod.add(at(mesh(G.box(e, La * 0.55, A * 0.9, 0.015), carton), 0, -La * 0.26, 0));
    cod.add(at(mesh(G.box(e * 1.08, 0.03, A * 0.88, 0.012), canto), 0, -La * 0.52, 0));
    brazos[s] = { piv, cod };
  }
  // Solapa del frente: descansa hacia atrás, sobre la tapa; se dobla sobre los ojos.
  const Lf = h * 0.5, fr = at(new THREE.Group(), 0, h + 0.012, d / 2 + 0.012); g.add(fr);
  fr.add(at(mesh(G.box(w * 0.9, 0.035, Lf, 0.015), carton), 0, 0.012, -Lf / 2));
  fr.add(at(mesh(G.box(w * 0.88, 0.038, 0.03, 0.012), canto), 0, 0.012, -Lf));
  // Ojos: blancos grandes, pupila con brillo y dos cintas de ceja.
  const R = (o.ojo ?? 0.16) * u, ye = h * 0.7, ojos = [];
  const blanco = new THREE.MeshStandardMaterial({ color: "#fffdf7", emissive: "#fff6e0", emissiveIntensity: 0.12, roughness: 0.5 });
  const negro = mat("#1a1416", { r: 0.4 });
  for (const s of [-1, 1]) {
    const oj = at(new THREE.Group(), s * R * 1.22, ye, d / 2 + 0.004); g.add(oj);
    const b = mesh(G.sph(R, 32), blanco, false); b.scale.set(0.95, 1.12, 0.3); oj.add(b);
    const pu = new THREE.Group(); oj.add(pu);
    const p = mesh(G.sph(R * 0.56, 24), negro, false); p.scale.set(1, 1.08, 0.2); pu.add(p);
    const br = at(mesh(G.sph(R * 0.17, 12), luz("#ffffff", 0.9), false), R * 0.18, R * 0.22, R * 0.1); br.scale.z = 0.4; pu.add(br);
    const br2 = at(mesh(G.sph(R * 0.08, 10), luz("#ffffff", 0.7), false), -R * 0.17, -R * 0.2, R * 0.1); br2.scale.z = 0.4; pu.add(br2);
    const ce = at(mesh(G.box(R * 1.35, R * 0.26, 0.03, 0.012), mat("#7d5128", { r: 0.8 }), false), 0, R * 1.62, 0.012); oj.add(ce);
    ojos.push({ oj, pu, ce, s });
  }
  // Mejillas de sello.
  for (const s of [-1, 1]) { const m = at(mesh(G.sph(R * 0.36, 16), mat("#e98a63", { r: 0.8 }), false), s * R * 2.35, ye - R * 1.0, d / 2 - 0.002); m.scale.set(1.15, 0.7, 0.08); g.add(m); }
  if (o.etiqueta) {
    const ew = w * (o.anchoEt ?? 0.66), eh = ew * 0.42;
    const tx = canvasTex(1024, 430, (c, W, H) => {
      c.fillStyle = "#fffdf8"; roundRect(c, 0, 0, W, H, 40); c.fill();
      c.fillStyle = DRC.naranja; roundRect(c, 0, 0, W, 60, 30); c.fill(); c.fillRect(0, 34, W, 34);
      c.fillStyle = "#17171a"; c.textBaseline = "middle"; c.textAlign = "left";
      c.font = "700 104px Poppins"; c.fillText(o.etiqueta[0], 54, 150);
      c.font = "700 236px Poppins"; c.fillText(o.etiqueta[1], 46, 300);
      const r = prng(4); let x = 700; while (x < 960) { const bw = 6 + r() * 14; c.fillRect(x, 120, bw, 250); x += bw + 8 + r() * 10; }
    });
    const et = calco(tx, ew, eh); et.position.set(0, h * 0.27, d / 2 + 0.005); g.add(et);
  } else {
    const et = calco(textoTex(o.sello ?? "FRÁGIL", { w: 512, h: 170, size: 120, color: "#fff", bg: "#d9482b", radius: 30 }), w * 0.6, w * 0.2); et.position.set(0, h * 0.24, d / 2 + 0.005); g.add(et);
  }
  const gorro = at(new THREE.Group(), 0, h + 0.05, -d * 0.02); g.add(gorro);
  sombras(g); for (const { oj } of ojos) oj.traverse((x) => { x.castShadow = false; });
  const est = { mx: 0, my: 0, p: 0, a: 0 };
  const pinta = () => ojos.forEach(({ oj, pu, ce, s }) => {
    pu.position.set(est.mx * R * 0.36, est.my * R * 0.42, R * 0.3 * Math.sqrt(Math.max(0.1, 1 - 0.16 * (est.mx ** 2 + est.my ** 2))) - R * 0.02);
    oj.scale.y = 1 - 0.93 * est.p;
    ce.rotation.z = s * (est.a < 0 ? est.a * 0.5 : est.a * -0.12); ce.position.y = (R * (1.62 + 0.18 * est.a)) / Math.max(oj.scale.y, 0.2) ** 0.8; ce.scale.y = 1 / Math.max(oj.scale.y, 0.07);
  });
  const U = {
    w, h, d, g, gorro, ojos,
    mirar(x, y) { est.mx = clamp(x, -1, 1); est.my = clamp(y, -1, 1); pinta(); },
    parpado(k) { est.p = clamp(k); pinta(); },
    animo(k) { est.a = clamp(k, -1, 1); pinta(); },
    solapa(s, a, giro = 0, codo = 0) { brazos[s].piv.rotation.set(0, giro, s * a); brazos[s].cod.rotation.z = s * codo; },
    frente(a) { fr.rotation.x = a; },
    tapar(k, reposo = 0.18) { fr.rotation.x = lerp(reposo, PI * 1.5 - 0.27, clamp(k)); ojos.forEach(({ oj }) => { oj.visible = k < 0.93; }); },
    ojosLuz(k) { blanco.emissiveIntensity = 0.12 + k; },
    aplastar(k) { g.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); },
  };
  raiz.userData = U; U.mirar(0, 0); U.tapar(0); U.solapa(-1, 0.16); U.solapa(1, 0.16);
  return raiz;
}
// Pose viva: respira, y las solapas se mecen. s = semilla.
export function vivo(p, t, s = 0, amp = 1) {
  const U = p.userData, b = Math.sin(t * 3.1 + s) * 0.012 * amp;
  U.g.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5);
}
export const parpadea = (t, ts, d = 0.16) => { let k = 0; for (const a of ts) if (t > a && t < a + d) k = Math.max(k, Math.sin(((t - a) / d) * PI)); return k; };

// ---------- fiesta ----------
export function gorrito(o = {}) {
  const r = o.r ?? 0.22, h = o.h ?? 0.5, g = new THREE.Group();
  const tx = canvasTex(256, 256, (c, W, H) => {
    c.fillStyle = o.color ?? "#ff7a3d"; c.fillRect(0, 0, W, H); c.fillStyle = o.color2 ?? "#fff7ea";
    for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 30, 0); c.lineTo(i * 64 + 158, H); c.lineTo(i * 64 + 128, H); c.fill(); }
  });
  g.add(at(mesh(new THREE.ConeGeometry(r, h, 32, 1), matTex(tx, { r: 0.6 })), 0, h / 2, 0));
  g.add(at(mesh(new THREE.TorusGeometry(r * 0.98, r * 0.1, 10, 32).rotateX(PI / 2), mat("#ffd45a", { r: 0.6 })), 0, 0.015, 0));
  const bo = new THREE.Group(); bo.position.y = h; g.add(bo);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i / 8) * 2, q = Math.sqrt(1 - y * y); bo.add(at(mesh(G.sph(r * 0.2, 10), mat("#ffd45a", { r: 0.8 })), Math.cos(a) * q * r * 0.17, y * r * 0.17, Math.sin(a) * q * r * 0.17)); }
  return sombras(g);
}
export function pastel(o = {}) {
  const g = new THREE.Group(), r = o.r ?? 0.36;
  g.add(at(mesh(G.cyl(r * 1.3, r * 1.2, 0.04, 40), mat("#f3f3f6", { r: 0.4 })), 0, 0.02, 0));
  g.add(at(mesh(G.cyl(r, r, 0.26, 40), mat("#f7d9b8", { r: 0.8 })), 0, 0.17, 0));
  g.add(at(mesh(G.cyl(r * 1.03, r * 1.03, 0.09, 40), mat("#ff8f5e", { r: 0.6 })), 0, 0.29, 0));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, l = 0.06 + ((i * 7) % 5) * 0.018; g.add(at(mesh(G.cap(0.045, l, 10), mat("#ff8f5e", { r: 0.6 })), Math.cos(a) * r * 0.99, 0.25 - l / 2, Math.sin(a) * r * 0.99)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; g.add(at(mesh(G.sph(0.045, 14), mat("#fffaf0", { r: 0.7 })), Math.cos(a) * r * 0.76, 0.36, Math.sin(a) * r * 0.76)); }
  g.add(at(mesh(G.cyl(0.032, 0.032, 0.24, 16), mat("#ffffff", { r: 0.5 })), 0, 0.45, 0));
  g.add(at(mesh(G.cyl(0.034, 0.034, 0.05, 16), mat("#ff5d3a", { r: 0.5 })), 0, 0.44, 0));
  const ll = at(new THREE.Group(), 0, 0.59, 0); g.add(ll);
  const f = mesh(G.sph(0.06, 16), luz("#ffb347", 3), false); f.scale.set(0.8, 1.6, 0.8); f.position.y = 0.06; ll.add(f);
  const f2 = mesh(G.sph(0.03, 12), luz("#fff3c4", 4), false); f2.scale.set(0.9, 1.5, 0.9); f2.position.set(0, 0.045, 0.03); ll.add(f2);
  sombras(g); f.castShadow = f2.castShadow = false;
  const li = new THREE.PointLight("#ffb060", 6, 7, 1.6); li.position.y = 0.75; g.add(li);
  g.userData = { llama: ll, luz: li, encender(k, t) { ll.scale.set(k * (1 + 0.1 * Math.sin(t * 23)), k * (1 + 0.16 * Math.sin(t * 17)), k); ll.rotation.z = 0.12 * Math.sin(t * 13); ll.visible = k > 0.01; li.intensity = 6 * k; } };
  return g;
}
// Regalo naranja con lazo negro. userData.tapa (grupo) para abrirlo.
export function regalo(L = 1.3) {
  const g = new THREE.Group(), n = mat(DRC.naranja, { r: 0.55 }), c = mat("#1c1c21", { r: 0.5 });
  const cu = new THREE.Group(); g.add(cu);
  for (const [x, z, ry] of [[0, L / 2, 0], [0, -L / 2, 0], [L / 2, 0, PI / 2], [-L / 2, 0, PI / 2]]) {
    const p = at(new THREE.Group(), x, L * 0.45, z); p.rotation.y = ry; cu.add(p);
    p.add(mesh(G.box(L, L * 0.9, 0.06, 0.02), n)); p.add(mesh(G.box(L * 0.17, L * 0.9, 0.075, 0.02), c));
  }
  cu.add(at(mesh(G.box(L, 0.05, L, 0.02), n), 0, 0.03, 0));
  const ta = at(new THREE.Group(), 0, L * 0.9, 0); g.add(ta);
  ta.add(at(mesh(G.box(L * 1.1, L * 0.16, L * 1.1, 0.04), n), 0, L * 0.08, 0));
  ta.add(at(mesh(G.box(L * 0.18, L * 0.17, L * 1.115, 0.03), c), 0, L * 0.08, 0)); ta.add(at(mesh(G.box(L * 1.115, L * 0.17, L * 0.18, 0.03), c), 0, L * 0.08, 0));
  for (const s of [-1, 1]) { const m = at(mesh(new THREE.TorusGeometry(L * 0.13, L * 0.045, 12, 28), c), s * L * 0.15, L * 0.27, 0); m.rotation.z = s * 0.5; m.scale.set(1.25, 0.85, 1); ta.add(m); }
  ta.add(at(mesh(G.sph(L * 0.075, 16), c), 0, L * 0.2, 0));
  g.userData = { tapa: ta, cuerpo: cu, L };
  return sombras(g);
}
export function confeti(n = 70, semilla = 5) {
  const g = new THREE.Group(), r = prng(semilla), cs = ["#ff7a3d", "#ffd45a", "#f5f5f7", "#39b5b0", "#e4571f"].map((c) => mat(c, { r: 0.7, side: THREE.DoubleSide }));
  for (let i = 0; i < n; i++) { const m = mesh(new THREE.PlaneGeometry(0.09, 0.055), cs[i % 5], false); m.userData.d = [r() * 2 - 1, 1.6 + r() * 2.4, r() * 2 - 1, r() * 6, 3 + r() * 6]; g.add(m); }
  g.userData.poner = (s, R = 2.6) => g.children.forEach((m) => { const [x, v, z, f, w] = m.userData.d; m.visible = s > 0; const q = 1 - Math.exp(-2.4 * s); m.position.set(x * R * q + Math.sin(s * 3 + f) * 0.12, v * q * 1.2 - 0.75 * s, z * R * q); m.rotation.set(f + s * w, f * 2 + s * w * 0.7, 0); });
  g.userData.poner(0); return g;
}
// Humo de dibujo animado: bolas opacas que crecen y se achican.
export function humo(n = 26, semilla = 3, color = "#e9e6e0") {
  const g = new THREE.Group(), r = prng(semilla), ms = [new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.18, roughness: 1 }), new THREE.MeshStandardMaterial({ color: "#d8d3ca", emissive: "#d8d3ca", emissiveIntensity: 0.12, roughness: 1 })];
  for (let i = 0; i < n; i++) { const m = mesh(G.sph(1, 18), ms[i % 3 ? 0 : 1], false); const a = (i / n) * PI * 2 + r() * 0.5; m.userData.d = [Math.cos(a) * (0.5 + r() * 0.6), r(), Math.sin(a) * (0.5 + r() * 0.6), 0.1 + r() * 0.17, r() * 0.25]; g.add(m); }
  // k 0..1 vida; R radio al que llega; A altura.
  g.userData.poner = (k, R = 1.6, A = 1.2) => g.children.forEach((m) => { const [x, y, z, s, f] = m.userData.d, kk = clamp((k - f * 0.5) / (1 - f * 0.5)); m.visible = kk > 0 && kk < 1 && Math.sin(PI * Math.pow(kk, 0.55)) > 0.16; const q = E.out(kk); m.position.set(x * R * q, y * A * q + s * 0.6, z * R * q); m.scale.setScalar(Math.max(0.001, s * 1.7 * Math.sin(PI * Math.pow(kk, 0.55)))); });
  g.userData.poner(0); return g;
}

// Sombra de contacto redonda, pegada al piso: para lo que se posa en una toma quieta.
let _sc;
export function contacto(w = 1.6, d = 1.4) {
  _sc ??= canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); const g = c.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, "rgba(40,22,30,.62)"); g.addColorStop(0.6, "rgba(40,22,30,.38)"); g.addColorStop(1, "rgba(40,22,30,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: _sc, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), false); m.rotation.x = -PI / 2; m.receiveShadow = false; return m;
}
// ---------- puerta enrollable ----------
// Hueco de w × h, base en y = 0, cara +z. userData.abrir(k): 1 abierta, 0 cerrada.
export function enrollable(w = 3.6, h = 3.4, o = {}) {
  const g = new THREE.Group(), n = 14, dh = h / n, m1 = mat(o.color ?? "#dfe4ea", { r: 0.55, m: 0.1 }), m2 = mat(o.color2 ?? "#c3cad3", { r: 0.55, m: 0.1 });
  const marco = mat(o.marco ?? DRC.naranja, { r: 0.6 });
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.16, h + 0.1, 0.24, 0.04), marco), s * (w / 2 + 0.08), h / 2, 0));
  g.add(at(mesh(G.box(w + 0.5, 0.42, 0.46, 0.08), marco), 0, h + 0.24, 0));
  const hoja = new THREE.Group(); g.add(hoja); const ls = [];
  for (let i = 0; i < n; i++) { const l = mesh(G.box(w, dh * 0.96, 0.07, 0.03), i % 2 ? m1 : m2); hoja.add(l); ls.push(l); }
  // Plano opaco detrás de las lamas (auditor v2: por las rendijas se veía lo de atrás).
  const fon = mesh(new THREE.BoxGeometry(w, 1, 0.03), mat("#aab2bc", { r: 0.7 })); fon.position.z = -0.03; hoja.add(fon);
  const goma = mesh(G.box(w, 0.09, 0.12, 0.03), mat("#1c1c21", { r: 0.9 })); hoja.add(goma);
  const ray = mesh(caja0(w * 0.98, 0.05, 0.13), mat("#ffd45a", { r: 0.7 })); hoja.add(ray);
  sombras(g);
  g.userData = { w, h, abrir(k) { const y0 = h * clamp(k); ls.forEach((l, i) => { const y = y0 + (i + 0.5) * dh; l.position.y = Math.min(y, h + 0.1); l.visible = y < h + dh * 0.5; }); const al = Math.max(0.001, h - y0); fon.scale.y = al; fon.position.y = y0 + al / 2; fon.visible = al > 0.02; goma.position.y = y0 + 0.045; ray.position.y = y0 + 0.12; } };
  g.userData.abrir(1); return g;
}

// ---------- warehouse ----------
// Cajas de estantería, sin ojos (malla por instancias: barata).
export function estante(o = {}) {
  const g = new THREE.Group(), L = o.largo ?? 5, F = o.fondo ?? 1.3, P = o.pisos ?? 3, H = o.piso ?? 1.5, r = prng(o.semilla ?? 1);
  const az = mat(o.poste ?? "#2c6fa8", { r: 0.6 }), na = mat(o.viga ?? "#ff8a4c", { r: 0.6 }), ta = mat("#b9bec7", { r: 0.7 });
  for (let x = 0; x <= Math.round(L / 2.5); x++) for (const s of [-1, 1]) g.add(at(mesh(G.box(0.12, H * P + 0.3, 0.12, 0.02), az), -L / 2 + (x * L) / Math.round(L / 2.5), (H * P + 0.3) / 2, (s * F) / 2));
  const pos = [];
  for (let p = 0; p < P; p++) {
    const y = p * H + (p ? 0 : 0.12);
    for (const s of [-1, 1]) g.add(at(mesh(G.box(L, 0.14, 0.08, 0.02), na), 0, y, (s * F) / 2));
    g.add(at(mesh(caja0(L, 0.05, F), ta), 0, y + 0.06, 0));
    let x = -L / 2 + 0.15;
    while (x < L / 2 - 0.5) { const w = 0.55 + r() * 0.6, h = 0.45 + r() * 0.65; if (x + w > L / 2 - 0.1) break; if (!(o.hueco && o.hueco(p, x + w / 2)) && r() > 0.12) pos.push([x + w / 2, y + 0.085 + h / 2, (r() - 0.5) * 0.15, w, h, F * 0.72, r()]); x += w + 0.08; }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88 }), pos.length), M = new THREE.Matrix4(), co = new THREE.Color();
  const ci = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat("#e9c891", { r: 0.6 }), pos.length);
  pos.forEach(([x, y, z, w, h, d, q], i) => { M.makeScale(w, h, d).setPosition(x, y, z); im.setMatrixAt(i, M); im.setColorAt(i, co.set(["#cf9a62", "#b98550", "#dcae78", "#c48e57"][Math.floor(q * 4)])); M.makeScale(w * 0.14, h * 1.004, d * 1.008).setPosition(x, y, z); ci.setMatrixAt(i, M); });
  for (const m of [im, ci]) { m.castShadow = m === im; m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  return sombras(g);
}
// Nave por dentro: piso, pared del fondo con puerta (z = -F), paredes y estantes.
// userData: puerta.abrir(k), lamparas(k) enciende o apaga el interior.
export function nave(scene, o = {}) {
  const A = o.ancho ?? 11, F = o.fondo ?? 7, H = o.alto ?? 6.4, pw = o.pw ?? 4.4, ph = o.ph ?? 4.3, px = o.px ?? 0;
  const g = new THREE.Group(); scene.add(g);
  const piso = canvasTex(1024, 1024, (c, W) => {
    c.fillStyle = o.piso ?? "#9aa3ad"; c.fillRect(0, 0, W, W); const r = prng(8);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,50,60"},${0.02 + r() * 0.035})`; c.beginPath(); c.arc(r() * W, r() * W, 10 + r() * 70, 0, 7); c.fill(); }
    c.strokeStyle = "rgba(40,48,58,.35)"; c.lineWidth = 4; for (const q of [256, 512, 768]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, W); c.moveTo(0, q); c.lineTo(W, q); c.stroke(); }
  });
  const pi = mesh(new THREE.PlaneGeometry(A, F * 2 + 4), matTex(piso, { r: 0.75 }), false); pi.rotation.x = -PI / 2; pi.position.z = 2; g.add(pi);
  for (const s of [-1, 1]) { const l = mesh(caja0(0.13, 0.008, F * 2), mat("#ffcf4a", { r: 0.8 }), false); l.position.set(px + s * (pw / 2 + 0.25), 0.005, 0); g.add(l); }
  const pared = mat(o.pared ?? "#3f6c8f", { r: 0.9 }), zoc = mat(o.zocalo ?? "#274a66", { r: 0.9 });
  const iz = px - pw / 2 + A / 2, de = A / 2 - px - pw / 2;
  g.add(at(mesh(caja0(iz, H, 0.3), pared), -A / 2 + iz / 2, H / 2, -F)); g.add(at(mesh(caja0(de, H, 0.3), pared), A / 2 - de / 2, H / 2, -F));
  g.add(at(mesh(caja0(pw, H - ph, 0.3), pared), px, ph + (H - ph) / 2, -F));
  for (const s of [-1, 1]) { g.add(at(mesh(caja0(0.3, H, F * 2 + 4), pared), s * A / 2, H / 2, 2)); g.add(at(mesh(caja0(0.34, 0.9, F * 2 + 4), zoc), s * A / 2, 0.45, 2)); }
  const pu = enrollable(pw, ph); pu.position.set(px, 0, -F + 0.12); g.add(pu);
  const e1 = estante({ largo: 7.5, semilla: 2 }); e1.rotation.y = PI / 2; e1.position.set(-A / 2 + 1.0, 0, -2.4); g.add(e1);
  const e2 = estante({ largo: 7.5, semilla: 6 }); e2.rotation.y = -PI / 2; e2.position.set(A / 2 - 1.0, 0, -2.4); g.add(e2);
  const te = mat("#28435a", { r: 0.9 }); const tm = mesh(caja0(A, 0.2, F * 2 + 4), te, false); tm.position.set(0, H + 0.1, 2); if (o.techo !== false) g.add(tm);
  const bom = [], lu = [];
  for (const z of o.focos === false ? [] : [-3.6, 0.4]) for (const x of [-2.2, 2.2]) {
    g.add(at(mesh(G.cyl(0.02, 0.02, 0.7, 8), mat("#1c1c21"), false), x, H - 0.35, z));
    g.add(at(mesh(new THREE.ConeGeometry(0.42, 0.34, 28, 1, true), mat("#f2efe8", { r: 0.5, side: THREE.DoubleSide }), false), x, H - 0.78, z));
    const bm = luz("#fff0c8", 2.4), b = at(mesh(G.sph(0.17, 16), bm, false), x, H - 0.92, z); g.add(b); bom.push(bm);
  }
  for (const z of [-3, 1.5]) { const p = new THREE.PointLight("#ffe2b0", 26, 14, 1.5); p.position.set(0, H - 1.2, z); g.add(p); lu.push(p); }
  g.userData = { puerta: pu.userData, pu, tapa: tm, lamparas(k) { for (const b of bom) b.emissiveIntensity = 2.4 * k + 0.02; for (const p of lu) p.intensity = 26 * k; }, A, F, H };
  return g;
}

// ---------- vehículos ----------
// Van de carga hueca (la marca de drf-kit, a tamaño real junto al muñeco).
// Frente +z; caja de z -3.0 a 1.2; piso en y 0.72. userData: puertas(k) (1.58 abiertas del todo hacia los lados, 2.4 dobladas contra los costados), rodar(d), interior(k).
export const VAN = { W: 2.5, y0: 0.72, y1: 3.12, zR: -3.0, zC: 1.15, alto: 3.25 };
const _ic = new THREE.Color("#8d939d");
let _so = null;
function sombraTex() { return (_so ??= canvasTex(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = "blur(22px)"; c.fillStyle = "rgba(24,20,30,.62)"; c.fillRect(46, 46, w - 92, h - 92); c.filter = "none"; })); }
export function vanCarga(o = {}) {
  const g = new THREE.Group(), { W, y0, y1, zR, zC } = VAN, H = y1 - y0, L = zC - zR, zm = (zC + zR) / 2;
  const negro = mat(o.color ?? DRC.cuerpo, { r: 0.5 }), naranja = mat(DRC.naranja, { r: 0.5 }), gris = mat(DRC.gris, { r: 0.55 }), vid = mat(DRC.vidrio, { r: 0.25, m: 0.2 });
  const intM = new THREE.MeshStandardMaterial({ color: "#8d939d", roughness: 0.8, emissive: "#ffd9a8", emissiveIntensity: 0.0 });
  const R = 0.46, ruedas = [];
  for (const z of [1.75, -1.75]) for (const s of [-1, 1]) { const r = at(rueda(R, 0.34, { rayos: "#a4a9b2", n: 6 }), s * (W / 2 - 0.12), R, z); g.add(r); ruedas.push(r); g.add(at(mesh(new THREE.TorusGeometry(R + 0.12, 0.07, 10, 28, PI).rotateY(PI / 2), mat(DRC.carbon, { r: 0.6 })), s * (W / 2 + 0.01), R, z)); }
  // Caja: piso, techo, costados y mampara, con forro claro por dentro.
  g.add(at(mesh(G.box(W, 0.22, L, 0.05), negro), 0, y0 - 0.12, zm)); g.add(at(mesh(caja0(W - 0.24, 0.03, L - 0.06), mat("#5b5f69", { r: 0.9 }), false), 0, y0 + 0.004, zm));
  g.add(at(mesh(G.box(W, 0.14, L, 0.06), negro), 0, y1, zm)); g.add(at(mesh(caja0(W - 0.24, 0.02, L - 0.06), intM, false), 0, y1 - 0.08, zm));
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.1, H + 0.1, L, 0.045), negro), s * (W / 2 - 0.05), y0 + H / 2, zm));
    g.add(at(mesh(caja0(0.02, H - 0.1, L - 0.06), intM, false), s * (W / 2 - 0.115), y0 + H / 2, zm));
    for (let i = 0; i < 4; i++) g.add(at(mesh(caja0(0.05, H - 0.12, 0.09), gris, false), s * (W / 2 - 0.13), y0 + H / 2, zR + 0.6 + i * 1.05));
  }
  g.add(at(mesh(caja0(W - 0.2, H, 0.06), intM, false), 0, y0 + H / 2, zC - 0.04));
  // Cabina.
  const cab = prisma([[zC - 0.1, 0], [2.95, 0], [3.0, 0.62], [2.15, 1.08], [1.62, 2.42], [zC - 0.1, 2.5]], W, 0.1, negro); cab.position.y = y0 - 0.12; g.add(cab);
  const pb = at(mesh(G.box(2.1, 1.12, 0.03, 0.015), vid), 0, 2.42, 2.045); pb.rotation.x = -0.375; g.add(pb);
  for (const s of [-1, 1]) {
    const v = prisma([[1.25, 1.2], [2.02, 1.2], [1.66, 2.18], [1.25, 2.2]], 0.03, 0.006, vid); v.position.set(s * (W / 2 + 0.003), y0 - 0.12, 0); g.add(v);
    g.add(at(mesh(G.box(0.16, 0.3, 0.1, 0.03), negro), s * (W / 2 + 0.16), 2.1, 1.85));
    g.add(at(mesh(G.box(0.5, 0.24, 0.07, 0.05), luz("#fff1d2", 1.3), false), s * 0.8, 1.12, 3.13));
    g.add(at(mesh(G.box(0.16, 0.5, 0.05, 0.03), luz("#ff4a2a", 0.9), false), s * (W / 2 - 0.13), 1.2, zR - 0.1));
  }
  g.add(at(mesh(G.box(W, 0.36, 0.2, 0.09), gris), 0, 0.6, 3.05)); g.add(at(mesh(G.box(W, 0.22, 0.2, 0.08), gris), 0, 0.5, zR - 0.1));
  g.add(at(mesh(G.box(W + 0.02, 0.2, 5.6, 0.05), naranja), 0, y0 + 0.62, -0.1)).children;
  // La franja no cruza la caja: se tapa por dentro con el forro (dos tiras por fuera).
  g.remove(g.children[g.children.length - 1]);
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.03, 0.2, 5.7, 0.012), naranja), s * (W / 2 + 0.012), y0 + 0.62, -0.1));
  g.add(at(mesh(G.box(W - 0.1, 0.16, 0.03, 0.012), naranja), 0, y0 + 0.62 - 0.22, 3.11));
  const tx = textoTex("DELIVERY RUSH", { w: 1024, h: 180, size: 118 });
  for (const s of [-1, 1]) { const c = calco(tx, 3.3, 0.58); c.position.set(s * (W / 2 + 0.006), y0 + 1.5, -0.95); c.name = "rotulo"; c.rotation.y = (s * PI) / 2; g.add(c); }
  { const c = calco(tx, 1.95, 0.44); c.position.set(0, y0 + 0.76 + 0.09, 2.6 + 0.05); c.rotation.x = -1.075; c.name = "capo"; g.add(c); } // la marca se lee de frente (auditor v5)
  // Puertas de atrás con «DR».
  const hojas = [];
  for (const s of [-1, 1]) {
    const pv = at(new THREE.Group(), s * (W / 2 - 0.02), 0, zR - 0.04); g.add(pv);
    pv.add(at(mesh(G.box(W / 2 - 0.03, H + 0.16, 0.08, 0.035), negro), -s * (W / 4 - 0.01), y0 + H / 2, 0)); pv.add(at(mesh(caja0(W / 2 - 0.1, 0.2, 0.09), naranja, false), -s * (W / 4 - 0.01), y0 + 0.62, 0));
    const l = calco(textoTex(s > 0 ? "D" : "R", { w: 256, h: 256, size: 220 }), 0.62, 0.62); l.rotation.y = PI; l.position.set(-s * (W / 4 + 0.16), y0 + 1.5, -0.046); pv.add(l);
    pv.add(at(mesh(G.box(0.05, 0.34, 0.06, 0.02), mat("#a4a9b2", { r: 0.4, m: 0.6 })), -s * (W / 2 - 0.14), y0 + 0.95, -0.06)); hojas.push([pv, s]);
  }
  // Sombra de contacto: sin ella la van flota en las escenas de tarde.
  const so = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, 7.0), new THREE.MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, toneMapped: false })); so.rotation.x = -PI / 2; so.position.set(0, 0.014, 0.0); so.userData.sinSombra = true; so.renderOrder = 1; g.add(so);
  const li = new THREE.PointLight("#ffd9a8", 0, 5.5, 1.4); li.position.set(0, y1 - 0.4, zm - 0.3); g.add(li);
  sombras(g);
  g.userData = { ruedas, rodar(d) { for (const r of ruedas) r.rotation.x = d / R; }, puertas(k) { for (const [p, s] of hojas) { p.rotation.y = -s * k * 1.95; p.position.x = s * (W / 2 - 0.02 + 0.13 * clamp((k - 1.6) / 0.7)); } }, interior(k) { intM.color.set("#20232a").lerp(_ic, clamp(0.12 + k)); intM.emissiveIntensity = 0.28 * k; li.intensity = 7 * k; }, alto: VAN.alto };
  return g;
}
// Camión de otra empresa (el que los dejó): caja blanca hueca, cabina azul y una
// curita arriba de la puerta de atrás, para reconocerlo. Frente +z.
// userData: rodar(d), luces(k), persiana(k) 1 abierta, piso (y del piso de carga).
export function camion(o = {}) {
  const g = new THREE.Group(), W = 2.9, bl = mat("#f4f6f8", { r: 0.6 }), az = mat("#3c78b4", { r: 0.55 }), gr = mat("#4a4f59", { r: 0.6 }), ruedas = [];
  const inn = mat("#7f8a96", { r: 0.9 }), y0 = 1.12, y1 = 4.17, zR = -3.6, zC = 1.7, zm = (zR + zC) / 2, L = zC - zR, hv = 2.42;
  for (const z of [2.9, -1.4, -2.5]) for (const s of [-1, 1]) { const r = at(rueda(0.52, 0.4, { aro: "#c9ced6", rayos: "#c9ced6", n: 6 }), s * (W / 2 - 0.2), 0.52, z); g.add(r); ruedas.push(r); }
  g.add(at(mesh(G.box(W * 0.8, 0.26, 7.2, 0.05), gr), 0, 0.92, 0));
  g.add(at(mesh(G.box(W, 0.12, L, 0.04), bl), 0, y0, zm)); g.add(at(mesh(G.box(W, 0.12, L, 0.04), bl), 0, y1, zm)); g.add(at(mesh(caja0(W - 0.1, y1 - y0, 0.1), inn), 0, (y0 + y1) / 2, zC - 0.05));
  for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.12, y1 - y0, L, 0.04), bl), s * (W / 2 - 0.06), (y0 + y1) / 2, zm)); g.add(at(mesh(caja0(0.02, y1 - y0 - 0.1, L - 0.1), inn, false), s * (W / 2 - 0.13), (y0 + y1) / 2, zm)); g.add(at(mesh(G.box(0.03, 0.34, L + 0.02, 0.01), az), s * (W / 2 + 0.005), 1.5, zm)); g.add(at(mesh(G.box(0.2, y1 - y0, 0.1, 0.03), bl), s * (W / 2 - 0.1), (y0 + y1) / 2, zR)); const l = calco(textoTex("ENVÍOS", { w: 1024, h: 260, size: 210, color: "#2b5f95" }), 3.0, 0.76); l.rotation.y = (s * PI) / 2; l.position.set(s * (W / 2 + 0.006), 2.9, zm); l.visible = o.lado !== false; g.add(l); }
  g.add(at(mesh(G.box(W, y1 - y0 - hv, 0.12, 0.03), bl), 0, y0 + hv + (y1 - y0 - hv) / 2, zR));
  g.add(at(mesh(G.box(W * 0.94, 2.2, 1.7, 0.2), az), 0, 1.95, 2.75)); g.add(at(mesh(G.box(W * 0.8, 0.8, 0.06, 0.03), mat(DRC.vidrio, { r: 0.25 })), 0, 2.4, 3.6));
  // Persiana de atrás con el letrero.
  const pe = [], n = 7, dh = hv / n; for (let i = 0; i < n; i++) { const p = at(mesh(G.box(W * 0.87, dh * 0.97, 0.05, 0.02), i % 2 ? mat("#dde2e8", { r: 0.6 }) : mat("#cfd6de", { r: 0.6 })), 0, 0, zR + 0.04); g.add(p); pe.push(p); }
  const le = calco(textoTex("ENVÍOS", { w: 1024, h: 260, size: 210, color: "#2b5f95" }), 2.1, 0.53); le.rotation.y = PI; g.add(le);
  // Placa lisa detrás: la ranura entre láminas cortaba la tilde y se leía «ENVĪOS» (auditor v6).
  le.add(at(mesh(G.box(1.86, 0.62, 0.01, 0.005), mat("#e6eaef", { r: 0.6 }), false), 0, 0.01, -0.012));
  // Curita.
  const cu = new THREE.Group(), ca = mat("#f0a878", { r: 0.8 }); cu.add(mesh(G.box(0.95, 0.3, 0.03, 0.014), ca)); cu.add(at(mesh(G.box(0.3, 0.27, 0.035, 0.012), mat("#ffd9b8", { r: 0.8 })), 0, 0, 0.006)); for (const x of [-0.36, -0.27, 0.27, 0.36]) for (const y of [-0.07, 0.07]) cu.add(at(mesh(G.sph(0.017, 8), mat("#c97f50", { r: 0.9 }), false), x, y, 0.016)); cu.rotation.set(0, PI, 0.22); cu.position.set(-0.78, y0 + hv + 0.33, zR - 0.08); g.add(cu);
  const luces = luz("#ff3d1f", 1.0), blancas = luz("#fff1d2", 0.2);
  for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.4, 0.28, 0.08, 0.05), luces, false), s * 1.13, 0.86, -3.74)); g.add(at(mesh(G.box(0.46, 0.28, 0.08, 0.06), blancas, false), s * 1.0, 1.35, 3.64)); }
  g.add(at(mesh(G.box(W, 0.34, 0.16, 0.06), gr), 0, 0.86, -3.64));
  sombras(g);
  g.userData = { piso: y0 + 0.07, zR, rodar(d) { for (const r of ruedas) r.rotation.x = d / 0.52; }, luces(k) { luces.emissiveIntensity = 0.25 + 2.2 * k; blancas.emissiveIntensity = 0.1 + 1.8 * k; }, persiana(k) { const s = hv * clamp(k); pe.forEach((p, i) => { const y = y0 + (i + 0.5) * dh + s; p.position.y = y; p.visible = y < y0 + hv; }); le.position.set(0, y0 + 1.5 + s, zR - 0.01); le.visible = k < 0.25; } };
  g.userData.persiana(0); return g;
}

// ---------- mapa del Censo ----------
// Maqueta de noche: 1 km = ESC unidades; norte hacia -z, este hacia +x.
export const ESC = 2.6;
export const LUG = { MEDLEY: [-1.05, -1.75], DORAL: [-1.75, 3.7], HIALEAH: [2.3, -1.6] };
export const enMapa = (k, y = 0) => V3(LUG[k][0] * ESC, y, LUG[k][1] * ESC);
export const COLOR = { MEDLEY: "#1f7486", DORAL: "#b2502c", HIALEAH: "#5a49a3" };
export const SUELO = 0.32, TEJA = 1.4;
export function mapa(scene, o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const base = mesh(new THREE.PlaneGeometry(90, 90), mat("#101c33", { r: 0.95 }), false); base.rotation.x = -PI / 2; g.add(base);
  // Manzanas: rejilla de calles sobre el color de cada ciudad (1 teja = 1.4 unidades).
  const manz = (col) => { const tx = canvasTex(512, 512, (x, W) => { x.fillStyle = col; x.fillRect(0, 0, W, W); x.fillStyle = "rgba(255,255,255,.07)"; for (const i of [0, 1]) for (const j of [0, 1]) if ((i + j) % 2) x.fillRect(i * 256, j * 256, 256, 256); x.fillStyle = "rgba(8,14,30,.42)"; x.fillRect(0, 0, W, 26); x.fillRect(0, 0, 26, W); x.fillRect(0, 256, W, 16); x.fillRect(256, 0, 16, W); x.fillStyle = "rgba(255,214,140,.5)"; for (let i = 0; i < 512; i += 46) { x.fillRect(i + 8, 12, 20, 3); x.fillRect(12, i + 8, 3, 20); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / TEJA, 1 / TEJA); return matTex(tx, { r: 0.9 }); };
  for (const [n, pts] of Object.entries(MAPA.lugares)) {
    const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x * ESC, -z * ESC) : sh.moveTo(x * ESC, -z * ESC))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: SUELO - 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); geo.rotateX(-PI / 2);
    const m = mesh(geo, manz(COLOR[n])); g.add(m);
  }
  // Vías: cintas de luz a ras del mapa.
  const cinta = (p, w, y, m) => {
    const v = [], ix = [];
    p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) v.push(x * ESC - (dz / l) * w * s, y, z * ESC + (dx / l) * w * s); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(ix); geo.computeVertexNormals();
    const q = new THREE.Mesh(geo, m); m.side = THREE.DoubleSide; q.receiveShadow = true; return q;
  };
  const asf = new THREE.MeshStandardMaterial({ color: "#26344c", roughness: 0.9 }), lin = luz("#ffd58a", 0.75), dentro = (p) => p.filter(([x, z]) => Math.abs(x) < 15 && Math.abs(z) < 16);
  const vias = [...MAPA.vias, ...(o.rutas ?? []).map((p) => ({ p, w: 1 }))];
  MAPA.vias.forEach((r, i) => { const p = dentro(r.p); if (p.length < 2) return; g.add(cinta(p, 0.06 + r.w * 0.075, SUELO + 0.012 + i * 0.0004, asf)); if (r.w > 1) g.add(cinta(p, 0.022, SUELO + 0.03 + i * 0.0004, lin)); });
  // Casitas y naves chicas, para que se sienta ciudad.
  const r = prng(12), pos = [];
  const adentro = (x, z, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const lejos = (x, z) => vias.every((v) => v.p.every((a, i) => { if (!i) return true; const b = v.p[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) > (v.w === 1 ? 0.3 : 0.2); }));
  const libres = Object.values(LUG);
  for (let i = -24; i < 40; i++) for (let j = -34; j < 32; j++) {
    const q = TEJA / 2, cx = i * q + q * 0.53, cz = j * q + q * 0.47, x = cx / ESC, z = cz / ESC;
    if (r() < 0.18 || !lejos(x, z) || libres.some(([a, b]) => Math.hypot(a - x, b - z) < 0.62) || (Math.abs(x - LUG.DORAL[0]) < 0.95 && z > LUG.DORAL[1] && z < LUG.DORAL[1] + 2.7)) continue; if (!Object.values(MAPA.lugares).some((p) => adentro(x, z, p))) continue;
    const dos = r() > 0.55; for (const s of dos ? [-1, 1] : [0]) pos.push([cx + s * 0.135, cz + (r() - 0.5) * 0.06, dos ? 0.2 : 0.32 + r() * 0.16, 0.1 + r() * r() * (dos ? 0.65 : 0.28), 0.26 + r() * 0.2, r()]);
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.85 }), pos.length), M = new THREE.Matrix4(), co = new THREE.Color();
  pos.forEach(([x, z, w, h, d, q], i) => { M.makeScale(w, h, d).setPosition(x, SUELO + h / 2, z); im.setMatrixAt(i, M); im.setColorAt(i, co.set(["#d8cfc0", "#b9c6d2", "#e8bd92", "#9fb8c6"][Math.floor(q * 4)])); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  g.userData.cinta = cinta; return g;
}
// Ruta Medley → Doral (km) y su curva a ras del mapa.
export const RUTA = [[-1.05, -1.25], [-0.35, -0.35], [-0.75, 0.85], [-1.9, 1.75], [-2.35, 2.7], [-1.75, 3.2]];
export const RUTA_H = [[2.3, -1.15], [1.9, -0.3], [0.7, -0.45], [-0.35, -0.35]];
export const curva = (p, y = SUELO + 0.12) => new THREE.CatmullRomCurve3(p.map(([x, z]) => V3(x * ESC, y, z * ESC)), false, "centripetal");
// Tubo de luz sobre una curva; userData.tramo(k0, k1) deja ver solo ese pedazo.
export function tubo(c, r, m, n = 160) {
  const geo = new THREE.TubeGeometry(c, n, r, 8, false), t = new THREE.Mesh(geo, m); t.frustumCulled = false;
  t.userData.tramo = (a, b) => { const i = Math.round(clamp(a) * n), j = Math.round(clamp(b) * n); t.visible = j > i; geo.setDrawRange(i * 48, Math.max(0, j - i) * 48); };
  return t;
}
// Letrero de pie con el nombre (frente +z, inclinado hacia arriba con incl).
export function letrero(txt, o = {}) {
  const h = o.h ?? 0.9, w = o.w ?? h * (0.62 * txt.length + 0.7), g = new THREE.Group();
  const tx = canvasTex(1024, Math.round((1024 * h) / w), (c, W, H) => { c.fillStyle = o.fondo ?? "#fffdf8"; c.fillRect(0, 0, W, H); c.fillStyle = o.color ?? "#17171a"; c.textAlign = "center"; c.textBaseline = "middle"; let s = H * 0.78; c.font = `700 ${s}px Poppins`; const m = c.measureText(txt).width; if (m > W * 0.88) { s *= (W * 0.88) / m; c.font = `700 ${s}px Poppins`; } c.fillText(txt, W / 2, H / 2 + s * 0.06); });
  g.add(mesh(G.box(w + 0.12, h + 0.12, 0.12, 0.06), mat(o.borde ?? "#17171a", { r: 0.6 })));
  const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: o.ei ?? 0.25 }), false); p.position.z = 0.11; g.add(p); const at2 = p.clone(); at2.position.z = -0.11; at2.rotation.y = PI; g.add(at2);
  g.userData = { w, h }; return g;
}
// Warehouse en miniatura para el mapa: caja con portón al frente (+z) y techo en dos tapas.
export function mini(o = {}) {
  const g = new THREE.Group(), W = o.W ?? 2.5, H = o.H ?? 1.35, D = o.D ?? 2.0, pw = W * 0.56, ph = H * 0.78, m = mat(o.color ?? "#f1e7d6", { r: 0.85 }), t = mat(o.techo ?? "#2c5674", { r: 0.8 }), fr = o.frente !== false;
  g.add(at(mesh(caja0(W, 0.05, D), mat("#8f99a5", { r: 0.9 })), 0, 0.025, 0)); g.add(at(mesh(caja0(W, H, 0.08), m), 0, H / 2, -D / 2)); for (const s of [-1, 1]) g.add(at(mesh(caja0(0.08, H, D), m), (s * W) / 2, H / 2, 0));
  if (fr) { const a = (W - pw) / 2; for (const s of [-1, 1]) g.add(at(mesh(caja0(a, H, 0.08), m), s * (pw + a) / 2, H / 2, D / 2)); g.add(at(mesh(caja0(pw, H - ph, 0.08), m), 0, ph + (H - ph) / 2, D / 2)); }
  const q = 0.4, pu = enrollable(pw / q, ph / q); pu.position.z = D / 2 + 0.04; pu.scale.setScalar(q); if (fr) g.add(pu);
  const ta = {}; for (const s of [-1, 1]) { const p = at(new THREE.Group(), (s * (W + 0.12)) / 2, H + 0.03, 0); g.add(p); p.add(at(mesh(G.box((W + 0.12) / 2, 0.07, D + 0.14, 0.03), t), (-s * (W + 0.12)) / 4, 0.03, 0)); ta[s] = p; }
  g.userData = { W, H, D, pw, ph, puerta: pu.userData, techo(k) { for (const s of [-1, 1]) ta[s].rotation.z = -s * k * 2.1; } };
  return sombras(g);
}
// Alfiler de mapa: cae con cae(k) (0 arriba, 1 clavado) y rebota con r. Punta en y = 0.
export function alfiler(color = "#ff7a3d", esc = 1) {
  const g = new THREE.Group(), q = new THREE.Group(), m = mat(color, { r: 0.5 }); g.add(q); q.add(at(mesh(G.sph(0.52, 24), m), 0, 1.7, 0), at(mesh(G.sph(0.24, 16), mat("#ffffff", { r: 0.6 })), 0, 2.0, 0.22)); const c = mesh(new THREE.ConeGeometry(0.42, 1.4, 24), m); c.rotation.x = PI; c.position.y = 0.72; q.add(c);
  g.userData = { cae(k, r = 0) { q.visible = k > 0; q.position.y = 6 * (1 - k); q.scale.set(esc * (1 + r * 0.5), esc * (1 - r), esc * (1 + r * 0.5)); } }; g.userData.cae(0); return g;
}
