// Escenas 12 y 13: la entrega, el choque de manos y la caminata al atardecer
// (69.8 a 88.3 s del tiempo viejo; en escenas.js off: 9). Desde el 4 dic 2026
// con Junior y el cliente con esqueleto: el contrato se entrega con las dos
// manos en los bordes del papel (nada se atraviesa), la mano en el hombro,
// el choque de manos que se toca sin cruzarse y la caminata sin patinar.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, roundRect, cloud } from "./kit.js";
import { mirar } from "./personajes.js";
import { junior, cliente } from "./elenco.js";
import { V3, brazo, local, pos, sombra, bajo, etiquetaSobre, ponerEtiqueta, andar, MEDIO } from "./ayudas-cd.js";

function burstAt(sp, t, t0, c, rad = 1.2) {
  const ps = sp.geometry.attributes.position;
  sp.userData.seeds.forEach((s, i) => { const k = clamp((t - t0 - s[3] * 0.15) / 0.8); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; ps.setXYZ(i, c.x + Math.cos(a) * Math.cos(b) * k * rad, c.y + Math.sin(b) * k * rad + k * 0.3, c.z + Math.sin(a) * Math.cos(b) * k * rad * 0.6); });
  ps.needsUpdate = true;
  sp.material.opacity = t > t0 ? 1 - clamp((t - t0 - 0.4) / 0.5) : 0;
}
function icono(kind) {
  return canvasTex(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#7b2dff"); gr.addColorStop(1, "#b26bff");
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff"; g.lineCap = "round"; g.lineJoin = "round";
    if (kind === "shield") {
      g.beginPath(); g.moveTo(128, 56); g.lineTo(186, 78); g.quadraticCurveTo(186, 160, 128, 200); g.quadraticCurveTo(70, 160, 70, 78); g.closePath(); g.fill();
      g.strokeStyle = "#7b2dff"; g.lineWidth = 14; g.beginPath(); g.moveTo(102, 128); g.lineTo(122, 148); g.lineTo(158, 108); g.stroke();
    } else if (kind === "wrench") {
      g.lineWidth = 26; g.beginPath(); g.moveTo(88, 176); g.lineTo(150, 114); g.stroke();
      g.beginPath(); g.arc(162, 96, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#8a3dff"; g.beginPath(); g.arc(178, 80, 16, 0, Math.PI * 2); g.fill();
    } else if (kind === "refresh") {
      g.lineWidth = 18;
      g.beginPath(); g.arc(128, 128, 54, -2.6, 0.4); g.stroke();
      g.beginPath(); g.arc(128, 128, 54, 0.55, 3.55); g.stroke();
      const tri = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -18); g.lineTo(18, 10); g.lineTo(-18, 10); g.closePath(); g.fill(); g.restore(); };
      tri(128 + Math.cos(0.4) * 54, 128 + Math.sin(0.4) * 54, 0.4 + Math.PI); tri(128 + Math.cos(3.55) * 54, 128 + Math.sin(3.55) * 54, 3.55 + Math.PI);
    } else {
      g.lineWidth = 26; g.beginPath(); g.moveTo(80, 132); g.lineTo(114, 166); g.lineTo(180, 96); g.stroke();
    }
  });
}
function docTex() {
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#7b2dff"; g.fillRect(0, 0, w, 60);
    g.fillStyle = "#ffffff"; g.font = "700 30px Poppins"; g.fillText("PLAN", 22, 42);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 3 ? "#d9d3ea" : "#b9a6ec"; roundRect(g, 22, 90 + i * 28, 140 + ((i * 53) % 70), 12, 6); g.fill(); }
  });
}


