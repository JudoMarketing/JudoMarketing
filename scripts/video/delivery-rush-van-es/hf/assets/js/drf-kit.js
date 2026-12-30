// Utilería de «Delivery Rush Florida 3D»: vehículos, casco, paquete, carteles,
// dinero, teléfono, Miami y personajes, todo en el estilo juguete de kit.js
// (arcilla mate con mat(), bordes redondeados, pocos detalles bien hechos,
// sombras en todas las piezas). Colores de la marca en DRC.
//
// ESCALA Y EJES (los mismos de toy() de kit.js)
// - El muñeco toy() mide 2.28 hasta la coronilla (2.46 la clienta con pelo,
//   2.57 el conductor con casco). Pies en y = 0.
// - Todo nace con la base en y = 0, centrado en x = 0 y con el frente hacia +z
//   (como el muñeco). Para que algo vaya hacia +x: rotation.y = π/2.
// - Medidas (alto × largo × ancho): moto 1.57 (con la caja) × 2.64 × 1.0, con el
//   conductor montado 2.88 de alto; auto 1.49 × 2.44 × 1.2; van 2.02 × 3.6 × 1.54;
//   casco 1.3 de diámetro; caja 0.39 × 0.44 × 0.56; cartel 1.29 de alto; candado
//   0.8; teléfono 1.09; palmera 3.4; edificio 3.5 (torre) × 3.1 de ancho.
// - Determinista: nada de Math.random (el azar, con prng(semilla)). Los textos
//   de canvas usan Poppins: main.js ya la carga antes de armar las escenas.
//
// USO RÁPIDO
//   import { moto, montar, conductor, clienta, caja, cargar } from "./drf-kit.js";
//   const m = moto(); scene.add(m); const c = conductor({ casco: true });
//   montar(m, c);       // sentado, manos cerradas en los puños, pies en los estribos
//   en update(t): m.position.z = d; m.userData.rodar(d);   // las ruedas giran con la distancia d
//   c.pose({ ...c.userData.poseMoto, blink: blinkAt(t, 2) }); // parpadear sin perder la postura
//   c.userData.casco.userData.abrir(k);                       // visor: 1 arriba, 0 abajo
//   const cl = clienta(); const cj = caja(); cargar(cl, cj);  // la caja en las dos manos
//
// FUNCIONES (todas devuelven un THREE.Group; lo animable va en userData)
// moto(o)          o: { color, acento, caja: true, escala: 1.12 }. userData: ruedas[],
//                  rodar(d), manubrio (dirección: horquilla, rueda y manubrio; gira con
//                  rotation.y o girar(a); si gira, las manos se separan del puño),
//                  asiento (Vector3: y 0.885, z -0.37), punos {-1, 1}, estribos {-1, 1},
//                  caja (la caja de reparto), montar(m).
// montar(moto, m, o)  El muñeco queda como hijo de la moto (se mueve con ella),
//                  sentado (cadera 0.175 sobre el asiento), inclinado al frente, cabeza
//                  arriba, pies en los estribos; los brazos se resuelven hasta los puños
//                  y cada dedo se cierra sobre el puño a 4 mm. Devuelve la pose (queda en
//                  m.userData.poseMoto). Para cambiar la postura: montar(moto, m, { pose:
//                  { bend: 0.4 } }) vuelve a resolver los brazos (no cambies bend/hip/kn
//                  con pose() sin volver a montar). No llames dedos() después; si lo
//                  haces, m.userData.agarrarMoto() vuelve a cerrar las manos.
// auto(o), van(o)  o: { color, acento, texto (van, «DELIVERY RUSH») }. userData: ruedas[],
//                  rodar(d).
// casco(o)         o: { color, visor, acento, abierto 0..1 }. Origen = centro del casco.
//                  userData: visor (Group, rotation.x de 0 abajo a -0.98 arriba),
//                  abrir(k 0..1). ponerCasco(m, casco) lo pone en la cabeza (y esconde los
//                  mechones que quedarían fuera); quitarCasco(m). Cabeza: nod de -0.5 a
//                  0.15 (más abajo la mentonera toca el pecho).
// caja(o)          o: { ancho 0.56, alto 0.38, fondo 0.42, color }. Base en y = 0.
//                  cargar(m, caja, o) la pone frente al pecho (o.y altura del centro, 1.0)
//                  con las palmas a los lados y los dedos apoyados; queda como hijo de
//                  m.userData.body. Devuelve la pose (m.userData.poseCarga).
// cartelOferta(texto = "Tu oferta", o)  cartel naranja con palito; la punta del palito
//                  en y = 0 (se clava en la mesa). o: { ancho, altoCartel, palo, color }.
//                  userData.tabla. etiquetaColgante(texto, o): cuelga de y = 0 (el hilo)
//                  hacia abajo, con el texto horizontal. userData.tag (para mecerla).
// billetes(o)      fajo verde con banda (o.n billetes). tarjeta(o): de pie, frente +z.
// candado(o)       userData.arco, abrir(k 0..1): sube el arco y lo gira.
// telefono(o)      de pie, pantalla hacia +z. userData.dibujar(globos, { nombre, estado }):
//                  globos = [{ texto, mio (true = derecha, naranja), k 0..1 (crece) }].
// palmera(o)       o: { alto 3.2, semilla, inclinacion, dir }. userData.copa.
// edificioDeco(o)  o: { color: "rosa" | "menta" | "crema" | "celeste" | hex, ancho, alto,
//                  fondo, pisos, letrero (letras en la torre), neon, puerta }.
// clienta(o)       o: { camisa: "coral" | "turquesa" | hex, piel, pelo, pantalon, tag }.
// conductor(o)     o: { casco: true, visorAbierto 0..1, peinado, chaqueta, piel, tag }.
// piso(o)          losa de diorama, cara de arriba en y = 0. o: { ancho, fondo, color, borde }.
// calle(o)         tramo a lo largo de x con aceras (cara de arriba de la acera en y = 0.1).
//                  o: { largo 12, ancho 3.4, acera 1.4, aceras "ambas" | "atras" | "frente", cebra: x }.
// alcanzar(m, s, objetivo, normal, p, o), cerrarSobre(m, s, cilindro), pulgar(m, s, modo):
//                  las herramientas de manos que usan montar() y cargar().
import * as THREE from "three";
import { mat, G, mesh, at, canvasTex, roundRect, textTex, toy, capaPelo, prng, clamp, lerp, smooth, E } from "./kit.js";

// ---------- marca ----------
export const DRC = {
  negro: "#0b0b0c", carbon: "#17181c", cuerpo: "#222329", gris: "#35373e", gris2: "#5a5d66",
  naranja: "#ff7a3d", naranja2: "#e4571f", blanco: "#f5f5f7", goma: "#161619", vidrio: "#4a6578",
};
const PI = Math.PI;

// Material con textura de canvas (mat() de kit.js serializa la textura para su
// caché; con texturas se crea aparte, mate igual).
export function matTex(tex, o = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: o.r ?? 0.7, metalness: 0, transparent: !!o.transparent, envMapIntensity: 0.8,
    ...(o.emissive ? { emissive: new THREE.Color(o.emissive), emissiveMap: tex, emissiveIntensity: o.ei ?? 1 } : {}),
    ...(o.transparent ? { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}),
    side: o.side ?? THREE.FrontSide,
  });
}
// Calcomanía plana (texto o dibujo) sobre una cara.
export function calco(tex, w, h, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matTex(tex, { transparent: true, ...o }));
  m.receiveShadow = true; m.castShadow = false;
  return m;
}
export const textoTex = (lineas, o = {}) => textTex(lineas, { w: o.w ?? 1024, h: o.h ?? 256, size: o.size ?? 150, color: o.color ?? "#ffffff", weight: o.weight ?? 700, bg: o.bg, radius: o.radius });
// Grupo con sombras en todo lo que tiene malla.
const nm = (o, n) => ((o.name = n), o);
// Caja sin redondeo para rayas y juntas muy finas (RoundedBoxGeometry con
// alturas de milímetros deja vértices sueltos que cruzan la escena).
export const caja0 = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export function sombras(g, cast = true) { g.traverse((o) => { if (o.isMesh && o.userData.sinSombra !== true) { o.castShadow = cast && o.castShadow !== false; o.receiveShadow = true; } }); return g; }

// ---------- ruedas ----------
// Llanta de goma gruesa y redonda (perfil de rectángulo redondeado girado).
function llantaGeo(R, W, ri) {
  const cr = Math.min(W * 0.42, (R - ri) * 0.48), pts = [];
  const arco = (cx, cy, a0, a1) => { for (let i = 0; i <= 8; i++) { const a = a0 + ((a1 - a0) * i) / 8; pts.push(new THREE.Vector2(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr)); } };
  pts.push(new THREE.Vector2(ri, -W / 2 + 0.01));
  arco(R - cr, -W / 2 + cr, -PI / 2, 0);
  arco(R - cr, W / 2 - cr, 0, PI / 2);
  pts.push(new THREE.Vector2(ri, W / 2 - 0.01));
  pts.push(pts[0].clone());
  const g = new THREE.LatheGeometry(pts, 44);
  g.rotateZ(PI / 2);
  return g;
}
// Rueda de juguete con el eje en x: rin oscuro, aro y rayos de color (se ve que gira).
export function rueda(R = 0.3, W = 0.2, o = {}) {
  const g = new THREE.Group();
  const ri = R * (o.interior ?? 0.62);
  g.add(mesh(llantaGeo(R, W, ri), mat(DRC.goma, { r: 0.9 })));
  const rin = mesh(G.cyl(ri + 0.006, ri + 0.006, W * 0.8, 36), mat(o.rin ?? "#2b2c32", { r: 0.5, m: 0.25 }));
  rin.rotation.z = PI / 2; g.add(rin);
  const aroM = mat(o.aro ?? DRC.naranja, { r: 0.55 }), rayoM = mat(o.rayos ?? o.aro ?? DRC.naranja, { r: 0.55 }), cuboM = mat(o.cubo ?? "#8c9099", { r: 0.4, m: 0.6 });
  const n = o.n ?? 5;
  for (const s of [-1, 1]) {
    const x = s * W * 0.4;
    const aro = mesh(new THREE.TorusGeometry(ri * 0.84, ri * 0.075, 8, 44), aroM); aro.rotation.y = PI / 2; aro.position.x = x; g.add(aro);
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n;
      const ry = mesh(G.box(0.024, ri * 0.66, ri * 0.2, 0.01), rayoM); ry.position.set(x, Math.cos(a) * ri * 0.47, Math.sin(a) * ri * 0.47); ry.rotation.x = a; g.add(ry);
    }
    const cubo = mesh(G.cyl(ri * 0.24, ri * 0.24, 0.034, 20), cuboM); cubo.rotation.z = PI / 2; cubo.position.x = x; g.add(cubo);
  }
  g.userData.R = R;
  return g;
}
// Las ruedas giran con la distancia recorrida hacia +z (sin resbalar).
function rodador(ruedas) { return (d) => { for (const r of ruedas) r.rotation.x = d / r.userData.R; }; }

