// Detalles de ambiente para cada escena: para que la cámara más lejos no
// muestre espacios vacíos y cada lugar se sienta vivido.
import * as THREE from "three";
import { prng, mat, C, G, mesh, at, canvasTex, cloud, roundRect } from "./kit.js";

function crate(s = 0.6) {
  const g = new THREE.Group();
  const w = mat("#b27a45", { r: 0.75 }), d = mat("#8a5a30", { r: 0.75 });
  g.add(at(mesh(G.box(s, s, s, 0.03), w), 0, s / 2, 0));
  for (const y of [0.08, s - 0.08]) g.add(at(mesh(G.box(s + 0.02, 0.07, s + 0.02, 0.02), d), 0, y, 0));
  const x1 = at(mesh(G.box(0.06, s * 1.3, 0.04, 0.01), d), 0, s / 2, s / 2 + 0.01); x1.rotation.z = 0.78; g.add(x1);
  return g;
}
function cone() {
  const g = new THREE.Group();
  g.add(at(mesh(new THREE.ConeGeometry(0.16, 0.45, 20), mat("#ff6a1f", { r: 0.5 })), 0, 0.27, 0));
  g.add(at(mesh(G.cyl(0.115, 0.135, 0.07, 20), mat("#ffffff", { r: 0.4 })), 0, 0.24, 0));
  g.add(at(mesh(G.box(0.4, 0.05, 0.4, 0.02), mat("#ff6a1f", { r: 0.5 })), 0, 0.025, 0));
  return g;
}
function bush(r, seed) {
  const g = new THREE.Group(); const rr = prng(seed);
  const m = mat(rr() > 0.5 ? "#6aa84f" : "#7cb85a", { r: 0.85 });
  for (let i = 0; i < 4; i++) { const b = at(mesh(G.sph(r * (0.6 + rr() * 0.4), 14), m), (rr() - 0.5) * r, r * 0.4, (rr() - 0.5) * r); g.add(b); }
  return g;
}

export function decoCantera(scene) {
  const r = prng(301);
  for (const [x, z, s, ry] of [[-2.6, 1.6, 0.7, 0.3], [-2.0, 2.3, 0.55, -0.2], [-2.45, 1.75, 0.5, 0.6]]) { const c = crate(s); at(c, x, 0, z); c.rotation.y = ry; scene.add(c); }
  scene.children.at(-1).position.y = 0.7;
  for (const [x, z] of [[1.9, 2.6], [2.6, 1.4], [3.3, 0.2], [-0.6, 3.4]]) { const c = cone(); at(c, x, 0, z); scene.add(c); }
  // Vagoneta sobre rieles
  const rail = mat("#6b6f7a", { r: 0.4, m: 0.7 }), sleeper = mat("#7a4a2a", { r: 0.8 });
  for (const s of [-1, 1]) { const rl = at(mesh(G.box(0.05, 0.05, 9, 0.01), rail), 3.4 + s * 0.35, 0.05, -3); scene.add(rl); }
  for (let z = -7; z < 1.5; z += 0.55) scene.add(at(mesh(G.box(1.0, 0.05, 0.16, 0.01), sleeper), 3.4, 0.02, z));
  const cart = at(new THREE.Group(), 3.4, 0, -2.6); scene.add(cart);
  cart.add(at(mesh(G.box(0.9, 0.5, 1.2, 0.06), mat("#5b5f6b", { r: 0.4, m: 0.6 })), 0, 0.45, 0));
  for (let i = 0; i < 5; i++) cart.add(at(mesh(new THREE.DodecahedronGeometry(0.16, 0), mat(i % 2 ? "#a88a6a" : "#8d7a6a", { r: 0.8 })), (r() - 0.5) * 0.5, 0.78, (r() - 0.5) * 0.8));
  cart.add(at(mesh(new THREE.IcosahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.9, roughness: 0.25, flatShading: true })), 0.15, 0.85, 0.2));
  for (const x of [-0.35, 0.35]) for (const z of [-0.4, 0.4]) { const w = at(mesh(G.cyl(0.13, 0.13, 0.08, 16), mat("#2a2735", { r: 0.5 })), x, 0.15, z); w.rotation.z = Math.PI / 2; cart.add(w); }
  for (let i = 0; i < 9; i++) { const b = bush(0.35 + r() * 0.3, 310 + i); at(b, -6 + r() * 12, 0, -5 - r() * 3); scene.add(b); }
  // Montañas lejanas y sol
  const mm = [mat("#c98a6a", { r: 1 }), mat("#b77a62", { r: 1 }), mat("#d9a07a", { r: 1 })];
  for (let i = 0; i < 7; i++) { const m = at(mesh(new THREE.ConeGeometry(6 + r() * 5, 8 + r() * 6, 7), mm[i % 3]), -22 + i * 7.5, 2, -24 - r() * 6); m.rotation.y = r() * 3; scene.add(m); }
  const sunD = at(mesh(G.sph(2.2, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.35, 0.95), fog: false }), false), 9, 13, -34); scene.add(sunD);
}

