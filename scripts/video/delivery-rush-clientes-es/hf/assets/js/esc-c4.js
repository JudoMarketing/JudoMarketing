// Escenas 12 y 13 de «Delivery Rush: clientes» (agente D, 18 dic 2026).
// update(t) recibe los segundos del video y es determinista (nada de azar sin
// semilla ni reloj).
//
// 12 local    38.98 a 45.55  «Pide tu entrega hoy en deliveryrushflorida.com, y
//                            apoya la economía local, no la de las grandes
//                            corporaciones.» La clienta, en la puerta de su
//                            floristería, toca «Pedir» en su teléfono; la moto
//                            llega en un suspiro y para delante de ella, la tapa
//                            de la caja de reparto se abre y el paquete asoma
//                            (ya viene adentro), la tapa cierra (40.66) y la
//                            moto sale haciendo un caballito (40.75; ella da media
//                            vuelta para seguirla y la despide). A su paso el barrio se
//                            despierta: suben las persianas, salen los letreros,
//                            se encienden las guirnaldas y los vecinos saludan
//                            (confeti en «economía local», 42.6). Al fondo, el
//                            ejecutivo de MEGACORP (traje oscuro, corbata roja,
//                            maletín) aparece en un «puf» de humo frente a su
//                            torre de vidrio y acero (43.9, con la cámara ya
//                            quieta: vuela de la calle a la torre de 43.3 a
//                            43.92 en un solo movimiento); en «grandes» (44.16)
//                            da un pisotón de berrinche que hace temblar la
//                            torre, en «corporaciones» (44.5) la torre se apaga
//                            piso por piso mientras él sacude el puño, echa
//                            vapor por las orejas y termina con un «¡hmpf!».
// 13 siguenos 45.55 a 55.36  «¿No necesitas una entrega? No pasa nada: síguenos.
//                            Algún día completaremos una misión para ti.» El
//                            ninja de Delivery Rush cae con su moto en una azotea
//                            de Florida, pregunta señalando, se encoge de hombros
//                            en «no pasa nada» (47.2), toca el «+» de «Seguir»
//                            (48.33, el cartel sale del piso en un poste), lo
//                            hunde y cambia a «✓ Siguiendo» (48.43), hace el
//                            saludo ninja en «misión» (50.49) y
//                            desaparece en una nube de humo; queda el letrero
//                            del logo sobre sus patas. Desde 51.45 la tapa la
//                            tarjeta HTML.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, blinkAt, toy, cloud, shake, mechonGeo } from "./kit.js";
import { DRC, moto, montar, conductor, clienta, caja, palmera, edificioDeco, calle, alcanzar, pulgar, cerrarSobre, cerrarSobrePlano } from "./drf-kit.js";

const PI = Math.PI;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Segundos de la voz (tiempos.json).
const W = {
  pide: 39.051, entrega: 39.415, hoy: 39.778, delivery: 40.36, com: 41.597, apoya: 42.215, economia: 42.578, local: 42.978,
  no: 43.633, grandes: 44.142, corporaciones: 44.506, corpFin: 45.378,
  necesitas: 45.764, entrega2: 46.491, noPasa: 47.218, nada: 47.728, siguenos: 48.309, algun: 49.109, completaremos: 49.691,
  mision: 50.491, ti: 51.0, velo: 51.45,
};

// ---------------------------------------------------------------- ayudas de postura
// Mezcla dos poses (los campos que faltan valen lo mismo que en toy().pose).
const DEF = (k) => (/^sh[LR]z$/.test(k) ? 0.12 : /^el[LR]$/.test(k) ? -0.15 : k === "smile" || k === "smileW" ? 1 : 0);
function mezcla(a, b, k) {
  const out = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) out[n] = lerp(a[n] ?? DEF(n), b[n] ?? DEF(n), k);
  return out;
}
// Poses en el tiempo: [[t, pose], ...]; entre dos claves, curva suave.
function poseTL(t, ks) {
  if (t <= ks[0][0]) return { ...ks[0][1] };
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return mezcla(ks[i - 1][1], ks[i][1], E.inOut(clamp((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))));
  return { ...ks[ks.length - 1][1] };
}
// Estado de los dedos y el pulgar de una mano (para mezclarlos sin saltos).
function dedosDe(m, s) {
  const h = m.userData.arms[s].hand;
  return {
    f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.x, f.children[1].rotation.y, f.children[1].rotation.z]),
    tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone(),
  };
}
const _q = new THREE.Quaternion();
function ponDedos(m, s, A, B, k = 1) {
  const h = m.userData.arms[s].hand;
  h.children.slice(2, 6).forEach((f, i) => {
    const a = A.f[i], b = B.f[i];
    f.rotation.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    f.children[1].rotation.set(lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k));
  });
  h.children[1].position.lerpVectors(A.tp, B.tp, k);
  h.children[1].quaternion.copy(_q.copy(A.tq).slerp(B.tq, k));
}
function dedosTL(m, s, t, ks) {
  if (t <= ks[0][0]) return ponDedos(m, s, ks[0][1], ks[0][1], 1);
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return ponDedos(m, s, ks[i - 1][1], ks[i][1], E.inOut(clamp((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))));
  ponDedos(m, s, ks[ks.length - 1][1], ks[ks.length - 1][1], 1);
}
// Estados de mano: abierta, puño y señalando (índice estirado).
function manoAbierta(m, s) { m.userData.dedos[s](0.12); pulgar(m, s, "normal"); return dedosDe(m, s); }
function manoPuno(m, s) { m.userData.dedos[s](1); pulgar(m, s, "normal"); return dedosDe(m, s); }
function manoSenala(m, s) {
  m.userData.dedos[s](1); pulgar(m, s, "normal");
  const f = m.userData.arms[s].hand.children[5];
  f.rotation.set(0.04, 0, -s * 0.05); f.children[1].rotation.set(0, 0, -s * 0.04);
  return dedosDe(m, s);
}
// Punta del índice (mundo).
function puntaIndice(m, s, v = V3()) {
  const f = m.userData.arms[s].hand.children[5];
  f.updateMatrixWorld(true);
  return f.children[1].localToWorld(v.set(0, -0.047 - 0.02, 0));
}
// Brazo s hasta que la punta del índice toque «punta» (mundo), con los dedos hacia «dir».
function tocarCon(m, s, punta, dir, normal, p) {
  const obj = punta.clone().addScaledVector(dir, -0.2);
  for (let i = 0; i < 4; i++) {
    alcanzar(m, s, obj, normal, p, { wN: 0.4, dedosDir: dir, wD: 0.9 });
    const d = punta.clone().sub(puntaIndice(m, s));
    obj.add(d);
  }
  return p;
}
// Respirar: el pecho sube y baja 1.5 % (ciclo de 3.4 s).
function respira(m, t, f = 0, amp = 1) { m.userData.spine.scale.y = 1 + 0.015 * amp * Math.sin((t * 2 * PI) / 3.4 + f); }
// Apoya la suela más baja en «piso» (mundo).
const _bp = new THREE.Box3();
function apoyar(m, piso = 0) {
  m.updateMatrixWorld(true);
  let y = Infinity;
  for (const s of [-1, 1]) y = Math.min(y, _bp.setFromObject(m.userData.legs[s].knee.children[1], true).min.y);
  m.position.y += piso + 0.003 - y; m.updateMatrixWorld(true);
}

// Sombra de contacto suave.
let _sombraTex;
function sombraTex() {
  return (_sombraTex ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }));
}
function blob(r = 0.5, op = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, opacity: op, toneMapped: false }));
  m.position.y = 0.004; m.renderOrder = 1; return m;
}

// (ronda 5) Polvo suave (el dustPuff del kit eran bolitas beige sólidas que
// quedaban flotando): manchitas chicas y transparentes que nacen en el piso
// junto a la rueda (o el pie), se abren un poco a ras del suelo, suben como
// mucho «alto» y se desvanecen. Cada mancha entra en 0.2 s (6 cuadros) y se
// va en 0.3 s (9 cuadros). o: { t0, t1 (las manchas nacen repartidas entre
// los dos), pos(tb) → Vector3 en el piso (coordenadas del padre), spread,
// alto, vida, op, tam: [inicio, final] }.
let _polvoTex;
const polvoTex = () => (_polvoTex ??= canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.45, "rgba(255,255,255,0.4)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
function polvoSuave(n, color, seed, o) {
  const { t0, t1 = t0, pos, spread = 0.55, alto = 0.12, vida = 0.75, op = 0.3, tam = [0.07, 0.2], atras = null } = o;
  const g = new THREE.Group(); const r = prng(seed);
  const ps = [];
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: polvoTex(), color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    sp.renderOrder = 2; g.add(sp);
    const a = r() * PI * 2;
    let dx = Math.cos(a), dz = Math.sin(a);
    if (atras) { dx = dx * 0.5 + atras[0]; dz = dz * 0.5 + atras[1]; }
    const tb = t0 + (t1 - t0) * ((i + r() * 0.8) / n);
    ps.push({ sp, tb, base: pos(tb).clone(), dx, dz, d: 0.4 + r() * 0.6, h: 0.4 + r() * 0.6, s: 0.75 + r() * 0.5 });
  }
  g.update = (t) => {
    for (const p of ps) {
      const a = (t - p.tb) / vida;
      p.sp.visible = a > 0 && a < 1;
      if (!p.sp.visible) continue;
      const fade = E.inOut(clamp(a / (0.2 / vida))) * (1 - E.inOut(clamp((a - (1 - 0.3 / vida)) / (0.3 / vida))));
      const e = E.out(a), sz = lerp(tam[0], tam[1], e) * p.s;
      p.sp.position.set(p.base.x + p.dx * spread * p.d * e, p.base.y + sz * 0.35 + alto * p.h * Math.sin(a * PI * 0.5), p.base.z + p.dz * spread * p.d * e);
      p.sp.scale.set(sz, sz, 1);
      p.sp.material.opacity = op * fade;
    }
  };
  g.update(-1e9);
  return g;
}

// (ronda 5) Mechones en el borde de un pelo liso (el pelo «short» y la capa
// de la clienta se leían como un casco: cúpula lisa con el borde duro). Hojas
// de mechonGeo acostadas sobre el cuero cabelludo, cada una con su largo,
// que cruzan el borde y lo dejan irregular; y unas cuantas arriba, peinadas
// hacia atrás, para que la cúpula tenga textura. o: { r (radio de la capa),
// c (centro de la capa, Vector3), borde (ángulo desde arriba, rad), frente
// (ángulo del borde al frente, rad, si es más alto), mats [2-3], n, arriba,
// semilla, largo, sinFrente (azimut desde el frente, rad, donde no cae ningún
// mechón hacia abajo: ahí corren de lado, sobre la frente no) }.
function mechonesBorde(head, o) {
  const rnd = prng(o.semilla ?? 5), C0 = o.c ?? V3(0, 0, 0), R0 = o.r ?? 0.48;
  const n = o.n ?? 34, mats = o.mats, largo = o.largo ?? 1;
  const dirDe = (az, lat) => V3(Math.sin(az) * Math.sin(lat), Math.cos(lat), Math.cos(az) * Math.sin(lat));
  // Con o.sup (mallas del pelo) el mechón se apoya en la superficie de verdad
  // (rayo desde afuera hacia el centro); sin eso, en la esfera de radio R0.
  const rc = new THREE.Raycaster();
  // Padres e hijos a la vez (worldToLocal solo actualiza los padres: con
  // updateMatrixWorld la cabeza y el pelo quedaban desfasados).
  head.updateWorldMatrix(true, true);
  const punto = (az, lat, rr) => {
    const d = dirDe(az, lat);
    if (o.sup) {
      const a = head.localToWorld(C0.clone().addScaledVector(d, 1.5)), b = head.localToWorld(C0.clone());
      rc.set(a, b.sub(a).normalize());
      const hit = rc.intersectObjects(o.sup, false)[0];
      if (hit) return head.worldToLocal(hit.point.clone());
      return null;
    }
    return C0.clone().addScaledVector(d, rr);
  };
  const hoja = (az, lat, flow, sx, sy, sz, alto, m) => {
    const p = punto(az, lat, R0);
    // Sin pelo debajo (el rayo no lo encontró) o al frente por debajo de
    // «yMin» (la frente y la cara): ese mechón no va.
    if (!p || (o.yMin != null && Math.cos(az) > -0.3 && p.y < o.yMin)) return null;
    const nrm = p.clone().sub(C0).normalize();
    flow.addScaledVector(nrm, -flow.dot(nrm)).normalize();
    const side = V3().crossVectors(nrm, flow).normalize();
    const t = mesh(mechonGeo(), m);
    t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, flow));
    t.scale.set(sx, sy, sz);
    t.position.copy(p).addScaledVector(nrm, alto).addScaledVector(flow, sz * 0.45);
    head.add(t); return t;
  };
  for (let i = 0; i < n; i++) {
    const az = (i / n) * PI * 2 + (rnd() - 0.5) * 0.25;
    const fr = Math.cos(az);
    const edge = o.frente != null ? lerp(o.borde, o.frente, Math.max(0, fr)) : o.borde;
    const lat = edge - 0.1 - rnd() * 0.12;
    // Al frente corren de lado (hacia la oreja), en los lados y atrás bajan.
    const ladoS = Math.sin(az) >= 0 ? 1 : -1;
    const tanAz = V3(Math.cos(az), 0, -Math.sin(az)).multiplyScalar(ladoS);
    const abajo = V3(Math.sin(az) * Math.cos(lat), -Math.sin(lat), Math.cos(az) * Math.cos(lat));
    const enFrente = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))) < (o.sinFrente ?? 0.9);
    const flow = enFrente ? tanAz.multiplyScalar(1).addScaledVector(abajo, 0.25) : abajo.addScaledVector(tanAz, (rnd() - 0.5) * 0.8);
    const L = (enFrente ? 0.07 + rnd() * 0.02 : 0.08 + rnd() * 0.04) * largo;
    hoja(az, lat, flow, 0.04 + rnd() * 0.014, 0.03 + rnd() * 0.01, L, 0.006, mats[i % 3 === 0 ? 1 : i % 5 === 0 && mats[2] ? 2 : 0]);
  }
  for (let i = 0; i < (o.arriba ?? 12); i++) {
    const az = (rnd() - 0.5) * PI * 1.6 + (i % 2 ? PI : 0) * 0.15, lat = 0.25 + rnd() * (o.borde - 0.6);
    const flow = V3(Math.sin(az) * 0.4 + (rnd() - 0.5) * 0.3, 0.2, -1);
    hoja(az, lat, flow, 0.045 + rnd() * 0.012, 0.028 + rnd() * 0.008, (0.12 + rnd() * 0.05) * largo, 0.004, mats[i % 2]);
  }
}

