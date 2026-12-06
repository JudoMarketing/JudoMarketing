// Escenas 6 y 7 (34.6 a 45.0 s; ronda 7: el corte al $99 pasó a 45.0): el ajedrez. Un peón no puede mover de frente
// al rey gigante; con un plan se desliza, salta como caballo, se corona reina
// y gana presencia. «We don't try to stop the big players head-on. We build
// strategies so your business has less friction, more agility, and can scale
// its online presence.»
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, dustPuff, shake, blinkAt, cloud } from "./kit.js";

const V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
function lathe(pts, m, s = 48) { return mesh(new THREE.LatheGeometry(V2(pts), s), m); }

function cara(o = {}) {
  // Ojos grandes de juguete, cejas y boca, para ponerlos en una pieza.
  const g = new THREE.Group();
  const eyeM = mat("#111018", { r: 0.2 }), shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const e = at(new THREE.Group(), (o.gap ?? 0.09) * s, 0, 0); g.add(e);
    const ball = mesh(G.sph(o.eye ?? 0.055, 16), eyeM, false); ball.scale.set(0.85, 1.15, 0.5); e.add(ball);
    e.add(at(mesh(G.sph((o.eye ?? 0.055) * 0.32, 8), shine, false), 0.015, 0.022, 0.03));
    const b = at(mesh(G.cap(0.014 * (o.k ?? 1), 0.07 * (o.k ?? 1), 6), mat(o.brow ?? "#111018", { r: 0.5 }), false), 0, (o.eye ?? 0.055) * 1.9, 0.01);
    b.rotation.z = Math.PI / 2; e.add(b);
    eyes.push(e); brows.push({ b, s });
  }
  const mouth = at(mesh(new THREE.CircleGeometry(0.035 * (o.k ?? 1), 20, Math.PI, Math.PI), mat("#3a1222", { r: 0.6 }), false), 0, -(o.eye ?? 0.055) * 1.6, 0.012);
  g.add(mouth);
  g.userData = { eyes, brows, mouth };
  g.set = (p = {}) => {
    for (const e of eyes) { e.scale.y = 1 - (p.blink ?? 0) * 0.9; e.position.y = p.lookY ?? 0; e.position.x = (o.gap ?? 0.09) * Math.sign(e.position.x || 1) + (p.lookX ?? 0); }
    eyes[0].position.x = -(o.gap ?? 0.09) + (p.lookX ?? 0); eyes[1].position.x = (o.gap ?? 0.09) + (p.lookX ?? 0);
    for (const { b, s } of brows) { b.rotation.z = Math.PI / 2 + (p.angry ?? 0) * s; b.position.y = (o.eye ?? 0.055) * 1.9 + (p.brow ?? 0); }
    mouth.scale.set(p.mw ?? 1, p.mh ?? 0.8, 1);
  };
  g.set({});
  return g;
}
function peon(m) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.add(lathe([[0, 0], [0.4, 0], [0.42, 0.04], [0.42, 0.1], [0.36, 0.14], [0.3, 0.2], [0.24, 0.3], [0.2, 0.45], [0.19, 0.55], [0.27, 0.6], [0.28, 0.64], [0.18, 0.69], [0, 0.69]], m));
  const head = at(new THREE.Group(), 0, 0.9, 0); body.add(head);
  head.add(mesh(G.sph(0.25, 32), m));
  const face = cara({ eye: 0.05, gap: 0.085 }); face.position.set(0, 0.02, 0.235); head.add(face);
  g.userData = { body, head, face };
  return g;
}
function rey(m, accent) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.5, 0], [0.52, 0.05], [0.52, 0.12], [0.44, 0.16], [0.4, 0.22], [0.31, 0.35], [0.26, 0.6], [0.24, 0.8], [0.33, 0.85], [0.34, 0.9], [0.25, 0.93], [0.3, 1.05], [0.34, 1.12], [0.3, 1.16], [0, 1.16]], m));
  g.add(at(mesh(G.box(0.07, 0.24, 0.07, 0.02), accent), 0, 1.27, 0));
  g.add(at(mesh(G.box(0.2, 0.07, 0.07, 0.02), accent), 0, 1.3, 0));
  const face = cara({ eye: 0.045, gap: 0.08, k: 1.1 }); face.position.set(0, 0.68, 0.25); g.add(face);
  g.userData = { face };
  return g;
}
function reina(m, gold) {
  // Silueta de reina de verdad: base ancha, cintura fina y alta, collar y una
  // copa abierta con puntas (la corona) y la bolita arriba. Sin cara de peón.
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.5, 0], [0.52, 0.05], [0.52, 0.12], [0.44, 0.16], [0.4, 0.22], [0.3, 0.34], [0.22, 0.55], [0.17, 0.85], [0.16, 1.02], [0.27, 1.07], [0.28, 1.12], [0.18, 1.16], [0.17, 1.22], [0.24, 1.36], [0.33, 1.5], [0.3, 1.52], [0.2, 1.47], [0, 1.47]], m));
  const crown = at(new THREE.Group(), 0, 1.5, 0); g.add(crown);
  const aro = mesh(new THREE.TorusGeometry(0.31, 0.03, 10, 40), gold); aro.rotation.x = Math.PI / 2; crown.add(aro);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const pico = at(mesh(new THREE.ConeGeometry(0.06, 0.2, 10), gold), Math.cos(a) * 0.3, 0.09, Math.sin(a) * 0.3); pico.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); crown.add(pico);
    crown.add(at(mesh(G.sph(0.04, 10), gold), Math.cos(a) * 0.33, 0.2, Math.sin(a) * 0.33));
  }
  crown.add(at(mesh(G.sph(0.12, 20), gold), 0, 0.06, 0));
  const face = cara({ eye: 0.04, gap: 0.075 }); face.position.set(0, 0.78, 0.185); g.add(face);
  g.userData = { face, crown };
  return g;
}
function torre(m) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.34, 0.16], [0.3, 0.25], [0.28, 0.6], [0.36, 0.65], [0.36, 0.82], [0, 0.82]], m));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; g.add(at(mesh(G.box(0.16, 0.14, 0.12, 0.02), m), Math.cos(a) * 0.27, 0.88, Math.sin(a) * 0.27)).children.at(-1).rotation.y = -a; }
  return g;
}
function alfil(m) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.4, 0], [0.4, 0.1], [0.32, 0.15], [0.26, 0.25], [0.2, 0.55], [0.27, 0.6], [0.18, 0.64], [0.21, 0.78], [0.17, 0.92], [0.08, 1.0], [0, 1.02]], m));
  g.add(at(mesh(G.sph(0.06, 12), m), 0, 1.06, 0));
  return g;
}
// Ronda 8: el ejército del rey gigante (peones sin cara y caballos), para que
// el tablero se lea como una partida y no como piezas sueltas.
function peonBlanco(m) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  cuerpo.add(lathe([[0, 0], [0.4, 0], [0.42, 0.04], [0.42, 0.1], [0.36, 0.14], [0.3, 0.2], [0.24, 0.3], [0.2, 0.45], [0.19, 0.55], [0.27, 0.6], [0.28, 0.64], [0.18, 0.69], [0, 0.69]], m, 32));
  cuerpo.add(at(mesh(G.sph(0.25, 24), m), 0, 0.9, 0));
  g.userData = { cuerpo };
  return g;
}
function caballo(m) {
  // Base de torre baja, cuello inclinado, cabeza con hocico hacia delante (+z),
  // orejas y crin: se lee como caballo de ajedrez desde cualquier lado.
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.34, 0.16], [0.3, 0.26], [0.3, 0.32], [0, 0.32]], m, 32));
  const cuello = at(mesh(G.box(0.3, 0.56, 0.36, 0.1), m), 0, 0.56, -0.04); cuello.rotation.x = -0.28; g.add(cuello);
  const cabeza = at(mesh(G.box(0.26, 0.24, 0.5, 0.1), m), 0, 0.84, 0.1); cabeza.rotation.x = 0.42; g.add(cabeza);
  for (const s of [-1, 1]) { const o = at(mesh(new THREE.ConeGeometry(0.05, 0.15, 8), m), 0.07 * s, 1.0, -0.06); o.rotation.x = -0.2; g.add(o); }
  const crin = at(mesh(G.box(0.08, 0.6, 0.12, 0.04), m), 0, 0.66, -0.2); crin.rotation.x = -0.3; g.add(crin);
  return g;
}
function iconTex(kind) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#7b2dff"; g.fillStyle = "#7b2dff"; g.lineWidth = 12; g.lineCap = "round";
    if (kind === "web") {
      g.beginPath(); g.arc(128, 128, 62, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(128, 128, 28, 62, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(66, 128); g.lineTo(190, 128); g.stroke();
    } else if (kind === "pin") {
      g.beginPath(); g.arc(128, 104, 46, Math.PI, 0); g.lineTo(128, 196); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 104, 18, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = "#ffb400"; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 30 : 70; g.lineTo(128 + Math.cos(a) * r, 132 + Math.sin(a) * r); }
      g.closePath(); g.fill();
    }
  });
}

