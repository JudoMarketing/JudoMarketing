// Escenas 9 a 11: de cero (50.6 a 55.8 s), los escalones (55.8 a 63.0 s) y los engranajes con chat (63.0 a 69.8 s).
import * as THREE from "three";
import { decoTaller, decoEscalones, decoEngranajes } from "./ambientes.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, shake, blinkAt, walk, gearGeo, tienda, nut, bolt, coin, tuboLuz, roundRect, camoTex, cloud } from "./kit.js";

export function junior() {
  return toy({ hair: "tufts", beard: true, glasses: true, shirtMap: camoTex(7), pants: "#2a2d36", shoes: "#dcdce2", skin: "#c98f62", skin2: "#b87a4e", tag: "ME" });
}
export function cliente() {
  return toy({ shirt: "#2fa36b", pants: "#3a3f4f", hair: "short", hairColor: "#5a3a22", skin: "#e0b088", skin2: "#cf9a72", shoes: "#3a2a20", tag: "YOU" });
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
  // Antebrazo hacia abajo y hacia la cámara (son las manos del cliente, que está fuera del cuadro).
  // Un solo eje: la muñeca baja hacia la cámara y la manga sigue la misma línea.
  const ax = new THREE.Vector3(0, -Math.cos(0.35), Math.sin(0.35));
  const fore = mesh(G.cap(0.27, 0.9, 14), skin); fore.position.set(0, -0.2, -0.25).addScaledVector(ax, 0.45); fore.rotation.x = -0.35; g.add(fore);
  const sleeve = mesh(G.cyl(0.36, 0.4, 4.2, 20), mat("#2fa36b", { r: 0.7 })); sleeve.position.copy(fore.position).addScaledVector(ax, 0.3 + 2.1); sleeve.rotation.x = -0.35; g.add(sleeve);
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
  const HZ = 2.2; // las manos van delante de la mesa (su borde está en z = 1.0)
  const hands = at(new THREE.Group(), 0, 0, HZ); scene.add(hands);
  const L = mano(-1), R = mano(1);
  at(L, -0.55, 0, 0); L.rotation.z = 0.12; at(R, 0.55, 0, 0); R.rotation.z = -0.12;
  hands.add(L, R);
  // Silueta punteada de lo que todavía no existe
  const ghost = tienda({ sign: "?", lit: 0 });
  ghost.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: "#a98be8", wireframe: true, transparent: true, opacity: 0.35 }); m.castShadow = false; } });
  ghost.scale.setScalar(0.5); at(ghost, 0, 0.15, 0); hands.add(ghost);
  // Junior de juguete al lado
  // Junior de pie sobre su base, encima de la mesa (la mesa está en y = -0.775).
  const jr = junior(); jr.scale.setScalar(0.62); at(jr, -1.95, -0.475, 0.6); jr.rotation.y = 0.75; scene.add(jr);
  jr.userData.tag.scale.multiplyScalar(1.35);
  scene.add(at(mesh(G.cyl(0.55, 0.62, 0.3, 32), mat("#7b2dff", { r: 0.4 })), -1.95, -0.625, 0.6));
  // Piezas: tuercas y tornillos que vuelan y luego se vuelven la tienda
  const r = prng(41);
  const parts = [];
  for (let i = 0; i < 8; i++) { const p = i % 2 ? nut(0.09, i % 4 === 1 ? C.purple : "#2a2735") : bolt(0.3); p.scale.setScalar(0.9); scene.add(p); parts.push({ p, seed: [r(), r(), r(), r()] }); }
  // La tienda se arma apoyada sobre las palmas y se mueve con ellas.
  const shop = tienda({ sign: "OPEN", lit: 0.9 }); shop.scale.setScalar(0.5); at(shop, 0, 0.15, 0); hands.add(shop);
  const pieces = shop.children.map((m, i) => ({ m, base: m.position.clone(), rot: m.rotation.clone(), seed: [r(), r(), r()], i }));
  const web = at(mesh(G.box(1.9, 1.25, 0.06, 0.06), [mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), new THREE.MeshBasicMaterial({ map: webTex() }), mat("#e9e4f5")]), 0.15, 2.25, -0.6); scene.add(web);
  const sp = popSparks(40, "#e7d4ff", 3); scene.add(sp);
  const sp2 = popSparks(30, "#fff1b8", 9); scene.add(sp2);

  const T = { hands: 50.7, open: 51.1, toss: 52.25, build: 52.95, web: 53.95, done: 54.75 };
  function update(t) {
    const hk = seg(t, T.hands, T.hands + 0.6, E.outBack);
    hands.position.y = lerp(-3.4, 0.35, hk);
    hands.rotation.x = 0.12 - hk * 0.1 + Math.sin(t * 1.4) * 0.015;
    const open = seg(t, T.open, T.open + 0.5);
    const cup = seg(t, T.build, T.build + 0.5) * 0.35;
    for (const h of [L, R]) { h.userData.fingers.forEach((f, i) => (f.rotation.x = lerp(1.2, -0.15, open) + cup + Math.sin(t * 2 + i) * 0.03)); h.userData.th.rotation.y = lerp(0.6, 0, open); }
    ghost.visible = t > T.open && t < T.build + 0.2;
    ghost.traverse((m) => { if (m.isMesh) m.material.opacity = 0.35 * seg(t, T.open + 0.2, T.open + 0.6) * (0.75 + Math.sin(t * 6) * 0.25) * (1 - seg(t, T.build - 0.2, T.build + 0.2)); });
    // Junior lanza las piezas
    const toss = seg(t, T.toss - 0.3, T.toss, E.outBack) * (1 - seg(t, T.toss + 0.4, T.toss + 0.8));
    jr.pose({ shRx: -toss * 2.2, elR: -0.3, shLx: -0.2, bend: toss * 0.1, nod: -0.1, look: -0.2, blink: blinkAt(t, 9), smile: 1.3, smileW: 1.15 });
    jr.position.y = -0.475 + Math.abs(Math.sin(t * 3)) * 0.02;
    const handTop = new THREE.Vector3(0, 0.75, HZ);
    parts.forEach(({ p, seed }, i) => {
      const t0 = T.toss + i * 0.05, k = clamp((t - t0) / 0.6);
      const from = new THREE.Vector3(-1.7, 0.45, 0.8);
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
    burstAt(sp, t, T.build + 0.1, new THREE.Vector3(0, 0.9, HZ), 1.4);
    burstAt(sp2, t, T.done, new THREE.Vector3(0, 1.1, HZ), 1.8);
    const p = key(t, [[50.6, [0.2, 2.5, 8.6]], [52.2, [-0.6, 2.2, 7.9], E.inOutSine], [53.9, [0.3, 2.1, 7.2], E.inOut], [55.8, [0.9, 2.4, 7.0], E.inOutSine]]);
    const tg = key(t, [[50.6, [0, 0.7, 1.8]], [52.2, [-0.6, 0.5, 1.6], E.inOutSine], [53.9, [0.0, 1.1, 1.5], E.inOut], [55.8, [0.1, 1.3, 1.3], E.inOutSine]]);
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = 48; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.4, envI: 0.65 };
}

// ---------- escalones, pin de ubicación y monedas ----------
function planTex() {
  return canvasTex(360, 440, (g, w, h) => {
    g.fillStyle = "#fffaf0"; roundRect(g, 0, 0, w, h, 22); g.fill();
    g.fillStyle = "#7b2dff"; roundRect(g, 0, 0, w, 86, 22); g.fill(); g.fillRect(0, 50, w, 36);
    g.fillStyle = "#ffffff"; g.font = "700 46px Poppins"; g.fillText("PLAN", 28, 60);
    ["Strategy", "Position", "Budget"].forEach((txt, i) => {
      const y = 150 + i * 96;
      g.strokeStyle = "#c9b8f0"; g.lineWidth = 6; roundRect(g, 28, y - 30, 52, 52, 12); g.stroke();
      g.fillStyle = "#1b1928"; g.font = "700 38px Poppins"; g.fillText(txt, 100, y + 8);
    });
  });
}
function checkMark() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2fbf71").multiplyScalar(1.3) });
  const a = mesh(G.box(0.05, 0.12, 0.02, 0.01), m, false); a.position.set(-0.03, -0.01, 0); a.rotation.z = 0.8; g.add(a);
  const b = mesh(G.box(0.05, 0.22, 0.02, 0.01), m, false); b.position.set(0.04, 0.03, 0); b.rotation.z = -0.6; g.add(b);
  return g;
}
// ---------- la gráfica que crece: escalones con monedas, plan y presupuesto ----------
export async function escalones(ctx) {
  const { scene, camera } = stage({ top: "#3b4fd0", bottom: "#ffb48a", fog: "#f0b6a6", fogNear: 18, fogFar: 50, keyColor: "#ffe2c0", key: 2.6, keyPos: [-4, 10, 7], rimColor: "#c9a5ff", rim: 1.5, rimPos: [6, 4, -4], hemiTop: "#c8d0ff", hemiBottom: "#8a6a5a", hemi: 0.55, shadowSize: 8 });
  decoEscalones(scene);
  const r = prng(77);
  for (let i = 0; i < 8; i++) { const c = cloud(90 + i, 0.9 + r() * 0.9); c.position.set(-9 + r() * 22, 8 + r() * 5, -14 - r() * 8); scene.add(c); }
  // Plaza: todo apoyado en el suelo
  scene.add(at(mesh(G.box(24, 0.3, 16, 0.05), mat("#efe0cc", { r: 0.85 })), 2, -0.15, -2));
  for (let i = 0; i < 6; i++) scene.add(at(mesh(G.box(0.05, 0.01, 16, 0.002), mat("#e2cfb6", { r: 0.9 }), false), -4 + i * 2.4, 0.005, -2));
  const N = 8, SX = 0.5, SY = 0.42, D = 1.9;
  const barCols = ["#c9b6f5", "#bba3f2", "#ad90ef", "#9f7dec", "#916ae9", "#8357e6", "#7b46e2", "#7b2dff"];
  const steps = [];
  const stacks = [];
  const goldM = mat(C.gold, { r: 0.3, m: 0.85 }), goldRim = mat("#ffd45a", { r: 0.25, m: 0.9 });
  for (let i = 0; i < N; i++) {
    const m = new THREE.MeshStandardMaterial({ color: "#efe8ff", roughness: 0.45, emissive: "#7b2dff", emissiveIntensity: 0 });
    const s = at(mesh(G.box(SX, 0.22, D, 0.05), m), i * SX, i * SY + 0.31, 0); scene.add(s);
    const col = at(mesh(G.box(SX * 0.96, i * SY + 0.2, D - 0.1, 0.04), mat(barCols[i], { r: 0.6 })), i * SX, (i * SY + 0.2) / 2, 0); scene.add(col);
    steps.push(m);
    // Pila de monedas al fondo del escalón: cada barra tiene más que la anterior.
    const st = at(new THREE.Group(), i * SX, i * SY + 0.42, -0.74); scene.add(st);
    for (let k = 0; k <= i; k++) { const cn = at(mesh(G.cyl(0.13, 0.13, 0.05, 24), k % 2 ? goldRim : goldM), (k % 2) * 0.012, 0.03 + k * 0.055, 0); st.add(cn); }
    stacks.push(st);
  }
  const TOPX = N * SX + 0.9, TOPY = N * SY + 0.43;
  const top = at(mesh(G.box(2.4, 0.26, 2.0, 0.06), new THREE.MeshStandardMaterial({ color: "#efe8ff", roughness: 0.5, emissive: "#7b2dff", emissiveIntensity: 0 })), TOPX, N * SY + 0.3, 0); scene.add(top);
  scene.add(at(mesh(G.box(2.3, N * SY + 0.2, 1.9, 0.05), mat("#7b2dff", { r: 0.6 })), TOPX, (N * SY + 0.2) / 2, 0));
  // Arriba: su negocio, el pin que dice «aquí» y el plan con presupuesto
  const shop = tienda({ sign: "OPEN", lit: 0.8 }); shop.scale.setScalar(0.42); at(shop, TOPX + 0.55, TOPY, -0.5); shop.rotation.y = -0.25; scene.add(shop);
  const pin = at(new THREE.Group(), TOPX + 0.55, TOPY + 1.25, -0.5); scene.add(pin);
  const pm = mat(C.purple, { r: 0.3, m: 0.2, emissive: "#5a1fd0", ei: 0.4 });
  pin.add(at(mesh(G.sph(0.3, 32), pm), 0, 0.82, 0));
  const pcone = at(mesh(new THREE.ConeGeometry(0.26, 0.6, 32), pm), 0, 0.42, 0); pcone.rotation.x = Math.PI; pin.add(pcone);
  pin.add(at(mesh(G.sph(0.12, 20), mat("#ffffff", { r: 0.3 })), 0, 0.84, 0.22));
  const board = at(new THREE.Group(), TOPX + 0.75, TOPY, 0.62); board.rotation.y = -0.35; scene.add(board);
  board.add(at(mesh(G.box(0.05, 0.75, 0.05, 0.01), mat("#7a4a2a")), -0.2, 0.37, -0.05));
  board.add(at(mesh(G.box(0.05, 0.75, 0.05, 0.01), mat("#7a4a2a")), 0.2, 0.37, -0.05));
  board.add(at(mesh(G.box(0.72, 0.88, 0.03, 0.02), [mat("#fffaf0"), mat("#fffaf0"), mat("#fffaf0"), mat("#fffaf0"), new THREE.MeshStandardMaterial({ map: planTex(), roughness: 0.6 }), mat("#fffaf0")]), 0, 1.05, 0));
  const checks = [0, 1, 2].map((i) => { const c = checkMark(); c.position.set(-0.235, 1.05 + 0.44 - (150 + i * 96) / 440 * 0.88, 0.025); board.add(c); return c; });
  // Flecha verde de crecimiento detrás de las barras
  const arrow = tuboLuz([new THREE.Vector3(-0.8, 0.5, -1.15), new THREE.Vector3(1.4, 1.5, -1.15), new THREE.Vector3(3.0, 3.0, -1.15), new THREE.Vector3(TOPX + 0.2, TOPY + 1.4, -1.15)], "#3ddc84", 0.06);
  scene.add(arrow);
  const client = cliente(); scene.add(client);
  const coins = Array.from({ length: 9 }, () => { const c = coin(0.15); scene.add(c); return c; });
  const glint = sparkles(30, "#ffe08a", 0.12, 5); scene.add(glint);
  const pinSp = sparkles(30, "#dcc6ff", 0.14, 8); scene.add(pinSp);

  const T = { start: 56.0, top: 59.2, pin: 58.85, plan: 60.3, coins: 61.1 };
  const per = (T.top - T.start) / (N + 1);
  function update(t) {
    const prog = clamp((t - T.start) / per, 0, N + 1);
    const si = Math.floor(prog), f = prog - si;
    let x = -1.1 + prog * SX, y = Math.min(si, N) * SY;
    if (si < N + 1) y += Math.sin(f * Math.PI) * 0.18 + f * SY * (si < N ? 1 : 0);
    if (t < T.start) { x = -1.1; y = 0; }
    if (prog >= N + 1) { x = -1.1 + (N + 1) * SX; y = N * SY + 0.02; }
    const groundY = t < T.start ? 0 : 0.42;
    client.position.set(Math.min(x + 0.6, N * SX + 0.3), y + groundY, 0.05);
    client.rotation.y = lerp(Math.PI / 2, 0.15, seg(t, T.top, T.top + 0.4));
    const climbing = t >= T.start && t < T.top;
    const w = climbing ? walk(prog * 0.5, 1.2) : {};
    const catchK = seg(t, T.coins - 0.3, T.coins, E.outBack) * (1 - seg(t, 62.6, 62.9));
    const cheer = Math.sin(clamp((t - 62.3) / 0.6) * Math.PI);
    const lookPlan = seg(t, T.plan - 0.2, T.plan + 0.2) * (1 - seg(t, T.coins - 0.4, T.coins - 0.1));
    client.pose({ ...w, shLx: (w.shLx ?? 0) - catchK * 1.3 - cheer * 1.0, shRx: (w.shRx ?? 0) - catchK * 1.2 - cheer * 1.2, shLz: catchK * 0.25, shRz: catchK * 0.2, elL: -0.4 - catchK * 0.6, elR: -0.35 - catchK * 0.65, nod: -catchK * 0.25, look: -lookPlan * 0.7, blink: blinkAt(t, 2), smile: 1 + catchK * 0.5, smileW: 1 + catchK * 0.2, y: (w.y ?? 0) + cheer * 0.12 });
    steps.forEach((m, i) => { m.emissiveIntensity = seg(t, T.start + (i + 0.5) * per, T.start + (i + 0.9) * per) * 0.9; });
    stacks.forEach((st, i) => { const k = seg(t, 55.95 + i * 0.07, 56.25 + i * 0.07, E.outBack); st.scale.set(1, Math.max(0.001, k), 1); st.visible = k > 0.001; });
    top.material.emissiveIntensity = seg(t, T.top - 0.2, T.top + 0.2) * 0.7;
    arrow.reveal(seg(t, T.start, T.top + 0.3, E.inOut));
    const pk = seg(t, T.pin, T.pin + 0.55, E.outBounce);
    pin.position.y = TOPY + 1.25 + lerp(3.0, 0, pk) + (pk >= 1 ? Math.sin(t * 2.4) * 0.05 : 0); pin.visible = t > T.pin; pin.rotation.y = Math.sin(t * 1.8) * 0.3;
    burstAt(pinSp, t, T.pin + 0.45, new THREE.Vector3(TOPX + 0.55, TOPY + 2.0, -0.5), 1.1);
    checks.forEach((c, i) => { const ti = i < 2 ? T.plan + i * 0.4 : 62.1; const k = seg(t, ti, ti + 0.25, E.outBack); c.scale.setScalar(Math.max(0.001, k)); c.visible = k > 0.001; });
    // Monedas que forman una pila al frente de la plataforma (el presupuesto).
    // Cada una aparece con un brillo justo encima de la pila y se asienta: no
    // cruzan el pin ni la tienda (están detrás), ni la cara, las manos o la
    // etiqueta YOU. La cámara mira desde arriba para que la pila quede delante
    // de la tienda y por encima de la banda de subtítulos.
    const SPX = N * SX + 0.8, SPZ = 0.82;
    coins.forEach((c, i) => {
      const t0 = T.coins + i * 0.17, k = clamp((t - t0) / 0.22);
      const yPila = TOPY + 0.02 + i * 0.036;
      c.visible = t > t0;
      c.scale.setScalar(Math.max(0.001, seg(t, t0, t0 + 0.1, E.out)));
      c.position.set(SPX + Math.sin(i * 2.3) * 0.015, lerp(yPila + 0.2, yPila, E.in(k)), SPZ + Math.cos(i * 1.7) * 0.015);
      // Acostada (giro en su propio plano y después -90° en x): cae casi plana,
      // con un leve balanceo, y queda plana sobre la anterior.
      c.rotation.set(-Math.PI / 2 + (1 - k) * 0.5 * Math.sin(i * 1.9 + 1), 0, i * 0.7 + (1 - k) * 2.5);
    });
    const lastCoin = coins.reduce((acc, _, i) => (t > T.coins + i * 0.17 + 0.22 ? T.coins + i * 0.17 + 0.22 : acc), -10);
    burstAt(glint, t, lastCoin, new THREE.Vector3(SPX, TOPY + 0.35, SPZ), 0.6);
    // Cámara que sube con el cliente
    const follow = new THREE.Vector3(client.position.x, client.position.y, 0);
    const p = key(t, [[55.8, [-2.0, 1.9, 7.4]], [58.0, [-0.4, 2.8, 7.6], E.inOutSine], [59.6, [2.0, 4.6, 7.6], E.inOut], [61.0, [2.4, TOPY + 2.6, 8.0], E.inOutSine], [63.0, [2.6, TOPY + 2.9, 8.2], E.inOutSine]]);
    const tg = key(t, [[55.8, [0.2, 1.2, -0.2]], [58.0, [follow.x, follow.y + 1.0, -0.2]], [59.6, [TOPX, TOPY + 0.9, -0.1], E.inOut], [61.0, [TOPX, TOPY - 0.2, -0.1], E.inOutSine], [63.0, [TOPX, TOPY - 0.2, -0.1], E.inOutSine]]);
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = key(t, [[55.8, 50], [59.6, 52]]); camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.45, envI: 0.6 };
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
  // n2 tiene que tocar a n1 y a b2 a la vez: el punto donde se cruzan los dos círculos.
  const r12 = 0.91 * (0.62 + 0.45), r2b = 0.91 * (0.6 + 0.45);
  const bb2 = new THREE.Vector3(1.25, 4.25, -0.4), dd = p1.distanceTo(bb2);
  const aa = (dd * dd + r12 * r12 - r2b * r2b) / (2 * dd), hh = Math.sqrt(Math.max(0, r12 * r12 - aa * aa));
  const uu = bb2.clone().sub(p1).divideScalar(dd);
  const p2 = p1.clone().addScaledVector(uu, aa).add(new THREE.Vector3(uu.y, -uu.x, 0).multiplyScalar(hh));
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
  const arrow = tuboLuz([new THREE.Vector3(-0.1, 0.4, 1.3), new THREE.Vector3(0.9, 1.2, 1.3), new THREE.Vector3(1.7, 1.9, 1.3), new THREE.Vector3(2.5, 3.0, 1.3)], "#3ddc84", 0.07);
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
      m.b.position.set(m.mine ? 0.75 : -0.45, 3.3, 1.5);
      void age;
    });
    msgs.forEach((m, i) => { const later = msgs.filter((o, j) => j > i && t > o.t).length; m.b.position.y = 3.3 + later * 0.66; });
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
