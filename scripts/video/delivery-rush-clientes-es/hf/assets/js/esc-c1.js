// Escenas 1 a 3 de «Delivery Rush: clientes» (guion v5 de Junior, 18 dic 2026).
// 1 · flores (0 a 1.95 s): «¿Flores para esa persona especial?». Cuadro 0: de
//     cerca, una caja abierta y un ramo que cae dentro con pétalos que llueven.
//     Cae en «para» (0.42), rebota, y la cámara se aleja rápido: la caja va en
//     la parte de atrás de una moto Delivery Rush que acelera por una calle de
//     Miami con palmeras. El conductor lleva casco abierto (visor arriba, se
//     le ve la cara) y sonríe; en «especial» (1.3) salen corazones del ramo.
// 2 · perdido (1.95 a 4.6 s): «¿O recuperar ese paquete perdido?». Un radar
//     verde barre y hace ping en «recuperar» (2.42); zoom al punto (2.7 a 3.0)
//     y se ve de noche un lote vacío (cerca de malla, hierbas) con una caja sola
//     bajo un único poste de luz. Llega el auto Delivery Rush y frena en
//     «perdido» (3.36) con la maleta al lado de la caja; cámara a tres cuartos
//     de costado. Se abre la maleta (luz cálida adentro); un repartidor de
//     Delivery Rush de cuerpo entero (chaqueta negra y naranja) llega
//     corriendo, se agacha, levanta la caja con las dos manos (3.56), la
//     empuja arriba y la suelta (3.72); cae en el hueco (3.92), baja adentro y
//     la maleta se cierra encima en 4.04. Él se vuelve y saluda; el auto se queda.
// 3 · ninja (4.6 a 8.72 s): «En Delivery Rush no solo entregamos: cumplimos
//     la misión.». Un mensajero aburrido de otra empresa (uniforme gris,
//     gorra «ENVÍOS», ojos medio cerrados) camina lento arrastrando los pies
//     con una caja y bosteza grande con «zzz» (4.72 a 5.22, boca abierta en
//     4.94). En «Rush» aparece el ninja de Delivery Rush en un «¡puf!» de
//     humo (5.12) y se acerca en puntitas (se queda atrás). El aburrido
//     frena y, con los ojos cerrados y sin mirar, sube la caja con desgano y
//     se prepara para tirarla atrás por encima del hombro (5.5 a 5.9).
//     Patada con la pierna de adelante (del lado de la cámara, en silueta
//     sobre el piso) en «entregamos» (5.92): lo interrumpe y la caja le salta
//     de las manos por el golpe; congelado y «¡PAF!» hasta 6.09; la pierna
//     sigue estirada hasta 6.18. El aburrido sale disparado a la derecha. La
//     caja vuela en arco a las manos del ninja (6.32); él se da la vuelta con
//     ella hacia la moto (6.33 a 6.57), la empuja con las dos manos y la suelta
//     (6.5: vuela con gravedad por encima del manubrio y cae en la parrilla en
//     6.74) y da un mortal con medio giro hasta el asiento (6.55 a 6.84);
//     se va haciendo wheelie en «cumplimos la misión» (6.94 a 7.9) con polvo
//     y estelas, cada mano en su puño. Remate: el aburrido vuelve cayendo por
//     la derecha (7.9), de cabeza en un seto alto (8.24), y patalea con las
//     suelas hacia arriba hasta el corte (solo asoman piernas y zapatos).
// update(t) recibe los segundos del video y es determinista (nada de azar sin
// semilla ni reloj). Exporta también ninjaDR(o) (esc-c4 tiene su copia) y
// deliveryAburrido(o), que esc-c2 importa para la casa abandonada.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, stage, blinkAt, cloud, shake, walk, roundRect, toy, dotTex, pielZ } from "./kit.js";
import { DRC, moto, montar, conductor, caja, cargar, auto, palmera, edificioDeco, calle as tramoCalle, CASCO } from "./drf-kit.js";

const PI = Math.PI;
// Segundos de la voz (tiempos.json).
const V = {
  flores: 0.131, para: 0.572, esa: 0.754, persona: 0.935, especial: 1.299, especialFin: 1.881,
  o: 2.019, recuperar: 2.17, ese: 2.679, paquete: 2.897, perdido: 3.261, perdidoFin: 3.843,
  en: 4.66, delivery: 4.887, rush: 5.141, no: 5.468, solo: 5.65, entregamos: 5.905, cumplimos: 6.705, la: 7.359, mision: 7.432, misionFin: 8.087,
};

// ---------------------------------------------------------------- personajes vivos
// Respirar: el pecho crece 1.5 % de ancho y fondo y vuelve (copiado de las
// escenas viejas). Los hombros y las manos no se mueven.
function pechoDe(m) {
  const sp = m.userData.spine, torso = sp.children[0];
  const franja = sp.children.filter((o) => o.isMesh && o !== torso && o.geometry.type === "CylinderGeometry" && Math.abs((o.geometry.parameters.radiusTop ?? 0) - 0.366) < 1e-3);
  return [torso, ...franja].map((o) => ({ o, s: o.scale.clone() }));
}
function respirar(pecho, t, T = 2.8, A = 0.015, fase = 0) {
  const b = A * (0.5 - 0.5 * Math.cos((2 * PI * t) / T + fase));
  for (const { o, s } of pecho) o.scale.set(s.x * (1 + b), s.y * (1 + 0.5 * b), s.z * (1 + b));
}
// Foto y restauración de las manos (dedos y pulgar): cargar() y montar()
// cierran los dedos distinto; cada fase de la escena restaura los suyos.
function fotoManos(m) {
  const out = [];
  for (const s of [-1, 1]) m.userData.arms[s].hand.traverse((o) => { if (o !== m.userData.arms[s].hand) out.push([o, o.position.clone(), o.quaternion.clone()]); });
  return out;
}
function ponerManos(f) { for (const [o, p, q] of f) { o.position.copy(p); o.quaternion.copy(q); } }
// Pasa de una foto de manos a otra (del mismo muñeco) en k 0..1: los dedos se
// cierran o se abren en varios cuadros, no de golpe.
function mezclarManos(fa, fb, k) {
  if (k <= 0) return ponerManos(fa);
  if (k >= 1) return ponerManos(fb);
  for (let i = 0; i < fa.length; i++) { const [o, pa, qa] = fa[i], [, pb, qb] = fb[i]; o.position.lerpVectors(pa, pb, k); o.quaternion.slerpQuaternions(qa, qb, k); }
}
// Mezcla dos poses de toy() (k 0 = a, 1 = b); lo que falta vale lo mismo
// que en toy().pose (hombro z 0.12, codo -0.15, boca 1, lo demás 0).
const poseDef = (n) => (/^sh[LR]z$/.test(n) ? 0.12 : /^el[LR]$/.test(n) ? -0.15 : n === "smile" || n === "smileW" ? 1 : 0);
function mezclarPose(a, b, k) {
  if (k <= 0) return a;
  const out = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) out[n] = lerp(a[n] ?? poseDef(n), b[n] ?? poseDef(n), k);
  return out;
}
// Baja o sube el muñeco para que la suela más baja toque el piso (y = 0).
const _pies = new THREE.Box3();
function apoyarPies(m) {
  m.updateMatrixWorld(true);
  let ymin = Infinity;
  for (const s of [-1, 1]) { _pies.setFromObject(m.userData.legs[s].knee.children[1], true); ymin = Math.min(ymin, _pies.min.y); }
  m.position.y += 0.003 - ymin;
  m.updateMatrixWorld(true);
}
const _X = new THREE.Vector3(1, 0, 0);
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
  const parpados = m.userData.eyes.map((e) => { const p = mesh(G.sph(1, 16), piel, false); p.scale.set(0.072, 0.06, 0.016); p.position.set(0, -0.135, 0.004); e.eye.add(p); return p; });
  m.userData.ojosFelices = (k) => { for (const p of parpados) p.position.y = -0.135 + 0.055 * clamp(k); };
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

