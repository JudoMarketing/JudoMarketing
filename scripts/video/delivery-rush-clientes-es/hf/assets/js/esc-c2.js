// Escenas 4, 5 y 6 de «Delivery Rush: clientes» (anuncio animado y chistoso,
// guion v5 de Junior, 18 dic 2026). Segundos del video (tiempos.json):
//   4 abandonada 8.72–13.15  el delivery aburrido tira el paquete al portal de una
//                             casa abandonada y se va; en «lugar» (10.2) una X roja
//                             gigante tacha todo; nuestro conductor llega corriendo,
//                             el paquete le salta a la mano y llama («Llamando…»).
//   5 motivado   13.15–17.85  en el paseo frente a la playa, junto a su moto detenida
//                             (casco abierto, se le ve la cara) ve el teléfono: «85 %»
//                             sale de la pantalla en «ochenta y cinco por ciento», se le
//                             iluminan los ojos (estrellas), guarda el teléfono, puños
//                             arriba en «motivado», salta a la moto, baja el visor y arranca.
//   6 foto       17.85–20.82  en la ventanita de una bodega (el dependiente saluda):
//                             flash en «recoger» (19.24), polaroid con la caja en el
//                             mostrador; el conductor corre a la casa del cliente (la cámara
//                             lo sigue, 19.4–19.84), flash en «entregar» (20.01), polaroid
//                             con la caja en la puerta; una foto a cada lado de él y un
//                             check verde bajo «Entregado» (20.44). Las fotos son la escena de
//                             verdad vista desde el teléfono (se pintan una vez en una textura).
// Todo es función de t (determinista, sin Math.random ni reloj). Las manos que
// sostienen algo se resuelven al armar la escena (alcanzar del kit) y en
// update solo se mezclan las poses. El delivery aburrido (gris oliva, sin
// marcas, encorvado y con cara larga) se arma aquí: aburrido().
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, text3d, blinkAt, walk, shake, dustPuff, toy } from "./kit.js";
import { DRC, moto, montar, conductor, caja, cargar, telefono, palmera, alcanzar, pulgar, CASCO } from "./drf-kit.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- poses
const DEF = { shLz: 0.12, shRz: 0.12, elL: -0.15, elR: -0.15 };
function mezcla(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF[n] ?? 0, b[n] ?? DEF[n] ?? 0, k);
  return o;
}
// Foto de los dedos y el pulgar de las dos manos (para mezclar después).
function capDedos(m) {
  const out = {};
  for (const s of [-1, 1]) {
    const h = m.userData.arms[s].hand;
    out[s] = {
      f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.z]),
      tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone(), hq: h.quaternion.clone(),
    };
  }
  return out;
}
const _q = new THREE.Quaternion();
function ponDedos(m, A, B, k, solo = null) {
  for (const s of solo ? [solo] : [-1, 1]) {
    const h = m.userData.arms[s].hand, a = A[s], b = B[s];
    h.children.slice(2, 6).forEach((f, i) => {
      const x = a.f[i], y = b.f[i];
      f.rotation.set(lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k));
      f.children[1].rotation.set(0, 0, lerp(x[3], y[3], k));
    });
    const th = h.children[1];
    th.position.lerpVectors(a.tp, b.tp, k);
    th.quaternion.copy(_q.copy(a.tq).slerp(b.tq, k));
    h.quaternion.copy(_q.copy(a.hq).slerp(b.hq, k));
  }
}
// Pega un objeto a la mano: guarda su matriz relativa a la mano en la pose
// actual y devuelve seguir(), que lo vuelve a poner donde toca.
function pegarAMano(m, s, obj) {
  m.updateMatrixWorld(true); obj.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand;
  const rel = new THREE.Matrix4().copy(hand.matrixWorld).invert().multiply(obj.matrixWorld);
  const M = new THREE.Matrix4(), pM = new THREE.Matrix4();
  return () => {
    m.updateMatrixWorld(true);
    M.multiplyMatrices(hand.matrixWorld, rel);
    if (obj.parent) { obj.parent.updateMatrixWorld(true); M.premultiply(pM.copy(obj.parent.matrixWorld).invert()); }
    M.decompose(obj.position, obj.quaternion, obj.scale);
  };
}
// Respira: el pecho crece 1.5 % de ancho, 1 % de alto y 2 % de fondo en un
// ciclo de T segundos. No mueve hombros ni manos.
function respirar(m, t, fase = 0, T = 3.2, A = 1) {
  const sp = m.userData.spine;
  if (!m.userData._pecho) m.userData._pecho = sp.children.filter((o) => o.isMesh && o.position.y > 0.2 && o.position.y < 0.6).map((o) => [o, o.scale.clone()]);
  const b = A * (0.5 - 0.5 * Math.cos(((t + fase) / T) * 2 * PI));
  for (const [o, s0] of m.userData._pecho) o.scale.set(s0.x * (1 + 0.015 * b), s0.y * (1 + 0.01 * b), s0.z * (1 + 0.02 * b));
}
// Cejas: «ang» positivo sube la punta de adentro (triste o preocupado),
// negativo la baja (decidido). Se aplica después de pose().
function cejas(m, ang = 0, dy = 0) {
  for (const e of m.userData.eyes) { e.brow.rotation.z = PI / 2 + 0.12 * e.s - ang * e.s; if (dy) e.brow.position.y += dy; }
}
// Entra creciendo: 0 → 1.08 → 1.
const crece = (t, a, d = 0.45) => { const k = clamp((t - a) / d); return k <= 0 ? 0.0001 : E.outBack(k); };
// Sale achicándose.
const sale = (t, a, d = 0.3) => { const k = clamp((t - a) / d); return k >= 1 ? 0.0001 : 1 - E.in(k); };
function sombrasG(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); return g; }

// ---------------------------------------------------------------- el delivery aburrido
// Uniforme gris oliva apagado, sin marcas ni logos (no se parece a ninguna
// empresa real), gorra lisa del mismo color, ojeras y cara larga.
function aburrido() {
  const ropa = "#777b64";
  const m = toy({ shirt: ropa, pants: "#5a5c5e", shoes: "#3a3a3c", belt: "#3b3c37", hair: "short", hairColor: "#4a3b2e", skin: "#d4a07a", skin2: "#c08a64" });
  const head = m.userData.head, sp = m.userData.spine;
  const gm = mat("#6c705a", { r: 0.85 });
  // Gorra lisa: copa echada hacia atrás (deja ver las cejas) y visera al frente.
  const copa = mesh(new THREE.SphereGeometry(0.5, 36, 14, 0, PI * 2, 0, PI * 0.43), gm); copa.position.set(0, 0.02, -0.03); copa.rotation.x = -0.36; head.add(copa);
  const boton = at(mesh(G.sph(0.04, 12), gm), 0, 0.5, -0.16); head.add(boton);
  const visera = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 32, 1, false, -PI / 2, PI), mat("#5f634f", { r: 0.85 }));
  visera.position.set(0, 0.29, 0.27); visera.rotation.x = 0.2; visera.scale.set(1, 1, 0.95); head.add(visera);
  // Ojeras (cansado).
  for (const s of [-1, 1]) { const o = at(mesh(G.sph(0.05, 12), mat("#a8705f", { r: 0.8, opacity: 0.45 }), false), 0.16 * s, -0.035, 0.41); o.scale.set(1.1, 0.45, 0.25); head.add(o); }
  // Párpados caídos (medio ojo tapado) y su borde un poco más oscuro.
  const piel = mat("#cf9a74", { r: 0.62 }), borde = mat("#a87256", { r: 0.7 });
  for (const e of m.userData.eyes) {
    const lid = mesh(new THREE.SphereGeometry(0.07, 20, 8, 0, PI * 2, 0, PI / 2), piel, false); lid.scale.set(0.9, 0.95, 0.42); lid.position.z = 0.004; lid.rotation.x = 0.25; e.eye.add(lid);
    const ln = mesh(G.cap(0.009, 0.09, 8), borde, false); ln.rotation.z = PI / 2; ln.position.set(0, -0.012, 0.026); e.eye.add(ln);
  }
  // Bolsillo del pecho, sin logo.
  const bol = at(mesh(G.box(0.16, 0.14, 0.03, 0.012), mat("#6a6e58", { r: 0.8 })), -0.15, 0.48, 0.29); bol.rotation.x = -0.12; sp.add(bol);
  return m;
}
// Cara larga: ojos a medio cerrar, cejas caídas y la boca hacia abajo.
const CARA_LARGA = { blink: 0.2, smile: -0.75, smileW: 0.85 };

