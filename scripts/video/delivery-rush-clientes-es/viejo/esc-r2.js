// Escenas 4 y 5 de «Delivery Rush: conductores» (segundos del video, tiempos.json):
//  bucle    12.31 a 13.7  «¿Y cuánto te queda?»: un recibo con tres líneas
//                         borrosas y un «?» que late; el fondo se apaga.
//  ganancia 13.7 a 18.1   «Tuyo, el ochenta y cinco por ciento de la tarifa.
//                         Y todas tus propinas.»: la barra de la tarifa se parte
//                         (85 naranja hacia «Tú recibes»; el trozo gris del 15 se
//                         queda 1 s con su etiqueta «Comisión» y vuela a la línea
//                         «Comisión» del recibo), un
//                         frasco de propinas se llena con «100 %» y el recibo se
//                         aclara línea por línea (Cliente pagó · Comisión · Tú recibes).
// Las dos escenas son la MISMA animación continua (armar): el fundido de 13.7
// mezcla dos cuadros idénticos y no se nota el corte. Todo es función de t.
//
// Encuadre: cámara de 30° a la distancia D, así 1 unidad = 100 px en z = 0 y
// el centro de la pantalla (540, 960) es el origen. wx(px), wy(py) pasan de
// píxeles a unidades. Zona de acción: y 560 a 1370, x 60 a 960.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mesh, canvasTex, roundRect, text3d } from "./kit.js";
import { DRC } from "./drf-kit.js";

const PI = Math.PI;
const D = 9.6 / Math.tan((15 * PI) / 180);
const wx = (px) => (px - 540) / 100, wy = (py) => (960 - py) / 100;
const bump = (t, a, d) => (t <= a || t >= a + d ? 0 : Math.sin((PI * (t - a)) / d));
const COL = { papel: "#fbf8f2", tinta: "#17181c", gris: "#9a9da6", borroso: "#d3cec6", textoB: "#a39e95", oro: "#ffc23d", oro2: "#e9a21c" };

function uMat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.6, metalness: 0, transparent: !!o.tr, opacity: o.op ?? 1, depthWrite: o.dw ?? true,
    side: o.side ?? THREE.FrontSide, ...(o.map ? { map: o.map } : {}),
    ...(o.emi ? { emissive: new THREE.Color("#ffffff"), emissiveMap: o.map, emissiveIntensity: o.emi } : {}),
  });
}
function sombras(g) { g.traverse((o) => { if (o.isMesh && !o.userData.plano) { o.castShadow = true; o.receiveShadow = true; } }); return g; }
const mezcla = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getStyle();
// Caja redondeada con el borde izquierdo en x = 0 (crece hacia la derecha con scale.x).
function barraGeo(w, h, d, r) {
  const s = new THREE.Shape(), x0 = 0, y0 = -h / 2;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(d - 0.06) / 2);
  // UV del frente: u de 0 (izquierda) a 1 (derecha), para el barrido de color.
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, clamp(p.getX(i) / w), clamp((p.getY(i) - y0) / h));
  return g;
}
// Silueta del recibo: arriba con esquinas redondas, abajo en dientes de sierra.
function reciboShape(w, h, n = 12, zig = 0.2, r = 0.14) {
  const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  s.moveTo(x0, y0 + zig);
  s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1);
  s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r);
  s.lineTo(x1, y0 + zig);
  const dw = w / n;
  for (let i = n - 1; i >= 0; i--) { s.lineTo(x0 + (i + 0.5) * dw, y0); s.lineTo(x0 + i * dw, y0 + zig); }
  return s;
}
function estrella(r = 0.5) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 2, rr = i % 2 ? r * 0.32 : r;
    i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return new THREE.ShapeGeometry(s);
}

