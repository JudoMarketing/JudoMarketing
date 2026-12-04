// Escenas 4 y 5: el dojo (14.8 a 22.4 s) y las tiendas contra el gigante (22.4 a 34.6 s).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, dustPuff, shake, blinkAt, text3d, walk, gearGeo, cloud, tienda, torre, tuboLuz } from "./kit.js";
import { logo3d } from "./esc-a.js";
import { decoDojo, decoGigantes } from "./ambientes.js";

function judoka(belt, gi, scale, o = {}) {
  const t = toy({ shirt: gi, pants: gi, shoes: o.feet ?? "#c98f62", belt, gi: belt, hair: o.hair ?? "short", skin: o.skin ?? "#c98f62", skin2: o.skin2 ?? "#b57a4c", hairColor: o.hairColor });
  t.scale.setScalar(scale);
  return t;
}

export async function dojo(ctx) {
  const { scene, camera } = stage({ top: "#1d120c", bottom: "#3b2416", fog: "#2a1a10", fogNear: 10, fogFar: 26, keyColor: "#ffe0b8", key: 2.6, keyPos: [2, 9, 4], rimColor: "#a77bff", rim: 1.6, rimPos: [-5, 4, -4], hemiTop: "#ffd9b0", hemiBottom: "#3a2414", hemi: 0.5, shadowSize: 6 });
  // Tatami: borde verde claro y área de combate morada (color de la marca).
  const r = prng(17);
  const matA = mat("#cfc88f", { r: 0.85 }), matB = mat("#bdb67b", { r: 0.85 }), matP = mat("#6c3fd6", { r: 0.75 }), matP2 = mat("#5f35c4", { r: 0.75 });
  for (let i = -5; i <= 5; i++) for (let j = -4; j <= 3; j++) {
    const inside = Math.abs(i) <= 2 && j >= -2 && j <= 1;
    const tm = at(mesh(G.box(0.98, 0.16, 0.98, 0.05), inside ? ((i + j) % 2 ? matP : matP2) : (i + j) % 2 ? matA : matB), i * 1.0, -0.08, j * 1.0 + 0.5);
    scene.add(tm);
  }
  // Paredes de madera con shoji
  const woodM = mat("#7a4a2a", { r: 0.6 }), paperM = new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffcf8f", emissiveIntensity: 0.55, roughness: 0.9 });
  scene.add(at(mesh(G.box(12, 6, 0.3, 0.05), woodM), 0, 3, -3.8));
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const p = at(new THREE.Group(), i * 2.0, 2.3, -3.6); scene.add(p);
    p.add(mesh(G.box(1.6, 2.6, 0.05, 0.02), paperM));
    for (let k = -1; k <= 1; k++) p.add(at(mesh(G.box(0.05, 2.6, 0.08, 0.01), woodM), k * 0.53, 0, 0.03));
    for (let k = -2; k <= 2; k++) p.add(at(mesh(G.box(1.6, 0.05, 0.08, 0.01), woodM), 0, k * 0.52, 0.03));
  }
  // Estandarte con el logo
  const ban = at(new THREE.Group(), 0, 3.2, -3.55); scene.add(ban);
  ban.add(mesh(G.box(1.5, 2.6, 0.05, 0.02), mat("#2a1d4a", { r: 0.7 })));
  const lg = logo3d(ctx.logo, 1.2); lg.position.z = 0.06; lg.scale.setScalar(0.9); ban.add(lg);
  const rod = at(mesh(G.cyl(0.04, 0.04, 1.8, 8), woodM), 0, 1.35, 0.05); rod.rotation.z = Math.PI / 2; ban.add(rod);

  decoDojo(scene);
  // Judokas: el pequeño (cinturón morado) y el grande (judogi azul).
  const small = judoka(C.purple, "#f4f4f6", 1, { hair: "wavy", hairColor: "#231710" });
  at(small, -0.6, 0, 0.6); small.rotation.y = Math.PI / 2; scene.add(small);
  const bigRoot = at(new THREE.Group(), 1.9, 0, 0.6); bigRoot.rotation.y = -Math.PI / 2; scene.add(bigRoot);
  const flip = at(new THREE.Group(), 0, 1.0, 0); bigRoot.add(flip);
  const big = judoka("#141414", "#2f5fd0", 1.45, { skin: "#e0b088", skin2: "#cf9a72" }); big.position.y = -1.0; flip.add(big);
  // "Why Judo?" en 3D
  const front = mat("#f3ecff", { r: 0.3 }), side = mat(C.purple, { r: 0.4, m: 0.2 });
  const why = text3d(ctx.font, "Why", { size: 0.9, depth: 0.35, mat: front, side });
  const judoT = text3d(ctx.font, "Judo?", { size: 0.9, depth: 0.35, mat: mat(C.lilac, { r: 0.3, emissive: "#7b2dff", ei: 0.25 }), side });
  const title = at(new THREE.Group(), 0, 4.1, 0.6); scene.add(title);
  title.add(at(why, 0, 0.6, 0), at(judoT, 0, -0.55, 0));
  // Flecha de impulso
  const arrow = tuboLuz([new THREE.Vector3(1.7, 1.7, 0.6), new THREE.Vector3(0.5, 3.0, 0.0), new THREE.Vector3(-0.8, 5.0, -0.9), new THREE.Vector3(-2.6, 3.8, -0.5), new THREE.Vector3(-3.6, 1.3, 0.6)], C.lilac, 0.05);
  scene.add(arrow);
  const ring = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(2), transparent: true }), false);
  ring.rotation.x = Math.PI / 2; scene.add(ring);
  const dust = dustPuff(14, "#e8dcc0", 91); scene.add(dust);
  const sp = sparkles(30, "#e6d4ff", 0.1, 5); scene.add(sp);

  const T = { title: 15.05, out: 15.95, flex: 16.45, charge: 18.35, pivot: 19.0, contact: 19.3, land: 20.85 };
  const LX = -3.9; // donde cae el grande: lejos de los pies del pequeño
  function update(t) {
    // Título
    const tin = seg(t, T.title, T.title + 0.55, E.outBounce);
    const tout = seg(t, T.out, T.out + 0.5, E.in);
    title.position.set(0, lerp(7.5, 4.1, tin) + tout * 4, 0.6 - tout * 1.5);
    title.rotation.x = lerp(-0.6, 0, tin) - tout * 0.4;
    why.rotation.y = Math.sin(t * 2.1) * 0.08; judoT.rotation.y = Math.sin(t * 2.1 + 1) * 0.08;
    title.visible = t < T.out + 0.5;
    // Pequeño: saludo, guardia, giro y proyección.
    const bow = Math.sin(clamp((t - 15.1) / 0.9) * Math.PI) * 0.55;
    const guard = seg(t, 15.9, 16.3);
    const bob = Math.sin(t * 6) * 0.03 * guard;
    const turn = seg(t, T.pivot, T.contact + 0.05, E.inOut);
    const throwK = seg(t, T.contact - 0.1, 19.8, E.inOutSine) * (1 - seg(t, 20.9, 21.5));
    const bow2 = Math.sin(clamp((t - 21.55) / 0.8) * Math.PI) * 0.45;
    small.rotation.y = lerp(Math.PI / 2, -Math.PI / 2 + 0.2, turn);
    small.position.x = -0.6 + turn * 0.25 - seg(t, 20.9, 21.5) * 0.3;
    small.pose({
      bend: bow + guard * 0.15 + throwK * 0.2 + bow2, nod: -guard * 0.1 - throwK * 0.35,
      shLx: -guard * 0.9 - throwK * 1.75, shRx: -guard * 0.9 - throwK * 1.55, shLz: guard * 0.2 + throwK * 0.35, shRz: guard * 0.2 + throwK * 0.15,
      elL: -0.4 - guard * 0.7 + throwK * 0.3, elR: -0.4 - guard * 0.7 + throwK * 0.2,
      hipL: -guard * 0.25 - throwK * 0.25, hipR: guard * 0.2 + throwK * 0.15, knL: guard * 0.35 + throwK * 0.45, knR: guard * 0.3 + throwK * 0.35,
      y: bob - throwK * 0.12, blink: blinkAt(t, 1), smile: 1 + seg(t, 21.0, 21.4) * 0.5, brow: -throwK * 0.03,
    });
    // Grande: saludo, se infla, carga y sale volando.
    const flex = seg(t, T.flex, T.flex + 0.35, E.outBack) * (1 - seg(t, 17.6, 18.0));
    const charging = t >= T.charge && t < T.contact;
    const chK = seg(t, T.charge, T.contact, E.in);
    const bx = lerp(1.9, 0.78, chK);
    const fly = t >= T.contact;
    // Vuela en arco por encima y por detrás del pequeño (z más atrás), sin tocarlo.
    const x = key(t, [[T.contact, 0.78], [19.95, -0.95, E.inOutSine], [20.6, -3.2, E.inOutSine], [T.land, LX, E.in]]);
    const y = key(t, [[T.contact, 1.0], [19.95, 4.9, E.out], [20.6, 3.3, E.inOutSine], [T.land, 0.36, E.in]]);
    const zArc = 0.6 - 1.65 * Math.sin(clamp((t - T.contact) / (T.land - T.contact)) * Math.PI);
    const rot = key(t, [[T.contact, 0], [19.95, Math.PI * 0.85, E.inOutSine], [20.6, Math.PI * 1.32, E.inOutSine], [T.land, Math.PI * 1.5, E.in]]);
    const bounce = t > T.land ? Math.sin(clamp((t - T.land) / 0.3) * Math.PI) * 0.08 : 0;
    bigRoot.position.set(fly ? x : bx, 0, fly ? zArc : 0.6);
    flip.position.y = fly ? y + bounce : 1.0;
    flip.rotation.x = fly ? rot : 0.18 * chK;
    const run = charging ? walk((t - T.charge) * 2.6, 1.3) : {};
    big.pose({
      bend: bow * 0.8 + (charging ? 0.25 : 0), nod: flex * -0.2,
      shLz: flex * 1.5, shRz: flex * 1.5, elL: -0.3 - flex * 1.8, elR: -0.3 - flex * 1.8,
      shLx: (run.shLx ?? 0) - (fly ? 1.2 : 0) - (charging ? 0.8 : 0), shRx: (run.shRx ?? 0) - (fly ? 1.0 : 0) - (charging ? 0.8 : 0),
      hipL: (run.hipL ?? 0) + (fly ? -0.5 : 0), hipR: (run.hipR ?? 0) + (fly ? 0.3 : 0), knL: (run.knL ?? 0) + (fly ? 0.4 : 0), knR: run.knR ?? 0,
      y: (run.y ?? 0) + Math.sin(clamp((t - T.flex) / 0.4) * Math.PI) * 0.06 * (t < 17.6 ? 1 : 0),
      blink: fly ? 0 : blinkAt(t, 3), brow: -0.05 + (fly ? 0.07 : 0), smile: fly ? 0.3 : 0.7, smileW: fly ? 0.7 : 1,
    });
    // Flecha, anillo de impacto, polvo y chispas
    arrow.reveal(seg(t, 18.7, 20.6, E.inOut));
    arrow.children.forEach((m) => { m.material.transparent = true; m.material.opacity = 1 - seg(t, 21.2, 21.8); });
    const ik = clamp((t - T.land) / 0.7);
    ring.visible = t > T.land && ik < 1;
    ring.position.set(LX + 1.0, 0.05, 0.6); ring.scale.setScalar(0.4 + E.out(ik) * 2.6); ring.material.opacity = 1 - ik;
    dust.position.set(LX + 1.0, 0.2, 0.6); dust.update(clamp((t - T.land) / 1.1), 1.8);
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => {
      const k = clamp((t - T.land - s[3] * 0.15) / 0.9);
      const a = s[0] * Math.PI * 2;
      ps.setXYZ(i, LX + 1.0 + Math.cos(a) * k * 2.2, 0.2 + s[1] * 1.6 * Math.sin(k * Math.PI), 0.6 + Math.sin(a) * k * 1.4);
    });
    ps.needsUpdate = true;
    sp.material.opacity = t > T.land ? 1 - clamp((t - T.land - 0.6) / 0.6) : 0;
    // Cámara
    const p = key(t, [[14.8, [0.6, 4.0, 9.6]], [16.0, [0.9, 3.0, 9.6], E.inOut], [18.3, [2.0, 2.2, 8.8], E.inOutSine], [19.3, [-0.4, 2.6, 9.0], E.inOut], [20.9, [-2.2, 2.4, 8.6], E.inOutSine], [22.4, [-1.6, 3.6, 9.0], E.inOut]]);
    const tg = key(t, [[14.8, [0.65, 3.3, 0.6]], [16.0, [0.65, 2.0, 0.6], E.inOut], [18.3, [0.7, 1.4, 0.6], E.inOutSine], [19.3, [-0.4, 2.8, 0.2], E.inOut], [20.9, [-1.8, 1.8, 0.4], E.inOutSine], [22.4, [-1.8, 0.9, 0.6], E.inOut]]);
    const [sx, sy] = shake(t, T.land, 0.12, 0.55);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(...tg);
    camera.fov = key(t, [[14.8, 52], [18.3, 50], [20.9, 46], [22.4, 50]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.55, envI: 0.45 };
}

