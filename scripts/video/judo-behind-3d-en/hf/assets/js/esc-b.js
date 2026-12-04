// Escenas 4 y 5: el dojo (14.8 a 22.4 s) y las tiendas contra el gigante (22.4 a 34.6 s).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, dustPuff, shake, blinkAt, text3d, walk, gearGeo, cloud, tienda, torre, tuboLuz } from "./kit.js";
import { logo3d } from "./esc-a.js";
import { decoDojo } from "./ambientes.js";
import { extra } from "./elenco.js";
import { ikBrazo, mirar } from "./personajes.js";

// ---------- ayudas para los personajes con esqueleto ----------
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3();
/** Gira un hueso alrededor de un eje del mundo (radianes), encima de la pose de la animación. */
export function rotarMundo(p, nombre, eje, ang) {
  const h = p.hueso(nombre);
  if (!h || !ang) return;
  p.root.updateMatrixWorld(true);
  _q1.setFromAxisAngle(_v1.copy(eje).normalize(), ang);
  h.getWorldQuaternion(_q2);
  _q2.premultiply(_q1);
  h.parent.getWorldQuaternion(_q1);
  h.quaternion.copy(_q1.invert().multiply(_q2));
  h.updateMatrixWorld(true);
}
/** Ejes del personaje en el mundo: frente y derecha (eje para inclinarse hacia adelante). */
export function ejes(p) {
  const q = p.root.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  return { fwd, up, lado: new THREE.Vector3().crossVectors(up, fwd).normalize() };
}
/** Inclina el tronco hacia adelante (reverencia, cargar): ang en radianes. */
export function inclinar(p, ang, cuello = 0.3) {
  const { lado } = ejes(p);
  rotarMundo(p, "spine_01", lado, ang * 0.45);
  rotarMundo(p, "spine_02", lado, ang * 0.35);
  rotarMundo(p, "spine_03", lado, ang * 0.2);
  rotarMundo(p, "neck_01", lado, -ang * cuello);
}
/** Cinturón de judo: anillo y dos puntas, pegado a la pelvis (se mueve con el cuerpo). */
export function cinturon(p, color, o = {}) {
  p.anima([["Idle_Loop", 0, 1]]);
  p.root.updateMatrixWorld(true);
  const pel = p.hueso("pelvis");
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const g = new THREE.Group();
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 8, 40), m);
  anillo.scale.set(o.rx ?? 0.175, o.rz ?? 0.13, 0.32);
  anillo.rotation.x = Math.PI / 2; anillo.castShadow = true; g.add(anillo);
  const nudo = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.035), m); nudo.position.set(0, 0, (o.rz ?? 0.13) + 0.012); g.add(nudo);
  for (const s of [-1, 1]) {
    const punta = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, 0.012), m);
    punta.position.set(0.028 * s, -0.09, (o.rz ?? 0.13) + 0.02); punta.rotation.z = 0.22 * s; punta.castShadow = true; g.add(punta);
  }
  // Orientación: el anillo horizontal en la pose de partida, a la altura de la cintura.
  const k = p.k;
  const centro = pel.getWorldPosition(new THREE.Vector3());
  centro.y = (o.alto ?? 1.02) * k + p.root.position.y;
  centro.z += (o.adelante ?? 0.0) * k;
  pel.add(g);
  const inv = new THREE.Matrix4().copy(pel.matrixWorld).invert();
  g.position.copy(centro.applyMatrix4(inv));
  const qp = pel.getWorldQuaternion(new THREE.Quaternion()).invert();
  const qr = p.root.getWorldQuaternion(new THREE.Quaternion());
  g.quaternion.copy(qp.multiply(qr));
  g.scale.setScalar(1 / pel.getWorldScale(new THREE.Vector3()).x * k);
  return g;
}
/** Estrellitas de mareo que giran alrededor de un punto. */
function mareo(n = 5) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd75a").multiplyScalar(1.6) });
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.045 : 0.11; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  for (let i = 0; i < n; i++) g.add(new THREE.Mesh(geo, m));
  g.update = (t, centro, radio, cam) => {
    g.children.forEach((e, i) => {
      const a = t * 4.2 + (i / n) * Math.PI * 2;
      e.position.set(centro.x + Math.cos(a) * radio, centro.y + Math.sin(a * 2) * 0.05, centro.z + Math.sin(a) * radio);
      e.quaternion.copy(cam.quaternion);
    });
  };
  return g;
}