// ---------- recibo (textura) ----------
const RW = 4.4, RH = 4.85, CW = 1024, CH = 1080, BW = 700, U = 4.36 / CW; // U: unidades por px del lienzo
const LINEAS = [
  // texto, y del texto, y de la barra, ancho final, color final, ancho borroso
  ["Cliente pagó", 320, 375, 1, "#2a2c33", 0.72],
  ["Comisión", 555, 610, 0.15, COL.gris, 0.5],
  ["Tú recibes", 790, 845, 0.85, DRC.naranja, 0.62],
];
function rayas(g, y) {
  g.strokeStyle = "#cfc9bf"; g.lineWidth = 6; g.setLineDash([18, 14]);
  g.beginPath(); g.moveTo(48, y); g.lineTo(CW - 48, y); g.stroke(); g.setLineDash([]);
}
function dibujarRecibo(g, st) {
  g.fillStyle = COL.papel; g.fillRect(0, 0, CW, CH);
  // Encabezado: «Tú» en el círculo naranja (el conductor) y «Tu viaje».
  g.fillStyle = DRC.naranja; g.beginPath(); g.arc(112, 120, 68, 0, PI * 2); g.fill();
  g.fillStyle = "#ffffff"; g.font = "700 62px Poppins"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Tú", 112, 126);
  g.fillStyle = COL.tinta; g.textAlign = "left"; g.font = "700 84px Poppins"; g.fillText("Tu viaje", 210, 126);
  rayas(g, 240);
  LINEAS.forEach(([txt, ly, by, wf, col, wp], i) => {
    const c = st.c[i], blur = (1 - c) * (17 + st.sh);
    g.save();
    if (blur > 0.4) g.filter = `blur(${blur.toFixed(1)}px)`;
    g.fillStyle = mezcla(COL.textoB, COL.tinta, c); g.font = "700 92px Poppins"; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(txt, 64, ly);
    // «Comisión» y «Tú recibes» ya tienen su largo cuando las tapa la barra que llega.
    const w = (i >= 1 && c > 0 ? wf : lerp(wp, wf, E.inOut(c))) * BW;
    g.fillStyle = mezcla(COL.borroso, col, c); roundRect(g, 64, by, w, 60, 30); g.fill();
    if (i === 2 && c > 0.01) { g.globalAlpha = c; g.fillStyle = DRC.naranja2; g.font = "700 92px Poppins"; g.fillText("85 %", 64 + w + 30, by + 36); }
    g.restore();
  });
  rayas(g, 990);
}
// Centro de la barra de «Tú recibes» y de su «85 %», en unidades del recibo.
const L3 = { x0: -2.18 + 64 * U, w: 0.85 * BW * U, y: 4.6 / 2 + 0.125 - 875 * U, h: 60 * U };
L3.txt = -2.18 + (64 + 0.85 * BW + 30 + 120) * U;
// Barra y texto de «Comisión» en unidades del recibo.
const L2 = { x0: -2.18 + 64 * U, w: 0.15 * BW * U, y: 4.6 / 2 + 0.125 - 640 * U, h: 60 * U, tx: -2.18 + (64 + 215) * U, ty: 4.6 / 2 + 0.125 - 555 * U };

// ---------- etiqueta del frasco ----------
function dibujarEtiqueta(g, W, H, p) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#ffffff"; roundRect(g, 6, 6, W - 12, H - 12, 46); g.fill();
  g.strokeStyle = DRC.naranja; g.lineWidth = 10; roundRect(g, 10, 10, W - 20, H - 20, 42); g.stroke();
  g.fillStyle = COL.tinta; g.font = "700 80px Poppins"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Propinas", W / 2, 84);
  if (p > 0.001) {
    g.save(); g.translate(W / 2, 214); g.scale(p, p);
    g.fillStyle = DRC.naranja2; g.font = "700 150px Poppins"; g.fillText("100 %", 0, 8);
    g.restore();
  }
}

