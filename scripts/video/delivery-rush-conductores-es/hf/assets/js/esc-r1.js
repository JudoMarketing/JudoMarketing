// Escenas 1, 2 y 3 de «Delivery Rush: conductores» (agente A, 17 dic 2026).
//  gancho 0 a 2.86     «La app no pone tu precio. Lo negocias tú.»
//  mision 2.86 a 7.13  «Delivery Rush, en Miami-Dade. No solo paquetes: misiones.»
//  oferta 7.13 a 12.31 «El cliente pone su oferta. La aceptas, o mandas tu contraoferta, y el cliente elige.»
// Motion graphics en 3D de juguete: todo vive en el plano z = 0 frente a la
// cámara, donde 1 px de la pantalla (1080 × 1920) mide PXU unidades. Así cada
// pieza se ubica en píxeles: P(x, y) es el punto del plano que cae en el píxel
// (x, y). La acción va en y 560 a 1370, x 60 a 960 (brief de escenas).
// Textos de interfaz en canvas (Poppins de main.js), 36 px o más en pantalla,
// sin cifras de dinero: las cantidades son barras.
// Todo es función de t (segundos del video): determinista.
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, canvasTex, roundRect, stage, roundedRectShape } from "./kit.js";
import { auto } from "./drf-kit.js";

const PI = Math.PI;
const PXU = 0.01;
const FOV = 26;
const DIST = 9.6 / Math.tan(((FOV / 2) * PI) / 180); // a esta distancia, 1920 px = 19.2 unidades
const wx = (px) => (px - 540) * PXU, wy = (py) => (960 - py) * PXU;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const P = (px, py, z = 0) => V3(wx(px), wy(py), z);
const NAR = "#ff7a3d", NAR2 = "#e4571f", TINTA = "#17181c", CREMA = "#f4f1ec", GRIS = "#e4dfd7";
const tramo = (t, a, b) => clamp((t - a) / (b - a));
const outBack = (k, s = 1.70158) => { const c3 = s + 1; return 1 + c3 * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
// Escala que crece desde casi 0 (nunca 0 exacto: three no dibuja escala 0 bien).
const crece = (k, s = 1.4) => Math.max(0.001, k <= 0 ? 0 : outBack(clamp(k), s));

// ---------- base: luces, cámara y fondo ----------
function base(o = {}) {
  const { scene, camera, key: sol } = stage({
    top: "#202127", bottom: "#121317", keyColor: "#fff0de", key: 2.5, keyPos: [-5, 8, 14],
    rimColor: "#ffbf94", rim: 1.0, rimPos: [6, 3, -4], hemiTop: "#ffffff", hemiBottom: "#5a4a40", hemi: 0.95, shadowSize: 11, fov: FOV,
  });
  Object.assign(sol.shadow.camera, { near: 1, far: 50 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.radius = 6;
  // Todo vive cerca de z = 0 y la cámara está a ~42: near y far ajustados para
  // que el búfer de profundidad no haga rayas (la pantalla va a 4 mm del cuerpo).
  camera.near = 25; camera.far = 70; camera.updateProjectionMatrix();
  fondo(scene, o.zFondo ?? -1.6);
  return { scene, camera, sol };
}
// Pared de fondo carbón con brillo naranja y puntos; las sombras caen en ella.
function fondo(scene, zf) {
  const tex = canvasTex(720, 1280, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#26272d"); g.addColorStop(0.55, "#1b1c21"); g.addColorStop(1, "#111215");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = c.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, W * 0.72);
    r.addColorStop(0, "rgba(255,122,61,0.22)"); r.addColorStop(1, "rgba(255,122,61,0)");
    c.fillStyle = r; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,0.06)";
    for (let y = 14; y < H; y += 28) for (let x = 14; x < W; x += 28) { c.beginPath(); c.arc(x, y, 2, 0, 2 * PI); c.fill(); }
  });
  const k = ((DIST - zf) / DIST) * 1.3;
  const geo = new THREE.PlaneGeometry(10.8 * k, 19.2 * k);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.z = zf; scene.add(m);
  const sh = new THREE.Mesh(geo, new THREE.ShadowMaterial({ opacity: 0.5, color: "#000000" }));
  sh.position.z = zf + 0.02; sh.receiveShadow = true; scene.add(sh);
}
// Cámara de frente al plano z = 0 con un vaivén leve (da el 3D sin mover el encuadre).
function camara(camera, t, o = {}) {
  const k = o.k ?? 1, dx = (o.dx ?? 0.35) * Math.sin(t * 0.55 + (o.f ?? 0)), dy = (o.dy ?? 0.25) * Math.sin(t * 0.43 + 1.1 + (o.f ?? 0));
  camera.position.set(dx + (o.x ?? 0), dy + (o.y ?? 0), DIST * k);
  camera.lookAt(dx * 0.85 + (o.x ?? 0), dy * 0.85 + (o.y ?? 0), 0);
  camera.updateProjectionMatrix();
}

// ---------- textos en canvas ----------
function fuente(c, txt, size, maxW, peso = 700, min = 34) {
  let s = size; c.font = `${peso} ${s}px Poppins`;
  while (c.measureText(txt).width > maxW && s > min) { s -= 1; c.font = `${peso} ${s}px Poppins`; }
  return s;
}
// Plano con un canvas que se vuelve a pintar cuando cambia su estado
// (pintar(c, w, h, estado) dibuja en píxeles de pantalla; el canvas va al doble).
function lienzo(wpx, hpx, pintar, S = 2) {
  const cv = document.createElement("canvas"); cv.width = wpx * S; cv.height = hpx * S;
  const c = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wpx * PXU, hpx * PXU), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  let clave = null;
  m.userData.set = (st = {}) => {
    const k = JSON.stringify(st, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v));
    if (k === clave) return; clave = k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(S, 0, 0, S, 0, 0);
    pintar(c, wpx, hpx, st); tex.needsUpdate = true;
  };
  m.userData.set({});
  return m;
}