export async function caminata(ctx) {
  const { scene, camera, key: sun, hemi, rim } = stage({ top: "#5b86ff", bottom: "#ffd3a6", fog: "#ffd1b0", fogNear: 24, fogFar: 95, keyColor: "#ffe2b8", key: 2.6, keyPos: [-2.5, 7, -12], rimColor: "#fff1dc", rim: 1.1, rimPos: [3, 5, 9], hemiTop: "#cfdcff", hemiBottom: "#6a8a4a", hemi: 0.75, shadowSize: 9 });
  const skyU = scene.children[0].material.uniforms;
  const r = prng(99);
  scene.add(at(mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), mat("#7cc768", { r: 0.95 })), 0, 0, -40));
  scene.add(at(mesh(G.box(2.6, 0.04, 90, 0.01), mat("#efd6b0", { r: 0.9 }), false), 0, 0.02, -30));
  for (let z = 14; z > -70; z -= 1.2) for (const s of [-1, 1]) scene.add(at(mesh(G.box(0.12, 0.08, 1.0, 0.03), mat("#d9bf98", { r: 0.9 }), false), s * 1.36, 0.04, z));
  // Árboles, faroles, flores y colinas
  const trunkM = mat("#7a4a2a", { r: 0.8 });
  const leaf = ["#4fb05a", "#3e9a52", "#6cc35e", "#8fd06a"].map((c) => mat(c, { r: 0.8 }));
  for (let i = 0; i < 52; i++) {
    const s = i % 2 ? 1 : -1, z = 14 - i * 1.6 - r() * 1.2, x = s * (3.3 + r() * 6);
    const tr = at(new THREE.Group(), x, 0, z); scene.add(tr);
    const h = 0.8 + r() * 0.7;
    tr.add(at(mesh(G.cyl(0.1, 0.14, h, 8), trunkM), 0, h / 2, 0));
    const cr = 0.6 + r() * 0.5;
    tr.add(at(mesh(G.sph(cr, 18), leaf[i % 4]), 0, h + cr * 0.7, 0));
    if (r() > 0.5) tr.add(at(mesh(G.sph(cr * 0.7, 16), leaf[(i + 1) % 4]), cr * 0.5, h + cr * 1.2, 0));
  }
  const lampOn = new THREE.MeshStandardMaterial({ color: "#fff0d0", emissive: "#ffc46a", emissiveIntensity: 0 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const l = at(new THREE.Group(), s * 1.85, 0, 6 - i * 13 - (s > 0 ? 6.5 : 0)); scene.add(l);
    l.add(at(mesh(G.cyl(0.05, 0.07, 2.6, 8), mat("#2b2836", { m: 0.6, r: 0.4 })), 0, 1.3, 0));
    l.add(at(mesh(G.sph(0.18, 16), lampOn, false), 0, 2.7, 0));
  }
  const bench = at(new THREE.Group(), 2.5, 0, -2.5); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  bench.add(at(mesh(G.box(1.5, 0.08, 0.48, 0.03), mat("#a8693c", { r: 0.7 })), 0, 0.5, 0));
  bench.add(at(mesh(G.box(1.5, 0.42, 0.06, 0.03), mat("#a8693c", { r: 0.7 })), 0, 0.8, -0.21));
  for (const x of [-0.6, 0.6]) bench.add(at(mesh(G.box(0.06, 0.5, 0.42, 0.02), mat("#2b2836", { r: 0.5 })), x, 0.25, 0));
  const flowerC = ["#ff6fa8", "#ffd23f", "#ffffff", "#c9a5ff", "#ff8a3d"];
  for (let i = 0; i < 140; i++) { const s = r() > 0.5 ? 1 : -1; const f = at(mesh(G.sph(0.06 + r() * 0.04, 8), mat(flowerC[i % 5], { r: 0.6 }), false), s * (1.7 + r() * 2.2), 0.08, 13 - r() * 64); scene.add(f); }
  const hillM = [mat("#6fae6a", { r: 0.95 }), mat("#8a7fc8", { r: 0.95 }), mat("#a98fd6", { r: 0.95 })];
  for (let i = 0; i < 9; i++) { const hh = at(mesh(G.sph(10 + r() * 8, 32), hillM[i % 3]), -50 + i * 13, -6 - r() * 3, -75 - r() * 15); hh.scale.y = 0.5; scene.add(hh); }
  for (let i = 0; i < 8; i++) { const c = cloud(130 + i, 1.4 + r()); c.position.set(-30 + i * 9, 9 + r() * 7, -70); scene.add(c); }
  const sunDisc = at(mesh(G.sph(5, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.5, 0.85), fog: false }), false), 0, 6, -90); scene.add(sunDisc);
  // Flores que nacen al paso de los dos
  const grow = [];
  for (let i = 0; i < 28; i++) {
    const g = new THREE.Group(); const s = i % 2 ? 1 : -1;
    g.position.set(s * (1.6 + r() * 0.5), 0, 0);
    g.add(at(mesh(G.cyl(0.02, 0.02, 0.35, 6), mat("#3e9a52"), false), 0, 0.17, 0));
    g.add(at(mesh(G.sph(0.09, 10), mat(flowerC[i % 5], { r: 0.5, emissive: flowerC[i % 5], ei: 0.15 }), false), 0, 0.38, 0));
    scene.add(g); grow.push(g);
  }
  // Personajes
  const jr = (await junior()).montar(scene), cl = (await cliente()).montar(scene);
  const sJ = sombra(0.7, 0.32), sC = sombra(0.7, 0.32); scene.add(sJ, sC);
  const eJ = etiquetaSobre("ME"), eC = etiquetaSobre("YOU"); scene.add(eJ, eC);
  // El contrato (plan + memoria USB)
  const DW = 0.44, DH = 0.58;
  const doc = new THREE.Group(); scene.add(doc);
  doc.add(mesh(G.box(DW, DH, 0.012, 0.008), [mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), new THREE.MeshStandardMaterial({ map: docTex(), roughness: 0.6 }), mat("#f2f0f7")]));
  const usb = at(new THREE.Group(), 0.12, -0.17, 0.02); doc.add(usb);
  usb.add(mesh(G.box(0.08, 0.15, 0.03, 0.012), mat(C.purple, { r: 0.35, m: 0.3 })));
  usb.add(at(mesh(G.box(0.05, 0.05, 0.02, 0.005), mat("#d9dde6", { m: 0.9, r: 0.2 })), 0, 0.09, 0));
  const docSp = sparkles(30, "#e2cfff", 0.12, 17); scene.add(docSp);
  // Anillo de la suscripción con los 12 meses
  const ringG = new THREE.Group(); scene.add(ringG);
  ringG.add(mesh(new THREE.TorusGeometry(1.95, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color("#b48cff").multiplyScalar(1.4), transparent: true }), false));
  const months = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const d = at(mesh(G.sph(0.09, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#5a3fa0") }), false), Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0); ringG.add(d); months.push(d); }
  const arrowHead = mesh(new THREE.ConeGeometry(0.13, 0.32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(1.4) }), false); ringG.add(arrowHead);
  ringG.rotation.x = -Math.PI / 2;
  const clap = sparkles(36, "#ffe9a8", 0.14, 7); scene.add(clap);
  const badges = ["shield", "wrench", "refresh", "check"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ map: icono(k), transparent: true })); scene.add(b); return b; });
  const badgeT = [75.9, 76.65, 77.7, 78.7];

  const Z0 = 1.0, XJ = -0.62, XC = 0.62, CERCA = 0.47;
  const T = { give: 70.05, reach: 70.45, take: 70.95, release: 71.15, ring: 71.5, docOut: 72.15, hombro: 72.7, five: 74.3, gira: 74.55, walk: 75.0, turn: 81.3, away: 81.95 };
  const RITMO = 0.85, PASOS1 = 8, PASOS2 = 9;
  const ROT_J = Math.PI / 2 - 0.6, ROT_C = -Math.PI / 2 + 0.6;
  const fin1 = T.walk + (PASOS1 * MEDIO) / RITMO;
  const sFin = {};
  const cTmp = new THREE.Color(), cTop = new THREE.Color("#5b86ff"), cBot = new THREE.Color("#ffd3a6"), sTop = new THREE.Color("#3a2c86"), sBot = new THREE.Color("#ff8a4a");
  // Dónde termina la primera caminata (para empezar la segunda ahí mismo).
  function finIda(p, x, t0) {
    const k = p === jr ? "j" : "c";
    if (sFin[k] === undefined) sFin[k] = andar(p, t0 + 100, { t0, ritmo: RITMO, rotY: 0, origen: V3(x, 0.04, 0), s0: Z0 + 0.337, pasos: PASOS1 }).s;
    return sFin[k];
  }
  function moverPersona(p, x, t, desfase) {
    const t0 = T.walk + desfase;
    if (t < t0) {
      // Quieto frente al otro; al final gira hacia la cámara
      const g = seg(t, T.gira, t0, E.inOut);
      p.anima([[p === jr ? "Idle_Loop" : "Idle_Loop", t + (p === jr ? 0 : 1.1), 1]]);
      // Junior se acerca un paso para poner la mano en el hombro del cliente.
      const paso = p === jr ? seg(t, T.hombro - 0.25, T.hombro + 0.2, E.inOut) * (1 - seg(t, 73.8, 74.1, E.inOut)) * 0.18 : 0;
      p.root.position.set(lerp(Math.sign(x) * CERCA, x, g) + paso, 0.04, Z0);
      p.root.rotation.set(0, lerp(p === jr ? ROT_J : ROT_C, 0, g), 0);
      return Z0;
    }
    const zIda = finIda(p, x, t0);
    if (t < T.turn + desfase) return andar(p, t, { t0, ritmo: RITMO, rotY: 0, origen: V3(x, 0.04, 0), s0: Z0 + 0.337, pasos: PASOS1 }).s;
    const tAway = T.away + desfase;
    const xa = lerp(x, x * 0.75, seg(t, T.turn, tAway));
    if (t < tAway) {
      p.anima([["Idle_Loop", t, 1]]);
      p.root.position.set(xa, 0.04, zIda);
      p.root.rotation.set(0, lerp(0, Math.PI, seg(t, T.turn + desfase, tAway, E.inOut)) * (p === jr ? -1 : 1), 0);
      return zIda;
    }
    // De espaldas, hacia el atardecer: la huella 0 es donde quedó parado.
    return andar(p, t, { t0: tAway, ritmo: RITMO, rotY: Math.PI, origen: V3(xa, 0.04, 0), s0: -zIda + 0.337, pasos: PASOS2 }).s;
  }
  function update(t) {
    // Atardecer
    const dusk = seg(t, 79.5, 85.0, E.inOutSine);
    skyU.top.value.copy(cTmp.copy(cTop).lerp(sTop, dusk)); skyU.bottom.value.copy(cTmp.copy(cBot).lerp(sBot, dusk));
    scene.fog.color.set("#ffd1b0").lerp(new THREE.Color("#ff9a6a"), dusk);
    sun.color.set("#ffe2b8").lerp(new THREE.Color("#ff8a3a"), dusk); sun.intensity = lerp(2.6, 1.8, dusk);
    hemi.intensity = lerp(0.75, 0.5, dusk); rim.intensity = lerp(1.1, 0.7, dusk);
    sunDisc.position.y = lerp(9, 3.5, dusk);
    lampOn.emissiveIntensity = seg(t, 81.5, 83.0) * 2.2;
    // Cuerpos
    moverPersona(jr, XJ, t, 0);
    moverPersona(cl, XC, t, 0.18);
    const zw = (jr.root.position.z + cl.root.position.z) / 2;
    sun.position.set(-2.5, 7, zw - 12); sun.target.position.set(0, 0, zw); sun.target.updateMatrixWorld();
    // Entrega del contrato: Junior lo sostiene por el borde izquierdo, el cliente toma el derecho
    const ofrece = seg(t, T.give, T.reach + 0.2, E.inOut);
    const toma = seg(t, T.reach, T.take, E.inOut);
    const suelta = seg(t, T.release, T.release + 0.3, E.inOut);
    const trae = seg(t, T.release + 0.1, T.release + 0.6, E.inOut);
    const enJr = local(jr, -0.1, 1.38, 0.42), medio = V3(0, 1.48, Z0 + 0.3), enCl = local(cl, 0.08, 1.5, 0.48);
    const dp = enJr.clone().lerp(medio, ofrece).lerp(enCl, trae);
    doc.position.copy(dp);
    doc.rotation.set(-0.12 - trae * 0.25, lerp(0.35, 0, ofrece) + trae * -0.5, 0);
    doc.updateMatrixWorld(true);
    const docK = seg(t, T.give - 0.2, T.give + 0.1) * (1 - seg(t, T.docOut, T.docOut + 0.3));
    doc.visible = docK > 0.01; doc.scale.setScalar(Math.max(0.001, docK));
    burstAt(docSp, t, T.docOut + 0.1, doc.position, 1.0);
    const bordeIzq = doc.localToWorld(V3(-DW / 2 - 0.05, -0.04, -0.03)), bordeDer = doc.localToWorld(V3(DW / 2 + 0.05, -0.04, -0.03));
    // Choque de manos y mano en el hombro
    const hombro = seg(t, T.hombro, T.hombro + 0.3, E.inOut) * (1 - seg(t, 73.85, 74.05, E.inOut));
    const cinco = seg(t, 73.95, T.five - 0.02, E.out) * (1 - seg(t, T.five + 0.18, T.five + 0.5, E.inOut));
    const PT = V3(0, 2.42, Z0 + 0.22);
    const enHombro = pos(cl, "upperarm_l").add(V3(-0.02, 0.12, 0.02));
    // Junior: mano derecha (lado de la cámara)
    if (t < T.walk) {
      const wDoc = docK > 0.01 ? 1 - suelta : 0;
      if (wDoc > 0) brazo(jr, "r", bordeIzq, wDoc);
      if (hombro > 0) brazo(jr, "r", enHombro, hombro, [-0.7, -1.4, -0.2]);
      if (cinco > 0) brazo(jr, "r", PT.clone().add(V3(-0.1, 0, 0)), cinco, [-1.2, -0.6, -0.4]);
      // Cliente: mano izquierda (lado de la cámara)
      if (toma > 0 && docK > 0.01) brazo(cl, "l", bordeDer, toma);
      if (trae > 0 && docK > 0.01) brazo(cl, "r", doc.localToWorld(V3(-DW / 2 - 0.05, -0.06, -0.03)), trae);
      if (cinco > 0) brazo(cl, "l", PT.clone().add(V3(0.1, 0, 0)), cinco, [1.2, -0.6, -0.4]);
    }
    // Miradas
    if (t < T.walk) {
      const mDoc = doc.position.clone();
      mirar(jr, t < T.docOut ? mDoc : pos(cl, "Head"), 0.6);
      // A cámara: se aplica al final, con la cámara de este mismo cuadro.
      if (t < T.gira) mirar(cl, t < T.docOut ? mDoc : pos(jr, "Head"), 0.6);
    } else if (t > 82.3 && t < 84.2) {
      const k = seg(t, 82.3, 82.7) * (1 - seg(t, 83.8, 84.2));
      mirar(jr, pos(cl, "Head"), 0.5 * k); mirar(cl, pos(jr, "Head"), 0.5 * k);
    }
    jr.seguir(); cl.seguir();
    bajo(jr, sJ, 0.04); bajo(cl, sC, 0.04);
    // ME y YOU se van antes de que suban los íconos (75.9), que si no las tapan.
    const eti = seg(t, 69.9, 70.2) * (1 - seg(t, 75.3, 75.75));
    ponerEtiqueta(jr, eJ, eti); ponerEtiqueta(cl, eC, eti);
    // Anillo de suscripción con los 12 meses
    const rk = seg(t, T.ring, T.ring + 0.4, E.outBack) * (1 - seg(t, 73.95, 74.35));
    ringG.visible = rk > 0.001; ringG.scale.setScalar(Math.max(0.001, rk)); ringG.position.set(0, 0.07, Z0);
    const mk = clamp((t - T.ring - 0.2) / 1.7) * 12;
    months.forEach((d, i) => d.material.color.set(i < mk ? "#e2cfff" : "#5a3fa0").multiplyScalar(i < mk ? 1.6 : 1));
    const aa = (mk / 12) * Math.PI * 2;
    arrowHead.position.set(Math.cos(aa) * 1.95, Math.sin(aa) * 1.95, 0); arrowHead.rotation.z = aa;
    // Chispas del choque de manos
    burstAt(clap, t, T.five, PT, 0.9);
    // Insignias que orbitan sobre ellos
    const mid = V3(0, 0, zw);
    badges.forEach((b, i) => {
      const k = seg(t, badgeT[i], badgeT[i] + 0.35, E.outBack) * (1 - seg(t, 80.6, 81.1));
      const a = t * 1.1 + (i / 4) * Math.PI * 2;
      b.visible = k > 0.001; b.scale.setScalar(Math.max(0.001, k));
      b.position.set(mid.x + Math.cos(a) * 1.5, 3.12 + Math.sin(a * 2 + i) * 0.1, mid.z + Math.sin(a) * 0.9 + 0.3);
      b.quaternion.copy(camera.quaternion);
    });
    // Flores que crecen al pasar (detrás de ellos, hacia el sol)
    const zTurn = sFin.j ?? Z0;
    grow.forEach((g, i) => { const k = seg(t, T.away + 0.6 + i * 0.16, T.away + 1.0 + i * 0.16, E.outBack); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.001; g.position.z = zTurn - 0.6 - i * 0.24; });
    // Cámara
    let p, tg;
    if (t < T.walk) {
      p = key(t, [[69.8, [0.6, 1.95, 7.0]], [72.0, [0.15, 1.85, 6.4], E.inOutSine], [74.4, [-0.1, 1.95, 6.6], E.inOutSine], [75.0, [-0.1, 1.9, 6.4], E.inOutSine]]);
      tg = key(t, [[69.8, [0, 1.35, 1.0]], [73.6, [0, 1.45, 1.0]], [74.4, [0, 1.65, 1.0]], [75.0, [0, 1.4, 1.0]]]);
    } else if (t < T.turn) {
      const kk = seg(t, T.walk, T.walk + 0.8, E.inOut);
      p = [lerp(-0.1, 0.3, kk), lerp(1.9, 1.8, kk), zw + lerp(5.4, 5.9, kk)];
      tg = [0, lerp(1.4, 1.08, kk), zw];
    } else {
      const ck = seg(t, T.turn, 84.2, E.inOut);
      const zT = sFin.j ?? zw;
      p = [lerp(0.3, 0.5, ck), lerp(1.8, 4.6, ck) + seg(t, 84.2, 88.3) * 0.6, lerp(zT + 5.9, zT + 7.0, ck) - seg(t, 84.2, 88.3) * 0.8];
      tg = [0, lerp(1.08, 2.6, ck), lerp(zT, -24, ck)];
    }
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = 50; camera.updateProjectionMatrix();
    if (t < T.walk && t >= T.gira) { mirar(cl, camera.position, 0.6); cl.seguir(); }
  }
  return { scene, camera, update, bloom: 0.36, envI: 0.6 };
}
