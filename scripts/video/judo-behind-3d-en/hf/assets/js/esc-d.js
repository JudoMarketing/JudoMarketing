// Escenas 9 a 11: de cero (50.6 a 55.8 s), los escalones (55.8 a 63.0 s) y los engranajes con chat (63.0 a 69.8 s).
import * as THREE from "three";
import { decoTaller, decoEscalones, decoEngranajes } from "./ambientes.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, shake, blinkAt, walk, gearGeo, tienda, nut, bolt, coin, tuboLuz, roundRect, camoTex, cloud } from "./kit.js";

export function junior() {
  return toy({ hair: "wavy", beard: true, glasses: true, shirtMap: camoTex(7), pants: "#2a2d36", shoes: "#dcdce2", skin: "#c98f62", skin2: "#b87a4e" });
}
export function cliente() {
  return toy({ shirt: "#2fa36b", pants: "#3a3f4f", hair: "short", hairColor: "#5a3a22", skin: "#e0b088", skin2: "#cf9a72", apron: "#ff8a3d", shoes: "#3a2a20" });
}
function popSparks(n, color, seed) { return sparkles(n, color, 0.12, seed); }
function burstAt(sp, t, t0, c, rad = 1.2) {
  const ps = sp.geometry.attributes.position;
  sp.userData.seeds.forEach((s, i) => { const k = clamp((t - t0 - s[3] * 0.15) / 0.8); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; ps.setXYZ(i, c.x + Math.cos(a) * Math.cos(b) * k * rad, c.y + Math.sin(b) * k * rad + k * 0.3, c.z + Math.sin(a) * Math.cos(b) * k * rad * 0.6); });
  ps.needsUpdate = true;
  sp.material.opacity = t > t0 ? 1 - clamp((t - t0 - 0.4) / 0.5) : 0;
}

// ---------- manos vacías y se arma la tienda ----------
function mano(side) {
  const skin = mat("#e6b38a", { r: 0.6 });
  const g = new THREE.Group();
  const palm = mesh(G.box(1.0, 0.28, 1.05, 0.13), skin); g.add(palm);
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const j = at(new THREE.Group(), (-0.36 + i * 0.24) * side, 0.02, 0.5); g.add(j);
    const f = at(mesh(G.cap(0.1, 0.32 - Math.abs(i - 1.5) * 0.05, 10), skin), 0, 0, 0.22); f.rotation.x = Math.PI / 2; j.add(f);
    fingers.push(j);
  }
  const th = at(new THREE.Group(), 0.52 * side, 0.02, 0.05); g.add(th);
  const tm = at(mesh(G.cap(0.11, 0.3, 10), skin), 0.12 * side, 0, 0.12); tm.rotation.set(Math.PI / 2, 0, 0.9 * side); th.add(tm);
  const wrist = at(mesh(G.cap(0.36, 0.6, 14), mat("#3b82f6", { r: 0.6 })), 0, -0.05, -0.85); wrist.rotation.x = Math.PI / 2; wrist.scale.y = 0.75; g.add(wrist);
  g.userData = { fingers, th };
  return g;
}
function webTex() {
  return canvasTex(640, 420, (g, w, h) => {
    g.fillStyle = "#ffffff"; roundRect(g, 0, 0, w, h, 30); g.fill();
    g.fillStyle = "#ece8f6"; g.fillRect(0, 0, w, 54);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(34 + i * 30, 27, 9, 0, Math.PI * 2); g.fill(); });
    const gr = g.createLinearGradient(0, 70, w, 280); gr.addColorStop(0, "#7b2dff"); gr.addColorStop(1, "#c08bff");
    g.fillStyle = gr; roundRect(g, 24, 74, w - 48, 200, 20); g.fill();
    g.fillStyle = "#ffffff"; g.font = "700 44px Poppins"; g.fillText("Your Business", 54, 150);
    g.font = "600 24px Poppins"; g.fillText("Built for what you need", 54, 192);
    g.fillStyle = "#ffffff"; roundRect(g, 54, 214, 170, 44, 22); g.fill();
    g.fillStyle = "#7b2dff"; g.font = "700 22px Poppins"; g.fillText("Get started", 74, 244);
    for (let i = 0; i < 3; i++) { g.fillStyle = "#f1edf9"; roundRect(g, 24 + i * 200, 296, 184, 100, 16); g.fill(); g.fillStyle = "#c9b8f0"; roundRect(g, 44 + i * 200, 320, 90, 14, 7); g.fill(); g.fillStyle = "#e0d8f2"; roundRect(g, 44 + i * 200, 348, 130, 12, 6); g.fill(); }
  });
}

