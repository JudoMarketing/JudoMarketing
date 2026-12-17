// Escenas 6, 7 y 8 de «Delivery Rush: conductores» (segundos del video,
// tiempos.json). Motion graphics que explican, en 3D de juguete; casi sin
// personas (solo una mano que toca).
//   6 otraapp 18.1–21.8   «¿Y lo mejor? No necesitas dejar tu trabajo de delivery actual.»
//     Cabina del carro estacionado (la «P» encendida en la consola). El teléfono
//     de Delivery Rush en su soporte; en «¿Y lo mejor?» (18.23) entra un segundo
//     teléfono gris, sin marca, y las pinzas lo agarran. En «No necesitas» la
//     cámara se aleja: el tablero, el volante y la «P» encendida. En «trabajo de
//     delivery» el gris muestra su entrega en curso (la ruta avanza).
//   7 eliges 21.8–28.14   «Como Delivery Rush es basada en ofertas, solo tomas las que te
//     sirvan: cerca de ti, o con el pago que te conviene.»
//     Interruptor «Disponible» encendido (22.0); la cámara entra al mapa del
//     teléfono y el mapa se vuelve un diorama con el carro estacionado y cuatro
//     ofertas (tarjetas con barra de pago, sin cifras). «solo tomas» (24.15): la
//     mano descarta una (se pone gris y se va). «cerca de ti» (25.75): un anillo
//     sale del carro y la oferta de adentro se ilumina. «pago que te conviene»
//     (26.63–27.9): la de la barra alta se ilumina y la mano la toma (check).
//   8 cierre 28.14–35.46  «Aplica hoy y puedes estar activo mañana.» Carro, van y moto
//     saltan en fila con «18+ · licencia válida»; un calendario de paletas pasa de
//     HOY a MAÑANA y el interruptor «Disponible» se enciende. Desde 30.7 la
//     tarjeta HTML lo tapa (después de 31.2 no importa lo que se vea).
// Zonas: acción en y 560–1370 y x 60–960; titulares (y 230–540) y subtítulos
// (y 1390–1500) son de index.html. Textos de interfaz de 32 px o más en
// pantalla, sin cifras de dinero (barras). Todo es función de t.
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, roundRect, stage, roundedRectShape, prng } from "./kit.js";
import { DRC, auto, van, moto, palmera, edificioDeco } from "./drf-kit.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Palabras de la voz (tiempos.json).
const T_MEJOR = 18.23, T_NO = 19.107, T_TRABAJO = 20.235, T_ACTUAL = 21.289;
const T_ON = 22.0, T_OFERTAS = 23.427, T_SOLO = 24.154, T_CERCA = 25.754, T_O = 26.627, T_PAGO = 27.027;
const T_APLICA = 28.336, T_HOY = 28.637, T_PUEDES = 29.183, T_ACTIVO = 29.91, T_MANANA = 30.165;
// Cambio de la cabina al mapa (la cámara entra a la pantalla).
const T_SW = 22.95;

// ---------- utilidades ----------
function lienzo(w, h) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, c: cv.getContext("2d"), tex, w, h, clave: "" };
}
// Vuelve a pintar solo si cambió la clave (los valores se redondean antes).
function pintar(L, clave, fn) {
  if (L.clave === clave) return;
  L.clave = clave; fn(L.c, L.w, L.h); L.tex.needsUpdate = true;
}
// Rectángulo redondeado plano con UV de 0 a 1 en su caja.
function geoPlaca(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 10);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
// Pantallas y textos: material sin luz (se leen parejo), un poco más claro
// para compensar la exposición del motor (0.8) sin llegar al brillo (1.25).
const basica = (tex, luz = 1.1, o = {}) => new THREE.MeshBasicMaterial({
  map: tex, color: new THREE.Color(luz, luz, luz), transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent,
  ...(o.side ? { side: o.side } : {}),
});
function sombras(g) { g.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } }); return g; }
const fuente = (c, px, peso = 700) => { c.font = `${peso} ${px}px Poppins`; };
const mezclaHex = (a, b, k) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
const q2 = (x) => Math.round(x * 50) / 50; // 1/50 para las claves de repintado
// Fotogramas de cámara: [t, [pos], [mira], curva?].
function camara(cam, t, ks) {
  let a = ks[0], b = ks[0], k = 0;
  if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1];
  else for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { a = ks[i - 1]; b = ks[i]; k = (b[3] || E.inOut)(clamp((t - a[0]) / (b[0] - a[0]))); break; }
  cam.position.set(lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k), lerp(a[1][2], b[1][2], k));
  cam.lookAt(lerp(a[2][0], b[2][0], k), lerp(a[2][1], b[2][1], k), lerp(a[2][2], b[2][2], k));
}

// ---------- dibujos de interfaz (canvas) ----------
// Interruptor: k 0 apagado (gris, perilla a la izquierda) a 1 encendido (naranja).
function interruptor(c, cx, cy, w, h, k) {
  const e = E.inOut(clamp(k));
  c.fillStyle = mezclaHex("#4a4c55", DRC.naranja, e);
  roundRect(c, cx - w / 2, cy - h / 2, w, h, h / 2); c.fill();
  const r = h / 2 - 9, x = lerp(cx - w / 2 + h / 2, cx + w / 2 - h / 2, e);
  c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.arc(x, cy + 4, r, 0, PI * 2); c.fill();
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, cy, r, 0, PI * 2); c.fill();
}
// Mapa vectorial simple (oscuro o claro): calles, bahía, un parque.
function mapa2D(c, x, y, w, h, tema) {
  c.save(); roundRect(c, x, y, w, h, 30); c.clip();
  c.fillStyle = tema.fondo; c.fillRect(x, y, w, h);
  c.fillStyle = tema.manzana;
  const xs = [0, 0.24, 0.5, 0.76, 1], ys = [0, 0.22, 0.5, 0.78, 1];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x0 = x + w * xs[i] + 14, y0 = y + h * ys[j] + 14, ww = w * (xs[i + 1] - xs[i]) - 28, hh = h * (ys[j + 1] - ys[j]) - 28;
    if (ww > 10 && hh > 10) { roundRect(c, x0, y0, ww, hh, 12); c.fill(); }
  }
  if (tema.parque) { c.fillStyle = tema.parque; roundRect(c, x + w * 0.24 + 14, y + h * 0.78 + 14, w * 0.26 - 28, h * 0.22 - 20, 12); c.fill(); }
  if (tema.agua) {
    c.fillStyle = tema.agua; c.beginPath(); c.moveTo(x + w * 0.86, y);
    c.bezierCurveTo(x + w * 0.78, y + h * 0.35, x + w * 0.94, y + h * 0.6, x + w * 0.82, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y); c.closePath(); c.fill();
  }
  c.strokeStyle = tema.calle; c.lineCap = "round"; c.lineWidth = tema.ancho;
  for (const f of [0.22, 0.5, 0.78]) { c.beginPath(); c.moveTo(x, y + h * f); c.lineTo(x + w, y + h * f); c.stroke(); }
  for (const f of [0.24, 0.5, 0.76]) { c.beginPath(); c.moveTo(x + w * f, y); c.lineTo(x + w * f, y + h); c.stroke(); }
  c.restore();
}
const TEMA_DR = { fondo: "#1f2026", manzana: "#2a2c34", calle: "#3d4049", ancho: 16, agua: "#1d3346", parque: "#25382e" };
const TEMA_GRIS = { fondo: "#d3d6dc", manzana: "#c4c8cf", calle: "#f2f3f5", ancho: 16 };