// ---------- moto ----------
// Moto deportiva negra con carenado, detalles naranjas y caja de reparto.
// Base en y = 0, frente hacia +z, de z -1.36 (caja) a z 1.28 (guardabarros).
// Todo se arma en medidas «sin escala» dentro de g (escala 1.12).
export function moto(o = {}) {
  const raiz = new THREE.Group();
  const ESC = o.escala ?? 1.12;
  const g = new THREE.Group(); g.scale.setScalar(ESC); raiz.add(g);
  const negro = mat(o.color ?? DRC.cuerpo, { r: 0.5 });
  const negro2 = mat(DRC.carbon, { r: 0.6 });
  const gris = mat(DRC.gris, { r: 0.55, m: 0.2 });
  const naranja = mat(o.acento ?? DRC.naranja, { r: 0.5 });
  const metal = mat("#9aa0aa", { r: 0.35, m: 0.7 });
  const R = 0.3, W = 0.2, ZF = 0.76, ZR = -0.7;
  const ruedas = [];
  // Rueda trasera y basculante.
  const rt = at(rueda(R, W), 0, R, ZR); g.add(rt); ruedas.push(rt);
  for (const s of [-1, 1]) {
    const b = at(mesh(G.box(0.05, 0.08, 0.66, 0.024), gris), s * 0.135, 0.36, -0.4); b.rotation.x = -0.09; g.add(b);
  }
  g.add(at(mesh(G.cyl(0.045, 0.045, 0.34, 16), metal), 0, R, ZR)).children.at(-1).rotation.z = PI / 2;
  // Motor y cárter.
  g.add(nm(at(mesh(G.box(0.32, 0.34, 0.5, 0.07), gris), 0, 0.46, -0.02), "motor"));
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.box(0.34, 0.025, 0.4, 0.01), negro2), 0, 0.5 + i * 0.055 - 0.08, -0.02));
  // Escape del lado derecho (-x), corto y oscuro, con la punta naranja.
  const esc = at(new THREE.Group(), -0.2, 0.5, -0.5); esc.rotation.x = 0.42; g.add(esc);
  esc.add(mesh(G.cyl(0.062, 0.07, 0.42, 20), mat("#4a4d55", { r: 0.4, m: 0.6 })));
  esc.add(at(mesh(G.cyl(0.05, 0.05, 0.03, 20), naranja), 0, -0.215, 0));
  g.add(at(mesh(G.box(0.05, 0.05, 0.3, 0.02), mat("#4a4d55", { r: 0.4, m: 0.6 })), -0.17, 0.4, -0.2));
  // Subchasis bajo el asiento.
  g.add(nm(at(mesh(G.box(0.26, 0.2, 0.5, 0.07), negro), 0, 0.63, -0.33), "subchasis"));
  // Carenado lateral (negro) con la franja naranja.
  const car = at(new THREE.Group(), 0, 0.66, 0.36); car.rotation.x = -0.22; g.add(car);
  car.add(nm(mesh(G.box(0.46, 0.42, 0.6, 0.14), negro), "carenado"));
  for (const s of [-1, 1]) {
    car.add(at(mesh(G.box(0.02, 0.07, 0.52, 0.01), naranja), s * 0.232, 0.04, -0.02));
    car.add(at(mesh(G.box(0.02, 0.035, 0.36, 0.008), naranja), s * 0.232, -0.06, -0.06));
  }
  g.add(at(mesh(G.box(0.34, 0.14, 0.46, 0.06), negro2), 0, 0.33, 0.12)); // quilla
  // Trompa con dos faros y parabrisas ahumado.
  const nariz = at(new THREE.Group(), 0, 0.9, 0.66); nariz.rotation.x = -0.32; g.add(nariz);
  nariz.add(nm(mesh(G.box(0.36, 0.24, 0.3, 0.1), negro), "nariz"));
  const faroM = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#ffe9c4", emissiveIntensity: 1.1, roughness: 0.4 });
  for (const s of [-1, 1]) { const f = at(mesh(G.box(0.11, 0.05, 0.03, 0.02), faroM, false), s * 0.08, -0.02, 0.15); f.rotation.z = -s * 0.22; nariz.add(f); }
  nariz.add(at(mesh(G.box(0.2, 0.03, 0.03, 0.012), naranja), 0, -0.095, 0.145));
  const para = at(mesh(G.box(0.3, 0.26, 0.022, 0.011), mat("#3d4654", { r: 0.3, opacity: 0.72 })), 0, 1.07, 0.64); para.rotation.x = -0.75; para.castShadow = false; g.add(para);
  // Tanque redondo con dos franjas naranjas.
  const tq = nm(at(mesh(G.sph(1, 36), negro), 0, 0.9, 0.24), "tanque"); tq.scale.set(0.2, 0.15, 0.27); g.add(tq);
  for (const s of [-1, 1]) {
    // franja pegada a la curva del tanque (cinta fina sobre el elipsoide)
    const pts = [];
    for (let i = 0; i <= 16; i++) { const u = -0.9 + (1.6 * i) / 16; pts.push(new THREE.Vector3(s * 0.2 * Math.sin(0.42) * Math.cos(u), 0.9 + 0.15 * Math.cos(0.42) * Math.cos(u) + 0.003, 0.24 + 0.27 * Math.sin(u))); }
    const tb = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.014, 6, false), naranja); g.add(tb);
  }
  // Asiento gris oscuro (cara de arriba en y 0.79).
  const asi = nm(at(mesh(G.box(0.3, 0.09, 0.48, 0.045), mat("#2e2f36", { r: 0.8 })), 0, 0.745, -0.33), "asiento"); asi.rotation.x = 0.06; g.add(asi);
  // Colín que sube hacia atrás con su luz.
  const col = at(new THREE.Group(), 0, 0.79, -0.68); col.rotation.x = 0.18; g.add(col);
  col.add(nm(mesh(G.box(0.26, 0.13, 0.36, 0.06), negro), "colin"));
  col.add(at(mesh(G.box(0.14, 0.04, 0.02, 0.012), new THREE.MeshStandardMaterial({ color: "#ff5a3a", emissive: "#ff3d1f", emissiveIntensity: 0.9, roughness: 0.5 }), false), 0, 0.0, -0.18));
  // Parrilla y caja de reparto (negra, franja naranja, «DR» blanco atrás y a los lados).
  g.add(at(mesh(G.box(0.4, 0.035, 0.42, 0.015), gris), 0, 0.905, -0.96));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.03, 0.12, 0.03, 0.01), gris), s * 0.15, 0.85, -0.82));
  if (o.caja !== false) {
    const cj = at(new THREE.Group(), 0, 0.92, -0.97); g.add(cj);
    const CW = 0.56, CH = 0.48, CD = 0.48;
    cj.add(nm(at(mesh(G.box(CW, CH, CD, 0.07), mat("#1b1c21", { r: 0.6 })), 0, CH / 2, 0), "cajaReparto"));
    cj.add(at(mesh(G.box(CW + 0.014, 0.07, CD + 0.014, 0.02), naranja), 0, 0.13, 0));
    cj.add(at(mesh(G.box(CW + 0.006, 0.012, CD + 0.006, 0.004), negro2), 0, CH - 0.1, 0)); // tapa
    const dr = textoTex("DR", { w: 256, h: 160, size: 130 });
    for (const [x, z, ry] of [[0, -CD / 2 - 0.005, PI], [CW / 2 + 0.005, 0, PI / 2], [-CW / 2 - 0.005, 0, -PI / 2]]) {
      const c = calco(dr, 0.24, 0.15); c.position.set(x, 0.29, z); c.rotation.y = ry; cj.add(c);
    }
    g.userData.caja = cj;
  }
  // Estribos (donde apoya los pies el muñeco montado).
  const estribos = {}, metalE = mat("#7d828c", { r: 0.4, m: 0.6 });
  for (const s of [-1, 1]) {
    // Bajo la planta del pie del muñeco montado (medido: suela en y 0.65, x ±0.37, z -0.10 de la moto).
    const e = at(new THREE.Group(), s * 0.328, 0.537, -0.092); e.rotation.z = -s * 0.12; g.add(e);
    e.add(nm(at(mesh(G.box(0.13, 0.03, 0.055, 0.013), metalE), 0, 0, 0), "estribo"));
    const so = at(mesh(G.box(0.035, 0.17, 0.035, 0.012), gris), -s * 0.1, -0.065, 0); so.rotation.z = s * 0.95; e.add(so);
    estribos[s] = e;
  }
  // Dirección: horquilla, rueda delantera, guardabarros y manubrio giran juntos
  // alrededor del eje inclinado de la dirección.
  const H = new THREE.Vector3(0, 1.0, 0.52), A = new THREE.Vector3(0, R, ZF);
  const rake = Math.atan2(A.z - H.z, H.y - A.y);
  const base = at(new THREE.Group(), H.x, H.y, H.z); base.rotation.x = -rake; g.add(base);
  const dir = new THREE.Group(); base.add(dir);
  const L = H.distanceTo(A);
  const loc = (x, y, z) => new THREE.Vector3(x, y, z).sub(H).applyAxisAngle(new THREE.Vector3(1, 0, 0), rake);
  for (const s of [-1, 1]) {
    dir.add(at(mesh(G.cyl(0.034, 0.034, L * 0.55, 16), metal), s * 0.13, -L * 0.3, 0));
    dir.add(at(mesh(G.cyl(0.046, 0.046, L * 0.5, 16), mat("#2b2c32", { r: 0.45, m: 0.3 })), s * 0.13, -L * 0.72, 0));
  }
  dir.add(at(mesh(G.box(0.32, 0.06, 0.1, 0.025), gris), 0, -0.02, 0));
  const rd = at(rueda(R, W), 0, -L, 0); dir.add(rd); ruedas.push(rd);
  dir.add(at(mesh(G.cyl(0.04, 0.04, 0.32, 16), metal), 0, -L, 0)).children.at(-1).rotation.z = PI / 2;
  // Guardabarros naranja: medio toro aplastado sobre la rueda.
  const arcoG = [];
  for (let i = 0; i <= 20; i++) { const q = 0.55 + (1.75 * i) / 20; arcoG.push(loc(0, R + (R + 0.07) * Math.sin(q), ZF + (R + 0.07) * Math.cos(q))); }
  const gb = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcoG), 40, 0.04, 12, false), naranja); gb.scale.x = 2.1; dir.add(gb);
  for (const q of [0.55, 2.3]) { const t = mesh(G.sph(0.04, 12), naranja); t.position.copy(loc(0, R + (R + 0.07) * Math.sin(q), ZF + (R + 0.07) * Math.cos(q))); t.scale.x = 2.1; dir.add(t); }
  // Manubrio (semimanillares) con puños negros, puntas naranjas y espejos.
  const punos = {};
  for (const s of [-1, 1]) {
    const P = loc(s * 0.3, 1.0, 0.36);
    const pu = new THREE.Group(); pu.position.copy(P); pu.rotation.x = rake; dir.add(pu);
    // barra desde la tija hasta el puño
    const t0 = loc(s * 0.11, 1.0, 0.45), P1 = loc(s * 0.22, 1.0, 0.385);
    const bar = mesh(G.cyl(0.024, 0.024, 1, 12), metal); bar.position.copy(t0).add(P1).multiplyScalar(0.5);
    bar.scale.y = t0.distanceTo(P1); bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P1.clone().sub(t0).normalize()); dir.add(bar);
    const grip = nm(mesh(G.cyl(0.048, 0.048, 0.2, 20), mat("#141417", { r: 0.9 })), "puno"); grip.rotation.z = PI / 2; grip.position.x = s * 0.02; pu.add(grip);
    const tip = mesh(G.cyl(0.054, 0.054, 0.025, 20), naranja); tip.rotation.z = PI / 2; tip.position.x = s * 0.13; pu.add(tip);
    punos[s] = pu;
  }
  for (const r of ruedas) r.userData.R = R * ESC;
  raiz.userData = {
    ruedas, rodar: rodador(ruedas), manubrio: dir, girar: (a) => { dir.rotation.y = a; },
    asiento: new THREE.Vector3(0, 0.79, -0.33).multiplyScalar(ESC), punos, estribos, alto: 1.4 * ESC, escala: ESC,
  };
  raiz.montar = (m, op) => montar(raiz, m, op);
  raiz.userData.montar = raiz.montar;
  return sombras(raiz);
}

