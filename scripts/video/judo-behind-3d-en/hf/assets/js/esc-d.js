// Escenas 9 a 11 (rehechas el 4 dic 2026 por el pedido de Junior):
//  - de cero (50.6 a 55.8 s del tiempo viejo): Junior le lanza las tuercas
//    al cliente, que las recibe en las manos y ahí se arma su negocio en
//    pequeño;
//  - escalones (55.8 a 63.0): el cliente sube una escalera a su medida hasta
//    su negocio, que es más grande que él; las monedas brillan en cada
//    escalón y después forman el presupuesto;
//  - engranajes (63.0 a 69.8): sin personas. Engranajes rajados, oxidados y
//    sin dientes que se traban; entran engranajes nuevos, los reemplazan y la
//    máquina gira hacia el crecimiento.
// En escenas.js tienen off: 9, así que aquí t es el segundo del video menos 9.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, sparkles, shake, tienda, nut, bolt, tuboLuz, roundRect, cloud, dustPuff, dotTex } from "./kit.js";
import { mirar } from "./personajes.js";
import { junior, cliente } from "./elenco.js";
import { V3, brazo, local, pos, sombra, bajo, etiquetaSobre, ponerEtiqueta, andar, PASO, MEDIO } from "./ayudas-cd.js";

function popSparks(n, color, seed, size = 0.12) { return sparkles(n, color, size, seed); }
function burstAt(sp, t, t0, c, rad = 1.2) {
  const ps = sp.geometry.attributes.position;
  sp.userData.seeds.forEach((s, i) => { const k = clamp((t - t0 - s[3] * 0.15) / 0.8); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; ps.setXYZ(i, c.x + Math.cos(a) * Math.cos(b) * k * rad, c.y + Math.sin(b) * k * rad + k * 0.3, c.z + Math.sin(a) * Math.cos(b) * k * rad * 0.6); });
  ps.needsUpdate = true;
  sp.material.opacity = t > t0 ? 1 - clamp((t - t0 - 0.4) / 0.5) : 0;
}