// Pantalla de Delivery Rush: logo, mapa con el carro y el interruptor «Disponible».
// s = { on 0..1, pulso 0..1, pines 0..1 (ofertas que aparecen en el mapa) }.
function pantallaDR(L, s, logo) {
  const clave = [q2(s.on), q2(s.pulso), q2(s.pines)].join();
  pintar(L, clave, (c, w, h) => {
    c.fillStyle = "#111113"; c.fillRect(0, 0, w, h);
    if (logo) { const bw = 500, bh = (bw * logo.height) / logo.width; c.drawImage(logo, (w - bw) / 2, 22, bw, bh); }
    const my = 270, mh = 560;
    mapa2D(c, 22, my, w - 44, mh, TEMA_DR);
    // Ofertas que aparecen alrededor (con el interruptor encendido).
    const P = [[0.2, 0.3], [0.78, 0.36], [0.28, 0.76], [0.7, 0.8]];
    P.forEach(([fx, fy], i) => {
      const k = E.outBack(clamp(s.pines * 4 - i));
      if (k <= 0) return;
      const px = 22 + (w - 44) * fx, py = my + mh * fy;
      c.save(); c.translate(px, py); c.scale(k, k);
      c.fillStyle = "#ffffff"; roundRect(c, -46, -60, 92, 64, 16); c.fill();
      c.fillStyle = DRC.naranja; roundRect(c, -32, -38, 64, 18, 9); c.fill();
      c.beginPath(); c.moveTo(-12, 4); c.lineTo(12, 4); c.lineTo(0, 20); c.closePath(); c.fillStyle = "#ffffff"; c.fill();
      c.restore();
    });
    // El carro (marcador naranja) con su pulso.
    const cx = w / 2, cy = my + mh / 2;
    const pr = 40 + 70 * s.pulso;
    c.strokeStyle = `rgba(255,122,61,${(1 - s.pulso) * 0.8})`; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, pr, 0, PI * 2); c.stroke();
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, 40, 0, PI * 2); c.fill();
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(cx, cy, 31, 0, PI * 2); c.fill();
    c.fillStyle = "#ffffff"; roundRect(c, cx - 17, cy - 9, 34, 16, 6); c.fill(); roundRect(c, cx - 10, cy - 18, 20, 12, 5); c.fill();
    // Panel de abajo: «Disponible» y el interruptor.
    c.fillStyle = "#1d1e24"; roundRect(c, 22, 860, w - 44, h - 860 - 26, 34); c.fill();
    fuente(c, 80); c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = mezclaHex("#80838d", "#ffffff", s.on); c.fillText("Disponible", w / 2, 948);
    interruptor(c, w / 2, 1090, 250, 120, s.on);
  });
}
// Pantalla del teléfono gris (otra app, sin marca): entrega en curso.
// s = { k: avance de la ruta 0..1 }.
const RUTA = [[0.12, 0.86], [0.24, 0.86], [0.24, 0.5], [0.5, 0.5], [0.5, 0.22], [0.86, 0.22]];
function puntoRuta(k) {
  const seg = []; let tot = 0;
  for (let i = 1; i < RUTA.length; i++) { const l = Math.hypot(RUTA[i][0] - RUTA[i - 1][0], RUTA[i][1] - RUTA[i - 1][1]); seg.push(l); tot += l; }
  let d = clamp(k) * tot;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) { const f = clamp(d / seg[i]); return { x: lerp(RUTA[i][0], RUTA[i + 1][0], f), y: lerp(RUTA[i][1], RUTA[i + 1][1], f), i, f }; }
    d -= seg[i];
  }
}
function pantallaGris(L, s) {
  pintar(L, String(q2(s.k)), (c, w, h) => {
    c.fillStyle = "#eceef1"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#b9bec6"; c.fillRect(0, 0, w, 250);
    fuente(c, 80); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#33363d";
    c.fillText("Entrega", w / 2, 92); c.fillText("en curso", w / 2, 182);
    const mx = 22, my = 272, mw = w - 44, mh = 600;
    mapa2D(c, mx, my, mw, mh, TEMA_GRIS);
    const P = (p) => [mx + mw * p[0], my + mh * p[1]];
    c.lineJoin = "round"; c.lineCap = "round";
    c.strokeStyle = "#9aa3b1"; c.lineWidth = 16; c.beginPath(); RUTA.forEach((p, i) => (i ? c.lineTo(...P(p)) : c.moveTo(...P(p)))); c.stroke();
    const pr = puntoRuta(s.k);
    c.strokeStyle = "#4f5d73"; c.lineWidth = 16; c.beginPath(); c.moveTo(...P(RUTA[0]));
    for (let i = 1; i <= pr.i; i++) c.lineTo(...P(RUTA[i]));
    c.lineTo(...P([pr.x, pr.y])); c.stroke();
    // Destino (bandera gris) y el vehículo (punto oscuro).
    const [dx, dy] = P(RUTA[RUTA.length - 1]);
    c.fillStyle = "#4f5d73"; c.fillRect(dx - 3, dy - 54, 7, 54); c.beginPath(); c.moveTo(dx + 4, dy - 54); c.lineTo(dx + 44, dy - 42); c.lineTo(dx + 4, dy - 30); c.closePath(); c.fill();
    const [vx, vy] = P([pr.x, pr.y]);
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(vx, vy, 30, 0, PI * 2); c.fill();
    c.fillStyle = "#3b4558"; c.beginPath(); c.arc(vx, vy, 22, 0, PI * 2); c.fill();
    // Avance: caja y barra.
    c.fillStyle = "#dfe2e7"; roundRect(c, 22, 900, w - 44, h - 900 - 26, 34); c.fill();
    c.fillStyle = "#8a7a62"; roundRect(c, 60, 980, 92, 80, 12); c.fill();
    c.fillStyle = "#b39c7a"; c.fillRect(60, 1004, 92, 12); c.fillStyle = "#6e6150"; c.fillRect(100, 980, 12, 80);
    c.fillStyle = "#c4c8cf"; roundRect(c, 180, 1002, w - 240, 36, 18); c.fill();
    c.fillStyle = "#4f5d73"; roundRect(c, 180, 1002, Math.max(36, (w - 240) * (0.15 + 0.85 * clamp(s.k))), 36, 18); c.fill();
  });
}