// ---------- personajes: brazos que alcanzan un punto ----------
const _hp = new THREE.Vector3(), _q = new THREE.Quaternion(), _nv = new THREE.Vector3();
// Ajusta el hombro (x, y, z) y el codo de un brazo (s = -1 «L», 1 «R») para
// que el centro de la palma llegue a «objetivo» (mundo) con la palma mirando
// hacia «normal» (mundo, opcional) y los dedos hacia o.dedosDir (mundo,
// opcional). Escribe el resultado en la pose p.
export function alcanzar(m, s, objetivo, normal, p, o = {}) {
  const n = s < 0 ? "L" : "R", A = m.userData.arms[s];
  m.pose(p); m.updateMatrixWorld(true);
  const lo = [-3.1, -1.9, -0.5, -2.5], hi = [1.2, 1.9, 1.5, 0];
  const cost = (v) => {
    A.sh.rotation.set(v[0], v[1], v[2] * s); A.el.rotation.set(v[3], 0, 0);
    A.sh.updateMatrixWorld(true);
    A.hand.getWorldPosition(_hp);
    let c = _hp.distanceToSquared(objetivo) * 400;
    if (normal || o.dedosDir) A.hand.getWorldQuaternion(_q);
    if (normal) { _nv.set(-s, 0, 0).applyQuaternion(_q); c += (1 - _nv.dot(normal)) * (o.wN ?? 0.5); }
    if (o.dedosDir) { _nv.set(0, -1, 0).applyQuaternion(_q); c += (1 - _nv.dot(o.dedosDir)) * (o.wD ?? 0.5); }
    if (o.fuera) {
      // Codo, antebrazo y muñeca fuera de las cajas (mundo) que se pidan.
      for (const [px, py] of [[0, 0], [0, -0.13], [0, -0.24]]) {
        A.el.localToWorld(_hp.set(px, py, 0));
        for (const bb of o.fuera) { const d = Math.min(_hp.x - bb.min.x, bb.max.x - _hp.x, _hp.y - bb.min.y, bb.max.y - _hp.y, _hp.z - bb.min.z, bb.max.z - _hp.z); if (d > 0) c += d * d * 4000; }
      }
    }
    return c + 0.003 * (v[1] * v[1] + v[2] * v[2]) + (o.reg ? o.reg(v) : 0);
  };
  let best = null, bx = null;
  const inicios = o.inicios ?? [[p["sh" + n + "x"] ?? -0.9, p["sh" + n + "y"] ?? 0, p["sh" + n + "z"] ?? 0.12, p["el" + n] ?? -0.6], [-1.2, -s * 0.6, 0.3, -0.9], [-0.6, s * 0.4, 0.2, -1.2]];
  for (const x0 of inicios) {
    let x = x0.slice(), c0 = cost(x);
    for (let step = 0.4; step > 0.0004; step *= 0.5) {
      for (let it = 0, mejor = true; mejor && it < 60; it++) {
        mejor = false;
        for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
          const y = x.slice(); y[i] = clamp(y[i] + d * step, lo[i], hi[i]);
          const c = cost(y); if (c < c0 - 1e-12) { c0 = c; x = y; mejor = true; }
        }
      }
    }
    if (best === null || c0 < best) { best = c0; bx = x; }
  }
  p["sh" + n + "x"] = bx[0]; p["sh" + n + "y"] = bx[1]; p["sh" + n + "z"] = bx[2]; p["el" + n] = bx[3];
  m.pose(p); m.updateMatrixWorld(true);
  A.hand.getWorldPosition(_hp);
  return _hp.distanceTo(objetivo);
}

// Postura de montar: inclinado al frente, cabeza levantada, piernas abiertas
// sobre el tanque, rodillas dobladas, pies en los estribos.
export const POSE_MOTO = { bend: 0.56, nod: -0.42, hipL: -1.25, hipR: -1.25, hipzL: 0.45, hipzR: 0.45, knL: 1.42, knR: 1.42, shLx: -1.0, shRx: -1.0, elL: -0.6, elR: -0.6 };
// Sienta al muñeco en la moto (queda como hijo de la moto) y resuelve los
// brazos hasta los puños. o: { pose: {...} } para cambiar algo de la postura.
export function montar(mt, m, o = {}) {
  const S = mt.userData.asiento;
  mt.add(m);
  // Cadera 0.175 por encima del asiento (el torso y los muslos se apoyan).
  m.position.set(S.x, S.y + 0.175 - 0.62, S.z + (o.dz ?? -0.03));
  m.rotation.set(0, 0, 0); m.scale.setScalar(1);
  const p = { ...POSE_MOTO, ...(o.pose || {}) };
  mt.updateMatrixWorld(true);
  const arriba = new THREE.Vector3(0, 1, 0).transformDirection(mt.matrixWorld);
  const frente = new THREE.Vector3(0, 0, 1).transformDirection(mt.matrixWorld);
  for (const s of [-1, 1]) {
    const pu = mt.userData.punos[s];
    const c = pu.localToWorld(new THREE.Vector3(s * 0.045, 0, 0));
    // Palma encima del puño (los dedos lo envuelven por delante).
    // Antebrazo hacia adelante y palma hacia abajo: los dedos apuntan al
    // frente y se cierran por delante del puño (o.palma = [arriba, atrás]).
    const [pa, pf] = o.palma ?? [0.16, -0.03];
    const obj = c.clone().addScaledVector(arriba, pa).addScaledVector(frente, pf);
    const nrm = arriba.clone().multiplyScalar(-1);
    const dd = frente.clone().addScaledVector(arriba, -0.35).normalize();
    alcanzar(m, s, obj, nrm, p, { wN: 0.6, dedosDir: dd, wD: 0.6 });
  }
  m.pose(p);
  // Dedos: cada uno se cierra sobre el puño hasta quedar a 4 mm (sin atravesarlo).
  for (const s of [-1, 1]) { m.userData.dedos[s](1); cerrarSobre(m, s, mt.userData.punos[s].getObjectByName("puno")); }
  m.userData.poseMoto = p;
  // Para volver a cerrar las manos (si la escena tocó los dedos): m.userData.agarrarMoto().
  m.userData.agarrarMoto = () => { for (const s of [-1, 1]) cerrarSobre(m, s, mt.userData.punos[s].getObjectByName("puno")); };
  return p;
}
// Cierra los cuatro dedos de la mano s alrededor de un cilindro (malla con
// CylinderGeometry, eje en su y local): cada dedo dobla sus dos falanges lo
// más que puede sin pasar de «aire» (4 mm) de la superficie. El pulgar no se
// toca. Sirve para puños, barras y asas.
export function cerrarSobre(m, s, cil, o = {}) {
  m.updateMatrixWorld(true); cil.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(cil.matrixWorld).invert();
  const escC = new THREE.Vector3().setFromMatrixScale(cil.matrixWorld).x, rC = cil.geometry.parameters.radiusTop;
  const v = new THREE.Vector3();
  cerrarDedos(m, s, (x) => { v.copy(x).applyMatrix4(inv); return (Math.hypot(v.x, v.z) - rC) * escC; }, o);
}
// Igual, contra la cara de una caja (malla con caja redondeada): la cara cuyo
// lado es «lado» (-1 / 1) en el eje x local de la caja. Los dedos se doblan
// hasta quedar a 4 mm de esa cara.
export function cerrarSobrePlano(m, s, box, lado, o = {}) {
  m.updateMatrixWorld(true); box.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(box.matrixWorld).invert(), esc = new THREE.Vector3().setFromMatrixScale(box.matrixWorld).x;
  box.geometry.computeBoundingBox(); const bb = box.geometry.boundingBox, v = new THREE.Vector3();
  // Distancia con signo a la caja (negativa adentro).
  cerrarDedos(m, s, (x) => { v.copy(x).applyMatrix4(inv); const dx = Math.max(bb.min.x - v.x, v.x - bb.max.x), dy = Math.max(bb.min.y - v.y, v.y - bb.max.y), dz = Math.max(bb.min.z - v.z, v.z - bb.max.z); const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)); return (out > 0 ? out : Math.max(dx, dy, dz)) * esc; }, o);
}
// Pulgar: "plano" lo deja en el plano de la palma (apoyado en una cara, no
// la atraviesa); "normal" lo devuelve a como lo arma toy().
export function pulgar(m, s, modo = "normal") {
  const th = m.userData.arms[s].hand.children[1];
  if (modo === "plano") { th.position.set(0.012 * s, -0.01, 0.1); th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.18 * s, -0.5, 0.85).normalize()); }
  else { th.position.copy(th.userData.p0); th.rotation.copy(th.userData.r0); }
}
function cerrarDedos(m, s, dCil, o = {}) {
  const hand = m.userData.arms[s].hand, gap = o.aire ?? 0.004;
  const escH = new THREE.Vector3().setFromMatrixScale(hand.matrixWorld).x;
  const w = new THREE.Vector3();
  for (const f of hand.children.slice(2, 6)) {
    const c1 = f.children[0], nud = f.children[1], c2 = nud.children[0];
    const P = c1.geometry.parameters.length, r1 = c1.geometry.parameters.radius, D = c2.geometry.parameters.length, r2 = c2.geometry.parameters.radius;
    const sx = f.rotation.x;
    const costo = (a, b) => {
      f.rotation.set(sx, 0, -s * a); nud.rotation.set(0, 0, -s * b); f.updateMatrixWorld(true);
      let pen = 0, dPunta = 0, dMedio = 0;
      for (let k = 0; k <= 4; k++) { const d = dCil(f.localToWorld(w.set(0, (-k / 4) * P, 0))) - r1 * escH; if (d < gap) pen += (gap - d) ** 2; }
      for (let k = 0; k <= 5; k++) {
        const d = dCil(nud.localToWorld(w.set(0, (-k / 5) * D - (k === 5 ? r2 * 0.6 : 0), 0))) - r2 * escH;
        if (d < gap) pen += (gap - d) ** 2; if (k === 5) dPunta = d; if (k === 2) dMedio = d;
      }
      return pen * 1e6 + (dPunta - gap) ** 2 * 2000 + (dMedio - gap) ** 2 * 400 + 0.0001 * (a + b);
    };
    let best = 1e9, ba = 0, bb = 0;
    for (let a = 0; a <= 2.2; a += 0.04) for (let b = 0; b <= 2.0; b += 0.04) { const c = costo(a, b); if (c < best) { best = c; ba = a; bb = b; } }
    for (let st = 0.02; st > 0.002; st /= 2) for (const [da, db] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const c = costo(ba + da, bb + db); if (c < best) { best = c; ba += da; bb += db; } }
    f.rotation.set(sx, 0, -s * ba); nud.rotation.set(0, 0, -s * bb);
  }
  hand.updateMatrixWorld(true);
}

