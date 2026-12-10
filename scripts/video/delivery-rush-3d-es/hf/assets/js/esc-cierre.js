// Escena 12 · «llamado» (71.6 a 86.74; desde 78.3 la tarjeta HTML de cierre
// la tapa: lo que se ve va de 71.4 a 78.9).
// Voz: «Regístrate como cliente, o aplica como conductor, en delivery rush
// florida punto com.»
// Plaza frente al local de Delivery Rush en Miami (fachada carbón con franja
// naranja, el logo en el letrero, palmeras y edificios art déco a los lados).
// Ronda 2 (auditor v2: el conductor entraba de espaldas y los dos medían unos
// 250 px): tres planos cercanos, con los personajes de unos 480 px.
// 1. La clienta baja por su camino de tres cuartos hacia la cámara, con su
//    caja en un brazo. En «Regístrate» (72.06) se enciende su botón a su lado
//    y en «cliente» (72.94) lo toca con el índice: el botón se hunde y destella.
// 2. Paneo al conductor, que baja por su camino de tres cuartos (la cara se
//    ve). En «aplica» (73.98) se enciende su botón y en «conductor» (74.70) lo
//    toca igual.
// 3. 75.25: la cámara se centra en los dos, los botones vuelan sobre sus
//    cabezas y en «delivery rush florida» (75.9) se desenrolla la pancarta
//    «deliveryrushflorida.com» bajo el letrero. Empuje lento hasta 78.3, cuando
//    el velo de la tarjeta de cierre entra encima.
// La moto del conductor está estacionada de perfil todo el tramo.
// Ronda 3 (auditor v3): cada uno señala de lado con el brazo estirado y el
// índice horizontal; el botón se coloca a partir de la punta (cara girada
// hacia su dueño, punta 5 mm delante de la cara, el texto sin polygonOffset).
// «Regístrate como cliente» ya no vuela desde afuera: crece en su lugar a
// 75.9. Sin macetas en la fachada. En el plano final respiran, miran su botón
// y después a la cámara y cambian el peso de pie.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, walk, roundedRectShape, cloud } from "./kit.js";
import { DRC, clienta, conductor, caja, palmera, edificioDeco, moto, calle, alcanzar, pulgar, cerrarSobrePlano } from "./drf-kit.js";

const PI = Math.PI;
// Palabras de la voz (tiempos.json, segundos del video).
const W_REG = 72.055, W_CLI = 72.935, W_APL = 73.975, W_CON = 74.695;
const FZ = -2.4; // frente de la fachada
const PIEDRA = 0.05; // cara de arriba de las piedras del camino
// Marcas de los dos personajes y el ángulo de sus caminos (0 = hacia la cámara).
const M_L = new THREE.Vector3(-1.3, 0, 1.3), M_R = new THREE.Vector3(1.3, 0, 1.3), ANG = 0.4;
// Llegadas: la clienta camina de 70.4 a 72.15; el conductor de 71.3 a 74.05.
const T_CL0 = 70.4, T_CL1 = 72.15, T_CO0 = 71.3, T_CO1 = 74.05;
// Giro de cada uno hacia su botón al tocarlo (radianes).
const GIRO_C = -0.3, GIRO_D = 0.3;
// Botones: ancho, alto, colita, inclinación; lugar final (punta de la colita).
const BW = 1.9, BH = 0.78, BCOLA = 0.14, BROT = -0.3, SLOT_Y = 2.56;
const T_VUELO = 75.3; // el del conductor vuela a su lugar sobre la cabeza
const T_FUERA_C = 74.3, T_CRECE_C = 75.9; // el de la clienta: sale del cuadro con el paneo; crece en su lugar
// Pancarta: ancho, alto, borde de arriba.
const BAN_W = 4.6, BAN_H = 0.52, BAN_Y = 3.42;
// Cámara: [posición, mira] de cada plano.
const CAM_INI = [[-2.2, 6.2, 15.0], [-2.2, -0.15, 0]];
const CAM_C = [[-2.42, 5.63, 12.9], [-2.42, -0.15, 0]], CAM_C2 = [[-2.38, 5.58, 12.6], [-2.38, -0.15, 0]];
const CAM_D = [[2.55, 5.63, 12.9], [2.55, -0.15, 0]], CAM_D2 = [[2.5, 5.58, 12.6], [2.5, -0.15, 0]];
// (el plano final va 0.16 a la derecha: la zona segura es x 60 a 960)
const CAM_F = [[0.16, 6.5, 14.25], [0.16, -0.05, 0]], CAM_F2 = [[0.16, 6.4, 14.0], [0.16, -0.07, 0]];

// Material con textura (mate; con brillo propio si o.ei).
function matTex(tex, o = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: o.r ?? 0.7, metalness: 0, transparent: !!o.transparent, envMapIntensity: 0.8,
    ...(o.ei ? { emissive: new THREE.Color(o.emissive ?? "#ffffff"), emissiveMap: tex, emissiveIntensity: o.ei } : {}),
    ...(o.transparent ? { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}),
  });
}
// Caja en un solo brazo (s), apoyada contra la panza: la mano por el costado
// de afuera de la caja con los dedos apoyados, el otro brazo libre. La caja
// queda como hijo de body. Devuelve la pose del brazo.
function cargarUno(m, cj, s) {
  const { w, h, d } = cj.userData.medidas;
  const body = m.userData.body, p = {};
  const cx = s * 0.12, cy = 0.95, cz = 0.30 + d / 2;
  body.add(cj); cj.position.set(cx, cy - h / 2, cz); cj.rotation.set(0, 0, 0);
  m.pose(p); m.updateMatrixWorld(true);
  const caja3 = new THREE.Box3().setFromObject(cj.children[0]).expandByScalar(0.125);
  const obj = body.localToWorld(new THREE.Vector3(cx + s * (w / 2 + 0.089), cy - 0.05, cz + 0.03));
  const nrm = new THREE.Vector3(-s, 0, 0).transformDirection(body.matrixWorld);
  const dd = new THREE.Vector3(0, -1, 0.35).normalize().transformDirection(body.matrixWorld);
  alcanzar(m, s, obj, nrm, p, { wN: 1.2, dedosDir: dd, wD: 0.3, fuera: [caja3], inicios: [[-0.9, 0, 0.1, -0.9], [-0.7, -s * 0.3, 0.05, -1.1], [-1.1, s * 0.2, 0.2, -0.6], [-0.5, -s * 0.6, 0.3, -1.4]] });
  m.pose(p);
  m.userData.dedos[s](0.2); pulgar(m, s, "plano"); cerrarSobrePlano(m, s, cj.children[0], s);
  return p;
}
function sombras(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); return g; }

// ---------- botón 3D naranja con dos líneas de texto ----------
// Píldora extruida naranja sobre una base más oscura (tecla), con una colita
// abajo que apunta al personaje. Origen: punta de la colita (abajo, al centro).
function boton(lineas, o = {}) {
  const w = o.w ?? 3.2, h = o.h ?? 1.32, prof = 0.16, cola = o.cola ?? 0.26, cx = o.colaX ?? 0;
  const g = new THREE.Group();
  const cuerpo = at(new THREE.Group(), 0, cola + h / 2, 0); g.add(cuerpo);
  // Auditor v1: blanco sobre salmón se leía poco. Cuerpo en el naranja
  // oscuro de la marca (#C94A16, bajo la luz cálida se ve como #E4571F) y la
  // base y la colita más oscuras todavía.
  const naranja = new THREE.MeshStandardMaterial({ color: o.color ?? "#c94a16", roughness: 0.62, envMapIntensity: 0.55, emissive: new THREE.Color("#e4571f"), emissiveIntensity: 0 });
  const oscuro = mat("#8f3210", { r: 0.62 });
  const sh = roundedRectShape(w, h, h * 0.42);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0, -prof / 2);
  cuerpo.add(mesh(geo, naranja));
  // Base de la tecla: más oscura, detrás y un poco abajo (se lee el grosor).
  const geoB = new THREE.ExtrudeGeometry(roundedRectShape(w + 0.06, h + 0.06, (h + 0.06) * 0.42), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 24 });
  geoB.translate(0, -0.07, -prof / 2 - 0.16);
  cuerpo.add(mesh(geoB, oscuro));
  // Colita (triángulo redondeado) que apunta al personaje.
  const t = new THREE.Shape();
  t.moveTo(cx - 0.26, 0.02); t.lineTo(cx + 0.26, 0.02); t.quadraticCurveTo(cx + 0.08, -cola * 0.55, cx, -cola); t.quadraticCurveTo(cx - 0.08, -cola * 0.55, cx - 0.26, 0.02);
  const geoT = new THREE.ExtrudeGeometry(t, { depth: prof, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 10 });
  geoT.translate(0, -h / 2 + 0.06, -prof / 2);
  cuerpo.add(mesh(geoT, oscuro));
  // Texto blanco en Poppins, lo más grande que quepa.
  const TW = 1024, TH = Math.round((1024 * h) / w);
  let letra = null; // medida de la letra (para comprobar los 40 px)
  const tex = canvasTex(TW, TH, (c) => {
    c.fillStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 6; c.strokeStyle = "rgba(255,255,255,0.55)";
    roundRect(c, 12, 12, TW - 24, TH - 24, (TH - 24) * 0.4); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    let size = o.size ?? 150; c.font = `700 ${size}px Poppins`;
    // (ronda 2: márgenes más finos, la letra sale más grande en el mismo botón)
    while ((Math.max(...lineas.map((l) => c.measureText(l).width)) > TW - 76 || lineas.length * size * 1.02 > TH - 44) && size > 40) { size -= 2; c.font = `700 ${size}px Poppins`; }
    // Letra blanca gruesa: un trazo blanco la engorda y un borde oscuro fino
    // la separa del naranja (se lee en el teléfono).
    const yy = (i) => TH / 2 + 8 + (i - (lineas.length - 1) / 2) * size * 1.02;
    c.strokeStyle = "rgba(92,28,6,0.7)"; c.lineWidth = size * 0.16; lineas.forEach((l, i) => c.strokeText(l, TW / 2, yy(i) + 3));
    c.strokeStyle = "#ffffff"; c.lineWidth = size * 0.055; lineas.forEach((l, i) => c.strokeText(l, TW / 2, yy(i)));
    c.fillStyle = "#ffffff"; lineas.forEach((l, i) => c.fillText(l, TW / 2, yy(i)));
    c.textBaseline = "alphabetic"; letra = { size, alto: c.measureText("l").actualBoundingBoxAscent, TH, y0: yy(0) };
  });
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matTex(tex, { transparent: true, r: 0.6, ei: 0.3 }));
  cara.position.z = prof / 2 + 0.052; cara.castShadow = false; cuerpo.add(cara);
  // Ronda 3: sin polygonOffset (adelantaba el texto unos mm y tapaba la punta
  // del dedo que toca); 2 mm sobre la cara bastan para que no parpadee.
  cara.material.polygonOffset = false;
  sombras(g); cara.castShadow = false;
  // presionar(k): el cuerpo se hunde 4 cm hacia atrás (k 0..1) con el dedo.
  const y0 = cola + h / 2;
  g.userData = { cuerpo, naranja, cara, w, h, letra, alto: cola + h, presionar: (k) => cuerpo.position.set(0, y0, -0.04 * k) };
  return g;
}