// Cinta plana del plan (ronda 7): borde oscuro abajo, cinta dorada encima y
// una flecha al final. reveal(k) la dibuja de 0 a 1; opacidad(k) la funde.
function cintaPlan(curva) {
  const N = 140;
  const banda = (ancho, y) => {
    const pos = [], idx = [], lado = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curva.getPointAt(u), tg = curva.getTangentAt(u);
      lado.crossVectors(tg, up).normalize().multiplyScalar(ancho / 2);
      pos.push(p.x - lado.x, y, p.z - lado.z, p.x + lado.x, y, p.z + lado.z);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    return geo;
  };
  const mBorde = new THREE.MeshBasicMaterial({ color: "#160c33", transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const mOro = new THREE.MeshBasicMaterial({ color: "#ffd36a", transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const borde = new THREE.Mesh(banda(0.3, 0.094), mBorde), oro = new THREE.Mesh(banda(0.17, 0.1), mOro);
  borde.renderOrder = 5; oro.renderOrder = 6;
  const tri = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, h); s.lineTo(-w, 0); s.lineTo(w, 0); s.closePath(); return new THREE.ShapeGeometry(s); };
  const pB = new THREE.Mesh(tri(0.3, 0.42), mBorde), pO = new THREE.Mesh(tri(0.21, 0.3), mOro);
  pB.renderOrder = 5; pO.renderOrder = 6;
  const g = new THREE.Group(); g.add(borde, oro, pB, pO);
  g.reveal = (k) => {
    k = clamp(k);
    const n = Math.floor(N * k) * 6;
    borde.geometry.setDrawRange(0, n); oro.geometry.setDrawRange(0, n);
    const u = Math.max(0.001, k), p = curva.getPointAt(u), tg = curva.getTangentAt(u);
    for (const [m, y, dz] of [[pB, 0.095, -0.06], [pO, 0.101, 0]]) {
      m.position.set(p.x + tg.x * dz, y, p.z + tg.z * dz);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-tg.x, -tg.z) + Math.PI);
    }
    g.visible = k > 0.001;
  };
  g.opacidad = (k) => { mBorde.opacity = 0.85 * k; mOro.opacity = k; };
  g.reveal(0);
  return g;
}

function maderaTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const rr = prng(77);
    for (let i = 0; i < 4; i++) {
      const y0 = (i * h) / 4, tono = ["#4e3222", "#4a2f20", "#533526", "#472d1f"][i];
      g.fillStyle = tono; g.fillRect(0, y0, w, h / 4);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(30,16,8,${0.12 + rr() * 0.16})`; g.lineWidth = 1 + rr() * 2.5;
        const yy = y0 + 6 + rr() * (h / 4 - 12);
        g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= w; x += 32) g.lineTo(x, yy + Math.sin(x * 0.02 + k) * 2.5); g.stroke();
      }
      g.fillStyle = "rgba(20,10,5,0.55)"; g.fillRect(0, y0, w, 3);
    }
  }, { repeat: [8, 8] });
}

export async function ajedrez(ctx) {
  const { scene, camera } = stage({ top: "#2a1f5e", bottom: "#c98aa8", fog: "#8e6a9e", fogNear: 20, fogFar: 55, keyColor: "#ffe2bc", key: 2.8, keyPos: [6, 9, 7], rimColor: "#b9a0ff", rim: 1.2, rimPos: [6, 5, -6], hemiTop: "#d6ccff", hemiBottom: "#3a2a22", hemi: 0.45, shadowSize: 7 });
  const r = prng(404);
  // Mesa de nogal oscuro y tablero de tonos medios (nada claro detrás de los
  // subtítulos): casillas lila apagado y morado profundo, marco casi negro.
  // Ronda 5: la mesa lleva vetas de madera (antes era un café liso que se
  // leía como un hueco vacío en la mitad de abajo).
  scene.add(at(mesh(G.box(40, 0.6, 40, 0.05), new THREE.MeshStandardMaterial({ map: maderaTex(), roughness: 0.72 })), 0, -0.6, 0));
  scene.add(at(mesh(G.box(8.8, 0.3, 8.8, 0.08), mat("#1c1533", { r: 0.65 })), 0, -0.15, 0));
  const light = mat("#9585c4", { r: 0.7 }), dark = mat("#3a2382", { r: 0.7 });
  const sq = (f, rk) => [f - 3.5, 3.5 - rk];
  const PATH = [[3, 0], [5, 1], [6, 3], [5, 5], [3, 6], [3, 7]];
  const GL = PATH.length - 4; // casilla donde termina la deslizada (después, 3 saltos)
  for (let f = 0; f < 8; f++) for (let rk = 0; rk < 8; rk++) { const [x, z] = sq(f, rk); scene.add(at(mesh(G.box(0.98, 0.06, 0.98, 0.02), (f + rk) % 2 ? light : dark, false), x, 0.03, z)); }
  // Utilería gigante en la mesa: taza a la izquierda y la luz de una lámpara.
  // Sin planta: la cámara del final la atravesaba («la cosa verde»).
  const mugM = mat("#efe8dc", { r: 0.7 });
  const mug = at(new THREE.Group(), -10.5, 0, 7.5); scene.add(mug);
  mug.add(at(mesh(G.cyl(2.2, 2.0, 4.6, 40), mugM), 0, 2.3, 0));
  mug.add(at(mesh(G.cyl(2.23, 2.23, 0.6, 40), mat("#e0702f", { r: 0.7 })), 0, 3.2, 0));
  const asa = at(mesh(new THREE.TorusGeometry(1.1, 0.35, 12, 32), mugM), 0, 2.4, -2.3); asa.rotation.y = Math.PI / 2; mug.add(asa);
  mug.add(at(mesh(G.cyl(2.0, 2.0, 0.1, 40), mat("#3b2416", { r: 0.6 })), 0, 4.5, 0));
  // Ronda 3: sin la pila de libros: el libro naranja de abajo se colaba
  // cortado en la esquina de arriba a la derecha (39.0 a 40.2 s).
  // Luz cálida de una lámpara fuera de cuadro (la pantalla naranja distraía).
  const lampL = new THREE.PointLight("#ffc27a", 12, 24, 1.6); lampL.position.set(-6.5, 6.5, -5.5); scene.add(lampL);
  for (let i = 0; i < 4; i++) { const c = cloud(410 + i, 1.4); c.position.set(-14 + i * 9, 10 + r() * 3, -20); scene.add(c); }
  // Piezas: plástico mate (rugosidad 0.6+, sin barniz ni reflejos en franjas).
  const purpleM = mat("#7b2dff", { r: 0.62, env: 0.4 });
  const ivory = mat("#e9e1d2", { r: 0.68, env: 0.4 }), charcoal = mat("#2a2735", { r: 0.66, env: 0.35 });
  const silver = mat("#b8bcc8", { r: 0.5, m: 0.6, env: 0.5 }), gold = mat(C.gold, { r: 0.45, m: 0.7, env: 0.6 });
  const KS = 2.4; // el rey es grande, pero su base cabe en el tablero
  const king = rey(charcoal, silver); king.scale.setScalar(KS); const KZ = sq(3, 3); at(king, KZ[0], 0.06, KZ[1]); scene.add(king);
  // Piezas blancas, cada una centrada en su casilla y lejos del camino del
  // plan (ronda 2: la torre de g4 y el alfil de e3 quedaban sobre la línea, y
  // la torre de a3 en el borde). Con estas casillas la curva pasa a ≥0.9 de
  // cada pieza (medido con scratchpad/agente-b2/curva.mjs).
  // Ronda 6: sin la torre y el alfil de la fila 1 (b7, c7): desde la cámara
  // del lado derecho quedaban justo detrás del rebote del peón y el peón
  // parecía meterse dentro del alfil (36.7 a 37.1). Movidos al fondo
  // izquierdo seguían asomando detrás del peón o entre el peón y el rey. El
  // peón queda solo frente al rey (chico contra gigante) y las dos blancas
  // siguen a la derecha del rey.
  // Ronda 8: el auditor veía «3 a 5 piezas sueltas». Ahora el rey tiene su
  // ejército en su mitad del tablero (filas 4 a 7, lejos del peón morado y de
  // la cámara): peones en la fila 6, uno adelantado en g4 (6,4) y piezas en la
  // fila 7. El camino del peón salta como caballo (ronda 10: por casillas
  // vacías, ver abajo) y corona en (3,7), con (2,7) y (4,7) vacías para que la
  // reina (base 0.94) no toque a nadie. Holgura medida con r8/C/chk/choque.mjs
  // (sólidos de revolución, cada 0.005 s): ≥ 0.1 en el peor cuadro.
  // Sin piezas en las columnas 5 a 7 de las filas 6 y 7: en el plano final
  // (cámara del lado +x) quedaban delante de la reina, en la franja del
  // subtítulo y cortadas por el borde derecho.
  const PB = 0.85; // los peones del rey, un poco más chicos que el morado
  // El ejército es del color del rey (carbón): se lee como «su» bando y
  // detrás del subtítulo solo quedan piezas oscuras.
  const army = charcoal;
  // Ronda 10 (auditor v10, 41.5–41.7: el peón morado parecía montado en un
  // peón negro): en 3D el salto ya pasaba por encima (holgura ≥ 0.19), pero
  // desde la cámara el peón de (6,4) quedaba delante de la casilla de llegada
  // (5,5) y el de (4,6) justo detrás: en la pantalla las siluetas se pisaban
  // de 41.47 a 42.6. El camino ahora esquiva esas casillas: esos dos peones
  // ya no están (en cualquier casilla libre cerca del camino se pisaban en la
  // pantalla con el peón morado, y en (7,4)-(7,6) asomaban cortados por el
  // borde derecho). El de (4,6) además ya no tiene que apartarse de la reina.
  // Ninguna ficha queda en el pasillo del salto: medido con r10/C/h (sólidos
  // de revolución y máscaras en pantalla).
  // Ronda 11 (auditor v11, 43.5: el caballo y un peón negros se veían como
  // una sola pieza). Desde el lado +x (todos los planos) las fichas de una
  // misma fila caen en la misma columna de la pantalla y se funden, negro
  // sobre negro. Las casillas salen de una búsqueda con máscaras de píxeles
  // (r11/C/h/lay2.mjs): en el plano final (42.95–45) cada ficha queda con
  // 12 px o más de aire en la pantalla con todas las demás, el rey y la reina;
  // el peón morado no pisa ninguna en todo su recorrido; ninguna queda cortada
  // por los bordes. Seis fichas: alfil (0,5), caballo (0,6), peones en (3,5),
  // (6,5) y una fila de dos peones adelantados en (6,0) y (7,0).
  // Ronda 13 (auditor v13, 41.6: al bajar del salto el peón morado rozaba al
  // peón negro de (6,5); 34.6–45: «acomoda las fichas», las negras se veían
  // sueltas y cada una mirando a otro lado). La búsqueda de r11 rehecha con
  // el camino de hoy (r13/C/h/lay2.mjs: máscaras en pantalla del plano final y
  // del peón en todo su recorrido, con 4 px de aire) da UN solo grupo de 7
  // casillas compatibles: (0,5), (0,6), (3,5), (6,0), (7,0), (7,4) y (7,7). Ese
  // es el ejército: las piezas atrás en la columna 0 (alfil y caballo), una
  // línea de tres peones en la orilla de la columna 7. El peón de (6,5) pasa
  // a (7,4); el de (6,0) se va (en los planos del principio quedaba detrás
  // del de (7,0) y se fundían) y el de (3,5) también (en 37.0 quedaba a 1 px
  // del rey en la pantalla). Todas miran al bando del peón morado (+z), como
  // en una partida (antes cada una tenía un giro al azar).
  // Ronda 14: la reina se corre media casilla hacia adentro (ver dQ) y en el
  // plano final quedaba delante del caballo de (0,6) (148 px pisados). El
  // caballo pasa a (0,4), junto al alfil: en el plano final queda entre el rey
  // y el alfil (≥ 4 px de aire con el rey desde 43.17) y en los planos del
  // principio queda entero detrás del rey (antes asomaba un pedazo por su lado).
  const obst = [[alfil(army), sq(0, 5)], [caballo(army), sq(0, 4)],
    [peonBlanco(army), sq(7, 0), PB], [peonBlanco(army), sq(7, 4), PB], [peonBlanco(army), sq(7, 7), PB],
    null, null, null, null];
  obst.forEach((o) => { if (!o) return; const [p, [x, z], s] = o; at(p, x, 0.06, z); p.rotation.y = 0; if (s) p.scale.setScalar(s); scene.add(p); });
  const pawn = peon(purpleM); scene.add(pawn);
  // Ronda 11: sombra redonda en el tablero, justo debajo del peón: en los
  // saltos se queda en el piso, se achica y se aclara (se lee la altura).
  const sombraP = mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "rgba(8,3,20,0.9)"); gr.addColorStop(0.6, "rgba(8,3,20,0.55)"); gr.addColorStop(1, "rgba(8,3,20,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }), false);
  sombraP.rotation.x = -Math.PI / 2; sombraP.renderOrder = 7; scene.add(sombraP);
  const queen = reina(purpleM, gold); scene.add(queen);
  // Ronda 10: referencias para la prueba de choque con números (r10/C/h).
  const NOM = ["alfil", "caballo", "peon", "peon", "peon", null, null, null, null];
  scene.userData.chk = { pawn, queen, king, obst: obst.filter(Boolean).map(([p]) => p),
    nombres: obst.map((o, i) => o && `${NOM[i]}(${o[1][0] + 3.5},${3.5 - o[1][1]})`).filter(Boolean) };
  // Bombillo de la idea: sobre la cabeza del peón, con rayitos.
  const bulb = new THREE.Group(); scene.add(bulb);
  const bulbM = new THREE.MeshStandardMaterial({ color: "#fff4c8", emissive: "#ffcf4a", emissiveIntensity: 0, roughness: 0.5 });
  bulb.add(mesh(G.sph(0.2, 24), bulbM, false));
  bulb.add(at(mesh(G.cyl(0.09, 0.09, 0.14, 16), mat("#8a8f9c", { m: 0.6, r: 0.5 }), false), 0, -0.22, 0));
  const rayoM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd65a").multiplyScalar(1.3), transparent: true });
  const rayos = [-0.9, -0.45, 0, 0.45, 0.9].map((a) => { const ry = mesh(G.cap(0.025, 0.12, 6), rayoM, false); ry.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0); ry.rotation.z = -a; bulb.add(ry); return ry; });
  // Camino del plan: casillas que se encienden y una flecha de luz
  // Ronda 11 (auditor v11, 39–42.6: «el peón solo se desliza, no salta como
  // caballo»; y en 40.74–40.94 su silueta pasaba por delante de la base del
  // rey): se desliza por fuera, más cerca de la cámara, de (3,0) a (7,2), y de
  // ahí da TRES saltos de caballo en L, en arco y con sombra en el tablero:
  // (7,2)→(6,4)→(4,5)→(3,7), donde se corona. Cada salto sube y baja con
  // curva, se agacha antes y se aplasta al caer.
  const path = PATH.map(([f, r]) => sq(f, r));
  const glowM = path.map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false }));
  path.forEach(([x, z], i) => { const p = at(mesh(G.box(0.92, 0.02, 0.92, 0.01), glowM[i], false), x, 0.075, z); scene.add(p); });
  // El camino va pegado al tablero (debajo de la base del peón, que lo tapa
  // al pasar): antes subía 0.4 en los saltos y atravesaba al peón.
  // Ronda 7: la línea lila fina casi no se veía sobre el tablero lila. Ahora
  // es una cinta plana dorada de 0.17 de ancho sobre un borde oscuro (0.3),
  // con una flecha al final: se lee como camino desde lejos.
  const route = cintaPlan(new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z))));
  scene.add(route);
  // Efectos
  const sweat = [0, 1, 2].map(() => { const d = mesh(G.sph(0.045, 10), new THREE.MeshStandardMaterial({ color: "#9fd8ff", roughness: 0.5, transparent: true, opacity: 0.85 }), false); d.scale.y = 1.4; scene.add(d); return d; });
  const bump = dustPuff(8, "#efe6ff", 41); scene.add(bump);
  // Estrella del choque: aparece en el punto de contacto.
  const choqueM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe08a").multiplyScalar(1.2), transparent: true, side: THREE.DoubleSide });
  const estrella = new THREE.Shape();
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 0.12 : 0.32; i ? estrella.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : estrella.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const choque = mesh(new THREE.ShapeGeometry(estrella), choqueM, false); scene.add(choque);
  const trail = sparkles(40, "#d9c2ff", 0.1, 44); scene.add(trail);
  const promo = sparkles(60, "#ffe08a", 0.12, 45); scene.add(promo);
  const rings = [0, 1, 2].map(() => { const rg = mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(1.3), transparent: true }), false); rg.rotation.x = Math.PI / 2; scene.add(rg); return rg; });
  const icons = ["web", "pin", "star"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.44, 40), new THREE.MeshBasicMaterial({ map: iconTex(k), transparent: true })); scene.add(b); return b; });
  const iconT = [43.2, 43.38, 43.56]; // ronda 7: los tres listos antes de 44.1
  // Ronda 5: los íconos van en arco ARRIBA de la reina (web a la izquierda,
  // mapa arriba, reseñas a la derecha): llenan la pared de arriba (las fichas
  // bajaron) y quedan a más de 60 px del borde derecho.
  // Ronda 9: el globo y la estrella tocaban el halo de la corona (43.6–44.4):
  // suben 0.75 (y el mapa con ellos) y el globo se abre un poco a la izquierda.
  const ARCO = [[-1.3, 1.6], [0, 2.3], [1.15, 1.6]];
  const camR = new THREE.Vector3(), camU = new THREE.Vector3(), camF = new THREE.Vector3();
  const YAW_P = 1.75;

  // Tiempos con la voz nueva: «stop» 35.58, «players» 36.33, «head-on» 36.67,
  // «build strategies» 38.17, «less friction» 40.27, «more agility» 41.38,
  // «scale» 42.65, «online presence» 43.2.
  const T = { dash: 35.75, contact: 36.25, bounce: 36.7, land: 37.15, idea: 37.55, plan: 38.1, glide: 40.27, camD: 41.38, promo: 42.62, presence: 43.2 };
  // Ventanas de vuelo de los tres saltos y su altura (encima de toda ficha).
  const HOPS = [[41.0, 41.55], [41.62, 42.17], [42.24, 42.6]], HH = [1.25, 1.7, 0.45];
  const P = (i) => new THREE.Vector3(path[i][0], 0.06, path[i][1]);
  // Al deslizarse el peón va SOBRE la misma curva que dibuja la línea (antes
  // iba en recta y la línea le pasaba por un lado). u en casillas del camino.
  const curvaPeon = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0.06, z)));
  const Cu = (u) => curvaPeon.getPoint(clamp(u / (path.length - 1)));
  const KR = 0.52 * KS; // radio de la base del rey
  const GAP_P = 0.07;
  function pawnState(t) {
    // Posición, salto, giro y aplastamiento del peón en cada momento.
    const start = P(0);
    let pos = start.clone(), hop = 0, spin = 0, sq_ = 1, lean = 0;
    // Distancia de contacto: base del rey + base del peón (ensanchada por el aplastamiento).
    // Ronda 9: se detiene 0.07 antes (antes 0.01): desde la cámara la base del
    // rey le tapaba el borde y el peón parecía metido en ella (36.2–36.6).
    const toque = (s) => KZ[1] + KR + 0.42 / Math.sqrt(s) + GAP_P;
    if (t < T.dash) { const ant = seg(t, T.dash - 0.45, T.dash); sq_ = 1 - ant * 0.12 + Math.sin(t * 5) * 0.02; lean = -ant * 0.2; pos.z = start.z + ant * 0.08; }
    else if (t < T.contact) { const k = seg(t, T.dash, T.contact, E.in); sq_ = 1.08; pos.z = lerp(start.z + 0.08, toque(sq_), k); lean = lerp(-0.2, 0.3, seg(t, T.dash, T.dash + 0.25, E.inOut)); }
    else if (t < T.bounce) {
      // Choque: se aplasta contra la base, empuja con fuerza y no la atraviesa.
      const k = clamp((t - T.contact) / 0.14);
      sq_ = k < 1 ? 1.08 - Math.sin(k * Math.PI) * 0.2 : 0.9 + Math.sin(t * 40) * 0.02;
      pos.z = toque(sq_) + (k < 1 ? Math.sin(k * Math.PI) * 0.06 : 0); lean = 0.3;
    } else if (t < T.land) {
      // Ronda 6: sin la vuelta entera en 0.45 s: el rebote solo lo ladea
      // (menos de 30°, con aceleración y frenado) y endereza al caer.
      const k = clamp((t - T.bounce) / (T.land - T.bounce)); pos.z = lerp(toque(0.9), start.z + 0.15, E.out(k)); hop = Math.sin(k * Math.PI) * 0.8;
      spin = -Math.sin(k * Math.PI) * 0.45; sq_ = lerp(0.9, 1.1, seg(k, 0, 0.25)); lean = 0.3 * (1 - E.inOut(k));
    }
    else if (t < T.glide) { pos.z = start.z + 0.15 * (1 - seg(t, 39.6, 40.0)); sq_ = t < T.land + 0.25 ? 0.82 + seg(t, T.land, T.land + 0.25, E.outBack) * 0.18 : 1 - seg(t, 39.9, 40.25) * 0.12; }
    else if (t < HOPS[0][0]) {
      const k = seg(t, T.glide, HOPS[0][0] - 0.1, E.inOut); pos = Cu(k * GL);
      lean = 0.2 * seg(t, T.glide, T.glide + 0.3, E.inOut) * (1 - seg(t, HOPS[0][0] - 0.25, HOPS[0][0] - 0.05, E.inOut));
      sq_ = lerp(0.88, 1.06, seg(t, T.glide, T.glide + 0.25, E.inOut)) - 0.06 * seg(t, HOPS[0][0] - 0.3, HOPS[0][0] - 0.1, E.inOut);
    } else {
      let j = 0; while (j < HOPS.length - 1 && t >= HOPS[j + 1][0]) j++;
      const [a, b] = HOPS[j];
      if (t < b) {
        // En el aire: avanza en línea recta (con algo de curva al salir y al
        // llegar) y la altura es un arco: sube frenando y baja acelerando.
        const k = seg(t, a, b), kh = (k + E.inOutSine(k)) / 2;
        pos = P(GL + j).lerp(P(GL + j + 1), kh); hop = HH[j] * Math.sin(k * Math.PI);
        spin = (j % 2 ? -1 : 1) * Math.sin(k * Math.PI) * 0.35; sq_ = 1 + Math.sin(k * Math.PI) * 0.1;
      } else {
        pos = P(GL + j + 1);
        // Cae aplastándose (0.16 s) y, si viene otro salto, se agacha para tomar impulso.
        sq_ = 1 - 0.16 * Math.sin(seg(t, b, b + 0.18) * Math.PI);
      }
    }
    // Se agacha justo antes de cada despegue (impulso).
    for (const [a] of HOPS) sq_ -= 0.14 * Math.sin(seg(t, a - 0.12, a + 0.02) * Math.PI) * (t >= a - 0.12 && t < a + 0.02 ? 1 : 0);
    return { pos, hop, spin, sq: sq_, lean };
  }
  const d8 = P(path.length - 1);
  // Ronda 14 (auditor v14, 43.0–44.6: la base de la reina quedaba en la última
  // casilla, pegada al borde derecho del tablero): al coronarse se corre media
  // casilla hacia adentro (+z) mientras da su vuelta. dQ = dónde queda.
  const dQ = d8.clone().add(new THREE.Vector3(0, 0, 0.5)), qPos = new THREE.Vector3();
  const qHead = new THREE.Vector3(dQ.x, 0.06 + 1.25 * 1.8, dQ.z);
  // Ronda 4: plano final más alto y un poco más abierto, con todo corrido
  // hacia abajo y a la derecha: las pastillas HTML («Less friction», «More
  // agility», «Scale») van arriba (y 236 a 561) sobre la pared, el rey y la
  // reina debajo de ellas (de y≈570 a 1050) y el tablero llena la mitad de
  // abajo hasta y≈1450. Nada se encima.
  const CX = 10.0, CY = 6.2, TY = 0.5, ZF = 0.82, OF = 25, OX = -40;
  // Ronda 5: los planos del choque y del plan se ven desde el lado derecho
  // del tablero (+x, como el plano final), un poco por encima: así el tablero
  // llena la mitad de abajo del cuadro (antes quedaba la mesa vacía de y≈1100
  // a 1920). Las posiciones van «efectivas» (ya alejadas 1.12 veces, como lo
  // hace escenas.js) y se acercan aquí. [cámara, mira, zoom, corrimiento y]
  const DOL = 1.12;
  const cerca = (p, tg) => p.map((v, i) => tg[i] + (v - tg[i]) / DOL);
  const PLANOS = {
    // Ronda 8: A0 algo más cerca de A: con el ejército nuevo, los peones de
    // (6,4) y (4,6) asomaban partidos por el borde derecho en 34.6–35.3.
    A0: [[7.6, 3.6, 5.05], [-0.5, 1.5, 1.5]],
    A: [[7.5, 3.5, 5.0], [-0.5, 1.5, 1.5]],
    B: [[6.8, 3.6, 4.2], [-0.5, 1.5, 1.2]],
    C: [[7.6, 3.5, 5.6], [-0.5, 1.5, 2.0]],
    // Ronda 11: D más alto (y 8, antes 5.5) y el cuadro 90 px más arriba
    // (corrimiento 450, antes 360): desde arriba, el peón que se desliza por
    // (5,1) ya no tapa la base del rey en la pantalla (≥ 17 px de aire) y
    // todo su recorrido queda por encima del subtítulo (y ≤ 974).
    D: [[8.0, 8.0, 5.0], [-1.0, 1.5, 0.5]],
    D2: [[8.2, 5.6, 4.0], [-1.0, 1.4, -0.6]],
  };
  const pc = (n) => cerca(...PLANOS[n]), tc = (n) => PLANOS[n][1];
  function camara(t) {
    const pf = pawnState(t).pos;
    let p, tg;
    if (t < T.plan - 0.1) {
      p = key(t, [[34.6, pc("A0")], [35.7, pc("A"), E.inOutSine], [36.45, pc("B"), E.inOutSine], [37.15, pc("C"), E.inOut], [38.0, pc("C"), E.inOutSine]]);
      tg = key(t, [[34.6, tc("A0")], [35.7, tc("A"), E.inOutSine], [36.45, tc("B"), E.inOutSine], [37.15, tc("C"), E.inOut], [38.0, tc("C"), E.inOutSine]]);
    } else if (t < T.promo) {
      // Plan, deslizada y saltos en un mismo plano abierto (ronda 5): se ve
      // todo el camino, el rey entero y el tablero hasta y≈1300 a 1490. La
      // cámara solo se acerca un poco mientras el peón avanza.
      const k = seg(t, T.plan - 0.1, T.plan + 1.0, E.inOut), d = seg(t, T.camD, T.promo, E.inOutSine);
      const a = pc("C"), b = pc("D"), c = pc("D2"), ta = tc("C"), tb = tc("D"), tcc = tc("D2");
      p = a.map((v, i) => lerp(lerp(v, b[i], k), c[i], d)); tg = ta.map((v, i) => lerp(lerp(v, tb[i], k), tcc[i], d));
    } else {
      // Plano final de lado: la reina (derecha) frente al rey (izquierda),
      // los dos por encima de la línea del subtítulo y debajo de las fichas.
      // Ronda 7: la escena termina en 45.0 (corte con zoom de 44.75 a 45.25).
      p = key(t, [[T.promo, pc("D2")], [43.35, [CX + 0.4, CY - 0.1, -1.4], E.inOut], [45.25, [CX, CY, -1.6], E.inOutSine]]);
      tg = key(t, [[T.promo, tc("D2")], [43.35, [-0.5, TY - 0.05, -1.85], E.inOut], [45.25, [-0.5, TY, -1.9], E.inOutSine]]);
    }
    const [sx, sy] = shake(t, T.contact, 0.05, 0.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]); camera.lookAt(...tg);
    // Ronda 3: todo el ajedrez se veía 100 a 150 px más abajo de lo que
    // debía (el peón, la reina y el rey quedaban detrás del subtítulo, y≈1050
    // a 1200). Un poco más abierto (zoom) y el cuadro corrido hacia abajo
    // (setViewOffset: la acción sube en la pantalla sin cambiar la perspectiva).
    // En el plano final ver CX..OX arriba (ronda 4).
    const fin = seg(t, T.promo, 43.35, E.inOut);
    // zoom y corrimiento de cada plano (ronda 5): lado 0.75/260, plan 0.68/450 (ronda 11).
    const zo = key(t, [[38.0, [0.75, 260]], [T.plan + 1.0, [0.68, 450], E.inOut]]);
    camera.fov = 50; camera.zoom = lerp(zo[0], ZF, fin);
    camera.setViewOffset(1080, 1920, lerp(0, OX, fin), lerp(zo[1], OF, fin), 1080, 1920);
    camera.updateMatrixWorld();
  }
  function update(t) {
    camara(t);
    // La taza gigante entraba por el borde izquierdo en el plano final.
    // Ronda 5: con los planos desde el lado derecho la taza quedaba cortada
    // en el borde izquierdo: no se muestra.
    mug.visible = false;
    const st = pawnState(t);
    const promoK = seg(t, T.promo, T.promo + 0.55, E.outBack);
    // Ronda 6: el peón se vuelve reina en el mismo cuadro en que ella aparece
    // (antes había 0.1 s sin ninguno de los dos, 42.7).
    const qk = seg(t, T.promo + 0.04, T.promo + 0.7, E.outBack);
    pawn.visible = qk <= 0.001;
    pawn.position.set(st.pos.x, st.hop + 0.06, st.pos.z);
    // Ronda 5: la cara mira entre la cámara (lado derecho) y el rey.
    pawn.rotation.set(-st.lean, YAW_P + st.spin, 0);
    pawn.userData.body.scale.set(1 / Math.sqrt(st.sq), st.sq, 1 / Math.sqrt(st.sq));
    pawn.scale.setScalar(1 + promoK * 0.6);
    const alto = clamp(st.hop / 1.7);
    sombraP.visible = pawn.visible; sombraP.position.set(st.pos.x, 0.106, st.pos.z);
    sombraP.scale.setScalar(1 - 0.45 * alto); sombraP.material.opacity = 0.7 * (1 - 0.55 * alto);
    const strain = t > T.contact && t < T.bounce;
    // Ronda 6: cada gesto entra y sale con su curva (antes la cabeza saltaba
    // de una pose a otra en un cuadro).
    const sK = seg(t, T.contact - 0.05, T.contact + 0.1) * (1 - seg(t, T.bounce - 0.05, T.bounce + 0.2));
    const dK = seg(t, T.bounce, T.bounce + 0.2) * (1 - seg(t, T.idea - 0.35, T.idea));
    const thK = seg(t, T.land + 0.2, T.land + 0.6, E.inOut) * (1 - seg(t, T.plan + 1.0, T.plan + 1.5, E.inOut));
    const enK = seg(t, T.glide - 0.2, T.glide + 0.1) * (1 - seg(t, T.promo - 0.3, T.promo));
    pawn.userData.head.rotation.set(-0.35 * thK + 0.15 * sK, Math.sin(t * 9) * 0.3 * dK, Math.sin(t * 7) * 0.2 * dK);
    pawn.userData.face.set({ blink: blinkAt(t, 3), angry: lerp(lerp(-0.1, 0.25, enK), 0.5, sK), brow: 0.02 * thK, lookY: 0.02 * thK, mw: 1 + 0.3 * sK, mh: lerp(lerp(0.9, 0.5, thK), 0.4, sK) });
    // Sudor mientras empuja
    const fx = Math.sin(YAW_P), fz = Math.cos(YAW_P);
    // Ronda 6: las gotas nacen chicas y se funden en 0.4 s cuando el peón rebota.
    const swK = seg(t, T.contact, T.contact + 0.12) * (1 - seg(t, T.bounce, T.bounce + 0.4));
    sweat.forEach((d, i) => { const k = (Math.max(0, t - T.contact) * 1.6 + i * 0.33) % 1; d.visible = swK > 0.01 && t < T.bounce + 0.4; const f = 0.15 + (i === 1 ? 0.12 : 0); d.position.set(pawn.position.x + fz * (i - 1) * 0.2 + fx * f, 1.25 - k * 0.5, pawn.position.z - fx * (i - 1) * 0.2 + fz * f); d.material.opacity = 0.85 * (1 - k) * swK; d.scale.set(swK, 1.4 * swK, swK); });
    // Choque: estrella en el punto de contacto y polvo cuando rebota.
    const ck = clamp((t - T.contact) / 0.5);
    choque.visible = t > T.contact && ck < 1;
    choque.position.set(pawn.position.x + 0.25, 0.5, KZ[1] + KR + GAP_P * 0.5);
    choque.quaternion.copy(camera.quaternion);
    choque.scale.setScalar(0.4 + E.out(ck) * 0.9); choqueM.opacity = 1 - ck;
    bump.position.set(pawn.position.x, 0.4, KZ[1] + KR + 0.2); bump.update(clamp((t - T.bounce) / 0.6), 0.9);
    // El rey gigante: se tambalea apenas con el golpe y al final se sorprende
    const kingLook = seg(t, 43.2, 43.8);
    const golpe = t > T.contact && t < T.contact + 0.4 ? -Math.sin(((t - T.contact) / 0.4) * Math.PI) * 0.025 : 0;
    king.rotation.set(golpe - kingLook * 0.04, lerp(0.6, 1.9, kingLook), 0);
    king.userData.face.set({ blink: blinkAt(t, 8), angry: 0.45 - kingLook * 0.75, brow: kingLook * 0.02, mh: 0.4 + kingLook * 0.6, mw: 1 - kingLook * 0.3, lookX: t < T.plan ? 0.015 : 0 });
    // Bombillo sobre la cabeza del peón
    // Ronda 6: nace en 0.5 s y se va en 0.5 s (antes 0.3).
    const bk = seg(t, T.idea - 0.1, T.idea + 0.4, E.outBack) * (1 - seg(t, T.plan + 0.4, T.plan + 0.9, E.inOut));
    bulb.visible = bk > 0.001; bulb.scale.setScalar(Math.max(0.001, bk));
    bulb.position.set(pawn.position.x, 1.49 + Math.sin(t * 3) * 0.03, pawn.position.z);
    bulb.quaternion.copy(camera.quaternion);
    bulbM.emissiveIntensity = seg(t, T.idea + 0.1, T.idea + 0.3) * 1.4;
    rayos.forEach((ry, i) => { const k = seg(t, T.idea + 0.05 + i * 0.04, T.idea + 0.55 + i * 0.04, E.out); ry.visible = k > 0.01; ry.scale.setScalar(Math.max(0.001, k * (1 + Math.sin(t * 10 + i) * 0.15))); });
    // Plan: casillas que se encienden en orden y la flecha que las une
    glowM.forEach((m, i) => { m.opacity = seg(t, T.plan + i * 0.17, T.plan + i * 0.17 + 0.45) * (0.6 + Math.sin(t * 4 + i) * 0.12) * (1 - seg(t, T.promo + 0.6, T.promo + 1.2)); });
    route.reveal(seg(t, T.plan + 0.2, T.plan + 1.3, E.inOut));
    route.opacidad(1 - seg(t, T.promo + 0.3, T.promo + 0.9));
    // Estela al deslizarse
    const tp = trail.geometry.attributes.position;
    trail.userData.seeds.forEach((s, i) => { const back = s[0] * 0.5; const tt = Math.max(T.glide, Math.min(t - back, T.promo)); const p = pawnState(tt); tp.setXYZ(i, p.pos.x + (s[1] - 0.5) * 0.3, 0.15 + p.hop + s[2] * 0.6, p.pos.z + (s[3] - 0.5) * 0.3); });
    tp.needsUpdate = true; trail.material.opacity = 0.7 * seg(t, T.glide, T.glide + 0.3) * (1 - seg(t, T.promo - 0.1, T.promo + 0.4));
    // Coronación: el peón crece hasta ser una reina del tamaño del rey
    queen.visible = qk > 0.001;
    // Ronda 6: la vuelta de la coronación dura 0.9 s, acelera y frena (antes
    // seguía al rebote del tamaño y arrancaba de golpe).
    const qr = seg(t, T.promo + 0.04, T.promo + 0.94, E.inOut);
    qPos.copy(d8).lerp(dQ, qr);
    queen.position.set(qPos.x, 0.06, qPos.z); queen.scale.setScalar(Math.max(0.001, lerp(0.95, 1.8, qk)));
    queen.rotation.y = 1.15 + (1 - qr) * Math.PI * 2 + Math.sin(t * 0.8) * 0.08;
    queen.userData.face.set({ blink: blinkAt(t, 5), mh: 0.9, mw: 1.1, angry: -0.15 });
    const pp = promo.geometry.attributes.position;
    promo.userData.seeds.forEach((s, i) => { const k = clamp((t - T.promo - s[3] * 0.3) / 1.0); const a = s[0] * Math.PI * 2; pp.setXYZ(i, qPos.x + Math.cos(a) * (0.4 + k * 1.6), 0.3 + s[1] * 3.8 * k, qPos.z + Math.sin(a) * (0.4 + k * 1.6)); });
    pp.needsUpdate = true; promo.material.opacity = t > T.promo ? 1 - clamp((t - T.promo - 0.8) / 0.7) : 0;
    // Presencia: ondas desde la corona y los íconos alrededor
    const topQ = 0.06 + 1.72 * 1.8;
    rings.forEach((rg, i) => { const k = ((t - T.presence) * 0.7 + i / 3) % 1; rg.visible = t > T.presence; rg.position.set(qPos.x, topQ + k * 0.1, qPos.z); rg.scale.setScalar(0.6 + k * 1.1); rg.material.opacity = (1 - k) * 0.8 * seg(t, T.presence, T.presence + 0.5); });
    // Ronda 4: los íconos van en arco alrededor de la reina (web arriba a la
    // izquierda, mapa arriba a la derecha y reseñas abajo a la derecha), un
    // poco hacia la cámara para no meterse en la corona. Se calculan con los
    // ejes de la cámara de este cuadro: nunca tapan al rey, a la reina ni a las
    // pastillas HTML (que van arriba, de y 236 a 561).
    camR.set(1, 0, 0).applyQuaternion(camera.quaternion); camU.set(0, 1, 0).applyQuaternion(camera.quaternion);
    camF.copy(camera.position).sub(qHead).normalize();
    icons.forEach((b, i) => {
      // Ronda 6: nacen en 0.5 s. Ronda 7: se van con un fundido de 0.5 s (y
      // se encogen un poco) que termina antes de 44.75, cuando empieza el zoom
      // del corte (45.0): de 44.15 a 44.71.
      const k = seg(t, iconT[i], iconT[i] + 0.5, E.outBack), fo = 1 - seg(t, 44.15 + i * 0.03, 44.65 + i * 0.03, E.inOutSine);
      b.visible = k > 0.001 && fo > 0.001; b.scale.setScalar(Math.max(0.001, k * (0.75 + 0.25 * fo))); b.material.opacity = fo;
      const [dx, dy] = ARCO[i];
      b.position.copy(qHead).addScaledVector(camR, dx + Math.sin(t * 1.3 + i) * 0.04).addScaledVector(camU, dy + Math.sin(t * 2 + i) * 0.06).addScaledVector(camF, 0.9);
      b.quaternion.copy(camera.quaternion);
    });
  }
  // Para medir siluetas en pantalla (herramienta de prueba; sin efecto en el video).
  if (globalThis.__dbgD) globalThis.__dbgD.aj = { THREE, scene, camera, pawn, queen, king, obst: obst.filter(Boolean).map(([p]) => p), icons };
  return { scene, camera, update, bloom: 0.3, envI: 0.45 };
}