// ---------- auto y van ----------
// Prisma redondeado a partir de un perfil lateral [[z, y], ...] (frente +z),
// extruido a lo ancho (x) y centrado en x = 0.
export function prisma(perfil, ancho, bisel, material) {
  const sh = new THREE.Shape();
  perfil.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 4, curveSegments: 6 });
  geo.rotateY(-PI / 2);
  geo.translate((ancho - 2 * bisel) / 2, 0, 0);
  return mesh(geo, material);
}
// Dos franjas de reflejo en diagonal sobre un vidrio (caja de w × h, cara +z).
export function reflejo(vid, w, h, prof) {
  const m = mat("#7f9db0", { r: 0.5 });
  for (const [x, a] of [[-0.14, 0.12], [0.02, 0.05]]) {
    const r = mesh(caja0(a * w, h * 0.62, 0.004), m, false); r.position.set(x * w, 0, prof / 2 + 0.002); r.rotation.z = -0.5; vid.add(r);
  }
  return vid;
}
// Arco de guardabarros (medio toro) sobre una rueda, en el costado.
export function arcoRueda(R, x, y, z, m) {
  const a = mesh(new THREE.TorusGeometry(R, 0.045, 10, 28, PI), m);
  a.rotation.y = PI / 2; a.position.set(x, y, z);
  return a;
}
// Auto compacto de juguete negro con franja naranja. Frente +z.
export function auto(o = {}) {
  const g = new THREE.Group();
  const negro = mat(o.color ?? DRC.cuerpo, { r: 0.5 });
  const naranja = mat(o.acento ?? DRC.naranja, { r: 0.5 });
  const gris = mat(DRC.gris, { r: 0.55 });
  const vidrio = mat(DRC.vidrio, { r: 0.25, m: 0.2 });
  const R = 0.27, W = 0.2, ZW = 0.74, XW = 0.5, HW = 1.1; // ancho de la carrocería
  const ruedas = [];
  for (const z of [ZW, -ZW]) for (const s of [-1, 1]) { const r = at(rueda(R, W, { rayos: "#8c9099", aro: o.acento ?? DRC.naranja, n: 5 }), s * XW, R, z); g.add(r); if (s > 0) ruedas.push(r); else ruedas.push(r); }
  // Carrocería baja (sobre las ruedas), faldones entre ruedas y parachoques.
  const yB = 0.58;
  g.add(at(mesh(G.box(HW, 0.38, 2.3, 0.17), negro), 0, yB + 0.19, 0));
  g.add(at(mesh(G.box(HW - 0.02, 0.3, 0.86, 0.08), negro), 0, 0.46, 0)); // faldón
  for (const s of [-1, 1]) g.add(at(mesh(G.box(HW, 0.26, 0.2, 0.09), gris), 0, 0.5, s * 1.12)); // parachoques
  for (const z of [ZW, -ZW]) for (const s of [-1, 1]) g.add(arcoRueda(R + 0.08, s * (HW / 2 + 0.01), R, z, mat(DRC.carbon, { r: 0.6 })));
  // Cabina con ventanas.
  const cab = prisma([[-0.86, 0], [0.5, 0], [0.18, 0.44], [-0.68, 0.46]], 0.98, 0.07, negro);
  cab.position.y = yB + 0.38; g.add(cab);
  for (const s of [-1, 1]) {
    const v = prisma([[-0.74, 0.06], [0.42, 0.06], [0.16, 0.38], [-0.6, 0.39]], 0.02, 0.005, vidrio);
    v.position.set(s * 0.497, yB + 0.38, 0); g.add(v);
    g.add(at(mesh(G.box(0.035, 0.34, 0.06, 0.012), negro), s * 0.505, yB + 0.6, -0.16)); // poste
  }
  const pb = at(mesh(G.box(0.8, 0.36, 0.02, 0.01), vidrio), 0, yB + 0.6, 0.435); pb.rotation.x = -0.63; g.add(reflejo(pb, 0.86, 0.36, 0.02));
  const lu = at(mesh(G.box(0.8, 0.3, 0.02, 0.01), vidrio), 0, yB + 0.6, -0.86); lu.rotation.x = 0.373; g.add(lu);
  // Franja naranja a la altura de la cintura, alrededor de todo el auto.
  g.add(at(mesh(G.box(HW + 0.016, 0.075, 2.316, 0.03), naranja), 0, yB + 0.27, 0));
  // Faros, parrilla y luces de atrás.
  const faroM = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#ffe9c4", emissiveIntensity: 1.1, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const f = at(mesh(G.cyl(0.085, 0.085, 0.04, 24), faroM, false), s * 0.36, yB + 0.17, 1.15); f.rotation.x = PI / 2; g.add(f);
    g.add(at(mesh(G.box(0.16, 0.08, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: "#ff5a3a", emissive: "#ff3d1f", emissiveIntensity: 0.8, roughness: 0.5 }), false), s * 0.38, yB + 0.17, -1.155));
    g.add(at(mesh(G.box(0.08, 0.06, 0.1, 0.02), negro), s * 0.52, yB + 0.52, 0.28)); // espejo
  }
  g.add(at(mesh(G.box(0.4, 0.1, 0.03, 0.02), mat(DRC.carbon, { r: 0.6 })), 0, yB + 0.15, 1.155));
  // Logo «DR» blanco en el capó, a la vista desde arriba.
  const dr = calco(textoTex("DR", { w: 256, h: 160, size: 130 }), 0.3, 0.19); dr.rotation.x = -PI / 2; dr.position.set(0, yB + 0.385, 0.78); g.add(dr);
  g.userData = { ruedas, rodar: rodador(ruedas), alto: 1.36 };
  return sombras(g);
}
// Van de reparto negra con franja naranja y «DELIVERY RUSH» en los costados.
export function van(o = {}) {
  const g = new THREE.Group();
  const negro = mat(o.color ?? DRC.cuerpo, { r: 0.5 });
  const naranja = mat(o.acento ?? DRC.naranja, { r: 0.5 });
  const gris = mat(DRC.gris, { r: 0.55 });
  const vidrio = mat(DRC.vidrio, { r: 0.25, m: 0.2 });
  const R = 0.3, W = 0.22, XW = 0.56, HW = 1.3, ZF = 1.02, ZR = -1.0;
  const ruedas = [];
  for (const z of [ZF, ZR]) for (const s of [-1, 1]) { const r = at(rueda(R, W, { rayos: "#8c9099", n: 6 }), s * XW, R, z); g.add(r); ruedas.push(r); }
  const yB = 0.64;
  // Caja grande y cabina con capó corto (perfil lateral).
  const cuerpo = prisma([[-1.64, 0], [1.6, 0], [1.66, 0.36], [1.12, 0.62], [0.92, 1.26], [-1.64, 1.28]], HW, 0.1, negro);
  cuerpo.position.y = yB; g.add(cuerpo);
  g.add(at(mesh(G.box(HW - 0.06, 0.32, 1.3, 0.08), negro), 0, 0.5, 0)); // faldón entre ruedas
  for (const s of [-1, 1]) g.add(at(mesh(G.box(HW, 0.28, 0.16, 0.08), gris), 0, 0.55, s > 0 ? 1.72 : -1.73));
  for (const z of [ZF, ZR]) for (const s of [-1, 1]) g.add(arcoRueda(R + 0.09, s * (HW / 2 + 0.01), R, z, mat(DRC.carbon, { r: 0.6 })));
  // Parabrisas y ventanas de la cabina.
  const pb = at(mesh(G.box(1.08, 0.5, 0.02, 0.012), vidrio), 0, yB + 0.95, 1.133); pb.rotation.x = -0.3; g.add(reflejo(pb, 1.14, 0.56, 0.02));
  for (const s of [-1, 1]) {
    const v = prisma([[0.32, 0.72], [0.98, 0.72], [0.84, 1.14], [0.32, 1.14]], 0.02, 0.005, vidrio);
    v.position.set(s * (HW / 2 + 0.002), yB, 0); g.add(v);
  }
  // Franja naranja y el nombre en cada costado.
  g.add(at(mesh(G.box(HW + 0.016, 0.14, 3.0, 0.04), naranja), 0, yB + 0.42, -0.1));
  const txt = textoTex(o.texto ?? "DELIVERY RUSH", { w: 1024, h: 180, size: 118 });
  for (const s of [-1, 1]) {
    const c = calco(txt, 1.7, 0.3); c.position.set(s * (HW / 2 + 0.005), yB + 0.82, -0.62); c.rotation.y = s * PI / 2; g.add(c);
  }
  // Puertas de atrás (raya), faros, luces y espejos.
  g.add(at(mesh(G.box(0.02, 1.08, 0.02, 0.008), mat(DRC.carbon, { r: 0.7 })), 0, yB + 0.68, -1.745));
  // Frente: el bisel de la carrocería llega a z 1.76, así que los faros, la
  // placa naranja «DR» y la franja del parachoques van por delante de él.
  const faroM = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#ffe9c4", emissiveIntensity: 1.0, roughness: 0.4 });
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.28, 0.13, 0.05, 0.03), faroM, false), s * 0.42, yB + 0.2, 1.755));
    g.add(at(mesh(G.box(0.1, 0.24, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: "#ff5a3a", emissive: "#ff3d1f", emissiveIntensity: 0.8, roughness: 0.5 }), false), s * 0.56, yB + 0.4, -1.75));
    g.add(at(mesh(G.box(0.1, 0.16, 0.06, 0.02), negro), s * 0.72, yB + 0.86, 0.86));
  }
  const placaDR = canvasTex(256, 128, (c, W, H) => { c.fillStyle = DRC.naranja; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "700 84px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", W / 2, H / 2 + 4); });
  g.add(at(mesh(G.box(0.34, 0.17, 0.04, 0.02), new THREE.MeshStandardMaterial({ map: placaDR, roughness: 0.6 }), false), 0, yB + 0.2, 1.755));
  g.add(at(mesh(caja0(1.24, 0.07, 0.02), naranja, false), 0, 0.6, 1.81));
  const dr = calco(textoTex("DR", { w: 256, h: 160, size: 130 }), 0.4, 0.25); dr.rotation.y = PI; dr.position.set(0, yB + 0.98, -1.75); g.add(dr);
  g.userData = { ruedas, rodar: rodador(ruedas), alto: 1.98 };
  return sombras(g);
}

