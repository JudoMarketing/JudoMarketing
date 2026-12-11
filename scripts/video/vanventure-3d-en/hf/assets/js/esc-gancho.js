// Escenas 1 a 3 de «VanVenture MIA 3D» (borrador visual, 0 a 11 s).
// 1 · gancho (0 a 3): acera art déco de Miami por la mañana. Tres autos
//     genéricos llegan en fila desde el cuadro 0; el grupo de 10 se reparte
//     confundido (teléfono, rascarse la cabeza, hombros). 1.6: los autos se
//     van con polvo y la amiga de coral niega con el dedo; la van entra desde
//     el fondo, frena junto al grupo y su puerta empieza a abrirse (2.75).
// 2 · vanentera (3 a 7): la cámara entra por la puerta corrediza y recorre
//     los asientos vacíos con las tiras de luz; sube por el techo (casa de
//     muñecas) y se ve la van entera esperando: globos atados a la nevera
//     cerrada y una guirnalda atrás. 5.7 «No strangers»: destellos en cada
//     asiento vacío.
// 3 · grupo (7 a 11): la van rueda por la calle. 7.0 los 10 sentados festejan
//     (desde arriba y atrás); 8.3 el chofer se voltea y saluda; 9.6 por el
//     parabrisas pasa la calle y el reloj del tablero corre de 10 a 5.
// update(t) recibe los segundos del video y es determinista.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, stage, look, walk, blinkAt, cloud, dustPuff, sparkles, toy } from "./kit.js";
import { edificioDeco, calle, sombras, alcanzar } from "./drf-kit.js";
import { MIA, sprinter, sentar, sedan, amigo, chofer, palmeraAlta } from "./vvm-kit.js";

const PI = Math.PI;
const CALLE_A = 9, ACERA = 5.5;
const BORDE = CALLE_A / 2 + 0.14 + ACERA;          // borde de atrás de la acera (10.14)
const Y_ACERA = 0.1;
const X_VAN = -(CALLE_A / 2 - 0.35 - 1.8);         // van junto al cordón oeste (x = -2.35)

// ---------------------------------------------------------------- utilería Miami
function muralTex(sem) {
  const r = prng(sem);
  const cols = [MIA.coral, MIA.amarillo, MIA.menta, MIA.magenta, MIA.cian, "#7b4dff", MIA.turquesa, "#ff9ad5", "#ffffff"];
  const c = () => cols[Math.floor(r() * cols.length)];
  return canvasTex(1024, 576, (g, w, h) => {
    g.fillStyle = "#2a1147"; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 5; k++) {
      g.fillStyle = c(); g.beginPath();
      const y0 = h * (0.15 + k * 0.18), A = 30 + r() * 50, f = 0.006 + r() * 0.01, ph = r() * 6;
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 + Math.sin(x * f + ph) * A);
      g.lineTo(w, h); g.closePath(); g.fill();
    }
    for (let k = 0; k < 9; k++) { g.fillStyle = c(); g.beginPath(); g.arc(r() * w, r() * h, 30 + r() * 90, 0, PI * 2); g.fill(); }
    for (let k = 0; k < 7; k++) {
      g.fillStyle = c(); g.beginPath(); const x = r() * w, y = r() * h, s = 60 + r() * 90;
      g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.7); g.lineTo(x - s, y + s * 0.7); g.closePath(); g.fill();
    }
    g.lineWidth = 14; g.lineCap = "round";
    for (let k = 0; k < 6; k++) { g.strokeStyle = c(); g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.bezierCurveTo(x + 120, y - 160, x + 220, y + 160, x + 340, y); g.stroke(); }
    for (let k = 0; k < 60; k++) { g.fillStyle = c(); g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 6, 0, PI * 2); g.fill(); }
  });
}
// Flamenco de jardín (1.25 de alto, base en y = 0).
function flamenco() {
  const g = new THREE.Group(), rosa = mat("#ff7eb6", { r: 0.45 }), pata = mat("#ff5fa2", { r: 0.5 }), neg = mat("#23202a", { r: 0.6 });
  for (const s of [-1, 1]) g.add(at(mesh(G.cyl(0.025, 0.025, 0.6, 8), pata), s * 0.06, 0.3, 0));
  const cuerpo = at(mesh(G.sph(0.24, 20), rosa), 0, 0.72, -0.05); cuerpo.scale.set(0.85, 0.75, 1.35); g.add(cuerpo);
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.78, 0.22), new THREE.Vector3(0, 1.0, 0.3), new THREE.Vector3(0, 1.12, 0.12), new THREE.Vector3(0, 1.18, 0.2)]);
  g.add(mesh(new THREE.TubeGeometry(curva, 16, 0.045, 8), rosa));
  g.add(at(mesh(G.sph(0.08, 14), rosa), 0, 1.2, 0.22));
  const pico = at(mesh(new THREE.ConeGeometry(0.035, 0.14, 10), neg), 0, 1.16, 0.32); pico.rotation.x = 2.2; g.add(pico);
  return sombras(g);
}
// Maleta de cabina con ruedas (0.93 de alto, base en y = 0).
function maleta(color) {
  const g = new THREE.Group(), m = mat(color, { r: 0.4 }), n = mat("#2b2b33", { r: 0.6 });
  g.add(at(mesh(G.box(0.6, 0.86, 0.36, 0.08), m), 0, 0.5, 0));
  for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(0.61, 0.03, 0.37, 0.01), mat("#ffffff", { r: 0.5, opacity: 0.6 })), 0, 0.25 + i * 0.25, 0));
  for (const s of [-1, 1]) { g.add(at(mesh(G.cyl(0.012, 0.012, 0.45, 8), n), s * 0.14, 1.12, -0.12)); g.add(at(mesh(G.sph(0.035, 8), n), s * 0.22, 0.035, -0.12)); }
  g.add(at(mesh(G.box(0.34, 0.04, 0.05, 0.015), n), 0, 1.35, -0.12));
  return sombras(g);
}
// Bolsa de playa que cuelga de la mano (origen en las asas).
function bolsa(color) {
  const g = new THREE.Group(), m = mat(color, { r: 0.7 });
  g.add(at(mesh(G.box(0.14, 0.42, 0.48, 0.05), m), 0, -0.34, 0));
  g.add(at(mesh(G.box(0.15, 0.08, 0.49, 0.02), mat("#ffffff", { r: 0.7 })), 0, -0.24, 0));
  const asa = mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16, PI), mat("#f4dfb5", { r: 0.7 })); asa.rotation.y = PI / 2; asa.position.y = -0.16; asa.rotation.z = 0; g.add(asa);
  return g;
}
function mochila(color) {
  const g = new THREE.Group(), m = mat(color, { r: 0.65 });
  g.add(at(mesh(G.box(0.5, 0.56, 0.22, 0.08), m), 0, 0.34, -0.44));
  g.add(at(mesh(G.box(0.36, 0.22, 0.08, 0.04), mat("#ffffff", { r: 0.7 })), 0, 0.24, -0.57));
  return g;
}
function celular() {
  const g = new THREE.Group();
  g.add(mesh(G.box(0.12, 0.24, 0.02, 0.02), mat("#1b1c21", { r: 0.4 })));
  g.add(at(mesh(G.box(0.1, 0.21, 0.005, 0.005), new THREE.MeshStandardMaterial({ color: "#7fe8ff", emissive: "#5fd8ff", emissiveIntensity: 0.8 })), 0, 0, 0.012));
  return g;
}
// Pin genérico de app de viajes (sin marca): gota coral con un auto blanco
// dentro. Mide 0.95 de alto (es una seña gráfica, no un objeto del mundo);
// la punta queda en y = 0. Siempre de frente a la cámara (billboard en y).
function pinViaje() {
  const g = new THREE.Group(), m = mat("#ff4f6d", { r: 0.35, env: 1.1 }), bl = mat("#ffffff", { r: 0.4 });
  const cabeza = at(mesh(G.sph(0.34, 28), m, false), 0, 0.62, 0); cabeza.scale.z = 0.55; g.add(cabeza);
  const punta = at(mesh(new THREE.ConeGeometry(0.25, 0.48, 24), m, false), 0, 0.27, 0); punta.rotation.x = PI; punta.scale.z = 0.55; g.add(punta);
  const disco = mesh(G.cyl(0.24, 0.24, 0.02, 28), bl, false); disco.rotation.x = PI / 2; disco.position.set(0, 0.62, 0.19); g.add(disco);
  // auto de perfil (carrocería, cabina y dos ruedas)
  const ico = mat("#ff4f6d", { r: 0.5 });
  g.add(at(mesh(G.box(0.3, 0.08, 0.02, 0.02), ico, false), 0, 0.58, 0.205));
  g.add(at(mesh(G.box(0.16, 0.07, 0.02, 0.02), ico, false), -0.01, 0.65, 0.205));
  for (const x of [-0.09, 0.09]) { const r = mesh(G.cyl(0.035, 0.035, 0.02, 12), mat("#2b2b33", { r: 0.5 }), false); r.rotation.x = PI / 2; r.position.set(x, 0.53, 0.21); g.add(r); }
  return g;
}
// Seto con buganvillas frente a un edificio (base en y = 0, a lo largo de z).
function seto(largo, sem) {
  const g = new THREE.Group(), r = prng(sem);
  g.add(at(mesh(G.box(0.7, 0.75, largo, 0.25), mat("#4f9a4a", { r: 0.85 })), 0, 0.375, 0));
  const fl = [mat("#ff3f9e", { r: 0.6 }), mat("#ff8ac4", { r: 0.6 }), mat("#ffd75e", { r: 0.6 })];
  for (let i = 0; i < largo * 6; i++) g.add(at(mesh(G.sph(0.06, 6), fl[i % 3], false), (r() - 0.5) * 0.72, 0.5 + r() * 0.28, (r() - 0.5) * largo * 0.95));
  return g;
}
// Torre de condominio lejana (pastel, con franjas de ventanas).
function torreLejana(w, h, d, color, sem) {
  const g = new THREE.Group(), tex = canvasTex(64, 256, (c, W, H) => {
    c.fillStyle = color; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(60,110,140,0.55)"; for (let y = 6; y < H; y += 12) c.fillRect(4, y, W - 8, 6);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(Math.round(w / 6), Math.round(h / 24));
  g.add(at(mesh(G.box(w, h, d, 0.5), mat("#ffffff", { map: tex, r: 0.8, unique: true }), false), 0, h / 2, 0));
  g.add(at(mesh(G.box(w * 0.6, 3, d * 0.6, 0.4), mat(MIA.crema, { r: 0.8 }), false), 0, h + 1.5, 0));
  return g;
}
const COLORES = [
  { color: "#f6b8c6", acento: "#2fb3a4" }, { color: "#ade6cf", acento: "#f08fae" }, { color: "#fde3a7", acento: "#ff8a6b" },
  { color: "#a9d8f1", acento: "#f3a17f" }, { color: "#ffd0b5", acento: "#18c2b8" }, { color: "#d9c6ff", acento: "#ff6fa8" },
];
// Un tramo de calle de largo P (de -P/2 a P/2 en z): calle a lo largo de z,
// aceras, tres edificios por lado (o un muro con mural), palmeras, setos y flamencos.
function tramo(P, sem, o = {}) {
  const g = new THREE.Group(), r = prng(sem);
  const c = calle({ largo: P, ancho: CALLE_A, acera: ACERA, baldosa: "#f8e6cc" }); c.rotation.y = PI / 2; g.add(c);
  const S = 4.6;
  for (const lado of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z = -P / 3 + k * (P / 3);
      const esMural = lado > 0 && k === (sem % 3) && o.mural !== false;
      if (esMural) {
        const w = 13, h = 7.5;
        const muro = at(new THREE.Group(), lado * (BORDE + 0.4), 0, z); g.add(muro);
        muro.add(at(mesh(G.box(0.6, h, w, 0.1), mat("#f2efe8", { r: 0.9 })), 0, h / 2, 0));
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.4), mat("#ffffff", { map: muralTex(sem * 7 + k), r: 0.85, unique: true }));
        pl.position.set(-lado * 0.31, h / 2, 0); pl.rotation.y = -lado * PI / 2; pl.receiveShadow = true; muro.add(pl);
        continue;
      }
      const col = COLORES[Math.floor(r() * COLORES.length)];
      const pisos = r() < 0.3 ? 4 : 3, ancho = 2.6 + r() * 0.4;
      const e = edificioDeco({ color: col.color, acento: col.acento, ancho, alto: pisos === 4 ? 3.6 : 2.9, fondo: 2, pisos });
      e.scale.setScalar(S); e.rotation.y = -lado * PI / 2;
      e.position.set(lado * (BORDE + 0.15 + S), 0, z); g.add(e);
      // setos a los lados de la torre de la entrada
      for (const s of [-1, 1]) { const st = seto(3.2, sem * 11 + k * 3 + s); st.position.set(lado * (BORDE - 0.4), Y_ACERA, z + s * 4.0); g.add(st); }
    }
    for (const z of [-P / 2, -P / 6, P / 6]) {
      const p = palmeraAlta(8.5 + r() * 3, Math.floor(r() * 90), { inclinacion: 0.25, dir: lado < 0 ? PI : 0 });
      p.position.set(lado * (BORDE - 0.8), Y_ACERA, z); g.add(p);
    }
    for (const z of [-P / 3 + 6.2, P / 3 - 6.2]) {
      const f = flamenco(); f.position.set(lado * (BORDE - 0.55), Y_ACERA, z + r()); f.rotation.y = -lado * (0.6 + r()); g.add(f);
    }
  }
  return g;
}
// Ciudad: varios tramos, cielo con nubes y torres lejanas.
function ciudad(scene, zs, P = 48, o = {}) {
  const mundo = new THREE.Group(); scene.add(mundo);
  zs.forEach((z, i) => { const t = tramo(P, 3 + i * 5, o); t.position.z = z; mundo.add(t); });
  const fondo = new THREE.Group(); scene.add(fondo);
  const r = prng(77);
  for (let i = 0; i < 12; i++) {
    const lado = i % 2 ? 1 : -1, col = ["#ffd0d8", "#cfeee2", "#fff0c9", "#cbe7f7", "#ffd9c4", "#e2d6ff"][i % 6];
    const t = torreLejana(9 + r() * 6, 26 + r() * 22, 9, col, i); t.position.set(lado * (34 + r() * 14), 0, 40 - i * 14 - r() * 6); fondo.add(t);
  }
  for (let i = 0; i < 4; i++) { const t = torreLejana(12, 30 + r() * 25, 10, ["#ffe0ea", "#d8f3ff", "#fff3d1", "#e6dcff"][i], 50 + i); t.position.set(-24 + i * 16, 0, -140); fondo.add(t); }
  // piso lejano (más allá de los edificios) para que no se vea el vacío
  const tierra = at(mesh(new THREE.PlaneGeometry(400, 400), mat("#e9dcc4", { r: 1 }), false), 0, -0.06, 0); tierra.rotation.x = -PI / 2; scene.add(tierra);
  const nubes = [];
  for (let i = 0; i < 9; i++) { const c = cloud(200 + i, 4 + r() * 3); c.position.set(-50 + r() * 100, 34 + r() * 16, -40 - r() * 70); scene.add(c); nubes.push(c); }
  return { mundo, fondo, nubes };
}
function escenario(o = {}) {
  // Auditor v3 (0-1 y 10-10.8: «fondos lavados, niebla pastel»): la niebla
  // empieza más lejos y es menos lechosa; el cielo baja a un azul más hondo.
  const st = stage({ top: o.top ?? "#2aa8f5", bottom: o.bottom ?? "#ffd9b8", keyPos: o.keyPos ?? [14, 24, 12], key: 2.8, keyColor: "#fff0d8", shadowSize: o.sombra ?? 22, hemi: 0.85, hemiTop: "#cfe9ff", hemiBottom: "#c9a27a", rim: 1.1, rimColor: "#ffb0d0", fog: o.fog ?? "#f6d9c4", fogNear: o.fogNear ?? 95, fogFar: o.fogFar ?? 330 });
  st.key.shadow.camera.far = 70; st.key.shadow.camera.updateProjectionMatrix();
  return st;
}

