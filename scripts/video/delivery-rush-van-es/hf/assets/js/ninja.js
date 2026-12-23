// El ninja de Delivery Rush (copiado de «Delivery Rush: clientes», esc-c1.js).
import * as THREE from "three";
import { clamp, mat, G, mesh, at, canvasTex, roundRect, toy } from "./kit.js";
import { DRC } from "./drf-kit.js";
const PI = Math.PI;
// Esconde las piezas de la cara que tapa una máscara.
function buscar(head, fn) { return head.children.filter(fn); }

// Calcomanía plana con textura (de frente, +z).
function calcoA(tex, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; return m;
}
const texDR = (fondo, letra = "#ffffff", w = 256, h = 160, size = 120) => canvasTex(w, h, (c, W, H) => {
  if (fondo) { c.fillStyle = fondo; roundRect(c, 4, 4, W - 8, H - 8, 26); c.fill(); }
  c.fillStyle = letra; c.font = `700 ${size}px Poppins`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DR", W / 2, H / 2 + 6);
});

// ---------------------------------------------------------------- el ninja de Delivery Rush
// Muñeco de toy() con traje negro y detalles naranjas: capucha negra con la
// abertura de los ojos, máscara que tapa nariz y boca, cinta naranja en la
// frente con la placa «DR» y dos colas que vuelan, cinturón naranja, «DR» en
// el pecho y muñequeras naranjas. Pies en y = 0, frente +z, como toy().
// userData extra: cintas [2] (grupos; rotation.x hacia atrás con el viento),
// viento(k 0..1, t) mueve las colas, ojosFelices(k 0..1) sube el párpado de
// abajo (sonrisa con los ojos: la boca está tapada).
export function ninjaDR(o = {}) {
  const negro = o.traje ?? "#17171c", naranja = mat(DRC.naranja, { r: 0.55 });
  const m = toy({ shirt: negro, pants: negro, shoes: "#0d0d0f", belt: DRC.naranja, hairColor: "#141418", skin: o.piel ?? "#c98b5c", skin2: "#b8794c" });
  const head = m.userData.head, sp = m.userData.spine;
  const tela = mat(negro, { r: 0.75, side: THREE.DoubleSide });
  // Orejas, nariz, boca y mejillas quedan bajo la tela.
  for (const g of buscar(head, (c) => c.isGroup && Math.abs(Math.abs(c.position.x) - 0.43) < 0.01)) g.visible = false;
  for (const c of buscar(head, (c) => c.isMesh && Math.abs(c.position.y + 0.05) < 1e-3 && Math.abs(c.position.z - 0.45) < 1e-3)) c.visible = false;
  m.userData.mouth.visible = false;
  for (const c of buscar(head, (c) => c.isMesh && c.material.transparent && Math.abs(Math.abs(c.position.x) - 0.26) < 1e-3)) c.visible = false;
  // Capucha: casquete arriba, máscara abajo y la banda de atrás; la abertura
  // de los ojos va de y -0.035 a 0.245 y ±1.0 rad del frente.
  const R = 0.478, S = [1, 1.02, 0.96];
  const th = (y) => Math.acos(y / (R * S[1]));
  const tA = th(0.245), tB = th(-0.035);
  const capa = (g) => { const c = mesh(g, tela); c.scale.set(...S); head.add(c); return c; };
  capa(new THREE.SphereGeometry(R, 40, 16, 0, PI * 2, 0, tA));
  capa(new THREE.SphereGeometry(R, 40, 18, 0, PI * 2, tB, PI - tB));
  capa(new THREE.SphereGeometry(R, 30, 8, PI / 2 + 1.0, PI * 2 - 2.0, tA - 0.01, tB - tA + 0.02));
  // Bulto de la nariz bajo la máscara.
  const nariz = at(mesh(G.sph(0.075, 16), tela), 0, -0.06, 0.445); nariz.scale.set(1, 0.8, 0.75); head.add(nariz);
  // Borde de la abertura (ribete fino de la tela).
  const borde = [];
  const P = (phi, theta) => new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * R * S[0], Math.cos(theta) * R * S[1], Math.sin(phi) * Math.sin(theta) * R * S[2]);
  for (let i = 0; i <= 24; i++) borde.push(P(PI / 2 + 1.0 - (2.0 * i) / 24, tA));
  for (let i = 1; i <= 6; i++) borde.push(P(PI / 2 - 1.0, tA + ((tB - tA) * i) / 6));
  for (let i = 1; i <= 24; i++) borde.push(P(PI / 2 - 1.0 + (2.0 * i) / 24, tB));
  for (let i = 1; i < 6; i++) borde.push(P(PI / 2 + 1.0, tB - ((tB - tA) * i) / 6));
  head.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde, true), 120, 0.012, 6, true), mat("#0e0e12", { r: 0.7 }), false));
  // Cinta naranja en la frente (tronco de cono pegado a la capucha), placa «DR»
  // al frente y nudo con dos colas atrás.
  const yc = 0.3, hb = 0.085;
  const rAt = (y) => Math.sqrt(Math.max(0, (R + 0.012) ** 2 - (y / S[1]) ** 2));
  const banda = mesh(new THREE.CylinderGeometry(rAt(yc + hb / 2), rAt(yc - hb / 2), hb, 48, 1, true), mat(DRC.naranja, { r: 0.55, side: THREE.DoubleSide }));
  banda.position.y = yc; banda.scale.z = S[2]; head.add(banda);
  const pend = Math.atan2(rAt(yc - hb / 2) - rAt(yc + hb / 2), hb);
  const placa = at(new THREE.Group(), 0, yc, rAt(yc) * S[2] + 0.012); placa.rotation.x = -pend; head.add(placa);
  placa.add(mesh(G.box(0.24, 0.12, 0.022, 0.01), mat("#2a2b31", { r: 0.4, m: 0.5 })));
  const dr = calcoA(texDR(null, DRC.naranja, 256, 128, 104), 0.21, 0.105); dr.position.z = 0.0125; placa.add(dr);
  const nudo = at(mesh(G.sph(0.05, 14), naranja), 0, yc - 0.01, -rAt(yc) * S[2] - 0.02); nudo.scale.set(1.2, 0.8, 0.7); head.add(nudo);
  const cintas = [];
  for (const s of [-1, 1]) {
    const piv = at(new THREE.Group(), s * 0.035, yc - 0.01, -rAt(yc) * S[2] - 0.04); piv.rotation.z = s * 0.25; head.add(piv);
    // Cola de tres tramos (se ondula).
    let pad = piv; const tramos = [];
    for (let i = 0; i < 3; i++) {
      const L = 0.16 - i * 0.02;
      const seg3 = new THREE.Group(); pad.add(seg3); if (i) seg3.position.y = -(0.16 - (i - 1) * 0.02);
      seg3.add(at(mesh(G.box(0.075 - i * 0.012, L, 0.014, 0.006), naranja), 0, -L / 2, 0));
      tramos.push(seg3); pad = seg3;
    }
    piv.userData.tramos = tramos; cintas.push(piv);
  }
  // Traje: «DR» en el pecho, muñequeras naranjas, antebrazos negros y franjas en las mangas.
  const pecho = calcoA(texDR(DRC.naranja, "#ffffff", 256, 160, 104), 0.2, 0.125);
  pecho.position.set(0.13, 0.5, 0.298); pecho.rotation.y = 0.33; sp.add(pecho);
  const cruz = at(mesh(G.box(0.07, 0.62, 0.02, 0.01), mat("#2a2b31", { r: 0.7 })), -0.05, 0.36, 0.296); cruz.rotation.z = 0.62; sp.add(cruz);
  for (const s of [-1, 1]) {
    const A = m.userData.arms[s];
    A.el.children[0].material = mat(negro, { r: 0.75 });
    A.el.add(at(mesh(G.cyl(0.107, 0.107, 0.06, 18), naranja), 0, -0.24, 0));
    A.sh.add(at(mesh(G.cyl(0.117, 0.117, 0.04, 20), naranja), 0, -0.2, 0));
    m.userData.legs[s].knee.add(at(mesh(G.cyl(0.137, 0.137, 0.05, 18), naranja), 0, -0.16, 0));
  }
  // Ojos que sonríen: párpado de abajo del color de la piel que sube.
  const piel = mat(o.piel ?? "#c98b5c", { r: 0.62 });
  const parpados = m.userData.eyes.map((e) => { const p = mesh(G.sph(1, 16), piel, false); p.scale.set(0.072, 0.03, 0.016); p.position.set(0, -0.135, 0.004); e.eye.add(p); return p; });
  m.userData.ojosFelices = (k) => { for (const p of parpados) { p.visible = k > 0.05; p.position.y = -0.11 + 0.038 * clamp(k); } };
  // Cejas firmes y un poco gruesas (se ven sobre la piel de la abertura).
  for (const e of m.userData.eyes) e.brow.scale.set(1.15, 1.1, 0.6);
  m.userData.cintas = cintas;
  // Viento en las colas: k 0 cuelgan, 1 vuelan horizontales hacia atrás.
  m.userData.viento = (k, t) => cintas.forEach((c, i) => {
    c.rotation.set(0.35 + k * 1.05 + Math.sin(t * 9 + i) * 0.08 * (0.3 + k), 0, (i ? 1 : -1) * 0.25);
    // (Frecuencia fija: con k cambiando, t·k hacía saltar la fase de un cuadro a otro.)
    c.userData.tramos.forEach((s3, j) => { if (j) s3.rotation.x = Math.sin(t * 17 + j * 1.3 + i) * (0.18 + 0.25 * k); });
  });
  // Estela: las colas apuntan contra la velocidad de la cabeza (vW, mundo) con
  // un poco de gravedad; mezcla (0..1) hacia la pose de viento(kV). Se llama
  // con la cabeza ya puesta (matrices al día). Determinista: vW sale de la
  // trayectoria, no de cuadros anteriores.
  const _q = new THREE.Quaternion(), _qz = new THREE.Quaternion(), _d = new THREE.Vector3(), _dv = new THREE.Vector3(), _ab = new THREE.Vector3(0, -1, 0), _z = new THREE.Vector3(0, 0, 1);
  m.userData.estela = (vW, t, mezcla = 0, kV = 0.4) => {
    head.updateWorldMatrix(true, false);
    head.getWorldQuaternion(_q).invert();
    const vel = vW.length();
    // (La parte vertical de la velocidad cuenta menos y hay un sesgo hacia la
    // nuca: al bajar no quedan tiesas hacia arriba como antenas.)
    _d.set(-vW.x, -0.15 * vW.y, -vW.z).add(_dv.set(0, -2.0, 0)).applyQuaternion(_q).add(_dv.set(0, 0, -1.6)).normalize();
    cintas.forEach((c, i) => {
      const a = 0.35 + kV * 1.05;
      _dv.set(0, -Math.cos(a), -Math.sin(a));
      const d = _dv.clone().lerp(_d, 1 - mezcla).normalize();
      c.quaternion.setFromUnitVectors(_ab, d).multiply(_qz.setFromAxisAngle(_z, (i ? 1 : -1) * 0.25));
      const amp = 0.12 + 0.3 * clamp(vel / 7);
      c.userData.tramos.forEach((s3, j) => { if (j) s3.rotation.x = Math.sin(t * 24 - j * 1.4 + i * 2.1) * amp * (0.7 + 0.3 * j); });
    });
  };
  m.userData.viento(0, 0); m.userData.ojosFelices(0);
  return m;
}