// ---------- casco integral ----------
// Parche de esfera: φ (azimut, π/2 = frente +z) de f0 a f1, θ (desde arriba)
// de t0(φ) a t1(φ). Normales de esfera.
function parche(R, f0, f1, t0, t1, nf = 48, nt = 14) {
  const T0 = typeof t0 === "function" ? t0 : () => t0, T1 = typeof t1 === "function" ? t1 : () => t1;
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= nf; i++) {
    const f = f0 + ((f1 - f0) * i) / nf, a = T0(f), b = T1(f);
    for (let j = 0; j <= nt; j++) {
      const th = a + ((b - a) * j) / nt;
      const x = -Math.cos(f) * Math.sin(th), y = Math.cos(th), z = Math.sin(f) * Math.sin(th);
      pos.push(x * R, y * R, z * R); nor.push(x, y, z); uv.push(i / nf, j / nt);
    }
  }
  const id = (i, j) => i * (nt + 1) + j;
  for (let i = 0; i < nf; i++) for (let j = 0; j < nt; j++) idx.push(id(i + 1, j), id(i, j), id(i + 1, j + 1), id(i, j), id(i, j + 1), id(i + 1, j + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const esf = (R, f, th) => new THREE.Vector3(-Math.cos(f) * Math.sin(th) * R, Math.cos(th) * R, Math.sin(f) * Math.sin(th) * R);
// Medidas del casco (centro del casco = origen del grupo).
export const CASCO = { R: 0.6, T: 0.03, a: 0.98, tt: 1.08, tb: 1.98, centro: [0, 0.035, -0.01] };
CASCO.Rin = CASCO.R - CASCO.T;
const tBajo = (f) => { const c = (Math.cos(f - PI / 2) + 1) / 2; return lerp(2.2, 2.42, Math.pow(c, 2.2)); };
export function casco(o = {}) {
  const { R, T, a, tt, tb } = CASCO;
  const g = new THREE.Group();
  const negro = mat(o.color ?? "#1c1d22", { r: 0.45, side: THREE.DoubleSide });
  const goma = mat("#101013", { r: 0.85 });
  const naranja = mat(o.acento ?? DRC.naranja, { r: 0.5 });
  const fA = PI / 2 - a, fB = PI / 2 + a;
  g.add(mesh(parche(R, 0, PI * 2, 0, tt, 64, 14), negro));               // coronilla
  g.add(mesh(parche(R, fB, fA + PI * 2, tt, tBajo, 64, 12), negro));     // lados y nuca
  g.add(mesh(parche(R, fA, fB, tb, tBajo, 24, 6), negro));               // mentonera
  // Burletes de goma: alrededor de la ventana y en el borde de abajo.
  const ventana = [];
  const rc = 0.09;
  // recorrido: arriba (fA→fB), lado fB (tt→tb), abajo (fB→fA), lado fA (tb→tt)
  const N = 14;
  for (let i = 0; i <= N; i++) ventana.push(esf(R, fA + rc + ((fB - fA - 2 * rc) * i) / N, tt));
  for (let i = 1; i <= 5; i++) { const q = -PI / 2 + (i / 5) * (PI / 2); ventana.push(esf(R, fB - rc + Math.cos(q) * rc, tt + rc + Math.sin(q) * rc)); }
  for (let i = 1; i <= 8; i++) ventana.push(esf(R, fB, tt + rc + ((tb - tt - 2 * rc) * i) / 8));
  for (let i = 1; i <= 5; i++) { const q = (i / 5) * (PI / 2); ventana.push(esf(R, fB - rc + Math.cos(q) * rc, tb - rc + Math.sin(q) * rc)); }
  for (let i = 1; i <= N; i++) ventana.push(esf(R, fB - rc - ((fB - fA - 2 * rc) * i) / N, tb));
  for (let i = 1; i <= 5; i++) { const q = PI / 2 + (i / 5) * (PI / 2); ventana.push(esf(R, fA + rc + Math.cos(q) * rc, tb - rc + Math.sin(q) * rc)); }
  for (let i = 1; i <= 8; i++) ventana.push(esf(R, fA, tb - rc - ((tb - tt - 2 * rc) * i) / 8));
  for (let i = 1; i < 5; i++) { const q = PI + (i / 5) * (PI / 2); ventana.push(esf(R, fA + rc + Math.cos(q) * rc, tt + rc + Math.sin(q) * rc)); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ventana, true), 200, T, 10, true), goma));
  const borde = [];
  for (let i = 0; i < 72; i++) { const f = (i / 72) * PI * 2; borde.push(esf(R, f, tBajo(f))); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde, true), 160, T + 0.006, 10, true), goma));
  // Franja naranja de la frente a la nuca, pegada a la cáscara.
  {
    const pos = [], idx = [], nu = 40, w = 0.085, u0 = tt - 0.12, u1 = -1.95;
    for (let i = 0; i <= nu; i++) {
      const u = u0 + ((u1 - u0) * i) / nu;
      for (const v of [-w, 0, w]) {
        const p = new THREE.Vector3(Math.sin(v), Math.cos(u) * Math.cos(v), Math.sin(u) * Math.cos(v)).multiplyScalar(R + 0.006);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) { const A = i * 3 + j, B = A + 3; idx.push(A, A + 1, B, A + 1, B + 1, B); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(mesh(geo, mat(o.acento ?? DRC.naranja, { r: 0.5, side: THREE.DoubleSide })));
  }
  // Rejilla en la mentonera.
  for (let i = 0; i < 3; i++) {
    const p = esf(R + 0.004, PI / 2, tb + 0.12 + i * 0.07);
    const r = mesh(G.box(0.16, 0.022, 0.02, 0.009), mat("#3a3c44", { r: 0.6 })); r.position.copy(p); r.lookAt(p.clone().multiplyScalar(2)); g.add(r);
  }
  // Visor naranja oscuro con pestañas hasta las bisagras de los lados.
  const Rv = R + T + 0.01;
  const visor = new THREE.Group(); g.add(visor);
  const dv = (f) => smooth(clamp((Math.abs(f - PI / 2) - (a + 0.02)) / (PI / 2 - a - 0.02)));
  const v0 = (f) => lerp(tt - 0.08, PI / 2 - 0.13, dv(f)), v1 = (f) => lerp(tb + 0.07, PI / 2 + 0.1, dv(f));
  const vm = new THREE.MeshStandardMaterial({ color: o.visor ?? "#a8461a", roughness: 0.3, metalness: 0.1, transparent: true, opacity: o.opacidad ?? 0.82, side: THREE.DoubleSide, envMapIntensity: 1 });
  const vg = mesh(parche(Rv, -0.03, PI + 0.03, v0, v1, 72, 10), vm); vg.castShadow = false; visor.add(vg);
  const labio = [];
  for (let i = 0; i <= 40; i++) { const f = PI / 2 - (a + 0.05) + ((2 * (a + 0.05)) * i) / 40; labio.push(esf(Rv, f, v1(f) - 0.012)); }
  visor.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(labio), 60, 0.014, 6, false), mat("#5a240c", { r: 0.5 })));
  visor.add(at(mesh(G.box(0.07, 0.025, 0.03, 0.01), naranja), 0, Rv * Math.cos(v1(PI / 2)) - 0.005, Rv * Math.sin(v1(PI / 2)) + 0.012));
  for (const s of [-1, 1]) { const b = mesh(G.cyl(0.075, 0.075, 0.03, 24), mat("#2b2c32", { r: 0.5 })); b.rotation.z = PI / 2; b.position.set(s * (Rv + 0.012), 0, 0); g.add(b); const bo = mesh(G.cyl(0.03, 0.03, 0.012, 16), naranja); bo.rotation.z = PI / 2; bo.position.set(s * (Rv + 0.03), 0, 0); g.add(bo); }
  g.userData = { visor, abrir: (k) => { visor.rotation.x = -0.98 * clamp(k); }, R, Rv };
  g.userData.abrir(o.abierto ?? 0);
  return sombras(g);
}
// Pone el casco en la cabeza del muñeco y esconde lo que quedaría fuera de la
// cáscara (mechones de pelo). Devuelve el casco; queda en m.userData.casco.
export function ponerCasco(m, c) {
  const head = m.userData.head;
  c.position.set(...CASCO.centro); head.add(c);
  const cen = new THREE.Vector3(...CASCO.centro), v = new THREE.Vector3(), lim = CASCO.Rin - 0.012;
  const ocultos = [];
  head.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(head.matrixWorld).invert();
  head.traverse((o) => {
    if (!o.isMesh) return;
    let p = o; while (p && p !== head) { if (p === c) return; p = p.parent; }
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i).applyMatrix4(M);
      if (v.distanceTo(cen) > lim) { ocultos.push(o); o.visible = false; break; }
    }
  });
  c.userData.ocultos = ocultos;
  m.userData.casco = c;
  return c;
}
export function quitarCasco(m) {
  const c = m.userData.casco; if (!c) return;
  c.parent && c.parent.remove(c);
  for (const o of c.userData.ocultos || []) o.visible = true;
  m.userData.casco = null;
}

// ---------- paquete ----------
// Caja de cartón con cinta y etiqueta. Base en y = 0. userData.medidas.
export function caja(o = {}) {
  const w = o.ancho ?? 0.56, h = o.alto ?? 0.38, d = o.fondo ?? 0.42;
  const g = new THREE.Group();
  const carton = mat(o.color ?? "#c99560", { r: 0.85 });
  const cinta = mat("#e2bd84", { r: 0.5 });
  g.add(at(mesh(G.box(w, h, d, 0.035), carton), 0, h / 2, 0));
  // Solapas de la tapa (raya central) y cinta que la cruza y baja por los lados.
  g.add(at(mesh(caja0(0.008, 0.004, d - 0.02), mat("#8a6236", { r: 0.9 })), 0, h + 0.001, 0));
  g.add(at(mesh(caja0(0.1, 0.006, d + 0.008), cinta), 0, h + 0.002, 0));
  for (const s of [-1, 1]) g.add(at(mesh(caja0(0.1, 0.12, 0.006), cinta), 0, h - 0.06, s * (d / 2 + 0.003)));
  // Etiqueta blanca con franja naranja, «DR» y código de barras (de frente, +z).
  const et = canvasTex(256, 192, (c, W, H) => {
    c.fillStyle = "#fbfaf6"; roundRect(c, 0, 0, W, H, 18); c.fill();
    c.fillStyle = DRC.naranja; c.fillRect(0, 0, W, 46);
    c.fillStyle = "#fff"; c.font = "700 36px Poppins"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("DR", 16, 25);
    c.fillStyle = "#2a2a2e"; c.fillRect(16, 64, 150, 12); c.fillRect(16, 86, 110, 12);
    let x = 16; const r = prng(5);
    while (x < 230) { const bw = 3 + Math.floor(r() * 7); c.fillRect(x, 120, bw, 56); x += bw + 3 + Math.floor(r() * 5); }
  });
  const e = calco(et, 0.24, 0.18); e.position.set(w * 0.12, h * 0.46, d / 2 + 0.004); g.add(e);
  g.userData = { medidas: { w, h, d } };
  return sombras(g);
}
// Pone la caja en las dos manos del muñeco (palmas a los lados, a la altura
// del pecho) y resuelve los brazos. La caja queda como hijo de body del muñeco.
// o: { y (altura del centro, 1.0), z (distancia al frente), pose }. Devuelve la pose.
export function cargar(m, cj, o = {}) {
  const { w, h, d } = cj.userData.medidas;
  const body = m.userData.body;
  const p = { ...(o.pose || {}) };
  const cy = o.y ?? 1.0, cz = o.z ?? 0.335 + d / 2;
  body.add(cj); cj.position.set(0, cy - h / 2, cz); cj.rotation.set(0, 0, 0);
  m.pose(p); m.updateMatrixWorld(true);
  const caja3 = new THREE.Box3().setFromObject(cj.children[0]).expandByScalar(0.1);
  for (const s of [-1, 1]) {
    const obj = body.localToWorld(new THREE.Vector3(s * (w / 2 + 0.083 + 0.006), cy - 0.01, cz + 0.02));
    const nrm = new THREE.Vector3(-s, 0, 0).transformDirection(body.matrixWorld);
    const dd = new THREE.Vector3(0, -1, 0.35).normalize().transformDirection(body.matrixWorld);
    alcanzar(m, s, obj, nrm, p, { wN: 1.2, dedosDir: dd, wD: 0.3, fuera: [caja3], inicios: [[-0.9, 0, 0.1, -0.9], [-0.7, -s * 0.3, 0.05, -1.1], [-1.1, s * 0.2, 0.2, -0.6], [-0.5, -s * 0.6, 0.3, -1.4]] });
  }
  m.pose(p);
  // Dedos juntos que se apoyan en el costado de la caja (a 4 mm, sin entrar).
  for (const s of [-1, 1]) { m.userData.dedos[s](0.2); pulgar(m, s, "plano"); cerrarSobrePlano(m, s, cj.children[0], s); }
  m.userData.poseCarga = p;
  m.userData.agarrarCaja = () => { for (const s of [-1, 1]) cerrarSobrePlano(m, s, cj.children[0], s); };
  return p;
}

