// Escenas 7 a 10 de «VanVenture MIA 3D» (borrador visual, 40 s).
// 7 · precio (21 a 28 s): la van quieta en una plaza de Miami; los diez
//     amigos en ronda delante de ella. Una moneda de oro de juguete (1.5 de
//     diámetro) gira, se parte en 10 tajadas iguales y cada tajada vuela a las
//     manos de un amigo. A las 24.8 se hace de noche (cielo morado, faros,
//     luces de la van, neón) y la partición se repite.
// 8 · abordo (28 a 33 s): 28 a 30.5 dentro de la van andando: la nevera de
//     juguete (0.6 de alto) se abre, adentro agua y latas sin marcas, al lado
//     (ronda 5: grande, sin canasta); un amigo saca una lata. 30.5 a 33 de noche: la van
//     estacionada frente a un local con neón; el chofer mira la hora y saluda;
//     el grupo entra.
// 9 · nadie (33 a 35 s): desde un asiento de la van: Miami pasa por la
//     ventana (playa, palmeras, mar, un estacionamiento lleno con «FULL»,
//     edificios art déco); un amigo con lentes de sol, otro saca una foto.
// 10 · salida (35 a 40 s): un calendario de mesa (1.1 de ancho) en una
//     terraza al atardecer: el día del viaje se enciende, una flecha marca dos
//     días antes (48 h) y cae un sello ✓; la van pasa junto a la cámara rumbo
//     al atardecer (desde 37.4 la tapa la tarjeta final).
// update(t) recibe los segundos del video y es determinista.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, canvasTex, stage, walk, blinkAt, cloud, roundRect, text3d, tuboLuz, dotTex } from "./kit.js";
import { edificioDeco, alcanzar, cerrarSobre } from "./drf-kit.js";
import { MIA, sprinter, sentar, sedan, amigo, chofer, palmeraAlta } from "./vvm-kit.js";

const PI = Math.PI;
const V3 = THREE.Vector3;
const ARRIBA = new V3(0, 1, 0);

// ---------------------------------------------------------------- utilería común
const cielo = (scene) => scene.children.find((o) => o.material && o.material.uniforms && o.material.uniforms.top);
function pintarCielo(sk, top, bottom) { sk.material.uniforms.top.value.copy(top); sk.material.uniforms.bottom.value.copy(bottom); }
const mezclaColor = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);

// Vidrios de una van propia, claros (se ve afuera y adentro). El material de
// vvm-kit está en la caché compartida: se reemplaza solo en esta van.
function vidriosClaros(v, color = "#bcd8e6", op = 0.25) {
  const vid = mat("#25323b", { r: 0.2, m: 0.25 });
  const nuevo = new THREE.MeshStandardMaterial({ color, roughness: 0.1, metalness: 0.1, transparent: true, opacity: op, depthWrite: false });
  v.traverse((o) => { if (o.isMesh && o.material === vid) { o.material = nuevo; o.castShadow = false; } });
  return nuevo;
}
// Asiento i de la van (grupo) para esconderlo cuando tapa la cámara.
function asientoGrupo(v, i) {
  const a = v.userData.asientos[i];
  return v.children.find((c) => c.isGroup && Math.abs(c.position.x - a.x) < 1e-3 && Math.abs(c.position.z - a.z) < 1e-3 && c.children.length >= 4);
}

// Pose: campos que faltan valen lo mismo que en toy().
const DEF = (k) => (k === "shLz" || k === "shRz" ? 0.12 : k === "elL" || k === "elR" ? -0.15 : 0);
function mezclar(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF(n), b[n] ?? DEF(n), k);
  return o;
}
// Vida: parpadeo, respiración (pecho) y la mirada que se pasea.
function vivo(t, s, p = {}) {
  return { ...p, blink: blinkAt(t, s), bend: (p.bend ?? 0) + 0.025 * Math.sin(t * 2.3 + s), look: (p.look ?? 0) + 0.14 * Math.sin(t * 0.95 + s * 1.7), nod: (p.nod ?? 0) + 0.04 * Math.sin(t * 1.7 + s) };
}

// Tubo de neón: encender(k) de apagado (color plano) a brillante (bloom).
function neon(pts, color, r = 0.06, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), closed, "catmullrom", 0.1);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(40, pts.length * 14), r, 8, closed), m);
  const base = new THREE.Color(color);
  tube.encender = (k) => m.color.copy(base).multiplyScalar(0.6 + 2.8 * k);
  tube.encender(0);
  return tube;
}
// Farol de calle (5.5 de alto) con globo que se enciende.
function farol(h = 5.5) {
  const g = new THREE.Group(), negro = mat("#2b2c32", { r: 0.5, m: 0.3 });
  g.add(at(mesh(G.cyl(0.18, 0.22, 0.3, 16), negro), 0, 0.15, 0));
  g.add(at(mesh(G.cyl(0.07, 0.09, h, 12), negro), 0, h / 2, 0));
  const lm = new THREE.MeshStandardMaterial({ color: "#fff1d6", emissive: "#ffc46a", emissiveIntensity: 0.2, roughness: 0.5 });
  g.add(at(mesh(G.sph(0.32, 20), lm, false), 0, h + 0.3, 0));
  g.add(at(mesh(G.cyl(0.05, 0.16, 0.14, 12), negro), 0, h + 0.66, 0));
  g.userData.encender = (k) => { lm.emissiveIntensity = 0.2 + 2.6 * k; };
  return g;
}
// Flamenco de jardín (1.0 de alto), pico hacia +z.
function flamenco(color = "#f47ea8") {
  const g = new THREE.Group(), s = 1.1;
  const rosa = mat(color, { r: 0.7 }), rosa2 = mat("#e8638f", { r: 0.7 }), osc = mat("#2b2c32", { r: 0.6 });
  for (const x of [-1, 1]) g.add(at(mesh(G.cyl(0.012 * s, 0.012 * s, 0.5 * s, 8), rosa2), x * 0.035 * s, 0.25 * s, 0));
  const cuerpo = at(mesh(G.sph(1, 24), rosa), 0, 0.58 * s, -0.02 * s); cuerpo.scale.set(0.13 * s, 0.1 * s, 0.2 * s); cuerpo.rotation.x = 0.25; g.add(cuerpo);
  for (const x of [-1, 1]) { const ala = at(mesh(G.sph(1, 16), rosa2), x * 0.1 * s, 0.6 * s, -0.04 * s); ala.scale.set(0.035 * s, 0.07 * s, 0.15 * s); g.add(ala); }
  const cu = new THREE.CatmullRomCurve3([[0, 0.62, 0.14], [0, 0.72, 0.17], [0, 0.8, 0.09], [0, 0.88, 0.06], [0, 0.93, 0.11]].map((p) => new V3(p[0], p[1] * s, p[2] * s)));
  g.add(mesh(new THREE.TubeGeometry(cu, 20, 0.022 * s, 8, false), rosa));
  g.add(at(mesh(G.sph(0.048 * s, 16), rosa), 0, 0.94 * s, 0.12 * s));
  const pico = at(mesh(new THREE.ConeGeometry(0.022 * s, 0.08 * s, 10), osc), 0, 0.92 * s, 0.19 * s); pico.rotation.x = 2.2; g.add(pico);
  return g;
}
// Maceta grande con flores (para llenar la plaza).
function maceta(semilla = 5, w = 1.2) {
  const g = new THREE.Group(), r = prng(semilla);
  g.add(at(mesh(G.box(w, 0.7, w, 0.08), mat("#f6efe4", { r: 0.8 })), 0, 0.35, 0));
  g.add(at(mesh(G.box(w + 0.06, 0.1, w + 0.06, 0.04), mat(MIA.coral, { r: 0.7 })), 0, 0.68, 0));
  const hoja = [mat("#4e9a46", { r: 0.85 }), mat("#66b552", { r: 0.85 })];
  for (let i = 0; i < 6; i++) g.add(at(mesh(G.sph(0.28 + r() * 0.12, 14), hoja[i % 2]), (r() - 0.5) * w * 0.6, 0.85 + r() * 0.2, (r() - 0.5) * w * 0.6));
  const flor = ["#ff6fa8", "#ffd23f", "#ffffff", "#ff8a5c"];
  for (let i = 0; i < 14; i++) g.add(at(mesh(G.sph(0.07, 8), mat(flor[i % 4], { r: 0.6 }), false), (r() - 0.5) * w * 0.8, 1.0 + r() * 0.3, (r() - 0.5) * w * 0.8));
  return g;
}
// Edificio art déco a escala real (el de drf-kit mide 2.6: × 5 = 13).
function edificio(color, x, z, ry, o = {}) {
  const e = edificioDeco({ color, pisos: o.pisos ?? 3, ancho: o.ancho ?? 2.6, alto: o.alto ?? 2.6, fondo: o.fondo ?? 1.6, acento: o.acento, luz: o.luz });
  e.scale.setScalar(o.s ?? 5); e.position.set(x, o.y ?? 0, z); e.rotation.y = ry;
  return e;
}
// Mural de Wynwood: formas abstractas, sin letras.
function muralTex(semilla = 3) {
  const r = prng(semilla);
  return canvasTex(512, 256, (c, w, h) => {
    const cols = [MIA.coral, MIA.amarillo, MIA.menta, MIA.magenta, MIA.cian, "#7b4dff", "#ffffff"];
    c.fillStyle = cols[Math.floor(r() * 5)]; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      const x = r() * w, y = r() * h, s = 30 + r() * 90;
      if (i % 3 === 0) { c.beginPath(); c.arc(x, y, s * 0.6, 0, PI * 2); c.fill(); }
      else if (i % 3 === 1) { c.save(); c.translate(x, y); c.rotate(r() * 3); c.fillRect(-s, -s * 0.2, s * 2, s * 0.4); c.restore(); }
      else { c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo(x + k * 30, y + Math.sin(k) * 40); c.lineWidth = 18; c.strokeStyle = c.fillStyle; c.stroke(); }
    }
  });
}
// Piso de baldosas grandes (tablero de dos colores).
function baldosas(c1, c2, rep) {
  return canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4); }
    g.strokeStyle = "rgba(0,0,0,0.06)"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo((i * w) / 4, 0); g.lineTo((i * w) / 4, h); g.moveTo(0, (i * h) / 4); g.lineTo(w, (i * h) / 4); g.stroke(); }
  }, { repeat: rep });
}
function losa(w, d, material, y = 0) { const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), material); p.position.y = y - 0.1; p.receiveShadow = true; return p; }
function asfalto(w, d, rayas = true) {
  const tex = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = "#43454e"; g.fillRect(0, 0, W, H);
    const r = prng(9); for (let i = 0; i < 400; i++) { g.fillStyle = r() > 0.5 ? "#4b4d57" : "#3c3e46"; g.fillRect(r() * W, r() * H, 3, 3); }
    if (rayas) { g.fillStyle = "#f2c14e"; g.fillRect(W / 2 - 4, 0, 8, H * 0.55); }
  }, { repeat: [w / 6, d / 6] });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
}
// Chispas: puntos que salen de un centro y se apagan.
function chispas(n, color, size = 0.12, semilla = 4) {
  const r = prng(semilla), geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex() });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false;
  const d = Array.from({ length: n }, () => new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(0.5 + r()));
  pts.en = (k, c, s = 1) => {
    pts.visible = k > 0 && k < 1;
    const e = E.out(clamp(k));
    for (let i = 0; i < n; i++) { pos[i * 3] = c.x + d[i].x * e * s; pos[i * 3 + 1] = c.y + d[i].y * e * s - 0.4 * k * k; pos[i * 3 + 2] = c.z + d[i].z * e * s; }
    geo.attributes.position.needsUpdate = true; m.opacity = 1 - clamp(k);
  };
  pts.en(0, new V3());
  return pts;
}
// Palmeras que se mecen con el viento.
function mecer(ps, t) { ps.forEach((p, i) => { p.rotation.z = 0.025 * Math.sin(t * 1.3 + i * 1.7); p.rotation.x = 0.015 * Math.sin(t * 1.1 + i); }); }

// ---------------------------------------------------------------- moneda y fichas
// Ronda 3 (auditor): las tajadas parecían quesitos y conos. Ahora la moneda
// (0.84 de diámetro, menos que una cabeza de 0.92) se convierte en 10 fichas
// planas (0.34) que salen en ronda y vuelan a las manos. La cara en el plano
// xy (normal +z). userData.c: dirección en la ronda; userData.a = 0 (disco).
function caraTex(borde, signo = "$") {
  return canvasTex(256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w * 0.42, h * 0.38, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#ffe9a0"); g.addColorStop(0.7, "#f7c234"); g.addColorStop(1, "#e2a100");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = borde; c.lineWidth = 14; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, PI * 2); c.stroke();
    c.fillStyle = "#b97800"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 150px Poppins";
    c.fillText(signo, w / 2 + 3, h / 2 + 9);
    c.fillStyle = "#fff4cc"; c.fillText(signo, w / 2, h / 2 + 4);
  });
}
function cantoTex(c1, c2, n = 16) {
  return canvasTex(256, 16, (c, w, h) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? c2 : c1; c.fillRect((i * w) / n, 0, w / n + 1, h); } });
}
function disco(R, d, cara, canto) {
  cara.center.set(0.5, 0.5); cara.rotation = -PI / 2; // el «$» derecho con la cara hacia +z
  const caraM = new THREE.MeshStandardMaterial({ map: cara, roughness: 0.3, metalness: 0.55 });
  const cantoM = new THREE.MeshStandardMaterial({ map: canto, roughness: 0.35, metalness: 0.5 });
  const m = mesh(G.cyl(R, R, d, 40), [cantoM, caraM, caraM]);
  m.rotation.x = PI / 2; // la cara mira a +z
  const g = new THREE.Group(); g.add(m);
  return g;
}
function monedaPartida(noche = false) {
  const borde = noche ? MIA.magenta : "#c98a00";
  const cara = caraTex(borde), canto = cantoTex("#f2b705", noche ? MIA.magenta : "#fff1c2");
  // Ronda 4: un solo tamaño en todo el tramo (como una mano): el «$890» es una
  // pila de 10 fichas de 0.34 que después se reparten.
  const grande = new THREE.Group();
  for (let i = 0; i < 10; i++) { const d = disco(0.17, 0.05, cara, canto); d.position.z = (i - 4.5) * 0.052; grande.add(d); }
  const piezas = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * PI) / 10;
    const p = disco(0.17, 0.05, cara, canto);
    p.userData = { c: new V3(Math.cos(a), Math.sin(a), 0), a: 0 };
    piezas.push(p);
  }
  return { grande, piezas };
}