export async function deCero(ctx) {
  const { scene, camera } = stage({ top: "#261a46", bottom: "#4d3270", fog: "#33244f", fogNear: 14, fogFar: 40, keyColor: "#ffe6c8", key: 2.2, keyPos: [3, 8, 6], rimColor: "#b48cff", rim: 1.6, hemiTop: "#c9b8ff", hemiBottom: "#3a2450", hemi: 0.5, shadowSize: 5 });
  decoTaller(scene);
  const hands = at(new THREE.Group(), 0, 0, 0.4); scene.add(hands);
  const L = mano(-1), R = mano(1);
  at(L, -0.55, 0, 0); L.rotation.z = 0.12; at(R, 0.55, 0, 0); R.rotation.z = -0.12;
  hands.add(L, R);
  // Silueta punteada de lo que todavía no existe
  const ghost = tienda({ sign: "?", lit: 0 });
  ghost.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: "#a98be8", wireframe: true, transparent: true, opacity: 0.35 }); m.castShadow = false; } });
  ghost.scale.setScalar(0.55); at(ghost, 0, 0.18, 0.4); scene.add(ghost);
  // Junior de juguete al lado
  const jr = junior(); jr.scale.setScalar(0.62); at(jr, -1.95, -0.05, 0.9); jr.rotation.y = 0.9; scene.add(jr);
  scene.add(at(mesh(G.cyl(0.55, 0.62, 0.3, 32), mat("#7b2dff", { r: 0.4 })), -1.95, -0.62, 0.9));
  // Piezas: tuercas y tornillos que vuelan y luego se vuelven la tienda
  const r = prng(41);
  const parts = [];
  for (let i = 0; i < 8; i++) { const p = i % 2 ? nut(0.09, i % 4 === 1 ? C.purple : "#2a2735") : bolt(0.3); p.scale.setScalar(0.9); scene.add(p); parts.push({ p, seed: [r(), r(), r(), r()] }); }
  const shop = tienda({ sign: "OPEN", lit: 0.9 }); shop.scale.setScalar(0.55); at(shop, 0, 0.2, 0.4); scene.add(shop);
  const pieces = shop.children.map((m, i) => ({ m, base: m.position.clone(), rot: m.rotation.clone(), seed: [r(), r(), r()], i }));
  const web = at(mesh(G.box(1.9, 1.25, 0.06, 0.06), [mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), new THREE.MeshBasicMaterial({ map: webTex() }), mat("#e9e4f5")]), 0.15, 2.25, -0.6); scene.add(web);
  const sp = popSparks(40, "#e7d4ff", 3); scene.add(sp);
  const sp2 = popSparks(30, "#fff1b8", 9); scene.add(sp2);

  const T = { hands: 50.7, open: 51.1, toss: 52.25, build: 52.95, web: 53.95, done: 54.75 };
  function update(t) {
    const hk = seg(t, T.hands, T.hands + 0.6, E.outBack);
    hands.position.y = lerp(-2.6, 0.35, hk);
    hands.rotation.x = 0.35 - hk * 0.15 + Math.sin(t * 1.4) * 0.02;
    const open = seg(t, T.open, T.open + 0.5);
    const cup = seg(t, T.build, T.build + 0.5) * 0.35;
    for (const h of [L, R]) { h.userData.fingers.forEach((f, i) => (f.rotation.x = lerp(1.2, -0.15, open) + cup + Math.sin(t * 2 + i) * 0.03)); h.userData.th.rotation.y = lerp(0.6, 0, open); }
    ghost.visible = t > T.open && t < T.build + 0.2;
    ghost.traverse((m) => { if (m.isMesh) m.material.opacity = 0.35 * seg(t, T.open + 0.2, T.open + 0.6) * (0.75 + Math.sin(t * 6) * 0.25) * (1 - seg(t, T.build - 0.2, T.build + 0.2)); });
    // Junior lanza las piezas
    const toss = seg(t, T.toss - 0.3, T.toss, E.outBack) * (1 - seg(t, T.toss + 0.4, T.toss + 0.8));
    jr.pose({ shRx: -toss * 2.2, elR: -0.3, shLx: -0.2, bend: toss * 0.1, nod: -0.1, look: -0.2, blink: blinkAt(t, 9), smile: 1.3, smileW: 1.15 });
    jr.position.y = -0.05 + Math.abs(Math.sin(t * 3)) * 0.03;
    const handTop = new THREE.Vector3(0, 0.65, 0.55);
    parts.forEach(({ p, seed }, i) => {
      const t0 = T.toss + i * 0.05, k = clamp((t - t0) / 0.6);
      const from = new THREE.Vector3(-1.75, 1.0, 1.0);
      const to = new THREE.Vector3(handTop.x + (seed[0] - 0.5) * 0.8, handTop.y, handTop.z + (seed[1] - 0.5) * 0.5);
      p.visible = t > t0 && t < T.build + 0.35;
      const swirl = seg(t, T.build - 0.1, T.build + 0.35);
      p.position.lerpVectors(from, to, E.out(k)); p.position.y += Math.sin(k * Math.PI) * 1.1 + swirl * 0.9;
      p.position.x += Math.cos(t * 9 + i) * 0.35 * swirl; p.position.z += Math.sin(t * 9 + i) * 0.35 * swirl;
      p.rotation.set(t * 4 + seed[2] * 6, t * 3 + seed[3] * 6, 0);
      p.scale.setScalar(0.9 * (1 - swirl * 0.8) + 0.001);
    });
    // Las piezas de la tienda llegan a su lugar
    pieces.forEach(({ m, base, rot, seed, i }) => {
      const t0 = T.build + 0.2 + i * 0.12, k = clamp((t - t0) / 0.45);
      const e = E.outBack(k);
      m.visible = t > t0;
      m.position.set(base.x + (1 - e) * (seed[0] - 0.5) * 3, base.y + (1 - e) * (1.5 + seed[1] * 2), base.z + (1 - e) * (seed[2] - 0.5) * 2);
      m.rotation.set(rot.x + (1 - e) * 3, rot.y + (1 - e) * 2, rot.z);
      m.scale.setScalar(Math.max(0.001, lerp(0.3, 1, e)));
    });
    shop.userData.win.emissiveIntensity = 0.2 + seg(t, T.done, T.done + 0.3) * 1.2;
    const wk = seg(t, T.web, T.web + 0.6, E.outBack);
    web.visible = t > T.web; web.scale.setScalar(Math.max(0.001, wk)); web.position.y = lerp(1.2, 2.3, wk) + Math.sin(t * 1.6) * 0.04; web.rotation.y = lerp(0.8, -0.1, wk) + Math.sin(t * 1.2) * 0.05;
    burstAt(sp, t, T.build + 0.1, new THREE.Vector3(0, 0.8, 0.5), 1.4);
    burstAt(sp2, t, T.done, new THREE.Vector3(0, 1.0, 0.5), 1.8);
    const p = key(t, [[50.6, [0.2, 2.6, 7.2]], [52.2, [-0.6, 2.3, 6.4], E.inOutSine], [53.9, [0.3, 2.1, 5.6], E.inOut], [55.8, [0.9, 2.4, 5.4], E.inOutSine]]);
    const tg = key(t, [[50.6, [0, 0.8, 0.4]], [52.2, [-0.5, 0.8, 0.5], E.inOutSine], [53.9, [0.0, 1.2, 0.3], E.inOut], [55.8, [0.1, 1.4, 0.2], E.inOutSine]]);
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = 48; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.4, envI: 0.65 };
}

