// Escenas 12 y 13: la entrega, el choque de manos y la caminata al atardecer (69.8 a 88.3 s).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, blinkAt, walk, roundRect, cloud } from "./kit.js";
import { junior, cliente } from "./esc-d.js";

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
  const { scene, camera, key: sun, hemi, rim } = stage({ top: "#5b86ff", bottom: "#ffd3a6", fog: "#ffd1b0", fogNear: 22, fogFar: 95, keyColor: "#ffe2b8", key: 2.6, keyPos: [-2, 7, -14], rimColor: "#fff1dc", rim: 1.1, rimPos: [3, 5, 9], hemiTop: "#cfdcff", hemiBottom: "#6a8a4a", hemi: 0.75, shadowSize: 10 });
  const skyU = scene.children[0].material.uniforms;
  sun.target.position.set(0, 0, 4);
  const r = prng(99);
  scene.add(at(mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), mat("#7cc768", { r: 0.95 })), 0, 0, -40));
  scene.add(at(mesh(G.box(2.4, 0.04, 80, 0.01), mat("#efd6b0", { r: 0.9 }), false), 0, 0.02, -28));
  for (let z = 10; z > -65; z -= 1.2) for (const s of [-1, 1]) scene.add(at(mesh(G.box(0.12, 0.08, 1.0, 0.03), mat("#d9bf98", { r: 0.9 }), false), s * 1.26, 0.04, z));
  // Árboles, faroles, flores y colinas
  const trunkM = mat("#7a4a2a", { r: 0.8 });
  const leaf = ["#4fb05a", "#3e9a52", "#6cc35e", "#8fd06a"].map((c) => mat(c, { r: 0.8 }));
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1, z = 9 - i * 1.6 - r() * 1.2, x = s * (3.2 + r() * 6);
    const tr = at(new THREE.Group(), x, 0, z); scene.add(tr);
    const h = 0.8 + r() * 0.7;
    tr.add(at(mesh(G.cyl(0.1, 0.14, h, 8), trunkM), 0, h / 2, 0));
    const cr = 0.6 + r() * 0.5;
    tr.add(at(mesh(G.sph(cr, 18), leaf[i % 4]), 0, h + cr * 0.7, 0));
    if (r() > 0.5) tr.add(at(mesh(G.sph(cr * 0.7, 16), leaf[(i + 1) % 4]), cr * 0.5, h + cr * 1.2, 0));
  }
  const lampOn = new THREE.MeshStandardMaterial({ color: "#fff0d0", emissive: "#ffc46a", emissiveIntensity: 0 });
  // Pocos faroles, bien separados.
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const l = at(new THREE.Group(), s * 1.75, 0, 2 - i * 13 - (s > 0 ? 6.5 : 0)); scene.add(l);
    l.add(at(mesh(G.cyl(0.05, 0.07, 2.2, 8), mat("#2b2836", { m: 0.6, r: 0.4 })), 0, 1.1, 0));
    l.add(at(mesh(G.sph(0.17, 16), lampOn, false), 0, 2.3, 0));
  }
  const bench = at(new THREE.Group(), 2.3, 0, -2.5); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  bench.add(at(mesh(G.box(1.4, 0.08, 0.45, 0.03), mat("#a8693c", { r: 0.7 })), 0, 0.45, 0));
  bench.add(at(mesh(G.box(1.4, 0.4, 0.06, 0.03), mat("#a8693c", { r: 0.7 })), 0, 0.72, -0.2));
  for (const x of [-0.6, 0.6]) bench.add(at(mesh(G.box(0.06, 0.45, 0.4, 0.02), mat("#2b2836", { r: 0.5 })), x, 0.22, 0));
  const flowerC = ["#ff6fa8", "#ffd23f", "#ffffff", "#c9a5ff", "#ff8a3d"];
  for (let i = 0; i < 120; i++) { const s = r() > 0.5 ? 1 : -1; const f = at(mesh(G.sph(0.06 + r() * 0.04, 8), mat(flowerC[i % 5], { r: 0.6 }), false), s * (1.6 + r() * 2.2), 0.08, 9 - r() * 60); scene.add(f); }
  const hillM = [mat("#6fae6a", { r: 0.95 }), mat("#8a7fc8", { r: 0.95 }), mat("#a98fd6", { r: 0.95 })];
  for (let i = 0; i < 9; i++) { const hh = at(mesh(G.sph(10 + r() * 8, 32), hillM[i % 3]), -50 + i * 13, -6 - r() * 3, -75 - r() * 15); hh.scale.y = 0.5; scene.add(hh); }
  for (let i = 0; i < 8; i++) { const c = cloud(130 + i, 1.4 + r()); c.position.set(-30 + i * 9, 9 + r() * 7, -70); scene.add(c); }
  const sunDisc = at(mesh(G.sph(5, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.9), fog: false }), false), 0, 6, -90); scene.add(sunDisc);
  // Flores que nacen al paso de los dos
  const grow = [];
  for (let i = 0; i < 24; i++) {
    const g = new THREE.Group(); const s = i % 2 ? 1 : -1;
    g.position.set(s * (1.5 + r() * 0.5), 0, 6.4 - i * 0.18);
    g.add(at(mesh(G.cyl(0.02, 0.02, 0.35, 6), mat("#3e9a52"), false), 0, 0.17, 0));
    g.add(at(mesh(G.sph(0.09, 10), mat(flowerC[i % 5], { r: 0.5, emissive: flowerC[i % 5], ei: 0.15 }), false), 0, 0.38, 0));
    scene.add(g); grow.push(g);
  }
  // Personajes y objetos
  const jr = junior(), cl = cliente();
  scene.add(jr, cl);
  const doc = new THREE.Group(); scene.add(doc);
  doc.add(mesh(G.box(0.3, 0.4, 0.015, 0.01), [mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), new THREE.MeshStandardMaterial({ map: docTex(), roughness: 0.6 }), mat("#ffffff")]));
  const usb = at(new THREE.Group(), 0.1, -0.05, 0.05); doc.add(usb);
  usb.add(mesh(G.box(0.08, 0.16, 0.035, 0.015), mat(C.purple, { r: 0.35, m: 0.3 })));
  usb.add(at(mesh(G.box(0.05, 0.05, 0.02, 0.005), mat("#d9dde6", { m: 0.9, r: 0.2 })), 0, 0.1, 0));
  const ringG = new THREE.Group(); scene.add(ringG);
  ringG.add(mesh(new THREE.TorusGeometry(1.9, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color("#b48cff").multiplyScalar(1.4), transparent: true }), false));
  const months = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const d = at(mesh(G.sph(0.09, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#5a3fa0") }), false), Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); ringG.add(d); months.push(d); }
  const arrowHead = mesh(new THREE.ConeGeometry(0.13, 0.32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(1.4) }), false); ringG.add(arrowHead);
  ringG.rotation.x = -Math.PI / 2;
  const clap = sparkles(36, "#ffe9a8", 0.14, 7); scene.add(clap);
  const badges = ["shield", "wrench", "refresh", "check"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ map: icono(k), transparent: true })); scene.add(b); return b; });
  const badgeT = [77.25, 77.85, 78.8, 79.7];

  const T = { give: 70.05, take: 70.95, ring: 71.5, leave: 73.35, back: 73.85, five: 74.3, walk: 74.85, turn: 81.0, away: 81.6 };
  const V = 0.85;
  const cTmp = new THREE.Color(), cTop = new THREE.Color("#5b86ff"), cBot = new THREE.Color("#ffd3a6"), sTop = new THREE.Color("#3a2c86"), sBot = new THREE.Color("#ff8a4a");
  function update(t) {
    // Atardecer
    const dusk = seg(t, 79.5, 85.0, E.inOutSine);
    skyU.top.value.copy(cTmp.copy(cTop).lerp(sTop, dusk)); skyU.bottom.value.copy(cTmp.copy(cBot).lerp(sBot, dusk));
    scene.fog.color.set("#ffd1b0").lerp(new THREE.Color("#ff9a6a"), dusk);
    sun.color.set("#ffe2b8").lerp(new THREE.Color("#ff8a3a"), dusk); sun.intensity = lerp(2.6, 1.8, dusk);
    hemi.intensity = lerp(0.75, 0.5, dusk); rim.intensity = lerp(1.1, 0.7, dusk);
    sunDisc.position.y = lerp(9, 3.5, dusk);
    lampOn.emissiveIntensity = seg(t, 81.5, 83.0) * 2.2;
    // Posiciones
    let zw = 1.0, face = 0;
    if (t > T.walk) zw = 1.0 + Math.min(t, T.turn) * V - T.walk * V;
    const zTurn = 1.0 + (T.turn - T.walk) * V;
    if (t > T.away) zw = zTurn - (t - T.away) * V;
    const turnK = seg(t, T.turn, T.away, E.inOut);
    const facing = t < T.walk ? 1 : 0;
    const faceIn = seg(t, T.walk - 0.35, T.walk, E.inOut);
    const leave = seg(t, T.leave, T.leave + 0.3, E.inOut) * (1 - seg(t, T.back - 0.1, T.back + 0.25, E.inOut));
    jr.position.set(lerp(-0.62, -0.6, faceIn), 0, zw + leave * -0.2);
    cl.position.set(lerp(0.62, 0.6, faceIn), 0, zw);
    jr.rotation.y = lerp(Math.PI / 2 - 0.55 - leave * 2.2, 0, faceIn) + turnK * Math.PI;
    cl.rotation.y = lerp(-Math.PI / 2 + 0.55, 0, faceIn) - turnK * Math.PI;
    void face; void facing;
    const walking = (t > T.walk && t < T.turn) || t > T.away;
    const wph = (t - T.walk) * 1.7;
    const wj = walking ? walk(wph, 1) : {}, wc = walking ? walk(wph + 0.5, 1) : {};
    // Entrega
    const give = seg(t, T.give, T.give + 0.4, E.outBack) * (1 - seg(t, T.take + 0.3, T.take + 0.7));
    const take = seg(t, T.take - 0.2, T.take + 0.2, E.outBack) * (1 - seg(t, T.ring + 0.6, T.ring + 1.2));
    const five = Math.sin(clamp((t - (T.five - 0.35)) / 0.75) * Math.PI);
    const cheer = Math.sin(clamp((t - 84.0) / 1.0) * Math.PI);
    jr.pose({ ...wj, shLx: (wj.shLx ?? 0) - give * 1.35 - five * 2.7, shLz: (five * -0.4), elL: -0.3 - five * 0.2, shRx: (wj.shRx ?? 0), nod: -0.05, look: give * 0.1, blink: blinkAt(t, 11), smile: 1.2 + five * 0.4, smileW: 1.1 });
    cl.pose({ ...wc, shRx: (wc.shRx ?? 0) - take * 1.25 - five * 2.7, shRz: (five * -0.4), elR: -0.4 - take * 0.3, nod: -0.05, blink: blinkAt(t, 12), smile: 1.0 + seg(t, T.take, T.take + 0.3) * 0.5, smileW: 1.1, y: (wc.y ?? 0) + cheer * 0 });
    // Documento y USB: de la mano de Junior a la del cliente
    const hj = new THREE.Vector3(); jr.userData.arms[-1].hand.getWorldPosition(hj);
    const hc = new THREE.Vector3(); cl.userData.arms[1].hand.getWorldPosition(hc);
    const tr = seg(t, T.take - 0.15, T.take + 0.15, E.inOut);
    doc.position.lerpVectors(hj, hc, tr); doc.position.y += 0.12 + Math.sin(tr * Math.PI) * 0.15;
    doc.rotation.set(-0.2, lerp(0.3, -0.3, tr), 0);
    doc.visible = t > T.give && t < T.ring + 1.0;
    doc.scale.setScalar(Math.max(0.001, seg(t, T.give, T.give + 0.25) * (1 - seg(t, T.ring + 0.7, T.ring + 1.0))) * 1.2);
    // Anillo de suscripción con los 12 meses
    const rk = seg(t, T.ring, T.ring + 0.4, E.outBack) * (1 - seg(t, T.leave + 0.6, T.leave + 1.0));
    ringG.visible = rk > 0.001; ringG.scale.setScalar(Math.max(0.001, rk)); ringG.position.set(0, 0.06, 1.0);
    const mk = clamp((t - T.ring - 0.2) / 1.7) * 12;
    months.forEach((d, i) => d.material.color.set(i < mk ? "#e2cfff" : "#5a3fa0").multiplyScalar(i < mk ? 1.6 : 1));
    const aa = (mk / 12) * Math.PI * 2;
    arrowHead.position.set(Math.cos(aa) * 1.9, Math.sin(aa) * 1.9, 0); arrowHead.rotation.z = aa;
    // Choque de manos
    const cp = clap.geometry.attributes.position;
    clap.userData.seeds.forEach((s, i) => { const k = clamp((t - T.five - s[3] * 0.1) / 0.6); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; cp.setXYZ(i, Math.cos(a) * Math.cos(b) * k * 0.9, 2.45 + Math.sin(b) * k * 0.9, 1.0 + 0.4 + Math.sin(a) * Math.cos(b) * k * 0.5); });
    cp.needsUpdate = true; clap.material.opacity = t > T.five ? 1 - clamp((t - T.five - 0.3) / 0.4) : 0;
    // Insignias que orbitan
    const mid = new THREE.Vector3(0, 0, zw);
    badges.forEach((b, i) => {
      const k = seg(t, badgeT[i], badgeT[i] + 0.35, E.outBack) * (1 - seg(t, 81.3, 81.8));
      const a = t * 1.1 + (i / 4) * Math.PI * 2;
      b.visible = k > 0.001; b.scale.setScalar(Math.max(0.001, k));
      b.position.set(mid.x + Math.cos(a) * 1.5, 3.4 + Math.sin(a * 2 + i) * 0.1, mid.z + Math.sin(a) * 0.9 + 0.3);
      b.quaternion.copy(camera.quaternion);
    });
    // Flores que crecen al pasar
    grow.forEach((g, i) => { const k = seg(t, T.away + 0.6 + i * 0.13, T.away + 1.0 + i * 0.13, E.outBack); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.001; g.position.z = zTurn - 0.6 - i * 0.2; });
    // Cámara
    let p, tg;
    if (t < T.walk) {
      p = key(t, [[69.8, [0.6, 1.9, 7.6]], [72.0, [0.1, 1.8, 7.0], E.inOutSine], [74.8, [-0.2, 1.8, 7.2], E.inOutSine]]);
      tg = key(t, [[69.8, [0, 1.25, 1.0]], [74.8, [0, 1.3, 1.0]]]);
    } else if (t < T.turn) {
      const kk = seg(t, T.walk, T.walk + 0.8, E.inOut);
      p = [lerp(-0.2, 0.3, kk), lerp(1.8, 2.0, kk), zw + lerp(6.2, 6.6, kk)];
      tg = [0, 1.35, zw];
    } else {
      const ck = seg(t, T.turn, 83.6, E.inOut);
      p = [lerp(0.3, 0.6, ck), lerp(2.0, 4.8, ck) + seg(t, 83.6, 88.3) * 0.6, lerp(zTurn + 6.6, zTurn + 7.6, ck) - seg(t, 83.6, 88.3) * 0.8];
      tg = [0, lerp(1.35, 2.6, ck), lerp(zTurn, -24, ck)];
    }
    camera.position.set(...p); camera.lookAt(...tg);
    camera.fov = 50; camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.38, envI: 0.6 };
}