export function decoCuarto(scene) {
  const r = prng(302);
  // Alfombra
  const rug = at(mesh(G.cyl(1.7, 1.7, 0.03, 48), mat("#3b2470", { r: 0.95 })), 0, 0.02, 0.4); scene.add(rug);
  scene.add(at(mesh(new THREE.TorusGeometry(1.5, 0.03, 6, 64), mat("#a855f7", { r: 0.8 })), 0, 0.04, 0.4)).children.at(-1).rotation.x = Math.PI / 2;
  // Repisa con libros en la pared del costado
  const shelf = at(new THREE.Group(), -4.0, 0, -1.6); shelf.rotation.y = Math.PI / 2; scene.add(shelf);
  const wood = mat("#5a3a24", { r: 0.7 });
  for (let i = 0; i < 4; i++) shelf.add(at(mesh(G.box(1.6, 0.06, 0.4, 0.02), wood), 0, 0.5 + i * 0.6, 0));
  for (const x of [-0.8, 0.8]) shelf.add(at(mesh(G.box(0.06, 2.4, 0.4, 0.02), wood), x, 1.4, 0));
  const bookC = ["#7b2dff", "#ff5a1f", "#f5f5f7", "#3b82f6", "#ffc21a", "#2fa36b", "#1b1928"];
  for (let i = 0; i < 4; i++) { let x = -0.7; while (x < 0.65) { const w = 0.06 + r() * 0.06, h = 0.32 + r() * 0.18; shelf.add(at(mesh(G.box(w, h, 0.28, 0.01), mat(bookC[Math.floor(r() * 7)], { r: 0.6 })), x + w / 2, 0.53 + i * 0.6 + h / 2, 0)); x += w + 0.01; } }
  // Planta
  const pl = at(new THREE.Group(), -3.3, 0, 1.6); scene.add(pl);
  pl.add(at(mesh(G.cyl(0.32, 0.25, 0.55, 24), mat("#f3ead8", { r: 0.6 })), 0, 0.28, 0));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const lf = at(mesh(G.sph(0.22, 12), mat(i % 2 ? "#3e9a52" : "#57b45f", { r: 0.7 })), Math.cos(a) * 0.25, 0.85 + (i % 3) * 0.22, Math.sin(a) * 0.25); lf.scale.set(0.6, 1.4, 0.6); lf.rotation.z = Math.cos(a) * 0.5; pl.add(lf); }
  // Cuadro en la pared
  const poster = at(new THREE.Group(), -2.0, 3.6, -3.03); scene.add(poster);
  poster.add(mesh(G.box(1.3, 1.7, 0.06, 0.03), mat("#1b1928", { r: 0.5 })));
  const art = canvasTex(260, 340, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#7b2dff"); gr.addColorStop(1, "#ff5a1f"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(w * 0.62, h * 0.35, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#12111d"; for (let i = 0; i < 5; i++) { g.fillRect(20 + i * 46, h - 60 - ((i * 37) % 70), 38, 200); }
  });
  poster.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), new THREE.MeshStandardMaterial({ map: art, roughness: 0.6 })), 0, 0, 0.035));
  // Luces de guirnalda sobre la ventana
  const bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.5, 0.8) });
  for (let i = 0; i < 18; i++) { const x = -0.6 + i * 0.24; const b = at(mesh(G.sph(0.045, 8), bulbs, false), x, 5.05 - Math.sin((i / 17) * Math.PI) * 0.25, -2.95); scene.add(b); }
}