// ---------- teléfono vector ----------
// Cuerpo de juguete extruido con pantalla de canvas viva. Medidas en px de la
// pantalla (sw × sh). userData.px(u, v, dz) da el punto de mundo del píxel (u, v)
// de la pantalla (lo usan la mano y las burbujas).
function movil(o = {}) {
  const sw = o.sw ?? 360, sh = o.sh ?? 720, bz = 14;
  const bw = (sw + 2 * bz) * PXU, bh = (sh + 2 * bz) * PXU, bev = 0.05, dep = 0.22;
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(bw - 2 * bev, bh - 2 * bev, 0.4), { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 14 });
  geo.translate(0, 0, -dep / 2);
  g.add(mesh(geo, mat(o.color ?? "#2a2c33", { r: 0.45 })));
  const zf = dep / 2 + bev;
  g.add(at(mesh(G.box(0.06, 0.62, 0.12, 0.025), mat(o.boton ?? NAR, { r: 0.5 })), bw / 2 - 0.012, bh * 0.2, 0));
  g.add(at(mesh(G.box(0.06, 0.36, 0.12, 0.025), mat(o.boton ?? NAR, { r: 0.5 })), bw / 2 - 0.012, bh * 0.07, 0));
  const scr = lienzo(sw, sh, (c, W, H, st) => {
    c.save(); roundRect(c, 0, 0, W, H, 34); c.clip();
    c.fillStyle = CREMA; c.fillRect(0, 0, W, H);
    o.pintar(c, W, H, st);
    c.restore();
  });
  scr.position.z = zf + 0.004; g.add(scr);
  const px = (u, v, dz = 0) => { g.updateMatrixWorld(true); return g.localToWorld(V3((u - sw / 2) * PXU, (sh / 2 - v) * PXU, zf + dz)); };
  g.userData = { scr, set: scr.userData.set, px, sw, sh, zf, bw, bh };
  return g;
}
// Barra de estado sin números (señal y batería) y cabecera oscura de la app.
function cabecera(c, W, titulo, o = {}) {
  c.fillStyle = "#17181c"; c.fillRect(0, 0, W, 120);
  c.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 4; i++) c.fillRect(30 + i * 9, 30 - i * 4, 6, 8 + i * 4);
  roundRect(c, W - 66, 22, 34, 16, 4); c.fill(); c.fillRect(W - 31, 27, 3, 6);
  c.fillStyle = "#17181c"; roundRect(c, W - 63, 25, 28, 10, 3); c.fill();
  c.fillStyle = "#7be08a"; roundRect(c, W - 62, 26, 20, 8, 2); c.fill();
  c.fillStyle = "#000"; roundRect(c, W / 2 - 44, 14, 88, 26, 13); c.fill(); // cámara
  // Avatar o logo y título.
  c.fillStyle = o.color ?? NAR; c.beginPath(); c.arc(48, 84, 24, 0, 2 * PI); c.fill();
  if (o.persona) persona(c, 48, 84, 24, "#fff");
  else { c.fillStyle = "#fff"; c.font = "700 21px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", 48, 86); }
  c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle";
  fuente(c, titulo, 38, W - 110); c.fillText(titulo, 86, 86);
}
// Silueta de persona dentro de un círculo (avatar).
function persona(c, x, y, r, color) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.clip();
  c.fillStyle = color; c.beginPath(); c.arc(x, y - r * 0.22, r * 0.36, 0, 2 * PI); c.fill();
  c.beginPath(); c.ellipse(x, y + r * 0.78, r * 0.68, r * 0.5, 0, 0, 2 * PI); c.fill();
  c.restore();
}
// Ruta A → B en miniatura (icono de la tarjeta).
function rutaMini(c, x0, x1, y) {
  c.strokeStyle = "#b9b2a7"; c.lineWidth = 5; c.setLineDash([2, 12]); c.lineCap = "round";
  c.beginPath(); c.moveTo(x0 + 22, y); c.lineTo(x1 - 22, y); c.stroke(); c.setLineDash([]);
  c.fillStyle = TINTA; c.beginPath(); c.arc(x0, y, 17, 0, 2 * PI); c.fill();
  c.fillStyle = NAR; c.beginPath(); c.arc(x1, y, 17, 0, 2 * PI); c.fill();
  c.fillStyle = "#fff"; c.font = "700 20px Poppins"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("A", x0, y + 1); c.fillText("B", x1, y + 1);
}
// Moneda + barra de precio (sin cifras). v 0..1, brillo 0..1, asa 0..1.
function barraPrecio(c, x, y, w, v, o = {}) {
  c.fillStyle = o.moneda ?? NAR; c.beginPath(); c.arc(x + 22, y + 18, 22, 0, 2 * PI); c.fill();
  c.fillStyle = "#fff"; c.font = "700 27px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", x + 22, y + 20);
  const bx = x + 56, bw = w - 56;
  c.fillStyle = o.pista ?? GRIS; roundRect(c, bx, y, bw, 36, 18); c.fill();
  const fw = Math.max(36, bw * clamp(v, 0, 1.08));
  c.save();
  if (o.brillo) { c.shadowColor = "rgba(255,122,61,0.9)"; c.shadowBlur = 26 * o.brillo; }
  const gr = c.createLinearGradient(bx, 0, bx + fw, 0); gr.addColorStop(0, o.c0 ?? NAR2); gr.addColorStop(1, o.c1 ?? NAR);
  c.fillStyle = gr; roundRect(c, bx, y, Math.min(fw, bw), 36, 18); c.fill();
  c.restore();
  const ex = bx + Math.min(fw, bw);
  if (o.asa) {
    c.save(); c.translate(ex - 18, y + 18); c.scale(o.asa, o.asa);
    c.fillStyle = "#fff"; c.strokeStyle = NAR2; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 22, 0, 2 * PI); c.fill(); c.stroke();
    c.restore();
  }
  if (o.flecha && fw > 120) { // flecha ▲ blanca dentro de la barra, antes del asa
    c.save(); c.translate(ex - 64, y + 18 - 3 * o.flecha); c.scale(o.flecha, o.flecha);
    c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(0, -12); c.lineTo(12, 6); c.lineTo(-12, 6); c.closePath(); c.fill();
    c.restore();
  }
  return ex;
}
// Botón ancho con su texto (estilo "claro" u "naranja"). pres 0..1 lo hunde; luz 0..1 lo resalta.
function boton(c, x, y, w, h, txt, estilo, pres = 0, luz = 0) {
  c.save();
  const s = 1 - 0.05 * pres; c.translate(x + w / 2, y + h / 2); c.scale(s, s); c.translate(-(x + w / 2), -(y + h / 2));
  if (luz > 0) { c.shadowColor = estilo === "naranja" ? "rgba(255,122,61,0.95)" : "rgba(255,122,61,0.8)"; c.shadowBlur = 30 * luz; }
  if (estilo === "naranja") {
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, NAR); g.addColorStop(1, NAR2);
    c.fillStyle = g; roundRect(c, x, y, w, h, h / 2); c.fill();
    if (pres) { c.fillStyle = `rgba(0,0,0,${0.18 * pres})`; roundRect(c, x, y, w, h, h / 2); c.fill(); }
  } else {
    c.fillStyle = "#ffffff"; roundRect(c, x, y, w, h, h / 2); c.fill();
    c.shadowBlur = 0; c.lineWidth = 4 + 3 * luz; c.strokeStyle = luz > 0 ? `rgba(255,122,61,${0.4 + 0.6 * luz})` : "#d6d0c6"; roundRect(c, x + 2, y + 2, w - 4, h - 4, h / 2 - 2); c.stroke();
    if (pres) { c.fillStyle = `rgba(0,0,0,${0.08 * pres})`; roundRect(c, x, y, w, h, h / 2); c.fill(); }
  }
  c.shadowBlur = 0;
  c.fillStyle = estilo === "naranja" ? "#ffffff" : TINTA; c.textAlign = "center"; c.textBaseline = "middle";
  fuente(c, txt, 42, w - 40, 700, 36); c.fillText(txt, x + w / 2, y + h / 2 + 2);
  c.restore();
}
// Onda del toque (k 0..1).
function onda(c, x, y, k) {
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha = 1 - k; c.strokeStyle = "#ffffff"; c.lineWidth = 6;
  c.beginPath(); c.arc(x, y, 14 + 60 * E.out(k), 0, 2 * PI); c.stroke();
  c.globalAlpha = 0.35 * (1 - k); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, 14 + 40 * E.out(k), 0, 2 * PI); c.fill();
  c.restore();
}
// Palomita (check) que se dibuja con k.
function palomita(c, x, y, s, k, color = "#fff", ancho = 6) {
  if (k <= 0) return;
  const a = [x - 0.5 * s, y], b = [x - 0.12 * s, y + 0.38 * s], d = [x + 0.55 * s, y - 0.4 * s];
  const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]), L = (l1 + l2) * clamp(k);
  c.save(); c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(...a);
  if (L <= l1) c.lineTo(a[0] + ((b[0] - a[0]) * L) / l1, a[1] + ((b[1] - a[1]) * L) / l1);
  else { c.lineTo(...b); const q = (L - l1) / l2; c.lineTo(b[0] + (d[0] - b[0]) * q, b[1] + (d[1] - b[1]) * q); }
  c.stroke(); c.restore();
}