// ---------- pancarta enrollada que se desenrolla hacia abajo ----------
function pancarta(texto, w, h) {
  const g = new THREE.Group();
  let letraB = null;
  const tex = canvasTex(2048, Math.round((2048 * h) / w), (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, DRC.naranja); gr.addColorStop(1, DRC.naranja2);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 10; roundRect(c, 26, 22, W - 52, H - 44, 36); c.stroke();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 260; c.font = `700 ${size}px Poppins`;
    while ((c.measureText(texto).width > W - 170 || size > H * 0.7) && size > 40) { size -= 4; c.font = `700 ${size}px Poppins`; }
    c.shadowColor = "rgba(110,36,6,0.5)"; c.shadowOffsetY = 8; c.shadowBlur = 6;
    c.fillText(texto, W / 2, H / 2 + 10);
    c.textBaseline = "alphabetic"; letraB = { size, alto: c.measureText("d").actualBoundingBoxAscent, H };
  });
  const m = matTex(tex, { r: 0.65, ei: 0.18 });
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, -h / 2, 0);
  const tela = new THREE.Mesh(geo, m); tela.receiveShadow = true; tela.castShadow = true; g.add(tela);
  // Barra de arriba (fija) con sus soportes, y el rollo de abajo (baja al desenrollar).
  const carbon = mat("#121214", { r: 0.55 }), naranja = mat(DRC.naranja2, { r: 0.55 });
  const barra = mesh(G.cyl(0.06, 0.06, w + 0.3, 20), carbon); barra.rotation.z = PI / 2; barra.position.set(0, 0.04, 0.04); g.add(barra);
  for (const s of [-1, 1]) { const tp = mesh(G.sph(0.09, 16), naranja); tp.position.set(s * (w / 2 + 0.17), 0.04, 0.04); g.add(tp); g.add(at(mesh(G.box(0.08, 0.1, 0.16, 0.02), carbon), s * (w / 2 + 0.02), 0.06, -0.04)); }
  const rollo = new THREE.Group(); g.add(rollo);
  const rl = mesh(G.cyl(0.085, 0.085, w + 0.04, 24), mat(DRC.naranja, { r: 0.55 })); rl.rotation.z = PI / 2; rollo.add(rl);
  for (const s of [-1, 1]) { const tp = mesh(G.cyl(0.1, 0.1, 0.05, 20), carbon); tp.rotation.z = PI / 2; tp.position.x = s * (w / 2 + 0.04); rollo.add(tp); }
  sombras(g);
  g.userData = {
    tela, rollo, letra: letraB,
    abrir: (k) => {
      const kk = Math.max(0.001, k);
      tela.scale.y = kk; tela.visible = k > 0.003;
      tex.repeat.set(1, kk); tex.offset.set(0, 1 - kk);
      rollo.position.set(0, -h * k - 0.02, 0.09);
      rollo.rotation.x = -k * h / 0.085;
      const r = 1 + (1 - k) * 0.35; rollo.scale.set(1, r, r); // el rollo adelgaza
    },
  };
  g.userData.abrir(0);
  return g;
}

// ---------- el local de Delivery Rush ----------
function local(ctx) {
  const g = new THREE.Group();
  // Ronda 2: fachada más alta y letrero más arriba. En los planos cercanos el
  // letrero queda entero fuera del cuadro (antes asomaba medio «RUSH» arriba).
  const W = 7.0, H = 7.3, D = 2.0;
  const carbon = mat(DRC.carbon, { r: 0.85 }), carbon2 = mat("#24252b", { r: 0.8 }), naranja = mat(DRC.naranja, { r: 0.55 }), naranja2 = mat(DRC.naranja2, { r: 0.6 });
  const crema = mat("#f4eadb", { r: 0.8 });
  g.add(at(mesh(G.box(W, H, D, 0.1), carbon), 0, H / 2, FZ - D / 2));
  // Zócalo, cornisa y remate art déco escalonado en el centro.
  g.add(at(mesh(G.box(W + 0.08, 0.26, D + 0.08, 0.06), carbon2), 0, 0.13, FZ - D / 2));
  g.add(at(mesh(G.box(W + 0.16, 0.2, D + 0.16, 0.06), carbon2), 0, H + 0.02, FZ - D / 2));
  g.add(at(mesh(G.box(W + 0.18, 0.07, 0.06, 0.02), naranja), 0, H - 0.14, FZ + 0.04));
  g.add(at(mesh(G.box(2.6, 0.5, 1.2, 0.08), carbon), 0, H + 0.33, FZ - 0.7));
  g.add(at(mesh(G.box(1.5, 0.42, 1.0, 0.08), carbon2), 0, H + 0.76, FZ - 0.72));
  g.add(at(mesh(G.box(2.62, 0.07, 0.06, 0.02), naranja), 0, H + 0.42, FZ - 0.08));
  // Pilastras con aletas naranjas a los lados (líneas de velocidad).
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.5, H - 0.3, 0.22, 0.06), carbon2), s * (W / 2 - 0.25), H / 2, FZ + 0.08));
    for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(0.06, 1.6 - i * 0.3, 0.05, 0.02), naranja), s * (W / 2 - 0.37 + i * 0.12), H - 1.25 + i * 0.15, FZ + 0.2));
  }
  // Franja naranja a lo ancho, sobre la planta baja.
  g.add(at(mesh(G.box(W - 0.9, 0.16, 0.08, 0.03), naranja), 0, 2.72, FZ + 0.04));
  g.add(at(mesh(G.box(W - 0.9, 0.05, 0.08, 0.02), naranja2), 0, 2.56, FZ + 0.04));
  // Letrero grande con el logo (caja de luz) y su marco.
  const LW = 3.6, LH = LW * (360 / 760), LY = 6.15;
  // Línea naranja fina entre la pancarta y el letrero (que la fachada no quede lisa).
  g.add(at(mesh(G.box(W - 0.9, 0.06, 0.08, 0.02), naranja2), 0, 4.3, FZ + 0.04));
  g.add(at(mesh(G.box(LW + 0.34, LH + 0.34, 0.22, 0.1), mat("#0e0e10", { r: 0.6 })), 0, LY, FZ + 0.12));
  for (const [x, y, w, h] of [[0, LH / 2 + 0.11, LW + 0.16, 0.045], [0, -LH / 2 - 0.11, LW + 0.16, 0.045], [LW / 2 + 0.11, 0, 0.045, LH + 0.26], [-LW / 2 - 0.11, 0, 0.045, LH + 0.26]]) {
    g.add(at(mesh(G.box(w, h, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: DRC.naranja, emissive: DRC.naranja, emissiveIntensity: 0.55, roughness: 0.5 }), false), x, LY + y, FZ + 0.245));
  }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshStandardMaterial({ map: ctx.logo, emissive: new THREE.Color("#ffffff"), emissiveMap: ctx.logo, emissiveIntensity: 0.62, roughness: 0.6 }));
  logo.position.set(0, LY, FZ + 0.235); g.add(logo);
  // Planta baja: puerta de vidrio con marco naranja, toldo y dos vitrinas con cajas.
  const vidrio = new THREE.MeshStandardMaterial({ color: "#2c3a44", emissive: "#ffb35c", emissiveIntensity: 0.12, roughness: 0.25 });
  const luzDentro = new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: "#ffbe6a", emissiveIntensity: 0.45, roughness: 0.6 });
  g.add(at(mesh(G.box(1.42, 2.36, 0.12, 0.05), naranja), 0, 1.18 + 0.12, FZ + 0.03));
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(0.58, 2.12, 0.06, 0.03), vidrio), s * 0.31, 1.18 + 0.06, FZ + 0.1));
    g.add(at(mesh(G.box(0.05, 0.36, 0.06, 0.02), mat("#d9dde3", { r: 0.35, m: 0.6 })), s * 0.08, 1.2, FZ + 0.16));
  }
  g.add(at(mesh(G.box(0.05, 2.2, 0.1, 0.02), naranja), 0, 1.24, FZ + 0.12));
  const toldo = at(mesh(G.box(1.9, 0.1, 0.7, 0.04), naranja), 0, 2.62 - 0.22, FZ + 0.34); toldo.rotation.x = 0.28; g.add(toldo);
  g.add(at(mesh(G.box(1.92, 0.12, 0.05, 0.02), naranja2), 0, 2.27, FZ + 0.68));
  for (const s of [-1, 1]) {
    const x = s * 2.15;
    g.add(at(mesh(G.box(2.0, 1.75, 0.1, 0.05), crema), x, 1.32, FZ + 0.03));
    g.add(at(mesh(G.box(1.8, 1.55, 0.06, 0.04), luzDentro), x, 1.32, FZ + 0.02));
    // Repisa con cajas de reparto detrás del vidrio.
    g.add(at(mesh(G.box(1.7, 0.06, 0.3, 0.02), mat("#8a6a4a", { r: 0.8 })), x, 0.82, FZ + 0.2));
    for (const [dx, sc, ry] of [[-0.5, 0.75, 0.2], [0.05, 0.95, -0.1], [0.55, 0.65, 0.35]]) { const cj = caja({ ancho: 0.56 * sc, alto: 0.38 * sc, fondo: 0.3 * sc }); cj.position.set(x + dx, 0.85, FZ + 0.22); cj.rotation.y = ry * 0.4; g.add(cj); }
    const cj2 = caja({ ancho: 0.4, alto: 0.3, fondo: 0.26 }); cj2.position.set(x - 0.48, 0.85 + 0.285, FZ + 0.2); g.add(cj2);
    g.add(at(mesh(G.box(1.86, 0.08, 0.14, 0.03), crema), x, 0.4, FZ + 0.12));
    // Aplique de luz junto a la puerta.
    g.add(at(mesh(G.box(0.16, 0.28, 0.12, 0.05), mat("#121214", { r: 0.5 })), s * 0.98, 1.95, FZ + 0.08));
    g.add(at(mesh(G.box(0.1, 0.2, 0.06, 0.04), new THREE.MeshStandardMaterial({ color: "#fff0d4", emissive: "#ffd08a", emissiveIntensity: 0.9, roughness: 0.5 }), false), s * 0.98, 1.95, FZ + 0.15));
  }
  // Escalón de la entrada.
  g.add(at(mesh(G.box(1.9, 0.1, 0.5, 0.04), mat("#d8cbb6", { r: 0.85 })), 0, 0.05, FZ + 0.25));
  g.userData = { logo, LY, LW, LH };
  return sombras(g);
}