// ---------- piezas 3D ----------
// Teléfono de juguete (de pie, pantalla hacia +z, centro en el origen).
function fono(o = {}) {
  const w = o.w ?? 0.8, h = o.h ?? w * 1.95, t = 0.075;
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w - 0.03, h - 0.03, 0.1), { depth: t - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -(t - 0.03) / 2);
  g.add(mesh(geo, mat(o.color ?? "#1b1c21", { r: 0.5 })));
  for (const [y, l] of [[0.26, 0.2], [0.02, 0.12]]) g.add(at(mesh(G.box(0.02, l * h * 0.5, 0.035, 0.008), mat(o.boton ?? o.color ?? "#1b1c21", { r: 0.5 })), w / 2 + 0.004, y * h, 0));
  const sw = w - 0.07, sh = h - 0.07;
  const L = lienzo(600, Math.round((600 * sh) / sw));
  const scr = new THREE.Mesh(geoPlaca(sw, sh, 0.075), basica(L.tex, o.luz ?? 1.08));
  scr.position.z = t / 2 + 0.002; g.add(scr);
  g.userData = { L, w, h, t, scr };
  return sombras(g);
}
// Mano de juguete que señala (la punta del índice en el origen, apuntando a +y;
// la palma mira a +z). Puño redondo, índice estirado, pulgar doblado encima de
// los dedos y puño de manga naranja.
function mano() {
  const g = new THREE.Group();
  const piel = mat("#d39a6a", { r: 0.7 }), piel2 = mat("#c58a5b", { r: 0.7 });
  const cap = (r, l, m) => mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m);
  const indice = at(cap(0.058, 0.26, piel), 0, -0.188, 0); g.add(indice);
  g.add(at(mesh(G.box(0.34, 0.3, 0.22, 0.1), piel), 0.11, -0.43, -0.01));
  for (let i = 0; i < 3; i++) { const d = cap(0.05, 0.14, piel2); d.rotation.z = PI / 2; d.position.set(0.15, -0.34 - i * 0.075, 0.095); g.add(d); }
  const pulgar = cap(0.052, 0.14, piel); pulgar.rotation.z = -1.15; pulgar.position.set(0.04, -0.47, 0.13); g.add(pulgar);
  g.add(at(mesh(G.cyl(0.155, 0.16, 0.12, 24), mat(DRC.naranja, { r: 0.55 })), 0.11, -0.64, -0.01));
  g.add(at(mesh(G.cyl(0.15, 0.15, 0.2, 24), mat(DRC.carbon, { r: 0.6 })), 0.11, -0.79, -0.01));
  return sombras(g);
}

// ---------- la cabina (escenas 6 y 7) ----------
// Teléfonos de 0.8 × 1.56 en el soporte: Delivery Rush a la izquierda (x -0.46),
// el gris a la derecha (x 0.46), centros en y 0.28, bases en y -0.5. Tablero
// con la cara de arriba en y -0.67 y el frente en z 0.3; la pantallita «P R N D»
// justo debajo del borde (en pantalla queda sobre y 1370).
const FW = 0.8, FH = 1.56, FY = 0.28, FX = 0.46, BASE = FY - FH / 2;
const Y_TAB = -0.67, Z_TAB = 0.3;
function cabina(ctx, scene) {
  const g = new THREE.Group(); scene.add(g);
  // Afuera: calle de Miami de día (fondo, sin nada importante).
  const fuera = new THREE.Group(); g.add(fuera);
  fuera.add(at(mesh(new THREE.PlaneGeometry(60, 50).rotateX(-PI / 2), mat("#6a6d75", { r: 0.9 })), 0, -2.4, -26));
  fuera.add(at(mesh(G.box(60, 0.2, 3, 0.05), mat("#cfc6b8", { r: 0.9 })), 0, -2.3, -11));
  const cols = ["rosa", "menta", "crema", "celeste", "rosa", "menta"];
  cols.forEach((col, i) => { const e = edificioDeco({ color: col, ancho: 3.4, alto: 2.4 + (i % 3) * 0.5, pisos: 2 }); e.position.set(-8.5 + i * 3.6, -2.2, -16); e.scale.setScalar(1.2); fuera.add(e); });
  for (const [x, sd] of [[-5.2, 3], [-1.6, 8], [2.4, 13], [6.0, 21]]) { const p = palmera({ alto: 3.6, semilla: sd, inclinacion: 0.25, dir: 1.0 }); p.position.set(x, -2.2, -10.5); fuera.add(p); }
  // Marco del parabrisas (postes y techo) y el tablero.
  const plast = mat("#1c1d22", { r: 0.75 }), plast2 = mat("#26272e", { r: 0.7 });
  for (const s of [-1, 1]) {
    const poste = mesh(G.box(0.5, 6.0, 0.4, 0.16), plast); poste.position.set(s * 2.05, 1.7, -2.0); poste.rotation.z = s * 0.16; poste.rotation.x = -0.4; g.add(poste);
  }
  g.add(at(mesh(G.box(7.0, 0.7, 1.4, 0.25), plast), 0, 3.75, -3.0));
  // Parabrisas: vidrio apenas azul con dos reflejos en diagonal.
  const Lv = lienzo(256, 512);
  { const c = Lv.c; c.clearRect(0, 0, 256, 512); c.fillStyle = "rgba(40,64,94,0.22)"; c.fillRect(0, 0, 256, 512);
    c.fillStyle = "rgba(255,255,255,0.16)"; c.beginPath(); c.moveTo(150, 0); c.lineTo(200, 0); c.lineTo(80, 512); c.lineTo(30, 512); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.09)"; c.beginPath(); c.moveTo(215, 0); c.lineTo(232, 0); c.lineTo(112, 512); c.lineTo(95, 512); c.closePath(); c.fill(); Lv.tex.needsUpdate = true; }
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.0), new THREE.MeshBasicMaterial({ map: Lv.tex, transparent: true, depthWrite: false }));
  vidrio.position.set(0, 1.4, -2.2); vidrio.rotation.x = -0.4; g.add(vidrio);
  g.add(at(mesh(G.box(10, 4.0, 2.2, 0.1), plast2), 0, Y_TAB - 2.0, Z_TAB - 1.1));
  g.add(at(mesh(G.box(10.02, 0.05, 0.05, 0.02), mat(DRC.naranja, { r: 0.6 })), 0, Y_TAB - 0.56, Z_TAB + 0.005));
  // Volante (abajo a la izquierda, al frente).
  const vol = new THREE.Group(); vol.position.set(-2.05, -1.95, 1.7); vol.rotation.set(-0.42, 0.22, 0); g.add(vol);
  vol.add(mesh(new THREE.TorusGeometry(1.0, 0.1, 16, 64), mat("#141519", { r: 0.6 })));
  for (const a of [0, PI, -PI / 2]) { const r = mesh(G.box(0.95, 0.12, 0.08, 0.04), plast); r.rotation.z = a; r.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); vol.add(r); }
  vol.add(mesh(G.cyl(0.3, 0.3, 0.14, 32).rotateX(PI / 2), plast2));
  // Consola: pantallita de cambios «P R N D» con la P encendida.
  const Lp = lienzo(720, 200);
  const consola = new THREE.Group(); consola.position.set(0, Y_TAB - 0.225, Z_TAB + 0.01); g.add(consola);
  consola.add(at(mesh(G.box(1.12, 0.31, 0.06, 0.04), mat("#0c0c0e", { r: 0.5 })), 0, 0, 0.01));
  const pP = new THREE.Mesh(geoPlaca(1.04, 0.29, 0.05), basica(Lp.tex, 1.15)); pP.position.z = 0.045; consola.add(pP);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: haloTex(), color: new THREE.Color(2.2, 1.0, 0.45), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  halo.position.set(-0.36, 0, 0.05); halo.scale.setScalar(0.62); consola.add(halo);
  const pintarP = (k) => pintar(Lp, String(q2(k)), (c, w, h) => {
    c.fillStyle = "#0c0c0e"; c.fillRect(0, 0, w, h);
    const L = ["P", "R", "N", "D"];
    fuente(c, 128); c.textAlign = "center"; c.textBaseline = "middle";
    L.forEach((l, i) => {
      const x = 90 + i * 180;
      if (i === 0) {
        c.fillStyle = mezclaHex("#2c2d33", DRC.naranja, k); roundRect(c, x - 76, 18, 152, 164, 30); c.fill();
        c.fillStyle = mezclaHex("#6c6f78", "#ffffff", k);
      } else c.fillStyle = "#4a4c54";
      c.fillText(l, x, h / 2 + 8);
    });
  });
  // Soporte: base sobre el tablero, barra y una cuna por teléfono (labio abajo
  // y dos pinzas a los lados).
  const sop = mat("#2a2b31", { r: 0.6 }), sop2 = mat("#36373e", { r: 0.6 });
  g.add(at(mesh(G.cyl(0.2, 0.24, 0.07, 32), sop), 0, Y_TAB + 0.035, -0.08));
  g.add(at(mesh(G.box(1.96, 0.09, 0.08, 0.035), sop), 0, BASE - 0.12, -0.075));
  g.add(at(mesh(G.cyl(0.05, 0.05, 0.12, 16), sop), 0, Y_TAB + 0.1, -0.08));
  const pinzas = {};
  for (const s of [-1, 1]) {
    const x0 = s * FX;
    g.add(at(mesh(G.box(FW + 0.1, 0.07, 0.17, 0.03), sop), x0, BASE - 0.035, 0));
    g.add(at(mesh(G.box(FW + 0.1, 0.05, 0.03, 0.012), sop2), x0, BASE - 0.005, 0.085));
    g.add(at(mesh(G.box(0.3, 0.62, 0.04, 0.03), sop), x0, BASE + 0.4, -0.06));
    pinzas[s] = [-1, 1].map((l) => { const p = at(mesh(G.box(0.06, 0.32, 0.12, 0.025), sop2), x0 + l * (FW / 2 + 0.03), BASE + 0.55, 0); g.add(p); return { p, x: x0 + l * (FW / 2 + 0.03), l }; });
  }
  // Los dos teléfonos.
  const dr = fono({ w: FW, h: FH, color: "#18191d" }); dr.position.set(-FX, FY, 0); g.add(dr);
  const gr = fono({ w: FW, h: FH, color: "#8c9098", boton: "#7a7e86", luz: 1.04 }); gr.position.set(FX, FY, 0); g.add(gr);
  const logo = ctx.logo?.image;
  sombras(g);

  const actualizar = (t) => {
    // Gris: entra desde arriba a la derecha en «¿Y lo mejor?» y se asienta.
    const kE = seg(t, T_MEJOR - 0.05, T_MEJOR + 0.55, E.out);
    gr.position.set(lerp(2.9, FX, kE), lerp(1.75, FY, kE) + 0.02 * Math.sin(clamp((t - T_MEJOR - 0.55) / 0.25) * PI), 0);
    gr.rotation.z = lerp(-0.45, 0, kE);
    gr.visible = t > T_MEJOR - 0.1;
    // Pinzas del gris: abiertas hasta que el teléfono llega; se cierran.
    const kP = seg(t, T_MEJOR + 0.5, T_MEJOR + 0.78, E.inOut);
    for (const pz of pinzas[1]) pz.p.position.x = pz.x + pz.l * 0.09 * (1 - kP);
    // P encendida (se nota en «No necesitas», cuando se ve el tablero).
    const kLuz = seg(t, T_NO + 0.25, T_NO + 0.6);
    pintarP(kLuz);
    halo.material.opacity = kLuz * (0.55 + 0.12 * Math.sin(t * 5));
    // Pantallas vivas.
    const on = seg(t, T_ON, T_ON + 0.32);
    pantallaDR(dr.userData.L, { on, pulso: ((t * 0.8) % 1), pines: seg(t, T_ON + 0.25, T_ON + 0.75, E.lin) }, logo);
    pantallaGris(gr.userData.L, { k: 0.1 + 0.8 * seg(t, 18.4, 22.6, E.lin) });
  };
  return { g, actualizar, dr, gr };
}
function haloTex() {
  const L = lienzo(128, 128);
  const gr = L.c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.4, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  L.c.fillStyle = gr; L.c.fillRect(0, 0, 128, 128); L.tex.needsUpdate = true;
  return L.tex;
}
const LUZ_CABINA = {
  top: "#6f9fd6", bottom: "#f3cfae", fov: 30, fog: "#c9d6e6", fogNear: 14, fogFar: 34, keyColor: "#ffe6cc", key: 2.4, keyPos: [3.5, 8, 7],
  rimColor: "#ffc8a0", rim: 1.0, rimPos: [-5, 6, -6], hemiTop: "#e8efff", hemiBottom: "#4a3a30", hemi: 0.85, shadowSize: 5,
};
// Cámara de la cabina (las dos escenas la comparten: el fundido de 21.8 no salta).
const CAM_CABINA = [
  [18.0, [-FX, 0.48, 7.3], [-FX, 0.27, 0]],
  [18.3, [-FX, 0.48, 7.25], [-FX, 0.27, 0]],
  [18.95, [0, 0.55, 8.3], [0, 0.22, 0]],
  [19.12, [0, 0.57, 8.4], [0, 0.2, 0]],
  [19.95, [0, 0.95, 9.65], [0, 0.0, 0]],
  [21.25, [0, 0.93, 9.5], [0, 0.01, 0], E.lin],
  [21.9, [-0.42, 0.55, 7.7], [-0.44, 0.25, 0]],
  [22.15, [-FX, 0.5, 7.2], [-FX, 0.27, 0]],
  [22.55, [-FX, 0.48, 6.95], [-FX, 0.29, 0], E.lin],
  [T_SW, [-FX, 0.33, 1.25], [-FX, 0.33, 0], E.in],
];