export function decoDojo(scene) {
  const r = prng(303);
  scene.add(at(mesh(G.box(16, 0.1, 12, 0.02), mat("#8a5a36", { r: 0.6 })), 0, -0.2, -0.5));
  for (let x = -7.5; x < 8; x += 0.5) scene.add(at(mesh(G.box(0.02, 0.11, 12, 0.005), mat("#6b4428", { r: 0.7 }), false), x, -0.19, -0.5));
  const woodM = mat("#5a3420", { r: 0.6 });
  for (const x of [-5.2, 5.2]) { scene.add(at(mesh(G.box(0.35, 6, 0.35, 0.04), woodM), x, 3, -3.4)); scene.add(at(mesh(G.box(0.35, 6, 0.35, 0.04), woodM), x, 3, 2.5)); }
  scene.add(at(mesh(G.box(11, 0.3, 0.4, 0.04), woodM), 0, 5.4, -3.4));
  // Faroles de papel
  const lanM = new THREE.MeshStandardMaterial({ color: "#ffe2b0", emissive: "#ff9a3a", emissiveIntensity: 1.1, roughness: 0.8 });
  for (const [x, z] of [[-3.6, -2.4], [3.6, -2.4], [-4.6, 0.8], [4.6, 0.8]]) {
    const l = at(new THREE.Group(), x, 4.4, z); scene.add(l);
    l.add(at(mesh(G.cyl(0.005, 0.005, 1.2, 4), woodM, false), 0, 0.85, 0));
    const b = mesh(G.sph(0.32, 20), lanM, false); b.scale.y = 1.25; l.add(b);
    for (const y of [-0.4, 0.4]) l.add(at(mesh(G.cyl(0.16, 0.16, 0.06, 16), woodM, false), 0, y, 0));
    const pl = new THREE.PointLight("#ffb060", 1.4, 4.5, 1.8); l.add(pl);
  }
  // Bonsáis en macetas
  for (const [x, z] of [[-3.8, -2.9], [3.8, -2.9]]) {
    const b = at(new THREE.Group(), x, 0, z); scene.add(b);
    b.add(at(mesh(G.box(0.8, 0.35, 0.5, 0.06), mat("#2b2836", { r: 0.5 })), 0, 0.18, 0));
    b.add(at(mesh(G.cyl(0.05, 0.08, 0.55, 8), mat("#6b4428")), 0.05, 0.6, 0)).children.at(-1).rotation.z = 0.3;
    for (let i = 0; i < 3; i++) { const c = at(mesh(G.sph(0.28, 14), mat("#3e8a52", { r: 0.8 })), -0.15 + i * 0.2, 0.9 + (i % 2) * 0.12, 0); c.scale.y = 0.6; b.add(c); }
  }
  void r;
}