function arbusto(seed, s = 1) {
  const g = new THREE.Group(), r = prng(seed);
  const hoja = [mat("#5e9e48", { r: 0.85 }), mat("#72b55a", { r: 0.85 })];
  for (let i = 0; i < 5; i++) g.add(at(mesh(G.sph((0.22 + r() * 0.12) * s, 16), hoja[i % 2]), (r() - 0.5) * 0.6 * s, (0.16 + r() * 0.12) * s, (r() - 0.5) * 0.4 * s));
  // Flores coral y crema.
  for (let i = 0; i < 6; i++) g.add(at(mesh(G.sph(0.045 * s, 10), mat(i % 2 ? "#ff7f6e" : "#fff1d6", { r: 0.7 })), (r() - 0.5) * 0.6 * s, (0.33 + r() * 0.1) * s, (r() - 0.2) * 0.3 * s));
  return sombras(g);
}
function banca() {
  const g = new THREE.Group(), madera = mat("#c98a55", { r: 0.75 }), hierro = mat("#2a2b30", { r: 0.5 });
  for (let i = 0; i < 3; i++) g.add(at(mesh(G.box(1.5, 0.05, 0.13, 0.02), madera), 0, 0.46, -0.16 + i * 0.16));
  for (let i = 0; i < 2; i++) { const b = at(mesh(G.box(1.5, 0.12, 0.05, 0.02), madera), 0, 0.68 + i * 0.17, -0.26); g.add(b); }
  for (const s of [-1, 1]) { g.add(at(mesh(G.box(0.06, 0.46, 0.42, 0.02), hierro), s * 0.66, 0.23, -0.02)); g.add(at(mesh(G.box(0.06, 0.5, 0.05, 0.02), hierro), s * 0.66, 0.7, -0.27)); }
  return sombras(g);
}
// Flamenco de jardín (rosado, de plástico, el de los jardines de Miami) en su
// redondel de pasto. Patas finas, cuerpo ovalado, cuello en S y pico negro.
// Mide 1.0 de alto; las patas pisan el pasto (y 0.06).
function flamenco(seed) {
  const g = new THREE.Group(), r = prng(seed);
  const rosa = mat("#ff8fb1", { r: 0.6 }), rosa2 = mat("#f06d97", { r: 0.6 }), pata = mat("#e8738f", { r: 0.6 }), negro = mat("#1b1b1f", { r: 0.5 });
  const BASE = 0.06;
  g.add(at(mesh(G.cyl(0.42, 0.44, BASE, 32), mat("#7db55c", { r: 0.95 })), 0, BASE / 2, 0));
  for (let i = 0; i < 5; i++) { const a = r() * PI * 2, d = 0.22 + r() * 0.15; g.add(at(mesh(G.sph(0.035, 10), mat(i % 2 ? "#fff1d6" : "#ffd25a", { r: 0.7 })), Math.cos(a) * d, BASE + 0.02, Math.sin(a) * d)); }
  // Patas (una un poco doblada) y pies planos sobre el pasto.
  for (const [x, inc] of [[-0.05, 0.04], [0.06, -0.05]]) {
    const L = mesh(G.cyl(0.014, 0.014, 0.46, 8), pata); L.position.set(x, BASE + 0.23, 0); L.rotation.z = inc; g.add(L);
    g.add(at(mesh(G.box(0.07, 0.012, 0.1, 0.005), pata), x - Math.sin(inc) * 0.23, BASE + 0.007, 0.02));
  }
  const cuerpo = mesh(G.sph(1, 24), rosa); cuerpo.scale.set(0.17, 0.14, 0.26); cuerpo.position.set(0, BASE + 0.58, -0.02); cuerpo.rotation.x = -0.15; g.add(cuerpo);
  const ala = mesh(G.sph(1, 20), rosa2); ala.scale.set(0.06, 0.1, 0.2); for (const s of [-1, 1]) g.add(at(ala.clone(), s * 0.15, BASE + 0.6, -0.04));
  const cola = mesh(new THREE.ConeGeometry(0.07, 0.16, 12), rosa2); cola.rotation.x = -PI / 2 - 0.4; cola.position.set(0, BASE + 0.62, -0.3); g.add(cola);
  // Cuello en S hasta la cabeza.
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, BASE + 0.62, 0.18), new THREE.Vector3(0, BASE + 0.74, 0.26), new THREE.Vector3(0, BASE + 0.82, 0.12), new THREE.Vector3(0, BASE + 0.9, 0.1)]);
  g.add(mesh(new THREE.TubeGeometry(curva, 24, 0.035, 10, false), rosa));
  const cab = at(mesh(G.sph(0.065, 18), rosa), 0, BASE + 0.92, 0.12); g.add(cab);
  for (const s of [-1, 1]) g.add(at(mesh(G.sph(0.012, 8), negro), s * 0.05, BASE + 0.935, 0.15));
  const pico = mesh(new THREE.ConeGeometry(0.03, 0.12, 12), mat("#fff3e6", { r: 0.6 })); pico.rotation.x = PI / 2 + 0.7; pico.position.set(0, BASE + 0.88, 0.2); g.add(pico);
  const punta = mesh(new THREE.ConeGeometry(0.018, 0.05, 10), negro); punta.rotation.x = PI / 2 + 0.7; punta.position.set(0, BASE + 0.85, 0.235); g.add(punta);
  return sombras(g);
}
// Jardinera baja a lo ancho (borde crema, tierra con pasto y flores).
function jardinera(z) {
  const g = new THREE.Group(), r = prng(77);
  g.add(at(mesh(G.box(14, 0.24, 0.42, 0.05), mat("#f1e6d2", { r: 0.85 })), 0, 0.12, z));
  g.add(at(mesh(G.box(13.8, 0.06, 0.3, 0.03), mat("#7db55c", { r: 0.95 })), 0, 0.25, z));
  for (let i = 0; i < 40; i++) { const x = -6.7 + i * 0.34 + (r() - 0.5) * 0.1; g.add(at(mesh(G.sph(0.11 + r() * 0.05, 12), mat(i % 3 ? "#6fb256" : "#5e9e48", { r: 0.85 })), x, 0.32, z + (r() - 0.5) * 0.12)); if (i % 2) g.add(at(mesh(G.sph(0.04, 8), mat(i % 4 === 1 ? "#ff7f6e" : "#fff1d6", { r: 0.7 })), x + 0.05, 0.42, z + 0.05)); }
  return sombras(g);
}
function farol() {
  const g = new THREE.Group(), hierro = mat("#1d1e22", { r: 0.5 });
  g.add(at(mesh(G.cyl(0.16, 0.2, 0.2, 20), hierro), 0, 0.1, 0));
  g.add(at(mesh(G.cyl(0.05, 0.06, 2.9, 14), hierro), 0, 1.6, 0));
  g.add(at(mesh(G.cyl(0.2, 0.14, 0.38, 6), new THREE.MeshStandardMaterial({ color: "#fff2d6", emissive: "#ffcf86", emissiveIntensity: 0.8, roughness: 0.5 }), false), 0, 3.2, 0));
  g.add(at(mesh(new THREE.ConeGeometry(0.28, 0.2, 6), hierro), 0, 3.48, 0));
  g.add(at(mesh(G.sph(0.05, 10), mat(DRC.naranja, { r: 0.5 })), 0, 3.6, 0));
  return sombras(g);
}

