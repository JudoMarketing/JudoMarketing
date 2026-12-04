// Escena 8: los $99 (45.4 a 59.6 s). Rehecha el 4 dic 2026 con la voz nueva
// (voz-99.json): los $99 pagan una evaluación de dónde está el negocio hoy y
// dónde debería estar; eso es la estrategia. Adentro de la estrategia va el
// plan mensual, con o sin presupuesto de anuncios, para que el negocio crezca.
//
// Tablero: la tienda de hoy (apagada) abajo, la meta (holograma) arriba, el
// camino de luz entre las dos es la estrategia. Al final la tienda recorre el
// camino y se vuelve la meta.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, sparkles, shake, text3d, roundRect, coin, tuboLuz } from "./kit.js";

// Segundos de la voz (clip 08 desde 45.0).
const V = {
  dolares: 46.12, evalua: 47.2, negocio: 48.08, hoy: 48.52, donde: 49.4, debe: 49.72, ser: 50.04,
  estrategia: 51.48, adentro: 53.0, mensual: 54.52, plan: 54.76, con: 55.4, sin: 56.04, anuncios: 56.76,
  presupuesto: 57.08, ayudar: 57.8, crecer: 58.76,
};

// ---------- texturas ----------
function rejillaTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#2a1a58"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(170,130,255,0.22)"; g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }, { repeat: [24, 24] });
}
function pastilla(txt, o = {}) {
  const tex = canvasTex(512, 150, (g, w, h) => {
    g.fillStyle = o.bg ?? "rgba(18,17,29,0.86)"; roundRect(g, 6, 6, w - 12, h - 12, (h - 12) / 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = o.borde ?? "rgba(201,165,255,0.95)"; g.stroke();
    g.fillStyle = o.color ?? "#ffffff"; g.font = "700 74px Poppins"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(txt, w / 2, h / 2 + 4);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(1.3, 0.38, 1); sp.renderOrder = 20;
  return sp;
}
// Insignia de la evaluación: ícono (web, mapa, reseñas) y una marca (✗, !, ✓).
function insignia(icono, marca) {
  const colores = { x: "#ff4d5e", "!": "#ffb020", ok: "#22c55e" };
  const tex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 108, 0, Math.PI * 2); g.fill();
    g.lineWidth = 10; g.strokeStyle = "#7b2dff"; g.stroke();
    g.strokeStyle = "#1b1928"; g.fillStyle = "#1b1928"; g.lineWidth = 10; g.lineCap = "round";
    if (icono === "web") {
      g.beginPath(); g.arc(118, 122, 52, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(118, 122, 22, 52, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(66, 122); g.lineTo(170, 122); g.stroke();
    } else if (icono === "mapa") {
      g.beginPath(); g.arc(118, 102, 40, Math.PI, 0); g.lineTo(118, 178); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(118, 102, 15, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 56; g.lineTo(118 + Math.cos(a) * r, 126 + Math.sin(a) * r); }
      g.closePath(); g.fillStyle = "#ffb400"; g.fill();
    }
    // la marca en la esquina
    g.fillStyle = colores[marca]; g.beginPath(); g.arc(186, 186, 50, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 13; g.lineCap = "round"; g.lineJoin = "round";
    if (marca === "x") { g.beginPath(); g.moveTo(168, 168); g.lineTo(204, 204); g.moveTo(204, 168); g.lineTo(168, 204); g.stroke(); }
    else if (marca === "!") { g.beginPath(); g.moveTo(186, 160); g.lineTo(186, 192); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(186, 210, 7, 0, Math.PI * 2); g.fill(); }
    else { g.beginPath(); g.moveTo(166, 188); g.lineTo(181, 203); g.lineTo(208, 172); g.stroke(); }
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(0.62, 0.62, 1); sp.renderOrder = 21;
  return sp;
}
function tarjetaTex() {
  return canvasTex(1024, 760, (g, w, h) => {
    g.fillStyle = "#ffffff"; roundRect(g, 0, 0, w, h, 64); g.fill();
    // encabezado con calendario
    g.fillStyle = "#7b2dff"; roundRect(g, 56, 52, 120, 120, 26); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(76, 92, 80, 64);
    g.fillStyle = "#7b2dff"; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(84 + i * 24, 102 + j * 24, 16, 14);
    g.fillStyle = "#12111d"; g.font = "700 96px Poppins"; g.textBaseline = "middle"; g.fillText("Monthly plan", 210, 116);
    g.fillStyle = "#ece6fb"; roundRect(g, 56, 220, w - 112, 470, 36); g.fill();
    g.fillStyle = "#6b6680"; g.font = "700 54px Poppins"; g.textAlign = "center";
    ["W1", "W2", "W3", "W4"].forEach((s, i) => g.fillText(s, 56 + ((w - 112) / 4) * (i + 0.5), 640));
  });
}
function interruptorTex() {
  return canvasTex(1024, 300, (g, w, h) => {
    g.fillStyle = "#ffffff"; roundRect(g, 0, 0, w, h, h / 2); g.fill();
    g.fillStyle = "#12111d"; g.font = "700 104px Poppins"; g.textBaseline = "middle"; g.fillText("Paid ads", 90, h / 2 + 6);
  });
}

// ---------- la tienda (materiales propios: se animan) ----------
function rayas(a, b, n = 8) {
  return canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * w) / n, 0, w / n + 1, h); } });
}
function tiendaViva() {
  const g = new THREE.Group();
  const w = 1.8, h = 1.5, d = 1.4;
  const M = {
    pared: new THREE.MeshStandardMaterial({ color: "#f3e6d6", roughness: 0.8 }),
    techo: new THREE.MeshStandardMaterial({ color: "#56468a", roughness: 0.7 }),
    toldo: new THREE.MeshStandardMaterial({ map: rayas("#7b2dff", "#ffffff"), roughness: 0.65 }),
    puerta: new THREE.MeshStandardMaterial({ color: "#6b3fd1", roughness: 0.5 }),
    vitrina: new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: 0, roughness: 0.3 }),
    letrero: new THREE.MeshStandardMaterial({ map: textTex("OPEN", { bg: "#1b1928", color: "#fff", size: 150, w: 1024, h: 256, radius: 60 }), roughness: 0.5, emissive: "#ffffff", emissiveIntensity: 0 }),
  };
  M.toldo.map.colorSpace = THREE.SRGBColorSpace;
  g.add(at(mesh(G.box(w, h, d, 0.08), M.pared), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.12, 0.16, d + 0.12, 0.05), M.techo), 0, h + 0.08, 0));
  const toldo = at(mesh(G.box(w + 0.1, 0.08, 0.55, 0.03), M.toldo), 0, h * 0.72, d / 2 + 0.25); toldo.rotation.x = 0.35; g.add(toldo);
  g.add(at(mesh(G.box(0.42, 0.75, 0.06, 0.03), M.puerta), -w * 0.25, 0.38, d / 2 + 0.02));
  g.add(at(mesh(G.box(w * 0.38, 0.55, 0.06, 0.03), M.vitrina), w * 0.2, 0.55, d / 2 + 0.02));
  g.add(at(mesh(G.box(w * 0.7, 0.28, 0.06, 0.04), M.letrero), 0, h * 0.9 + 0.1, d / 2 + 0.05));
  // segundo piso (aparece al crecer)
  const piso2 = new THREE.Group();
  piso2.add(at(mesh(G.box(w * 0.86, 0.95, d * 0.86, 0.08), M.pared), 0, h + 0.16 + 0.475, -0.05));
  for (const x of [-0.45, 0.45]) piso2.add(at(mesh(G.box(0.42, 0.42, 0.05, 0.03), M.vitrina), x, h + 0.7, d * 0.43 - 0.02));
  piso2.add(at(mesh(G.box(w * 0.94, 0.14, d * 0.94, 0.05), M.techo), 0, h + 0.16 + 0.95 + 0.07, -0.05));
  g.add(piso2);
  g.userData = { M, piso2 };
  return g;
}
// Meta en holograma: la misma tienda grande, de luz morada.
function holograma(t0) {
  const g = tiendaViva();
  const holo = new THREE.MeshBasicMaterial({ color: new THREE.Color("#b98cff").multiplyScalar(1.1), transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
  const linea = new THREE.LineBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(1.4), transparent: true, opacity: 0.9, toneMapped: false });
  const lineas = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.material = holo; o.castShadow = false; o.receiveShadow = false;
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), linea);
    l.position.copy(o.position); l.rotation.copy(o.rotation); l.scale.copy(o.scale);
    lineas.push([o.parent, l]);
  });
  for (const [p, l] of lineas) p.add(l);
  g.userData.holo = holo; g.userData.linea = linea;
  return g;
}