// ================================================================ 7 · precio
export const precio = async () => {
  const st = stage({ top: "#43b9ff", bottom: "#ffe3c2", keyPos: [9, 16, 12], shadowSize: 13, hemi: 0.8, rim: 1.0 });
  const { scene, camera } = st;
  st.key.shadow.camera.far = 60;
  const sk = cielo(scene);
  const DIA = [new THREE.Color("#43b9ff"), new THREE.Color("#ffe3c2")], NOCHE = [new THREE.Color("#0b0520"), new THREE.Color("#4a1a63")];

  // Piso: calle (la van) y plaza de baldosas.
  scene.add(at(losa(140, 14, asfalto(140, 14)), 0, 0, -9.2));
  scene.add(at(mesh(G.box(140, 0.18, 0.3, 0.04), mat("#d4cdc0", { r: 0.85 })), 0, 0.06, -2.15));
  const plaza = losa(60, 30, new THREE.MeshStandardMaterial({ map: baldosas("#fbe7cf", "#ffc9b5", [14, 7]), roughness: 0.9 }), 0.12);
  plaza.position.z = 13; scene.add(plaza);
  // Acera de enfrente y edificios art déco con palmeras.
  scene.add(at(losa(140, 8, mat("#efe0c8", { r: 0.9 }), 0.12), 0, 0, -20));
  // Ronda 2: edificios más angostos y de alturas distintas, con huecos para
  // que se vea el cielo (de noche, morado con luna y estrellas).
  const edifs = [["rosa", -26, 3, 2.9], ["menta", -14.2, 3, 2.9], ["crema", -1.6, 2, 1.9], ["celeste", 12.2, 3, 2.6], ["rosa", 25, 3, 2.9]];
  const edGr = [];
  edifs.forEach(([c, x, pisos, alto]) => { const e = edificio(c, x, -25, 0, { pisos, alto, ancho: 1.9 }); scene.add(e); edGr.push(e); });
  // Ventanas: de noche se encienden (cálidas, rosadas o celestes; algunas no).
  const vidrioEd = mat("#7fb6c8", { r: 0.3, m: 0.1 });
  const vents = ["#ffcf7a", "#ffcf7a", "#ff8fd0", "#8fe9ff"].map((e) => new THREE.MeshStandardMaterial({ color: "#7fb6c8", emissive: e, emissiveIntensity: 0, roughness: 0.3, metalness: 0.1 }));
  { const rv = prng(77); edGr.forEach((e) => e.traverse((o) => { if (o.isMesh && o.material === vidrioEd) { const u = rv(); if (u > 0.18) o.material = vents[Math.floor(u * 40) % 4]; } })); }
  // Al fondo, torres de Brickell (siluetas con ventanitas) entre los huecos.
  const torreTex = canvasTex(128, 512, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); const r = prng(5); for (let y = 10; y < h - 6; y += 16) for (let x = 8; x < w - 8; x += 14) if (r() > 0.35) { c.fillStyle = r() > 0.8 ? "#ff9ad5" : "#ffe0a0"; c.fillRect(x, y, 8, 9); } });
  const torres = [];
  for (const [x, h, w, col] of [[-8.0, 34, 6, "#9cc6dc"], [10.5, 40, 5, "#a9c0e8"], [-31, 30, 7, "#b5d3e0"], [19, 30, 6, "#9cc6dc"]]) {
    const m = new THREE.MeshStandardMaterial({ color: col, emissive: "#ffffff", emissiveMap: torreTex, emissiveIntensity: 0, roughness: 0.6 });
    const tw = mesh(G.box(w, h, 5, 0.2), m, false); tw.position.set(x, h / 2, -62); scene.add(tw);
    const antena = at(mesh(G.cyl(0.12, 0.12, 4, 6), mat("#d9dde2"), false), x, h + 2, -62); scene.add(antena);
    const roja = at(mesh(G.sph(0.35, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3355").multiplyScalar(2) }), false), x, h + 4.1, -62); scene.add(roja);
    torres.push({ m, roja, col: new THREE.Color(col) });
  }
  // Estrellas (de noche, titilan).
  const estrellas = (() => {
    const r = prng(23), n = 140, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 80; pos[i * 3 + 1] = 11 + r() * 30; pos[i * 3 + 2] = -58 - r() * 4; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: new THREE.Color("#fff6e0").multiplyScalar(2), size: 0.55, transparent: true, opacity: 0, depthWrite: false, map: dotTex(), fog: false });
    const pts = new THREE.Points(geo, pm); scene.add(pts); return pm;
  })();
  // Mural en la pared baja del hueco izquierdo.
  const mural = at(mesh(G.box(3.4, 6.5, 0.3, 0.05), mat("#ffffff", { map: muralTex(7), r: 0.8, unique: true })), -7.8, 3.37, -22.4); scene.add(mural);
  const palmas = [];
  for (const [x, z, h, s] of [[-12, -17.5, 11, 3], [-4.9, -18.6, 9.5, 5], [6.5, -17.5, 10.5, 7], [-7.2, -1.2, 10, 11], [7.4, -1.0, 11, 13], [-9.5, 6, 9, 17], [10, 5.5, 9.5, 19]]) {
    const p = palmeraAlta(h, s); p.position.set(x, 0.12, z); scene.add(p); palmas.push(p);
  }
  for (const [x, z, s] of [[-5.8, 4.8, 21], [5.8, 4.6, 23]]) { const m = maceta(s); m.position.set(x, 0.12, z); scene.add(m); }
  const flams = [];
  for (const [x, z, ry] of [[-4.6, 4.3, 0.8], [4.7, 4.0, -0.6], [-5.0, 5.4, 0.3]]) { const f = flamenco(); f.position.set(x, 0.12, z); f.rotation.y = ry; scene.add(f); flams.push(f); }
  const faroles = [];
  for (const x of [-5.6, 5.6]) { const f = farol(5.6); f.position.set(x, 0.12, -1.7); scene.add(f); faroles.push(f); }
  for (const x of [-17, -3.4, 9.6, 21]) { const f = farol(5.6); f.position.set(x, 0.12, -17.4); scene.add(f); faroles.push(f); }
  // Halo de luz de cada farol en el piso (de noche).
  const halos = faroles.map((f) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: dotTex(), color: new THREE.Color("#ffb86a").multiplyScalar(1.2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); h.rotation.x = -PI / 2; h.position.set(f.position.x, 0.15, f.position.z); scene.add(h); return h; });
  const nubes = [];
  for (const [x, y, z, s] of [[-14, 19, -40, 3], [10, 22, -45, 3.6], [24, 17, -38, 2.6]]) { const c = cloud(x + 50, s); c.position.set(x, y, z); scene.add(c); nubes.push(c); }
  // Neón: cornisas y formas en los balcones (olas, sol, palmera, flamenco).
  const neones = [];
  const zN = -20.85;
  edifs.forEach(([, x, pisos, alto], i) => {
    const col = [MIA.magenta, MIA.cian, MIA.amarillo, MIA.magenta, MIA.cian][i], top = alto * 5;
    for (const y of [5.4, top - 0.4]) { const n = neon([[x - 4.6, y, zN], [x + 4.6, y, zN]], col, 0.12); scene.add(n); neones.push(n); }
  });
  const forma = (pts, col, r = 0.09) => { const n = neon(pts, col, r); scene.add(n); neones.push(n); return n; };
  // Olas en el edificio bajo (balcón del segundo piso).
  for (const dy of [0, 0.6]) forma(Array.from({ length: 13 }, (_, i) => [-1.6 - 3 + i * 0.5, 7.0 + dy + 0.22 * Math.sin(i * 1.3), zN]), MIA.cian);
  // Sol (medio círculo con rayos) en el celeste.
  forma(Array.from({ length: 17 }, (_, i) => [12.2 + 3.0 + 1.1 * Math.cos((i / 16) * PI), 9.0 + 1.1 * Math.sin((i / 16) * PI), zN]), MIA.amarillo);
  for (let i = 0; i < 5; i++) { const a = 0.3 + i * 0.64; forma([[15.2 + 1.4 * Math.cos(a), 9.0 + 1.4 * Math.sin(a), zN], [15.2 + 2.0 * Math.cos(a), 9.0 + 2.0 * Math.sin(a), zN]], MIA.amarillo, 0.07); }
  // Palmera en el menta.
  { const px = -14.2 - 3.0, py = 6.6; forma([[px, py, zN], [px + 0.2, py + 1.4, zN], [px + 0.1, py + 2.8, zN]], "#5dff8a"); for (const [dx, dy] of [[-1.2, -0.5], [-0.8, 0.3], [0.9, 0.3], [1.3, -0.5]]) forma([[px + 0.1, py + 2.8, zN], [px + 0.1 + dx * 0.6, py + 3.1 + dy * 0.3, zN], [px + 0.1 + dx, py + 2.8 + dy, zN]], "#5dff8a", 0.07); }
  // Flamenco en el menta, al otro lado de la torre.
  { const fx = -14.2 + 3.0, fy = 6.4; forma([[fx, fy, zN], [fx, fy + 1.0, zN]], MIA.magenta, 0.06); forma(Array.from({ length: 12 }, (_, i) => [fx + 0.9 * Math.cos((i / 11) * PI * 2), fy + 1.5 + 0.5 * Math.sin((i / 11) * PI * 2), zN]), MIA.magenta, 0.07); forma([[fx + 0.8, fy + 1.6, zN], [fx + 1.0, fy + 2.4, zN], [fx + 1.3, fy + 2.9, zN], [fx + 1.6, fy + 2.7, zN]], MIA.magenta, 0.07); }
  // Luna (de noche).
  const luna = at(mesh(G.sph(1.3, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff4d8").multiplyScalar(1.6), transparent: true, opacity: 0, fog: false }), false), 4.2, 15.2, -50); scene.add(luna);

  // La van, quieta, con la puerta del lado de la plaza.
  // Ronda 3: con los vidrios del kit (oscuros): con vidrios claros se veía como jaula.
  const van = sprinter(); van.rotation.y = PI / 2; van.position.set(0, 0, -4.4); scene.add(van);
  const bajo = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), new THREE.MeshBasicMaterial({ map: dotTex(), color: new THREE.Color(MIA.magenta).multiplyScalar(1.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  bajo.rotation.x = -PI / 2; bajo.position.set(0, 0.03, -4.4); scene.add(bajo);
  const luzVan = new THREE.PointLight(MIA.magenta, 0, 9, 1.4); luzVan.position.set(0, 1.0, -1.8); scene.add(luzVan);
  const luzFaro = new THREE.PointLight("#ffe6b0", 0, 10, 1.4); luzFaro.position.set(6.2, 1.4, -4.4); scene.add(luzFaro);
  const luzPlaza = new THREE.PointLight("#ffb36b", 0, 16, 1.2); luzPlaza.position.set(0, 6, 3); scene.add(luzPlaza);
  // Ronda 6: de noche, luz cálida de frente sobre el grupo (desde el lado de la
  // cámara) y una lila sobre la van; el cielo y el fondo siguen de noche.
  const luzGrupo = new THREE.PointLight("#ffe2c4", 0, 15, 1.1); luzGrupo.position.set(-3.2, 6.5, 6.5); scene.add(luzGrupo);
  const luzVanN = new THREE.PointLight("#d9c4ff", 0, 10, 1.2); luzVanN.position.set(-2.5, 4.2, -1.6); scene.add(luzVanN);

  // Los diez amigos en ronda, mirando al centro. Cada uno reacciona distinto
  // al recibir su tajada (ronda 2): aplaude antes, salta con la tajada en alto,
  // la muerde como moneda de chocolate, la levanta como trofeo o baila.
  const C = new V3(0, 0.12, 1.0), RR = 2.7, COIN = new V3(0, 3.32, 1.0);
  // Ronda 5 (auditor v4): la moneda de noche más baja (sobre las cabezas) para
  // que ni la moneda ni las fichas crucen los titulares (y ≈ 237-600).
  // Ronda 6 (auditor v5): la de día 0.3 más alta (el aro pasaba por la cabeza
  // del de lentes); la de noche, más arriba (la cámara está más alta: sobre el grupo,
  // lejos de las caras).
  const CEN = [new V3(0, 3.62, 1.0), new V3(0, 3.3, 1.0)];
  // Altura del centro de la ficha sobre las palmas (plana) y sobre la mano (de pie).
  const FICHA_Y = 0.05, FICHA_T = 0.24;
  const REPOSO = { nod: -0.32, shLz: 0.16, shRz: 0.16, elL: -0.3, elR: -0.3 };
  const REACC = ["trofeo", "aplaude", "salta", "baila", "trofeo", "aplaude-salta", "baila", "salta", "aplaude-trofeo", "baila"];
  const amigos = [];
  const tr = (pos, q) => new THREE.Matrix4().compose(pos, q, new V3(1, 1, 1));
  const anclaDe = (m, T) => { m.updateMatrixWorld(true); return new THREE.Matrix4().copy(m.userData.arms[1].hand.matrixWorld).invert().multiply(T); };
  const partir = (M) => { const p = new V3(), q = new THREE.Quaternion(); M.decompose(p, q, new V3()); return { p, q }; };
  // Cuaternión de una tajada: su radio (centro → arco) a u, su cara a n.
  function qTajada(a, u, n) {
    const ul = new V3(Math.cos(a), Math.sin(a), 0), nl = new V3(0, 0, 1);
    const mL = new THREE.Matrix4().makeBasis(ul, nl.clone().cross(ul), nl);
    const mW = new THREE.Matrix4().makeBasis(u, n.clone().cross(u), n);
    return new THREE.Quaternion().setFromRotationMatrix(mW.multiply(mL.invert()));
  }
  const errores = [];
  for (let j = 0; j < 10; j++) {
    const phi = (j * 2 * PI) / 10, aj = (j * 2 * PI) / 10;
    const m = amigo(j);
    m.position.set(C.x + RR * Math.cos(phi), C.y, C.z - RR * Math.sin(phi));
    m.rotation.y = Math.atan2(-Math.cos(phi), Math.sin(phi));
    scene.add(m);
    m.updateMatrixWorld(true);
    const L = (x, y, z) => m.localToWorld(new V3(x, y, z));
    const lat = new V3(1, 0, 0).applyQuaternion(m.quaternion), fwd = new V3(0, 0, 1).applyQuaternion(m.quaternion);
    const reach = (pose, objs) => { const q = { ...pose }; for (const [s, o, n] of objs) errores.push(alcanzar(m, s, o, n, q)); m.pose(q); m.updateMatrixWorld(true); return q; };
    // Recibir: las dos palmas arriba, juntas, delante del pecho.
    const pR = reach({ ...REPOSO, nod: 0.15, shLz: 0.05, shRz: 0.05 }, [[-1, L(-0.19, 1.04, 0.56), ARRIBA], [1, L(0.19, 1.04, 0.56), ARRIBA]]);
    const hL = m.userData.arms[-1].hand.getWorldPosition(new V3()), hR = m.userData.arms[1].hand.getWorldPosition(new V3());
    const aR = anclaDe(m, tr(hL.clone().add(hR).multiplyScalar(0.5).add(new V3(0, FICHA_Y, 0)), qTajada(aj, lat, ARRIBA)));
    // Trofeo: la mano derecha arriba al costado, la tajada de pie sobre la palma.
    const hT = L(0.74, 1.86, 0.16);
    const qV = qTajada(aj, ARRIBA.clone().negate(), fwd);
    const pT0 = reach({ ...REPOSO, nod: 0.0, look: 0.2, shLz: 0.25, elL: -0.45 }, [[1, L(0.66, 1.28, 0.42), ARRIBA]]);
    const aT0 = anclaDe(m, tr(m.userData.arms[1].hand.getWorldPosition(new V3()).add(new V3(0, FICHA_T, 0)), qV));
    const pT = reach({ ...REPOSO, nod: -0.1, look: 0.35, shLz: 0.3, elL: -0.5 }, [[1, hT, ARRIBA]]);
    const aT = anclaDe(m, tr(m.userData.arms[1].hand.getWorldPosition(new V3()).add(new V3(0, FICHA_T, 0)), qV));
    // Muerde: la tajada de pie, la punta en la boca, las dos manos a los lados.
    m.pose({ ...REPOSO, nod: 0.05 }); m.updateMatrixWorld(true);
    const boca = m.userData.mouth.getWorldPosition(new V3());
    const cM = boca.clone().add(fwd.clone().multiplyScalar(0.07)).add(new V3(0, 0.02 - 0.49, 0));
    const mkM = (bajo) => {
      const c = cM.clone().add(new V3(0, -bajo, 0)).add(fwd.clone().multiplyScalar(bajo * 0.6));
      const pM = reach({ ...REPOSO, nod: 0.05 + bajo * 0.8 }, [[-1, c.clone().add(lat.clone().multiplyScalar(-0.245)).add(new V3(0, 0.02, 0)), lat], [1, c.clone().add(lat.clone().multiplyScalar(0.245)).add(new V3(0, 0.02, 0)), lat.clone().negate()]]);
      return { p: pM, a: anclaDe(m, tr(c, qTajada(aj, ARRIBA.clone().negate(), fwd))) };
    };
    const M1 = mkM(0), M0 = mkM(0.09);
    // Aplauso: palmas juntas y separadas.
    const pAc = reach({ ...REPOSO, nod: -0.2 }, [[-1, L(-0.088, 1.18, 0.5), lat], [1, L(0.088, 1.18, 0.5), lat.clone().negate()]]);
    const pAo = reach({ ...REPOSO, nod: -0.2 }, [[-1, L(-0.3, 1.24, 0.44), lat], [1, L(0.3, 1.24, 0.44), lat.clone().negate()]]);
    m.userData.dedos[-1](0.15); m.userData.dedos[1](0.15);
    m.pose(REPOSO);
    amigos.push({ m, pR, pT0, aT0: partir(aT0), pT, M0, M1, pAc, pAo, aR: partir(aR), aT: partir(aT), aM: partir(M1.a), aM0: partir(M0.a), tipo: REACC[j], phi });
  }
  if (errores.some((e) => e > 0.06)) console.log("precio: alcanzar lejos", errores.map((e) => e.toFixed(3)).join(" "));

  // Dos monedas (día y noche): 10 tajadas cada una.
  // Ronda 6 (auditor v5): de noche también doradas, como de día.
  const MON = [monedaPartida(false), monedaPartida(false)];
  const monedas = MON.map((M) => M.piezas);
  for (const M of MON) { scene.add(M.grande); M.grande.visible = false; for (const p of M.piezas) { scene.add(p); p.visible = false; } }
  const aro = mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(MIA.cian).multiplyScalar(2.6) }), false); scene.add(aro);
  const ch1 = chispas(40, MIA.amarillo, 0.18, 3), ch2 = chispas(40, MIA.amarillo, 0.18, 5), ch3 = chispas(60, "#ffe9a8", 0.14, 8);
  scene.add(ch1, ch2, ch3);
  // Tiempos de cada partición: aparece, gira, tiembla, se abre en 10 fichas y
  // vuelan. Ronda 3: la noche empieza en 25.4 (la voz dice «$89 each» hasta
  // 25.42) y todo queda contado antes de 27.0 (después ya no se ve).
  const T = [
    { ap: 21.2, gira: 22.3, raja: 22.3, abre: 22.75, vuela: 22.95, paso: 0.06, dur: 0.5, fin: 25.1 },
    { ap: 25.4, gira: 25.75, raja: 25.75, abre: 25.9, vuela: 25.98, paso: 0.035, dur: 0.38, fin: 99 },
  ];
  // Ronda 5 (auditor v4: «el precio de noche ocurre a pleno día»). El plano de
  // noche (25.44-27.4) mira más bajo y más arriba: los edificios se hunden un
  // piso (la planta baja queda tapada por la van) para que se vea el cielo
  // oscuro con luna y estrellas sobre las cornisas de neón; el entorno (la luz
  // de estudio que lo aclaraba todo) se apaga casi entero.
  const HUNDE = 5.4;
  const hundibles = [...edGr, ...neones, mural];
  // Ronda 6 (auditor v5: «sin sonido no se entiende: oscuro, dos nucas tapan
  // el 40 % de abajo, la van casi no se reconoce»): la cámara más alta y más
  // atrás, mirando un poco hacia abajo: el grupo entero en ronda, la van
  // detrás con sus luces y arriba el cielo de noche.
  function camNoche(kk) {
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.position.set(lerp(-5.6, -5.2, kk), 5.4, lerp(9.0, 8.6, kk));
    camera.lookAt(0, 2.25, -0.9);
    camera.updateMatrixWorld(true);
  }
  // Luna y estrellas puestas donde las ve el plano de noche (arriba, en el cielo).
  camNoche(0.5);
  const enCielo = (nx, ny, d) => { const v = new V3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize(); return camera.position.clone().add(v.multiplyScalar(d)); };
  luna.position.copy(enCielo(0.58, 0.86, 70)); luna.scale.setScalar(1.5);
  const estrellas2 = (() => {
    const r = prng(41), n = 110, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const p = enCielo(r() * 2 - 1, 0.55 + r() * 0.45, 75 + r() * 8); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: new THREE.Color("#fff6e0").multiplyScalar(2), size: 0.5, transparent: true, opacity: 0, depthWrite: false, map: dotTex(), fog: false });
    const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; scene.add(pts); return pm;
  })();
  let env0 = null;
  const qTilt = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -0.42);
  const qSpin = new THREE.Quaternion(), qC = new THREE.Quaternion(), tmp = new V3();
  const anclaP = new V3(), anclaQ = new THREE.Quaternion(), mA = new THREE.Matrix4();
  // Pose y ancla (tajada en la mano derecha) del amigo A en el segundo t.
  function poseAmigo(A, j, t) {
    let p = vivo(t, j * 1.3, REPOSO);
    let aP = A.aR.p.clone(), aQ = A.aR.q.clone();
    let kbMax = 0;
    for (const [mi, P] of T.entries()) {
      if (mi === 0 && t > T[0].fin + 0.4) continue;
      if (mi === 1 && t < T[1].ap - 0.2) continue;
      const t0 = P.vuela + P.paso * j, tl = t0 + P.dur;
      // Aplauso mientras la moneda gira.
      if (A.tipo.startsWith("aplaude")) {
        const kc = seg(t, P.ap - 0.2, P.ap + 0.1) * (1 - seg(t, t0 - 0.45, t0 - 0.2));
        if (kc > 0) {
          const ph = 0.5 + 0.5 * Math.cos((t - P.ap) * 2 * PI * 3.2);
          p = mezclar(p, mezclar(A.pAc, A.pAo, Math.pow(ph, 0.6)), kc);
          p.smile = 1.4; p.y = 0.03 * Math.abs(Math.sin((t - P.ap) * PI * 3.2));
        }
      }
      const kb = seg(t, t0 - 0.25, t0 + 0.3) * (mi === 0 ? 1 - seg(t, P.fin - 0.05, P.fin + 0.4) : 1);
      if (kb <= 0) continue;
      kbMax = kb;
      let q = A.pR;
      const kr = seg(t, tl + 0.02, tl + 0.5) * (mi === 0 ? 1 - seg(t, P.fin - 0.3, P.fin) : 1);
      const tipo = A.tipo.replace("aplaude-", "").replace("aplaude", "baila");
      if (tipo === "trofeo" || tipo === "salta") {
        const k1 = clamp(kr * 2), k2 = clamp(kr * 2 - 1);
        q = k2 > 0 ? mezclar(A.pT0, A.pT, k2) : mezclar(A.pR, A.pT0, k1);
        aP.lerp(A.aT0.p, k1).lerp(A.aT.p, k2); aQ.slerp(A.aT0.q, k1).slerp(A.aT.q, k2);
        if (tipo === "trofeo") { q.shRz = (q.shRz ?? 0.12) + 0.12 * kr * Math.sin((t - tl) * 7); q.turn = 0.12 * kr * Math.sin((t - tl) * 3.5); }
      } else if (tipo === "muerde") {
        const km = 0.5 + 0.5 * Math.cos((t - tl - 0.4) * 2 * PI * 2.2);
        const Mx = mezclar(A.M1.p, A.M0.p, t > tl + 0.4 ? km : 1);
        q = mezclar(A.pR, Mx, kr);
        const mp = A.aM0.p.clone().lerp(A.aM.p, t > tl + 0.4 ? 1 - km : 0), mq = A.aM0.q.clone().slerp(A.aM.q, t > tl + 0.4 ? 1 - km : 0);
        aP.lerp(mp, kr); aQ.slerp(mq, kr);
        q.smileW = 1 + 0.4 * kr; q.blink = kr * (t > tl + 0.4 ? 0.6 * (1 - km) : 0);
      } else if (tipo === "baila") {
        q = { ...A.pR, turn: 0.32 * kr * Math.sin((t - tl) * 2 * PI * 1.4), side: 0.09 * kr * Math.sin((t - tl) * 2 * PI * 1.4 + 1), cock: 0.15 * kr * Math.sin((t - tl) * 2 * PI * 1.4) };
        q.y = 0.05 * kr * Math.abs(Math.sin((t - tl) * 2 * PI * 1.4));
      }
      const base = { ...p };
      p = mezclar(p, q, kb);
      p.y = lerp(base.y ?? 0, q.y ?? 0, kb);
      p.blink = q.blink ?? blinkAt(t, j * 1.3);
      // Salto al recibir: los que «saltan» se van alto y encogen las piernas.
      const alto = tipo === "salta" ? 0.62 : 0.18, ds = tipo === "salta" ? 0.62 : 0.38;
      const ks = (t - (tl - 0.02)) / ds;
      if (ks > 0 && ks < 1) {
        const h = Math.sin(PI * ks);
        p.y += alto * h;
        if (tipo === "salta") { p.hipL = -0.7 * h; p.hipR = -0.7 * h; p.knL = 1.1 * h; p.knR = 1.1 * h; }
      }
      p.smile = 1 + 0.6 * kb + 0.4 * kr;
    }
    if (kbMax <= 0 && p.smile === undefined) p.smile = 1.05;
    // Ronda 4: en los primeros planos todos se mueven (saltitos con la ficha).
    if (t > 23.96) { const ph = Math.sin((t - 23.96) * 2 * PI * 1.8 + j * 1.1); p.y = (p.y ?? 0) + 0.1 * Math.max(0, ph); p.smile = Math.max(p.smile ?? 1, 1.5); }
    return { p, aP, aQ };
  }

  return {
    scene, camera, bloom: 0.5, vig: 0.3,
    update(t) {
      // Ronda 5: en el corte a la noche (25.44) ya es noche entera.
      const kn = t >= 25.44 ? 1 : seg(t, 25.3, 25.6);
      // Cielo, luces y neón: de día a noche.
      pintarCielo(sk, mezclaColor(DIA[0], NOCHE[0], kn), mezclaColor(DIA[1], NOCHE[1], kn));
      st.key.intensity = lerp(2.6, 0.4, kn); st.key.color.copy(mezclaColor("#ffe2c0", "#a08cff", kn));
      st.hemi.intensity = lerp(0.8, 0.32, kn); st.hemi.color.copy(mezclaColor("#cfd8ff", "#8a5cff", kn)); st.hemi.groundColor.copy(mezclaColor("#3a2a1a", "#40104a", kn));
      st.rim.color.copy(mezclaColor("#8a7dff", MIA.magenta, kn)); st.rim.intensity = lerp(1.0, 2.0, kn);
      van.userData.faros(kn); van.userData.luces(kn);
      bajo.material.opacity = 0.8 * kn; luzVan.intensity = 7 * kn; luzFaro.intensity = 9 * kn; luzPlaza.intensity = 10 * kn;
      luzGrupo.intensity = t >= 25.44 ? 16 : 0; luzVanN.intensity = t >= 25.44 ? 9 : 0;
      for (const f of faroles) f.userData.encender(kn);
      neones.forEach((n, i) => n.encender(kn * (0.85 + 0.15 * Math.sin(t * 9 + i * 2))));
      luna.material.opacity = kn;
      if (env0 === null) env0 = scene.environmentIntensity ?? 1;
      scene.environmentIntensity = env0 * lerp(1, 0.18, kn);
      const hy = t >= 25.44 ? -HUNDE : 0;
      for (const o of hundibles) o.position.y = (o.userData.y0 ??= o.position.y) + hy;
      estrellas2.opacity = kn * (0.8 + 0.2 * Math.sin(t * 4.3));
      halos.forEach((h, i) => { h.material.opacity = 0.55 * kn * (0.9 + 0.1 * Math.sin(t * 6 + i)); });
      vents.forEach((v, i) => { v.emissiveIntensity = kn * (1.3 + 0.15 * Math.sin(t * 2.3 + i * 1.7)); v.color.copy(mezclaColor("#7fb6c8", "#2a2040", kn)); });
      torres.forEach((T0, i) => { T0.m.emissiveIntensity = 1.6 * kn; T0.m.color.copy(T0.col).lerp(new THREE.Color("#2b1d52"), kn); T0.roja.visible = kn > 0.5 && Math.sin(t * 4 + i * 2) > -0.2; });
      estrellas.opacity = kn * (0.75 + 0.25 * Math.sin(t * 5));
      for (const c of nubes) { c.position.x += 0; c.visible = kn < 0.95; }
      nubes.forEach((c, i) => { c.position.x = [-14, 10, 24][i] + (t - 21) * 0.6; });
      mecer(palmas, t);
      flams.forEach((f, i) => { f.rotation.x = 0.04 * Math.sin(t * 3 + i * 2); });
      this.bloom = lerp(0.45, 0.9, kn);

      // Amigos primero (las tajadas van a sus manos).
      const anclas = amigos.map((A, j) => {
        const r = poseAmigo(A, j, t);
        A.m.pose(r.p); A.m.updateMatrixWorld(true);
        mA.compose(r.aP, r.aQ, new V3(1, 1, 1)).premultiply(A.m.userData.arms[1].hand.matrixWorld);
        const pp = new V3(), qq = new THREE.Quaternion(); mA.decompose(pp, qq, new V3());
        return { p: pp, q: qq };
      });
      // Monedas.
      monedas.forEach((ps, mi) => {
        const P = T[mi];
        const kAp = clamp((t - P.ap) / 0.35), sc = kAp <= 0 ? 0 : E.outBack(kAp);
        const ang = 4 * PI * (1 - E.out(clamp((t - P.ap) / (P.gira - P.ap))));
        qSpin.setFromAxisAngle(ARRIBA, ang); qC.copy(qSpin).multiply(qTilt);
        const bob = 0.06 * Math.sin(t * 3.2);
        const raja = t > P.raja && t < P.abre ? 0.025 * Math.sin((t - P.raja) * 60) * seg(t, P.raja, P.abre) : 0;
        // La moneda grande hasta que se abre (se encoge en 0.08 s).
        const Gr = MON[mi].grande, kG = 1 - seg(t, P.abre - 0.02, P.abre + 0.06);
        // Ronda 5: la de noche solo en el plano de noche (desde el corte, 25.44).
        Gr.visible = t >= P.ap && kG > 0 && (mi === 1 ? t >= 25.44 : t < T[1].ap);
        if (Gr.visible) { Gr.position.copy(CEN[mi]).add(new V3(raja, bob, 0)); Gr.quaternion.copy(qC); Gr.scale.setScalar(Math.max(0.001, sc * (1 + 0.15 * (1 - kG)) * (raja ? 1.03 : 1))); }
        // Las fichas salen del centro y se abren en ronda (radio 0.62).
        const kF = seg(t, P.abre - 0.03, P.abre + 0.12, E.lin), sF = kF <= 0 ? 0 : E.outBack(kF);
        const rad = 0.62 * seg(t, P.abre - 0.03, P.vuela + 0.05, E.out);
        const fuera = t >= P.fin ? clamp((t - P.fin) / 0.25) : 0;
        ps.forEach((p, j) => {
          p.visible = kF > 0 && fuera < 1 && (mi === 1 ? t >= 25.44 : t < T[1].ap);
          if (!p.visible) return;
          const ini = tmp.copy(p.userData.c).multiplyScalar(rad).applyQuaternion(qC).add(CEN[mi]).add(new V3(0, bob, 0));
          const t0 = P.vuela + P.paso * j, k = clamp((t - t0) / P.dur), e = E.inOut(k);
          if (k <= 0) { p.position.copy(ini); p.quaternion.copy(qC); p.scale.setScalar(Math.max(0.001, sF)); return; }
          p.position.lerpVectors(ini, anclas[j].p, e); p.position.y += (mi === 1 ? 0.2 : 0.3) * Math.sin(PI * k);
          p.quaternion.copy(qC).slerp(anclas[j].q, E.out(k));
          p.scale.setScalar(Math.max(0.001, 1 - fuera));
        });
        // Aro de neón de la moneda de noche, hasta que se parte.
        // Ronda 6 (auditor v5: «la moneda deja una estela cian que parece una
        // barra de luz»): sin aro de neón.
        if (mi === 1) { aro.visible = false && t >= 25.44 && t > P.ap && t < P.abre + 0.1; aro.position.copy(CEN[1]).add(new V3(0, bob, 0)); aro.quaternion.copy(qC); aro.scale.setScalar(Math.max(0.001, sc * (1 - seg(t, P.raja, P.abre + 0.1)))); }
      });
      aro.visible = false;
      ch1.en((t - T[0].abre) / 0.7, CEN[0], 1.6);
      ch2.en((t - T[1].abre) / 0.6, CEN[1], 1.2);
      // Ronda 5: más bajas y más juntas (subían hasta «= $89 each»).
      ch3.en((t - (T[0].fin + 0.05)) / 0.6, new V3(0, 1.5, 1.0), 1.8);

      // Cámara (ronda 4): tres planos. 21-23.96 la ronda más cerca (la pila de
      // fichas se lee); 23.96 («that's $89 each») primer plano de frente de los
      // que reciben; 25.44 («Nights») de noche, desde adentro de la ronda, de frente.
      if (t < 23.96) {
        camera.fov = 34; camera.updateProjectionMatrix();
        const kk = clamp((t - 21) / 2.96), a = lerp(-0.12, 0.08, E.inOutSine(kk));
        const d = lerp(15.5, 13.5, kk);
        camera.position.set(Math.sin(a) * d, lerp(6.2, 5.6, kk), 1.0 + Math.cos(a) * d);
        camera.lookAt(0, 2.35, 0.6);
      } else if (t < 25.44) {
        // Ronda 6 (auditor v5: «el subtítulo tapa la moneda y la de amarillo
        // sale cortada a media cara»): más abierto y mirando más abajo.
        camera.fov = 60; camera.updateProjectionMatrix();
        const kk = clamp((t - 23.96) / 1.48);
        camera.position.set(lerp(0.3, 0.2, kk), 2.85, lerp(3.0, 2.85, kk));
        camera.lookAt(0.05, 1.7, -1.7);
      } else {
        // Desde afuera de la ronda, en diagonal, más bajo: arriba el cielo de
        // noche (ronda 5: la escena dura hasta 27.4).
        camNoche(E.inOutSine(clamp((t - 25.44) / 1.96)));
      }
    },
  };
};