// Camino de piedras a lo largo de una curva (bezier cuadrática en xz).
function bez(a, c, b, u) { const v = 1 - u; return new THREE.Vector3(v * v * a.x + 2 * v * u * c.x + u * u * b.x, 0, v * v * a.z + 2 * v * u * c.z + u * u * b.z); }
function camino(scene, a, c, b, n, seed, ancho = 1.0) {
  const r = prng(seed);
  const tonos = [mat("#f6efe2", { r: 0.9 }), mat("#ece2cf", { r: 0.9 }), mat("#f1e6d2", { r: 0.9 })];
  const borde = mat(DRC.naranja, { r: 0.6 });
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = bez(a, c, b, u), q = bez(a, c, b, Math.min(1, u + 0.01));
    const ang = Math.atan2(q.x - p.x, q.z - p.z);
    const L = a.distanceTo(b) / n;
    const s = mesh(G.box(ancho * (0.92 + r() * 0.06), 0.05, L * 0.86, 0.04), tonos[i % 3]);
    s.position.set(p.x + (r() - 0.5) * 0.03, 0.025, p.z); s.rotation.y = ang + (r() - 0.5) * 0.04; scene.add(s);
    for (const sd of [-1, 1]) {
      const e = mesh(new THREE.BoxGeometry(0.05, 0.035, L * 0.9), borde, false);
      e.position.set(p.x + Math.cos(ang) * sd * (ancho / 2 + 0.06), 0.018, p.z - Math.sin(ang) * sd * (ancho / 2 + 0.06)); e.rotation.y = ang; scene.add(e);
    }
  }
}

