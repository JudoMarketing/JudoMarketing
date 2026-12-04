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
function gearLabel(txt, r, color) {
  const tex = textTex(txt, { w: 512, h: 512, size: txt.length > 4 ? 80 : 170, color: "#ffffff", bg: color, radius: 256 });
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
}
function rack(len, pitch) {
  const g = new THREE.Group();
  const m = mat("#9aa0ae", { r: 0.3, m: 0.85 });
  g.add(at(mesh(G.box(0.22, len, 0.3, 0.04), m), 0, -len / 2, 0));
  for (let y = -pitch / 2; y > -len + 0.1; y -= pitch) g.add(at(mesh(G.box(0.16, pitch * 0.45, 0.28, 0.03), m), 0.17, y, 0));
  return g;
}

export async function gigantes(ctx) {
  const { scene, camera } = stage({ top: "#5d8cff", bottom: "#ffd6ea", fog: "#f3dcf0", fogNear: 18, fogFar: 46, keyColor: "#fff1dc", key: 2.8, keyPos: [4, 10, -3], rimColor: "#ffb3d9", rim: 0.9, rimPos: [-5, 3, 6], hemiTop: "#cfe0ff", hemiBottom: "#6b8a4a", hemi: 0.8, shadowSize: 8 });
  // Isla flotante
  scene.add(at(mesh(G.cyl(6, 6, 0.5, 64), mat("#86d46e", { r: 0.85 })), 0, -0.25, 0));
  const under = at(mesh(new THREE.ConeGeometry(6, 5, 48), mat("#9a6a44", { r: 0.9 })), 0, -3.0, 0); under.rotation.x = Math.PI; scene.add(under);
  const r = prng(55);
  for (let i = 0; i < 9; i++) { const c = cloud(60 + i, 0.9 + r() * 0.8); c.position.set((r() - 0.5) * 30, 2 + r() * 10, -12 - r() * 14); scene.add(c); }
  for (let i = 0; i < 4; i++) { const c = cloud(80 + i, 0.6); c.position.set(-6 + i * 4, -1.5 - r(), 4 - r() * 3); scene.add(c); }
  // Lugares ocupados (casas, estanque, torre, plataforma, engranajes): ahí no va un árbol.
  const ocupado = decoGigantes(scene).concat([[1.6, -2.4, 2.1], [-1.05, 0.7, 2.0], [1.6, 0.9, 1.4]]);
  const libre = (x, z) => ocupado.every(([ox, oz, or]) => Math.hypot(x - ox, z - oz) > or + 0.45);
  for (let i = 0; i < 16; i++) { const tr = at(new THREE.Group(), (r() - 0.5) * 10, 0, (r() - 0.5) * 8); if ((Math.abs(tr.position.x) < 3.2 && tr.position.z > -3) || !libre(tr.position.x, tr.position.z)) continue; ocupado.push([tr.position.x, tr.position.z, 0.4]); tr.add(at(mesh(G.cyl(0.06, 0.08, 0.5, 8), mat("#7a4a2a")), 0, 0.25, 0)); tr.add(at(mesh(G.sph(0.32, 16), mat("#4fb05a", { r: 0.8 })), 0, 0.7, 0)); scene.add(tr); }
  // Plataforma que va a subir, con la tienda pequeña y la mediana.
  const lift = at(new THREE.Group(), -1.05, 0, 0.7); scene.add(lift);
  lift.add(at(mesh(G.box(3.0, 0.22, 2.2, 0.06), mat("#e8dcff", { r: 0.6 })), 0, 0.11, 0));
  const shop = tienda({ sign: "OPEN", lit: 0.1 }); shop.scale.setScalar(0.72); at(shop, -0.85, 0.22, 0.1); lift.add(shop);
  const cafe = tienda({ sign: "CAFÉ", w: 1.6, h: 2.1, wall: "#ffd9b8", aw1: "#ff5a1f", signBg: "#ff5a1f", lit: 0.6 }); cafe.scale.setScalar(0.72); at(cafe, 0.2, 0.22, -0.05); lift.add(cafe);
  const shopLight = new THREE.PointLight("#ffc46a", 0, 3, 1.8); shopLight.position.set(-0.85, 0.8, 0.9); lift.add(shopLight);
  const pitch = 0.42;
  const rk = rack(7.1, pitch); at(rk, 1.62, 2.6, 0.2); lift.add(rk);
  // Ranura en el suelo por donde sale la cremallera.
  scene.add(at(mesh(G.box(0.42, 0.03, 0.5, 0.01), mat("#2a2420", { r: 0.9 }), false), -1.05 + 1.62, 0.015, 0.9));
  // El gigante
  const tower = torre({ h: 10, w: 2.6, d: 2.6 }); at(tower, 1.6, 0, -2.4); scene.add(tower);
  // Engranajes: tecnología (morado), IA (negro) y estrategia (plata).
  const gearDef = [
    { txt: "TECH", r: 0.85, teeth: 12, m: mat(C.purple, { r: 0.35, m: 0.45 }), lab: "#5a1fd0", at: 30.1 },
    { txt: "AI", r: 0.64, teeth: 9, m: mat("#1b1928", { r: 0.3, m: 0.6 }), lab: "#12111d", at: 30.85 },
    { txt: "STRATEGY", r: 1.06, teeth: 15, m: mat("#c9ccd6", { r: 0.22, m: 0.9 }), lab: "#6b7080", at: 31.85 },
  ];
  // Posiciones que encajan: el primero toca la cremallera.
  const c0 = new THREE.Vector3(-1.05 + 1.62 + 0.17 + 0.85 * 0.93, 1.45, 0.9);
  const c1 = c0.clone().add(new THREE.Vector3(Math.cos(0.75), Math.sin(0.75), 0).multiplyScalar(0.91 * (0.85 + 0.64)));
  const c2 = c1.clone().add(new THREE.Vector3(Math.cos(2.0), Math.sin(2.0), 0).multiplyScalar(0.91 * (0.64 + 1.06)));
  const centers = [c0, c1, c2];
  const gears = gearDef.map((d, i) => {
    const g = new THREE.Group();
    const wheel = mesh(gearGeo(d.r, d.teeth, 0.28, 0.16), d.m); g.add(wheel);
    const lab = gearLabel(d.txt, d.r * 0.62, d.lab); lab.position.z = 0.19; g.add(lab);
    const ax = at(mesh(G.cyl(0.08, 0.08, 0.5, 12), mat("#2a2735", { m: 0.7, r: 0.3 })), 0, 0, -0.2); ax.rotation.x = Math.PI / 2; g.add(ax);
    g.position.copy(centers[i]); scene.add(g);
    g.userData = { wheel, d };
    return g;
  });
  const glow = sparkles(40, "#d7b8ff", 0.12, 71); scene.add(glow);
  const dust = dustPuff(16, "#c9b49a", 5); scene.add(dust);

  const T = { lights: 24.1, cafe: 26.5, rise: 27.75, spin: 32.4, top: 34.3 };
  function update(t) {
    // Luces de la tienda y café que aparece
    const lk = seg(t, T.lights, T.lights + 0.4);
    shop.userData.win.emissiveIntensity = 0.1 + lk * 1.1;
    shopLight.intensity = lk * 2.2;
    shop.userData.awning.rotation.x = 0.35 + Math.sin(t * 3) * 0.03;
    const ck = seg(t, T.cafe, T.cafe + 0.55, E.outBack);
    cafe.scale.set(0.72 * Math.max(0.001, ck), 0.72 * Math.max(0.001, ck), 0.72 * Math.max(0.001, ck));
    cafe.visible = ck > 0.001;
    // El gigante sube con temblor
    const tk = seg(t, T.rise, T.rise + 1.2, E.out);
    tower.position.y = lerp(-12.5, 0, tk);
    dust.position.set(1.6, 0.2, -1.0); dust.update(clamp((t - T.rise - 0.2) / 1.4), 3.2);
    // Engranajes que entran girando y luego mueven la cremallera
    const sp = Math.max(0, t - T.spin);
    const w0 = -(sp * sp * 0.9 + sp * 0.6);
    gears.forEach((g, i) => {
      const d = g.userData.d;
      const k = seg(t, d.at, d.at + 0.6, E.outBack);
      g.visible = t > d.at;
      g.scale.setScalar(Math.max(0.001, k));
      g.position.set(centers[i].x + (1 - k) * 3, centers[i].y + (1 - k) * 2, centers[i].z + (1 - k) * 2);
      const intro = (1 - k) * 4 * (i % 2 ? 1 : -1);
      const ratio = i === 0 ? 1 : i === 1 ? -12 / 9 : (12 / 9) * (9 / 15);
      g.userData.wheel.rotation.z = intro + w0 * ratio + (i === 1 ? Math.PI / 9 : 0);
    });
    const rise = Math.min(-w0 * 0.85 * 0.91, 3.6);
    lift.position.y = rise;
    rk.position.y = lerp(-4.8, 2.6, seg(t, 28.9, 29.5, E.out));
    rk.visible = t > 28.9;
    // brillo morado cuando arranca
    const gp = glow.geometry.attributes.position;
    glow.userData.seeds.forEach((s, i) => {
      const c = centers[i % 3];
      const k = ((t - T.spin) * 0.8 + s[3]) % 1;
      const a = s[0] * Math.PI * 2 + t;
      gp.setXYZ(i, c.x + Math.cos(a) * (0.9 + k), c.y + Math.sin(a) * (0.9 + k) + k * 0.4, c.z + 0.2);
    });
    gp.needsUpdate = true;
    glow.material.opacity = seg(t, T.spin, T.spin + 0.3) * 0.9;
    // Cámara. Desde las 30.0 los engranajes quedan en la mitad de arriba del
    // cuadro, por encima de la banda de subtítulos (antes TECH y STRATEGY
    // quedaban detrás del texto); las tiendas suben hacia ellos.
    const p = key(t, [[22.4, [-1.2, 1.3, 4.4]], [24.0, [-0.9, 1.8, 6.2], E.inOut], [26.4, [0.0, 2.2, 7.8], E.inOutSine], [27.7, [1.0, 1.5, 9.0], E.inOut], [29.0, [0.6, 1.7, 11.0], E.inOut], [30.0, [0.9, 1.2, 11.4], E.inOut], [32.3, [1.0, 1.25, 11.2], E.inOutSine], [34.6, [0.3, 1.4, 12.0], E.inOut]]);
    const tg = key(t, [[22.4, [-1.9, 0.75, 0.8]], [24.0, [-1.5, 0.9, 0.7], E.inOut], [26.4, [-0.9, 1.0, 0.6], E.inOutSine], [27.7, [0.3, 2.6, -1.0], E.inOut], [29.0, [0.4, 4.2, -1.4], E.inOut], [30.0, [0.4, 0.9, 0.0], E.inOut], [32.3, [0.3, 0.9, 0.3], E.inOutSine], [34.6, [0.2, 1.0, 0.2], E.inOut]]);
    const [sx, sy] = shake(t, T.rise, 0.06, 1.3);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(...tg);
    camera.fov = key(t, [[22.4, 44], [24.0, 48], [27.7, 52], [29.0, 56], [32.3, 54], [34.6, 54]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.45, envI: 0.6 };
}