export async function dojo(ctx) {
  const { scene, camera, key: luz } = stage({ top: "#1d120c", bottom: "#3b2416", fog: "#2a1a10", fogNear: 12, fogFar: 30, keyColor: "#ffe0b8", key: 2.6, keyPos: [3, 9, 6], rimColor: "#a77bff", rim: 1.6, rimPos: [-5, 4, -4], hemiTop: "#ffd9b0", hemiBottom: "#3a2414", hemi: 0.55, shadowSize: 6 });
  luz.shadow.camera.far = 30;
  // Tatami: borde claro y área de combate morada (color de la marca).
  const matA = mat("#cfc88f", { r: 0.85 }), matB = mat("#bdb67b", { r: 0.85 }), matP = mat("#6c3fd6", { r: 0.8 }), matP2 = mat("#5f35c4", { r: 0.8 });
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 3; j++) {
    const inside = Math.abs(i) <= 3 && j >= -2 && j <= 1;
    scene.add(at(mesh(G.box(0.98, 0.16, 0.98, 0.05), inside ? ((i + j) % 2 ? matP : matP2) : (i + j) % 2 ? matA : matB), i * 1.0, -0.08, j * 1.0 + 0.5));
  }
  // Paredes de madera con shoji
  const woodM = mat("#7a4a2a", { r: 0.65 }), paperM = new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffcf8f", emissiveIntensity: 0.45, roughness: 0.9 });
  scene.add(at(mesh(G.box(14, 6.5, 0.3, 0.05), woodM), 0, 3.2, -3.8));
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const p = at(new THREE.Group(), i * 2.0, 2.3, -3.6); scene.add(p);
    p.add(mesh(G.box(1.6, 2.6, 0.05, 0.02), paperM));
    for (let k = -1; k <= 1; k++) p.add(at(mesh(G.box(0.05, 2.6, 0.08, 0.01), woodM), k * 0.53, 0, 0.03));
    for (let k = -2; k <= 2; k++) p.add(at(mesh(G.box(1.6, 0.05, 0.08, 0.01), woodM), 0, k * 0.52, 0.03));
  }
  // Estandarte con el logo
  const ban = at(new THREE.Group(), 0, 3.4, -3.55); scene.add(ban);
  ban.add(mesh(G.box(1.5, 2.6, 0.05, 0.02), mat("#2a1d4a", { r: 0.75 })));
  const lg = logo3d(ctx.logo, 1.2); lg.position.z = 0.06; lg.scale.setScalar(0.9); ban.add(lg);
  const rod = at(mesh(G.cyl(0.04, 0.04, 1.8, 8), woodM), 0, 1.35, 0.05); rod.rotation.z = Math.PI / 2; ban.add(rod);
  decoDojo(scene);

  // Judokas con esqueleto: el pequeño (judogi blanco, cinturón morado) y el
  // grande (judogi azul, cinturón negro, más alto y más ancho).
  const small = await extra({ camisa: "#f3f3f6", pantalon: "#f3f3f6", zapatos: "#9a6444", manga: "larga", pelo: "buzzed", colorPelo: "#17100c", alto: 2.05, holgura: 0.032 }, [1.0, 0.92, 0.86]);
  small.montar(scene);
  const big = await extra({ camisa: "#2f5fd0", pantalon: "#2f5fd0", zapatos: "#d9a888", manga: "larga", pelo: null, barba: true, colorPelo: "#3a2518", alto: 2.7, holgura: 0.034 }, [1.25, 1.12, 1.04]);
  big.escena.scale.x *= 1.12; big.escena.scale.z *= 1.12;
  const bigFlip = new THREE.Group(); scene.add(bigFlip);
  big.montar(bigFlip);
  cinturon(small, C.purple);
  cinturon(big, "#141414", { rx: 0.18, rz: 0.135 });
  big.root.updateMatrixWorld(true);
  const hipB = big.hueso("pelvis").getWorldPosition(new THREE.Vector3()).y;
  // "Why Judo?" en 3D
  const front = mat("#f3ecff", { r: 0.5 }), side = mat(C.purple, { r: 0.55, m: 0.1 });
  const why = text3d(ctx.font, "Why", { size: 0.78, depth: 0.35, mat: front, side });
  const judoT = text3d(ctx.font, "Judo?", { size: 0.78, depth: 0.35, mat: mat(C.lilac, { r: 0.5, emissive: "#7b2dff", ei: 0.2 }), side });
  const title = at(new THREE.Group(), 0, 4.1, 0.6); scene.add(title);
  title.add(at(why, 0, 0.5, 0), at(judoT, 0, -0.45, 0));
  // Flecha del impulso (el arco que hace el grande)
  const SX = -0.35, Z0 = 0.6, LX = -2.25;
  const arrow = tuboLuz([new THREE.Vector3(1.9, 1.5, Z0), new THREE.Vector3(0.6, 2.9, Z0 - 0.3), new THREE.Vector3(-0.6, 4.1, Z0 - 0.5), new THREE.Vector3(-1.9, 3.1, Z0 - 0.3), new THREE.Vector3(-2.7, 1.0, Z0)], C.lilac, 0.045);
  scene.add(arrow);
  const ring = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(1.6), transparent: true }), false);
  ring.rotation.x = Math.PI / 2; scene.add(ring);
  const dust = dustPuff(14, "#e8dcc0", 91); scene.add(dust);
  const sp = sparkles(30, "#e6d4ff", 0.1, 5); scene.add(sp);
  const stars = mareo(5); scene.add(stars);

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // Tiempos (voz: «Why Judo?» 14.95, «biggest» 17.25, «doesn't win» 18.15,
  // «The one who turns» 19.33, «momentum» 20.9, «does» 22.34).
  const T = { title: 15.05, out: 15.95, guard: 16.0, show: 16.9, charge: 18.3, turn: 19.15, contact: 19.55, top: 20.2, land: 20.85, bow2: 21.55 };
  function update(t) {
    // Título
    const tin = seg(t, T.title, T.title + 0.55, E.outBounce);
    const tout = seg(t, T.out, T.out + 0.5, E.in);
    title.position.set(0.95, lerp(7.0, 3.85, tin) + tout * 4, 0.6 - tout * 1.5);
    title.rotation.x = lerp(-0.6, 0, tin) - tout * 0.4;
    why.rotation.y = Math.sin(t * 2.1) * 0.08; judoT.rotation.y = Math.sin(t * 2.1 + 1) * 0.08;
    title.visible = t < T.out + 0.5;

    // ----- Pequeño -----
    const turnK = seg(t, T.turn, T.contact, E.inOut);
    small.root.position.set(SX + turnK * 0.1, 0, Z0);
    small.root.rotation.y = lerp(Math.PI / 2, -Math.PI / 2 - 0.15, turnK);
    const guard = seg(t, T.guard, T.guard + 0.4) * (1 - turnK);
    const load = seg(t, T.turn, T.contact, E.out) * (1 - seg(t, 20.45, 21.0));
    small.anima([["Idle_Loop", t, 1], ["Crouch_Idle_Loop", t, guard * 0.35 + load * 1.1]]);
    const bow1 = Math.sin(clamp((t - 15.0) / 0.95) * Math.PI) * 0.75;
    const bow2 = Math.sin(clamp((t - T.bow2) / 0.8) * Math.PI) * 0.85;
    const pull = seg(t, T.contact, T.top, E.inOut) * (1 - seg(t, T.land - 0.1, 21.3));
    inclinar(small, bow1 + bow2 + pull * 0.95 + guard * 0.12);
    // ----- Grande: posición (camina, carga, vuela sobre el hombro, cae de espaldas) -----
    const chK = seg(t, T.charge, T.contact, E.in);
    const fly = t >= T.contact;
    let hx, hy, hz, th;
    if (!fly) { hx = lerp(2.25, 0.55, chK); hy = hipB; hz = Z0; th = -0.12 * chK; }
    else {
      hx = key(t, [[T.contact, 0.55], [T.top, -0.55, E.out], [20.55, -1.55, E.inOutSine], [T.land, LX, E.in]]);
      hy = key(t, [[T.contact, hipB], [T.top, hipB + 1.75, E.out], [20.55, hipB + 0.95, E.inOutSine], [T.land, 0.22, E.in]]);
      hz = Z0 - 0.55 * Math.sin(clamp((t - T.contact) / (T.land - T.contact)) * Math.PI);
      th = key(t, [[T.contact, -0.12], [T.top, Math.PI * 0.85, E.inOutSine], [20.55, Math.PI * 1.3, E.inOutSine], [T.land, Math.PI * 1.5, E.in]]);
    }
    const bounce = t > T.land ? Math.sin(clamp((t - T.land) / 0.28) * Math.PI) * 0.07 : 0;
    bigFlip.position.set(hx, hy + bounce, hz);
    bigFlip.rotation.z = th;
    big.root.position.set(0, -hipB, 0);
    big.root.rotation.y = -Math.PI / 2;
    const show = seg(t, T.show, T.show + 0.25) * (1 - seg(t, 18.05, 18.3));
    const charging = t >= T.charge && t < T.contact;
    if (fly && t < T.land) big.anima([["Jump_Loop", t - T.contact, 1]]);
    else if (t >= T.land) big.anima([["Idle_Loop", 0, 1]]);
    else if (charging) big.anima([["Jog_Fwd_Loop", (t - T.charge) * 1.1, 1]]);
    else if (show > 0) big.anima([["Idle_Loop", t, 1 - show], [t < 17.5 ? "Punch_Jab" : "Punch_Cross", (t - (t < 17.5 ? T.show : 17.5)) * 1.1, show, false]]);
    else big.anima([["Idle_Loop", t + 0.7, 1]]);
    inclinar(big, Math.sin(clamp((t - 15.05) / 0.95) * Math.PI) * 0.55 + (charging ? 0.25 : 0));
    // Agarre: el pequeño toma la manga y la solapa del grande
    if (t > T.turn - 0.1 && t < 20.6) {
      const g = seg(t, T.turn, T.contact - 0.05) * (1 - seg(t, 20.25, 20.6));
      const hb = big.hueso("hand_r").getWorldPosition(V(0, 0, 0));
      const pecho = big.hueso("spine_03").getWorldPosition(V(0, 0, 0));
      ikBrazo(small, "l", hb, V(SX, 1.4, Z0 + 1.2), g);
      ikBrazo(small, "r", pecho.add(V(0, 0.05, 0.12)), V(SX, 1.2, Z0 - 1.2), g);
    } else if (guard > 0) {
      // Guardia: manos al frente, a la altura del pecho
      const { fwd } = ejes(small);
      const b = small.root.position;
      const bob = Math.sin(t * 5.5) * 0.04;
      ikBrazo(small, "l", V(b.x + fwd.x * 0.55, 1.35 + bob, b.z + 0.22), V(b.x - 0.2, 1.0, b.z + 1.0), guard);
      ikBrazo(small, "r", V(b.x + fwd.x * 0.6, 1.45 + bob, b.z - 0.2), V(b.x - 0.2, 1.0, b.z - 1.0), guard);
    }
    // Al caer, palmea el tatami con los brazos abiertos (ukemi)
    if (t >= T.land) {
      const k = seg(t, T.land - 0.05, T.land + 0.12, E.out);
      ikBrazo(big, "l", V(LX + 0.35, 0.08, Z0 + 1.25), V(LX + 0.9, 0.9, Z0 + 0.6), k);
      ikBrazo(big, "r", V(LX + 0.35, 0.08, Z0 - 1.25), V(LX + 0.9, 0.9, Z0 - 0.6), k);
    }
    // Miradas
    const hs = small.hueso("Head").getWorldPosition(V(0, 0, 0)), hb = big.hueso("Head").getWorldPosition(V(0, 0, 0));
    if (t < T.turn) { mirar(small, hb, 0.7); mirar(big, hs, 0.6); }
    else if (t > T.land + 0.2) mirar(small, hb, 0.5 * (1 - seg(t, T.bow2, T.bow2 + 0.3)));
    small.seguir(); big.seguir();
    // Mareo del grande
    stars.visible = t > T.land + 0.25;
    if (stars.visible) stars.update(t, hb.clone().add(V(0, 0.42, 0)), 0.32, camera);
    // Flecha, anillo de impacto, polvo y chispas
    arrow.reveal(seg(t, 19.4, 20.8, E.inOut));
    arrow.children.forEach((m) => { m.material.transparent = true; m.material.opacity = 1 - seg(t, 21.2, 21.8); });
    const ik = clamp((t - T.land) / 0.7);
    ring.visible = t > T.land && ik < 1;
    ring.position.set(LX + 0.6, 0.05, Z0); ring.scale.setScalar(0.4 + E.out(ik) * 2.6); ring.material.opacity = 1 - ik;
    dust.position.set(LX + 0.6, 0.2, Z0); dust.update(clamp((t - T.land) / 1.1), 1.8);
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => {
      const k = clamp((t - T.land - s[3] * 0.15) / 0.9);
      const a = s[0] * Math.PI * 2;
      ps.setXYZ(i, LX + 0.6 + Math.cos(a) * k * 2.2, 0.2 + s[1] * 1.6 * Math.sin(k * Math.PI), Z0 + Math.sin(a) * k * 1.4);
    });
    ps.needsUpdate = true;
    sp.material.opacity = t > T.land ? 1 - clamp((t - T.land - 0.6) / 0.6) : 0;
    // Cámara
    const p = key(t, [[14.8, [1.2, 2.9, 7.0]], [15.9, [1.5, 2.0, 6.0], E.inOut], [18.2, [2.3, 1.9, 5.8], E.inOutSine], [19.3, [0.9, 2.2, 6.1], E.inOut], [19.9, [-2.6, 2.7, 5.4], E.inOut], [20.9, [-3.0, 2.4, 5.4], E.inOutSine], [22.4, [-2.7, 2.6, 5.2], E.inOutSine]]);
    const tg = key(t, [[14.8, [0.95, 2.5, 0.6]], [15.9, [0.95, 1.55, 0.6], E.inOut], [18.2, [1.0, 1.5, 0.6], E.inOutSine], [19.3, [0.3, 1.7, 0.6], E.inOut], [19.9, [-0.8, 2.5, 0.4], E.inOut], [20.9, [-1.3, 1.7, 0.5], E.inOutSine], [22.4, [-1.25, 1.2, 0.6], E.inOutSine]]);
    const [sx, sy] = shake(t, T.land, 0.12, 0.55);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(...tg);
    camera.fov = key(t, [[14.8, 52], [18.3, 50], [19.9, 54], [20.9, 52], [22.4, 50]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.5, envI: 0.45 };
}