export async function llamado(ctx) {
  const { scene, camera, key: luz } = stage({
    top: "#86c9ec", bottom: "#ffe1bd", fog: "#ffe1bd", fogNear: 30, fogFar: 70, fov: 38,
    hemiTop: "#cfe6ff", hemiBottom: "#6a4a2e", hemi: 0.75, key: 2.7, keyColor: "#ffe0b8", keyPos: [6, 12, 9],
    rim: 1.0, rimColor: "#a9c8ff", rimPos: [-7, 6, -8], shadowSize: 9,
  });
  luz.shadow.camera.far = 50; luz.target.position.set(0, 0, -0.5);

  // ---------- suelo: plaza, pasto y los dos caminos que se juntan ----------
  // Losa de la plaza con triángulos chicos (ronda 2: con la cámara cerca, el
  // rasterizador por software recortaba mal las dos caras enormes de piso()
  // y en algunos cuadros el suelo tapaba las piernas o se veía negro).
  {
    const losa = new THREE.Group(); losa.position.set(0, 0, 4.2); scene.add(losa);
    const borde = new THREE.Mesh(new THREE.BoxGeometry(20.16, 0.35, 22.16, 48, 1, 52), mat("#3a3b40", { r: 0.8 })); borde.position.y = -0.05 - 0.175 + 0.02 - 0.001; borde.receiveShadow = true; losa.add(borde);
    const cara = new THREE.Mesh(new THREE.PlaneGeometry(20, 22, 80, 88), mat("#efe2cc", { r: 0.9 })); cara.rotation.x = -PI / 2; cara.receiveShadow = true; losa.add(cara);
  }
  const pasto = mat("#8cc46a", { r: 0.95 }), pasto2 = mat("#7db55c", { r: 0.95 });
  for (const [x, z, w, d, m] of [[-5.2, 3.15, 4.6, 2.7, pasto], [5.2, 3.15, 4.6, 2.7, pasto2]]) scene.add(at(mesh(G.box(w, 0.08, d, 0.2), m), x, -0.005, z));
  // Baldosas de la plaza (juntas finas).
  const junta = mat("#ddcdb3", { r: 0.9 });
  for (let x = -9; x <= 9; x += 1.2) scene.add(at(mesh(new THREE.BoxGeometry(0.025, 0.004, 15.6), junta, false), x, 0.002, 1.2));
  for (let z = -6.4; z <= 8.8; z += 1.2) scene.add(at(mesh(new THREE.BoxGeometry(19.6, 0.004, 0.025), junta, false), 0, 0.002, z));
  // Ronda 2 (auditor v2: el conductor entraba de espaldas): los dos caminos
  // nacen atrás, junto a la fachada, y bajan en diagonal hacia la cámara hasta
  // juntarse en el medallón de adelante. Cada uno camina por el suyo de tres
  // cuartos hacia la cámara (la cara se ve) y se para en su marca.
  const dL = new THREE.Vector3(Math.sin(ANG), 0, Math.cos(ANG)), dR = new THREE.Vector3(-Math.sin(ANG), 0, Math.cos(ANG));
  const J = new THREE.Vector3(0, 0, M_L.z + (-M_L.x / dL.x) * dL.z); // donde se cruzan
  const A_L = M_L.clone().addScaledVector(dL, -3.15), A_R = M_R.clone().addScaledVector(dR, -3.15);
  camino(scene, A_L, A_L.clone().lerp(J, 0.5), J, 15, 7);
  camino(scene, A_R, A_R.clone().lerp(J, 0.5), J, 15, 8);
  const med = at(new THREE.Group(), J.x, 0, J.z); scene.add(med);
  med.add(at(mesh(G.cyl(0.95, 0.95, 0.06, 48), mat("#f6efe2", { r: 0.85 })), 0, 0.03, 0));
  med.add(at(mesh(new THREE.TorusGeometry(0.82, 0.05, 8, 48), mat(DRC.naranja, { r: 0.6 })), 0, 0.065, 0)).children.at(-1).rotation.x = PI / 2;
  const drTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = DRC.naranja; c.beginPath(); c.arc(128, 128, 120, 0, PI * 2); c.fill(); c.fillStyle = "#fff"; c.font = "700 120px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", 128, 136); });
  const drm = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), matTex(drTex, { transparent: true })); drm.rotation.x = -PI / 2; drm.position.y = 0.064; drm.receiveShadow = true; med.add(drm);

  // ---------- el local y su barrio ----------
  const loc = local(ctx); scene.add(loc);
  // La pancarta cuelga más abajo y es más angosta que en la v2: en el plano
  // cercano del final cabe entre los botones y el borde de arriba.
  const banner = pancarta("deliveryrushflorida.com", BAN_W, BAN_H);
  banner.position.set(0, BAN_Y, FZ + 0.16); scene.add(banner);
  const ed1 = edificioDeco({ color: "rosa", ancho: 3.4, alto: 4.6, fondo: 2.0, pisos: 3 }); ed1.position.set(-5.35, 0, FZ - 0.9); scene.add(ed1);
  const ed2 = edificioDeco({ color: "menta", ancho: 3.4, alto: 5.0, fondo: 2.0, pisos: 3 }); ed2.position.set(5.35, 0, FZ - 0.9); scene.add(ed2);
  const ed3 = edificioDeco({ color: "celeste", ancho: 3.2, alto: 6.4, fondo: 2.0, pisos: 4 }); ed3.position.set(-8.4, 0, FZ - 2.6); scene.add(ed3);
  const ed4 = edificioDeco({ color: "crema", ancho: 3.2, alto: 6.0, fondo: 2.0, pisos: 4 }); ed4.position.set(8.4, 0, FZ - 2.6); scene.add(ed4);
  const palmas = [];
  for (const [x, z, h, sd, dir] of [[-4.0, -1.5, 4.6, 21, 2.6], [4.0, -1.6, 4.9, 22, 0.5], [-6.5, -1.4, 4.0, 23, 2.9], [6.5, -1.5, 4.2, 24, 0.2]]) {
    const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir, largoHoja: 1.6 }); p.position.set(x, 0, z); scene.add(p); palmas.push(p);
  }
  // Ronda 3 (auditor v3: el arbusto redondo de la maceta junto a la puerta
  // quedaba pegado a la cabeza de la clienta a los 73 s, como un globo verde
  // en el pelo). Corridas a las vitrinas asomaban como un bulto verde encima
  // de los botones: las macetas se quitaron de la fachada.
  for (const [x, z, sd, s] of [[-4.6, 2.6, 41, 1.2], [-3.4, 3.6, 42, 1.0], [4.7, 2.7, 43, 1.2], [3.6, 3.7, 44, 1.0], [-2.3, 4.75, 45, 0.9], [2.3, 4.75, 46, 0.9]]) { const b = arbusto(sd, s); b.position.set(x, 0, z); scene.add(b); }
  const bn = banca(); bn.position.set(-4.45, 0, 0.45); bn.rotation.y = 0.35; scene.add(bn);
  const fl = farol(); fl.position.set(-5.6, 0, -0.9); scene.add(fl);
  const fr = farol(); fr.position.set(6.1, 0, -0.9); scene.add(fr);
  // La moto del conductor, estacionada de perfil a la derecha (auditor v1: de
  // tres cuartos y sin sombra de contacto parecía volar de lado). Está quieta
  // todo el tramo, de perfil (las dos ruedas a la misma altura en pantalla),
  // apoyada en su pata lateral, un poco inclinada hacia ella, con las dos
  // ruedas sobre el piso y una sombra de contacto debajo de cada rueda. En la
  // ronda 2 se corrió atrás y a la derecha: el conductor baja por su camino.
  const mtG = new THREE.Group(); mtG.position.set(4.75, 0, -0.3); mtG.rotation.y = -PI / 2; scene.add(mtG);
  const mt = moto(); mt.rotation.z = -0.075; mtG.add(mt); // se recuesta hacia su izquierda (+x local)
  {
    // Bajar o subir la moto para que la rueda más baja quede a 1 mm del piso.
    const vv = new THREE.Vector3(); let minY = 1e9;
    mtG.updateMatrixWorld(true);
    for (const r of mt.userData.ruedas) r.traverse((m) => { if (!m.isMesh) return; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); minY = Math.min(minY, vv.y); } });
    mt.position.y = 0.001 - minY;
    mtG.updateMatrixWorld(true);
    // Pata lateral: de debajo del estribo izquierdo hasta el piso.
    const gris = mat(DRC.gris, { r: 0.5, m: 0.3 });
    const arriba = mt.localToWorld(new THREE.Vector3(0.15, 0.4, -0.1)), abajo = new THREE.Vector3(0.3, 0.016, -0.24).applyMatrix4(mtG.matrixWorld);
    mtG.worldToLocal(arriba); mtG.worldToLocal(abajo);
    const largoP = arriba.distanceTo(abajo);
    const pata = mesh(G.cyl(0.016, 0.02, largoP, 12), gris);
    pata.position.copy(arriba).add(abajo).multiplyScalar(0.5);
    pata.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arriba.clone().sub(abajo).normalize());
    mtG.add(pata);
    mtG.add(at(mesh(G.box(0.06, 0.02, 0.08, 0.008), gris), abajo.x, 0.01, abajo.z));
    // Sombras de contacto (manchas suaves en el piso): una por rueda y una
    // larga bajo el cuerpo. No escriben profundidad.
    const manchaTex = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
    const mancha = (x, z, w, d, op) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: "#2a1a10", map: manchaTex, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.rotation.x = -PI / 2; m.position.set(x, 0.007, z); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 1; mtG.add(m); return m;
    };
    const zR = mt.userData.ruedas.map((r) => mtG.worldToLocal(r.getWorldPosition(new THREE.Vector3())).z);
    for (const z of zR) mancha(0.03, z, 0.34, 0.62, 0.62);
    mancha(0.06, (zR[0] + zR[1]) / 2, 0.95, 2.5, 0.34);
    mancha(abajo.x, abajo.z, 0.14, 0.14, 0.45);
  }
  // Calle de adelante (ronda 2: sin la van ni el auto; sus techos negros
  // asomaban abajo del cuadro como un bloque raro).
  const cal = calle({ largo: 20, ancho: 3.0, acera: 1.0, aceras: "ambas" }); cal.position.set(0, 0.012, 9.3); scene.add(cal);
  scene.add(at(mesh(G.box(20, 0.08, 2.4, 0.2), pasto), 0, -0.005, 13.15));
  for (const [x, sd, s] of [[-7.2, 51, 1.3], [-4.6, 52, 1.1], [-2.1, 53, 1.25], [0.6, 54, 1.05], [3.1, 55, 1.3], [5.7, 56, 1.15], [8.0, 57, 1.2]]) { const b = arbusto(sd, s); b.position.set(x, 0, 12.9); scene.add(b); }
  // Adelante de la plaza: dos flamencos de jardín de Miami a los lados del
  // medallón, cada uno en su redondel de pasto, y una jardinera baja con
  // flores que separa la plaza de la acera.
  const flams = [];
  for (const sx of [-1, 1]) {
    const f = flamenco(60 + sx); f.position.set(sx * 1.2, 0, 5.35); f.rotation.y = -sx * 0.55; scene.add(f); flams.push(f);
  }
  scene.add(jardinera(6.15));
  for (const [x, y, z, s, sd] of [[-6, 10.5, -14, 1.6, 3], [5, 11.5, -16, 1.9, 5], [0.5, 13, -20, 1.4, 8]]) { const c = cloud(sd, s); c.position.set(x, y, z); scene.add(c); }

  // ---------- personajes ----------
  // La clienta lleva la caja con un brazo (el de adentro), apoyada contra la
  // panza: el otro brazo queda libre para tocar su botón.
  const cl = clienta(); scene.add(cl);
  const cj = caja();
  const pCaja = cargarUno(cl, cj, 1);
  const co = conductor({ casco: true, visorAbierto: 1 }); scene.add(co);

  // Recorrido recto por su camino con frenada suave al final.
  const ruta = (P0, dir, L, tA, tB) => (t) => {
    const k = clamp((t - tA) / (tB - tA));
    const kk = k < 0.7 ? (k / 0.7) * 0.76 : 0.76 + 0.24 * E.out((k - 0.7) / 0.3);
    const d = L * kk;
    return { p: P0.clone().addScaledVector(dir, d), d, quedan: L - d };
  };
  const LC = 2.9, LD = 2.9;
  const rutaCl = ruta(M_L.clone().addScaledVector(dL, -LC), dL, LC, T_CL0, T_CL1);
  const rutaCo = ruta(M_R.clone().addScaledVector(dR, -LD), dR, LD, T_CO0, T_CO1);

  // ---------- botones y pancarta ----------
  const btnC = boton(["Regístrate", "como cliente"], { w: BW, h: BH, cola: BCOLA, colaX: 0.12 });
  btnC.rotation.x = BROT; scene.add(btnC);
  const btnD = boton(["Aplica como", "conductor"], { w: BW, h: BH, cola: BCOLA, colaX: -0.12 });
  btnD.rotation.x = BROT; scene.add(btnD);
  // Dónde aparece cada botón (al lado de afuera de su dueño, a la altura del
  // hombro, para que lo toque) y su lugar final (sobre la cabeza).
  const BC_FIN = [-1.08, SLOT_Y, M_L.z - 0.22], BD_FIN = [1.08, SLOT_Y, M_R.z - 0.22];

  // Flexión de rodillas (radianes de la cadera) con su curva: baja y sube.
  const flexion = (t, t0, dur) => (t > t0 && t < t0 + dur ? Math.sin(((t - t0) / dur) * PI) ** 2 * 0.24 : 0);

  // Pies planos y apoyados: cada pie se gira al revés de su pierna (queda
  // paralelo al piso) y el muñeco se sube o baja para que el pie más bajo
  // quede a 5 mm sobre la piedra del camino.
  const _b = new THREE.Box3();
  function pisar(m) {
    m.position.y = PIEDRA;
    let min = 1e9;
    for (const s of [-1, 1]) {
      const L = m.userData.legs[s], pie = L.knee.children[1];
      pie.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x);
    }
    m.updateMatrixWorld(true);
    for (const s of [-1, 1]) { _b.setFromObject(m.userData.legs[s].knee.children[1]); min = Math.min(min, _b.min.y); }
    m.position.y += PIEDRA + 0.005 - min;
  }
  // ----- el toque: pose del brazo de afuera precalculada -----
  // Ronda 3 (auditor v3: el índice apuntaba hacia arriba, con el dorso a la
  // cámara, y la punta quedaba en el borde del botón; parecía meterse en él).
  // Ahora el brazo se estira de lado y el índice apunta de lado, casi
  // horizontal en pantalla, con el índice arriba (gesto de señalar, nada que
  // se parezca a un dedo medio). Primero se resuelve el brazo y después se
  // coloca el botón a partir de la punta: la cara mira un poco hacia su dueño
  // (YAW) y la punta queda a GAP de la cara, en un punto de adentro (XIN del
  // borde), nunca en el borde. El texto está 2 mm encima de la cara y ya no
  // se adelanta con polygonOffset: la punta queda delante del texto.
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  function indice(m, s, k) {
    m.userData.dedos[s](lerp(0.35, 1.05, k));
    const f = m.userData.arms[s].hand.children[5];
    f.rotation.z = -s * lerp(0.1 + 0.35 * 1.4, 0.06, k); f.children[1].rotation.z = -s * lerp(0.12 + 0.35 * 1.25, 0.05, k);
  }
  function puntaIndice(m, s) {
    const f = m.userData.arms[s].hand.children[5], nud = f.children[1], c2 = nud.children[0];
    m.updateMatrixWorld(true);
    // centro de la media esfera de la punta (la punta toca a un radio de ahí)
    return nud.localToWorld(_v.set(0, -c2.geometry.parameters.length, 0)).clone();
  }
  const n = (s) => (s < 0 ? "L" : "R");
  const brazo = (p, s) => ({ x: p["sh" + n(s) + "x"], y: p["sh" + n(s) + "y"] ?? 0, z: p["sh" + n(s) + "z"], e: p["el" + n(s)] });
  const UP = new THREE.Vector3(0, 1, 0);
  // Brazo s de m (ya en su marca y su giro) con la punta del índice en T y el
  // índice hacia dW; el índice arriba (lado del pulgar hacia arriba). plano
  // {P, n}: la cara del botón; el resto de la mano (los otros dedos cerrados,
  // el pulgar, la palma y la base del índice) queda por lo menos 5 mm delante
  // de ella (3 mm delante del texto), nunca dentro.
  const REF = (s) => [-1.0, -s * 0.4, 1.15, -0.6];
  function brazoA(m, s, base, T, dW, prevB, plano) {
    const prev = prevB ? [prevB.x, prevB.y, prevB.z, prevB.e] : null;
    const A = m.userData.arms[s], N = n(s), p = { ...base }, fDir = new THREE.Vector3(), lado = new THREE.Vector3();
    m.pose(p); indice(m, s, 1); m.updateMatrixWorld(true);
    const pts = [];
    for (const f of A.hand.children.slice(2, 6)) {
      const nd = f.children[1], g1 = f.children[0].geometry.parameters, g2 = nd.children[0].geometry.parameters, idx = f === A.hand.children[5];
      for (let i = 0; i <= 3; i++) pts.push([f, -i / 3 * g1.length, g1.radius]);
      if (!idx) for (let i = 0; i <= 3; i++) pts.push([nd, -i / 3 * g2.length, g2.radius]);
    }
    const th = A.hand.children[1];
    for (let i = -1; i <= 1; i++) pts.push([th, i * 0.0375, 0.036]);
    // palma: elipsoide de semiejes 0.083 (grosor), 0.098 y 0.104
    pts.push([A.hand, 0, 0.083], [A.hand, -0.05, 0.07], [A.hand, 0.05, 0.07]);
    const _w = new THREE.Vector3();
    const costo = (v) => {
      A.sh.rotation.set(v[0], v[1], v[2] * s); A.el.rotation.set(v[3], 0, 0); A.sh.updateMatrixWorld(true);
      const pt = puntaIndice(m, s);
      A.hand.children[5].getWorldQuaternion(_q); fDir.set(0, -1, 0).applyQuaternion(_q);
      A.hand.getWorldQuaternion(_q); lado.set(0, 0, 1).applyQuaternion(_q);
      const roll = Math.max(0, 0.35 - lado.dot(UP));
      let pen = 0;
      if (plano) for (const [o, y, r] of pts) { const d = o.localToWorld(_w.set(0, y, 0)).sub(plano.P).dot(plano.n) - r - 0.005; if (d < 0) pen += d * d; }
      // cerca de la pose de referencia (brazo de lado, codo algo doblado) o,
      // en las poses de antes y de hundido, cerca de la del toque (continuidad)
      const ref = prev ?? REF(s); let dr = 0; for (let i = 0; i < 4; i++) dr += (v[i] - ref[i]) ** 2;
      return pt.distanceToSquared(T) * 40000 + (1 - fDir.dot(dW)) * 3 + roll * roll * 2 + dr * (prev ? 0.5 : 0.08) + (v[3] > -0.12 ? (v[3] + 0.12) ** 2 * 1e4 : 0) + pen * 2e6;
    };
    let xb = null, cb = 1e18;
    // Inicios: la pose anterior y los 5 mejores de una rejilla gruesa.
    const rej = [];
    for (const a of [-2.0, -1.5, -1.0, -0.5]) for (const b of [-0.9, -0.4, 0, 0.4, 0.9]) for (const c of [0.8, 1.2, 1.6]) for (const e of [-0.3, -0.8, -1.3]) rej.push([a, b, c, e]);
    rej.forEach((x) => (x.c = costo(x))); rej.sort((u, w) => u.c - w.c);
    const starts = prev ? [prev] : rej.slice(0, 5).map((x) => x.slice(0, 4));
    for (const x0 of starts) {
      let x = x0.slice(), c0 = costo(x);
      for (let st = 0.2; st > 0.0003; st *= 0.5) for (let it = 0, mejor = true; mejor && it < 80; it++) {
        mejor = false;
        for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const y = x.slice(); y[i] += d * st; const c = costo(y); if (c < c0 - 1e-12) { c0 = c; x = y; mejor = true; } }
      }
      if (c0 < cb) { cb = c0; xb = x; }
    }
    p["sh" + N + "x"] = xb[0]; p["sh" + N + "y"] = xb[1]; p["sh" + N + "z"] = xb[2]; p["el" + N] = xb[3];
    m.pose(p); indice(m, s, 1);
    const punta = puntaIndice(m, s);
    A.hand.children[5].getWorldQuaternion(_q); fDir.set(0, -1, 0).applyQuaternion(_q);
    const dbg = plano ? pts.map(([o, y, r], i) => +(o.localToWorld(_w.set(0, y, 0)).sub(plano.P).dot(plano.n) - r).toFixed(4)) : null;
    return { p, punta, fDir: fDir.clone(), err: punta.distanceTo(T), dbg, ang: plano ? +Math.asin(-fDir.dot(plano.n)).toFixed(3) : null, dirOK: +fDir.dot(dW).toFixed(3) };
  }
  // Resuelve el toque de m con su botón: devuelve las tres poses del brazo
  // (5 cm antes, tocando, hundido) y el lugar del botón.
  const YAW = 0.7, GAP = 0.005, XIN = 0.4, YT = -0.1;
  // Cámara de prueba (la del momento del toque) para dejar el texto derecho
  // en pantalla: con la cara girada y la cámara arriba, el renglón se veía
  // torcido; se compensa girando el botón en su plano (roll).
  const camP = new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, camera.far);
  function resolverToque(m, s, marca, giro, base, btn, cam) {
    m.position.set(marca.x, PIEDRA, marca.z); m.rotation.y = giro; m.pose(base); pisar(m);
    m.updateMatrixWorld(true);
    const S = m.userData.arms[s].sh.getWorldPosition(new THREE.Vector3());
    // Brazo casi estirado de lado, un poco hacia abajo y atrás (de frente a la
    // cámara se acortaba y la manga se veía como un aro).
    const dW = new THREE.Vector3(s * 0.95, -0.2, -0.2).normalize();
    const T1 = S.clone().addScaledVector(dW, 0.71);
    const RT0 = m.userData.arms[s].hand.children[5].children[1].children[0].geometry.parameters.radius;
    // Normal de la cara (el roll gira el botón en su plano: no la cambia).
    const n0 = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(BROT, -s * YAW, 0, "YXZ"));
    const r1 = brazoA(m, s, base, T1, dW, null, { P: T1.clone().addScaledVector(n0, -(RT0 + GAP)), n: n0 });
    // Botón: cara girada hacia su dueño (yaw), inclinada hacia la cámara y con
    // el renglón derecho en pantalla (roll).
    const yaw = -s * YAW;
    camP.position.set(...cam[0]); camP.lookAt(...cam[1]); camP.updateMatrixWorld(true);
    const RT = m.userData.arms[s].hand.children[5].children[1].children[0].geometry.parameters.radius;
    const cu = btn.userData.cuerpo;
    let roll = 0, pos = new THREE.Vector3(), nCara = new THREE.Vector3();
    const colocar = (rl) => {
      btn.rotation.order = "YXZ"; btn.rotation.set(BROT, yaw, rl); btn.scale.setScalar(1); btn.userData.presionar(0);
      btn.position.set(0, 0, 0); btn.updateMatrixWorld(true);
      nCara.set(0, 0, 1).transformDirection(cu.matrixWorld);
      const Pl = cu.localToWorld(new THREE.Vector3(-s * (BW / 2 - XIN), YT, 0.13)); // con el botón en el origen
      pos.copy(r1.punta).addScaledVector(nCara, -(RT + GAP)).sub(Pl);
      btn.position.copy(pos); btn.updateMatrixWorld(true);
    };
    const torcido = (rl) => { colocar(rl); const a = cu.localToWorld(new THREE.Vector3(-0.8, 0, 0.13)).project(camP), b = cu.localToWorld(new THREE.Vector3(0.8, 0, 0.13)).project(camP); return Math.abs(Math.atan2((b.y - a.y) * 16, (b.x - a.x) * 9)); };
    for (let it = 0; it < 2; it++) { let mejor = 1e9; for (let rl = -0.5; rl <= 0.5; rl += 0.0025) { const e = torcido(rl); if (e < mejor) { mejor = e; roll = rl; } } }
    colocar(roll);
    // Hundido: la cara 4 cm atrás, la punta la sigue. Antes: 6 cm atrás por su eje.
    const cara1 = r1.punta.clone().addScaledVector(nCara, -(RT + GAP));
    const r2 = brazoA(m, s, base, r1.punta.clone().addScaledVector(nCara, -0.04), dW, brazo(r1.p, s), { P: cara1.clone().addScaledVector(nCara, -0.04), n: nCara });
    const r0 = brazoA(m, s, base, r1.punta.clone().addScaledVector(r1.fDir, -0.06).addScaledVector(nCara, 0.015), dW, brazo(r1.p, s), { P: cara1, n: nCara });
    m.pose(base);
    return { poses: [brazo(r0.p, s), brazo(r1.p, s), brazo(r2.p, s)], pos: pos.toArray(), yaw, roll, err: [r0.err, r1.err, r2.err], dW, dbg: [r0, r1, r2].map((r) => ({ d: r.dbg, ang: r.ang, dir: r.dirOK })) };
  }
  const baseC = { ...pCaja, nod: 0, look: 0 };
  const camMedia = (a, b) => [0, 1].map((i) => a[i].map((v, j) => (v + b[i][j]) / 2));
  const tqC = resolverToque(cl, -1, M_L, GIRO_C, baseC, btnC, camMedia(CAM_C, CAM_C2));
  const tqD = resolverToque(co, 1, M_R, GIRO_D, {}, btnD, camMedia(CAM_D, CAM_D2));
  const tocC = tqC.poses, tocD = tqD.poses;
  const BC_TAP = tqC.pos, BD_TAP = tqD.pos;
  if (globalThis.__dbgD) globalThis.__dbgD.toques = { tqC, tqD };

  if (globalThis.__dbgD) globalThis.__dbgD.llamado = { THREE, scene, camera, cl, co, cj, btnC, btnD, banner, loc, mt, mtG, drm, flams };

  // Aparición de un botón: crece de 0 a 1.1 y vuelve a 1; brilla al encenderse.
  function encender(b, t, t0) {
    const k = clamp((t - t0) / 0.5);
    const s = k <= 0 ? 0.001 : E.outBack(k);
    b.scale.setScalar(Math.max(0.001, s));
    b.visible = k > 0;
    const brillo = k <= 0 ? 0 : 0.45 * Math.exp(-Math.max(0, t - t0 - 0.25) * 2.6) * clamp(k * 3);
    b.userData.naranja.emissiveIntensity = brillo;
    b.userData.flota = Math.sin((t - t0) * 2.4) * 0.02 * clamp(k * 2);
  }
  // Toque: el botón se hunde con el dedo y destella.
  function apretar(b, t, tT) {
    const h = key(t, [[tT, 0], [tT + 0.12, 1, E.out], [tT + 0.2, 1], [tT + 0.38, 0, E.inOut]]);
    b.userData.presionar(h);
    const fl = t > tT ? 0.75 * Math.exp(-(t - tT) * 3.2) : 0;
    b.userData.naranja.emissiveIntensity = Math.max(b.userData.naranja.emissiveIntensity, fl);
    b.userData.cara.material.emissiveIntensity = 0.3 + fl * 0.5;
    return h;
  }
  // Vuelo del botón a su lugar sobre la cabeza: primero sube (por encima de
  // las cabezas) y después se corre hacia adentro.
  function volar(b, t, t0, desde, hasta) {
    const ky = seg(t, t0, t0 + 0.4, E.out), kx = seg(t, t0 + 0.18, t0 + 0.8, E.inOut);
    // (el vaivén empieza al volar: mientras lo tocan, el botón está quieto)
    b.position.set(lerp(desde[0], hasta[0], kx), lerp(desde[1], hasta[1], ky) + (b.userData.flota ?? 0) * ky, lerp(desde[2], hasta[2], kx));
  }

  // Mezcla del brazo que toca (fase): 0 = el del paso, 1 = la punta a 5 cm
  // delante del botón, 2 = tocando, 3 = hundido. Llega de frente al botón.
  function brazoToque(paso, toc, f) {
    if (f <= 0) return paso;
    const a = f <= 1 ? paso : toc[Math.min(2, Math.floor(f)) - 1], b = toc[Math.min(2, Math.ceil(f) - 1)], e = f <= 1 ? f : f - Math.min(2, Math.floor(f));
    return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e), e: lerp(a.e, b.e, e) };
  }
  const fase = (t, tT, h, tFin) => t < tT ? key(t, [[tT - 0.55, 0], [tT - 0.14, 1, E.inOut], [tT - 0.01, 2, E.out]])
    : t < tT + 0.38 ? 2 + h : key(t, [[tT + 0.38, 2], [tT + 0.5, 1, E.inOut], [tFin, 0, E.inOut]]);

  // ----- vida (ronda 3, punto 4 del brief: nadie se queda quieto) -----
  // Respiran todo el tramo: el pecho (torso, cinturón, franjas) se ensancha
  // ~1.4 % y los hombros y el cuello suben 4 mm. En el plano final (76 a 78.3)
  // además cambian el peso de pie: la cadera se corre 2.5 cm hacia la pierna
  // de apoyo con los dos pies quietos en el piso (las piernas se inclinan y
  // los pies se enderezan), la otra rodilla se afloja y el torso compensa.
  function pechoBase(m) {
    const sp = m.userData.spine;
    return { l: sp.children.filter((c) => c.isMesh).map((c) => [c, c.position.clone(), c.scale.clone()]),
      sh: [-1, 1].map((s) => [m.userData.arms[s].sh, m.userData.arms[s].sh.position.y]), neck: m.userData.neck.position.y };
  }
  const pechoC = pechoBase(cl), pechoD = pechoBase(co);
  function respirar(m, R, b, amp) {
    const k = 1 + amp * b;
    for (const [c, p0, s0] of R.l) { c.position.set(p0.x * k, p0.y, p0.z * k); c.scale.set(s0.x * k, s0.y * (1 + amp * 0.5 * b), s0.z * k); }
    for (const [g, y0] of R.sh) g.position.y = y0 + 0.004 * b;
    m.userData.neck.position.y = R.neck + 0.004 * b;
  }
  const LARGO_PIERNA = 0.6; // de la cadera a la suela
  function cargarPeso(m, dx) {
    m.userData.body.position.x = dx;
    const phi = -Math.asin(clamp(dx / LARGO_PIERNA, -1, 1));
    for (const s of [-1, 1]) { const L = m.userData.legs[s]; L.hip.rotation.z += phi; L.knee.children[1].rotation.z = -phi; }
  }
  // Corrimiento de la cadera (m, + hacia la pierna derecha del muñeco).
  const pesoC = (t) => key(t, [[76.3, 0], [77.15, -0.025, E.inOut], [77.65, -0.025], [78.5, 0.012, E.inOut]]);
  const pesoD = (t) => key(t, [[76.55, 0], [77.4, 0.025, E.inOut], [77.9, 0.025], [78.7, -0.01, E.inOut]]);
  const respC = (t) => Math.sin(((t - 70) / 2.7) * PI * 2), respD = (t) => Math.sin(((t - 70.6) / 3.0) * PI * 2);

  function update(t) {
    // ----- clienta -----
    const rc = rutaCl(t);
    cl.position.copy(rc.p);
    const ampC = clamp(rc.quedan / 0.5) * 0.75;
    const wc = walk(rc.d / 1.05, ampC);
    cl.rotation.y = key(t, [[T_CL1 - 0.05, ANG], [T_CL1 + 0.55, GIRO_C, E.inOut], [73.3, GIRO_C], [73.95, 0.22, E.inOut]]);
    // El brazo de afuera: del paso al botón (72.45 a 72.9), toca en
    // «cliente» (72.94), lo hunde y vuelve abajo (73.2 a 73.75).
    const tT = W_CLI;
    const hC = apretar(btnC, t, tT);
    const pasoC = { x: wc.shLx, y: 0, z: 0.12, e: wc.elL };
    const aC = brazoToque(pasoC, tocC, fase(t, tT, hC, tT + 0.88));
    const mira = key(t, [[72.2, 0], [72.6, 1, E.out], [73.3, 1], [73.8, 0]]);
    const dC = flexion(t, 73.25, 0.55) + flexion(t, 76.0, 0.55);
    // Plano final: mira su botón (arriba) y después a la cámara; la cadera
    // pasa a la pierna izquierda y la derecha se afloja.
    const arribaC = key(t, [[76.35, 0], [76.9, 1, E.inOut], [77.3, 1], [77.9, 0, E.inOut]]);
    const camC = key(t, [[77.35, 0], [77.95, 1, E.inOut]]);
    const xC = pesoC(t), rlxR = clamp(-xC / 0.025), rlxL = clamp(xC / 0.025);
    cl.pose({ ...pCaja, hipL: wc.hipL - dC - 0.05 * rlxL, hipR: wc.hipR - dC - 0.05 * rlxR, knL: wc.knL + 2 * dC + 0.11 * rlxL, knR: wc.knR + 2 * dC + 0.11 * rlxR, y: wc.y - 0.62 * (1 - Math.cos(dC)),
      // (sin «side»: inclinar el torso movería la mano que sostiene la caja)
      shLx: aC.x, shLy: aC.y, shLz: aC.z, elL: aC.e,
      nod: -0.1 * mira + 0.03 - 0.3 * arribaC, look: -0.35 * mira + 0.06 * arribaC - 0.1 * camC, cock: 0.05 * mira + 0.06 * arribaC + xC * 1.6, blink: blinkAt(t, 3), smile: 1 + 0.35 * Math.max(mira, camC), smileW: 1 + 0.15 * Math.max(mira, camC) });
    cargarPeso(cl, xC); respirar(cl, pechoC, respC(t), 0.014);
    const kIC = t < tT ? key(t, [[tT - 0.55, 0], [tT - 0.15, 1, E.inOut]]) : 1 - key(t, [[tT + 0.4, 0], [tT + 0.85, 1, E.inOut]]);
    if (kIC > 0) indice(cl, -1, kIC); else cl.userData.dedos[-1](0.35);
    // ----- conductor -----
    const rd = rutaCo(t);
    co.position.copy(rd.p);
    const ampD = clamp(rd.quedan / 0.5) * 0.7;
    const wd = walk(rd.d / 1.0 + 0.5, ampD);
    co.rotation.y = key(t, [[T_CO1 - 0.05, -ANG], [T_CO1 + 0.55, GIRO_D, E.inOut], [75.1, GIRO_D], [75.75, -0.22, E.inOut]]);
    const tD = W_CON;
    const hD = apretar(btnD, t, tD);
    const pasoD = { x: wd.shRx, y: 0, z: 0.12, e: wd.elR };
    const aD = brazoToque(pasoD, tocD, fase(t, tD, hD, tD + 0.75));
    const miraD = key(t, [[74.0, 0], [74.4, 1, E.out], [75.2, 1], [75.7, 0]]);
    const dD = flexion(t, 75.05, 0.55) + flexion(t, 76.08, 0.55);
    const arribaD = key(t, [[76.7, 0], [77.25, 1, E.inOut], [77.6, 1], [78.2, 0, E.inOut]]);
    const camD = key(t, [[77.65, 0], [78.25, 1, E.inOut]]);
    const xD = pesoD(t), rlxDL = clamp(xD / 0.025), rlxDR = clamp(-xD / 0.025);
    co.pose({ ...wd, hipL: wd.hipL - dD - 0.05 * rlxDL, hipR: wd.hipR - dD - 0.05 * rlxDR, knL: wd.knL + 2 * dD + 0.11 * rlxDL, knR: wd.knR + 2 * dD + 0.11 * rlxDR, y: wd.y - 0.62 * (1 - Math.cos(dD)),
      shLx: wd.shLx ?? 0, shLz: 0.14, elL: lerp(wd.elL ?? -0.35, -0.25, 1 - ampD / 0.7),
      shRx: aD.x, shRy: aD.y, shRz: aD.z, elR: aD.e, side: -xD * 1.1,
      nod: -0.12 * miraD - 0.05 * (1 - miraD) - 0.28 * arribaD, look: 0.35 * miraD - 0.06 * arribaD + 0.12 * camD, cock: -0.06 * arribaD + xD * 1.6, blink: blinkAt(t, 1), smile: 1 + 0.3 * Math.max(miraD, camD) });
    cargarPeso(co, xD); respirar(co, pechoD, respD(t), 0.015);
    const kID = t < tD ? key(t, [[tD - 0.55, 0], [tD - 0.15, 1, E.inOut]]) : 1 - key(t, [[tD + 0.4, 0], [tD + 0.75, 1, E.inOut]]);
    if (kID > 0) indice(co, 1, kID); else co.userData.dedos[1](0.35);
    pisar(cl); pisar(co);

    // ----- botones y pancarta -----
    // El del conductor vuela de su lugar del toque a su lugar sobre la cabeza
    // y su cara vuelve a mirar a la cámara mientras vuela.
    encender(btnD, t, W_APL + 0.01);
    volar(btnD, t, T_VUELO + 0.12, BD_TAP, BD_FIN);
    { const kg = seg(t, T_VUELO + 0.12, T_VUELO + 0.82, E.inOut); btnD.rotation.set(BROT, lerp(tqD.yaw, 0, kg), lerp(tqD.roll, 0, kg)); }
    // Ronda 3 (auditor v3: «Regístrate como cliente» entraba volando cortado
    // por el borde izquierdo): se queda en su lugar del toque, que sale del
    // cuadro con el paneo al conductor, y reaparece creciendo en su lugar sobre
    // la cabeza de la clienta cuando ese lugar ya está entero dentro del cuadro
    // (borde izquierdo nunca a menos de x 60).
    if (t < T_CRECE_C) {
      encender(btnC, t, W_REG + 0.01);
      btnC.position.set(...BC_TAP); btnC.rotation.set(BROT, tqC.yaw, tqC.roll);
      if (t > T_FUERA_C) btnC.visible = false;
    } else {
      const k = seg(t, T_CRECE_C, T_CRECE_C + 0.5);
      const sc = k <= 0 ? 0.001 : E.out(k) * (1 + 0.05 * Math.sin(k * PI));
      btnC.scale.setScalar(Math.max(0.001, sc)); btnC.visible = k > 0;
      btnC.userData.naranja.emissiveIntensity = 0.4 * Math.exp(-Math.max(0, t - T_CRECE_C - 0.25) * 2.6) * clamp(k * 3);
      const fl = Math.sin((t - T_CRECE_C) * 2.4) * 0.02 * clamp(k * 2);
      btnC.position.set(BC_FIN[0], BC_FIN[1] + fl, BC_FIN[2]); btnC.rotation.set(BROT, 0, 0);
    }
    banner.userData.abrir(key(t, [[75.75, 0], [76.4, 1.04, E.out], [76.62, 1, E.inOut]]));

    // ----- cámara -----
    // Ronda 2: tres planos cercanos (personajes de unos 480 px). 71.4: llega
    // la clienta y la cámara se le acerca; «Regístrate como cliente»: ella
    // toca su botón. 73.4: paneo al conductor; «aplica como conductor»: él
    // toca el suyo. 75.25: la cámara se centra en los dos, los botones vuelan
    // sobre sus cabezas y se desenrolla la pancarta; empuje lento hasta 78.3.
    const LY = loc.userData.LY;
    let pos = key(t, [[71.3, CAM_INI[0]], [72.45, CAM_C[0], E.inOut], [73.4, CAM_C2[0], E.inOut], [74.15, CAM_D[0], E.inOut], [75.45, CAM_D2[0], E.inOut], [76.15, CAM_F[0], E.inOut], [78.3, CAM_F2[0], E.inOut]]);
    let tg = key(t, [[71.3, CAM_INI[1]], [72.45, CAM_C[1], E.inOut], [73.4, CAM_C2[1], E.inOut], [74.15, CAM_D[1], E.inOut], [75.45, CAM_D2[1], E.inOut], [76.15, CAM_F[1], E.inOut], [78.3, CAM_F2[1], E.inOut]]);
    // (el subtítulo «en deliveryrushflorida.com» se apaga hacia 78.7; el velo
    // de la tarjeta de cierre entra en 78.3)
    const kE = seg(t, 78.2, 79.1, E.in);
    if (kE > 0) {
      pos = pos.map((v, i) => lerp(v, [0, LY + 2.4, FZ + 13.0][i], kE));
      tg = tg.map((v, i) => lerp(v, [0, LY - 1.15, FZ][i], kE));
    }
    camera.position.set(...pos);
    camera.lookAt(tg[0], tg[1], tg[2]);
    // El botón del conductor nunca pasa x 950 (zona segura hasta 960) mientras
    // entra volando con el paneo: si su borde derecho se pasa, se corre adentro.
    // (solo cuando ya está sobre las cabezas: más abajo correrlo lo metería en el casco)
    // (ronda 3: se mide la esquina más a la derecha de las ocho del cuerpo con
    // su bisel y su base, porque al volar el botón gira; antes asomaba 2 px)
    if (btnD.visible && kE <= 0 && btnD.position.y > 2.2) {
      camera.updateMatrixWorld(); btnD.updateMatrixWorld(true);
      const cu = btnD.userData.cuerpo, px = (v) => (v.project(camera).x + 1) * 540;
      let xb = -1e9, xr = 0;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [0.13, -0.33]) { const x = px(cu.localToWorld(new THREE.Vector3(sx * (BW / 2 + 0.06), sy * (BH / 2 + 0.06) - 0.035, sz))); if (x > xb) { xb = x; xr = px(cu.localToWorld(new THREE.Vector3(sx * (BW / 2 + 0.06) - 1, sy * (BH / 2 + 0.06) - 0.035, sz))); } }
      if (xb > 948) btnD.position.x -= (xb - 948) / Math.max(1, xb - xr) * btnD.scale.x;
    }
  }
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.26 };
}