// ---------- tiendas contra el gigante ----------
// Rehecha el 4 dic (pedido de Junior: «Leverage se ve muy washed y parece un
// pedazo de tierra flotante»): una ciudad de juguete que sigue hasta el
// horizonte, sol de lado con sombras largas y un cielo azul de verdad. Las
// tiendas van sobre una plataforma pegada al rascacielos; la cremallera está
// en la pared del gigante y los engranajes TECH, AI y STRATEGY van montados en
// la plataforma: cuando giran, la plataforma trepa por la cremallera.
function gearLabel(txt, r, o) {
  const tex = canvasTex(512, 512, (g, w) => {
    g.fillStyle = o.bg; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, Math.PI * 2); g.fill();
    g.lineWidth = 14; g.strokeStyle = o.ring; g.stroke();
    g.fillStyle = o.color; g.textAlign = "center"; g.textBaseline = "middle";
    const size = txt.length > 4 ? 92 : txt.length > 2 ? 132 : 190;
    g.font = `700 ${size}px Poppins`;
    g.fillText(txt, w / 2, w / 2 + size * 0.05);
  });
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
}
// Cremallera: barra con dientes del lado izquierdo (-x). Dientes en y0 + k·p.
function rack(len, p, y0) {
  const g = new THREE.Group();
  const m = mat("#9aa1b3", { r: 0.5, m: 0.6 }), tm = mat("#d0d5df", { r: 0.5, m: 0.6 });
  g.add(at(mesh(G.box(0.2, len, 0.3, 0.03), m), 0.08, len / 2, 0));
  for (let y = y0 - Math.floor(y0 / p) * p; y < len - 0.1; y += p) {
    const th = new THREE.Shape();
    th.moveTo(0, -p * 0.3); th.lineTo(-0.16, -p * 0.12); th.lineTo(-0.16, p * 0.12); th.lineTo(0, p * 0.3); th.closePath();
    const geo = new THREE.ExtrudeGeometry(th, { depth: 0.26, bevelEnabled: false }); geo.translate(0, 0, -0.13);
    g.add(at(mesh(geo, tm), 0, y, 0));
  }
  return g;
}
function ventanasTex(base, seed) {
  const r = prng(seed);
  return canvasTex(128, 256, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let y = 14; y < H - 12; y += 30) for (let x = 12; x < W - 12; x += 28) { c.fillStyle = r() > 0.8 ? "#ffd98a" : "rgba(20,24,40,0.55)"; c.fillRect(x, y, 16, 18); }
  });
}
function sueloTex() {
  // Manzana de 8 x 8: calle oscura, acera clara, pasto y un poco de plaza.
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#34333d"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#b8ae9f"; g.fillRect(56, 56, w - 112, h - 112);
    g.fillStyle = "#3f8a43"; g.fillRect(84, 84, w - 168, h - 168);
    g.fillStyle = "#357a3a"; for (let i = 0; i < 6; i++) g.fillRect(84, 84 + i * 58, w - 168, 24);
    // Senderos en cruz, fuente y canteros con flores (se ve vivido desde arriba).
    g.fillStyle = "#c9b99c"; g.fillRect(w / 2 - 14, 84, 28, h - 168); g.fillRect(84, h / 2 - 14, w - 168, 28);
    g.beginPath(); g.arc(w / 2, h / 2, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#4f8fd6"; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, Math.PI * 2); g.fill();
    const fl = ["#ff5a1f", "#ffd23f", "#c06bff", "#ffffff"];
    for (let i = 0; i < 4; i++) { const cx = i % 2 ? w * 0.68 : w * 0.32, cy = i < 2 ? h * 0.32 : h * 0.68; g.fillStyle = "#2c6a31"; g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 18; k++) { g.fillStyle = fl[(k + i) % 4]; g.beginPath(); g.arc(cx + Math.cos(k * 2.4) * (12 + k * 2), cy + Math.sin(k * 2.4) * (12 + k * 2), 5, 0, Math.PI * 2); g.fill(); } }
    g.strokeStyle = "#e9d27a"; g.lineWidth = 5; g.setLineDash([22, 18]);
    g.beginPath(); g.moveTo(0, 28); g.lineTo(w, 28); g.moveTo(28, 0); g.lineTo(28, h); g.stroke();
  }, { repeat: [40, 40] });
}