// ======================================================================
// 6. OTRA APP (18.1–21.8)
// ======================================================================
export async function otraapp(ctx) {
  const { scene, camera, key: sol } = stage(LUZ_CABINA);
  sol.target.position.set(0, 0, 0);
  const cab = cabina(ctx, scene);
  // Aro suave alrededor del gris en «trabajo de delivery actual».
  const aro = new THREE.Mesh(geoMarco(FW + 0.16, FH + 0.16, 0.14, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.15, 1.2), transparent: true, opacity: 0, depthWrite: false }));
  aro.position.set(FX, FY, 0.05); scene.add(aro);
  const update = (t) => {
    cab.actualizar(t);
    const kA = seg(t, T_TRABAJO, T_TRABAJO + 0.35) * (1 - seg(t, T_ACTUAL + 0.05, T_ACTUAL + 0.4));
    aro.material.opacity = 0.85 * kA; aro.scale.setScalar(1 + 0.04 * (1 - kA));
    camara(camera, t, CAM_CABINA);
  };
  update(18.1);
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.22 };
}
// Marco (anillo rectangular redondeado) plano.
function geoMarco(w, h, r, grosor) {
  const s = roundedRectShape(w, h, r);
  const hueco = roundedRectShape(w - grosor * 2, h - grosor * 2, Math.max(0.01, r - grosor));
  s.holes.push(new THREE.Path(hueco.getPoints(12).reverse()));
  return new THREE.ShapeGeometry(s, 12);
}

