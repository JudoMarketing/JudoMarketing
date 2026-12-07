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
      // (auditor, 13.ª pasada, 85.1 a 88.0 del video: con puntas chicas se leía
      // como un anillo.) El «refresh» clásico: dos flechas en arco, cada una
      // con una punta grande y ancha (casi el doble del grueso del trazo).
      const R = 60, LW = 22, HL = 40, HW = 30; // radio, trazo, largo y medio ancho de la punta
      g.lineWidth = LW; g.lineCap = "butt";
      for (const [a0, a1] of [[-2.95, -0.55], [0.19, 2.59]]) {
        // Arco en sentido horario hasta la base de la punta.
        const aB = a1 - HL * 0.15 / R;
        g.beginPath(); g.arc(128, 128, R, a0, aB); g.stroke();
        // Punta: base radial en aB, vértice hacia adelante sobre la tangente.
        const bx = 128 + Math.cos(aB) * R, by = 128 + Math.sin(aB) * R;
        const tx = -Math.sin(aB), ty = Math.cos(aB), nx = Math.cos(aB), ny = Math.sin(aB);
        g.beginPath();
        g.moveTo(bx + nx * HW, by + ny * HW);
        g.lineTo(bx + tx * HL, by + ty * HL);
        g.lineTo(bx - nx * HW, by - ny * HW);
        g.closePath(); g.fill();
      }
      g.lineCap = "round";
    } else {
      g.lineWidth = 26; g.beginPath(); g.moveTo(80, 132); g.lineTo(114, 166); g.lineTo(180, 96); g.stroke();
    }
  });
}
function docTex() {
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#7b2dff"; g.fillRect(0, 0, w, 60);
    // «PLAN» a la derecha: la USB va sujeta a la esquina de la izquierda.
    g.fillStyle = "#ffffff"; g.font = "700 30px Poppins"; g.textAlign = "right"; g.fillText("PLAN", w - 22, 42); g.textAlign = "left";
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
  // Arbustos bajos con flores a los dos lados del camino, cerca de la cámara:
  // llenan las esquinas de abajo, que eran camino y pasto vacíos (auditor, 3.ª
  // y 4.ª pasada). Bajos (≤ 0.6 m) y fuera del camino: la cámara pasa por arriba.
  const bushM = [mat("#3f9a4c", { r: 0.85 }), mat("#4fae55", { r: 0.85 }), mat("#357f43", { r: 0.85 })];
  const rb = prng(41);
  // (Lejos del borde del camino: la orilla de cada arbusto queda a ≥ 1.5 m del
  // centro, fuera del bordillo y del vaivén de los brazos; antes de la banca.)
  for (let z = 12.5; z > -0.5; z -= 1.05) for (const s of [-1, 1]) {
    if (s < 0 && Math.abs(z - 8.5) < 0.8) continue; // el farol de la izquierda
    const b = at(new THREE.Group(), s * (1.98 + rb() * 0.3), 0, z + (rb() - 0.5) * 0.3); scene.add(b);
    for (let j = 0; j < 3; j++) {
      const r0 = 0.24 + rb() * 0.14, bl = at(mesh(G.sph(r0, 18), bushM[(j + (z > 0 ? 1 : 0)) % 3]), s * (rb() - 0.3) * 0.12, r0 * 0.75, (j - 1) * 0.28 + (rb() - 0.5) * 0.08);
      bl.scale.y = 0.85; b.add(bl);
    }
    for (let j = 0; j < 5; j++) { const a = rb() * Math.PI * 2, rr = 0.15 + rb() * 0.3; b.add(at(mesh(G.sph(0.05, 8), mat(flowerC[(j + Math.round(z)) % 5], { r: 0.6 }), false), Math.cos(a) * rr, 0.42 + rb() * 0.16, Math.sin(a) * rr * 0.6)); }
  }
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
  // El plan (con la USB). Nunca está solo: siempre va pegado a una mano, que lo
  // toma por el borde con los dedos de kit cerrados por detrás de la hoja y el
  // pulgar por delante (auditor, 4.ª pasada: flotaba y los dedos lo cruzaban).
  const doc = new THREE.Group(); scene.add(doc);
  const DW = 0.4, DH = 0.53, HT = 0.0075;
  doc.add(mesh(G.box(DW, DH, HT * 2, 0.01), [mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), mat("#ffffff"), new THREE.MeshStandardMaterial({ map: docTex(), roughness: 0.7 }), mat("#f1eef8")]));
  // La USB (auditor, 5.ª pasada: pegada al papel se leía como un rectángulo
  // morado). Ahora es una memoria de verdad, con cuerpo oscuro, franja lila,
  // conector de metal con sus dos ventanas y argolla, sujeta al borde de arriba
  // con un clip: sobresale de la hoja y se recorta contra el fondo.
  // (auditor, 6.ª pasada: en la esquina del lado de YOU quedaba dentro de su
  // boca mientras leía. Ahora va en la esquina de ME, que es la que se aleja
  // de la cara de YOU, y la hoja va a la altura del pecho.)
  const usb = at(new THREE.Group(), -0.085, 0.262, HT + 0.019); usb.rotation.z = 0.22; doc.add(usb);
  const metal = mat("#d4d8e2", { m: 0.85, r: 0.32 });
  usb.add(mesh(G.box(0.078, 0.14, 0.032, 0.014), mat("#2a2140", { r: 0.5 })));
  usb.add(at(mesh(G.box(0.06, 0.02, 0.006, 0.003), mat("#b48cff", { r: 0.5 }), false), 0, 0.035, 0.016));
  usb.add(at(mesh(G.box(0.054, 0.062, 0.022, 0.004), metal), 0, 0.1, 0));
  for (const x of [-0.012, 0.012]) usb.add(at(mesh(G.box(0.01, 0.01, 0.004, 0.001), mat("#2a2a33", { r: 0.6 }), false), x, 0.108, 0.011));
  const ring = at(mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 16), metal, false), 0, -0.078, 0); usb.add(ring);
  // Clip de metal: abraza la hoja y la memoria justo debajo del borde.
  usb.add(at(mesh(G.box(0.092, 0.05, 0.008, 0.003), metal), 0, -0.004, 0.019));
  usb.add(at(mesh(G.box(0.092, 0.05, 0.006, 0.003), metal), 0, -0.004, -(HT + 0.019) - HT - 0.004));
  usb.add(at(mesh(G.box(0.092, 0.006, HT * 2 + 0.056, 0.002), metal), 0, 0.024, -0.008));
  // Agarre en pinza (auditor, 5.ª pasada: con la palma encima del borde se leía
  // como un puño que toca la hoja). Kit: los dedos nacen en y = -0.075, en fila
  // a lo largo de z, y se cierran hacia -s·x, donde está el pulgar. Aquí la
  // palma queda FUERA del borde.
  // En el marco de la hoja: x de la mano = s·(frente de la hoja), y de la mano
  // = hacia el codo (afuera del borde, dentro del plano de la hoja).
  // (auditor, 6.ª pasada: con los dedos escondidos detrás de la hoja, YOU
  // parecía rozarla con la mano abierta.) Ahora la pinza va al revés: la palma
  // abraza el borde por fuera, los cuatro dedos se acuestan sobre la cara de
  // delante (donde la cámara los ve cerrados sobre el papel) y el pulgar va
  // por detrás. PZ = palma delante de la hoja: con KG los dedos se arquean y
  // las yemas apoyan en la cara de delante, sin cruzarla.
  // (auditor, 9.ª pasada: de 79.85 a 79.95 del video la hoja parecía en el aire:
  // las yemas de YOU entraban apenas 2 cm en la hoja y, al girarla para leer,
  // se veía la mano al lado del borde. YOU la toma más adentro, PO_C: los
  // dedos quedan 7 a 8 cm sobre la cara de delante, la palma sigue fuera de la
  // hoja y delante de ella, sin cruzarla.)
  // PZL: la palma 1.2 cm más afuera de la cara (las yemas se hundían 4 a 11 mm
  // en el grueso de la hoja); el pulgar, que va por detrás, se corre lo mismo
  // (lift) y no cambia de sitio.
  const PO = 0.105, PO_C = 0.05, PZL = 0.012, PZ = 0.105, KG = 0.4;
  const gJ = new THREE.Vector3(-(DW / 2 + PO), 0.03, PZ + PZL), gC = new THREE.Vector3(DW / 2 + PO_C, 0.06, PZ + PZL);
  // Pulgar sobre la cara de delante (en el marco de la mano): a lo largo de -y,
  // separado de la palma hacia el frente de la hoja, un poco inclinado hacia arriba.
  const TH_X = HT + 0.03 + PZ, TH_Y = -0.15, TH_A = 0.3;
  // Anillo de la suscripción (12 meses): va colgado de la cámara, abajo del
  // subtítulo (y ≈ 1235 a 1490), donde antes solo había camino vacío; en el
  // piso su arco de adelante tocaba la franja del subtítulo.
  const ringG = new THREE.Group(), ringTilt = new THREE.Group(); ringG.add(ringTilt);
  // (auditor, 5.ª pasada: las bolitas de abajo llegaban a y ≈ 1520 a 1560: más chico,
  // más acostado y un poco más arriba, todo entre 1230 y 1490.)
  const RING_Y = 1337, RING_R = 230;
  const RR = 1.3, ringMat = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, depthTest: false, depthWrite: false, fog: false });
  const torus = mesh(new THREE.TorusGeometry(RR, 0.05, 10, 120), ringMat("#b48cff"), false); torus.renderOrder = 10; ringTilt.add(torus);
  const months = [];
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - (i / 12) * Math.PI * 2; const d = at(mesh(G.sph(0.12, 14), ringMat("#5a3fa0"), false), Math.cos(a) * RR, Math.sin(a) * RR, 0); d.renderOrder = 11; ringTilt.add(d); months.push(d); }
  const arrowHead = mesh(new THREE.ConeGeometry(0.17, 0.4, 16), ringMat("#f3eaff"), false); arrowHead.renderOrder = 12; ringTilt.add(arrowHead);
  // De canto se ve como una elipse (como si estuviera en el piso, visto desde arriba).
  ringTilt.rotation.x = -(Math.PI / 2 - 0.32);
  const calTex = canvasTex(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#7b2dff"); gr.addColorStop(1, "#b26bff");
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#ffffff"; roundRect(g, 62, 70, 132, 120, 16); g.fill();
    g.fillStyle = "#5a2bd6"; g.fillRect(62, 70, 132, 30);
    g.fillStyle = "#ffffff"; for (const x of [92, 164]) { roundRect(g, x - 7, 56, 14, 30, 7); g.fill(); }
    g.fillStyle = "#5a2bd6"; g.font = "700 62px Poppins"; g.textAlign = "center"; g.fillText("12", 128, 172);
  });
  const cal = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ map: calTex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  cal.renderOrder = 13; ringG.add(cal);
  camera.add(ringG);
  const clap = sparkles(30, "#ffe9a8", 0.11, 7); scene.add(clap);
  // Insignias: van abajo del subtítulo (y ≈ 1350 a 1480), donde antes solo
  // había camino vacío; arriba de las cabezas entraban en la franja de la app.
  const badges = ["shield", "wrench", "refresh", "check"].map((k) => { const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ map: icono(k), transparent: true, depthWrite: false, depthTest: false })); b.renderOrder = 10; camera.add(b); return b; });
  // Van colgadas de la cámara (main.js la aleja con el dolly después de update).
  scene.add(camera);
  const BADGE_PX = [[200, 1360], [426, 1395], [654, 1395], [880, 1360]], BADGE_D = 3.2;
  // Security 75.64, maintenance 76.27, updates 77.11, fixes 78.14 (internos)
  const badgeT = [75.55, 76.2, 77.05, 78.05];

  // Entrega (internos; video = +8): Junior alza el plan (services 70.25), el
  // cliente lo toma por el otro borde, los dos lo tienen 0.45 s (monthly 71.19)
  // y Junior abre los dedos y saca la mano por fuera del borde.
  // Giros con pasos: turnA de frente a la cámara después del choque (deliver
  // 74.20), turn de espaldas cuando termina «on us» (78.98).
  const T = { give: 70.0, take: 70.35, slide: 70.7, held: 70.95, release: 71.4, read: 71.62, ring: 71.2, side: 72.95, leave: 73.3, five: 74.3, turnA: 74.4, walk: 75.9, turn: 79.05, away: 80.05 };
  // El giro de espaldas (auditor, 5.ª pasada: parecía una base giratoria) va
  // en 4 pasos de verdad (1.25 s) y el último paso ya es el primero de la caminata.
  // Giro hacia la cámara (auditor, 6.ª pasada: se leía como un latigazo de 90°
  // en 0.2 s): 1.2 s en 3 pasos, con el cuerpo girando de corrido (arranca y
  // frena suave) mientras los pies pivotan uno por uno.
  // (auditor, 7.ª pasada: todavía se leía de golpe en 82.80 a 82.93 del video.
  // Tres causas: el giro de 66° en 1.2 s, la cabeza que saltaba 3° cuando
  // cambiaba a «de frente» y, al terminar el giro, el cuerpo que saltaba 9 cm
  // a su sitio. Ahora gira en 1.7 s, la cabeza cambia de corrido y la caminata
  // sigue desde donde quedaron los pies.)
  const DUR_A = 1.7, N_A = 3, DUR_B = 1.25, N_B = 4;
  T.away = T.turn + DUR_B - 0.25;
  const V = 0.85, RF = 1.15;
  const cTmp = new THREE.Color(), cTop = new THREE.Color("#5b86ff"), cBot = new THREE.Color("#ffd3a6"), sTop = new THREE.Color("#3a2c86"), sBot = new THREE.Color("#ff8a4a");
  const qSh0 = new THREE.Quaternion(), qElb0 = new THREE.Quaternion();
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qW = new THREE.Quaternion(), qEl = new THREE.Quaternion(), eTmp = new THREE.Euler();
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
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
  // Distancia recorrida a velocidad 1 entre a y b, con rampas de arranque (ra) y frenado (rb).
  function rampa(t, a, b, ra, rb) {
    const u = clamp(t, a, b), x = Math.min(u - a, ra);
    let d = (x * x) / (2 * ra) + Math.max(0, Math.min(u, b - rb) - (a + ra));
    if (rb > 0 && u > b - rb) d += (rb * rb - (b - u) * (b - u)) / (2 * rb);
    return d;
  }
  // Giro con pasos: n pasos alternados; en cada paso el cuerpo gira dpsi/n
  // sobre el pie de apoyo (que queda plantado) mientras el otro se levanta.
  const FOOT = (s) => [0.17 * s, 0.05];
  const rotY = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  // corrido: el giro del cuerpo sigue una sola curva suave de principio a fin
  // (sin pararse entre paso y paso); los pies siguen pivotando de a uno.
  function pasos(t, t0, dur, psi0, dpsi, x0, z0, n, first, corrido = false) {
    let psi = psi0, x = x0, z = z0;
    const o = { lift: { [-1]: 0, [1]: 0 }, plant: { [-1]: 0, [1]: 0 }, stance: 0, w: 0 };
    const ds = dpsi / n, sd = dur / n;
    const Gc = (v) => E.inOutSine(clamp(v));
    for (let i = 0; i < n; i++) {
      const lifted = i % 2 ? -first : first, stance = -lifted;
      // (corrido: el avance de cada paso sale de la curva única, así ningún
      // paso termina antes de tiempo ni se pierde giro entre pasos)
      const u = corrido ? clamp(Gc((t - t0) / dur) * n - i) : clamp((t - t0 - i * sd) / sd);
      const e = corrido ? u : E.inOutSine(u);
      const [fx, fz] = rotY(...FOOT(stance), psi), qx = x + fx, qz = z + fz;
      const psiS = psi; psi += ds * e;
      const [gx, gz] = rotY(...FOOT(stance), psi); x = qx - gx; z = qz - gz;
      if (u > 0 && u < 1) {
        o.lift[lifted] = Math.sin(Math.PI * u); o.stance = stance; o.w = Math.sin(Math.PI * u);
        // El pie de apoyo pivota sobre la punta: se queda atrás del cuerpo y lo alcanza al final.
        o.plant[stance] = (psiS - psi) * (1 - e);
      }
      if (u < 1) break;
    }
    return { ...o, psi, x, z };
  }
  const D1 = V * rampa(1e9, T.walk, T.turn, 0.4, 0.45);
  const AFIN = {};
  for (const sd of [-1, 1]) {
    const A = pasos(T.turnA + DUR_A, T.turnA, DUR_A, -sd * RF, sd * RF, 0.6 * sd, 1.0, N_A, sd, true);
    AFIN[sd] = { x: A.x + sd * 0.1, z: A.z };
  }
  function trayecto(t, sd) {
    // sd = -1 Junior (a la izquierda), +1 el cliente.
    const x0 = 0.6 * sd, d1 = V * rampa(t, T.walk, T.turn, 0.4, 0.45), d2 = V * rampa(t, T.away, 1e9, 0.45, 0);
    // Al girar hacia la cámara cada uno se abre 10 cm (lado a lado no chocan los brazos).
    const A = pasos(t, T.turnA, DUR_A, -sd * RF, sd * RF, x0, 1.0, N_A, sd, true);
    A.x += sd * 0.1 * E.inOutSine(clamp((t - T.turnA) / DUR_A));
    if (t < T.turnA + DUR_A) return { ...A, z: A.z + d1 };
    // Donde terminaron los pasos del giro (antes saltaba a x0 ± 0.1, z = 1.0).
    const xA = AFIN[sd].x, zA = AFIN[sd].z;
    const B = pasos(t, T.turn, DUR_B, 0, -sd * Math.PI, xA, zA + D1, N_B, -sd);
    if (t < T.turn + DUR_B) return { ...B, z: t < T.turn ? zA + d1 : B.z };
    return { ...B, z: B.z - d2 };
  }
  function rumbo(t, sd) { return trayecto(t, sd).psi; }
  const vel = (t) => (rampa(t + 0.01, T.walk, T.turn, 0.4, 0.45) - rampa(t - 0.01, T.walk, T.turn, 0.4, 0.45) + rampa(t + 0.01, T.away, 1e9, 0.45, 0) - rampa(t - 0.01, T.away, 1e9, 0.45, 0)) / 0.02;
  // ---- Mano que agarra: muñeca, dedos de kit y pulgar sobre la cara de la hoja.
  function manoLibre(ch) {
    for (const s of [-1, 1]) {
      const h = ch.userData.arms[s].hand; h.quaternion.identity();
      // Pulgar a su reposo de kit (thumb.userData.p0/r0).
      const th = h.children[1]; th.position.copy(th.userData.p0); th.rotation.copy(th.userData.r0); th.scale.set(1, 1, 1);
      ch.userData.dedos[s](0.35);
    }
  }
  // w: cuánto gira la muñeca hacia el agarre; tw: pulgar a la cara de la hoja;
  // lift: cuánto se despega el pulgar de la cara (m); k: dedos.
  const vE = new THREE.Vector3(), vH = new THREE.Vector3(), qInv = new THREE.Quaternion(), mB = new THREE.Matrix4();
  const gx = new THREE.Vector3(), gy = new THREE.Vector3(), gz = new THREE.Vector3(), qGripS = new THREE.Quaternion();
  function mano(ch, s, qDoc, w, tw, k, lift = 0) {
    const A = ch.userData.arms[s];
    A.el.updateWorldMatrix(true, false); A.el.getWorldQuaternion(qEl);
    // La muñeca apunta al codo, pero dentro del plano de la hoja y hacia afuera
    // del borde (±20° de la horizontal): así los dedos quedan paralelos a la hoja.
    A.el.getWorldPosition(vE); A.hand.getWorldPosition(vH);
    gy.subVectors(vE, vH).applyQuaternion(qInv.copy(qDoc).invert()); gy.z = 0;
    const ang = clamp(Math.atan2(gy.y, Math.abs(gy.x) + 1e-4), -0.35, 0.35);
    gy.set(s * Math.cos(ang), Math.sin(ang), 0);
    gx.set(0, 0, s); gz.crossVectors(gx, gy);
    qGripS.setFromRotationMatrix(mB.makeBasis(gx, gy, gz));
    qW.copy(qDoc).multiply(qGripS);
    qA.copy(qEl).invert().multiply(qW);
    A.hand.quaternion.identity().slerp(qA, w);
    const th = A.hand.children[1];
    const p0 = th.userData.p0, r0 = th.userData.r0;
    th.position.set(lerp(p0.x, -s * (TH_X + lift), tw), lerp(p0.y, TH_Y, tw), lerp(p0.z, 0.0, tw));
    th.rotation.set(lerp(r0.x, TH_A, tw), lerp(r0.y, 0, tw), lerp(r0.z, 0, tw)); th.scale.set(lerp(1, 0.78, tw), 1, 1);
    ch.userData.dedos[s](k);
    // Dedos juntos al agarrar (el abanico de kit se leía como mano abierta).
    const jn = lerp(1, 0.3, w);
    for (let i = 2; i < 6; i++) A.hand.children[i].rotation.x *= jn;
    ch.updateMatrixWorld(true);
  }
  // ---- Señalar: el brazo se estira hacia el punto del camino que queda
  // debajo de la insignia en la pantalla, con la mano abierta y la palma
  // hacia arriba (ver «auditor, 11.ª pasada» en apunta).
  const PW = (t, a, hold) => seg(t, a, a + 0.5, E.inOutSine) * (1 - seg(t, hold, hold + 0.55, E.inOutSine));
  const LK_J1 = -0.3, LK_J2 = -0.12, LK_C1 = -0.1, LK_C2 = 0.28;
  const PRES = [0.62, 0.95, 0.5], Q_PRES = [-0.25, -0.2, -0.18], qPres = new THREE.Quaternion();
  const DIR_Y = 0.55, OPEN_K = -0.04, PALM_CAM = 0.9;
  const Z_AHEAD = 0.15, HAND_OFF = [0.3, -0.34, 0.34], HAND_IN = [0.14, -0.26, 0.45];
  const vS = new THREE.Vector3(), vRay = new THREE.Vector3(), vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3();
  function dedo(f, s, k) {
    const i = f.userData.i;
    f.rotation.set(-0.075 * (i - 1.5) * (1 + (1 - k) * 1.2), 0, -s * (0.1 + k * 1.4));
    f.children[1].rotation.set(0, 0, -s * (0.12 + k * 1.25));
  }
  function apunta(ch, s, px, k, off = HAND_OFF) {
    if (k <= 0.001) return;
    const A = ch.userData.arms[s];
    ch.updateMatrixWorld(true);
    const from = handPos(ch, s);
    A.sh.getWorldPosition(vS);
    // Rayo de la cámara por el píxel de la insignia, hasta el plano un poco
    // delante del personaje.
    vRay.set(px[0] / 540 - 1, 1 - px[1] / 960, 0.5).unproject(camera).sub(camera.position).normalize();
    const zp = vS.z + Z_AHEAD, tr = (zp - camera.position.z) / vRay.z;
    // La mano sube a un lado, a la altura de la cintura y por delante del
    // cuerpo (desde la cámara un brazo que apunta abajo se leía como brazo
    // caído), y desde ahí el índice apunta a la insignia.
    const hp = vS.clone().add(v3(s * off[0], off[1], off[2]).applyQuaternion(ch.quaternion));
    const dir = camera.position.clone().addScaledVector(vRay, tr).sub(hp).normalize();
    const tgt = from.lerp(hp, k);
    armIK(ch, s, tgt, [0.7 * s, -1, -0.5]);
    A.el.getWorldQuaternion(qEl);
    // (auditor, 11.ª pasada, 86.0 del video: el índice estirado hacia abajo
    // desde el puño, con el dorso a la cámara, se leía como un pulgar abajo
    // justo en «updates and fixes».) Ahora es el gesto de «mira esto» con la
    // mano abierta: la palma mira hacia arriba y hacia la cámara, los cuatro
    // dedos juntos y estirados hacia la insignia (menos inclinados hacia el
    // piso) y el pulgar abierto en su reposo de kit.
    dir.y *= DIR_Y; dir.normalize();
    vY.copy(dir).negate();
    // Normal de la palma: arriba y hacia la cámara (vista desde arriba de
    // costado se leía como garra), perpendicular a los dedos.
    vZ.copy(camera.position).sub(hp).normalize();
    vX.set(0, 1, 0).addScaledVector(vZ, PALM_CAM); vX.addScaledVector(vY, -vX.dot(vY)).normalize().multiplyScalar(-s);
    vZ.crossVectors(vX, vY);
    qW.setFromRotationMatrix(mB.makeBasis(vX, vY, vZ));
    qA.copy(qEl).invert().multiply(qW);
    A.hand.quaternion.slerp(qA, k);
    for (let i = 2; i < 6; i++) { const f = A.hand.children[i]; f.userData.i = i - 2; dedo(f, s, lerp(0.35, OPEN_K, k)); f.rotation.x *= lerp(1, 0.45, k); }
    ch.updateMatrixWorld(true);
  }
  function update(t) {
    // ---- Posiciones y giros (sin cámara aún)
    const d1 = V * rampa(t, T.walk, T.turn, 0.4, 0.45), d2 = V * rampa(t, T.away, 1e9, 0.45, 0);
    const zw = 1.0 + d1 - d2, zTurn = 1.0 + D1;
    const PJ = trayecto(t, -1), PC = trayecto(t, 1);
    jr.position.set(PJ.x, 0, PJ.z); cl.position.set(PC.x, 0, PC.z);
    jr.rotation.y = PJ.psi; cl.rotation.y = PC.psi;
    // La cabeza y los hombros se adelantan al giro de los pies.
    // En el giro de espaldas la cabeza va más adelantada (mira hacia donde va).
    const LD = t > T.turn - 0.4 ? 0.32 : 0.2;
    const leadJ = rumbo(t + LD, -1) - PJ.psi, leadC = rumbo(t + LD, 1) - PC.psi;
    // «No desaparecemos»: Junior niega con la cabeza y se queda (sin vueltas).
    const nope = seg(t, 72.85, 73.05) * (1 - seg(t, 73.75, 74.0));
    // Piernas: caminata con peso (fase según la distancia, sin patinar) y pasos en los giros.
    const amp = clamp(vel(t)), wph = d1 + d2;
    const wj = walkPeso(wph, amp), wc = walkPeso(wph + 0.5, amp);
    for (const [w, P] of [[wj, PJ], [wc, PC]]) {
      // Paso con peso: rodilla arriba, el cuerpo baja y se carga sobre el pie de
      // apoyo, el pecho se inclina hacia el giro y los brazos van contra las piernas.
      w.hipL -= 0.62 * P.lift[-1]; w.knL += 1.15 * P.lift[-1]; w.hipR -= 0.62 * P.lift[1]; w.knR += 1.15 * P.lift[1];
      w.lean += -0.07 * P.stance * P.w; w.y += -0.028 * P.w; w.bend = 0.06 * P.w;
      w.shLx = (w.shLx ?? 0) + 0.32 * P.lift[1] - 0.18 * P.lift[-1]; w.shRx = (w.shRx ?? 0) + 0.32 * P.lift[-1] - 0.18 * P.lift[1];
      w.elL = (w.elL ?? -0.15) - 0.3 * P.w; w.elR = (w.elR ?? -0.15) - 0.3 * P.w;
    }
    // ---- Cámara (calculada antes de usarla para las insignias)
    // LOW: la cámara mira más abajo para que los dos (manos, hoja, choque y
    // piernas) queden ARRIBA de la franja del subtítulo (y 1050 a 1200).
    const LOW = lerp(0.92, 1.15, seg(t, 73.8, 75.7, E.inOutSine));
    let p, tg;
    if (t < T.walk) {
      p = key(t, [[69.5, [0.55, 1.95, 7.3]], [72.0, [0.2, 1.85, 6.8], E.inOutSine], [T.walk, [0.0, 1.9, 7.0], E.inOutSine]]);
      tg = key(t, [[69.5, [0, 1.08 - LOW, 1.15]], [T.walk, [0, 1.3 - LOW, 1.0]]]);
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
    camera.position.set(...p); camera.lookAt(...tg); camera.fov = 50;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();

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
    // Antes de darse la vuelta se miran y asienten (86.6 a 87.5 del video).
    const lookEach = seg(t, 82.2, 82.6) * (1 - seg(t, 83.6, 84.2)) + seg(t, 78.55, 78.8, E.inOut) * (1 - seg(t, 79.2, 79.5, E.inOut));
    const nodPre = Math.sin(clamp((t - 78.75) / 0.4) * Math.PI) * 0.12;
    const shake = nope * Math.sin((t - 72.85) * 15) * 0.32;
    // De «mirarse» a «de frente» de corrido (antes cambiaba en un cuadro).
    const fw = seg(t, T.turnA + 0.1, T.turnA + 0.8, E.inOutSine);
    // Señalan cada insignia cuando sale (auditor, 8.ª pasada: de 83.6 a 87.0 del
    // video quedaban de frente con los brazos abajo). ME señala el escudo con la
    // mano izquierda y la llave con la derecha; YOU, el refresco con la izquierda
    // (la derecha lleva el plan) y, con el «check», levanta el plan hacia él.
    // Cada gesto sube en 0.5 s, se sostiene y baja en 0.55 s.
    const pJ = PW(t, badgeT[0] - 0.2, 77.0), swJ0 = seg(t, badgeT[1] - 0.2, badgeT[1] + 0.3, E.inOutSine);
    const pJ1 = pJ * (1 - swJ0), pJ2 = pJ * swJ0;
    const pC1 = PW(t, badgeT[2] - 0.2, 77.95), pC2 = PW(t, badgeT[3] - 0.2, 78.45);
    const pjAny = pJ, pcAny = Math.max(pC1, pC2);
    jr.pose({ ...wj, twist: wj.twist + leadJ * 0.55, nod: wj.nod - 0.03 - fiveUp * 0.12 + nodPre + 0.24 * pjAny, look: lerp(0.05, lookEach * 0.5, fw) + shake + leadJ * 0.5 + LK_J1 * pJ1 + LK_J2 * pJ2, cock: nope * 0.06, blink: blinkAt(t, 11), smile: 1.2 + fiveUp * 0.4, smileW: 1.1, brow: fiveUp * 0.03 });
    cl.pose({ ...wc, twist: wc.twist + leadC * 0.55, nod: wc.nod - 0.03 + read * 0.22 - fiveUp * 0.12 + nodPre + 0.22 * pcAny, look: lerp(read * 0.35, -lookEach * 0.5, fw) + leadC * 0.5 + LK_C1 * pC1 + LK_C2 * pC2, blink: blinkAt(t, 13) * 0.85, smile: 1.0 + seg(t, T.held, T.held + 0.3) * 0.45, smileW: 1.1, brow: 0.015 + fiveUp * 0.03, bend: wc.bend + seg(t, T.take - 0.1, T.take + 0.3) * (1 - seg(t, T.release, T.release + 0.3)) * 0.06 });
    // Pie de apoyo que pivota en los giros.
    for (const [ch, P] of [[jr, PJ], [cl, PC]]) for (const s of [-1, 1]) ch.userData.legs[s].hip.rotation.y = P.plant[s];
    manoLibre(jr); manoLibre(cl);
    jr.updateMatrixWorld(true); cl.updateMatrixWorld(true);
    const jL = (x, y, z) => jr.localToWorld(v3(x, y, z));
    const cL = (x, y, z) => cl.localToWorld(v3(x, y, z));
    // Mano natural de la pose (antes de la IK): para soltar la IK sin saltos.
    const poseJ = [handPos(jr, -1), handPos(jr, 1)], poseC = [handPos(cl, -1), handPos(cl, 1)];

    // ---- La entrega. La hoja sigue SIEMPRE a la mano que la tiene: se calcula
    // dónde va la mano, la IK la lleva y la hoja se pone desde la mano real.
    const qFace = new THREE.Quaternion().setFromEuler(eTmp.set(-0.12, 0, 0));
    // A la altura del pecho (auditor, 6.ª pasada: a 1.18 m la hoja y la USB
    // quedaban a la altura de la boca de YOU).
    const offer = v3(0, 0.97, 1.5);
    const own = t < T.release + 0.05 ? "jr" : "cl";
    // Orientación de la hoja según quién la tiene.
    const afterRel = seg(t, T.read, T.read + 0.55, E.inOut), sideK = seg(t, T.side, T.side + 0.6, E.inOut);
    // (La hoja sube al pecho después de que la mano del choque bajó por delante
    // de ella: antes subían a la vez y la mano pasaba por encima de la USB.)
    const chestK = seg(t, T.turnA + 0.35, T.turnA + DUR_A, E.inOutSine);
    const { spine: cSpine } = cl.userData;
    cSpine.updateWorldMatrix(true, false);
    // Para leer, YOU inclina la hoja hacia su cara (en vez de subirla a la cara).
    const qRead = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.38, 0.55, 0, "YXZ"));
    const qLow = new THREE.Quaternion().setFromEuler(eTmp.set(-0.15, 0.35, 0));
    const qChest = new THREE.Quaternion(); cSpine.getWorldQuaternion(qChest); qChest.multiply(qB.setFromEuler(eTmp.set(-0.1, 0, 0)));
    const qDoc = new THREE.Quaternion();
    if (own === "jr") qDoc.copy(qFace);
    else qDoc.copy(qFace).slerp(qRead, afterRel).slerp(qLow, sideK).slerp(qChest, chestK).slerp(qPres.copy(qChest).multiply(qB.setFromEuler(eTmp.set(Q_PRES[0], Q_PRES[1], Q_PRES[2]))), pC2);
    // Junior: mano izquierda (la cercana). Lo tiene desde el principio.
    {
      const rest = jL(-0.5, 0.86, 0.36);
      const giveK = seg(t, T.give, T.give + 0.45, E.outBack);
      let tgt = rest.lerp(offer.clone().add(gJ.clone().applyQuaternion(qFace)), giveK);
      // Suelta: abre los dedos (hacia atrás de la hoja), saca la mano por fuera
      // del borde, en el plano de la hoja, y después baja a su pose.
      const open = seg(t, T.release, T.release + 0.15, E.inOut);
      const out = seg(t, T.release + 0.1, T.release + 0.38, E.inOut);
      const back = seg(t, T.release + 0.35, T.release + 0.95, E.inOutSine);
      tgt.add(v3(-0.17 * out, -0.03 * out, 0.03 * out).applyQuaternion(qFace));
      tgt.lerp(poseJ[0], back);
      armIK(jr, -1, tgt, [-0.7, -1, -0.2]);
      mano(jr, -1, qFace, 1 - back, 1 - back, lerp(lerp(KG, -0.35, open), 0.35, back), 0.045 * open + PZL);
    }
    if (own === "jr") {
      doc.quaternion.copy(qDoc);
      doc.position.copy(handPos(jr, -1)).sub(gJ.clone().applyQuaternion(qDoc));
    }
    // Cliente: mano derecha (la cercana). Llega por fuera del borde derecho con
    // los dedos abiertos, entra por el plano de la hoja, cierra los dedos y desde
    // la suelta la hoja va con él: a leerla, más abajo y al pecho.
    {
      const app = seg(t, T.take, T.slide, E.inOutSine), slide = seg(t, T.slide, T.slide + 0.15, E.inOut), close = seg(t, T.slide + 0.1, T.held, E.inOut);
      let tgt;
      if (own === "jr") {
        doc.updateMatrixWorld(true);
        const grip = doc.localToWorld(gC.clone()), pre = doc.localToWorld(gC.clone().add(v3(0.16, -0.02, 0.04)));
        tgt = poseC[1].clone().lerp(pre, app).lerp(grip, slide);
      } else {
        const d0 = offer.clone();
        const dRead = cL(0.1, 1.0, 0.62), dLow = cL(0.2, 0.8, 0.55);
        const dChest = cSpine.localToWorld(v3(0.04, 0.31, 0.51));
        // Con el «check», YOU adelanta el plan hacia su lado (afuera, lejos de ME).
        const dPres = cL(PRES[0], PRES[1], PRES[2]);
        // (auditor, 13.ª pasada, 82.6 del video: la mano izquierda de YOU subía
        // al choque y bajaba por detrás del pendrive, porque la hoja quedaba
        // justo delante de esa mano.) Al bajar la hoja, YOU la lleva a su
        // costado derecho (a la altura de la cadera, 80.95 a 81.55 del video):
        // el camino de la mano del choque queda libre y la hoja ya está del
        // lado donde después sube al pecho. Medido en pantalla: 0 píxeles
        // pisados entre esa mano y la hoja (o la USB) de 81.5 a 84.6.
        const asideK = seg(t, T.five - 1.3, T.five - 0.7, E.inOutSine);
        const dAside = cL(0.58, 0.8, 0.27);
        const c = d0.lerp(dRead, afterRel).lerp(dLow, sideK).lerp(dAside, asideK).lerp(dChest, chestK).lerp(dPres, pC2);
        tgt = c.add(gC.clone().applyQuaternion(qDoc));
      }
      armIK(cl, 1, tgt, [0.8, -1, -0.15]);
      mano(cl, 1, qDoc, app, app, lerp(lerp(0.35, -0.35, app), KG, close), 0.05 * (1 - close) + PZL);
    }
    if (own === "cl") {
      doc.quaternion.copy(qDoc);
      doc.position.copy(handPos(cl, 1)).sub(gC.clone().applyQuaternion(qDoc));
    }
    doc.updateMatrixWorld(true);
    // Choque de manos: brazos de atrás (derecho de Junior, izquierdo del cliente).
    // (A la altura de los hombros: a 1.36 las manos quedaban delante de las
    // barbillas en la imagen; un poco hacia ME para no rozar la USB de YOU.)
    const P5 = v3(-0.02, 1.28, 1.08);
    // Normal del choque (de ME a YOU), horizontal y girada 17° desde el perfil
    // (de perfil puro los dedos se apilaban y la mano se leía como un dedo
    // levantado): la línea donde se tocan se ve entera, el dorso de ME delante
    // y la palma de YOU detrás. PALM_HALF = medio grueso de la palma de kit
    // (0.115 · PALMA[0]) más 1.5 mm: las palmas quedan a 3 mm (se tocan).
    const NF = v3(Math.cos(-0.3), 0, Math.sin(-0.3)), PALM_HALF = 0.115 * 0.72 + 0.0015;
    if (t > T.five - 0.6 && t < T.five + 1.3) {
      // (auditor, 10.ª pasada, 82.30 a 82.45 del video: el pulgar y la palma de
      // Junior se metían 3.4 cm en la mano del cliente. El pulgar de kit apunta
      // hacia el lado de la palma y sobresalía 2 cm de ella; con la normal girada
      // 20° hacia la cámara las dos manos se leían «mirando a cámara».) Ahora:
      // normales opuestas (casi de perfil a la cámara), el pulgar se pega al lado del
      // índice por DETRÁS del plano de la palma, los dedos rectos, y solo las
      // palmas se tocan (3 mm) de T.five a T.five + 0.07 (82.30 a 82.37 del
      // video). Después rebotan hacia afuera y se separan.
      const up = seg(t, T.five - 0.5, T.five - 0.12, E.inOut), hit = seg(t, T.five - 0.12, T.five, E.in);
      // Bajada en dos tramos: la IK baja la mano por delante, cada una de su
      // lado del hueco entre los dos (dn1: lejos de la otra mano, de la hoja y
      // del torso), y la deja ahí mientras giran hacia la cámara; cuando su
      // sitio de la pose ya quedó al costado, vuelve a él (dn2). (Si volvía
      // enseguida, ese sitio todavía estaba detrás del cuerpo y la mano pasaba
      // por dentro del torso.)
      const dn1 = seg(t, T.five + 0.07, T.five + 0.5, E.inOut), dn2 = seg(t, T.five + 0.75, T.five + 1.25, E.inOut);
      // Los giros de hombro y codo pasan de la pose a la IK solo cuando la mano
      // todavía está (o ya está) en su sitio de la pose: así no salta.
      const ow = E.inOut(clamp(up / 0.3)) * (1 - E.inOut(clamp((dn2 - 0.7) / 0.3)));
      const oh = up * (1 - seg(t, T.five + 0.7, T.five + 1.15, E.inOut));
      // Rebote: las dos manos saltan hacia afuera (a lo largo de la normal) y un
      // poco arriba justo después del contacto.
      const rb = Math.sin(clamp((t - T.five - 0.07) / 0.3) * Math.PI);
      for (const [ch, s, sx, loc, ph] of [[jr, 1, -1, jL, poseJ[1]], [cl, -1, 1, cL, poseC[0]]]) {
        // Carga: la mano sube por SU lado, por fuera del hombro y a su altura
        // (antes subía junto a la barba; un poco más adelante quedaba en medio
        // de los dos y las manos se cruzaban al subir). La IK lleva la mano de la
        // carga al contacto, al rebote y a un punto bajo delante (la de YOU,
        // detrás de su hoja, como si la sostuviera: si quedaba a medias, los
        // dedos asomaban junto al pendrive), y de vuelta a su sitio; al empezar y al terminar, los giros de
        // hombro y codo se mezclan con los de la pose (antes la IK iba a la
        // posición de la pose con otro giro del antebrazo: la mano saltaba al
        // empezar y al terminar, y al bajar pasaba por dentro del torso).
        const wind = loc(0.64 * s, 1.16, 0.04), contact = P5.clone().addScaledVector(NF, PALM_HALF * sx), low = sx > 0 ? v3(0.2, 0.82, 1.15) : v3(-0.22, 0.88, 1.12);
        const A = ch.userData.arms[s];
        qSh0.copy(A.sh.quaternion); qElb0.copy(A.el.quaternion);
        // Polo del codo: el de la pose al empezar y al terminar (así la IK en el
        // sitio de la pose dobla el codo igual que la pose y la mezcla no barre
        // la mano por dentro del torso), el del choque en medio.
        const sp = ch.userData.spine, eW = A.el.getWorldPosition(vS), sW = A.sh.getWorldPosition(vRay);
        const poleP = sp.worldToLocal(eW.clone()).sub(sp.worldToLocal(sW.clone().lerp(ph, 0.5))).normalize();
        const pole = poleP.lerp(v3(0.9 * s, -1, -0.3).normalize(), up * (1 - dn2));
        const tgt = ph.clone().lerp(wind, up).lerp(contact, hit).addScaledVector(NF, 0.05 * sx * rb).add(v3(0, 0.025 * rb, 0)).lerp(low, dn1).lerp(ph, dn2);
        armIK(ch, s, tgt, pole.toArray());
        A.sh.quaternion.copy(qSh0.slerp(A.sh.quaternion, ow));
        A.el.quaternion.copy(qElb0.slerp(A.el.quaternion, ow));
        ch.updateMatrixWorld(true);
        // Palma hacia la otra mano: x de la mano = -NF (la palma mira a -s·x),
        // dedos hacia arriba (y de la mano hacia abajo).
        A.el.updateWorldMatrix(true, false); A.el.getWorldQuaternion(qEl);
        vX.copy(NF).negate(); vY.set(0, -1, 0); vZ.crossVectors(vX, vY);
        qW.setFromRotationMatrix(mB.makeBasis(vX, vY, vZ));
        qA.copy(qEl).invert().multiply(qW);
        A.hand.quaternion.identity().slerp(qA, oh);
        // Mano abierta y plana para chocar (dedos rectos, detrás del plano de la palma).
        ch.userData.dedos[s](lerp(0.35, -0.07, oh));
        // Pulgar junto al índice, hacia arriba, 1.2 cm detrás del centro de la
        // palma: su cara de la palma queda 5 cm detrás del plano de contacto (en
        // kit sobresalía 2 cm por delante).
        const th = A.hand.children[1];
        th.position.lerpVectors(th.userData.p0, v3(0.012 * s, -0.045, 0.098), oh);
        qB.setFromEuler(th.userData.r0); qEl.setFromUnitVectors(v3(0, 1, 0), v3(0.05 * s, -0.85, 0.5).normalize());
        th.quaternion.copy(qB).slerp(qEl, oh);
        ch.updateMatrixWorld(true);
      }
    }
    // ---- Señalar las insignias (después de la entrega y del choque: manda la IK)
    // ME usa la misma mano para las dos (del escudo pasa a la llave): la otra
    // mano no entra en el hueco entre los dos. YOU señala con la mano delante
    // de su cadera, sin abrirla hacia ME.
    const swJ = seg(t, badgeT[1] - 0.2, badgeT[1] + 0.3, E.inOutSine);
    apunta(jr, -1, [lerp(BADGE_PX[0][0], BADGE_PX[1][0], swJ), lerp(BADGE_PX[0][1], BADGE_PX[1][1], swJ)], pJ);
    apunta(cl, -1, BADGE_PX[2], pC1, HAND_IN);
    // ---- Anillo de suscripción con los 12 meses
    const rk = seg(t, T.ring, T.ring + 0.5, E.outBack) * (1 - seg(t, T.leave + 0.5, T.leave + 1.1, E.inOutSine)); // se va en 0.6 s (ronda 7)
    ringG.visible = rk > 0.001;
    {
      // Centro en (540, RING_Y) px a BADGE_D de la cámara; radio en pantalla ≈ RING_R px
      // (de ≈ 1235 a 1490 de alto con las bolitas: fuera del subtítulo y de los 420 px de abajo).
      const hy = BADGE_D * Math.tan((camera.fov / 2) * Math.PI / 180), hx = hy * camera.aspect, rise = 0;
      ringG.position.set(0, (1 - (RING_Y + rise) / 960) * hy, -BADGE_D);
      ringG.scale.setScalar(Math.max(0.001, rk) * (RING_R / 960) * hy / RR);
      cal.scale.setScalar(0.9 + 0.06 * Math.sin(clamp((t - T.ring - 1.9) / 0.35) * Math.PI));
    }
    const mk = clamp((t - T.ring - 0.2) / 1.7) * 12;
    months.forEach((d, i) => { d.material.color.set(i < mk ? "#f0e6ff" : "#4a2f8a"); d.scale.setScalar(i < mk ? 1.15 : 0.85); });
    const aa = Math.PI / 2 - (mk / 12) * Math.PI * 2;
    arrowHead.position.set(Math.cos(aa) * RR, Math.sin(aa) * RR, 0); arrowHead.rotation.z = aa + Math.PI;
    // ---- Destellos del choque de manos
    const cp = clap.geometry.attributes.position;
    // (auditor, 10.ª pasada: el destello iba 15 cm delante de las manos y tapaba
    // a medias el contacto.) Nace DETRÁS de las manos (25 cm atrás, las palmas lo
    // tapan con el depth test) y sale en un abanico hacia arriba, en el plano de
    // la pantalla, que empieza a 14 cm del contacto: la línea donde se tocan
    // queda limpia y las manos, que bajan, no pasan por las chispas.
    clap.userData.seeds.forEach((s, i) => { const k = clamp((t - T.five - s[3] * 0.1) / 0.6); const a = Math.PI * (0.08 + 0.84 * s[0]), rr = 0.14 + k * (0.35 + s[2] * 0.3); cp.setXYZ(i, P5.x + Math.cos(a) * rr, P5.y + 0.03 + Math.sin(a) * rr * 0.85, P5.z - 0.25 - s[1] * 0.1); });
    cp.needsUpdate = true; clap.material.opacity = t > T.five ? 0.85 * (1 - E.inOutSine(clamp((t - T.five - 0.2) / 0.55))) : 0;
    // ---- ME/YOU se van antes de que suban las insignias
    const tagK = 1 - seg(t, 74.9, 75.5, E.inOut);
    // (más bajas que en las otras escenas: con la cámara que mira más abajo
    // quedarían en los 220 px de arriba)
    for (const ch of [jr, cl]) { const tg2 = ch.userData.tag; tg2.visible = tagK > 0.01; tg2.material.opacity = tagK; tg2.position.y = 2.5; }
    // ---- Insignias en arco sobre los dos, sin tocarse
    badges.forEach((b, i) => {
      // Se van fundiéndose en 0.45 s, en orden, y suben un poco (auditor, 5.ª
      // pasada: se apagaban de golpe en 0.2 s).
      // (auditor, 6.ª pasada: se apagaban mientras la voz decía «are on us»,
      // que termina en 79.49 internos): siguen hasta 79.62 y se funden en 0.5 s.
      const k = seg(t, badgeT[i], badgeT[i] + 0.5, E.outBack), fo = seg(t, 79.62 + i * 0.06, 80.12 + i * 0.06, E.inOutSine);
      b.material.opacity = 1 - fo;
      b.visible = k > 0.001 && fo < 0.999;
      // Punto de la pantalla (px de 1080x1920) a BADGE_D de la cámara: suben
      // un poco al entrar y flotan apenas.
      const [px, py] = BADGE_PX[i], rise = (1 - Math.min(1, k)) * 60 - Math.sin(t * 2 + i) * 6 - fo * 26;
      const hy = BADGE_D * Math.tan((camera.fov / 2) * Math.PI / 180), hx = hy * camera.aspect;
      b.position.set((px / 540 - 1) * hx, (1 - (py + rise) / 960) * hy, -BADGE_D);
      // Radio en pantalla ≈ 100 px.
      b.scale.setScalar(Math.max(0.001, k) * (1 - 0.12 * fo) * (100 / 960) * hy / 0.34);
    });
    // ---- Flores que crecen al pasar
    grow.forEach((g, i) => { const k = seg(t, T.away + 0.6 + i * 0.13, T.away + 1.1 + i * 0.13, E.outBack); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.001; g.position.z = zTurn - 0.6 - i * 0.2; });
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
  // (ronda 13: solo para medir choques en pantalla; no hace nada en el video)
  if (globalThis.__dbgD) globalThis.__dbgD.caminata = { THREE, scene, camera, jr, cl, doc, usb, badges };
  return { scene, camera, update, bloom: 0.3, envI: 0.6 };
}