// ---------- escalones, pin de ubicación y monedas ----------
export async function escalones(ctx) {
  const { scene, camera } = stage({ top: "#2f3fb8", bottom: "#ff9a7a", fog: "#d98aa8", fogNear: 16, fogFar: 46, keyColor: "#ffe2c0", key: 2.5, keyPos: [-3, 9, 6], rimColor: "#c9a5ff", rim: 1.6, rimPos: [6, 4, -4], hemiTop: "#b8c2ff", hemiBottom: "#5a3a7a", hemi: 0.5, shadowSize: 7 });
  decoEscalones(scene);
  const r = prng(77);
  for (let i = 0; i < 10; i++) { const c = cloud(90 + i, 0.8 + r() * 0.9); c.position.set(-8 + r() * 18, -1 + r() * 9, -8 - r() * 10); scene.add(c); }
  const N = 8, SX = 0.5, SY = 0.42;
  const steps = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.MeshStandardMaterial({ color: "#c9b6f5", roughness: 0.5, emissive: "#7b2dff", emissiveIntensity: 0 });
    const s = at(mesh(G.box(SX, 0.22, 1.5, 0.05), m), i * SX, i * SY + 0.31, 0); scene.add(s);
    const col = at(mesh(G.box(SX * 0.96, i * SY + 0.2, 1.4, 0.04), mat("#8f78d6", { r: 0.7 })), i * SX, (i * SY + 0.2) / 2, 0); scene.add(col);
    steps.push(m);
  }
  const top = at(mesh(G.box(1.8, 0.26, 1.8, 0.06), new THREE.MeshStandardMaterial({ color: "#c9b6f5", roughness: 0.5, emissive: "#7b2dff", emissiveIntensity: 0 })), N * SX + 0.6, N * SY + 0.3, 0); scene.add(top);
  scene.add(at(mesh(G.box(1.7, N * SY + 0.2, 1.7, 0.05), mat("#8f78d6", { r: 0.7 })), N * SX + 0.6, (N * SY + 0.2) / 2, 0));
  // Pin de ubicación
  const pin = at(new THREE.Group(), N * SX + 0.95, N * SY + 0.45, -0.25); scene.add(pin);
  const pm = mat(C.purple, { r: 0.3, m: 0.2, emissive: "#5a1fd0", ei: 0.4 });
  const pball = at(mesh(G.sph(0.42, 32), pm), 0, 1.15, 0); pin.add(pball);
  const pcone = at(mesh(new THREE.ConeGeometry(0.36, 0.8, 32), pm), 0, 0.6, 0); pcone.rotation.x = Math.PI; pin.add(pcone);
  pin.add(at(mesh(G.sph(0.17, 20), mat("#ffffff", { r: 0.3 })), 0, 1.17, 0.3));
  const client = cliente(); scene.add(client);
  const coins = Array.from({ length: 9 }, () => { const c = coin(0.17); scene.add(c); return c; });
  const glint = sparkles(30, "#ffe08a", 0.12, 5); scene.add(glint);
  const pinSp = sparkles(30, "#dcc6ff", 0.14, 8); scene.add(pinSp);

  const T = { start: 56.0, top: 59.2, pin: 58.85, coins: 59.95 };
  const per = (T.top - T.start) / (N + 1);
  function update(t) {
    const prog = clamp((t - T.start) / per, 0, N + 1);
    const si = Math.floor(prog), f = prog - si;
    let x = -1.1 + prog * SX, y = Math.min(si, N) * SY;
    if (si < N + 1) y += Math.sin(f * Math.PI) * 0.18 + f * SY * (si < N ? 1 : 0);
    if (t < T.start) { x = -1.1; y = 0; }
    if (prog >= N + 1) { x = -1.1 + (N + 1) * SX; y = N * SY + 0.02; }
    const groundY = t < T.start ? 0 : 0.42;
    client.position.set(Math.min(x + 0.6, N * SX + 0.3), y + groundY - (t < T.start ? 0 : 0), 0.05);
    client.rotation.y = lerp(Math.PI / 2, 0.15, seg(t, T.top, T.top + 0.4));
    const climbing = t >= T.start && t < T.top;
    const w = climbing ? walk(prog * 0.5, 1.2) : {};
    const catchK = seg(t, T.coins - 0.3, T.coins, E.outBack);
    const cheer = Math.sin(clamp((t - 62.2) / 0.7) * Math.PI);
    client.pose({ ...w, shLx: (w.shLx ?? 0) - catchK * 1.3 - cheer * 1.2, shRx: (w.shRx ?? 0) - catchK * 1.3 - cheer * 1.2, shLz: catchK * 0.25, shRz: catchK * 0.25, elL: -0.4 - catchK * 0.6, elR: -0.4 - catchK * 0.6, nod: -catchK * 0.25, blink: blinkAt(t, 2), smile: 1 + catchK * 0.5, smileW: 1 + catchK * 0.2, y: (w.y ?? 0) + cheer * 0.15 });
    steps.forEach((m, i) => { m.emissiveIntensity = seg(t, T.start + (i + 0.5) * per, T.start + (i + 0.9) * per) * (1.1 + Math.sin(t * 3 + i) * 0.15); });
    top.material.emissiveIntensity = seg(t, T.top - 0.2, T.top + 0.2) * 0.9;
    const pk = seg(t, T.pin, T.pin + 0.55, E.outBounce);
    pin.position.y = N * SY + 0.45 + lerp(3.5, 0, pk); pin.visible = t > T.pin; pin.rotation.y = Math.sin(t * 1.8) * 0.3;
    burstAt(pinSp, t, T.pin + 0.45, new THREE.Vector3(N * SX + 0.95, N * SY + 1.2, -0.25), 1.3);
    // Monedas que caen a las manos
    const handW = new THREE.Vector3(); client.userData.arms[1].hand.getWorldPosition(handW);
    const handL = new THREE.Vector3(); client.userData.arms[-1].hand.getWorldPosition(handL);
    const mid = handW.add(handL).multiplyScalar(0.5);
    coins.forEach((c, i) => {
      const t0 = T.coins + i * 0.24, k = clamp((t - t0) / 0.55);
      c.visible = t > t0 && k < 1;
      c.position.set(mid.x + Math.sin(i * 2.3) * 0.1, mid.y + 0.15 + (1 - E.in(k)) * 4, mid.z + Math.cos(i * 1.7) * 0.1);
      c.rotation.set(t * 6 + i, t * 4, 0);
    });
    const lastCoin = coins.reduce((acc, _, i) => (t > T.coins + i * 0.24 + 0.55 ? T.coins + i * 0.24 + 0.55 : acc), -10);
    burstAt(glint, t, lastCoin, mid, 0.6);
    // Cámara que sube con el cliente
    const follow = new THREE.Vector3(client.position.x, client.position.y, 0);
    const p = key(t, [[55.8, [-2.2, 1.5, 6.6]], [58.0, [-0.6, 2.6, 7.0], E.inOutSine], [59.6, [0.9, 4.2, 7.2], E.inOut], [63.0, [1.6, 4.9, 7.6], E.inOutSine]]);
    const tg = key(t, [[55.8, [-0.2, 1.4, 0]], [58.0, [follow.x, follow.y + 1.0, 0]], [59.6, [3.6, 4.4, 0], E.inOut], [63.0, [3.7, 4.5, 0], E.inOutSine]]);
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = key(t, [[55.8, 50], [59.6, 52]]); camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.5, envI: 0.6 };
}