// Pantalla de Delivery Rush con una oferta que entra (la del conductor).
// st: { titulo, vacio, card, v, brillo, asa, flecha, btn, presA, presC, luzA, luzC, onda: [u, v, k] }
function pintarOferta(c, W, H, st) {
  const card = st.card ?? 0;
  // Sin oferta todavía: «Esperando oferta» con un radar que late.
  if ((st.vacio ?? 0) > 0) {
    c.save(); c.globalAlpha = st.vacio;
    const ph = st.radar ?? 0;
    for (let i = 0; i < 2; i++) { const f = (ph + i * 0.5) % 1; c.strokeStyle = `rgba(255,122,61,${0.6 * (1 - f)})`; c.lineWidth = 5; c.beginPath(); c.arc(W / 2, 330, 30 + 80 * f, 0, 2 * PI); c.stroke(); }
    c.fillStyle = NAR; c.beginPath(); c.arc(W / 2, 330, 26, 0, 2 * PI); c.fill();
    c.fillStyle = "#8a8378"; c.textAlign = "center"; c.textBaseline = "middle"; fuente(c, "Esperando oferta", 39, W - 40, 700, 36); c.fillText("Esperando oferta", W / 2, 480);
    c.restore();
  }
  if (card > 0) {
    c.save(); c.translate(0, lerp(-330, 0, E.out(clamp(card)))); c.globalAlpha = clamp(card * 1.8);
    c.shadowColor = "rgba(0,0,0,0.13)"; c.shadowBlur = 20; c.shadowOffsetY = 6;
    c.fillStyle = "#ffffff"; roundRect(c, 18, 140, W - 36, 300, 28); c.fill();
    c.shadowColor = "transparent";
    const pul = 0.5 + 0.5 * Math.sin((st.ph ?? 0) * 2 * PI);
    c.fillStyle = `rgba(255,122,61,${0.25 + 0.3 * pul})`; c.beginPath(); c.arc(46, 192, 16, 0, 2 * PI); c.fill();
    c.fillStyle = NAR; c.beginPath(); c.arc(46, 192, 9, 0, 2 * PI); c.fill();
    c.fillStyle = TINTA; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Nueva oferta", 40, W - 110); c.fillText("Nueva oferta", 70, 194);
    rutaMini(c, 56, W - 56, 264);
    barraPrecio(c, 34, 330, W - 68, st.v ?? 0.4, { brillo: st.brillo, asa: st.asa, flecha: st.flecha });
    c.restore();
  }
  const btn = clamp(st.btn ?? 1);
  if (btn > 0) {
    c.save(); c.globalAlpha = btn; c.translate(0, 40 * (1 - E.out(btn)));
    boton(c, 18, 480, W - 36, 94, "Aceptar", "claro", st.presA ?? 0, st.luzA ?? 0);
    boton(c, 18, 594, W - 36, 94, "Contraofertar", "naranja", st.presC ?? 0, st.luzC ?? 0);
    c.restore();
  }
  if (st.onda) onda(c, st.onda[0], st.onda[1], st.onda[2]);
  cabecera(c, W, st.titulo ?? "Ofertas");
}
// Pantalla del cliente: su oferta (fase 0) y las contraofertas (fase 1).
// st: { v, presE, enviada, f, filas: [k, k, k], elige, ph }
const FILAS_V = [0.74, 0.58, 0.66], FILAS_C = [NAR, "#5a8dee", "#3fb68b"];
function pintarCliente(c, W, H, st) {
  const f = clamp(st.f ?? 0);
  if (f < 1) {
    // Lo viejo se funde rápido (se va en el primer 40 % de f) para no encimarse con «Contraofertas».
    const fo = clamp(f * 2.5);
    c.save(); c.globalAlpha = 1 - fo; c.translate(0, -60 * E.inOut(fo));
    c.shadowColor = "rgba(0,0,0,0.13)"; c.shadowBlur = 20; c.shadowOffsetY = 6;
    c.fillStyle = "#ffffff"; roundRect(c, 18, 140, W - 36, 300, 28); c.fill();
    c.shadowColor = "transparent";
    c.fillStyle = TINTA; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Mi oferta", 40, W - 80); c.fillText("Mi oferta", 36, 194);
    rutaMini(c, 56, W - 56, 264);
    barraPrecio(c, 34, 330, W - 68, st.v ?? 0.42, {});
    const env = clamp(st.enviada ?? 0);
    c.globalAlpha = (1 - fo) * (1 - env);
    boton(c, 18, 480, W - 36, 94, "Enviar", "naranja", st.presE ?? 0);
    if (env > 0) {
      c.globalAlpha = (1 - fo) * env;
      c.fillStyle = "#e9e4db"; roundRect(c, 18, 480, W - 36, 94, 47); c.fill();
      c.fillStyle = "#3fb68b"; c.beginPath(); c.arc(80, 527, 24, 0, 2 * PI); c.fill();
      palomita(c, 80, 527, 26, env, "#fff", 6);
      c.fillStyle = "#5d574e"; c.textAlign = "left"; fuente(c, "Enviada", 40, 200); c.fillText("Enviada", 120, 529);
    }
    c.restore();
  }
  if (f > 0.4) {
    c.save(); c.globalAlpha = clamp((f - 0.4) / 0.6);
    c.fillStyle = TINTA; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Contraofertas", 40, W - 60); c.fillText("Contraofertas", 26, 176);
    c.restore();
    const el = clamp(st.elige ?? 0);
    let y = 224;
    for (let i = 0; i < 3; i++) {
      const k = clamp(st.filas?.[i] ?? 0);
      const elegida = i === 0;
      const h = 116 + (elegida ? 66 * E.inOut(el) : 0);
      if (k > 0) {
        c.save(); c.globalAlpha = k * (elegida ? 1 : 1 - 0.5 * el); c.translate(70 * (1 - E.out(k)), 0);
        c.shadowColor = elegida && el > 0 ? `rgba(255,122,61,${0.8 * el})` : "rgba(0,0,0,0.12)"; c.shadowBlur = elegida ? 18 + 18 * el : 16; c.shadowOffsetY = elegida ? 0 : 5;
        c.fillStyle = "#ffffff"; roundRect(c, 18, y, W - 36, h, 26); c.fill(); c.shadowColor = "transparent";
        if (elegida && el > 0) { c.strokeStyle = NAR; c.lineWidth = 6 * el; roundRect(c, 21, y + 3, W - 42, h - 6, 24); c.stroke(); }
        c.fillStyle = FILAS_C[i]; c.beginPath(); c.arc(68, y + 58, 32, 0, 2 * PI); c.fill();
        persona(c, 68, y + 58, 32, "#ffffff");
        // Barra de la contraoferta (sin moneda: la fila ya dice que es precio).
        const bx = 116, bw = W - 116 - 40;
        c.fillStyle = GRIS; roundRect(c, bx, y + 42, bw, 32, 16); c.fill();
        const gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, elegida ? NAR2 : "#9b958b"); gr.addColorStop(1, elegida ? NAR : "#bdb7ad");
        c.fillStyle = gr; roundRect(c, bx, y + 42, bw * FILAS_V[i], 32, 16); c.fill();
        if (elegida && el > 0) {
          c.globalAlpha = k * clamp(el * 1.6 - 0.3);
          c.fillStyle = NAR; c.beginPath(); c.arc(62, y + 146, 24, 0, 2 * PI); c.fill();
          palomita(c, 62, y + 146, 26, clamp(el * 1.5 - 0.2), "#fff", 6);
          c.fillStyle = NAR2; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Elegida", 42, 200); c.fillText("Elegida", 100, y + 148);
        }
        c.restore();
      }
      y += h + 18;
    }
  }
  cabecera(c, W, "Cliente", { color: "#5a8dee", persona: true });
}