// ---------- el mapa de ofertas (escena 7) ----------
// Tarjeta de oferta: caja, título y barra de pago (sin cifras).
// s = { pago 0..1, gris 0..1, borde 0..1, titulo, tomada 0..1 }.
function pantallaOferta(L, s) {
  const clave = [s.pago, q2(s.gris), q2(s.borde), s.titulo, q2(s.brilloBarra)].join();
  pintar(L, clave, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const g = clamp(s.gris);
    c.fillStyle = mezclaHex("#ffffff", "#9a9da5", g); roundRect(c, 8, 8, w - 16, h - 16, 44); c.fill();
    if (s.borde > 0) { c.strokeStyle = `rgba(255,122,61,${s.borde})`; c.lineWidth = 16; roundRect(c, 14, 14, w - 28, h - 28, 40); c.stroke(); }
    // Ícono de caja.
    const naranja = mezclaHex(DRC.naranja, "#6f727a", g);
    c.fillStyle = naranja; roundRect(c, 50, 52, 104, 92, 14); c.fill();
    c.fillStyle = mezclaHex(DRC.naranja2, "#5d6068", g); c.fillRect(50, 80, 104, 14); c.fillRect(94, 52, 16, 92);
    fuente(c, 84); c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = mezclaHex("#1b1c21", "#5a5d66", g);
    c.fillText(s.titulo, 182, 102);
    // Pago: moneda y barra.
    c.fillStyle = naranja; c.beginPath(); c.arc(102, 262, 46, 0, PI * 2); c.fill();
    fuente(c, 64); c.textAlign = "center"; c.fillStyle = mezclaHex("#ffffff", "#c9cbd0", g); c.fillText("$", 102, 266);
    c.fillStyle = mezclaHex("#e7e7eb", "#b4b6bc", g); roundRect(c, 178, 236, w - 230, 54, 27); c.fill();
    const bw = Math.max(54, (w - 230) * s.pago);
    c.fillStyle = mezclaHex(mezclaHex(DRC.naranja, "#ffb27f", s.brilloBarra), "#73767e", g); roundRect(c, 178, 236, bw, 54, 27); c.fill();
  });
}
function tarjetaOferta(pago) {
  const g = new THREE.Group();
  const w = 1.6, h = 0.81;
  const cuerpo = mesh(new THREE.ExtrudeGeometry(roundedRectShape(w - 0.02, h - 0.02, 0.1), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.07), mat("#e9e6e0", { r: 0.7 }));
  g.add(cuerpo);
  const L = lienzo(640, 325);
  const cara = new THREE.Mesh(geoPlaca(w, h, 0.1), basica(L.tex, 1.08, { transparent: true })); cara.position.z = 0.002; g.add(cara);
  g.userData = { L, w, h, pago, cuerpoM: cuerpo };
  return g;
}
// Insignia de check naranja.
function insignia() {
  const L = lienzo(256, 256);
  L.c.fillStyle = DRC.naranja; L.c.beginPath(); L.c.arc(128, 128, 120, 0, PI * 2); L.c.fill();
  L.c.strokeStyle = "#ffffff"; L.c.lineWidth = 9; L.c.beginPath(); L.c.arc(128, 128, 112, 0, PI * 2); L.c.stroke();
  L.c.lineWidth = 30; L.c.lineCap = "round"; L.c.lineJoin = "round"; L.c.beginPath(); L.c.moveTo(70, 132); L.c.lineTo(110, 172); L.c.lineTo(188, 88); L.c.stroke();
  L.tex.needsUpdate = true;
  return new THREE.Mesh(new THREE.CircleGeometry(0.21, 40), basica(L.tex, 1.1, { transparent: true }));
}
// Las cuatro ofertas: dónde cae el centro de cada tarjeta en pantalla (px, con
// la cámara del mapa a mitad de su recorrido), pago y su papel. El lugar en el
// mapa (x, z) se calcula al armar (ubicar()).
const OFERTAS = [
  { id: "A", px: 262, py: 650, pago: 0.92, t0: 0 }, // pago alto: se toma
  { id: "B", px: 768, py: 768, pago: 0.5, t0: 1 },  // cerca: dentro del anillo
  { id: "D", px: 272, py: 1232, pago: 0.58, t0: 2 }, // otra
  { id: "C", px: 796, py: 1272, pago: 0.2, t0: 3 },  // paga poco: se descarta
];
const PALMAS = [[955, 1010, 9]];
const PC = V(); // lugar del carro en el mapa (centro de la pantalla, y 985)
const ALTO_T = 1.0; // altura del centro de la tarjeta sobre su punto
let R_CERCA = 2.5;
// Cámara del mapa: [posición, mira] al llegar y al final (empuje lento).
const CAM_M1 = [[0, 15.2, 9.2], [0, 0, 0.55]], CAM_M2 = [[0.1, 14.5, 8.75], [0.05, 0, 0.5]];
const _ray = new THREE.Raycaster();
function ubicar() {
  const cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.05, 200);
  const m = (i, j) => lerp(CAM_M1[i][j], CAM_M2[i][j], 0.45);
  cam.position.set(m(0, 0), m(0, 1), m(0, 2)); cam.lookAt(m(1, 0), m(1, 1), m(1, 2)); cam.updateMatrixWorld(true);
  const aMundo = (px, py, y) => {
    _ray.setFromCamera(new THREE.Vector2(px / 540 - 1, 1 - py / 960), cam);
    const r = _ray.ray, k = (y - r.origin.y) / r.direction.y;
    return r.origin.clone().addScaledVector(r.direction, k);
  };
  for (const o of OFERTAS) { const p = aMundo(o.px, o.py, ALTO_T); o.x = p.x; o.z = p.z; }
  PC.copy(aMundo(540, 1005, 0)); PC.y = 0;
  const d = (o) => Math.hypot(o.x - PC.x, o.z - PC.z);
  const B = OFERTAS.find((o) => o.id === "B");
  const otras = Math.min(...OFERTAS.filter((o) => o !== B).map(d));
  R_CERCA = d(B) + 0.4 * (otras - d(B));
  return PALMAS.map(([px, py, sd]) => { const p = aMundo(px, py, 0); return [p.x, p.z, sd]; });
}