// ======================= DE CERO =======================
function maderaTex(base = "#b9874f") {
  const r = prng(5);
  return canvasTex(512, 512, (g, w, h) => {
    const tonos = ["#b9874f", "#a97843", "#c49159", "#b07f47", "#9d7040"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tonos[(i * 3) % tonos.length]; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = "rgba(60,35,15,.35)"; g.fillRect(0, i * 64, w, 3);
      const cut = r() * w; g.fillRect(cut, i * 64, 3, 64);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(80,50,25,${0.05 + r() * 0.08})`; g.fillRect(0, i * 64 + 6 + r() * 54, w, 1 + r() * 2); }
    }
    void base;
  }, { repeat: [4, 4] });
}
function cubeta() {
  const g = new THREE.Group();
  const m = mat(C.purple, { r: 0.45, m: 0.2 });
  const cuerpo = mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.26, 28, 1, true), new THREE.MeshStandardMaterial({ color: C.purple, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide }));
  g.add(cuerpo);
  g.add(at(mesh(new THREE.CircleGeometry(0.16, 28).rotateX(-Math.PI / 2), mat("#3a1d7a", { r: 0.7 })), 0, -0.12, 0));
  const borde = mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 32), mat("#cdb6ff", { r: 0.4, m: 0.3 })); borde.rotation.x = Math.PI / 2; borde.position.y = 0.13; g.add(borde);
  const asa = mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 24, Math.PI), mat("#d9dde6", { r: 0.3, m: 0.8 })); asa.position.y = 0.13; g.add(asa);
  void m;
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
// El taller: piso de madera, pared de herramientas, mesa con piezas, estantes y lámpara.
function taller(scene) {
  const r = prng(309);
  const piso = mesh(new THREE.PlaneGeometry(22, 14).rotateX(-Math.PI / 2), mat("#ffffff", { map: maderaTex(), r: 0.8, unique: true }));
  piso.position.set(0, 0, 1); scene.add(piso);
  const pared = at(mesh(G.box(14, 7, 0.2, 0.03), mat("#d9b88a", { r: 0.92 })), 0, 3.5, -2.8); scene.add(pared);
  scene.add(at(mesh(G.box(14, 1.1, 0.26, 0.03), mat("#4b2f86", { r: 0.75 })), 0, 0.55, -2.68));
  scene.add(at(mesh(G.box(14, 0.08, 0.3, 0.02), mat("#2a2141", { r: 0.6 })), 0, 1.12, -2.64));
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.028, 6), new THREE.MeshBasicMaterial({ color: "#8a6a44" }), 1400);
  let n = 0; const m4 = new THREE.Matrix4();
  for (let y = 1.35; y < 6.6; y += 0.22) for (let x = -6.6; x < 6.6; x += 0.22) { if (n < 1400) { m4.makeTranslation(x, y, -2.69); holes.setMatrixAt(n++, m4); } }
  holes.count = n; scene.add(holes);
  // Herramientas colgadas
  const toolM = mat("#2a2735", { r: 0.4, m: 0.6 }), toolP = mat(C.purple, { r: 0.4, m: 0.3 }), toolO = mat("#ff5a1f", { r: 0.5 });
  const llave = (x, y, rot, m) => { const g = at(new THREE.Group(), x, y, -2.62); g.rotation.z = rot; g.add(mesh(G.box(0.1, 0.9, 0.05, 0.02), m)); const c = at(mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 16, Math.PI * 1.6), m), 0, 0.5, 0); c.rotation.z = -Math.PI * 0.3; g.add(c); scene.add(g); };
  const martillo = (x, y, rot) => { const g = at(new THREE.Group(), x, y, -2.62); g.rotation.z = rot; g.add(mesh(G.box(0.08, 0.85, 0.06, 0.02), mat("#a8693c", { r: 0.6 }))); g.add(at(mesh(G.box(0.38, 0.13, 0.12, 0.03), toolM), 0, 0.45, 0)); scene.add(g); };
  const sierra = (x, y) => { const g = at(new THREE.Group(), x, y, -2.62); g.add(mesh(G.box(0.9, 0.3, 0.02, 0.01), mat("#cfd3dc", { m: 0.8, r: 0.35 }))); g.add(at(mesh(G.box(0.26, 0.34, 0.07, 0.04), toolO), -0.55, 0.02, 0)); scene.add(g); };
  llave(-3.6, 3.4, 0.1, toolP); llave(-3.25, 3.3, -0.1, toolM); martillo(-2.6, 3.5, 0.15); sierra(-1.2, 4.6);
  llave(2.4, 3.6, -0.15, toolO); martillo(3.0, 3.4, -0.1); llave(3.5, 3.5, 0.08, toolP); sierra(1.4, 4.7);
  for (let i = 0; i < 5; i++) scene.add(at(mesh(G.cyl(0.035, 0.035, 0.7 - i * 0.08, 10), i % 2 ? toolM : toolP), -0.6 + i * 0.22, 3.4, -2.6));
  // Mesa de trabajo (izquierda, al fondo) con una caja de piezas y una prensa
  const mesa = at(new THREE.Group(), -3.0, 0, -1.7); scene.add(mesa);
  mesa.add(at(mesh(G.box(2.6, 0.14, 1.1, 0.04), mat("#a8693c", { r: 0.65 })), 0, 1.0, 0));
  for (const [x, z] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) mesa.add(at(mesh(G.box(0.12, 1.0, 0.12, 0.02), mat("#7a4a2a", { r: 0.7 })), x, 0.5, z));
  mesa.add(at(mesh(G.box(2.4, 0.06, 0.9, 0.02), mat("#8a5a30", { r: 0.7 })), 0, 0.3, 0));
  const caja = at(new THREE.Group(), 0.4, 1.07, 0); mesa.add(caja);
  caja.add(at(mesh(G.box(0.8, 0.32, 0.5, 0.03), mat("#ff5a1f", { r: 0.55 })), 0, 0.16, 0));
  for (let i = 0; i < 10; i++) { const nn = nut(0.07, i % 2 ? C.purple : "#2a2735"); nn.position.set(-0.3 + r() * 0.6, 0.34, -0.15 + r() * 0.3); nn.rotation.set(r() * 3, r() * 3, 0); caja.add(nn); }
  mesa.add(at(mesh(G.box(0.3, 0.3, 0.3, 0.04), mat("#2a2735", { r: 0.4, m: 0.6 })), -0.8, 1.22, 0.1));
  // Estantes (derecha) con latas y cajas
  const est = at(new THREE.Group(), 3.4, 0, -2.2); scene.add(est);
  for (const y of [0.9, 1.8, 2.7]) {
    est.add(at(mesh(G.box(2.0, 0.08, 0.6, 0.02), mat("#3d3270", { r: 0.6 })), 0, y, 0));
    for (let i = 0; i < 4; i++) {
      const col = ["#7b2dff", "#ff5a1f", "#f5f5f7", "#ffc21a", "#2fa36b"][(i + Math.round(y * 3)) % 5];
      if ((i + y * 2) % 2 < 1) est.add(at(mesh(G.cyl(0.14, 0.14, 0.32, 18), mat(col, { r: 0.45, m: 0.2 })), -0.7 + i * 0.45, y + 0.2, 0));
      else est.add(at(mesh(G.box(0.34, 0.3, 0.4, 0.03), mat("#c49159", { r: 0.8 })), -0.7 + i * 0.45, y + 0.19, 0));
    }
  }
  for (const x of [-0.95, 0.95]) est.add(at(mesh(G.box(0.08, 3.0, 0.6, 0.02), mat("#2a2141", { r: 0.6 })), x, 1.5, 0));
  // Lámpara colgante sobre los dos
  const lamp = new THREE.PointLight("#ffd29a", 2.2, 9, 1.6); lamp.position.set(-0.1, 4.2, 0.6); scene.add(lamp);
  scene.add(at(mesh(new THREE.ConeGeometry(0.42, 0.36, 28, 1, true), mat("#2a2735", { r: 0.4, side: THREE.DoubleSide })), -0.1, 4.55, 0.6));
  scene.add(at(mesh(G.cyl(0.012, 0.012, 2.5, 6), mat("#1b1928")), -0.1, 5.95, 0.6));
  scene.add(at(mesh(G.sph(0.1, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.2) }), false), -0.1, 4.38, 0.6));
  // Taburete y alfombra donde están parados
  const alf = mesh(new THREE.CircleGeometry(1.9, 48).rotateX(-Math.PI / 2), mat("#3a2a6a", { r: 0.95 }), false); alf.position.set(0, 0.006, 0.4); alf.receiveShadow = true; scene.add(alf);
  const alf2 = mesh(new THREE.RingGeometry(1.75, 1.85, 64).rotateX(-Math.PI / 2), mat("#a98be8", { r: 0.8 }), false); alf2.position.set(0, 0.008, 0.4); scene.add(alf2);
}

export async function deCero(ctx) {
  const { scene, camera, key: luz } = stage({ top: "#2a1d4a", bottom: "#5a3a78", fog: "#3a2a58", fogNear: 14, fogFar: 34, keyColor: "#ffe6c8", key: 2.5, keyPos: [3.2, 7.5, 6.5], rimColor: "#b48cff", rim: 1.6, rimPos: [-5, 5, -4], hemiTop: "#e2d4ff", hemiBottom: "#4a3050", hemi: 0.62, shadowSize: 4.5 });
  luz.target.position.set(0, 1.0, 0.2);
  taller(scene);
  const jr = (await junior()).montar(scene), cl = (await cliente()).montar(scene);
  const sJ = sombra(0.75), sC = sombra(0.75); scene.add(sJ, sC);
  const eJ = etiquetaSobre("ME"), eC = etiquetaSobre("YOU"); scene.add(eJ, eC);
  jr.root.position.set(-0.95, 0, 0.15); jr.root.rotation.y = 0.8;
  cl.root.position.set(0.85, 0, 0.4); cl.root.rotation.y = -0.5;
  const balde = cubeta(); scene.add(balde);
  const r = prng(41);
  const piezas = [];
  for (let i = 0; i < 12; i++) {
    const kind = i % 3;
    const m = kind === 1 ? bolt(0.22, "#c9ced8") : nut(kind === 0 ? 0.085 : 0.07, kind === 0 ? (i % 2 ? C.purple : "#c9a5ff") : "#f5b301");
    scene.add(m);
    piezas.push({ m, s: [r(), r(), r(), r()], kind });
  }
  // Silueta punteada de lo que todavía no existe
  const ESC = 0.27;
  const fantasma = tienda({ sign: "?", lit: 0 });
  fantasma.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: "#cbb4ff", wireframe: true, transparent: true, opacity: 0.4 }); m.castShadow = false; } });
  fantasma.scale.setScalar(ESC); scene.add(fantasma);
  // Su negocio, en pequeño, que se arma en sus manos
  const shop = tienda({ sign: "OPEN", lit: 0.15 }); shop.scale.setScalar(ESC); scene.add(shop);
  const partes = shop.children.map((m, i) => ({ m, base: m.position.clone(), rot: m.rotation.clone(), s: [r(), r(), r()], i }));
  const web = mesh(G.box(1.5, 0.99, 0.05, 0.05), [mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), mat("#e9e4f5"), new THREE.MeshBasicMaterial({ map: webTex() }), mat("#e9e4f5")]); scene.add(web);
  const sp = popSparks(40, "#e7d4ff", 3); scene.add(sp);
  const sp2 = popSparks(36, "#fff1b8", 9, 0.14); scene.add(sp2);
  const sp3 = popSparks(18, "#ffe08a", 13, 0.1); scene.add(sp3);

  const T = { toss: 52.95, land: 53.55, swirl: 53.8, build: 53.95, lift: 54.4, done: 54.75, web: 54.85 };
  const tmp = new THREE.Object3D();
  // Dónde va el balde (coordenadas del cuerpo de Junior) en cada instante.
  function baldeEn(t, o) {
    const p = key(t, [[50.6, [0.02, 1.0, 0.46]], [52.7, [0.02, 1.0, 0.46]], [T.toss - 0.05, [0.0, 0.86, 0.36], E.inOut], [T.toss + 0.2, [0.05, 1.42, 0.62], E.out], [T.toss + 0.55, [0.04, 1.2, 0.5], E.inOut], [53.9, [0.25, 0.98, 0.22], E.inOut]]);
    const tilt = key(t, [[52.7, 0], [T.toss - 0.05, 0.25], [T.toss + 0.2, -1.25, E.out], [T.toss + 0.6, -0.2], [53.9, 0]]);
    o.position.copy(local(jr, ...p));
    o.rotation.set(0, jr.root.rotation.y, 0);
    o.rotateX(tilt);
    o.updateMatrixWorld(true);
  }
  const manosC = (t) => {
    // Manos del cliente (coordenadas de su cuerpo): encoge los hombros, junta las manos, sostiene y levanta.
    const sep = key(t, [[50.6, 0.2], [51.0, 0.5], [52.75, 0.5], [53.05, 0.12, E.inOut], [T.swirl, 0.12], [T.build + 0.35, 0.24, E.inOut]]);
    const y = key(t, [[50.6, 1.0], [51.0, 1.2], [52.75, 1.2], [53.05, 1.28, E.inOut], [T.lift, 1.28], [T.lift + 0.5, 1.42, E.inOut], [55.8, 1.45]]);
    const z = key(t, [[50.6, 0.2], [51.0, 0.38], [52.75, 0.38], [53.05, 0.46, E.inOut], [T.lift, 0.46], [T.lift + 0.5, 0.6, E.inOut]]);
    return { sep, y, z };
  };

  function update(t) {
    // Junior: quieto con el balde; lo lanza; después presenta la tienda con la mano.
    jr.anima([["Idle_Loop", t, 1]]);
    baldeEn(t, balde);
    const bL = balde.localToWorld(V3(0.21, 0.04, 0)), bR = balde.localToWorld(V3(-0.21, 0.04, 0));
    const suelta = seg(t, 53.95, 54.3);
    const presenta = seg(t, 54.45, 54.85, E.outBack) * (1 - seg(t, 55.6, 55.9));
    brazo(jr, "l", bL, 1);
    const manoPres = local(jr, -0.5, 1.42, 0.5);
    brazo(jr, "r", bR.clone().lerp(manoPres, Math.max(suelta, presenta)), 1);
    mirar(jr, t < T.lift ? pos(cl, "Head").add(V3(0, -0.2, 0)) : shop.position.clone().add(V3(0, 0.1, 0)), 0.7);
    jr.seguir();
    // Cliente
    cl.anima([["Idle_Loop", t + 0.7, 1]]);
    const mc = manosC(t);
    const encoge = seg(t, 50.7, 51.0) * (1 - seg(t, 52.7, 53.0));
    brazo(cl, "l", local(cl, mc.sep, mc.y, mc.z), 1, [lerp(1.3, 1.0, encoge), lerp(0.3, -0.9, encoge), lerp(-0.8, -0.3, encoge)]);
    brazo(cl, "r", local(cl, -mc.sep, mc.y, mc.z), 1, [lerp(-1.3, -1.0, encoge), lerp(0.3, -0.9, encoge), lerp(-0.8, -0.3, encoge)]);
    const centro = local(cl, 0, mc.y, mc.z + 0.04);
    const shrug = seg(t, 50.8, 51.1) * (1 - seg(t, 52.6, 52.9));
    const mira = t < 52.85 ? fantasma.position.clone() : t < T.lift + 0.6 ? centro.clone().add(V3(0, 0.15, 0)) : camera.position.clone();
    mirar(cl, mira, 0.55 + shrug * 0.2);
    cl.hueso("Head").rotateZ(shrug * 0.16);
    cl.seguir();
    bajo(jr, sJ); bajo(cl, sC);
    const eti = seg(t, 50.7, 51.0) * (1 - seg(t, 53.2, 53.6));
    ponerEtiqueta(jr, eJ, eti); ponerEtiqueta(cl, eC, eti);
    // Silueta: lo que todavía no tiene
    fantasma.position.copy(local(cl, 0, 1.3 + Math.sin(t * 2.2) * 0.03, 0.62));
    fantasma.rotation.y = cl.root.rotation.y + Math.sin(t * 1.3) * 0.25;
    const fk = seg(t, 51.0, 51.4) * (1 - seg(t, 52.9, 53.3));
    fantasma.visible = fk > 0.01;
    fantasma.traverse((m) => { if (m.isMesh) m.material.opacity = 0.45 * fk * (0.7 + Math.sin(t * 6) * 0.3); });
    // Piezas: en el balde, por el aire, en las manos y luego remolino
    const destino = centro.clone().add(V3(0, 0.08, 0));
    piezas.forEach(({ m, s, kind }, i) => {
      const tl = T.toss + 0.1 + i * 0.03;
      const enBalde = V3((s[0] - 0.5) * 0.22, 0.1 + s[1] * 0.06, (s[2] - 0.5) * 0.22);
      const fin = destino.clone().add(V3((s[0] - 0.5) * 0.16, s[1] * 0.07, (s[2] - 0.5) * 0.1));
      if (t < tl) {
        m.position.copy(balde.localToWorld(enBalde.clone()));
        m.rotation.set(s[2] * 6, s[3] * 6, 0);
      } else {
        baldeEn(tl, tmp);
        const ini = tmp.localToWorld(enBalde.clone());
        const k = clamp((t - tl) / 0.52);
        m.position.lerpVectors(ini, fin, E.out(k)); m.position.y += Math.sin(k * Math.PI) * 0.7;
        m.rotation.set(s[2] * 6 + k * 7, s[3] * 6 + k * 5, 0);
        if (k >= 1) m.position.copy(fin);
      }
      const sw = seg(t, T.swirl + i * 0.02, T.build + 0.35, E.inOut);
      if (sw > 0) {
        const a = t * 9 + i;
        m.position.lerp(centro.clone().add(V3(Math.cos(a) * 0.22, 0.25 + sw * 0.25, Math.sin(a) * 0.22)), sw);
      }
      m.scale.setScalar(Math.max(0.001, (kind === 1 ? 0.9 : 1) * (1 - seg(t, T.build + 0.1, T.build + 0.45))));
      m.visible = t < T.build + 0.45;
    });
    // La tienda se arma sobre las manos
    shop.position.copy(local(cl, 0, mc.y - 0.02, mc.z + 0.04));
    shop.rotation.y = cl.root.rotation.y + 0.35;
    partes.forEach(({ m, base, rot, s, i }) => {
      const t0 = T.build + i * 0.06, k = clamp((t - t0) / 0.35);
      const e = E.outBack(k);
      m.visible = t > t0;
      m.position.set(base.x + (1 - e) * (s[0] - 0.5) * 3, base.y + (1 - e) * (1.5 + s[1] * 2), base.z + (1 - e) * (s[2] - 0.5) * 2);
      m.rotation.set(rot.x + (1 - e) * 3, rot.y + (1 - e) * 2, rot.z);
      m.scale.setScalar(Math.max(0.001, lerp(0.3, 1, e)));
    });
    shop.userData.win.emissiveIntensity = 0.15 + seg(t, T.done, T.done + 0.3) * 1.3;
    // Su página web, encima
    const wk = seg(t, T.web, T.web + 0.5, E.outBack);
    web.visible = t > T.web;
    web.scale.setScalar(Math.max(0.001, wk));
    web.scale.multiplyScalar(0.75);
    web.position.copy(local(cl, -0.8, 2.48 + Math.sin(t * 1.6) * 0.03, -0.4));
    web.rotation.set(0, cl.root.rotation.y + 0.55 + Math.sin(t * 1.2) * 0.04, 0);
    burstAt(sp, t, T.build + 0.05, centro.clone().add(V3(0, 0.2, 0)), 0.9);
    burstAt(sp2, t, T.done, shop.position.clone().add(V3(0, 0.3, 0)), 1.2);
    burstAt(sp3, t, T.land - 0.05, destino, 0.45);
    // Cámara: los dos de pie; al final se acerca al cliente y su negocio.
    const p = key(t, [[50.6, [-0.1, 1.6, 6.0]], [52.6, [-0.3, 1.55, 5.7], E.inOutSine], [53.9, [0.2, 1.5, 5.0], E.inOut], [55.8, [0.75, 1.65, 4.0], E.inOutSine]]);
    const tg = key(t, [[50.6, [-0.05, 1.05, 0.2]], [52.6, [-0.1, 1.05, 0.2]], [53.9, [0.35, 1.1, 0.3], E.inOut], [55.8, [0.7, 1.25, 0.4], E.inOutSine]]);
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = 40; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.35, envI: 0.6 };
}

// ======================= ESCALONES =======================
function planTex() {
  return canvasTex(420, 520, (g, w, h) => {
    g.fillStyle = "#fffaf0"; roundRect(g, 0, 0, w, h, 26); g.fill();
    g.fillStyle = "#7b2dff"; roundRect(g, 0, 0, w, 100, 26); g.fill(); g.fillRect(0, 60, w, 40);
    g.fillStyle = "#ffffff"; g.font = "700 56px Poppins"; g.fillText("PLAN", 32, 72);
    ["Strategy", "Position", "Budget"].forEach((txt, i) => {
      const y = 180 + i * 116;
      g.strokeStyle = "#c9b8f0"; g.lineWidth = 7; roundRect(g, 32, y - 36, 62, 62, 14); g.stroke();
      g.fillStyle = "#1b1928"; g.font = "700 46px Poppins"; g.fillText(txt, 116, y + 10);
    });
  });
}
function checkMark() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2fbf71").multiplyScalar(1.2) });
  const a = mesh(G.box(0.06, 0.15, 0.025, 0.012), m, false); a.position.set(-0.04, -0.01, 0); a.rotation.z = 0.8; g.add(a);
  const b = mesh(G.box(0.06, 0.28, 0.025, 0.012), m, false); b.position.set(0.05, 0.04, 0); b.rotation.z = -0.6; g.add(b);
  return g;
}
function moneda(r = 0.22) {
  const g = new THREE.Group();
  const oro = new THREE.MeshStandardMaterial({ color: "#f7b500", roughness: 0.32, metalness: 0.75, emissive: "#a86a00", emissiveIntensity: 0.35 });
  const canto = new THREE.MeshStandardMaterial({ color: "#ffd45a", roughness: 0.3, metalness: 0.8, emissive: "#a86a00", emissiveIntensity: 0.3 });
  const body = mesh(G.cyl(r, r, r * 0.24, 40), [canto, oro, oro]); body.rotation.x = Math.PI / 2; g.add(body);
  const tex = canvasTex(128, 128, (c) => { c.fillStyle = "#ffcf3a"; c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#c98a00"; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 50, 0, Math.PI * 2); c.stroke(); c.fillStyle = "#b87800"; c.font = "700 76px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 64, 68); });
  for (const s of [1, -1]) { const f = mesh(new THREE.CircleGeometry(r * 0.96, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.55, emissive: "#7a4a00", emissiveIntensity: 0.25 }), false); f.position.z = s * r * 0.125; if (s < 0) f.rotation.y = Math.PI; g.add(f); }
  return g;
}

export async function escalones(ctx) {
  const { scene, camera, key: luz } = stage({ top: "#3a4fd2", bottom: "#ffb58c", fog: "#f2b8a6", fogNear: 22, fogFar: 64, keyColor: "#ffe2c0", key: 2.7, keyPos: [-1, 10, 9], rimColor: "#c9a5ff", rim: 1.3, rimPos: [9, 5, -6], hemiTop: "#c8d0ff", hemiBottom: "#9a7a6a", hemi: 0.62, shadowSize: 7.5 });
  luz.target.position.set(4.0, 1.0, 0);
  const r = prng(77);
  // Suelo de plaza, ciudad al fondo, árboles y nubes
  scene.add(at(mesh(new THREE.PlaneGeometry(90, 70).rotateX(-Math.PI / 2), mat("#efe0cc", { r: 0.88 })), 3, 0, -10));
  for (let i = 0; i < 12; i++) scene.add(at(mesh(G.box(0.04, 0.006, 30, 0.002), mat("#e0ccb2", { r: 0.9 }), false), -8 + i * 2.2, 0.004, -2));
  const edif = ["#8a7ac8", "#7d6bbd", "#9a8ad3", "#6f60b0"];
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.2, 0.75) });
  for (let i = 0; i < 26; i++) {
    const h = 4 + r() * 9, w = 1.4 + r() * 1.6, x = -12 + i * 1.5 + r(), z = -15 - r() * 6;
    scene.add(at(mesh(G.box(w, h, w, 0.06), mat(edif[i % 4], { r: 0.75 })), x, h / 2, z));
    for (let k = 0; k < 5; k++) if (r() > 0.35) scene.add(at(mesh(G.box(0.18, 0.24, 0.02, 0.01), lit, false), x - w / 2 + 0.3 + r() * (w - 0.6), 1 + r() * (h - 1.6), z + w / 2 + 0.02));
  }
  for (let i = 0; i < 8; i++) { const c = cloud(90 + i, 1.0 + r() * 1.0); c.position.set(-10 + r() * 26, 9 + r() * 5, -18 - r() * 8); scene.add(c); }
  const arbol = (x, z, s = 1) => { const g = at(new THREE.Group(), x, 0, z); g.add(at(mesh(G.cyl(0.11 * s, 0.15 * s, 1.1 * s, 8), mat("#7a4a2a")), 0, 0.55 * s, 0)); g.add(at(mesh(G.sph(0.8 * s, 18), mat(r() > 0.5 ? "#4fb05a" : "#6cc35e", { r: 0.8 })), 0, 1.6 * s, 0)); g.add(at(mesh(G.sph(0.55 * s, 16), mat("#3e9a52", { r: 0.8 })), 0.4 * s, 2.0 * s, 0.1)); scene.add(g); };
  arbol(-4.2, -3.2, 1.1); arbol(-2.6, -4.6, 0.9); arbol(11.3, -3.0, 1.2); arbol(12.6, -4.8, 1.0); arbol(-5.4, 0.6, 1.0);

  // Escalera a su medida: 5 escalones (huella = un paso, 0.76) y la plataforma arriba.
  const N = 5, R = 0.24, TR = PASO, X0 = 0, WZ = 2.4;
  const ALTO = (N + 1) * R;
  const piso = (x) => clamp((x - X0) / TR * R + 0.5 * R, 0, ALTO);
  const huellaM = [], escalon = [];
  const lados = ["#c9b6f5", "#b9a2f2", "#a98eee", "#9a7aeb", "#8b66e8"];
  for (let i = 0; i < N; i++) {
    const g = at(new THREE.Group(), X0 + (i + 0.5) * TR, 0, 0); scene.add(g);
    const h = (i + 1) * R;
    g.add(at(mesh(G.box(TR, h - 0.05, WZ, 0.03), mat(lados[i], { r: 0.7 })), 0, (h - 0.05) / 2, 0));
    const hm = new THREE.MeshStandardMaterial({ color: "#fbf6ec", roughness: 0.6, emissive: "#7b2dff", emissiveIntensity: 0 });
    g.add(at(mesh(G.box(TR + 0.04, 0.07, WZ + 0.06, 0.025), hm), 0.02, h - 0.035, 0));
    const borde = mesh(G.box(0.04, 0.03, WZ + 0.02, 0.01), new THREE.MeshBasicMaterial({ color: new THREE.Color("#b48cff").multiplyScalar(1.3) }), false);
    borde.position.set(-TR / 2 + 0.03, h + 0.002, 0); g.add(borde);
    huellaM.push(hm); escalon.push(g);
  }
  // Plataforma
  const PX0 = X0 + N * TR, PX1 = PX0 + 6.2;
  const plat = at(new THREE.Group(), 0, 0, 0); scene.add(plat);
  plat.add(at(mesh(G.box(PX1 - PX0, ALTO - 0.06, 5.6, 0.04), mat("#7b2dff", { r: 0.62 })), (PX0 + PX1) / 2, (ALTO - 0.06) / 2, -1.0));
  const topM = new THREE.MeshStandardMaterial({ color: "#fbf6ec", roughness: 0.62, emissive: "#7b2dff", emissiveIntensity: 0 });
  plat.add(at(mesh(G.box(PX1 - PX0 + 0.06, 0.08, 5.66, 0.03), topM), (PX0 + PX1) / 2, ALTO - 0.04, -1.0));
  for (const [x, z] of [[PX1 - 0.5, 1.4], [PX1 - 0.5, -3.3]]) { const mz = at(new THREE.Group(), x, ALTO, z); mz.add(at(mesh(G.cyl(0.32, 0.26, 0.5, 18), mat("#f3ead8", { r: 0.6 })), 0, 0.25, 0)); mz.add(at(mesh(G.sph(0.42, 16), mat("#4fb05a", { r: 0.8 })), 0, 0.75, 0)); plat.add(mz); }
  // El lugar vacío (líneas punteadas) y la silueta del negocio que todavía no está
  const SX = PX0 + 3.1, SZ = -2.1, SE = 1.9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16, along = (a * 4) % 1, side = Math.floor(a * 4);
    const w = 1.8 * SE + 0.4, d = 1.4 * SE + 0.4;
    const px = side === 0 ? -w / 2 + along * w : side === 1 ? w / 2 : side === 2 ? w / 2 - along * w : -w / 2;
    const pz = side === 0 ? -d / 2 : side === 1 ? -d / 2 + along * d : side === 2 ? d / 2 : d / 2 - along * d;
    const dash = mesh(G.box(side % 2 ? 0.06 : 0.32, 0.01, side % 2 ? 0.32 : 0.06, 0.004), new THREE.MeshBasicMaterial({ color: "#a98be8" }), false);
    dash.position.set(SX + px, ALTO + 0.006, SZ + pz); plat.add(dash); dash.userData.raya = true;
  }
  const fantasma = tienda({ sign: "?", lit: 0 });
  fantasma.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: "#a98be8", wireframe: true, transparent: true, opacity: 0.35 }); m.castShadow = false; } });
  fantasma.scale.setScalar(SE); at(fantasma, SX, ALTO, SZ); fantasma.rotation.y = -0.12; scene.add(fantasma);
  // Su negocio: grande, más alto que él
  const shop = tienda({ sign: "OPEN", lit: 0.7 }); shop.scale.setScalar(SE); at(shop, SX, ALTO, SZ); shop.rotation.y = -0.12; scene.add(shop);
  const polvo = dustPuff(10, "#e8dcff", 31); polvo.position.set(SX, ALTO + 0.1, SZ + 1.2); polvo.scale.setScalar(1.6); scene.add(polvo);
  // Pin de ubicación: «aquí es donde va»
  const pin = new THREE.Group(); pin.scale.setScalar(0.8); scene.add(pin);
  const pm = mat(C.purple, { r: 0.35, m: 0.2, emissive: "#5a1fd0", ei: 0.45 });
  pin.add(at(mesh(G.sph(0.45, 32), pm), 0, 1.2, 0));
  const pcone = at(mesh(new THREE.ConeGeometry(0.39, 0.9, 32), pm), 0, 0.6, 0); pcone.rotation.x = Math.PI; pin.add(pcone);
  pin.add(at(mesh(G.sph(0.18, 20), mat("#ffffff", { r: 0.3 })), 0, 1.24, 0.34));
  const pinSp = popSparks(36, "#dcc6ff", 8, 0.16); scene.add(pinSp);
  // Tablero del plan
  const board = at(new THREE.Group(), PX0 + 3.75, ALTO, 0.75); board.rotation.y = -0.2; scene.add(board);
  for (const x of [-0.42, 0.42]) board.add(at(mesh(G.box(0.07, 1.1, 0.07, 0.02), mat("#7a4a2a")), x, 0.55, -0.06));
  const BW = 1.26, BH = 1.56;
  board.add(at(mesh(G.box(BW, BH, 0.04, 0.03), [mat("#fffaf0"), mat("#fffaf0"), mat("#fffaf0"), mat("#fffaf0"), new THREE.MeshStandardMaterial({ map: planTex(), roughness: 0.6 }), mat("#fffaf0")]), 0, 1.5, 0));
  const checks = [0, 1, 2].map((i) => { const c = checkMark(); c.scale.setScalar(1.3); c.position.set(-BW / 2 + (63 / 420) * BW, 1.5 + BH / 2 - ((180 + i * 116 - 5) / 520) * BH, 0.035); board.add(c); return c; });
  // Monedas: una en cada escalón; luego vuelan a la pila del presupuesto
  const monedas = Array.from({ length: N }, () => { const m = moneda(0.27); scene.add(m); return m; });
  const brillos = Array.from({ length: N }, (_, i) => { const s = popSparks(14, "#ffe08a", 50 + i, 0.12); scene.add(s); return s; });
  const pilaSp = popSparks(30, "#ffe08a", 5, 0.14); scene.add(pilaSp);
  const PILA = V3(PX0 + 1.95, ALTO, 1.0);
  scene.add(at(mesh(G.cyl(0.36, 0.4, 0.08, 32), mat("#2a2141", { r: 0.5 })), PILA.x, ALTO + 0.04, PILA.z));
  const fx = tuboLuz([V3(-2.2, 0.35, -1.5), V3(0.8, 1.0, -1.5), V3(3.0, 1.8, -1.5), V3(PX0 + 2.2, ALTO + 3.6, -1.5)], "#3ddc84", 0.06);
  scene.add(fx);

  // El cliente camina y sube
  const cl = (await cliente()).montar(scene);
  const sC = sombra(0.7); scene.add(sC);
  const eC = etiquetaSobre("YOU"); scene.add(eC);
  const RITMO = 1.15, T0 = 55.5, PASOS = 9, S0 = X0 - 1.5 * TR;
  const tPaso = (k) => T0 + (k * MEDIO) / RITMO;
  const TFIN = tPaso(PASOS);
  const T = { steps: 56.05, shop: 58.2, pin: 59.25, turn: TFIN + 0.1, plan: 60.3, budget: 61.3 };
  function update(t) {
    // Los escalones salen del suelo uno tras otro («we can create a strategy»)
    escalon.forEach((g, i) => { const k = seg(t, T.steps + i * 0.11, T.steps + 0.32 + i * 0.11, E.outBack); g.scale.set(1, Math.max(0.001, k), 1); g.visible = k > 0.001; });
    const pisoT = (x) => (x < X0 ? 0 : x >= PX0 ? ALTO : piso(x) * clamp((t - T.steps - Math.floor((x - X0) / TR) * 0.11) / 0.32));
    const turnK = seg(t, T.turn, T.turn + 0.55, E.inOut);
    const res = andar(cl, t, { t0: T0, ritmo: RITMO, rotY: Math.PI / 2, origen: V3(0, 0, 0.4), s0: S0, pasos: PASOS, piso: pisoT });
    cl.root.rotation.y = lerp(Math.PI / 2, 0.5, turnK);
    const sube = seg(t, T.budget + 0.9, T.budget + 1.3, E.outBack) * (1 - seg(t, 62.7, 63.0));
    if (turnK > 0) {
      cl.anima([["Idle_Loop", t, 1]]);
      if (sube > 0) { brazo(cl, "l", local(cl, 0.55, 2.45, 0.3), sube); brazo(cl, "r", local(cl, -0.55, 2.45, 0.3), sube); }
    }
    const mira = t < T.shop + 0.2 ? local(cl, 0, 1.7, 3) : t < T.turn ? shop.position.clone().add(V3(0, 2.2, 0)) : t < T.plan - 0.1 ? camera.position.clone() : t < T.budget ? board.position.clone().add(V3(0, 1.5, 0)) : PILA.clone().add(V3(0, 0.5, 0));
    mirar(cl, mira, 0.55);
    cl.seguir();
    const yPie = cl.root.position.x >= PX0 - 0.2 ? ALTO : 0;
    bajo(cl, sC, t > tPaso(6) ? ALTO : pisoT(cl.root.position.x));
    sC.visible = cl.root.position.x < X0 - 0.2 || cl.root.position.x > PX0 + 0.25;
    void yPie; void res;
    ponerEtiqueta(cl, eC, seg(t, 55.6, 55.9) * (1 - seg(t, 56.35, 56.65)));
    // Escalones que se encienden al pisarlos
    huellaM.forEach((m, i) => { m.emissiveIntensity = seg(t, tPaso(i + 2) - 0.05, tPaso(i + 2) + 0.2) * 0.55; });
    topM.emissiveIntensity = seg(t, tPaso(7) - 0.05, tPaso(7) + 0.3) * 0.25;
    fx.reveal(seg(t, T.steps, tPaso(7), E.inOut));
    // El negocio aparece en su lugar
    const sk = seg(t, T.shop, T.shop + 0.55, E.outBack);
    shop.visible = sk > 0.001; shop.scale.set(SE, SE * Math.max(0.001, sk), SE);
    fantasma.visible = t < T.shop + 0.2;
    fantasma.traverse((m) => { if (m.isMesh) m.material.opacity = 0.32 * (0.75 + Math.sin(t * 5) * 0.25) * (1 - seg(t, T.shop, T.shop + 0.2)); });
    plat.children.forEach((c) => { if (c.userData.raya) c.visible = t < T.shop + 0.1; });
    polvo.update(clamp((t - T.shop - 0.25) / 0.9), 1.6);
    shop.userData.win.emissiveIntensity = 0.3 + seg(t, T.shop + 0.4, T.shop + 0.8) * 1.0;
    const pk = seg(t, T.pin, T.pin + 0.55, E.outBounce);
    pin.position.set(SX, ALTO + SE * 1.75 + 0.1 + lerp(4, 0, pk) + (pk >= 1 ? Math.sin(t * 2.4) * 0.06 : 0), SZ);
    pin.rotation.y = Math.sin(t * 1.8) * 0.35; pin.visible = t > T.pin;
    burstAt(pinSp, t, T.pin + 0.42, pin.position.clone().add(V3(0, 0.4, 0)), 1.3);
    // Plan con sus marcas
    const bk = seg(t, T.plan - 0.2, T.plan + 0.25, E.outBack);
    board.visible = bk > 0.001; board.scale.setScalar(Math.max(0.001, bk));
    checks.forEach((c, i) => { const ti = [T.plan + 0.35, T.plan + 0.8, 62.25][i]; const k = seg(t, ti, ti + 0.22, E.outBack); c.scale.setScalar(Math.max(0.001, k) * 1.3); c.visible = k > 0.001; });
    // Monedas: brotan del escalón al pisarlo, giran y luego forman la pila
    monedas.forEach((m, i) => {
      const tp = tPaso(i + 2) + 0.05;
      const k = seg(t, tp, tp + 0.25, E.outBack);
      const hx = X0 + (i + 0.5) * TR, hy = (i + 1) * R;
      // Brota del escalón y queda flotando sobre el camino, más arriba de su cabeza.
      const flota = V3(hx, hy + lerp(0.3, 2.65, E.outBack(clamp((t - tp) / 0.45))) + Math.sin(t * 3 + i) * 0.05, lerp(0.9, 0.4, E.out(clamp((t - tp) / 0.45))));
      const tv = T.budget + i * 0.16, kv = clamp((t - tv) / 0.5);
      const enPila = PILA.clone().add(V3(Math.sin(i * 2.1) * 0.015, 0.12 + i * 0.075, Math.cos(i * 1.7) * 0.015));
      m.visible = t > tp;
      m.scale.setScalar(Math.max(0.001, k));
      if (kv <= 0) { m.position.copy(flota); m.rotation.set(0, t * 3.2 + i, 0); }
      else {
        m.position.lerpVectors(flota, enPila, E.inOut(kv)); m.position.y += Math.sin(kv * Math.PI) * 1.0;
        m.rotation.set(lerp(0, -Math.PI / 2, E.inOut(kv)), lerp(t * 3.2 + i, i * 0.7, E.out(kv)), 0);
      }
      burstAt(brillos[i], t, tp, flota, 0.5);
    });
    burstAt(pilaSp, t, T.budget + (N - 1) * 0.16 + 0.5, PILA.clone().add(V3(0, 0.45, 0)), 0.8);
    // Cámara: sigue al cliente mientras sube; arriba muestra el negocio completo
    const cx = cl.root.position.x, cy = cl.root.position.y;
    const sigue = [cx + 1.1, cy + 1.35, 6.1], sigueT = [cx + 0.6, cy + 0.55, 0];
    const fin = [PX0 + 2.05, ALTO + 2.1, 7.9], finT = [PX0 + 2.15, ALTO + 0.95, -0.6];
    const k = seg(t, 59.2, 60.6, E.inOutSine);
    const p = sigue.map((v, i) => lerp(v, fin[i], k)), tg = sigueT.map((v, i) => lerp(v, finT[i], k));
    const fin2 = seg(t, 61.2, 63.0, E.inOutSine);
    camera.position.set(p[0] + fin2 * 0.1, p[1] - fin2 * 0.1, p[2] - fin2 * 1.1); camera.lookAt(tg[0] + fin2 * 0.05, tg[1] - fin2 * 0.05, tg[2] + fin2 * 0.3);
    camera.fov = lerp(46, 50, k); camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.4, envI: 0.6 };
}

// ======================= ENGRANAJES =======================
// Engranaje con dientes que faltan, una grieta en V y un pedazo roto.
function forma(r, dientes, o = {}) {
  const s = new THREE.Shape();
  const n = dientes * 4, roto = o.roto ?? [], grieta = o.grieta;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const q = i % 4;
    const d = Math.floor(i / 4) % dientes;
    let rad = (q === 1 || q === 2) && !roto.includes(d) ? r : r * 0.82;
    if (o.mordida && Math.abs(Math.atan2(Math.sin(a - o.mordida[0]), Math.cos(a - o.mordida[0]))) < o.mordida[1]) rad = r * 0.7;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    if (grieta && i < n && Math.abs(a + Math.PI * 2 / n / 2 - grieta[0]) < Math.PI / n) {
      // Grieta: una cuña angosta hacia el centro.
      const g0 = grieta[0], prof = grieta[1];
      s.lineTo(Math.cos(g0 - 0.03) * r * 0.8, Math.sin(g0 - 0.03) * r * 0.8);
      s.lineTo(Math.cos(g0 + 0.012) * r * (0.8 - prof), Math.sin(g0 + 0.012) * r * (0.8 - prof));
      s.lineTo(Math.cos(g0 + 0.05) * r * 0.8, Math.sin(g0 + 0.05) * r * 0.8);
    }
  }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.22, 0, Math.PI * 2, true); s.holes.push(h);
  if (o.ventanas) for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3; const w = new THREE.Path(); w.absarc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.13, 0, Math.PI * 2, true); s.holes.push(w); }
  const g = new THREE.ExtrudeGeometry(s, { depth: o.grosor ?? 0.26, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -(o.grosor ?? 0.26) / 2);
  return g;
}
// Óxido con grietas (las coordenadas de la cara son las de la forma: se escala con repeat).
function oxidoTex(seed, r) {
  const rr = prng(seed);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#8a6a55"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = ["#a0522d", "#7a3d1c", "#b8743c", "#5e4a40", "#9a8577", "#c0662a"][i % 6]; g.globalAlpha = 0.25 + rr() * 0.45; g.beginPath(); g.arc(rr() * w, rr() * h, 6 + rr() * 34, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    g.strokeStyle = "#1a0f0a"; g.lineCap = "round";
    for (let k = 0; k < 5; k++) {
      let x = w / 2 + (rr() - 0.5) * 80, y = h / 2 + (rr() - 0.5) * 80; const a0 = rr() * Math.PI * 2;
      g.lineWidth = 7; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 9; s++) { const a = a0 + (rr() - 0.5) * 1.0; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); g.lineWidth = Math.max(2, 7 - s * 0.6); }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(1 / (2.1 * r), 1 / (2.1 * r)); t.offset.set(0.5, 0.5);
  return t;
}
function brilloTex() { return dotTex(); }

export async function engranajesChat(ctx) {
  const { scene, camera, key: luz, rim } = stage({ top: "#1b1640", bottom: "#3f2670", fog: "#2a1e50", fogNear: 14, fogFar: 36, keyColor: "#fff0dc", key: 2.5, keyPos: [3, 7, 7], rimColor: "#b48cff", rim: 2.0, rimPos: [-5, 5, -2], hemiTop: "#a58cff", hemiBottom: "#1a1030", hemi: 0.65, shadowSize: 5 });
  luz.target.position.set(0, 3.2, -0.4);
  const r = prng(65);
  // El cuarto de máquinas: piso, pared con remaches, tubos y un medidor
  scene.add(at(mesh(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2), mat("#2b2350", { r: 0.75 })), 0, 0, 2));
  const pared = at(mesh(G.box(16, 9, 0.3, 0.05), mat("#3a2f68", { r: 0.8 })), 0, 4.5, -1.6); scene.add(pared);
  const panel = at(mesh(G.box(5.4, 4.2, 0.12, 0.08), mat("#2a2252", { r: 0.55, m: 0.3 })), 0.2, 3.85, -1.4); scene.add(panel);
  const remM = mat("#8f86c0", { r: 0.35, m: 0.7 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; scene.add(at(mesh(G.sph(0.05, 10), remM), 0.2 + Math.cos(a) * 2.55, 3.85 + Math.sin(a) * 1.95, -1.32)); }
  const tubo = mat("#5a4a9a", { r: 0.35, m: 0.6 });
  for (const y of [6.3, 6.65]) { const c = mesh(G.cyl(0.1, 0.1, 14, 14), tubo); c.rotation.z = Math.PI / 2; c.position.set(0, y, -1.3); scene.add(c); }
  for (const x of [-3.3, 3.3]) scene.add(at(mesh(G.cyl(0.1, 0.1, 7, 14), tubo), x, 3.1, -1.3));
  scene.add(at(mesh(G.box(16, 0.35, 0.5, 0.05), mat("#231c45", { r: 0.7 })), 0, 0.17, -1.4));
  // Medidor de crecimiento (rojo → verde) y lámpara de alerta
  const medidor = at(new THREE.Group(), -1.3, 5.3, -1.25); medidor.scale.setScalar(0.85); scene.add(medidor);
  medidor.add(mesh(G.cyl(0.55, 0.55, 0.12, 40), mat("#f5f2ff", { r: 0.5 })).rotateX(Math.PI / 2));
  const arcoTex = canvasTex(256, 256, (g) => {
    const seg3 = [["#ff4d4d", Math.PI, Math.PI * 1.33], ["#ffc21a", Math.PI * 1.33, Math.PI * 1.66], ["#2fbf71", Math.PI * 1.66, Math.PI * 2]];
    for (const [c, a0, a1] of seg3) { g.strokeStyle = c; g.lineWidth = 30; g.beginPath(); g.arc(128, 140, 92, a0, a1); g.stroke(); }
    g.fillStyle = "#1b1928"; g.font = "700 34px Poppins"; g.textAlign = "center"; g.fillText("GROWTH", 128, 210);
  });
  medidor.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.52, 40), new THREE.MeshBasicMaterial({ map: arcoTex, transparent: true })), 0, 0, 0.07));
  const aguja = at(new THREE.Group(), 0, -0.04, 0.09); medidor.add(aguja);
  aguja.add(at(mesh(G.box(0.035, 0.4, 0.02, 0.01), mat("#1b1928", { r: 0.4 }), false), 0, 0.18, 0));
  aguja.add(mesh(G.cyl(0.05, 0.05, 0.04, 16), mat("#1b1928")).rotateX(Math.PI / 2));
  const lampM = new THREE.MeshStandardMaterial({ color: "#ff3b3b", emissive: "#ff2020", emissiveIntensity: 1.5, roughness: 0.3 });
  const lampara = at(mesh(G.sph(0.2, 24), lampM), 1.7, 5.35, -1.2); scene.add(lampara);
  scene.add(at(mesh(G.cyl(0.24, 0.26, 0.12, 24), mat("#1b1928", { r: 0.5 })), 1.7, 5.16, -1.2));
  const luzAlerta = new THREE.PointLight("#ff3030", 0, 4, 1.8); luzAlerta.position.set(1.7, 5.1, -0.6); scene.add(luzAlerta);

  // Tren de engranajes: tres ejes. Distancia entre centros: 0.91 * (r1 + r2).
  const DEF = [{ r: 0.9, n: 12 }, { r: 0.6, n: 8 }, { r: 0.75, n: 10 }];
  const c1 = V3(-0.8, 3.65, -0.85);
  const c2 = c1.clone().add(V3(Math.cos(0.42), Math.sin(0.42), 0).multiplyScalar(0.91 * (0.9 + 0.6)));
  const c3 = c2.clone().add(V3(Math.cos(-0.85), Math.sin(-0.85), 0).multiplyScalar(0.91 * (0.6 + 0.75)));
  const centros = [c1, c2, c3];
  // Fase: el diente de uno cae en el hueco del otro.
  const paso = (n) => (Math.PI * 2) / n;
  const fases = [0];
  for (let i = 1; i < 3; i++) {
    const a = Math.atan2(centros[i].y - centros[i - 1].y, centros[i].x - centros[i - 1].x);
    const n1 = DEF[i - 1].n, n2 = DEF[i].n;
    // f1 + f2 ≡ 0.5 (mod 1) con fi = (ángulo del contacto - θi)/paso - 0.375
    fases.push(a + Math.PI - paso(n2) * (1.25 - (a - fases[i - 1]) / paso(n1)));
  }
  const giro = (i, th) => { let w = th; for (let k = 1; k <= i; k++) w = -w * (DEF[k - 1].n / DEF[k].n); return w + fases[i]; };
  // Ejes en la pared
  centros.forEach((c) => { scene.add(at(mesh(G.cyl(0.13, 0.13, 0.9, 20), mat("#cfd3dc", { m: 0.8, r: 0.3 })).rotateX(Math.PI / 2), c.x, c.y, c.z - 0.35)); });
  // Los viejos: oxidados, rajados, sin dientes
  const rotos = [
    { roto: [2, 3, 7], grieta: [1.2, 0.45], mordida: [4.2, 0.35] },
    { roto: [1, 5], grieta: [3.6, 0.4] },
    { roto: [0, 4, 6], grieta: [5.4, 0.5], mordida: [2.2, 0.3] },
  ];
  const viejos = DEF.map((d, i) => {
    const g = new THREE.Group(); g.position.copy(centros[i]); scene.add(g);
    const tx = oxidoTex(70 + i, d.r);
    const m = new THREE.MeshStandardMaterial({ map: tx, color: "#d8c8bc", roughness: 0.92, metalness: 0.15 });
    const lado = new THREE.MeshStandardMaterial({ color: "#6b4a36", roughness: 0.95, metalness: 0.1 });
    g.add(mesh(forma(d.r, d.n, rotos[i]), [m, lado]));
    return g;
  });
  // Los nuevos: morados, brillantes, con ventanas
  const nuevoM = new THREE.MeshStandardMaterial({ color: "#7b2dff", roughness: 0.32, metalness: 0.55, emissive: "#4a14b8", emissiveIntensity: 0.3 });
  const nuevoL = new THREE.MeshStandardMaterial({ color: "#c9a5ff", roughness: 0.3, metalness: 0.6 });
  const nuevos = DEF.map((d) => {
    const g = new THREE.Group(); scene.add(g);
    g.add(mesh(forma(d.r, d.n, { ventanas: true, grosor: 0.28 }), [nuevoM, nuevoL]));
    g.add(at(mesh(G.cyl(d.r * 0.27, d.r * 0.27, 0.34, 24), mat("#f5f2ff", { r: 0.35, m: 0.3 })).rotateX(Math.PI / 2), 0, 0, 0));
    return g;
  });
  // Chispas y humo donde se traban
  const chispas = [0, 1].map((i) => { const s = sparkles(26, i ? "#ffd27a" : "#ffb347", 0.1, 90 + i); scene.add(s); return s; });
  const humo = [0, 1, 2].map((i) => { const d = dustPuff(8, "#5a5170", 40 + i); scene.add(d); return d; });
  const llegada = [0, 1, 2].map((i) => { const s = sparkles(30, "#e2cfff", 0.13, 120 + i); scene.add(s); return s; });
  // Banco de trabajo delante de la pared: ahí caen los engranajes viejos
  const BY = 1.15;
  const banco = at(new THREE.Group(), 0.2, 0, 0.0); scene.add(banco);
  banco.add(at(mesh(G.box(6.2, 0.14, 1.5, 0.04), mat("#4a3d7a", { r: 0.5, m: 0.4 })), 0, BY - 0.07, 0));
  banco.add(at(mesh(G.box(6.2, 0.05, 0.06, 0.01), mat("#ffc21a", { r: 0.5 })), 0, BY - 0.02, 0.76));
  for (const x of [-2.9, 2.9]) for (const z of [-0.6, 0.6]) banco.add(at(mesh(G.box(0.12, BY - 0.14, 0.12, 0.02), mat("#2a2252", { r: 0.5, m: 0.4 })), x, (BY - 0.14) / 2, z));
  const restos = [];
  for (let i = 0; i < 9; i++) { const m = mesh(G.box(0.12 + r() * 0.12, 0.05, 0.1 + r() * 0.1, 0.02), mat(["#7a3d1c", "#8a6a55", "#5e4a40"][i % 3], { r: 0.9 })); m.position.set(-2.2 + r() * 4.4, BY + 0.025, -0.5 + r() * 1.1); m.rotation.y = r() * 3; scene.add(m); restos.push(m); }
  const flecha = tuboLuz([V3(-2.0, 0.6, 0.2), V3(-0.6, 1.0, 0.2), V3(0.9, 1.9, 0.2), V3(1.8, 3.2, 0.2), V3(2.1, 5.4, 0.2)], "#3ddc84", 0.075);
  scene.add(flecha);

  // Tiempos (voz: «Just tell me what your business needs, and I'll propose simple, practical solutions focused on growth»)
  const T = { cambio: [65.25, 65.95, 66.6], encaje: [65.85, 66.55, 67.1], gira: 67.5, crece: 67.65 };
  // Trabado: avanza a tirones, rebota y se queda quieto.
  function trabado(t) {
    const P = 0.82, k = Math.floor(t / P), f = (t / P) % 1;
    const base = k * 0.11;
    const ade = f < 0.28 ? E.out(f / 0.28) * 0.2 : f < 0.42 ? 0.2 - E.out((f - 0.28) / 0.14) * 0.09 : 0.11;
    const tiembla = f > 0.28 && f < 0.5 ? Math.sin(t * 90) * 0.012 * (1 - (f - 0.28) / 0.22) : 0;
    return { th: base + ade - 0.11 + tiembla, golpe: k * P + 0.28 * P };
  }
  function update(t) {
    const tr = trabado(t);
    const giraK = seg(t, T.gira, T.gira + 0.6, E.in);
    const libre = Math.max(0, t - T.gira);
    const th = tr.th * (1 - giraK) + (libre * libre * 0.9 + libre * 1.2) * 1.0;
    // Viejos: se traban, tiemblan, salen volando cuando llega el nuevo
    viejos.forEach((g, i) => {
      // Sale empujado, cae al piso con un rebote y se queda tirado.
      const u = clamp((t - T.cambio[i]) / 0.75);
      const cae = u < 0.78 ? (u / 0.78) * (u / 0.78) : 1 - Math.sin(((u - 0.78) / 0.22) * Math.PI) * 0.08;
      const bamboleo = u > 0 ? V3() : V3(Math.sin(t * 7 + i) * 0.02, Math.cos(t * 5 + i * 2) * 0.02, 0);
      const suelo = V3([-1.45, 0.3, 1.8][i], BY + DEF[i].r * 0.3 + 0.04, [-0.05, 0.3, 0.0][i]);
      g.position.copy(centros[i]).add(bamboleo).lerp(V3(suelo.x, centros[i].y, suelo.z), E.out(clamp(u * 1.3)));
      g.position.y = lerp(centros[i].y, suelo.y, cae);
      const ec = E.out(clamp(u * 1.2));
      g.rotation.set(lerp(0, -1.25 + i * 0.08, ec), lerp(0, [0.4, -0.3, 0.5][i], ec), giro(i, tr.th) + ec * 2.2 * (i % 2 ? 1 : -1));
      g.visible = true;
    });
    // Nuevos: llegan girando desde arriba a la derecha y encajan
    nuevos.forEach((g, i) => {
      const ent = seg(t, T.cambio[i] - 0.1, T.encaje[i], E.out);
      const desde = V3(3.6 + i * 0.4, 6.2 + i * 0.3, 1.2);
      g.position.lerpVectors(desde, centros[i], ent);
      g.position.z += Math.sin(ent * Math.PI) * 0.6;
      g.visible = t > T.cambio[i] - 0.1;
      const s = 0.4 + 0.6 * E.outBack(clamp((t - T.cambio[i] + 0.1) / (T.encaje[i] - T.cambio[i] + 0.1)));
      g.scale.setScalar(Math.max(0.001, s));
      const conTodos = t >= T.encaje[2];
      g.rotation.set(0, (1 - ent) * 0.8, ent < 1 ? (1 - ent) * 4 + giro(i, tr.th) : giro(i, conTodos ? th : tr.th));
      llegada[i] && burstAt(llegada[i], t, T.encaje[i], centros[i].clone().add(V3(0, 0, 0.35)), 1.0);
    });
    // Chispas en los golpes (solo mientras hay viejos trabados)
    const hayViejos = t < T.cambio[2] + 0.2;
    [[0, 1], [1, 2]].forEach(([a, b], k) => {
      const pc = centros[a].clone().lerp(centros[b], DEF[a].r / (DEF[a].r + DEF[b].r)).add(V3(0, 0, 0.25));
      burstAt(chispas[k], t, hayViejos ? tr.golpe + k * 0.05 : -10, pc, 0.55);
    });
    humo.forEach((h, i) => { const t0 = 63.0 + i * 0.9 + (i % 2) * 0.3; const ph = ((t - t0) % 2.2 + 2.2) % 2.2; h.position.copy(centros[i % 3]).add(V3(0.3, 0.4, 0.3)); h.update(t < T.cambio[2] && t > t0 ? ph / 1.6 : 0, 0.6); });
    // Alerta roja → verde; aguja del medidor sube con el crecimiento
    const ok = seg(t, T.gira, T.gira + 0.3);
    lampM.color.set("#ff3b3b").lerp(new THREE.Color("#2fe07a"), ok); lampM.emissive.set("#ff2020").lerp(new THREE.Color("#18c060"), ok);
    const parpadeo = ok > 0.5 ? 1 : (Math.sin(t * 9) > 0 ? 1 : 0.25);
    lampM.emissiveIntensity = 1.6 * parpadeo;
    luzAlerta.color.copy(lampM.emissive); luzAlerta.intensity = 3 * parpadeo;
    const ang = lerp(1.25, -1.15, seg(t, T.crece, T.crece + 1.1, E.outBack)) + (t < T.crece ? Math.sin(t * 13) * 0.05 : 0);
    aguja.rotation.z = ang;
    flecha.reveal(seg(t, T.crece + 0.1, T.crece + 1.3, E.inOut));
    // Cámara: de frente al tablero, se acerca; tiembla en los golpes
    const p = key(t, [[63.0, [0.45, 3.3, 6.6]], [65.2, [0.3, 3.25, 6.2], E.inOutSine], [67.4, [0.2, 3.2, 6.0], E.inOut], [69.8, [0.35, 3.4, 6.6], E.inOutSine]]);
    const tg = key(t, [[63.0, [0.25, 2.8, -0.8]], [67.4, [0.2, 2.8, -0.8]], [69.8, [0.25, 3.0, -0.8]]]);
    const [sx, sy] = hayViejos ? shake(t, tr.golpe, 0.035, 0.25) : shake(t, T.gira, 0.05, 0.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]); camera.lookAt(...tg);
    camera.fov = 46; camera.updateProjectionMatrix();
    void rim; void brilloTex;
  }
  return { scene, camera, update, bloom: 0.5, envI: 0.55 };
}