// ---------------------------------------------------------------- el delivery aburrido (mensajero de «ENVÍOS»)
// deliveryAburrido(o): el mensajero lento de otra empresa, el mismo en la
// patada del ninja (esc-c1, «ninja») y en la casa abandonada (esc-c2). Es un
// muñeco de toy() (pies en y = 0, frente +z) con uniforme gris de mensajero:
// camisa y pantalón grises, cuello de camisa, dos bolsillos con solapa,
// botones, parche «ENVÍOS» en la manga de cada brazo, gorra gris con «ENVÍOS»
// al frente, pelo corto canoso bajo la gorra (no se ve calvo), ojeras y
// zapatos marrones con suela clara (de cabeza en el seto se leen como zapatos).
// Uso:
//   import { deliveryAburrido } from "./esc-c1.js";
//   const ab = deliveryAburrido();            // o deliveryAburrido({ texto: "ENVÍOS" })
//   scene.add(ab); const U = ab.userData;
//   // en update(t), cada cuadro (todo depende solo de t: determinista):
//   ab.pose({ ...U.cara, ...U.paso(fase, 1), nod: 0.12, look: -0.5 }); // fase en ciclos de paso
//   U.bostezo(k);                // 0..1: boca abierta del bostezo (llamar DESPUÉS de pose())
//   U.ponerZzz(t - t0, camera);  // «zzz» junto a la cabeza desde t0 (dura 0.62 s; antes y después no se ve)
// Opciones (todas opcionales; colores CSS):
//   camisa "#8f9399", pantalon "#6c7077", gorra "#80858c", piel "#d7a57d",
//   piel2 "#c08b63" (nariz), pelo "#7a6a5c", zapatos "#5a3b28",
//   texto "ENVÍOS" (lo que dicen la gorra y los parches de las mangas).
// userData (además de los de toy(): body, spine, head, neck, arms, legs, eyes, mouth, dedos):
//   gorra: grupo de la gorra (hijo de la cabeza).
//   cara: { blink 0.5, brow -0.022, smile -0.75, smileW 0.85 } (cara larga, ojos a media asta).
//   paso(fase, amp = 1): campos de pose (caderas, rodillas, y, lean) de un paso
//     lento arrastrando los pies (los pies casi no se levantan). Sin brazos:
//     los pone la escena (por ejemplo, cargando una caja con cargar()).
//   bostezo(k): abre la boca grande (hueco oscuro con lengua, pegado a la cara)
//     y esconde la boca normal; k 0 = sin bostezo.
//   zzz: grupo con tres «z» (hijo del muñeco); ponerZzz(s, camera) las pone
//     según los segundos s desde que empiezan: suben junto a la cabeza, del
//     lado de la nuca, y aparecen y se apagan en 6 cuadros cada una.
export function deliveryAburrido(o = {}) {
  const m = toy({ shirt: o.camisa ?? "#8f9399", pants: o.pantalon ?? "#6c7077", shoes: o.zapatos ?? "#5a3b28", belt: "#3b3e43", hairColor: "#5c4d40", skin: o.piel ?? "#d7a57d", skin2: o.piel2 ?? "#c08b63" });
  const U = m.userData, head = U.head, sp = U.spine, texto = o.texto ?? "ENVÍOS";
  const gris = mat(o.gorra ?? "#80858c", { r: 0.8 }), gris2 = mat("#6a6e75", { r: 0.8 });
  // ---- Gorra: domo, visera, botón y «ENVÍOS» al frente (parche oscuro con
  // letras blancas, curvado con el domo: no sobresale).
  const gorra = new THREE.Group(); head.add(gorra);
  const domo = at(mesh(new THREE.SphereGeometry(0.5, 32, 14, 0, PI * 2, 0, PI / 2), gris), 0, 0.13, -0.01); domo.scale.set(1.0, 0.86, 1.03); gorra.add(domo);
  const visera = at(mesh(G.box(0.46, 0.028, 0.3, 0.012), gris2), 0, 0.15, 0.55); visera.rotation.x = 0.12; gorra.add(visera);
  gorra.add(at(mesh(G.sph(0.03, 10), gris2), 0, 0.565, 0));
  const texGorra = canvasTex(512, 240, (c, W, H) => {
    c.fillStyle = "#3f434a"; roundRect(c, 6, 30, W - 12, H - 60, 34); c.fill();
    c.strokeStyle = "#d9dce0"; c.lineWidth = 6; roundRect(c, 18, 42, W - 36, H - 84, 26); c.stroke();
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    let size = 118; c.font = `700 ${size}px Poppins`;
    while (c.measureText(texto).width > W - 70 && size > 40) { size -= 4; c.font = `700 ${size}px Poppins`; }
    c.fillText(texto, W / 2, H / 2 + 6);
  });
  const parcheGorra = mesh(new THREE.SphereGeometry(0.503, 28, 8, PI / 2 - 0.7, 1.4, 0.74, 0.62), new THREE.MeshStandardMaterial({ map: texGorra, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
  parcheGorra.position.copy(domo.position); parcheGorra.scale.copy(domo.scale); gorra.add(parcheGorra);
  // ---- Pelo corto canoso: banda sobre las orejas (todo menos la frente) y la
  // nuca entre las orejas. (Sin patillas: de perfil se leían como un cuadrado.)
  const pelo = mat(o.pelo ?? "#7a6a5c", { r: 0.92 });
  const banda = mesh(new THREE.SphereGeometry(0.468, 44, 5, PI / 2 + 0.95, PI * 2 - 1.9, 1.08, 0.36), pelo); banda.scale.set(1, 1.02, 0.96); head.add(banda);
  const nuca = mesh(new THREE.SphereGeometry(0.468, 26, 5, PI + 0.5, PI - 1.0, 1.43, 0.42), pelo); nuca.scale.set(1, 1.02, 0.96); head.add(nuca);
  // ---- Uniforme: cuello de camisa, dos bolsillos con solapa, botones y
  // parches «ENVÍOS» en las mangas.
  const tela2 = mat("#7b7f86", { r: 0.8 }), tela3 = mat("#a5a9af", { r: 0.8 });
  for (const s of [-1, 1]) {
    const cu = at(mesh(G.box(0.15, 0.1, 0.022, 0.01), tela3), s * 0.085, 0.745, 0.218); cu.rotation.set(-0.55, s * 0.35, s * 0.55); sp.add(cu);
    const bo = at(mesh(G.box(0.14, 0.13, 0.02, 0.01), tela2), s * 0.15, 0.45, 0.27); bo.rotation.y = s * 0.5; sp.add(bo);
    const so = at(mesh(G.box(0.15, 0.04, 0.024, 0.01), tela2), s * 0.152, 0.525, 0.276); so.rotation.y = s * 0.5; sp.add(so);
  }
  for (let i = 0; i < 4; i++) sp.add(at(mesh(G.sph(0.014, 8), mat("#4c5056", { r: 0.6 }), false), 0, 0.12 + i * 0.13, 0.3 - (i === 3 ? 0.02 : 0)));
  const texManga = canvasTex(256, 128, (c, W, H) => {
    c.fillStyle = "#3f434a"; roundRect(c, 4, 4, W - 8, H - 8, 22); c.fill();
    c.fillStyle = "#ffffff"; c.font = "700 58px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, W / 2, H / 2 + 4);
  });
  for (const s of [-1, 1]) {
    // Del lado de afuera del brazo (x = s), curvado con la manga.
    const pm = mesh(new THREE.CylinderGeometry(0.113, 0.113, 0.085, 16, 1, true, (s > 0 ? PI / 2 : -PI / 2) - 0.75, 1.5), new THREE.MeshStandardMaterial({ map: texManga, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
    pm.position.set(0, -0.12, 0); U.arms[s].sh.add(pm);
  }
  // Zapatos marrones con suela clara.
  for (const s of [-1, 1]) U.legs[s].knee.children[1].add(at(mesh(G.box(0.25, 0.035, 0.37, 0.012), mat("#efe7d8", { r: 0.7 })), 0, -0.065, 0));
  // Ojeras: medias lunas un poco más oscuras bajo los ojos (cansado).
  for (const e of U.eyes) { const oj = mesh(G.sph(1, 12), mat("#b98a66", { r: 0.7 }), false); oj.scale.set(0.06, 0.022, 0.008); oj.position.set(0, -0.09, -0.002); e.eye.add(oj); }
  // ---- Bostezo: hueco oscuro con lengua que se pega a la cara (se recalcula
  // con la abertura: sigue la curva de la piel, no sale de la silueta).
  const BX = 0, BY = -0.2;
  const discoPegado = (color, n, sobre) => {
    const g = new THREE.CircleGeometry(1, n), base = g.attributes.position.array.slice();
    const mm = mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false);
    mm.userData.ajustar = (cx, cy, rx, ry) => {
      const p = g.attributes.position, z0 = pielZ(cx, cy);
      for (let i = 0; i < p.count; i++) { const x = base[i * 3] * rx, y = base[i * 3 + 1] * ry; p.setXYZ(i, x, y, pielZ(cx + x, cy + y) - z0); }
      p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
      mm.position.set(cx, cy, z0 + sobre);
    };
    head.add(mm); return mm;
  };
  const hueco = discoPegado("#3a1013", 36, 0.006), lengua = discoPegado("#d9676a", 24, 0.009);
  hueco.visible = lengua.visible = false;
  U.bostezo = (k) => {
    k = clamp(k);
    hueco.visible = lengua.visible = k > 0.02;
    U.mouth.visible = k < 0.6;
    if (k > 0) U.mouth.scale.set(U.mouth.scale.x * (1 - 0.6 * k), U.mouth.scale.y * (1 - k), 1);
    if (!hueco.visible) return;
    const rx = 0.055 + 0.035 * k, ry = 0.13 * k;
    hueco.userData.ajustar(BX, BY - 0.02 * k, rx, ry);
    lengua.userData.ajustar(BX, BY - 0.02 * k - 0.55 * ry, 0.6 * rx, 0.28 * ry);
  };
  // ---- «zzz»: tres letras planas que miran a la cámara.
  const texZ = canvasTex(128, 128, (c, W, H) => {
    c.font = "700 112px Poppins"; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 16; c.lineJoin = "round"; c.strokeStyle = "#ffffff"; c.strokeText("z", W / 2, H / 2 - 4);
    c.fillStyle = "#3d5a99"; c.fillText("z", W / 2, H / 2 - 4);
  });
  const zzz = new THREE.Group(); m.add(zzz);
  const zs = [0, 1, 2].map(() => { const z = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texZ, transparent: true, depthWrite: false, toneMapped: false }), false); z.renderOrder = 20; z.frustumCulled = false; z.visible = false; zzz.add(z); return z; });
  const _h = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion();
  U.ponerZzz = (s, camera) => {
    head.updateWorldMatrix(true, false); head.getWorldPosition(_h);
    _r.set(1, 0, 0).applyQuaternion(camera.quaternion);
    m.getWorldQuaternion(_q).invert();
    zs.forEach((z, i) => {
      const a = s - i * 0.1, L = 0.42;
      z.visible = a > 0 && a < L;
      if (!z.visible) return;
      const k = a / L;
      z.material.opacity = clamp(a / 0.2) * clamp((L - a) / 0.2);
      const w = _h.clone().addScaledVector(_r, -0.5 - 0.17 * i - 0.12 * k).add(new THREE.Vector3(0, 0.05 + 0.12 * i + 0.3 * k, 0));
      z.position.copy(m.worldToLocal(w));
      z.quaternion.copy(_q).multiply(camera.quaternion);
      z.scale.setScalar((0.17 + 0.06 * i) * (0.8 + 0.2 * k));
    });
  };
  // ---- Paso lento arrastrando los pies: poca cadera, rodillas casi rectas.
  U.paso = (ph, amp = 1) => {
    const a = Math.sin(ph * PI * 2) * 0.3 * amp;
    return { hipL: a, hipR: -a, knL: (0.06 + 0.12 * Math.max(0, -Math.sin(ph * PI * 2 - 0.6))) * amp, knR: (0.06 + 0.12 * Math.max(0, Math.sin(ph * PI * 2 + 0.6))) * amp,
      y: Math.abs(Math.cos(ph * PI * 2)) * 0.012 * amp, lean: Math.sin(ph * PI * 2) * 0.035 * amp };
  };
  U.cara = { blink: 0.5, brow: -0.022, smile: -0.75, smileW: 0.85 };
  U.gorra = gorra; U.zzz = zzz;
  return m;
}

// ---------------------------------------------------------------- utilería
// Caja de cartón abierta con las solapas hacia arriba y afuera (base y = 0).
function cajaAbierta(o = {}) {
  const w = o.ancho ?? 0.5, h = o.alto ?? 0.34, d = o.fondo ?? 0.42, e = 0.022;
  const g = new THREE.Group();
  const fuera = mat("#c99560", { r: 0.85 }), dentro = mat("#94653a", { r: 0.9 }), cinta = mat("#e2bd84", { r: 0.5 });
  g.add(at(mesh(G.box(w, e, d, 0.008), dentro), 0, e / 2, 0));
  for (const s of [-1, 1]) {
    g.add(at(mesh(G.box(w, h, e, 0.008), fuera), 0, h / 2, s * (d / 2 - e / 2)));
    g.add(at(mesh(G.box(e, h, d - 2 * e, 0.008), fuera), s * (w / 2 - e / 2), h / 2, 0));
    g.add(at(mesh(new THREE.BoxGeometry(w - 2 * e, h - e, 0.004), dentro), 0, h / 2 + e / 2, s * (d / 2 - e - 0.002)));
    g.add(at(mesh(new THREE.BoxGeometry(0.004, h - e, d - 2 * e - 0.01), dentro), s * (w / 2 - e - 0.002), h / 2 + e / 2, 0));
  }
  const solapas = [];
  for (const s of [-1, 1]) {
    const pz = at(new THREE.Group(), 0, h, s * (d / 2 - 0.004)); g.add(pz);
    pz.add(at(mesh(G.box(w - 0.012, 0.014, d / 2 - 0.012, 0.006), fuera), 0, 0, s * (d / 4)));
    pz.add(at(mesh(new THREE.BoxGeometry(0.09, 0.004, d / 2 - 0.05), cinta), 0, 0.009, s * (d / 4 + 0.01)));
    pz.rotation.x = -s * 0.62; solapas.push(pz);
    const px = at(new THREE.Group(), s * (w / 2 - 0.004), h, 0); g.add(px);
    px.add(at(mesh(G.box(w * 0.42, 0.014, d - 0.014, 0.006), fuera), s * (w * 0.21), 0, 0));
    px.rotation.z = s * 0.7; solapas.push(px);
  }
  // Etiqueta blanca con franja naranja y «DR» en los dos lados largos (±x).
  const et = canvasTex(256, 192, (c, W, H) => {
    c.fillStyle = "#fbfaf6"; roundRect(c, 0, 0, W, H, 18); c.fill();
    c.fillStyle = DRC.naranja; c.fillRect(0, 0, W, 60);
    c.fillStyle = "#fff"; c.font = "700 46px Poppins"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("DR", 16, 32);
    c.fillStyle = "#2a2a2e"; c.fillRect(16, 78, 150, 13); c.fillRect(16, 100, 110, 13);
    let x = 16; const r = prng(9);
    while (x < 230) { const bw = 3 + Math.floor(r() * 7); c.fillRect(x, 128, bw, 50); x += bw + 3 + Math.floor(r() * 5); }
  });
  for (const s of [-1, 1]) { const c = calcoA(et, 0.2, 0.15); c.position.set(s * (w / 2 + 0.003), h * 0.48, 0); c.rotation.y = s * PI / 2; g.add(c); }
  g.userData = { medidas: { w, h, d }, solapas };
  return g;
}
// Ramo de flores: base de los tallos en y = 0, flores arriba (unos 0.8 de alto).
function ramo(sem = 7) {
  const r = prng(sem), g = new THREE.Group();
  const verde = mat("#3f8a3a", { r: 0.8 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2, rr = 0.012 + r() * 0.02;
    const st = at(mesh(G.cyl(0.011, 0.011, 0.62, 6), verde), Math.cos(a) * rr, 0.31, Math.sin(a) * rr); st.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); g.add(st);
  }
  // Papel en cono (rosado por fuera, crema por dentro) y moño naranja.
  const papel = mesh(new THREE.CylinderGeometry(0.22, 0.045, 0.46, 30, 1, true), mat("#ff9fbe", { r: 0.75, side: THREE.FrontSide })); papel.position.y = 0.36; g.add(papel);
  const papel2 = mesh(new THREE.CylinderGeometry(0.215, 0.042, 0.455, 30, 1, true), mat("#fff1e6", { r: 0.8, side: THREE.BackSide })); papel2.position.y = 0.362; g.add(papel2);
  const lazo = mat(DRC.naranja, { r: 0.5 });
  g.add(at(mesh(new THREE.TorusGeometry(0.068, 0.02, 10, 24), lazo), 0, 0.2, 0)).children.at(-1).rotation.x = PI / 2;
  for (const s of [-1, 1]) {
    const l = at(mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 18), lazo), s * 0.05, 0.215, 0.07); l.rotation.set(0.2, s * 0.5, 0); l.scale.set(1.25, 0.8, 1); g.add(l);
    const c = at(mesh(G.box(0.03, 0.12, 0.012, 0.005), lazo), s * 0.03, 0.14, 0.075); c.rotation.z = s * 0.35; g.add(c);
  }
  // Flores: rosas en cúpula, hojas en el borde y velo de novia (puntitos blancos).
  const cols = ["#e5304a", "#ff6f9e", "#ffd23f", "#e5304a", "#fff4ec", "#ff6f9e", "#e5304a", "#ff8a5c", "#ff6f9e"];
  const pos = [[0, 0.72, 0], [0.1, 0.68, 0.07], [-0.1, 0.69, 0.06], [0.08, 0.67, -0.09], [-0.09, 0.66, -0.08], [0.15, 0.62, -0.01], [-0.15, 0.62, 0.0], [0.02, 0.65, 0.14], [0.0, 0.64, -0.15]];
  const flores = [];
  pos.forEach(([x, y, z], i) => {
    const f = at(new THREE.Group(), x, y, z); g.add(f);
    const c = new THREE.Color(cols[i]);
    f.add(at(mesh(G.sph(0.062, 18), mat(cols[i], { r: 0.65 })), 0, 0, 0)).children[0].scale.set(1, 0.82, 1);
    const osc = "#" + c.clone().multiplyScalar(0.72).getHexString();
    f.add(at(mesh(new THREE.TorusGeometry(0.032, 0.013, 8, 18), mat(osc, { r: 0.7 })), 0, 0.045, 0)).children[1].rotation.x = PI / 2;
    f.add(at(mesh(G.sph(0.02, 10), mat(osc, { r: 0.7 })), 0, 0.05, 0));
    f.rotation.set(x * 2.2, 0, -x * 2.2 + z * 0.3); flores.push(f);
  });
  const hoja = mat("#4f9a45", { r: 0.8 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2 + 0.3, l = at(mesh(G.sph(1, 12), hoja), Math.cos(a) * 0.17, 0.58, Math.sin(a) * 0.17);
    l.scale.set(0.035, 0.012, 0.085); l.rotation.set(0, -a, 0); l.rotateX(-0.6); g.add(l);
  }
  const blanco = mat("#ffffff", { r: 0.6 });
  for (let i = 0; i < 26; i++) { const a = r() * PI * 2, rr = 0.06 + r() * 0.14; g.add(at(mesh(G.sph(0.012, 6), blanco, false), Math.cos(a) * rr, 0.66 + r() * 0.1 - rr * 0.3, Math.sin(a) * rr)); }
  g.userData.flores = flores;
  return g;
}
// Corazón extruido (frente +z, centro en el origen, ancho 1).
let _corazonGeo;
function corazonGeo() {
  if (_corazonGeo) return _corazonGeo;
  const s = new THREE.Shape();
  s.moveTo(0, 0.25);
  s.bezierCurveTo(0, 0.5, -0.5, 0.5, -0.5, 0.15);
  s.bezierCurveTo(-0.5, -0.15, -0.15, -0.3, 0, -0.5);
  s.bezierCurveTo(0.15, -0.3, 0.5, -0.15, 0.5, 0.15);
  s.bezierCurveTo(0.5, 0.5, 0, 0.5, 0, 0.25);
  _corazonGeo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 16 });
  _corazonGeo.translate(0, 0, -0.08);
  return _corazonGeo;
}
// Estrella de golpe (plana, de frente +z) con n puntas.
function estrellaGeo(n = 9, r0 = 0.5, r1 = 1, sem = 3) {
  const s = new THREE.Shape(), r = prng(sem);
  for (let i = 0; i <= 2 * n; i++) {
    const a = (i / (2 * n)) * PI * 2, rr = i % 2 ? r0 : r1 * (0.8 + r() * 0.35);
    i === 0 ? s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return new THREE.ShapeGeometry(s);
}
const basico = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthWrite: false, ...o });
// Pone un objeto con base en y = 0 de modo que su base (sin girar) quede en p
// y el giro sea alrededor de su centro (a media altura h/2).
const _ec = new THREE.Vector3();
function enCentro(o, p, h) { o.updateMatrix(); _ec.set(0, h / 2, 0).applyQuaternion(o.quaternion); o.position.set(p.x, p.y + h / 2, p.z).sub(_ec); }
// Billboard: el objeto mira a la cámara.
const mirarCam = (o, cam) => o.quaternion.copy(cam.quaternion);
// Polvo del piso (auditor v4: las bolitas beige sólidas flotaban). Manchitas
// chicas y transparentes de borde difuso (sprites) que nacen en el piso (el
// grupo va donde la rueda o el pie toca el suelo), se abren a ras del suelo,
// suben muy poco y se apagan. update(k): k 0..1 a lo largo de su vida (la
// escena le da 6 a 10 cuadros); fuera de 0..1 no se ve.
function polvoPiso(n = 10, color = "#d9c6a8", sem = 1, o = {}) {
  const g = new THREE.Group(), r = prng(sem), tex = dotTex();
  const alto = o.alto ?? 0.14, ancho = o.ancho ?? 0.45, tam = o.tam ?? 0.1, op = o.opacidad ?? 0.32, dir = o.dir ?? 0;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.d = [r() * 2 - 1 + dir, r(), (r() * 2 - 1) * 0.7, 0.6 + r() * 0.8];
    g.add(s);
  }
  g.update = (k) => {
    const vis = k > 0 && k < 1;
    g.children.forEach((s) => {
      s.visible = vis; if (!vis) return;
      const [dx, dy, dz, sz] = s.userData.d, e = E.out(k);
      s.position.set(dx * ancho * e, 0.03 + dy * alto * e, dz * ancho * e);
      s.scale.setScalar(tam * sz * (0.55 + 0.9 * e));
      s.material.opacity = op * Math.min(1, k / 0.2) * Math.pow(1 - k, 1.5);
    });
  };
  g.update(0);
  return g;
}
// Hojitas que saltan de un seto: salen hacia arriba y afuera, caen con
// gravedad y se apagan (vida 0.4 s). update(a): segundos desde el golpe.
function hojitas(n = 10, sem = 1) {
  const g = new THREE.Group(), r = prng(sem);
  for (let i = 0; i < n; i++) {
    const h = mesh(G.sph(1, 8), new THREE.MeshStandardMaterial({ color: ["#3f8f3d", "#4fa548", "#367f36"][i % 3], roughness: 0.85, transparent: true }), false);
    h.scale.set(0.045, 0.012, 0.03);
    h.userData.d = { v: [(r() * 2 - 1) * 1.6, 1.4 + r() * 1.4, (r() * 2 - 1) * 0.6 + 0.5], p: [(r() * 2 - 1) * 0.4, r() * 0.2, (r() * 2 - 1) * 0.2], w: [r() * 12, r() * 12] };
    g.add(h);
  }
  g.update = (a) => {
    g.children.forEach((h) => {
      h.visible = a > 0 && a < 0.4; if (!h.visible) return;
      const { v, p, w } = h.userData.d;
      h.position.set(p[0] + v[0] * a, p[1] + v[1] * a - 0.5 * 11 * a * a, p[2] + v[2] * a);
      h.rotation.set(w[0] * a, 0, w[1] * a);
      h.material.opacity = Math.min(1, (0.4 - a) / 0.2);
    });
  };
  g.update(0);
  return g;
}
// Sombra de contacto: mancha oscura difusa en el piso (plano en y = 0).
let _sombraT;
function sombraContacto(w, d, op = 0.45) {
  _sombraT = _sombraT || canvasTex(128, 128, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.55, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, W, W); });
  const m = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: _sombraT, color: "#000000", transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), false);
  m.renderOrder = 2;
  return m;
}
// Parche de esfera (mismo trazado que el casco de drf-kit): f de f0 a f1
// (f = π/2 es el frente, +z), θ de t0 a t1 (t1 puede depender de f).
function parcheEsf(R, f0, f1, t0, t1, nu = 48, nv = 10) {
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) {
    const f = f0 + ((f1 - f0) * i) / nu, tb = typeof t1 === "function" ? t1(f) : t1;
    for (let j = 0; j <= nv; j++) { const th = t0 + ((tb - t0) * j) / nv; pos.push(-Math.cos(f) * Math.sin(th) * R, Math.cos(th) * R, Math.sin(f) * Math.sin(th) * R); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ======================================================================
// 1 · FLORES (0 a 1.95 s)
// ======================================================================
export async function flores(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#78b2ea", bottom: "#ffd9b5", fog: "#ffdcb8", fogNear: 30, fogFar: 95,
    keyColor: "#ffe0b8", key: 2.8, keyPos: [-6, 10, 9], rimColor: "#ffe7c8", rim: 1.0, rimPos: [6, 6, -8],
    hemiTop: "#dbe8ff", hemiBottom: "#b08a6a", hemi: 0.85, shadowSize: 6, fov: 40,
  });
  camera.near = 0.03; camera.updateProjectionMatrix();
  scene.add(camera);
  const r = prng(3101);
  // ---- Calle de Miami a lo largo de x: la moto va por el carril de adelante (z = 0).
  const ZC = -0.95;
  const tramo = tramoCalle({ largo: 120, ancho: 3.6, acera: 2.4, baldosa: "#f1e3cc" }); tramo.position.set(20, 0, ZC); scene.add(tramo);
  scene.add(at(mesh(new THREE.PlaneGeometry(400, 200).rotateX(-PI / 2), mat("#e9d6b6", { r: 0.95 }), false), 0, -0.02, 0));
  const zAtras = ZC - 1.8 - 0.14 - 2.4;
  const colores = ["rosa", "menta", "crema", "celeste"];
  const letreros = { 2: "HOTEL", 6: "CAFE", 9: "HOTEL" };
  for (let i = 0; i < 14; i++) {
    const e = edificioDeco({ color: colores[i % 4], ancho: 3.0, alto: 2.4 + (i % 3) * 0.3, pisos: 2, fondo: 1.8, letrero: letreros[i], neon: !!letreros[i], puerta: i % 2 === 0 });
    e.scale.setScalar(2.0); e.position.set(-14 + i * 6.3, 0, zAtras - 0.3 - 1.8); scene.add(e);
  }
  const atrasCol = ["#f6e6c6", "#f4b9c4", "#a9d8f1", "#ade6cf", "#f3cfa8"];
  for (let i = 0; i < 14; i++) {
    const w = 5 + r() * 3, h = 10 + r() * 5;
    const b = at(mesh(G.box(w, h, 4, 0.2), mat(atrasCol[i % 5], { r: 0.9 })), -24 + i * 6.8 + r(), h / 2, -17 - r() * 3); scene.add(b);
  }
  for (let i = 0; i < 8; i++) { const c = cloud(3130 + i, 1.6 + r() * 0.8); c.position.set(-20 + i * 9, 15 + r() * 4, -34); scene.add(c); }
  const palmas = [];
  for (let i = 0; i < 12; i++) {
    const p = palmera({ alto: 5.0 + r() * 1.0, semilla: 3150 + i, inclinacion: 0.3 + r() * 0.15, dir: r() * PI * 2, largoHoja: 1.9, hojas: 9 });
    p.position.set(-10 + i * 4.7 + r() * 0.8, 0.1, ZC - 1.8 - 0.14 - 1.0); scene.add(p); palmas.push(p);
  }

  // ---- La moto con el conductor (casco, visor arriba) y la caja abierta atrás.
  const mv = new THREE.Group(); scene.add(mv); mv.rotation.y = PI / 2; // hacia +x
  const mi = new THREE.Group(); mv.add(mi);
  const mt = moto({ caja: false }); mi.add(mt);
  const cd = conductor({ casco: true, visorAbierto: 1 });
  // Casco abierto, como el de la conductora de «motivado» (esc-c2): sin
  // mentonera ni burlete de ventana ni rejilla, cáscara naranja y un borde de
  // goma solo por atrás y los lados. Se le ve la cara entera (antes la cara
  // dentro del casco integral se leía como un parche plano y la nariz salía
  // de la mentonera). Hijos de casco(): 2 mentonera, 3 burlete, 4 borde, 6–8 rejilla.
  {
    const cas = cd.userData.casco;
    for (const i of [2, 3, 4, 6, 7, 8]) cas.children[i].visible = false;
    const cn = mat(DRC.naranja, { r: 0.42, side: THREE.DoubleSide }); cas.children[0].material = cn;
    // Auditor caras v4 (1.6 a 1.9): con la cabeza girada hacia la cámara, el
    // borde de adelante de la cáscara (la ventana abría ±56°) le cortaba la
    // boca abierta. Ahora los lados empiezan más atrás (±78°, detrás de la
    // mejilla y delante de la oreja) y la cara entera queda en la ventana.
    const A2 = 1.36, R = CASCO.R, tBajo = (f) => lerp(2.2, 2.42, Math.pow((Math.cos(f - PI / 2) + 1) / 2, 2.2));
    cas.children[1].visible = false;
    cas.add(mesh(parcheEsf(R, PI / 2 + A2, PI / 2 - A2 + PI * 2, CASCO.tt, tBajo, 64, 12), cn));
    const pts = [];
    for (let i = 0; i <= 48; i++) { const f = PI / 2 + A2 + ((2 * PI - 2 * A2) * i) / 48, th = tBajo(f); pts.push(new THREE.Vector3(-Math.cos(f) * Math.sin(th) * R, Math.cos(th) * R, Math.sin(f) * Math.sin(th) * R)); }
    cas.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, CASCO.T + 0.006, 8, false), mat("#101013", { r: 0.85 })));
  }
  // Cada mano cerrada en su puño: la palma baja casi al eje del puño (antes
  // quedaba 13 cm arriba y, vista desde la cámara, el puño parecía apoyado
  // detrás del manillar) y los dedos lo envuelven por delante y por abajo.
  montar(mt, cd, { palma: [0.085, -0.03], dz: 0.06, pose: { bend: 0.62 } });
  const pechoCd = pechoDe(cd);
  // La caja va sobre la parrilla (dentro del grupo con escala de la moto).
  const gM = mt.children[0];
  const carga = at(new THREE.Group(), 0, 0.923, -0.985); gM.add(carga);
  const cjA = cajaAbierta({ ancho: 0.5, alto: 0.34, fondo: 0.42 }); carga.add(cjA);
  const rm = ramo(31); carga.add(rm);
  // Pétalos: caen sobre la caja y después se quedan atrás con el viento.
  const petCol = ["#ff6f9e", "#e5304a", "#fff4ec", "#ffb3c8", "#ffd23f"];
  const petGeo = G.sph(1, 10);
  const petalos = [];
  for (let i = 0; i < 70; i++) {
    const p = mesh(petGeo, mat(petCol[i % 5], { r: 0.7, side: THREE.DoubleSide }), false);
    p.scale.set(0.034, 0.009, 0.026);
    p.userData.d = { t0: -1.6 + r() * 2.6, x: (r() - 0.5) * 0.9, z: (r() - 0.5) * 0.9, y0: 1.5 + r() * 0.5, vy: 0.75 + r() * 0.35, w: 3 + r() * 4, f: r() * 6, sp: [r() * 6, r() * 6, r() * 6] };
    carga.add(p); petalos.push(p);
  }
  // Corazones en «especial».
  const corazones = [];
  for (let i = 0; i < 3; i++) {
    const h = mesh(corazonGeo(), new THREE.MeshStandardMaterial({ color: ["#ff3d6e", "#ff7aa0", "#ff3d6e"][i], roughness: 0.45, emissive: "#ff2d5a", emissiveIntensity: 0.25 }), false);
    h.userData.d = [[-0.12, 0.92, 0.05], [0.12, 1.02, -0.06], [0.0, 1.12, 0.1]][i];
    scene.add(h); corazones.push(h);
  }
  // (Sin el brillo de bolitas alrededor del ramo: el auditor las veía flotar.)

  // ---- Movimiento de la moto: rueda despacio en el primer cuadro y acelera.
  const vel = (t) => 2.2 + 5.2 * seg(t, 0.45, 1.25, E.inOut);
  const posX = (t) => { // integral de vel (paso fino, determinista)
    let x = 0; const n = Math.max(1, Math.ceil(Math.abs(t) / 0.01)), dt = t / n;
    for (let i = 0; i < n; i++) x += vel((i + 0.5) * dt) * dt;
    return x;
  };
  // El ramo ya cae en el cuadro 0 (la base entrando por el borde de la caja) y toca el fondo de la caja en «Flores» (0.24).
  const TL = 0.24, YR = 0.03, GR = 6.0, Y0 = 0.3;
  const VL = (Y0 - YR + 0.5 * GR * TL * TL) / TL; // velocidad al tocar fondo
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function update(t) {
    const x = posX(t);
    mv.position.set(x, 0, 0);
    mt.userData.rodar(x);
    // Vibración del camino y un tirón atrás al acelerar.
    const acel = seg(t, 0.45, 0.8, E.out) * (1 - seg(t, 0.9, 1.4));
    mi.rotation.x = -0.035 * acel + 0.006 * Math.sin(t * 37);
    mi.position.y = 0.004 * Math.sin(t * 29 + 1);
    // ---- El ramo cae, toca fondo con squash, rebota y se acomoda.
    let yR, sq = 0;
    if (t < TL) yR = YR + (TL - t) * VL - 0.5 * GR * (TL - t) ** 2;
    else {
      const a = t - TL;
      yR = YR + Math.max(0, Math.sin(Math.min(a / 0.26, 1) * PI)) * 0.07 * Math.exp(-a * 3) ;
      sq = Math.exp(-a * 9) * Math.cos(a * 30);
    }
    rm.position.set(0.0, yR, -0.02);
    rm.scale.set(1 + 0.12 * sq, 1 - 0.16 * sq, 1 + 0.12 * sq);
    const vaiven = t < TL ? Math.sin(t * 7) * 0.12 : 0.1 * Math.exp(-(t - TL) * 2.5) * Math.sin((t - TL) * 13);
    rm.rotation.set(-0.12 + vaiven * 0.6 + acel * 0.12, 0.4 + t * 0.3 * (t < TL ? 1 : 0), 0.1 + vaiven);
    // La caja se aplasta al recibir el ramo y las solapas aletean.
    const sqC = t > TL ? Math.exp(-(t - TL) * 10) * Math.cos((t - TL) * 32) : 0;
    cjA.scale.set(1 + 0.07 * sqC, 1 - 0.1 * sqC, 1 + 0.07 * sqC);
    cjA.userData.solapas.forEach((s3, i) => { const b = 0.12 * sqC + 0.05 * Math.sin(t * 17 + i) * seg(t, 0.6, 1.0); if (i % 2) s3.rotation.z = (i === 1 ? -1 : 1) * 0.7 + (i === 1 ? -b : b); else s3.rotation.x = (i === 0 ? 1 : -1) * 0.62 + (i === 0 ? b : -b); });
    // Las flores se mecen con la velocidad.
    rm.userData.flores.forEach((f, i) => { f.children[0].rotation.z = Math.sin(t * 9 + i) * 0.08 * (1 + seg(t, 0.6, 1.2)); });
    // ---- Pétalos: caen (con aleteo); los que llegan a la caja se quedan en las
    // flores; desde 0.6 s el viento se los lleva hacia atrás.
    for (const p of petalos) {
      const d = p.userData.d, a = t - d.t0;
      if (a < 0) { p.visible = false; continue; }
      p.visible = true;
      let y = d.y0 - d.vy * a;
      let px = d.x + Math.sin(a * d.w + d.f) * 0.07, pz = d.z + Math.cos(a * d.w * 0.8 + d.f) * 0.07;
      const dentro = Math.abs(px) < 0.24 && Math.abs(pz) < 0.2;
      const tope = dentro ? 0.62 + yR * 0.6 : -0.95;
      // Viento relativo (la moto acelera): empuja hacia atrás (-z local) y un poco arriba.
      const tv = Math.max(d.t0, 0.55);
      const w = Math.max(0, t - tv);
      if (y < tope) { y = tope; if (!dentro) p.visible = false; }
      if (t > tv && (!dentro || d.f > 3.2)) { pz -= 2.6 * w * w * (1 + d.vy); y += 0.25 * w; }
      p.position.set(px, y, pz);
      p.rotation.set(a * d.sp[0], a * d.sp[1], a * d.sp[2]);
    }
    // ---- Corazones que salen del ramo en «especial».
    gM.updateMatrixWorld(true);
    corazones.forEach((h, i) => {
      const t0 = V.especial - 0.1 + i * 0.13, k = seg(t, t0, t0 + 0.35, E.lin);
      const [dx, dy, dz] = h.userData.d;
      carga.localToWorld(tmp.set(dx * 0.6, 0.85, dz * 0.6));
      const up = seg(t, t0, t0 + 0.9, E.out);
      h.position.set(tmp.x - up * 0.35, tmp.y + up * (dy - 0.6) * 1.0, tmp.z + dz);
      const s = 0.3 * Math.max(0.001, E.outBack(k)) * (1 + 0.08 * Math.sin((t - t0) * 14));
      h.scale.setScalar(s); h.visible = k > 0;
      mirarCam(h, camera); h.rotateZ(Math.sin((t - t0) * 6 + i) * 0.25);
    });
    // ---- Conductor: respira, parpadea, sonríe; en «persona especial» mira a
    // la cámara de reojo con las cejas arriba y una sonrisa grande.
    const pm = cd.userData.poseMoto;
    const mira = key(t, [[0, 0], [V.persona, 0.0], [V.persona + 0.3, -0.32, E.inOut], [1.95, -0.28]]);
    cd.pose({ ...pm, look: mira + 0.03 * Math.sin(t * 2.2), cock: 0.04 * Math.sin(t * 2.9 + 1) + 0.06 * seg(t, V.persona, V.persona + 0.3), nod: (pm.nod ?? 0) + 0.02 * Math.sin(t * 13),
      blink: blinkAt(t + 1.4, 3), brow: key(t, [[0, 0.01], [V.persona, 0.01], [V.persona + 0.25, 0.045, E.out], [1.95, 0.04]]),
      smile: key(t, [[0, 1.05], [V.persona, 1.1], [V.persona + 0.25, 1.4, E.out]]), smileW: key(t, [[0, 1.0], [V.persona, 1.0], [V.persona + 0.25, 1.2, E.out]]) });
    respirar(pechoCd, t, 2.2, 0.018, 0.6);
    // ---- Palmeras y cámara: de cerca sobre la caja y se aleja rápido.
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.012; });
    // Primero se aleja (y, z) y después gira al costado (x): el casco no tapa el cuadro.
    const kz = seg(t, 0.28, 1.0, E.out), kc = seg(t, 0.34, 1.15, E.inOut);
    const kd = seg(t, 1.15, 2.1, E.lin);
    // Relativos a la moto (x hacia adelante): empieza detrás y arriba de la
    // caja (lejos del conductor) y se abre a tres cuartos de costado.
    const c0 = [-2.45, 4.1, 2.75], l0 = [-1.1, 1.56, 0.0];
    const c1 = [2.3, 2.6, 8.9], l1 = [-0.35, 1.42, 0.0];
    const c2 = [2.6, 2.55, 8.6], l2 = [-0.25, 1.4, 0.0];
    const cc = (i) => lerp(lerp(c0[i], c1[i], i ? kz : kc), c2[i], kd), ll = (i) => lerp(lerp(l0[i], l1[i], i === 1 ? kz : kc), l2[i], kd);
    camera.position.set(x + cc(0), cc(1), cc(2));
    camera.lookAt(x + ll(0), ll(1), ll(2));
    camera.updateProjectionMatrix();
    sol.position.set(x - 6, 10, 9); sol.target.position.set(x, 0, 0); sol.target.updateMatrixWorld();
  }
  if (globalThis.__dbgA) globalThis.__dbgA.flores = { THREE, scene, camera, mt, cd, carga, rm, cjA };
  return { scene, camera, update, bloom: 0.4, envI: 0.6, vig: 0.26 };
}