// ---------- carteles ----------
// Cartel de precio naranja con palito (la punta del palito en y = 0).
export function cartelOferta(texto = "Tu oferta", o = {}) {
  const w = o.ancho ?? 1.0, h = o.altoCartel ?? 0.56, palo = o.palo ?? 0.72;
  const g = new THREE.Group();
  const madera = mat("#ead2a8", { r: 0.8 });
  g.add(at(mesh(new THREE.ConeGeometry(0.03, 0.07, 12).rotateX(PI), madera), 0, 0.035, 0));
  g.add(at(mesh(G.cyl(0.03, 0.03, palo, 14), madera), 0, 0.07 + palo / 2, 0));
  const tabla = at(new THREE.Group(), 0, 0.07 + palo + h / 2 - 0.06, 0.04); g.add(tabla);
  tabla.add(mesh(G.box(w, h, 0.06, 0.05), mat(o.color ?? DRC.naranja, { r: 0.55 })));
  const tex = canvasTex(1024, Math.round((1024 * h) / w), (c, W, H) => {
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 10; roundRect(c, 26, 26, W - 52, H - 52, 40); c.stroke();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    const lineas = Array.isArray(texto) ? texto : [texto];
    let size = o.size ?? 200; c.font = `700 ${size}px Poppins`;
    while (Math.max(...lineas.map((l) => c.measureText(l).width)) > W - 140 && size > 40) { size -= 6; c.font = `700 ${size}px Poppins`; }
    lineas.forEach((l, i) => c.fillText(l, W / 2, H / 2 + 8 + (i - (lineas.length - 1) / 2) * size * 1.08));
  });
  const fr = calco(tex, w - 0.04, h - 0.04); fr.position.z = 0.032; tabla.add(fr);
  g.userData = { tabla, palo: 0.07 + palo, alto: 0.07 + palo + h - 0.06 };
  return sombras(g);
}
// Etiqueta de precio colgante (con hilo): el punto de donde cuelga en y = 0.
// Cuelga derecha, con la punta y el ojal arriba y el texto horizontal.
export function etiquetaColgante(texto = "Tu oferta", o = {}) {
  const w = o.ancho ?? 0.52, h = o.altoEtiqueta ?? 0.66, hilo = o.hilo ?? 0.26, pico = w * 0.36, r = 0.04;
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0, h / 2); sh.lineTo(w / 2, h / 2 - pico); sh.lineTo(w / 2, -h / 2 + r); sh.quadraticCurveTo(w / 2, -h / 2, w / 2 - r, -h / 2);
  sh.lineTo(-w / 2 + r, -h / 2); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 2 + r); sh.lineTo(-w / 2, h / 2 - pico); sh.closePath();
  const yo = h / 2 - pico * 0.62;
  const ag = new THREE.Path(); ag.absarc(0, yo, 0.034, 0, PI * 2, true); sh.holes.push(ag);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 });
  geo.translate(0, 0, -0.012);
  const tag = new THREE.Group(); tag.position.y = -hilo - yo; g.add(tag);
  tag.add(mesh(geo, mat(o.color ?? DRC.naranja, { r: 0.55 })));
  tag.add(at(mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 20), mat("#f5f5f7", { r: 0.6 })), 0, yo, 0)); // ojal
  const tH = h - pico - 0.06;
  const tex = canvasTex(512, Math.round((512 * tH) / w), (cx, W, H) => {
    cx.fillStyle = "#ffffff"; cx.textAlign = "center"; cx.textBaseline = "middle";
    const lineas = Array.isArray(texto) ? texto : String(texto).split(" ");
    let size = 150; cx.font = `700 ${size}px Poppins`;
    while ((Math.max(...lineas.map((l) => cx.measureText(l).width)) > W * 0.84 || lineas.length * size * 1.05 > H * 0.86) && size > 30) { size -= 4; cx.font = `700 ${size}px Poppins`; }
    lineas.forEach((l, i) => cx.fillText(l, W / 2, H / 2 + 6 + (i - (lineas.length - 1) / 2) * size * 1.05));
  });
  for (const s of [-1, 1]) { const f = calco(tex, w - 0.04, tH); f.position.set(0, -h / 2 + 0.03 + tH / 2, s * 0.024); if (s < 0) f.rotation.y = PI; tag.add(f); }
  // Hilo desde el ojal hasta el punto de colgar.
  const hm = mesh(G.cyl(0.007, 0.007, hilo, 6), mat("#f5f5f7", { r: 0.8 })); hm.position.y = -hilo / 2; g.add(hm);
  g.userData = { tag, alto: hilo + h - pico * 0.38 + h / 2 };
  return sombras(g);
}

// ---------- dinero, tarjeta y candado ----------
// Fajo de billetes verdes de juguete con su banda (base en y = 0).
export function billetes(o = {}) {
  const n = o.n ?? 8, w = o.ancho ?? 0.5, d = w * 0.48, t = 0.011;
  const g = new THREE.Group(), r = prng(o.semilla ?? 4);
  const verde = mat("#7cc576", { r: 0.8 }), verde2 = mat("#6ab365", { r: 0.8 });
  const tex = canvasTex(512, 246, (c, W, H) => {
    c.fillStyle = "#8fd08a"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#3f8a4a"; c.lineWidth = 10; roundRect(c, 14, 14, W - 28, H - 28, 16); c.stroke();
    c.fillStyle = "#b6e4b1"; c.beginPath(); c.ellipse(W / 2, H / 2, 64, 78, 0, 0, PI * 2); c.fill();
    c.strokeStyle = "#3f8a4a"; c.lineWidth = 6; c.stroke();
    c.fillStyle = "#3f8a4a"; for (const x of [70, W - 70]) { c.beginPath(); c.arc(x, H / 2, 30, 0, PI * 2); c.fill(); }
  });
  for (let i = 0; i < n; i++) {
    const b = at(mesh(G.box(w, t, d, 0.004), i % 2 ? verde : verde2), (r() - 0.5) * 0.02, t / 2 + i * t, (r() - 0.5) * 0.015);
    b.rotation.y = (r() - 0.5) * 0.06; g.add(b);
  }
  const top = g.children.at(-1);
  const cara = calco(tex, w - 0.006, d - 0.006); cara.rotation.x = -PI / 2; cara.position.set(top.position.x, n * t + 0.0015, top.position.z); cara.rotation.z = -top.rotation.y; g.add(cara);
  const bh = n * t + 0.008;
  g.add(at(mesh(G.box(0.09, bh, d + 0.012, 0.004), mat("#f5f5f7", { r: 0.7 })), 0, bh / 2, 0));
  g.add(at(mesh(G.box(0.092, 0.02, d + 0.014, 0.003), mat(DRC.naranja, { r: 0.6 })), 0, bh - 0.004, 0));
  g.userData = { alto: bh };
  return sombras(g);
}
// Tarjeta de crédito negra con onda naranja y chip dorado (de pie, frente +z).
export function tarjeta(o = {}) {
  const w = o.ancho ?? 0.6, h = w * 0.63, t = 0.018;
  const g = new THREE.Group();
  g.add(mesh(G.box(w, h, t, 0.04), mat("#16171b", { r: 0.5 })));
  const tex = canvasTex(1024, 645, (c, W, H) => {
    c.fillStyle = "#16171b"; roundRect(c, 0, 0, W, H, 60); c.fill();
    const gr = c.createLinearGradient(0, H, W, 0); gr.addColorStop(0, DRC.naranja2); gr.addColorStop(1, DRC.naranja);
    c.fillStyle = gr; c.beginPath(); c.moveTo(W * 0.42, H); c.bezierCurveTo(W * 0.62, H * 0.62, W * 0.78, H * 0.5, W, H * 0.18); c.lineTo(W, H); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.9)"; c.font = "700 70px Poppins"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("DR", 70, 100);
    c.fillStyle = "rgba(255,255,255,0.75)"; for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(80 + k * 170 + i * 30, 440, 9, 0, PI * 2); c.fill(); }
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 9; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(W - 120, 110, 22 + i * 20, -0.7, 0.7); c.stroke(); }
  });
  const f = calco(tex, w - 0.01, h - 0.01); f.position.z = t / 2 + 0.002; g.add(f);
  g.add(at(mesh(G.box(w * 0.16, h * 0.2, 0.01, 0.012), mat("#e0b44a", { r: 0.35, m: 0.8 })), -w * 0.3, h * 0.02, t / 2 + 0.004));
  g.add(at(mesh(caja0(w * 0.98, h * 0.16, 0.004), mat("#2a2b30", { r: 0.6 })), 0, h * 0.25, -t / 2 - 0.002));
  g.userData = { ancho: w, alto: h };
  return sombras(g);
}
// Candado naranja con arco de acero que se abre (sube y gira). Base en y = 0.
export function candado(o = {}) {
  const w = o.ancho ?? 0.5, h = w * 0.84, d = w * 0.42;
  const g = new THREE.Group();
  g.add(at(mesh(G.box(w, h, d, 0.08), mat(o.color ?? DRC.naranja, { r: 0.5 })), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.01, h * 0.12, d + 0.01, 0.03), mat(DRC.naranja2, { r: 0.55 })), 0, h * 0.86, 0));
  const ojo = mat("#1b1c21", { r: 0.6 });
  g.add(at(mesh(G.cyl(0.05, 0.05, 0.02, 20), ojo), 0, h * 0.5, d / 2 + 0.002)).children.at(-1).rotation.x = PI / 2;
  g.add(at(mesh(G.box(0.035, 0.09, 0.02, 0.012), ojo), 0, h * 0.42, d / 2 + 0.002));
  // Arco: pata larga a la izquierda (eje de giro), curva arriba y pata corta.
  const ri = w * 0.3, tr = w * 0.075, acero = mat("#a7adb7", { r: 0.35, m: 0.75 });
  const arco = at(new THREE.Group(), -ri, h - 0.02, 0); g.add(arco);
  const pts = [];
  const largo = h * 0.5;
  for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3(0, (largo * i) / 6, 0));
  for (let i = 1; i < 16; i++) { const q = PI - (i / 16) * PI; pts.push(new THREE.Vector3(ri + Math.cos(q) * ri, largo + Math.sin(q) * ri, 0)); }
  for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3(2 * ri, largo - (largo * 0.9 * i) / 6, 0));
  arco.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, tr, 12, false), acero));
  arco.add(at(mesh(G.sph(tr, 12), acero), 2 * ri, largo * 0.1, 0));
  g.userData = { arco, abrir: (k) => { arco.position.y = h - 0.02 + 0.12 * w * E.out(seg01(k, 0, 0.45)); arco.rotation.y = -PI * 0.62 * E.inOut(seg01(k, 0.4, 1)); }, alto: h + largo + ri };
  g.userData.abrir(o.abierto ?? 0);
  return sombras(g);
}
const seg01 = (k, a, b) => clamp((k - a) / (b - a));