// ---------- engranajes rotos, chat y engranajes nuevos ----------
function bubble(txt, mine) {
  const g = new THREE.Group();
  const w = 0.25 + txt.length * 0.085;
  const m = mat(mine ? "#7b2dff" : "#ffffff", { r: 0.4 });
  g.add(mesh(G.box(w, 0.42, 0.12, 0.16), m));
  const tail = at(mesh(new THREE.ConeGeometry(0.09, 0.2, 12), m), (mine ? 1 : -1) * (w / 2 - 0.15), -0.25, 0); tail.rotation.z = Math.PI; g.add(tail);
  const tex = textTex(txt, { w: 1024, h: 180, size: 110, color: mine ? "#ffffff" : "#1b1928" });
  const lab = at(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, w * 0.92 * 180 / 1024), new THREE.MeshBasicMaterial({ map: tex, transparent: true })), 0, 0, 0.065);
  g.add(lab);
  return g;
}
export async function engranajesChat(ctx) {
  const { scene, camera } = stage({ top: "#1d1840", bottom: "#4b2b7a", keyColor: "#fff0dc", key: 2.4, keyPos: [3, 8, 6], rimColor: "#b48cff", rim: 2.4, rimPos: [-5, 5, -4], hemiTop: "#a58cff", hemiBottom: "#1a1030", hemi: 0.6, shadowSize: 6 });
  scene.add(at(mesh(G.cyl(7, 7, 0.3, 64), mat("#2a2150", { r: 0.6 })), 0, -0.15, 0));
  const back = at(mesh(G.box(12, 8, 0.3, 0.05), mat("#2c2458", { r: 0.8 })), 0, 4, -2.2); scene.add(back);
  decoEngranajes(scene);
  const greyM = mat("#8d8f99", { r: 0.6, m: 0.4 }), grey2 = mat("#6e707a", { r: 0.6, m: 0.4 });
  const b1 = at(new THREE.Group(), -0.95, 3.2, -0.4), b2 = at(new THREE.Group(), 1.25, 4.25, -0.4);
  b1.add(mesh(gearGeo(0.95, 12, 0.3, 0.16, [2, 3, 7]), greyM)); b2.add(mesh(gearGeo(0.6, 8, 0.3, 0.16, [1, 5]), grey2));
  for (const [g, rr] of [[b1, 0.95], [b2, 0.6]]) { const cr = at(mesh(G.box(0.05, rr * 1.1, 0.34, 0.01), mat("#1b1928", { r: 0.8 })), rr * 0.2, 0, 0); cr.rotation.z = 0.5; g.add(cr); }
  scene.add(b1, b2);
  const n1 = at(new THREE.Group(), 0, 0, -0.4), n2 = at(new THREE.Group(), 0, 0, -0.4);
  n1.add(mesh(gearGeo(0.62, 8, 0.32, 0.16), mat(C.purple, { r: 0.3, m: 0.5, emissive: "#5a1fd0", ei: 0.25 })));
  n2.add(mesh(gearGeo(0.45, 6, 0.32, 0.16), mat("#1b1928", { r: 0.25, m: 0.7 })));
  scene.add(n1, n2);
  // Posiciones donde encajan: n1 toca b1, n2 toca n1 y b2.
  const p1 = new THREE.Vector3(-0.95 + 0.91 * (0.95 + 0.62) * Math.cos(0.15), 3.2 + 0.91 * (0.95 + 0.62) * Math.sin(0.15), -0.4);
  const p2 = new THREE.Vector3(1.25 - 0.91 * (0.6 + 0.45) * Math.cos(1.0), 4.25 - 0.91 * (0.6 + 0.45) * Math.sin(1.0), -0.4);
  const spark = sparkles(40, "#d9c2ff", 0.13, 21); scene.add(spark);
  const client = cliente(); at(client, -1.15, 0, 1.1); client.rotation.y = 0.35; scene.add(client);
  const phone = at(mesh(G.box(0.2, 0.36, 0.04, 0.04), mat("#15131d", { r: 0.3, m: 0.5 })), 0, -0.05, 0.08); client.userData.arms[1].hand.add(phone);
  const scr = at(new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.31), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.2, 2.2) })), 0, 0, 0.022); phone.add(scr);
  const msgs = [
    { txt: "We're stuck...", mine: false, t: 63.4 },
    { txt: "Tell me more", mine: true, t: 64.2 },
    { txt: "Sales, web, ads", mine: false, t: 64.9 },
    { txt: "Simple plan. On it!", mine: true, t: 65.9 },
  ].map((m) => { const b = bubble(m.txt, m.mine); scene.add(b); return { ...m, b }; });
  const arrow = tuboLuz([new THREE.Vector3(-1.9, 0.6, 0.9), new THREE.Vector3(-0.6, 1.4, 0.9), new THREE.Vector3(0.6, 1.9, 0.9), new THREE.Vector3(1.9, 3.1, 0.9)], "#3ddc84", 0.07);
  scene.add(arrow);

  const T = { n1: 65.35, n2: 66.0, mesh: 66.95, spin: 67.95 };
  function update(t) {
    const sp = Math.max(0, t - T.spin);
    const w = -(sp * sp * 1.2 + sp * 1.0);
    const wobble = t < T.spin ? Math.sin(t * 2.2) * 0.04 : 0;
    b1.rotation.z = 0.2 + w + wobble;
    b2.rotation.z = -0.3 - w * (12 / 8) + wobble;
    b1.position.y = 3.2 - (t < T.mesh ? 0.08 : 0);
    const k1 = seg(t, T.n1, T.n1 + 0.5, E.outBack), k2 = seg(t, T.n2, T.n2 + 0.5, E.outBack);
    const m1 = seg(t, T.mesh, T.mesh + 0.6, E.inOut), m2 = seg(t, T.mesh + 0.15, T.mesh + 0.75, E.inOut);
    const f1 = new THREE.Vector3(-0.2, 1.5, 0.9), f2 = new THREE.Vector3(0.9, 1.9, 0.9);
    n1.position.lerpVectors(f1, p1, m1); n2.position.lerpVectors(f2, p2, m2);
    n1.scale.setScalar(Math.max(0.001, k1)); n2.scale.setScalar(Math.max(0.001, k2));
    n1.visible = t > T.n1; n2.visible = t > T.n2;
    n1.rotation.z = -w * (12 / 8) + (1 - k1) * 3 + Math.PI / 8; n2.rotation.z = w * (12 / 8) * (8 / 6) - (1 - k2) * 3;
    burstAt(spark, t, T.n1, f1, 1.0);
    // chat
    msgs.forEach((m, i) => {
      const k = seg(t, m.t, m.t + 0.35, E.outBack);
      const age = Math.max(0, t - m.t);
      m.b.visible = t > m.t && t < 68.2;
      m.b.scale.setScalar(Math.max(0.001, k) * 1.25 * (1 - seg(t, 67.7, 68.2)));
      m.b.position.set(m.mine ? 0.75 : -0.45, 2.7, 1.5);
      void age;
    });
    msgs.forEach((m, i) => { const later = msgs.filter((o, j) => j > i && t > o.t).length; m.b.position.y = 2.75 + later * 0.66; });
    const cheer = Math.sin(clamp((t - 68.2) / 0.9) * Math.PI);
    client.pose({ shRx: -1.1 * (1 - seg(t, 67.6, 68.0)) - cheer * 2.2, elR: -1.2 * (1 - seg(t, 67.6, 68.0)), shLx: -cheer * 2.2, shLz: 0.2, nod: 0.25 * (1 - seg(t, 66.8, 67.3)) - seg(t, 66.8, 67.3) * 0.3, look: seg(t, 66.8, 67.3) * 0.3, blink: blinkAt(t, 3), smile: 0.6 + seg(t, 67.9, 68.3) * 0.9, brow: -0.03 + seg(t, 67.9, 68.3) * 0.06, y: cheer * 0.2 });
    phone.visible = t < 68.0;
    arrow.reveal(seg(t, 68.1, 69.2, E.inOut));
    const p = key(t, [[63.0, [0.6, 2.6, 9.0]], [65.4, [0.2, 2.6, 8.2], E.inOutSine], [67.9, [0.1, 2.8, 7.8], E.inOut], [69.8, [0.4, 3.0, 8.6], E.inOutSine]]);
    const tg = key(t, [[63.0, [0, 2.5, 0]], [65.4, [-0.1, 2.5, 0.2], E.inOutSine], [67.9, [0.1, 2.8, 0], E.inOut], [69.8, [0.2, 2.9, 0], E.inOutSine]]);
    const [sx, sy] = shake(t, T.spin, 0.05, 0.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]); camera.lookAt(...tg);
    camera.fov = 50; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.5, envI: 0.55 };
}