// ---------------------------------------------------------------- el ninja de Delivery Rush
// Copiado tal cual de esc-c1.js (agente A), para que el ninja sea el mismo en
// las dos escenas (no se importa: cada escena tiene sus piezas).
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

// Muñeco de toy() con traje negro y detalles naranjas: capucha negra con la
// abertura de los ojos, máscara que tapa nariz y boca, cinta naranja en la
// frente con la placa «DR» y dos colas que vuelan, cinturón naranja, «DR» en
// el pecho y muñequeras naranjas. Pies en y = 0, frente +z, como toy().
// userData extra: cintas [2] (grupos; rotation.x hacia atrás con el viento),
// viento(k 0..1, t) mueve las colas, ojosFelices(k 0..1) sube el párpado de
// abajo (sonrisa con los ojos: la boca está tapada).
function ninjaDR(o = {}) {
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
  const parpados = m.userData.eyes.map((e) => { const p = mesh(G.sph(1, 16), piel, false); p.scale.set(0.072, 0.06, 0.016); p.position.set(0, -0.135, 0.004); e.eye.add(p); return p; });
  m.userData.ojosFelices = (k) => { for (const p of parpados) p.position.y = -0.135 + 0.055 * clamp(k); };
  // Cejas firmes y un poco gruesas (se ven sobre la piel de la abertura).
  for (const e of m.userData.eyes) e.brow.scale.set(1.15, 1.1, 0.6);
  m.userData.cintas = cintas;
  // Viento en las colas: k 0 cuelgan, 1 vuelan horizontales hacia atrás.
  m.userData.viento = (k, t) => cintas.forEach((c, i) => {
    c.rotation.x = 0.35 + k * 1.05 + Math.sin(t * 9 + i) * 0.08 * (0.3 + k);
    c.userData.tramos.forEach((s3, j) => { if (j) s3.rotation.x = Math.sin(t * (12 + k * 10) + j * 1.3 + i) * (0.18 + 0.25 * k); });
  });
  m.userData.viento(0, 0); m.userData.ojosFelices(0);
  return m;
}