function diorama(scene, palmas) {
  const g = new THREE.Group(); scene.add(g);
  g.add(at(mesh(G.box(30, 0.3, 30, 0.05), mat("#1f2026", { r: 0.9 })), 0, -0.15, 0));
  g.add(at(mesh(G.box(8, 0.02, 30, 0.01), mat("#1d3346", { r: 0.5 })), 11, 0.005, 0));
  const calle = mat("#3d4049", { r: 0.85 }), raya = mat("#6b6e78", { r: 0.8 });
  const ZC = [PC.z - 4.6, PC.z + 0.85, PC.z + 5.6], XC = [PC.x - 3.3, PC.x + 3.3];
  for (const z of ZC) g.add(at(mesh(new THREE.BoxGeometry(30, 0.02, 0.95), calle, false), 0, 0.01, z));
  for (const x of XC) g.add(at(mesh(new THREE.BoxGeometry(0.95, 0.02, 30), calle, false), x, 0.011, 0));
  for (let x = -14; x < 14; x += 1.1) for (const z of ZC) if (XC.every((c) => Math.abs(x - c) > 0.7)) g.add(at(mesh(new THREE.BoxGeometry(0.45, 0.005, 0.07), raya, false), x, 0.022, z));
  // Manzanas bajas (lejos de los puntos de las ofertas y del carro).
  const r = prng(5), cuadra = [mat("#2a2c34", { r: 0.85 }), mat("#30323b", { r: 0.85 }), mat("#25382e", { r: 0.9 })];
  const libres = [...OFERTAS.map((o) => [o.x, o.z]), ...palmas, [PC.x, PC.z], [PC.x - 1.2, PC.z - 0.6], [PC.x + 1.2, PC.z - 0.6]];
  for (const cx of [-6.6, -1.65, 1.65, 6.6].map((x) => x + PC.x)) for (const cz of [-7.1, -1.9, 3.2, 8.1].map((z) => z + PC.z)) {
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {
      const x = cx + dx, z = cz + dz;
      if (libres.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) continue;
      const h = 0.12 + r() * 0.35, m = cuadra[(r() * 3) | 0];
      g.add(at(mesh(G.box(1.45, h, 1.45, 0.08), m), x, h / 2, z));
    }
  }
  for (const [x, z, sd] of palmas) {
    const p = palmera({ alto: 1.0, semilla: sd, inclinacion: 0.2, dir: 0.8 }); p.position.set(x, 0, z); p.scale.setScalar(0.55); g.add(p);
  }
  const plaza = new THREE.Group(); plaza.position.copy(PC); g.add(plaza);
  // El carro estacionado (cajón pintado y letrero «P»).
  const car = auto(); car.rotation.y = PI / 2; car.scale.setScalar(0.62); plaza.add(car);
  const blanco = mat("#d9dbe0", { r: 0.8 });
  for (const x of [-1.0, 1.0]) plaza.add(at(mesh(new THREE.BoxGeometry(0.06, 0.006, 0.95), blanco, false), x, 0.012, 0));
  const letrero = new THREE.Group(); letrero.position.set(-1.35, 0, 0.3); letrero.scale.setScalar(0.7); plaza.add(letrero);
  letrero.add(at(mesh(G.cyl(0.03, 0.03, 0.75, 10), mat("#9ea2ab", { r: 0.5, m: 0.4 })), 0, 0.375, 0));
  const Lp = lienzo(128, 128); Lp.c.fillStyle = DRC.naranja; roundRect(Lp.c, 4, 4, 120, 120, 22); Lp.c.fill();
  fuente(Lp.c, 96); Lp.c.fillStyle = "#fff"; Lp.c.textAlign = "center"; Lp.c.textBaseline = "middle"; Lp.c.fillText("P", 64, 70); Lp.tex.needsUpdate = true;
  letrero.add(at(mesh(G.box(0.34, 0.34, 0.04, 0.03), mat(DRC.naranja2, { r: 0.6 })), 0, 0.88, 0));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), basica(Lp.tex, 1.05)); pl.position.set(0, 0.88, 0.022); letrero.add(pl);
  return sombras(g);
}