export function decoGigantes(scene) {
  const r = prng(304);
  const ocupado = [];
  const roofs = ["#ff5a1f", "#7b2dff", "#3b82f6", "#2fa36b"];
  for (let i = 0; i < 7; i++) {
    const a = -2.4 + i * 0.5, R = 4.2 + r() * 1.2;
    const h = at(new THREE.Group(), Math.cos(a) * R, 0, Math.sin(a) * R * 0.7 - 0.5); scene.add(h);
    if (Math.abs(h.position.x) < 2.8 && h.position.z > -1) { scene.remove(h); continue; }
    ocupado.push([h.position.x, h.position.z, 0.75]);
    h.add(at(mesh(G.box(0.7, 0.6, 0.7, 0.05), mat("#fff3e6", { r: 0.8 })), 0, 0.3, 0));
    const rf = at(mesh(new THREE.ConeGeometry(0.6, 0.45, 4), mat(roofs[i % 4], { r: 0.6 })), 0, 0.82, 0); rf.rotation.y = Math.PI / 4; h.add(rf);
    h.add(at(mesh(G.box(0.18, 0.28, 0.02, 0.01), mat("#6b3fd1")), 0, 0.14, 0.36));
  }
  // Islas lejanas
  for (let i = 0; i < 4; i++) {
    const isl = at(new THREE.Group(), -14 + i * 9 + r() * 3, -1 + r() * 5, -16 - r() * 8); scene.add(isl);
    const s = 1.2 + r() * 1.5;
    isl.add(at(mesh(G.cyl(s, s, 0.3, 24), mat("#86d46e", { r: 0.9 })), 0, 0, 0));
    const u = at(mesh(new THREE.ConeGeometry(s, s * 1.6, 20), mat("#9a6a44", { r: 0.9 })), 0, -s * 0.95, 0); u.rotation.x = Math.PI; isl.add(u);
    for (let k = 0; k < 3; k++) isl.add(at(mesh(G.sph(0.3 + r() * 0.2, 12), mat("#4fb05a", { r: 0.8 })), (r() - 0.5) * s, 0.4, (r() - 0.5) * s));
  }
  // Estanque
  const pond = at(mesh(G.cyl(0.9, 0.9, 0.04, 32), mat("#7fc8ff", { r: 0.15, m: 0.2 })), -3.6, 0.02, 2.4); pond.scale.z = 0.6; scene.add(pond);
  ocupado.push([-3.6, 2.4, 1.0]);
  return ocupado;
}

export function decoDiag(scene) {
  const r = prng(306);
  const coneM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.35, 1.0), transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
  for (const x of [-2.6, 2.6]) { const c = at(mesh(new THREE.ConeGeometry(2.2, 9, 32, 1, true), coneM, false), x, 4.4, -1.5); c.rotation.z = x > 0 ? -0.25 : 0.25; scene.add(c); }
  const bok = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.5, 1.4), transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 26; i++) scene.add(at(mesh(G.sph(0.05 + r() * 0.12, 10), bok, false), (r() - 0.5) * 12, r() * 8, -4 - r() * 6));
  for (let i = 0; i < 3; i++) { const p = at(mesh(G.box(1.2, 0.5 + i * 0.4, 1.2, 0.08), mat("#2a1d5a", { r: 0.4, m: 0.3 })), -4 + i * 4, 0.25 + i * 0.2, -4.5); scene.add(p); }
}

export function decoEscalones(scene) {
  const r = prng(307);
  // Ciudad al fondo, sobre el mismo suelo
  for (let i = 0; i < 22; i++) {
    const h = 3 + r() * 7, w = 1.2 + r() * 1.4;
    const b = at(mesh(G.box(w, h, w, 0.06), mat(["#8a7ac8", "#7d6bbd", "#9a8ad3"][i % 3], { r: 0.7 })), -11 + i * 1.3 + r(), h / 2, -10 - r() * 5);
    scene.add(b);
  }
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.2, 0.75) });
  for (let i = 0; i < 70; i++) scene.add(at(mesh(G.box(0.16, 0.22, 0.02, 0.01), lit, false), -11 + r() * 28, 0.8 + r() * 6, -9.3 - r() * 0.3));
  // Árboles y bancas en la plaza, lejos del camino
  for (let i = 0; i < 6; i++) {
    const x = i < 3 ? -5.5 + i * 1.6 : 7.5 + (i - 3) * 1.4, z = -4.2 - (i % 2) * 1.2;
    const tr = at(new THREE.Group(), x, 0, z); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.1, 0.14, 1.0, 8), mat("#7a4a2a")), 0, 0.5, 0));
    tr.add(at(mesh(G.sph(0.7, 16), mat(i % 2 ? "#4fb05a" : "#6cc35e", { r: 0.8 })), 0, 1.5, 0));
  }
}