// ================================================================ 8 · abordo
// Nevera portátil. Ronda 5 (auditor v4: «más angosta que un torso, sobre un
// cajón rojo con una canasta abajo: no se entiende»): una nevera de playa
// grande, de 1.1 de ancho (torso y medio: el torso mide 0.72) × 1.25 de largo
// × 0.78 de alto, en el piso del pasillo. Todo el cuerpo coral (sin franja ni
// zócalo que se lean como cajones), tapa blanca con bisagra en el lado de la
// pared, por dentro gris claro y llena de hielo, latas y botellas.
const LATA_S = 2.7; // lata 0.16 × 2.7 = 0.43 de alto, 0.23 de diámetro
const LATA0 = [0.24, 0.36, 0.3]; // dónde está la lata que se saca (base, en la nevera)
// Ronda 7: el centro de la lata en el puño, en el marco de la mano izquierda
// (palma hacia +x local, dedos hacia −y): pegado a la palma, a media altura de los dedos.
const AGARRE = new THREE.Vector3(0.18, -0.08, 0);
function nevera() {
  const g = new THREE.Group();
  const cuerpo = mat("#f2614c", { r: 0.5 }), blanco = mat("#f7f4ee", { r: 0.5 }), gris = mat("#cfd3d8", { r: 0.5 }), forro = mat("#b9c6cf", { r: 0.7 }), e = 0.08;
  const Lz = 1.25, Lx = 1.1, H = 0.78;
  g.add(at(mesh(G.box(Lx, e, Lz, 0.03), cuerpo), 0, e / 2, 0));
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(e, H, Lz, 0.035), cuerpo), s * (Lx / 2 - e / 2), H / 2, 0));
    g.add(at(mesh(G.box(Lx, H, e, 0.035), cuerpo), 0, H / 2, s * (Lz / 2 - e / 2)));
    // Forro gris por dentro (se ve que es hueca y fría).
    g.add(at(mesh(G.box(0.012, H - 0.1, Lz - 2 * e, 0.005), forro), s * (Lx / 2 - e - 0.006), H / 2 + 0.03, 0));
    g.add(at(mesh(G.box(Lx - 2 * e, H - 0.1, 0.012, 0.005), forro), 0, H / 2 + 0.03, s * (Lz / 2 - e - 0.006)));
  }
  // Asas grandes en los extremos (z): soporte gris y agarradera blanca.
  for (const s of [-1, 1]) {
    for (const x of [-1, 1]) g.add(at(mesh(G.box(0.07, 0.12, 0.08, 0.02), gris), x * 0.3, H - 0.22, s * (Lz / 2 + 0.03)));
    const asa = at(mesh(G.cyl(0.04, 0.04, 0.66, 14), blanco), 0, H - 0.29, s * (Lz / 2 + 0.09)); asa.rotation.z = PI / 2; g.add(asa);
  }
  // Ruedas atrás (nevera de playa con ruedas) y tapón de desagüe.
  for (const x of [-1, 1]) { const w = at(mesh(G.cyl(0.09, 0.09, 0.07, 18), mat("#2b2c32", { r: 0.6 })), x * (Lx / 2 - 0.12), 0.09, -Lz / 2 - 0.01); w.rotation.z = PI / 2; g.add(w); }
  g.add(at(mesh(G.cyl(0.045, 0.045, 0.03, 14), gris), 0.3, 0.14, Lz / 2 + 0.01));
  g.children.at(-1).rotation.x = PI / 2;
  // Hielo y cubitos.
  const hielo = mat("#d9f3ff", { r: 0.3 });
  g.add(at(mesh(G.box(Lx - 2 * e, 0.3, Lz - 2 * e, 0.03), hielo), 0, e + 0.15, 0));
  const r = prng(31);
  for (let i = 0; i < 16; i++) { const c = at(mesh(G.box(0.09, 0.09, 0.09, 0.02), mat("#eefaff", { r: 0.2, opacity: 0.9 })), (r() - 0.5) * (Lx - 0.25), e + 0.32, (r() - 0.5) * (Lz - 0.25)); c.rotation.set(r(), r(), r()); g.add(c); }
  // Tres botellas de agua (0.55, tapa de color) metidas en el hielo.
  const agua = new THREE.MeshStandardMaterial({ color: "#9fdcff", roughness: 0.15, transparent: true, opacity: 0.8 });
  // Ronda 7: las botellas un poco adelante; atrás, contra la pared, las bolsas de papitas.
  for (const [x, z, col] of [[-0.26, -0.22, "#2f80ff"], [-0.27, 0.0, MIA.menta], [0.0, -0.24, "#2f80ff"]]) {
    const yb = e + 0.14;
    g.add(at(mesh(G.cyl(0.095, 0.095, 0.4, 20), agua), x, yb + 0.2, z));
    g.add(at(mesh(G.cyl(0.05, 0.09, 0.09, 18), agua), x, yb + 0.445, z));
    g.add(at(mesh(G.cyl(0.05, 0.05, 0.06, 14), mat(col, { r: 0.5 })), x, yb + 0.52, z));
    g.add(at(mesh(G.cyl(0.097, 0.097, 0.13, 20), mat(col, { r: 0.6 })), x, yb + 0.24, z));
  }
  // Seis latas (la primera es la que se saca).
  const latas = [];
  for (const [x, y, z, col] of [LATA0.concat([MIA.magenta]), [0.26, 0.33, -0.1, "#9be15d"], [-0.24, 0.33, 0.24, MIA.amarillo], [0.0, 0.34, 0.08, MIA.cian], [-0.02, 0.33, 0.36, "#9be15d"]]) {
    const l = lata(col); l.scale.setScalar(LATA_S); l.position.set(x, y, z); g.add(l); latas.push(l);
  }
  // Ronda 7 (auditor v6: «dice SNACKS y solo hay agua y latas»): tres bolsas
  // de papitas de colores sin marca, de pie contra la pared del fondo (más
  // altas que las latas: asoman) y un paquete de galletas encima del hielo.
  for (const [x, col, c2, ry] of [[-0.29, "#ff8a1f", "#ffd23f", 0.12], [0.0, "#a35bff", "#ff6fb5", -0.05], [0.29, "#2fc46a", "#ffe066", -0.14]]) {
    g.add(at(bolsaPapas(col, c2), x, e + 0.25, -0.43)); g.children.at(-1).rotation.set(-0.16, ry, 0.04 * Math.sign(x));
  }
  const gall = galletas(); gall.position.set(0.28, e + 0.27, -0.29); gall.rotation.set(0.15, PI / 2, 0); g.add(gall);
  // Tapa blanca gruesa: pivote en el borde −x de arriba; abre girando hacia −x
  // hasta quedar de pie contra la pared.
  const piv = at(new THREE.Group(), -Lx / 2, H + 0.02, 0); g.add(piv);
  piv.add(at(mesh(G.box(Lx + 0.04, 0.12, Lz + 0.04, 0.045), blanco), Lx / 2, 0.06, 0));
  piv.add(at(mesh(G.box(Lx - 0.2, 0.03, Lz - 0.24, 0.02), mat("#e7e2d8", { r: 0.5 })), Lx / 2, 0.13, 0));
  piv.add(at(mesh(G.box(0.08, 0.05, 0.5, 0.025), cuerpo), Lx / 2, 0.165, 0));
  for (const z of [-0.24, 0.24]) piv.add(at(mesh(G.box(0.08, 0.08, 0.06, 0.02), cuerpo), Lx / 2, 0.145, z));
  piv.add(at(mesh(G.box(Lx - 0.12, 0.03, Lz - 0.12, 0.015), gris), Lx / 2, -0.012, 0));
  for (const z of [-0.4, 0.4]) { const b = at(mesh(G.cyl(0.035, 0.035, 0.16, 12), gris), -0.01, 0.03, z); b.rotation.x = PI / 2; piv.add(b); }
  g.userData = { abrir: (k) => { piv.rotation.z = 1.62 * k; }, latas };
  return g;
}
// Bolsa de papitas sin marca (0.28 × 0.44): cuerpo inflado de color, ventana
// clara con papitas dibujadas y los bordes de arriba y abajo en zigzag.
function bolsaPapas(col, c2) {
  const tex = canvasTex(128, 200, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.fillStyle = c2; c.fillRect(0, 26, w, 16); c.fillRect(0, h - 40, w, 14);
    c.fillStyle = "#fff6dc"; c.beginPath(); c.ellipse(w / 2, h * 0.55, 42, 46, 0, 0, PI * 2); c.fill();
    for (const [x, y, a] of [[50, 95, 0.3], [76, 104, -0.5], [58, 124, 1.1], [80, 132, 0.2], [46, 140, -0.9]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#f4b93a"; c.beginPath(); c.ellipse(0, 0, 15, 10, 0, 0, PI * 2); c.fill(); c.fillStyle = "#e09a20"; c.beginPath(); c.ellipse(3, 2, 6, 3, 0, 0, PI * 2); c.fill(); c.restore(); }
  });
  const g = new THREE.Group();
  const cuerpo = mesh(G.box(0.28, 0.4, 0.1, 0.045), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.15 }));
  cuerpo.position.y = 0.22; g.add(cuerpo);
  const plata = mat(col, { r: 0.4, m: 0.2 });
  for (const y of [0.015, 0.425]) for (let i = 0; i < 7; i++) { const d = at(mesh(G.box(0.04, 0.03, 0.02, 0.008), plata), -0.12 + i * 0.04, y, 0); d.rotation.z = PI / 4; g.add(d); }
  return g;
}
// Paquete de galletas: tubo transparente con galletas redondas de chocolate.
function galletas() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = at(mesh(G.cyl(0.075, 0.075, 0.032, 20), mat(i % 2 ? "#6b3b1f" : "#c98a4b", { r: 0.8 })), 0, 0.075, -0.1 + i * 0.04); c.rotation.x = PI / 2; g.add(c); }
  const env = at(mesh(G.cyl(0.085, 0.085, 0.27, 20), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.15, transparent: true, opacity: 0.3 })), 0, 0.075, 0); env.rotation.x = PI / 2; g.add(env);
  for (const z of [-0.145, 0.145]) { const t = at(mesh(G.cyl(0.07, 0.087, 0.03, 18), mat(MIA.coral, { r: 0.5 })), 0, 0.075, z); t.rotation.x = PI / 2; g.add(t); }
  return g;
}
// Lata de refresco de 0.16 sin letras: dos franjas de color (se escala con LATA_S).
function lata(col) {
  const g = new THREE.Group(), r = 0.043;
  g.add(at(mesh(G.cyl(r, r, 0.14, 20), mat(col, { r: 0.35, m: 0.3 })), 0, 0.08, 0));
  g.add(at(mesh(G.cyl(r * 1.005, r * 1.005, 0.03, 20), mat("#ffffff", { r: 0.4 })), 0, 0.09, 0));
  for (const y of [0.005, 0.155]) g.add(at(mesh(G.cyl(r * 0.85, r, 0.012, 20), mat("#c9ccd3", { r: 0.3, m: 0.8 })), 0, y, 0));
  return g;
}
// Mundo que pasa por las ventanas (la van avanza hacia +z).
function mundoQuePasa(scene, o = {}) {
  const grupo = new THREE.Group(); scene.add(grupo);
  const largo = o.largo ?? 84;
  const objs = [];
  const r = prng(o.semilla ?? 7);
  for (let i = 0; i < 9; i++) { const p = palmeraAlta(9 + r() * 2.5, 40 + i); objs.push([p, (i % 2 ? 1 : -1) * 6.8, (i * largo) / 9]); }
  const cols = ["rosa", "menta", "crema", "celeste"];
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; objs.push([edificio(cols[i % 4], 0, 0, -s * PI / 2, { pisos: 3, ancho: 2.4 }), s * 15, (i * largo) / 6 + 5]); }
  for (const [ob, x, z] of objs) { ob.position.x = x; ob.userData.z0 = z; grupo.add(ob); }
  grupo.update = (t, v) => { for (const [ob] of objs) { const z = (((ob.userData.z0 - v * t) % largo) + largo) % largo - largo / 2; ob.position.z = z; } };
  return grupo;
}
// Local con neón (fachada en z = zf mirando a −z, puerta en x = xp).
function local(xp, zf, x0 = -10, x1 = 16) {
  const g = new THREE.Group();
  const pared = mat("#f4a7c0", { r: 0.85 }), pared2 = mat("#ffd7a6", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 });
  const Hm = 9, ancho = 1.9, Hp = 2.9, prof = 6;
  const L = xp - ancho / 2 - x0, Rr = x1 - (xp + ancho / 2);
  g.add(at(mesh(G.box(L, Hm, prof, 0.1), pared), x0 + L / 2, Hm / 2, zf + prof / 2));
  g.add(at(mesh(G.box(Rr, Hm, prof, 0.1), pared), xp + ancho / 2 + Rr / 2, Hm / 2, zf + prof / 2));
  g.add(at(mesh(G.box(ancho, Hm - Hp, prof, 0.05), pared), xp, Hp + (Hm - Hp) / 2, zf + prof / 2));
  // Segundo piso crema con cornisa y ventanas.
  g.add(at(mesh(G.box(x1 - x0, 0.4, 0.3, 0.05), blanco), (x0 + x1) / 2, 4.95, zf - 0.12));
  g.add(at(mesh(G.box(x1 - x0, 0.5, 0.4, 0.05), blanco), (x0 + x1) / 2, Hm + 0.1, zf - 0.05));
  const vent = new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffb85a", emissiveIntensity: 1.2, roughness: 0.4 });
  for (let x = x0 + 1.5; x < x1 - 1; x += 2.6) if (Math.abs(x - xp) > 1.6) {
    g.add(at(mesh(G.box(1.5, 1.9, 0.1, 0.05), blanco), x, 6.6, zf - 0.03));
    g.add(at(mesh(G.box(1.3, 1.7, 0.1, 0.04), vent), x, 6.6, zf - 0.05));
  }
  // Vitrinas bajas con luz cálida.
  for (const x of [xp - 3.4, xp - 6.6]) { g.add(at(mesh(G.box(2.6, 1.9, 0.1, 0.05), blanco), x, 1.6, zf - 0.03)); g.add(at(mesh(G.box(2.4, 1.7, 0.1, 0.04), vent), x, 1.6, zf - 0.05)); }
  // Adentro: el resplandor cálido de la puerta.
  const glow = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffb060", emissiveIntensity: 2.2, roughness: 0.5 });
  g.add(at(mesh(G.box(ancho, Hp, 0.1, 0.02), glow), xp, Hp / 2, zf + 1.6));
  g.add(at(mesh(G.box(ancho, 0.05, 1.7, 0.02), mat("#8a5a3a", { r: 0.8 })), xp, 0.03, zf + 0.8));
  // Toldo magenta sobre la puerta.
  const toldo = at(mesh(G.box(ancho + 0.8, 0.12, 1.2, 0.05), mat(MIA.magenta, { r: 0.6 })), xp, Hp + 0.35, zf - 0.55); toldo.rotation.x = -0.25; g.add(toldo);
  // Neón: marco de la puerta, palmera, olas y sol.
  const neones = [];
  const add = (n) => { g.add(n); neones.push(n); return n; };
  add(neon([[xp - 1.15, 0.3, zf - 0.32], [xp - 1.15, Hp + 0.1, zf - 0.32], [xp + 1.15, Hp + 0.1, zf - 0.32], [xp + 1.15, 0.3, zf - 0.32]], MIA.cian, 0.05));
  const px = xp - 4.2, py = 3.3;
  add(neon([[px, py, zf - 0.32], [px + 0.15, py + 1.0, zf - 0.32], [px + 0.1, py + 2.0, zf - 0.32]], "#5dff8a", 0.06));
  for (const [dx, dy] of [[-0.9, -0.4], [-0.6, 0.2], [0.7, 0.2], [0.95, -0.4]]) add(neon([[px + 0.1, py + 2.0, zf - 0.32], [px + 0.1 + dx * 0.6, py + 2.0 + dy * 0.2 + 0.3, zf - 0.32], [px + 0.1 + dx, py + 2.0 + dy, zf - 0.32]], "#5dff8a", 0.05));
  const ox = xp - 1.4;
  for (const dy of [0, 0.4]) add(neon(Array.from({ length: 9 }, (_, i) => [ox + i * 0.35, 3.75 + dy + 0.15 * Math.sin(i * 1.4), zf - 0.32]), MIA.magenta, 0.05));
  add(neon(Array.from({ length: 17 }, (_, i) => [xp + 0.6 * Math.cos((i / 16) * PI), 5.45 + 0.6 * Math.sin((i / 16) * PI), zf - 0.32]), MIA.amarillo, 0.05));
  g.userData = { neones };
  return g;
}