// ======================================================================
// 2 · PERDIDO (1.95 a 4.6 s)
// ======================================================================
export async function perdido(ctx) {
  const { scene, camera, key: luna, hemi } = stage({
    top: "#0a1230", bottom: "#1f2a52", fog: "#151c3a", fogNear: 16, fogFar: 48,
    keyColor: "#a9bcff", key: 0.75, keyPos: [-7, 10, -5], rimColor: "#6c7fd0", rim: 0.6, rimPos: [6, 5, -8],
    hemiTop: "#40518f", hemiBottom: "#1c1712", hemi: 0.55, shadowSize: 9, fov: 38,
  });
  scene.add(camera);
  const r = prng(3201);
  // ---- Lote vacío: tierra, grietas, piedras, hierbas, una llanta vieja.
  scene.add(at(mesh(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), mat("#2e2a26", { r: 0.95 }), false), 0, 0, 0)).children.at(-1).receiveShadow = true;
  const tierra = canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = "#3a342d"; c.fillRect(0, 0, W, H);
    const rr = prng(77);
    for (let i = 0; i < 900; i++) { c.fillStyle = rr() > 0.5 ? "rgba(70,62,52,0.5)" : "rgba(30,27,24,0.5)"; c.fillRect(rr() * W, rr() * H, 2 + rr() * 6, 2 + rr() * 6); }
    c.strokeStyle = "rgba(20,18,16,0.8)"; c.lineWidth = 3;
    for (let i = 0; i < 9; i++) { c.beginPath(); let x = rr() * W, y = rr() * H; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rr() - 0.5) * 80; y += (rr() - 0.5) * 80; c.lineTo(x, y); } c.stroke(); }
  }, { repeat: [5, 5] });
  const suelo = at(mesh(new THREE.PlaneGeometry(26, 18).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: tierra, roughness: 0.95 }), false), 0, 0.003, -1); suelo.receiveShadow = true; scene.add(suelo);
  // Camino de asfalto viejo por donde entra el auto (detrás de la caja).
  const ZA = -1.3;
  scene.add(at(mesh(new THREE.PlaneGeometry(60, 2.6).rotateX(-PI / 2), mat("#26262b", { r: 0.92 }), false), 0, 0.006, ZA)).children.at(-1).receiveShadow = true;
  for (let x = -14; x < 14; x += 2.2) scene.add(at(mesh(new THREE.BoxGeometry(1.0, 0.004, 0.08), mat("#8a7f5a", { r: 0.8 }), false), x, 0.009, ZA));
  const piedra = mat("#4b463f", { r: 0.9 }), hierbaM = [mat("#2f4a2b", { r: 0.85 }), mat("#3c5a33", { r: 0.85 }), mat("#4d5a2c", { r: 0.85 })];
  for (let i = 0; i < 26; i++) { const s = 0.05 + r() * 0.1; const p = at(mesh(G.sph(s, 8), piedra), (r() - 0.5) * 12, s * 0.4, 0.3 + r() * 4.5); p.scale.y = 0.6; scene.add(p); }
  const hierbas = [];
  const mata = (x, z, n, alto) => {
    const g = at(new THREE.Group(), x, 0, z); scene.add(g); hierbas.push(g);
    for (let i = 0; i < n; i++) {
      const h = alto * (0.6 + r() * 0.6), b = mesh(new THREE.ConeGeometry(0.03, h, 4), hierbaM[i % 3]);
      b.position.set((r() - 0.5) * 0.35, h / 2, (r() - 0.5) * 0.35); b.rotation.set((r() - 0.5) * 0.7, r() * PI, (r() - 0.5) * 0.7); g.add(b);
    }
  };
  for (const [x, z, n, a] of [[-1.6, 0.6, 14, 0.55], [1.4, 0.9, 12, 0.5], [-3.2, 1.8, 16, 0.6], [2.8, 2.2, 14, 0.55], [-0.9, 2.6, 10, 0.4], [3.6, -0.2, 12, 0.6], [-4.2, -0.3, 14, 0.7], [0.7, -0.35, 8, 0.4], [-2.4, -2.9, 18, 0.8], [2.0, -3.0, 18, 0.8], [5.2, 1.0, 12, 0.6], [-5.4, 1.2, 14, 0.6]]) mata(x, z, n, a);
  const llanta = at(mesh(new THREE.TorusGeometry(0.28, 0.12, 12, 28), mat("#161619", { r: 0.9 })), 2.3, 0.12, 1.6); llanta.rotation.x = PI / 2 - 0.1; scene.add(llanta);
  // ---- Cerca de malla al fondo (z = -3.3), con una sección caída.
  const malla = canvasTex(256, 256, (c, W) => {
    c.clearRect(0, 0, W, W); c.strokeStyle = "#9aa3ad"; c.lineWidth = 7;
    for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i * 64 + 256, 0); c.lineTo(i * 64, 256); c.stroke(); }
  }, { repeat: [10, 3] });
  const mallaM = new THREE.MeshStandardMaterial({ map: malla, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
  const ZF = -3.3, postM = mat("#7f8894", { r: 0.45, m: 0.5 });
  const paño = at(mesh(new THREE.PlaneGeometry(16, 2.4), mallaM, false), -2, 1.2, ZF); scene.add(paño);
  const caido = at(mesh(new THREE.PlaneGeometry(4, 2.4), mallaM.clone(), false), 8.0, 1.0, ZF + 0.4); caido.rotation.set(-0.35, 0.2, 0.08); caido.material.map = malla.clone(); caido.material.map.repeat.set(2.5, 3); caido.material.map.needsUpdate = true; scene.add(caido);
  for (let x = -10; x <= 6; x += 2) scene.add(at(mesh(G.cyl(0.04, 0.04, 2.6, 10), postM), x, 1.3, ZF));
  scene.add(at(mesh(G.cyl(0.03, 0.03, 16, 8), postM), -2, 2.4, ZF)).children.at(-1).rotation.z = PI / 2;
  // Bodegas oscuras y ciudad lejana con ventanitas.
  const bodegaM = mat("#1a1f33", { r: 0.9 });
  for (let i = 0; i < 6; i++) {
    const w = 4 + r() * 3, h = 2.5 + r() * 2.5;
    const b = at(mesh(G.box(w, h, 3, 0.1), bodegaM), -14 + i * 5.6, h / 2, -7.5 - r() * 2); scene.add(b);
    b.add(at(mesh(new THREE.ConeGeometry(w * 0.72, 0.8, 4), bodegaM), 0, h / 2 + 0.4, 0)).children.at(-1).rotation.y = PI / 4;
    if (i % 2 === 0) {
      // Ventana encendida con marco oscuro y cruz (antes era un cuadrito
      // naranja plano que brillaba como una mancha junto al titular).
      const v = at(new THREE.Group(), (r() - 0.5) * w * 0.5, h * 0.2, 1.505); b.add(v);
      v.add(mesh(G.box(0.58, 0.43, 0.02, 0.01), mat("#0b0e1c", { r: 0.9 }), false));
      v.add(at(mesh(new THREE.PlaneGeometry(0.48, 0.33), new THREE.MeshStandardMaterial({ color: "#6b5236", emissive: "#d99a52", emissiveIntensity: 0.38, roughness: 0.8 }), false), 0, 0, 0.012));
      v.add(at(mesh(new THREE.BoxGeometry(0.03, 0.33, 0.01), mat("#0b0e1c", { r: 0.9 }), false), 0, 0, 0.018));
      v.add(at(mesh(new THREE.BoxGeometry(0.48, 0.03, 0.01), mat("#0b0e1c", { r: 0.9 }), false), 0, 0.02, 0.018));
    }
  }
  const ciudad = canvasTex(1024, 256, (c, W, H) => {
    c.clearRect(0, 0, W, H); const rr = prng(81);
    let x = 0;
    while (x < W) { const w = 30 + rr() * 60, h = 60 + rr() * 170; c.fillStyle = "#121835"; c.fillRect(x, H - h, w, h);
      for (let yy = H - h + 8; yy < H - 6; yy += 12) for (let xx = x + 5; xx < x + w - 5; xx += 10) if (rr() < 0.18) { c.fillStyle = rr() < 0.5 ? "#ffd58a" : "#cfe3ff"; c.fillRect(xx, yy, 4, 5); }
      x += w + 2; }
  });
  const cdd = at(mesh(new THREE.PlaneGeometry(90, 22), new THREE.MeshBasicMaterial({ map: ciudad, transparent: true, fog: true }), false), 0, 10, -40); scene.add(cdd);
  // Estrellas y luna.
  const est = new THREE.BufferGeometry(), ep = [];
  for (let i = 0; i < 260; i++) { const a = r() * PI * 2, e2 = 0.15 + r() * 1.2; ep.push(Math.cos(a) * 70 * Math.cos(e2), 70 * Math.sin(e2), -Math.abs(Math.sin(a)) * 70 * Math.cos(e2) - 5); }
  est.setAttribute("position", new THREE.Float32BufferAttribute(ep, 3));
  scene.add(new THREE.Points(est, new THREE.PointsMaterial({ color: "#dfe7ff", size: 0.35, sizeAttenuation: true, fog: false })));
  scene.add(at(mesh(G.sph(2.2, 24), new THREE.MeshBasicMaterial({ color: "#f4f1dc", fog: false }), false), 16, 24, -60));
  // ---- El poste: una sola luz con su cono.
  const PX = 0.0, PZ = -0.05, HL = 4.4;
  const poste = new THREE.Group(); scene.add(poste);
  const gris = mat("#4a4f59", { r: 0.5, m: 0.4 });
  // El poste va detrás del camino del auto (z -2.75) y el brazo llega sobre la caja.
  const XP = -1.0, ZP = -2.75;
  poste.add(at(mesh(G.cyl(0.07, 0.1, HL, 12), gris), XP, HL / 2, ZP));
  const brazo = [new THREE.Vector3(XP, HL - 0.05, ZP), new THREE.Vector3(XP + 0.1, HL + 0.4, ZP + 0.35), new THREE.Vector3(-0.4, HL + 0.5, -1.2), new THREE.Vector3(PX, HL + 0.22, PZ)];
  poste.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(brazo), 30, 0.045, 8, false), gris));
  const lampara = at(new THREE.Group(), PX, HL + 0.12, PZ); poste.add(lampara);
  lampara.add(mesh(new THREE.ConeGeometry(0.32, 0.22, 20, 1, true), mat("#3a3e47", { r: 0.5, m: 0.4, side: THREE.DoubleSide })));
  lampara.add(at(mesh(G.sph(0.12, 16), new THREE.MeshBasicMaterial({ color: "#fff1c9" }), false), 0, -0.1, 0));
  const foco = new THREE.SpotLight("#ffd690", 26, 0, 0.44, 0.6, 2);
  foco.position.set(PX, HL - 0.02, PZ); foco.target.position.set(PX, 0, PZ + 0.05);
  foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.0005; foco.shadow.radius = 4;
  scene.add(foco, foco.target);
  // Cono de luz visible (aditivo, se apaga hacia abajo) y charco de luz en el piso.
  const gradV = canvasTex(8, 256, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,220,150,0.0)"); gr.addColorStop(0.05, "rgba(255,220,150,0.9)"); gr.addColorStop(0.55, "rgba(255,220,150,0.35)"); gr.addColorStop(1, "rgba(255,220,150,0.0)"); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
  gradV.colorSpace = THREE.SRGBColorSpace;
  const conoM = new THREE.MeshBasicMaterial({ map: gradV, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const cono = mesh(new THREE.CylinderGeometry(0.14, 1.75, HL - 0.05, 40, 1, true), conoM, false); cono.position.set(PX, (HL - 0.05) / 2, PZ); scene.add(cono);
  const charcoT = canvasTex(256, 256, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, "rgba(255,214,140,0.3)"); gr.addColorStop(0.6, "rgba(255,200,120,0.12)"); gr.addColorStop(1, "rgba(255,200,120,0)"); c.fillStyle = gr; c.fillRect(0, 0, W, W); });
  const charco = at(mesh(new THREE.PlaneGeometry(3.8, 3.8).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: charcoT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), false), PX, 0.012, PZ); scene.add(charco);
  // Polillas que dan vueltas a la lámpara.
  const polillas = [0, 1, 2, 3].map(() => { const p = mesh(G.sph(0.025, 6), new THREE.MeshBasicMaterial({ color: "#fff0c8" }), false); scene.add(p); return p; });
  // ---- La caja perdida.
  const CJ = { w: 0.5, h: 0.34, d: 0.3 };
  const cj = caja({ ancho: CJ.w, alto: CJ.h, fondo: CJ.d, color: "#b98a58" }); scene.add(cj);
  // Etiqueta genérica (auditor v4: la naranja con «DR» decía que el paquete
  // perdido era de Delivery Rush): blanca, con renglones y código de barras.
  cj.children.at(-1).material.map = canvasTex(256, 192, (c, W, H) => {
    c.fillStyle = "#fbfaf6"; roundRect(c, 0, 0, W, H, 18); c.fill();
    c.strokeStyle = "#c9c6bd"; c.lineWidth = 4; roundRect(c, 8, 8, W - 16, H - 16, 12); c.stroke();
    c.fillStyle = "#2a2a2e"; c.fillRect(20, 24, 120, 12); c.fillRect(20, 46, 170, 10); c.fillRect(20, 66, 96, 10);
    let x = 20; const rr = prng(13);
    while (x < 232) { const bw = 3 + Math.floor(rr() * 7); c.fillRect(x, 100, bw, 64); x += bw + 3 + Math.floor(rr() * 5); }
  });
  const cjBase = new THREE.Vector3(PX, 0.0, PZ + 0.15); // (en el carril del repartidor, z 0.1)
  // Sombra de contacto de la caja en el piso (con la luz del poste justo
  // arriba, la sombra de verdad queda escondida debajo).
  const sombraCj = sombraContacto(CJ.w * 1.9, CJ.d * 2.6, 0.8); sombraCj.position.set(cjBase.x, 0.014, cjBase.z); scene.add(sombraCj);
  // ---- El repartidor de Delivery Rush, de cuerpo entero (auditor v5: el
  // brazo solo, sin cuerpo, se veía flotando). Chaqueta negra con franjas
  // naranjas (conductor de drf-kit). Llega corriendo por la izquierda, se
  // agacha, levanta la caja con las dos manos y la lanza a la maleta; después
  // se vuelve a la cámara con el pulgar arriba. Las poses de las manos en la
  // caja salen de cargar() con una caja de medidas giradas (la caja va de
  // canto: sus caras anchas en las palmas).
  const rep = conductor({ chaqueta: "#1d1e23", pantalon: "#24262d", piel: "#a96f45", piel2: "#94603a" }); scene.add(rep);
  const pechoRep = pechoDe(rep);
  const manosRepLibre = fotoManos(rep);
  const RZ = 0.1;                       // carril del repartidor (el auto pasa por detrás, z -0.5)
  const XAG = -0.585;                   // donde se agacha (la caja queda 0.585 adelante)
  const cjFalsa = caja({ ancho: 0.3, alto: 0.34, fondo: 0.5 });
  // Agachado (piernas abiertas alrededor de la caja, espalda inclinada).
  const P_AG0 = { bend: 0.95, hipL: -1.61, hipR: -1.61, knL: 2.3, knR: 2.3, hipzL: 0.32, hipzR: 0.32, nod: -0.2 };
  rep.position.set(XAG, 0, RZ); rep.rotation.set(0, PI / 2, 0); rep.pose(P_AG0); apoyarPies(rep);
  const Y_AG = rep.position.y;
  const P_AG = cargar(rep, cjFalsa, { y: 0.17 - Y_AG, z: 0.585, pose: P_AG0 });
  const CJ_AG = cjFalsa.position.clone();
  const manosRepCaja = fotoManos(rep);
  rep.position.y = 0;
  const P_CA = cargar(rep, cjFalsa, { y: 1.02, z: 0.56, pose: { bend: 0.04, nod: 0.05 } });
  const CJ_CA = cjFalsa.position.clone();
  const P_UP = cargar(rep, cjFalsa, { y: 1.42, z: 0.55, pose: { bend: -0.06, nod: -0.22 } });
  const CJ_UP = cjFalsa.position.clone();
  rep.userData.body.remove(cjFalsa);
  ponerManos(manosRepLibre);
  // Mano abierta para saludar (la izquierda, del lado de la cámara al final).
  rep.userData.dedos[-1](0);
  const manosRepPulgar = fotoManos(rep);
  ponerManos(manosRepLibre);
  rep.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // ---- El auto Delivery Rush con maleta (tapa con bisagra) y luces.
  const SA = 1.45;
  const av = new THREE.Group(); scene.add(av); av.rotation.y = PI / 2; // hacia +x
  const ai = new THREE.Group(); av.add(ai);
  const car = auto(); car.scale.setScalar(SA); ai.add(car);
  const yB = 0.58, top = yB + 0.38;
  // Maleta: la bisagra va al pie del vidrio de atrás (z -0.88) y la tapa llega
  // al borde de atrás. Un bloque plano rellena la curva de la carrocería para
  // que el hueco quede sobre una superficie lisa y la caja (0.3 de fondo) quepa
  // entera: entra por arriba sin cruzar nada.
  const negroAuto = mat(DRC.cuerpo, { r: 0.42 });
  const ZH = -0.88, LT = 0.27, ZM = ZH - LT / 2;
  car.add(at(mesh(G.box(1.08, 0.16, 0.3, 0.03), negroAuto), 0, top - 0.08, -1.0));
  // Hueco: paredes oscuras y piso de cartón con luz cálida de maleta.
  const huecoT = canvasTex(256, 128, (c, W, H) => {
    c.fillStyle = "#120c08"; c.fillRect(0, 0, W, H);
    const gr = c.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, W * 0.5); gr.addColorStop(0, "#a8743f"); gr.addColorStop(0.55, "#5a3a1e"); gr.addColorStop(1, "rgba(18,12,8,0)");
    c.fillStyle = gr; c.fillRect(10, 10, W - 20, H - 20);
    c.strokeStyle = "#060404"; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
  });
  const hueco = at(mesh(new THREE.PlaneGeometry(0.98, LT - 0.03).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: huecoT, emissive: "#ffb066", emissiveMap: huecoT, emissiveIntensity: 0.0, roughness: 0.9 }), false), 0, top + 0.004, ZM); car.add(hueco);
  const bisagra = at(new THREE.Group(), 0, top + 0.002, ZH); car.add(bisagra);
  const tapa = at(mesh(G.box(1.04, 0.045, LT, 0.018), negroAuto), 0, 0.0225, -LT / 2); bisagra.add(tapa);
  // Forro gris claro por dentro de la tapa (se ve cuando está abierta) y franja naranja en el borde.
  bisagra.add(at(mesh(new THREE.BoxGeometry(0.9, 0.006, LT - 0.06), mat("#5b606b", { r: 0.75 }), false), 0, -0.002, -LT / 2));
  bisagra.add(at(mesh(new THREE.BoxGeometry(1.05, 0.024, 0.04), mat(DRC.naranja, { r: 0.5 })), 0, 0.024, -LT + 0.022));
  // «DR» blanco encima de la tapa (se lee cuando se cierra).
  const drTapa = calcoA(texDR(null, "#ffffff", 256, 160, 120), 0.26, 0.16); drTapa.rotation.set(-PI / 2, 0, PI); drTapa.position.set(0, 0.047, -LT / 2 + 0.01); bisagra.add(drTapa);
  // «DR» naranja en las puertas del lado de la cámara (el auto se reconoce de costado).
  const drPuerta = calcoA(texDR(DRC.naranja, "#ffffff", 256, 160, 110), 0.36, 0.225); drPuerta.position.set(-0.556, yB + 0.1, -0.12); drPuerta.rotation.y = -PI / 2; car.add(drPuerta);
  // Luz de maleta (cálida, sale del hueco cuando se abre).
  const luzMaleta = new THREE.PointLight("#ffb46a", 0, 1.6, 2); luzMaleta.position.set(0, top + 0.12, ZM); car.add(luzMaleta);
  // Luces de la escena para leer el auto negro de noche: relleno frío desde
  // el lado de la cámara, contraluz que dibuja el borde del techo y la maleta.
  const relleno = new THREE.DirectionalLight("#9fb4ff", 3.0); relleno.position.set(-7, 6, 7); scene.add(relleno);
  const contra = new THREE.DirectionalLight("#b9c8ff", 2.2); contra.position.set(5, 6, -7); scene.add(contra);
  // Haces de los faros (aditivos) y una luz que alumbra adelante.
  const hazT = canvasTex(8, 256, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,244,210,0)"); gr.addColorStop(0.85, "rgba(255,244,210,0.55)"); gr.addColorStop(1, "rgba(255,244,210,0.0)"); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
  const hazM = new THREE.MeshBasicMaterial({ map: hazT, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  for (const s of [-1, 1]) { const hz = mesh(new THREE.CylinderGeometry(0.06, 0.7, 3.2, 20, 1, true), hazM, false); hz.rotation.x = PI / 2 + 0.06; hz.position.set(s * 0.36, yB + 0.15, 1.15 + 1.6); car.add(hz); }
  const faros = new THREE.SpotLight("#fff1d0", 40, 12, 0.5, 0.6, 2); faros.position.set(0, yB + 0.2, 1.2); car.add(faros); const fT = new THREE.Object3D(); fT.position.set(0, 0, 5); car.add(fT); faros.target = fT;
  const polvo = [0, 1].map((i) => { const d = polvoPiso(10, "#9a8c76", 3230 + i, { ancho: 0.5, alto: 0.12, tam: 0.18, opacidad: 0.45 }); scene.add(d); return d; });
  // ---- Radar: consola a pantalla completa pegada a la cámara.
  const radar = new THREE.Group(); camera.add(radar);
  const D = 2.0, hV = 2 * D * Math.tan((camera.fov * PI) / 360), wV = hV * camera.aspect;
  radar.position.z = -D;
  const zoom = new THREE.Group(); radar.add(zoom);
  const panelT = canvasTex(540, 960, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#04150d"); gr.addColorStop(1, "#020a06"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(60,255,140,0.07)"; c.lineWidth = 1;
    for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  });
  const panelM = new THREE.MeshBasicMaterial({ map: panelT, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false });
  const panel = mesh(new THREE.PlaneGeometry(wV * 1.04, hV * 1.04), panelM, false); panel.renderOrder = 50; zoom.add(panel);
  const RR = 0.268, YR = 0.0; // radio del disco (unos 800 px: de y 560 a 1360) y centro en el cuadro
  const radC = document.createElement("canvas"); radC.width = radC.height = 1024;
  const radT = new THREE.CanvasTexture(radC); radT.colorSpace = THREE.SRGBColorSpace;
  const discoM = new THREE.MeshBasicMaterial({ map: radT, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false });
  const disco = at(mesh(new THREE.CircleGeometry(RR, 96), discoM, false), 0, YR, 0.001); disco.renderOrder = 51; zoom.add(disco);
  const aroM = new THREE.MeshBasicMaterial({ color: "#1f5a3a", transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false });
  const aro = at(mesh(new THREE.RingGeometry(RR, RR + 0.022, 96), aroM, false), 0, YR, 0.002); aro.renderOrder = 52; zoom.add(aro);
  const aro2M = aroM.clone(); aro2M.color.set("#3cff8c"); aro2M.opacity = 0.6;
  const aro2 = at(mesh(new THREE.RingGeometry(RR - 0.004, RR + 0.002, 96), aro2M, false), 0, YR, 0.003); aro2.renderOrder = 53; zoom.add(aro2);
  // Barrido: una vuelta cada 1.2 s; el punto queda donde pasa la línea en «recuperar» (2.42).
  const T_PING = 2.42, VUELTA = 1.2;
  const angBarrido = (t) => -PI / 2 + ((t - 1.5) / VUELTA) * PI * 2;
  const angPunto = angBarrido(T_PING), radPunto = 0.52;
  const blipXY = [Math.cos(angPunto) * radPunto, -Math.sin(angPunto) * radPunto]; // en unidades del disco (−1..1, y arriba)
  const ruido = Array.from({ length: 22 }, () => [r() * PI * 2, 0.15 + r() * 0.8, 0.3 + r() * 0.7]);
  function dibujarRadar(t) {
    const c = radC.getContext("2d"), W = 1024, C = 512, Rr = 500;
    c.clearRect(0, 0, W, W);
    const fondo = c.createRadialGradient(C, C, 0, C, C, Rr); fondo.addColorStop(0, "#0a3a20"); fondo.addColorStop(1, "#03190d");
    c.fillStyle = fondo; c.beginPath(); c.arc(C, C, Rr, 0, PI * 2); c.fill();
    c.strokeStyle = "rgba(80,255,150,0.35)"; c.lineWidth = 3;
    for (const k of [0.25, 0.5, 0.75]) { c.beginPath(); c.arc(C, C, Rr * k, 0, PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(C - Rr, C); c.lineTo(C + Rr, C); c.moveTo(C, C - Rr); c.lineTo(C, C + Rr); c.stroke();
    for (let i = 0; i < 72; i++) { const a = (i / 72) * PI * 2, l = i % 6 ? 14 : 30; c.beginPath(); c.moveTo(C + Math.cos(a) * (Rr - l), C + Math.sin(a) * (Rr - l)); c.lineTo(C + Math.cos(a) * Rr, C + Math.sin(a) * Rr); c.stroke(); }
    // Estela del barrido (degradado cónico) y la línea.
    const a = angBarrido(t);
    c.save(); c.beginPath(); c.arc(C, C, Rr, 0, PI * 2); c.clip();
    const cg = c.createConicGradient(a - 1.6, C, C);
    cg.addColorStop(0, "rgba(60,255,140,0)"); cg.addColorStop(0.2546, "rgba(60,255,140,0.55)"); cg.addColorStop(0.2547, "rgba(60,255,140,0)"); cg.addColorStop(1, "rgba(60,255,140,0)");
    c.fillStyle = cg; c.fillRect(0, 0, W, W); c.restore();
    c.strokeStyle = "rgba(170,255,200,0.95)"; c.lineWidth = 6; c.beginPath(); c.moveTo(C, C); c.lineTo(C + Math.cos(a) * Rr, C + Math.sin(a) * Rr); c.stroke();
    // Ecos de ruido que brillan cuando pasa la línea.
    const pasado = (ang) => (((a - ang) % (PI * 2)) + PI * 2) % (PI * 2);
    for (const [ang, rr, s] of ruido) {
      const k = Math.exp(-pasado(ang) * 1.6) * s;
      c.fillStyle = `rgba(120,255,170,${0.15 + 0.6 * k})`; c.beginPath(); c.arc(C + Math.cos(ang) * rr * Rr, C + Math.sin(ang) * rr * Rr, 7, 0, PI * 2); c.fill();
    }
    // El paquete: antes del ping es un eco débil; en el ping se enciende y late.
    const bx = C + blipXY[0] * Rr, by = C - blipXY[1] * Rr;
    const kp = seg(t, T_PING - 0.02, T_PING + 0.12, E.out);
    const late = 1 + 0.15 * Math.sin((t - T_PING) * 18) * kp;
    c.fillStyle = kp > 0 ? `rgba(255,255,255,${0.6 + 0.4 * kp})` : `rgba(120,255,170,${0.25 + 0.6 * Math.exp(-pasado(-angPunto) * 1.6)})`;
    c.beginPath(); c.arc(bx, by, (12 + 14 * kp) * late, 0, PI * 2); c.fill();
    if (kp > 0) {
      c.fillStyle = "rgba(255,122,61,0.95)"; c.beginPath(); c.arc(bx, by, 11 * late, 0, PI * 2); c.fill();
      for (let i = 0; i < 3; i++) {
        const f = ((t - T_PING) * 1.8 + i / 3) % 1;
        if (t - T_PING < i / 3 / 1.8) continue;
        c.strokeStyle = `rgba(120,255,170,${0.9 * (1 - f)})`; c.lineWidth = 6; c.beginPath(); c.arc(bx, by, 20 + f * 110, 0, PI * 2); c.stroke();
      }
      // Mira que se cierra sobre el punto.
      const km = seg(t, T_PING + 0.05, T_PING + 0.3, E.out), L = 70 - 30 * km, G2 = 34 - 12 * km;
      c.strokeStyle = `rgba(255,255,255,${km})`; c.lineWidth = 5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(bx + sx * G2, by + sy * (G2 + L * 0.4)); c.lineTo(bx + sx * G2, by + sy * G2); c.lineTo(bx + sx * (G2 + L * 0.4), by + sy * G2); c.stroke(); }
    }
    radT.needsUpdate = true;
  }
  // ---- Tiempos.
  const TZ0 = 2.72, TZ1 = 3.02; // zoom al punto
  const TA0 = 3.02, TFR = 3.36; // el auto entra y frena en «perdido»
  const XF = 1.4 - ZM * SA; // centro del auto al frenar: la maleta queda en x 1.4 (atrás y al lado de la caja)
  const XA0 = -11;
  const TAB = 3.38, TCI = 3.92, TCI1 = 4.04; // la maleta se abre, empieza a cerrarse y se cierra (sonido 4.04)
  // Repartidor: corre desde fuera del cuadro (TR0 a TR1), se agacha (TAG0 a
  // TAG1), cierra las manos en la caja (TGR0 a TGR1), la levanta (TLI0 a TLI1,
  // sonido 3.56), la empuja arriba y adelante y la suelta en TREL; la caja
  // vuela con gravedad y cae en el hueco en TLAND, baja adentro mientras la
  // tapa se cierra. Él se vuelve a la cámara y sube el pulgar.
  const TR0 = 2.9, TR1 = 3.4, XR0 = -3.3;
  const TAG0 = 3.26, TAG1 = 3.46, TGR0 = 3.4, TGR1 = 3.5;
  const TLI0 = 3.5, TLI1 = 3.66, TUP0 = 3.56, TREL = 3.72, TLAND = 3.92;
  const TFO1 = 3.84, TBA0 = 3.82, TBA1 = 4.06, TGI0 = 3.86, TGI1 = 4.14, TPU0 = 4.1, TPU1 = 4.32;
  const XST = XAG + 0.3, ZST = RZ - 0.04; const RY_TIRO = PI / 2 + 0.25, RY_FIN = 0.35;
  function posAuto(t) {
    if (t < TFR) { const k = clamp((t - TA0) / (TFR - TA0)); return lerp(XA0, XF, 1 - (1 - k) * (1 - k)); }
    return XF;
  }
  // Brazos arriba al soltar (siguen el empujón) y de descanso al final.
  const P_FO = { ...P_UP, shLx: (P_UP.shLx ?? 0) - 0.3, shRx: (P_UP.shRx ?? 0) - 0.3, elL: -0.25, elR: -0.25, nod: -0.3 };
  const P_RE = { bend: 0.02, shLz: 0.14, shRz: 0.14, elL: -0.3, elR: -0.3, nod: 0.02, smile: 1.25, smileW: 1.1 };
  const P_PU = { ...P_RE, shLx: -0.35, shLz: 2.45, elL: -0.85, smile: 1.4 }; // saluda con la mano del lado de la cámara
  function poseRep(t) {
    // Carrera: fase por la distancia recorrida.
    const kr = seg(t, TR0, TR1, E.inOutSine), x = lerp(XR0, XAG, kr); // (fuera del cuadro mientras la cámara está de cerca)
    const amp = 1.15 * (1 - seg(t, TAG0, TAG1 - 0.04, E.inOut));
    const w = walk((x - XR0) / 1.25, amp);
    let p = { ...w, bend: 0.16 * amp, elL: -1.15 * amp - 0.15, elR: -1.15 * amp - 0.15, nod: -0.06 };
    p = mezclarPose(p, P_AG, seg(t, TAG0, TAG1));
    p = mezclarPose(p, P_CA, seg(t, TLI0, TLI1));
    p = mezclarPose(p, P_UP, seg(t, TUP0, TREL, E.inOut));
    p = mezclarPose(p, P_FO, seg(t, TREL, TFO1, E.out));
    p = mezclarPose(p, P_RE, seg(t, TBA0, TBA1));
    p = mezclarPose(p, P_PU, seg(t, TPU0, TPU1));
    const ola = 0.22 * Math.sin((t - TPU1) * 17) * seg(t, TPU1 - 0.1, TPU1 + 0.06);
    p.shLz += ola; p.elL += 0.6 * ola;
    // Un paso hacia la maleta al levantarla y dos pasitos al darse la vuelta.
    const ks = seg(t, TUP0, TREL, E.lin), kg = seg(t, TGI0, TGI1, E.lin);
    const L = Math.max(0, Math.sin(ks * PI)) + Math.max(0, Math.sin(kg * PI * 2)), R = Math.max(0, -Math.sin(kg * PI * 2));
    p.hipL = (p.hipL ?? 0) - 0.4 * L; p.knL = (p.knL ?? 0) + 0.55 * L;
    p.hipR = (p.hipR ?? 0) - 0.4 * R; p.knR = (p.knR ?? 0) + 0.55 * R;
    // Mirada: a la caja mientras la lanza, a la cámara al final.
    p.look = -0.3 * seg(t, TGI0 + 0.06, TGI1 + 0.06);
    p.blink = blinkAt(t + 1.1, 2);
    const kp = seg(t, TUP0, TREL, E.inOut);
    return { p, x: lerp(x, XST, kp), z: lerp(RZ, ZST, kp), ry: lerp(lerp(PI / 2, RY_TIRO, seg(t, TUP0 - 0.02, TREL, E.inOut)), RY_FIN, seg(t, TGI0, TGI1, E.inOutSine)) };
  }
  function ponerRep(t) {
    const { p, x, z, ry } = poseRep(t);
    rep.visible = t > TR0 - 0.05;
    rep.position.set(x, 0, z); rep.rotation.set(0, ry, 0);
    rep.pose(p); apoyarPies(rep);
    if (t < TGR0) ponerManos(manosRepLibre);
    else if (t < TREL) mezclarManos(manosRepLibre, manosRepCaja, seg(t, TGR0, TGR1));
    else if (t < TPU0) mezclarManos(manosRepCaja, manosRepLibre, seg(t, TREL, TREL + 0.2));
    else mezclarManos(manosRepLibre, manosRepPulgar, seg(t, TPU0, TPU1));
    respirar(pechoRep, t, 2.4, 0.02);
  }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), qB = new THREE.Quaternion(), qT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0));
  // La caja en las manos: hija del cuerpo, entre las palmas (de canto).
  function cajaEnManos(t) {
    if (cj.parent !== rep.userData.body) rep.userData.body.add(cj);
    cj.position.copy(CJ_AG).lerp(CJ_CA, seg(t, TLI0, TLI1));
    cj.position.lerp(CJ_UP, seg(t, TUP0, TREL, E.inOut));
    cj.rotation.set(0, -PI / 2, 0); cj.scale.setScalar(1);
  }
  // Punto y giro de la caja al soltarla (fijados al armar: deterministas).
  rep.updateMatrixWorld(true);
  ponerRep(TREL - 1e-4); cajaEnManos(TREL - 1e-4); scene.updateMatrixWorld(true);
  const P_SUELTA = cj.getWorldPosition(new THREE.Vector3()), Q_SUELTA = cj.getWorldQuaternion(new THREE.Quaternion());
  scene.add(cj);
  const GV = 26, TV = TLAND - TREL;
  function update(t) {
    // ---- Radar.
    dibujarRadar(t);
    const kz = seg(t, TZ0, TZ1, E.in);
    const esc = 1 + 9 * kz;
    zoom.scale.setScalar(esc);
    const mz = seg(t, TZ0 - 0.1, TZ1, E.inOut);
    zoom.position.set(-blipXY[0] * RR * esc * mz, -(YR + blipXY[1] * RR) * esc * mz, 0);
    const op = 1 - seg(t, TZ0 + 0.12, TZ1, E.lin);
    for (const m of [panelM, discoM, aroM, aro2M]) m.opacity = op * (m === aro2M ? 0.6 : 1);
    radar.visible = op > 0.001;
    // ---- Cámara del lote: desde arriba (como el radar) baja de cerca sobre la
    // caja sola (3.15) y se abre hacia atrás, a tres cuartos desde atrás y a la
    // izquierda: se ven entero el repartidor con la caja, la maleta abierta de
    // frente y el costado con «DR».
    const CAM = [
      [2.78, [PX, 9.0, PZ + 0.6], [PX, 0.0, PZ]],
      [3.15, [-0.8, 1.95, 3.1], [0.0, 0.3, -0.25], E.out],
      [3.52, [-0.9, 3.1, 8.9], [0.5, 0.95, -0.6], E.inOut],
      [4.7, [-0.75, 3.0, 8.7], [0.55, 0.95, -0.6], E.inOutSine],
    ];
    const cc = (i) => key(t, CAM.map(([tt, c, , ez]) => [tt, c[i], ez])), ll = (i) => key(t, CAM.map(([tt, , l, ez]) => [tt, l[i], ez]));
    const [sx, sy] = shake(t, TCI1 - 0.02, 0.05, 0.3);
    camera.position.set(cc(0) + sx, cc(1) + sy, cc(2));
    camera.lookAt(ll(0), ll(1), ll(2));
    camera.updateProjectionMatrix();
    // ---- Lámpara que titila un poco; polillas.
    const tit = 1 - 0.12 * (Math.sin(t * 31) > 0.93 ? 1 : 0) - 0.04 * Math.sin(t * 7);
    foco.intensity = 26 * tit; conoM.opacity = 0.06 * tit;
    polillas.forEach((p, i) => { const a = t * (5 + i) + i * 1.7; p.position.set(PX + Math.cos(a) * (0.35 + 0.1 * i), HL - 0.1 + Math.sin(a * 1.7) * 0.15, PZ + Math.sin(a) * (0.35 + 0.1 * i)); });
    hierbas.forEach((h, i) => { h.rotation.z = Math.sin(t * 1.8 + i) * 0.05; });
    // ---- Auto: entra, frena con cabeceo, abre la maleta y la cierra (se
    // queda: el repartidor está afuera).
    const xa = posAuto(t);
    av.position.set(xa, 0, ZA);
    car.userData.rodar(xa / SA);
    av.visible = t > TA0 - 0.05;
    const tras = t - TFR;
    let cab = 0;
    if (t > TFR - 0.12 && t < TFR) cab = 0.05 * seg(t, TFR - 0.12, TFR, E.out);
    else if (t >= TFR) cab = 0.05 * Math.cos(tras * 16) * Math.exp(-tras * 7);
    const golpe = t > TCI1 ? 0.025 * Math.sin((t - TCI1) * 40) * Math.exp(-(t - TCI1) * 12) : 0;
    const th = cab, zp = th >= 0 ? 1.12 * SA : -1.12 * SA;
    ai.rotation.x = th; ai.position.set(0, zp * Math.sin(th) + golpe * 0.4, zp - zp * Math.cos(th));
    // Tapa: se abre con rebote y se cierra de golpe.
    const ab = t < TAB ? 0 : t < TCI ? E.outBack(seg(t, TAB, TAB + 0.18, E.lin)) : 1 - seg(t, TCI, TCI1, E.in);
    bisagra.rotation.x = 1.45 * ab;
    hueco.material.emissiveIntensity = 0.55 * clamp(ab * 3);
    luzMaleta.intensity = 1.4 * clamp(ab * 3) * (1 - seg(t, TCI1 - 0.04, TCI1));
    // Polvo de las ruedas de atrás al frenar (9 cuadros).
    polvo[0].position.set(XF - 1.0 * SA, 0, ZA + 0.5); polvo[0].update(seg(t, TFR - 0.1, TFR + 0.2, E.lin));
    // ---- Repartidor y caja.
    ponerRep(t);
    av.updateMatrixWorld(true);
    car.localToWorld(tmp.set(0, top, ZM));
    const meta = tmp.clone();
    if (t < TLI0) {
      // En el piso (tiembla, impaciente, antes de que llegue el auto).
      if (cj.parent !== scene) scene.add(cj);
      const tiembla = 0.012 * Math.sin(t * 40) * seg(t, 3.0, 3.2) * (1 - seg(t, 3.3, 3.42));
      cj.position.copy(cjBase); cj.rotation.set(0, tiembla * 4, tiembla); cj.scale.setScalar(1);
      cj.visible = true;
    } else if (t < TREL) {
      cajaEnManos(t); cj.visible = true;
    } else if (t < TLAND) {
      // Vuela con gravedad desde las manos, pasa por encima del borde de atrás
      // del auto y baja derecha al hueco; gira un cuarto de vuelta a lo ancho.
      if (cj.parent !== scene) scene.add(cj);
      const s2 = t - TREL, u = s2 / TV;
      const vy = (meta.y - P_SUELTA.y + 0.5 * GV * TV * TV) / TV;
      cj.quaternion.slerpQuaternions(Q_SUELTA, qT, E.inOut(clamp(u * 1.15))).multiply(qB.setFromAxisAngle(_X, 0.35 * Math.sin(PI * u)));
      enCentro(cj, tmp2.set(lerp(P_SUELTA.x, meta.x, u), P_SUELTA.y + vy * s2 - 0.5 * GV * s2 * s2, lerp(P_SUELTA.z, meta.z, u)), CJ.h);
      cj.scale.setScalar(1); cj.visible = true;
    } else {
      // En el hueco: se aplasta un poco y baja adentro (5 cuadros) mientras la
      // tapa se cierra encima.
      if (cj.parent !== scene) scene.add(cj);
      const a = t - TLAND, hunde = seg(t, TLAND, TLAND + 0.16, E.inOut) * (CJ.h + 0.03);
      cj.position.set(meta.x, meta.y - hunde, meta.z);
      cj.rotation.set(0, PI / 2, 0);
      const sq = Math.sin(Math.min(a / 0.2, 1) * PI) * Math.exp(-a * 6);
      cj.scale.set(1 + 0.1 * sq, 1 - 0.14 * sq, 1 + 0.1 * sq);
      cj.visible = t < TCI1 + 0.04;
    }
    // La sombra se achica y se apaga cuando la caja deja el piso (6 cuadros).
    const ks = 1 - seg(t, TLI0, TLI0 + 0.2, E.out);
    sombraCj.visible = ks > 0.01; sombraCj.material.opacity = 0.8 * ks; sombraCj.scale.setScalar(0.7 + 0.3 * ks);
  }
  if (globalThis.__dbgA) globalThis.__dbgA.perdido = { THREE, scene, camera, car, cj, radar, rep };
  return { scene, camera, update, bloom: 0.85, envI: 0.25, vig: 0.38 };
}