// ---------- mano (cursor de juguete, sin brazo) ----------
// La punta del índice en el origen; el dedo apunta a +y antes de girar.
function mano() {
  const g = new THREE.Group(), h = new THREE.Group(); g.add(h);
  const piel = mat("#e3a77d", { r: 0.62 }), piel2 = mat("#d4926a", { r: 0.62 });
  const R = 0.13;
  h.add(at(mesh(G.cap(R, 0.46, 16), piel), 0, -(R + 0.23), 0));
  const una = at(mesh(G.sph(0.075, 16), mat("#f6dccb", { r: 0.5 })), 0, -0.12, R * 0.8); una.scale.set(1, 1.25, 0.4); h.add(una);
  h.add(at(mesh(G.box(0.66, 0.62, 0.46, 0.2), piel), 0.16, -0.96, -0.02));
  for (let i = 0; i < 3; i++) { const d = at(mesh(G.cap(0.105, 0.3, 12), piel2), 0.2, -0.8 - i * 0.175, 0.2); d.rotation.z = PI / 2; h.add(d); }
  const pu = at(mesh(G.cap(0.11, 0.26, 12), piel), -0.17, -0.78, 0.14); pu.rotation.z = -0.55; h.add(pu);
  h.add(at(mesh(G.cyl(0.33, 0.33, 0.2, 28), mat(NAR, { r: 0.5 })), 0.16, -1.38, -0.02));
  h.add(at(mesh(G.cyl(0.3, 0.33, 0.34, 28), mat("#2d2f36", { r: 0.6 })), 0.16, -1.64, -0.02));
  h.rotation.set(-0.42, 0, 0.5);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// Pone la mano: punta en el punto p (mundo), separación z, tamaño.
function ponerMano(m, p, dz, s) { m.position.set(p.x, p.y, p.z + dz); m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.002; }

// ---------- chispas, arcos de vibración, flechas ----------
function chispas(n, color = NAR) {
  const g = new THREE.Group();
  const ms = [new THREE.MeshBasicMaterial({ color, toneMapped: false }), new THREE.MeshBasicMaterial({ color: "#ffe0c8", toneMapped: false })];
  for (let i = 0; i < n; i++) { const s = mesh(G.sph(0.05, 12), ms[i % 2], false); s.userData.a = (i / n) * 2 * PI + 0.3; s.userData.r = 0.55 + (i % 3) * 0.16; g.add(s); }
  g.userData.set = (k) => {
    g.visible = k > 0 && k < 1;
    for (const s of g.children) { const r = s.userData.r * E.out(k); s.position.set(Math.cos(s.userData.a) * r, Math.sin(s.userData.a) * r, 0); s.scale.setScalar(Math.max(0.001, 1 - k)); }
  };
  g.userData.set(0);
  return g;
}
// Arcos de «vibra» a un lado (s = -1 izquierda, 1 derecha).
function arcosVibra(s) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: NAR, toneMapped: false, transparent: true });
  for (let i = 0; i < 3; i++) {
    const a = mesh(new THREE.TorusGeometry(0.28 + i * 0.2, 0.035, 8, 32, PI * 0.42), m, false);
    a.rotation.z = s > 0 ? -PI * 0.21 : PI - PI * 0.21; a.position.x = -s * 0.25; g.add(a);
  }
  g.userData.m = m;
  return g;
}
// Tubo que se dibuja a lo largo de una curva (k 0..1), con punta de flecha opcional.
function trazo(curva, radio, color, o = {}) {
  const n = o.n ?? 160, rad = 10;
  const geo = new THREE.TubeGeometry(curva, n, radio, rad, !!o.cerrada);
  const m = o.basic ? new THREE.MeshBasicMaterial({ color, toneMapped: false }) : mat(color, { r: 0.5 });
  const tubo = mesh(geo, m, o.sombra ?? true);
  const g = new THREE.Group(); g.add(tubo);
  let punta = null;
  if (o.punta) { punta = mesh(new THREE.ConeGeometry(radio * 3.2, radio * 6.5, 20), m, o.sombra ?? true); g.add(punta); }
  g.userData.set = (k) => {
    k = clamp(k);
    geo.setDrawRange(0, Math.floor(n * k) * rad * 6);
    tubo.visible = k > 0.001;
    if (punta) {
      punta.visible = k > 0.02;
      const u = Math.max(0.001, Math.min(0.999, k));
      const p = curva.getPointAt(u), tg = curva.getTangentAt(u);
      punta.position.copy(p).addScaledVector(tg, radio * 2);
      punta.quaternion.setFromUnitVectors(V3(0, 1, 0), tg);
      punta.scale.setScalar(Math.max(0.001, clamp(k * 8)));
    }
  };
  g.userData.set(0);
  return g;
}
// Burbuja de precio 3D (cuerpo extruido con colita) con su cara de canvas.
function burbuja(o = {}) {
  const w = (o.w ?? 210) * PXU, h = (o.h ?? 104) * PXU, r = 0.3;
  const sh = new THREE.Shape();
  const x0 = -w / 2, y0 = -h / 2;
  sh.moveTo(x0 + r, y0); sh.lineTo(x0 + w * 0.34, y0); sh.lineTo(x0 + w * 0.24, y0 - 0.26); sh.lineTo(x0 + w * 0.5, y0);
  sh.lineTo(x0 + w - r, y0); sh.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  sh.lineTo(x0 + w, y0 + h - r); sh.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  sh.lineTo(x0 + r, y0 + h); sh.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -0.05);
  const g = new THREE.Group();
  g.add(mesh(geo, mat(o.color ?? "#ffffff", { r: 0.5 })));
  const cara = lienzo(o.w ?? 210, o.h ?? 104, (c, W, H, st) => {
    barraPrecio(c, 16, H / 2 - 18, W - 32, st.v ?? o.v ?? 0.42, o.naranja ? { moneda: "#ffffff", pista: "rgba(255,255,255,0.35)", c0: "#ffffff", c1: "#fff3ea" } : {});
    if (o.naranja) { c.fillStyle = NAR2; c.font = "700 27px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 38, H / 2 + 2); }
  });
  cara.position.z = 0.095; g.add(cara);
  g.userData.set = cara.userData.set;
  return g;
}
// Curva de un arco entre dos puntos, levantada hacia arriba (alto en unidades) y hacia la cámara.
function arco(a, b, alto, zUp = 0.8) {
  const m1 = a.clone().lerp(b, 0.25).add(V3(0, alto * 0.85, zUp)), m2 = a.clone().lerp(b, 0.75).add(V3(0, alto * 0.85, zUp));
  return new THREE.CubicBezierCurve3(a, m1, m2, b);
}