export const abordo = async () => {
  const st = stage({ top: "#43b9ff", bottom: "#ffe3c2", keyPos: [8, 16, 10], shadowSize: 14, hemi: 0.8 });
  const { scene, camera } = st;
  st.key.shadow.camera.far = 60;
  const sk = cielo(scene);
  const CIELO_A = [new THREE.Color("#43b9ff"), new THREE.Color("#ffe3c2")], CIELO_B = [new THREE.Color("#1a0b33"), new THREE.Color("#7a2a8a")];

  // ---------- A · adentro de la van, andando (28 a 30.5)
  const gA = new THREE.Group(); scene.add(gA);
  const vanA = sprinter(); gA.add(vanA);
  vidriosClaros(vanA, "#cfe6f2", 0.16);
  // Ronda 3: la cámara va adentro, arriba del lugar del copiloto: las paredes
  // quedan puestas y la van nunca se ve abierta desde afuera.
  asientoGrupo(vanA, 1).visible = false;
  vanA.userData.luces(0.5);
  // El chofer maneja (manos en el volante).
  const choA = chofer(); const pCho = sentar(choA, vanA, 0, { nod: 0.05 });
  vanA.updateMatrixWorld(true); choA.updateMatrixWorld(true);
  for (const s of [-1, 1]) alcanzar(choA, s, vanA.localToWorld(new V3(1.1 + s * 0.36, 0.85 + 1.55 + 0.02, 2.5)), new V3(-s, 0, 0), pCho);
  const camino = mesh(new THREE.PlaneGeometry(14, 240), asfalto(14, 240)); camino.rotation.x = -PI / 2; camino.position.y = 0.0; gA.add(camino);
  const acera = mesh(new THREE.PlaneGeometry(60, 240), mat("#efe0c8", { r: 0.9 })); acera.rotation.x = -PI / 2; acera.position.set(0, -0.01, 0); gA.add(acera);
  const mundoA = mundoQuePasa(gA, { semilla: 3 });
  const luzIn = new THREE.PointLight("#fff0dc", 6, 9, 1.2); luzIn.position.set(-0.4, 3.3, 0.6); gA.add(luzIn);
  const luzIn2 = new THREE.PointLight(MIA.magenta, 2.5, 7, 1.5); luzIn2.position.set(0.6, 3.3, -2.5); gA.add(luzIn2);
  // Ronda 5: la nevera grande en el piso del pasillo, sin canasta.
  const nev = nevera(); nev.position.set(-1.1, 0.85, -0.1); vanA.add(nev);
  // Ronda 7: al lado de la nevera (delante, en el pasillo) una canasta baja de
  // snacks: tres bolsas de papitas y galletas (se ven también con la tapa cerrada).
  { const can = new THREE.Group(); const mimbre = mat("#d9a25f", { r: 0.85 }), W = 0.9, D = 0.5, Hc = 0.2;
    can.add(at(mesh(G.box(W, 0.04, D, 0.015), mimbre), 0, 0.02, 0));
    for (const sg of [-1, 1]) { can.add(at(mesh(G.box(W, Hc, 0.04, 0.015), mimbre), 0, Hc / 2, sg * (D / 2 - 0.02))); can.add(at(mesh(G.box(0.04, Hc, D, 0.015), mimbre), sg * (W / 2 - 0.02), Hc / 2, 0)); }
    for (const [x, col, c2, rz] of [[-0.27, "#ff8a1f", "#ffd23f", 0.22], [0.0, "#a35bff", "#ff6fb5", 0.0], [0.27, "#2fc46a", "#ffe066", -0.22]]) { const b = bolsaPapas(col, c2); b.position.set(x, 0.03, -0.05); b.rotation.set(-0.55, 0, rz); can.add(b); }
    const ga = galletas(); ga.position.set(0.05, 0.1, 0.14); ga.rotation.set(0, PI / 2, 0); can.add(ga);
    can.position.set(-1.12, 0.85, 0.95); vanA.add(can); }
  // Amigos sentados (el de la fila 1 junto a la nevera saca la lata).
  const sentados = [];
  const sacador = amigo(1); const pS0 = sentar(sacador, vanA, 2);
  for (const [k, i] of [[3, 3], [4, 4], [7, 5], [2, 6], [0, 7], [5, 8], [9, 9]]) { const m = amigo(k); const p = sentar(m, vanA, i); sentados.push({ m, p, s: k * 1.1 }); }
  const lataSacada = nev.userData.latas[0];
  const local0 = { m: null };

  // ---------- B · de noche frente al local (30.5 a 33)
  const gB = new THREE.Group(); scene.add(gB);
  gB.add(at(losa(160, 14, asfalto(160, 14)), 0, 0, -4.7));
  gB.add(at(mesh(G.box(160, 0.18, 0.3, 0.04), mat("#d4cdc0", { r: 0.85 })), 0, 0.06, 2.35));
  gB.add(at(losa(160, 20, new THREE.MeshStandardMaterial({ map: baldosas("#e9d6c0", "#d9bfae", [40, 5]), roughness: 0.9 }), 0.12), 0, 0, 12.5));
  // Local en la esquina: fachada en x = 9.5 mirando a −x, puerta en z = 5.
  const XF = 9.5, ZP = 5.0;
  // Ronda 3: la cámara mira desde la acera, delante de la van: el local queda
  // fuera de cuadro (sus luces de neón siguen pintando al chofer).
  const loc = local(0, 0, -9, 2.4); loc.rotation.y = PI / 2; loc.position.set(XF, 0, ZP); gB.add(loc); loc.visible = false;
  // La van con los vidrios del kit (cerrada y gris, como en las otras escenas).
  const vanB = sprinter(); vanB.rotation.y = PI / 2; vanB.position.set(-0.6, 0, 0.4); gB.add(vanB);
  vanB.userData.abrirPuerta(1); vanB.userData.faros(1); vanB.userData.luces(1);
  // Dintel sobre la puerta abierta (con la puerta corrida el hueco llegaba al
  // techo y la van se leía como un marco abierto).
  { const yV1 = 3.9 - 0.5; vanB.add(at(mesh(G.box(0.1, 3.9 - yV1, 1.72, 0.03), mat("#9fabb3", { r: 0.5 })), -1.78, (yV1 + 3.9) / 2 - 0.05, 1.45)); }
  const palmasB = [];
  for (const [x, z, h, s] of [[-9, 3.4, 10, 61], [13.5, 3.4, 10.5, 63], [-20, 3.4, 9.5, 65], [22, 3.4, 11, 67]]) { const p = palmeraAlta(h, s); p.position.set(x, 0.12, z); gB.add(p); palmasB.push(p); }
  const farolesB = [];
  for (const x of [-5.5, 11.5]) { const f = farol(5.6); f.position.set(x, 0.12, 2.9); f.userData.encender(1); gB.add(f); farolesB.push(f); }
  // Edificios lejos al fondo de la calle y enfrente.
  gB.add(edificio("celeste", 30, 9, 0, { pisos: 3, ancho: 2.4 }));
  gB.add(edificio("menta", -22, 9, 0, { pisos: 3, ancho: 2.4 }));
  for (const [c, x] of [["rosa", -14], ["crema", 2], ["menta", 18]]) gB.add(edificio(c, x, -17, 0, { pisos: 3, ancho: 2.4, luz: 1.5 }));
  const luzPuerta = new THREE.PointLight("#ffb060", 14, 10, 1.3); luzPuerta.position.set(XF - 1.0, 2.4, ZP); gB.add(luzPuerta);
  const luzNeon = new THREE.PointLight(MIA.magenta, 10, 12, 1.3); luzNeon.position.set(XF - 1.5, 4.5, ZP - 1); gB.add(luzNeon);
  const luzNeon2 = new THREE.PointLight(MIA.cian, 8, 12, 1.3); luzNeon2.position.set(XF - 1.5, 4.0, ZP + 4); gB.add(luzNeon2);
  const luzFaro = new THREE.PointLight("#ffe6b0", 12, 12, 1.3); luzFaro.position.set(6.0, 1.4, 0.4); gB.add(luzFaro);
  const luzVanB = new THREE.PointLight(MIA.magenta, 6, 8, 1.5); luzVanB.position.set(-0.6, 1.0, 3.0); gB.add(luzVanB);
  // Chofer junto al frente de la van, del lado de la acera.
  // Ronda 2: el chofer espera de pie frente a la trompa de la van (en la calle),
  // fuera del camino del grupo: nadie lo tapa.
  // Ronda 3: el chofer en primer plano, de pie en la acera junto a la trompa de
  // la van, de frente a la cámara; detrás, la van entera con la puerta abierta.
  const cho = chofer(); cho.position.set(5.5, 0.12, 4.3); cho.rotation.y = 0.5; gB.add(cho);
  const luzCho = new THREE.PointLight(MIA.coral, 9, 9, 1.4); luzCho.position.set(8.4, 3.2, 9.6); gB.add(luzCho);
  // Reloj: una correa turquesa ancha alrededor de la muñeca (se lee de cualquier lado).
  const reloj = mesh(G.cyl(0.125, 0.125, 0.09, 24), mat(MIA.turquesa, { r: 0.4 })); reloj.position.set(0, -0.3, 0); cho.userData.arms[-1].el.add(reloj);
  // Pose de mirar la hora: el antebrazo cruzado delante del pecho.
  const pReloj = { nod: 0.5, look: 0.1, blink: 0 };
  gB.updateMatrixWorld(true);
  alcanzar(cho, -1, cho.localToWorld(new V3(0.0, 1.02, 0.48)), null, pReloj);
  cho.pose({});
  // El grupo camina del costado de la van hasta la puerta del local.
  // Ronda 3: bajan por la puerta y cruzan la acera hacia la plaza (fuera de cuadro).
  const RUTA = [new V3(0.9, 0.12, 2.95), new V3(1.3, 0.12, 5.6), new V3(-0.8, 0.12, 12), new V3(-3, 0.12, 19)];
  const LR = RUTA.slice(1).map((p, i) => RUTA[i].distanceTo(p));
  const enRuta = (s) => { s = Math.max(0, s); for (let i = 0; i < LR.length; i++) { if (s <= LR[i] || i === LR.length - 1) return RUTA[i].clone().lerp(RUTA[i + 1], Math.min(1, s / LR[i])); s -= LR[i]; } };
  const grupo = [0, 3, 6, 9, 2].map((k, j) => ({ m: amigo(k), s0: 5.2 - 1.3 * j, f: j * 0.37 }));
  for (const G0 of grupo) gB.add(G0.m);

  return {
    scene, camera, bloom: 0.5, vig: 0.3,
    update(t) {
      // Ronda 4: el corte al chofer en 30.25 de la escena = 29.25 del video («Your driver»).
      const enA = t < 30.25;
      gA.visible = enA; gB.visible = !enA;
      if (enA) {
        pintarCielo(sk, CIELO_A[0], CIELO_A[1]);
        st.key.intensity = 2.6; st.hemi.intensity = 0.9; st.key.color.set("#ffe2c0"); st.hemi.color.set("#cfd8ff");
        this.bloom = 0.45;
        mundoA.update(t, 11);
        camino.material.map.offset.y = -(t * 11) / 6 % 1;
        nev.userData.abrir(seg(t, 28.25, 28.75, E.outBack));
        // Mano a la lata (28.75 a 29.35), los dedos la rodean (29.3 a 29.48) y
        // la levanta (29.5 a 30.3). Agarre: palma hacia +z, dedos hacia −x,
        // pulgar arriba; la lata queda en el puño (dedos alrededor).
        const poseSac = (t) => {
          const p = vivo(t, 2, { ...pS0, nod: 0.18, look: -0.35 });
          const kInc = seg(t, 28.6, 29.2) * (1 - seg(t, 29.6, 30.2));
          p.side = 0.42 * kInc; p.bend = 0.18 * kInc; p.look = lerp(-0.1, -0.5, kInc); p.nod = lerp(0.05, 0.4, kInc);
          sacador.pose(p); sacador.updateMatrixWorld(true);
          if (t <= 28.7) { sacador.userData.dedos[-1](0.3); return; }
          const canC = nev.localToWorld(new V3(LATA0[0], LATA0[1] + 0.3, LATA0[2]));
          const kAl = seg(t, 28.75, 29.2), kBaja = seg(t, 29.1, 29.38), kSu = seg(t, 29.5, 30.15);
          const DIRD = new V3(-1, 0, 0), NORM = new V3(0, 0, 1), NORM_SU = new V3(1, 0, -0.6).normalize(), OPC = { dedosDir: DIRD, wN: 2, wD: 2, inicios: [[-0.9, 0.3, 0.6, -0.8], [-1.4, 0.6, 0.4, -0.4], [-0.6, 0, 0.8, -1.2], [-0.4, -0.6, 0.3, -1.0]] };
          const mano = sacador.userData.arms[-1].hand;
          // Objetivo: la lata queda en el puño (offset en el marco real de la mano).
          // Ronda 7 (auditor v6: «la lata cuelga de un dedo»): el punto de agarre
          // es AGARRE (junto a la palma, a media altura de los dedos), no la punta.
          let objetivo = canC.clone().add(new V3(0.2, 0.05, -0.008));
          for (let it = 0; it < 3; it++) {
            alcanzar(sacador, -1, objetivo, NORM, { ...p }, OPC); mano.updateMatrixWorld(true);
            objetivo.add(canC.clone().sub(mano.localToWorld(AGARRE.clone())));
          }
          const pos0 = new V3(-0.45, 1.5, 0.5), arriba = objetivo.clone().add(new V3(0, 0.28, 0));
          const obj = kSu > 0 ? objetivo.clone().lerp(new V3(-0.4, 1.85, 0.4), kSu) : pos0.clone().lerp(arriba, kAl).lerp(objetivo, kBaja);
          // Al subir, la palma gira hacia el pecho: se ve el dorso de la mano y los
          // dedos cruzando la lata por delante (se lee «la tiene en el puño»).
          const nrm = kSu > 0 ? NORM.clone().lerp(NORM_SU, kSu).normalize() : NORM;
          alcanzar(sacador, -1, obj, nrm, p, { ...OPC, dedosDir: DIRD.clone().lerp(new V3(-0.3, 0, 1), kSu).normalize(), wN: 2 + 2 * kSu });
          sacador.userData.dedos[-1](lerp(0.2, 0.5, seg(t, 29.3, 29.46)));
        };
        poseSac(t);
        // Ronda 7: desde 29.45 la lata va en el puño con un marco fijo (eje de
        // la lata a lo largo del eje z de la mano, del meñique al índice, junto
        // a la palma) y los dedos se cierran alrededor (cerrarSobre). Al subir
        // se acerca a la cámara: se encoge un poco para leerse del mismo tamaño
        // que las de la nevera.
        const manoS = sacador.userData.arms[-1].hand;
        lataSacada.scale.setScalar(LATA_S * (1 - 0.2 * seg(t, 29.5, 30.15)));
        if (t >= 29.45) {
          manoS.updateMatrixWorld(true);
          const qh = manoS.getWorldQuaternion(new THREE.Quaternion());
          const qq = qh.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), PI / 2));
          // La base queda 0.3 × escala por debajo del agarre (a lo largo del eje de la lata).
          const pp = manoS.localToWorld(AGARRE.clone()).sub(new V3(0, 0.3 * lataSacada.scale.y / LATA_S, 0).applyQuaternion(qq));
          lataSacada.parent.worldToLocal(pp); lataSacada.position.copy(pp);
          const qp = lataSacada.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); lataSacada.quaternion.copy(qp.multiply(qq));
        } else { lataSacada.position.set(...LATA0); lataSacada.quaternion.identity(); }
        if (t >= 29.3) { sacador.userData.dedos[-1](0.2); cerrarSobre(sacador, -1, lataSacada.children[0], { aire: 0.006 }); }
        for (const S of sentados) S.m.pose(vivo(t, S.s, { ...S.p, smile: 1.3, look: S.p.look ?? 0 }));
        // Cámara: arriba del asiento del copiloto, mirando hacia atrás.
        choA.pose(vivo(t, 9, pCho));
        // Ronda 3: un poco más abierta (antes cortaba a los de los bordes).
        camera.fov = 70; camera.updateProjectionMatrix();
        const k = clamp((t - 28) / 2.25);
        camera.position.set(lerp(-1.4, -1.32, k), 3.5 + 0.01 * Math.sin(t * 23), lerp(2.45, 2.35, k));
        camera.lookAt(lerp(0.15, 0.05, k), lerp(0.75, 0.85, k), -2.2);
      } else {
        pintarCielo(sk, CIELO_B[0], CIELO_B[1]);
        st.key.intensity = 0.7; st.key.color.set("#a08cff"); st.hemi.intensity = 0.5; st.hemi.color.set("#8a5cff"); st.hemi.groundColor.set("#40104a");
        this.bloom = 0.95;
        loc.userData.neones.forEach((n, i) => n.encender(0.85 + 0.15 * Math.sin(t * 7 + i * 1.3) * (i === 3 && Math.sin(t * 23) > 0.7 ? 0 : 1)));
        mecer(palmasB, t);
        // Chofer: mira el reloj (30.6 a 31.3) y saluda al grupo (31.45 a 32.5).
        const kR = seg(t, 30.3, 30.55) * (1 - seg(t, 31.0, 31.25));
        const kS = seg(t, 31.2, 31.45) * (1 - seg(t, 32.6, 32.8));
        const pc = vivo(t, 5, {});
        // El reloj delante del pecho (antes la mano le tapaba la mejilla).
        Object.assign(pc, mezclar(pc, pReloj, kR));
        pc.shRz = lerp(0.12, 2.55, kS); pc.shRx = lerp(0, -0.2, kS); pc.elR = lerp(-0.15, -0.35 - 0.35 * Math.sin(t * 14), kS); pc.smile = 1 + 0.5 * kS;
        cho.pose(pc);
        // El grupo.
        for (const A of grupo) {
          const s = A.s0 + (t - 30.25) * 2.7;
          const p = enRuta(s), q = enRuta(s + 0.6);
          A.m.position.copy(p);
          const dir = q.clone().sub(p); if (dir.lengthSq() > 1e-6) A.m.rotation.y = Math.atan2(dir.x, dir.z);
          A.m.visible = true;
          const w = walk((t - 30.25) * 1.7 + A.f, 1);
          A.m.pose({ ...w, blink: blinkAt(t, A.f * 5), look: 0.2 * Math.sin(t * 2 + A.f) });
        }
        // Ronda 3: cámara en la acera, delante de la van: el chofer en primer plano
        // y la van entera (de la trompa a la cola) con la puerta abierta.
        camera.fov = 68; camera.updateProjectionMatrix();
        const k = E.inOutSine(clamp((t - 30.25) / 2.25));
        camera.position.set(lerp(9.2, 9.05, k), lerp(2.35, 2.28, k), lerp(11.3, 11.0, k));
        camera.lookAt(1.95, 2.0, 2.6);
      }
    },
  };
};