// ======================================================================
// 3 · NINJA (4.6 a 8.72 s)
// ======================================================================
// Mural de Miami (atardecer con sol a rayas, palmeras, olas y un flamenco).
function muralTex() {
  return canvasTex(2048, 512, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#ff8a5c"); gr.addColorStop(0.45, "#ff6f9e"); gr.addColorStop(0.75, "#a76bd6"); gr.addColorStop(1, "#4f5fc4");
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (const [cx, rs] of [[520, 170], [1500, 140]]) {
      c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(cx, H * 0.62, rs, PI, 0); c.fill();
      c.fillStyle = "#ff6f9e"; for (let i = 0; i < 4; i++) c.fillRect(cx - rs, H * 0.62 - 24 - i * 34, rs * 2, 10 + i * 2);
    }
    c.fillStyle = "#3fae9f";
    for (let x = 0; x < W; x += 120) { c.beginPath(); c.moveTo(x, H * 0.78); c.quadraticCurveTo(x + 30, H * 0.72, x + 60, H * 0.78); c.quadraticCurveTo(x + 90, H * 0.84, x + 120, H * 0.78); c.lineTo(x + 120, H); c.lineTo(x, H); c.fill(); }
    c.fillStyle = "#2a8f86"; c.fillRect(0, H * 0.88, W, H * 0.12);
    const palma = (x, h, s) => {
      c.strokeStyle = "#2b1f3a"; c.lineWidth = 16 * s; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + 40 * s, H - h * 0.5, x + 20 * s, H - h); c.stroke();
      c.fillStyle = "#2b1f3a";
      for (let i = 0; i < 7; i++) { const a = -PI + (i / 6) * PI; c.beginPath(); c.ellipse(x + 20 * s + Math.cos(a) * 70 * s, H - h + Math.sin(a) * 30 * s + 18 * s, 80 * s, 16 * s, a * 0.6, 0, PI * 2); c.fill(); }
    };
    palma(180, 380, 1); palma(980, 330, 0.85); palma(1260, 400, 1.05); palma(1900, 350, 0.9);
    c.fillStyle = "#ff4f8b";
    c.beginPath(); c.ellipse(760, H * 0.6, 46, 30, 0.2, 0, PI * 2); c.fill();
    c.strokeStyle = "#ff4f8b"; c.lineWidth = 9; c.beginPath(); c.moveTo(790, H * 0.57); c.quadraticCurveTo(830, H * 0.4, 800, H * 0.36); c.stroke();
    c.beginPath(); c.moveTo(752, H * 0.66); c.lineTo(752, H * 0.86); c.moveTo(770, H * 0.66); c.lineTo(778, H * 0.86); c.stroke();
  });
}
// Seto en macetero (base y = 0, ancho w). o.maceta: alto del macetero (0.5),
// o.follaje: alto de las hojas sobre el macetero (0.6). userData.hojas (para
// sacudirlo) y userData.arriba (y de la copa). Con sombra de contacto.
function seto(w = 1.6, sem = 5, o = {}) {
  const g = new THREE.Group(), r = prng(sem), hm = o.maceta ?? 0.5, hf = o.follaje ?? 0.6;
  g.add(at(mesh(G.box(w, hm, 0.9, 0.06), mat("#fbf6ee", { r: 0.8 })), 0, hm / 2, 0));
  g.add(at(mesh(G.box(w + 0.06, 0.07, 0.96, 0.03), mat("#3fae9f", { r: 0.75 })), 0, hm, 0));
  const sb = sombraContacto(w + 0.7, 1.6, 0.5); sb.position.y = 0.006; g.add(sb);
  const hojas = new THREE.Group(); hojas.position.y = hm; g.add(hojas);
  const verdes = [mat("#3f8f3d", { r: 0.85 }), mat("#4fa548", { r: 0.85 }), mat("#367f36", { r: 0.85 })];
  const n = Math.round(w * 9 * Math.max(1, hf / 0.6));
  // Copa alta: además, filas parejas de matas adelante y atrás (sin huecos
  // por donde se vea lo que cae adentro).
  if (hf > 0.8) for (let y = 0.16; y < hf - 0.05; y += 0.26) for (let x = -w / 2 + 0.2; x <= w / 2 - 0.19; x += 0.27) for (const z of [-0.26, 0.26]) {
    const b = at(mesh(G.sph(0.22 + r() * 0.09, 14), verdes[Math.floor(r() * 3)]), x + (r() - 0.5) * 0.12, y + (r() - 0.5) * 0.08, z + (r() - 0.5) * 0.1); b.scale.set(1 + (r() - 0.5) * 0.2, 0.85 + r() * 0.1, 1); hojas.add(b);
  }
  for (let i = 0; i < n; i++) {
    const rr = 0.2 + r() * 0.12, b = at(mesh(G.sph(rr, 14), verdes[i % 3]), -w / 2 + 0.15 + (w - 0.3) * r(), 0.12 + r() * (hf - 0.18), (r() - 0.5) * 0.55);
    b.scale.y = 0.9; hojas.add(b);
  }
  const flor = ["#ff6fa8", "#ffd23f", "#ffffff"];
  for (let i = 0; i < n * 2; i++) hojas.add(at(mesh(G.sph(0.035, 6), mat(flor[i % 3], { r: 0.6 }), false), -w / 2 + 0.15 + (w - 0.3) * r(), 0.35 + r() * (hf - 0.25), -0.3 + r() * 0.6));
  g.userData.hojas = hojas; g.userData.arriba = hm + hf + 0.2;
  return g;
}
// Cartel cómico «¡PAF!» (estrella amarilla con borde rojo), frente +z, ancho 1.
function pafTex() {
  return canvasTex(512, 512, (c, W) => {
    const C = W / 2, n = 12;
    c.beginPath();
    for (let i = 0; i <= 2 * n; i++) { const a = (i / (2 * n)) * PI * 2 - PI / 2, rr = i % 2 ? 150 : 240 - (i % 4 === 0 ? 20 : 0); const x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr * 0.9; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.fillStyle = "#ffe14d"; c.fill(); c.lineWidth = 16; c.strokeStyle = "#e4401f"; c.stroke();
    c.font = "700 128px Poppins"; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 14; c.strokeStyle = "#ffffff"; c.strokeText("¡PAF!", C, C + 10);
    c.fillStyle = "#0b0b0c"; c.fillText("¡PAF!", C, C + 10);
  });
}

export async function ninja(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#74b0ea", bottom: "#ffd6ae", fog: "#ffd9b3", fogNear: 26, fogFar: 80,
    keyColor: "#ffdfb4", key: 2.7, keyPos: [-5, 10, 8], rimColor: "#ffe7c8", rim: 1.0, rimPos: [6, 6, -7],
    hemiTop: "#dbe8ff", hemiBottom: "#b8906a", hemi: 0.85, shadowSize: 7, fov: 40,
  });
  scene.add(camera);
  const r = prng(3301);
  // ---- Plaza con baldosas, muro con mural, maceteros y palmeras.
  const bald = canvasTex(256, 256, (c, W) => {
    const cols = ["#f3d9bd", "#eccdac"];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = cols[(i + j) % 2]; c.fillRect(i * 64, j * 64, 64, 64); }
    c.strokeStyle = "#d9b994"; c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, W); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(W, i * 64); c.stroke(); }
  }, { repeat: [20, 6] });
  const piso = at(mesh(new THREE.PlaneGeometry(60, 18).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: bald, roughness: 0.92 }), false), 4, 0, 2); piso.receiveShadow = true; scene.add(piso);
  scene.add(at(mesh(new THREE.PlaneGeometry(300, 200).rotateX(-PI / 2), mat("#e6cfae", { r: 0.95 }), false), 0, -0.02, 0));
  const ZM = -3.4, HM = 3.6;
  const mural = muralTex();
  const muro = at(mesh(G.box(30, HM, 0.4, 0.06), mat("#f6e6c6", { r: 0.9 })), 4, HM / 2, ZM - 0.2); scene.add(muro);
  const pintura = at(mesh(new THREE.PlaneGeometry(26, 26 * 512 / 2048 * 0.98), new THREE.MeshStandardMaterial({ map: mural, roughness: 0.85 }), false), 4, 0.15 + (26 * 512 / 2048 * 0.98) / 2, ZM + 0.005); pintura.receiveShadow = true; scene.add(pintura);
  scene.add(at(mesh(G.box(30.2, 0.16, 0.6, 0.05), mat("#fbf6ee", { r: 0.8 })), 4, HM + 0.05, ZM - 0.2));
  scene.add(at(mesh(G.box(30, 0.22, 0.46, 0.04), mat("#3fae9f", { r: 0.75 })), 4, 0.11, ZM - 0.15));
  // Edificios y palmeras detrás del muro.
  const tras = ["#f4b9c4", "#a9d8f1", "#f6e6c6", "#ade6cf"];
  for (let i = 0; i < 9; i++) { const h = 6 + r() * 5, w = 4 + r() * 2; scene.add(at(mesh(G.box(w, h, 3, 0.15), mat(tras[i % 4], { r: 0.9 })), -12 + i * 4.6, h / 2, -9 - r() * 2)); }
  const palmas = [];
  for (const [x, z, alto, sem] of [[-4.6, -4.4, 5.6, 1], [-0.6, -4.6, 6.2, 2], [3.4, -4.5, 5.4, 3], [7.4, -4.4, 6.0, 4]]) {
    const p = palmera({ alto, semilla: 3340 + sem, inclinacion: 0.3, dir: r() * PI * 2, largoHoja: 2.0, hojas: 9 }); p.position.set(x, 0, z); scene.add(p); palmas.push(p);
  }
  for (let i = 0; i < 6; i++) { const c = cloud(3360 + i, 1.5 + r() * 0.8); c.position.set(-14 + i * 8, 14 + r() * 3, -30); scene.add(c); }
  // Seto donde cae el aburrido (a la derecha) y otro a la izquierda.
  // Seto alto (auditor v4: el aburrido quedaba de cabeza en una maceta más
  // baja que su torso y la atravesaba): macetero de 1.0 y copa hasta ~2.0;
  // de cabeza solo asoman las piernas y los zapatos.
  // (Macetero de 1.0: la cabeza y los hombros quedan adentro, tapados.)
  const XS = 1.75, ZS = -2.35, YPIES_SETO = 2.58; // y de las suelas del aburrido cuando queda de cabeza en el seto
  const setoA = seto(1.7, 11, { maceta: 1.0, follaje: 0.82 }); setoA.position.set(XS, 0, ZS); scene.add(setoA);
  const setoB = seto(1.3, 12); setoB.position.set(-4.4, 0, -2.6); scene.add(setoB);
  // Bolardos y un banco a la izquierda.
  for (const x of [-5.6, 4.0, 5.4]) scene.add(at(mesh(G.cyl(0.1, 0.12, 0.6, 14), mat("#fbf6ee", { r: 0.7 })), x, 0.3, 1.1));

  // ---- Personajes.
  const ab = deliveryAburrido(); scene.add(ab);
  const pechoAb = pechoDe(ab);
  // (Zapatos marrones con suela clara, uniforme y gorra «ENVÍOS»: ya vienen en deliveryAburrido().)
  const UA = ab.userData;
  const CJ = { ancho: 0.5, alto: 0.34, fondo: 0.38 };
  const cj = caja(CJ); // la caja del cliente
  const pAbCarga = cargar(ab, cj, { y: 0.98, pose: { bend: 0.2 } });
  const manosAbCarga = fotoManos(ab);
  // La caja pasa a ser hija de la espalda (los brazos también lo son): así el
  // latigazo de la espalda mueve caja y manos juntas.
  ab.pose(pAbCarga); ab.updateMatrixWorld(true); ab.userData.spine.attach(cj);
  const cjEnAb = { p: cj.position.clone(), q: cj.quaternion.clone() };
  const nj = ninjaDR(); // ninja
  const pechoNj = pechoDe(nj);
  const manosNjLibre = fotoManos(nj);
  const cjTmp = caja(CJ);
  const pNjCarga = cargar(nj, cjTmp, { y: 1.0 });
  const cjEnNinja = { p: cjTmp.position.clone(), q: cjTmp.quaternion.clone() };
  nj.userData.body.remove(cjTmp);
  const manosNjCarga = fotoManos(nj);
  // Empujón: la misma caja más adelante y arriba (brazos casi estirados).
  const pNjEmpuja = cargar(nj, cjTmp, { y: 1.32, z: 0.72 });
  const cjEnEmpuje = cjTmp.position.clone();
  nj.userData.body.remove(cjTmp);
  const kEmpuje = (t) => seg(t, TEM0, TBX + 0.04, E.inOut);
  // Moto del ninja (sin caja de reparto: la caja cae en el portabultos). Queda
  // estacionada un poco más atrás (la pierna de la patada se ve sobre el piso,
  // no contra la moto negra) y girada hacia la cámara (YAW): en el caballito se
  // ven las dos manos, cada una en su puño.
  const MX = -2.5, MZ = -1.45, YAW = 0.3;
  const mo = new THREE.Group(); scene.add(mo); mo.rotation.y = PI / 2 - YAW; // hacia +x y un poco hacia la cámara
  const mp = at(new THREE.Group(), 0, 0, -0.7 * 1.12); mo.add(mp); // pivote del wheelie (contacto de la rueda de atrás)
  const mq = at(new THREE.Group(), 0, 0, 0.7 * 1.12); mp.add(mq);
  const mt = moto({ caja: false }); mq.add(mt);
  const pNjMoto = montar(mt, nj, { palma: [0.13, -0.01], dz: 0.06, pose: { bend: 0.62 } });
  const njMontadoPos = nj.position.clone();
  mt.remove(nj);
  const manosNjMoto = fotoManos(nj);
  ponerManos(manosNjLibre);
  // Grupo de vuelo del ninja (para el salto mortal): el muñeco cuelga 0.9 bajo su centro.
  const vuelo = new THREE.Group(); scene.add(vuelo);
  // Centro de la parrilla de la moto (placa de 0.4 x 0.42 en y 0.905, z -0.96,
  // escala 1.12): la caja queda apoyada encima, centrada, sin colgar atrás.
  // Auditor v4 (7.2 a 7.6): la caja (0.5 de ancho) era más ancha que la placa
  // de la moto (0.45) y en el caballito la esquina se salía por el borde.
  // Ahora una placa más grande (0.62 x 0.5) tapa la de la moto y la barandita
  // la rodea: la caja queda adentro, centrada, sin sobresalir.
  const RACK = new THREE.Vector3(0, (0.905 + 0.0175) * 1.12 + 0.01, -0.96 * 1.12);
  // Barandita baja alrededor de la parrilla: la caja cae adentro y se lee apoyada y sujeta.
  const cesta = at(new THREE.Group(), RACK.x, RACK.y, RACK.z); mq.add(cesta);
  const metalC = mat("#8d929c", { r: 0.35, m: 0.6 });
  cesta.add(at(mesh(G.box(0.62, 0.026, 0.5, 0.01), mat("#3a3d44", { r: 0.5, m: 0.3 })), 0, -0.013, 0));
  for (const s of [-1, 1]) {
    cesta.add(at(mesh(G.box(0.028, 0.075, 0.5, 0.012), metalC), s * 0.296, 0.035, 0));
    cesta.add(at(mesh(G.box(0.62, 0.075, 0.028, 0.012), metalC), 0, 0.035, s * 0.236));
    for (const z of [-1, 1]) cesta.add(at(mesh(G.cyl(0.016, 0.016, 0.1, 8), metalC), s * 0.296, 0.01, z * 0.236));
  }
  // Efectos.
  // Polvo del piso (sprites chicos y transparentes que se apagan en 9 cuadros).
  const polvoAt = polvoPiso(14, "#e9dcc8", 3312, { ancho: 0.75, alto: 0.12, tam: 0.2, opacidad: 0.55 }); scene.add(polvoAt);
  // «¡Puf!» de humo donde aparece el ninja: bolas gris claro, opacas mientras
  // crece (lo tapan entero cuando se hace visible) y que se abren, suben y se
  // apagan al deshacerse. update en update(t).
  const humo = new THREE.Group(); scene.add(humo);
  {
    const rh = prng(3399);
    const bola = (dx, dy, dz, rad) => { const b = mesh(G.sph(1, 20), new THREE.MeshStandardMaterial({ color: humo.children.length % 3 ? "#eef0f4" : "#d6d9e2", roughness: 1, transparent: true }), false); b.userData.d = [dx, dy, dz, rad, rh()]; humo.add(b); };
    bola(0, 1.0, 0.25, 0.85); bola(0.15, 1.9, 0.2, 0.6); bola(-0.3, 1.6, 0.45, 0.45); bola(0.5, 1.6, 0.45, 0.5); bola(0.6, 0.7, 0.4, 0.5);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2 + rh() * 0.3; bola(Math.cos(a) * (0.5 + rh() * 0.25), 0.3 + ((i * 7) % 18) / 18 * 1.6, Math.sin(a) * 0.4 + 0.3, 0.34 + rh() * 0.18); }
  }
  function ponerHumo(t) {
    // Crece (6 cuadros), se queda tapándolo y se deshace achicándose y
    // subiendo (sin volverse burbujas transparentes: se apaga solo al final).
    const kg = seg(t, TP0, TN1 + 0.02, E.out), kd = seg(t, TP1, TP2, E.lin);
    humo.visible = t > TP0 && kd < 1;
    if (!humo.visible) return;
    humo.children.forEach((b) => {
      const [dx, dy, dz, rad, f] = b.userData.d;
      b.position.set(NJ0 + 0.3 + dx * (0.25 + 0.75 * kg + 1.5 * kd), 0.5 + (dy - 0.5) * (0.3 + 0.7 * kg) + 0.6 * kd * (0.5 + f), dz * (0.3 + 0.7 * kg + 0.8 * kd));
      b.scale.setScalar(Math.max(0.001, rad * kg * (1 + 0.2 * kd) * Math.pow(1 - kd, 1.1 + 0.5 * f)));
      b.material.opacity = 1 - seg(kd, 0.55, 0.95, E.lin);
    });
  }
  const golpe = new THREE.Group(); scene.add(golpe);
  const estrella = mesh(estrellaGeo(10, 0.45, 1, 4), basico("#fff6c2"), false); estrella.renderOrder = 30; golpe.add(estrella);
  const paf = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: pafTex(), transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), false); paf.renderOrder = 31; scene.add(paf);
  const polvos = [6.94, 7.09, 7.24, 7.39, 7.54].map((tp, i) => { const d = polvoPiso(8, "#e2d0b4", 3320 + i, { ancho: 0.4, alto: 0.1, tam: 0.16, opacidad: 0.5, dir: -0.7 }); scene.add(d); d.userData.tp = tp; return d; });
  const hojasSeto = hojitas(12, 3330); scene.add(hojasSeto);
  const estelaM = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const estelaN = new THREE.MeshBasicMaterial({ color: DRC.naranja, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
  const estelas = [];
  // (Material propio: estelaM es también el de las líneas del aburrido y la
  // opacidad que se pone aquí no debe quedar pegada en otros cuadros.)
  const estelaB = estelaM.clone();
  for (let i = 0; i < 7; i++) { const e = mesh(new THREE.PlaneGeometry(1, i < 2 ? 0.05 : 0.03), i < 2 ? estelaN : estelaB, false); scene.add(e); e.userData.d = [0.25 + i * 0.22, (i % 3) * 0.12, 0.5 + r()]; estelas.push(e); }
  const lineasVuelo = [];
  for (let i = 0; i < 4; i++) { const e = mesh(new THREE.PlaneGeometry(1, 0.035), estelaM, false); scene.add(e); lineasVuelo.push(e); }

  // ---- Tiempos (voz).
  // Auditor v5 (5.067 a 5.133: caía como una columna negra estirada con los
  // pies dentro del asiento de la moto). Ahora aparece con un «¡puf!» de humo
  // (sonido 5.12): la nube crece desde TP0, tapa todo su cuerpo cuando se
  // hace visible (TN0) ya agachado en pose de aterrizaje y se deshace (TP1 a
  // TP2) mientras él se levanta.
  const TP0 = 4.96, TN0 = 5.1, TN1 = 5.12, TP1 = 5.22, TP2 = 5.5;
  const TSN0 = 5.28, TSN1 = 5.6;         // se acerca en puntitas (se queda atrás mientras el aburrido tira la caja)
  const TK0 = 5.6, TK = 5.92;            // carga la pierna (rodilla al pecho) y patea en «entregamos»
  const HOLD = 0.17, TKF = TK + HOLD;    // congelado cómico del impacto (¡PAF!): todo se queda quieto
  const TKR0 = 6.18, TKR1 = 6.38;        // la pierna sigue estirada después del congelado y vuelve (6 cuadros)
  const TY0 = 4.72, TY1 = 5.22;          // bostezo grande con «zzz» (boca abierta, ojos cerrados, brazo estirado)
  const TST0 = 5.3, TST1 = 5.5;          // el aburrido deja de caminar
  const TDIP = 5.26, TWH = 5.4, TPREP = 5.74; // se agacha, sube la caja con desgano y la echa atrás para tirarla por encima del hombro (sin mirar)
  const TT = TK;                          // la caja le salta de las manos por la patada
  const TC = 6.32;                       // atrapa la caja
  // Auditor v4: después de atraparla, se da la vuelta (180°, 6 cuadros) con
  // la caja en las manos para quedar de frente a la moto, la lanza hacia
  // adelante (cae en la parrilla antes de que él llegue) y salta con un
  // mortal adelante y medio giro hasta el asiento.
  // Auditor v5 (6.40 a 6.47: giraba 180° en 2 cuadros). La vuelta dura 7
  // cuadros con una curva casi pareja, con la caja en las manos; al final de
  // la vuelta la empuja con las dos manos (TEM0 a TBX) y la suelta en TBX;
  // después salta (TJ0) y el mortal dura 8 cuadros.
  const TGI0 = TC + 0.01, TGI1 = TC + 0.24; // se da la vuelta (de mirar a +x a mirar a la moto, -x)
  const TEM0 = 6.4;                        // empieza a empujar la caja (ya casi de frente a la moto)
  const TJ0 = 6.55, TJ1 = 6.84;          // mortal hasta la moto (sale cuando la caja ya va en el aire)
  const TBX = 6.5, TBR = 6.74;           // suelta la caja (6.5): vuela con gravedad 7 cuadros y cae en la parrilla (sonido 6.74)
  const TW0 = 6.94, TW1 = 7.9;           // wheelie
  const TFALL = 7.9, TSETO = 8.24;       // el aburrido vuelve por la derecha y cae de cabeza en el seto (10 cuadros)
  // ---- Trayectos.
  // Aburrido: camina lento hacia +x y frena entre TST0 y TST1 (queda en x -0.108).
  const VG = 0.5, XG0 = -0.108 - VG * (TST0 + (TST1 - TST0) / 2 - 4.4);
  const sAb = (t) => t < TST0 ? t : t < TST1 ? TST0 + (t - TST0) - (t - TST0) ** 2 / (2 * (TST1 - TST0)) : TST0 + (TST1 - TST0) / 2;
  const xAb = (t) => XG0 + VG * (sAb(t) - 4.4);
  // Ninja: aterriza, se acerca en puntitas hasta NJA y, al cargar la pierna, da
  // un saltito hasta NJK (la pierna estirada llega justo al trasero).
  const NJ0 = -2.0, NJA = -1.62, NJK = -0.8;
  const xNj = (t) => t < TSN0 ? NJ0 : lerp(NJ0, NJA, seg(t, TSN0, TSN1, E.inOut)) + (NJK - NJA) * seg(t, TK0 + 0.04, TK - 0.03, E.inOut);
  // Vuelo del aburrido después del congelado: el centro del cuerpo hace un
  // arco a la derecha y hacia el fondo (se achica) y sale por el costado del
  // cuadro, dentro de la franja de la acción (no por arriba).
  const XAB0 = -0.108 + 0.1, YAB0 = 1.15, TILT0 = 0.15;
  const vueloAb = (a) => [XAB0 + 5.4 * a - 2.2 * a * a, YAB0 + 2.0 * a - 2.2 * a * a, 0.15 - 3.0 * a]; // sale disparado y frena un poco
  // Gira despacio al principio (los pies no barren hacia atrás, donde baja la
  // caja y está la pierna del ninja) y cada vez más rápido: una vuelta entera.
  const giroAb = (a) => TILT0 + 22 * Math.pow(Math.max(0, a), 2.5);
  const FIN_VUELO = 0.62;
  // Moto: avanza en la dirección en que mira (x y un poco hacia la cámara).
  // (Desde 7.45 acelera más: sale del cuadro antes de que vuelva el aburrido.)
  const dMoto = (t) => t < TW0 ? 0 : 0.5 * 7.2 * (t - TW0) ** 2 + 0.6 * (t - TW0) + 12 * Math.max(0, t - 7.45) ** 2;
  const xMoto = (t) => MX + dMoto(t) * Math.cos(YAW), zMoto = (t) => MZ + dMoto(t) * Math.sin(YAW);
  const wheelie = (t) => {
    if (t < TW0) return 0;
    const up = E.outBack(seg(t, TW0, TW0 + 0.28, E.lin)) * 0.5;
    return up + 0.04 * Math.sin((t - TW0) * 9) * seg(t, TW0 + 0.3, TW0 + 0.5);
  };
  // Salto mortal: centro de la bola (PIV sobre los pies) por puntos con su
  // segundo y vuelta entera (de cabeza en ~6.66, ya derecho en ~6.76). Los
  // puntos se fijan con la moto quieta (no se mueve hasta TW0).
  const PIV = 1.15;
  let KV = null;
  function vueloNj(t, out) {
    if (!KV) {
      mo.updateMatrixWorld(true);
      const S = mt.localToWorld(njMontadoPos.clone()); S.y += PIV;
      const x0 = xNj(TJ0), P = (x, y, z) => new THREE.Vector3(x, y, z);
      KV = [
        { t: TJ0, p: P(x0, PIV, 0), quieto: true },
        { t: TJ0 + 0.06, p: P(x0 - 0.2, 2.0, S.z * 0.15) },
        { t: TJ0 + 0.115, p: P(x0 - 0.55, 2.55, S.z * 0.4) },
        { t: TJ0 + 0.165, p: P(S.x + 0.55, 2.55, S.z * 0.75) },
        { t: TJ0 + 0.215, p: P(S.x + 0.14, 2.22, S.z) },
        // (Baja al asiento un poco desde adelante: la cadera no roza la caja que ya está en la parrilla.)
        { t: TJ0 + 0.26, p: P(S.x + 0.06, S.y + 0.32, S.z) },
        { t: TJ1, p: S },
      ];
    }
    return hermite(KV, clamp(t, TJ0, TJ1), out);
  }
  // (Curva casi pareja: la vuelta entera dura unos 8 cuadros, no 3.)
  const parejo = (k) => 0.55 * k + 0.45 * E.inOutSine(k);
  const giroNj = (t) => PI * 2 * seg((t - TJ0) / (TJ1 - TJ0), 0.0, 0.92, parejo);
  // Velocidad de la cabeza (mundo) en el mortal: la del centro más el giro.
  const _va = new THREE.Vector3(), _vb = new THREE.Vector3();
  function velCabezaNj(t, out) {
    const h = 0.004;
    vueloNj(t + h, _va); vueloNj(t - h, _vb);
    out.copy(_va).sub(_vb).divideScalar(2 * h);
    const w = (giroNj(t + h) - giroNj(t - h)) / (2 * h), g = giroNj(t), HO = 1.8 - PIV;
    const rx = -HO * Math.sin(g), ry = HO * Math.cos(g);
    return out.add(_va.set(-w * ry, w * rx, 0));
  }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), qtmp = new THREE.Quaternion();
  // Coloca el árbol completo para un segundo t (personajes, moto, caja).
  const pies = new THREE.Box3();
  function apoyar(m, y = 0.0) {
    m.updateMatrixWorld(true);
    let ymin = Infinity;
    for (const s of [-1, 1]) { pies.setFromObject(m.userData.legs[s].knee.children[1], true); ymin = Math.min(ymin, pies.min.y); }
    m.position.y += y + 0.003 - ymin;
  }
  // Giro de los brazos y la caja juntos alrededor del eje de los hombros
  // (espalda, y 0.6): como la rotación x del hombro es la de afuera, las dos
  // manos giran con la caja sin separarse de sus costados.
  const EJE_HOMBRO = new THREE.Vector3(0, 0.6, 0), qX = new THREE.Quaternion(), X1 = new THREE.Vector3(1, 0, 0);
  let giroCajaAb = 0;
  function ponerAburrido(t) {
    ab.visible = true;
    UA.bostezo(0);
    if (t < TK) {
      // Camina lento, encorvado, con la caja; suspira. Frena, se agacha un
      // poco, sube la caja con desgano y, con los ojos cerrados y sin mirar,
      // se prepara para tirarla atrás por encima del hombro (5.5 a 5.9): la
      // patada (TK) lo interrumpe y la caja le salta de las manos por el golpe.
      // Paso lento arrastrando los pies (un paso cada 0.39 m).
      const ph = (xAb(t) - XG0) / 0.78;
      const w = UA.paso(ph + 0.1, 1 - seg(t, TST0, TST1 + 0.05, E.lin));
      // Bostezo grande (TY0 a TY1): echa la cabeza atrás, cierra los ojos,
      // abre la boca y estira los brazos adelante con la caja (las dos manos
      // siguen en la caja: brazos y caja giran juntos alrededor de los hombros).
      const kY = key(t, [[TY0, 0], [TY0 + 0.22, 1], [TY1 - 0.2, 1], [TY1, 0]]);
      const kBr = key(t, [[TY0 + 0.01, 0], [TY0 + 0.24, 1], [TY1 - 0.21, 1], [TY1 + 0.01, 0]]);
      ab.position.set(xAb(t), 0, 0.15); ab.rotation.set(0, PI / 2, 0); ab.scale.setScalar(1);
      const suspiro = Math.max(0, Math.sin((t - 4.5) * 2.2)) ** 2;
      const kd = seg(t, TDIP, TWH, E.inOut);   // se agacha un poco
      const ku = seg(t, TWH, TPREP, E.inOut);  // sube la caja adelante, flojo
      const kb = seg(t, TPREP, TK, E.in);      // la echa hacia atrás para el tiro
      // La caja sube adelante con los brazos (giro alrededor de los hombros)
      // hasta el pecho y empieza el impulso hacia arriba: no llega a la cara
      // ni a la visera.
      // (Sin echar la espalda atrás: su cabeza no se acerca a la del ninja.)
      const bend = (pAbCarga.bend ?? 0) + 0.12 * kd * (1 - ku) - 0.06 * ku;
      giroCajaAb = 0.22 * kd * (1 - ku) - 0.5 * ku - 0.18 * kb - 0.3 * kBr;
      // Gira el torso hacia su hombro izquierdo (el de la cámara): la caja va
      // al costado, a la altura del hombro, lista para tirarla atrás. La
      // cabeza no gira con el torso (mira igual, con los ojos cerrados).
      const twist = -(0.55 * ku + 0.5 * kb);
      const brazos = { shLx: (pAbCarga.shLx ?? 0) + giroCajaAb, shRx: (pAbCarga.shRx ?? 0) + giroCajaAb };
      ponerManos(manosAbCarga);
      const cierra = seg(t, TDIP, TWH); // ojos cerrados: ni mira dónde la tira
      const dob = 0.25 * kd * (1 - ku);
      ab.pose({ ...pAbCarga, ...brazos, bend: bend - 0.07 * kY, hipL: w.hipL, hipR: w.hipR, knL: w.knL + dob, knR: w.knR + dob, y: w.y - 0.16 * dob,
        twist, nod: 0.12 + 0.05 * suspiro + 0.02 * Math.sin(ph * PI * 2) - 0.1 * ku - 0.08 * kb - 0.36 * kY, look: -0.5 + 0.05 * Math.sin(t * 1.3) - 0.85 * twist - 0.22 * kY, cock: 0.08 + 0.06 * ku - 0.06 * kY,
        lean: w.lean, blink: Math.max(UA.cara.blink + 0.08 * suspiro + 0.45 * cierra, kY, blinkAt(t + 0.7, 1) * (1 - kY)), brow: UA.cara.brow - 0.01 * suspiro + 0.05 * kY,
        smile: UA.cara.smile - 0.15 * ku, smileW: UA.cara.smileW + 0.1 * ku });
      UA.bostezo(kY);
      respirar(pechoAb, t, 2.6, 0.02 + 0.015 * suspiro + 0.03 * kY);
      apoyar(ab, 0);
    } else if (t < TKF) {
      // ¡PAF! Congelado cómico: queda en el aire con los pies despegados,
      // arqueado (el trasero adelante), brazos atrás, ojos enormes; vibra.
      const k = (t - TK) / HOLD, vib = 0.012 * Math.sin((t - TK) * 120) * (1 - 0.5 * k);
      const th = TILT0;
      ab.rotation.set(0, PI / 2, 0);
      ab.position.set(XAB0 + 0.06 * k + vib - 1.1 * Math.sin(th), YAB0 - 1.1 * Math.cos(th) + 0.02 * k, 0.15);
      const sq = seg(t, TK, TK + 0.05, E.out);
      ab.scale.set(1 + 0.08 * sq, 1 + 0.04 * sq, 1 - 0.16 * sq);
      ponerManos(manosAbCarga);
      // (Arqueado sobre todo en la cadera: la cabeza no se va hacia el ninja.)
      ab.pose({ tilt: th + 0.1 * sq, bend: -0.24 * sq, twist: -1.05, hipL: 0.35, hipR: 0.55, knL: 0.5, knR: 0.75, shLx: 0.9 * sq, shRx: 1.1 * sq, shLz: 0.5 + 0.55 * sq, shRz: 0.5 + 0.55 * sq, elL: -0.4, elR: -0.4,
        nod: -0.12 * sq, look: -0.55 + 0.9, blink: 0, brow: 0.07, smile: 1.5, smileW: 0.5 });
    } else if (t < TFALL) {
      // ¡Vuela! Gira como rueda alrededor del centro del cuerpo (1.1 sobre los
      // pies), de cabeza hacia adelante (la patada fue en el trasero), en un
      // arco a la derecha que se ve entero y sale por el costado del cuadro.
      const a = t - TKF, th = giroAb(a), [cx, cy, cz] = vueloAb(a);
      ab.position.set(cx - 1.1 * Math.sin(th), cy - 1.1 * Math.cos(th), cz);
      ab.rotation.set(0, PI / 2, 0);
      const st = Math.exp(-a * 9);
      ab.scale.set(1 - 0.12 * st, 1 + 0.2 * st, 1 - 0.12 * st);
      ponerManos(manosAbCarga);
      const fl = Math.sin(a * 30);
      // Al salir disparado los brazos quedan atrás (lejos de la caja que baja
      // hacia el ninja); después los agita arriba.
      const ag = seg(a, 0.16, 0.3, E.inOut);
      // (El torso, girado hacia la cámara desde el tiro, vuelve al salir volando.)
      const tw = -1.05 * (1 - seg(a, 0, 0.12, E.inOut));
      ab.pose({ tilt: th, lean: 0.2 * Math.sin(a * 7), twist: tw, hipL: -0.9 + 0.5 * fl, hipR: 0.4 - 0.5 * fl, knL: 0.9, knR: 0.6,
        shLx: lerp(0.9, -2.6 + 0.4 * fl, ag), shRx: lerp(1.0, -2.4 - 0.4 * fl, ag), shLz: lerp(0.45, 0.9, ag), shRz: lerp(0.45, 0.9, ag), elL: -0.3, elR: -0.3, nod: -0.25, look: -0.5 - 0.85 * tw,
        blink: 0, brow: 0.05, smile: 1.6, smileW: 0.55 });
      ab.visible = a < FIN_VUELO;
    } else {
      // Vuelve cayendo por la derecha (debajo de los titulares), de cabeza en
      // el seto en TSETO, y patalea con las suelas hacia arriba hasta el corte.
      // Auditor v4: giraba 90° por cuadro. Ahora la caída dura 10 cuadros: el
      // centro del cuerpo (1.1 sobre los pies) entra desde fuera del cuadro en
      // un arco con gravedad que termina vertical sobre el seto, y el cuerpo
      // gira parejo (unos 11° por cuadro) de acostado (cabeza a la izquierda)
      // a cabeza abajo, ya derecho antes de entrar en la copa.
      const a = clamp((t - TFALL) / (TSETO - TFALL)), sA = a * (TSETO - TFALL);
      // (Un poco detrás del centro del macetero: la gorra y los brazos no
      // asoman por la cara de adelante.)
      const fin = new THREE.Vector3(XS, YPIES_SETO - 1.1, ZS - 0.24);
      const X0 = XS + 3.6, Y0 = 2.15, GF = 12, TF = TSETO - TFALL;
      const vyF = (fin.y - Y0 + 0.5 * GF * TF * TF) / TF;
      const cx = lerp(X0, fin.x, 1 - (1 - a) * (1 - a)), cy = Y0 + vyF * sA - 0.5 * GF * sA * sA;
      const phi = lerp(PI * 0.5, PI, seg(a, 0, 0.88, E.inOut));
      const tras = t - TSETO;
      const sacude = tras > 0 ? Math.exp(-tras * 5) : 0;
      // Al entrar se hunde un poco y rebota; después se mece mientras patalea.
      const hunde = tras > 0 ? -0.09 * Math.sin(Math.min(tras / 0.22, 1) * PI) : 0;
      const mece = tras > 0 ? 0.06 * Math.sin(tras * 14) * (0.4 + 0.6 * sacude) : 0;
      // De perfil (mira a +x y gira alrededor de z, de espaldas hacia el
      // seto): la visera y la nariz quedan a lo ancho del macetero, adentro.
      ab.rotation.set(0, PI / 2, phi + mece, "ZYX");
      ab.position.set(cx + 1.1 * Math.sin(phi + mece), cy + hunde - 1.1 * Math.cos(phi + mece), fin.z);
      // Aplastón suave al entrar (sube y baja en 6 cuadros, sin saltar).
      const sq = tras > 0 ? Math.sin(Math.min(tras / 0.2, 1) * PI) : 0;
      ab.scale.set(1 + 0.06 * sq, 1 - 0.08 * sq, 1 + 0.06 * sq);
      ponerManos(manosAbCarga);
      // Patalea desde que cae (más fuerte después de entrar en el seto).
      const ampP = 0.6 + 0.4 * clamp(tras / 0.2);
      const pat = ampP * Math.sin(tras * 19), pat2 = ampP * Math.sin(tras * 19 + 1.7);
      ab.pose({ hipL: 0.55 * pat, hipR: -0.55 * pat2, knL: 0.55 + 0.45 * pat, knR: 0.55 - 0.45 * pat2, hipzL: 0.32, hipzR: 0.32,
        shLx: -3.0, shRx: -3.0, shLz: -0.04, shRz: -0.04, elL: -0.1, elR: -0.1, blink: 0, smile: 1.4, smileW: 0.6 });
      ab.visible = true;
    }
  }
  // ---- Después del congelado (TKF a TJ0): pose del ninja por fotogramas
  // clave (ningún cambio en menos de 6 cuadros). Parte de la patada aguantada.
  const KICK = { tilt: -0.34, bend: 0, hipL: -1.38, knL: 0.04, hipR: 0.1, knR: 0.3, shLx: 0.55, shRx: -1.35, shLy: 0, shRy: 0, shLz: 0.7, shRz: 0.5, elL: -0.35, elR: -0.5 };
  const BRAZOS = ["shLx", "shRx", "shLy", "shRy", "shLz", "shRz", "elL", "elR"];
  const brazoDe = (p, n) => p[n] ?? (n.startsWith("el") ? -0.15 : n.endsWith("z") ? 0.12 : 0);
  // Mirada: de perfil hasta que tiene la caja; después a la cámara (pícaro)
  // durante el salto; en el asiento mira adelante.
  const ryNj = (t) => lerp(PI / 2, -PI / 2, seg(t, TGI0, TGI1, parejo));
  // (look negativo gira la cabeza hacia la cámara cuando mira a +x; mirando a
  // -x es al revés: -0.22·ry la deja siempre un poco hacia la cámara.)
  const lookNj = (t) => -0.22 * ryNj(t) * seg(t, TC + 0.02, TC + 0.22);
  function poseAtrapa(t) {
    const kb = seg(t, TKF + 0.01, TC - 0.02); // brazos de la guardia a la pose de cargar (7 cuadros)
    const dip = seg(t, TJ0 - 0.2, TJ0);         // se agacha para el salto
    // Dos pasitos mientras se da la vuelta (las rodillas suben por turno).
    const ug = seg(t, TGI0, TGI1, E.lin), pasoL = Math.max(0, Math.sin(ug * PI * 2)), pasoR = Math.max(0, -Math.sin(ug * PI * 2));
    // (Desde TEM0 empuja la caja hacia la moto con las dos manos y la suelta en TBX.)
    const p = Object.fromEntries(BRAZOS.map((n) => [n, lerp(lerp(KICK[n], brazoDe(pNjCarga, n), kb), brazoDe(pNjEmpuja, n), kEmpuje(t))]));
    // Las manos esperan un poco abiertas (la caja entra entre ellas sin
    // rozar los antebrazos) y se cierran sobre la caja al atraparla.
    const abre = key(t, [[TKF + 0.05, 0], [TKF + 0.2, 1], [TC - 0.03, 1], [TC + 0.15, 0]]);
    p.shLz += 0.13 * abre; p.shRz += 0.13 * abre;
    // (Sin doblar la espalda: la caja va con el cuerpo y el pecho la rozaba;
    // para agacharse inclina el cuerpo entero.)
    return { ...p,
      y: -0.07 * dip,
      tilt: key(t, [[TKF + 0.04, KICK.tilt], [TKR1 - 0.02, 0]]) + 0.08 * dip,
      bend: 0,
      hipL: key(t, [[TKR0, KICK.hipL], [TKR1, -0.25]]) - 0.3 * dip - 0.35 * pasoL,
      knL: key(t, [[TKR0, KICK.knL], [TKR0 + 0.12, 0.8], [TKR1 + 0.04, 0.45]]) + 0.55 * dip + 0.5 * pasoL,
      hipR: lerp(KICK.hipR, 0.15, seg(t, TKR0, TKR1)) - 0.3 * dip - 0.35 * pasoR,
      knR: lerp(KICK.knR, 0.35, seg(t, TKR0, TKR1)) + 0.55 * dip + 0.5 * pasoR,
      nod: key(t, [[TKF, 0.06], [TKF + 0.17, -0.28], [TC + 0.13, 0.12]]),
      look: lookNj(t), brow: key(t, [[TKF, -0.07], [TKF + 0.2, 0.04]]), cock: 0 };
  }
  // Colas de la cinta: guarda la pose que dejó una función y mezcla hacia la
  // que deja la siguiente (k 0 = la guardada, 1 = la nueva).
  const _colQ = [], _colR = [];
  const colasGuardar = () => nj.userData.cintas.forEach((c, i) => { _colQ[i] = c.quaternion.clone(); _colR[i] = c.userData.tramos.map((s3) => s3.rotation.x); });
  const colasMezclar = (k) => nj.userData.cintas.forEach((c, i) => {
    c.quaternion.slerpQuaternions(_colQ[i], c.quaternion.clone(), k);
    c.userData.tramos.forEach((s3, j) => { s3.rotation.x = lerp(_colR[i][j], s3.rotation.x, k); });
  });
  // Aterrizaje de superhéroe (rodilla abajo y un puño al piso): así aparece
  // dentro del humo; se levanta mientras el humo se deshace.
  function poseAgachado(t) {
    const agach = 1 - seg(t, TP1 - 0.04, TSN0 + 0.1, E.inOut);
    return { y: -0.42 * agach, bend: 0.55 * agach, hipL: -1.2 * agach, knL: 2.0 * agach, hipR: 0.4 * agach, knR: 1.3 * agach, shRx: -0.6 * agach, shRz: 0.15, elR: -0.3, shLx: 0.5 * agach, shLz: 0.12 + 0.78 * agach, elL: -0.15 - 0.45 * agach,
      nod: -0.25 * agach + 0.1, look: -0.85 * seg(t, TP1, TSN0 + 0.06, E.out), brow: 0.03 - 0.06 * seg(t, TP1, TSN0, E.out), twist: -0.2 * seg(t, TP1, TSN0, E.out) };
  }
  // En puntitas: rodillas altas, manos como garras delante del pecho (lejos
  // de la máscara), mirada pícara a la cámara.
  function posePuntitas(t) {
    const k = (t - TSN0) / (TSN1 - TSN0), ph = clamp(k) * 2;
    const L = Math.max(0, Math.sin(ph * PI)), Rg = Math.max(0, -Math.sin(ph * PI));
    return { y: 0.04 + 0.08 * Math.abs(Math.sin(ph * PI)), bend: 0.14, hipL: -1.3 * L + 0.2 * Rg, knL: 1.7 * L, hipR: -1.3 * Rg + 0.2 * L, knR: 1.7 * Rg,
      shLx: -1.3, shRx: -1.22, shLz: 0.42, shRz: 0.42, elL: -1.2, elR: -1.15, nod: 0.05, look: -0.7 + 0.25 * seg(t, TSN1 - 0.1, TK0), twist: -0.15, brow: -0.04, cock: 0.12 };
  }
  // Patada con la pierna de adelante (la izquierda, del lado de la cámara):
  // rodilla al pecho e inclinado atrás, la estira en el trasero en TK, la
  // aguanta estirada en el congelado (se ve entera en silueta sobre el piso).
  function posePatada(t) {
        const kw = seg(t, TK0, TK - 0.08, E.inOut), kk = seg(t, TK - 0.08, TK, E.out);
        const vuelve = seg(t, TKR0, TKR1, E.inOut);
        const lev = seg(t, TKF + 0.02, TKF + 0.14, E.out); // después del golpe sube los brazos a buscar la caja
        const pierna = { hipL: lerp(lerp(0, -1.75, kw), -1.38, kk), knL: lerp(lerp(0.15, 2.15, kw), 0.04, kk) };
        return { tilt: (-0.2 * kw - 0.14 * kk) * (1 - vuelve), bend: (0.06 - 0.06 * kk) * (1 - vuelve) + 0.1 * vuelve,
          hipL: lerp(pierna.hipL, -0.25, vuelve), knL: lerp(pierna.knL, 0.45, vuelve), hipR: lerp(0.1, 0.15, vuelve), knR: lerp(0.3, 0.35, vuelve),
          // Guardia (puños delante del pecho, lejos de la máscara); al patear el brazo de adelante va atrás y el otro adelante.
          shLx: lerp(lerp(-1.15, 0.55, kk), -1.9, lev), shRx: lerp(lerp(-1.1, -1.35, kk), -1.9, lev), shLz: lerp(lerp(0.42, 0.7, kk), 0.25, lev), shRz: lerp(lerp(0.42, 0.5, kk), 0.25, lev),
          elL: lerp(lerp(-1.25, -0.35, kk), -0.5, lev), elR: lerp(lerp(-1.2, -0.5, kk), -0.5, lev),
          nod: lerp(0.06, -0.4, lev), look: -0.2 * (1 - kk), brow: lerp(-0.07, 0.04, lev), cock: 0 };
  }
  let P0 = null, OFF0 = 0; // pose y altura del ninja justo antes de saltar (se fijan al armar)
  function ponerNinja(t) {
    const brillo = blinkAt(t + 2.3, 4);
    nj.visible = t > TN0 - 0.02;
    if (t < TJ0) {
      // En el piso (o cayendo del cielo) mirando hacia +x; después de
      // atrapar la caja se da la vuelta hacia la moto (pasando de frente a la cámara).
      if (nj.parent !== scene) scene.add(nj);
      nj.rotation.set(0, ryNj(t), 0); nj.scale.setScalar(1);
      let y = 0, p;
      if (t < TKF) {
        // Cada tramo es su propia pose y pasan de una a otra en 4 a 6
        // cuadros (antes cambiaban de golpe en TSN0 y en TK0).
        p = poseAgachado(t);
        if (t > TSN0 - 0.08) p = mezclarPose(p, posePuntitas(t), seg(t, TSN0 - 0.06, TSN0 + 0.12));
        if (t > TK0 - 0.06) p = mezclarPose(p, posePatada(t), seg(t, TK0 - 0.04, TK0 + 0.1));
      } else {
        // Auditor v4 (6.21 a 6.25: «gira 180° en un cuadro y la caja pasa
        // del aire a sus manos»). Después del congelado todo cambia por
        // fotogramas clave de 6 cuadros o más (poseAtrapa): la pierna sigue
        // estirada hasta 6.18 y vuelve, el cuerpo se endereza, los brazos
        // pasan de la guardia a la pose de cargar y esperan, la cabeza sigue a
        // la caja (arriba y después abajo), la caja baja a las manos en TC, los
        // dedos se cierran sobre ella y se agacha para saltar.
        p = poseAtrapa(t);
      }
      if (t < TKF) ponerManos(manosNjLibre);
      else if (t < TBX) mezclarManos(manosNjLibre, manosNjCarga, seg(t, TC - 0.06, TC + 0.04));
      else mezclarManos(manosNjCarga, manosNjMoto, seg(t, TBX, TBX + 0.2));
      nj.position.set(xNj(t), y, 0.0);
      const feliz = key(t, [[TN1 + 0.1, 0], [TSN0, 1], [TSN0 + 0.08, 0.85], [TK0, 0.85], [TK0 + 0.2, 0.3], [TKF, 0.3], [TKF + 0.2, 0.2], [TC, 0.2], [TC + 0.2, 0.95]]);
      nj.userData.ojosFelices(feliz);
      nj.pose({ ...p, blink: Math.max(brillo, feliz > 0.5 ? 0.08 : 0) });
      apoyar(nj, 0);
      // Viento en las colas sin saltos (antes cambiaba de golpe en TSN0 y TK0).
      nj.userData.viento(key(t, [[TN1, 0.45], [TN1 + 0.25, 0.1], [TSN0 + 0.12, 0.35], [TK - 0.1, 0.35], [TK + 0.1, 0.5], [TKF, 0.5]]), t);
      // Al mirar arriba para atrapar la caja, las colas cuelgan con la
      // gravedad (con la cabeza inclinada, «atrás» quedaba hacia arriba):
      // pasan de una pose a la otra en 8 cuadros.
      if (t > TKF) { nj.updateMatrixWorld(true); colasGuardar(); nj.userData.estela(tmp2.set(0, 0, 0), t, 0, 0); colasMezclar(seg(t, TKF, TKF + 0.27)); }
    } else if (t < TJ1) {
      // Mortal hacia la moto con medio giro hasta el asiento (la caja ya va
      // volando delante de él; los brazos van al manubrio).
      // El centro de la bola (PIV sobre los pies) sigue una curva por puntos:
      // sube casi en su sitio, da la vuelta de cabeza alto y por delante de la
      // moto (encogido: la bola mide ~1.3), cruza por encima del manubrio ya
      // derecho y baja al asiento. Nunca toca la moto (sonda: drc-fix3-c1).
      if (nj.parent !== vuelo) vuelo.add(nj);
      const k = (t - TJ0) / (TJ1 - TJ0);
      vueloNj(t, tmp);
      vuelo.position.copy(tmp);
      vuelo.rotation.set(0, 0, giroNj(t));
      const ke = E.inOut(k);
      // Encogido desde el despegue hasta que está derecho sobre el asiento;
      // las rodillas se abren (a horcajadas) y estira las piernas al bajar.
      // Se encoge desde la pose agachada de antes del salto (P0) en 4 cuadros
      // y se estira al llegar al asiento.
      const tuckIn = seg(k, 0, 0.42, E.inOut), suelta = 1 - seg(k, 0.72, 0.97, E.inOut), tuck = tuckIn * suelta;
      const enc = (n, v) => lerp(P0[n] ?? 0, v, tuckIn) * suelta;
      // Gira de a poco hacia donde mira la moto (llega al asiento sin salto de
      // giro); el giro es alrededor del centro de la bola (adelante y arriba
      // de la cadera cuando está encogido).
      // Medio giro en el aire: de mirar a la moto (-x) a mirar adelante con
      // ella (+x), pasando de frente a la cámara.
      const ry = lerp(-PI / 2, PI / 2 - YAW, seg(k, 0.1, 0.9, E.inOutSine));
      nj.position.set(-0.39 * tuck * Math.sin(ry), -PIV - 0.13 * tuck + OFF0 * (1 - seg(k, 0, 0.35)), -0.39 * tuck * Math.cos(ry)); nj.rotation.set(0, ry, 0); nj.scale.setScalar(1);
      const pm = pNjMoto;
      const mez = (a, b) => lerp(a ?? 0, b ?? 0, seg(k, 0.72, 1, E.inOut));
      const abre = seg(k, 0.35, 0.6, E.inOut);
      nj.pose({ y: enc("y", 0), tilt: enc("tilt", 0), bend: mez(enc("bend", 0.62), pm.bend), hipL: mez(enc("hipL", -2.15), pm.hipL), hipR: mez(enc("hipR", -2.15), pm.hipR), knL: mez(enc("knL", 2.45), pm.knL), knR: mez(enc("knR", 2.45), pm.knR),
        hipzL: mez(0.45 * abre, pm.hipzL), hipzR: mez(0.45 * abre, pm.hipzR),
        // Brazos: sueltan la caja y abrazan las rodillas; al final van al manubrio.
        ...Object.fromEntries(["shLx", "shRx", "shLy", "shRy", "shLz", "shRz", "elL", "elR"].map((n) => {
          const a0 = pNjCarga[n] ?? (n.startsWith("el") ? -0.15 : n.endsWith("z") ? 0.12 : 0);
          // (Termina el empujón y va al manubrio en 8 cuadros.)
          return [n, lerp(lerp(a0, brazoDe(pNjEmpuja, n), kEmpuje(t)), pm[n] ?? 0, seg(t, TJ0 + 0.04, TJ1, E.inOut))];
        })),
        nod: mez(enc("nod", -0.3), (pm.nod ?? 0) + 0.04 * Math.sin(t * 3)), look: lerp(-0.22 * ry, -0.15, seg(k, 0.8, 1)), blink: brillo, brow: lerp(0.04, 0.05, k) });
      mezclarManos(manosNjCarga, manosNjMoto, seg(t, TBX, TBX + 0.2));
      nj.userData.ojosFelices(0.95 * seg(t, TC, TC + 0.2));
      nj.updateMatrixWorld(true);
      // Las colas pasan de colgar a ir detrás de la cabeza en 5 cuadros.
      nj.userData.estela(velCabezaNj(t, tmp2).multiplyScalar(seg(t, TJ0, TJ0 + 0.16)), t, seg(k, 0.8, 1), 0.4);
    } else {
      // Montado: se sacude al caer en el asiento y arranca en wheelie.
      if (nj.parent !== mt) mt.add(nj);
      nj.position.copy(njMontadoPos); nj.rotation.set(0, 0, 0); nj.scale.setScalar(1);
      ponerManos(manosNjMoto);
      const a = t - TJ1, rebote = 0.04 * Math.sin(a * 22) * Math.exp(-a * 9);
      nj.position.y -= rebote;
      const pm = pNjMoto;
      nj.pose({ ...pm, nod: (pm.nod ?? 0) + 0.04 * Math.sin(t * 3) - 0.08 * seg(t, TW0, TW0 + 0.3) * (1 - seg(t, 7.5, 7.8)), look: -0.35 * seg(t, TJ1, TJ1 + 0.2) * (1 - seg(t, TW0 + 0.4, TW0 + 0.7)) - 0.15,
        blink: brillo, brow: 0.05 - 0.07 * seg(t, TW0 - 0.1, TW0 + 0.1), cock: 0.06 * seg(t, TJ1, TJ1 + 0.2) });
      nj.userData.ojosFelices(0.95);
      nj.updateMatrixWorld(true);
      nj.userData.estela(tmp2.set(0, 0, 0), t, 1, 0.4); colasGuardar();
      nj.userData.viento(0.4 + 0.6 * seg(t, TW0, TW0 + 0.5), t); colasMezclar(seg(t, TJ1, TJ1 + 0.2));
    }
    respirar(pechoNj, t, 2.3, 0.018, 0.3);
  }
  function ponerMoto(t) {
    mo.position.set(xMoto(t), 0, zMoto(t));
    mt.userData.rodar(dMoto(t));
    mp.rotation.x = -wheelie(t);
    // Se hunde al recibir al ninja.
    const a = t - TJ1, carga = t > TJ1 ? 0.035 * Math.sin(Math.min(a * 14, PI)) * Math.exp(-a * 3) : 0;
    mq.position.y = -carga;
  }
  // Trayecto de la caja tirada: curva de Hermite por puntos con su segundo
  // (velocidades por diferencias; las de los puntos marcados con «quieto» se
  // achican para que la caja casi se detenga en el congelado).
  function hermite(K, t, out) {
    let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
    const A = K[i], B = K[i + 1], h = B.t - A.t, s = clamp((t - A.t) / h);
    const vel = (j) => { const a = K[Math.max(0, j - 1)], b = K[Math.min(K.length - 1, j + 1)]; return b.p.clone().sub(a.p).divideScalar(b.t - a.t).multiplyScalar(K[j].quieto ? 0.12 : 1); };
    const mA = vel(i), mB = vel(i + 1);
    const s2 = s * s, s3 = s2 * s;
    return out.copy(A.p).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(mA, (s3 - 2 * s2 + s) * h).addScaledVector(B.p, -2 * s3 + 3 * s2).addScaledVector(mB, (s3 - s2) * h);
  }
  let KAB = null;
  function ponerCaja(t) {
    if (t < TT) {
      // En las manos del aburrido (hija de la espalda: se mueve con el latigazo
      // y gira con los brazos alrededor del eje de los hombros).
      if (cj.parent !== ab.userData.spine) ab.userData.spine.add(cj);
      qX.setFromAxisAngle(X1, giroCajaAb);
      cj.position.copy(cjEnAb.p).sub(EJE_HOMBRO).applyQuaternion(qX).add(EJE_HOMBRO);
      cj.quaternion.copy(qX).multiply(cjEnAb.q); cj.scale.setScalar(1);
      return;
    }
    if (t < TC) {
      // El golpe se la saca de las manos: en el congelado apenas se despega,
      // después sube dando una vuelta hacia atrás por encima de donde estaba
      // su cabeza (él ya sale volando) y baja por delante del ninja a sus manos.
      if (cj.parent !== scene) scene.add(cj);
      // Da una vuelta en el plano de la pantalla y llega a las manos ya con la
      // orientación con que el ninja la carga (sin girar de golpe en TC).
      const k = clamp(tVuelo(t) / tVuelo(TC)), e = E.inOut(k);
      cj.quaternion.slerpQuaternions(qIni, qFin, e).premultiply(qtmp.setFromAxisAngle(EJE_Z, -PI * 2 * (1 - e)));
      // En el congelado apenas se despega (Hermite «quieto»); después vuela
      // con gravedad en arco hasta las manos del ninja.
      if (t < TKF) hermite(KAB, t, tmp); else atrapada(t, tmp);
      tmp.y -= CJ.alto / 2;
      enCentro(cj, tmp, CJ.alto);
      cj.scale.setScalar(1);
      return;
    }
    if (t < TBX) {
      if (cj.parent !== nj.userData.body) nj.userData.body.add(cj);
      cj.position.copy(cjEnNinja.p).lerp(cjEnEmpuje, kEmpuje(t)); cj.quaternion.copy(cjEnNinja.q); cj.scale.setScalar(1);
      return;
    }
    if (t < TBR) {
      // Auditor v4: se quedaba quieta en el aire 0.3 s y bajaba despacio.
      // Ahora, ya de frente a la moto, la lanza hacia adelante: vuela con
      // gravedad (parábola) desde sus manos, pasa por encima del manubrio y
      // del asiento por debajo de él (que va alto en el mortal) y cae en la
      // parrilla en TBR, antes de que él se siente (sonda: sin tocarlo).
      if (cj.parent !== scene) scene.add(cj);
      const k = (t - TBX) / (TBR - TBX);
      tiro(t, tmp);
      // De la orientación con que la tenía en las manos a la de la parrilla
      // (con un pequeño vuelco en el aire).
      cj.quaternion.slerpQuaternions(qTiro, qRack, E.inOut(k)).premultiply(qtmp.setFromAxisAngle(EJE_Z, 0.35 * Math.sin(PI * k)));
      enCentro(cj, tmp.setY(tmp.y - CJ.alto / 2), CJ.alto);
      cj.scale.setScalar(1);
      return;
    }
    if (cj.parent !== mq) mq.add(cj);
    // En la parrilla: se aplasta un poco y vuelve (6 cuadros) y da un saltito.
    const a = t - TBR, sq = Math.sin(Math.min(a / 0.2, 1) * PI) * Math.exp(-a * 4);
    cj.position.copy(RACK); cj.position.y += Math.sin(Math.min(Math.max(0, a - 0.06) / 0.2, 1) * PI) * 0.035;
    cj.rotation.set(0, PI, 0); // (la etiqueta mira atrás: así llega sin dar media vuelta)
    cj.scale.set(1 + 0.07 * sq, 1 - 0.1 * sq, 1 + 0.07 * sq);
  }
  // Puntos de la caja fijados al armar (deterministas): salida, llegada y tiro.
  // Tiempo de vuelo de la caja (casi quieta durante el congelado del impacto).
  const tVuelo = (t) => t < TKF ? 0.08 * (t - TK) : 0.08 * HOLD + (t - TKF);
  const EJE_Z = new THREE.Vector3(0, 0, 1);
  ponerMoto(TT);
  ponerAburrido(TT - 1e-4); ponerNinja(TT - 1e-4); ponerCaja(TT - 1e-4);
  scene.updateMatrixWorld(true);
  const cIni = cj.localToWorld(new THREE.Vector3(0, CJ.alto / 2, 0));
  const qIni = cj.getWorldQuaternion(new THREE.Quaternion());
  // Pose y altura del ninja justo antes del salto (el salto parte de ellas).
  P0 = poseAtrapa(TJ0 - 1e-4); ponerNinja(TJ0 - 1e-4); OFF0 = nj.position.y;
  ponerNinja(TC + 1e-4); ponerMoto(TC); ponerCaja(TC + 1e-4);
  scene.updateMatrixWorld(true);
  const cFin = cj.localToWorld(new THREE.Vector3(0, CJ.alto / 2, 0));
  const qFin = cj.getWorldQuaternion(new THREE.Quaternion());
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // Por el golpe salta de las manos hacia la cámara (en el congelado apenas
  // se despega, lejos de su pecho); cuando él sale volando a la derecha, la
  // caja sube en arco por delante del ninja (lejos de su cara) y baja
  // derecha a sus manos, que la esperan en la pose de cargar.
  KAB = [
    { t: TK, p: cIni.clone() },
    { t: TK + 0.035, p: V3(cIni.x + 0.14, cIni.y + 0.08, cIni.z + 0.4), quieto: true },
    { t: TKF, p: V3(cIni.x + 0.17, cIni.y + 0.16, cIni.z + 0.52), quieto: true },
    { t: TKF + 0.05, p: V3(cIni.x + 0.1, cIni.y + 0.3, cIni.z + 0.5) },
  ];
  // Arco con gravedad (g = 26) desde donde quedó en el congelado hasta las
  // manos (llega en TC desde arriba y adelante).
  const PKF = KAB[2].p, GA = 26, TA = TC - TKF, VYA = (cFin.y - PKF.y + 0.5 * GA * TA * TA) / TA;
  function atrapada(t, out) {
    const s2 = clamp(t - TKF, 0, TA), u = s2 / TA, ux = 1 - (1 - u) * (1 - u) * (1 - 0.6 * u);
    return out.set(lerp(PKF.x, cFin.x, ux), PKF.y + VYA * s2 - 0.5 * GA * s2 * s2, lerp(PKF.z, cFin.z, ux));
  }
  ponerNinja(TBX - 1e-4); ponerMoto(TBX); ponerCaja(TBX - 1e-4); scene.updateMatrixWorld(true);
  const cajaTiro = cj.localToWorld(new THREE.Vector3(0, CJ.alto / 2, 0));
  const qTiro = cj.getWorldQuaternion(new THREE.Quaternion());
  ponerMoto(TBR); mq.updateMatrixWorld(true);
  const qRack = mq.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI));
  const rackW = mq.localToWorld(RACK.clone()).add(V3(0, CJ.alto / 2, 0));
  // Tiro con gravedad hacia adelante (él ya mira a la moto): x pareja, y en
  // parábola (g = 50: arco corto y rápido que pasa por encima del asiento) y
  // z suave (sale derecho de entre las manos, sin rozarlas).
  const GT = 50, TT2 = TBR - TBX, VYT = (rackW.y - cajaTiro.y + 0.5 * GT * TT2 * TT2) / TT2;
  function tiro(t, out) {
    const s2 = clamp(t - TBX, 0, TT2), u = s2 / TT2;
    return out.set(lerp(cajaTiro.x, rackW.x, u), cajaTiro.y + VYT * s2 - 0.5 * GT * s2 * s2, lerp(cajaTiro.z, rackW.z, u * u * (3 - 2 * u)));
  }
  // Punto del pie de la patada en el impacto (para la estrella del golpe).
  ponerAburrido(TK); ponerNinja(TK); scene.updateMatrixWorld(true);
  const PIE_K = nj.userData.legs[-1].knee.children[1].getWorldPosition(new THREE.Vector3());

  function update(t) {
    ponerMoto(t);
    ponerAburrido(t);
    ponerNinja(t);
    ponerCaja(t);
    scene.updateMatrixWorld(true);
    // ---- Humo y polvo al aterrizar el ninja.
    polvoAt.position.set(NJ0, 0, 0.1); polvoAt.update(seg(t, TN1 - 0.01, TN1 + 0.3, E.lin));
    ponerHumo(t);
    // ---- Golpe: estrella blanca y «¡PAF!» donde el pie toca el trasero.
    // Dura todo el congelado (TK a TKF) y se apaga cuando el aburrido sale volando.
    const kg = seg(t, TK - 0.01, TK + 0.04, E.out), fg = 1 - seg(t, TKF, TKF + 0.1, E.lin);
    golpe.position.set(PIE_K.x + 0.12, PIE_K.y + 0.05, PIE_K.z + 0.35);
    golpe.scale.setScalar(Math.max(0.001, 0.42 * kg * (1 + 0.1 * Math.sin((t - TK) * 60) * (t < TKF ? 1 : 0) + 0.15 * (1 - fg))));
    golpe.visible = t > TK - 0.01 && fg > 0; estrella.material.opacity = fg;
    mirarCam(golpe, camera);
    const kp = seg(t, TK, TK + 0.1, E.lin), fp = 1 - seg(t, TKF + 0.03, TKF + 0.1, E.lin);
    paf.position.set(xAb(TK) + 0.72, 0.8, 0.8);
    paf.scale.setScalar(Math.max(0.001, 1.05 * E.outBack(kp) * (1 + 0.04 * Math.sin((t - TK) * 26))));
    paf.visible = t > TK && fp > 0; paf.material.opacity = fp;
    mirarCam(paf, camera); paf.rotateZ(-0.12);
    // Líneas de velocidad detrás del aburrido mientras vuela.
    ab.updateMatrixWorld(true);
    const aV = t - TKF;
    lineasVuelo.forEach((l, i) => {
      l.visible = aV > 0.03 && aV < FIN_VUELO && t < TFALL;
      if (!l.visible) return;
      const [cx0, cy0, cz0] = vueloAb(aV);
      tmp.set(cx0, cy0, cz0);
      const vy = 2.0 - 4.4 * aV;
      const vx = 5.4 - 4.4 * aV, dir = tmp2.set(vx, vy, -3.0).normalize();
      const L = 0.5 + 0.15 * i;
      l.position.copy(tmp).addScaledVector(dir, -L / 2 - 0.75).add(new THREE.Vector3(0, (i - 1.5) * 0.2, 0));
      l.scale.set(L, 1, 1);
      mirarCam(l, camera); l.rotateZ(Math.atan2(vy, vx));
    });
    // ---- Wheelie: polvo y estelas (detrás de la moto, en su dirección).
    mt.updateMatrixWorld(true);
    polvos.forEach((d) => {
      // Nace donde la rueda de atrás toca el piso en su segundo y se queda ahí.
      const tp = d.userData.tp; d.position.set(xMoto(tp) - 0.8 * Math.cos(YAW), 0, zMoto(tp) - 0.8 * Math.sin(YAW) + 0.1); d.update(seg(t, tp, tp + 0.3, E.lin));
    });
    const vel = t > TW0 ? 7.2 * (t - TW0) + 0.6 : 0;
    estelas.forEach((e, i) => {
      const [dy, dz, f] = e.userData.d;
      // (Auditor v5: en la portada, cuadro 7.3, parecían palitos sobre el
      // seto de la izquierda. Aparecen desde 7.42, en 6 cuadros.)
      e.visible = t > 7.42 && t < TW1 + 0.04;
      if (!e.visible) return;
      const L = Math.min(2.6, vel * 0.32) * (0.7 + 0.3 * Math.sin(t * 13 * f + i));
      mt.localToWorld(tmp.set(i < 2 ? (i ? -0.12 : 0.12) : 0.1 - dz, i < 2 ? 0.82 : 0.4 + dy, -1.3));
      e.position.set(tmp.x - (L / 2) * Math.cos(YAW), tmp.y, tmp.z - (L / 2) * Math.sin(YAW));
      e.scale.set(L, 1, 1); e.rotation.set(0, YAW, 0);
      e.material.opacity = (i < 2 ? 0.75 : 0.5) * seg(t, 7.42, 7.62, E.lin);
    });
    // ---- Seto: se sacude cuando cae el aburrido; hojas que saltan.
    const ks = t > TSETO ? Math.exp(-(t - TSETO) * 4) * Math.min(1, (t - TSETO) / 0.12) : 0;
    setoA.userData.hojas.scale.set(1 + 0.05 * ks * Math.sin((t - TSETO) * 22), 1 - 0.06 * ks, 1);
    hojasSeto.position.set(XS, setoA.userData.arriba - 0.1, ZS + 0.2); hojasSeto.update(t - TSETO);
    // ---- Ambiente.
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.2 + i * 1.4) * 0.012; });
    // ---- Cámara: sigue la acción (aburrido → patada → salto → wheelie → seto).
    // En la patada la cámara se abre: se ven la caja en el aire, el congelado
    // y el arco entero del aburrido volando a la derecha.
    const cx = key(t, [[4.5, -0.95], [5.2, -1.05], [5.55, -0.85], [5.85, -0.6], [TKF, -0.5], [6.35, -0.95], [6.5, -1.05], [6.74, -2.05], [6.89, -2.35], [7.1, -2.0], [7.65, 0.2], [7.95, 0.9], [8.25, 1.45], [8.9, 1.55]]);
    // (En el mortal la cámara se abre y sube un poco: la vuelta va alta, por
    // encima del manubrio, y no llega a los titulares.)
    const cd = key(t, [[4.5, 7.0], [5.1, 7.6], [5.5, 8.4], [5.85, 10.4], [TKF, 10.7], [6.45, 10.9], [6.76, 10.9], [6.99, 9.6], [7.6, 9.6], [7.95, 9.0], [8.25, 7.2], [8.9, 6.9]]);
    const cy = key(t, [[4.5, 1.2], [5.5, 1.3], [5.85, 1.6], [TKF, 1.6], [6.45, 1.7], [6.76, 1.7], [7.02, 1.25], [7.9, 1.15], [8.1, 1.3], [8.25, 1.42], [8.9, 1.42]]);
    const [sx, sy] = shake(t, TKF - 0.02, 0.1, 0.3);
    const [sx2, sy2] = shake(t, TSETO, 0.06, 0.3);
    camera.position.set(cx + 0.55 + sx + sx2, cy + 1.55 + sy + sy2, cd);
    camera.lookAt(cx, cy, -0.6);
    camera.updateProjectionMatrix();
    // «zzz» del bostezo (después de poner la cámara: miran a ella).
    UA.ponerZzz(t - (TY0 + 0.1), camera);
    sol.position.set(cx - 5, 10, 8); sol.target.position.set(cx, 0, 0); sol.target.updateMatrixWorld();
  }
  if (globalThis.__dbgA) globalThis.__dbgA.ninja = { THREE, scene, camera, ab, nj, mt, cj, mo };
  return { scene, camera, update, bloom: 0.4, envI: 0.6, vig: 0.26 };
}
