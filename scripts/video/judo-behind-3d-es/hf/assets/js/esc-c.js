// Escena 8: el diagnóstico de $99 (45.0 a 58.6 s; ronda 7: el corte pasó a 45.0). Rehecha el 4 dic 2026 con
// la voz nueva (pedido de Junior: «que quede claro que pagan una evaluación de
// dónde está su negocio y dónde debería estar, = la estrategia, y que dentro
// de esa estrategia va el costo mensual con o sin presupuesto de paid ads»).
//
// Sin sonido se lee así: $99 = DIAGNOSTIC (ronda 2: un solo nombre, igual
// que el sitio /diagnostic y el cierre). La lupa revisa la tienda de HOY
// (gris, con sus fallas: web ✗, mapa !, reseñas ✗); arriba aparece la META
// (ronda 5: tienda sólida crema y dorada con halo); el camino de luz entre las
// dos es la STRATEGY. Del medio del camino sale la tarjeta «Monthly plan ·
// Quoted for your business» (ronda 5: sin cifra, no está confirmada) con dos
// opciones: Without ads = «Plan only» y With ads = «Plan + your ad budget,
// from $5/day» con monedas ($5/día aprobado, decisiones del 14 nov).
// Al final la tienda recorre el camino y se vuelve la meta (escala).
//
// Basada en la versión revisada de ce11004, adaptada a estos segundos, al
// muñeco de juguete del 2 dic (la dueña de la tienda) y a la regla del
// subtítulo: entre y≈1050 y 1230 px solo queda el piso oscuro.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, sparkles, blinkAt, text3d, roundRect, toy } from "./kit.js";

// Segundos de la voz (frase 08, segundos del video).
const V = {
  dolares: 45.77, evalua: 47.03, negocio: 47.83, hoy: 48.46, donde: 49.26, debe: 49.72, ser: 50.12,
  eso: 50.54, estrategia: 51.25, adentro: 52.09, estrategia2: 52.74, mensual: 53.66, plan: 54.04, con: 54.4, sin: 54.79,
  paid: 55.4, anuncios: 55.69, presupuesto: 56.1, ayudar: 56.59, negocio2: 57.07, crecer: 57.59,
};
// escenas.js aleja esta cámara 1.1 veces de su punto de mira (dolly). Las
// cosas que van fijas en la pantalla se calculan con la cámara ya alejada.
const DOLLY = 1.1;

// ---------- texturas ----------
function rejillaTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#24164d"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(170,130,255,0.18)"; g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }, { repeat: [30, 30] });
}
function pastilla(txt, o = {}) {
  const tex = canvasTex(512, 150, (g, w, h) => {
    g.fillStyle = o.bg ?? "rgba(18,17,29,0.88)"; roundRect(g, 6, 6, w - 12, h - 12, (h - 12) / 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = o.borde ?? "rgba(201,165,255,0.95)"; g.stroke();
    g.fillStyle = o.color ?? "#ffffff"; g.font = `700 ${o.size ?? 74}px Poppins`; g.textAlign = "center"; g.textBaseline = "middle";
    // Palabras largas en español (ESTRATEGIA, DIAGNÓSTICO): se achican hasta caber.
    for (let fs = o.size ?? 74; g.measureText(txt).width > w - 64 && fs > 40; ) { fs -= 1; g.font = `700 ${fs}px Poppins`; }
    g.fillText(txt, w / 2, h / 2 + 4);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(1.3, 0.38, 1); sp.renderOrder = 20;
  return sp;
}
// Insignia de la evaluación: ícono (web, mapa, reseñas) y una marca (✗, !).
function insignia(icono, marca) {
  const colores = { x: "#ef3b4e", "!": "#f59e0b", ok: "#16a34a" };
  const tex = canvasTex(256, 256, (g) => {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(118, 128, 100, 0, Math.PI * 2); g.fill();
    g.lineWidth = 10; g.strokeStyle = "#7b2dff"; g.stroke();
    g.strokeStyle = "#1b1928"; g.fillStyle = "#1b1928"; g.lineWidth = 10; g.lineCap = "round";
    if (icono === "web") {
      g.beginPath(); g.arc(112, 122, 48, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(112, 122, 20, 48, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(64, 122); g.lineTo(160, 122); g.stroke();
    } else if (icono === "mapa") {
      g.beginPath(); g.arc(112, 104, 38, Math.PI, 0); g.lineTo(112, 176); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(112, 104, 14, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 52; g.lineTo(112 + Math.cos(a) * r, 126 + Math.sin(a) * r); }
      g.closePath(); g.fillStyle = "#ffb400"; g.fill();
    }
    g.fillStyle = colores[marca]; g.beginPath(); g.arc(190, 190, 52, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineCap = "round"; g.lineJoin = "round";
    if (marca === "x") { g.beginPath(); g.moveTo(172, 172); g.lineTo(208, 208); g.moveTo(208, 172); g.lineTo(172, 208); g.stroke(); }
    else if (marca === "!") { g.beginPath(); g.moveTo(190, 162); g.lineTo(190, 194); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(190, 214, 8, 0, Math.PI * 2); g.fill(); }
    else { g.beginPath(); g.moveTo(170, 192); g.lineTo(185, 207); g.lineTo(212, 176); g.stroke(); }
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(0.62, 0.62, 1); sp.renderOrder = 21;
  return sp;
}
// Tarjeta del plan mensual. Ronda 10 (auditor v10, 53–56: 9 líneas de letra
// chica, ~28 px, en 3 s con el subtítulo a la vez): ahora son 5 líneas cortas
// y grandes (letra de 62 en la textura = 52 px en la pantalla, ~42 px de
// alto), con aire entre líneas (la «/» de «$5/day» ya no toca la línea de
// arriba). Arriba el título; debajo dos cajas: «Without ads: plan only» y
// «With ads: plan + ad budget» con el presupuesto de anuncios («Ad budget from
// $5/day, paid to Meta/Google», cifra confirmada por Junior) y sus monedas a
// la izquierda. Sin «Quoted for your business» ni columnas.
// Ronda 13 (auditor v13, 52.4–56.4: con la tarjeta la cámara se alejaba y la
// meta quedaba más chica que la tienda de hoy): la tarjeta va arriba a la
// izquierda, de 660 px de ancho (antes 860 al centro), y la meta queda a su
// derecha, grande. Para que la letra siga en 42 px o más en la pantalla, la
// letra de la textura sube a 66 (= 42.5 px) y las monedas van en una fila
// debajo del presupuesto (antes 2x2 a su izquierda, quitaban ancho).
// Ronda 14 (auditor v14, 53.0–55.6: la letra medía ~30 px de alto y las
// monedas tocaban «Meta/Google»): letra de 77 en la textura y la tarjeta de
// 680 px de ancho en la pantalla (antes 66 y 646): mayúsculas de 36.3 px en la
// pantalla (antes 30). Para que quepa, «plan + ad budget» pasa a «plan +
// budget» (la línea de abajo dice cuál: «Ad budget from $5/day»). Las monedas
// van 62 px más abajo en la textura: medido en la pantalla, el hueco entre la
// letra y el borde de arriba de las monedas es de 33 px quietas (antes 14) y
// de 20 px o más mientras caen y brincan (antes 1 a 2: se tocaban).
const TW = 1024, TH = 724;
// Cajas [x, y, ancho, alto] en px de la textura: [0] sin anuncios, [1] con anuncios.
const CAJA = [[20, 152, 984, 108], [20, 276, 984, 428]];
const MON = { x: [392, 472, 552, 632], y: 660, s: 0.8 }; // monedas: una fila debajo del presupuesto
const FT = 77; // letra de las líneas (px de la textura)
function tarjetaTex() {
  return canvasTex(TW, TH, (g, w, h) => {
    g.fillStyle = "#ffffff"; roundRect(g, 0, 0, w, h, 56); g.fill();
    // ícono de calendario y título
    g.fillStyle = "#7b2dff"; roundRect(g, 40, 34, 100, 100, 24); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(57, 66, 66, 52);
    g.fillStyle = "#7b2dff"; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(63 + i * 20, 73 + j * 21, 14, 13);
    g.fillStyle = "#12111d"; g.font = "700 92px Poppins"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("Plan mensual", 168, 86);
    CAJA.forEach(([x, y, cw, ch], i) => { g.fillStyle = i ? "#f3ecff" : "#f0ebfb"; roundRect(g, x, y, cw, ch, 36); g.fill(); });
    // Una línea en varios colores, centrada en cx (se achica solo si no cabe).
    const linea = (partes, cx, cy, fs = FT, max = 960) => {
      g.font = `700 ${fs}px Poppins`;
      let ancho = partes.reduce((a, [t]) => a + g.measureText(t).width, 0);
      while (ancho > max && fs > 60) { fs -= 1; g.font = `700 ${fs}px Poppins`; ancho = partes.reduce((a, [t]) => a + g.measureText(t).width, 0); }
      let x = cx - ancho / 2; g.textAlign = "left"; g.textBaseline = "middle";
      for (const [t, c] of partes) { g.fillStyle = c; g.fillText(t, x, cy); x += g.measureText(t).width; }
    };
    const mor = "#3b1d8f", neg = "#12111d", nar = "#c2410c";
    linea([["Sin anuncios: ", mor], ["solo el plan", neg]], 512, 207);
    linea([["Con anuncios: ", mor], ["el plan +", neg]], 512, 334);
    // (En español la frase sigue en la línea de abajo: sin raya en medio.)
    // Presupuesto de anuncios: dos líneas centradas, 104 px entre líneas (la
    // «/» de arriba queda a 10 px de la línea de abajo); las monedas, debajo.
    linea([["presupuesto ", neg], ["desde $5/día,", nar]], 512, 440);
    linea([["pagado a ", neg], ["Meta/Google", mor]], 512, 546);
  });
}
function marcoTex(w, h) {
  return canvasTex(w + 24, h + 24, (g, W, H) => {
    g.strokeStyle = "#ffffff"; g.lineWidth = 12; roundRect(g, 8, 8, W - 16, H - 16, 40); g.stroke();
  });
}
// Sombra de contacto: mancha oscura suave en el piso (ronda 2: la tienda y la
// dueña se veían sin sombra en 47.5 y 50.5).
function sombraTex() {
  return canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 8, 128, 128, 126);
    gr.addColorStop(0, "rgba(4,1,12,1)"); gr.addColorStop(0.5, "rgba(4,1,12,0.85)"); gr.addColorStop(1, "rgba(6,2,18,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
}

// Camino de la estrategia (ronda 4): cinta plana sobre el piso que sigue una
// curva, con borde claro, raya blanca que corre hacia la meta y flecha al
// final. reveal(k) la dibuja de 0 a 1; flujo(t) mueve la raya.
function cinta(curva, ancho) {
  const N = 90;
  const tex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = "#8f5cf0"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d9c4ff"; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9);
    g.fillStyle = "#ffffff"; roundRect(g, 14, h / 2 - 5, 62, 10, 5); g.fill();
  });
  tex.wrapS = THREE.RepeatWrapping;
  const idx = [];
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 6), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 4), 2));
  geo.setIndex(idx);
  const lado = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // Ronda 12: el camino puede cambiar de forma (su final sigue a la meta).
  // forma(c) rehace la cinta sobre la curva c (mismos N tramos).
  const forma = (c) => {
    curva = c;
    const L = c.getLength(), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = c.getPointAt(u), tg = c.getTangentAt(u);
      lado.crossVectors(tg, up).normalize().multiplyScalar(ancho / 2);
      pos.setXYZ(i * 2, p.x - lado.x, p.y, p.z - lado.z); pos.setXYZ(i * 2 + 1, p.x + lado.x, p.y, p.z + lado.z);
      uv.setXY(i * 2, (u * L) / 0.62, 0); uv.setXY(i * 2 + 1, (u * L) / 0.62, 1);
    }
    pos.needsUpdate = uv.needsUpdate = true; geo.computeBoundingSphere();
  };
  forma(curva);
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const banda = new THREE.Mesh(geo, m); banda.renderOrder = 2;
  const flecha = new THREE.Shape(); flecha.moveTo(0, 0.42); flecha.lineTo(-0.38, -0.05); flecha.lineTo(0.38, -0.05); flecha.closePath();
  const punta = new THREE.Mesh(new THREE.ShapeGeometry(flecha), new THREE.MeshBasicMaterial({ color: "#d9c4ff", transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  punta.renderOrder = 3;
  const g = new THREE.Group(); g.add(banda, punta);
  g.userData = { banda, punta };
  let kR = 0;
  g.reveal = (k) => {
    k = clamp(k); kR = k;
    geo.setDrawRange(0, Math.floor(N * k) * 6);
    const p = curva.getPointAt(Math.max(0.001, k)), tg = curva.getTangentAt(Math.max(0.001, k));
    punta.position.set(p.x, p.y + 0.005, p.z);
    punta.rotation.set(-Math.PI / 2, 0, Math.atan2(-tg.x, -tg.z) + Math.PI);
    // Ronda 12 (auditor v12, 50.6: al empezar se veía la flecha sola, un
    // triángulo suelto sobre el piso): la punta crece con la cinta y nunca
    // va sin ella (a todo su tamaño cuando ya se dibujó el 15 % del camino).
    punta.scale.setScalar(Math.max(0.001, E.out(clamp((k - 0.02) / 0.13))));
    punta.visible = k > 0.02;
    g.visible = k > 0.001;
  };
  g.forma = (c) => { forma(c); g.reveal(kR); };
  g.flujo = (t) => { tex.offset.x = -t * 0.9; };
  // Ronda 5: se apaga mientras la tarjeta del plan está arriba (asomaba por sus bordes).
  g.opacidad = (k) => { m.opacity = 0.95 * k; punta.material.opacity = k; banda.visible = k > 0.01; if (k <= 0.01) punta.visible = false; };
  g.reveal(0);
  return g;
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
    puerta: new THREE.MeshStandardMaterial({ color: "#6b3fd1", roughness: 0.6 }),
    vitrina: new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: 0, roughness: 0.5 }),
    letrero: new THREE.MeshStandardMaterial({ map: textTex("ABIERTO", { bg: "#1b1928", color: "#fff", size: 150, w: 1024, h: 256, radius: 60 }), roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0 }),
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
  g.userData = { M, piso2, toldo };
  return g;
}
// La meta (ronda 5): la misma tienda con segundo piso, ahora sólida y con
// luz propia (paredes crema, techo y bordes dorados) y un halo claro detrás.
// Antes era un holograma lila translúcido que casi no se veía sobre el morado.
function holograma() {
  const g = tiendaViva();
  const { M } = g.userData;
  // Ronda 11 (auditor v11, 49.3–51.8: la meta se veía lechosa, frente crema
  // plano): menos luz propia en paredes, vidrios y toldo, y el halo a la mitad.
  const pared = new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffe2a8", emissiveIntensity: 0.16, roughness: 0.7, transparent: true });
  const techo = new THREE.MeshStandardMaterial({ color: "#ffc93a", emissive: "#ffb21a", emissiveIntensity: 0.25, roughness: 0.55, transparent: true });
  const vidrio = new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffcf6a", emissiveIntensity: 0.6, roughness: 0.5, transparent: true });
  const toldo = M.toldo.clone(); toldo.transparent = true; toldo.emissive = new THREE.Color("#ffffff"); toldo.emissiveMap = M.toldo.map; toldo.emissiveIntensity = 0.1;
  const puerta = M.puerta.clone(); puerta.transparent = true;
  const letrero = M.letrero.clone(); letrero.transparent = true; letrero.emissiveIntensity = 0.35;
  const cambio = new Map([[M.pared, pared], [M.techo, techo], [M.vitrina, vidrio], [M.toldo, toldo], [M.puerta, puerta], [M.letrero, letrero]]);
  const linea = new THREE.LineBasicMaterial({ color: new THREE.Color("#fff6dc"), transparent: true, opacity: 0.8, toneMapped: false });
  const lineas = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.material = cambio.get(o.material) ?? o.material;
    o.castShadow = true; o.receiveShadow = true;
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), linea);
    l.position.copy(o.position); l.rotation.copy(o.rotation); l.scale.copy(o.scale);
    lineas.push([o.parent, l]);
  });
  for (const [p, l] of lineas) p.add(l);
  const mats = [...cambio.values()];
  // Halo claro detrás (sprite): despega la meta del fondo morado.
  const haloTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,226,170,0.8)"); gr.addColorStop(0.35, "rgba(255,206,140,0.45)"); gr.addColorStop(0.7, "rgba(190,140,255,0.18)"); gr.addColorStop(1, "rgba(150,100,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false }));
  halo.scale.set(5.2, 5.2, 1); halo.position.set(0, 1.5, -1.2); halo.renderOrder = -1; g.add(halo);
  // fundido de toda la meta (k = 0 invisible, 1 sólida)
  g.userData.fade = (k) => { for (const m of mats) { m.opacity = k; m.depthWrite = k > 0.98; } linea.opacity = 0.8 * k; halo.material.opacity = 0.42 * k; };
  g.userData.fade(1);
  return g;
}