// ================================================================ 9 · nadie
export const nadie = async (ctx) => {
  const st = stage({ top: "#3fb6ff", bottom: "#ffe9c8", keyPos: [14, 16, 6], shadowSize: 16, hemi: 0.85 });
  const { scene, camera } = st;
  st.key.shadow.camera.far = 70;
  const van = sprinter(); scene.add(van);
  vidriosClaros(van, "#d6ecf6", 0.08);
  van.userData.luces(0.4);
  // Ronda 6 (auditor v5: «gris lechoso, brillo blanco quemado en el techo»):
  // la luz del techo más baja y más abajo; menos luz de cielo (más contraste).
  const luzIn = new THREE.PointLight("#fff0dc", 2.2, 7, 1.4); luzIn.position.set(0.3, 2.85, -0.6); scene.add(luzIn);
  st.hemi.intensity = 0.55;
  // Afuera (lado +x de la van): mundo que pasa hacia −z.
  const mundo = new THREE.Group(); scene.add(mundo);
  const piso = mesh(new THREE.PlaneGeometry(400, 400), mat("#f1dcb0", { r: 0.95 }), false); piso.rotation.x = -PI / 2; piso.position.y = -0.02; scene.add(piso);
  const calleM = asfalto(10, 400); const via = mesh(new THREE.PlaneGeometry(10, 400), calleM, false); via.rotation.x = -PI / 2; via.position.set(0, 0.0, 0); scene.add(via);
  const mar = mesh(new THREE.PlaneGeometry(300, 400), new THREE.MeshStandardMaterial({ color: MIA.mar, roughness: 0.25, metalness: 0.1 }), false); mar.rotation.x = -PI / 2; mar.position.set(190, 0.03, 0); scene.add(mar);
  const espuma = mesh(new THREE.PlaneGeometry(1.2, 400), mat("#ffffff", { r: 0.6 }), false); espuma.rotation.x = -PI / 2; espuma.position.set(40.4, 0.04, 0); scene.add(espuma);
  const add = (o, x, z) => { o.position.x = x; o.position.z = z; mundo.add(o); return o; };
  // Tramo 1 (pasa de 33 a 33.8): playa, palmeras, sombrillas y la torre del salvavidas.
  const r = prng(17);
  for (let i = 0; i < 6; i++) add(palmeraAlta(9 + r() * 2.5, 70 + i), 7 + (i % 2) * 2.5, -19 + i * 3.6);
  const somb = (c1, c2) => {
    const g = new THREE.Group();
    g.add(at(mesh(G.cyl(0.04, 0.04, 2.6, 8), mat("#f7f3ec", { r: 0.6 })), 0, 1.3, 0));
    const tex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? c1 : c2; c.fillRect((i * w) / 8, 0, w / 8 + 1, h); } });
    g.add(at(mesh(new THREE.ConeGeometry(1.5, 0.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })), 0, 2.45, 0));
    return g;
  };
  for (let i = 0; i < 5; i++) add(somb(i % 2 ? MIA.coral : MIA.turquesa, "#ffffff"), 24 + r() * 10, -20 + i * 3.6);
  const torre = new THREE.Group();
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) torre.add(at(mesh(G.cyl(0.08, 0.08, 2.6, 8), mat("#f7f3ec", { r: 0.7 })), x, 1.3, z));
  torre.add(at(mesh(G.box(2.4, 2.0, 2.4, 0.1), mat(MIA.amarillo, { r: 0.7 })), 0, 3.6, 0));
  torre.add(at(mesh(G.box(2.6, 0.2, 2.6, 0.05), mat(MIA.magenta, { r: 0.6 })), 0, 4.7, 0));
  torre.add(at(mesh(G.box(1.2, 0.9, 0.05, 0.03), mat("#7fd8ff", { r: 0.3 })), 0, 3.7, -1.22));
  add(torre, 31, -10);
  // Tramo 2: estacionamiento lleno con el letrero «FULL». Ronda 3: la van
  // frena al pasarlo y el letrero queda en la ventana de 33.85 a 35 (plano 2).
  const ZP = 10.64, ZL = ZP + 1.95; // ZL: el poste, entre dos autos
  const lot = mesh(new THREE.BoxGeometry(14, 0.1, 18), asfalto(14, 18, false)); lot.position.y = 0.03; add(lot, 15, ZP + 5);
  const colores = ["#e94f4f", "#f7f3ec", "#3f7fd8", "#ffd75e", "#2b2c32", "#7fe8c8", "#ff8a6b", "#b98cff", "#9aa3ad", "#18c2b8"];
  let ci = 0;
  for (const x of [11.4, 18.6]) for (let i = 0; i < 6; i++) {
    const a = sedan({ color: colores[ci++ % colores.length] }); a.rotation.y = x < 15 ? PI / 2 : -PI / 2; add(a, x, ZP - 2.4 + i * 2.9);
  }
  for (let i = 0; i < 7; i++) add(mesh(G.box(0.1, 0.02, 5.6, 0.01), mat("#f7f3ec", { r: 0.7 })), 15, ZP - 3.85 + i * 2.9).rotation.y = PI / 2;
  // Ronda 4: letrero «PARKING FULL» con la «P» azul en un cuadrado (sin marcas),
  // de cara a la calle (+z, como lo ve quien llega): 4.4 de ancho × 3.3 de alto.
  const letrero = new THREE.Group();
  for (const x of [-1.7, 1.7]) letrero.add(at(mesh(G.cyl(0.11, 0.11, 3.0, 10), mat("#2b2c32", { r: 0.5, m: 0.3 })), x, 1.5, -0.05));
  letrero.add(at(mesh(G.box(4.6, 3.5, 0.18, 0.08), mat("#1b1430", { r: 0.5 })), 0, 4.45, -0.12));
  const letTex = canvasTex(1024, 768, (c, w, h) => {
    c.fillStyle = "#ffffff"; roundRect(c, 10, 10, w - 20, h - 20, 40); c.fill();
    c.fillStyle = "#1e5fe0"; roundRect(c, 60, 70, 380, 380, 46); c.fill();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 330px Poppins"; c.fillText("P", 250, 275);
    c.fillStyle = "#1b1430"; c.textAlign = "left"; c.font = "800 104px Poppins"; c.fillText("PARKING", 476, 262);
    c.fillStyle = "#ff2a3a"; roundRect(c, 60, 500, w - 120, 210, 30); c.fill();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.font = "800 190px Poppins"; c.fillText("FULL", w / 2, 612);
  });
  const cara = at(mesh(new THREE.PlaneGeometry(4.4, 3.3), new THREE.MeshStandardMaterial({ map: letTex, emissive: "#ffffff", emissiveMap: letTex, emissiveIntensity: 0.35, roughness: 0.5 }), false), 0, 4.45, 0.0); letrero.add(cara);
  add(letrero, 5.9, ZL);
  // Tramo 3 (34.6 a 35): edificios art déco con murales.
  const cols = ["rosa", "menta", "crema", "celeste"];
  for (let i = 0; i < 4; i++) add(edificio(cols[i], 0, 0, -PI / 2, { pisos: 3, ancho: 2.2 }), 16, 32 + i * 11.5);
  for (let i = 0; i < 3; i++) add(palmeraAlta(10, 90 + i), 7.2, 28 + i * 9);
  for (const [x, y, z, s] of [[60, 16, -10, 4], [70, 20, 20, 5], [55, 12, 45, 3]]) { const c = cloud(x, s); c.position.set(x, y, z); scene.add(c); }
  // Ronda 6 (auditor v5: «por la ventana apenas asoman unos edificios»): la
  // ciudad pasa también del lado izquierdo (fachadas art déco y palmeras) en
  // todo el plano 1, y del derecho más cerca.
  const colsI = ["celeste", "crema", "rosa", "menta", "crema", "rosa"];
  for (let i = 0; i < 6; i++) add(edificio(colsI[i], 0, 0, PI / 2, { pisos: 2 + (i % 2), ancho: 1.8 }), -15, 30 + i * 9.5);
  for (let i = 0; i < 6; i++) add(palmeraAlta(9 + (i % 3), 120 + i), -7.4, 33 + i * 7.5);
  for (let i = 0; i < 3; i++) add(edificio(["menta", "rosa", "celeste"][i], 0, 0, -PI / 2, { pisos: 2, ancho: 1.7 }), 14.5, 37.5 + i * 11.5);
  // Ronda 6 (auditor v5, grave: «la luz brinca en 32.90 con la cámara
  // quieta»): era la sombra de un edificio de afuera que tapaba el sol sobre
  // toda la van. En el plano de adentro nada de afuera hace sombra.
  const sombraMundo = [];
  mundo.traverse((o) => { if (o.castShadow) sombraMundo.push(o); });
  // Ronda 3: el chofer maneja (manos en el volante): «Nobody drives».
  // El volante más bajo y acostado (como de bus): de frente no le tapa la cara.
  const vol = van.userData.volante; vol.position.y = 0.85 + 1.38; vol.rotation.x = -1.0;
  const cho = chofer(); const pCho = sentar(cho, van, 0, { nod: 0.05 });
  van.updateMatrixWorld(true); cho.updateMatrixWorld(true);
  for (const s of [-1, 1]) alcanzar(cho, s, van.localToWorld(new V3(1.1 + s * 0.33, 0.85 + 1.38 + 0.06, 2.5)), new V3(-s, 0, 0), pCho);
  // Los amigos, relajados: la de la ventana saca una foto, el otro con lentes de sol.
  // Ronda 6: la de la foto pasa al asiento 4 (en el 6 la tapaba la pelirroja).
  const foto = amigo(2); const pF = sentar(foto, van, 4);
  const lentes = amigo(5); const pL = sentar(lentes, van, 5);
  // Ronda 4: nadie en el asiento del copiloto (la cámara va ahí). Fila 1: el de
  // morado, junto a la ventana, con los pies estirados (el del medio, vacío: se ve atrás). Fila 3:
  // dos brindan con latas; los otros se ríen.
  const otros = [[1, 6], [8, 9], [6, 10], [9, 11]].map(([k, i]) => { const m = amigo(k); const p = sentar(m, van, i, { bend: -0.12, elL: -0.7, elR: -0.7 }); return { m, p, s: k * 1.3 }; });
  const estirado = amigo(7); const pE = sentar(estirado, van, 3, { bend: -0.3, hipL: -1.2, hipR: -1.25, knL: 0.25, knR: 0.3, elL: -1.4, elR: -1.4, shLx: -0.2, shRx: -0.2 });
  // Ronda 7 (auditor v6: «el de morado, pegado al borde derecho, sale cortado:
  // solo una mejilla naranja»): sale del plano (su asiento queda vacío).
  estirado.visible = false;
  const brA = amigo(0), brB = amigo(4); const pA = sentar(brA, van, 7), pB = sentar(brB, van, 8);
  // Sin respaldos vacíos delante de la cámara.
  asientoGrupo(van, 1).visible = false; asientoGrupo(van, 2).visible = false;
  const lataEn = (m, s, col) => { const l = lata(col); l.scale.setScalar(LATA_S); l.rotation.x = PI / 2; l.position.set(0.0, -0.2, -0.21); m.userData.arms[s].hand.add(l); m.userData.dedos[s](0.5); return l; };
  lataEn(brA, 1, MIA.magenta); lataEn(brB, -1, "#9be15d");
  // Ronda 5: el pelo (con coleta) ya viene del kit; aquí había una coleta
  // propia y se veían dos encimadas.
  // Lentes de sol.
  const negro = mat("#121216", { r: 0.2, m: 0.3 }), marco = mat(MIA.magenta, { r: 0.5 });
  const lh = lentes.userData.head;
  for (const s of [-1, 1]) { const l = at(mesh(G.box(0.24, 0.15, 0.04, 0.05), negro), s * 0.155, 0.06, 0.43); l.rotation.y = s * 0.28; lh.add(l); }
  lh.add(at(mesh(G.box(0.62, 0.035, 0.03, 0.015), marco), 0, 0.12, 0.43));
  // Teléfono (0.2) sin letras: la pantalla muestra cielo y mar.
  const tel = new THREE.Group();
  tel.add(mesh(G.box(0.1, 0.2, 0.014, 0.012), mat("#1b1c21", { r: 0.5 })));
  // Ronda 7: funda magenta y escala 1.6 (0.16 × 0.32): se lee como teléfono.
  tel.add(mesh(G.box(0.108, 0.208, 0.01, 0.014), mat(MIA.magenta, { r: 0.5 })));
  const pantTex = canvasTex(64, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#58c8ff"); gr.addColorStop(0.55, "#bfeaff"); gr.addColorStop(0.56, MIA.mar); gr.addColorStop(1, "#1a8fb0"); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(w / 2, h - 14, 8, 0, PI * 2); c.fill(); });
  const pant = at(mesh(new THREE.PlaneGeometry(0.088, 0.18), new THREE.MeshBasicMaterial({ map: pantTex })), 0, 0, -0.008); pant.rotation.y = PI; tel.add(pant);
  const flash = at(mesh(G.sph(0.012, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), false), 0.03, 0.075, 0.009); tel.add(flash);
  // Ronda 3: el teléfono va en la mano (hijo de la mano, con los dedos
  // cerrados a los lados): antes flotaba junto al poste de la ventana.
  const pF2 = { ...pF, twist: 0.3, look: 0.38, nod: -0.05 };
  foto.pose(pF2); foto.updateMatrixWorld(true);
  // Ronda 6 (auditor v5: «suena la foto y no se ve el teléfono»): el teléfono
  // delante, al lado de la cara, apuntando a la cámara (nos saca una foto).
  const fP = van.worldToLocal(foto.getWorldPosition(new V3()));
  // Ronda 7 (auditor v6: «se aprieta un rectángulo negro contra la boca»):
  // pose de selfi, el brazo estirado hacia adelante y arriba, el teléfono lejos de la cara.
  alcanzar(foto, 1, van.localToWorld(fP.clone().add(new V3(0.78, 2.6, 0.75))), new V3(-1, 0, 0.4), pF2, { dedosDir: new V3(0, 1, 0.3), wN: 2, wD: 1 });
  const manoF = foto.userData.arms[1].hand;
  manoF.add(tel); tel.scale.setScalar(1.6); tel.position.set(-0.12, -0.1, 0); tel.rotation.set(0, PI / 2, PI);
  foto.userData.dedos[1](0.45);
  const chis = chispas(24, "#ffffff", 0.08, 9); scene.add(chis);
  // Destello local del flash (no cambia la luz del plano).
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: new THREE.Color("#ffffff").multiplyScalar(2.5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  brillo.scale.setScalar(0.38); scene.add(brillo);
  // El de lentes, relajado: recostado, el brazo izquierdo sobre el respaldo
  // vacío de al lado y la mano derecha en la panza.
  van.updateMatrixWorld(true);
  const pL2 = { ...pL, bend: -0.16, cock: 0.1, smile: 1.4 };
  lentes.pose(pL2); lentes.updateMatrixWorld(true);
  // Ronda 6 (auditor v5: «una manga blanca sin mano asoma entre el de celeste
  // y el de lentes»): la mano izquierda ya no va al respaldo de al lado (quedaba
  // tapada por la cabeza del de celeste), descansa en el muslo.
  alcanzar(lentes, -1, van.localToWorld(new V3(-0.2, 1.32, -0.95)), new V3(0, -1, 0), pL2);
  alcanzar(lentes, 1, van.localToWorld(new V3(0.12, 1.5, -1.12)), new V3(0, 0, -1), pL2);
  // Luz de relleno coral y cian (la van por dentro se veía gris).
  const relleno = new THREE.PointLight(MIA.coral, 2.6, 6, 1.5); relleno.position.set(0.4, 2.7, 0.2); scene.add(relleno);
  const relleno2 = new THREE.PointLight(MIA.cian, 1.8, 6, 1.5); relleno2.position.set(-1.2, 2.5, -3.0); scene.add(relleno2);

  return {
    scene, camera, bloom: 0.5, vig: 0.28, envI: 0.4,
    update(t) {
      // Ronda 4. Plano 1 (escena 33.0-34.6 = video 31.5-33.1, «Nobody drives»):
      // adentro, desde el copiloto mirando hacia atrás; el chofer queda detrás de
      // la cámara (no se ve) y por las ventanas pasan palmeras y edificios art déco.
      // Plano 2 (34.6-35.5 = video 33.1-34.0, «Nobody parks»): afuera, el letrero
      // «PARKING FULL» y el estacionamiento lleno; la van llega y pasa de largo.
      const p2 = t >= 34.6;
      const D = p2 ? ZL - 14 + (t - 34.6) * 16 : 45 + (t - 33) * 10;
      mundo.position.z = -D;
      for (const o of sombraMundo) o.castShadow = p2;
      calleM.map.offset.y = -D / 6 % 1;
      const pf = vivo(t, 3, pF2); pf.nod = pF2.nod + 0.02 * Math.sin(t * 3); pf.look = pF2.look; foto.pose(pf);
      // Clic a las 34.25: destello del teléfono.
      flash.material.color.setScalar(t > 34.2 && t < 34.35 ? 4 : 1.2);
      foto.updateMatrixWorld(true);
      // El teléfono de frente a la cámara (el flash de este lado).
      tel.lookAt(van.localToWorld(new V3(-0.87, 3.3, 2.8))); tel.updateMatrixWorld(true);
      chis.en((t - 34.2) / 0.4, flash.getWorldPosition(new V3()), 0.3);
      // Clic en 34.25 (video 33.15): destello corto (0.18 s) en el teléfono.
      const kf = t < 34.2 ? 0 : Math.max(0, 1 - (t - 34.2) / 0.18);
      brillo.material.opacity = kf; brillo.visible = kf > 0;
      flash.getWorldPosition(brillo.position);
      // El de lentes: cabecea con la música, relajado.
      const pl = vivo(t, 7, pL2); pl.bend = pL2.bend + 0.02 * Math.sin(t * 2.1); pl.nod = -0.08 + 0.07 * Math.sin(t * 2 * PI * 1.3); pl.look = 0.3 + 0.12 * Math.sin(t * 1.1); pl.cock = 0.1 + 0.05 * Math.sin(t * 2 * PI * 0.65); lentes.pose(pl);
      // Los que se ríen: cabeza atrás y rebote.
      for (const O of otros) { const ri = Math.max(0, Math.sin(t * 2 * PI * 2.2 + O.s)); O.m.pose(vivo(t, O.s, { ...O.p, smile: 1.6, nod: -0.12 - 0.12 * ri, bend: (O.p.bend ?? 0) - 0.05 * ri, look: -0.25 })); }
      estirado.pose(vivo(t, 4, { ...pE, smile: 1.5, nod: -0.1 }));
      // Brindis: las latas se acercan y chocan (33.55 y 34.15).
      van.updateMatrixWorld(true);
      const kb = 0.5 + 0.5 * Math.cos((t - 33.55) * 2 * PI / 0.6);
      const centro = van.localToWorld(new V3(-0.56, 2.75 + 0.1 * kb, -2.25));
      const qa = vivo(t, 1, { ...pA, smile: 1.7, look: 0.35, twist: 0.15 }), qb = vivo(t, 2, { ...pB, smile: 1.7, look: -0.35, twist: -0.15 });
      brA.pose(qa); brB.pose(qb); brA.updateMatrixWorld(true); brB.updateMatrixWorld(true);
      alcanzar(brA, 1, centro.clone().add(new V3(-0.22 - 0.25 * kb, 0, 0)), new V3(1, 0, 0), qa);
      alcanzar(brB, -1, centro.clone().add(new V3(0.22 + 0.25 * kb, 0, 0)), new V3(-1, 0, 0), qb);
      cho.pose(vivo(t, 9, pCho));
      if (!p2) {
        camera.fov = 70; camera.updateProjectionMatrix();
        const k = E.inOutSine(clamp((t - 33) / 1.6));
        // Ronda 6 (auditor v5, grave): la cámara iba a 3.5, rozando el techo, y
        // el temblor (±0.012) la metía y la sacaba del forro: todo se veía
        // lechoso y la luz brincaba (106 → 91) a mitad del plano. Ahora va a 3.3.
        // Con z > 2.8 la cámara quedaba detrás de un vidrio (velo lechoso y
        // otro salto en 32.35): el avance va de 2.74 a 2.58.
        camera.position.set(lerp(-0.84, -0.76, k), 3.3 + 0.008 * Math.sin(t * 23), lerp(2.74, 2.58, k));
        camera.lookAt(lerp(0.25, 0.4, k), 2.25, -2.6);
      } else {
        // La cámara queda quieta junto al letrero (se mueve con el «mundo»).
        // Ronda 5 (auditor v4: la van cortada a la mitad por el borde
        // izquierdo): más atrás, más a la izquierda y más abierta: la van entera
        // a la izquierda y el letrero PARKING FULL entero a la derecha.
        camera.fov = 64; camera.updateProjectionMatrix();
        const k = clamp((t - 34.6) / 0.9);
        camera.position.set(1.5, 2.35, ZL + 20.5 - D - 0.4 * k);
        camera.lookAt(3.0, 2.45, ZL - D);
      }
      this.bloom = p2 ? 0.45 : 0.3;

    },
  };
};

// ================================================================ 10 · salida
// Calendario de mesa: 1.1 de ancho × 0.82 de alto, de pie en caballete.
// cell(d) da el centro de la casilla del día d en la página (x, y).
// Ronda 5 (auditor v4: la etiqueta «48 h» tapaba el 16): la página deja un
// hueco (CAL.hueco) debajo de la fila del 20 al 26, y ahí van la flecha
// 24 → 22 y la etiqueta, sin tapar ningún número.
const CAL = { w: 1.1, h: 0.92, hueco: 0.1, inicio: 2, cols: 7, filas: 5 };
function celda(d) {
  const i = d - 1 + CAL.inicio, c = i % 7, f = Math.floor(i / 7);
  const gw = CAL.w - 0.12, gx0 = -gw / 2, cw = gw / 7;
  const gy1 = CAL.h / 2 - 0.2, ch = (CAL.h - 0.28 - CAL.hueco) / 5;
  return [gx0 + cw * (c + 0.5), gy1 - ch * (f + 0.5) - (f >= 4 ? CAL.hueco : 0), cw, ch];
}
function calendario() {
  const g = new THREE.Group();
  const W = 1024, H = Math.round((1024 * CAL.h) / CAL.w);
  const tex = canvasTex(W, H, (c) => {
    const sx = W / CAL.w, sy = H / CAL.h, X = (x) => (x + CAL.w / 2) * sx, Y = (y) => (CAL.h / 2 - y) * sy;
    c.fillStyle = "#fffaf2"; c.fillRect(0, 0, W, H);
    c.fillStyle = MIA.coral; c.fillRect(0, 0, W, 0.13 * sy);
    // Olas y sol en la franja (sin letras).
    c.fillStyle = MIA.amarillo; c.beginPath(); c.arc(W * 0.82, 0.13 * sy, 0.08 * sy, PI, 0); c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 8; c.beginPath(); for (let x = 0; x <= W * 0.6; x += 6) c.lineTo(x + 30, 0.075 * sy + Math.sin(x / 26) * 8); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 58px Poppins";
    for (let d = 1; d <= 31; d++) {
      const [x, y, cw, ch] = celda(d);
      c.fillStyle = (d - 1 + CAL.inicio) % 7 === 0 || (d - 1 + CAL.inicio) % 7 === 6 ? "#ffe9e0" : "#f4efe6";
      roundRect(c, X(x - cw / 2 + 0.006), Y(y + ch / 2 - 0.006), (cw - 0.012) * sx, (ch - 0.012) * sy, 14); c.fill();
      c.fillStyle = "#3a2f4a"; c.fillText(String(d), X(x), Y(y) + 3);
    }
  });
  // Caballete: tapa delantera inclinada y pata trasera.
  const tapa = new THREE.Group(); tapa.rotation.x = -0.2; g.add(tapa);
  tapa.add(at(mesh(G.box(CAL.w + 0.04, CAL.h + 0.04, 0.03, 0.015), mat("#2a2440", { r: 0.6 })), 0, CAL.h / 2, -0.02));
  const hoja = at(mesh(new THREE.PlaneGeometry(CAL.w, CAL.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })), 0, CAL.h / 2, 0.0); tapa.add(hoja);
  for (let i = 0; i < 8; i++) { const a = at(mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16), mat("#c9ccd3", { r: 0.3, m: 0.8 })), -0.42 + i * 0.12, CAL.h + 0.01, -0.01); a.rotation.y = PI / 2; tapa.add(a); }
  // Ronda 5: más atrás (con la página más alta, la pata asomaba por delante arriba).
  const pata = at(mesh(G.box(CAL.w, CAL.h * 0.95, 0.02, 0.01), mat("#2a2440", { r: 0.6 })), 0, CAL.h * 0.46, -0.36); pata.rotation.x = 0.28; g.add(pata);
  // Marcas que se encienden: el día del viaje (20) y los dos días antes.
  const marca = (d, color) => {
    const [x, y, cw, ch] = celda(d);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0, depthWrite: false });
    const p = at(mesh(new THREE.PlaneGeometry(cw - 0.012, ch - 0.012), m, false), x, CAL.h / 2 + y, 0.003); tapa.add(p);
    return m;
  };
  // Ronda 4 (auditor: «el 23 verde y la flecha al 24 dan 24 h»): el día del
  // tour (24) en coral con aro; la flecha da DOS saltos (24 → 23 → 22) con la
  // etiqueta «48 h»; el 22 (el último día para cancelar) en verde con el ✓.
  const m20 = marca(24, MIA.coral), m19 = marca(23, "#ffffff"), m18 = marca(22, "#2bbf6a");
  const [x20, y20] = celda(24), [x19] = celda(23), [x18, y18] = celda(22);
  const aro20 = at(mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(MIA.magenta).multiplyScalar(1.8) }), false), x20, CAL.h / 2 + y20, 0.008); tapa.add(aro20);
  // Flecha de dos saltos por debajo de la fila, en el hueco (24 → 23 → 22).
  const ch0 = celda(24)[3], yF = CAL.h / 2 + y20, yB0 = yF - ch0 / 2 + 0.004, yA = yB0 - 0.034;
  const flecha = tuboLuz([new V3(x20 - 0.02, yB0, 0.014), new V3((x20 + x19) / 2, yA, 0.02), new V3(x19, yB0 - 0.004, 0.016), new V3((x19 + x18) / 2, yA, 0.02), new V3(x18 + 0.035, yB0, 0.014)], MIA.cian, 0.006);
  tapa.add(flecha);
  // Etiqueta «48 h» (pastilla cian con letras oscuras) en el hueco, bajo el 23.
  const etTex = canvasTex(256, 112, (c, w, h) => { c.fillStyle = "#22e3ff"; roundRect(c, 4, 4, w - 8, h - 8, 48); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 8; roundRect(c, 4, 4, w - 8, h - 8, 48); c.stroke(); c.fillStyle = "#1b1430"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 76px Poppins"; c.fillText("48 h", w / 2, h / 2 + 4); });
  const etiqueta = at(mesh(new THREE.PlaneGeometry(0.2, 0.0875), new THREE.MeshBasicMaterial({ map: etTex, transparent: true }), false), x19, yB0 - 0.068, 0.03); tapa.add(etiqueta);
  etiqueta.scale.setScalar(0.001);
  // Sello ✓ que cae en la esquina del 22 (abajo a la izquierda, sin tapar el número).
  const cw0 = celda(22)[2];
  const sello = new THREE.Group(); sello.position.set(x18 - cw0 / 2 + 0.01, CAL.h / 2 + y18 - 0.03, 0.015); tapa.add(sello);
  const selloTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#2bbf6a"; c.beginPath(); c.arc(w / 2, h / 2, 60, 0, PI * 2); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 16; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(34, 66); c.lineTo(56, 88); c.lineTo(96, 42); c.stroke(); });
  selloTex.center.set(0.5, 0.5); selloTex.rotation = PI; // el ✓ derecho (se veía como «^»)
  const disco = mesh(G.cyl(0.07, 0.07, 0.012, 32), [mat("#2bbf6a", { r: 0.5 }), new THREE.MeshStandardMaterial({ map: selloTex, roughness: 0.6 }), mat("#2bbf6a", { r: 0.5 })], false);
  disco.rotation.set(PI / 2, -PI / 2, 0); sello.add(disco);
  g.userData = { m20, m19, m18, flecha, sello, aro20, tapa, etiqueta };
  return g;
}
export const salida = async () => {
  const st = stage({ top: "#ff6f91", bottom: "#ffc27a", keyPos: [-4, 6, -14], keyColor: "#ffb48a", key: 2.4, rimPos: [6, 5, 8], rimColor: "#ff8fd0", rim: 1.0, hemiTop: "#ffd0e0", hemiBottom: "#5a2a3a", hemi: 0.95, shadowSize: 12 });
  const { scene, camera } = st;
  st.key.shadow.camera.far = 70;
  // Terraza de baldosas a la derecha de la calle (la calle va a lo largo de z).
  scene.add(at(losa(30, 120, new THREE.MeshStandardMaterial({ map: baldosas("#fbe7cf", "#9fe3d0", [10, 40]), roughness: 0.9 }), 0.12), 14.6, 0, -40));
  // Una sola raya amarilla al centro de la calle (x = −4.6): la van va por el carril derecho.
  { const ma = asfalto(10, 260); ma.map.repeat.set(1, 260 / 6); scene.add(at(losa(10, 260, ma), -4.6, 0, -100)); }
  scene.add(at(mesh(G.box(0.3, 0.18, 260, 0.04), mat("#d4cdc0", { r: 0.85 })), -0.35, 0.06, -100));
  scene.add(at(losa(12, 260, mat("#efe0c8", { r: 0.9 }), 0.12), -15.6, 0, -100));
  // Agua de la bahía al final y el sol.
  const bahia = mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: "#ff9a8a", roughness: 0.2, metalness: 0.2 }), false); bahia.rotation.x = -PI / 2; bahia.position.set(0, 0.02, -170); scene.add(bahia);
  const sol = at(mesh(G.sph(7, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe08a").multiplyScalar(1.5), fog: false }), false), -6, 4, -75); scene.add(sol);
  for (const [x, y, z, s] of [[-18, 14, -70, 3], [12, 18, -70, 3.5], [-2, 24, -72, 2.6]]) { const c = cloud(x + 9, s); c.position.set(x, y, z); c.traverse((o) => { if (o.isMesh) o.material = mat("#ffc6d6", { r: 0.9 }); }); scene.add(c); }
  // Palmeras a los dos lados de la calle y edificios art déco.
  const palmas = [];
  for (let i = 0; i < 8; i++) for (const x of [-10.5, 1.5]) { if (x > 0 && i < 1) continue; const p = palmeraAlta(9.5 + (i % 3), 100 + i * 2 + (x > 0 ? 1 : 0)); p.position.set(x + (x > 0 ? 0.8 : 0), 0.12, 2 - i * 9); scene.add(p); palmas.push(p); }
  const cols = ["rosa", "menta", "crema", "celeste"];
  for (let i = 0; i < 6; i++) { scene.add(edificio(cols[i % 4], 10, -6 - i * 13, -PI / 2, { pisos: 3, ancho: 2.4, luz: 1.0 })); scene.add(edificio(cols[(i + 2) % 4], -19, -2 - i * 13, PI / 2, { pisos: 3, ancho: 2.4, luz: 1.0 })); }
  // Guirnalda de luces de la terraza.
  const bombillas = [];
  for (let i = 0; i < 14; i++) { const x = -0.2 + i * 0.6, y = 4.2 - 0.5 * Math.sin((i / 13) * PI); const b = at(mesh(G.sph(0.08, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe1a0").multiplyScalar(2.2) }), false), x - 1.5, y, -2.4); scene.add(b); bombillas.push(b); }
  scene.add(neon(Array.from({ length: 14 }, (_, i) => [-1.7 + i * 0.6, 4.28 - 0.5 * Math.sin((i / 13) * PI), -2.4]), "#3a3040", 0.012));
  // Mesa de café (1.0 de alto, 1.3 de diámetro) y el calendario.
  const mesa = new THREE.Group(); mesa.position.set(1.4, 0.12, 0); scene.add(mesa);
  mesa.add(at(mesh(G.cyl(0.65, 0.65, 0.05, 40), mat("#f7f3ec", { r: 0.6 })), 0, 0.975, 0));
  mesa.add(at(mesh(G.cyl(0.05, 0.06, 0.95, 12), mat("#3a3c44", { r: 0.5, m: 0.4 })), 0, 0.475, 0));
  mesa.add(at(mesh(G.cyl(0.32, 0.36, 0.05, 24), mat("#3a3c44", { r: 0.5, m: 0.4 })), 0, 0.025, 0));
  // Ronda 3: el calendario más chico (se salía por la derecha).
  // Ronda 5 (auditor v4: «enorme para la mesa»): de 0.88 a 0.55 de ancho.
  const cal = calendario(); cal.position.set(0, 1.0, 0.05); cal.scale.setScalar(0.5); mesa.add(cal);
  // Coco con pajita (bebida sin marca): detrás del calendario (antes quedaba
  // cortado en el borde del cuadro).
  const coco = at(mesh(G.sph(0.11, 20), mat("#7a5230", { r: 0.8 })), -0.3, 1.1, -0.45); mesa.add(coco);
  const pajita = at(mesh(G.cyl(0.008, 0.008, 0.22, 8), mat(MIA.magenta, { r: 0.5 })), -0.28, 1.25, -0.45); pajita.rotation.z = -0.3; mesa.add(pajita);
  const sombrilla = new THREE.Group(); sombrilla.position.set(1.4, 0, -1.6); scene.add(sombrilla);
  sombrilla.add(at(mesh(G.cyl(0.04, 0.04, 3.2, 8), mat("#f7f3ec", { r: 0.6 })), 0, 1.6, 0));
  const sTex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? MIA.coral : "#ffffff"; c.fillRect((i * w) / 8, 0, w / 8 + 1, h); } });
  sombrilla.add(at(mesh(new THREE.ConeGeometry(1.6, 0.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: sTex, side: THREE.DoubleSide, roughness: 0.8 })), 0, 3.1, 0));
  const ch = chispas(30, "#5dff8a", 0.06, 11); scene.add(ch);
  // La van, con luces, viene de atrás de la cámara y sigue hacia el sol.
  // Ronda 2: pasa más cerca de la cámara (carril junto a la acera), más lento
  // para que se lean las ruedas girando, con la carrocería brillante.
  // Ronda 3: por el carril derecho (x = −2.55), más lejos de la cámara, con los
  // vidrios del kit y un brillo suave (las estrellas parecían vidrio roto).
  const van = sprinter(); van.rotation.y = PI; van.position.set(-2.55, 0, 30); scene.add(van);
  van.userData.faros(0.6); van.userData.luces(0.7);
  { const brillo = new Map(); van.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === "9fabb3") { if (!brillo.has(o.material)) { const m = o.material.clone(); m.roughness = 0.22; m.metalness = 0.35; brillo.set(o.material, m); } o.material = brillo.get(o.material); } }); }
  // Destellos de sol en la carrocería (estrellitas que recorren el costado).
  const destTex = canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(255,245,225,0.8)"); g.addColorStop(0.4, "rgba(255,225,190,0.3)"); g.addColorStop(1, "rgba(255,200,150,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  const destellos = [[3.5, 0.0]].map(([y, f]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: destTex, color: new THREE.Color("#fff2d0").multiplyScalar(0.9), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(0.9); van.add(sp); return { sp, y, f };
  });
  const U = cal.userData;
  const selloPos = U.sello.position.clone();

  return {
    scene, camera, bloom: 0.75, vig: 0.28,
    update(t) {
      mecer(palmas, t);
      bombillas.forEach((b, i) => b.material.color.setRGB(2.2, 1.9, 1.3).multiplyScalar(0.8 + 0.2 * Math.sin(t * 5 + i)));
      // Calendario (ronda 4, a la voz; escena = video + 1): «Full refund» (34.07)
      // enciende el día del tour (24); «48» (35.17) dibuja la flecha de dos
      // saltos y la etiqueta «48 h»; a los 35.55 el 22 en verde y cae el ✓.
      U.m20.opacity = 0.75 * seg(t, 35.12, 35.32) * (0.85 + 0.15 * Math.sin(t * 9));
      U.aro20.scale.setScalar(Math.max(0.001, E.outBack(seg(t, 35.12, 35.4, E.lin))));
      U.flecha.reveal(seg(t, 36.12, 36.5));
      U.m19.opacity = 0.35 * seg(t, 36.22, 36.32);
      U.etiqueta.scale.setScalar(Math.max(0.001, E.outBack(seg(t, 36.2, 36.4, E.lin))));
      U.m18.opacity = 0.8 * seg(t, 36.48, 36.6);
      const kS = seg(t, 36.55, 36.75, E.lin);
      U.sello.visible = kS > 0;
      U.sello.scale.setScalar(0.42 * lerp(1.8, 1, E.outBack(kS)));
      U.sello.position.z = selloPos.z + 0.25 * (1 - kS);
      U.sello.rotation.z = 0.4 * (1 - kS);
      const wp = U.tapa.localToWorld(selloPos.clone());
      ch.en((t - 36.75) / 0.45, wp, 0.35);
      // La van (ronda 4): ya va lejos por su carril (fuera del cuadro cerrado del
      // calendario) y aparece chica, entera, cuando la cámara se abre.
      const z = -36 - (t - 36.9) * 7;
      van.position.z = z; van.userData.rodar(-z);
      van.position.y = 0.02 * Math.sin(t * 19);
      for (const D of destellos) {
        // Un brillo suave que recorre el techo, sin titilar.
        const ph = clamp((t - 36.3) / 0.9);
        D.sp.position.set(-1.2, D.y, lerp(3.5, -3.5, ph));
        D.sp.material.opacity = 0.55 * Math.sin(PI * ph);
        D.sp.scale.setScalar(2.2);
      }
      // Cámara (ronda 4): el calendario entero de cerca hasta «before» (36.9);
      // después grúa hacia atrás y arriba (sin paneo): el calendario queda abajo
      // a la derecha y la van entra por la izquierda y se aleja por el centro.
      const kz = seg(t, 35.0, 36.9, E.inOutSine);
      const k = seg(t, 36.85, 37.55, E.inOut);
      // Ronda 5: el calendario es más chico (0.55): la cámara más cerca y más baja.
      camera.position.set(lerp(lerp(0.93, 1.0, kz), 0.35, k), lerp(1.83, 3.3, k), lerp(lerp(2.79, 2.5, kz), 10.5, k));
      const tg = new V3(lerp(1.4, 0.4, k), lerp(1.38, 0.2, k), lerp(0.05, -12, k));
      camera.lookAt(tg);
    },
  };
};