// ---------------------------------------------------------------- la van por dentro
// Nevera cerrada con globos atados y guirnalda de banderines atrás (coordenadas de la van).
function fiesta(v) {
  const g = new THREE.Group(); v.add(g);
  const yF = 0.85;
  const nev = at(new THREE.Group(), -1.12, yF, -4.15); g.add(nev);
  nev.add(at(mesh(G.box(0.8, 0.5, 0.5, 0.06), mat(MIA.turquesa, { r: 0.45 })), 0, 0.25, 0));
  nev.add(at(mesh(G.box(0.84, 0.12, 0.54, 0.05), mat("#ffffff", { r: 0.45 })), 0, 0.55, 0));
  nev.add(at(mesh(G.box(0.4, 0.05, 0.08, 0.02), mat("#2b2b33", { r: 0.5 })), 0, 0.64, 0));
  const globos = [];
  const colG = [MIA.coral, MIA.amarillo, MIA.magenta];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group(); g.add(b);
    const esf = at(mesh(G.sph(0.25, 20), mat(colG[i], { r: 0.25, env: 1.2 })), 0, 0, 0); esf.scale.y = 1.15; b.add(esf);
    b.add(at(mesh(new THREE.ConeGeometry(0.04, 0.06, 8), mat(colG[i], { r: 0.3 })), 0, -0.3, 0)).children.at(-1).rotation.x = PI;
    const hilo = mesh(G.cyl(0.006, 0.006, 1, 4), mat("#ffffff", { r: 0.5 }), false); g.add(hilo);
    globos.push({ b, hilo, base: new THREE.Vector3(-1.12, yF + 0.66, -4.15), x: -1.12 + (i - 1) * 0.28, z: -4.15 + (i === 1 ? -0.15 : 0.12), y: 3.05 + (i % 2) * 0.22, f: 1.3 + i * 0.4 });
  }
  // Guirnalda de banderines en la pared de atrás.
  const bander = [mat(MIA.coral, { r: 0.6, side: THREE.DoubleSide }), mat(MIA.amarillo, { r: 0.6, side: THREE.DoubleSide }), mat(MIA.menta, { r: 0.6, side: THREE.DoubleSide }), mat(MIA.magenta, { r: 0.6, side: THREE.DoubleSide })];
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.24, 0], 3)); tri.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    const u = i / 10, x = -1.5 + 3.0 * u, y = 3.45 - Math.sin(u * PI) * 0.25;
    g.add(at(mesh(tri, bander[i % 4], false), x, y, -4.66));
  }
  const cuerda = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 3.47, -4.67), new THREE.Vector3(0, 3.2, -4.67), new THREE.Vector3(1.6, 3.47, -4.67)]), 12, 0.012, 4), mat("#ffffff", { r: 0.6 }), false);
  g.add(cuerda);
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  return (t) => {
    for (const q of globos) {
      const p = new THREE.Vector3(q.x + Math.sin(t * q.f) * 0.05, q.y + Math.sin(t * q.f * 1.3) * 0.04, q.z + Math.cos(t * q.f) * 0.04);
      q.b.position.copy(p); q.b.rotation.z = Math.sin(t * q.f) * 0.12;
      const fin = p.clone().add(new THREE.Vector3(0, -0.33, 0));
      d.subVectors(fin, q.base); const L = d.length();
      q.hilo.scale.set(1, L, 1); q.hilo.position.copy(q.base).addScaledVector(d, 0.5); q.hilo.quaternion.setFromUnitVectors(up, d.normalize());
    }
  };
}
// Parabrisas transparente para filmar la calle desde adentro (en el kit es opaco).
function parabrisasClaro(v) {
  v.userData.partes.frente.traverse((o) => {
    if (o.isMesh && Math.abs(o.rotation.x + 0.5) < 1e-6 && Math.abs(o.position.x) < 1e-6) {
      o.material = new THREE.MeshStandardMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false });
      o.castShadow = false;
    }
  });
}
// Volante más cerca del chofer: en el kit queda a 1 unidad del asiento y las
// manos del muñeco no lo alcanzan (ver informe).
function volanteCerca(v) { v.userData.volante.position.set(1.1, 2.22, 2.08); v.userData.volante.rotation.x = -0.55; }
// Reloj despertador de juguete (12 cm reales ≈ 0.22 de diámetro); frente hacia +z.
// Auditor v4 (9.8-10.9: «el reloj mide ~90 px y no se entiende de 10 a 5»):
// esfera con los números (el 10 y el 5 en color) y un sector que se va
// llenando detrás de la aguja de las horas, de las 10 a las 5 (userData.barrer(k)).
function reloj() {
  const g = new THREE.Group(), cuerpo = mat(MIA.coral, { r: 0.35 }), neg = mat("#23202a", { r: 0.5 });
  const caja = mesh(G.cyl(0.13, 0.13, 0.08, 32), cuerpo); caja.rotation.x = PI / 2; caja.position.y = 0.16; g.add(caja);
  const texCara = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, PI * 2); c.fill();
    c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * PI * 2, x = w / 2 + Math.sin(a) * 196, y = h / 2 - Math.cos(a) * 196;
      const marca = i === 10 || i === 5;
      c.fillStyle = marca ? "#e0245e" : "#23202a"; c.font = `${marca ? 900 : 700} ${marca ? 92 : 62}px Fredoka, Poppins, sans-serif`;
      c.fillText(String(i), x, y + 4);
    }
  });
  const cara = mesh(new THREE.CircleGeometry(0.112, 48), mat("#ffffff", { map: texCara, r: 0.5, unique: true }), false); cara.position.set(0, 0.16, 0.041); g.add(cara);
  // Sector de las horas recorridas (de las 10 hacia las 5, en el sentido del reloj).
  const secM = new THREE.MeshBasicMaterial({ color: MIA.amarillo, transparent: true, opacity: 0.75, depthWrite: false });
  // Auditor v6: la cuña tapaba la mitad del «10»: queda por dentro de los números.
  const R_SEC = 0.058;
  const sector = mesh(new THREE.CircleGeometry(R_SEC, 4, 0, 0.001), secM, false); sector.position.set(0, 0.16, 0.043); g.add(sector);
  let ultimo = -1;
  const barrer = (k) => {
    const s = Math.round(k * 210) / 180 * PI; // ángulo barrido (210° = 7 horas)
    if (s === ultimo) return; ultimo = s;
    sector.geometry.dispose();
    sector.geometry = new THREE.CircleGeometry(R_SEC, Math.max(2, Math.ceil(s * 12)), (150 * PI) / 180 - s, Math.max(0.001, s));
    sector.visible = s > 0.001;
  };
  for (const s of [-1, 1]) {
    const c = mesh(new THREE.SphereGeometry(0.05, 16, 8, 0, PI * 2, 0, PI / 2), mat(MIA.amarillo, { r: 0.3, m: 0.4 })); c.position.set(s * 0.08, 0.275, 0); c.rotation.z = -s * 0.5; g.add(c);
    const pata = at(mesh(G.cyl(0.012, 0.016, 0.06, 8), neg), s * 0.07, 0.03, 0); pata.rotation.z = s * 0.4; g.add(pata);
  }
  const hora = at(new THREE.Group(), 0, 0.16, 0.05); g.add(hora);
  hora.add(at(mesh(G.box(0.02, 0.062, 0.006, 0.004), neg, false), 0, 0.027, 0));
  const min = at(new THREE.Group(), 0, 0.16, 0.055); g.add(min);
  min.add(at(mesh(G.box(0.011, 0.088, 0.005, 0.003), mat(MIA.magenta, { r: 0.5 }), false), 0, 0.04, 0));
  g.add(at(mesh(G.sph(0.014, 8), neg, false), 0, 0.16, 0.06));
  barrer(0);
  g.userData = { hora, min, barrer };
  return sombras(g);
}
// Gaviota (1.7 de envergadura: 1 m real × 1.3). userData.aletear(t).
function gaviota(sem) {
  const g = new THREE.Group(), bl = mat("#ffffff", { r: 0.6 }), gr = mat("#c9d2dc", { r: 0.6 });
  const cu = mesh(G.sph(0.16, 12), bl, false); cu.scale.set(0.8, 0.7, 2.0); g.add(cu);
  g.add(at(mesh(G.sph(0.11, 10), bl, false), 0, 0.06, 0.32));
  const pico = at(mesh(new THREE.ConeGeometry(0.03, 0.12, 6), mat(MIA.amarillo, { r: 0.5 }), false), 0, 0.05, 0.47); pico.rotation.x = PI / 2; g.add(pico);
  const alas = [];
  for (const s of [-1, 1]) {
    const piv = at(new THREE.Group(), s * 0.08, 0.03, 0); g.add(piv);
    piv.add(at(mesh(G.box(0.42, 0.03, 0.3, 0.012), bl, false), s * 0.22, 0, 0));
    const pu = at(new THREE.Group(), s * 0.42, 0, 0); piv.add(pu);
    pu.add(at(mesh(G.box(0.42, 0.025, 0.22, 0.01), gr, false), s * 0.2, 0, -0.03));
    alas.push({ piv, pu, s });
  }
  g.userData.aletear = (t) => { const a = Math.sin(t * 9 + sem); for (const { piv, pu, s } of alas) { piv.rotation.z = s * 0.45 * a; pu.rotation.z = s * 0.3 * a; } };
  return g;
}
// Interior cálido de la van (solo en esta instancia: materiales propios, no
// toca los compartidos): paredes y techo crema, asientos morado noche con
// ribete turquesa, piso de madera clara, ventanas que dejan ver la calle y
// las dos tiras del techo encendidas, magenta a la derecha y cian a la izquierda.
function interiorCalido(v, o = {}) {
  const P = v.userData.partes;
  const crema = new THREE.MeshStandardMaterial({ color: "#fbead6", roughness: 0.85 });
  const asiento = new THREE.MeshStandardMaterial({ color: "#4a2f73", roughness: 0.75 });
  const base = new THREE.MeshStandardMaterial({ color: "#2c2340", roughness: 0.8 });
  const madera = new THREE.MeshStandardMaterial({ color: "#e2bf94", roughness: 0.7 });
  const tablero = new THREE.MeshStandardMaterial({ color: "#3a3046", roughness: 0.7 });
  const claro = new THREE.MeshStandardMaterial({ color: "#bfe6f2", transparent: true, opacity: o.opacidad ?? 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const INT = mat("#3b3f47", { r: 0.85 }), TAP = mat("#22252b", { r: 0.8 }), VID = mat("#25323b", { r: 0.2, m: 0.25 });
  const enVol = new Set(); v.userData.volante.traverse((x) => enVol.add(x));
  const dentro = (x, grupoP) => { for (let p = x.parent; p; p = p.parent) if (p === grupoP) return true; return false; };
  v.traverse((x) => {
    if (!x.isMesh || enVol.has(x)) return;
    if (x.material === INT) {
      if (dentro(x, P.frente)) x.material = tablero;
      else if (x.parent === v) x.material = madera;
      else if (dentro(x, P.paredIzq) || dentro(x, P.paredDer)) x.material = crema;
      else x.material = base;
    } else if (x.material === TAP) x.material = asiento;
    else if (x.material === VID && !dentro(x, P.frente) && (o.ventanas ?? true)) { x.material = claro; x.castShadow = false; }
  });
  // Forro crema de las puertas de atrás por dentro (con sus dos ventanas libres).
  for (const [x, w] of [[0, 0.3], [-1.5, 0.3], [1.5, 0.3]]) v.add(at(mesh(G.box(w, 2.6, 0.03, 0.01), crema, false), x, 2.25, -4.7));
  v.add(at(mesh(G.box(3.3, 0.42, 0.03, 0.01), crema, false), 0, 3.54, -4.7));
  v.add(at(mesh(G.box(3.3, 1.45, 0.03, 0.01), crema, false), 0, 1.58, -4.7));
  // Forro del techo (se esconde con el techo).
  const forro = mesh(new THREE.PlaneGeometry(3.3, 6.9), crema, false); forro.rotation.x = PI / 2; forro.position.set(0, 3.9 - 0.225, -1.25); P.techo.add(forro);
  // Tiras: la de +x pasa a cian; las dos encendidas y con su luz de color.
  const tiras = P.techo.children.filter((x) => x.isMesh && x.material.emissive && x.material.emissive.getHex() !== 0);
  const cian = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: MIA.cian, emissiveIntensity: 2.4, roughness: 0.4 });
  for (const x of tiras) if (x.position.x > 0) x.material = cian;
  v.userData.luces(1.1);
  // Tiras LED en el alféizar de las ventanas (quedan a la vista desde arriba).
  const mag = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: MIA.magenta, emissiveIntensity: 2.2, roughness: 0.4 });
  for (const [s, z0, z1] of [[1, -4.7, 2.3], [-1, -4.7, 0.5]]) v.add(at(mesh(G.box(0.05, 0.04, z1 - z0, 0.015), s > 0 ? cian : mag, false), s * 1.62, 2.17, (z0 + z1) / 2));
  for (const [x, c] of [[-1.35, MIA.magenta], [1.35, MIA.cian]]) for (const z of [-3.2, -0.6]) {
    const l = new THREE.PointLight(c, o.tiraLuz ?? 3.2, 3.6, 1.4); l.position.set(x, 3.3, z); v.add(l);
  }
  return { tiras };
}

