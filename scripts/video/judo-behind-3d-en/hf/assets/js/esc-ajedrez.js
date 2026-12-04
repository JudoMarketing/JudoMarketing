// Escenas 6 y 7 (34.6 a 45.4 s): el ajedrez. Un peón no puede mover de frente
// al rey gigante; con un plan se desliza, salta como caballo, se corona reina
// y gana presencia. «We don't try to stop the big players head-on. We build
// strategies so your business has less friction, more agility, and can scale
// its online presence.»
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, dustPuff, shake, blinkAt, tuboLuz, cloud } from "./kit.js";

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
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.48, 0], [0.5, 0.05], [0.5, 0.12], [0.42, 0.16], [0.37, 0.22], [0.28, 0.36], [0.23, 0.62], [0.21, 0.82], [0.3, 0.87], [0.31, 0.92], [0.22, 0.95], [0.3, 1.08], [0.24, 1.1], [0, 1.1]], m));
  const crown = at(new THREE.Group(), 0, 1.1, 0); g.add(crown);
  crown.add(mesh(new THREE.TorusGeometry(0.25, 0.035, 10, 40), gold)).children.at(-1).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; crown.add(at(mesh(G.sph(0.05, 12), gold), Math.cos(a) * 0.25, 0.07, Math.sin(a) * 0.25)); }
  crown.add(at(mesh(G.sph(0.07, 16), gold), 0, 0.12, 0));
  const face = cara({ eye: 0.04, gap: 0.075 }); face.position.set(0, 0.68, 0.225); g.add(face);
  g.userData = { face, crown };
  return g;
}
function torre(m) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.34, 0.16], [0.3, 0.25], [0.28, 0.6], [0.36, 0.65], [0.36, 0.82], [0, 0.82]], m));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; g.add(at(mesh(G.box(0.16, 0.14, 0.12, 0.02), m), Math.cos(a) * 0.27, 0.88, Math.sin(a) * 0.27)).children.at(-1).rotation.y = -a; }
  return g;
}
function peonBlanco(m) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.36, 0], [0.38, 0.04], [0.38, 0.09], [0.32, 0.13], [0.26, 0.19], [0.2, 0.3], [0.17, 0.42], [0.16, 0.5], [0.24, 0.55], [0.25, 0.59], [0.15, 0.63], [0, 0.63]], m));
  g.add(at(mesh(G.sph(0.21, 28), m), 0, 0.8, 0));
  return g;
}
function alfil(m) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.4, 0], [0.4, 0.1], [0.32, 0.15], [0.26, 0.25], [0.2, 0.55], [0.27, 0.6], [0.18, 0.64], [0.21, 0.78], [0.17, 0.92], [0.08, 1.0], [0, 1.02]], m));
  g.add(at(mesh(G.sph(0.06, 12), m), 0, 1.06, 0));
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