export async function diagnostico(ctx) {
  const { scene, camera, key: luz } = stage({ top: "#100828", bottom: "#341a78", keyColor: "#fff0dc", key: 2.4, keyPos: [4, 10, 7], rimColor: "#a855f7", rim: 2.2, rimPos: [-6, 5, -6], hemiTop: "#9c7bff", hemiBottom: "#1a0f2e", hemi: 0.55, shadowSize: 7, fov: 40, fog: "#2b1665", fogNear: 16, fogFar: 42 });
  luz.target.position.set(0, 0, -0.8);
  luz.shadow.radius = 4;
  // Tablero que llega al horizonte (sin bordes flotando).
  const piso = mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: rejillaTex(), roughness: 0.85, metalness: 0 }), false);
  piso.rotation.x = -Math.PI / 2; scene.add(piso);
  const bok = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.5, 1.3), transparent: true, opacity: 0.3, depthWrite: false });
  const rb = prng(306);
  for (let i = 0; i < 22; i++) scene.add(at(mesh(G.sph(0.05 + rb() * 0.1, 10), bok, false), (rb() - 0.5) * 14, 2 + rb() * 7, -8 - rb() * 8));

  // $99
  const goldM = new THREE.MeshStandardMaterial({ color: "#ffc533", metalness: 0.75, roughness: 0.38, emissive: "#ff9a1a", emissiveIntensity: 0.18 });
  const price = text3d(ctx.font, "$99", { size: 2.0, depth: 0.7, mat: goldM, side: mat("#6a22e8", { r: 0.5, m: 0.2 }), bevel: 0.08, bevelSize: 0.05 });
  scene.add(price);
  const shock = mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(1.2), transparent: true }), false);
  shock.rotation.x = Math.PI / 2; scene.add(shock);
  const sp = sparkles(36, "#ffe3a0", 0.13, 13); scene.add(sp);

  // Hoy: la tienda apagada; la meta: el holograma grande.
  const P0 = new THREE.Vector3(-0.95, 0, 2.5), P1 = new THREE.Vector3(0.85, 0, -4.3);
  const tienda = tiendaViva(); tienda.position.copy(P0); tienda.rotation.y = 0.25; scene.add(tienda);
  const { M, piso2 } = tienda.userData;
  const meta = holograma(); meta.position.copy(P1); meta.rotation.y = -0.15; meta.scale.setScalar(1.3); scene.add(meta);
  meta.userData.piso2.visible = true;
  const haz = mesh(new THREE.CylinderGeometry(1.7, 1.9, 7, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#a66bff"), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), false);
  haz.position.set(P1.x, 3.5, P1.z); scene.add(haz);
  const eHoy = pastilla("TODAY"); scene.add(eHoy);
  const eMeta = pastilla("GOAL", { bg: "rgba(123,45,255,0.92)", borde: "rgba(255,255,255,0.9)" }); scene.add(eMeta);
  const insignias = [insignia("web", "x"), insignia("mapa", "!"), insignia("resenas", "ok")];
  insignias.forEach((s) => scene.add(s));
  const tIns = [47.75, 48.1, 48.5];

  // Lupa que revisa la tienda de hoy
  const lupa = new THREE.Group(); scene.add(lupa);
  lupa.add(mesh(new THREE.TorusGeometry(0.42, 0.065, 12, 48), mat("#2a1f4a", { r: 0.5, m: 0.2 })));
  const mango = at(mesh(G.cap(0.065, 0.62, 10), mat(C.purple, { r: 0.55 })), 0.45, -0.52, 0); mango.rotation.z = 0.7; lupa.add(mango);
  lupa.add(mesh(new THREE.CircleGeometry(0.4, 40), new THREE.MeshBasicMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.22, depthWrite: false }), false));
  lupa.add(at(mesh(new THREE.CircleGeometry(0.4, 40, 0.6, 1.0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.25, depthWrite: false }), false), 0, 0, 0.01));

  // La estrategia: un camino de luz de hoy a la meta, con tres paradas.
  const ruta = [new THREE.Vector3(-0.35, 0.07, 1.55), new THREE.Vector3(1.0, 0.07, 0.45), new THREE.Vector3(-0.55, 0.07, -1.0), new THREE.Vector3(0.7, 0.07, -2.3), new THREE.Vector3(0.85, 0.07, -3.2)];
  const camino = tuboLuz(ruta, "#a855f7", 0.07); scene.add(camino);
  const curva = new THREE.CatmullRomCurve3(ruta);
  const paradas = [0.25, 0.5, 0.75].map((u) => {
    const d = mesh(G.cyl(0.26, 0.3, 0.1, 32), mat("#ffffff", { r: 0.6, emissive: "#b98cff", ei: 0.35, unique: true }));
    d.position.copy(curva.getPointAt(u)); d.position.y = 0.05; scene.add(d); return d;
  });
  const estrategia = text3d(ctx.font, "STRATEGY", { size: 0.52, depth: 0.16, mat: mat("#ffffff", { r: 0.55 }), side: mat(C.purple, { r: 0.55 }), bevel: 0.025, bevelSize: 0.02 });
  scene.add(estrategia);

  // Adentro: el plan mensual y el interruptor de anuncios.
  const plan = new THREE.Group(); scene.add(plan);
  plan.add(mesh(G.box(2.7, 2.0, 0.12, 0.1), mat("#ffffff", { r: 0.6 })));
  const cara = at(mesh(new THREE.PlaneGeometry(2.6, 1.93), new THREE.MeshBasicMaterial({ map: tarjetaTex(), transparent: true, toneMapped: false }), false), 0, 0, 0.065); plan.add(cara);
  const barras = [0, 1, 2, 3].map((i) => {
    const b = mesh(G.box(0.34, 1, 0.06, 0.04), mat(i === 3 ? "#ff8a1a" : C.purple, { r: 0.5 }), false);
    b.position.set(-0.93 + i * 0.62, -0.32, 0.1); plan.add(b); return b;
  });
  const vistoTex = canvasTex(256, 256, (g) => {
    g.fillStyle = "#22c55e"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 30; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(70, 132); g.lineTo(110, 172); g.lineTo(186, 92); g.stroke();
  });
  const visto = mesh(new THREE.CircleGeometry(0.26, 40), new THREE.MeshBasicMaterial({ map: vistoTex, transparent: true, toneMapped: false }), false);
  visto.position.set(1.2, 0.86, 0.14); plan.add(visto);
  const inter = new THREE.Group(); scene.add(inter);
  inter.add(mesh(G.box(2.3, 0.68, 0.12, 0.3), mat("#ffffff", { r: 0.6 })));
  inter.add(at(mesh(new THREE.PlaneGeometry(2.24, 0.66), new THREE.MeshBasicMaterial({ map: interruptorTex(), transparent: true, toneMapped: false }), false), 0, 0, 0.065));
  const pista = at(mesh(G.box(0.78, 0.4, 0.08, 0.19), new THREE.MeshStandardMaterial({ color: "#c9c4d6", roughness: 0.5 }), false), 0.62, 0, 0.1); inter.add(pista);
  const perilla = at(mesh(G.sph(0.16, 24), mat("#ffffff", { r: 0.4 }), false), 0.45, 0, 0.17); inter.add(perilla);
  const oroM = new THREE.MeshStandardMaterial({ color: "#ffc533", metalness: 0.3, roughness: 0.42, emissive: "#ff9a1a", emissiveIntensity: 0.3 });
  const monedas = [0, 1, 2, 3, 4].map(() => {
    const c = new THREE.Group();
    const cuerpo = mesh(G.cyl(0.15, 0.15, 0.04, 32), oroM, false); cuerpo.rotation.x = Math.PI / 2; c.add(cuerpo);
    const borde = mesh(new THREE.TorusGeometry(0.135, 0.014, 8, 32), oroM, false); borde.position.z = 0.022; c.add(borde);
    scene.add(c); return c;
  });

  const T = { drop: 45.62, slam: 45.92, up: 46.95 };
  const gris = new THREE.Color("#a7a1b3"), crema = new THREE.Color("#f3e6d6");
  const _v = new THREE.Vector3();
  // Un punto fijo en la pantalla: a d unidades frente a la cámara, desplazado (x, y).
  const enPantalla = (d, x, y, v = new THREE.Vector3()) => v.set(x, y, -d).applyQuaternion(camera.quaternion).add(camera.position);
  function update(t) {
    // Cámara
    const cp = key(t, [[45.4, [0, 3.0, 12.4]], [45.9, [0, 2.6, 11.6], E.in], [46.95, [0.1, 4.2, 11.0], E.inOutSine],
      [47.9, [0, 10.6, 8.4], E.inOut], [50.2, [0.15, 10.9, 8.3], E.inOutSine], [52.6, [0.1, 10.7, 8.2], E.inOutSine],
      [54.2, [0.3, 5.6, 4.2], E.inOut], [57.4, [0.35, 5.5, 4.0], E.inOutSine], [58.4, [0.1, 10.6, 8.6], E.inOut], [59.6, [0.15, 10.9, 8.8], E.inOutSine]]);
    const tg = key(t, [[45.4, [0, 2.4, 0]], [45.9, [0, -0.25, 0], E.in], [46.95, [0, 1.4, -0.2], E.inOutSine],
      [47.9, [0, 0, -1.0], E.inOut], [50.2, [0.05, 0, -1.1], E.inOutSine], [52.6, [0.05, 0, -1.0], E.inOutSine],
      [54.2, [0, 1.1, -1.3], E.inOut], [57.4, [0, 1.1, -1.3], E.inOutSine], [58.4, [0.1, 0, -1.2], E.inOut], [59.6, [0.1, 0, -1.3], E.inOutSine]]);
    const [sx, sy] = shake(t, T.slam, 0.16, 0.5);
    const [sx2, sy2] = shake(t, V.crecer, 0.08, 0.4);
    camera.position.set(cp[0] + sx + sx2, cp[1] + sy + sy2, cp[2]); camera.lookAt(...tg);
    camera.fov = 44;
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // $99 cae, golpea y sube a ser el encabezado.
    const dk = seg(t, T.drop, T.slam, E.in);
    const squash = t > T.slam ? 1 - Math.sin(clamp((t - T.slam) / 0.3) * Math.PI) * 0.18 : 1;
    const uk = seg(t, T.up, T.up + 0.7, E.inOut);
    const sale = seg(t, V.adentro - 0.3, V.adentro + 0.3);
    const vuelve = seg(t, 58.25, 58.75);
    const esc = lerp(1, 0.34, uk) * clamp(1 - sale + vuelve);
    const pSlam = new THREE.Vector3(0, lerp(9, 1.05, dk), 0.4);
    price.position.copy(pSlam).lerp(enPantalla(9, -0.95, 2.55), uk);
    price.scale.set(Math.max(0.001, esc) / Math.sqrt(squash), Math.max(0.001, esc) * squash, Math.max(0.001, esc));
    price.rotation.set(lerp(-0.4, 0, dk) * (1 - uk), Math.sin(t * 1.3) * 0.1 * (t > T.slam ? 1 : 0), 0);
    if (uk > 0) price.quaternion.slerp(camera.quaternion, uk);
    price.visible = esc > 0.01;
    const sk = clamp((t - T.slam) / 0.6);
    shock.visible = t > T.slam && sk < 1; shock.position.set(0, 0.06, 0.4); shock.scale.setScalar(0.5 + E.out(sk) * 5); shock.material.opacity = 1 - sk;
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => { const k = clamp((t - T.slam - s[3] * 0.2) / 1.0); const a = s[0] * Math.PI * 2; ps.setXYZ(i, Math.cos(a) * (1 + k * 2.6), 0.3 + s[1] * 2.6 * Math.sin(k * Math.PI), 0.4 + Math.sin(a) * (1 + k * 1.5)); });
    ps.needsUpdate = true; sp.material.opacity = t > T.slam ? 1 - clamp((t - T.slam - 0.7) / 0.6) : 0;

    // La tienda de hoy aparece apagada y gris.
    const ak = seg(t, 46.85, 47.35, E.outBack);
    // Al final recorre el camino y se vuelve la meta.
    const viaje = seg(t, V.ayudar - 0.1, V.crecer - 0.05, E.inOut);
    const crece = seg(t, V.crecer - 0.45, V.crecer + 0.1, E.outBack);
    const pv = viaje > 0 ? curva.getPointAt(clamp(viaje * 0.999)) : null;
    if (pv && viaje < 1) tienda.position.set(pv.x, 0, pv.z); else if (viaje >= 1) tienda.position.copy(P1); else tienda.position.copy(P0);
    const hop = Math.abs(Math.sin(viaje * Math.PI * 4)) * 0.25 * (viaje > 0 && viaje < 1 ? 1 : 0);
    tienda.position.y = hop;
    tienda.rotation.y = lerp(0.25, -0.2, viaje);
    tienda.scale.setScalar(Math.max(0.001, ak * lerp(1, 1.3, crece)));
    tienda.visible = ak > 0.001;
    piso2.visible = crece > 0.05; piso2.scale.setScalar(Math.max(0.001, crece)); piso2.position.y = 0;
    M.pared.color.copy(gris).lerp(crema, crece);
    M.toldo.color.setRGB(lerp(0.62, 1, crece), lerp(0.6, 1, crece), lerp(0.66, 1, crece));
    M.vitrina.emissiveIntensity = lerp(0, 0.9, crece);
    M.letrero.emissiveIntensity = lerp(0, 0.25, crece);

    // Lupa: entra con «evaluate», revisa la tienda y se va.
    const lk = seg(t, V.evalua - 0.1, V.evalua + 0.3, E.outBack) * (1 - seg(t, V.donde - 0.2, V.donde + 0.2));
    lupa.visible = lk > 0.001; lupa.scale.setScalar(Math.max(0.001, lk));
    const a = (t - V.evalua) * 2.4;
    lupa.position.set(P0.x + Math.cos(a) * 0.65, 1.25 + Math.sin(a * 1.3) * 0.25, P0.z + 0.85 + Math.sin(a) * 0.2);
    lupa.lookAt(camera.position); lupa.rotateZ(-0.2);
    // Insignias de la evaluación sobre la tienda de hoy.
    const fueraIns = seg(t, V.adentro - 0.4, V.adentro);
    insignias.forEach((s, i) => {
      const k = seg(t, tIns[i], tIns[i] + 0.3, E.outBack) * (1 - fueraIns);
      s.visible = k > 0.001 && viaje <= 0;
      s.position.set(P0.x + 1.55 + i * 0.78, 0.75 + Math.sin(t * 2 + i) * 0.04, P0.z + 0.35);
      s.scale.setScalar(Math.max(0.001, k) * 0.62);
    });
    const hk = seg(t, V.hoy - 0.25, V.hoy + 0.05, E.outBack) * (1 - fueraIns);
    eHoy.visible = hk > 0.001; eHoy.position.set(P0.x, 2.15, P0.z + 0.2); eHoy.scale.set(1.3 * hk, 0.38 * hk, 1);

    // La meta: sube con «where it should be».
    const mk = seg(t, V.donde - 0.15, V.ser + 0.1, E.outBack);
    meta.visible = mk > 0.001 && crece < 1;
    meta.scale.setScalar(Math.max(0.001, 1.3 * mk));
    meta.position.y = Math.sin(t * 1.6) * 0.05;
    meta.userData.holo.opacity = 0.28 * (1 - crece); meta.userData.linea.opacity = 0.9 * (1 - crece);
    haz.visible = mk > 0.001; haz.material.opacity = 0.1 * mk * (1 - crece * 0.6); haz.scale.set(1, Math.max(0.001, mk), 1);
    const gk = seg(t, V.ser - 0.2, V.ser + 0.15, E.outBack) * (1 - seg(t, V.adentro - 0.4, V.adentro));
    const gk2 = seg(t, V.crecer, V.crecer + 0.3, E.outBack);
    const gg = Math.max(gk, gk2);
    eMeta.visible = gg > 0.001; eMeta.position.set(P1.x, 3.55 + crece * 0.3, P1.z); eMeta.scale.set(1.3 * gg, 0.38 * gg, 1);

    // La estrategia: el camino se dibuja y aparece la palabra.
    const ck = seg(t, 50.85, V.estrategia + 0.1, E.inOut);
    camino.reveal(ck);
    // Las paradas se van cuando sale el plan: son claras y quedaban detrás de
    // «monthly» y «ads» en los subtítulos (contraste bajo).
    const sinParadas = 1 - seg(t, V.adentro + 0.3, V.adentro + 0.8, E.in);
    paradas.forEach((d, i) => { const k = seg(t, 50.95 + i * 0.18, 51.25 + i * 0.18, E.outBack) * sinParadas; d.scale.setScalar(Math.max(0.001, k)); d.visible = k > 0.001; });
    const ek = seg(t, V.estrategia - 0.15, V.estrategia + 0.25, E.outBack) * (1 - seg(t, V.adentro + 0.2, V.adentro + 0.7));
    estrategia.visible = ek > 0.001;
    estrategia.scale.setScalar(Math.max(0.001, ek));
    estrategia.position.set(0.2, 1.05 + Math.sin(t * 2.1) * 0.05, -0.5);
    estrategia.quaternion.copy(camera.quaternion);

    // Plan mensual: sale de la parada del medio.
    const pk = seg(t, V.adentro + 0.6, V.mensual, E.outBack) * (1 - seg(t, V.ayudar - 0.35, V.ayudar + 0.05, E.in));
    plan.visible = pk > 0.001;
    const mid = paradas[1].position;
    plan.position.copy(mid).lerp(enPantalla(4.2, 0, 0.66), pk);
    plan.scale.setScalar(Math.max(0.001, pk * 0.62));
    plan.quaternion.copy(camera.quaternion);
    barras.forEach((b, i) => {
      const k = seg(t, V.plan + i * 0.18, V.plan + 0.35 + i * 0.18, E.outBack);
      const hgt = [0.36, 0.5, 0.66, 0.84][i];
      b.scale.set(1, Math.max(0.001, k * hgt), 1); b.position.y = -0.5 + (k * hgt) / 2; b.visible = k > 0.001;
    });
    const vk = seg(t, V.presupuesto - 0.1, V.presupuesto + 0.25, E.outBack);
    visto.scale.setScalar(Math.max(0.001, vk)); visto.visible = vk > 0.001;
    // Anuncios: se prende con «with», se apaga con «without»; el plan sigue en pie.
    const ik = seg(t, V.con - 0.2, V.con + 0.1, E.outBack) * (1 - seg(t, V.ayudar - 0.35, V.ayudar + 0.05, E.in));
    inter.visible = ik > 0.001;
    enPantalla(4.2, 0, -0.78, inter.position); inter.scale.setScalar(Math.max(0.001, ik * 0.62)); inter.quaternion.copy(camera.quaternion);
    const on = seg(t, V.con + 0.05, V.con + 0.3) * (1 - seg(t, V.sin + 0.05, V.sin + 0.3));
    perilla.position.x = lerp(0.45, 0.8, on);
    pista.material.color.setRGB(lerp(0.79, 0.48, on), lerp(0.77, 0.18, on), lerp(0.84, 1.0, on));
    // Con anuncios, el presupuesto (monedas) entra al plan; sin anuncios, el plan sigue igual.
    const destino = enPantalla(4.2, 0.4, 0.5);
    monedas.forEach((c, i) => {
      const k = seg(t, V.con + 0.1 + i * 0.09, V.con + 0.55 + i * 0.09, E.inOut);
      c.visible = k > 0.001 && k < 0.999 && ik > 0.001;
      const desde = enPantalla(4.2, 0.4 + (i - 2) * 0.08, -0.78);
      c.position.copy(desde).lerp(destino, k); c.position.addScaledVector(camera.up, Math.sin(k * Math.PI) * 0.35);
      c.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * 0.8 + 0.35));
      c.quaternion.copy(camera.quaternion); c.rotateY(t * 6 + i);
    });

  }
  return { scene, camera, update, bloom: 0.55, envI: 0.6, tilt: 0.4 };
}