// ---------- teléfono ----------
// Teléfono de juguete de pie (pantalla hacia +z), base en y = 0.
// userData.dibujar(globos, o): globos = [{ texto, mio (true: derecha naranja), k (0..1, crece) }],
// o = { nombre: "Tu conductor" }. Solo vuelve a pintar si algo cambió.
export function telefono(o = {}) {
  const w = o.ancho ?? 0.56, h = w * 1.95, t = 0.07;
  const g = new THREE.Group();
  const cuerpo = at(new THREE.Group(), 0, h / 2, 0); g.add(cuerpo);
  cuerpo.add(mesh(G.box(w, h, t, 0.075), mat(o.color ?? "#1b1c21", { r: 0.5 })));
  cuerpo.add(at(mesh(G.box(0.012, 0.12, 0.03, 0.005), mat(DRC.naranja, { r: 0.5 })), w / 2 + 0.003, h * 0.22, 0));
  const W = 512, H = Math.round(512 * 1.95);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const scr = new THREE.Mesh(G.box(w - 0.05, h - 0.06, 0.004, 0.035), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: o.brillo ?? 0.75, roughness: 0.6 }));
  scr.position.z = t / 2 + 0.001; scr.receiveShadow = true; cuerpo.add(scr);
  // UV de la caja redondeada: la cara de frente usa todo el mapa.
  let clave = "";
  const dibujar = (globos = [], op = {}) => {
    const k = JSON.stringify([globos, op]);
    if (k === clave) return; clave = k;
    const c = cv.getContext("2d");
    c.fillStyle = "#f4f1ec"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#17181c"; c.fillRect(0, 0, W, 150);
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(76, 88, 38, 0, PI * 2); c.fill();
    c.fillStyle = "#fff"; c.font = "700 34px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(op.inicial ?? "DR", 76, 90);
    c.textAlign = "left"; c.font = "700 38px Poppins"; c.fillText(op.nombre ?? "Tu conductor", 132, 78);
    c.fillStyle = "#7be08a"; c.beginPath(); c.arc(140, 116, 8, 0, PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.7)"; c.font = "600 24px Poppins"; c.fillText(op.estado ?? "en línea", 156, 118);
    // Globos de abajo hacia arriba (el último, abajo).
    let y = H - 70;
    c.font = "600 36px Poppins";
    for (let i = globos.length - 1; i >= 0; i--) {
      const gb = globos[i], kk = clamp(gb.k ?? 1);
      if (kk <= 0) continue;
      const lineas = partir(c, gb.texto, W - 170);
      const bh = 34 + lineas.length * 44, bw = Math.min(W - 110, Math.max(...lineas.map((l) => c.measureText(l).width)) + 48);
      const x = gb.mio ? W - 36 - bw : 36;
      c.save();
      const ox = gb.mio ? x + bw : x, oy = y;
      c.translate(ox, oy); const e = E.outBack(kk); c.scale(e, e); c.translate(-ox, -oy);
      c.globalAlpha = clamp(kk * 2);
      c.fillStyle = gb.mio ? DRC.naranja : "#ffffff";
      roundRect(c, x, y - bh, bw, bh, 30); c.fill();
      if (!gb.mio) { c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 3; c.stroke(); }
      c.fillStyle = gb.mio ? "#ffffff" : "#1b1c21"; c.textAlign = "left"; c.textBaseline = "middle";
      lineas.forEach((l, j) => c.fillText(l, x + 24, y - bh + 39 + j * 44));
      c.restore();
      y -= (bh + 26) * E.out(kk);
    }
    tex.needsUpdate = true;
  };
  dibujar([]);
  g.userData = { dibujar, pantalla: scr, alto: h };
  return sombras(g);
}
function partir(c, txt, max) {
  const out = []; let l = "";
  for (const p of String(txt).split(" ")) { const tst = l ? l + " " + p : p; if (c.measureText(tst).width > max && l) { out.push(l); l = p; } else l = tst; }
  if (l) out.push(l);
  return out;
}