// =====================================================================
// 1. GANCHO (0 a 2.86): el teléfono vibra con «Nueva oferta» a medio entrar;
//    a 1.2 s el dedo toca Contraofertar y en «Lo negocias tú» (1.71) la barra
//    sube con un golpe. Carro de juguete estacionado, chico, al fondo.
// =====================================================================
export async function gancho() {
  const { scene, camera } = base({ zFondo: -2.6 });
  const T_TOQUE = 1.2, T_GOLPE = 1.71;
  const tel = movil({ pintar: pintarOferta });
  const C0 = P(560, 958, 0); tel.position.copy(C0); scene.add(tel);
  // Arcos de vibración a los dos lados de la parte de arriba del teléfono.
  const vib = [arcosVibra(-1), arcosVibra(1)];
  vib[0].position.copy(P(320, 700, 0)); vib[1].position.copy(P(800, 700, 0));
  vib.forEach((v) => scene.add(v));
  // Estacionamiento: losa con rayas, carro de la marca y letrero «P» encendido.
  const est = new THREE.Group(); scene.add(est);
  est.position.copy(P(214, 1326, -1.2));
  est.add(at(mesh(G.box(2.45, 0.14, 1.9, 0.06), mat("#3a3c44", { r: 0.9 })), 0, -0.07, 0));
  for (const x of [-1.05, 1.05]) est.add(at(mesh(new THREE.BoxGeometry(0.07, 0.01, 1.5), mat("#eeeae2", { r: 0.8 })), x, 0.006, 0.05));
  const car = auto(); car.scale.setScalar(0.62); car.rotation.y = 0.75; car.position.set(0.05, 0, 0.02); est.add(car);
  const poste = at(mesh(G.cyl(0.035, 0.035, 1.25, 12), mat("#9aa0aa", { r: 0.4, m: 0.5 })), -0.98, 0.62, -0.62); est.add(poste);
  const letrero = new THREE.Group(); letrero.position.set(-0.98, 1.35, -0.6); est.add(letrero);
  letrero.add(mesh(G.box(0.52, 0.52, 0.06, 0.07), mat("#1f4fb0", { r: 0.5 })));
  const pTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = "#2f6fe0"; roundRect(c, 10, 10, W - 20, H - 20, 34); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 12; roundRect(c, 26, 26, W - 52, H - 52, 24); c.stroke(); c.fillStyle = "#ffffff"; c.font = "700 170px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("P", W / 2, H / 2 + 12); });
  const pMat = new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false, color: "#ffffff" });
  const pCara = at(new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), pMat), 0, 0, 0.035); letrero.add(pCara);
  est.rotation.x = 0.28;
  est.traverse((o) => { if (o.isMesh && o.material !== pMat) { o.castShadow = true; o.receiveShadow = true; } });
  // Mano y chispas del golpe.
  const mn = mano(); scene.add(mn);
  const ch = chispas(12); scene.add(ch);

  function update(t) {
    // Vibra desde el cuadro 0 hasta el toque.
    const env = 1 - tramo(t, 0.95, 1.15);
    const buzz = Math.sin(t * 2 * PI * 17) * env;
    // Golpe: el teléfono crece un poco y vuelve.
    const g = tramo(t, T_GOLPE, T_GOLPE + 0.42);
    const golpe = g > 0 && g < 1 ? Math.sin(g * PI) * (1 - g) * 1.6 : 0;
    tel.position.copy(C0).add(V3(buzz * 0.025, 0, 0));
    tel.rotation.set(0, -0.06 + 0.04 * Math.sin(t * 0.8), buzz * 0.028);
    tel.scale.setScalar(1 + 0.05 * golpe);
    // Arcos: laten mientras vibra y se apagan.
    for (const v of vib) {
      v.children.forEach((a, i) => { const f = (t * 2.2 + i * 0.33) % 1; a.scale.setScalar(0.85 + 0.3 * f); });
      v.userData.m.opacity = 0.9 * env * (0.6 + 0.4 * Math.abs(buzz));
      v.visible = env > 0.01;
    }
    // Oferta: a medio entrar en el cuadro 0, entra del todo en 0.35 s.
    const card = E.inOut(clamp((t + 0.35) / 0.7));
    // Barra: 0.38 y en el golpe sube a 0.84 con rebote.
    const kb = tramo(t, T_GOLPE, T_GOLPE + 0.36);
    const v = lerp(0.38, 0.84, outBack(kb, 2.2) * (kb > 0 ? 1 : 0));
    const pres = Math.sin(tramo(t, T_TOQUE - 0.02, T_TOQUE + 0.22) * PI);
    tel.userData.set({
      titulo: "Ofertas", card, v, ph: t * 1.6, btn: 1,
      presC: pres, luzC: tramo(t, T_TOQUE, T_TOQUE + 0.15) * (1 - tramo(t, 1.5, 1.8)),
      asa: crece(tramo(t, T_TOQUE + 0.12, T_TOQUE + 0.42)),
      brillo: tramo(t, T_GOLPE, T_GOLPE + 0.15) * (1 - 0.5 * tramo(t, 2.2, 2.8)),
      flecha: crece(tramo(t, T_GOLPE + 0.12, T_GOLPE + 0.45)),
      onda: [318, 641, tramo(t, T_TOQUE + 0.02, T_TOQUE + 0.55)],
    });
    // Mano: entra (0.7 a 1.1), toca Contraofertar (1.2), va al asa (1.4 a 1.62) y la arrastra en el golpe.
    const pBoton = tel.userData.px(318, 641), sw = tel.userData.sw;
    const xAsa = (vv) => 34 + 56 + (sw - 68 - 56) * vv - 18;
    const pAsa0 = tel.userData.px(xAsa(0.38), 348), pAsa = tel.userData.px(xAsa(v), 348);
    const ke = E.out(tramo(t, 0.62, 1.08));
    let p = pBoton.clone().add(V3(1.6 * (1 - ke), -1.9 * (1 - ke), 0));
    const km = E.inOut(tramo(t, 1.38, 1.62));
    p.lerp(pAsa0, km);
    if (t > T_GOLPE) p = pAsa.clone();
    const dz = 0.42 - 0.27 * pres - 0.22 * Math.sin(tramo(t, 1.6, 1.75) * PI * 0.5) * (1 - tramo(t, 2.05, 2.35)) + 0.12 * tramo(t, 2.05, 2.35);
    ponerMano(mn, p, dz, 0.92 * crece(tramo(t, 0.62, 1.0), 1.1));
    // Chispas desde el final de la barra en el golpe.
    ch.position.copy(tel.userData.px(xAsa(0.84) + 4, 348, 0.25));
    ch.userData.set(tramo(t, T_GOLPE + 0.08, T_GOLPE + 0.62));
    // «P» encendida (late suave) y la cámara se acerca despacio.
    pMat.color.setScalar(0.85 + 0.15 * Math.sin(t * 5));
    camara(camera, t, { k: lerp(1.05, 0.985, E.inOutSine(tramo(t, 0, 2.9))) });
    if (g > 0 && g < 1) camera.position.x += 0.04 * Math.sin(g * 40) * (1 - g);
  }
  update(0);
  return { scene, camera, update, bloom: 0.35, envI: 0.7, vig: 0.28 };
}

// =====================================================================
// 2. MISIÓN (2.86 a 7.13): el contorno de Miami-Dade se dibuja, cae el pin
//    naranja (2.99), se traza una ruta A → B y entra la lista de misión con
//    tres checks (recoger, foto, entregar) en «No solo paquetes: misiones.».
// =====================================================================
// Contorno simplificado del condado (x al este, y al sur; 0..0.93 × 0..1).
const MD = [[0, 0], [0.89, 0], [0.878, 0.09], [0.855, 0.156], [0.82, 0.22], [0.808, 0.26], [0.761, 0.31], [0.726, 0.364], [0.679, 0.44],
  [0.656, 0.545], [0.644, 0.649], [0.609, 0.74], [0.574, 0.844], [0.562, 0.883], [0.5, 0.93], [0.42, 0.975], [0.33, 0.99], [0.22, 0.955], [0.1, 0.93], [0, 0.9]];