export async function ajedrez(ctx) {
  const { scene, camera } = stage({ top: "#3a2e6e", bottom: "#d9a0b4", fog: "#9a78b0", fogNear: 20, fogFar: 55, keyColor: "#ffe2bc", key: 2.6, keyPos: [-5, 10, 6], rimColor: "#b9a0ff", rim: 1.4, rimPos: [6, 5, -6], hemiTop: "#d6ccff", hemiBottom: "#6a4a3a", hemi: 0.55, shadowSize: 7 });
  const r = prng(404);
  // Mesa de madera y tablero (casillas lila y morado, marco oscuro)
  scene.add(at(mesh(G.box(40, 0.6, 40, 0.05), mat("#9a6a44", { r: 0.8 })), 0, -0.6, 0));
  scene.add(at(mesh(G.box(8.8, 0.3, 8.8, 0.08), mat("#2a1d4a", { r: 0.75 })), 0, -0.15, 0));
  const light = mat("#e9e1fb", { r: 0.75 }), dark = mat("#6a3fd0", { r: 0.75 });
  const sq = (f, rk) => [f - 3.5, 3.5 - rk];
  for (let f = 0; f < 8; f++) for (let rk = 0; rk < 8; rk++) { const [x, z] = sq(f, rk); scene.add(at(mesh(G.box(0.98, 0.06, 0.98, 0.02), (f + rk) % 2 ? light : dark, false), x, 0.03, z)); }
  // Utilería gigante en la mesa: taza, libros, lámpara, planta
  const mug = at(new THREE.Group(), -7.5, 0, -7); scene.add(mug);
  mug.add(at(mesh(G.cyl(2.2, 2.0, 4.6, 40), mat("#f4efe6", { r: 0.35 })), 0, 2.3, 0));
  mug.add(at(mesh(G.cyl(2.23, 2.23, 0.6, 40), mat("#ff8a3d", { r: 0.4 })), 0, 3.2, 0));
  mug.add(at(mesh(new THREE.TorusGeometry(1.1, 0.35, 12, 32), mat("#f4efe6", { r: 0.35 })), 2.3, 2.4, 0));
  mug.add(at(mesh(G.cyl(2.0, 2.0, 0.1, 40), mat("#3b2416", { r: 0.2 })), 0, 4.5, 0));
  for (let i = 0; i < 4; i++) scene.add(at(mesh(G.box(6 - i * 0.4, 0.9, 4.2, 0.08), mat(["#ff5a1f", "#1b1928", "#f5f5f7", "#3b82f6"][i], { r: 0.6 })), 7.5, 0.45 + i * 0.92, -7.2)).children.at(-1).rotation.y = 0.15 * (i % 2 ? 1 : -1);
  // Sin planta: la cámara final la atravesaba y salía una mancha verde en
  // los últimos cuadros (pedido de Junior, 3 dic).
  const lamp = at(new THREE.Group(), -8.5, 0, 1.5); scene.add(lamp);
  lamp.add(at(mesh(G.cyl(1.2, 1.4, 0.3, 32), mat("#1b1928", { r: 0.4 })), 0, 0.15, 0));
  lamp.add(at(mesh(G.cyl(0.15, 0.15, 7, 12), mat("#1b1928", { r: 0.4 })), 0, 3.5, 0));
  const shadeL = at(mesh(new THREE.ConeGeometry(2.0, 2.0, 32, 1, true), mat("#ff8a3d", { r: 0.5, side: THREE.DoubleSide })), 0.6, 7.2, 0); shadeL.rotation.z = -0.5; lamp.add(shadeL);
  const lampL = new THREE.PointLight("#ffc27a", 14, 22, 1.6); lampL.position.set(1.2, 6.6, 0); lamp.add(lampL);
  for (let i = 0; i < 4; i++) { const c = cloud(410 + i, 1.4); c.position.set(-14 + i * 9, 10 + r() * 3, -20); scene.add(c); }
  // Piezas: plástico mate (antes brillaban de más) y cada una centrada en su
  // casilla. Las blancas cuidan al rey gigante como en una partida de verdad.
  const purpleM = new THREE.MeshStandardMaterial({ color: "#7b2dff", roughness: 0.66, metalness: 0 });
  const ivory = mat("#efe8dc", { r: 0.7 }), charcoal = new THREE.MeshStandardMaterial({ color: "#2c2938", roughness: 0.7, metalness: 0 });
  const silver = mat("#c9ccd6", { r: 0.55, m: 0.5 }), gold = mat(C.gold, { r: 0.5, m: 0.55 });
  const KS = 2.6;
  const king = rey(charcoal, silver); king.scale.setScalar(KS); const KZ = sq(3, 3); at(king, KZ[0], 0.06, KZ[1]); scene.add(king);
  const obst = [[torre(ivory), sq(1, 6)], [torre(ivory), sq(6, 6)], [alfil(ivory), sq(2, 5)], [alfil(ivory), sq(4, 5)], [peonBlanco(ivory), sq(1, 4)], [peonBlanco(ivory), sq(6, 4)]];
  obst.forEach(([p, [x, z]]) => { at(p, x, 0.06, z); scene.add(p); });
  const pawn = peon(purpleM); scene.add(pawn);
  const queen = reina(purpleM, gold); scene.add(queen);
  // Bombillo de la idea
  const bulb = new THREE.Group(); scene.add(bulb);
  const bulbM = new THREE.MeshStandardMaterial({ color: "#fff4c8", emissive: "#ffcf4a", emissiveIntensity: 0, roughness: 0.3 });
  bulb.add(mesh(G.sph(0.22, 24), bulbM, false));
  bulb.add(at(mesh(G.cyl(0.1, 0.1, 0.16, 16), mat("#9aa0ae", { m: 0.8, r: 0.3 }), false), 0, -0.24, 0));
  // Camino del plan: casillas que se encienden y una flecha de luz
  const path = [sq(3, 0), sq(4, 1), sq(5, 2), sq(6, 3), sq(5, 5), sq(3, 6), sq(3, 7)];
  const glowM = path.map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(2.0), transparent: true, opacity: 0, depthWrite: false }));
  path.forEach(([x, z], i) => { const p = at(mesh(G.box(0.92, 0.02, 0.92, 0.01), glowM[i], false), x, 0.075, z); scene.add(p); });
  const route = tuboLuz(path.map(([x, z], i) => new THREE.Vector3(x, 0.14 + (i === 4 || i === 5 ? 0.4 : 0), z)), C.lilac, 0.045);
  scene.add(route);
  // Efectos
  const sweat = [0, 1, 2].map(() => { const d = mesh(G.sph(0.045, 10), new THREE.MeshStandardMaterial({ color: "#9fd8ff", roughness: 0.1, transparent: true, opacity: 0.85 }), false); d.scale.y = 1.4; scene.add(d); return d; });
  const bump = dustPuff(8, "#efe6ff", 41); scene.add(bump);
  const trail = sparkles(40, "#d9c2ff", 0.1, 44); scene.add(trail);
  const promo = sparkles(60, "#ffe08a", 0.14, 45); scene.add(promo);
  const rings = [0, 1, 2].map(() => { const rg = mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(1.5), transparent: true }), false); rg.rotation.x = Math.PI / 2; scene.add(rg); return rg; });
  const icons = ["web", "pin", "star"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshBasicMaterial({ map: iconTex(k), transparent: true })); scene.add(b); return b; });
  const iconT = [43.45, 43.8, 44.15];

  const T = { dash: 35.25, contact: 35.55, bounce: 36.35, land: 36.85, idea: 37.2, plan: 37.95, glide: 40.74, hop1: 41.38, hop2: 41.86, step: 42.3, promo: 42.62, presence: 43.4 };
  const P = (i) => new THREE.Vector3(path[i][0], 0.06, path[i][1]);
  function pawnState(t) {
    // Posición, salto, giro y aplastamiento del peón en cada momento.
    const start = P(0), contactZ = KZ[1] + 0.52 * KS + 0.38;
    let pos = start.clone(), hop = 0, spin = 0, sq_ = 1, lean = 0;
    if (t < T.dash) { sq_ = 1 + Math.sin(t * 5) * 0.03; lean = -seg(t, 34.9, T.dash) * 0.15; }
    else if (t < T.contact) { const k = seg(t, T.dash, T.contact, E.in); pos.z = lerp(start.z, contactZ, k); lean = 0.25 * k; }
    else if (t < T.bounce) { pos.z = contactZ + Math.sin(t * 60) * 0.015; sq_ = 0.88 + Math.sin(t * 40) * 0.02; lean = 0.32; }
    else if (t < T.land) { const k = clamp((t - T.bounce) / (T.land - T.bounce)); pos.z = lerp(contactZ, start.z + 0.15, E.out(k)); hop = Math.sin(k * Math.PI) * 0.9; spin = -k * Math.PI * 2; sq_ = 1.12; }
    else if (t < T.glide) { pos.z = start.z + 0.15 * (1 - seg(t, 39.6, 40.4)); sq_ = t < T.land + 0.25 ? 0.82 + seg(t, T.land, T.land + 0.25, E.outBack) * 0.18 : 1 - seg(t, 40.3, 40.7) * 0.12; }
    else if (t < T.hop1) { const k = seg(t, T.glide, T.hop1 - 0.03, E.inOut); const seg3 = k * 3, i = Math.min(2, Math.floor(seg3)); pos = P(i).lerp(P(i + 1), seg3 - i); lean = 0.2; sq_ = 1.06; }
    else if (t < T.hop2) { const k = seg(t, T.hop1, T.hop2 - 0.06, E.inOut); pos = P(3).lerp(P(4), k); hop = Math.sin(k * Math.PI) * 1.6; spin = k * Math.PI * 2; sq_ = 1 + Math.sin(k * Math.PI) * 0.12; }
    else if (t < T.step) { const k = seg(t, T.hop2, T.step - 0.04, E.inOut); pos = P(4).lerp(P(5), k); hop = Math.sin(k * Math.PI) * 1.4; spin = -k * Math.PI * 2; sq_ = 1 + Math.sin(k * Math.PI) * 0.12; }
    else { const k = seg(t, T.step, T.promo - 0.02, E.inOut); pos = P(5).lerp(P(6), k); hop = Math.sin(k * Math.PI) * 0.35; }
    return { pos, hop, spin, sq: sq_, lean };
  }
  function update(t) {
    const st = pawnState(t);
    const promoK = seg(t, T.promo, T.promo + 0.55, E.outBack);
    pawn.visible = promoK < 0.35;
    pawn.position.set(st.pos.x, st.hop + 0.06, st.pos.z);
    pawn.rotation.set(-st.lean, st.spin + (t > T.glide && t < T.promo ? 0.4 : 0), 0);
    pawn.userData.body.scale.set(1 / Math.sqrt(st.sq), st.sq, 1 / Math.sqrt(st.sq));
    pawn.scale.setScalar(1 + promoK * 0.6);
    const strain = t > T.contact && t < T.bounce;
    const dizzy = t > T.bounce && t < T.idea;
    const thinking = t > T.land + 0.2 && t < T.plan + 1.2;
    pawn.userData.head.rotation.set(thinking ? -0.35 : strain ? 0.15 : 0, dizzy ? Math.sin(t * 9) * 0.3 : 0, dizzy ? Math.sin(t * 7) * 0.2 : 0);
    pawn.userData.face.set({ blink: blinkAt(t, 3), angry: strain ? 0.5 : t > T.glide && t < T.promo ? 0.25 : -0.1, brow: thinking ? 0.02 : 0, lookY: thinking ? 0.02 : 0, mw: strain ? 1.3 : 1, mh: strain ? 0.4 : thinking ? 0.5 : 0.9 });
    // Sudor mientras empuja
    sweat.forEach((d, i) => { const k = ((t - T.contact) * 1.6 + i * 0.33) % 1; d.visible = strain; d.position.set(pawn.position.x + (i - 1) * 0.18, 1.15 - k * 0.5, pawn.position.z - 0.1 + (i === 1 ? 0.15 : 0)); d.material.opacity = 0.85 * (1 - k); });
    bump.position.set(pawn.position.x, 0.6, KZ[1] + 0.52 * KS + 0.2); bump.update(clamp((t - T.bounce) / 0.6), 0.9);
    // El rey gigante no se mueve; al final se sorprende
    const kingLook = seg(t, 43.0, 43.5);
    king.rotation.set(t > T.bounce && t < T.bounce + 0.3 ? -Math.sin(((t - T.bounce) / 0.3) * Math.PI) * 0.03 : -kingLook * 0.05, kingLook * 0.6, 0);
    king.userData.face.set({ blink: blinkAt(t, 8), angry: 0.45 - kingLook * 0.75, brow: kingLook * 0.02, mh: 0.4 + kingLook * 0.6, mw: 1 - kingLook * 0.3, lookX: t < T.plan ? 0.015 : 0 });
    // Bombillo
    const bk = seg(t, T.idea, T.idea + 0.3, E.outBack) * (1 - seg(t, T.plan + 0.4, T.plan + 0.8));
    bulb.visible = bk > 0.001; bulb.scale.setScalar(Math.max(0.001, bk));
    bulb.position.set(pawn.position.x, 1.75 + Math.sin(t * 3) * 0.04, pawn.position.z);
    bulbM.emissiveIntensity = seg(t, T.idea + 0.1, T.idea + 0.3) * 2.4;
    // Plan: casillas que se encienden en orden y la flecha que las une
    glowM.forEach((m, i) => { m.opacity = seg(t, T.plan + i * 0.17, T.plan + i * 0.17 + 0.2) * (0.75 + Math.sin(t * 4 + i) * 0.15) * (1 - seg(t, T.promo + 0.6, T.promo + 1.2)); });
    route.reveal(seg(t, T.plan + 0.2, T.plan + 1.3, E.inOut));
    route.children.forEach((c) => { c.material.transparent = true; c.material.opacity = 1 - seg(t, T.promo + 0.3, T.promo + 0.9); });
    // Estela al deslizarse
    const tp = trail.geometry.attributes.position;
    trail.userData.seeds.forEach((s, i) => { const back = s[0] * 0.5; const tt = Math.max(T.glide, Math.min(t - back, T.promo)); const p = pawnState(tt); tp.setXYZ(i, p.pos.x + (s[1] - 0.5) * 0.3, 0.15 + p.hop + s[2] * 0.6, p.pos.z + (s[3] - 0.5) * 0.3); });
    tp.needsUpdate = true; trail.material.opacity = t > T.glide && t < T.promo + 0.3 ? 0.8 : 0;
    // Coronación: el peón crece hasta ser una reina del tamaño del rey
    const qk = seg(t, T.promo + 0.12, T.promo + 0.75, E.outBack);
    queen.visible = qk > 0.001;
    const d8 = P(6);
    queen.position.set(d8.x, 0.06, d8.z); queen.scale.setScalar(Math.max(0.001, lerp(0.9, 2.7, qk)));
    queen.rotation.y = 1.1 + (1 - qk) * Math.PI * 2 + Math.sin(t * 0.8) * 0.1;
    queen.userData.face.set({ blink: blinkAt(t, 5), mh: 0.9, mw: 1.1, angry: -0.15 });
    const pp = promo.geometry.attributes.position;
    promo.userData.seeds.forEach((s, i) => { const k = clamp((t - T.promo - s[3] * 0.3) / 1.0); const a = s[0] * Math.PI * 2; pp.setXYZ(i, d8.x + Math.cos(a) * (0.4 + k * 1.6), 0.3 + s[1] * 3.8 * k, d8.z + Math.sin(a) * (0.4 + k * 1.6)); });
    pp.needsUpdate = true; promo.material.opacity = t > T.promo ? 1 - clamp((t - T.promo - 0.8) / 0.7) : 0;
    // Presencia: ondas desde la corona y los íconos alrededor
    rings.forEach((rg, i) => { const k = ((t - T.presence) * 0.7 + i / 3) % 1; rg.visible = t > T.presence; rg.position.set(d8.x, 3.55 + k * 0.2, d8.z); rg.scale.setScalar(0.6 + k * 3.2); rg.material.opacity = (1 - k) * 0.9; });
    icons.forEach((b, i) => {
      const k = seg(t, iconT[i], iconT[i] + 0.35, E.outBack);
      const a = t * 0.9 + (i / 3) * Math.PI * 2;
      b.visible = k > 0.001; b.scale.setScalar(Math.max(0.001, k));
      b.position.set(d8.x + Math.cos(a) * 1.55, 1.9 + i * 0.5 + Math.sin(t * 2 + i) * 0.08, d8.z + Math.sin(a) * 1.55);
      b.quaternion.copy(camera.quaternion);
    });
    // Cámara
    const pf = pawn.position;
    let p, tg;
    if (t < T.plan - 0.1) {
      p = key(t, [[34.6, [3.0, 2.4, 9.0]], [36.3, [2.2, 1.9, 7.8], E.inOutSine], [37.0, [1.6, 1.7, 6.6], E.inOut], [37.85, [1.4, 1.8, 6.4], E.inOutSine]]);
      tg = key(t, [[34.6, [-0.4, 2.2, 1.0]], [36.3, [-0.4, 1.6, 2.0], E.inOutSine], [37.0, [-0.5, 1.1, 3.0], E.inOut], [37.85, [-0.5, 1.3, 3.0], E.inOutSine]]);
    } else if (t < T.glide) {
      const k = seg(t, T.plan - 0.1, T.plan + 1.0, E.inOut);
      p = [lerp(1.4, 2.4, k), lerp(1.8, 10.5, k), lerp(6.4, 7.6, k)]; tg = [lerp(-0.5, 0.6, k), lerp(1.3, 0, k), lerp(3.0, -0.4, k)];
    } else if (t < T.promo) {
      const k = seg(t, T.glide, T.glide + 0.5, E.inOut);
      p = [lerp(2.4, pf.x + 4.6, k), lerp(10.5, 5.0, k), lerp(7.6, pf.z + 3.6, k)]; tg = [lerp(0.6, pf.x + 0.4, k), lerp(0, 0.35, k), lerp(-0.4, pf.z + 0.3, k)];
    } else {
      p = key(t, [[T.promo, [d8.x + 6.2, 4.8, d8.z + 4.6]], [T.presence, [d8.x + 7.4, 4.2, d8.z + 3.6], E.inOut], [44.6, [d8.x + 7.9, 4.6, d8.z + 4.0], E.inOutSine], [45.4, [d8.x + 8.5, 6.4, d8.z + 6.0], E.inOut]]);
      tg = key(t, [[T.promo, [d8.x, 1.6, d8.z]], [T.presence, [d8.x + 0.4, 3.3, d8.z + 0.6], E.inOut], [44.6, [d8.x + 0.5, 3.4, d8.z + 0.8], E.inOutSine], [45.4, [d8.x + 0.6, 3.0, d8.z + 1.4], E.inOut]]);
    }
    const [sx, sy] = shake(t, T.bounce, 0.05, 0.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]); camera.lookAt(...tg);
    camera.fov = 50; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.45, envI: 0.6 };
}