// ======================================================================
// 7. ELIGES (21.8–28.14)
// ======================================================================
export async function eliges(ctx) {
  const { scene, camera, key: sol } = stage(LUZ_CABINA);
  sol.target.position.set(0, 0, 0);
  const cab = cabina(ctx, scene);
  const palmas = ubicar();
  const mapa = diorama(scene, palmas); mapa.visible = false;
  // Velo pegado a la cámara: el paso de la pantalla al diorama (fundido al color del mapa).
  scene.add(camera);
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: "#1f2026", transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  velo.position.z = -0.2; velo.renderOrder = 50; camera.add(velo);
  // Ofertas: tarjeta, palito y punto en el suelo.
  const pin = mat(DRC.naranja, { r: 0.5 }), pinGris = mat("#6f727a", { r: 0.6 });
  const of = OFERTAS.map((o) => {
    const t = tarjetaOferta(o.pago); scene.add(t);
    const palo = mesh(G.cyl(0.025, 0.025, 1, 10), pin); scene.add(palo);
    const punto = mesh(G.cyl(0.13, 0.13, 0.03, 28), pin); punto.position.set(o.x, 0.03, o.z); scene.add(punto);
    return { ...o, t, palo, punto };
  });
  const ofId = Object.fromEntries(of.map((o) => [o.id, o]));
  // Anillo «cerca de ti» alrededor del carro.
  const anillo = new THREE.Group(); anillo.position.set(PC.x, 0.03, PC.z); scene.add(anillo);
  const anM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.75, 0.38), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const fiM = new THREE.MeshBasicMaterial({ color: DRC.naranja, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const borde = new THREE.Mesh(new THREE.RingGeometry(R_CERCA - 0.07, R_CERCA, 120).rotateX(-PI / 2), anM); anillo.add(borde);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(R_CERCA - 0.07, 120).rotateX(-PI / 2), fiM); anillo.add(fondo);
  const onda = new THREE.Mesh(new THREE.RingGeometry(R_CERCA - 0.04, R_CERCA, 120).rotateX(-PI / 2), anM.clone()); anillo.add(onda);
  // Check de la tomada, mano y onda del toque.
  const chk = insignia(); scene.add(chk);
  const mn = mano(); scene.add(mn);
  const toqueM = new THREE.MeshBasicMaterial({ color: DRC.naranja, transparent: true, opacity: 0, depthWrite: false });
  const toque = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 40), toqueM); scene.add(toque);

  const _q = new THREE.Quaternion(), _v = V(), _r = V(), _u = V(), _f = V();
  // Centro de una tarjeta en el mundo.
  const centro = (o) => _v.set(o.x, ALTO_T, o.z);
  // Mano: la punta del índice en el punto p (frente de la tarjeta), girada a la cámara.
  const ponerMano = (p, k, giro, empuje, lado = 1) => {
    mn.visible = k > 0.001;
    const e = Math.max(0.001, E.out(clamp(k)));
    mn.scale.set(e * lado, e, e); // lado -1: la mano izquierda (espejo), entra por la izquierda
    mn.quaternion.copy(camera.quaternion);
    mn.rotateZ(giro);
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); _f.set(0, 0, 1).applyQuaternion(camera.quaternion);
    mn.position.copy(p).addScaledVector(_f, 0.06 + empuje).addScaledVector(_r, 0).addScaledVector(_u, 0);
  };
  // Mano en un toque: aparece debajo a la derecha, sube, toca, vuelve y se va.
  const mov = (t, tToca, p, lado = 1) => {
    const kIn = seg(t, tToca - 0.45, tToca - 0.15, E.out), kOut = seg(t, tToca + 0.3, tToca + 0.62, E.inOut);
    const k = kIn * (1 - kOut);
    if (k <= 0.001) return false;
    const lejos = (1 - seg(t, tToca - 0.45, tToca, E.out)) + seg(t, tToca + 0.2, tToca + 0.62, E.in);
    const pres = Math.sin(clamp((t - tToca) / 0.18) * PI) * 0.03;
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const q = p.clone().addScaledVector(_r, 0.28 * lejos * lado).addScaledVector(_u, -0.36 * lejos);
    ponerMano(q, k, 0.42 * lado, -pres + 0.02 * lejos, lado);
    return true;
  };

  const update = (t) => {
    const enMapa = t >= T_SW;
    cab.g.visible = !enMapa; mapa.visible = enMapa;
    cab.actualizar(t);
    if (!enMapa) camara(camera, t, CAM_CABINA);
    else camara(camera, t, [
      [T_SW, [PC.x, 6.5, PC.z + 1.2], [PC.x, 0, PC.z]],
      [T_SW + 0.75, CAM_M1[0], CAM_M1[1], E.out],
      [28.3, CAM_M2[0], CAM_M2[1], E.lin],
    ]);
    camera.updateMatrixWorld(true);
    velo.material.opacity = clamp(1 - Math.abs(t - T_SW) / 0.14);
    velo.visible = velo.material.opacity > 0;
    // Ofertas.
    for (const o of of) {
      const vis = enMapa;
      const tIn = T_SW + 0.18 + o.t0 * 0.18;
      const kPalo = seg(t, tIn, tIn + 0.3, E.out), kT = seg(t, tIn + 0.15, tIn + 0.55, E.outBack);
      let gris = 0, bordeK = 0, brillo = 0, titulo = "Oferta", escala = 1, sale = 0, atenua = 0;
      if (o.id === "C") { gris = seg(t, T_SOLO + 0.3, T_SOLO + 0.6); sale = seg(t, T_SOLO + 0.75, T_SOLO + 1.2, E.in); }
      if (o.id === "B") { bordeK = seg(t, T_CERCA + 0.25, T_CERCA + 0.55); escala += 0.06 * bordeK; if (bordeK > 0.5) titulo = "Cerca"; atenua = seg(t, T_O + 0.05, T_O + 0.4) * 0.2; }
      if (o.id === "D") atenua = seg(t, T_O + 0.05, T_O + 0.4) * 0.2;
      if (o.id === "A") {
        bordeK = seg(t, T_O + 0.1, T_O + 0.4); brillo = seg(t, T_O + 0.1, T_O + 0.35) * (1 - seg(t, T_PAGO + 0.4, T_PAGO + 0.7));
        escala += 0.08 * bordeK;
        if (t >= T_PAGO + 0.35) titulo = "Tomada";
      }
      const s = kT * (1 - sale) * escala;
      o.t.visible = vis && s > 0.001;
      o.t.scale.setScalar(Math.max(0.001, s));
      const c = centro(o).clone();
      c.y -= 0.35 * sale;
      o.t.position.copy(c);
      o.t.quaternion.copy(camera.quaternion);
      pantallaOferta(o.t.userData.L, { pago: o.pago, gris, borde: bordeK, titulo, brilloBarra: brillo });
      o.t.children[1].material.color.setScalar(1.08 * (1 - atenua));
      o.t.userData.cuerpoM.material = gris > 0.5 ? pinGris : o.t.userData.cuerpoM.material;
      // Palito: del punto del suelo al borde de abajo de la tarjeta.
      _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const abajo = c.clone().addScaledVector(_u, -(o.t.userData.h / 2) * s);
      const pie = V(o.x, 0.03, o.z);
      const kp = kPalo * (1 - seg(t, T_SOLO + 1.0, T_SOLO + 1.35) * (o.id === "C" ? 1 : 0));
      const top = pie.clone().lerp(abajo, kp);
      const len = Math.max(0.001, top.distanceTo(pie));
      o.palo.visible = vis && kp > 0.01;
      o.palo.position.copy(pie).add(top).multiplyScalar(0.5);
      o.palo.scale.set(1, len, 1);
      o.palo.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(pie).normalize());
      o.palo.material = o.id === "C" && gris > 0.5 ? pinGris : pin;
      o.punto.visible = vis && kp > 0.01;
      o.punto.scale.setScalar(Math.max(0.001, kp));
      o.punto.material = o.palo.material;
    }
    // Anillo «cerca de ti».
    const kA = seg(t, T_CERCA, T_CERCA + 0.45, E.out);
    anillo.visible = enMapa && kA > 0.001;
    anillo.scale.setScalar(Math.max(0.001, kA));
    anM.opacity = 0.95 * kA * (1 - 0.45 * seg(t, T_O, T_O + 0.4));
    fiM.opacity = 0.16 * kA * (1 - 0.5 * seg(t, T_O, T_O + 0.4));
    const ph = ((t - T_CERCA - 0.45) / 1.1) % 1;
    onda.visible = t > T_CERCA + 0.45 && t < T_O + 0.3;
    onda.scale.setScalar(0.25 + 0.75 * ph); onda.material.opacity = 0.7 * (1 - ph);
    // Mano: descarta la C en «solo tomas»; toma la A en «pago».
    const pC = centro(ofId.C).clone(), pA = centro(ofId.A).clone();
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    pC.addScaledVector(_r, 0.12).addScaledVector(_u, -0.04);
    pA.addScaledVector(_r, -0.2).addScaledVector(_u, -0.08);
    const T_TC = T_SOLO + 0.28, T_TA = T_PAGO + 0.3;
    if (!(enMapa && mov(t, T_TC, pC)) && !(enMapa && mov(t, T_TA, pA, -1))) mn.visible = false;
    // Onda del toque.
    const tt = t < T_TA - 0.4 ? T_TC : T_TA, kT2 = clamp((t - tt) / 0.4);
    toque.visible = enMapa && t > tt && kT2 < 1;
    toque.position.copy(tt === T_TC ? pC : pA).addScaledVector(_f.set(0, 0, 1).applyQuaternion(camera.quaternion), 0.03);
    toque.quaternion.copy(camera.quaternion);
    toque.scale.setScalar(1 + 2.2 * kT2); toqueM.opacity = 0.9 * (1 - kT2);
    // Check de la tomada (esquina de arriba a la derecha de la A).
    const kC = seg(t, T_TA + 0.05, T_TA + 0.4, E.outBack);
    chk.visible = enMapa && kC > 0.001;
    chk.scale.setScalar(Math.max(0.001, kC));
    const sA = ofId.A.t.scale.x;
    chk.position.copy(centro(ofId.A)).addScaledVector(_r, (ofId.A.t.userData.w / 2 - 0.08) * sA).addScaledVector(_u, (ofId.A.t.userData.h / 2 - 0.06) * sA).addScaledVector(_f, 0.05);
    chk.quaternion.copy(camera.quaternion);
  };
  update(21.8);
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.22 };
}