const PLAYA = [[0.912, 0.01], [0.93, 0.016], [0.888, 0.275], [0.872, 0.268]];
export async function mision() {
  const { scene, camera } = base({ zFondo: -1.6 });
  const T0 = 2.86;
  const mapa = new THREE.Group(); scene.add(mapa); // todo el mapa (se achica en 5.0)
  const PW = 640, PH = 720, S = 540; // placa (px) y px por unidad del contorno
  const m2l = (nx, ny) => V3((nx - 0.465) * S * PXU, (0.5 - ny) * S * PXU, 0); // contorno → local del mapa
  // Placa de agua con cuadrícula de mapa.
  const placaGeo = new THREE.ExtrudeGeometry(roundedRectShape(PW * PXU - 0.08, PH * PXU - 0.08, 0.36), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 12 });
  placaGeo.translate(0, 0, -0.2);
  const placa = mesh(placaGeo, mat("#1c3f52", { r: 0.7 })); mapa.add(placa);
  const aguaTex = canvasTex(640, 720, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1f4c63"); g.addColorStop(1, "#173a4d"); c.fillStyle = g; roundRect(c, 0, 0, W, H, 36); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.07)"; c.lineWidth = 2;
    for (let x = 40; x < W; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 40; y < H; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const y = 110 + i * 100, x = 520 + (i % 2) * 30; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 10, x + 36, y); c.quadraticCurveTo(x + 54, y + 10, x + 72, y); c.stroke(); }
  });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(PW * PXU - 0.06, PH * PXU - 0.06), new THREE.MeshStandardMaterial({ map: aguaTex, roughness: 0.9, transparent: true }));
  agua.position.z = -0.035; agua.receiveShadow = true; mapa.add(agua);
  // Tierra: forma extruida que sube después del contorno.
  const forma = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const v = m2l(x, y); i ? s.lineTo(v.x, v.y) : s.moveTo(v.x, v.y); }); s.closePath(); return s; };
  const tierraM = mat("#efe5d3", { r: 0.85, unique: true });
  const tierra = new THREE.Group(); mapa.add(tierra);
  for (const pts of [MD, PLAYA]) tierra.add(mesh(new THREE.ExtrudeGeometry(forma(pts), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }), tierraM));
  const kb = new THREE.Mesh(new THREE.CircleGeometry(1, 20), tierraM); kb.scale.set(0.09, 0.2, 1); kb.position.copy(m2l(0.842, 0.36)).setZ(0.12); tierra.add(kb);
  // Contorno naranja que se dibuja (puntos densos para que el tubo vaya recto).
  const denso = (pts, paso = 0.012) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso));
      for (let j = 0; j < n; j++) out.push(m2l(lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)).setZ(0.15));
    }
    return out;
  };
  const curvaMD = new THREE.CatmullRomCurve3(denso(MD), true, "catmullrom", 0.0);
  const contorno = trazo(curvaMD, 0.04, NAR, { n: 420, cerrada: true, basic: true, sombra: true }); mapa.add(contorno);
  const contPlaya = trazo(new THREE.CatmullRomCurve3(denso(PLAYA, 0.01), true, "catmullrom", 0.0), 0.025, NAR, { n: 120, cerrada: true, basic: true }); mapa.add(contPlaya);
  // Ruta A → B (blanca) con el punto que la recorre.
  const RA = [0.27, 0.2], RB = [0.56, 0.64];
  const curvaRuta = new THREE.CatmullRomCurve3([m2l(...RA), m2l(0.4, 0.26), m2l(0.44, 0.42), m2l(0.5, 0.54), m2l(...RB)].map((v) => v.setZ(0.24)), false, "centripetal");
  const ruta = trazo(curvaRuta, 0.045, "#ffffff", { n: 140, basic: true }); mapa.add(ruta);
  const marca = (letra, color) => {
    const g = new THREE.Group();
    const disco = mesh(G.cyl(0.24, 0.24, 0.1, 32), mat(color, { r: 0.5 })); disco.rotation.x = PI / 2; g.add(disco);
    const tx = canvasTex(128, 128, (c, W, H) => { c.fillStyle = "#fff"; c.font = "700 84px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letra, W / 2, H / 2 + 5); });
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })), 0, 0, 0.056));
    return g;
  };
  const mA = marca("A", "#17181c"), mB = marca("B", NAR2);
  mA.position.copy(m2l(...RA)).setZ(0.3); mB.position.copy(m2l(...RB)).setZ(0.3); mapa.add(mA, mB);
  const viaje = mesh(G.sph(0.13, 20), new THREE.MeshBasicMaterial({ color: NAR, toneMapped: false })); mapa.add(viaje);
  const viajeAro = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 28), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); mapa.add(viajeAro);
  // Pin naranja con «DR»: cae del cielo y rebota en Miami (centro).
  const pin = new THREE.Group(); mapa.add(pin);
  const pinM = mat(NAR, { r: 0.45 });
  const cabeza = at(mesh(G.sph(0.42, 40), pinM), 0, 0.96, 0); pin.add(cabeza);
  const cono = at(mesh(new THREE.ConeGeometry(0.36, 0.82, 32), pinM), 0, 0.47, 0); cono.rotation.x = PI; pin.add(cono);
  const disco = at(mesh(G.cyl(0.27, 0.27, 0.06, 32), mat("#ffffff", { r: 0.5 })), 0, 0.98, 0.43); disco.rotation.x = PI / 2; pin.add(disco);
  const drTex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = NAR2; c.font = "700 120px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", W / 2, H / 2 + 8); });
  pin.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshBasicMaterial({ map: drTex, transparent: true, toneMapped: false })), 0, 0.98, 0.47));
  pin.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const PIN = m2l(0.78, 0.29).setZ(0.2);
  const aro = mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 40), new THREE.MeshBasicMaterial({ color: NAR, toneMapped: false, transparent: true })); aro.position.copy(PIN); mapa.add(aro);
  // Etiqueta «Miami-Dade» (en «Miami-Dade», 4.08).
  const eti = lienzo(330, 76, (c, W, H) => {
    c.fillStyle = "rgba(23,24,28,0.92)"; roundRect(c, 2, 2, W - 4, H - 4, (H - 4) / 2); c.fill();
    c.fillStyle = NAR; c.beginPath(); c.arc(40, H / 2, 11, 0, 2 * PI); c.fill();
    c.fillStyle = "#ffffff"; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Miami-Dade", 44, W - 90); c.fillText("Miami-Dade", 62, H / 2 + 2);
  });
  scene.add(eti);
  // Lista de misión (tarjeta 3D con cara de canvas).
  const LW = 560, LH = 300;
  const lista = new THREE.Group(); scene.add(lista);
  const lgeo = new THREE.ExtrudeGeometry(roundedRectShape(LW * PXU - 0.08, LH * PXU - 0.08, 0.3), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 12 });
  lgeo.translate(0, 0, -0.09);
  lista.add(mesh(lgeo, mat("#ffffff", { r: 0.6 })));
  const ITEMS = ["Recoger", "Foto", "Entregar"];
  const cara = lienzo(LW, LH, (c, W, H, st) => {
    c.save(); roundRect(c, 0, 0, W, H, 30); c.clip(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    c.fillStyle = TINTA; c.fillRect(0, 0, W, 74);
    // Caja (icono) y título.
    c.fillStyle = NAR; roundRect(c, 24, 18, 40, 38, 6); c.fill(); c.fillStyle = NAR2; c.fillRect(24, 30, 40, 5); c.fillStyle = "#ffe2cf"; c.fillRect(41, 18, 6, 38);
    c.fillStyle = "#ffffff"; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, "Tu misión", 40, 300); c.fillText("Tu misión", 80, 40);
    const fin = clamp(st.fin ?? 0);
    if (fin > 0) { c.save(); c.globalAlpha = fin; c.fillStyle = NAR; roundRect(c, W - 70, 16, 46, 42, 21); c.fill(); palomita(c, W - 47, 37, 22, fin, "#fff", 5); c.restore(); }
    for (let i = 0; i < 3; i++) {
      const y = 74 + 16 + i * 70, k = clamp(st.ck?.[i] ?? 0);
      if (k > 0) { c.fillStyle = `rgba(255,122,61,${0.12 * Math.sin(Math.min(1, k * 1.4) * PI)})`; c.fillRect(0, y - 6, W, 66); }
      // Casilla.
      c.lineWidth = 4; c.strokeStyle = k > 0 ? NAR : "#cfc8bd"; c.fillStyle = k > 0 ? `rgba(255,122,61,${clamp(k * 2)})` : "#ffffff";
      roundRect(c, 26, y + 8, 46, 46, 12); c.fill(); c.stroke();
      palomita(c, 49, y + 31, 24, k, "#ffffff", 6);
      // Icono: caja, cámara, casa.
      const ix = 108, iy = y + 31;
      c.fillStyle = k > 0 ? TINTA : "#8f887d"; c.strokeStyle = c.fillStyle;
      if (i === 0) { roundRect(c, ix - 18, iy - 15, 36, 30, 5); c.fill(); c.fillStyle = "#ffffff"; c.fillRect(ix - 3, iy - 15, 6, 12); }
      else if (i === 1) { roundRect(c, ix - 20, iy - 12, 40, 28, 6); c.fill(); c.fillRect(ix - 8, iy - 18, 16, 8); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(ix, iy + 2, 8, 0, 2 * PI); c.fill(); }
      else { c.beginPath(); c.moveTo(ix - 20, iy - 2); c.lineTo(ix, iy - 20); c.lineTo(ix + 20, iy - 2); c.closePath(); c.fill(); c.fillRect(ix - 15, iy - 4, 30, 20); c.fillStyle = "#ffffff"; c.fillRect(ix - 5, iy + 4, 10, 12); }
      c.fillStyle = k > 0 ? TINTA : "#6f685e"; c.textAlign = "left"; c.textBaseline = "middle"; fuente(c, ITEMS[i], 42, 360); c.fillText(ITEMS[i], 146, y + 33);
      if (i < 2) { c.fillStyle = "#eee9e1"; c.fillRect(26, y + 64, W - 52, 2); }
    }
    c.restore();
  });
  cara.position.z = 0.056; lista.add(cara);
  lista.traverse((o) => { if (o.isMesh && o !== cara) { o.castShadow = true; o.receiveShadow = true; } });
  mapa.traverse((o) => { if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
  // Tiempos (tiempos.json): Delivery 2.99, Miami-Dade 4.08, No 5.03, solo 5.25, paquetes 5.47, misiones 6.19.
  const CK = [5.24, 5.58, 6.2];
  function update(t) {
    // Mapa: crece al entrar; en 5.0 se achica y sube para dejar sitio a la lista.
    const ka = E.out(tramo(t, T0 - 0.12, T0 + 0.32));
    const kc = E.inOut(tramo(t, 4.88, 5.24));
    const centro = P(540, 960).lerp(P(540, 812), kc);
    mapa.position.copy(centro);
    mapa.scale.setScalar((0.86 + 0.14 * ka) * lerp(1, 0.66, kc));
    mapa.rotation.set(-0.1 + 0.04 * Math.sin(t * 0.7), 0.08 * Math.sin(t * 0.5 + 0.4), 0);
    // Contorno, playa y tierra.
    const kcont = E.inOut(tramo(t, T0, T0 + 0.95));
    contorno.userData.set(kcont); contPlaya.userData.set(E.inOut(tramo(t, 3.45, 3.85)));
    const kt = E.out(tramo(t, 3.5, 3.95));
    tierra.scale.set(1, 1, Math.max(0.02, kt)); tierra.position.z = 0.02;
    tierraM.color.set("#1c3f52").lerp(new THREE.Color("#efe5d3"), kt);
    tierra.visible = kt > 0.001;
    // Pin: cae de 2.99 a 3.32 y rebota; el aro sale en el golpe.
    const kp = tramo(t, 2.99, 3.32);
    const alto = kp < 1 ? (1 - E.in(kp)) * 2.6 : 0;
    const reb = Math.abs(Math.sin(tramo(t, 3.32, 3.62) * PI)) * 0.22 * (1 - tramo(t, 3.32, 3.62));
    pin.position.copy(PIN).add(V3(0, alto + reb, 0.4));
    const sq = Math.exp(-Math.max(0, t - 3.32) * 12) * (t >= 3.32 ? 1 : 0);
    const pe = 0.88 * crece(tramo(t, 2.97, 3.2), 1.2);
    pin.scale.set(pe * (1 + 0.16 * sq), pe * (1 - 0.2 * sq), pe * (1 + 0.16 * sq));
    pin.visible = t > 2.9;
    pin.rotation.y = 0.25 * Math.sin(t * 1.3);
    const ka2 = tramo(t, 3.32, 3.85);
    aro.visible = ka2 > 0 && ka2 < 1; aro.scale.setScalar(0.4 + 1.6 * E.out(ka2)); aro.material.opacity = 1 - ka2;
    // Ruta A → B (4.0 a 4.85) y el punto que la recorre con los checks.
    mA.scale.setScalar(crece(tramo(t, 3.92, 4.3))); mB.scale.setScalar(crece(tramo(t, 4.68, 5.05)));
    ruta.userData.set(E.inOut(tramo(t, 4.04, 4.85)));
    const kv = t < CK[0] ? 0 : t < CK[1] ? 0.15 * E.inOut(tramo(t, CK[0], CK[1])) : 0.15 + 0.85 * E.inOut(tramo(t, CK[1] + 0.05, CK[2] - 0.05));
    const pv = curvaRuta.getPointAt(Math.min(0.999, kv)).setZ(0.36);
    const sv = crece(tramo(t, 5.05, 5.4));
    viaje.position.copy(pv); viajeAro.position.copy(pv); viaje.scale.setScalar(sv); viajeAro.scale.setScalar(sv);
    viajeAro.scale.multiplyScalar(1 + 0.15 * Math.sin(t * 9));
    // Etiqueta Miami-Dade: sale en 4.08 y se va cuando entra la lista.
    const ke = crece(tramo(t, 4.06, 4.42), 1.6) * (1 - E.inOut(tramo(t, 4.85, 5.05)));
    mapa.updateMatrixWorld(true);
    eti.position.copy(mapa.localToWorld(m2l(0.3, 0.8).setZ(0.5)));
    eti.scale.setScalar(Math.max(0.001, ke)); eti.visible = ke > 0.002;
    // Lista: entra desde la derecha (5.03 a 5.45) y se marca en sus palabras.
    const kl = tramo(t, 5.02, 5.46);
    lista.position.copy(P(540, 1218, 0.1)).add(V3(5.2 * (1 - E.out(kl)), -0.3 * (1 - E.out(kl)), 0));
    lista.rotation.set(-0.05, -0.55 * (1 - E.out(kl)) + 0.05 * Math.sin(t * 0.6), 0.12 * (1 - E.out(kl)));
    lista.visible = kl > 0;
    const fin = tramo(t, 6.5, 6.8);
    cara.userData.set({ ck: CK.map((a) => tramo(t, a, a + 0.3)), fin });
    lista.scale.setScalar(1 + 0.035 * Math.sin(fin * PI));
    camara(camera, t, { k: lerp(1.02, 0.97, E.inOutSine(tramo(t, T0, 7.2))), f: 1.3 });
  }
  update(T0);
  return { scene, camera, update, bloom: 0.35, envI: 0.7, vig: 0.28 };
}

// =====================================================================
// 3. OFERTA (7.13 a 12.31): (1) la burbuja de precio del cliente vuela al
//    teléfono del conductor; (2) toque en Contraofertar, la barra sube y una
//    flecha vuelve; (3) en el teléfono del cliente hay tres contraofertas y una
//    se enciende con check y «Elegida».
// =====================================================================
export async function oferta() {
  const { scene, camera } = base({ zFondo: -1.6 });
  const T0 = 7.13;
  const cli = movil({ pintar: pintarCliente, color: "#30323a", boton: "#5a8dee" });
  const con = movil({ pintar: pintarOferta });
  scene.add(cli, con);
  const mn = mano(); scene.add(mn);
  const b1 = burbuja({ v: 0.42 }); scene.add(b1);
  const b2 = burbuja({ v: 0.74, color: NAR, naranja: true }); scene.add(b2);
  const ch = chispas(14); scene.add(ch);
  // Estela de puntos (ida) y flecha naranja (vuelta): se arman con los teléfonos en su lugar.
  const LC = { x: 252, y: 985, s: 0.88 }, LD = { x: 766, y: 962, s: 0.95 };
  const ponerTel = (m, L) => { m.position.copy(P(L.x, L.y, 0)); m.scale.setScalar(L.s); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true); };
  ponerTel(cli, LC); ponerTel(con, LD);
  const pBarCli = cli.userData.px(170, 348, 0.3), pBarCon = con.userData.px(180, 348, 0.3);
  const ida = arco(pBarCli, pBarCon, 1.4, 0.9);
  const puntos = new THREE.Group(); scene.add(puntos);
  const dm = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true });
  for (let i = 5; i < 14; i++) { const d = mesh(G.sph(0.045, 12), dm, false); d.position.copy(ida.getPointAt(i / 16)); d.userData.u = i / 16; puntos.add(d); }
  // Auditoría: la flecha de vuelta nace en el botón «Contraofertar», no en el aire.
  const vuelta = arco(con.userData.px(170, 630, 0.3), cli.userData.px(180, 300, 0.35), 2.4, 1.1);
  const flecha = trazo(vuelta, 0.05, NAR, { n: 120, punta: true, basic: true }); scene.add(flecha);

  // Tiempos: cliente 7.38, pone 7.81, oferta 8.18, aceptas 9.09, mandas 9.92, contraoferta 10.36, cliente 11.38, elige 11.85.
  function update(t) {
    // ---- Teléfonos: entran (7.0 a 7.45); en 11.0 el del conductor sale y el del cliente va al centro.
    const ke = E.out(tramo(t, 6.98, 7.45));
    const ks = E.inOut(tramo(t, 10.95, 11.35)), kcen = E.inOut(tramo(t, 11.06, 11.6));
    const lc = { x: lerp(LC.x, 540, kcen), y: lerp(LC.y, 962, kcen) + 50 * (1 - ke), s: lerp(LC.s, 1.07, kcen) };
    const ld = { x: lerp(LD.x, 1600, ks), y: LD.y + 50 * (1 - ke), s: LD.s };
    ponerTel(cli, lc); ponerTel(con, ld);
    cli.rotation.y = 0.06 * (1 - kcen) + 0.02 * Math.sin(t * 0.9); con.rotation.y = -0.06 - 0.3 * ks;
    con.position.z = -0.8 * ks; con.visible = ks < 0.999;
    // ---- Pantalla del cliente.
    const presE = Math.sin(tramo(t, 7.84, 8.04) * PI);
    const f = tramo(t, 10.95, 11.25);
    const el = E.inOut(tramo(t, 11.4, 11.66)); // auditoría: se lee 0.6 s o más antes del corte
    cli.userData.set({
      v: lerp(0.08, 0.42, E.out(tramo(t, 7.3, 7.8))), presE, enviada: E.out(tramo(t, 8.0, 8.35)), f,
      filas: [tramo(t, 11.06, 11.36), tramo(t, 11.18, 11.48), tramo(t, 11.3, 11.58)], elige: el,
    });
    // ---- Pantalla del conductor.
    const card = tramo(t, 8.5, 8.88);
    const presC = Math.sin(tramo(t, 9.95, 10.17) * PI);
    const kb = tramo(t, 10.06, 10.38);
    const v = lerp(0.42, 0.74, kb > 0 ? outBack(kb, 2) : 0);
    const luzA = Math.max(0, Math.sin(tramo(t, 9.06, 9.72) * PI));
    con.userData.set({
      titulo: "Ofertas", vacio: 1 - tramo(t, 8.45, 8.7), radar: (t * 0.9) % 1, card, v, ph: t * 1.6,
      btn: tramo(t, 8.6, 8.95), luzA, presC, luzC: tramo(t, 9.95, 10.1) * (1 - tramo(t, 10.4, 10.7)),
      brillo: tramo(t, 10.06, 10.2) * (1 - tramo(t, 10.6, 11.0)), flecha: crece(tramo(t, 10.15, 10.45)) * (1 - tramo(t, 10.8, 11.0)),
      onda: [318, 641, tramo(t, 9.97, 10.5)],
    });
    // ---- (1) Burbuja del cliente: sale de su barra (7.9), vuela (8.05 a 8.5) y entra en el conductor.
    const kv = E.inOut(tramo(t, 8.04, 8.5));
    const sube = E.out(tramo(t, 7.9, 8.06));
    const entra = tramo(t, 8.5, 8.66);
    let pb = ida.getPointAt(Math.max(0.0001, kv));
    if (kv <= 0) pb = pBarCli.clone().add(V3(0, 0.1 * sube, 0.3 * sube));
    b1.position.copy(pb); b1.rotation.set(0, 0, -0.18 * Math.sin(kv * PI));
    b1.scale.setScalar(Math.max(0.001, crece(sube, 1.6) * 0.95 * (1 - E.in(entra))));
    b1.visible = t > 7.88 && entra < 1;
    puntos.children.forEach((d) => { d.scale.setScalar(Math.max(0.001, clamp((kv - d.userData.u) * 8))); d.visible = kv > d.userData.u; });
    dm.opacity = 0.85 * (1 - tramo(t, 8.9, 9.3)); puntos.visible = t < 9.3;
    // ---- Mano: llega a Aceptar (8.85 a 9.15), pasa a Contraofertar (9.66 a 9.92), toca (9.95) y se va (10.25 a 10.6).
    const pA = con.userData.px(318, 527), pC = con.userData.px(318, 641);
    const km1 = E.out(tramo(t, 8.82, 9.16)), km2 = E.inOut(tramo(t, 9.64, 9.92)), km3 = E.in(tramo(t, 10.24, 10.6));
    const p = pA.clone().add(V3(1.3 * (1 - km1), -1.6 * (1 - km1), 0)).lerp(pC, km2).add(V3(1.2 * km3, -1.4 * km3, 0));
    ponerMano(mn, p, 0.42 - 0.27 * presC, 0.86 * crece(tramo(t, 8.82, 9.12), 1.1) * (1 - km3));
    // ---- (2) Contraoferta: burbuja naranja por la flecha (10.36 a 10.95).
    const kf = E.inOut(tramo(t, 10.38, 10.92));
    flecha.userData.set(kf);
    flecha.visible = t < 11.12;
    flecha.children.forEach((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = 1 - tramo(t, 10.92, 11.12); } });
    const kb2 = tramo(t, 10.36, 10.5), entra2 = tramo(t, 10.92, 11.06);
    b2.position.copy(vuelta.getPointAt(Math.max(0.0001, Math.min(0.999, kf * 0.97)))).add(V3(0, 0.25, 0.1));
    b2.scale.setScalar(Math.max(0.001, crece(kb2, 1.6) * 0.95 * (1 - E.in(entra2))));
    b2.rotation.z = 0.16 * Math.sin(kf * PI);
    b2.visible = t > 10.34 && entra2 < 1;
    // ---- (3) Elige: chispas sobre la fila elegida.
    ch.position.copy(cli.userData.px(300, 270, 0.3));
    ch.userData.set(tramo(t, 11.48, 11.98));
    camara(camera, t, { k: lerp(1.02, 0.975, E.inOutSine(tramo(t, T0, 12.4))), f: 2.1 });
  }
  update(T0);
  return { scene, camera, update, bloom: 0.35, envI: 0.7, vig: 0.28 };
}