// ---------------------------------------------------------------- escena 12 · utilería
// Iconos de las tiendas del barrio (sin letras).
function dibujoTienda(c, icono, x, y, r, tinta) {
  c.save(); c.translate(x, y); c.fillStyle = tinta; c.strokeStyle = tinta; c.lineCap = "round"; c.lineJoin = "round";
  if (icono === "cafe") {
    c.beginPath(); c.moveTo(-r * 0.75, -r * 0.2); c.lineTo(r * 0.55, -r * 0.2); c.lineTo(r * 0.42, r * 0.75); c.lineTo(-r * 0.62, r * 0.75); c.closePath(); c.fill();
    c.lineWidth = r * 0.16; c.beginPath(); c.arc(r * 0.62, r * 0.2, r * 0.26, -PI / 2, PI / 2); c.stroke();
    c.lineWidth = r * 0.12; for (const dx of [-0.35, 0, 0.35]) { c.beginPath(); c.moveTo(dx * r, -r * 0.4); c.bezierCurveTo(dx * r - r * 0.18, -r * 0.6, dx * r + r * 0.18, -r * 0.75, dx * r, -r * 0.95); c.stroke(); }
  } else if (icono === "flor") {
    c.fillStyle = "#3f8a44"; c.fillRect(-r * 0.06, 0, r * 0.12, r * 0.95);
    c.fillStyle = tinta; for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.42, -r * 0.2 + Math.sin(a) * r * 0.42, r * 0.3, r * 0.3, 0, 0, PI * 2); c.fill(); }
    c.fillStyle = "#ffd166"; c.beginPath(); c.arc(0, -r * 0.2, r * 0.26, 0, PI * 2); c.fill();
  } else if (icono === "pan") {
    c.beginPath(); c.ellipse(0, r * 0.1, r * 0.95, r * 0.55, -0.15, 0, PI * 2); c.fill();
    c.strokeStyle = "#fbf6ee"; c.lineWidth = r * 0.12; for (const dx of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(dx * r - r * 0.12, r * 0.38); c.lineTo(dx * r + r * 0.16, -r * 0.18); c.stroke(); }
  } else if (icono === "cruz") {
    c.fillStyle = "#3fae6b"; const a = r * 0.34; c.fillRect(-a, -r * 0.95, a * 2, r * 1.9); c.fillRect(-r * 0.95, -a, r * 1.9, a * 2);
  } else if (icono === "helado") {
    c.fillStyle = "#e0b07a"; c.beginPath(); c.moveTo(-r * 0.42, -r * 0.05); c.lineTo(r * 0.42, -r * 0.05); c.lineTo(0, r * 0.95); c.closePath(); c.fill();
    c.fillStyle = tinta; c.beginPath(); c.arc(0, -r * 0.3, r * 0.48, 0, PI * 2); c.fill();
    c.fillStyle = "#ff5a7a"; c.beginPath(); c.arc(r * 0.1, -r * 0.82, r * 0.14, 0, PI * 2); c.fill();
  }
  c.restore();
}
function guirnalda(n, ancho) {
  const g = new THREE.Group();
  const mats = [];
  g.add(mesh(new THREE.BoxGeometry(ancho, 0.012, 0.012), mat("#2a2b31", { r: 0.7 }), false));
  for (let i = 0; i < n; i++) {
    const x = -ancho / 2 + (i + 0.5) * (ancho / n), y = -0.06 * Math.sin(((i + 0.5) / n) * PI);
    const m = new THREE.MeshStandardMaterial({ color: ["#ffe08a", "#ffb37a", "#fff1c8"][i % 3], emissive: ["#ffcf5a", "#ff9a4a", "#ffe6a0"][i % 3], emissiveIntensity: 0, roughness: 0.5 });
    g.add(at(mesh(G.sph(0.05, 10), m, false), x, y - 0.05, 0)); mats.push(m);
  }
  g.userData.mats = mats;
  return g;
}
// Persiana metálica (gris acanalada) que sube enrollándose: el grupo está
// arriba y la lámina cuelga; scale.y 1 = cerrada.
let _persianaTex;
function persiana(w, h) {
  _persianaTex ??= canvasTex(64, 256, (c, Wd, H) => { c.fillStyle = "#a8adb5"; c.fillRect(0, 0, Wd, H); for (let y = 0; y < H; y += 16) { c.fillStyle = "#8d939c"; c.fillRect(0, y, Wd, 4); c.fillStyle = "#c3c7cd"; c.fillRect(0, y + 5, Wd, 2); } });
  const g = new THREE.Group();
  const lam = new THREE.Group(); g.add(lam);
  const m = new THREE.MeshStandardMaterial({ map: _persianaTex, roughness: 0.6, metalness: 0.15 });
  lam.add(at(mesh(new THREE.BoxGeometry(w, h, 0.025), m), 0, -h / 2, 0));
  lam.add(at(mesh(G.box(w + 0.01, 0.04, 0.04, 0.012), mat("#6f747c", { r: 0.5 })), 0, -h + 0.02, 0.005));
  g.add(at(mesh(G.box(w + 0.06, 0.09, 0.09, 0.03), mat("#7d828a", { r: 0.5 })), 0, 0.02, 0.01));
  g.userData.lam = lam;
  return g;
}
// Tienda del barrio: edificio pastel, letrero con un icono (sin letras),
// persianas sobre las vitrinas y la puerta, y guirnalda bajo el toldo.
function tiendaBarrio(o) {
  const w = o.ancho ?? 2.2, d = 1.4;
  const e = edificioDeco({ color: o.color, ancho: w, alto: o.alto ?? 2.4, fondo: d, pisos: o.pisos ?? 1, luz: 0.0 });
  const vit = [];
  e.traverse((x) => { if (x.isMesh && x.material.emissive && x.material.color.getHexString() === "ffe3a8") vit.push(x.material); });
  const SW = 0.82, SH = 0.62;
  const tex = canvasTex(512, Math.round((512 * SH) / SW), (c, Wd, H) => { c.fillStyle = "#fbf6ee"; roundRect(c, 4, 4, Wd - 8, H - 8, 60); c.fill(); c.strokeStyle = o.tinta; c.lineWidth = 14; roundRect(c, 14, 14, Wd - 28, H - 28, 50); c.stroke(); dibujoTienda(c, o.icono, Wd / 2, H / 2, H * 0.36, o.tinta ?? "#e2557a"); });
  const letrero = at(new THREE.Group(), o.dxLetrero ?? 0, 1.68, d / 2 + 0.33); e.add(letrero);
  letrero.add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })));
  letrero.add(at(mesh(G.box(SW + 0.06, SH + 0.06, 0.05, 0.03), mat("#2a2b31", { r: 0.6 })), 0, 0, -0.03));
  const gu = guirnalda(9, w - 0.2); gu.position.set(0, 1.3, d / 2 + 0.42); e.add(gu);
  // Persianas: sobre las dos vitrinas y la puerta.
  const tw = Math.min(0.62, w * 0.22), lado = (w - tw) / 2 - 0.22;
  const pers = [];
  for (const s of [-1, 1]) { const p = persiana(lado - 0.02, 0.64); p.position.set(s * (tw / 2 + 0.16 + lado / 2), 0.95, d / 2 + 0.05); e.add(p); pers.push(p); }
  const pp = persiana(0.5, 0.84); pp.position.set(0, 0.95, d / 2 + 0.25); e.add(pp); pers.push(pp);
  e.userData.vit = vit; e.userData.gu = gu.userData.mats; e.userData.letrero = letrero; e.userData.pers = pers;
  return e;
}
// Teléfono de la clienta con la web abierta: barra con la dirección, logo y
// el botón «Pedir» (después «¡Listo!» en verde). Centro en el origen, pantalla
// hacia +z. userData.dibujar(k) (0 sin tocar, 0..1 apretando, 1 listo) y
// userData.boton (centro del botón, local).
function celular(o = {}) {
  const w = o.ancho ?? 0.44, h = w * 1.95, t = 0.06;
  const g = new THREE.Group();
  g.add(mesh(G.box(w, h, t, 0.06), mat("#1b1c21", { r: 0.5 })));
  g.add(at(mesh(G.box(0.012, 0.11, 0.03, 0.005), mat(DRC.naranja, { r: 0.5 })), w / 2 + 0.003, h * 0.22, 0));
  const Wc = 512, Hc = Math.round(512 * 1.95);
  const cv = document.createElement("canvas"); cv.width = Wc; cv.height = Hc;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.05), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.7, roughness: 0.6 }));
  scr.position.z = t / 2 + 0.002; g.add(scr);
  const BY = 690, BH = 190; // botón (y del canvas)
  let clave = "";
  const dibujar = (k = 0) => {
    const kk = Math.round(k * 20) / 20; if (String(kk) === clave) return; clave = String(kk);
    const c = cv.getContext("2d");
    c.fillStyle = "#f6f2ec"; c.fillRect(0, 0, Wc, Hc);
    c.fillStyle = "#17181c"; c.fillRect(0, 0, Wc, 150);
    c.fillStyle = "#ffffff"; roundRect(c, 22, 44, Wc - 44, 70, 35); c.fill();
    c.fillStyle = "#2a2b31"; c.font = "600 31px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("deliveryrushflorida.com", Wc / 2, 80);
    // (ronda 2) «Tu entrega / hoy mismo» arriba del logo: los pulgares de la
    // clienta pasan por la franja y 420-520 del canvas, a los lados, y ahí solo
    // queda el logo redondo, al centro.
    c.fillStyle = "#1b1c21"; c.font = "700 60px Poppins"; c.fillText("Tu entrega", Wc / 2, 218);
    c.font = "600 42px Poppins"; c.fillStyle = "#6a6d75"; c.fillText("hoy mismo", Wc / 2, 280);
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(Wc / 2, 440, 92, 0, PI * 2); c.fill();
    c.fillStyle = "#ffffff"; c.font = "700 92px Poppins"; c.fillText("DR", Wc / 2, 448);
    const listo = kk >= 1, ap = listo ? 0 : Math.sin(clamp(kk) * PI);
    const bw = 400 - ap * 24, bh = BH - ap * 14;
    c.fillStyle = listo ? "#2fb36b" : ap > 0 ? "#e4571f" : DRC.naranja;
    roundRect(c, (Wc - bw) / 2, BY - bh / 2 + 8, bw, bh, 70); c.fill();
    c.fillStyle = "#ffffff"; c.font = `700 ${listo ? 80 : 96}px Poppins`;
    c.fillText(listo ? "¡Listo!" : "Pedir", Wc / 2, BY + 14);
    if (listo) { c.fillStyle = "#2fb36b"; c.font = "700 44px Poppins"; c.fillText("En camino…", Wc / 2, 850); }
    tex.needsUpdate = true;
  };
  dibujar(0);
  const hs = h - 0.05;
  g.userData = { dibujar, ancho: w, alto: h, grueso: t, boton: V3(0, hs / 2 - (BY / Hc) * hs, t / 2 + 0.004) };
  return g;
}
// Vecino del barrio (no es la clienta): cada uno con su ropa y su pelo.
function vecino(o) {
  return toy({ shirt: o.camisa, pants: o.pantalon, shoes: o.zapatos ?? "#3a2f2a", belt: o.cinto ?? "#5a3b24", hair: o.pelo, hairColor: o.colorPelo, skin: o.piel, skin2: o.piel2, beard: o.barba, beardColor: o.colorBarba, glasses: o.lentes, sleeve: o.manga, apron: o.delantal, mustache: o.bigote });
}
// (ronda 5) Fachada de vidrio azul con montantes de acero (filas apagadas
// desde arriba: nOff). Cada vidrio con un reflejo de cielo en diagonal.
function torreTex() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 1024;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const COLS = 7, FILAS = 30;
  let clave = -1;
  const dibujar = (nOff) => {
    if (nOff === clave) return; clave = nOff;
    const c = cv.getContext("2d");
    c.fillStyle = "#aeb7c2"; c.fillRect(0, 0, 256, 1024);
    const pw = 256 / COLS, ph = 1024 / FILAS;
    for (let r = 0; r < FILAS; r++) for (let k = 0; k < COLS; k++) {
      const off = r < nOff, x = k * pw + 3, y = r * ph + 4, w = pw - 6, h = ph - 8;
      if (off) { c.fillStyle = "#222a35"; c.fillRect(x, y, w, h); continue; }
      const gr = c.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, (k + r) % 4 === 0 ? "#cfe8f8" : "#a9d3f0"); gr.addColorStop(0.55, "#7fb6e0"); gr.addColorStop(1, "#5d97c8");
      c.fillStyle = gr; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(255,255,255,0.28)"; c.beginPath(); c.moveTo(x + w * 0.15, y + h); c.lineTo(x + w * 0.45, y + h); c.lineTo(x + w * 0.85, y); c.lineTo(x + w * 0.55, y); c.closePath(); c.fill();
    }
    tex.needsUpdate = true;
  };
  dibujar(0);
  return { tex, dibujar, FILAS };
}
// (ronda 5) Ejecutivo de MEGACORP: traje azul oscuro de manga larga con puños
// blancos, camisa blanca en V con solapas, corbata roja, dos botones, pelo
// peinado hacia atrás con mechones y canas en el borde, y un maletín de cuero
// en la mano derecha (el asa pasa por adentro del puño cerrado; el maletín es
// hijo de la mano: no puede flotar ni resbalar). userData.rojo(k) enciende
// los cachetes rojos de rabia (0 a 1).
function ejecutivo() {
  const traje = "#222a38";
  const m = toy({ shirt: traje, pants: traje, shoes: "#0f1014", belt: "#14171d", hair: "short", hairColor: "#3a3530", skin: "#e0b294", skin2: "#cc9b7c" });
  const sp = m.userData.spine, head = m.userData.head;
  const trajeM = mat(traje, { r: 0.65 });
  for (const s of [-1, 1]) {
    const A = m.userData.arms[s];
    A.el.children[0].material = trajeM;
    A.el.add(at(mesh(G.cyl(0.103, 0.103, 0.05, 18), mat("#f4f4f2", { r: 0.6 })), 0, -0.238, 0));
  }
  // Calcomanías que siguen la curva del torso (cápsula r 0.36, z × 0.82, centro y 0.33).
  const zT = (x, y) => { const dy = Math.max(0, Math.abs(y - 0.33) - 0.17); const r2 = 0.1296 - dy * dy - x * x; return r2 > 0 ? 0.82 * Math.sqrt(r2) : 0; };
  const calco = (y0, y1, xs, off, color, filas = 12, cols = 6) => {
    const pos = [], idx = [];
    for (let i = 0; i <= filas; i++) {
      const y = lerp(y0, y1, i / filas), [xl, xr] = xs(y);
      for (let j = 0; j <= cols; j++) { const x = lerp(xl, xr, j / cols); pos.push(x, y, zT(x, y) + off); }
    }
    for (let i = 0; i < filas; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const c = new THREE.Mesh(g, mat(color, { r: 0.6, side: THREE.DoubleSide })); sp.add(c); return c;
  };
  const vx = (y) => 0.135 * clamp((y - 0.3) / 0.44);
  calco(0.3, 0.76, (y) => [-vx(y), vx(y)], 0.006, "#f5f5f2");
  for (const s of [-1, 1]) calco(0.34, 0.75, (y) => (s > 0 ? [vx(y) - 0.004, vx(y) + 0.05 + 0.03 * clamp((y - 0.34) / 0.41)] : [-vx(y) - 0.05 - 0.03 * clamp((y - 0.34) / 0.41), -vx(y) + 0.004]), 0.011, "#161c27", 10, 3);
  // Corbata: nudo y hoja (termina en punta, se mete en el saco).
  calco(0.62, 0.71, (y) => { const w = lerp(0.03, 0.045, (y - 0.62) / 0.09); return [-w, w]; }, 0.016, "#b81f2c", 4, 3);
  calco(0.34, 0.63, (y) => { const w = y < 0.39 ? 0.055 * (y - 0.34) / 0.05 : lerp(0.055, 0.028, (y - 0.39) / 0.24); return [-w, w]; }, 0.014, "#c62a35", 12, 3);
  for (const y of [0.25, 0.14]) sp.add(at(mesh(G.sph(0.022, 12), mat("#0c0f15", { r: 0.4 })), 0, y, zT(0, y) + 0.008));
  // Pelo: mechones peinados hacia atrás y el borde con canas.
  const cap = head.children.find((c) => c.isMesh && c.geometry.type === "SphereGeometry" && Math.abs(c.geometry.parameters.radius - 0.48) < 1e-3);
  mechonesBorde(head, { c: V3(0, 0.03, -0.02), r: 0.48, borde: PI * 0.4, mats: [cap.material, mat("#45403b", { r: 0.75 }), mat("#2e2a26", { r: 0.8 })], n: 38, arriba: 9, semilla: 41, sup: [cap], sinFrente: 1.3 });
  // Cachetes de rabia (encima de los rosados del muñeco).
  const rojoM = new THREE.MeshStandardMaterial({ color: "#e0392b", transparent: true, opacity: 0, roughness: 0.7, depthWrite: false });
  for (const s of [-1, 1]) { const r = at(mesh(G.sph(1, 16), rojoM, false), 0.26 * s, -0.1, 0.364); r.scale.set(0.085, 0.052, 0.02); head.add(r); }
  m.userData.rojo = (k) => { rojoM.opacity = clamp(k); };
  // Maletín en la mano derecha: asa (cilindro a lo ancho de la mano, dentro
  // del puño), dos patitas y el cuerpo de cuero con cantos y broches dorados.
  const hand = m.userData.arms[1].hand;
  const mal = new THREE.Group(); hand.add(mal);
  const asa = mesh(G.cyl(0.022, 0.022, 0.17, 14), mat("#2a1a10", { r: 0.5 })); asa.rotation.x = PI / 2; asa.position.set(-0.045, -0.115, 0); mal.add(asa);
  const cuero = mat("#4a2e1c", { r: 0.55 }), oro = mat("#d9b048", { r: 0.3, m: 0.8 });
  for (const z of [-0.07, 0.07]) mal.add(at(mesh(G.box(0.03, 0.08, 0.03, 0.01), cuero), -0.045, -0.165, z));
  const YC = -0.2 - 0.18;
  mal.add(at(mesh(G.box(0.12, 0.36, 0.54, 0.03), cuero), -0.045, YC, 0));
  mal.add(at(mesh(G.box(0.128, 0.025, 0.545, 0.01), mat("#3a2316", { r: 0.5 })), -0.045, YC + 0.1, 0));
  for (const z of [-0.16, 0.16]) for (const sx of [-1, 1]) mal.add(at(mesh(G.box(0.012, 0.05, 0.05, 0.006), oro), -0.045 + sx * 0.064, YC + 0.12, z));
  m.updateMatrixWorld(true);
  m.userData.dedos[1](1); cerrarSobre(m, 1, asa);
  return m;
}

// =====================================================================
// Escena 12 · local (38.98 a 45.55)
// =====================================================================
export async function local(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6fa6dc", bottom: "#ffe1bf", fog: "#f6dcc0", fogNear: 40, fogFar: 110,
    keyColor: "#ffe0b4", key: 2.7, keyPos: [-7, 11, 9], rimColor: "#ffe8cf", rim: 0.9, rimPos: [6, 6, -8],
    hemiTop: "#dce9ff", hemiBottom: "#b08a6a", hemi: 0.85, shadowSize: 16, fov: 30,
  });
  sol.target.position.set(0, 0, -3); sol.position.set(-7, 11, 6);
  const r = prng(1207);
  const XC = 6.5; // la puerta de la clienta
  // ---- suelo, calle y lote de atrás
  scene.add(at(mesh(new THREE.PlaneGeometry(240, 240).rotateX(-PI / 2), mat("#e6d3b3", { r: 0.95 }), false), 0, -0.02, 0));
  scene.add(calle({ largo: 48, ancho: 3.0, acera: 1.6 }));
  scene.add(at(mesh(G.box(48, 0.1, 7, 0.02), mat("#efe1ca", { r: 0.9 })), 0, 0.05, -6.7));
  // ---- ciudad lejana (cajas pastel bajas) y nubes
  const pastel = ["#f6e6c6", "#f4c3cc", "#b9def3", "#bfe9d7", "#f6d3ad"];
  for (let i = 0; i < 14; i++) {
    const wB = 4 + r() * 3, hB = 5 + r() * 6;
    const b = at(mesh(G.box(wB, hB, 4, 0.15), mat(pastel[i % 5], { r: 0.9 })), -40 + i * 6.2 + r() * 1.5, hB / 2, -34 - r() * 6); scene.add(b);
  }
  for (let i = 0; i < 7; i++) { const c = cloud(1240 + i, 2.2 + r() * 1.2); c.position.set(-36 + i * 11, 17 + r() * 5, -48); scene.add(c); }
  // ---- la floristería de la clienta (abierta y encendida desde el principio)
  const casa = edificioDeco({ color: "rosa", ancho: 2.4, alto: 2.5, pisos: 1, fondo: 1.4, luz: 0.9 }); casa.position.set(XC, 0.1, -3.94); scene.add(casa);
  {
    const tex = canvasTex(512, 388, (c, Wd, H) => { c.fillStyle = "#fbf6ee"; roundRect(c, 4, 4, Wd - 8, H - 8, 60); c.fill(); c.strokeStyle = "#e2557a"; c.lineWidth = 14; roundRect(c, 14, 14, Wd - 28, H - 28, 50); c.stroke(); dibujoTienda(c, "flor", Wd / 2, H / 2, H * 0.36, "#e2557a"); });
    const l = at(new THREE.Group(), 0.66, 1.72, 0.7 + 0.33); casa.add(l);
    l.add(new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })));
    l.add(at(mesh(G.box(0.88, 0.68, 0.05, 0.03), mat("#2a2b31", { r: 0.6 })), 0, 0, -0.03));
    const gu = guirnalda(9, 2.2); gu.position.set(0, 1.3, 0.7 + 0.42); casa.add(gu); gu.userData.mats.forEach((m) => (m.emissiveIntensity = 1.3));
  }
  // Baldes con flores en la acera, junto a la puerta.
  const flores = ["#ff6f91", "#ffd166", "#ff9a5a", "#c77dff", "#ffffff"];
  for (const [x, z, sem] of [[XC + 0.95, -2.75, 3], [XC + 1.4, -2.6, 5], [XC - 1.25, -2.85, 7]]) {
    const b = new THREE.Group(); b.position.set(x, 0.1, z); scene.add(b);
    b.add(at(mesh(G.cyl(0.2, 0.16, 0.34, 20), mat("#5fb3c8", { r: 0.6 })), 0, 0.17, 0));
    const rr = prng(sem);
    for (let i = 0; i < 9; i++) { const a = rr() * PI * 2, d = rr() * 0.12; b.add(at(mesh(G.sph(0.075, 10), mat(flores[i % 5], { r: 0.7 })), Math.cos(a) * d, 0.42 + rr() * 0.12, Math.sin(a) * d)); }
  }
  // ---- tiendas del barrio (dormidas: persianas abajo y letreros guardados)
  const XS = [4.0, 1.75, -0.5, -2.75, -5.0, -7.25];
  const defs = [
    { color: "menta", icono: "cafe", tinta: "#8a5a3c", alto: 2.4, dxLetrero: 0.62 },
    { color: "crema", icono: "pan", tinta: "#d98a3a", alto: 2.7, pisos: 2, dxLetrero: -0.62 },
    { color: "celeste", icono: "helado", tinta: "#ff8fb1", alto: 2.4, dxLetrero: 0.62 },
    { color: "rosa", icono: "cruz", tinta: "#ef7d5a", alto: 2.9, pisos: 2, dxLetrero: -0.62 },
    { color: "menta", icono: "pan", tinta: "#d98a3a", alto: 2.5, dxLetrero: 0.62 },
    { color: "crema", icono: "cafe", tinta: "#8a5a3c", alto: 2.6, pisos: 2, dxLetrero: -0.62 },
  ];
  const tiendas = XS.map((x, i) => { const e = tiendaBarrio(defs[i]); e.position.set(x, 0.1, -3.94); scene.add(e); return e; });
  // Palmeras y faroles en la acera de enfrente y entre las tiendas.
  const palmas = [];
  for (const [x, z, h, sd] of [[XC + 2.2, -2.7, 3.4, 3], [-3.9, -2.85, 3.3, 5], [-6.1, -2.75, 3.1, 23], [-8.4, -2.75, 3.3, 17]]) {
    const p = palmera({ alto: h, semilla: sd }); p.position.set(x, 0.1, z); scene.add(p); palmas.push(p);
  }
  // ---- vecinos: dormidos frente a su tienda hasta que abre; después saludan.
  const vecinos = [];
  // (ronda 3) El de camisa verde y la abuela estaban a 35 cm: las cabezas se
  // atravesaban (un muñeco de dos cabezas). Ahora 1.25 m entre los dos y la
  // abuela un paso atrás.
  for (const [ti, dx, ry, o, z = -2.55] of [
    // (ronda 4) El de verde llevaba la cabeza del repartidor (mismo pelo de
    // mechones, misma piel): ahora pelo corto liso castaño claro, barba y piel
    // más clara, para que sea un vecino distinto.
    [0, -0.15, 0.35, { camisa: "#7bc96f", pantalon: "#2d3850", pelo: "short", colorPelo: "#7a4a26", piel: "#e8b48e", piel2: "#d39b74", barba: true, colorBarba: "#7a4a26" }],
    [1, 0.85, 0.3, { camisa: "#9c7bd8", pantalon: "#5a4a6a", pelo: "wavy", colorPelo: "#d9d6d0", piel: "#a8714a", piel2: "#94603c", lentes: true, manga: "skin" }, -2.9],
    [2, 0.9, 0.25, { camisa: "#ffb347", pantalon: "#3a3f55", pelo: "short", colorPelo: "#1b130e", piel: "#8d5a3b", piel2: "#7a4a30", bigote: true }],
    [3, 0.95, 0.25, { camisa: "#4fb3bf", pantalon: "#2d3850", pelo: "tufts", colorPelo: "#5a3a22", piel: "#e0b08c", piel2: "#c99470" }],
  ]) {
    const v = vecino(o); v.position.set(XS[ti] + dx, 0.1, z); v.rotation.y = ry; scene.add(v); v.add(blob(0.5, 0.28));
    // (ronda 5) El pelo corto liso se leía como casco (cúpula con el borde
    // duro): mechones que cruzan el borde y unos cuantos arriba.
    if (o.pelo === "short") {
      const head = v.userData.head;
      const cap = head.children.find((c) => c.isMesh && c.geometry.type === "SphereGeometry" && Math.abs(c.geometry.parameters.radius - 0.48) < 1e-3);
      const col = new THREE.Color(o.colorPelo);
      const mats = [cap.material, mat("#" + col.clone().lerp(new THREE.Color("#6a4a33"), 0.12).getHexString(), { r: 0.72 }), mat("#" + col.clone().multiplyScalar(0.7).getHexString(), { r: 0.8 })];
      mechonesBorde(head, { c: V3(0, 0.03, -0.02), r: 0.48, borde: PI * 0.4, mats, n: 40, arriba: 16, semilla: 11 + ti, sup: [cap], sinFrente: 1.3 });
    }
    vecinos.push({ v, ti, ry });
  }
  // ---- la clienta con su teléfono y la caja a su lado
  const cl = clienta(); cl.position.set(XC, 0.1, -2.25); cl.rotation.y = 0.32; scene.add(cl); cl.add(blob(0.55, 0.3));
  // (ronda 3) Arreglos de la clienta en esta escena (drf-kit no se toca):
  // un solo peinado (de frente el pelo llegaba a los hombros y de espaldas a
  // media espalda: ahora atrás también llega a los hombros).
  {
    const head = cl.userData.head;
    for (const c of [...head.children]) {
      if (c.isMesh && c.geometry.type === "CapsuleGeometry" && Math.abs(c.position.z + 0.34) < 1e-3) {
        const { radius: rr, length: len } = c.geometry.parameters;
        const top = c.position.y + len / 2 + rr, fondo = -0.5;
        c.scale.y = (top - fondo) / (len + 2 * rr); c.position.y = (top + fondo) / 2;
      }
      // (ronda 4) De perfil (40.6 a 41.0) el aro colgaba junto a la cabeza sin
      // oreja (la capa de pelo la tapa): en esta escena va sin aretes.
      if (c.isMesh && c.geometry.type === "TorusGeometry" && Math.abs(Math.abs(c.position.x) - 0.47) < 1e-3) c.visible = false;
    }
    // (ronda 4) Entre el mechón de la cara y los de la espalda se veía la piel
    // del lado de la cabeza (de perfil): un mechón ancho a cada lado cae del
    // borde de la capa (x 0.475) hasta la mandíbula y cierra el hueco (z de
    // -0.265 a 0.025, pegado a los dos).
    const hmL = cl.userData.head.children.find((c) => c.isMesh && c.geometry.type === "CapsuleGeometry" && Math.abs(c.position.z + 0.34) < 1e-3)?.material;
    for (const s of [-1, 1]) {
      const l = mesh(G.cap(0.1, 0.22, 16), hmL ?? mat("#20140f", { r: 0.75 }));
      l.scale.set(0.75, 1, 1.45); l.position.set(s * 0.39, -0.27, -0.12); l.rotation.set(-0.06, 0, s * 0.03);
      head.add(l);
    }
    // (ronda 5) La cúpula del pelo tenía el borde duro (casco): mechones
    // apoyados en la superficie del pelo que cruzan la línea de la frente
    // (peinados de lado, nunca sobre la cara) y el borde de los lados.
    if (hmL) {
      const sup = head.children.filter((c) => c.isMesh && c.material === hmL);
      const col = new THREE.Color(hmL.color);
      const mats = [hmL, mat("#" + col.clone().lerp(new THREE.Color("#6a4126"), 0.1).getHexString(), { r: 0.75 }), mat("#" + col.clone().multiplyScalar(0.75).getHexString(), { r: 0.8 })];
      mechonesBorde(head, { c: V3(0, 0.02, -0.02), r: 0.5, borde: PI * 0.6, frente: PI * 0.27, mats, n: 30, arriba: 0, semilla: 21, sup, largo: 1.2, sinFrente: 1.65, yMin: 0.3 });
    }
  }
  const cel = celular({ ancho: 0.44 }); cl.userData.body.add(cel);
  cel.position.set(-0.1, 1.1, 0.55); cel.rotation.set(-0.2, 0.28, 0.05);
  cl.updateMatrixWorld(true);
  const pCl = { smile: 1.05, nod: 0.18, shRz: 0.18, shRx: 0.05, elR: -0.35 };
  // (ronda 3) Agarre de verdad (antes la palma tocaba solo el canto y el
  // teléfono, hijo del cuerpo, quedaba pegado a la punta de los dedos): la
  // palma de la mano s = -1 contra el canto izquierdo, los dedos rodean el
  // borde por delante (cerrados hasta 4 mm, sin atravesarlo; a la altura del
  // logo, lejos del botón) y el pulgar por detrás. El teléfono se acomoda a la
  // mano y pasa a ser hijo de la mano: no puede flotar ni resbalar.
  const AG = { y: 0.04, z: -0.09, palma: 0.034 }; // altura (fracción del alto), adelante/atrás del centro y medio grosor de la palma
  {
    const ud = cel.userData;
    const nP = V3(1, 0, 0).transformDirection(cel.matrixWorld), zP = V3(0, 0, 1).transformDirection(cel.matrixWorld);
    const adentro = V3(0, 0, -1).transformDirection(cl.userData.body.matrixWorld);
    const objP = cel.localToWorld(V3(-ud.ancho / 2 - AG.palma, ud.alto * AG.y, AG.z)).addScaledVector(adentro, 0.08);
    alcanzar(cl, -1, objP, nP, pCl, { wN: 2, dedosDir: zP, wD: 1.5 });
    cl.pose(pCl); cl.updateMatrixWorld(true);
    const hand = cl.userData.arms[-1].hand, qh = hand.getWorldQuaternion(new THREE.Quaternion());
    const X = V3(1, 0, 0).applyQuaternion(qh), Z = V3(0, -1, 0).applyQuaternion(qh);
    Z.addScaledVector(X, -Z.dot(X)).normalize(); const Y = V3().crossVectors(Z, X);
    const c = hand.getWorldPosition(V3()).addScaledVector(X, ud.ancho / 2 + AG.palma).addScaledVector(Y, -ud.alto * AG.y).addScaledVector(Z, -AG.z);
    scene.attach(cel);
    cel.position.copy(c); cel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); cel.scale.setScalar(1);
    cel.updateMatrixWorld(true);
    hand.attach(cel);
  }
  const dSujeta = (() => { cl.userData.dedos[-1](0.1); pulgar(cl, -1, "normal"); cerrarSobrePlano(cl, -1, cel.children[0], -1); return dedosDe(cl, -1); })();
  const dRelaj = (() => { cl.userData.dedos[1](0.35); pulgar(cl, 1, "normal"); return dedosDe(cl, 1); })();
  const dSenalaCl = manoSenala(cl, 1);
  // Mano s = 1: el índice toca «Pedir» (y antes, 12 cm delante).
  const botonW = () => cel.localToWorld(cel.userData.boton.clone());
  const zCel = V3(0, 0, 1).transformDirection(cel.matrixWorld);
  const pTap = tocarCon(cl, 1, botonW(), zCel.clone().negate(), V3(0, -1, 0), { ...pCl, shRx: -0.6, shRz: 0.3, elR: -1.4 });
  const pPre = tocarCon(cl, 1, botonW().addScaledVector(zCel, 0.13), zCel.clone().negate(), V3(0, -1, 0), { ...pTap });
  ponDedos(cl, 1, dRelaj, dRelaj, 1);
  // Brazo que se abre con el viento y saludo.
  const pVuelta = { ...pCl, shRz: 1.1, shRx: -0.2, elR: -0.3 };
  const pSaluda = { ...pCl, shRz: 2.5, shRx: -0.25, elR: -0.55 };
  // ---- moto con el conductor (casco con visera cerrada)
  const mt = moto(); const cd = conductor({ casco: true, visorAbierto: 0 }); montar(mt, cd);
  const pCd = { ...cd.userData.poseMoto };
  // (ronda 5) Desde la cámara del video (alta y por detrás) la mano tapaba el
  // puño entero (la palma mide 21 cm de ancho y el puño 20 cm) y quedaba 3 cm
  // por encima: se leía apoyada en el tanque. En esta escena los puños son
  // más largos (asoman 5 cm a cada lado de la mano, la punta naranja afuera),
  // gris grafito para que se vean contra la moto negra, y la palma baja hasta
  // apoyarse en el puño; los dedos se vuelven a cerrar alrededor.
  {
    mt.updateMatrixWorld(true);
    const gm = mat("#4b4f58", { r: 0.75 });
    for (const s of [-1, 1]) {
      const pu = mt.userData.punos[s], grip = pu.getObjectByName("puno");
      grip.scale.y = 1.5; grip.position.x = s * 0.02; grip.material = gm;
      for (const c of pu.children) if (c !== grip && c.isMesh && c.geometry.type === "CylinderGeometry" && Math.abs(c.geometry.parameters.radiusTop - 0.054) < 1e-3) c.position.x = s * 0.18;
    }
    mt.updateMatrixWorld(true);
    const arriba = V3(0, 1, 0).transformDirection(mt.matrixWorld), frente = V3(0, 0, 1).transformDirection(mt.matrixWorld);
    for (const s of [-1, 1]) {
      const c = mt.userData.punos[s].localToWorld(V3(s * 0.02, 0, 0));
      const obj = c.clone().addScaledVector(arriba, 0.146).addScaledVector(frente, -0.035);
      alcanzar(cd, s, obj, arriba.clone().negate(), pCd, { wN: 0.8, dedosDir: frente.clone().addScaledVector(arriba, -0.45).normalize(), wD: 0.6 });
    }
    cd.pose(pCd); cd.userData.poseMoto = pCd;
    for (const s of [-1, 1]) { cd.userData.dedos[s](1); cerrarSobre(cd, s, mt.userData.punos[s].getObjectByName("puno")); }
  }
  const piv = new THREE.Group(); piv.rotation.y = -PI / 2; scene.add(piv); // avanza hacia -x
  const inner = new THREE.Group(); piv.add(inner);
  const ESC = mt.userData.escala, ZR = -0.7 * ESC; // rueda trasera (local)
  inner.add(mt); mt.position.z = -ZR;
  const sombraMt = blob(1.3, 0.38); sombraMt.scale.set(0.55, 1, 1.25); scene.add(sombraMt);
  const cajaMoto = mt.children[0].userData.caja;
  // Tapa propia de la caja de reparto (bisagra atrás): se abre para tragar el paquete.
  const tapa = at(new THREE.Group(), 0, 0.485, -0.24); cajaMoto.add(tapa);
  tapa.add(at(mesh(G.box(0.585, 0.03, 0.5, 0.012), mat("#1b1c21", { r: 0.6 })), 0, 0, 0.245));
  tapa.add(at(mesh(G.box(0.2, 0.033, 0.06, 0.01), mat(DRC.naranja, { r: 0.6 })), 0, 0.002, 0.47));
  // (ronda 3) El paquete ya viene en la caja de reparto (antes volaba solo
  // desde la acera): al parar, la tapa se abre, el paquete asoma (su base
  // siempre adentro de la caja) y la tapa lo vuelve a meter de un golpe.
  const cj = caja({ ancho: 0.38, alto: 0.3, fondo: 0.34 }); cj.rotation.y = PI / 2; cajaMoto.add(cj);
  const LANE = -0.72;
  // (ronda 4) Para justo delante de ella (la caja de reparto, que va atrás, le
  // queda enfrente) y se queda 0.85 s: el paquete se ve adentro de la caja
  // antes de salir. Antes paraba medio segundo, a 1.75 m, y se iba.
  const XS_STOP = XC - 1.5;
  // (ronda 5) Para de tres cuartos de frente a la cámara (antes de tres
  // cuartos por detrás, -0.5): desde la cámara alta del video la mano tapaba
  // el puño y parecía apoyada en el tanque; de frente se ven los dedos
  // envolviendo cada puño, y la caja de reparto, atrás, queda hacia ella.
  const YAW_PARA = 0.45;
  const T_LL0 = 39.48, T_LL1 = 39.9, T_TAPA = 40.66, T_SAL = 40.75;
  // Posición del centro de la moto (x) y velocidad.
  function motoX(t) {
    if (t < T_LL0) return XS_STOP + 13;
    if (t < T_LL1) { const k = (t - T_LL0) / (T_LL1 - T_LL0); return XS_STOP + 13 * (1 - k) ** 2; }
    if (t < T_SAL) return XS_STOP;
    const tau = t - T_SAL, a = 13, t1 = 0.7;
    return tau < t1 ? XS_STOP - 0.5 * a * tau * tau : XS_STOP - 0.5 * a * t1 * t1 - a * t1 * (tau - t1);
  }
  // Las tiendas se despiertan cuando pasa la moto (y la última, en «economía»).
  const abre = XS.map((x) => { let t = T_SAL; while (t < 46 && motoX(t) > x + 0.9) t += 0.01; return Math.min(t, W.economia + 0.05); });
  // Polvo al frenar y al arrancar, y marcas de goma.
  // (ronda 5) Polvo suave desde la rueda de atrás (antes bolitas sólidas que
  // flotaban): al frenar, en el piso donde para; al salir, detrás de la rueda
  // que se va (cada mancha nace donde está la rueda en ese momento).
  const ruedaAtras = (tb) => V3(motoX(tb) - ZR, 0.01, LANE + 0.1);
  const polvo1 = polvoSuave(14, "#d9c3a0", 31, { t0: T_LL1 - 0.16, t1: T_LL1 + 0.12, pos: ruedaAtras, spread: 0.45, alto: 0.1, atras: [0.7, 0.15] }); scene.add(polvo1);
  const polvo2 = polvoSuave(16, "#d9c3a0", 37, { t0: T_SAL, t1: T_SAL + 0.36, pos: ruedaAtras, spread: 0.5, alto: 0.12, atras: [0.8, 0.15] }); scene.add(polvo2);
  const marcas = new THREE.Group(); scene.add(marcas);
  for (const dz of [-0.07, 0.07]) { const mk = mesh(new THREE.PlaneGeometry(1, 0.07).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: "#1d1e22", transparent: true, opacity: 0.45, depthWrite: false }), false); mk.position.set(0.5, 0.004, dz); marcas.add(mk); }
  marcas.position.set(XS_STOP + 0.78, 0, LANE);
  // Rayas de velocidad detrás de la moto.
  const rayas = [];
  for (let i = 0; i < 5; i++) { const rr = mesh(new THREE.BoxGeometry(1.4, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 }), false); scene.add(rr); rayas.push(rr); }
  // Confeti (cae en «economía local»).
  const confeti = [];
  { const rc = prng(77), cols = ["#ff7a3d", "#ffd166", "#ff6f91", "#5fd3c8", "#9c7bd8", "#7bc96f"];
    for (let i = 0; i < 110; i++) {
      const m = mesh(new THREE.PlaneGeometry(0.16, 0.09), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }), false);
      m.userData.s = [rc() * 7 - 4.3, rc(), rc() * 3.0 - 0.4, rc(), rc() * PI * 2, 0.5 + rc() * 0.5]; scene.add(m); confeti.push(m);
    } }
  // ---- (ronda 5) MEGACORP, la gran corporación, al fondo
  // (Antes: un señor mayor de gris frente a una cortina metálica que se
  // cerraba, con una nube de lluvia: se leía como un negocio chico que cierra,
  // lo contrario de lo que dice la voz.) Ahora una torre alta de vidrio azul
  // y acero, con el letrero grande «MEGACORP» (marca inventada) sobre el
  // podio, y delante un ejecutivo de traje oscuro, camisa blanca, corbata roja
  // y maletín, haciendo un berrinche porque la gente compra en lo local:
  // pisotón (44.16, el golpe que hace temblar la torre), puño en alto, vapor
  // por las orejas, cachetes rojos y al final «¡hmpf!» con la nariz arriba y
  // la cara hacia el otro lado.
  const TX = -8.6, TZ = -24;
  const torreG = new THREE.Group(); torreG.position.set(TX, 0, TZ); torreG.rotation.y = 0.32; scene.add(torreG);
  const TW = 7.5, TH = 34, TD = 6, YP = 0.3, HP = 3.4;
  torreG.add(at(mesh(G.box(16, YP, 12, 0.04), mat("#9aa0a8", { r: 0.8 })), 0, YP / 2, 2.4));
  const ventanas = torreTex();
  const vidrioM = new THREE.MeshStandardMaterial({ map: ventanas.tex, emissive: "#ffffff", emissiveMap: ventanas.tex, emissiveIntensity: 0.38, roughness: 0.25, metalness: 0.35 });
  torreG.add(at(mesh(new THREE.BoxGeometry(TW, TH, TD), vidrioM), 0, YP + HP + TH / 2, 0));
  const acero = mat("#c3cad3", { r: 0.3, m: 0.75 }), aceroOsc = mat("#7d8692", { r: 0.35, m: 0.7 });
  // Podio de acero oscuro con un filo de acero brillante arriba.
  const fz = 0.2 + (TD + 0.8) / 2;
  torreG.add(at(mesh(G.box(TW + 1.2, HP, TD + 0.8, 0.06), mat("#353c47", { r: 0.45, m: 0.5 })), 0, YP + HP / 2, 0.2));
  torreG.add(at(mesh(G.box(TW + 1.35, 0.2, TD + 0.95, 0.05), acero), 0, YP + HP - 0.05, 0.2));
  // Columnas de acero en las esquinas y aletas verticales en la fachada.
  for (const sx of [-1, 1]) torreG.add(at(mesh(G.box(0.4, TH, TD + 0.25, 0.05), acero), sx * (TW / 2 + 0.1), YP + HP + TH / 2, 0));
  for (let i = 1; i < 7; i++) torreG.add(at(mesh(G.box(0.09, TH, 0.22, 0.02), aceroOsc), -TW / 2 + (i * TW) / 7, YP + HP + TH / 2, TD / 2 + 0.08));
  // Vestíbulo de vidrio con marcos de acero y marquesina.
  const lobbyM = new THREE.MeshStandardMaterial({ color: "#d6e8f7", emissive: "#c6def3", emissiveIntensity: 0.7, roughness: 0.3 });
  torreG.add(at(mesh(new THREE.BoxGeometry(3.4, 2.6, 0.05), lobbyM), 0, YP + 1.3, fz + 0.01));
  for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) torreG.add(at(mesh(G.box(0.08, 2.6, 0.08, 0.02), acero), x, YP + 1.3, fz + 0.05));
  torreG.add(at(mesh(G.box(4.2, 0.22, 0.9, 0.05), acero), 0, YP + 2.75, fz + 0.4));
  // Letrero «MEGACORP» parado sobre el podio, en dos postes de acero.
  const letrero = new THREE.Group(); letrero.position.set(0, YP + HP, fz - 0.22); torreG.add(letrero);
  const LW = 6.4, LHh = 1.15, LY = 0.62 + LHh / 2;
  for (const sx of [-1, 1]) letrero.add(at(mesh(G.box(0.16, 0.7, 0.16, 0.03), acero), sx * 2.2, 0.35, -0.02));
  letrero.add(at(mesh(G.box(LW + 0.16, LHh + 0.16, 0.2, 0.05), acero), 0, LY, -0.06));
  letrero.add(at(mesh(G.box(LW, LHh, 0.12, 0.04), mat("#121a2b", { r: 0.5 })), 0, LY, 0.0));
  const megaTex = canvasTex(1536, 276, (c, Wd, H) => {
    c.clearRect(0, 0, Wd, H);
    // Logo: una «M» dentro de un rombo dorado, y el nombre en letras de acero.
    c.save(); c.translate(150, H / 2); c.rotate(PI / 4); c.fillStyle = "#e9b949"; c.fillRect(-78, -78, 156, 156); c.restore();
    c.fillStyle = "#121a2b"; c.font = "800 120px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("M", 150, H / 2 + 8);
    c.fillStyle = "#f3f6fb"; c.font = "800 176px Poppins"; c.textAlign = "left";
    let fs = 176; while (c.measureText("MEGACORP").width > Wd - 330 && fs > 80) { fs -= 4; c.font = `800 ${fs}px Poppins`; }
    c.fillText("MEGACORP", 290, H / 2 + 12);
  });
  const megaM = new THREE.MeshStandardMaterial({ map: megaTex, transparent: true, emissive: "#ffffff", emissiveMap: megaTex, emissiveIntensity: 0.55, roughness: 0.4 });
  const cartelMega = new THREE.Mesh(new THREE.PlaneGeometry(LW - 0.1, (LW - 0.1) * 276 / 1536), megaM);
  cartelMega.position.set(0, LY, 0.065); letrero.add(cartelMega);
  // ---- el ejecutivo
  const ej = ejecutivo();
  const EJS = 1.55;
  ej.scale.setScalar(EJS); ej.position.set(0.6, YP, fz + 1.2); torreG.add(ej); ej.add(blob(0.55, 0.35));
  torreG.updateMatrixWorld(true);
  const EJW = ej.getWorldPosition(V3());
  // (ronda 2) aparece cuando la cámara ya llega a la torre (43.9).
  const T_EJ = 43.9, T_PISA = W.grandes + 0.018; // el pisotón cae con el golpe (44.16)
  // (ronda 4) «Puf» de humo: una nube de bolas blancas lo tapa mientras aparece.
  const humoEj = new THREE.Group(); humoEj.position.set(0.6, YP + 2.3, fz + 1.6); torreG.add(humoEj);
  const bolasEj = [];
  { const rh = prng(97);
    for (let i = 0; i < 22; i++) {
      const b = mesh(G.sph(1, 16), new THREE.MeshStandardMaterial({ color: i % 3 ? "#f2f0ee" : "#d9d7d6", roughness: 0.95, transparent: true, opacity: 1 }), false);
      b.userData.s = [rh() * 2 - 1, rh(), rh() * 2 - 1, 0.5 + rh() * 0.45]; humoEj.add(b); bolasEj.push(b);
    } }
  // Polvo suave en el piso donde cae el pie (pie izquierdo).
  const piePisa = V3(0.6 - 0.17 * EJS, YP + 0.01, fz + 1.2 + 0.15);
  const polvoPisa = polvoSuave(14, "#cfd2d8", 53, { t0: T_PISA - 0.02, t1: T_PISA + 0.06, pos: () => piePisa, spread: 1.1, alto: 0.2, tam: [0.2, 0.5], op: 0.32 }); torreG.add(polvoPisa);
  // Poses: el brazo del maletín cuelga; el otro, con el puño apretado al
  // costado. Al rabiar, los dos brazos se ponen tiesos y un poco abiertos
  // (puños apretados). (Un puño en alto o delante se leía como «pulgar
  // arriba» o como una mano que da algo.)
  const pEjBase = { shRz: 0.2, shRx: 0.04, elR: -0.12, shLz: 0.2, shLx: 0.0, elL: -0.25 };
  const dEj = [manoPuno(ej, -1), dedosDe(ej, 1)];
  ponDedos(ej, 1, dEj[1], dEj[1]); ponDedos(ej, -1, dEj[0], dEj[0]);
  // Vapor por las orejas (manchas blancas suaves que suben y se van).
  const vapor = [];
  { const rv = prng(131);
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: polvoTex(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      sp.renderOrder = 3; torreG.add(sp);
      vapor.push({ sp, s: i % 2 ? 1 : -1, tb: (i < 8 ? T_PISA + 0.05 : 45.02) + (Math.floor(i / 2) % 4) * 0.06, r: rv() });
    } }

  // ---- cámara (ronda 4)
  const CAM_W0 = [XC + 2.0, 7.2, 14.4], TGT_W0 = [XC - 1.0, 1.15, -1.6];
  const CAM_W1 = [XC + 1.8, 7.1, 14.2], TGT_W1 = [XC - 1.25, 1.15, -1.6];
  const T_CT0 = 43.3, T_CT1 = 43.92;
  const CAM_N = [6.1, 6.5, 14.2], TGT_N = [-1.0, 1.95, -3.2];
  // Bézier cúbica: la posición casi no se mueve al empezar (P1 = P0) y el
  // punto que mira se va primero a la izquierda a la misma altura.
  const CAM_P = [CAM_N, CAM_N, [4.6, 9.4, 9.0]], TGT_P = [TGT_N, [-19.0, 1.6, -5.0], [-16.0, 3.0, -16.0]];
  const CAM_T0 = [2.6, 9.6, 3.8], TGT_T0 = [EJW.x, 3.1, EJW.z], CAM_T1 = [1.6, 9.0, 1.6];
  const bez = ([a, b, c], d, k) => a.map((v, j) => (1 - k) ** 3 * v + 3 * k * (1 - k) ** 2 * b[j] + 3 * k * k * (1 - k) * c[j] + k ** 3 * d[j]);
  // ---- update
  const _v = V3(), _w = V3();
  function update(t) {
    // ---------------- moto
    const mx = motoX(t);
    const ent = t < T_LL1 ? 1 - seg(t, T_LL0, T_LL1, E.lin) : 0;
    piv.position.set(mx - ZR, 0, LANE);
    piv.visible = mx < XC + 9;
    // Derrape al frenar (gira y se ladea) y caballito al salir.
    const kD = clamp((t - (T_LL1 - 0.12)) / 0.5);
    const yawD = t > T_LL1 - 0.12 ? 0.32 * Math.sin(kD * PI * 2.2) * (1 - kD) ** 1.5 : 0;
    // Para girada YAW_PARA (ronda 5: de tres cuartos de frente; ver arriba).
    // De perfil, la mano de atrás asomaba junto a la de adelante y parecían
    // juntas sobre el tanque. Al arrancar vuelve recta al carril.
    const yawR = YAW_PARA * seg(t, T_LL1 - 0.12, T_LL1 + 0.2) * (1 - seg(t, T_SAL, T_SAL + 0.35));
    piv.rotation.set(0, -PI / 2 + yawD + yawR, 0);
    const kW = clamp((t - T_SAL) / 0.75);
    inner.rotation.x = -0.34 * Math.sin(kW * PI) * (t > T_SAL ? 1 : 0);
    inner.rotation.z = (t < T_LL1 ? -0.08 * ent : 0) + 0.05 * Math.sin(kD * PI) * (1 - kD);
    mt.userData.rodar(XS_STOP + 13 - mx);
    // (ronda 5) El manubrio ya no gira en el derrape: al girar, los puños se
    // iban 5 cm y las manos quedaban sueltas sobre el tanque (39.8 a 40.2).
    mt.userData.girar(0);
    sombraMt.position.set(mx, 0.006, LANE); sombraMt.visible = piv.visible;
    // Conductor: respira, saluda con la cabeza a la clienta al parar.
    cd.pose({ ...pCd, nod: pCd.nod + key(t, [[39.95, 0], [40.15, 0.22], [40.35, 0], [40.37, 0], [40.56, 0.17], [40.76, 0]]) - 0.12 * Math.sin(kW * PI), look: key(t, [[39.86, 0], [40.1, -0.7], [40.5, -0.7], [40.74, 0]]) });
    // (ronda 5) Sin inclinarse al llegar ni respirar fuerte: las manos no se
    // mueven del puño.
    respira(cd, t, 0.5, 0.25);
    polvo1.update(t);
    polvo2.update(t);
    const kM = seg(t, T_LL1 - 0.25, T_LL1, E.out);
    marcas.visible = t > T_LL1 - 0.25; marcas.scale.x = Math.max(0.001, 2.6 * kM);
    marcas.children.forEach((mk) => (mk.material.opacity = 0.42 * (1 - seg(t, 41.5, 42.5))));
    // Rayas de velocidad: al llegar (detrás, a la derecha) y al salir.
    const vel = t < T_LL1 ? ent : clamp((t - T_SAL) / 0.5);
    rayas.forEach((ry, i) => {
      const on = (t > T_LL0 && t < T_LL1) || t > T_SAL + 0.1;
      ry.visible = on && piv.visible;
      // (ronda 2) a la altura de las ruedas (0.2 a 0.6 m) y del lado de la cámara:
      // en pantalla quedan por debajo de los pies de los vecinos, nunca encima.
      ry.position.set(mx + 1.9 + i * 0.35 + ((t * 7 + i * 0.37) % 1) * 0.6, 0.2 + i * 0.1, LANE + 0.15 + (i % 2 ? 0.2 : 0));
      ry.scale.x = 0.4 + vel; ry.material.opacity = 0.65 * vel * (t < T_LL1 ? seg(t, T_LL0, T_LL0 + 0.2) : 1);
    });
    // ---------------- la tapa se abre, el paquete asoma y la tapa lo mete de un golpe
    // (ronda 3) La base del paquete (y 0.06 a 0.36, con el rebote 0.39; la
    // caja mide 0.48) nunca sale de la caja: solo asoma la parte de arriba.
    // (ronda 4) Asoma medio segundo (40.16 a 40.56) y la tapa cierra en T_TAPA.
    // (ronda 5) Cada movimiento dura 6 cuadros o más: la tapa abre en 0.2 s y
    // cierra en 0.2 s acelerando hasta el golpe (T_TAPA, el sonido).
    const kTa = seg(t, 40.0, 40.2, E.out) - seg(t, T_TAPA - 0.2, T_TAPA, E.in);
    tapa.rotation.x = -1.7 * kTa;
    const kAs = seg(t, 40.06, 40.28, E.outBack) * (1 - seg(t, T_TAPA - 0.3, T_TAPA - 0.08));
    cj.position.set(0, 0.06 + 0.3 * kAs, 0.02);
    cj.visible = kTa > 0.02 || kAs > 0.02;
    const golpe = Math.sin(clamp((t - T_TAPA) / 0.2) * PI) * (t > T_TAPA ? 1 : 0);
    cajaMoto.scale.set(1 + 0.1 * golpe, 1 - 0.08 * golpe, 1 + 0.1 * golpe);
    // ---------------- la clienta
    const tTap = 39.36;
    const kPre = seg(t, 38.98, 39.18), kTap = seg(t, 39.16, tTap, E.in) - seg(t, tTap + 0.05, tTap + 0.32);
    cel.userData.dibujar(t < tTap ? 0 : t < tTap + 0.18 ? clamp((t - tTap) / 0.18) * 0.999 : 1);
    const pBase = { ...pCl };
    let p = mezcla(pBase, pPre, kPre * (1 - seg(t, tTap + 0.32, tTap + 0.6)));
    p = mezcla(p, pTap, kTap);
    // Sorpresa con la llegada; vuelta con el viento al salir; saludo después.
    const kSor = seg(t, T_LL1 - 0.1, T_LL1 + 0.1, E.out) * (1 - seg(t, 40.12, 40.35));
    // (ronda 3) La vuelta de 360° en 0.4 s se leía como un salto, y la cámara
    // la deja fuera de cuadro a los 40.9 s: ahora da media vuelta con gracia
    // (unos 85°, en 0.5 s, suave al empezar y al terminar) para seguir con la
    // mirada a la moto que se va, y la despide con la mano.
    // (ronda 5) El auditor veía el giro en 2 cuadros (41.10 a 41.16: la cara
    // desaparecía tras el pelo de golpe): ahora el giro dura 0.95 s (28
    // cuadros, como mucho 5° por cuadro) y la cabeza va un poco por delante
    // del cuerpo (mira a la moto antes de girar el cuerpo), así la cara se
    // pierde de a poco.
    const T_V0 = T_SAL - 0.05, T_V1 = T_SAL + 0.9;
    const kV = seg(t, T_V0, T_V1, E.inOutSine);
    const kVc = seg(t, T_V0 - 0.1, T_V1 - 0.25, E.inOutSine);
    const kAb = Math.sin(clamp((t - T_V0) / 0.8) * PI);
    p = mezcla(p, pVuelta, kAb * 0.7);
    const kSal = seg(t, T_V0 + 0.5, T_V0 + 0.85);
    p = mezcla(p, pSaluda, kSal);
    if (kSal > 0) p.elR = pSaluda.elR + 0.35 * Math.sin((t - T_V0 - 0.5) * 2 * PI * 2.3) * kSal;
    const happy = seg(t, 40.1, 40.3);
    cl.pose({
      ...p, turn: -1.5 * kV, tilt: -0.1 * kSor - 0.05 * kAb, lean: 0.04 * kAb,
      nod: lerp(pCl.nod, -0.05, Math.max(kSor, happy)) + 0.04 * Math.sin(t * 2.2), look: -0.55 * kSor + 0.06 * Math.sin(t * 1.7) + -0.35 * happy * (1 - kVc) - 0.25 * kVc - 0.3 * (kVc - kV) + 0.1 * kSal,
      cock: 0.06 * kSal, brow: 0.05 * kSor + 0.02 * happy + 0.015 * seg(t, tTap, tTap + 0.2) * (1 - kSor),
      smile: lerp(lerp(1.05, 1.5, kSor), 1.35, happy), smileW: lerp(lerp(1, 0.55, kSor), 1.15, happy),
      blink: blinkAt(t, 4) * (1 - kSor),
    });
    respira(cl, t, 1.1);
    ponDedos(cl, -1, dSujeta, dSujeta, 1);
    ponDedos(cl, 1, dRelaj, dSenalaCl, clamp(kPre * 1.3) * (1 - seg(t, tTap + 0.32, tTap + 0.6)));
    // ---------------- el barrio se despierta
    tiendas.forEach((e, i) => {
      const t0 = abre[i];
      const kp = seg(t, t0, t0 + 0.32, E.out);
      e.userData.pers.forEach((pp, j) => { const k = seg(t, t0 + j * 0.05, t0 + 0.3 + j * 0.05, E.out); pp.userData.lam.scale.y = Math.max(0.001, 1 - k); });
      for (const m of e.userData.vit) m.emissiveIntensity = lerp(0.0, 1.0, kp);
      const kl = seg(t, t0 + 0.1, t0 + 0.45, E.outBack);
      e.userData.letrero.scale.setScalar(Math.max(0.001, kl)); e.userData.letrero.rotation.z = 0.25 * (1 - seg(t, t0 + 0.1, t0 + 0.6, E.outElastic));
      e.userData.gu.forEach((m, j) => (m.emissiveIntensity = 1.4 * seg(t, Math.max(t0, W.economia - 0.1) + j * 0.03, Math.max(t0, W.economia - 0.1) + 0.2 + j * 0.03) * (0.85 + 0.15 * Math.sin(t * 9 + j * 2))));
    });
    // Vecinos: medio dormidos; se espabilan cuando abre su tienda y saludan.
    vecinos.forEach(({ v, ti, ry }, j) => {
      const t0 = abre[ti], kE = seg(t, t0, t0 + 0.35, E.outBack), kS = seg(t, Math.max(t0 + 0.2, W.economia - 0.05 + j * 0.08), Math.max(t0 + 0.45, W.economia + 0.25 + j * 0.08));
      const ola = Math.sin((t - W.economia) * 2 * PI * 2.4 + j) * kS;
      const s = j % 2 ? -1 : 1, n = s < 0 ? "L" : "R";
      v.rotation.y = ry;
      const pv = {
        bend: 0.18 * (1 - kE), nod: 0.28 * (1 - kE) - 0.08 * kE + 0.03 * Math.sin(t * 1.9 + j), look: 0.08 * Math.sin(t * 0.8 + j),
        shLz: 0.12, shRz: 0.12, elL: -0.3, elR: -0.3,
        ["sh" + n + "z"]: lerp(0.12, 2.55, kS) + 0.18 * ola, ["sh" + n + "x"]: -0.15 * kS, ["el" + n]: lerp(-0.3, -0.5, kS) + 0.3 * ola,
        brow: 0.035 * kE - 0.01 * (1 - kE), blink: Math.max(0.55 * (1 - kE), blinkAt(t, 7 + j)), smile: lerp(0.7, 1.35, kE), smileW: lerp(0.8, 1.1, kE),
        // (ronda 5) Sin saltito al abrir su tienda (nada salta): se
        // enderezan y saludan.
      };
      v.pose(pv); respira(v, t, j * 1.3);
    });
    // Confeti en «economía local».
    const tc = t - (W.economia - 0.05);
    confeti.forEach((m) => {
      const [x0, a, z0, b, fase, vel] = m.userData.s;
      m.visible = tc > 0 && tc < 3.2;
      const yy = 2.4 + a * 1.4 + 1.0 * Math.sin(clamp(tc / 0.35) * PI / 2) - tc * vel * 0.9;
      m.position.set(0.2 + x0 + 0.25 * Math.sin(tc * 2.3 + fase), Math.max(0.12, yy), -2.2 + z0);
      m.rotation.set(tc * 5 + fase, tc * 3.3 + b * 5, fase);
    });
    // Palmeras que se mecen.
    palmas.forEach((pp, i) => { pp.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.012; });
    // ---------------- MEGACORP: pisotón, apagón y berrinche del ejecutivo
    const nOff = Math.floor(clamp((t - (W.corporaciones - 0.05)) / 0.55) * (ventanas.FILAS + 0.99));
    ventanas.dibujar(Math.min(ventanas.FILAS, nOff));
    const kAp = seg(t, W.corporaciones, W.corporaciones + 0.6);
    vidrioM.emissiveIntensity = lerp(0.38, 0.05, kAp);
    lobbyM.emissiveIntensity = lerp(0.7, 0.05, kAp);
    // El letrero tiembla con el pisotón (se mece 2 veces, 0.6 s, sin saltar).
    const kT = clamp((t - T_PISA) / 0.6);
    letrero.rotation.x = t > T_PISA ? 0.035 * Math.sin(kT * PI * 3) * (1 - kT) ** 2 : 0;
    // Las letras se encienden cuando el letrero entra en cuadro en el vuelo
    // hacia la torre (43.6 a 43.82, 7 cuadros): en el plano del barrio queda
    // detrás de los titulares y ahí es solo un panel oscuro, sin letras que
    // asomen entre ellos.
    const kLe = seg(t, 43.6, 43.82);
    megaM.opacity = kLe; cartelMega.visible = kLe > 0.001;
    megaM.emissiveIntensity = (0.55 - 0.2 * kAp) * kLe;
    // Aparece en el puf (43.9), ya con la rodilla arriba, y pisa en 44.16.
    const kEj = seg(t, T_EJ, T_EJ + 0.22, E.outBack);
    ej.visible = kEj > 0.001;
    ej.scale.set(EJS * Math.max(0.001, kEj), EJS * Math.max(0.001, kEj) * (1 + 0.08 * Math.sin(clamp((t - T_EJ) / 0.3) * PI)), EJS * Math.max(0.001, kEj));
    const kHp = clamp((t - (T_EJ - 0.03)) / 0.12), kHf = clamp((t - T_EJ - 0.06) / 0.22);
    humoEj.visible = t > T_EJ - 0.03 && kHf < 1;
    bolasEj.forEach((b) => {
      const [dx, dy, dz, rs] = b.userData.s, e = E.out(kHp);
      b.position.set(dx * 1.1 * e * (1 + 0.9 * kHf), (dy - 0.4) * 1.3 * e + kHf * 0.6, dz * 0.4 * e);
      b.scale.setScalar(Math.max(0.001, rs * 0.6 * (0.3 + 0.9 * e) * (1 - 0.6 * kHf)));
      b.material.opacity = 1 - E.in(kHf);
    });
    polvoPisa.update(t);
    // Pierna izquierda: arriba hasta T_PISA - 0.22 y baja acelerando 0.22 s
    // (7 cuadros) hasta el golpe; al pisar, el cuerpo se agacha un poco.
    const kPie = 1 - seg(t, T_PISA - 0.22, T_PISA, E.in);
    const kAg = Math.sin(clamp((t - T_PISA) / 0.35) * PI) * (t > T_PISA ? 1 : 0);
    // Brazos tiesos y abiertos de rabia (44.3 a 44.55) hasta el «¡hmpf!».
    const kPu = seg(t, 44.3, 44.55) * (1 - seg(t, 45.0, 45.25));
    const bL = { shLx: 0.1 * kPu, shLz: 0.2 + 0.16 * kPu, elL: -0.25 + 0.15 * kPu, shRx: 0.04 + 0.06 * kPu, shRz: 0.2 + 0.1 * kPu };
    // Enojo: cejas abajo, boca hacia abajo, cachetes rojos; «¡hmpf!»: nariz
    // arriba, ojos cerrados y la cara hacia el otro lado.
    const kEn = seg(t, T_EJ + 0.05, T_PISA + 0.05);
    const kHm = seg(t, 45.0, 45.25);
    ej.pose({
      ...pEjBase, ...bL,
      hipL: -1.1 * kPie, knL: 1.5 * kPie, hipzL: 0.06 * kPie, lean: -0.04 * kPie,
      bend: 0.07 * kAg + 0.03 * kPu,
      turn: lerp(0.05, -0.22, kHm), look: lerp(0.06 * Math.sin(t * 1.3), 0.6, kHm), nod: lerp(0.04 + 0.08 * kAg, -0.2, kHm), cock: lerp(0.0, -0.08, kHm),
      brow: lerp(0.0, -0.035, kEn), blink: Math.max(kHm * 0.92, blinkAt(t, 9) * (1 - kHm)),
      smile: lerp(lerp(0.4, -0.8, kEn), -0.55, kHm), smileW: lerp(lerp(0.9, 1.05, kEn), 0.62, kHm),
    });
    apoyar(ej, YP);
    respira(ej, t, 2.0, 1.4);
    for (const e of ej.userData.eyes) e.brow.rotation.z = PI / 2 + (0.12 - 0.5 * kEn) * e.s;
    ej.userData.rojo(0.5 * seg(t, T_PISA, T_PISA + 0.3));
    // Vapor: sale de las orejas en el pisotón y en el «¡hmpf!».
    for (const v of vapor) {
      const a = (t - v.tb) / 0.7;
      v.sp.visible = a > 0 && a < 1 && ej.visible;
      if (!v.sp.visible) continue;
      const o = ej.userData.head.localToWorld(_v.set(v.s * 0.62, 0.02, -0.02));
      torreG.worldToLocal(o);
      const sz = lerp(0.4, 1.05, E.out(a)) * (0.8 + 0.4 * v.r);
      v.sp.position.set(o.x + v.s * 0.9 * E.out(a) * Math.cos(0.32), o.y + 0.7 * E.out(a) + 0.15 * v.r, o.z - v.s * 0.9 * E.out(a) * Math.sin(0.32));
      v.sp.scale.set(sz, sz, 1);
      v.sp.material.opacity = 0.85 * E.inOut(clamp(a / 0.29)) * (1 - E.inOut(clamp((a - 0.57) / 0.43)));
    }
    // ---------------- cámara
    // 38.98 de cerca (clienta y teléfono); 39.6 se abre para la moto y la deja
    // entera con la clienta mientras espera; desde 40.9 sigue la moto y sube
    // hasta ver el barrio; 43.35 vuela hacia la torre.
    const camK = [
      // (ronda 2) un poco más lejos y más abajo en el cuadro: arriba, de y 240
      // a 530, van tres stickers HTML; ninguna cabeza sube de y 560.
      [38.98, [XC + 1.79, 2.44, 6.62], [XC - 0.1, 1.58, -2.05]],
      [39.5, [XC + 1.67, 2.38, 6.03], [XC - 0.1, 1.58, -2.05]],
      // (ronda 4) Más lejos y centrado entre la moto y ella: los dos enteros
      // (x 80 a 1000) hasta que la moto arranca; ella sigue en cuadro hasta
      // que la moto se aleja.
      [39.78, CAM_W0, TGT_W0],
      [40.95, CAM_W1, TGT_W1],
      [42.45, [6.6, 6.6, 15.0], [-0.9, 1.9, -3.2]],
      [T_CT0, CAM_N, TGT_N],
    ];
    let cp = camK[0][1], ct = camK[0][2];
    for (let i = 1; i < camK.length; i++) if (t >= camK[i - 1][0]) {
      const k = E.inOut(clamp((t - camK[i - 1][0]) / (camK[i][0] - camK[i - 1][0])));
      cp = camK[i - 1][1].map((v, j) => lerp(v, camK[i][1][j], k)); ct = camK[i - 1][2].map((v, j) => lerp(v, camK[i][2][j], k));
    }
    // (ronda 4) De la calle a la torre en un solo movimiento continuo (antes
    // eran cuatro claves en 0.3 s: la cámara saltaba y paraba). Una curva de
    // Bézier para la posición y otra para el punto que mira, con un solo
    // avance suave: primero gira a la izquierda (los vecinos salen por el
    // lado derecho, nunca por debajo del subtítulo) y luego sube a la torre.
    // Llega a T_CT1, antes del «puf» del ejecutivo (43.9).
    if (t > T_CT0) {
      const k = t >= T_CT1 ? 1 : E.inOut((t - T_CT0) / (T_CT1 - T_CT0));
      cp = bez(CAM_P, CAM_T0, k); ct = bez(TGT_P, TGT_T0, k);
      if (t > T_CT1) { const k2 = E.inOut(clamp((t - T_CT1) / (45.6 - T_CT1))); cp = CAM_T0.map((v, j) => lerp(v, CAM_T1[j], k2)); }
    }
    // (ronda 5) Temblor más corto y suave: al parar la moto y con el pisotón.
    const sa = shake(t, T_LL1, 0.035, 0.3), sb = shake(t, T_PISA, 0.035, 0.3);
    camera.position.set(cp[0] + sa[0] + sb[0], cp[1] + sa[1] + sb[1], cp[2]);
    camera.lookAt(ct[0], ct[1], ct[2]);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.local = { THREE, scene, camera, cl, cel, mt, cd, cj, tiendas, vecinos, ej, torreG, cajaMoto, tapa, letrero };
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.26 };
}