// Diez asientos de pasajeros, como en «grupo» (auditor v3: desde arriba se
// contaban 12): se esconde el del copiloto; queda el del chofer con su volante.
function sinCopiloto(v) {
  for (const c of v.children) if (c.isGroup && Math.abs(c.position.x + 1.1) < 1e-3 && Math.abs(c.position.z - 1.55) < 1e-3) c.visible = false;
}
// Plano cenital de 3/4 desde adelante y arriba (coordenadas de la van). Lo
// comparten el final de «vanentera» (van vacía) y el comienzo de «grupo» (los
// diez sentados): el fundido de 7.0 llena los mismos asientos.
const AEREA = { P: [-0.7, 10.4, 4.2], T: [0.05, 1.2, -2.45], fov: 47 };

// ---------------------------------------------------------------- personas vivas
const vida = (t, s) => ({ blink: blinkAt(t, s), nod: 0.05 * Math.sin(t * 1.7 + s), smile: 1 });
// Mira hacia el ángulo mundo «a» (en y) desde un cuerpo girado «turn»: el resto lo pone el cuello.
const cuello = (turn, a, max = 1.0) => clamp(Math.atan2(Math.sin(a - turn), Math.cos(a - turn)), -max, max);

// ================================================================ 1 · gancho
const V_STOP = 2.45, Z_VAN = -3;
// Al llegar la van, los del primer auto vuelven hacia la puerta: [hasta, [t0, t1]].
const VUELTA = { 0: [[-6.1, 1.9], [2.2, 2.75]], 3: [[-7.1, 1.0], [2.1, 2.7]], 6: [[-8.3, 2.0], [2.15, 2.8]] };
export async function gancho() {
  const st = escenario({ sombra: 24 });
  const { scene, camera } = st;
  const { mundo } = ciudad(scene, [-96, -48, 0, 48]);
  // Autos: llegan en fila (frenan escalonados) y se van en 1.6.
  const zc = [5.5, -1.5, -8.5], colores = ["#f4f1ea", "#2c3e57", "#c7413b"], autos = [], pines = [];
  const X_AUTO = -(CALLE_A / 2 - 0.3 - 1.25);
  for (let i = 0; i < 3; i++) {
    const a = sedan({ color: colores[i] }); a.position.x = X_AUTO; scene.add(a); autos.push(a);
    // Auditor v1: «no hay nada que diga app de viajes». Un pin sobre cada auto desde el cuadro 0.
    const pin = pinViaje(); scene.add(pin); pines.push(pin);
  }
  // Auditor v6 (1.83-1.97: «salen de cuadro en 4 cuadros, se esfuman»): arrancan
  // de a uno (el blanco, el de adelante, primero) y aceleran más suave; cada uno
  // tarda ~0.5 s en salir por la derecha y el último lo tapa la van que llega.
  // El rojo (el de atrás, en el camino de la van) sale primero y se cambia de
  // carril antes de que llegue la van (no se tocan: medido cuadro a cuadro).
  const T_SALE = [1.6, 1.64, 1.5], A_SALE = [9, 14, 15];
  const zAuto = (i, t) => (t < T_SALE[i] ? zc[i] - 20 * Math.max(0, 0.85 + 0.15 * i - t) ** 2 : zc[i] + A_SALE[i] * (t - T_SALE[i]) ** 2);
  // Al irse se pasan al carril de enfrente y salen por la derecha del cuadro
  // (antes pasaban enormes por abajo, tapando al grupo).
  const xAuto = (i, t) => X_AUTO + 7.2 * E.inOut(clamp((zAuto(i, t) - zc[i]) / 4.5));
  const gaviotas = [0, 1, 2].map((j) => { const g = gaviota(j * 2); g.scale.setScalar(0.9); scene.add(g); return g; });
  // La van.
  const v = sprinter(); v.position.x = X_VAN; scene.add(v);
  const zVan = (t) => (t < V_STOP ? Z_VAN - 40 * (V_STOP - t) ** 2 : Z_VAN);
  // Los diez amigos: [i, desde, hasta, caminar t0..t1, gesto, giro al final]
  const G10 = [
    // Auditor v3 (1.9-2.4: el subtítulo le tapaba la cara): la de coral se
    // queda más atrás (z 3.2 en vez de 4.3), su cara queda arriba de y 1380.
    [0, [-6.0, 1.6], [-6.0, 3.2], [0.55, 1.3], "no"],
    [3, [-7.3, 1.0], [-7.4, 3.7], [0.6, 1.45], "tel"],
    [6, [-8.5, 1.9], [-8.6, 4.8], [0.5, 1.35], "llama"],
    [2, [-6.3, -0.4], null, null, "hombros", "yay"],
    [5, [-7.6, -0.9], null, null, "rasca", "señala"],
    [7, [-8.8, -0.2], null, null, "reloj", "aplaude"],
    [9, [-6.1, -2.3], null, null, "señala", "puño"],
    [1, [-7.2, -2.8], [-7.0, -6.8], [0.55, 1.45], "niega", "saluda"],
    [4, [-8.5, -2.0], [-8.4, -6.2], [0.6, 1.5], "hombros", "yay"],
    [8, [-6.6, -4.0], [-6.0, -8.0], [0.5, 1.4], "palmas", "señala"],
  ];
  const gente = G10.map(([i, a, b, w, gesto, reac]) => {
    const m = amigo(i); scene.add(m);
    const d = { m, i, a, b, w, gesto, reac };
    if (b) {
      if ([0, 4, 6, 8].includes(i)) { const bo = bolsa([MIA.amarillo, MIA.menta, MIA.coral, "#b98cff"][[0, 4, 6, 8].indexOf(i)]); m.userData.arms[-1].hand.add(bo); d.bolsa = bo; }
      else m.userData.spine.add(mochila(i === 1 ? MIA.coral : MIA.amarillo));
    }
    if (gesto === "tel") { const c = celular(); c.position.set(0.02, -0.12, 0.06); c.rotation.set(-0.3, 0, 0); m.userData.arms[1].hand.add(c); }
    return d;
  });
  for (const [x, z, col] of [[-5.5, 0.15, MIA.coral], [-8.2, 0.75, MIA.menta], [-5.35, -2.9, MIA.amarillo]]) { const mm = maleta(col); mm.position.set(x, Y_ACERA, z); mm.rotation.y = 0.4; scene.add(mm); }

  // Auditor v6 (0.033-0.067, grave): la cámara arranca pegada al toldo turquesa
  // del edificio de la esquina (x −14.9, z 16) y lo atraviesa en los cuadros 1
  // y 2 (triángulo verde agua abajo a la izquierda). Ese toldo queda siempre
  // detrás o al costado de la cámara: se esconde todo lo de la ciudad que pase a
  // menos de 0.4 del recorrido de la cámara en 0–1.4 s (solo ese toldo).
  {
    mundo.updateMatrixWorld(true);
    const camIni = (t) => new THREE.Vector3(...key(t, [[0, [-8.8, 4.5, 20.5]], [1.4, [-8.0, 4.7, 18.0], E.lin]]));
    const ruta = Array.from({ length: 43 }, (_, j) => camIni(j / 30)), caja = new THREE.Box3();
    mundo.traverse((o) => { if (o.isMesh && ruta.some((c) => caja.setFromObject(o).distanceToPoint(c) < 0.4)) o.visible = false; });
  }
  window.__dbgG = { scene, camera, THREE, autos, v }; // DBG-A7
  return {
    scene, camera, bloom: 0.35,
    update(t) {
      // Cámara (auditor v1: de arriba los autos parecían ladrillos). Empieza
      // baja, desde la acera y de tres cuartos: se ven las ruedas, los vidrios y
      // el grupo. Cuando los autos se van sube un poco y en 2.3–3.0 baja hacia la
      // puerta corrediza, por encima de las cabezas, para verla abrirse.
      const pos = key(t, [[0, [-8.8, 4.5, 20.5]], [1.4, [-8.0, 4.7, 18.0], E.lin], [2.3, [-7.6, 6.6, 13.4]], [2.95, [-8.4, 6.7, 9.6]]]);
      // Auditor v6 (2.2-2.8: los dos titulares tapaban el techo de la van al
      // llegar): la mira sube y la van baja en el cuadro, con el techo debajo de
      // «DON'T BOOK 3 UBERS».
      const tg = key(t, [[0, [-4.0, 1.4, -1.0]], [1.4, [-4.4, 1.4, -1.4], E.lin], [2.3, [-4.3, 2.3, -1.8]], [2.95, [-4.0, 2.0, -1.5]]]);
      look(camera, pos, tg);
      for (let i = 0; i < 3; i++) {
        const z = zAuto(i, t), x = xAuto(i, t);
        autos[i].position.set(x, 0, z); autos[i].userData.rodar(z);
        autos[i].rotation.y = Math.atan2(xAuto(i, t + 0.02) - x, Math.max(1e-4, zAuto(i, t + 0.02) - z));
        autos[i].visible = z < 24;
        // pin: flota 0.5 sobre el techo desde el cuadro 0 y se apaga cuando el auto se va (1.5–1.7)
        const kp = 1 - seg(t, 1.5, 1.7, E.in);
        pines[i].position.set(x, 2.45 + 0.06 * Math.sin(t * 5 + i * 2), z);
        pines[i].scale.setScalar(Math.max(0.001, kp)); pines[i].visible = kp > 0.01;
        pines[i].rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
      }
      gaviotas.forEach((g, j) => { g.position.set(-14 + t * 3.2 + j * 1.6, 17 + j * 0.9 + Math.sin(t * 1.3 + j) * 0.3, -22 - j * 2.5); g.rotation.set(0, PI / 2 - 0.3, Math.sin(t * 1.1 + j) * 0.15); g.userData.aletear(t); });
      const zv = zVan(t); v.position.z = zv; v.userData.rodar(zv); v.visible = zv > -110;
      // cabeceo al frenar: la trompa baja 3 cm y vuelve (giro sobre las ruedas, sin hundirlas)
      const fr = t > V_STOP ? Math.sin(clamp((t - V_STOP) / 0.3) * PI) * 0.012 : 0; v.rotation.x = fr; v.position.y = 0;
      // Auditor v1: la puerta se ve abrirse entre 2.6 y 2.9 (suena en 2.78): sale 2.52–2.6 y corre hasta 2.86.
      v.userData.abrirPuerta(seg(t, 2.52, 2.86, E.lin) * 0.95);
      for (const d of gente) {
        const { m, a, b, w, gesto, reac, i } = d;
        let x = a[0], z = a[1], turn = 0.75, p = {};
        if (b) {
          const k = clamp((t - w[0]) / (w[1] - w[0]));
          x = lerp(a[0], b[0], k); z = lerp(a[1], b[1], k);
          const dirA = Math.atan2(b[0] - a[0], b[1] - a[1]);
          if (k > 0 && k < 1) { turn = dirA; Object.assign(p, walk((t - w[0]) * 1.6, 1)); }
          else if (k >= 1) turn = lerp(dirA, b[1] > a[1] ? 0.9 : 2.0, seg(t, w[1], w[1] + 0.35));
          else turn = lerp(0.75, dirA, seg(t, w[0] - 0.25, w[0]));
          const W2 = VUELTA[i];
          if (W2 && t > W2[1][0] - 0.2) {
            const [c, [u0, u1]] = W2, k2 = clamp((t - u0) / (u1 - u0)), dirB = Math.atan2(c[0] - b[0], c[1] - b[1]);
            x = lerp(b[0], c[0], k2); z = lerp(b[1], c[1], k2);
            if (k2 <= 0) turn = lerp(turn, dirB, seg(t, u0 - 0.2, u0));
            else if (k2 < 1) { turn = dirB; Object.assign(p, walk((t - u0) * 1.7, 1)); }
            else turn = lerp(dirB, 1.4, seg(t, u1, u1 + 0.3));
          }
        }
        m.position.set(x, Y_ACERA, z);
        Object.assign(p, vida(t, i));
        // mirar: a los autos que llegan, luego a su auto, a los que se van y a la van
        let objetivo = Math.atan2(X_AUTO - x, zAuto(1, t) - z);
        if (t > 1.6 && t < 2.3) objetivo = Math.atan2(X_AUTO - x, Math.min(zAuto(i % 3, t), 30) - z);
        if (t >= 2.3) objetivo = Math.atan2(X_VAN - x, Math.max(zv, -40) + 1 - z);
        p.look = cuello(turn, objetivo, 0.9) + 0.15 * Math.sin(t * 2.3 + i);
        const kg = seg(t, 1.15, 1.45) * (1 - seg(t, 2.35, 2.65));
        if (gesto === "tel") { p.shRx = -1.0 * kg - 0.05; p.elR = -1.5 * kg - 0.15; p.shRz = 0.12 - 0.3 * kg; p.nod = 0.35 * kg; p.look = (p.look ?? 0) * (1 - kg); }
        if (gesto === "rasca") { p.shRx = -1.9 * kg; p.shRz = 0.12 + 0.55 * kg; p.elR = -0.15 - 1.95 * kg + 0.12 * Math.sin(t * 22) * kg; p.cock = 0.15 * kg; }
        if (gesto === "hombros") { const k2 = kg * (0.6 + 0.4 * Math.sin(t * 6)); p.shLz = 0.12 + 0.45 * k2; p.shRz = 0.12 + 0.45 * k2; p.elL = -0.15 - 1.2 * k2; p.elR = -0.15 - 1.2 * k2; p.shLy = 0.6 * k2; p.shRy = -0.6 * k2; p.cock = 0.2 * k2; }
        if (gesto === "mira") p.look += 0.35 * Math.sin(t * 3.1 + i) * kg;
        // Nadie quieto: respira y pasa el peso de un pie al otro.
        p.lean = 0.035 * Math.sin(t * 1.6 + i * 1.7); p.side = 0.03 * Math.sin(t * 1.25 + i);
        if (gesto === "llama") {
          // 1.6 a 2.4: levanta el brazo y lo agita hacia los autos que se van («¡espera!»).
          const kl = seg(t, 1.55, 1.75) * (1 - seg(t, 2.3, 2.55));
          p.shRx = -2.6 * kl; p.shRz = 0.12 + (0.35 + 0.3 * Math.sin(t * 13)) * kl; p.elR = -0.15 - 0.3 * kl; p.tilt = -0.06 * kl;
        }
        if (gesto === "reloj") {
          // mira el reloj de la muñeca izquierda: antebrazo al frente, la cabeza baja.
          p.shLx = -0.75 * kg; p.shLz = 0.12 - 0.05 * kg; p.elL = -0.15 - 1.45 * kg; p.shLy = 0.5 * kg;
          p.nod = 0.4 * kg; p.look = lerp(p.look, 0.25, kg);
        }
        if (gesto === "señala") {
          // señala a los autos que se van con el brazo estirado.
          const ks = seg(t, 1.6, 1.8) * (1 - seg(t, 2.35, 2.6));
          p.shRx = -1.45 * ks; p.shRy = -0.25 * ks; p.elR = -0.15 - 0.05 * ks;
          m.userData.dedos[1](0.35 + 0.65 * ks);
          const ind = m.userData.arms[1].hand.children[5]; if (ks > 0.5 && ind) { ind.rotation.set(0, 0, -0.1); ind.children[1]?.rotation.set(0, 0, -0.12); }
        }
        if (gesto === "niega") { p.look = lerp(p.look, 0.45 * Math.sin(t * 11), kg); p.nod = -0.08 * kg; }
        if (gesto === "palmas") {
          // «¿y ahora qué?»: las dos palmas arriba, hacia afuera.
          const k2 = kg * (0.85 + 0.15 * Math.sin(t * 5));
          p.shLx = -0.55 * k2; p.shRx = -0.55 * k2; p.shLz = 0.12 + 0.4 * k2; p.shRz = 0.12 + 0.4 * k2; p.elL = -0.15 - 0.9 * k2; p.elR = -0.15 - 0.9 * k2; p.cock = -0.15 * k2;
        }
        // 2.6 a 3.0: llega la van y cada uno reacciona distinto.
        const kv = seg(t, 2.5, 2.72);
        if (kv > 0 && reac) {
          const f = Math.sin(t * 12 + i);
          if (reac === "yay") { p.shLx = -2.7 * kv; p.shRx = -2.7 * kv; p.shLz = 0.12 + 0.45 * kv; p.shRz = 0.12 + 0.45 * kv; p.elL = -0.2; p.elR = -0.2; p.y = 0.12 * kv * Math.max(0, Math.sin((t - 2.5) * 14)); p.nod = -0.15 * kv; }
          if (reac === "señala") { p.shRx = -1.5 * kv; p.shRy = 0.2 * kv; p.elR = -0.1; m.userData.dedos[1](0.35 + 0.65 * kv); const ind = m.userData.arms[1].hand.children[5]; if (kv > 0.5 && ind) { ind.rotation.set(0, 0, -0.1); ind.children[1]?.rotation.set(0, 0, -0.12); } }
          if (reac === "aplaude") { const c = 0.5 + 0.5 * Math.sin(t * 26); p.shLx = -1.25 * kv; p.shRx = -1.25 * kv; p.elL = -0.7 * kv; p.elR = -0.7 * kv; p.shLz = 0.12 - (0.45 - 0.12 * c) * kv; p.shRz = 0.12 - (0.45 - 0.12 * c) * kv; p.shLy = 0; p.shRy = 0; p.nod = 0; }
          if (reac === "puño") { p.shRx = -2.5 * kv; p.shRz = 0.25 * kv; p.elR = -0.9 * kv - 0.4 * kv * (0.5 + 0.5 * f); p.y = 0.05 * kv * Math.max(0, f); m.userData.dedos[1](1 * kv); }
          if (reac === "saluda") { p.shRx = -2.55 * kv; p.shRz = 0.12 + (0.4 + 0.3 * f) * kv; p.elR = -0.35 * kv; }
          p.lean *= 1 - kv; p.side *= 1 - kv;
        }
        if (gesto === "no") {
          // 1.6 a 2.6: niega con el dedo mirando a la cámara.
          const kn = seg(t, 1.6, 1.8) * (1 - seg(t, 2.0, 2.2));
          turn = lerp(turn, 0.15, kn);
          p.shRx = -1.05 * kn; p.shRz = 0.12 + 0.1 * kn; p.elR = -0.15 - 1.75 * kn; p.shRy = 0.35 * Math.sin(t * 16) * kn;
          p.look = lerp(p.look, 0.1, kn); p.cock = 0.12 * Math.sin(t * 16) * kn;
          m.userData.dedos[1](0.35 + 0.65 * kn);
          const ind = m.userData.arms[1].hand.children[5]; if (kn > 0.5) { ind.rotation.set(0, 0, -0.1); ind.children[1].rotation.set(0, 0, -0.12); }
        }
        if (t > 2.6) { p.smile = 1.25; p.brow = 0.03; }
        p.turn = turn;
        m.pose(p);
        if (d.bolsa) d.bolsa.rotation.x = -(p.shLx ?? 0) - (p.elL ?? -0.15);
      }
    },
  };
}