// ---------- Miami ----------
// Palmera de juguete: tronco de anillos curvo, cocos y hojas caídas.
export function palmera(o = {}) {
  const H = o.alto ?? 3.2, r = prng(o.semilla ?? 11);
  const g = new THREE.Group();
  const inc = o.inclinacion ?? 0.35, dirA = o.dir ?? 0.6;
  const P = (u) => new THREE.Vector3(Math.cos(dirA) * inc * u * u * H * 0.3, u * H, Math.sin(dirA) * inc * u * u * H * 0.3);
  const n = 10, troncoM = [mat("#b38a5e", { r: 0.85 }), mat("#a07a50", { r: 0.85 })];
  for (let i = 0; i < n; i++) {
    const a = P(i / n), b = P((i + 1) / n), L = a.distanceTo(b);
    const r0 = lerp(0.15, 0.09, i / n), r1 = lerp(0.15, 0.09, (i + 1) / n);
    const s = mesh(G.cyl(r1 * 1.08, r0, L * 1.04, 18), troncoM[i % 2]);
    s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(s);
  }
  const top = P(1);
  g.add(at(mesh(G.sph(0.14, 18), mat("#5e8a3c", { r: 0.85 })), top.x, top.y + 0.02, top.z));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.4; g.add(at(mesh(G.sph(0.085, 16), mat("#6b4524", { r: 0.75 })), top.x + Math.cos(a) * 0.12, top.y - 0.08, top.z + Math.sin(a) * 0.12)); }
  const hojaM = [mat(o.verde ?? "#4e9a46", { r: 0.8, side: THREE.DoubleSide }), mat(o.verde2 ?? "#66b552", { r: 0.8, side: THREE.DoubleSide })];
  const nh = o.hojas ?? 8;
  for (let i = 0; i < nh; i++) {
    const az = (i / nh) * PI * 2 + r() * 0.3, L = (o.largoHoja ?? 1.35) * (0.85 + r() * 0.3), sube = 0.35 + r() * 0.25;
    g.add(mesh(hojaGeo(top, az, L, sube, 0.2 + r() * 0.04), hojaM[i % 2]));
  }
  g.userData = { alto: H + 0.5, copa: top };
  return sombras(g);
}
// Hoja de palmera: tira que sale de la copa, sube un poco y cae, con la nervadura
// levantada (forma de V) y el borde en dientes (los folíolos).
function hojaGeo(o, az, L, sube, ancho) {
  const N = 26, pos = [], idx = [];
  const d = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), lado = new THREE.Vector3(-d.z, 0, d.x);
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const c = o.clone().addScaledVector(d, u * L).add(new THREE.Vector3(0, sube * u * 1.6 - (sube + 0.75) * u * u * 1.15, 0));
    const w = ancho * Math.pow(Math.sin(PI * Math.min(1, u * 1.08 + 0.04)), 0.65) * (1 - 0.32 * Math.abs(Math.sin(u * PI * 9)));
    for (const s of [-1, 0, 1]) {
      const p = c.clone().addScaledVector(lado, s * w);
      if (s !== 0) p.y -= w * 0.45; else p.y += 0.012;
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const A = i * 3 + j, B = A + 3; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
const PASTEL = {
  rosa: { pared: "#f4b9c4", acento: "#3fae9f", letrero: "#e2557a" },
  menta: { pared: "#ade6cf", acento: "#f08fae", letrero: "#e2557a" },
  crema: { pared: "#f6e6c6", acento: "#e9876a", letrero: "#e9876a" },
  celeste: { pared: "#a9d8f1", acento: "#f3b27f", letrero: "#ef7d5a" },
};
// Edificio bajo art déco de Miami (frente +z, base en y = 0).
// o: { color, ancho 3.0, alto 2.6, fondo 1.8, pisos 2, letrero (texto), neon }.
export function edificioDeco(o = {}) {
  const P = PASTEL[o.color] ?? { pared: o.color ?? PASTEL.rosa.pared, acento: o.acento ?? PASTEL.rosa.acento, letrero: o.acento ?? PASTEL.rosa.letrero };
  const w = o.ancho ?? 3.0, h = o.alto ?? 2.6, d = o.fondo ?? 1.8, pisos = o.pisos ?? 2;
  const g = new THREE.Group();
  const pared = mat(P.pared, { r: 0.85 }), acento = mat(o.acento ?? P.acento, { r: 0.75 }), blanco = mat("#fbf6ee", { r: 0.8 });
  const vidrio = mat("#7fb6c8", { r: 0.3, m: 0.1 });
  g.add(at(mesh(G.box(w, h, d, 0.12), pared), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.06, 0.22, d + 0.06, 0.06), acento), 0, 0.11, 0)); // zócalo
  g.add(at(mesh(G.box(w + 0.08, 0.14, d + 0.08, 0.05), blanco), 0, h + 0.03, 0)); // cornisa
  // Torre central escalonada con ranuras y ojos de buey.
  const tw = Math.min(0.62, w * 0.22);
  g.add(at(mesh(G.box(tw, h + 0.55, 0.3, 0.06), acento), 0, (h + 0.55) / 2, d / 2 + 0.06));
  g.add(at(mesh(G.box(tw * 0.62, 0.36, 0.26, 0.05), acento), 0, h + 0.7, d / 2 + 0.03));
  if (!o.letrero) for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(0.04, h * 0.55, 0.02, 0.01), blanco), (i - 1) * tw * 0.26, h * 0.62, d / 2 + 0.215));
  // Pisos: ventanas con marco blanco y una visera («ceja») encima.
  const anchoLado = (w - tw) / 2 - 0.22, nv = Math.max(1, Math.round(anchoLado / 0.62));
  const hp = (h - 0.3) / pisos;
  for (let pi = 0; pi < pisos; pi++) {
    const y = 0.3 + hp * pi + hp * 0.5;
    if (pi === 0 && o.puerta !== false) continue;
    for (const s of [-1, 1]) for (let i = 0; i < nv; i++) {
      const x = s * (tw / 2 + 0.16 + ((i + 0.5) * anchoLado) / nv);
      g.add(at(mesh(G.box(0.46, 0.52, 0.03, 0.03), blanco), x, y, d / 2 + 0.012));
      g.add(at(mesh(G.box(0.36, 0.42, 0.03, 0.02), vidrio), x, y, d / 2 + 0.022));
      g.add(at(mesh(G.box(0.025, 0.42, 0.02, 0.01), blanco), x, y, d / 2 + 0.035));
    }
    g.add(at(mesh(G.box(w - 0.1, 0.05, 0.2, 0.02), blanco), 0, y + 0.36, d / 2 + 0.1));
  }
  // Planta baja: puerta en la torre y vitrinas con toldo a los lados.
  if (o.puerta !== false) {
    g.add(at(mesh(G.box(0.44, 0.78, 0.04, 0.03), mat("#2f5f66", { r: 0.5 })), 0, 0.39 + 0.12, d / 2 + 0.22));
    g.add(at(mesh(G.box(0.3, 0.5, 0.02, 0.02), vidrio), 0, 0.56, d / 2 + 0.245));
    for (const s of [-1, 1]) {
      const x = s * (tw / 2 + 0.16 + anchoLado / 2);
      g.add(at(mesh(G.box(anchoLado - 0.06, 0.56, 0.03, 0.03), blanco), x, 0.62, d / 2 + 0.012));
      g.add(at(mesh(G.box(anchoLado - 0.16, 0.46, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: o.luz ?? 0.35, roughness: 0.4 })), x, 0.62, d / 2 + 0.022));
      const toldo = at(mesh(G.box(anchoLado, 0.06, 0.36, 0.025), acento), x, 1.0, d / 2 + 0.16); toldo.rotation.x = 0.3; g.add(toldo);
    }
  }
  if (!o.letrero) for (let i = 0; i < 2; i++) { const oj = at(mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), blanco), 0, h - 0.25 - i * 0.3, d / 2 + 0.215); g.add(oj); g.add(at(mesh(G.cyl(0.055, 0.055, 0.02, 16), vidrio), 0, h - 0.25 - i * 0.3, d / 2 + 0.21)).children.at(-1).rotation.x = PI / 2; }
  // Letrero opcional: letras una sobre otra en una placa que sale de la torre
  // (como los hoteles de Ocean Drive); con o.neon las letras brillan.
  if (o.letrero) {
    const L = [...o.letrero.toUpperCase()].slice(0, 7), lh = Math.min(0.3, (h + 0.2 - 1.0) / L.length);
    const ph = L.length * lh + 0.14, pw = tw * 0.78, y0 = Math.min(h + 0.35 - ph / 2, 1.0 + ph / 2);
    g.add(at(mesh(G.box(pw, ph, 0.08, 0.04), blanco), 0, y0, d / 2 + 0.25));
    const tex = canvasTex(256, Math.round((256 * ph) / pw), (c, W, H) => {
      c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${Math.round((H / L.length) * 0.78)}px Poppins`;
      if (o.neon) { c.shadowColor = P.letrero; c.shadowBlur = 18; }
      c.fillStyle = o.neon ? "#fff2f5" : P.letrero;
      L.forEach((ch, i) => c.fillText(ch, W / 2, ((0.07 / ph) * H) + ((i + 0.5) * (H - (0.14 / ph) * H)) / L.length + 4));
    });
    const c = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.02, ph - 0.02), matTex(tex, { transparent: true, ...(o.neon ? { emissive: "#ffffff", ei: 1.3 } : {}) }));
    c.position.set(0, y0, d / 2 + 0.293); g.add(c);
  }
  g.userData = { alto: h + 0.9, ancho: w, fondo: d };
  return sombras(g);
}

// ---------- personajes ----------
// Clienta de Miami: pelo largo oscuro, camisa coral o turquesa, aros dorados.
// o: { camisa: "coral" | "turquesa" | hex, piel, pelo, pantalon, tag }.
export function clienta(o = {}) {
  const camisa = o.camisa === "turquesa" ? "#22b3b0" : o.camisa && o.camisa !== "coral" ? o.camisa : "#ff6f61";
  const pelo = o.pelo ?? "#20140f", piel = o.piel ?? "#c98f62";
  // Pantalón largo de mezclilla: el crema sobre piel clara se leía como piernas
  // desnudas bajo una camisa corta (auditoría v2, 38.5 s).
  const m = toy({ shirt: camisa, pants: o.pantalon ?? "#3b5b8c", shoes: o.zapatos ?? "#f3f1ec", sleeve: "skin", belt: "#c9a46a", hairColor: pelo, skin: piel, skin2: o.piel2 ?? "#b87a4e", tag: o.tag });
  const head = m.userData.head, hm = mat(pelo, { r: 0.75 }), hm2 = mat("#" + new THREE.Color(pelo).lerp(new THREE.Color("#6a4126"), 0.25).getHexString(), { r: 0.75 });
  // Capa de pelo: alta en la frente, tapa las orejas y baja por la nuca.
  const cap = capaPelo(0.5, PI * 0.27, PI * 0.6, PI * 0.74, hm, 4); cap.castShadow = true; cap.position.set(0, 0.02, -0.02); head.add(cap);
  // Raya al lado y volumen arriba.
  for (const [x, y, z, sx, sy, sz, rz] of [[-0.12, 0.4, 0.12, 0.32, 0.16, 0.3, 0.3], [0.16, 0.38, 0.1, 0.3, 0.17, 0.32, -0.35], [0.0, 0.36, -0.18, 0.42, 0.2, 0.34, 0]]) {
    const b = at(mesh(G.sph(1, 32), hm), x, y, z); b.scale.set(sx, sy, sz); b.rotation.z = rz; head.add(b);
  }
  // Mechones que enmarcan la cara (bajan delante de las orejas hasta la mandíbula).
  for (const s of [-1, 1]) {
    const l = mesh(G.cap(0.1, 0.42, 16), s > 0 ? hm : hm2); l.scale.set(0.95, 1, 0.75); l.scale.set(1.15, 1, 1.05); l.position.set(s * 0.385, -0.12, 0.07); l.rotation.set(0.12, 0, s * 0.1); head.add(l);
  }
  // Pelo largo por la espalda: mechones anchos detrás del torso.
  for (const [x, len, rz, tono] of [[-0.27, 0.34, 0.1, 0], [-0.09, 0.42, 0.03, 1], [0.09, 0.4, -0.03, 0], [0.27, 0.32, -0.1, 1]]) {
    const l = mesh(G.cap(0.12, len, 16), tono ? hm2 : hm); l.scale.set(1.05, 1, 0.62);
    l.position.set(x, -0.3 - len / 2 + 0.25, -0.34); l.rotation.set(-0.16, 0, rz); head.add(l);
  }
  // Aros dorados.
  for (const s of [-1, 1]) { const a = mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), mat("#e3b341", { r: 0.35, m: 0.8 })); a.position.set(s * 0.47, -0.17, 0.0); a.rotation.y = PI / 2; head.add(a); }
  // Cejas amables: finas, arqueadas hacia arriba (el centro 13 mm más alto que
  // las puntas) y con la punta de adentro un poco más alta. Rectas se leían en V
  // (enojo) con la cabeza girada o mirando abajo (auditoría v1: 11.6, 39.3, 70.8 s).
  for (const e of m.userData.eyes) {
    const bp = e.brow.geometry.attributes.position;
    for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) + 0.006 - y * y * 2.0); }
    bp.needsUpdate = true; e.brow.geometry.computeVertexNormals();
    e.brow.rotation.z = PI / 2 - 0.12 * e.s; e.brow.scale.x = 0.75;
  }
  // Mangas cortas de la camisa, con el hombro del torso también de la camisa (auditor v5: cuña de piel).
  for (const s of [-1, 1]) m.userData.spine.add(at(mesh(G.sph(0.163, 24), mat(camisa, { r: 0.65 })), 0.36 * s, 0.585, 0));
  for (const s of [-1, 1]) m.userData.arms[s].sh.add(at(mesh(G.cyl(0.136, 0.132, 0.16, 20), mat(camisa, { r: 0.65 })), 0, -0.07, 0), at(mesh(G.sph(0.142, 20), mat(camisa, { r: 0.65 })), 0, 0, 0));
  // Pantalón hasta la cintura: debajo del cinturón el torso era de la camisa y
  // se leía como calzones (auditoría v2). Media esfera achatada del color del
  // pantalón, del cinturón para abajo.
  // El borde de arriba queda escondido dentro del cinturón (radio 0.355-0.36).
  const cadera = mesh(new THREE.SphereGeometry(0.348, 40, 16, 0, PI * 2, PI / 2, PI / 2), mat(o.pantalon ?? "#3b5b8c", { r: 0.7 }));
  cadera.scale.set(1, 0.68, 0.815); cadera.position.set(0, 0.0, 0); cadera.castShadow = true; m.userData.spine.add(cadera);
  return m;
}
// Conductor de Delivery Rush: chaqueta negra con franja naranja; casco opcional.
// o: { casco: true | false, visorAbierto: 0..1, piel, pelo, tag }.
export function conductor(o = {}) {
  const jac = o.chaqueta ?? "#2e3038";
  const m = toy({ shirt: jac, pants: o.pantalon ?? "#2d3850", shoes: "#141417", belt: "#121214", hair: o.peinado ?? (o.casco ? "short" : "tufts"), hairColor: o.pelo ?? "#1b130e", fadeColor: "#2a1d15", skin: o.piel ?? "#b97c50", skin2: o.piel2 ?? "#a56b42", tag: o.tag });
  const sp = m.userData.spine, naranja = mat(DRC.naranja, { r: 0.55 });
  // Franja del pecho alrededor del torso, cuello alto y franjas en las mangas.
  const fr = at(mesh(G.cyl(0.366, 0.366, 0.075, 40), naranja), 0, 0.42, 0); fr.scale.set(1, 1, 0.82); sp.add(fr);
  const cu = at(mesh(G.cyl(0.19, 0.22, 0.1, 28), mat(jac, { r: 0.65 })), 0, 0.82, 0); cu.scale.set(1, 1, 0.9); sp.add(cu);
  for (const s of [-1, 1]) m.userData.arms[s].sh.add(at(mesh(G.cyl(0.117, 0.117, 0.04, 20), naranja), 0, -0.2, 0));
  if (o.casco) { const c = casco({ abierto: o.visorAbierto ?? 1 }); ponerCasco(m, c); }
  return m;
}

// ---------- suelos ----------
// Losa de diorama con borde redondeado (cara de arriba en y = 0).
export function piso(o = {}) {
  const w = o.ancho ?? 8, d = o.fondo ?? 6, h = o.alto ?? 0.35;
  const g = new THREE.Group();
  g.add(at(mesh(G.box(w + 0.16, h, d + 0.16, o.radio ?? 0.16), mat(o.borde ?? "#2a2b31", { r: 0.8 })), 0, -0.05 - h / 2 + 0.02, 0));
  g.add(at(mesh(G.box(w, 0.1, d, 0.05), mat(o.color ?? "#e9d9be", { r: 0.9 })), 0, -0.05, 0));
  g.userData = { ancho: w, fondo: d };
  return sombras(g);
}
// Tramo de calle a lo largo de x (centro en z = 0): asfalto en y = 0 con
// líneas, cordón y aceras de baldosas (cara de arriba en y = 0.1).
// o: { largo 12, ancho 3.4 (asfalto), acera 1.4, aceras: "ambas" | "atras" | "frente", cebra: x }.
export function calle(o = {}) {
  const L = o.largo ?? 12, A = o.ancho ?? 3.4, ac = o.acera ?? 1.4;
  const g = new THREE.Group();
  g.add(at(mesh(G.box(L, 0.1, A, 0.02), mat(o.asfalto ?? "#3d3f47", { r: 0.95 })), 0, -0.05, 0));
  const blanco = mat("#eeeae2", { r: 0.8 }), amarillo = mat("#f2c14e", { r: 0.75 });
  // Raya amarilla del centro: se corta en el paso de cebra.
  for (let x = -L / 2 + 0.4; x < L / 2 - 0.4; x += 1.2) if (o.cebra == null || Math.abs(x + 0.31 - o.cebra) > 0.62) g.add(at(mesh(caja0(0.62, 0.01, 0.09), amarillo), x + 0.31, 0.004, 0));
  for (const s of [-1, 1]) g.add(at(mesh(caja0(L - 0.1, 0.01, 0.06), blanco), 0, 0.004, s * (A / 2 - 0.18)));
  if (o.cebra != null) for (let i = 0; i < 6; i++) g.add(at(mesh(caja0(0.5, 0.012, 0.22), blanco), o.cebra, 0.005, -A / 2 + 0.45 + i * ((A - 0.9) / 5)));
  const lados = o.aceras === "atras" ? [-1] : o.aceras === "frente" ? [1] : [-1, 1];
  const cordon = mat("#d4cdc0", { r: 0.85 }), baldosa = mat(o.baldosa ?? "#efe0c8", { r: 0.9 }), junta = mat("#d8c6aa", { r: 0.9 });
  for (const s of lados) {
    g.add(at(mesh(G.box(L, 0.16, 0.14, 0.03), cordon), 0, 0.03, s * (A / 2 + 0.07)));
    const zc = s * (A / 2 + 0.14 + ac / 2);
    g.add(at(mesh(G.box(L, 0.14, ac, 0.02), baldosa), 0, 0.03, zc));
    for (let x = -L / 2 + 0.7; x < L / 2; x += 0.7) g.add(at(mesh(caja0(0.025, 0.004, ac - 0.06), junta), x, 0.1015, zc));
    g.add(at(mesh(caja0(L - 0.04, 0.004, 0.025), junta), 0, 0.1015, zc));
  }
  g.userData = { largo: L, ancho: A, yAcera: 0.1, zAcera: lados.map((s) => s * (A / 2 + 0.14 + ac / 2)) };
  return sombras(g);
}
