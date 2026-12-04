// Escenas 12 y 13 (segundos internos, off 8): la entrega del plan, el choque
// de manos y la caminata al atardecer (69.8 a 90.0; el cierre HTML tapa desde 85.7).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, blinkAt, walk, roundRect, cloud } from "./kit.js";
import { junior, cliente, armIK, handPos, blob } from "./esc-d.js";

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
    // El primero de la izquierda queda detrás de la cámara: en z = 2 su globo
    // se pegaba a la cabeza de Junior durante la caminata (86 a 88 s).
    const l = at(new THREE.Group(), s * 1.75, 0, i === 0 && s < 0 ? 8.5 : 2 - i * 13 - (s > 0 ? 6.5 : 0)); scene.add(l);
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
  const fb = [0, 1, 2, 3].map(() => { const b = blob(0.34, 0.5); scene.add(b); return b; });
  // El plan (con la USB): se toma de los bordes, nunca por el centro.
  const doc = new THREE.Group(); scene.add(doc);
  const DW = 0.36, DH = 0.48;
  doc.add(mesh(G.box(DW, DH, 0.015, 0.01), [mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), new THREE.MeshStandardMaterial({ map: docTex(), roughness: 0.7 }), mat("#f1eef8")]));
  // La USB va abajo al centro, lejos de los dos bordes que se agarran (antes
  // quedaba junto al borde del cliente y se dibujaba delante de su puño).
  const usb = at(new THREE.Group(), -0.03, -0.15, 0.03); doc.add(usb);
  usb.add(mesh(G.box(0.09, 0.17, 0.035, 0.015), mat(C.purple, { r: 0.45, m: 0.2 })));
  usb.add(at(mesh(G.box(0.055, 0.055, 0.02, 0.005), mat("#d9dde6", { m: 0.8, r: 0.35 })), 0, 0.11, 0));
  // Agarre por el borde, con el puño por FUERA de la hoja: el centro de la mano
  // queda a 10 cm del borde (el puño mide 11.5 cm de radio: el papel solo roza
  // su orilla) y un pulgar cruza por delante del papel. Nada de la mano queda
  // sobre la cara de la hoja ni entre la hoja y la USB.
  const GRIP = 0.1;
  const thumbs = [["#c98f62", -1], ["#e0b088", 1]].map(([c, sd]) => { const th = at(mesh(G.cap(0.03, 0.06, 8), mat(c, { r: 0.62 }), false), sd * (DW / 2 - 0.012), 0.035, 0.026); th.rotation.z = Math.PI / 2 + sd * 0.35; doc.add(th); return th; });
  const ringG = new THREE.Group(); scene.add(ringG);
  ringG.add(mesh(new THREE.TorusGeometry(1.9, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color("#b48cff").multiplyScalar(1.2), transparent: true }), false));
  const months = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const d = at(mesh(G.sph(0.09, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#5a3fa0") }), false), Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); ringG.add(d); months.push(d); }
  const arrowHead = mesh(new THREE.ConeGeometry(0.13, 0.32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#d9c2ff").multiplyScalar(1.2) }), false); ringG.add(arrowHead);
  ringG.rotation.x = -Math.PI / 2;
  const clap = sparkles(30, "#ffe9a8", 0.11, 7); scene.add(clap);
  // Insignias: van abajo del subtítulo (y ≈ 1350 a 1480), donde antes solo
  // había camino vacío; arriba de las cabezas entraban en la franja de la app.
  const badges = ["shield", "wrench", "refresh", "check"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ map: icono(k), transparent: true, depthWrite: false, depthTest: false })); b.renderOrder = 10; camera.add(b); return b; });
  // Van colgadas de la cámara (main.js la aleja con el dolly después de update).
  scene.add(camera);
  const BADGE_PX = [[200, 1360], [426, 1395], [654, 1395], [880, 1360]], BADGE_D = 3.2;
  // Security 75.64, maintenance 76.27, updates 77.11, fixes 78.14 (internos)
  const badgeT = [75.55, 76.2, 77.05, 78.05];

  const T = { give: 70.0, take: 70.45, held: 70.9, release: 71.2, read: 71.3, ring: 71.5, side: 72.95, leave: 73.3, back: 73.75, five: 74.3, walk: 74.85, turn: 79.3, away: 80.1 };
  // turn/away (87.3 y 87.9 del video): al terminar «on us» (86.98) se dan la
  // miran, asienten, se dan la vuelta y echan a andar hacia el sol; antes quedaban 2.3 s quietos sin voz.
  const V = 0.85, RF = 1.15;
  const cTmp = new THREE.Color(), cTop = new THREE.Color("#5b86ff"), cBot = new THREE.Color("#ffd3a6"), sTop = new THREE.Color("#3a2c86"), sBot = new THREE.Color("#ff8a4a");
  const qTmp = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eTmp = new THREE.Euler();
  // Caminar con peso: la cadera baja al abrir el paso, el cuerpo se mece sobre
  // el pie de apoyo, los hombros van contra la cadera y los brazos contra las piernas.
  function walkPeso(ph, amp = 1) {
    const w = ph * Math.PI * 2, a = Math.sin(w) * 0.42 * amp;
    return {
      hipL: a, hipR: -a,
      knL: 0.06 + Math.max(0, -Math.cos(w)) * 0.75 * amp, knR: 0.06 + Math.max(0, Math.cos(w)) * 0.75 * amp,
      shLx: -a * 1.15, shRx: a * 1.15, elL: -0.3 - Math.max(0, a) * 0.5, elR: -0.3 - Math.max(0, -a) * 0.5,
      y: -0.615 * (1 - Math.cos(a)) - 0.012 * amp * (1 - Math.abs(Math.cos(w))), lean: 0.03 * amp * Math.cos(w), twist: 0.1 * amp * Math.sin(w), tilt: 0.05 * amp, nod: -0.03 * amp * Math.abs(Math.cos(w)),
    };
  }
  function update(t) {
    // ---- Posiciones y giros (sin cámara aún)
    let zw = 1.0;
    if (t > T.walk) zw = 1.0 + (Math.min(t, T.turn) - T.walk) * V;
    const zTurn = 1.0 + (T.turn - T.walk) * V;
    if (t > T.away) zw = zTurn - (t - T.away) * V;
    // Giro hacia la cámara: primero la cabeza y los hombros, después los pies (0.85 s).
    const faceSh = seg(t, T.walk - 0.55, T.walk + 0.3, E.inOutSine), faceIn = seg(t, T.walk - 0.35, T.walk + 0.55, E.inOutSine);
    const turnK = seg(t, T.turn, T.away, E.inOut);
    // «No desaparecemos»: Junior niega con la cabeza y se queda (sin vueltas).
    const nope = seg(t, 72.85, 73.05) * (1 - seg(t, 73.75, 74.0));
    const jx = lerp(-0.6, -0.7, faceIn), cx = lerp(0.6, 0.7, faceIn);
    jr.position.set(jx, 0, zw); cl.position.set(cx, 0, zw);
    jr.rotation.y = lerp(RF, 0, faceIn) + turnK * Math.PI;
    cl.rotation.y = lerp(-RF, 0, faceIn) - turnK * Math.PI;
    const leadTw = RF * (faceIn - faceSh); // hombros adelantados al giro de los pies
    // Piernas: caminata con peso; pasitos cuando Junior se va y vuelve.
    const walking = t > T.walk - 0.1;
    const wph = (t - T.walk) * 0.85;
    const stepJ = 0.35 * Math.sin(clamp((t - T.walk + 0.45) / 0.65) * Math.PI), stepC = stepJ;
    const ampW = seg(t, T.walk - 0.1, T.walk + 0.4) * (1 - 0.55 * Math.sin(clamp((t - T.turn) / (T.away - T.turn)) * Math.PI));
    // Al girar, un pasito en el sitio (los pies acompañan el giro).
    const wj = walking ? walkPeso(wph, ampW) : walkPeso((t - T.walk) * 1.6, stepJ);
    const wc = walking ? walkPeso(wph + 0.5, ampW) : walkPeso((t - T.walk) * 1.6 + 0.5, stepC);
    // ---- Cámara (calculada antes de usarla para las insignias)
    // LOW: la cámara mira más abajo para que los dos (manos, hoja, choque y
    // piernas) queden ARRIBA de la franja del subtítulo (y 1050 a 1200).
    // (0.92 en la entrega, 1.15 al caminar: las etiquetas ME/YOU no suben a
    // los 220 px de arriba y los pies no bajan a la franja al acercarse)
    const LOW = lerp(0.92, 1.15, seg(t, 73.8, 75.7, E.inOutSine));
    let p, tg;
    if (t < T.walk) {
      p = key(t, [[69.5, [0.55, 1.95, 7.3]], [72.0, [0.2, 1.85, 6.8], E.inOutSine], [74.85, [0.0, 1.9, 7.0], E.inOutSine]]);
      tg = key(t, [[69.5, [0, 1.08 - LOW, 1.15]], [74.85, [0, 1.3 - LOW, 1.0]]]);
    } else if (t < T.turn) {
      const kk = seg(t, T.walk, T.walk + 0.9, E.inOut);
      p = [lerp(0.0, 0.3, kk), lerp(1.9, 2.0, kk), zw + lerp(6.0, 6.6, kk)];
      tg = [0, lerp(1.3, 1.45, kk) - LOW, zw];
    } else {
      const ck = seg(t, T.turn, 84.4, E.inOut);
      const u = Math.max(0, t - 83.8), drift = u < 1.2 ? (u * u) / 2.4 : u - 0.6;
      p = [lerp(0.3, 0.5, ck), lerp(2.0, 4.2, ck) + drift * 0.03, lerp(zTurn + 6.6, zTurn + 7.4, ck) - drift * 0.14];
      // Hacia el sol, pero mirando lo bastante abajo para que los dos sigan
      // arriba del subtítulo mientras se alejan (y el cielo arriba de ellos).
      tg = [0, lerp(1.45 - LOW, -6.0, ck), lerp(zTurn, -20, ck)];
    }
    camera.position.set(...p); camera.lookAt(...tg); camera.fov = 50; camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    { const dbg = new URLSearchParams(location.search).get("perfilE"); if (dbg) { const V3 = { top: [0, 3.0, 1.75], back: [0.2, 1.5, -1.6], side: [2.6, 1.25, 1.2] }[dbg]; camera.position.set(...V3); camera.lookAt(0, 1.15, 1.35); camera.fov = 30; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } } // DBGPERFIL

    // ---- Atardecer
    const dusk = seg(t, 79.5, 85.0, E.inOutSine);
    skyU.top.value.copy(cTmp.copy(cTop).lerp(sTop, dusk)); skyU.bottom.value.copy(cTmp.copy(cBot).lerp(sBot, dusk));
    scene.fog.color.set("#ffd1b0").lerp(new THREE.Color("#ff9a6a"), dusk);
    // (main.js baja las luces al armar con «look=luz»: se respeta esa proporción)
    sun.userData.k ??= sun.intensity / 2.6; hemi.userData.k ??= hemi.intensity / 0.75; rim.userData.k ??= rim.intensity / 1.1;
    sun.color.set("#ffe2b8").lerp(new THREE.Color("#ff8a3a"), dusk); sun.intensity = lerp(2.6, 1.8, dusk) * sun.userData.k;
    hemi.intensity = lerp(0.75, 0.5, dusk) * hemi.userData.k; rim.intensity = lerp(1.1, 0.7, dusk) * rim.userData.k;
    sunDisc.position.y = lerp(9, 3.5, dusk);
    lampOn.emissiveIntensity = seg(t, 81.5, 83.0) * 1.6;

    // ---- Poses de cuerpo y cara
    const read = seg(t, T.read, T.read + 0.5) * (1 - seg(t, T.side - 0.1, T.side + 0.3));
    const fiveUp = seg(t, T.five - 0.4, T.five - 0.12, E.inOut) * (1 - seg(t, T.five + 0.12, T.five + 0.5, E.inOut)) * -0.4;
    // Antes de darse la vuelta se miran y asienten (86.8 a 87.6 del video).
    const lookEach = seg(t, 82.2, 82.6) * (1 - seg(t, 83.6, 84.2)) + seg(t, 78.75, 79.0, E.inOut) * (1 - seg(t, 79.35, 79.7, E.inOut));
    const nodPre = Math.sin(clamp((t - 78.95) / 0.4) * Math.PI) * 0.12;
    const shake = nope * Math.sin((t - 72.85) * 15) * 0.32;
    jr.pose({ ...wj, twist: (wj.twist ?? 0) + leadTw * 0.8, nod: (wj.nod ?? 0) - 0.03 - fiveUp * 0.12 + nodPre, look: (t < T.walk ? 0.05 : lookEach * 0.5) + shake + leadTw * 0.3, cock: nope * 0.06, blink: blinkAt(t, 11), smile: 1.2 + fiveUp * 0.4, smileW: 1.1, brow: fiveUp * 0.03 });
    cl.pose({ ...wc, twist: (wc.twist ?? 0) - leadTw * 0.8, nod: (wc.nod ?? 0) - 0.03 + read * 0.22 - fiveUp * 0.12 + nodPre, look: (t < T.walk ? read * 0.35 : -lookEach * 0.5) - leadTw * 0.3, blink: blinkAt(t, 13) * 0.85, smile: 1.0 + seg(t, T.held, T.held + 0.3) * 0.45, smileW: 1.1, brow: 0.015 + fiveUp * 0.03, bend: seg(t, T.take - 0.1, T.take + 0.3) * (1 - seg(t, T.release, T.release + 0.3)) * 0.06 });
    // ---- Manos de la entrega. El papel nunca está solo: lo tiene Junior por el
    // borde izquierdo; el cliente agarra el borde derecho (los dos lo tienen
    // 0.3 s) y desde ahí va pegado a la mano del cliente.
    const jL = (x, y, z) => jr.localToWorld(new THREE.Vector3(x, y, z));
    const cL = (x, y, z) => cl.localToWorld(new THREE.Vector3(x, y, z));
    jr.updateMatrixWorld(true); cl.updateMatrixWorld(true);
    // Mano natural de la pose (antes de la IK): para soltar la IK sin saltos.
    const poseJ = [handPos(jr, -1), handPos(jr, 1)], poseC = [handPos(cl, -1), handPos(cl, 1)];
    const offer = new THREE.Vector3(0, 1.16, 1.5);
    const docFaceCam = new THREE.Quaternion().setFromEuler(eTmp.set(-0.12, 0, 0));
    const jGrip = offer.clone().add(new THREE.Vector3(-DW / 2 - GRIP, -0.02, 0));
    // Junior: mano cercana (izquierda) con el papel; lo extiende y lo suelta
    // hacia afuera (la mano se aleja del borde, no lo cruza).
    {
      const rest = jL(-0.52, 0.9, 0.3);
      const giveK = seg(t, T.give, T.give + 0.45, E.outBack) * (1 - seg(t, T.release + 0.05, T.release + 0.45, E.inOut));
      const letGo = Math.sin(clamp((t - T.release - 0.05) / 0.3) * Math.PI) * 0.06;
      const ik = rest.clone().lerp(jGrip, giveK).add(new THREE.Vector3(-letGo, letGo * 0.5, 0));
      const free = seg(t, T.walk - 0.5, T.walk + 0.3, E.inOut);
      armIK(jr, -1, ik.lerp(poseJ[0], free), [-0.7, -1, -0.2]);
    }
    const hj = handPos(jr, -1);
    const own = t < T.release + 0.05 ? "jr" : "cl";
    if (own === "jr") {
      doc.quaternion.copy(docFaceCam);
      doc.position.copy(hj).add(new THREE.Vector3(DW / 2 + GRIP, 0.02, 0).applyQuaternion(doc.quaternion));
    }
    doc.updateMatrixWorld(true);
    // Cliente: mano cercana (derecha). Va al borde derecho del papel que tiene
    // Junior (punto calculado del papel mismo), lo lee y lo lleva al pecho.
    const takeK = seg(t, T.take, T.held, E.inOut);
    const sideK = seg(t, T.side, T.side + 0.6, E.inOut);
    const afterRelease = seg(t, T.read, T.read + 0.55, E.inOut);
    const { spine: cSpine } = cl.userData;
    const chest = cSpine.localToWorld(new THREE.Vector3(0.3, 0.36, 0.36));
    {
      const rest = cL(0.5, 0.72, 0.12), readP = cL(0.32, 1.12, 0.55);
      const grip = own === "jr" ? doc.localToWorld(new THREE.Vector3(DW / 2 + GRIP, 0, 0)) : null;
      let tgt = grip ? rest.clone().lerp(grip, takeK) : readP.clone();
      if (!grip) {
        // Desde la suelta: del punto de agarre hacia la lectura y luego al pecho.
        const g0 = offer.clone().add(new THREE.Vector3(DW / 2 + GRIP, 0.0, 0));
        tgt = g0.lerp(readP, afterRelease).lerp(chest, sideK);
      }
      armIK(cl, 1, tgt, [0.8, -1, -0.15]);
    }
    const hc = handPos(cl, 1);
    if (own === "cl") {
      // Con el cliente: de frente a la cámara → girado hacia él (lo lee) →
      // contra el pecho, de frente (nunca de canto a la cámara).
      const qRead = new THREE.Quaternion().setFromEuler(eTmp.set(-0.12, 0.85, 0));
      const qChest = new THREE.Quaternion(); cSpine.getWorldQuaternion(qChest);
      qChest.multiply(qA.setFromEuler(eTmp.set(-0.08, 0, 0)));
      // Mientras el cliente mira a Junior, la hoja queda de frente a la cámara
      // (la muestra) y la mano en su borde de afuera: de 3/4 contra el pecho el
      // puño se veía encima de la hoja. Al girar hacia la cámara pasa al pecho.
      qChest.copy(qB.setFromEuler(eTmp.set(-0.08, 0, 0)).slerp(qChest, faceIn));
      qTmp.copy(docFaceCam).slerp(qRead, afterRelease).slerp(qChest, sideK);
      doc.quaternion.copy(qTmp);
      doc.position.copy(hc).sub(new THREE.Vector3(DW / 2 + GRIP, 0, 0).applyQuaternion(doc.quaternion));
    }
    // Choque de manos: brazos de atrás (derecho de Junior, izquierdo del cliente).
    const P5 = new THREE.Vector3(0, 1.36, 1.08);
    if (t > T.five - 0.6 && t < T.five + 0.75) {
      const up = seg(t, T.five - 0.5, T.five - 0.12, E.inOut), hit = seg(t, T.five - 0.12, T.five, E.in), down = seg(t, T.five + 0.08, T.five + 0.6, E.inOut);
      for (const [ch, s, sx, loc, ph] of [[jr, 1, -1, jL, poseJ[1]], [cl, -1, 1, cL, poseC[0]]]) {
        const rest = ph, wind = loc(0.5 * s, 1.3, 0.12), contact = P5.clone().add(new THREE.Vector3(0.112 * sx, 0, 0));
        const bounce = Math.sin(clamp((t - T.five) / 0.2) * Math.PI) * 0.04;
        const tgt = rest.clone().lerp(wind, up).lerp(contact, hit).add(new THREE.Vector3(0.1 * sx * bounce * 3, bounce, 0)).lerp(rest, down);
        armIK(ch, s, tgt, [0.9 * s, -1, -0.3]);
      }
    }
    doc.scale.setScalar(1); doc.visible = true;
    thumbs[0].visible = own === "jr"; thumbs[1].visible = t > T.held - 0.02;
    // El pulgar propio de la mano se esconde mientras agarra: lo reemplaza el
    // pulgar que cruza por delante del papel (el propio podía pinchar la hoja).
    jr.userData.arms[-1].hand.children[1].visible = !thumbs[0].visible;
    cl.userData.arms[1].hand.children[1].visible = !thumbs[1].visible;
    // ---- Anillo de suscripción con los 12 meses
    const rk = seg(t, T.ring, T.ring + 0.4, E.outBack) * (1 - seg(t, T.leave + 0.6, T.leave + 1.0));
    ringG.visible = rk > 0.001; ringG.scale.setScalar(Math.max(0.001, rk)); ringG.position.set(0, 0.06, 1.0);
    const mk = clamp((t - T.ring - 0.2) / 1.7) * 12;
    months.forEach((d, i) => d.material.color.set(i < mk ? "#e2cfff" : "#5a3fa0").multiplyScalar(i < mk ? 1.3 : 1));
    const aa = (mk / 12) * Math.PI * 2;
    arrowHead.position.set(Math.cos(aa) * 1.9, Math.sin(aa) * 1.9, 0); arrowHead.rotation.z = aa;
    // ---- Destellos del choque de manos
    const cp = clap.geometry.attributes.position;
    clap.userData.seeds.forEach((s, i) => { const k = clamp((t - T.five - s[3] * 0.1) / 0.6); const a = s[0] * Math.PI * 2, b = (s[1] - 0.5) * Math.PI; cp.setXYZ(i, P5.x + Math.cos(a) * Math.cos(b) * k * 0.7, P5.y + Math.sin(b) * k * 0.7, P5.z + 0.15 + Math.sin(a) * Math.cos(b) * k * 0.4); });
    cp.needsUpdate = true; clap.material.opacity = t > T.five ? 0.85 * (1 - clamp((t - T.five - 0.25) / 0.4)) : 0;
    // ---- ME/YOU se van antes de que suban las insignias
    const tagK = 1 - seg(t, 75.0, 75.35, E.inOut);
    // (más bajas que en las otras escenas: con la cámara que mira más abajo
    // quedarían en los 220 px de arriba)
    for (const ch of [jr, cl]) { const tg2 = ch.userData.tag; tg2.visible = tagK > 0.01; tg2.material.opacity = tagK; tg2.position.y = 2.5; }
    // ---- Insignias en arco sobre los dos, sin tocarse
    badges.forEach((b, i) => {
      const k = seg(t, badgeT[i], badgeT[i] + 0.35, E.outBack) * (1 - seg(t, T.turn - 0.25, T.turn + 0.15));
      b.visible = k > 0.001;
      // Punto de la pantalla (px de 1080x1920) a BADGE_D de la cámara: suben
      // un poco al entrar y flotan apenas.
      const [px, py] = BADGE_PX[i], rise = (1 - Math.min(1, k)) * 60 - Math.sin(t * 2 + i) * 6;
      const hy = BADGE_D * Math.tan((camera.fov / 2) * Math.PI / 180), hx = hy * camera.aspect;
      b.position.set((px / 540 - 1) * hx, (1 - (py + rise) / 960) * hy, -BADGE_D);
      // Radio en pantalla ≈ 100 px.
      b.scale.setScalar(Math.max(0.001, k) * (100 / 960) * hy / 0.34);
    });
    // ---- Flores que crecen al pasar
    grow.forEach((g, i) => { const k = seg(t, T.away + 0.6 + i * 0.13, T.away + 1.0 + i * 0.13, E.outBack); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.001; g.position.z = zTurn - 0.6 - i * 0.2; });
    // ---- Sombras de contacto de los pies
    let n = 0;
    for (const ch of [jr, cl]) {
      ch.updateMatrixWorld(true);
      for (const s of [-1, 1]) {
        const f = new THREE.Vector3(0, -0.25, 0.06); ch.userData.legs[s].knee.localToWorld(f);
        const b = fb[n++]; b.position.set(f.x, 0.045, f.z); b.material.opacity = 0.5 * (1 - clamp((f.y - 0.065) / 0.2));
      }
    }
  }
  return { scene, camera, update, bloom: 0.3, envI: 0.6 };
}