// ================================================================ 2 · vanentera
export async function vanentera() {
  const st = escenario({ sombra: 16 });
  const { scene, camera } = st;
  ciudad(scene, [-48, 0, 48]);
  const v = sprinter(); v.position.set(X_VAN, 0, Z_VAN); scene.add(v);
  volanteCerca(v);
  interiorCalido(v);
  const globos = fiesta(v);
  // Luz cálida de día adentro (relleno suave) y un toque coral al fondo.
  for (const [z, c, i_] of [[1.0, "#fff1dc", 9], [-1.5, "#fff4e6", 8], [-3.9, "#ffd2bf", 5]]) { const l = new THREE.PointLight(c, i_, 7, 1.3); l.position.set(0, 3.2, z); v.add(l); }
  const techo = v.userData.partes.techo;
  sinCopiloto(v);
  // Auditor v3 (5.2-5.6: la cámara se metía entre los respaldos y había un
  // cuadro crema casi vacío): la cámara se queda en el pasillo de la fila 1
  // (el hueco frente a la puerta, sin asiento), y el paso a la vista de arriba
  // es un solo movimiento: el techo salta hacia arriba (5.3-5.75) y la cámara
  // sube por el hueco hasta el plano de 3/4 de «grupo» (6.35). Sin velo.
  const W = (x, y, z) => new THREE.Vector3(x + X_VAN, y, z + Z_VAN); // coordenadas de la van → mundo
  const T_SUBE = 5.4;
  return {
    scene, camera, bloom: 0.5,
    update(t) {
      v.userData.abrirPuerta(0.95 + 0.05 * seg(t, 3.0, 3.3));
      globos(t);
      // Recorrido: puerta (3.0) → adentro, en el pasillo, mirando atrás (3.75)
      // → avanza despacio junto a la puerta, alto (bajo el techo), sin llegar a
      // la fila 1 (respaldo en z −0.37; la cámara no pasa de z 1.05).
      // Auditor v6 (5.2-5.7: la cámara rozaba el respaldo más cercano, que
      // llenaba la cuarta parte de abajo a la derecha): se queda más atrás y más
      // pegada a la puerta, y sube más; el respaldo queda lejos y chico.
      const kin = key(t, [[3.0, [-5.4, 3.2, 2.9]], [3.75, [-1.35, 3.1, 1.75]], [T_SUBE, [-1.3, 3.5, 1.6], E.inOut]]);
      const tin = key(t, [[3.0, [0.2, 1.8, 0.7]], [3.75, [0.3, 1.4, -3.2]], [T_SUBE, [-0.2, 1.2, -3.7], E.inOut]]);
      const fin = key(t, [[3.0, 44], [3.75, 60], [T_SUBE, 58]]);
      // Subida: del pasillo al plano aéreo (con la deriva final hasta 7.0).
      const ks = seg(t, T_SUBE, 6.35, E.inOut);
      const kd = seg(t, 6.35, 7.2, E.lin);
      const PA = [AEREA.P[0] + 0.25 * (1 - kd), AEREA.P[1] + 0.5 * (1 - kd), AEREA.P[2] + 0.2 * (1 - kd)];
      const P = [0, 1, 2].map((j) => lerp(kin[j], PA[j], ks));
      const T = [0, 1, 2].map((j) => lerp(tin[j], AEREA.T[j], ks));
      camera.fov = lerp(fin, AEREA.fov, ks);
      camera.up.set(0, 1, 0);
      camera.updateProjectionMatrix();
      camera.position.copy(W(...P)); camera.lookAt(W(...T));
      // El techo sale disparado hacia arriba y un poco atrás, girando: siempre
      // por encima de la cámara (que sube más despacio) y fuera de cuadro en 5.8.
      const kt = seg(t, 5.3, 5.8, E.in);
      techo.position.set(0, 26 * kt, -3 * kt);
      techo.rotation.set(-0.35 * kt, 0, 0.12 * kt);
      techo.visible = kt < 0.999;
    },
  };
}