// ======================================================================
async function armar(ctx) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.5, 200);

  // --- luces ---
  const hemi = new THREE.HemisphereLight("#fff4ea", "#2a2420", 1.0); scene.add(hemi);
  const sol = new THREE.DirectionalLight("#fff1e0", 2.6);
  sol.position.set(-6, 9, 16); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, near: 1, far: 50 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02; sol.shadow.radius = 4;
  scene.add(sol); scene.add(sol.target);
  const relleno = new THREE.DirectionalLight("#ffd9c2", 0.55); relleno.position.set(8, -2, 10); scene.add(relleno);
  const luces = [hemi, sol, relleno];

  // --- fondo: tablero carbón con puntos y un brillo naranja ---
  const ZF = -0.25;
  const puntos = canvasTex(64, 64, (g, W, H) => {
    g.fillStyle = "#2f3138"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#3d4048"; g.beginPath(); g.arc(W / 2, H / 2, 5, 0, PI * 2); g.fill();
  }, { repeat: [28, 48] });
  const tablero = new THREE.Mesh(new THREE.PlaneGeometry(14, 24), uMat("#ffffff", { map: puntos, r: 0.95 }));
  tablero.position.z = ZF; tablero.receiveShadow = true; scene.add(tablero);
  const brilloTex = canvasTex(256, 256, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, "rgba(255,122,61,0.55)"); gr.addColorStop(0.55, "rgba(255,122,61,0.16)"); gr.addColorStop(1, "rgba(255,122,61,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: brilloTex, transparent: true, depthWrite: false, toneMapped: false }));
  brillo.position.set(0.2, -0.3, ZF + 0.02); scene.add(brillo);

  // --- recibo ---
  const rec = new THREE.Group(); scene.add(rec);
  const papel = mesh(new THREE.ExtrudeGeometry(reciboShape(RW, RH), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 }), uMat(COL.papel, { r: 0.85 }));
  rec.add(papel);
  const cvR = document.createElement("canvas"); cvR.width = CW; cvR.height = CH;
  const gR = cvR.getContext("2d");
  const texR = new THREE.CanvasTexture(cvR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = 8;
  const caraMat = uMat("#ffffff", { map: texR, emi: 0.3, r: 0.8 });
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(4.36, 4.6), caraMat);
  cara.position.set(0, RH / 2 - 2.3, 0.13); cara.receiveShadow = true; cara.userData.plano = true; rec.add(cara);
  let claveR = "";
  const recibo = (st) => {
    const k = st.c.map((v) => v.toFixed(2)).join() + "|" + st.sh.toFixed(1);
    if (k === claveR) return; claveR = k;
    dibujarRecibo(gR, st); texR.needsUpdate = true;
  };
  sombras(rec);

  // --- insignia «?» ---
  const insignia = new THREE.Group(); scene.add(insignia);
  const IR = 0.75;
  const disco = mesh(new THREE.CylinderGeometry(IR, IR, 0.24, 48), uMat(DRC.naranja, { r: 0.55 }));
  disco.rotation.x = PI / 2; insignia.add(disco);
  const borde = mesh(new THREE.TorusGeometry(IR - 0.02, 0.05, 12, 48), uMat("#ffffff", { r: 0.6 }));
  borde.position.z = 0.12; insignia.add(borde);
  const blanco = uMat("#ffffff", { r: 0.45 });
  const preg = text3d(ctx.font, "?", { size: 0.95, depth: 0.12, mat: blanco, side: blanco });
  preg.position.set(0, 0, 0.2); insignia.add(preg);
  sombras(insignia);
  const IX = wx(850), IY = wy(700);
  const ondas = [12.66, 13.17].map((b) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(IR, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: DRC.naranja, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(IX, IY, 0.1); scene.add(m); return { m, b };
  });

  // --- barra de la tarifa (85 + 15) ---
  const BX0 = wx(80), BY = wy(655), BH = 1.3, BD = 0.36, BZ = 0.2, TOT = 8.2, LW = 0.85 * TOT, RW2 = 0.15 * TOT, GAP = 0.04;
  const barrido = canvasTex(2, 1, (g) => { g.fillStyle = DRC.naranja; g.fillRect(0, 0, 1, 1); g.fillStyle = "#f5f5f7"; g.fillRect(1, 0, 1, 1); });
  barrido.magFilter = barrido.minFilter = THREE.NearestFilter; barrido.generateMipmaps = false;
  barrido.wrapS = barrido.wrapT = THREE.ClampToEdgeWrapping;
  const matL = uMat("#ffffff", { map: barrido, tr: true, r: 0.55 });
  const L = mesh(barraGeo(LW, BH, BD, 0.16), matL); scene.add(L);
  const matR = uMat("#f5f5f7", { r: 0.6, tr: true });
  const geoR = barraGeo(RW2, BH, BD, 0.16); geoR.translate(-RW2 / 2, 0, 0);
  const R = mesh(geoR, matR); scene.add(R);
  // «Tarifa» escrita sobre la barra blanca antes del barrido.
  // Oscura desde el primer cuadro: se descubre con la barra que crece (no se funde).
  const tarTex = canvasTex(512, 160, (g, W, H) => { g.fillStyle = COL.tinta; g.font = "700 104px Poppins"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("Tarifa", 6, H / 2 + 6); });
  const tarMat = new THREE.MeshBasicMaterial({ map: tarTex, transparent: true, depthWrite: false, toneMapped: false });
  const tarGeo = new THREE.PlaneGeometry(2.4, 0.75); tarGeo.translate(1.2, 0, 0);
  const tarifa = new THREE.Mesh(tarGeo, tarMat); scene.add(tarifa);
  // Etiqueta «Comisión» del trozo gris (sin cifra).
  const comTex = canvasTex(512, 160, (g, W, H) => {
    g.fillStyle = COL.gris; roundRect(g, 4, 4, W - 8, H - 8, (H - 8) / 2); g.fill();
    g.fillStyle = COL.tinta; g.font = "700 84px Poppins"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Comisión", W / 2, H / 2 + 6);
  });
  const comMat = new THREE.MeshBasicMaterial({ map: comTex, transparent: true, depthWrite: false, toneMapped: false });
  const comision = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6875), comMat); scene.add(comision);
  // «85 %» en 3D sobre la parte naranja.
  const mat85 = uMat("#ffffff", { r: 0.45, tr: true });
  const t85 = text3d(ctx.font, "85 %", { size: 0.9, depth: 0.12, mat: mat85, side: mat85 }); scene.add(t85);
  sombras(t85);

  // --- frasco de propinas ---
  const JX = wx(262), JY = wy(1312), JZ = 0.8, JR = 1.45, JH = 4.2, ZS = 0.7, FH = JH - 0.42;
  const frasco = new THREE.Group(); frasco.position.set(JX, JY, JZ); scene.add(frasco);
  const vidrioM = uMat("#d6ecff", { tr: true, op: 0.24, dw: false, side: THREE.DoubleSide, r: 0.2 });
  const vidrio = new THREE.Mesh(new THREE.CylinderGeometry(JR, JR * 0.96, JH, 56, 1, true), vidrioM);
  vidrio.position.y = JH / 2; vidrio.scale.z = ZS; frasco.add(vidrio);
  const base = mesh(new THREE.CylinderGeometry(JR * 0.96, JR * 0.96, 0.12, 56), uMat("#bcd9f2", { tr: true, op: 0.55, r: 0.3 }));
  base.position.y = 0.06; base.scale.z = ZS; frasco.add(base);
  const aro = mesh(new THREE.TorusGeometry(JR, 0.1, 14, 64), uMat(DRC.naranja, { r: 0.5 }));
  aro.rotation.x = PI / 2; aro.position.y = JH; aro.scale.y = ZS; frasco.add(aro);
  const reflejo = new THREE.Mesh(new THREE.PlaneGeometry(0.16, JH * 0.7), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }));
  reflejo.position.set(-JR * 0.62, JH * 0.52, JR * ZS * 0.8); reflejo.userData.plano = true; frasco.add(reflejo);
  // Relleno de monedas: cilindro dorado con rayas de canto, sube con el nivel.
  const rayasTex = canvasTex(64, 64, (g, W, H) => { g.fillStyle = COL.oro; g.fillRect(0, 0, W, H); g.fillStyle = COL.oro2; g.fillRect(0, H * 0.72, W, H * 0.28); }, { repeat: [1, 10] });
  const relleno2 = mesh(new THREE.CylinderGeometry(JR - 0.13, JR * 0.96 - 0.13, 1, 48), uMat("#ffffff", { map: rayasTex, r: 0.5 }));
  relleno2.geometry.translate(0, 0.5, 0); relleno2.position.y = 0.12; relleno2.scale.z = ZS; frasco.add(relleno2);
  const monedaGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 32), monedaM = uMat(COL.oro, { r: 0.4 });
  const rr = prng(11);
  const montonM = [...Array(6)].map((_, i) => {
    const a = (i / 6) * PI * 2 + rr(), d = 0.25 + rr() * 0.5;
    const m = mesh(monedaGeo, monedaM); frasco.add(m);
    return { m, x: Math.cos(a) * d, z: Math.sin(a) * d * ZS, dy: rr() * 0.06, rx: (rr() - 0.5) * 0.5, rz: (rr() - 0.5) * 0.5 };
  });
  // Etiqueta «Propinas» con «100 %».
  const cvE = document.createElement("canvas"); cvE.width = 512; cvE.height = 317;
  const gE = cvE.getContext("2d");
  const texE = new THREE.CanvasTexture(cvE); texE.colorSpace = THREE.SRGBColorSpace; texE.anisotropy = 8;
  const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), uMat("#ffffff", { map: texE, emi: 0.25, tr: true, r: 0.7 }));
  etiqueta.position.set(0, JH * 0.42, JR * ZS + 0.04); etiqueta.userData.plano = true; frasco.add(etiqueta);
  let claveE = "";
  const etiq = (p) => { const k = p.toFixed(3); if (k === claveE) return; claveE = k; dibujarEtiqueta(gE, 512, 317, p); texE.needsUpdate = true; };
  sombras(frasco);
  vidrio.castShadow = false; reflejo.castShadow = false;
  // Monedas que caen al frasco (coordenadas del mundo).
  const cayendo = [...Array(7)].map((_, i) => {
    const m = mesh(monedaGeo, monedaM); m.rotation.x = PI / 2; scene.add(m);
    return { m, t0: 16.98 + i * 0.09, dx: (rr() - 0.5) * 1.0, dz: (rr() - 0.5) * 0.5, giro: 4 + rr() * 3 };
  });
  // Destellos al llenarse.
  const destellos = [[wx(136), wy(768), 0.3], [wx(455), wy(800), 0.24], [wx(400), wy(700), 0.22]].map(([x, y, r], i) => {
    const m = new THREE.Mesh(estrella(r), new THREE.MeshBasicMaterial({ color: i === 1 ? "#ffffff" : DRC.naranja, toneMapped: false, transparent: true }));
    m.position.set(x, y, 1.2); scene.add(m); return m;
  });

  // Prueba de encuadre: ?sinfondo quita el tablero y el brillo (medir lo que ocupa cada cuadro).
  if (new URLSearchParams(location.search).has("sinfondo")) { tablero.visible = false; brillo.visible = false; }
  const nivel = (t) => seg(t, 17.05, 17.85, E.inOut);
  const api = { scene, camera, bloom: 0.55, envI: 0.5, vig: 0.32 };

  api.update = (t) => {
    // Luces: se apagan en «¿Y cuánto te queda?» y vuelven con la respuesta.
    const luz = clamp(1 - seg(t, 12.6, 13.3) + seg(t, 13.7, 14.02));
    for (const l of luces) { if (l.userData.base == null) l.userData.base = l.intensity; l.intensity = l.userData.base * lerp(0.3, 1, luz); }
    tablero.material.color.setScalar(lerp(0.3, 1, luz));
    brillo.material.opacity = lerp(0.12, 0.6, luz);
    api.vig = lerp(0.62, 0.32, luz);
    caraMat.emissiveIntensity = lerp(0.85, 0.3, luz);

    // Cámara: un acercamiento lento y un paneo suave.
    const k1 = seg(t, 12.23, 13.7, E.lin), k2 = seg(t, 13.7, 18.2, E.lin);
    camera.position.set(0.5 - 0.6 * k2 + 0.08 * Math.sin(t * 0.7), 1.0 - 0.3 * k2, D * (1.03 - 0.03 * k1 - 0.02 * k2));
    camera.lookAt(0, 0, 0);

    // Recibo: entra girando, se queda al centro y luego pasa a la columna derecha.
    const kin = seg(t, 12.23, 12.7, E.outBack), km = seg(t, 13.72, 14.22);
    rec.scale.setScalar(lerp(1.35, 1.0, km) * lerp(0.86, 1, kin));
    rec.position.set(lerp(wx(440), wx(700), km), lerp(wy(965), wy(1080), km) + lerp(-0.35, 0, kin) + 0.03 * Math.sin(t * 2.1) * (1 - 0.7 * km), 0.15);
    rec.rotation.set(0.03 * Math.sin(t * 1.3) * (1 - 0.6 * km), lerp(-0.32, 0, kin) + 0.05 * Math.sin(t * 1.1) * (1 - km), 0.015 * Math.sin(t * 1.7));
    recibo({ c: [seg(t, 13.9, 14.3), seg(t, 16.44, 16.6), seg(t, 16.66, 16.84)], sh: t < 14.4 ? 3 * Math.sin(t * 11) : 0 });

    // «?»: crece en «¿Y», late en «cuánto» y en «queda», y se va con la respuesta.
    const kb = seg(t, 12.42, 12.8, E.outBack) * (1 - seg(t, 13.7, 13.98, E.in));
    const late = 1 + 0.16 * bump(t, 12.66, 0.3) + 0.16 * bump(t, 13.17, 0.3) + 0.035 * Math.sin(t * 12);
    insignia.visible = kb > 0.001;
    insignia.scale.setScalar(Math.max(1e-4, kb * late));
    insignia.position.set(IX, IY, 0.25);
    insignia.rotation.set(0, 0.12 * Math.sin(t * 2.3), 0.08 * Math.sin(t * 3));
    for (const { m, b } of ondas) {
      const k = seg(t, b, b + 0.55, E.out), kl = clamp((t - b) / 0.55);
      m.visible = t > b && kl < 1 && kb > 0.5;
      m.scale.setScalar(1 + 0.28 * k); m.material.opacity = 0.75 * Math.min(1, kl / 0.3) * (1 - kl);
    }

    // Barra: crece (14.0), se pinta de naranja hasta el 85 % (14.78) y se parte (15.22).
    const g1 = seg(t, 14.0, 14.32, E.out), g2 = seg(t, 14.16, 14.48, E.out);
    const barre = seg(t, 14.78, 15.22);
    barrido.offset.x = 0.5 - barre;
    // Vuelo del 85 hacia «Tú recibes» (a: se encoge, b: baja por la columna izquierda, c: entra al recibo).
    const a = seg(t, 15.98, 16.22), b = seg(t, 16.18, 16.46), c = seg(t, 16.42, 16.7), ch = seg(t, 16.42, 16.52);
    const rs = rec.scale.x, rx = rec.position.x, ry = rec.position.y;
    const dX0 = rx + L3.x0 * rs, dY = ry + L3.y * rs, dW = L3.w * rs, dH = L3.h * rs;
    let w = t < 15.98 ? LW * g1 : lerp(LW, 3.4, a);
    let h = lerp(BH * lerp(0.7, 1, g1), 0.36, b) * (1 + 0.07 * bump(t, 15.22, 0.3));
    let y = lerp(BY, dY, b);
    const left = lerp(BX0, dX0, c);
    w = lerp(w, dW, c); h = lerp(h, dH, ch);
    const z = lerp(BZ, 0.32, c), dz = lerp(1, 0.25, c);
    const opL = 1 - seg(t, 16.7, 16.84, E.lin);
    L.visible = g1 > 0.002 && opL > 0.002;
    L.position.set(left, y, z); L.scale.set(Math.max(1e-4, w / LW), h / BH, dz);
    matL.opacity = opL;
    // «Tarifa»
    const tarVis = clamp(BX0 + LW * g1 - 0.1 - (BX0 + 0.3), 0, 2.4) / 2.4;
    tarMat.opacity = 1 - seg(t, 14.78, 14.98);
    tarifa.visible = tarVis > 0.004 && tarMat.opacity > 0.002;
    tarTex.repeat.x = Math.max(1e-3, tarVis);
    tarifa.scale.x = Math.max(1e-4, tarVis);
    tarifa.position.set(BX0 + 0.3, BY, BZ + BD / 2 + 0.01);
    // Parte gris (el 15): se vuelve gris con el barrido, al partirse (15.22) se
    // separa un poco y muestra «Comisión» (15.3), se queda 1 s y vuela a la línea
    // «Comisión» del recibo (16.22 a 16.52), que se aclara cuando llega.
    const parte = seg(t, 15.22, 15.5, E.outBack), f = seg(t, 16.22, 16.52), fs = seg(t, 16.22, 16.38);
    const r0x = BX0 + LW + GAP + 0.15 * parte + (RW2 * Math.max(1e-4, g2)) / 2;
    const r1x = rx + (L2.x0 + L2.w / 2) * rs, r1y = ry + L2.y * rs;
    const opR = 1 - seg(t, 16.5, 16.62, E.lin);
    R.visible = g2 > 0.002 && opR > 0.002;
    R.position.set(lerp(r0x, r1x, f), lerp(BY, r1y, f), lerp(BZ, 0.32, f));
    R.scale.set(Math.max(1e-4, lerp(g2, (L2.w * rs) / RW2, fs)), Math.max(1e-4, lerp(lerp(0.7, 1, g2), (L2.h * rs) / BH, fs)), lerp(1, 0.25, fs));
    matR.color.set(mezcla("#f5f5f7", COL.gris, seg(t, 14.95, 15.22)));
    matR.opacity = opR;
    // Etiqueta «Comisión»: aparece debajo del trozo gris y se apaga en su sitio
    // cuando el trozo sale (no cruza el recibo: ahí se aclara su propia línea).
    const kc = seg(t, 15.3, 15.68, E.outBack), opC = 1 - seg(t, 16.08, 16.28, E.lin);
    comision.visible = kc > 0.002 && opC > 0.002;
    comMat.opacity = Math.min(1, kc * 3) * opC;
    comision.scale.setScalar(Math.max(1e-4, kc * lerp(0.85, 1, opC)));
    comision.position.set(wx(825), 1.9, BZ + 0.05);
    // «85 %»
    const kt = seg(t, 15.28, 15.62, E.outBack);
    const s85 = kt * lerp(lerp(lerp(1, 0.85, a), 0.5, b), 0.41 * rs, c);
    const cx = left + w / 2, tx = lerp(cx, rx + L3.txt * rs, c);
    t85.visible = kt > 0.002 && t < 16.84;
    t85.scale.setScalar(Math.max(1e-4, s85));
    t85.position.set(tx, y, z + (BD / 2) * dz + 0.02 + 0.13 * s85);
    mat85.color.set(mezcla("#ffffff", DRC.naranja2, c));
    mat85.opacity = 1 - seg(t, 16.7, 16.84, E.lin);

    // Frasco: entra (16.6), se llena de monedas (16.98 a 17.85) y muestra «100 %» (17.35).
    const kj = seg(t, 16.6, 17.0, E.outBack) * (1 + 0.05 * bump(t, 17.78, 0.3));
    frasco.visible = kj > 0.001;
    frasco.scale.setScalar(Math.max(1e-4, kj));
    frasco.rotation.set(0.1, 0, 0.02 * Math.sin(t * 2.4));
    const nv = nivel(t);
    relleno2.visible = nv > 0.002;
    relleno2.scale.y = Math.max(1e-3, nv * FH);
    rayasTex.repeat.y = Math.max(0.2, nv * 13);
    for (const p of montonM) {
      const k = seg(nv, 0.02, 0.12, E.out);
      p.m.visible = k > 0.002;
      p.m.scale.setScalar(Math.max(1e-4, k));
      p.m.position.set(p.x, 0.12 + nv * FH + 0.035 + p.dy, p.z);
      p.m.rotation.set(p.rx, 0, p.rz);
    }
    etiq(seg(t, 17.35, 17.7, E.outBack));
    const fondo = JY + 0.12;
    for (const cm of cayendo) {
      const tl = cm.t0 + 0.36, yl = fondo + nivel(tl) * FH + 0.1;
      const k = seg(t, cm.t0, tl, E.in);
      const sIn = E.out(seg(t, cm.t0, cm.t0 + 0.3)), sOut = 1 - seg(t, tl, tl + 0.1);
      cm.m.visible = t > cm.t0 && t < tl + 0.1;
      cm.m.scale.setScalar(Math.max(1e-4, sIn * sOut));
      cm.m.position.set(JX + cm.dx, lerp(wy(620), yl, k), JZ + cm.dz);
      cm.m.rotation.set(PI / 2 - 0.3 * k, 0, cm.giro * t);
    }
    destellos.forEach((m, i) => {
      const k = bump(t, 17.62 + i * 0.08, 0.5);
      m.visible = k > 0.002; m.scale.setScalar(Math.max(1e-4, k)); m.rotation.z = t * 2 + i;
    });
  };
  api.update(12.3);
  return api;
}

export async function bucle(ctx) { return armar(ctx); }
export async function ganancia(ctx) { return armar(ctx); }