export async function diagnostico(ctx) {
  const { scene, camera, key: luz } = stage({ top: "#0e0724", bottom: "#2c1566", keyColor: "#fff0dc", key: 2.6, keyPos: [5, 10, 6], rimColor: "#a855f7", rim: 1.6, rimPos: [-6, 5, -6], hemiTop: "#9c7bff", hemiBottom: "#1a0f2e", hemi: 0.5, shadowSize: 7, fov: 44, fog: "#22114f", fogNear: 18, fogFar: 44 });
  luz.target.position.set(0, 0, -1.2);
  // Piso oscuro que llega al horizonte (sin bordes flotando).
  const piso = mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: rejillaTex(), roughness: 0.85 }), false);
  piso.rotation.x = -Math.PI / 2; scene.add(piso);
  const bok = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.38, 0.95), transparent: true, opacity: 0.25, depthWrite: false });
  const rb = prng(306);
  for (let i = 0; i < 22; i++) scene.add(at(mesh(G.sph(0.05 + rb() * 0.1, 10), bok, false), (rb() - 0.5) * 14, 2 + rb() * 7, -9 - rb() * 8));

  // $99: el mismo amarillo de las etiquetas 2D (#ffc93a), satinado. Ronda 4:
  // con metal 0.55 y poco relleno salía mostaza apagado; ahora casi sin metal
  // y con un poco de luz propia, para que sea dorado vivo sin quemarse.
  const goldM = new THREE.MeshStandardMaterial({ color: "#ffd040", metalness: 0.1, roughness: 0.5, emissive: "#ffb810", emissiveIntensity: 0.5 });
  const price = text3d(ctx.font, "$99", { size: 2.0, depth: 0.6, mat: goldM, side: mat("#5a1fd0", { r: 0.55 }), bevel: 0.07, bevelSize: 0.045 });
  // Ronda 8: el $99 no proyecta sombra (dejaba una mancha oscura en el piso
  // bajo los números, 45.0 a 45.4). La copia chica hereda esto.
  price.traverse((o) => { o.castShadow = false; });
  scene.add(price);
  // Ronda 7: el $99 chico de la etiqueta de abajo es otra copia. El grande ya
  // no baja cruzando la franja del subtítulo (47.13): se encoge y sube en su
  // lugar mientras el chico crece junto a DIAGNOSTIC.
  const price2 = price.clone(); scene.add(price2);
  const evalP = pastilla("DIAGNÓSTICO", { bg: "rgba(123,45,255,0.95)", borde: "rgba(255,255,255,0.9)", size: 62 }); scene.add(evalP);
  const shock = mesh(new THREE.TorusGeometry(1, 0.04, 8, 64), new THREE.MeshBasicMaterial({ color: "#ffd27a", transparent: true }), false);
  shock.rotation.x = Math.PI / 2; scene.add(shock);
  const sp = sparkles(30, "#ffe3a0", 0.11, 13); scene.add(sp);

  // Hoy: la tienda gris con su dueña; la meta: el holograma con segundo piso.
  const P0 = new THREE.Vector3(-1.1, 0, -1.0), P1 = new THREE.Vector3(1.5, 0, -3.8); // ronda 8: meta 0.2 a la derecha (deja lugar a las fallas grandes)
  const S0 = 0.85; // escala de la tienda de hoy
  const tienda = tiendaViva(); tienda.position.copy(P0); tienda.rotation.y = 0.3; scene.add(tienda);
  const { M, piso2 } = tienda.userData;
  // La dueña: un muñeco del 2 dic, más chica que su tienda, al lado de la puerta.
  const duena = toy({ shirt: "#ff5a1f", pants: "#2b2f3a", hair: "tufts", hairColor: "#2a1a12", apron: "#f3e6d6", skin: "#c98b5c" });
  // Ronda 9: 0.3 más a la derecha: la punta del toldo le tocaba el brazo (49.6).
  duena.scale.setScalar(0.42); at(duena, 1.55, 0, 0.55); duena.rotation.y = -0.2; tienda.add(duena);
  const sTex = sombraTex();
  const sombra = (w, d) => {
    const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, opacity: 0.6 }), false);
    m.rotation.x = -Math.PI / 2; m.receiveShadow = false; m.renderOrder = 1; scene.add(m); return m;
  };
  const sombraTienda = sombra(2.7, 2.3), sombraDuena = sombra(0.75, 0.55);
  const pD = new THREE.Vector3(), pChico = new THREE.Vector3(), qP = new THREE.Quaternion();
  const meta = holograma(); meta.position.copy(P1); meta.rotation.y = -0.2; scene.add(meta);
  // Ronda 8: el haz era un cilindro abierto y se veía como un rectángulo de
  // luz con bordes rectos detrás de GOAL (49.3 a 52). Ahora es un halo radial
  // difuminado (sprite estirado en vertical): sin bordes.
  const hazTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, "rgba(170,120,255,1)"); gr.addColorStop(0.45, "rgba(150,95,255,0.55)"); gr.addColorStop(0.8, "rgba(130,80,255,0.12)"); gr.addColorStop(1, "rgba(120,70,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  });
  const haz = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  haz.renderOrder = -2; haz.position.set(P1.x, 2.2, P1.z - 0.6); scene.add(haz);
  // Ronda 8: TODAY, GOAL y STRATEGY al doble (letra de 45 px o más en la
  // pantalla): letra más grande en la textura y pastillas más grandes.
  const eHoy = pastilla("HOY", { size: 84 }); eHoy.material.depthTest = false; eHoy.renderOrder = 22; scene.add(eHoy);
  const eMeta = pastilla("META", { bg: "rgba(123,45,255,0.95)", borde: "rgba(255,255,255,0.9)", size: 88 }); eMeta.renderOrder = 22; scene.add(eMeta);
  // Ronda 6: la etiqueta va al frente de todo, sin profundidad (antes una
  // punta del toldo 3D la atravesaba, 51.5), y a la altura del letrero OPEN,
  // no encima del toldo.
  eMeta.material.depthTest = false;
  const insignias = [insignia("web", "x"), insignia("mapa", "!"), insignia("resenas", "x")];
  insignias.forEach((s) => { s.material.depthTest = false; scene.add(s); });
  const tIns = [47.75, 48.1, 48.45];
  // Ronda 5: debajo del subtítulo (y≈1350 px), mientras está la tarjeta del
  // plan, quedan las tres fallas de hoy (web ✗, mapa !, reseñas ✗); cuando el
  // negocio crece («scale») se voltean una a una y quedan en ✓. Llenan la
  // mitad de abajo y cierran la historia: hoy → plan → arreglado.
  const filaMal = [insignia("web", "x"), insignia("mapa", "!"), insignia("resenas", "x")];
  const filaBien = [insignia("web", "ok"), insignia("mapa", "ok"), insignia("resenas", "ok")];
  [...filaMal, ...filaBien].forEach((s) => scene.add(s));
  // Ronda 14: la fila 28 px a la izquierda (la marca de cada insignia va abajo
  // a la derecha del círculo y la tercera llegaba a x 975–983, en la franja de la app).
  const FILA = { x: [-0.92, -0.07, 0.78], y: -1.0, d: 6, tam: 0.56 };
  // Pastilla «STRATEGY» (ronda 4): fija en la pantalla, dentro de la curva
  // del camino, entre la dueña y la meta: [x, y, ancho] a 6 unidades de la
  // cámara (1 unidad ≈ 396 px). Centro ≈ (748, 895) px y 300 px de ancho.
  const ESTR = [0, -1.07, 520 / 396]; // ronda 8: abajo, centrada, 520 px de ancho
  // Etiqueta GOAL (ronda 6): [dx, y, dz, ancho] respecto a la meta.
  // Ronda 10 (auditor v10, 52.0: GOAL tapaba el letrero OPEN de la meta):
  // la etiqueta va encima del techo del segundo piso (techo en y≈2.61 con la
  // escala 0.95; la etiqueta mide 0.61 de alto), sin tocarlo.
  const GOALP = [0.0, 3.26, -0.1, 2.08];
  const pMeta = new THREE.Vector3();

  // Lupa con vidrio transparente: se ve la tienda a través (antes era un disco blanco).
  const lupa = new THREE.Group(); scene.add(lupa);
  // Ronda 11: materiales propios (la lupa entra y sale con un fundido).
  const lupaM = [mat("#2a1f4a", { r: 0.5, m: 0.2, unique: true }), mat(C.purple, { r: 0.55, unique: true }),
    new THREE.MeshBasicMaterial({ color: "#d8ecff", transparent: true, opacity: 0.12, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false })];
  const lupaOp = lupaM.map((m) => m.opacity); lupaM[0].transparent = lupaM[1].transparent = true;
  const aro = mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 48), lupaM[0]); lupa.add(aro);
  const mango = at(mesh(G.cap(0.065, 0.62, 10), lupaM[1]), 0.45, -0.52, 0); mango.rotation.z = 0.7; lupa.add(mango);
  lupa.add(mesh(new THREE.CircleGeometry(0.4, 40), lupaM[2], false));
  lupa.add(at(mesh(new THREE.RingGeometry(0.3, 0.37, 40, 1, 0.5, 1.1), lupaM[3], false), 0, 0, 0.01));
  const letreroL = new THREE.Vector3(), haciaL = new THREE.Vector3(), camRL = new THREE.Vector3(), camUL = new THREE.Vector3();

  // La estrategia: un camino ancho de hoy a la meta, con tres paradas.
  // Ronda 4: antes era un tubo fino que se enroscaba detrás de la dueña. Ahora
  // es una cinta plana en el piso (0.46 de ancho) que sale delante de la
  // tienda, se abre a la derecha y llega al frente de la meta, con una raya
  // que corre hacia la meta y una flecha al final.
  // Ronda 12 (auditor v12, 56.2–56.9: el camino se curvaba hacia atrás y su
  // flecha apuntaba a la izquierda, lejos de la meta): el camino tiene dos
  // formas y su final sigue a la meta. RUTA_F termina apuntando derecho a la
  // meta en su lugar (P1), con la punta antes de su fachada; RUTA_M (mientras
  // la meta está chica abajo a la derecha, con la tarjeta) se abre a la
  // derecha y apunta a la meta chica. Se pasa de una a otra mientras la meta
  // viaja (52.09–52.99 y 56.0–56.6). Los dos primeros puntos no cambian.
  const RUTA_F = [[0.4, -0.35], [1.55, -0.55], [2.05, -1.2], [1.72, -1.95], [1.6, -2.5]];
  // Ronda 13: RUTA_M lleva el camino a la meta en su lugar de la tarjeta (P1B,
  // más adelante y a la derecha; ver PLANO) y termina apuntando a su fachada.
  const RUTA_M = [[0.4, -0.35], [1.55, -0.55], [1.95, -0.95], [1.87, -1.3], [1.77, -1.55]]; // ronda 14: sigue a P1B
  const ruta = RUTA_F.map(([x, z]) => new THREE.Vector3(x, 0.02, z));
  let curva = new THREE.CatmullRomCurve3(ruta.map((v) => v.clone()));
  const camino = cinta(curva, 0.46); scene.add(camino);
  let wRuta = 0;
  const formaRuta = (w) => {
    if (Math.abs(w - wRuta) < 1e-4) return;
    wRuta = w;
    ruta.forEach((v, i) => v.set(lerp(RUTA_F[i][0], RUTA_M[i][0], w), 0.02, lerp(RUTA_F[i][1], RUTA_M[i][1], w)));
    curva = new THREE.CatmullRomCurve3(ruta.map((v) => v.clone()));
    camino.forma(curva);
  };
  const viajeCurva = new THREE.CatmullRomCurve3([P0.clone(), ...RUTA_F.slice(1, 4).map(([x, z]) => new THREE.Vector3(x, 0, z)), P1.clone()]);
  const U_PARADAS = [0.25, 0.5, 0.75];
  const paradas = U_PARADAS.map((u) => {
    const d = mesh(G.cyl(0.19, 0.22, 0.07, 32), mat("#e9ddff", { r: 0.6, emissive: "#9b6bff", ei: 0.25, unique: true }));
    d.position.copy(curva.getPointAt(u)); d.position.y = 0.035; scene.add(d); return d;
  });
  // Ronda 12 (auditor v12, 50.6: un punto suelto delante del camino): cada
  // parada crece (0.5 s) cuando la cinta ya llegó a ella, no antes.
  const T_CAM = [V.eso, V.estrategia + 0.1];
  const tLlega = U_PARADAS.map((u) => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (E.inOut(m) < u) a = m; else b = m; } return lerp(T_CAM[0], T_CAM[1], a); });
  // Ronda 4: «STRATEGY» en una pastilla oscura con letra dorada (el mismo
  // dorado del subtítulo «strategy.»), junto al camino y fuera de la meta.
  const estrategia = pastilla("ESTRATEGIA", { color: "#ffc93a", size: 80 }); estrategia.renderOrder = 23; scene.add(estrategia);

  // Adentro: la tarjeta del plan mensual con su costo y las dos columnas.
  const plan = new THREE.Group(); scene.add(plan);
  const CW = 2.8, CH = (2.8 * TH) / TW;
  // Ronda 7: la tarjeta se dibuja al final (renderOrder 30+) para poder
  // fundirse sobre lo de detrás sin taparlo con su profundidad.
  const planFondo = at(mesh(G.box(CW + 0.06, CH + 0.06, 0.1, 0.1), mat("#d9cff2", { r: 0.7, unique: true }), false), 0, 0, -0.06);
  planFondo.material.transparent = true; planFondo.renderOrder = 30; plan.add(planFondo);
  const planCara = mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: tarjetaTex(), transparent: true, toneMapped: false }), false);
  planCara.renderOrder = 31; plan.add(planCara);
  const px = (x, y) => [((x / TW) - 0.5) * CW, (0.5 - y / TH) * CH];
  // Marcos naranjas que se encienden con «with» y «without».
  const marcos = [0, 1].map((i) => {
    const [x, y, cw, ch] = CAJA[i];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(((cw + 24) / TW) * CW, ((ch + 24) / TH) * CH), new THREE.MeshBasicMaterial({ map: marcoTex(cw, ch), color: "#ff8a1a", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    const [mx, my] = px(x + cw / 2, y + ch / 2); m.position.set(mx, my, 0.02); m.renderOrder = 32; plan.add(m); return m;
  });
  // Presupuesto de anuncios: cuatro monedas en la columna «With ads».
  // Ronda 3: se leían café, como galletas. Ahora: cara dorada con aro y «$»
  // en relieve pintado, brillo satinado (sin quemar), canto más oscuro con
  // estrías, y van un poco inclinadas para que el canto se vea.
  const caraTex = canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(100, 90, 10, 128, 128, 128);
    gr.addColorStop(0, "#ffe27a"); gr.addColorStop(0.6, "#f5b82e"); gr.addColorStop(1, "#d48d14");
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
    g.lineWidth = 12; g.strokeStyle = "#b8730c"; g.beginPath(); g.arc(128, 128, 100, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 5; g.strokeStyle = "#ffe9a0"; g.beginPath(); g.arc(128, 128, 92, 0, Math.PI * 2); g.stroke();
    g.font = "800 128px Poppins"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#b8730c"; g.fillText("$", 132, 140);
    g.fillStyle = "#fff0b8"; g.fillText("$", 126, 134);
  });
  const cantoTex = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = "#c98a16"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#9a640c"; for (let i = 0; i < 64; i++) g.fillRect(i * 4, 0, 2, h);
  });
  // La tarjeta está en sombra respecto a la luz principal: con metal puro la
  // cara salía café. Un poco de luz propia (emissiveMap) mantiene el dorado y
  // el metal bajo deja un brillo satinado.
  const caraM = new THREE.MeshStandardMaterial({ map: caraTex, metalness: 0.3, roughness: 0.4, emissive: "#ffffff", emissiveMap: caraTex, emissiveIntensity: 0.42, transparent: true });
  const cantoM = new THREE.MeshStandardMaterial({ map: cantoTex, metalness: 0.35, roughness: 0.45, emissive: "#ffffff", emissiveMap: cantoTex, emissiveIntensity: 0.3, transparent: true });
  const planMats = [planFondo.material, planCara.material, caraM, cantoM];
  const monedas = [0, 1, 2, 3].map(() => {
    const c = new THREE.Group();
    const cuerpo = mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.045, 40), [cantoM, caraM, caraM], false); cuerpo.rotation.x = Math.PI / 2; cuerpo.renderOrder = 33; c.add(cuerpo);
    plan.add(c); return c;
  });
  const finSp = sparkles(40, "#ffe3a0", 0.13, 77); scene.add(finSp);
  // Ronda 9: poste de luz que une una parada del camino con el borde
  // de abajo de la tarjeta (el plan sale DE la estrategia). Es una cinta que
  // mira a la cámara, con el mismo ancho en px en sus dos puntas.
  const posteGeo = new THREE.BufferGeometry();
  posteGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(12), 3));
  posteGeo.setIndex([0, 1, 2, 1, 3, 2]);
  const poste = new THREE.Mesh(posteGeo, new THREE.MeshBasicMaterial({ color: "#d9c4ff", transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }));
  poste.frustumCulled = false; poste.renderOrder = 4; scene.add(poste);
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), lado = new THREE.Vector3(), vista = new THREE.Vector3();

  // Ronda 2: el $99 golpea en 45.55, apenas termina el corte (antes 45.85 y
  // quedaba medio segundo de fondo vacío). El golpe de sonido va en 45.55.
  // Ronda 4: el corte (zoom) va de 45.15 a 45.65 y en 45.4 se veía un cuadro
  // morado vacío. Ahora el $99 ya está desde 45.1: entra girando arriba
  // (pop), se eleva un poco (anticipación) y cae con peso en 45.55.
  // Ronda 7: el corte pasó a 45.0 (zoom de 44.75 a 45.25): el $99 nace de
  // 44.8 a 45.3, así el zoom ya cae sobre él; cae con «$99» (45.55).
  const T = { pop: 44.95, drop: 45.25, slam: 45.55, up: 46.8 };
  // Plano cerca de la tienda de hoy: [cámara al llegar, mira al llegar, cámara y mira al salir].
  const CERCA = [[-0.63, 5.9, 7.8], [-0.82, 0.0, -0.7], [-0.6, 5.86, 7.7], [-0.8, 0.0, -0.72]];
  const LUPA_Z = -0.05; // giro del mango (ronda 11)
  // Ronda 14: dónde se apaga el «$99» grande (px): encima de su etiqueta y
  // de la franja del subtítulo.
  const PRECIO_FIN = [150, 950];
  // Ronda 9 (pedido de Junior: el plan mensual se ve DENTRO de la estrategia):
  // con «inside that strategy» la cámara se aleja 1.7 veces en 1.0 s (52.05 a
  // 53.05) y se corre a la derecha: la tienda de hoy y el camino STRATEGY
  // quedan abajo (y≈800 a 1045) y la tarjeta sale de una parada del camino,
  // sube por un poste de luz y queda arriba, conectada a él. [cámara, mira]
  // Ronda 12 (auditor v12, 56.2–56.9: el cuadro quedaba casi vacío, dos
  // tercios de morado liso, con la tienda y la meta de ~110 px): la cámara
  // vuelve al plano cerca justo después de que la tarjeta baja a la parada
  // (55.95 a 56.85, 0.9 s), no después; cuando la tarjeta ya se fue, el plano ya está cerca.
  // Ronda 13 (auditor v13, 52.4–56.4: con la tarjeta la cámara se alejaba 1.7
  // veces, la meta se achicaba a una esquina y quedaba más chica que la tienda
  // de hoy; el cuadro se vaciaba en 52.7): la cámara ya no se aleja. Queda a la
  // misma distancia del plano ancho (17 contra 15.1 de su mira) y gira un poco
  // a la izquierda: la tarjeta va arriba a la izquierda, la meta (a su tamaño,
  // 0.95, un poco más adelante: P1B) a su derecha con GOAL encima, y la tienda
  // de hoy debajo de la tarjeta, con TODAY y sus fallas a su izquierda.
  // Medido en la pantalla: tienda de hoy ~300 px de alto, meta ~410.
  const PLANO = [[-1.756, 9.008, 13.38], [-0.75, 0.0, -1.0]];
  // Ronda 14 (auditor v14, 52.5–56: GOAL y la meta llegaban a x≈1002, en la
  // franja de la app): P1B 0.18 más a la izquierda y la meta un poco más chica
  // con la tarjeta (0.82, ver sMeta); sigue mucho más alta que la tienda de hoy.
  const P1B = new THREE.Vector3(1.72, 0, -3.0);
  // Tarjeta en la pantalla: centro x, centro y, ancho (px de 1080x1920).
  // Ronda 10: 860 px de ancho (letra de 52 px), centrada, de y≈248 a y≈782
  // (≥ 15 px de aire sobre el techo de la tienda de hoy, y≈805).
  // Ronda 13: 660 px de ancho, arriba a la izquierda: x 60–720, y 228–660.
  // Ronda 14: 680 px de ancho (letra más grande), x 32–712, y 236–716.
  const TARJ = [372, 476, 680];
  // Ronda 13: la tarjeta ya no viaja desde la parada (cruzaba la meta y la
  // tienda de hoy): un rayo de luz (el poste) sube de la parada 0, la que está
  // junto a la dueña, por el hueco entre la tienda de hoy y la meta, hasta
  // ANCLA (px), en el borde de abajo de la tarjeta, y la tarjeta se abre desde
  // ahí. Al irse se cierra hacia ANCLA y el rayo baja.
  const ANCLA = [640, 715]; // ronda 14: borde de abajo de la tarjeta nueva
  // La parada de la que sale (la de más arriba del camino, la más cercana a la
  // tarjeta): desde la del medio, el poste pasaba por delante de esta.
  const PARADA = 0;
  const HAZ = [0.45, 3.6, 6.5]; // opacidad, ancho y alto del halo de la meta
  const L0 = 48.85, L1 = 49.85; // la cámara se abre de L0 a L1
  // Ronda 10: el plano ancho queda 1.16 veces más lejos de su mira (antes la
  // etiqueta GOAL tapaba el letrero OPEN de la meta, 52.0, y encima del techo
  // no había lugar sin entrar en los 220 px de arriba). TODAY y las fallas van
  // fijas en la pantalla y no cambian.
  const ANCHO = (x, y, z, tx, ty, tz, k = 1.16) => [tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k];
  // Lugar en la pantalla (px de 1080x1920) de TODAY y de las tres fallas, en el
  // plano cerca (C) y en el ancho (A): [x, y, ancho en px].
  // Ronda 13: B = con la tarjeta (a la izquierda de la tienda de hoy) y D =
  // TODAY sobre la tienda de hoy en el plano cerca del final (56.85).
  // Ronda 13 (pedido «que nada choque»: de 47.96 a 49.13 las fallas del plano
  // cerca pisaban el techo de la tienda de hoy, hasta 1488 px): en el plano
  // cerca TODAY mide 430 (antes 470) y las fallas 185 (antes 215), 20 px más arriba.
  // Ronda 14: con la tarjeta más alta, TODAY y sus fallas (B) bajan 41 y 34 px.
  const LAY = { hoyC: [540, 294, 430], hoyA: [290, 345, 400], insC: [[335, 462, 185], [540, 450, 185], [745, 462, 185]], insA: [[150, 520, 170], [315, 520, 170], [480, 520, 170]],
    hoyB: [195, 776, 270], insB: [[105, 884, 96], [197, 884, 96], [289, 884, 96]], hoyD: [270, 560, 300] };
  // Ronda 12 (auditor v12, 51.0: la estrella quedaba pegada a la meta, y la web
  // a 50 px del borde): las tres fallas del plano ancho un poco más chicas y
  // juntas (≥ 60 px del borde izquierdo, ~40 px de aire con la meta).
  const uX = (px) => (px - 540) / 396, uY = (py) => (960 - py) / 396, uW = (pw) => pw / 396;
  const gris = new THREE.Color("#a7a1b3"), crema = new THREE.Color("#f3e6d6");
  // Ronda 5: al crecer, el techo toma el dorado de la meta (se vuelve la meta).
  const techoHoy = new THREE.Color("#56468a"), techoMeta = new THREE.Color("#ffc93a");
  const W = new THREE.Vector3(), Q = new THREE.Quaternion();
  // Un punto fijo en la pantalla: a d unidades frente a la cámara alejada.
  const enPantalla = (d, x, y, v = new THREE.Vector3()) => v.set(x, y, -d).applyQuaternion(Q).add(W);
  // Ronda 13: dónde cae un punto del mundo en la pantalla (px de 1080x1920) y
  // cuántos px mide ahí una unidad, con la cámara final (camF).
  const camF = new THREE.PerspectiveCamera(), vP = new THREE.Vector3();
  const aPantalla = (v) => {
    const d = -vP.copy(v).applyMatrix4(camF.matrixWorldInverse).z;
    vP.copy(v).project(camF);
    return [(vP.x + 1) * 540, (1 - vP.y) * 960, (1920 * camF.zoom) / (2 * d * Math.tan(THREE.MathUtils.degToRad(camF.fov / 2)))];
  };
  function update(t) {
    // Cámara primero (lo que va fijo en la pantalla la usa).
    // Ronda 7: caída de 0.3 s (antes 0.17) y la cámara baja menos: el golpe no
    // salta entre dos cuadros.
    const caida = (k) => k * k;
    // Ronda 8: primero un plano cerca de la tienda de hoy (centrada, con TODAY
    // y sus fallas grandes, 47.0 a 48.85) y en 1.0 s se abre al plano ancho
    // con la meta (48.85 a 49.85), mientras la meta sube.
    const cp = key(t, [[T.drop, [0, 3.6, 12.0]], [T.slam, [0, 3.4, 11.5], caida], [46.95, [0, 3.6, 11.0], E.inOutSine],
      [47.7, CERCA[0], E.inOut], [L0, CERCA[2], E.inOutSine], [L1, ANCHO(0.1, 6.4, 9.4, 0, -0.45, -1.7), E.inOut], [52.05, ANCHO(0.2, 6.45, 9.35, 0.05, -0.45, -1.72), E.inOutSine], [53.05, PLANO[0], E.inOut], [55.95, PLANO[0], E.inOutSine],
      [56.85, [0.3, 6.1, 9.0], E.inOut], [58.6, [0.35, 6.0, 8.9], E.inOutSine]]);
    // Ronda 7: la mira 0.5 más abajo al principio: el $99 y la onda del golpe
    // quedan ~100 px más arriba, fuera de la franja del subtítulo (y 1050–1200).
    const tg = key(t, [[T.drop, [0, 0.1, 0]], [T.slam, [0, -0.3, 0], caida], [46.95, [0, 0.0, -0.2], E.inOutSine],
      [47.7, CERCA[1], E.inOut], [L0, CERCA[3], E.inOutSine], [L1, [0, -0.45, -1.7], E.inOut], [52.05, [0.05, -0.45, -1.72], E.inOutSine], [53.05, PLANO[1], E.inOut], [55.95, PLANO[1], E.inOutSine],
      [56.85, [0.2, -0.4, -1.9], E.inOut], [58.6, [0.25, -0.38, -2.0], E.inOutSine]]);
    // Ronda 7: sin temblor aleatorio (cambiaba todo el cuadro de uno al
    // siguiente): un rebote vertical suave que se apaga.
    const rebote = (t0, amp, dur) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? 0 : -amp * Math.sin(k * Math.PI * 3) * (1 - k) * (1 - k); };
    const sx = 0, sy = rebote(T.slam, 0.09, 0.6), sx2 = 0, sy2 = rebote(V.crecer, 0.06, 0.5);
    // Ronda 5: mientras la tienda recorre la curva del camino (que se abre a
    // la derecha), la cámara la acompaña hacia la derecha y vuelve: antes la
    // tienda y su dueña se salían por el borde derecho (57.0 a 57.2).
    // Ronda 10 (auditor v10, 58.4: la dueña que celebra quedaba cortada por el
    // borde derecho): la cámara ya no vuelve del todo, se queda PAN_FIN a la
    // derecha y la tienda y la dueña quedan dentro de x < 1020 hasta el corte.
    const PAN_FIN = 0.75;
    const pan = seg(t, 56.65, 57.05, E.inOut) * (1.25 - (1.25 - PAN_FIN) * seg(t, 57.3, 57.85, E.inOut));
    const tgv = new THREE.Vector3(tg[0] + pan, tg[1], tg[2]);
    W.set(cp[0] + pan + sx + sx2, cp[1] + sy + sy2, cp[2]);
    // Se pone más cerca: main.js la aleja DOLLY veces y queda en W.
    camera.position.copy(W).sub(tgv).divideScalar(DOLLY).add(tgv);
    camera.lookAt(tgv);
    camera.fov = 44;
    // Ronda 11 (auditor v11, 58.3–58.6: con el zoom del corte a 58.6 el techo
    // de la tienda entraba en los 220 px de arriba y la estrella se cortaba en
    // el borde): el corte (escenas.js, modo 4, 58.375 a 58.825) agranda este
    // cuadro 1 + 0.9·e veces desde el centro. Aquí la cámara se abre lo mismo
    // (zoom < 1) a partir de 1.05: el cuadro crece como mucho 1.05 veces (el
    // contenido aguanta 1.069 sin salir de y 220 ni de x 60–1020) y el corte se
    // lee por el desenfoque y el fundido.
    const kC = clamp((t - 58.375) / 0.45), eC = kC * kC * (3 - 2 * kC), sC = 1 + 0.9 * eC;
    // (el desenfoque radial del corte también estira hacia afuera hasta
    // 1 / (1 − 0.35·e) veces: también se compensa)
    camera.zoom = Math.min(1, (1.05 * (1 - 0.35 * eC)) / sC);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    Q.copy(camera.quaternion);
    // Ronda 5: mientras la tarjeta del plan está arriba, el camino y la meta se
    // apagan (asomaban por la derecha y por debajo de la tarjeta).
    // Ronda 7: vuelven mientras la tarjeta se funde (56.0 a 56.75).
    // Ronda 9: solo el halo de la meta se apaga; el camino y STRATEGY se quedan.
    const oculta = seg(t, V.adentro + 0.05, V.adentro + 0.6) * (1 - seg(t, 56.3, 57.0, E.inOutSine));

    // $99 cae, golpea (sobre la línea del subtítulo) y sube a ser el encabezado.
    const dk = seg(t, T.drop, T.slam, caida);
    const squash = t > T.slam ? 1 - Math.sin(clamp((t - T.slam) / 0.4) * Math.PI) * 0.12 : 1;
    // Ronda 5: el $99 grande ya no se apaga: en 0.55 s se encoge y vuela a su
    // lugar en la etiqueta fija de abajo (y≈1340 px, debajo de los subtítulos)
    // y «DIAGNOSTIC» entra con él. La lupa sale después.
    // Ronda 9: había dos «$99» a la vez (46.9–47.2). El grande se encoge y se
    // va del todo (46.8 a 47.35) y recién entonces crece el chico (47.4 a 48.0).
    // Ronda 13 (auditor v13, 46.9–47.4: el grande se encogía hasta desaparecer
    // y otro chico brotaba junto a DIAGNOSTIC): el MISMO $99 viaja en 0.7 s
    // (46.8 a 47.5) hasta su lugar en la etiqueta, achicándose y girando de
    // frente a la cámara; al llegar queda igual que la copia chica, que lo
    // releva en el mismo cuadro (misma posición, giro y escala).
    // Ronda 14 (auditor v14, 47.1–47.3: al bajar a la etiqueta, el «$99»
    // pasaba por debajo del subtítulo «I'll evaluate where», que le tapaba la
    // mitad): la franja del subtítulo (y 1040–1210) tiene texto todo el tiempo
    // desde 45.01, así que ningún «$99» la cruza. El grande baja hacia la
    // etiqueta (abajo a la izquierda) achicándose y se apaga ANTES de la franja
    // (46.8 a 47.2, borde de abajo en y ≤ 1020), y el chico crece en su lugar
    // de la etiqueta, justo debajo, mientras tanto (46.95 a 47.35): se lee
    // como el mismo «$99» que pasa a su fila. Así el centro queda libre desde
    // 47.0 para la tienda de hoy, que entra grande (ver ak).
    const vuelo = seg(t, T.up - 0.02, T.up + 0.33, E.inOut);
    // Ronda 3: la etiqueta «$99 DIAGNOSTIC» se va justo antes de que salga la
    // tarjeta del plan mensual (52.2). Así tampoco queda encima de la cortina de 58.6.
    // Ronda 7: se encoge y sale en 0.65 s (antes 0.5 con E.in: el cambio se
    // veía en menos de 0.4 s), antes de que entre la fila de insignias (52.14).
    // Ronda 8: se van antes (50.45 a 51.0) y en su lugar entra STRATEGY, grande.
    const fuera = seg(t, 50.45, 51.0, E.inOutSine);
    const esc = lerp(1, 0, vuelo * vuelo * (3 - 2 * vuelo) * 0.35 + 0.65 * vuelo * vuelo); // se achica hasta 0 al llegar a PRECIO_FIN
    // Ronda 6: el $99 nace en 0.5 s (antes 0.28).
    const pop = seg(t, T.pop - 0.15, T.pop + 0.35, E.outBack), sube = seg(t, T.pop + 0.1, T.drop, E.out);
    // Ronda 7: arranca más abajo (2.35 en vez de 3.0): con la mira más baja
    // el $99 entraba en los 220 px de arriba.
    const pSlam = new THREE.Vector3(0, lerp(2.35 + sube * 0.25, 1.2, dk), 0.4);
    price.position.copy(pSlam); price.rotation.set(lerp(-0.4, 0, dk) - sube * 0.1 * (1 - dk), Math.sin(t * 1.3) * 0.1 * seg(t, T.slam, T.slam + 0.6, E.inOutSine) - (1 - pop) * 1.4, 0);
    enPantalla(6, uX(PRECIO_FIN[0]), uY(PRECIO_FIN[1]), pChico);
    price.position.lerp(pChico, vuelo);
    if (vuelo > 0) { qP.setFromEuler(price.rotation); price.quaternion.copy(qP.slerp(Q, vuelo)); }
    const escPop = Math.max(0.001, pop);
    price.scale.set((Math.max(0.001, esc) * escPop) / Math.sqrt(squash), Math.max(0.001, esc) * escPop * squash, Math.max(0.001, esc) * escPop);
    price.visible = vuelo < 1;
    // El chico: releva al grande cuando llega (y≈1380 px, debajo del subtítulo).
    const chico = seg(t, T.up + 0.15, T.up + 0.6, E.out) * (1 - fuera);
    enPantalla(6, -0.69, -1.07, price2.position); price2.quaternion.copy(Q);
    price2.scale.setScalar(Math.max(0.001, 0.2 * chico)); price2.visible = chico > 0.005;
    price2.traverse((o) => { o.castShadow = false; });
    // Ronda 6: «DIAGNOSTIC» entra con el golpe del $99 (45.55), centrado debajo
    // del subtítulo (antes la mitad de abajo quedaba vacía hasta 46.9); cuando
    // el $99 baja a la etiqueta, se corre a la derecha para hacerle lugar.
    const ek0 = seg(t, T.slam - 0.05, T.slam + 0.55, E.out) * (1 - fuera);
    evalP.visible = ek0 > 0.001;
    enPantalla(6, lerp(0, 0.42, seg(t, T.up - 0.05, T.up + 0.35, E.inOut)), -1.07, evalP.position); evalP.scale.set(1.28 * ek0, 1.28 * 0.293 * ek0, 1);
    const sk = clamp((t - T.slam) / 0.6);
    shock.visible = t > T.slam && sk < 1; shock.position.set(0, 0.06, 0.4); shock.scale.setScalar(0.5 + E.out(sk) * 1.15); shock.material.opacity = Math.sin(Math.min(1, sk * 2.5) * Math.PI / 2) * (1 - sk) * 0.5;
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => { const k = clamp((t - T.slam - s[3] * 0.2) / 1.0); const a = s[0] * Math.PI * 2; ps.setXYZ(i, Math.cos(a) * (1 + k * 2.4), 0.3 + s[1] * 2.2 * Math.sin(k * Math.PI), 0.4 + Math.sin(a) * (1 + k * 1.4)); });
    ps.needsUpdate = true; sp.material.opacity = t > T.slam ? 0.8 * (1 - clamp((t - T.slam - 0.6) / 0.6)) : 0;

    // La tienda de hoy aparece apagada y gris; al final recorre el camino y se vuelve la meta.
    // Ronda 7: crece en 0.7 s, suave, con un asentamiento chico al final
    // (antes 0.5 s con rebote: se veía aparecer en menos de 0.4 s).
    // Ronda 13: crece de 47.25 a 47.95 (antes 47.0 a 47.7), cuando el $99 que
    // viaja a la etiqueta ya pasó por el centro (no se pisan).
    // Ronda 14 (auditor v14, 47.3–47.7: el cuadro quedaba casi vacío con una
    // tiendita de ~25 px): el «$99» ya no pasa por el centro, así que la tienda
    // entra antes y rápido (47.0 a 47.5, E.out: a la mitad de su tamaño en
    // 47.1) con el mismo asentamiento chico al final.
    const ak = seg(t, 47.05, 47.55, E.out) * (1 + Math.sin(clamp((t - 47.55) / 0.35) * Math.PI) * 0.04);
    const viaje = seg(t, V.ayudar, V.crecer - 0.05, E.inOut);
    const crece = seg(t, V.crecer - 0.35, V.crecer + 0.2, E.outBack);
    if (viaje > 0 && viaje < 1) tienda.position.copy(viajeCurva.getPointAt(clamp(viaje * 0.999))); else tienda.position.copy(viaje >= 1 ? P1 : P0);
    const hop = Math.abs(Math.sin(viaje * Math.PI * 4)) * 0.22 * (viaje > 0 && viaje < 1 ? 1 : 0);
    tienda.position.y = hop;
    tienda.rotation.y = lerp(0.3, -0.2, viaje);
    // Ronda 13: mientras está la tarjeta la tienda de hoy se achica un poco
    // (0.88) para que la meta se lea claramente más grande (alto 1.5 veces).
    const fHoy = lerp(1, 0.88, seg(t, V.adentro, V.adentro + 0.9, E.inOut) * (1 - seg(t, 55.95, 56.85, E.inOut)));
    tienda.scale.setScalar(Math.max(0.001, ak * lerp(S0, 0.95, crece) * fHoy));
    tienda.visible = ak > 0.001;
    piso2.visible = crece > 0.05; piso2.scale.setScalar(Math.max(0.001, crece));
    M.pared.color.copy(gris).lerp(crema, crece);
    M.techo.color.copy(techoHoy).lerp(techoMeta, crece);
    M.toldo.color.setRGB(lerp(0.6, 1, crece), lerp(0.58, 1, crece), lerp(0.64, 1, crece));
    M.vitrina.emissiveIntensity = lerp(0, 0.7, crece);
    M.letrero.emissiveIntensity = lerp(0, 0.2, crece);
    tienda.userData.toldo.rotation.x = 0.35 + (viaje > 0 && viaje < 1 ? Math.sin(t * 14) * 0.06 : 0);
    // La dueña: preocupada mientras la revisan, señala la meta, se agarra en el viaje y celebra.
    // Ronda 6: cada gesto de brazos dura 0.5 s o más (antes 0.3 a 0.4).
    const preoc = seg(t, V.negocio - 0.25, V.negocio + 0.25, E.inOut) * (1 - seg(t, V.donde - 0.3, V.donde + 0.2, E.inOut));
    const senala = seg(t, V.donde - 0.1, V.debe, E.inOut) * (1 - seg(t, V.estrategia2, V.estrategia2 + 0.5, E.inOut));
    const agarra = seg(t, V.ayudar - 0.15, V.ayudar + 0.1) * (1 - seg(t, V.crecer - 0.2, V.crecer));
    const celebra = seg(t, V.crecer - 0.15, V.crecer + 0.35, E.outBack);
    const brinca = celebra > 0 ? Math.abs(Math.sin((t - V.crecer) * 7)) * 0.12 * (1 - seg(t, 58.2, 58.6)) : 0;
    duena.rotation.y = -0.2 + senala * -0.7;
    duena.pose({
      shRx: -preoc * 2.4 - senala * 1.6 - agarra * 0.5 - celebra * 2.8, elR: -0.3 - preoc * 1.6 - agarra * 0.6, shRz: 0.12 + celebra * 0.3,
      shLx: -agarra * 0.5 - celebra * 2.8 + Math.sin(t * 2) * 0.05, elL: -0.3 - agarra * 0.6, shLz: 0.12 + celebra * 0.3,
      nod: preoc * 0.15 - senala * 0.25, look: preoc * Math.sin(t * 3) * 0.2, cock: preoc * 0.15,
      knL: agarra * 0.3, knR: agarra * 0.3, hipL: -agarra * 0.25, hipR: -agarra * 0.25, y: brinca - agarra * 0.04,
      blink: blinkAt(t, 4), brow: preoc * 0.05 - celebra * 0.02, smile: 1 - preoc * 0.6 + celebra * 0.5, smileW: 1 - preoc * 0.3,
    });

    // Sombras de contacto en el piso: siguen a la tienda (y a la dueña) y se
    // aclaran cuando la tienda brinca en el viaje.
    const altura = clamp(hop / 0.25);
    sombraTienda.visible = sombraDuena.visible = tienda.visible;
    sombraTienda.position.set(tienda.position.x + 0.05, 0.012, tienda.position.z + 0.1);
    sombraTienda.rotation.z = -tienda.rotation.y;
    sombraTienda.scale.setScalar(Math.max(0.001, tienda.scale.x / S0) * (1 - altura * 0.15));
    sombraTienda.material.opacity = 0.85 * (1 - altura * 0.45);
    tienda.updateMatrixWorld(true); duena.getWorldPosition(pD);
    sombraDuena.position.set(pD.x, 0.014, pD.z);
    sombraDuena.scale.setScalar(Math.max(0.001, tienda.scale.x / S0));
    sombraDuena.material.opacity = 0.95 * (1 - altura * 0.5);

    // Lupa: entra con «evaluate», revisa la tienda y se va con «where it should be».
    // Ronda 11 (auditor v11, 48.0: el aro cortaba el letrero y se leía «OF N»):
    // la lupa queda centrada sobre el letrero OPEN, en la línea de la cámara,
    // 1.65 más cerca que la tienda, y solo se mece un poco (≤ 0.04): la palabra
    // entera queda siempre dentro del vidrio. Entra y sale con un fundido de
    // 0.5 s mientras crece de 0.8 a 1 (nunca es tan chica que el aro corte la
    // palabra). El mango va hacia abajo a la derecha, más tendido, sin llegar
    // a la dueña ni a la franja del subtítulo.
    const lIn = seg(t, 47.5, 48.0, E.out), lOut = seg(t, V.donde - 0.25, V.donde + 0.25, E.inOutSine);
    const lk = lIn * (1 - lOut);
    lupa.visible = lk > 0.001; lupa.scale.setScalar(0.8 + 0.2 * lk);
    lupaM.forEach((m, i) => { m.opacity = lupaOp[i] * lk; });
    const a = (t - V.evalua) * 2.2;
    letreroL.set(0, 1.45, 0.75); tienda.localToWorld(letreroL);
    haciaL.copy(letreroL).sub(W); const dL = haciaL.length();
    lupa.position.copy(W).addScaledVector(haciaL, (dL - 1.65) / dL);
    camRL.set(1, 0, 0).applyQuaternion(Q); camUL.set(0, 1, 0).applyQuaternion(Q);
    lupa.position.addScaledVector(camRL, Math.cos(a) * 0.035).addScaledVector(camUL, Math.sin(a * 1.3) * 0.025);
    lupa.lookAt(W); lupa.rotateZ(LUPA_Z);
    // Cámara final (con el dolly de main.js ya aplicado) para medir en la pantalla.
    camF.position.copy(W); camF.quaternion.copy(Q); camF.fov = camera.fov; camF.aspect = camera.aspect; camF.zoom = camera.zoom;
    camF.updateProjectionMatrix(); camF.updateMatrixWorld();
    // Insignias de la evaluación (las fallas de hoy).
    // Ronda 8: fijas en la pantalla, del lugar del plano cerca al del ancho
    // con la misma curva que la cámara (antes iban en el mundo y salían chicas).
    // Ronda 13 (auditor v13, 52.2–52.9: TODAY y las fallas se iban y el cuadro
    // quedaba vacío): ya no se van con «inside». Con la tarjeta pasan a la
    // izquierda de la tienda de hoy (B, con la misma curva que la cámara) y,
    // cuando la tarjeta ya bajó, las mismas fallas bajan a la fila de abajo
    // (56.0 a 56.6, cuando STRATEGY ya se fue) y siguen ahí como la fila que se
    // voltea a ✓ con «scale». TODAY sube encima de la tienda de hoy en el plano
    // cerca y se funde cuando la tienda empieza a viajar.
    const lay = seg(t, L0, L1, E.inOut), layB = seg(t, V.adentro, V.adentro + 0.9, E.inOut), layD = seg(t, 55.95, 56.85, E.inOut);
    const fueraIns = seg(t, 55.5, 55.95, E.inOutSine); // se van antes de que la cámara se acerque (la tienda de hoy crece hacia ellas)
    // Las fallas (y TODAY, que va encima de ellas) van primero a la izquierda y
    // después bajan: así no cruzan la tienda de hoy, que en el mismo tiempo se
    // corre a la derecha y baja.
    const layBx = seg(t, V.adentro, V.adentro + 0.55, E.inOut), layBy = seg(t, V.adentro + 0.35, V.adentro + 0.9, E.inOut);
    const p3i = (A, B, C) => [lerp(lerp(A[0], B[0], lay), C[0], layBx), lerp(lerp(A[1], B[1], lay), C[1], layBy), lerp(lerp(A[2], B[2], lay), C[2], layBx)];
    insignias.forEach((s, i) => {
      const k = seg(t, tIns[i], tIns[i] + 0.5, E.outBack) * (1 - fueraIns);
      s.visible = k > 0.001;
      const [x0, y0, w0] = p3i(LAY.insC[i], LAY.insA[i], LAY.insB[i]);
      enPantalla(6, uX(x0), uY(y0) + Math.sin(t * 2 + i) * 0.012, s.position);
      s.scale.setScalar(Math.max(0.001, k) * uW(w0));
    });
    const hk = seg(t, V.hoy - 0.3, V.hoy + 0.2, E.outBack) * (1 - seg(t, 56.75, 57.25, E.inOutSine));
    // La fila de abajo: las mismas fallas, que llegan bajando, y se voltean a ✓ con «scale».
    filaMal.forEach((s, i) => {
      // Ronda 9: entran cuando se va STRATEGY, en su lugar.
      const entra = seg(t, 56.5 + i * 0.1, 57.0 + i * 0.1, E.outBack);
      // Ronda 6: la vuelta de cada insignia dura 0.5 s (antes 0.3).
      const giro = seg(t, V.crecer - 0.45 + i * 0.12, V.crecer + 0.05 + i * 0.12, E.inOut);
      // giro de moneda: la falla se angosta hasta 0 y del otro lado sale el ✓
      const ka = entra * Math.max(0, 1 - giro * 2), kb = Math.max(0, giro * 2 - 1);
      const tam = FILA.tam;
      enPantalla(FILA.d, FILA.x[i], FILA.y + Math.sin(t * 2 + i) * 0.008, s.position);
      s.visible = ka > 0.001; s.scale.set(Math.max(0.001, tam * ka), tam * Math.max(0.001, entra), 1);
      const b = filaBien[i];
      b.position.copy(s.position); b.visible = kb > 0.001; b.scale.set(Math.max(0.001, tam * kb), tam * (1 + Math.sin(kb * Math.PI) * 0.12), 1);
    });
    eHoy.visible = hk > 0.001;
    { const [x0, y0, w0] = p3i(LAY.hoyC, LAY.hoyA, LAY.hoyB), [dx, dy, dw] = LAY.hoyD, w = uW(lerp(w0, dw, layD));
      enPantalla(6, uX(lerp(x0, dx, layD)), uY(lerp(y0, dy, layD)), eHoy.position); eHoy.scale.set(w * hk, w * 0.293 * hk, 1); }

    // La meta: sube con «where it should be».
    const mk = seg(t, V.donde - 0.15, V.ser + 0.1, E.outBack);
    // Ronda 13 (auditor v13, 52.4–56.4: la meta se achicaba a una esquina y
    // quedaba más chica que la tienda de hoy; 56.2–56.4: se iba antes de que
    // llegara la tienda): la meta ya no se achica. Con «inside» avanza un poco
    // (P1 → P1B, 0.9 s, a su tamaño) para quedar a la derecha de la tarjeta,
    // y vuelve a P1 cuando la tarjeta ya bajó (55.95 a 56.6). Se queda sólida
    // mientras la tienda de hoy empieza a viajar y se funde en su halo (56.45 a
    // 56.9) antes de que la tienda le llegue a la silueta; la tienda crece ahí.
    const mueve = seg(t, V.adentro, V.adentro + 0.9, E.inOut) * (1 - seg(t, 55.95, 56.6, E.inOut));
    const vuelve = seg(t, 56.45, 56.9, E.inOutSine);
    meta.visible = mk > 0.001 && vuelve < 0.999;
    meta.position.set(lerp(P1.x, P1B.x, mueve), Math.sin(t * 1.6) * 0.04, lerp(P1.z, P1B.z, mueve));
    const sMeta0 = 0.95 * mk * lerp(1, 0.82 / 0.95, mueve), sMeta = sMeta0 * (1 - 0.12 * vuelve);
    meta.scale.setScalar(Math.max(0.001, sMeta));
    meta.traverse((o) => { if (o.isMesh) o.castShadow = vuelve < 0.5; });
    meta.userData.fade(1 - vuelve);
    haz.position.set(meta.position.x, 2.2, meta.position.z - 0.6);
    haz.visible = mk > 0.001; haz.material.opacity = HAZ[0] * mk * (1 - crece * 0.6) * (1 - oculta); haz.scale.set(HAZ[1], Math.max(0.001, mk) * HAZ[2], 1);
    // GOAL. Ronda 10 (auditor v10, 58.0–58.4): la salida es un fundido de 0.55 s
    // con la etiqueta a su tamaño; solo la entrada crece.
    // Ronda 13 (auditor v13, 52.2–52.9 y 56.0–56.6: GOAL se iba en los dos
    // cambios): GOAL entra con «should be» y no se va hasta el final. Va
    // encima del techo de la meta (se mide en la pantalla) mientras está la
    // meta; cuando la tarjeta ya bajó, viaja (55.95 a 56.75) a su lugar fijo
    // arriba a la izquierda (ronda 9: GOAL2, al lado del halo, así la tienda
    // crece a su derecha sin que la etiqueta le quede encima) y se funde
    // antes de la cortina (57.8 a 58.35).
    // Ronda 14 (auditor v14, 56.3–58.0: GOAL quedaba arriba a la izquierda,
    // lejos de la tienda que llegaba a la meta, y parecía nombrar a la tienda
    // de hoy): GOAL ya no viaja a GOAL2. Va siempre encima del techo de la
    // meta y se apaga con ella (56.1 a 56.48, la meta se funde de 56.45 a
    // 56.9): con la cámara cerca del final, encima del techo ya no hay lugar
    // fuera de los 220 px de arriba. Con la tarjeta mide ≤ 220 px (x ≤ 960).
    const gIn = seg(t, V.ser - 0.25, V.ser + 0.25, E.outBack), gOut = seg(t, 56.1, 56.48, E.inOutSine);
    eMeta.visible = gIn > 0.001 && gOut < 0.999;
    eMeta.material.opacity = 1 - gOut;
    {
      pMeta.set(meta.position.x + GOALP[0], GOALP[1] * (sMeta0 / 0.95) + (1 - mk) * 0.6, meta.position.z + GOALP[2]);
      const [ax, ay, ppu] = aPantalla(pMeta), aw = Math.min(GOALP[3] * ppu, lerp(lerp(1000, 220, layB), 320, layD));
      const w = uW(aw);
      enPantalla(6, uX(Math.min(ax, 952 - aw / 2)), uY(Math.max(ay, 232 + aw * 0.146)), eMeta.position); // nunca en los 220 px de arriba ni en x > 960
      eMeta.scale.set(w * gIn, w * 0.292 * gIn, 1);
    }

    // La estrategia: el camino se dibuja y aparece la palabra.
    const ck = seg(t, T_CAM[0], T_CAM[1], E.inOut);
    // Ronda 12: el final del camino sigue a la meta (RUTA_F ↔ RUTA_M).
    formaRuta(mueve); // ronda 13: el final del camino sigue a la meta (P1 ↔ P1B)
    // Ronda 9: el camino no se apaga mientras está la tarjeta (sale de él). Las
    // paradas se van cuando la tarjeta ya bajó (56.4 a 56.9), antes de que la
    // tienda pase por encima.
    camino.reveal(ck); camino.opacidad(1);
    const sinParadas = 1 - seg(t, 56.4, 56.9, E.inOut);
    // La parada se agranda un poco mientras la tarjeta sale de ella.
    // Ronda 13: el rayo sube de 52.75 a 53.1 y baja de 56.0 a 56.3; la tarjeta
    // se abre de 53.0 a 53.5 y se cierra de 55.6 a 56.05.
    const rayo = seg(t, 52.75, 53.1, E.out) * (1 - seg(t, 56.0, 56.3, E.inOut));
    const pkBase = seg(t, 53.0, 53.5, E.out) * (1 - seg(t, 55.6, 56.05, E.inOutSine));
    paradas.forEach((d, i) => { d.position.copy(curva.getPointAt(U_PARADAS[i])); d.position.y = 0.035; const k = seg(t, tLlega[i], tLlega[i] + 0.5, E.outBack) * sinParadas * (i === PARADA ? 1 + 0.35 * rayo : 1); d.scale.setScalar(Math.max(0.001, k)); d.visible = k > 0.001; });
    camino.flujo(t);
    // Ronda 8: STRATEGY ya no va chica dentro de la curva del camino: entra
    // grande (520 px, letra de ~50 px) debajo del subtítulo, en el lugar que
    // deja «$99 DIAGNOSTIC» (el diagnóstico de $99 ES la estrategia), y se va
    // con «inside» antes de que entre la fila de fallas.
    // Ronda 9: STRATEGY se queda mientras está la tarjeta (el plan va dentro de
    // la estrategia) y se va de 56.0 a 56.5, antes de que entre la fila de fallas.
    const ek = seg(t, 51.0, 51.55, E.outBack) * (1 - seg(t, 56.0, 56.5, E.inOutSine));
    estrategia.visible = ek > 0.001;
    enPantalla(6, ESTR[0], ESTR[1] + Math.sin(t * 2.1) * 0.006, estrategia.position);
    estrategia.scale.set(ESTR[2] * ek, ESTR[2] * 0.293 * ek, 1);

    // Plan mensual: sale de una parada del camino («inside that strategy»).
    // Fijo en la pantalla: 880 px de ancho, de y≈253 a y≈1026 (sobre el
    // subtítulo y fuera de los 220 px de arriba). Completo (con las monedas)
    // desde 54.8 hasta 56.45: 1.65 s antes de irse.
    const dP = 4.2, uP = 1920 / (2 * dP * Math.tan(THREE.MathUtils.degToRad(44 / 2)));
    const sP = TARJ[2] / uP / CW, xP = (TARJ[0] - 540) / uP, yP = (960 - TARJ[1]) / uP;
    // Sin rebote (E.out): con outBack la tarjeta crecía 1.2 veces en 52.8 y
    // entraba en los 220 px de arriba y en el subtítulo. Un pulso chico la
    // asienta al llegar.
    // Ronda 6: al irse se encoge en su lugar de la pantalla (antes volvía a la
    // parada del camino y pasaba por encima de la tienda de hoy, 56.7).
    // Ronda 7: al irse se funde en 0.75 s y se encoge solo un poco (antes se
    // encogía en 0.5 s y la tienda y el camino de debajo aparecían de un
    // cuadro al siguiente, 56.5): lo de detrás se ve a través, poco a poco.
    // Ronda 8: sin transparencias (la meta quedaba fantasma detrás de la
    // tarjeta en 52.0–52.6 y al irse la tarjeta dejaba ver la tienda y el
    // camino a través, 56.0–56.5). La tarjeta entra cuando la meta ya se fue
    // (52.7, la meta termina de irse en 52.64) y sale encogiéndose opaca en
    // 0.6 s: lo de detrás aparece por sus bordes, nunca a través de ella.
    // Ronda 9: sale de una parada del camino (52.55 a 53.25), sube
    // hasta su lugar encima del camino y al final baja encogiéndose a la misma
    // parada (55.9 a 56.5): nunca pasa sobre la tienda de hoy.
    // Ronda 12: baja antes (55.7 a 56.25), así ya se fue cuando la cámara
    // vuelve a acercarse y la tienda de hoy crece en la pantalla.
    const pk = pkBase, planOp = 1;
    plan.visible = pk > 0.001;
    // Fija en la pantalla (siempre a dP de la cámara): crece desde ANCLA.
    const xA = (ANCLA[0] - 540) / uP, yA = (960 - ANCLA[1]) / uP;
    enPantalla(dP, lerp(xA, xP, pk), lerp(yA, yP, pk), plan.position);
    plan.scale.setScalar(Math.max(0.001, pk * sP));
    for (const m of planMats) m.opacity = planOp;
    plan.quaternion.copy(Q);
    // Poste: de la parada (un poco arriba del disco) a ANCLA; sube con «rayo».
    poste.visible = rayo > 0.02;
    if (poste.visible) {
      pA.copy(paradas[PARADA].position); pA.y = 0.08;
      enPantalla(dP, xA, yA, pB); pB.lerp(pA, 1 - rayo);
      vista.copy(pB).sub(pA); lado.set(0, 0, -1).applyQuaternion(Q).cross(vista).normalize();
      const ancho = (p) => 7 * (2 * p.distanceTo(W) * Math.tan(THREE.MathUtils.degToRad(22))) / 1920; // 14 px de ancho
      const a = posteGeo.attributes.position, wa = ancho(pA), wb = ancho(pB);
      a.setXYZ(0, pA.x - lado.x * wa, pA.y - lado.y * wa, pA.z - lado.z * wa); a.setXYZ(1, pA.x + lado.x * wa, pA.y + lado.y * wa, pA.z + lado.z * wa);
      a.setXYZ(2, pB.x - lado.x * wb, pB.y - lado.y * wb, pB.z - lado.z * wb); a.setXYZ(3, pB.x + lado.x * wb, pB.y + lado.y * wb, pB.z + lado.z * wb);
      a.needsUpdate = true; poste.material.opacity = 0.9 * clamp(rayo * 3);
    }
    // «with»: se enciende With ads (derecha); «without»: Without ads
    // (izquierda); «paid ads budget»: otra vez With ads, hasta que se va.
    // Ronda 6: los marcos cambian de columna con fundidos de 0.4 s.
    marcos[1].material.opacity = planOp * Math.max(seg(t, V.con - 0.15, V.con + 0.25) * (1 - seg(t, V.sin - 0.15, V.sin + 0.25)), seg(t, V.paid - 0.15, V.paid + 0.25));
    marcos[0].material.opacity = planOp * seg(t, V.sin - 0.15, V.sin + 0.25) * (1 - seg(t, V.paid - 0.15, V.paid + 0.25));
    const pulso = (tt) => 1 + Math.sin(clamp((t - tt) / 0.35) * Math.PI) * 0.015; // ronda 14: 0.015 (antes 0.025), no llega a la meta
    plan.scale.multiplyScalar(pulso(V.estrategia2 + 0.3) * pulso(V.con) * pulso(V.sin) * pulso(V.paid));
    // Monedas: caen una tras otra en With ads con «with» (54.25 a 54.8) y
    // brincan otra vez con «paid ads budget».
    monedas.forEach((c, i) => {
      const t0 = V.con - 0.15 + i * 0.08;
      // Ronda 6: cada moneda cae en 0.5 s y da media vuelta que acelera y frena.
      const k = seg(t, t0, t0 + 0.5, E.outBack), caeK = seg(t, t0, t0 + 0.5, E.inOut);
      // Ronda 4: más chicas y más arriba (pisaban el borde naranja de abajo).
      // Ronda 9: 40 px más abajo (la tarjeta creció): ≥ 20 px de aire bajo «Meta/Google».
      // Ronda 10: 2x2 a la izquierda de «Ad budget… / paid to…» (≥ 25 px de
      // aire con la letra y con el borde de la caja).
      const [mx, my] = px(MON.x[i], MON.y);
      const brinco = Math.sin(clamp((t - V.paid - i * 0.09) / 0.32) * Math.PI) * 0.05;
      c.visible = k > 0.001;
      c.position.set(mx, my + (1 - caeK) * 0.08 + brinco, 0.11);
      c.rotation.set(0.42, (1 - caeK) * Math.PI + Math.sin(clamp((t - V.paid - i * 0.09) / 0.32) * Math.PI) * 1.2 - 0.25, 0);
      c.scale.setScalar(Math.max(0.001, k * MON.s));
    });

    // Final: chispas alrededor de la meta cumplida.
    // Ronda 12 (auditor v12, 57.6: puntitos blancos sobre la vidriera, como
    // manchas): las chispas salen por los dos costados de la tienda (±30° del
    // eje x, desde 1.8 del centro a la izquierda y 2.4 a la derecha, por la
    // dueña: fuera de sus siluetas) y suben; doradas.
    const fp = finSp.geometry.attributes.position;
    finSp.userData.seeds.forEach((s, i) => { const k = clamp((t - V.crecer - s[3] * 0.3) / 1.0); const a2 = (s[0] < 0.5 ? 0 : Math.PI) + ((s[0] * 2) % 1 - 0.5) * 1.0; fp.setXYZ(i, P1.x + Math.cos(a2) * ((s[0] < 0.5 ? 2.4 : 1.8) + k * 0.8), 0.4 + s[1] * 2.3 * k, P1.z + Math.sin(a2) * (1.0 + k * 0.6)); });
    fp.needsUpdate = true; finSp.material.opacity = t > V.crecer ? 0.8 * (1 - clamp((t - V.crecer - 0.7) / 0.5)) : 0;
  }
  // Para medir siluetas en pantalla (herramienta de prueba; sin efecto en el video).
  if (globalThis.__dbgD) globalThis.__dbgD.diag = { THREE, scene, camera, tienda, duena, meta, camino, paradas, eMeta, estrategia, plan, poste, price, price2, evalP, insignias, filaMal, filaBien, finSp, eHoy, haz };
  return { scene, camera, update, bloom: 0.3, envI: 0.5 };
}