// =====================================================================
// Escena 13 · siguenos (45.55 a 55.36)
// =====================================================================
// Botón «Seguir» / «✓ Siguiendo» (cara hacia +z). (ronda 2) Sin el
// «@deliveryrushfl» de abajo: en pantalla medía 12 px. El usuario ya está en
// el sticker HTML «SÍGUENOS: @deliveryrushfl» (48.3).
// (ronda 4) Como un botón de seguir de verdad: un círculo con «+» a la
// izquierda (ahí aprieta el dedo, sin tapar la «S») y el texto a la derecha;
// al seguir, el círculo pasa a «✓». userData.icono = centro del círculo
// (local a «cara», sobre la superficie).
function botonSeguir() {
  const g = new THREE.Group();
  const BW = 1.5, BH = 0.5, BD = 0.12;
  const base = mesh(G.box(BW + 0.06, BH + 0.06, BD, 0.2), mat("#2a2b31", { r: 0.6 })); base.position.z = -0.03; g.add(base);
  const cara = new THREE.Group(); g.add(cara);
  const CW = 900, CH = Math.round((900 * (BH - 0.02)) / (BW - 0.02)), IX = 150;
  const tx = (listo) => canvasTex(CW, CH, (c, Wd, H) => {
    c.fillStyle = listo ? "#ffffff" : DRC.naranja; roundRect(c, 0, 0, Wd, H, H / 2); c.fill();
    // Círculo del icono.
    c.fillStyle = listo ? DRC.naranja : "#ffffff"; c.beginPath(); c.arc(IX, H / 2, H * 0.34, 0, PI * 2); c.fill();
    c.strokeStyle = listo ? "#ffffff" : DRC.naranja; c.lineWidth = 22; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
    if (listo) { c.moveTo(IX - 38, H / 2 + 2); c.lineTo(IX - 10, H / 2 + 30); c.lineTo(IX + 40, H / 2 - 30); }
    else { c.moveTo(IX - 36, H / 2); c.lineTo(IX + 36, H / 2); c.moveTo(IX, H / 2 - 36); c.lineTo(IX, H / 2 + 36); }
    c.stroke();
    // Texto a la derecha del círculo.
    const txt = listo ? "Siguiendo" : "Seguir", x0 = IX + H * 0.34 + 34, x1 = Wd - 46;
    let fs = 130; c.font = `700 ${fs}px Poppins`;
    while (c.measureText(txt).width > x1 - x0 && fs > 60) { fs -= 4; c.font = `700 ${fs}px Poppins`; }
    c.fillStyle = listo ? "#17181c" : "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, (x0 + x1) / 2, H / 2 + 8);
  });
  const mA = new THREE.MeshStandardMaterial({ map: tx(false), roughness: 0.6 });
  const mB = new THREE.MeshStandardMaterial({ map: tx(true), roughness: 0.6 });
  // RoundedBoxGeometry no tiene grupos por cara: la imagen va en un plano.
  const frente = new THREE.Mesh(G.box(BW, BH, BD, 0.2), mat(DRC.naranja2, { r: 0.6 }));
  frente.castShadow = true; frente.position.z = 0.04; cara.add(frente);
  const zc = 0.04 + BD / 2 + 0.002;
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.02, BH - 0.02), mA); plano.position.z = zc; cara.add(plano);
  const icono = V3((IX / CW - 0.5) * (BW - 0.02), 0, zc);
  g.userData = { cara, plano, mA, mB, frente, BW, BH, BD, icono, matA: mat(DRC.naranja2, { r: 0.6 }), matB: mat("#cfd0d6", { r: 0.6 }) };
  return g;
}
export async function siguenos(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#4aa3ee", bottom: "#c4e4ff", fog: "#d4ebff", fogNear: 60, fogFar: 200,
    keyColor: "#ffe2b8", key: 2.7, keyPos: [-6, 10, 8], rimColor: "#ffd9b8", rim: 1.0, rimPos: [6, 5, -7],
    hemiTop: "#dce9ff", hemiBottom: "#a08060", hemi: 0.85, shadowSize: 8, fov: 30,
  });
  sol.target.position.set(0, 0, 0);
  const r = prng(1313);
  // ---- azotea
  scene.add(at(mesh(G.box(20, 0.4, 17, 0.05), mat("#d8c9b2", { r: 0.92 })), 0, -0.2, 2.5));
  for (let x = -9; x < 10; x += 1.5) scene.add(at(mesh(new THREE.BoxGeometry(0.03, 0.004, 17), mat("#c5b59c", { r: 0.92 }), false), x, 0.002, 2.5));
  for (let z = -4.5; z < 11; z += 1.5) scene.add(at(mesh(new THREE.BoxGeometry(20, 0.004, 0.03), mat("#c5b59c", { r: 0.92 }), false), 0, 0.002, z));
  // Pretil al fondo (blanco con remate naranja pastel) y a los lados.
  scene.add(at(mesh(G.box(16, 0.75, 0.3, 0.05), mat("#f3ece0", { r: 0.85 })), 0, 0.375, -5.6));
  scene.add(at(mesh(G.box(16.1, 0.1, 0.4, 0.04), mat("#f2b38a", { r: 0.75 })), 0, 0.8, -5.6));
  // Tanque de agua sobre patas, aire acondicionado y antena.
  { const tq = new THREE.Group(); tq.position.set(-3.6, 0, -4.1); scene.add(tq);
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) tq.add(at(mesh(G.cyl(0.06, 0.06, 1.4, 10), mat("#6b5a4a", { r: 0.7 })), x, 0.7, z));
    tq.add(at(mesh(G.cyl(0.95, 0.95, 1.6, 28), mat("#b98a5e", { r: 0.8 })), 0, 2.2, 0));
    tq.add(at(mesh(new THREE.ConeGeometry(1.05, 0.5, 28), mat("#8c6644", { r: 0.8 })), 0, 3.25, 0));
    for (const y of [1.7, 2.2, 2.7]) tq.add(at(mesh(new THREE.TorusGeometry(0.96, 0.025, 6, 32).rotateX(PI / 2), mat("#6b5a4a", { r: 0.7 })), 0, y, 0)); }
  for (const [x, z] of [[3.4, -4.3], [4.8, -4.3]]) {
    const ac = new THREE.Group(); ac.position.set(x, 0, z); scene.add(ac);
    ac.add(at(mesh(G.box(1.1, 0.8, 0.9, 0.06), mat("#e8e6e1", { r: 0.7 })), 0, 0.4, 0));
    ac.add(at(mesh(G.cyl(0.3, 0.3, 0.02, 24), mat("#8a8d94", { r: 0.6 })), 0, 0.81, 0));
  }
  scene.add(at(mesh(G.cyl(0.03, 0.03, 3.2, 8), mat("#8a8d94", { r: 0.5 })), 5.6, 1.6, -5.0));
  scene.add(at(mesh(G.sph(0.08, 12), mat(DRC.naranja, { r: 0.5 })), 5.6, 3.25, -5.0));
  // ---- la ciudad al fondo: torres pastel, palmeras y el mar
  const pastel = ["#f6e6c6", "#f4c3cc", "#b9def3", "#bfe9d7", "#f6d3ad", "#e9d3f3"];
  const winTex = canvasTex(128, 128, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#8fb9d6"; c.fillRect(22, 26, 84, 56); c.fillStyle = "#e9e4da"; c.fillRect(10, 92, 108, 10); c.fillStyle = "#b5d3e6"; c.fillRect(22, 26, 30, 56); });
  for (let i = 0; i < 16; i++) {
    const wB = 3 + r() * 3, hB = -4 + r() * 8, z = -14 - r() * 18, dB = 3 + r() * 2;
    const tx = winTex.clone(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(Math.round(wB / 1.1), Math.round((12 + hB) / 1.4)); tx.needsUpdate = true;
    const b = at(mesh(new THREE.BoxGeometry(wB, 12 + hB, dB), new THREE.MeshStandardMaterial({ color: pastel[i % 6], map: tx, roughness: 0.85 })), -26 + i * 3.6 + r(), (12 + hB) / 2 - 10, z); scene.add(b);
    b.add(at(mesh(G.box(wB + 0.15, 0.25, 3.2, 0.06), mat("#fbf6ee", { r: 0.85 })), 0, (12 + hB) / 2, 0));
  }
  // Mar: franja turquesa lejos y la línea del horizonte.
  scene.add(at(mesh(new THREE.PlaneGeometry(400, 120).rotateX(-PI / 2), mat("#4fc0d0", { r: 0.5 }), false), 0, -11, -90));
  for (const [x, z, h, sd] of [[-7.8, -12, 4.2, 3], [8.5, -13, 4.6, 9]]) { const p = palmera({ alto: h, semilla: sd }); p.position.set(x, -4, z); scene.add(p); }
  // ---- moto y ninja
  const mt = moto(); const nj = ninjaDR(); const pMoto = montar(mt, nj);
  // (ronda 4) La moto queda en x -0.15 después de caer: las poses se
  // resuelven ahí (antes se resolvían en x 0 y la mano quedaba 15 cm corrida).
  const raiz = new THREE.Group(); raiz.rotation.y = -0.5; raiz.position.set(-0.15, 0, 0); scene.add(raiz);
  raiz.add(mt);
  const sombra = blob(1.3, 0.45); sombra.scale.set(0.6, 1, 1.3); sombra.rotation.y = -0.5; scene.add(sombra);
  raiz.updateMatrixWorld(true);
  // Dedos: agarrando (montar), abierta, puño y señalando.
  const dAg = [dedosDe(nj, -1), dedosDe(nj, 1)];
  const dAb = [manoAbierta(nj, -1), manoAbierta(nj, 1)];
  const dPu = [manoPuno(nj, -1), manoPuno(nj, 1)];
  const dSe = manoSenala(nj, 1);
  ponDedos(nj, -1, dAg[0], dAg[0]); ponDedos(nj, 1, dAg[1], dAg[1]);
  // El botón, a la derecha del ninja, un poco arriba del hombro.
  const bt = botonSeguir(); scene.add(bt);
  // (ronda 3) El cartel ya no flota: sale del piso de la azotea en un poste
  // (base redonda con su sombra) y queda quieto arriba, sin mecerse.
  const BH0 = bt.userData.BH;
  const poste = new THREE.Group(); scene.add(poste);
  const metalP = mat("#3a3c43", { r: 0.45, m: 0.5 });
  const basePoste = at(mesh(G.cyl(0.2, 0.24, 0.06, 28), metalP), 0, 0.03, 0); poste.add(basePoste);
  const palo = mesh(G.cyl(0.038, 0.038, 1, 14), metalP); poste.add(palo);
  const sombraPoste = blob(0.42, 0.4); poste.add(sombraPoste);
  // Poses del ninja (se resuelven una vez, con la moto quieta).
  const loc = (x, y, z) => nj.localToWorld(V3(x, y, z));
  const dirL = (x, y, z) => V3(x, y, z).transformDirection(nj.matrixWorld);
  const P0 = { ...pMoto };
  const erguido = { ...pMoto, bend: 0.22, nod: -0.12 };
  // Señala a la cámara (¿no necesitas…?).
  const camDir = dirL(0.35, 0.05, 1).normalize();
  const pSen = { ...erguido };
  nj.pose(pSen); nj.updateMatrixWorld(true);
  // (ronda 1: señalar con el índice se leía como «un momento»): mano abierta
  // con la palma arriba, ofreciendo hacia la cámara.
  const dSeL = dAb[0];
  ponDedos(nj, -1, dAb[0], dAb[0]);
  alcanzar(nj, -1, loc(-0.6, 1.3, 0.5), dirL(0, 1, 0), pSen, { wN: 1.2, dedosDir: dirL(-0.3, 0.1, 1).normalize(), wD: 0.6 });
  ponDedos(nj, -1, dAg[0], dAg[0]);
  // Se encoge de hombros: palmas arriba a los lados.
  const pHom = { ...erguido, nod: -0.05 };
  ponDedos(nj, -1, dAb[0], dAb[0]); ponDedos(nj, 1, dAb[1], dAb[1]);
  for (const s of [-1, 1]) alcanzar(nj, s, loc(s * 0.78, 1.3, 0.32), dirL(0, 1, 0), pHom, { wN: 1.2, dedosDir: dirL(s * 0.8, 0.15, 0.55).normalize(), wD: 0.5 });
  // Toca el botón: (ronda 4) antes el letrero estaba pegado al hombro (el
  // canto a 18 cm) y la mano no llegaba a tocarlo: hacía un pulgar arriba en
  // el aire. Ahora el punto que toca (el círculo del «+», a la izquierda del
  // texto) está a 67 cm del hombro, a la derecha y más arriba, y el
  // letrero queda arriba de la caja DR de la moto (no se tapan en pantalla).
  // El índice llega en 48.33 (clic), hunde el botón 3 cm hasta 48.43
  // («Siguiendo») y se retira; el botón sigue a la punta del dedo, nunca la
  // atraviesa.
  // Con el torso girado 0.25 hacia el botón, como en update (twist 0.15 +
  // 0.1 · kB de 48.25 a 48.55): sin ese giro el hombro quedaba 10 cm corrido.
  const erguidoT = { ...erguido, twist: 0.25 };
  nj.pose(erguidoT); nj.updateMatrixWorld(true);
  const hombroR = nj.userData.arms[1].sh.getWorldPosition(V3());
  const TOQUE = hombroR.clone().add(V3(0.52, 0.4, 0.12));
  const BRY = -0.78, ARR = V3(0, 1, 0);
  const ejeBt = V3(1, 0, 0).applyAxisAngle(ARR, BRY), nBt = V3(0, 0, 1).applyAxisAngle(ARR, BRY);
  const ic = bt.userData.icono;
  const BT = TOQUE.clone().addScaledVector(ejeBt, -ic.x).addScaledVector(nBt, -ic.z);
  bt.position.copy(BT); bt.rotation.y = BRY; bt.updateMatrixWorld(true);
  const HUNDE = 0.03;
  ponDedos(nj, 1, dSe, dSe);
  const pBrazoL = { shLx: P0.shLx, shLz: P0.shLz, elL: P0.elL, shLy: P0.shLy };
  // El muñeco no tiene muñeca: el dedo apunta como el antebrazo, a la derecha
  // y un poco hacia atrás (24° de la normal del botón), y entra por delante.
  const dirT = V3(0.92, 0, -0.38).normalize();
  const pToca = tocarCon(nj, 1, TOQUE, dirT, V3(0, -1, 0), { ...erguidoT, shRx: -1.2, shRz: 0.9, elR: -0.5, ...pBrazoL });
  const pHunde = tocarCon(nj, 1, TOQUE.clone().addScaledVector(nBt, -HUNDE), dirT, V3(0, -1, 0), { ...pToca });
  const pPreT = tocarCon(nj, 1, TOQUE.clone().addScaledVector(dirT, -0.15), dirT, V3(0, -1, 0), { ...pToca });
  // Profundidad de la punta del índice respecto de la cara del botón en reposo
  // (positiva = hundida).
  const _pi = V3();
  const hundido = () => { puntaIndice(nj, 1, _pi); bt.updateMatrixWorld(true); return ic.z - bt.worldToLocal(_pi).z; };
  // Saludo ninja: puño derecho contra la palma izquierda, delante del pecho.
  const pSal = { ...erguido, bend: 0.12, nod: -0.05 };
  const SAL = { y: 1.18, z: 0.66, bend: 0.32, nod: 0.08 };
  ponDedos(nj, 1, dPu[1], dPu[1]); ponDedos(nj, -1, dAb[0], dAb[0]);
  // (ronda 3) Más abajo y más adelante (antes, al inclinarse, las manos se
  // metían en la máscara): puño y palma a la altura del pecho.
  alcanzar(nj, 1, loc(0.1, SAL.y, SAL.z), dirL(-1, 0, 0), pSal, { wN: 0.8, dedosDir: dirL(0, -0.2, 1).normalize(), wD: 0.4 });
  alcanzar(nj, -1, loc(-0.075, SAL.y + 0.03, SAL.z + 0.02), dirL(1, 0, 0), pSal, { wN: 1.2, dedosDir: dirL(0, 1, 0.15).normalize(), wD: 0.8 });
  ponDedos(nj, -1, dAg[0], dAg[0]); ponDedos(nj, 1, dAg[1], dAg[1]);
  // Humo y logo.
  const humo = new THREE.Group(); scene.add(humo);
  const bolas = [];
  { const rh = prng(91);
    for (let i = 0; i < 26; i++) {
      const b = mesh(G.sph(1, 18), new THREE.MeshStandardMaterial({ color: i % 3 ? "#f2f0ee" : "#d9d7d6", roughness: 0.95, transparent: true, opacity: 1 }), false);
      b.userData.s = [rh() * 2 - 1, rh(), rh() * 2 - 1, 0.45 + rh() * 0.45, rh()]; humo.add(b); bolas.push(b);
    } }
  humo.position.set(-0.05, 0.95, 0.1);
  const logoTex = await new THREE.TextureLoader().loadAsync("assets/img/logo-drf-alfa.png"); logoTex.colorSpace = THREE.SRGBColorSpace;
  const placaTex = canvasTex(1024, 560, (c, Wd, H) => {
    c.fillStyle = "#141417"; roundRect(c, 10, 10, Wd - 20, H - 20, 90); c.fill();
    c.strokeStyle = DRC.naranja; c.lineWidth = 18; roundRect(c, 20, 20, Wd - 40, H - 40, 80); c.stroke();
    const iw = 880, ih = iw * 360 / 760; c.drawImage(logoTex.image, (Wd - iw) / 2, (H - ih) / 2, iw, ih);
  });
  const LW = 2.0, LH = LW * 560 / 1024;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshBasicMaterial({ map: placaTex, transparent: true, toneMapped: false }));
  // (ronda 3) La tarjeta del logo ya no flota: es un letrero con dos patas
  // apoyadas en el piso y su sombra; crece desde el piso. (Se quitó la hoja
  // verde que caía: se leía como un rectángulo verde sin explicación.)
  const cartel = new THREE.Group(); cartel.position.set(-0.32, 0, 0.4); cartel.rotation.y = 0.12; scene.add(cartel);
  logo.renderOrder = 5; logo.position.y = 1.22; cartel.add(logo);
  for (const sx of [-1, 1]) {
    cartel.add(at(mesh(G.cyl(0.035, 0.035, 0.7, 12), metalP), sx * 0.66, 0.35, -0.03));
    cartel.add(at(mesh(G.box(0.2, 0.04, 0.26, 0.015), metalP), sx * 0.66, 0.02, -0.03));
  }
  const sombraCartel = blob(0.9, 0.35); sombraCartel.scale.set(1.25, 1, 0.45); cartel.add(sombraCartel);
  // (ronda 5) Polvo suave desde las dos ruedas al caer (antes bolitas
  // sólidas que flotaban): nace en el piso donde tocan las ruedas.
  raiz.updateMatrixWorld(true);
  const polvo = new THREE.Group(); scene.add(polvo);
  mt.userData.ruedas.forEach((rd, i) => {
    const pw = rd.getWorldPosition(V3()); pw.y = 0.01;
    polvo.add(polvoSuave(9, "#cdbca3", 61 + i, { t0: 45.74 - 0.02, t1: 45.74 + 0.08, pos: () => pw, spread: 0.5, alto: 0.12, tam: [0.08, 0.22], op: 0.3 }));
  });
  const chispas = [];
  { const rc = prng(55);
    for (let i = 0; i < 16; i++) { const c = mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffd166" : DRC.naranja }), false); c.userData.s = [(rc() * 2 - 1) * PI * 0.55, 0.45 + rc() * 0.45, rc()]; scene.add(c); chispas.push(c); } }

  const T_ATERRIZA = 45.74, T_POOF = 50.78;
  const _a = V3();
  function update(t) {
    // ---- caída desde la azotea de al lado y rebote
    const kc = clamp((t - 45.45) / (T_ATERRIZA - 45.45));
    const yCae = t < T_ATERRIZA ? 1.6 * (1 - kc * kc) : 0;
    const reb = Math.sin(clamp((t - T_ATERRIZA) / 0.3) * PI) * (t > T_ATERRIZA ? 1 : 0) * (1 - clamp((t - T_ATERRIZA) / 0.3));
    raiz.position.set(-0.15 + 0.5 * (1 - kc) * (t < T_ATERRIZA ? 1 : 0), yCae, 0);
    mt.scale.set(1 + 0.06 * reb, 1 - 0.1 * reb, 1 + 0.06 * reb);
    raiz.rotation.x = t < T_ATERRIZA ? -0.12 * (1 - kc) : 0;
    sombra.position.set(raiz.position.x, 0.006, 0); sombra.material.opacity = 0.45 * (1 - yCae / 2.2);
    polvo.children.forEach((p) => p.update(t));
    // ---- poses en el tiempo
    const ks = [
      [45.55, { ...P0, bend: P0.bend + 0.05 }], [T_ATERRIZA + 0.1, { ...P0, bend: P0.bend + 0.2, nod: P0.nod + 0.12 }], [46.05, erguido],
      [46.25, pSen], [46.85, pSen], [47.1, erguido], [47.35, pHom], [47.85, pHom], [48.13, pPreT], [48.33, pToca], [48.53, pHunde], [48.58, pHunde], [48.8, pPreT], [49.05, erguido],
      [49.75, erguido], [50.15, pSal], [50.4, pSal], [50.62, { ...pSal, bend: SAL.bend, nod: SAL.nod }], [51.0, { ...pSal, bend: SAL.bend, nod: SAL.nod }],
    ];
    const p = poseTL(t, ks);
    // Mirada: a la cámara (gira la cabeza); en el hombro, cabeza de lado.
    const kH = seg(t, 47.2, 47.45) * (1 - seg(t, 47.85, 48.05));
    // (ronda 5) Cada tramo dura 6 cuadros o más: del hombro va directo a
    // 15 cm del botón (47.85 a 48.13), toca en 48.33 (clic), lo hunde hasta
    // 48.53 (cambia a «Siguiendo» en 48.43, a mitad del recorrido) y se
    // retira de 48.58 a 49.05.
    const kB = seg(t, 47.9, 48.12) * (1 - seg(t, 48.7, 48.95));
    const feliz = Math.max(seg(t, 47.25, 47.45) * (1 - seg(t, 47.9, 48.05)), seg(t, 48.4, 48.6) * (1 - seg(t, 49.8, 50.0)), seg(t, 50.4, 50.6));
    nj.pose({
      ...p, look: key(t, [[45.55, 0.1], [45.95, 0.55], [47.95, 0.55], [48.15, 0.75], [48.75, 0.75], [49.0, 0.55]]) + 0.05 * Math.sin(t * 1.3),
      twist: 0.15 * seg(t, 45.9, 46.2) + 0.1 * kB,
      cock: 0.22 * kH + key(t, [[45.9, 0], [46.25, -0.12], [46.85, -0.12], [47.05, 0]]) + 0.03 * Math.sin(t * 1.7),
      brow: 0.05 * kH + key(t, [[45.9, 0], [46.25, 0.05], [46.85, 0.04], [47.05, 0]]) - 0.015 * seg(t, 50.0, 50.3),
      blink: Math.max(blinkAt(t, 3), 0.35 * kH),
    });
    // Hombros arriba al encogerse: el cuello baja y los hombros suben.
    nj.userData.neck.position.y = 0.72 - 0.07 * kH;
    for (const s of [-1, 1]) nj.userData.arms[s].sh.position.y = 0.6 + 0.06 * kH;
    nj.userData.ojosFelices(feliz);
    respira(nj, t, 0.7);
    nj.userData.viento(t < T_ATERRIZA ? 1 : Math.max(0, 1 - (t - T_ATERRIZA) * 2), t);
    // Dedos.
    dedosTL(nj, 1, t, [[47.1, dAg[1]], [47.35, dAb[1]], [47.85, dAb[1]], [48.1, dSe], [48.8, dSe], [49.05, dAg[1]], [49.75, dAg[1]], [50.1, dPu[1]]]);
    dedosTL(nj, -1, t, [[46.05, dAg[0]], [46.25, dSeL], [46.85, dSeL], [47.1, dAg[0]], [47.35, dAb[0]], [47.95, dAb[0]], [48.15, dAg[0]], [49.75, dAg[0]], [50.1, dAb[0]]]);
    // ---- botón: aparece, se hunde con el dedo y cambia a «Siguiendo ✓»
    // (ronda 3) Sube del piso con su poste cuando la mano ya dejó el hombro
    // (antes subía a través de la mano).
    const kA = seg(t, 47.93, 48.23, E.out); // (ronda 5) sube en 9 cuadros, sin rebote
    const tP = 48.43; // cambia a «Siguiendo» con el botón hundido
    // (ronda 4) El «pop» empieza cuando el dedo ya se fue (ronda 5: 48.82).
    const pop = Math.sin(clamp((t - 48.82) / 0.3) * PI) * (t > 48.82 ? 1 : 0);
    bt.visible = poste.visible = kA > 0.01;
    // (ronda 5) Crece mientras sube (0.2 s): ya no aparece entero de golpe.
    const kCre = Math.max(0.001, seg(t, 47.93, 48.13, E.out));
    bt.scale.setScalar((1 + 0.06 * pop) * kCre);
    basePoste.scale.setScalar(kCre); sombraPoste.scale.setScalar(kCre); palo.scale.x = palo.scale.z = kCre;
    const yBt = lerp(BH0 / 2 + 0.09, BT.y, kA);
    bt.position.set(BT.x, yBt, BT.z);
    poste.position.set(BT.x, 0, BT.z); poste.rotation.y = BRY;
    const altoP = Math.max(0.01, yBt - BH0 / 2 + 0.03);
    palo.scale.y = altoP; palo.position.y = altoP / 2;
    bt.rotation.set(0, BRY, 0.06 * pop);
    bt.userData.cara.position.z = 0;
    // La cara del botón va donde la empuja la punta del dedo (hasta 3 cm).
    if (t > 48.25 && t < 48.95) { nj.updateMatrixWorld(true); bt.userData.cara.position.z = -clamp(hundido(), 0, HUNDE); }
    const listo = t >= tP;
    bt.userData.plano.material = listo ? bt.userData.mB : bt.userData.mA;
    bt.userData.frente.material = listo ? bt.userData.matB : bt.userData.matA;
    chispas.forEach((c) => {
      const [a, v, f] = c.userData.s; const k = clamp((t - tP - 0.02) / 0.55);
      c.visible = k > 0 && k < 1;
      c.position.set(BT.x + Math.cos(a) * v * E.out(k) * 1.1, BT.y + Math.sin(a) * v * E.out(k) * 0.7, BT.z + 0.15 + f * 0.2);
      // (ronda 5) Crecen en 0.2 s en vez de salir de golpe.
      c.scale.setScalar(Math.max(0.001, 1.4 * E.out(clamp(k / 0.36)) * (1 - k))); c.rotation.set(k * 6, k * 4, 0);
    });
    // ---- puf: humo, el ninja y la moto desaparecen, queda el logo
    const kP = clamp((t - T_POOF) / 0.16), kF = clamp((t - T_POOF - 0.14) / 0.32);
    const fuera = t > T_POOF + 0.14;
    raiz.visible = !fuera; sombra.visible = !fuera;
    if (!fuera && t > T_POOF) raiz.scale.setScalar(Math.max(0.001, 1 - 0.5 * kP)); else raiz.scale.setScalar(1);
    humo.visible = t > T_POOF - 0.02 && kF < 1;
    bolas.forEach((b) => {
      const [dx, dy, dz, rs, ph] = b.userData.s;
      const e = E.out(kP);
      b.position.set(dx * 1.05 * e * (1 + 0.8 * kF), (dy - 0.45) * 1.5 * e + kF * 0.5, dz * 0.6 * e);
      b.scale.setScalar(Math.max(0.001, rs * 0.62 * (0.3 + 0.9 * e) * (1 - 0.5 * kF)));
      b.material.opacity = 1 - E.in(kF);
    });
    const kL = seg(t, T_POOF + 0.1, T_POOF + 0.4, E.outBack);
    cartel.visible = kL > 0.01;
    cartel.scale.setScalar(Math.max(0.001, kL));
    // ---- cámara: casi quieta, se acerca un poco; en el puf, sacudón.
    const kc2 = seg(t, 45.55, 51.4, E.inOutSine);
    const sa = shake(t, T_ATERRIZA, 0.05, 0.3), sb = shake(t, T_POOF, 0.04, 0.3);
    camera.position.set(lerp(2.5, 2.2, kc2) + sa[0] + sb[0], lerp(3.1, 2.95, kc2) + sa[1] + sb[1], lerp(14.2, 13.2, kc2));
    camera.lookAt(0.42, 1.42, 0.2);
  }
  if (globalThis.__dbgD) globalThis.__dbgD.siguenos = { THREE, scene, camera, nj, mt, bt, raiz, poste, cartel, TOQUE, hombroR, pToca, pHunde, pPreT };
  return { scene, camera, update, bloom: 0.35, envI: 0.6, vig: 0.26 };
}