// ======================================================================
// 8. CIERRE (28.14–35.46; la tarjeta HTML tapa desde 30.7)
// ======================================================================
// Calendario de paletas (como un reloj de aeropuerto): la paleta de arriba cae
// sobre la de abajo y pasa de HOY a MAÑANA.
function caraPaleta(txt, mitad) {
  const L = lienzo(760, 260);
  const c = L.c, w = L.w, h = L.h;
  c.fillStyle = "#1d1e24"; roundRect(c, 0, mitad === "arriba" ? 0 : -40, w, h + 40, 40); c.fill();
  fuente(c, txt.length > 4 ? 142 : 220); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f5f5f7";
  c.fillText(txt, w / 2, mitad === "arriba" ? h + 10 : 10);
  L.tex.needsUpdate = true;
  return L.tex;
}
function calendario() {
  const g = new THREE.Group();
  const W = 3.3, HP = 1.1; // ancho y alto de cada media paleta
  const tapa = mat("#f1eee8", { r: 0.75 });
  g.add(at(mesh(G.box(W + 0.36, 3.5, 0.34, 0.16), tapa), 0, -0.5, -0.2)); // de y -2.25 a 1.25
  g.add(at(mesh(G.box(W + 0.4, 0.62, 0.4, 0.16), mat(DRC.naranja, { r: 0.55 })), 0, HP + 0.36, -0.17));
  for (const x of [-1.0, 1.0]) { const a = mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 28), mat("#c9ccd4", { r: 0.4, m: 0.6 })); a.position.set(x, HP + 0.68, -0.17); g.add(a); }
  const pl = (tex) => new THREE.Mesh(new THREE.PlaneGeometry(W, HP), basica(tex, 1.05, { transparent: true }));
  const arribaM = pl(caraPaleta("MAÑANA", "arriba")); arribaM.position.set(0, HP / 2 + 0.01, 0.01); g.add(arribaM);
  const abajoH = pl(caraPaleta("HOY", "abajo")); abajoH.position.set(0, -HP / 2 - 0.01, 0.01); g.add(abajoH);
  // Paleta que cae: frente = mitad de arriba de HOY; dorso = mitad de abajo de MAÑANA.
  const eje = new THREE.Group(); eje.position.set(0, 0, 0.03); g.add(eje);
  const frente = pl(caraPaleta("HOY", "arriba")); frente.position.y = HP / 2 + 0.01; eje.add(frente);
  const dorso = pl(caraPaleta("MAÑANA", "abajo")); dorso.rotation.x = PI; dorso.position.set(0, HP / 2 + 0.01, -0.004); eje.add(dorso);
  g.add(at(mesh(G.box(W + 0.06, 0.035, 0.05, 0.015), mat("#0c0c0e", { r: 0.6 })), 0, 0, 0.01));
  // Interruptor «Disponible» debajo de las paletas.
  const Li = lienzo(760, 170);
  const inter = new THREE.Mesh(new THREE.PlaneGeometry(W, (W * 170) / 760), basica(Li.tex, 1.08, { transparent: true }));
  inter.position.set(0, -HP - 0.48, 0.01); g.add(inter);
  const pintarI = (k) => pintar(Li, String(q2(k)), (c, w, h) => {
    c.clearRect(0, 0, w, h);
    fuente(c, 84); c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = mezclaHex("#7a7d86", "#1b1c21", k);
    c.fillText("Disponible", 30, h / 2 + 6);
    interruptor(c, w - 30 - 100, h / 2, 200, 100, k);
  });
  g.userData = { eje, frente, dorso, pintarI, W, HP };
  return sombras(g);
}
// Pastilla «18+ · licencia válida».
function pastilla() {
  const L = lienzo(1024, 150);
  const c = L.c;
  c.fillStyle = "rgba(255,255,255,0.1)"; roundRect(c, 4, 4, 1016, 142, 71); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 4; c.stroke();
  fuente(c, 78); c.textAlign = "center"; c.textBaseline = "middle";
  const a = "18+", b = "  ·  licencia válida";
  const wa = c.measureText(a).width, wb = c.measureText(b).width, x0 = 512 - (wa + wb) / 2;
  c.textAlign = "left"; c.fillStyle = DRC.naranja; c.fillText(a, x0, 80); c.fillStyle = "#f5f5f7"; c.fillText(b, x0 + wa, 80);
  L.tex.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6 * 150 / 1024), basica(L.tex, 1.08, { transparent: true }));
}

export async function cierre(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#1b1c22", bottom: "#0c0c0e", fov: 30, keyColor: "#ffe9d6", key: 2.6, keyPos: [4, 10, 9],
    rimColor: "#ffb08a", rim: 1.4, rimPos: [-6, 5, -7], hemiTop: "#e6e8ff", hemiBottom: "#2a1a12", hemi: 0.8, shadowSize: 7,
  });
  sol.target.position.set(0, 0, 0);
  // Brillo naranja detrás (como la tarjeta de cierre que viene).
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshBasicMaterial({ map: haloTex(), color: new THREE.Color(0.55, 0.22, 0.08), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  brillo.position.set(0, 1, -8); scene.add(brillo);
  // Fila: carro, van y moto, cada uno en su disco.
  const fila = new THREE.Group(); scene.add(fila);
  const veh = [
    { o: auto(), x: -2.45, s: 0.95, ry: 0.42 },
    { o: van(), x: 0, s: 0.74, ry: 0.42 },
    { o: moto(), x: 2.45, s: 0.92, ry: 0.42 },
  ].map((v, i) => {
    const base = new THREE.Group(); base.position.x = v.x; fila.add(base);
    base.add(at(mesh(G.cyl(1.05, 1.1, 0.16, 48), mat("#24252c", { r: 0.7 })), 0, -0.08, 0));
    base.add(at(mesh(new THREE.TorusGeometry(1.075, 0.035, 10, 64).rotateX(PI / 2), mat(DRC.naranja, { r: 0.55 })), 0, -0.02, 0));
    const pv = new THREE.Group(); base.add(pv);
    v.o.scale.setScalar(v.s); v.o.rotation.y = v.ry; pv.add(v.o);
    return { ...v, base, pv, i };
  });
  sombras(fila);
  const pas = pastilla(); scene.add(pas);
  const cal = calendario(); scene.add(cal);
  const update = (t) => {
    // Fila centrada; en «puedes» sube para dejar sitio al calendario.
    // (la fila va 0.2 a la izquierda: la zona segura es x 60–960, centro 510)
    const kSube = seg(t, T_PUEDES - 0.38, T_PUEDES + 0.08);
    fila.position.set(-0.2, lerp(0.35, 1.56, kSube), 0);
    fila.scale.setScalar(lerp(0.84, 0.7, kSube));
    for (const v of veh) {
      const t0 = 28.12 + v.i * 0.13;
      const k = clamp((t - t0) / 0.5);
      // Salto: sale del disco, sube y cae con un rebote; en «hoy» un saltito más.
      const y = k < 1 ? Math.sin(k * PI) * 0.9 : 0;
      const k2 = clamp((t - (T_HOY + 0.05 + v.i * 0.1)) / 0.32);
      v.pv.position.y = y + Math.sin(k2 * PI) * 0.28;
      v.pv.scale.setScalar(Math.max(0.001, E.outBack(clamp(k * 1.6))));
      v.pv.rotation.y = (1 - E.out(k)) * -0.6;
      v.base.scale.setScalar(Math.max(0.001, E.out(seg(t, 27.95 + v.i * 0.08, 28.3 + v.i * 0.08))));
    }
    const kP = seg(t, T_HOY + 0.1, T_HOY + 0.45, E.outBack);
    pas.scale.setScalar(Math.max(0.001, kP));
    pas.position.set(-0.2, lerp(-0.8, 1.06, kSube), 0.8);
    pas.scale.multiplyScalar(lerp(1, 0.86, kSube));
    // Calendario: entra en «puedes», cae la paleta en «activo», «Disponible» en «mañana».
    const kC = seg(t, T_PUEDES + 0.06, T_PUEDES + 0.5, E.out); // sin pasarse: no toca la pastilla
    cal.visible = kC > 0.001;
    cal.scale.setScalar(Math.max(0.001, kC * 0.75));
    cal.position.set(-0.2, lerp(-2.7, -0.99, E.out(clamp(kC))), 0.6);
    const kF = seg(t, T_ACTIVO + 0.02, T_ACTIVO + 0.36, E.in);
    const reb = Math.sin(clamp((t - T_ACTIVO - 0.36) / 0.18) * PI) * 0.06;
    cal.userData.eje.rotation.x = kF * PI - reb;
    cal.userData.frente.visible = kF < 0.5; cal.userData.dorso.visible = kF >= 0.5;
    cal.userData.pintarI(seg(t, T_MANANA + 0.05, T_MANANA + 0.35));
    camera.position.set(0, 6.2, 24.5 - 0.6 * seg(t, 28.1, 31.2, E.lin));
    camera.lookAt(0, 0.1, 0);
  };
  update(28.14);
  return { scene, camera, update, bloom: 0.4, envI: 0.6, vig: 0.22 };
}