// ---------- tiendas contra el gigante ----------
// Pedido de Junior (3 dic): se veía «washed» y parecía un pedazo de tierra
// flotante. Ahora el pueblo está sobre un suelo que llega al horizonte (con
// ciudad y montañas lejos), colores más llenos y la subida es un elevador de
// obra: los engranajes TECH, AI y STRATEGY van en la cabina y trepan por una
// cremallera pegada al costado del gigante.
function gearLabel(txt, r, color) {
  const tex = textTex(txt, { w: 512, h: 512, size: txt.length > 4 ? 80 : 170, color: "#ffffff", bg: color, radius: 256 });
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
}
function pasto() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#6fb24f"; g.fillRect(0, 0, w, h);
    const r = prng(9);
    for (let i = 0; i < 900; i++) { g.fillStyle = ["#79bd57", "#64a746", "#82c45f", "#5f9c43"][i % 4]; g.fillRect(r() * w, r() * h, 3 + r() * 10, 3 + r() * 10); }
  }, { repeat: [60, 60] });
}
function casita(seed) {
  const r = prng(seed);
  const g = new THREE.Group();
  const w = 0.9 + r() * 0.5, h = 0.7 + r() * 0.5;
  g.add(at(mesh(G.box(w, h, w * 0.9, 0.05), mat(["#fff1e0", "#ffe2c8", "#f4e8ff", "#e8f3ff"][seed % 4], { r: 0.85 })), 0, h / 2, 0));
  const rf = at(mesh(new THREE.ConeGeometry(w * 0.78, 0.55, 4), mat(["#ff5a1f", "#7b2dff", "#3b82f6", "#2fa36b", "#e0457b"][seed % 5], { r: 0.75 })), 0, h + 0.27, 0);
  rf.rotation.y = Math.PI / 4; rf.scale.z = 0.9; g.add(rf);
  g.add(at(mesh(G.box(0.2, 0.34, 0.03, 0.01), mat("#5a3a2a")), 0, 0.17, w * 0.45 + 0.01));
  const win = new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffc46a", emissiveIntensity: 0.35, roughness: 0.6 });
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.18, 0.18, 0.03, 0.01), win), s * w * 0.28, h * 0.6, w * 0.45 + 0.01));
  return g;
}
function arbol(seed, s = 1) {
  const r = prng(seed);
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.07 * s, 0.1 * s, 0.6 * s, 8), mat("#7a4a2a", { r: 0.9 })), 0, 0.3 * s, 0));
  const hoja = mat(["#3f9a4c", "#4fae58", "#5bb85a", "#368a45"][seed % 4], { r: 0.85 });
  if (seed % 3 === 0) {
    for (let k = 0; k < 3; k++) g.add(at(mesh(new THREE.ConeGeometry((0.55 - k * 0.12) * s, 0.7 * s, 10), hoja), 0, (0.75 + k * 0.38) * s, 0));
  } else {
    for (let k = 0; k < 3; k++) g.add(at(mesh(G.sph((0.34 + r() * 0.12) * s, 14), hoja), (r() - 0.5) * 0.35 * s, (0.85 + r() * 0.35) * s, (r() - 0.5) * 0.35 * s));
  }
  return g;
}
function ventanasTex(color, lit, seed) {
  const r = prng(seed);
  return canvasTex(128, 512, (c, W, H) => {
    c.fillStyle = color; c.fillRect(0, 0, W, H);
    for (let y = 12; y < H - 8; y += 22) for (let x = 10; x < W - 8; x += 20) { c.fillStyle = r() < lit ? "#ffd98a" : "#8f9ccf"; c.fillRect(x, y, 11, 13); }
  });
}