// ---------------------------------------------------------------- utilería de la casa abandonada
function tablaTex(seed, base = "#9c7a52") {
  const r = prng(seed);
  return canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(60,40,20,${0.15 + r() * 0.2})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y + (r() - 0.5) * 6); c.stroke(); }
    c.fillStyle = "rgba(40,30,20,.55)"; c.beginPath(); c.arc(14, h / 2, 4, 0, 7); c.arc(w - 14, h / 2, 4, 0, 7); c.fill();
  });
}
// Fachada con tablillas desteñidas y pintura caída.
function paredTex() {
  const r = prng(17);
  return canvasTex(1024, 640, (c, w, h) => {
    c.fillStyle = "#93a6a3"; c.fillRect(0, 0, w, h);
    // Tablillas horizontales.
    for (let y = 0; y < h; y += 34) {
      c.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.05})`; c.fillRect(0, y + 4, w, 14);
      c.fillStyle = "rgba(40,50,48,.35)"; c.fillRect(0, y + 30, w, 4);
    }
    // Manchas de humedad que bajan.
    for (let i = 0; i < 14; i++) {
      const x = r() * w, y = r() * h * 0.5, l = 120 + r() * 260, gr = c.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, "rgba(70,72,60,.32)"); gr.addColorStop(1, "rgba(70,72,60,0)");
      c.fillStyle = gr; c.fillRect(x, y, 10 + r() * 22, l);
    }
    // Pintura caída: manchas irregulares de madera vieja y de imprimación.
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, s = 18 + r() * 60;
      c.fillStyle = i % 3 ? "#a88c68" : "#d9d2c2";
      c.beginPath();
      for (let a = 0; a < PI * 2; a += 0.45) { const rr = s * (0.5 + r() * 0.6); const px = x + Math.cos(a) * rr * 1.4, py = y + Math.sin(a) * rr * 0.6; a === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(60,55,45,.45)"; c.lineWidth = 2; c.stroke();
    }
  });
}
// Techo de tejas con huecos.
function tejasTex() {
  const r = prng(23);
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#4b4746"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) for (let x = -((y / 22) % 2) * 20; x < w; x += 40) {
      const f = r();
      c.fillStyle = f < 0.08 ? "#2a2423" : f < 0.3 ? "#5a5452" : "#535050";
      c.fillRect(x + 1, y + 1, 38, 20);
      c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x + 1, y + 18, 38, 3);
    }
    for (let i = 0; i < 5; i++) { c.fillStyle = "#6b5a3f"; c.fillRect(r() * w, r() * h, 60 + r() * 40, 22); }
  }, { repeat: [2, 1] });
}
// Telaraña en un plano (transparente), para las esquinas.
function telarana(seed = 1) {
  const r = prng(seed);
  const tex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(245,245,240,.85)"; c.lineWidth = 2;
    const n = 7;
    for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * w, Math.sin(a) * h); c.stroke(); }
    for (let k = 1; k <= 6; k++) {
      c.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (PI / 2), rr = (k / 6.5) * w * (0.92 + r() * 0.12); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? c.quadraticCurveTo(Math.cos(a - 0.13) * rr * 0.9, Math.sin(a - 0.13) * rr * 0.9, x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.25 }));
  m.geometry.translate(0.5, -0.5, 0); // la esquina del centro de la tela en el origen
  return m;
}
// Hierbas altas: hojas en un InstancedMesh (pocas llamadas de dibujo).
function maleza(puntos, seed = 5, alto = 0.7) {
  const r = prng(seed);
  const geo = new THREE.ConeGeometry(0.035, 1, 4, 1); geo.translate(0, 0.5, 0);
  const n = puntos.length * 9;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cols = ["#8a8f3e", "#a3a04a", "#6f7a34", "#b8a85a", "#7d8a3c"];
  let i = 0;
  for (const [x, z, s] of puntos) for (let k = 0; k < 9; k++) {
    e.set((r() - 0.5) * 0.7, r() * PI, (r() - 0.5) * 0.7); q.setFromEuler(e);
    const h = alto * (s ?? 1) * (0.45 + r() * 0.8);
    M.compose(V(x + (r() - 0.5) * 0.35, 0, z + (r() - 0.5) * 0.3), q, V(1 + r(), h, 1 + r()));
    im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])); i++;
  }
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
// Casa abandonada de un piso: tablillas desteñidas con pintura caída, ventanas
// tapiadas con tablas, puerta entreabierta con un aviso roto, porche con un
// poste chueco, baranda rota y telarañas, techo con tejas que faltan y una
// canaleta colgando. Frente en z = 0, piso del porche en y = 0.4.
function casaAbandonada() {
  const g = new THREE.Group();
  const W = 5.6, H = 2.7, D = 3.4, Y0 = 0.4;
  const base = mat("#857f74", { r: 0.95 });
  g.add(at(mesh(G.box(W + 0.1, Y0, D + 0.1, 0.03), base), 0, Y0 / 2, -D / 2));
  const pared = new THREE.MeshStandardMaterial({ map: paredTex(), roughness: 0.92 });
  g.add(at(mesh(G.box(W, H, D, 0.04), pared), 0, Y0 + H / 2, -D / 2));
  // Esquineros blancos sucios.
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.12, H, 0.12, 0.03), mat("#cfc8b6", { r: 0.9 })), s * (W / 2 - 0.02), Y0 + H / 2, 0.0));
  // Techo a dos aguas (prisma a lo largo de x) con tejas.
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.45, 0); sh.lineTo(D / 2 + 0.45, 0); sh.lineTo(0, 1.45); sh.closePath();
  const tg = new THREE.ExtrudeGeometry(sh, { depth: W + 0.5, bevelEnabled: false }); tg.rotateY(PI / 2); tg.translate(-(W + 0.5) / 2, 0, 0);
  const techo = mesh(tg, new THREE.MeshStandardMaterial({ map: tejasTex(), roughness: 0.9 })); techo.position.set(0, Y0 + H, -D / 2); g.add(techo);
  // Alero (borde del techo) y canaleta que cuelga de un lado.
  g.add(at(mesh(G.box(W + 0.5, 0.12, 0.14, 0.03), mat("#bdb5a3", { r: 0.9 })), 0, Y0 + H - 0.02, 0.43));
  const can = mesh(G.cyl(0.055, 0.055, 2.2, 12), mat("#9aa0a2", { r: 0.5, m: 0.4 })); can.rotation.z = PI / 2 - 0.42; can.position.set(W / 2 - 0.65, Y0 + H - 0.48, 0.52); g.add(can);
  // Chimenea chueca.
  const chi = at(mesh(G.box(0.5, 1.1, 0.5, 0.04), mat("#8d5a46", { r: 0.9 })), -1.6, Y0 + H + 1.0, -1.3); chi.rotation.z = 0.09; g.add(chi);
  // Ventanas tapiadas.
  const madera = [mat("#9c7a52", { r: 0.85 }), mat("#86694a", { r: 0.85 }), mat("#ad8b60", { r: 0.85 })];
  const tex = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: tablaTex(31 + i, ["#9c7a52", "#86694a", "#ad8b60"][i]), roughness: 0.85 }));
  for (const [x, sd] of [[-1.75, 3], [1.75, 9]]) {
    const r = prng(sd), wy = Y0 + 1.45;
    g.add(at(mesh(G.box(1.12, 1.22, 0.08, 0.03), mat("#d7d0bf", { r: 0.9 })), x, wy, 0.02));
    g.add(at(mesh(G.box(0.96, 1.06, 0.06, 0.02), mat("#1d1c1e", { r: 0.6 })), x, wy, 0.04));
    for (let i = 0; i < 3; i++) {
      const tb = mesh(G.box(1.25, 0.2, 0.05, 0.02), tex[i]); tb.position.set(x + (r() - 0.5) * 0.08, wy + (i - 1) * 0.34 + (r() - 0.5) * 0.06, 0.1 + i * 0.012);
      tb.rotation.z = (r() - 0.5) * 0.35; g.add(tb);
    }
    // Una tabla en diagonal encima.
    const dg = mesh(G.box(1.38, 0.18, 0.05, 0.02), tex[(sd % 3)]); dg.position.set(x, wy, 0.16); dg.rotation.z = sd % 2 ? 0.72 : -0.72; g.add(dg);
  }
  // Puerta entreabierta (hueco oscuro detrás) con un aviso roto pegado.
  const marco = mat("#cfc8b6", { r: 0.9 });
  g.add(at(mesh(G.box(1.2, 2.12, 0.1, 0.03), marco), 0, Y0 + 1.06, 0.02));
  g.add(at(mesh(G.box(1.0, 2.0, 0.08, 0.02), mat("#151416", { r: 0.8 })), 0, Y0 + 1.0, 0.03));
  const bis = at(new THREE.Group(), -0.48, Y0 + 1.0, 0.07); bis.rotation.y = -0.38; g.add(bis);
  bis.add(at(mesh(G.box(0.96, 1.96, 0.06, 0.02), mat("#6a5140", { r: 0.85 })), 0.48, 0, 0));
  for (const y of [0.5, -0.4]) bis.add(at(mesh(G.box(0.7, 0.6, 0.02, 0.02), mat("#5a4434", { r: 0.85 })), 0.48, y, 0.035));
  bis.add(at(mesh(G.sph(0.045, 10), mat("#8a7a5a", { r: 0.4, m: 0.6 })), 0.85, 0, 0.06));
  const aviso = at(mesh(new THREE.PlaneGeometry(0.34, 0.42), new THREE.MeshStandardMaterial({ map: canvasTex(128, 160, (c, w, h) => {
    c.fillStyle = "#efe7d2"; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 6); c.lineTo(w - 6, h * 0.7); c.lineTo(w * 0.6, h * 0.62); c.lineTo(w * 0.45, h); c.lineTo(4, h - 4); c.closePath(); c.fill();
    c.fillStyle = "#9a8f7a"; for (let i = 0; i < 6; i++) c.fillRect(14, 20 + i * 16, 60 + (i * 37) % 40, 6);
  }), transparent: true, roughness: 0.9 }), false), 0.5, 0.25, 0.064); aviso.rotation.z = 0.08; bis.add(aviso);
  // Porche: piso de tablas (una falta), escalones, poste chueco, techo caído.
  const PW = 3.6, PD = 1.3;
  const tablon = mat("#8f7656", { r: 0.9 }), tablon2 = mat("#7f6849", { r: 0.9 });
  for (let i = 0; i < 9; i++) {
    if (i === 6) continue;
    g.add(at(mesh(G.box(PW, 0.08, PD / 9 - 0.012, 0.01), i % 2 ? tablon : tablon2), 0, Y0 - 0.04, (i + 0.5) * (PD / 9)));
  }
  g.add(at(mesh(G.box(PW, Y0 - 0.08, PD, 0.02), mat("#3a3330", { r: 0.95 })), 0, (Y0 - 0.08) / 2, PD / 2)); // hueco oscuro bajo el porche
  for (const [k, z] of [[1, PD + 0.18], [2, PD + 0.48]]) g.add(at(mesh(G.box(1.5, 0.08, 0.32, 0.015), k === 1 ? tablon : tablon2), 0, Y0 - k * 0.135 - 0.03, z - 0.02));
  for (const [k, z] of [[1, PD + 0.18], [2, PD + 0.48]]) g.add(at(mesh(G.box(1.46, Y0 - k * 0.135 - 0.07, 0.3, 0.01), mat("#4a403a", { r: 0.95 })), 0, (Y0 - k * 0.135 - 0.07) / 2, z - 0.02));
  const poste = mat("#cbc3b0", { r: 0.9 });
  const pi = at(mesh(G.box(0.14, 2.45, 0.14, 0.03), poste), -PW / 2 + 0.1, Y0 + 1.22, PD - 0.08); g.add(pi);
  const pd = at(mesh(G.box(0.14, 2.42, 0.14, 0.03), poste), PW / 2 - 0.22, Y0 + 1.18, PD - 0.08); pd.rotation.z = -0.13; g.add(pd);
  const techoP = at(mesh(G.box(PW + 0.3, 0.12, PD + 0.25, 0.03), mat("#6b6461", { r: 0.9 })), 0, Y0 + 2.46, PD / 2 - 0.05); techoP.rotation.z = -0.045; g.add(techoP);
  // Baranda: la de la izquierda entera y vieja; la de la derecha rota (cuelga).
  for (let i = 0; i < 5; i++) g.add(at(mesh(G.box(0.05, 0.62, 0.05, 0.01), poste), -PW / 2 + 0.25 + i * 0.22, Y0 + 0.31, PD - 0.08));
  g.add(at(mesh(G.box(1.1, 0.07, 0.08, 0.015), poste), -PW / 2 + 0.6, Y0 + 0.64, PD - 0.08));
  const rota = mesh(G.box(1.0, 0.07, 0.08, 0.015), poste); rota.position.set(PW / 2 - 0.62, Y0 + 0.36, PD - 0.06); rota.rotation.z = 0.48; g.add(rota);
  for (const [x, h] of [[PW / 2 - 0.36, 0.5], [PW / 2 - 0.58, 0.28]]) g.add(at(mesh(G.box(0.05, h, 0.05, 0.01), poste), x, Y0 + h / 2, PD - 0.08));
  // Telarañas en las esquinas del porche y bajo el alero.
  for (const [x, y, z, sx, s, rz] of [[-PW / 2 + 0.17, Y0 + 2.4, PD - 0.02, 1, 0.75, 0], [PW / 2 - 0.08, Y0 + 2.36, PD - 0.02, -1, 0.6, -0.05], [-W / 2 + 0.06, Y0 + H - 0.08, 0.09, 1, 0.55, 0], [0.62, Y0 + 2.08, 0.1, -1, 0.42, 0]]) {
    const tl = telarana(Math.round(x * 10 + 50)); tl.position.set(x, y, z); tl.scale.set(sx * s, s, 1); tl.rotation.z = rz; g.add(tl);
  }
  g.userData = { Y0, PD };
  return sombrasG(g);
}
// Buzón torcido sobre un poste ladeado, con la tapa abierta colgando.
function buzon() {
  const g = new THREE.Group();
  const p = at(new THREE.Group(), 0, 0, 0); p.rotation.z = 0.32; p.rotation.x = -0.1; g.add(p);
  p.add(at(mesh(G.box(0.09, 1.1, 0.09, 0.02), mat("#8a7458", { r: 0.9 })), 0, 0.55, 0));
  const caj = at(new THREE.Group(), 0, 1.18, 0.05); caj.rotation.z = -0.15; p.add(caj);
  caj.add(at(mesh(G.box(0.3, 0.22, 0.5, 0.08), mat("#6f7a80", { r: 0.6, m: 0.3 })), 0, 0, 0));
  caj.add(at(mesh(G.box(0.3, 0.08, 0.5, 0.03), mat("#6f7a80", { r: 0.6, m: 0.3 })), 0, 0.1, 0));
  const tapa = at(new THREE.Group(), 0, -0.11, 0.25); tapa.rotation.x = 1.9; caj.add(tapa);
  tapa.add(at(mesh(G.box(0.29, 0.25, 0.02, 0.01), mat("#636d72", { r: 0.6, m: 0.3 })), 0, 0.12, 0));
  const band = at(mesh(G.box(0.03, 0.14, 0.03, 0.01), mat("#b8553f", { r: 0.6 })), 0.17, 0.06, -0.1); band.rotation.z = -1.3; caj.add(band);
  return sombrasG(g);
}
// Árbol seco de ramas peladas.
function arbolSeco(seed = 3) {
  const g = new THREE.Group(), r = prng(seed), m = mat("#6b5a4a", { r: 0.9 });
  const rama = (p, dir, L, rad, nivel) => {
    const q = p.clone().addScaledVector(dir, L);
    const c = mesh(G.cyl(rad * 0.7, rad, L, 8), m); c.position.copy(p).add(q).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir); g.add(c);
    if (nivel < 3) for (let i = 0; i < 2; i++) {
      const d = dir.clone().add(V((r() - 0.5) * 1.4, 0.3 + r() * 0.3, (r() - 0.5) * 0.6)).normalize();
      rama(q, d, L * (0.55 + r() * 0.15), rad * 0.62, nivel + 1);
    }
  };
  rama(V(0, 0, 0), V(0.05, 1, 0).normalize(), 1.7, 0.16, 0);
  return sombrasG(g);
}
// Cartel viejo «SE VENDE» clavado de lado.
function cartelVende() {
  const g = new THREE.Group();
  const p = at(new THREE.Group(), 0, 0, 0); p.rotation.z = -0.22; g.add(p);
  p.add(at(mesh(G.box(0.07, 1.2, 0.07, 0.02), mat("#8a7458", { r: 0.9 })), 0, 0.6, 0));
  const tx = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = "#e7dcc5"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#a33a2c"; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = "#a33a2c"; c.font = "700 90px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SE VENDE", w / 2, h / 2 + 6);
    c.fillStyle = "rgba(120,100,70,.35)"; for (let i = 0; i < 9; i++) c.fillRect((i * 97) % w, (i * 53) % h, 40, 120);
  });
  const t = at(mesh(G.box(0.78, 0.5, 0.04, 0.02), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })), 0.05, 1.05, 0.04); t.rotation.z = 0.1; p.add(t);
  return sombrasG(g);
}
// Suelo de tierra seca con pasto amarillento y un camino de concreto agrietado.
function sueloTex() {
  const r = prng(41);
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = "#a69a62"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = ["#9a8f55", "#b5a86c", "#8d8a4a", "#a89a5a", "#8f7d58"][i % 5]; c.globalAlpha = 0.5; c.beginPath(); c.arc(r() * w, r() * h, 6 + r() * 26, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }, { repeat: [3, 3] });
}
function caminoTex() {
  const r = prng(43);
  return canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = "#b8b1a3"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#a39c8e"; for (let y = 0; y < h; y += 128) c.fillRect(0, y, w, 5);
    c.strokeStyle = "#7f786c"; c.lineWidth = 3;
    for (let i = 0; i < 7; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += 15 + r() * 30; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = "rgba(120,140,60,.6)"; for (let i = 0; i < 30; i++) c.fillRect(r() * w, r() * h, 3, 10);
  });
}

// ---------------------------------------------------------------- llamada
// Píldora «Llamando…» (sprite que mira a la cámara); los puntos se van
// encendiendo con el tiempo.
function pildoraLlamando() {
  const W = 720, H = 168;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let clave = -1;
  const dibujar = (n) => {
    if (n === clave) return; clave = n;
    const c = cv.getContext("2d"); c.clearRect(0, 0, W, H);
    c.fillStyle = "rgba(20,20,23,.94)"; roundRect(c, 6, 6, W - 12, H - 12, (H - 12) / 2); c.fill();
    c.lineWidth = 7; c.strokeStyle = DRC.naranja; c.stroke();
    // Ícono de teléfono (auricular) en un círculo naranja.
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(86, H / 2, 50, 0, PI * 2); c.fill();
    c.save(); c.translate(86, H / 2); c.rotate(-0.6); c.fillStyle = "#fff";
    roundRect(c, -11, -30, 22, 60, 9); c.fill(); roundRect(c, -22, -34, 24, 18, 7); c.fill(); roundRect(c, -22, 16, 24, 18, 7); c.fill(); c.restore();
    c.fillStyle = "#ffffff"; c.font = "700 82px Poppins"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("Llamando", 160, H / 2 + 5);
    const x0 = 160 + c.measureText("Llamando").width + 10;
    for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? DRC.naranja : "rgba(255,255,255,.25)"; c.beginPath(); c.arc(x0 + 12 + i * 30, H / 2 + 22, 10, 0, PI * 2); c.fill(); }
    tex.needsUpdate = true;
  };
  dibujar(0);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.renderOrder = 30;
  sp.scale.set(1.25 * W / 640, 1.25 * H / 640, 1);
  sp.userData.dibujar = dibujar; sp.userData.W = W; sp.userData.H = H;
  return sp;
}
// Ondas de llamada: tres arcos que salen del teléfono, crecen y se apagan.
function ondas() {
  const g = new THREE.Group();
  const arcos = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(DRC.naranja).multiplyScalar(1.6), transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40, 1.5).rotateZ(-0.75), m);
    a.renderOrder = 29; g.add(a); arcos.push(a);
  }
  g.userData.poner = (t, t0) => {
    arcos.forEach((a, i) => {
      const u = (t - t0) / 0.75 - i / 3;
      const f = ((u % 1) + 1) % 1, on = t >= t0 + (i / 3) * 0.75;
      a.visible = on;
      const r = lerp(0.09, 0.42, f);
      a.scale.set(r, r, 1);
      a.material.opacity = on ? Math.sin(PI * clamp(f * 1.15)) * 0.95 : 0;
    });
  };
  return g;
}

// ======================================================================
// 4. ABANDONADA (8.72–13.15)
// Voz: No 8.79, dejamos 8.93, paquete 9.44, cualquier 9.84, lugar 10.20,
// intentamos 10.90, localizar 11.48, quien 12.13, recibe 12.46–13.0.
// ======================================================================
export async function abandonada(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#7fb4dc", bottom: "#f4dcb8", fog: "#efd9b9", fogNear: 22, fogFar: 60, fov: 36,
    keyColor: "#ffd9aa", key: 2.6, keyPos: [6, 9, 7], rimColor: "#c7dcff", rim: 0.9, rimPos: [-6, 5, -6],
    hemiTop: "#fff1de", hemiBottom: "#8b7a55", hemi: 0.75, shadowSize: 8,
  });
  sol.target.position.set(0, 0, 1);
  scene.add(camera);
  // Suelo, camino agrietado, la casa y el patio lleno de maleza.
  const suelo = mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: sueloTex(), roughness: 0.95 }), false);
  suelo.rotation.x = -PI / 2; suelo.position.z = 2; scene.add(suelo);
  const camino = mesh(new THREE.PlaneGeometry(1.5, 8), new THREE.MeshStandardMaterial({ map: caminoTex(), roughness: 0.95 }), false);
  camino.rotation.x = -PI / 2; camino.position.set(0, 0.006, 5.8); scene.add(camino);
  const casa = casaAbandonada(); scene.add(casa);
  const { Y0 } = casa.userData;
  const pts = [];
  const rm = prng(61);
  for (let i = 0; i < 70; i++) {
    const x = -7 + rm() * 14, z = -0.2 + rm() * 4.2;
    if (Math.abs(x) < 1.25 && z > 1.2) continue; // el camino y los escalones quedan libres
    if (Math.abs(x) < 2.2 && z > 1.4 && z < 3.4) continue; // donde se paran los personajes
    pts.push([x, z, z < 0.6 ? 1.3 : 1]);
  }
  for (let i = 0; i < 26; i++) { const x = -2.6 + rm() * 5.2; pts.push([x, 1.35 + rm() * 0.12, 0.7]); }
  scene.add(maleza(pts, 7, 0.75));
  const bz = buzon(); bz.position.set(2.75, 0, 3.0); bz.rotation.y = -0.25; scene.add(bz);
  const ar = arbolSeco(5); ar.position.set(-4.4, 0, -0.6); ar.scale.setScalar(1.35); scene.add(ar);
  // «SE VENDE» clavado en el patio, a la derecha del camino: entra entero en el cuadro
  // desde el primer plano general (a la izquierda quedaba cortado por el borde).
  const cv = cartelVende(); cv.position.set(1.04, 0, 1.36); cv.rotation.y = -0.3; scene.add(cv);
  // Llanta vieja tirada en el pasto.
  const llanta = mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 24), mat("#262427", { r: 0.9 })); llanta.rotation.set(-PI / 2 + 0.15, 0, 0.3); llanta.position.set(-3.4, 0.1, 3.6); scene.add(llanta);
  // Cerca de madera rota a los lados.
  const cerca = mat("#a08867", { r: 0.9 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    if ((i === 2 && s < 0) || (i === 4 && s > 0)) continue;
    const t = at(mesh(G.box(0.16, 1.1 - (i % 3) * 0.1, 0.05, 0.02), cerca), s * (3.3 + i * 0.32), 0.55 - (i % 3) * 0.05, -0.4); t.rotation.z = (i % 2 ? 0.08 : -0.12) * s; scene.add(t);
  }
  // Fondo: palmeras de los vecinos y arbustos (el barrio sigue vivo; la casa no).
  [[-5.6, -4.2, 3.9, 5], [4.6, -4.8, 4.3, 9], [6.4, -3.0, 3.6, 14], [-7.4, -2.0, 3.4, 21]].forEach(([x, z, h, sd]) => { const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir: x > 0 ? 2.6 : 0.4 }); p.position.set(x, 0, z); scene.add(p); });
  {
    const hm = [mat("#5d7f3c", { r: 0.85 }), mat("#6f8f45", { r: 0.85 })], rb = prng(71);
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, b = at(mesh(G.sph(0.45 + rb() * 0.35, 16), hm[i % 2]), s * (3.4 + rb() * 3.5), 0.25, -1.5 - rb() * 3); b.scale.y = 0.8; scene.add(b); }
  }
  // Cuervo en el techo (mira la escena).
  const cuervo = new THREE.Group(); cuervo.position.set(0.9, Y0 + 2.7 + 1.45 * 0.62 - 0.1, -1.0); scene.add(cuervo);
  {
    const n = mat("#1d1c22", { r: 0.6 });
    const cu = mesh(G.sph(0.17, 16), n); cu.scale.set(1, 0.9, 1.35); cu.position.y = 0.17; cuervo.add(cu);
    cuervo.add(at(mesh(G.sph(0.11, 16), n), 0, 0.33, 0.14));
    const pico = mesh(new THREE.ConeGeometry(0.04, 0.13, 8), mat("#e0a33a", { r: 0.5 })); pico.rotation.x = PI / 2; pico.position.set(0, 0.32, 0.29); cuervo.add(pico);
    for (const s of [-1, 1]) { const o = at(mesh(G.sph(0.022, 8), mat("#ffffff", { r: 0.3 })), s * 0.06, 0.36, 0.22); cuervo.add(o); }
    const cola = mesh(G.box(0.12, 0.04, 0.22, 0.02), n); cola.position.set(0, 0.16, -0.27); cola.rotation.x = -0.4; cuervo.add(cola);
    sombrasG(cuervo);
  }

  // ---------- el delivery aburrido, con la caja abajo (en las dos manos)
  const ab = aburrido(); scene.add(ab);
  const cj = caja({ ancho: 0.46, alto: 0.32, fondo: 0.36 });
  const pCarga = cargar(ab, cj, { y: 0.86, z: 0.48, pose: { bend: 0.18, nod: 0.08, shLz: 0.05, shRz: 0.05 } });
  const dCarga = capDedos(ab);
  // Brazos arriba (lanza la caja por encima de la cabeza, hacia atrás).
  const pArriba = { ...pCarga, shLx: -2.75, shRx: -2.75, shLz: 0.22, shRz: 0.22, elL: -0.25, elR: -0.25, bend: -0.12, nod: -0.05 };
  // Brazos colgando (cara larga).
  const pFlojo = { bend: 0.22, nod: 0.1, shLx: 0.08, shRx: 0.05, shLz: 0.06, shRz: 0.06, elL: -0.25, elR: -0.2 };
  ab.pose(pFlojo); for (const s of [-1, 1]) { ab.userData.dedos[s](0.35); pulgar(ab, s, "normal"); ab.userData.arms[s].hand.quaternion.identity(); }
  const dFlojo = capDedos(ab);
  // Para que la caja vaya entre las palmas mientras suben los brazos.
  const cajaDe = new THREE.Group(); scene.add(cajaDe); cajaDe.add(cj); cj.position.set(0, 0, 0);
  const hL = V(), hR = V();

  // ---------- nuestro conductor (sin casco) con la caja en la mano y el teléfono en la oreja
  const c = conductor({ casco: false });
  scene.add(c);
  const CX = 0.22, CZ = 2.45;
  c.position.set(CX, 0, CZ);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18 };
  // Mano izquierda (s = -1, a la izquierda de la pantalla) bajo la caja, palma arriba.
  const pLlama = { ...P0 };
  c.pose(pLlama); c.updateMatrixWorld(true);
  const objB = c.userData.body.localToWorld(V(-0.48, 1.02, 0.42));
  alcanzar(c, -1, objB, V(0, 1, 0), pLlama, { wN: 1.2, dedosDir: V(0.15, 0, 1).normalize(), wD: 0.5 });
  // Mano derecha (s = 1) en la oreja derecha, palma hacia la cara.
  c.pose(pLlama); c.updateMatrixWorld(true);
  const head = c.userData.head;
  const objT = head.localToWorld(V(0.6, -0.1, 0.1));
  alcanzar(c, 1, objT, V(-1, 0, 0.15).normalize(), pLlama, { wN: 1.0, dedosDir: V(0, 1, -0.25).normalize(), wD: 0.8 });
  c.pose(pLlama); c.userData.dedos[-1](0.05); c.userData.dedos[1](0.55); c.updateMatrixWorld(true);
  const dLlama = capDedos(c);
  // Caja sobre la palma izquierda (la palma está a 8 mm por debajo del fondo).
  const cj2 = caja({ ancho: 0.46, alto: 0.32, fondo: 0.36 });
  scene.add(cj2);
  const palmaL = V(); c.userData.arms[-1].hand.getWorldPosition(palmaL);
  cj2.position.set(palmaL.x + 0.02, palmaL.y + 0.083 + 0.008, palmaL.z - 0.02); cj2.rotation.set(0, 0.12, 0);
  const seguirCaja = pegarAMano(c, -1, cj2);
  const cajaMano = cj2.position.clone(), cajaManoQ = cj2.quaternion.clone();
  // Teléfono entre la palma derecha y la oreja (pantalla hacia la cara).
  const tel = telefono({ ancho: 0.56 });
  tel.userData.dibujar([], { nombre: "Cliente", estado: "llamando…", inicial: "C" });
  const telG = new THREE.Group(); telG.add(tel); tel.scale.setScalar(0.3); tel.position.y = -0.164; scene.add(telG);
  {
    const p = head.localToWorld(V(0.505, -0.1, 0.1));
    telG.position.copy(p);
    // El teléfono va de pie junto a la mejilla: pantalla hacia -x (la cara), la punta de arriba hacia atrás.
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -PI / 2, 0, "YXZ"));
    head.getWorldQuaternion(_q); telG.quaternion.copy(_q).multiply(q);
  }
  const seguirTel = pegarAMano(c, 1, telG);
  // Pose de correr y de llegar (brazos libres).
  c.pose(P0); for (const s of [-1, 1]) { c.userData.dedos[s](0.6); c.userData.arms[s].hand.quaternion.identity(); }
  const dLibre = capDedos(c);

  const llam = pildoraLlamando(); scene.add(llam);
  // Tamaño y altura del globo sobre la cabeza: la letra queda de unos 50 px de alto
  // en la pantalla de 1080x1920 (antes ~30 px) y el globo no toca la cara.
  const LLAM_ESC = 1.85, LLAM_Y = 0.88;
  const on = ondas(); scene.add(on);
  // Polvo: al caer la caja, al huir el aburrido y al frenar el conductor.
  const polvoCaja = dustPuff(5, "#c9b98c", 11); scene.add(polvoCaja);
  const polvoHuye = dustPuff(8, "#cdbd92", 13); scene.add(polvoHuye);
  const polvoFrena = dustPuff(6, "#cdbd92", 17); scene.add(polvoFrena);

  // X roja gigante (en el espacio de la cámara: siempre tapa el centro de la acción).
  const xG = new THREE.Group(); camera.add(xG); xG.position.set(0, -0.005, -3);
  const rojo = new THREE.MeshStandardMaterial({ color: "#d8121a", emissive: "#b0060c", emissiveIntensity: 0.55, roughness: 0.55 });
  const rojo2 = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.35, roughness: 0.6 });
  const sombraX = new THREE.MeshBasicMaterial({ color: "#4a0d10", transparent: true, depthTest: false, depthWrite: false });
  const barras = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.rotation.z = s * PI / 4; xG.add(b);
    const fr = mesh(G.box(0.88, 0.16, 0.08, 0.05), rojo, false); fr.renderOrder = 12; b.add(fr);
    const borde = mesh(G.box(0.93, 0.205, 0.05, 0.07), rojo2, false); borde.position.z = -0.03; borde.renderOrder = 11; b.add(borde);
    const so = mesh(G.box(0.93, 0.205, 0.02, 0.07), sombraX, false); so.position.set(0.025, -0.03, -0.07); so.renderOrder = 10; b.add(so);
    barras.push(b);
  }
  // Velo que oscurece y quita color a la escena mientras está la X.
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: "#2a2a30", transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  velo.position.z = -3.2; velo.renderOrder = 5; camera.add(velo);
  for (const m of [rojo, rojo2]) { m.depthTest = false; m.depthWrite = false; m.transparent = true; }

  const T = { tira: 9.36, suelta: 9.56, cae: 9.95, gira: 9.8, lugar: 10.2, huye: 10.3, xSale: 10.82, llega: 10.78, frena: 11.08, salta: 11.1, atrapa: 11.42, tel: 11.3, llama: 11.6 };
  const P_CAE = V(-1.05, Y0 + 0.001, 0.55);
  const tmp = V(), tmp2 = V();
  const qPorche = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI * 2, 0.35, 0));
  // El aburrido en el segundo t (pose, lugar y caras). Devuelve el giro del cuerpo.
  function ponerAb(t) {
    // ---------- el aburrido: entra arrastrando los pies, tira la caja hacia atrás sin mirar y se va.
    const vivo = t < 10.75;
    ab.visible = vivo;
    let x = 0, rot = 0.55, p;
    const blink = Math.max(CARA_LARGA.blink, blinkAt(t, 4));
    if (t < T.tira) {
      // Camina despacio (fase lenta) hacia el centro.
      const kw = seg(t, 8.72, 9.28, E.out);
      x = lerp(-1.25, -0.22, kw);
      const w = walk((t - 8.72) * 1.5, 0.55 * (1 - seg(t, 9.15, 9.3)));
      p = { ...pCarga, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: w.y * 0.5 };
      rot = lerp(0.75, 0.0, seg(t, 9.0, 9.3));
    } else if (t < T.gira) {
      x = -0.22; rot = 0;
      // Baja la caja (toma impulso) y la lanza por encima de la cabeza.
      const kb = seg(t, T.tira, T.tira + 0.1, E.out), ku = seg(t, T.tira + 0.1, T.suelta + 0.06, E.out);
      p = mezcla(mezcla(pCarga, { ...pCarga, bend: 0.32, knL: 0.25, knR: 0.25, hipL: -0.12, hipR: -0.12, y: -0.04 }, kb * (1 - ku)), pArriba, ku);
      // Después de soltar, los brazos caen flojos.
      p = mezcla(p, pFlojo, seg(t, T.suelta + 0.12, T.gira, E.inOut));
    } else {
      // Se da la vuelta y se va por la izquierda; con la X sale corriendo.
      rot = lerp(0, -PI / 2 + 0.35, seg(t, T.gira, T.gira + 0.25, E.inOut));
      const kRun = seg(t, T.huye, T.huye + 0.15, E.in);
      const xw = (t - T.gira) * 0.55;
      const xr = Math.max(0, t - T.huye) * 9.5 * kRun;
      x = -0.22 - xw - xr;
      const w = walk((t - T.gira) * (1.6 + kRun * 3.2), 0.5 + kRun * 0.9);
      p = { ...mezcla(pFlojo, { bend: 0.35, nod: -0.05, elL: -1.2, elR: -1.2 }, kRun), hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, shLx: w.shLx * (0.4 + kRun), shRx: w.shRx * (0.4 + kRun), y: w.y + 0.12 * Math.sin(PI * seg(t, T.lugar, T.huye + 0.05)) };
    }
    ab.position.set(x, 0, 2.3);
    ab.rotation.y = rot;
    // Sobresalto con la X: ojos muy abiertos y las cejas arriba.
    const susto = seg(t, T.lugar, T.lugar + 0.08) * (1 - seg(t, 10.6, 10.7));
    ab.pose({ ...p, blink: lerp(blink, blinkAt(t, 4), susto), smile: lerp(CARA_LARGA.smile, -1.3, susto), smileW: lerp(CARA_LARGA.smileW, 0.6, susto), brow: 0.04 * susto });
    cejas(ab, lerp(0.3, 0.5, susto));
    respirar(ab, t, 0.7, 3.6, 1.4);
    // Dedos: agarra la caja hasta soltarla; luego flojos.
    ponDedos(ab, dCarga, dFlojo, seg(t, T.suelta, T.suelta + 0.15));
    ab.updateMatrixWorld(true);
    return rot;
  }
  // Punto donde suelta la caja (entre las dos manos en T.suelta).
  ponerAb(T.suelta - 1e-3);
  ab.userData.arms[-1].hand.getWorldPosition(hL); ab.userData.arms[1].hand.getWorldPosition(hR);
  const P0w = hL.clone().add(hR).multiplyScalar(0.5); P0w.y += 0.13;
  if (globalThis.__dbgB) globalThis.__dbgB.abandonada = { THREE, scene, camera, ab, c, cj, cj2, telG, xG, casa };

  return {
    scene, camera, bloom: 0.35, vig: 0.3,
    update(t) {
      // ---------- cámara: plano general que se acerca; temblor con la X; luego sigue al conductor.
      const k1 = seg(t, 8.72, 10.2, E.inOutSine), k2 = seg(t, 10.85, 13.15, E.inOutSine);
      const [sx, sy] = shake(t, T.lugar, 0.12, 0.45);
      camera.position.set(lerp(lerp(1.3, 0.9, k1), 0.75, k2) + sx, lerp(lerp(2.0, 1.9, k1), 1.82, k2) + sy, lerp(lerp(14.6, 13.8, k1), 12.6, k2));
      camera.lookAt(lerp(lerp(-0.05, -0.1, k1), 0.05, k2), lerp(1.55, 1.5, k2), lerp(2.3, 2.4, k2));
      camera.updateMatrixWorld(true);

      const rot = ponerAb(t);
      cj.scale.set(1, 1, 1);
      // La caja: entre las manos, vuela hacia atrás girando, rebota en el porche y queda chueca.
      if (t < T.suelta) {
        cajaDe.visible = true;
        ab.userData.arms[-1].hand.getWorldPosition(hL); ab.userData.arms[1].hand.getWorldPosition(hR);
        cajaDe.position.copy(hL).add(hR).multiplyScalar(0.5); cajaDe.position.y -= 0.17 - 0.3 * seg(t, T.tira + 0.1, T.suelta, E.in);
        cajaDe.rotation.set(0, rot, 0);
      } else if (t < T.salta) {
        cajaDe.visible = true;
        // Punto de salida: donde estaban las manos al soltarla (calculado con la pose en T.suelta).
        const u = seg(t, T.suelta, T.cae, E.lin);
        const pos = P0w.clone().lerp(P_CAE, u); pos.y = lerp(P0w.y, P_CAE.y, u) + 1.9 * Math.sin(PI * u) * (1 - u * 0.2);
        let rx = -u * PI * 2.0, yb = 0, rz = 0;
        if (t >= T.cae) {
          // Rebote: salta 12 cm y se asienta chueca.
          const kb = seg(t, T.cae, T.cae + 0.26, E.lin);
          yb = 0.13 * Math.sin(PI * kb) * (1 - kb * 0.3);
          rx = -PI * 2; rz = 0.12 * Math.sin(PI * kb);
          pos.copy(P_CAE);
        }
        cajaDe.position.set(pos.x, Math.max(pos.y, P_CAE.y) + yb, pos.z);
        cajaDe.rotation.set(rx, 0.35 * u, rz);
      }
      polvoCaja.position.copy(P_CAE); polvoCaja.update(seg(t, T.cae, T.cae + 0.6, E.lin), 0.9);
      polvoHuye.position.set(-0.6, 0.1, 2.3); polvoHuye.update(seg(t, T.huye + 0.05, T.huye + 0.75, E.lin), 1.6);

      // ---------- X roja: golpe en «lugar», se queda y sale volando en dos.
      const kx = clamp((t - T.lugar) / 0.16);
      xG.visible = t >= T.lugar && t < T.xSale + 0.3;
      const ex = kx < 1 ? lerp(2.6, 1, E.out(kx)) : 1 + 0.08 * Math.sin(PI * clamp((t - T.lugar - 0.16) / 0.14)) * (1 - clamp((t - T.lugar - 0.16) / 0.14));
      xG.scale.set(ex * (kx < 1 ? 1 : 1 + 0.05 * Math.sin((t - T.lugar) * 30) * Math.exp(-(t - T.lugar) * 6)), ex, 1);
      xG.rotation.z = lerp(-0.4, 0, E.out(kx));
      const ks = seg(t, T.xSale, T.xSale + 0.28, E.in);
      barras.forEach((b, i) => {
        const s = i ? 1 : -1;
        b.position.set(s * 1.6 * ks, -0.9 * ks * ks + 0.25 * ks, 0);
        b.rotation.z = s * PI / 4 + s * 1.2 * ks;
      });
      rojo.opacity = rojo2.opacity = 1;
      velo.material.opacity = 0.5 * seg(t, T.lugar, T.lugar + 0.1) * (1 - seg(t, T.xSale - 0.05, T.xSale + 0.2));

      // ---------- nuestro conductor: llega corriendo, el paquete le salta a la mano y llama.
      const vc = t >= T.llega - 0.02;
      c.visible = vc;
      const kl = seg(t, T.llega, T.frena, E.out);
      const xc = lerp(4.2, CX, kl);
      c.position.set(xc, 0, CZ);
      // Busca con la mirada: gira el cuerpo y el torso de un lado al otro (el teléfono sigue en la oreja).
      const busca = key(t, [[11.62, 0], [11.95, 0.5], [12.35, 0.5], [12.75, -0.45], [13.15, -0.38]]);
      c.rotation.y = lerp(-0.9, 0.1, seg(t, T.llega + 0.15, T.frena + 0.05)) + busca * 0.6;
      const run = 1 - seg(t, T.frena - 0.06, T.frena + 0.1);
      const wr = walk((t - T.llega) * 3.6, 1.35);
      const pRun = { ...P0, bend: 0.3, hipL: wr.hipL, hipR: wr.hipR, knL: wr.knL, knR: wr.knR, shLx: wr.shLx * 1.4, shRx: wr.shRx * 1.4, elL: -1.3, elR: -1.3, y: wr.y * 1.5 };
      // Frenazo: se inclina hacia atrás.
      const kf = seg(t, T.frena - 0.08, T.frena + 0.08) * (1 - seg(t, T.frena + 0.12, T.frena + 0.35));
      let pc = mezcla(pRun, { ...P0, bend: -0.2, tilt: -0.12, hipL: 0.25, hipR: -0.25, knL: 0.2, knR: 0.1 }, 1 - run);
      pc = mezcla(pc, P0, seg(t, T.frena + 0.12, T.frena + 0.35));
      pc.tilt = (pc.tilt ?? 0) * (1 - seg(t, T.frena + 0.12, T.frena + 0.35)) - 0.1 * kf;
      // Brazo izquierdo: se adelanta a recibir la caja; brazo derecho: el teléfono a la oreja.
      const kB = seg(t, T.salta + 0.05, T.atrapa - 0.02, E.inOut), kT = seg(t, T.tel, T.tel + 0.3, E.inOut);
      const pL = mezcla(pc, pLlama, kB), pR = mezcla(pc, pLlama, kT);
      for (const n of ["shLx", "shLy", "shLz", "elL"]) pc[n] = pL[n];
      for (const n of ["shRx", "shRy", "shRz", "elR"]) pc[n] = pR[n];
      // Atrapa: el brazo baja 8 cm y rebota.
      const kat = seg(t, T.atrapa, T.atrapa + 0.25, E.lin);
      pc.shLx = (pc.shLx ?? 0) + 0.12 * Math.sin(PI * kat) * (1 - kat);
      const preocupado = seg(t, T.llama, T.llama + 0.3);
      c.pose({ ...pc, twist: busca * 0.45, look: busca * 0.32, nod: -0.04, lean: -busca * 0.1, y: (pc.y ?? 0) + 0.035 * Math.abs(busca), blink: blinkAt(t, 2), smile: lerp(1, 0.55, preocupado), smileW: lerp(1, 0.8, preocupado), brow: 0.025 * preocupado + 0.03 * kf });
      cejas(c, 0.18 * preocupado);
      respirar(c, t, 0.2, 2.6, 1.3);
      ponDedos(c, dLibre, dLlama, kB, -1); ponDedos(c, dLibre, dLlama, kT, 1);
      c.updateMatrixWorld(true);
      // Caja: salta del porche a la mano (arco por la izquierda del conductor).
      if (t >= T.salta) {
        cajaDe.visible = t < T.atrapa;
        seguirCaja();
        const u = seg(t, T.salta, T.atrapa, E.lin);
        if (t < T.atrapa) {
          tmp.copy(P_CAE).lerp(cj2.position, E.out(u)); tmp.y = lerp(P_CAE.y, cj2.position.y, E.inOut(u)) + 0.55 * Math.sin(PI * u);
          // Aplasta al despegar (squash) y se estira en el aire.
          const sq = t < T.salta + 0.08 ? 1 - 0.25 * Math.sin(PI * seg(t, T.salta, T.salta + 0.08)) : 1 + 0.12 * Math.sin(PI * u);
          cajaDe.position.copy(tmp); cajaDe.quaternion.copy(qPorche).slerp(cj2.quaternion, E.inOut(u)); cj.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
          cj2.visible = false;
        } else { cj.scale.set(1, 1, 1); cj2.visible = true; }
      } else cj2.visible = false;
      // Teléfono: sale del bolsillo mientras sube la mano.
      telG.visible = t >= T.tel;
      seguirTel();
      telG.scale.multiplyScalar(Math.max(0.0001, E.out(seg(t, T.tel, T.tel + 0.25))));
      // «Llamando…» y las ondas.
      tmp.set(0, 0, 0); telG.localToWorld(tmp);
      llam.visible = t >= T.llama;
      c.userData.head.getWorldPosition(tmp2);
      llam.position.set(tmp2.x + 0.05, tmp2.y + LLAM_Y, tmp2.z + 0.1);
      llam.scale.set(LLAM_ESC * llam.userData.W / 640, LLAM_ESC * llam.userData.H / 640, 1).multiplyScalar(crece(t, T.llama, 0.35));
      llam.userData.dibujar(t < T.llama ? 0 : 1 + (Math.floor((t - T.llama) / 0.3) % 3));
      on.position.copy(tmp).add(V(0.12, 0.05, 0.05)); on.quaternion.copy(camera.quaternion);
      on.visible = t >= T.llama;
      on.userData.poner(t, T.llama);
      polvoFrena.position.set(CX + 0.25, 0.05, CZ); polvoFrena.update(seg(t, T.frena - 0.08, T.frena + 0.5, E.lin), 1.1);
      // El cuervo ladea la cabeza con la X.
      cuervo.rotation.y = -0.4 + 0.3 * Math.sin(t * 1.7) + 0.5 * seg(t, T.lugar, T.lugar + 0.1) * (1 - seg(t, 11.0, 11.3));
    },
  };
}


// ---------------------------------------------------------------- brillos
// Estrella de cuatro puntas con halo (para los ojos y los destellos).
let _estrella;
function estrellaTex() {
  if (_estrella) return _estrella;
  _estrella = canvasTex(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,240,200,.85)"); gr.addColorStop(0.5, "rgba(255,190,110,.18)"); gr.addColorStop(1, "rgba(255,160,80,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 - PI / 2, r = i % 2 ? 9 : 62; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    c.closePath(); c.fill();
  });
  return _estrella;
}
function brillo(color = "#ffd27a") {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrellaTex(), color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.renderOrder = 25;
  return sp;
}
// Estallido de estrellitas desde un punto: update(k 0..1).
function estallido(n, color, seed = 1, R = 0.9, tam = 0.16) {
  const g = new THREE.Group(), r = prng(seed), it = [];
  for (let i = 0; i < n; i++) {
    const s = brillo(color); g.add(s);
    const a = (i / n) * PI * 2 + r() * 0.5, el = (r() - 0.3) * 0.9;
    it.push({ s, d: V(Math.cos(a) * Math.cos(el), Math.sin(el) + 0.25, Math.sin(a) * Math.cos(el) * 0.5).normalize().multiplyScalar(R * (0.6 + r() * 0.5)), tm: tam * (0.6 + r() * 0.7), ph: r() * 6 });
  }
  g.update = (k) => {
    for (const q of it) {
      const e = E.out(clamp(k));
      q.s.visible = k > 0 && k < 1;
      q.s.position.copy(q.d).multiplyScalar(e);
      q.s.scale.setScalar(Math.max(0.0001, q.tm * Math.sin(PI * clamp(k)) * (0.8 + 0.2 * Math.sin(k * 30 + q.ph))));
      q.s.material.rotation = k * 3 + q.ph;
    }
  };
  g.update(0);
  return g;
}

// ---------------------------------------------------------------- playa (motivado)
function tablasPaseoTex() {
  const r = prng(83);
  return canvasTex(512, 512, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ["#d9b98c", "#cfae80", "#e0c49a", "#d4b385"][i % 4]; c.fillRect(0, i * 64, w, 64);
      c.fillStyle = "rgba(90,60,30,.35)"; c.fillRect(0, i * 64 + 60, w, 4);
      for (let k = 0; k < 6; k++) { c.strokeStyle = "rgba(120,85,50,.18)"; c.lineWidth = 2; c.beginPath(); const y = i * 64 + 8 + r() * 48; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2); c.stroke(); }
      const x = r() * w; c.fillStyle = "rgba(90,60,30,.4)"; c.fillRect(x, i * 64, 3, 60);
    }
  }, { repeat: [5, 4] });
}
function marTex() {
  const r = prng(89);
  return canvasTex(512, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3fb9c9"); gr.addColorStop(1, "#57d2cf");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 50; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 6, x + l, y); c.stroke(); }
  }, { repeat: [6, 3] });
}
// Torre de salvavidas de colores (copiada de esc-calle.js).
function torreSalvavidas(o = {}) {
  const g = new THREE.Group();
  const c1 = mat(o.c1 ?? "#f4a6c0", { r: 0.75 }), c2 = mat(o.c2 ?? "#ffd86b", { r: 0.75 }), c3 = mat(o.c3 ?? "#5fc4c0", { r: 0.75 }), blanco = mat("#fbf6ee", { r: 0.8 });
  for (const x of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) g.add(at(mesh(G.box(0.12, 1.5, 0.12, 0.03), blanco), x, 0.75, z));
  g.add(at(mesh(G.box(1.6, 0.1, 1.4, 0.03), blanco), 0, 1.55, 0.1));
  g.add(at(mesh(G.box(1.3, 1.1, 1.1, 0.06), c1), 0, 2.15, 0));
  g.add(at(mesh(G.box(1.32, 0.22, 1.12, 0.04), c2), 0, 1.75, 0));
  g.add(at(mesh(G.box(0.7, 0.5, 0.04, 0.03), mat("#2f5f66", { r: 0.4 })), 0, 2.25, 0.56));
  const techo = at(mesh(new THREE.ConeGeometry(1.15, 0.5, 4), c3), 0, 2.95, 0); techo.rotation.y = PI / 4; g.add(techo);
  const rampa = at(mesh(G.box(0.6, 0.06, 2.0, 0.02), blanco), 0, 0.8, 1.55); rampa.rotation.x = 0.78; g.add(rampa);
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.05, 0.4, 1.4, 0.01), blanco), s * 0.78, 1.8, 0.1));
  return sombrasG(g);
}
function sombrilla(c1, c2, r = 0.9) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.025, 0.025, 1.7, 8), mat("#f7f3ec", { r: 0.7 })), 0, 0.85, 0));
  for (let i = 0; i < 8; i++) g.add(at(mesh(new THREE.ConeGeometry(r, 0.38, 2, 1, true, (i / 8) * PI * 2, PI / 4), mat(i % 2 ? c1 : c2, { r: 0.75, side: THREE.DoubleSide })), 0, 1.75, 0));
  return sombrasG(g);
}
function nube(seed = 1, s = 1) {
  const r = prng(seed), g = new THREE.Group(), m = mat("#ffffff", { r: 0.9, env: 0.5 });
  for (let i = 0; i < 6; i++) { const b = at(mesh(G.sph(0.5 + r() * 0.35, 20), m, false), (i - 2.5) * 0.45 + (r() - 0.5) * 0.2, r() * 0.25, (r() - 0.5) * 0.4); b.scale.y = 0.75; g.add(b); }
  g.scale.setScalar(s);
  return g;
}

// ======================================================================
// 5. MOTIVADO (13.15–17.85)
// Voz: Tu 13.22, conductor 13.30, queda 13.88, ochenta 14.39, cinco 14.97,
// por 15.26, ciento 15.50, tarifa 15.99, está 16.64, motivado 16.93–17.73.
// ======================================================================
export async function motivado(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#4fa6e0", bottom: "#ffe7c6", fog: "#ffe2c0", fogNear: 24, fogFar: 70, fov: 36,
    keyColor: "#ffe0b5", key: 2.7, keyPos: [-5, 9, 7], rimColor: "#bfe6ff", rim: 1.0, rimPos: [6, 5, -6],
    hemiTop: "#fff4e4", hemiBottom: "#b08f62", hemi: 0.8, shadowSize: 7,
  });
  sol.target.position.set(0, 0, 0.5);
  scene.add(camera);
  // Paseo de tablas frente a la playa: baranda celeste, arena, sombrillas,
  // torre de salvavidas, palmeras y el mar turquesa.
  const paseo = mesh(new THREE.PlaneGeometry(30, 9), new THREE.MeshStandardMaterial({ map: tablasPaseoTex(), roughness: 0.85 }), false);
  paseo.rotation.x = -PI / 2; paseo.position.set(0, 0, 2.6); scene.add(paseo);
  const arena = mesh(new THREE.PlaneGeometry(60, 14), mat("#f2deb2", { r: 0.95 }), false);
  arena.rotation.x = -PI / 2; arena.position.set(0, -0.35, -8.6); scene.add(arena);
  const marT = marTex();
  const mar = mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ map: marT, roughness: 0.35, metalness: 0.05 }), false);
  mar.rotation.x = -PI / 2; mar.position.set(0, -0.33, -35); scene.add(mar);
  // Espuma de la orilla.
  const espuma = mesh(new THREE.PlaneGeometry(60, 0.5), mat("#ffffff", { r: 0.6, opacity: 0.85 }), false); espuma.rotation.x = -PI / 2; espuma.position.set(0, -0.32, -15.2); scene.add(espuma);
  // Muro bajo y baranda al borde del paseo.
  const blanco = mat("#f7f1e6", { r: 0.8 }), celeste = mat("#5cc6d0", { r: 0.5, m: 0.2 });
  scene.add(at(mesh(G.box(30, 0.5, 0.3, 0.05), blanco), 0, -0.1, -1.85));
  for (let x = -14; x <= 14; x += 1.1) scene.add(at(mesh(G.cyl(0.035, 0.035, 0.9, 8), celeste), x, 0.6, -1.85));
  scene.add(at(mesh(G.cap(0.05, 30, 8), celeste), 0, 1.05, -1.85)).children.at(-1).rotation.z = PI / 2;
  scene.add(at(mesh(G.cap(0.03, 30, 8), celeste), 0, 0.6, -1.85)).children.at(-1).rotation.z = PI / 2;
  const torre = torreSalvavidas({}); torre.position.set(-3.2, -0.35, -7.2); torre.rotation.y = 0.3; scene.add(torre);
  [["#ff7a8a", "#ffffff", -0.6, -5.0], ["#3fb9c9", "#fff3c4", 2.6, -6.5], ["#ffd23f", "#ff7a3d", 5.4, -4.8], ["#7bd389", "#ffffff", -6.0, -5.5]].forEach(([a, b, x, z]) => { const s = sombrilla(a, b, 0.85); s.position.set(x, -0.35, z); s.rotation.z = 0.08; scene.add(s); });
  [[-2.6, -1.3, 3.6, 3], [3.8, -1.25, 4.0, 8], [-6.4, -1.3, 3.4, 12], [7.6, -1.3, 3.8, 19]].forEach(([x, z, h, sd]) => { const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir: x > 0 ? 2.5 : 0.5 }); p.position.set(x, 0, z); scene.add(p); });
  const nubes = [];
  [[-5, 8.5, -26, 2, 2.2], [4, 9.6, -30, 5, 2.6], [11, 7.6, -28, 9, 1.8]].forEach(([x, y, z, sd, s]) => { const n = nube(sd, s); n.position.set(x, y, z); scene.add(n); nubes.push([n, x]); });
  // Banca y bote de basura del paseo (llenan el frente).
  const banca = new THREE.Group(); banca.position.set(-2.4, 0, 0.6); banca.rotation.y = 0.25; scene.add(banca);
  banca.add(at(mesh(G.box(1.4, 0.08, 0.45, 0.03), mat("#4fb3bf", { r: 0.6 })), 0, 0.45, 0));
  banca.add(at(mesh(G.box(1.4, 0.32, 0.06, 0.03), mat("#4fb3bf", { r: 0.6 })), 0, 0.72, -0.2));
  for (const x of [-0.6, 0.6]) banca.add(at(mesh(G.box(0.07, 0.45, 0.42, 0.02), mat(DRC.carbon, { r: 0.5 })), x, 0.22, 0));
  sombrasG(banca);

  // Moto detenida (frente hacia +x) con la caja de reparto; pata de apoyo.
  const motoG = new THREE.Group(); motoG.position.set(0.55, 0, -0.25); motoG.rotation.y = PI / 2; scene.add(motoG);
  const mt = moto(); motoG.add(mt);
  const pata = mesh(G.cyl(0.02, 0.02, 0.42, 8), mat("#7d828c", { r: 0.4, m: 0.6 })); pata.position.set(0.3, 0.2, -0.15); pata.rotation.z = 0.5; mt.add(pata);
  // Conductor con casco abierto (sin mentonera: se le ve toda la cara y la
  // sonrisa), visor arriba; el visor baja al subir a la moto. Primero
  // montado, para guardar la pose de la moto.
  const c = conductor({ casco: true, visorAbierto: 1 });
  const cas = c.userData.casco;
  // Hijos de casco(): 2 mentonera, 3 burlete de la ventana, 4 borde de abajo, 6–8 rejilla.
  for (const i of [2, 3, 4, 6, 7, 8]) cas.children[i].visible = false;
  // Borde de goma nuevo solo por atrás y los lados (de una patilla a la otra).
  {
    const pts = [], R = CASCO.R;
    for (let i = 0; i <= 48; i++) { const f = PI / 2 + 1.0 + ((2 * PI - 2.0) * i) / 48, th = lerp(2.2, 2.42, Math.pow((Math.cos(f - PI / 2) + 1) / 2, 2.2)); pts.push(V(-Math.cos(f) * Math.sin(th) * R, Math.cos(th) * R, Math.sin(f) * Math.sin(th) * R)); }
    cas.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, CASCO.T + 0.006, 8, false), mat("#101013", { r: 0.85 })));
  }
  const pMoto = montar(mt, c);
  const dMoto = capDedos(c);
  const posMoto = c.position.clone();
  // De pie junto a la moto, del lado de la cámara (coordenadas de la moto).
  const posPie = V(-1.0, 0, -0.95), rotPie = -PI / 2 + 0.22;
  c.position.copy(posPie); c.rotation.set(0, rotPie, 0);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18 };
  // Mira el teléfono: lo tiene en la mano derecha (s = 1), frente al pecho, la pantalla hacia los ojos.
  const pLee = { ...P0, nod: 0.2, bend: 0.05, shLz: 0.18, elL: -0.25 };
  c.pose(pLee); c.updateMatrixWorld(true);
  const ojos = c.userData.head.localToWorld(V(0, 0.05, 0.42));
  const centroTel = c.userData.body.localToWorld(V(0.16, 1.2, 0.5));
  const nS = ojos.clone().sub(centroTel).normalize();
  const up = V(0, 1, 0).addScaledVector(nS, -nS.y).normalize();
  const tW = 0.56 * 0.3, tH = 0.56 * 1.95 * 0.3, tT = 0.07 * 0.3;
  const objP = centroTel.clone().addScaledVector(up, -0.05).addScaledVector(nS, -(0.083 + tT / 2 + 0.004));
  alcanzar(c, 1, objP, nS, pLee, { wN: 1.2, dedosDir: up, wD: 0.9 });
  c.pose(pLee); c.userData.dedos[1](0.25); pulgar(c, 1, "normal");
  const dLee = capDedos(c);
  const tel = telefono({ ancho: 0.56 });
  tel.userData.dibujar([{ texto: "¡Pago recibido!", mio: false }, { texto: "85 % es tuyo", mio: false }], { nombre: "Delivery Rush", estado: "en línea", inicial: "DR" });
  const telG = new THREE.Group(); tel.scale.setScalar(0.3); tel.position.y = -tH / 2; telG.add(tel); scene.add(telG);
  telG.position.copy(centroTel);
  telG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, nS).normalize(), up, nS));
  const seguirTel = pegarAMano(c, 1, telG);
  // Guarda el teléfono en el bolsillo (mano junto a la cadera).
  const pBolsa = { ...P0, shRx: 0.12, shRz: 0.3, elR: -0.35, nod: 0.02 };
  // Puño arriba: brazo izquierdo estirado en diagonal, mano cerrada; la derecha en la cintura
  // (los dos brazos en V, ¡vamos!).
  const pPuno = { ...P0, shLx: -0.2, shLz: 2.55, elL: -0.45, shRx: -0.2, shRz: 2.55, elR: -0.45, bend: -0.08, nod: -0.12 };
  c.pose(pPuno); c.userData.dedos[-1](1); c.userData.dedos[1](1);
  const dPuno = capDedos(c);
  c.pose(P0); for (const s of [-1, 1]) c.userData.dedos[s](0.4);
  const dLibre = capDedos(c);
  // Agacharse antes de saltar.
  const pAgacha = { ...P0, bend: 0.35, hipL: -0.6, hipR: -0.6, knL: 1.1, knR: 1.1, y: -0.2, shLx: 0.5, shRx: 0.5, elL: -0.6, elR: -0.6 };

  // «85 %» grande que sale del teléfono, sobre una placa carbón con borde naranja.
  const cartel = new THREE.Group(); scene.add(cartel);
  const placa = new THREE.Group(); cartel.add(placa);
  placa.add(mesh(G.box(1.86, 0.98, 0.12, 0.2), mat(DRC.naranja, { r: 0.55 })));
  placa.add(at(mesh(G.box(1.74, 0.86, 0.14, 0.15), mat(DRC.carbon, { r: 0.6 })), 0, 0, 0.01));
  const n85 = text3d(ctx.font, "85", { size: 0.6, depth: 0.12, bevel: 0.02, bevelSize: 0.014, mat: mat("#ffffff", { r: 0.45 }), side: mat("#d9d9de", { r: 0.6 }) });
  const nPct = text3d(ctx.font, "%", { size: 0.48, depth: 0.12, bevel: 0.02, bevelSize: 0.014, mat: mat(DRC.naranja, { r: 0.5 }), side: mat(DRC.naranja2, { r: 0.6 }) });
  const g85 = new THREE.Group(); g85.position.set(-0.3, 0, 0.12); g85.add(n85); cartel.add(g85);
  const gPct = new THREE.Group(); gPct.position.set(0.52, -0.02, 0.12); gPct.add(nPct); cartel.add(gPct);
  // Su lugar final, fijo en la pantalla (arriba a la derecha de la acción, a 6 m de la cámara).
  const CARTEL_CAM = V(0.36, 0.47, -6), CARTEL_ESC = 0.5;
  const CARTEL = V();
  mt.updateMatrixWorld(true);
  const chispas = estallido(14, "#ffcf6a", 5, 1.3, 0.22); scene.add(chispas);
  const chispasPuno = estallido(12, "#ffe08a", 9, 0.9, 0.2); scene.add(chispasPuno);
  // Ojos que se iluminan.
  const brillos = [brillo("#ffd27a"), brillo("#ffd27a")]; brillos.forEach((b) => scene.add(b));
  const humo = dustPuff(6, "#d8d4cc", 21); scene.add(humo);
  const polvoArr = dustPuff(7, "#e2c99c", 23); scene.add(polvoArr);
  const tmp = V(), tmp2 = V();
  const T = { mira: 13.25, sale85: 14.39, pct: 15.26, ojos: 14.95, bolsa: 16.3, fuera85: 16.62, puno: 16.93, agacha: 17.12, salta: 17.25, monta: 17.5, arranca: 17.58 };
  if (globalThis.__dbgB) globalThis.__dbgB.motivado = { THREE, scene, camera, c, mt, motoG, telG, cartel };

  return {
    scene, camera, bloom: 0.45, vig: 0.26,
    update(t) {
      // Cámara: se acerca a su cara con el 85 % y abre para el salto y el arranque.
      const kc = seg(t, 13.15, 15.4, E.inOutSine), ka = seg(t, 16.1, 17.4, E.inOut), kr = seg(t, 17.45, 17.85, E.inOut);
      const [sx, sy] = shake(t, T.puno, 0.05, 0.3);
      camera.position.set(lerp(lerp(0.3, 0.45, kc), 0.2, ka) + 0.9 * kr + sx, lerp(lerp(1.85, 1.98, kc), 1.9, ka) + sy, lerp(lerp(11.2, 9.6, kc), 10.8, ka));
      camera.lookAt(lerp(lerp(0.15, 0.25, kc), 0.15, ka) + 1.0 * kr, lerp(lerp(1.4, 1.58, kc), 1.45, ka), lerp(0.3, 0.4, kc));
      camera.updateMatrixWorld(true);
      nubes.forEach(([n, x]) => { n.position.x = x + t * 0.08; });
      marT.offset.set(t * 0.012, -t * 0.02);

      // ---------- poses del conductor
      let p, dA = dLee, dB = dLee, kd = 0;
      const kB = seg(t, T.bolsa, T.bolsa + 0.28, E.inOut);
      const kP0 = seg(t, T.puno - 0.18, T.puno, E.out), kP1 = seg(t, T.agacha - 0.02, T.agacha + 0.12, E.inOut);
      const kS = seg(t, T.salta, T.monta, E.inOut);
      if (t < T.bolsa) { p = { ...pLee }; }
      else if (t < T.puno - 0.18) { p = mezcla(pLee, pBolsa, kB); dA = dLee; dB = dLibre; kd = kB; }
      else if (t < T.agacha - 0.02) {
        p = mezcla(pBolsa, pPuno, kP0); dA = dLibre; dB = dPuno; kd = kP0;
        // Bombea los puños dos veces.
        const bo = 0.22 * Math.sin(Math.max(0, t - T.puno) * 2 * PI / 0.1) * (1 - seg(t, T.puno + 0.05, T.agacha));
        p.shLz += bo; p.shRz += bo;
      }
      else if (t < T.salta) { p = mezcla(pPuno, pAgacha, kP1); dA = dPuno; dB = dLibre; kd = kP1; }
      else { p = mezcla(pAgacha, pMoto, kS); dA = dLibre; dB = dMoto; kd = kS; }
      // Puño: rebote del cuerpo y saltito de alegría.
      const hop = Math.sin(PI * seg(t, T.puno - 0.05, T.puno + 0.3, E.lin)) * 0.12;
      // Antes del 85 % lee tranquilo; con el 85 % se le iluminan los ojos y sonríe grande.
      const kO = seg(t, T.ojos, T.ojos + 0.3, E.out);
      const feliz = Math.max(kO, seg(t, T.sale85, T.sale85 + 0.3) * 0.5);
      const vivo = { blink: t > T.ojos - 0.05 && t < 16.2 ? 0 : blinkAt(t, 6), smile: lerp(0.9, 1.7, feliz), smileW: lerp(1, 1.3, feliz), brow: lerp(0, 0.05, feliz) };
      // Al leer, mira el teléfono; con el 85 % levanta la cara (sorpresa).
      const nodSor = -0.25 * seg(t, T.sale85 + 0.05, T.sale85 + 0.3, E.outBack) * (1 - seg(t, 15.9, 16.3));
      c.pose({ ...p, ...vivo, nod: (p.nod ?? 0) + nodSor, y: (p.y ?? 0) + hop, look: 0.15 * seg(t, T.sale85, T.sale85 + 0.3) * (1 - seg(t, 15.9, 16.3)) });
      cejas(c, 0.12 - 0.17 * kO);
      ponDedos(c, dA, dB, kd);
      respirar(c, t, 0.5, 2.4, 1.3);
      // Lugar: de pie, y en el salto un arco hasta el asiento.
      c.position.lerpVectors(posPie, posMoto, kS); c.position.y += 0.4 * Math.sin(PI * kS);
      c.rotation.y = lerp(rotPie, 0, kS);
      // Visor: baja al subir a la moto.
      cas.userData.abrir(1 - seg(t, T.monta + 0.02, T.monta + 0.14, E.inOut));
      // Teléfono: en la mano hasta guardarlo en el bolsillo.
      seguirTel();
      telG.scale.multiplyScalar(Math.max(0.0001, 1 - E.in(seg(t, T.bolsa + 0.12, T.bolsa + 0.3))));
      telG.visible = t < T.bolsa + 0.3;
      // «85» sale del teléfono y crece; «%» en «por ciento».
      telG.getWorldPosition(tmp);
      CARTEL.copy(CARTEL_CAM); camera.localToWorld(CARTEL);
      const k85 = seg(t, T.sale85, T.sale85 + 0.4, E.out);
      cartel.position.lerpVectors(tmp, CARTEL, k85); cartel.position.y += 0.35 * Math.sin(PI * k85) + 0.03 * Math.sin(t * 2.4) * k85;
      cartel.quaternion.copy(camera.quaternion);
      cartel.visible = t >= T.sale85 && t < T.fuera85 + 0.25;
      const s85 = crece(t, T.sale85, 0.45) * sale(t, T.fuera85, 0.25);
      cartel.scale.setScalar(CARTEL_ESC * s85 * (1 - 0.1 * Math.sin(PI * seg(t, T.pct, T.pct + 0.2))));
      gPct.scale.setScalar(crece(t, T.pct, 0.35));
      g85.scale.setScalar(1 + 0.08 * Math.sin(PI * seg(t, 14.97, 15.2)));
      // El «85» va centrado en la placa (sin hueco) y se corre a la izquierda cuando entra el «%».
      g85.position.x = lerp(0, -0.3, seg(t, T.pct - 0.04, T.pct + 0.22, E.outBack));
      chispas.position.copy(CARTEL); chispas.scale.setScalar(0.6); chispas.update(seg(t, T.pct - 0.05, T.pct + 0.75, E.lin));
      // Brillo en los ojos.
      c.userData.eyes.forEach((e, i) => {
        e.eye.getWorldPosition(tmp2); tmp2.addScaledVector(V().subVectors(camera.position, tmp2).normalize(), 0.06);
        const b = brillos[i]; b.position.copy(tmp2);
        const kb = seg(t, T.ojos, T.ojos + 0.25, E.outBack) * (1 - seg(t, 16.15, 16.4));
        b.visible = kb > 0.001;
        b.scale.setScalar(Math.max(0.0001, kb * (0.3 + 0.05 * Math.sin(t * 14 + i))));
        b.material.rotation = t * 1.5 + i;
      });
      c.userData.arms[-1].hand.getWorldPosition(tmp);
      chispasPuno.position.copy(tmp); chispasPuno.update(seg(t, T.puno, T.puno + 0.6, E.lin));
      // Moto: baja al recibir al conductor y arranca hacia la derecha.
      const dv = t > T.arranca ? 0.5 * 10 * (t - T.arranca) ** 2 : 0;
      motoG.position.set(0.55 + dv, -0.05 * Math.sin(PI * seg(t, T.monta - 0.02, T.monta + 0.18, E.lin)), -0.25);
      mt.userData.rodar(dv);
      mt.rotation.x = -0.06 * seg(t, T.arranca, T.arranca + 0.15) * (1 - seg(t, 17.75, 17.85));
      pata.rotation.z = lerp(0.5, 1.4, seg(t, T.monta, T.monta + 0.12));
      humo.position.set(0.55 - 1.0, 0.45, -0.45); humo.update(seg(t, T.arranca - 0.08, T.arranca + 0.5, E.lin), 1.0);
      polvoArr.position.set(0.55 + dv * 0.5 - 0.6, 0.05, -0.1); polvoArr.update(seg(t, T.arranca, T.arranca + 0.45, E.lin), 1.2);
    },
  };
}

// ---------------------------------------------------------------- foto
// Ventanita de café y bodega de Miami (frente +z, base en y = 0): pared
// amarilla, ventana con mostrador, estantes con productos adentro, toldo a
// rayas y letrero «BODEGA».
function ventanita() {
  const g = new THREE.Group();
  const pared = mat("#f6d77a", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 });
  // Pared con el hueco de la ventana (cuatro piezas).
  const W = 3.6, H = 3.3, VW = 1.7, VY0 = 1.0, VY1 = 2.32;
  g.add(at(mesh(G.box(W, VY0, 0.3, 0.04), pared), 0, VY0 / 2, 0));
  g.add(at(mesh(G.box(W, H - VY1, 0.3, 0.04), pared), 0, (H + VY1) / 2, 0));
  for (const s of [-1, 1]) g.add(at(mesh(G.box((W - VW) / 2, VY1 - VY0, 0.3, 0.04), pared), s * (W + VW) / 4, (VY0 + VY1) / 2, 0));
  g.add(at(mesh(G.box(W + 0.1, 0.2, 0.36, 0.05), mat("#3fae9f", { r: 0.75 })), 0, 0.1, 0));
  // Mostrador de la ventana.
  g.add(at(mesh(G.box(VW + 0.3, 0.08, 0.6, 0.03), mat("#c98a52", { r: 0.6 })), 0, VY0 + 0.04, 0.15));
  // Adentro: fondo, estantes y productos de colores.
  g.add(at(mesh(G.box(W - 0.1, H - 0.1, 0.1, 0.02), mat("#e9dcc6", { r: 0.9 })), 0, H / 2, -1.2));
  const r = prng(97), cols = ["#e2554f", "#3fae9f", "#ffd23f", "#5b7fd6", "#ff8a5c", "#7bc96f", "#f3f1ea"];
  for (const y of [1.3, 1.75, 2.2]) {
    g.add(at(mesh(G.box(2.4, 0.04, 0.3, 0.01), mat("#a87a4a", { r: 0.7 })), 0, y, -1.05));
    for (let x = -1.1; x < 1.1; x += 0.15 + r() * 0.06) {
      const h = 0.14 + r() * 0.14, lata = r() < 0.5;
      const o = lata ? mesh(G.cyl(0.05, 0.05, h, 12), mat(cols[Math.floor(r() * cols.length)], { r: 0.5 })) : mesh(G.box(0.1, h, 0.08, 0.01), mat(cols[Math.floor(r() * cols.length)], { r: 0.6 }));
      o.position.set(x, y + 0.02 + h / 2, -1.05); g.add(o);
    }
  }
  // Piso de adentro y paredes laterales (que no se vea el vacío).
  g.add(at(mesh(G.box(W - 0.2, 0.05, 1.3, 0.01), mat("#cbb79a", { r: 0.9 })), 0, 0.02, -0.6));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.08, H, 1.3, 0.01), mat("#e9dcc6", { r: 0.9 })), s * (W / 2 - 0.1), H / 2, -0.6));
  g.add(at(mesh(G.box(W - 0.2, 0.08, 1.3, 0.01), mat("#d9c9ad", { r: 0.9 })), 0, H - 0.05, -0.6));
  // Toldo a rayas sobre la ventana.
  const rayas = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#e2554f"; c.fillRect((i * w) / 10, 0, w / 10 + 1, h); } });
  const toldo = at(mesh(G.box(VW + 0.5, 0.06, 0.75, 0.02), new THREE.MeshStandardMaterial({ map: rayas, roughness: 0.7 })), 0, VY1 + 0.25, 0.45); toldo.rotation.x = 0.38; g.add(toldo);
  // Letrero «BODEGA».
  const tx = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = "#2b2c32"; roundRect(c, 0, 0, w, h, 60); c.fill(); c.fillStyle = "#ffe9a8"; c.font = "700 170px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BODEGA", w / 2, h / 2 + 8); });
  g.add(at(mesh(G.box(1.9, 0.48, 0.06, 0.04), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0.15 })), 0, H - 0.25, 0.18));
  // Maceta junto a la puerta.
  g.add(at(mesh(G.cyl(0.25, 0.2, 0.45, 20), mat("#e9876a", { r: 0.8 })), W / 2 - 0.35, 0.22, 0.45));
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph(0.2, 14), mat(i % 2 ? "#4e9a46" : "#66b552", { r: 0.8 })), W / 2 - 0.35 + (i - 1.5) * 0.1, 0.6 + (i % 2) * 0.12, 0.45));
  g.userData = { VY0, mostrador: V(0, VY0 + 0.08, 0.2) };
  return sombrasG(g);
}
// Frente de casa bonita (puerta, tapete, matas): base en y = 0, frente +z.
function frenteCasa() {
  const g = new THREE.Group();
  const pared = mat("#a9e3cf", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 });
  const W = 3.6, H = 3.0;
  g.add(at(mesh(G.box(W, H, 0.3, 0.04), pared), 0, H / 2, -0.15));
  g.add(at(mesh(G.box(W + 0.1, 0.2, 0.36, 0.05), mat("#f08fae", { r: 0.75 })), 0, 0.1, -0.15));
  // Escalón, marco, puerta con ventanita y manija.
  g.add(at(mesh(G.box(1.5, 0.12, 0.55, 0.03), mat("#e8e0d2", { r: 0.85 })), 0, 0.06, 0.25));
  g.add(at(mesh(G.box(1.24, 2.2, 0.08, 0.03), blanco), 0, 0.12 + 1.1, 0.02));
  g.add(at(mesh(G.box(1.04, 2.08, 0.06, 0.02), mat("#f08f6a", { r: 0.6 })), 0, 0.12 + 1.04, 0.05));
  g.add(at(mesh(G.box(0.5, 0.5, 0.02, 0.02), mat("#7fb6c8", { r: 0.3 })), 0, 0.12 + 1.55, 0.085));
  g.add(at(mesh(G.sph(0.05, 12), mat("#e3b341", { r: 0.35, m: 0.8 })), 0.38, 0.12 + 1.0, 0.1));
  // Tapete y lámpara.
  const tap = canvasTex(256, 160, (c, w, h) => { c.fillStyle = "#b88a5a"; roundRect(c, 0, 0, w, h, 20); c.fill(); c.strokeStyle = "#8a6238"; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = "#6e4b28"; c.font = "700 64px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOLA", w / 2, h / 2 + 4); });
  const tp = mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshStandardMaterial({ map: tap, roughness: 0.95 }), false); tp.rotation.x = -PI / 2; tp.position.set(0, 0.125, 0.3); g.add(tp);
  g.add(at(mesh(G.box(0.16, 0.26, 0.16, 0.04), mat("#2b2c32", { r: 0.5 })), 0.85, 1.95, 0.08));
  g.add(at(mesh(G.box(0.1, 0.16, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffcf6a", emissiveIntensity: 0.6 })), 0.85, 1.95, 0.13));
  // Ventana con contraventanas y matas en macetas.
  for (const s of [-1, 1]) {
    const x = s * 1.25;
    if (s > 0) continue;
    g.add(at(mesh(G.box(0.8, 0.9, 0.06, 0.03), blanco), x, 1.75, 0.02));
    g.add(at(mesh(G.box(0.66, 0.76, 0.04, 0.02), mat("#7fb6c8", { r: 0.3 })), x, 1.75, 0.04));
    for (const k of [-1, 1]) g.add(at(mesh(G.box(0.22, 0.9, 0.05, 0.02), mat("#3fae9f", { r: 0.6 })), x + k * 0.53, 1.75, 0.03));
  }
  for (const [x, sc] of [[-0.95, 1], [1.05, 0.85]]) {
    g.add(at(mesh(G.cyl(0.22 * sc, 0.17 * sc, 0.4 * sc, 18), mat("#f3f1ea", { r: 0.8 })), x, 0.2 * sc, 0.45));
    for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph(0.18 * sc, 14), mat(i % 2 ? "#4e9a46" : "#66b552", { r: 0.8 })), x + (i - 1.5) * 0.09 * sc, (0.5 + (i % 2) * 0.12) * sc, 0.45));
  }
  g.userData = { puerta: V(0, 0.12, 0.38) };
  return sombrasG(g);
}
// Polaroid: marco blanco, foto cuadrada arriba y el pie escrito abajo. Origen en el centro.
function polaroid(fotoTex, pie) {
  const g = new THREE.Group();
  const PW = 0.25, PH = 0.3, F = 0.21;
  const marco = mesh(G.box(PW, PH, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: "#f7f5ef" }), false); g.add(marco);
  const fotoM = new THREE.MeshBasicMaterial({ map: fotoTex, color: "#000000" });
  const foto = new THREE.Mesh(new THREE.PlaneGeometry(F, F), fotoM); foto.position.set(0, PH / 2 - 0.02 - F / 2, 0.0045); g.add(foto);
  const tx = canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = "#3a3a40"; c.font = "700 60px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(pie, w / 2 - 32, h / 2 + 4);
    const x = w / 2 + c.measureText(pie).width / 2 + 10;
    c.strokeStyle = "#1f9d55"; c.lineWidth = 12; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(x, h / 2 + 2); c.lineTo(x + 16, h / 2 + 20); c.lineTo(x + 46, h / 2 - 20); c.stroke();
  });
  const pieM = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.92, PW * 0.92 / 4), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
  pieM.position.set(0, -PH / 2 + 0.036, 0.0045); g.add(pieM);
  // Sombra suave detrás (se separa del fondo).
  const so = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.08, PH * 1.06), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.28, depthWrite: false }));
  so.position.set(0.006, -0.008, -0.006); g.add(so);
  so.renderOrder = 0; marco.renderOrder = 1; foto.renderOrder = 2; pieM.renderOrder = 2;
  g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; o.material.transparent = true; } });
  g.userData = { fotoM, pieM };
  return g;
}
// Check verde grande (disco con la palomita blanca), cara hacia +z.
function checkVerde() {
  const g = new THREE.Group();
  const d = mesh(G.cyl(0.075, 0.075, 0.02, 40), new THREE.MeshBasicMaterial({ color: "#22b45e" }), false); d.rotation.x = PI / 2; g.add(d);
  const aro = mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: "#ffffff" }), false); aro.position.z = 0.011; g.add(aro);
  const w = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const a = mesh(G.cap(0.011, 0.04, 8), w, false); a.position.set(-0.022, -0.006, 0.012); a.rotation.z = 0.8; g.add(a);
  const b = mesh(G.cap(0.011, 0.075, 8), w, false); b.position.set(0.014, 0.008, 0.012); b.rotation.z = -0.62; g.add(b);
  d.renderOrder = 0; aro.renderOrder = 1; a.renderOrder = 2; b.renderOrder = 2;
  g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; o.material.transparent = true; } });
  return g;
}
// Conductor que toma la foto con el teléfono (mano s): lo sostiene de canto,
// con la pantalla hacia sus ojos y la cámara hacia «objetivo».
function fotografo(scene, pos, rotY, s, objetivo) {
  const c = conductor({ casco: false });
  c.position.copy(pos); c.rotation.y = rotY; scene.add(c);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18 };
  const n = s < 0 ? "L" : "R";
  const pFoto = { ...P0, nod: 0.12, bend: 0.06 };
  c.pose(pFoto); c.updateMatrixWorld(true);
  const ojos = c.userData.head.localToWorld(V(0, 0.05, 0.42));
  // El teléfono, 45 cm frente a los ojos en dirección al objetivo, un poco abajo.
  const dir = objetivo.clone().sub(ojos).normalize();
  const centro = ojos.clone().addScaledVector(dir, 0.48); centro.y -= 0.12;
  const nS = ojos.clone().sub(centro).normalize(); // pantalla hacia los ojos
  const up = V(0, 1, 0).addScaledVector(nS, -nS.y).normalize();
  const lado = new THREE.Vector3().crossVectors(up, nS).normalize(); // derecha de la pantalla (vista desde los ojos)
  const tW = 0.56 * 0.3, tH = 0.56 * 1.95 * 0.3;
  // La mano agarra el canto del lado de la mano (s), la palma hacia el teléfono.
  const ladoMano = c.userData.body.localToWorld(V(s, 0, 0)).sub(c.userData.body.localToWorld(V(0, 0, 0)));
  const sg = Math.sign(ladoMano.dot(lado)) || 1;
  const haciaC = lado.clone().multiplyScalar(-sg);
  const objM = centro.clone().addScaledVector(haciaC, -(tW / 2 + 0.06)).addScaledVector(up, -0.03);
  alcanzar(c, s, objM, haciaC, pFoto, { wN: 1.0, dedosDir: up.clone().addScaledVector(nS, 0.5).normalize(), wD: 0.6 });
  c.pose(pFoto); c.userData.dedos[s](0.55); c.userData.dedos[-s](0.4);
  const dFoto = capDedos(c);
  const tel = telefono({ ancho: 0.56 });
  const telG = new THREE.Group(); tel.scale.setScalar(0.3); tel.position.y = -tH / 2; telG.add(tel); scene.add(telG);
  telG.position.copy(centro);
  telG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(lado, up, nS));
  // Pantalla de cámara: visor con esquinas y botón (sin texto).
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 998;
  const cg = cv.getContext("2d");
  cg.fillStyle = "#1c2430"; cg.fillRect(0, 0, 512, 998);
  cg.fillStyle = "#c99560"; cg.fillRect(156, 420, 200, 150);
  cg.strokeStyle = "#ffffff"; cg.lineWidth = 10;
  for (const [x, y, dx, dy] of [[96, 330, 1, 1], [416, 330, -1, 1], [96, 660, 1, -1], [416, 660, -1, -1]]) { cg.beginPath(); cg.moveTo(x, y + dy * 60); cg.lineTo(x, y); cg.lineTo(x + dx * 60, y); cg.stroke(); }
  cg.fillStyle = "#ffffff"; cg.beginPath(); cg.arc(256, 880, 56, 0, PI * 2); cg.fill(); cg.strokeStyle = DRC.naranja; cg.lineWidth = 10; cg.beginPath(); cg.arc(256, 880, 72, 0, PI * 2); cg.stroke();
  const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
  tel.userData.pantalla.material.map = ct; tel.userData.pantalla.material.emissiveMap = ct; tel.userData.pantalla.material.needsUpdate = true;
  const seguir = pegarAMano(c, s, telG);
  c.pose(P0); for (const k of [-1, 1]) c.userData.dedos[k](0.4);
  const dLibre = capDedos(c);
  // Lente: en la espalda del teléfono, arriba.
  const lente = new THREE.Group(); lente.position.set(0, tH / 2 - 0.04, -0.016); telG.add(lente);
  lente.add(mesh(G.cyl(0.018, 0.018, 0.01, 16), mat("#0b0b0c", { r: 0.2 })).rotateX(PI / 2));
  return { c, telG, tel, seguir, pFoto, dFoto, P0, dLibre, lente, n };
}

// ======================================================================
// 6. FOTO (17.85–20.82)
// Voz: Foto 17.90, evidencia 18.33, recoger 19.24, entregar 20.01–20.73.
// ======================================================================
export async function foto(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6fb4e4", bottom: "#ffe6c4", fog: "#ffe2c0", fogNear: 20, fogFar: 60, fov: 36,
    keyColor: "#ffdcb0", key: 2.6, keyPos: [4, 9, 8], rimColor: "#c7e4ff", rim: 0.9, rimPos: [-6, 5, -6],
    hemiTop: "#fff2e0", hemiBottom: "#a58a66", hemi: 0.8, shadowSize: 12,
  });
  sol.target.position.set(0, 0, 0);
  scene.add(camera);
  // Acera de baldosas y calle de Miami: a la izquierda la ventanita de la bodega (recoger),
  // a la derecha la casa del cliente (entregar).
  const acera = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w) => {
    c.fillStyle = "#efe3cf"; c.fillRect(0, 0, w, w); c.strokeStyle = "#d9c7aa"; c.lineWidth = 4;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, w); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
  }, { repeat: [15, 5] }), roughness: 0.9 }), false);
  acera.rotation.x = -PI / 2; acera.position.set(0, 0, 3); scene.add(acera);
  const XT = -3.4, XC = 3.4;
  const vt = ventanita(); vt.position.set(XT, 0, 0); scene.add(vt);
  const casa = frenteCasa(); casa.position.set(XC, 0, 0); scene.add(casa);
  // Entre las dos: un seto con una palmera.
  scene.add(at(mesh(G.box(3.2, 1.1, 0.8, 0.3), mat("#5f9a45", { r: 0.85 })), 0, 0.55, -0.3));
  const pm = palmera({ alto: 3.6, semilla: 27, inclinacion: 0.25, dir: 2.2 }); pm.position.set(0.2, 0, -0.6); scene.add(pm);
  for (const x of [-7.2, 7.2]) scene.add(at(mesh(G.box(3.6, 3.4, 0.3, 0.05), mat(x < 0 ? "#f4b9c4" : "#a9d8f1", { r: 0.85 })), x, 1.7, -0.15));
  // Las cajas: en el mostrador de la ventanita y en la puerta de la casa.
  const cajaT = caja({ ancho: 0.46, alto: 0.32, fondo: 0.36 }); cajaT.position.copy(vt.userData.mostrador).add(vt.position); cajaT.position.x += 0.15; cajaT.rotation.y = -0.2; scene.add(cajaT);
  const cajaC = caja({ ancho: 0.5, alto: 0.34, fondo: 0.38 }); cajaC.position.copy(casa.userData.puerta).add(casa.position); cajaC.position.x -= 0.1; cajaC.rotation.y = 0.18; scene.add(cajaC);
  // El de la bodega, detrás del mostrador: saluda y posa para la foto.
  const dep = toy({ shirt: "#f3f1ea", apron: "#3fae9f", hair: "short", hairColor: "#2a1d15", mustache: true, skin: "#d9a27c", skin2: "#c48c66" });
  dep.position.set(XT - 0.1, -0.06, -0.5); dep.rotation.y = 0.2; scene.add(dep);
  // Saluda con la mano izquierda arriba (la palma hacia la calle, los dedos arriba).
  const pRep = { shLz: 0.1, shRz: 0.1, elL: -0.3, elR: -0.3 };
  const pOla = { ...pRep };
  dep.pose(pRep); dep.updateMatrixWorld(true);
  alcanzar(dep, -1, dep.userData.body.localToWorld(V(-0.6, 1.8, 0.2)), V(0, 0, 1), pOla, { wN: 0.8, dedosDir: V(0, 1, 0), wD: 0.8 });
  const poneDep = (t) => {
    const kA = seg(t, 17.95, 18.25, E.out);
    const p = mezcla(pRep, pOla, kA);
    p.shLz = (p.shLz ?? 0.1) + 0.28 * Math.sin((t - 17.95) * 11) * kA * (1 - seg(t, 19.0, 19.15));
    const parpa = t > T.flash1 - 0.01 && t < T.flash1 + 0.14 ? 0.9 : blinkAt(t, 8);
    dep.pose({ ...p, cock: 0.12 * seg(t, 18.95, 19.15), look: -0.15, blink: parpa, smile: 1.5, smileW: 1.2, brow: 0.03 });
    respirar(dep, t, 0.9, 2.8, 1.2);
    dep.userData.dedos[-1](0.05); dep.userData.dedos[1](0.4);
  };
  // Los dos fotógrafos (el mismo conductor en los dos lugares; la cámara corre entre ellos).
  const cT = V(); cajaT.getWorldPosition(cT); cT.y += 0.16;
  const cC = V(); cajaC.getWorldPosition(cC); cC.y += 0.17;
  const f1 = fotografo(scene, V(XT + 1.45, 0, 1.25), -PI / 2 + 0.55, 1, cT);
  const f2 = fotografo(scene, V(XC - 1.35, 0, 1.3), PI / 2 - 0.5, -1, cC);
  // Destello del flash: luz puntual, estrella en el lente y un velo blanco en la cámara.
  const luzFlash = new THREE.PointLight("#ffffff", 0, 6, 1.5); scene.add(luzFlash);
  const destello = brillo("#ffffff"); scene.add(destello);
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  velo.position.z = -1.0; velo.renderOrder = 40; camera.add(velo);
  const veloOsc = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: "#1a1b20", transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  veloOsc.position.z = -2.4; veloOsc.renderOrder = 20; camera.add(veloOsc);
  // Fotos de verdad: la escena vista desde el teléfono, en una textura (se pinta una vez).
  const rtT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 4 });
  const rtC = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 4 });
  const camT = new THREE.PerspectiveCamera(40, 1, 0.05, 60), camC = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  camT.position.set(cT.x + 0.75, cT.y + 0.55, cT.z + 1.25); camT.lookAt(cT.x - 0.05, cT.y - 0.02, cT.z - 0.2);
  camC.position.set(cC.x - 0.42, cC.y + 0.7, cC.z + 0.98); camC.lookAt(cC.x + 0.02, cC.y + 0.1, cC.z - 0.15);
  let fotosListas = false;
  const ocultar = [];
  const pintarFotos = () => {
    if (fotosListas) return;
    const r = ctx.renderer, prev = r.getRenderTarget();
    const vis = ocultar.map((o) => o.visible);
    ocultar.forEach((o) => (o.visible = false));
    poneDep(T.flash1);
    for (const [rt, cm] of [[rtT, camT], [rtC, camC]]) { r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, cm); }
    r.setRenderTarget(prev);
    ocultar.forEach((o, i) => (o.visible = vis[i]));
    fotosListas = true;
  };
  // Polaroids y check, en el espacio de la cámara (a 2 m).
  const pol1 = polaroid(rtT.texture, "Recogido"), pol2 = polaroid(rtC.texture, "Entregado");
  camera.add(pol1); camera.add(pol2);
  const chk = checkVerde(); camera.add(chk);
  [pol1, pol2, chk].forEach((o, i) => o.traverse((m) => { if (m.isMesh) m.renderOrder += 50 + i * 4; }));
  ocultar.push(f1.c, f1.telG, f2.c, f2.telG, destello, velo, veloOsc, pol1, pol2, chk);
  const chispas = estallido(12, "#ffffff", 31, 0.12, 0.05); camera.add(chispas);
  // corre0–corre1: la carrera de la bodega a la casa; relevo: f2 toma el lugar de f1;
  // sube2: saca el teléfono en la casa.
  const T = { flash1: 19.24, flash2: 20.01, pan: 19.44, check: 20.44, corre0: 19.4, corre1: 19.84, relevo: 19.62, sube2: 19.74 };
  f1.pos = f1.c.position.clone(); f1.rot = f1.c.rotation.y;
  f2.pos = f2.c.position.clone(); f2.rot = f2.c.rotation.y;
  // Punta de arriba de cada teléfono en la pose de la foto (de ahí sale la polaroid).
  for (const f of [f1, f2]) {
    f.c.pose(f.pFoto); f.c.updateMatrixWorld(true); f.seguir(); f.telG.updateMatrixWorld(true);
    f.punta = f.telG.localToWorld(V(0, 0.56 * 1.95 * 0.3 / 2 + 0.03, 0));
    f.c.pose(f.P0);
  }
  const polvoSale = dustPuff(5, "#e0d2bb", 37); scene.add(polvoSale);
  const polvoLlega = dustPuff(5, "#e0d2bb", 41); scene.add(polvoLlega);
  const tmp = V(), tmp2 = V(), q = new THREE.Quaternion();
  if (globalThis.__dbgB) globalThis.__dbgB.foto = { THREE, scene, camera, f1, f2, pol1, pol2, camT, camC, rtT, rtC, cajaT, cajaC };
  // Lugar de cada polaroid en la cámara: [x, y, escala, giro].
  const SLOT_ESPERA = [-0.222, 0.175, 0.55, 0.12];
  // Al final, una a cada lado del conductor (que queda al centro), sin taparlo.
  const SLOT1 = [-0.213, 0.13, 0.75, -0.05], SLOT2 = [0.213, 0.125, 0.75, 0.05];
  const CHK = [0.238, -0.068];
  const D = -2.0;
  // Mueve una polaroid desde el teléfono (mundo) a su lugar en la cámara.
  const ponerPol = (t, pol, fg, t0, slotA, tB, slotB, tDev) => {
    pol.visible = t >= t0;
    if (!pol.visible) return;
    // Sale del punto fijo donde estaba el teléfono al disparar (aunque el conductor
    // ya baje la mano para correr, la foto no lo sigue).
    tmp.copy(fg.punta); camera.worldToLocal(tmp);
    // Sale del canto de arriba del teléfono (0.12 s) y vuela a su lugar.
    const ks = seg(t, t0, t0 + 0.12, E.out), kv = seg(t, t0 + 0.08, t0 + 0.42, E.inOut);
    const sA = V(slotA[0], slotA[1], D);
    pol.position.copy(tmp).lerp(sA, kv); pol.position.y += 0.06 * ks * (1 - kv) + 0.05 * Math.sin(PI * kv);
    pol.scale.setScalar(lerp(0.5, slotA[2], kv) * Math.max(0.0001, ks));
    pol.rotation.set(0, 0, lerp(0.5, slotA[3], kv) + 0.4 * Math.sin(PI * kv));
    if (tB !== null) {
      const kb = seg(t, tB, tB + 0.32, E.inOut);
      pol.position.lerp(V(slotB[0], slotB[1], D), kb);
      pol.scale.setScalar(lerp(pol.scale.x, slotB[2], kb));
      pol.rotation.z = lerp(pol.rotation.z, slotB[3], kb);
    }
    // Revela la foto: de oscuro a la imagen.
    const kr = seg(t, t0 + 0.1, tDev, E.inOut);
    pol.userData.fotoM.color.setRGB(lerp(0.16, 1, kr), lerp(0.15, 1, kr), lerp(0.14, 1, kr));
  };

  return {
    scene, camera, bloom: 0.5, vig: 0.24,
    update(t) {
      pintarFotos();
      poneDep(t);
      // Cámara: frente a la ventanita; en 19.44 sigue al conductor que corre a la casa (barrido rápido).
      // En la casa lo deja al centro del cuadro: las fotos van a sus lados.
      const kp = seg(t, T.pan, T.pan + 0.42, E.inOut);
      const kz1 = seg(t, 17.85, 19.3, E.inOutSine), kz2 = seg(t, 19.7, 20.82, E.inOutSine);
      const [sx, sy] = shake(t, T.flash1, 0.03, 0.2), [sx2, sy2] = shake(t, T.flash2, 0.03, 0.2);
      const x0 = XT + 0.78, x1 = XC - 1.15;
      camera.position.set(lerp(x0 + 0.75 - 0.3 * kz1, x1 - 0.45, kp) + sx + sx2, lerp(2.05, 1.9, kz1) + sy + sy2 - 0.05 * kz2, lerp(lerp(13.6, 11.4, kz1), 12.2, kp) - 0.7 * kz2);
      camera.lookAt(lerp(x0, x1, kp), 1.4, 0.6);
      camera.rotation.z += 0.06 * Math.sin(PI * kp);
      camera.updateMatrixWorld(true);
      // El conductor: foto en la bodega, guarda el teléfono, corre a la casa (la
      // cámara lo sigue en el barrido) y ahí saca el teléfono otra vez: ¡flash!
      // f1 y f2 son el mismo muñeco: f1 corre hasta la mitad del barrido y f2 sigue
      // desde el mismo punto, con la misma pose y la misma fase de la zancada.
      const kc = seg(t, T.corre0, T.corre1, E.inOut);
      const enCarrera = t >= T.corre0 - 0.06 && t < T.corre1 + 0.1;
      const posC = V().lerpVectors(f1.pos, f2.pos, kc);
      // Zancada: arranca, corre a tope a mitad del camino y frena al llegar.
      const amp = 1.25 * seg(t, T.corre0 - 0.06, T.corre0 + 0.08) * (1 - seg(t, T.corre1 - 0.12, T.corre1 + 0.08));
      const wr = walk(Math.max(0, t - (T.corre0 - 0.06)) * 3.4, amp);
      const pRun = { bend: 0.22 * amp, hipL: wr.hipL, hipR: wr.hipR, knL: wr.knL, knR: wr.knR, shLx: wr.shLx * 1.5, shRx: wr.shRx * 1.5, shLz: 0.14, shRz: 0.14, elL: -0.35 - 0.8 * amp, elR: -0.35 - 0.8 * amp, y: wr.y * 1.4 };
      f1.c.visible = f1.telG.visible = t < T.relevo;
      f2.c.visible = f2.telG.visible = t >= T.relevo;
      for (const [f, tf, kuA, kuB, ida] of [[f1, T.flash1, 17.65, 18.1, true], [f2, T.flash2, T.sube2, T.sube2 + 0.24, false]]) {
        if (!f.c.visible) continue;
        let ku = seg(t, kuA, kuB, E.out);
        if (ida) ku *= 1 - seg(t, T.corre0 - 0.14, T.corre0 + 0.06, E.inOut); // baja el teléfono para correr
        const apunta = 0.02 * Math.sin((t - kuA) * 7) * (1 - seg(t, tf - 0.15, tf));
        const tras = Math.sin(PI * seg(t, tf, tf + 0.18, E.lin)); // retroceso del disparo
        const pBase = enCarrera ? mezcla(f.P0, pRun, Math.min(1, amp / 0.5)) : f.P0;
        const p = mezcla(pBase, f.pFoto, ku);
        const parpa = t > tf - 0.02 && t < tf + 0.14 ? 0.85 : blinkAt(t, ida ? 2 : 5);
        const c1 = seg(t, T.flash1 + 0.15, T.flash1 + 0.4); // contento tras la primera foto (corre sonriendo)
        const contento = ida ? c1 : Math.max(c1 * (1 - seg(t, T.sube2, T.sube2 + 0.15)), seg(t, tf + 0.15, tf + 0.4));
        f.c.pose({ ...p, look: (p.look ?? 0) + apunta, blink: parpa, smile: lerp(0.7, 1.5, contento), smileW: lerp(0.85, 1.2, contento), brow: 0.03 * contento - 0.01 * tras });
        cejas(f.c, -0.08 * (1 - contento));
        ponDedos(f.c, f.dLibre, f.dFoto, ku);
        respirar(f.c, t, ida ? 0.3 : 1.1, 2.6, 1.2);
        // Lugar y giro: de cara a la foto; en la carrera, de cara a la casa (+x).
        f.c.position.copy(t < T.corre0 ? f1.pos : t >= T.corre1 ? f2.pos : posC);
        const giro = t < T.corre0 ? lerp(f1.rot, PI / 2 - 0.15, seg(t, T.corre0 - 0.12, T.corre0 + 0.04, E.inOut))
          : lerp(PI / 2 - 0.15, f2.rot, seg(t, T.corre1 - 0.14, T.corre1 + 0.06, E.inOut));
        f.c.rotation.y = giro;
        f.c.updateMatrixWorld(true);
        f.seguir();
        // El teléfono sale de la nada al subir la mano y se guarda al correr.
        const kt = ida ? E.out(seg(t, kuA, kuA + 0.25)) * (1 - seg(t, T.corre0 - 0.14, T.corre0 - 0.02)) : E.out(seg(t, kuA - 0.04, kuA + 0.16));
        f.telG.scale.multiplyScalar(Math.max(0.0001, kt));
        f.telG.visible = f.c.visible && kt > 0.001;
      }
      polvoSale.position.set(f1.pos.x + 0.15, 0.05, f1.pos.z); polvoSale.update(seg(t, T.corre0, T.corre0 + 0.5, E.lin), 1.0);
      polvoLlega.position.set(f2.pos.x + 0.3, 0.05, f2.pos.z); polvoLlega.update(seg(t, T.corre1 - 0.08, T.corre1 + 0.45, E.lin), 0.9);
      // Flash: la luz y la estrella en el lente del teléfono que dispara.
      const fl = (tf) => { const k = (t - tf) / 0.22; return k < 0 || k > 1 ? 0 : Math.pow(1 - k, 2.2); };
      const k1 = fl(T.flash1), k2 = fl(T.flash2);
      const fA = k1 >= k2 ? f1 : f2, kF = Math.max(k1, k2);
      fA.lente.getWorldPosition(tmp2);
      luzFlash.position.copy(tmp2); luzFlash.intensity = 40 * kF;
      destello.position.copy(tmp2); destello.visible = kF > 0.01; destello.scale.setScalar(Math.max(0.0001, 1.1 * kF)); destello.material.rotation = t * 3;
      velo.material.opacity = 0.42 * kF;
      // Polaroids: la primera espera arriba a la izquierda; con la segunda, las dos al centro.
      ponerPol(t, pol1, f1, T.flash1 + 0.03, SLOT_ESPERA, T.flash2 + 0.3, SLOT1, T.flash1 + 0.65);
      ponerPol(t, pol2, f2, T.flash2 + 0.03, SLOT2, null, null, T.flash2 + 0.55);
      veloOsc.material.opacity = 0.45 * seg(t, T.flash2 + 0.3, T.flash2 + 0.6);
      // Check verde que se estampa debajo de «Entregado», sobre la puerta (a la
      // derecha del conductor): no le tapa ni la cara ni el cuerpo.
      chk.visible = t >= T.check;
      chk.position.set(CHK[0], CHK[1], D + 0.01);
      chk.scale.setScalar(crece(t, T.check, 0.3) * 0.8);
      chk.rotation.z = -0.5 * (1 - seg(t, T.check, T.check + 0.3, E.out));
      chispas.position.set(CHK[0], CHK[1], D + 0.02); chispas.update(seg(t, T.check + 0.05, T.check + 0.5, E.lin));
      // Al final las dos se mecen un poco.
      if (t > T.check) { pol1.rotation.z += 0.02 * Math.sin((t - T.check) * 5); pol2.rotation.z -= 0.02 * Math.sin((t - T.check) * 5 + 1); }
    },
  };
}