export function decoEngranajes(scene) {
  const r = prng(308);
  const pipe = mat("#5a4a9a", { r: 0.35, m: 0.6 });
  for (const y of [5.6, 6.0]) scene.add(at(mesh(G.cyl(0.09, 0.09, 12, 12), pipe), 0, y, -2.0)).children.at(-1).rotation.z = Math.PI / 2;
  for (const x of [-3.4, 3.2]) scene.add(at(mesh(G.cyl(0.09, 0.09, 6, 12), pipe), x, 3, -2.0));
  const shelfM = mat("#3d3270", { r: 0.6 });
  for (const [x, y] of [[-3.0, 1.6], [3.0, 2.4]]) {
    scene.add(at(mesh(G.box(1.6, 0.08, 0.5, 0.02), shelfM), x, y, -1.8));
    for (let i = 0; i < 4; i++) scene.add(at(mesh(G.box(0.22 + r() * 0.15, 0.25 + r() * 0.25, 0.3, 0.03), mat(["#7b2dff", "#ff5a1f", "#f5f5f7", "#ffc21a"][i], { r: 0.5 })), x - 0.55 + i * 0.36, y + 0.2, -1.8));
  }
  for (const x of [-3.4, 3.4]) {
    const pl = at(new THREE.Group(), x, 0, 0.4); scene.add(pl);
    pl.add(at(mesh(G.cyl(0.3, 0.24, 0.5, 20), mat("#f3ead8", { r: 0.6 })), 0, 0.25, 0));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const lf = at(mesh(G.sph(0.2, 12), mat(i % 2 ? "#3e9a52" : "#57b45f", { r: 0.7 })), Math.cos(a) * 0.2, 0.75 + (i % 3) * 0.18, Math.sin(a) * 0.2); lf.scale.set(0.6, 1.4, 0.6); pl.add(lf); }
  }
}

// Taller detrás de las manos (escena «de cero»).
export function decoTaller(scene) {
  const r = prng(309);
  const bench = at(new THREE.Group(), 0, -0.9, -0.3); scene.add(bench);
  bench.add(at(mesh(G.box(6.5, 0.25, 2.6, 0.05), mat("#a8693c", { r: 0.6 })), 0, 0, 0));
  for (const x of [-3, 3]) bench.add(at(mesh(G.box(0.2, 2.2, 0.2, 0.03), mat("#7a4a2a")), x, -1.2, 0.9));
  const board = at(mesh(G.box(8, 4.2, 0.1, 0.03), mat("#d9b88a", { r: 0.9 })), 0, 2.2, -2.2); scene.add(board);
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.03, 6), new THREE.MeshBasicMaterial({ color: "#8a6a44" }), 600);
  let n = 0; const m4 = new THREE.Matrix4();
  for (let y = 0.4; y < 4.0; y += 0.22) for (let x = -3.8; x < 3.8; x += 0.22) { if (n < 600) { m4.makeTranslation(x, y, -2.14); holes.setMatrixAt(n++, m4); } }
  scene.add(holes);
  const toolM = mat("#2a2735", { r: 0.4, m: 0.6 }), toolP = mat(C.purple, { r: 0.4, m: 0.3 }), toolO = mat("#ff5a1f", { r: 0.5 });
  const tools = [[-3.0, 2.6, 0.12, 1.2, toolP], [-2.6, 2.4, 0.5, 0.12, toolM], [-1.9, 2.8, 0.12, 0.9, toolO], [2.0, 2.6, 0.12, 1.1, toolM], [2.5, 2.3, 0.6, 0.14, toolP], [3.1, 2.8, 0.12, 0.8, toolO], [-3.2, 1.2, 0.9, 0.12, toolM], [2.9, 1.3, 0.8, 0.14, toolO]];
  for (const [x, y, w, h, m] of tools) scene.add(at(mesh(G.box(w, h, 0.08, 0.03), m), x, y, -2.08));
  const lampL = new THREE.PointLight("#ffd29a", 2.5, 8, 1.5); lampL.position.set(-2.2, 3.4, 0.4); scene.add(lampL);
  const shade = at(mesh(new THREE.ConeGeometry(0.4, 0.4, 24, 1, true), mat("#2a2735", { r: 0.4, side: THREE.DoubleSide })), -2.2, 3.7, 0.4); scene.add(shade);
  scene.add(at(mesh(G.sph(0.1, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.2) }), false), -2.2, 3.5, 0.4));
  void r; void roundRect;
}