export async function gigantes(ctx) {
  const { scene, camera, key: sol } = stage({ top: "#1652d8", bottom: "#a9d4ff", fog: "#b4d6f6", fogNear: 26, fogFar: 80, keyColor: "#ffd9a6", key: 3.6, keyPos: [11, 7.5, 4], rimColor: "#8fb4ff", rim: 1.0, rimPos: [-7, 5, -5], hemiTop: "#b9cfff", hemiBottom: "#3a3346", hemi: 0.55, shadowSize: 11 });
  sol.target.position.set(-0.5, 2, -0.5);
  sol.shadow.camera.far = 50;
  const r = prng(55);
  // Suelo de ciudad continuo: llega al horizonte y la niebla lo funde.
  const suelo = mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: sueloTex(), roughness: 0.9 }), false);
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(4, 0, 4); scene.add(suelo);
  // Calle frente a las tiendas (oscura: queda detrás de los subtítulos).
  scene.add(at(mesh(G.box(40, 0.02, 3.2, 0.005), mat("#2e2d36", { r: 0.9 }), false), 0, 0.01, 3.4));
  for (let x = -18; x < 18; x += 1.6) scene.add(at(mesh(G.box(0.8, 0.025, 0.09, 0.005), mat("#e9d27a", { r: 0.8 }), false), x, 0.012, 3.4));
  scene.add(at(mesh(G.box(40, 0.08, 0.7, 0.02), mat("#6f6a70", { r: 0.85 })), 0, 0.04, 2.0));
  // Ciudad: edificios que llenan el fondo hasta la niebla (nada flotando).
  const colores = ["#c4553b", "#3a5cb8", "#c98f22", "#5a3db0", "#2b8a74", "#8c8274", "#a3374f"];
  const texs = colores.map((c, i) => ventanasTex(c, 90 + i));
  for (let i = 0; i < 140; i++) {
    const x = (r() - 0.5) * 90, z = -6 - r() * 60;
    const lateral = Math.abs(x) > 7.5;
    if (!lateral && z > -7) continue;
    const h = 1.5 + r() * (Math.abs(x) < 12 && z > -20 ? 4.5 : 9), w = 1.4 + r() * 2.2, d = 1.4 + r() * 2;
    const b = at(mesh(G.box(w, h, d, 0.06), new THREE.MeshStandardMaterial({ map: texs[i % texs.length], roughness: 0.75 })), x, h / 2, z);
    scene.add(b);
  }
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1, x = s * (7 + r() * 9), z = 3 - r() * 9;
    const h = 1.2 + r() * 3, w = 1.6 + r() * 1.6;
    scene.add(at(mesh(G.box(w, h, w, 0.06), new THREE.MeshStandardMaterial({ map: texs[(i + 3) % texs.length], roughness: 0.75 })), x, h / 2, z));
  }
  // Árboles y faroles en la acera (lejos de la plataforma y de la torre).
  const troncoM = mat("#6a4226", { r: 0.8 }), copaM = mat("#3f8f45", { r: 0.8 }), copa2 = mat("#57a64a", { r: 0.8 });
  for (const x of [-6.2, -4.9, 4.6, 6.0, 7.6, -7.8]) {
    const tr = at(new THREE.Group(), x, 0, 2.0); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.07, 0.1, 0.7, 8), troncoM), 0, 0.35, 0));
    tr.add(at(mesh(G.sph(0.42, 16), x > 0 ? copaM : copa2), 0, 0.95, 0));
  }
  // Acera de enfrente con arbolitos y dos autos de juguete que pasan.
  scene.add(at(mesh(G.box(40, 0.08, 0.7, 0.02), mat("#6f6a70", { r: 0.85 })), 0, 0.04, 5.35));
  for (const x of [-9, -7.4, -5.8, 4.2, 5.8, 7.4]) {
    const tr = at(new THREE.Group(), x, 0.08, 5.35); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.05, 0.07, 0.45, 8), troncoM), 0, 0.22, 0));
    tr.add(at(mesh(G.sph(0.3, 14), x > 1 ? copaM : copa2), 0, 0.62, 0));
  }
  function auto(color) {
    const g = new THREE.Group();
    g.add(at(mesh(G.box(0.95, 0.26, 0.46, 0.08), mat(color, { r: 0.5 })), 0, 0.22, 0));
    g.add(at(mesh(G.box(0.52, 0.2, 0.42, 0.07), mat("#e8eef7", { r: 0.5 })), -0.06, 0.43, 0));
    const ruedas = [];
    for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) { const w = at(mesh(G.cyl(0.11, 0.11, 0.08, 14), mat("#1b1928", { r: 0.7 })), x, 0.11, z); w.rotation.x = Math.PI / 2; g.add(w); ruedas.push(w); }
    g.userData.ruedas = ruedas;
    return g;
  }
  const autos = [[auto("#e63946"), 2.6, 1, -12, 2.6], [auto("#3b82f6"), 4.2, -1, 9, 2.2]].map(([a, z, dir, x0, v]) => { a.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(a); return { a, z, dir, x0, v }; });
  for (let i = 0; i < 9; i++) { const c = cloud(60 + i, 1.2 + r() * 0.9); c.position.set((r() - 0.5) * 50, 13 + r() * 7, -30 - r() * 14); scene.add(c); }

  // El gigante: rascacielos oscuro con la cremallera en su pared izquierda.
  const TX = 2.4, TZ = -1.2;
  const tower = torre({ h: 10, w: 2.6, d: 2.6, color: "#232a3c" }); at(tower, TX, 0, TZ); scene.add(tower);
  // Engranajes: radio de paso 0.91·r; paso de los dientes ≈ 0.405.
  const RP = (rr) => rr * 0.91;
  const gearDef = [
    { txt: "TECH", r: 0.85, teeth: 12, m: mat("#6a2ae0", { r: 0.5, m: 0.3 }), lab: { bg: "#5a1fd0", ring: "#c9a5ff", color: "#ffffff" }, at: 29.45 },
    { txt: "AI", r: 0.64, teeth: 9, m: mat("#2c2a3e", { r: 0.5, m: 0.4 }), lab: { bg: "#12111d", ring: "#c9a5ff", color: "#ffffff" }, at: 30.3 },
    { txt: "STRATEGY", r: 1.06, teeth: 15, m: mat("#aeb3c0", { r: 0.5, m: 0.75 }), lab: { bg: "#e7e9ef", ring: "#5b6070", color: "#1b1928" }, at: 31.7 },
  ];
  const PITCH = (2 * Math.PI * RP(0.85)) / 12;
  // Plataforma (ascensor) con las tiendas, el mástil y los engranajes.
  const lift = new THREE.Group(); scene.add(lift);
  const GZ = -0.35; // plano de los engranajes y de la cremallera
  const RACKX = TX - 1.3 - 0.16; // punta de los dientes de la cremallera: x = RACKX - 0.16
  const xPaso = RACKX - 0.08;
  const DH = 0.6; // alto de la plataforma (caja oscura)
  const c0 = new THREE.Vector3(xPaso - RP(0.85), DH + 0.92, GZ);
  const a1 = 1.9, a2 = 1.6;
  const c1 = c0.clone().add(new THREE.Vector3(Math.cos(a1), Math.sin(a1), 0).multiplyScalar(RP(0.85) + RP(0.64)));
  const c2 = c1.clone().add(new THREE.Vector3(Math.cos(a2), Math.sin(a2), 0).multiplyScalar(RP(0.64) + RP(1.06)));
  const centers = [c0, c1, c2];
  const rk = rack(10, PITCH, c0.y); at(rk, RACKX - TX, 0, GZ - TZ); tower.add(rk);
  const deckM = mat("#2b2738", { r: 0.6, m: 0.2 });
  lift.add(at(mesh(G.box(4.6, DH, 2.3, 0.06), deckM), -1.75, DH / 2, 0.35));
  lift.add(at(mesh(G.box(4.5, 0.04, 2.2, 0.02), mat("#8a6446", { r: 0.75 })), -1.75, DH + 0.01, 0.35));
  // Franja de aviso amarilla en el borde (se lee como plataforma que se mueve).
  lift.add(at(mesh(G.box(4.62, 0.08, 0.02, 0.01), mat("#e2b33c", { r: 0.55 })), -1.75, DH - 0.12, 1.51));
  // Baranda delantera baja (no tapa las tiendas).
  const barM = mat("#e2b33c", { r: 0.5, m: 0.3 });
  lift.add(at(mesh(G.box(4.5, 0.05, 0.05, 0.02), barM), -1.75, DH + 0.27, 1.42));
  for (let x = -3.9; x <= 0.4; x += 0.6) lift.add(at(mesh(G.cyl(0.025, 0.025, 0.26, 6), barM), x, DH + 0.14, 1.42));
  // Mástil de acero amarillo: dos postes y travesaños donde van los ejes de los
  // engranajes, con guías que abrazan la cremallera. Sale de la plataforma
  // justo antes de que llegue TECH.
  const mast = new THREE.Group(); mast.position.y = DH; lift.add(mast);
  const mastM = mat("#e2b33c", { r: 0.55, m: 0.3 }), MZ = GZ - 0.34;
  const altoM = c2.y + 0.4 - DH;
  for (const x of [-1.5, 0.62]) mast.add(at(mesh(G.box(0.16, altoM, 0.16, 0.03), mastM), x, altoM / 2, MZ));
  for (const c of centers) mast.add(at(mesh(G.box(2.28, 0.16, 0.14, 0.03), mastM), -0.44, c.y - DH, MZ));
  for (const [ya, yb] of [[0, c0.y - DH], [c0.y - DH, c1.y - DH], [c1.y - DH, c2.y - DH]]) {
    const d = mesh(G.box(0.08, Math.hypot(2.12, yb - ya), 0.08, 0.02), mastM); d.position.set(-0.44, (ya + yb) / 2, MZ - 0.02); d.rotation.z = Math.atan2(2.12, yb - ya); mast.add(d);
  }
  for (const y of [0.2, altoM - 0.2]) mast.add(at(mesh(G.box(0.4, 0.3, 0.46, 0.05), mastM), RACKX - 0.02, y, GZ));
  mast.add(at(mesh(G.box(0.6, 0.12, 0.2, 0.02), mastM), RACKX - 0.32, 0.2, MZ + 0.1));
  const shop = tienda({ sign: "OPEN", lit: 0.05 }); shop.scale.setScalar(0.72); at(shop, -3.15, DH + 0.02, 0.55); lift.add(shop);
  const cafe = tienda({ sign: "CAFÉ", w: 1.6, h: 2.1, wall: "#ffd9b8", aw1: "#ff5a1f", signBg: "#ff5a1f", lit: 0.6 }); cafe.scale.setScalar(0.72); at(cafe, -1.75, DH + 0.02, 0.45); lift.add(cafe);
  const shopLight = new THREE.PointLight("#ffc46a", 0, 3, 1.8); shopLight.position.set(-3.0, DH + 0.6, 1.4); lift.add(shopLight);
  // La dueña de la tienda: más chica que su tienda.
  const duena = toy({ shirt: "#ff5a1f", pants: "#2b2f3a", hair: "tufts", hairColor: "#2a1a12", apron: "#f3e6d6", skin: "#c98b5c" });
  duena.scale.setScalar(0.34); at(duena, -2.55, DH + 0.02, 1.15); lift.add(duena);
  const gears = gearDef.map((d, i) => {
    const g = new THREE.Group();
    const wheel = mesh(gearGeo(d.r, d.teeth, 0.28, 0.16), d.m); g.add(wheel);
    const lab = gearLabel(d.txt, d.r * 0.64, d.lab); lab.position.z = 0.19; g.add(lab);
    const ax = at(mesh(G.cyl(0.09, 0.09, 0.42, 12), mat("#e2b33c", { m: 0.3, r: 0.5 })), 0, 0, -0.18); ax.rotation.x = Math.PI / 2; g.add(ax);
    g.position.copy(centers[i]); lift.add(g);
    g.userData = { wheel, d };
    return g;
  });
  // Fases para que los dientes engranen (punta contra valle).
  const fase = (ang, rot, n) => { const f = ((ang - rot) / ((2 * Math.PI) / n)) % 1; return f < 0 ? f + 1 : f; };
  const rot0 = [-0.875 * ((2 * Math.PI) / 12)];
  { const f = fase(a1, rot0[0], 12); const gph = ((0.25 - f) % 1 + 1) % 1; rot0[1] = a1 + Math.PI - gph * ((2 * Math.PI) / 9); }
  { const f = fase(a2, rot0[1], 9); const gph = ((0.25 - f) % 1 + 1) % 1; rot0[2] = a2 + Math.PI - gph * ((2 * Math.PI) / 15); }
  const glow = sparkles(30, "#d7b8ff", 0.1, 71); scene.add(glow);
  const dust = dustPuff(18, "#cdbda6", 5); scene.add(dust);
  const chispas = sparkles(24, "#ffe08a", 0.09, 72); scene.add(chispas);

  const T = { lights: 24.1, wave: 26.1, cafe: 26.6, rise: 27.6, giants: 28.8, spin: 32.55 };
  function update(t) {
    // Cámara primero (todo lo demás la puede usar). Sube junto con la plataforma.
    const sp = Math.max(0, t - T.spin);
    const rise = Math.min(sp * sp * 0.75 + sp * 0.35, 4.4);
    const p = key(t, [[22.4, [-3.0, 1.6, 5.2]], [24.0, [-2.8, 1.7, 5.8], E.inOut], [26.3, [-2.2, 1.9, 6.8], E.inOutSine],
      [27.5, [-1.6, 1.5, 8.2], E.inOut], [28.8, [-1.9, 1.3, 9.0], E.inOut], [29.5, [-1.3, 2.2, 11.6], E.inOut], [32.5, [-1.15, 2.25, 11.3], E.inOutSine],
      [34.6, [-2.0, 2.0, 8.8], E.inOut]]);
    const tg = key(t, [[22.4, [-3.0, 0.55, 0.9]], [24.0, [-2.85, 0.55, 0.9], E.inOut], [26.3, [-2.4, 0.6, 0.8], E.inOutSine],
      [27.5, [-0.5, 1.0, -0.6], E.inOut], [28.8, [0.1, 1.4, -0.8], E.inOut], [29.5, [-1.45, 0.95, -0.2], E.inOut], [32.5, [-1.45, 0.95, -0.2], E.inOutSine],
      [34.6, [-1.75, 1.3, -0.2], E.inOut]]);
    const [sx, sy] = shake(t, T.rise + 0.1, 0.06, 1.4);
    camera.position.set(p[0] + sx, p[1] + sy + rise, p[2]);
    camera.lookAt(tg[0], tg[1] + rise, tg[2]);
    camera.fov = key(t, [[22.4, 44], [26.3, 46], [27.5, 52], [28.8, 58], [29.5, 50]]);
    camera.updateProjectionMatrix();

    autos.forEach(({ a, z, dir, x0, v }) => {
      const x = x0 + dir * (t - 22.4) * v;
      a.position.set(x, 0.02 + Math.abs(Math.sin(x * 3)) * 0.01, z);
      a.userData.ruedas.forEach((w) => { w.rotation.y = -x * 9; });
    });
    // Luces de la tienda y café que aparece
    const lk = seg(t, T.lights, T.lights + 0.4);
    shop.userData.win.emissiveIntensity = 0.05 + lk * 0.8;
    shopLight.intensity = lk * 1.6;
    shop.userData.awning.rotation.x = 0.35 + Math.sin(t * 3) * 0.03;
    const ck = seg(t, T.cafe, T.cafe + 0.55, E.outBack);
    cafe.scale.setScalar(0.72 * Math.max(0.001, ck));
    cafe.visible = ck > 0.001;
    // La dueña: enciende el letrero (brazo arriba), saluda con «small» y se agarra al subir.
    const prende = Math.sin(clamp((t - (T.lights - 0.35)) / 0.8) * Math.PI);
    const saluda = seg(t, T.wave - 0.2, T.wave + 0.2) * (1 - seg(t, T.wave + 1.2, T.wave + 1.6));
    const mira = seg(t, T.rise, T.rise + 0.5) * (1 - seg(t, 29.2, 29.8));
    const agarra = seg(t, T.spin - 0.1, T.spin + 0.3);
    duena.rotation.y = lerp(-0.25, 0.5, mira) + prende * -0.6;
    duena.pose({
      shRx: -prende * 2.2 - saluda * 2.5 - agarra * 0.6, shRz: 0.12 + saluda * 0.5 + Math.sin(t * 12) * 0.25 * saluda, elR: -0.3 - saluda * 0.6 - prende * 0.4,
      shLx: -agarra * 0.6 + Math.sin(t * 2.2) * 0.05, elL: -0.3 - agarra * 0.5, nod: -mira * 0.5 + agarra * 0.1, bend: -mira * 0.1,
      knL: agarra * 0.25, knR: agarra * 0.25, hipL: -agarra * 0.2, hipR: -agarra * 0.2, y: -agarra * 0.03 + Math.abs(Math.sin(t * 4)) * 0.02 * saluda,
      blink: blinkAt(t, 2), smile: 1 - mira * 0.4 + agarra * 0.3, brow: mira * 0.03,
    });
    // El gigante sale del suelo con temblor y polvo
    const tk = seg(t, T.rise, T.giants, E.out);
    tower.position.y = lerp(-10.5, 0, tk);
    tower.visible = tk > 0.001;
    dust.position.set(TX, 0.15, TZ + 1.0); dust.update(clamp((t - T.rise) / 1.6), 3.4);
    // Engranajes: entran a su eje, engranan y suben la plataforma por la cremallera
    lift.position.y = rise;
    const mk = seg(t, 29.0, 29.4, E.outBack);
    mast.scale.y = Math.max(0.001, mk); mast.visible = mk > 0.001;
    const ang = -rise / RP(0.85);
    const ratios = [1, -RP(0.85) / RP(0.64), RP(0.85) / RP(1.06)];
    gears.forEach((g, i) => {
      const d = g.userData.d;
      const k = seg(t, d.at, d.at + 0.55, E.outBack);
      g.visible = t > d.at;
      g.scale.setScalar(Math.max(0.001, k));
      // Bajan desde arriba y un poco de frente, girando, y se calzan en su eje.
      const kk = seg(t, d.at, d.at + 0.55, E.out);
      g.position.set(centers[i].x, centers[i].y + (1 - kk) * 2.4, centers[i].z + (1 - kk) * 1.5);
      const intro = (1 - kk) * 3 * (i % 2 ? 1 : -1);
      const clic = t > d.at + 0.5 ? Math.sin(clamp((t - d.at - 0.5) / 0.25) * Math.PI) * 0.04 : 0;
      g.userData.wheel.rotation.z = rot0[i] + intro + ang * ratios[i] + clic;
    });
    // Chispas donde TECH muerde la cremallera
    const cp = chispas.geometry.attributes.position;
    chispas.userData.seeds.forEach((s, i) => {
      const k = ((t - T.spin) * 2.2 + s[3]) % 1;
      cp.setXYZ(i, xPaso + (s[0] - 0.7) * 0.6 * k, c0.y + rise + (s[1] - 0.5) * 0.4 - k * 0.6, GZ + 0.2 + s[2] * 0.3);
    });
    cp.needsUpdate = true;
    chispas.material.opacity = seg(t, T.spin + 0.1, T.spin + 0.3) * 0.9;
    const gp = glow.geometry.attributes.position;
    glow.userData.seeds.forEach((s, i) => {
      const c = centers[i % 3];
      const k = ((t - T.spin) * 0.8 + s[3]) % 1;
      const a = s[0] * Math.PI * 2 + t;
      gp.setXYZ(i, c.x + Math.cos(a) * (0.9 + k), c.y + rise + Math.sin(a) * (0.9 + k) + k * 0.4, c.z + 0.25);
    });
    gp.needsUpdate = true;
    glow.material.opacity = seg(t, T.spin, T.spin + 0.3) * 0.7;
  }
  return { scene, camera, update, bloom: 0.3, envI: 0.5 };
}