export async function gigantes(ctx) {
  const { scene, camera, key: sol, rim } = stage({ top: "#2f63e0", bottom: "#ffc69a", fog: "#f7c7a6", fogNear: 30, fogFar: 140, keyColor: "#ffe4bf", key: 2.9, keyPos: [-6, 12, 8], rimColor: "#ff9fcf", rim: 1.1, rimPos: [7, 6, -8], hemiTop: "#bcd4ff", hemiBottom: "#5a7c3a", hemi: 0.55, shadowSize: 9 });
  sol.shadow.camera.far = 60; sol.shadow.mapSize.set(2048, 2048);
  rim.position.set(7, 6, -8);
  const r = prng(55);
  // Suelo que llega al horizonte: pasto, calle y aceras.
  const piso = mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: pasto(), roughness: 0.95 }), false);
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; scene.add(piso);
  const calle = at(mesh(new THREE.PlaneGeometry(600, 2.6), mat("#5a5870", { r: 0.9 }), false), 0, 0.012, 4.4); calle.rotation.x = -Math.PI / 2; scene.add(calle);
  for (let x = -60; x < 60; x += 1.6) { const l = at(mesh(new THREE.PlaneGeometry(0.7, 0.08), mat("#f4e9c8", { r: 0.8 }), false), x, 0.016, 4.4); l.rotation.x = -Math.PI / 2; scene.add(l); }
  for (const z of [2.85, 5.95]) { const a = at(mesh(new THREE.PlaneGeometry(600, 0.5), mat("#cdbfae", { r: 0.9 }), false), 0, 0.014, z); a.rotation.x = -Math.PI / 2; scene.add(a); }
  // Pueblo alrededor (sin tapar la cabina ni el gigante)
  const libre = (x, z) => !(x > -5.2 && x < 4.6 && z > -4.6 && z < 2.3) && !(z > 2.3 && z < 6.1) && !(z > 2.3 && Math.abs(x + 1.5) < 10);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 60, z = -3 - r() * 40;
    if (!libre(x, z)) continue;
    const c = casita(i); c.position.set(x, 0, z); c.rotation.y = (r() - 0.5) * 0.6; c.scale.setScalar(1.1 + r() * 0.5); scene.add(c);
  }
  for (let i = 0; i < 160; i++) {
    const x = (r() - 0.5) * 70, z = 7 - r() * 55;
    if (!libre(x, z)) continue;
    const a = arbol(i, 0.9 + r() * 0.8); a.position.set(x, 0, z); scene.add(a);
  }
  // Ciudad y montañas lejos (la niebla las suaviza, el frente queda con color)
  for (let i = 0; i < 34; i++) {
    const h = 5 + r() * 9 + (Math.abs(i - 20) < 6 ? 6 : 0), w = 3 + r() * 4;
    const tex = ventanasTex(["#5b5f9a", "#4d5288", "#6a5f9e"][i % 3], 0.25, 700 + i);
    const b = at(mesh(G.box(w, h, w, 0.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), false), -40 + i * 3.6 + r() * 2, h / 2, -100 - r() * 25);
    scene.add(b);
  }
  for (let i = 0; i < 9; i++) {
    const m = at(mesh(G.sph(1, 24), mat(["#5d8f6a", "#6b9a72", "#557f63"][i % 3], { r: 1 }), false), -150 + i * 38 + r() * 10, -6, -125 - r() * 15);
    m.scale.set(30 + r() * 18, 16 + r() * 12, 14); scene.add(m);
  }
  for (let i = 0; i < 10; i++) { const c = cloud(60 + i, 1.6 + r() * 1.6); c.position.set((r() - 0.5) * 90, 18 + r() * 14, -45 - r() * 40); scene.add(c); }

  // El gigante: torre de vidrio oscuro con una cremallera en la esquina.
  const TX = 2.3, TZ = -1.9, TH = 13, TW = 3.4;
  const gigante = at(new THREE.Group(), 0, 0, 0); scene.add(gigante);
  const tower = torre({ h: TH, w: TW, d: TW, color: "#232a3d" }); at(tower, TX, 0, TZ); gigante.add(tower);
  const acero = mat("#9aa0ae", { r: 0.4, m: 0.8 }), oscuro = mat("#2a2d3a", { r: 0.55, m: 0.5 });
  const RX = 0.3; // centro de la columna de la cremallera
  gigante.add(at(mesh(G.box(0.3, TH + 0.4, 0.3, 0.04), acero), RX, (TH + 0.4) / 2, 0));
  const PITCH = (2 * Math.PI * 0.85 * 0.91) / 12;
  const dientes = new THREE.InstancedMesh(G.box(0.12, PITCH * 0.45, 0.26, 0.02), acero, Math.ceil((TH + 0.2) / PITCH));
  { const m4 = new THREE.Matrix4(); let n = 0; for (let y = PITCH / 2; y < TH + 0.2; y += PITCH) { m4.makeTranslation(RX - 0.19, y, 0); dientes.setMatrixAt(n++, m4); } dientes.count = n; dientes.castShadow = true; }
  gigante.add(dientes);
  for (let y = 1.5; y < TH; y += 2.5) gigante.add(at(mesh(G.box(0.5, 0.14, 0.3, 0.03), oscuro), RX + 0.3, y, -0.1));

  // La cabina: plataforma con las dos tiendas, sus dueños y la máquina arriba.
  const cab = at(new THREE.Group(), 0, 0, 0); scene.add(cab);
  const DX = -2.05, DZ = 0.3;
  cab.add(at(mesh(G.box(4.4, 0.24, 2.7, 0.06), mat("#efe6ff", { r: 0.7 })), DX, 0.12, DZ));
  cab.add(at(mesh(G.box(4.46, 0.08, 2.76, 0.03), mat("#7b2dff", { r: 0.7 })), DX, 0.02, DZ));
  for (const x of [DX - 2.17]) { cab.add(at(mesh(G.box(0.05, 0.05, 2.6, 0.02), acero), x, 0.62, DZ)); for (let i = 0; i < 5; i++) cab.add(at(mesh(G.box(0.05, 0.4, 0.05, 0.01), acero), x, 0.42, DZ - 1.3 + i * 0.65)); }
  const shop = tienda({ sign: "OPEN", lit: 0.1 }); shop.scale.setScalar(1.25); at(shop, -3.05, 0.24, DZ - 0.25); cab.add(shop);
  const cafe = tienda({ sign: "CAFÉ", w: 1.5, h: 1.6, wall: "#ffd9b8", aw1: "#ff5a1f", signBg: "#ff5a1f", lit: 0.6 }); cafe.scale.setScalar(1.25); at(cafe, -0.95, 0.24, DZ - 0.35); cab.add(cafe);
  const shopLight = new THREE.PointLight("#ffc46a", 0, 4, 1.8); shopLight.position.set(-2.7, 1.0, DZ + 1.2); cab.add(shopLight);
  // Máquina: mástil, placa con el logo y los ejes de los engranajes.
  const maquina = new THREE.Group(); cab.add(maquina);
  for (const z of [-0.22, 0.22]) maquina.add(at(mesh(G.box(0.16, 5.0, 0.16, 0.03), oscuro), -0.02, 2.6, z));
  maquina.add(at(mesh(G.box(0.4, 0.3, 0.7, 0.04), oscuro), 0.12, 0.45, 0));
  const c0 = new THREE.Vector3(RX - 0.19 - 0.06 - 0.85 * 0.91, 3.65, 0.0);
  const c1 = c0.clone().add(new THREE.Vector3(Math.cos(2.5), Math.sin(2.5), 0).multiplyScalar(0.91 * (0.85 + 0.64)));
  const c2 = c1.clone().add(new THREE.Vector3(Math.cos(3.6), Math.sin(3.6), 0).multiplyScalar(0.91 * (0.64 + 1.06)));
  const centers = [c0, c1, c2];
  const placa = at(mesh(G.box(4.6, 2.9, 0.1, 0.12), mat("#2b2f40", { r: 0.7, m: 0.3 })), -1.85, 3.95, -0.32); maquina.add(placa);
  for (const c of centers) { const ax = at(mesh(G.cyl(0.09, 0.09, 0.5, 14), acero), c.x, c.y, -0.1); ax.rotation.x = Math.PI / 2; maquina.add(ax); }
  const lg = logo3d(ctx.logo, 0.9); at(lg, -3.55, 5.0, -0.25); maquina.add(lg);
  const gearDef = [
    { txt: "TECH", r: 0.85, teeth: 12, m: mat(C.purple, { r: 0.55, m: 0.2 }), lab: "#5a1fd0", at: 30.15 },
    { txt: "AI", r: 0.64, teeth: 9, m: mat("#ff6a1f", { r: 0.55, m: 0.1 }), lab: "#d9480f", at: 30.85 },
    { txt: "STRATEGY", r: 1.06, teeth: 15, m: mat("#f5b301", { r: 0.5, m: 0.35 }), lab: "#b07c00", at: 32.35 },
  ];
  const gears = gearDef.map((d, i) => {
    const g = new THREE.Group();
    const wheel = mesh(gearGeo(d.r, d.teeth, 0.28, 0.16), d.m); g.add(wheel);
    const lab = gearLabel(d.txt, d.r * 0.62, d.lab); lab.position.z = 0.19; g.add(lab);
    g.position.copy(centers[i]); cab.add(g);
    g.userData = { wheel, d };
    return g;
  });
  // Dueños: él abre la tienda, ella el café.
  const dueno = await extra({ cuerpo: "male", camisa: "#3b82f6", pantalon: "#2a2f3d", zapatos: "#1d1a19", manga: "corta", pelo: "simpleparted", colorPelo: "#2a1a12", alto: 1.25 }, [1.15, 1.04, 0.98]);
  const duena = await extra({ cuerpo: "female", camisa: "#f5f0e6", pantalon: "#3a2f4a", zapatos: "#1d1a19", manga: "corta", pelo: "buns", colorPelo: "#3a2116", alto: 1.18 }, [0.95, 0.86, 0.8]);
  dueno.montar(cab); duena.montar(cab);
  const delantal = at(mesh(G.box(0.3, 0.38, 0.03, 0.02), mat("#ff5a1f", { r: 0.8 })), 0, 0, 0); scene.add(delantal);
  const glow = sparkles(40, "#ffe08a", 0.14, 71); cab.add(glow);
  const dust = dustPuff(18, "#c9b49a", 5); scene.add(dust);
  const polvoCab = dustPuff(10, "#e6dcc8", 15); scene.add(polvoCab);

  const T = { flip: 23.55, lights: 24.1, cafe: 26.5, rise: 27.75, look: 28.35, mast: 29.55, spin: 32.75, up0: 32.85, up1: 34.35 };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SUBIDA = TH - 0.24;
  function update(t) {
    // Luces de la tienda y café que aparece
    const lk = seg(t, T.lights, T.lights + 0.4);
    shop.userData.win.emissiveIntensity = 0.1 + lk * 1.1;
    shopLight.intensity = lk * 3.0;
    shop.userData.awning.rotation.x = 0.35 + Math.sin(t * 3) * 0.03;
    const ck = seg(t, T.cafe, T.cafe + 0.55, E.outBack);
    cafe.scale.setScalar(1.25 * Math.max(0.001, ck)); cafe.visible = ck > 0.001;
    // El gigante sale del suelo con temblor
    const tk = seg(t, T.rise, T.rise + 1.2, E.out);
    gigante.position.y = lerp(-TH - 1.5, 0, tk);
    gigante.visible = tk > 0.001;
    dust.position.set(TX, 0.2, TZ + 1.6); dust.update(clamp((t - T.rise - 0.1) / 1.5), 3.6);
    // La máquina sube desde la plataforma
    const mk = seg(t, T.mast, T.mast + 0.5, E.outBack);
    maquina.visible = mk > 0.001; maquina.scale.set(1, Math.max(0.001, mk), 1);
    // Subida: la cabina trepa por la cremallera (el piñón TECH rueda sobre ella)
    const up = seg(t, T.up0, T.up1, E.inOut) * SUBIDA;
    cab.position.y = up;
    const sp = Math.max(0, t - T.spin);
    const w0 = -(up + sp * 0.25) / (0.85 * 0.91);
    gears.forEach((g, i) => {
      const d = g.userData.d;
      const k = seg(t, d.at, d.at + 0.55, E.outBack);
      g.visible = t > d.at && mk > 0.5;
      g.scale.setScalar(Math.max(0.001, k));
      g.position.set(centers[i].x - (1 - k) * 4, centers[i].y + (1 - k) * 2.5, centers[i].z + (1 - k) * 3);
      const intro = (1 - k) * 5 * (i % 2 ? 1 : -1);
      const ratio = i === 0 ? 1 : i === 1 ? -0.85 / 0.64 : 0.85 / 1.06;
      g.userData.wheel.rotation.z = intro + w0 * ratio + (i === 1 ? Math.PI / 9 : i === 2 ? Math.PI / 15 : 0);
    });
    // Brillo dorado cuando arranca
    const gp = glow.geometry.attributes.position;
    glow.userData.seeds.forEach((s, i) => {
      const c = centers[i % 3];
      const k = ((t - T.spin) * 0.8 + s[3]) % 1;
      const a = s[0] * Math.PI * 2 + t;
      gp.setXYZ(i, c.x + Math.cos(a) * (0.9 + k), c.y + Math.sin(a) * (0.9 + k) + k * 0.4, c.z + 0.25);
    });
    gp.needsUpdate = true;
    glow.material.opacity = seg(t, T.spin, T.spin + 0.3) * 0.9;
    polvoCab.position.set(DX, 0.15, DZ); polvoCab.update(clamp((t - T.up0) / 0.9), 2.6);
    // Dueños
    cab.updateMatrixWorld(true);
    const cima = V(TX, TH + gigante.position.y, TZ);
    const miedo = seg(t, T.look, T.look + 0.4) * (1 - seg(t, T.mast + 0.3, T.mast + 0.8));
    const fiesta = seg(t, 33.4, 33.7);
    dueno.root.position.set(-3.0 + miedo * 0.15, 0.24, DZ + 0.95 - miedo * 0.1);
    dueno.root.rotation.y = lerp(0.15, 0.35, miedo);
    if (fiesta > 0) dueno.anima([["Idle_Loop", t, 1 - fiesta], ["Dance_Loop", t * 1.1, fiesta]]);
    else if (t > T.flip && t < T.flip + 1.4) dueno.anima([["Interact", (t - T.flip) * 1.3, 1, false]]);
    else dueno.anima([["Idle_Loop", t, 1 - miedo * 0.5], ["Idle_Talking_Loop", t, t > 26.0 && t < 27.9 ? 1 : 0.001], ["Crouch_Idle_Loop", t, miedo * 0.25]]);
    const ckv = seg(t, T.cafe + 0.25, T.cafe + 0.6);
    duena.root.visible = ckv > 0.01;
    duena.root.position.set(-1.05 - miedo * 0.1, 0.24, DZ + 1.0 - miedo * 0.1);
    duena.root.rotation.y = lerp(-0.45, -0.25, miedo);
    duena.root.scale.setScalar(Math.max(0.001, ckv));
    if (fiesta > 0) duena.anima([["Idle_Loop", t, 1 - fiesta], ["Dance_Loop", t * 1.1 + 0.4, fiesta]]);
    else duena.anima([["Idle_Loop", t + 1, 1], ["Crouch_Idle_Loop", t, miedo * 0.25]]);
    // Ella saluda al llegar
    const sal = seg(t, 26.85, 27.1) * (1 - seg(t, 27.8, 28.1));
    if (sal > 0) { const b = duena.root.getWorldPosition(V(0, 0, 0)); ikBrazo(duena, "r", V(b.x - 0.35 + Math.sin(t * 11) * 0.12, b.y + 1.42, b.z + 0.25), V(b.x - 0.6, b.y + 0.7, b.z - 0.4), sal); }
    if (fiesta > 0) for (const p of [dueno, duena]) { const b = p.root.getWorldPosition(V(0, 0, 0)); const h = p === dueno ? 1.25 : 1.18; ikBrazo(p, "l", V(b.x + 0.3, b.y + h * 1.25 + Math.sin(t * 9) * 0.05, b.z + 0.1), V(b.x + 0.6, b.y + h * 0.7, b.z - 0.3), fiesta); ikBrazo(p, "r", V(b.x - 0.3, b.y + h * 1.25 + Math.cos(t * 9) * 0.05, b.z + 0.1), V(b.x - 0.6, b.y + h * 0.7, b.z - 0.3), fiesta); }
    if (miedo > 0) { mirar(dueno, cima, miedo); mirar(duena, cima, miedo); }
    dueno.seguir(); duena.seguir();
    // Delantal del café sobre ella
    duena.root.updateMatrixWorld(true);
    const pel = duena.hueso("spine_01").getWorldPosition(V(0, 0, 0));
    const { fwd } = ejes(duena);
    delantal.visible = duena.root.visible && ckv > 0.9;
    delantal.position.copy(pel).add(fwd.clone().multiplyScalar(0.12)).add(V(0, -0.08, 0));
    delantal.rotation.y = duena.root.rotation.y;
    // La luz del sol sigue a la cabina (la sombra no se sale del cuadro)
    sol.target.position.set(-1.0, up + 1.5, 0); sol.position.set(-7.0, up + 13.5, 8.0);
    // Cámara: calle → las dos tiendas → el gigante sale (desde abajo) →
    // la máquina y sus engranajes → sube con la cabina hasta arriba.
    const p = key(t, [[22.4, [-3.4, 1.3, 4.9]], [25.4, [-3.0, 1.45, 5.7], E.inOutSine], [27.5, [-2.1, 1.6, 7.5], E.inOut], [28.9, [-1.6, 0.9, 8.6], E.inOut], [29.6, [-1.6, 1.3, 8.8], E.inOutSine], [32.7, [-1.4, 3.1, 9.4], E.inOut], [T.up1, [-1.9, up + 4.6, 9.8], E.inOut], [34.6, [-2.0, up + 5.0, 10.2], E.inOutSine]]);
    const tg = key(t, [[22.4, [-3.0, 1.05, 0.4]], [25.4, [-2.8, 1.1, 0.4], E.inOutSine], [27.5, [-2.0, 1.05, 0.3], E.inOut], [28.9, [0.2, 5.6, -1.2], E.inOut], [29.6, [-0.6, 4.6, -0.6], E.inOutSine], [32.7, [-1.6, 3.4, 0.0], E.inOut], [T.up1, [-1.4, up + 2.3, 0.0], E.inOut], [34.6, [-1.3, up + 2.0, 0.0], E.inOutSine]]);
    const [sx, sy] = shake(t, T.rise, 0.07, 1.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(...tg);
    camera.fov = key(t, [[22.4, 46], [25.4, 46], [27.5, 50], [28.9, 58], [29.6, 56], [32.7, 52], [34.6, 56]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.35, envI: 0.5 };
}