// ================================================================ 3 · grupo
export async function grupo() {
  const st = escenario({ sombra: 14, keyPos: [10, 24, 8] });
  const { scene, camera } = st;
  const P = 48, { mundo } = ciudad(scene, [-48, 0, 48, 96, 144], P);
  const v = sprinter(); v.position.set(X_VAN, 0, 0); scene.add(v);
  volanteCerca(v); interiorCalido(v, { ventanas: false }); parabrisasClaro(v); // ventanas oscuras como la van de afuera: de arriba se lee la van cerrada sin techo, no una jaula
  // Volante un poco más bajo y adelante: en el primer plano del saludo no roza la cara.
  v.userData.volante.position.set(1.1, 1.92, 2.2); v.userData.volante.rotation.x = -0.8;
  const globos = fiesta(v);
  sinCopiloto(v);
  const techo = v.userData.partes.techo;
  const luz = new THREE.PointLight("#fff1dc", 7, 9, 1.6); luz.position.set(0, 3.3, -1.0); v.add(luz);
  const luzCh = new THREE.PointLight("#ffe6cc", 2.2, 3, 1.5); luzCh.position.set(-0.2, 3.1, 0.9); v.add(luzCh);
  // Relleno cálido delante de la cara del chofer (con las ventanas oscuras la cabina quedaba en sombra).
  const luzCara = new THREE.PointLight("#ffe2c4", 3.2, 2.6, 1.5); luzCara.position.set(0.7, 3.15, 2.45); v.add(luzCara);
  // Los diez sentados en los asientos 2..11; el chofer en el 0.
  const amigos = [];
  // Auditor v3 (7.0-8.3, grave): desde arriba cada cabeza medía 1/3 del ancho
  // de la van. Los muñecos tienen cabeza de juguete (0.92 de ancho con el pelo
  // ~1.0); en este plano van al 86 % y la cabeza al 60 %: cabeza ≈ 0.52-0.55, 1/6
  // del ancho de adentro (3.4); medido en el cuadro de 7.75: 1/6. Las caderas siguen apoyadas en el asiento.
  const SG = 0.86, SC = 0.6;
  for (let i = 0; i < 10; i++) {
    const m = amigo(i); const p = sentar(m, v, i + 2); amigos.push({ m, p, i });
    m.scale.setScalar(SG); m.userData.head.scale.setScalar(SC); m.position.y += 0.62 * (1 - SG);
  }
  // Celulares: uno saca foto al grupo, otra se toma una selfie.
  for (const i of [0, 9]) { const c = celular(); c.position.set(0.02, -0.13, 0.07); c.rotation.set(-0.2, 0, 0); amigos[i].m.userData.arms[1].hand.add(c); }
  const flash = mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }), false);
  amigos[0].m.userData.arms[1].hand.add(flash); flash.position.set(0.02, -0.13, 0.12);
  // El chofer a la misma escala que los pasajeros de este plano (si no, de
  // arriba y en su primer plano su cabeza se veía el doble que las de atrás).
  const ch = chofer(); const pc = sentar(ch, v, 0, { bend: 0.12 });
  ch.scale.setScalar(SG); ch.userData.head.scale.setScalar(SC); ch.position.y += 0.62 * (1 - SG);
  scene.updateMatrixWorld(true);
  // Manos al volante (mundo): el aro del volante a los lados.
  const vol = v.userData.volante; vol.updateMatrixWorld(true);
  // Agarre: la mano sobre el aro (radio 0.34), del lado del chofer, con la
  // palma hacia el centro del volante; así el aro no le cruza el antebrazo.
  const centroVol = vol.localToWorld(new THREE.Vector3());
  const agarre = (s) => { const o = vol.localToWorld(new THREE.Vector3(s * 0.37, -0.04, -0.09)); return [o, centroVol.clone().sub(o).normalize()]; };
  for (const s of [-1, 1]) alcanzar(ch, s, ...agarre(s), pc, { wN: 0.3 });
  for (const s of [-1, 1]) ch.userData.dedos[s](0.85);
  const poseManejo = { ...pc };
  // Saludo (auditor v1: la palma le tapaba el ojo y el volante le cruzaba el
  // brazo). Ahora mira a la cámara, que está afuera, delante del parabrisas,
  // y la mano libre sube al lado de la cabeza, a 0.3 de la cara como mínimo:
  // dos poses calculadas (mano afuera-arriba y más afuera) entre las que se
  // mece. La mano derecha se vuelve a poner en el volante con la pose nueva.
  const CAM_CH = [-0.2, 3.95, 5.7];                       // cámara del saludo (coordenadas de la van)
  const camChW = new THREE.Vector3(CAM_CH[0] + X_VAN, CAM_CH[1], CAM_CH[2]);
  const poseMira = { ...poseManejo, twist: -0.12, nod: -0.05 };
  ch.pose(poseMira); scene.updateMatrixWorld(true);
  const cabeza = ch.userData.head.getWorldPosition(new THREE.Vector3());
  poseMira.look = cuello(-0.12, Math.atan2(camChW.x - cabeza.x, camChW.z - cabeza.z), 0.8);
  alcanzar(ch, 1, ...agarre(1), poseMira, { wN: 0.3 });
  const palmaACam = (o) => camChW.clone().sub(o).normalize();
  const saludo = [[-0.82, 0.48, 0.2], [-1.02, 0.36, 0.24]].map(([dx, dy, dz]) => {
    const q = { ...poseMira }, o = cabeza.clone().add(new THREE.Vector3(dx, dy, dz));
    const err = alcanzar(ch, -1, o, palmaACam(o), q, { wN: 0.4 });
    return { q, err };
  });
  ch.pose(poseManejo); scene.updateMatrixWorld(true);
  const T_CH = cabeza.clone();
  // Tablero (auditor v3, 10.0-11.0: «parece un parlante morado»): gris
  // carbón como un tablero de van, con la pantalla del centro (mapa con la
  // ruta), dos rejillas finas, la guantera y la franja turquesa de la marca.
  const texTab = canvasTex(1024, 232, (g, w, h) => {
    g.fillStyle = "#34323b"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a2830"; g.fillRect(0, h - 40, w, 40);
    g.fillStyle = MIA.turquesa; g.fillRect(0, 0, w, 12);
    for (const x of [70, 880]) {
      g.fillStyle = "#1e1d23"; g.fillRect(x, 40, 90, 60);
      g.fillStyle = "#4a4853"; for (let k = 0; k < 5; k++) g.fillRect(x + 4, 46 + k * 11, 82, 4);
    }
    g.fillStyle = "#121219"; g.fillRect(330, 28, 300, 130);
    g.fillStyle = "#cfe8f0"; g.fillRect(340, 36, 280, 114);
    g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.beginPath(); g.moveTo(340, 120); g.lineTo(450, 96); g.lineTo(520, 128); g.lineTo(620, 70); g.stroke();
    g.strokeStyle = MIA.magenta; g.lineWidth = 6; g.beginPath(); g.moveTo(360, 116); g.lineTo(450, 96); g.lineTo(520, 128); g.lineTo(590, 88); g.stroke();
    g.fillStyle = MIA.coral; g.beginPath(); g.arc(590, 86, 10, 0, PI * 2); g.fill();
    g.strokeStyle = "#24232a"; g.lineWidth = 5; g.strokeRect(200, 120, 110, 60);
    g.fillStyle = "#7d7a88"; for (let k = 0; k < 4; k++) g.fillRect(660 + k * 42, 130, 28, 16);
  });
  const frenteTab = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshStandardMaterial({ map: texTab, roughness: 0.75 }));
  frenteTab.position.set(-0.45, 1.9, 2.595); frenteTab.rotation.y = PI; v.add(frenteTab);
  // El tablero y la cabina de esta van en gris carbón (el material es de esta
  // instancia, lo crea interiorCalido), y un espejo retrovisor colgado del
  // techo: con el chofer de espaldas en la esquina se lee «adentro de la van».
  v.userData.partes.frente.traverse((o) => { if (o.isMesh && o.material.color && o.material.color.getHex() === 0x3a3046) o.material.color.set("#3d3c45"); });
  const espejo = at(new THREE.Group(), 0.3, 3.22, 2.8); v.add(espejo);
  espejo.add(mesh(G.box(0.62, 0.2, 0.06, 0.03), mat("#1f1f25", { r: 0.5 }), false));
  espejo.add(at(mesh(G.box(0.55, 0.14, 0.01, 0.005), mat("#86aebf", { r: 0.15, m: 0.5 }), false), 0, 0, -0.032));
  espejo.add(at(mesh(G.cyl(0.025, 0.025, 0.4, 8), mat("#1f1f25", { r: 0.5 }), false), 0, 0.28, 0.05));
  const fla = flamenco(); fla.scale.setScalar(0.12); fla.position.set(-0.9, 2.15, 2.85); fla.rotation.y = PI + 0.5; v.add(fla);
  // Reloj de juguete sobre el tablero, del lado del copiloto y mirando hacia
  // adelante: 17 cm reales (el reloj del kit, 0.26 de ancho), más chico
  // que el volante. Auditor v4 (9.8-10.9: medía ~90 px): en el plano de
  // «7 HOURS» la cámara está afuera, delante del parabrisas y baja, con el
  // reloj cerca (≈ 300 px) y el chofer entero detrás, manejando.
  // Auditor v5 (9.7-11.0: «flota delante del tablero, sin apoyo ni sombra, y
  // tapa la mano del chofer»): de pie sobre la cara de arriba del tablero
  // (y 2.15, de z 2.6 a 3.3) con una base de goma y su sombra de contacto, y
  // corrido hacia el copiloto (x 0.05): la mano derecha del chofer en el
  // volante queda libre a su derecha. Mira a la cámara del plano.
  // Auditor v6 (9.8-10.9: el reloj medía lo mismo que la cabeza del chofer,
  // ~190 px): al 60 % (≈ 115 px), un despertador de mesa al lado de la cabeza.
  const REL = [0.05, 2.15, 3.0], S_REL = 0.6;
  const rel = reloj(); rel.scale.setScalar(S_REL); rel.position.set(...REL); rel.rotation.y = -0.22; v.add(rel);
  rel.add(at(mesh(G.box(0.24, 0.016, 0.1, 0.008), mat("#2a2730", { r: 0.8 }), false), 0, 0.008, 0)); // base de goma bajo las patas
  const texSombra = canvasTex(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,0.95)"); gr.addColorStop(0.6, "rgba(0,0,0,0.7)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const sombraRel = mesh(new THREE.PlaneGeometry(0.44, 0.2), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, opacity: 0.9 }), false);
  sombraRel.rotation.set(-PI / 2, 0, -0.22); sombraRel.position.set(REL[0], REL[1] + 0.004, REL[2]); sombraRel.castShadow = false; sombraRel.receiveShadow = false; v.add(sombraRel);
  rel.visible = false; sombraRel.visible = false;
  // Calle viva: autos que vienen por el otro carril y gente en las aceras.
  const VEL = 13;
  const contra = [["#ffd75e", 0], ["#7fe8c8", 41], ["#ff8a6b", 83]].map(([c, o]) => { const a = sedan({ color: c }); a.rotation.y = PI; a.position.x = 2.3; scene.add(a); return { a, o }; });
  const r = prng(91);
  const paseantes = [];
  for (let k = 0; k < 8; k++) {
    const lado = k % 2 ? 1 : -1;
    const m = toyPaseante(k); mundo.add(m);
    paseantes.push({ m, lado, z0: -20 + k * 23 + r() * 6, dir: r() < 0.5 ? 1 : -1, x: lado * (CALLE_A / 2 + 1.6 + r() * 2.2), f: 1.4 + r() * 0.4 });
  }
  const gaviotas = [0, 1, 2].map((j) => { const g = gaviota(j * 3); scene.add(g); return g; });
  // Cómo festeja cada uno (de arriba se lee por la silueta de los brazos).
  scene.add(camera);
  // Corte al reloj cuando entra el titular «7 HOURS» (index.html, 9.75): así
  // «LOCAL DRIVER» ya no queda en fantasma sobre el reloj.
  const T_RELOJ = 9.75;
  // Auditor v5 (7.0-8.4, 7.9: la mano del de azul quedaba dentro de la pared
  // derecha). Ninguna mano sale de la cabina: si una mano pasa del límite
  // (cara de adentro de la pared en ±1.65, ±1.70 a la altura de las ventanas;
  // la mano mide ~0.06 de radio: el centro hasta ±1.53), ese brazo va hacia
  // arriba y recto, un poco hacia adentro (si se cierra el hombro, la mano le
  // cae sobre la cabeza): lo justo, buscado por bisección, así el movimiento
  // sigue siendo continuo.
  const _h = new THREE.Vector3();
  const manoX = (m, s) => { m.updateMatrixWorld(true); return v.worldToLocal(m.userData.arms[s].hand.getWorldPosition(_h)); };
  const limite = () => 1.53;
  const dentroDeLaVan = (m, q) => {
    for (const s of [-1, 1]) {
      const h = manoX(m, s);
      if (Math.abs(h.x) <= limite(h.y)) continue;
      const n = s < 0 ? "L" : "R", K = ["sh" + n + "x", "sh" + n + "y", "sh" + n + "z", "el" + n];
      const de = K.map((k) => q[k] ?? 0), a_ = [-2.9, 0, -0.3, -0.15]; // brazo arriba, recto, un poco hacia adentro
      const prueba = (f) => { K.forEach((k, j) => { q[k] = lerp(de[j], a_[j], f); }); m.pose(q); const c = manoX(m, s); return Math.abs(c.x) <= limite(c.y); };
      let a = 0, b = 1;
      if (prueba(1)) { for (let it = 0; it < 10; it++) { const f = (a + b) / 2; if (prueba(f)) b = f; else a = f; } }
      prueba(b);
    }
  };
  const FIESTA = ["foto", "baila", "V", "aplaude", "puño", "V2", "saluda", "concierto", "aplaudeArriba", "selfie"];
  window.__dbgGrupo = { v, amigos }; // DBG-A7
  const DESF = [0, 0.1, 0.05, 0.13, 0.07, 0.03, 0.12, 0.08, 0.02, 0.1]; // segundos (0-4 cuadros)
  return {
    scene, camera, bloom: 0.45,
    update(t) {
      const d = VEL * (t - 7);
      mundo.position.z = -(((d % P) + P) % P);
      v.userData.rodar(d); v.position.y = 0.012 * Math.sin(t * 9) * Math.sin(t * 3.3);
      globos(t);
      for (const { a, o } of contra) { const z = 70 - (((t - 7) * (VEL + 9) + o) % 125); a.position.z = z; a.userData.rodar(-z); }
      for (const q of paseantes) {
        const zl = q.z0 + q.dir * 1.6 * (t - 7);
        q.m.position.set(q.x, Y_ACERA, zl - mundo.position.z > 120 ? zl - 240 : zl);
        q.m.pose({ ...walk((t - 7) * q.f + q.z0, 1), turn: q.dir > 0 ? 0 : PI, blink: blinkAt(t, q.z0), smile: 1 });
      }
      gaviotas.forEach((g, j) => { g.position.set(-6 + j * 2.2 + Math.sin(t * 0.7 + j) * 1.5, 9.5 + j * 0.8 + Math.sin(t * 1.4 + j) * 0.4, 30 - (t - 7) * 3 + j * 3); g.rotation.set(0, PI + 0.2, Math.sin(t + j) * 0.2); g.userData.aletear(t); });
      // Beat 1 (7.0–8.3): festejan, cada uno a su manera.
      // Auditor v6 (7.0-8.6: «los diez levantan los brazos igual y a la vez»):
      // cada uno arranca con 0 a 4 cuadros de desfase, a su velocidad, y baja
      // antes del corte de 8.6; el cuerpo se gira un poco distinto en cada uno.
      for (const { m, p, i } of amigos) {
        const q = { ...p, ...vida(t, i), smile: 1.3 };
        const f = Math.sin(t * (7 + (i % 3)) + i * 0.9), f2 = Math.sin(t * 4.5 + i);
        const del = DESF[i], k = seg(t, 7.0 + del, 7.22 + del + 0.04 * (i % 3)) * (1 - seg(t, 8.1 + del * 0.5, 8.45 + del * 0.5)), tipo = FIESTA[i];
        q.look = 0.35 * Math.sin(t * 1.9 + i * 1.3) * (1 - k);
        q.nod = 0.04 * Math.sin(t * 2 + i);
        if (tipo === "foto") { q.shRx = lerp(p.shRx, -2.35, k); q.shRz = lerp(0.08, 0.3, k); q.elR = lerp(p.elR, -0.7, k); q.shRy = -0.3 * k; q.nod = -0.2 * k; q.look = 0.35 * k; q.cock = 0.15 * k; }
        if (tipo === "selfie") { q.shRx = lerp(p.shRx, -2.0, k); q.shRz = lerp(0.08, 0.55, k); q.shRy = 0.35 * k; q.elR = lerp(p.elR, -1.0, k); q.cock = 0.2 * k; q.look = 0.45 * k; q.smile = 1.5; q.smileW = 1.2; }
        if (tipo === "baila") { const a = f > 0 ? 1 : -1; q.shLx = lerp(p.shLx, -1.6 - 0.6 * f, k); q.shRx = lerp(p.shRx, -1.6 + 0.6 * f, k); q.shLz = lerp(0.08, 0.28, k); q.shRz = lerp(0.08, 0.28, k); q.elL = lerp(p.elL, -1.5, k); q.elR = lerp(p.elR, -1.5, k); q.side = 0.16 * f * k; q.cock = -0.15 * f * k; q.nod = 0.12 * Math.abs(f) * k; }
        // Auditor v5: la foto, el baile, el saludo y el concierto se abren menos
        // (la mano con el teléfono se metía en el asiento del de azul y dos manos
        // de la tercera fila se tocaban en el aire).
        // Auditor v3 (7.8: una mano tocaba la cara del vecino): los brazos que
        // festejan suben casi rectos, sin abrirse hacia el asiento de al lado.
        if (tipo === "V") { q.shLx = lerp(p.shLx, -2.75, k); q.shRx = lerp(p.shRx, -2.75, k); q.shLz = lerp(0.08, 0.32 + 0.08 * f, k); q.shRz = lerp(0.08, 0.32 - 0.08 * f, k); q.elL = lerp(p.elL, -0.2, k); q.elR = lerp(p.elR, -0.2, k); q.nod = -0.25 * k; }
        if (tipo === "V2") { q.shLx = lerp(p.shLx, -2.9, k); q.shRx = lerp(p.shRx, -2.9, k); q.shLz = lerp(0.08, 0.35, k); q.shRz = lerp(0.08, 0.35, k); q.elL = lerp(p.elL, -0.3, k); q.elR = lerp(p.elR, -0.3, k); q.nod = -0.3 * k; q.side = 0.1 * f2 * k; }
        if (tipo === "aplaude") { const c = 0.5 + 0.5 * Math.sin(t * 24 + i); q.shLx = lerp(p.shLx, -1.35, k); q.shRx = lerp(p.shRx, -1.35, k); q.elL = lerp(p.elL, -0.75, k); q.elR = lerp(p.elR, -0.75, k); q.shLz = lerp(0.08, -0.32 + 0.12 * c, k); q.shRz = lerp(0.08, -0.32 + 0.12 * c, k); q.nod = -0.1 * k; }
        if (tipo === "aplaudeArriba") { const c = 0.5 + 0.5 * Math.sin(t * 20 + i); q.shLx = lerp(p.shLx, -2.75, k); q.shRx = lerp(p.shRx, -2.75, k); q.elL = lerp(p.elL, -0.5, k); q.elR = lerp(p.elR, -0.5, k); q.shLz = lerp(0.08, -0.02 + 0.14 * c, k); q.shRz = lerp(0.08, -0.02 + 0.14 * c, k); q.nod = -0.2 * k; }
        if (tipo === "puño") { q.shRx = lerp(p.shRx, -2.6, k); q.shRz = lerp(0.08, 0.3, k); q.elR = lerp(p.elR, -0.6 - 0.7 * (0.5 + 0.5 * f), k); m.userData.dedos[1](0.35 + 0.65 * k); q.nod = -0.15 * k; }
        if (tipo === "saluda") { q.shRx = lerp(p.shRx, -2.75, k); q.shRz = lerp(0.08, 0.06 + 0.1 * f, k); q.elR = lerp(p.elR, -0.4, k); q.look = 0.3 * k; }
        // concierto: un solo brazo arriba que se mece (la otra mano queda en la rodilla).
        if (tipo === "concierto") { q.shRx = lerp(p.shRx, -2.6, k); q.shRz = lerp(0.08, 0.06 - 0.12 * f, k); q.elR = lerp(p.elR, -0.35, k); q.side = 0.1 * f * k; q.nod = -0.2 * k; q.cock = -0.12 * k; }
        q.twist = (q.twist ?? 0) + 0.07 * Math.sin(i * 2.3 + 0.5) * k;
        m.pose(q); m.userData.body.position.y = k * 0.04 * Math.max(0, f2);
        // El brazo del lado de la pared no se abre hacia ella (sube derecho o hacia adentro).
        const nP = m.position.x > 0.5 ? "R" : m.position.x < -0.5 ? "L" : null;
        if (nP && k > 0) { q["sh" + nP + "z"] = Math.min(q["sh" + nP + "z"] ?? 0, 0.1); q.side = clamp(q.side ?? 0, -0.06, 0.06); m.pose(q); }
        dentroDeLaVan(m, q);
      }
      flash.material.opacity = Math.max(0, 1 - Math.abs(t - 7.75) * 14) * 0.95;
      flash.scale.setScalar(1 + 1.2 * Math.max(0, 1 - Math.abs(t - 7.75) * 14)); flash.rotation.z = t * 6;
      // Beat 2 (8.3–9.6): el chofer se voltea, sonríe y saluda con la mano libre.
      // Beat 2 (8.3–9.6): mira a la cámara, sonríe y saluda con la mano libre al lado de la cabeza.
      const kc = seg(t, 8.62, 8.9) * (1 - seg(t, 9.6, 9.85));
      const ka = seg(t, 8.75, 9.05) * (1 - seg(t, 9.45, 9.7));
      const mec = 0.5 + 0.5 * Math.sin((t - 8.75) * 11);
      const q = { blink: blinkAt(t, 9), smile: 1 + 0.5 * kc, smileW: 1 + 0.15 * kc, brow: 0.03 * kc };
      for (const n of ["twist", "look", "nod", "shRx", "shRy", "shRz", "elR"]) q[n] = lerp(poseManejo[n] ?? 0, poseMira[n] ?? 0, kc);
      for (const n of ["shLx", "shLy", "shLz", "elL"]) {
        const base = lerp(poseManejo[n] ?? 0, poseMira[n] ?? 0, kc);
        q[n] = lerp(base, lerp(saludo[0].q[n], saludo[1].q[n], mec), ka);
      }
      for (const n of Object.keys(poseManejo)) if (!(n in q)) q[n] = poseManejo[n];
      q.cock = 0.06 * kc * Math.sin(t * 3);
      ch.pose(q); ch.userData.dedos[-1](0.85 - 0.85 * ka);
      // Reloj: de las 10 a las 5 (9.95–10.9, sobre «seven hours»); el sector
      // amarillo se llena detrás de la aguja de las horas.
      const kr = seg(t, 9.95, 10.9, E.inOut);
      rel.userData.hora.rotation.z = lerp(PI / 3, -5 * PI / 6, kr);
      rel.userData.min.rotation.z = -kr * 7 * PI * 2;
      rel.userData.barrer(kr);
      fla.rotation.z = 0.12 * Math.sin(t * 7); fla.rotation.x = 0.06 * Math.sin(t * 5.3);
      rel.position.y = REL[1] + (t > 10.9 ? Math.abs(Math.sin((t - 10.9) * 18)) * 0.025 * Math.max(0, 1 - (t - 10.9) * 5) : 0);
      rel.visible = t >= T_RELOJ; sombraRel.visible = rel.visible; // con el corte de cámara (antes asomaba 1 cuadro en el plano del saludo)
      { const alto = rel.position.y - REL[1]; sombraRel.scale.setScalar(S_REL * (1 - 6 * alto)); sombraRel.material.opacity = 0.9 * (1 - 12 * alto); }
      // Cámara (coordenadas de la van).
      // 7.0-8.6: el plano aéreo de 3/4 (el mismo con que termina «vanentera»),
      // con la van destapada. Auditor v4 (8.53-8.73: la cámara saltaba de
      // arriba a la nuca del chofer en 6 cuadros y los dos titulares se
      // encimaban): corte seco en 8.6, justo cuando cambia el titular a
      // «LOCAL DRIVER» y termina «people»; el techo ya está puesto. 8.6-9.75:
      // el chofer, desde delante del parabrisas, se voltea y saluda. 9.75
      // (entra «7 HOURS»): corte a un plano desde delante del parabrisas, del
      // lado del copiloto: el reloj abajo, cerca, y el chofer manejando arriba.
      let P1, T1, fov;
      const T_CORTE = 8.6;
      if (t < T_CORTE) {
        const k = seg(t, 7.0, T_CORTE, E.lin);
        P1 = [AEREA.P[0] + 0.6 * k, AEREA.P[1] - 0.45 * k, AEREA.P[2]]; T1 = AEREA.T; fov = AEREA.fov;
      } else if (t < T_RELOJ) {
        const k = seg(t, T_CORTE, T_RELOJ, E.lin);
        P1 = [CAM_CH[0], CAM_CH[1] - 0.1 * k, CAM_CH[2] - 0.15 - 0.45 * k];
        T1 = [T_CH.x - X_VAN - 0.2, T_CH.y - 0.4, T_CH.z]; fov = 44;
      } else {
        const k = seg(t, T_RELOJ, 11.0, E.out); fov = 46;
        P1 = [lerp(-0.32, -0.25, k), lerp(2.85, 2.82, k), lerp(4.65, 4.4, k)];
        T1 = [0.4, 2.16, 2.3]; // auditor v5: un poco hacia el copiloto, donde quedó el reloj, y más abajo: el reloj sube y no lo pisa el subtítulo
      }
      camera.fov = fov; camera.updateProjectionMatrix();
      camera.position.set(P1[0] + X_VAN, P1[1] + v.position.y, P1[2]); camera.lookAt(T1[0] + X_VAN, T1[1], T1[2]);
      // Techo: fuera (12 arriba) hasta el corte; en el plano del chofer ya está puesto.
      techo.position.y = t < T_CORTE ? 12 : 0;
      techo.visible = t >= T_CORTE;
      espejo.visible = false; // de frente tapaba la cara del chofer y, en el primer plano, a los de atrás
    },
  };
}
// Paseante de la acera (colores distintos a los del grupo).
function toyPaseante(k) {
  const ropa = ["#ffffff", "#ffb3c7", "#8fd3ff", "#ffe08a", "#b5f5d8", "#ffa07a", "#d4c2ff", "#f7f7f7"][k % 8];
  const piel = ["#c98f62", "#7a4a2f", "#f0c9a6", "#a8724a"][k % 4];
  return sombras(toy({ hair: ["short", "tufts", "wavy"][k % 3], shirt: ropa, skin: piel, skin2: piel, hairColor: ["#20140f", "#5a3b22", "#0e0a08"][k % 3], pants: ["#33415e", "#e9e2d4", "#3a6ea5"][k % 3], shoes: "#f3f1ec", belt: "#2a2420" }));
}
