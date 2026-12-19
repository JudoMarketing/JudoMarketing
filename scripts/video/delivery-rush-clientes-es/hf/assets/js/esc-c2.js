// Escenas 4, 5 y 6 de «Delivery Rush: clientes» (anuncio animado y chistoso,
// guion v5 de Junior, 18 dic 2026). Segundos del video (tiempos.json):
//   4 abandonada 8.72–13.15  el delivery aburrido tira el paquete al portal de una
//                             casa abandonada y se va; en «lugar» (10.2) una X roja
//                             gigante tacha todo; nuestro conductor llega corriendo con
//                             SU caja en la mano y el teléfono en la oreja («Llamando…»);
//                             en «quien lo recibe» la cámara se corre y de la casa de AL
//                             LADO sale la que recibe, teléfono en la oreja: «¡Aquí estoy!»
//                             (12.45) y check verde (12.72).
//   5 motivado   13.15–17.85  en el paseo frente a la playa, junto a su moto detenida
//                             (la caja «DR» en la parrilla desde el principio; casco
//                             naranja abierto, se le ve la cara) mira el teléfono: «85 %»
//                             sale de la pantalla en «ochenta y cinco por ciento», se le
//                             iluminan los ojos (estrellas), guarda el teléfono en el
//                             bolsillo (16.2–16.71), puños arriba en «motivado», trota al
//                             lado de la moto (quieta) y monta por el lado (17.3–17.56),
//                             sube la pata y arranca (17.58).
//   6 foto       17.85–20.82  en la ventanita de una bodega (el dependiente saluda):
//                             flash en «recoger» (19.24) y la polaroid «Recogido» sale de
//                             la pantalla del teléfono; el teléfono se queda en su mano
//                             derecha toda la escena (baja a la cintura); con la izquierda
//                             agarra el paquete del asa y corre a la casa (la cámara lo
//                             sigue); Ana abre la puerta (19.56), sale y RECIBE el paquete
//                             de sus manos (20.12); flash en «entregar» (20.18) con Ana
//                             recibiéndolo: polaroid «Entregado a: Ana ✓» y check (20.54).
//                             Las fotos son la escena de verdad vista desde el teléfono
//                             (se pintan una vez en una textura).
// Todo es función de t (determinista, sin Math.random ni reloj). Las manos que
// sostienen algo se resuelven al armar la escena (alcanzar del kit + muñeca) y
// en update solo se mezclan las poses; lo que llevan se pone cada cuadro en
// mano · R (agarres, más abajo). El delivery aburrido es EL MISMO de la escena
// del ninja: deliveryAburrido() de esc-c1.js (se importa, no se copia).
// El repartidor sin casco se peina como en «contra» (esc-c3.js): comoEnContra().
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, G, mesh, at, canvasTex, roundRect, stage, text3d, blinkAt, walk, shake, toy, mechonGeo } from "./kit.js";
import { DRC, moto, montar, conductor, caja, cargar, telefono, palmera, alcanzar, pulgar, CASCO, cerrarSobre, cerrarSobrePlano, clienta } from "./drf-kit.js";
import { deliveryAburrido } from "./esc-c1.js";

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- poses
const DEF = { shLz: 0.12, shRz: 0.12, elL: -0.15, elR: -0.15 };
function mezcla(a, b, k) {
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = lerp(a[n] ?? DEF[n] ?? 0, b[n] ?? DEF[n] ?? 0, k);
  return o;
}
// Foto de los dedos y el pulgar de las dos manos (para mezclar después).
function capDedos(m) {
  const out = {};
  for (const s of [-1, 1]) {
    const h = m.userData.arms[s].hand;
    out[s] = {
      f: h.children.slice(2, 6).map((f) => [f.rotation.x, f.rotation.y, f.rotation.z, f.children[1].rotation.z]),
      tp: h.children[1].position.clone(), tq: h.children[1].quaternion.clone(), hq: h.quaternion.clone(),
    };
  }
  return out;
}
const _q = new THREE.Quaternion();
function ponDedos(m, A, B, k, solo = null) {
  for (const s of solo ? [solo] : [-1, 1]) {
    const h = m.userData.arms[s].hand, a = A[s], b = B[s];
    h.children.slice(2, 6).forEach((f, i) => {
      const x = a.f[i], y = b.f[i];
      f.rotation.set(lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k));
      f.children[1].rotation.set(0, 0, lerp(x[3], y[3], k));
    });
    const th = h.children[1];
    th.position.lerpVectors(a.tp, b.tp, k);
    th.quaternion.copy(_q.copy(a.tq).slerp(b.tq, k));
    h.quaternion.copy(_q.copy(a.hq).slerp(b.hq, k));
  }
}
// Pega un objeto a la mano: guarda su matriz relativa a la mano en la pose
// actual y devuelve seguir(), que lo vuelve a poner donde toca.
function pegarAMano(m, s, obj) {
  m.updateMatrixWorld(true); obj.updateMatrixWorld(true);
  const hand = m.userData.arms[s].hand;
  const rel = new THREE.Matrix4().copy(hand.matrixWorld).invert().multiply(obj.matrixWorld);
  const M = new THREE.Matrix4(), pM = new THREE.Matrix4();
  return () => {
    m.updateMatrixWorld(true);
    M.multiplyMatrices(hand.matrixWorld, rel);
    if (obj.parent) { obj.parent.updateMatrixWorld(true); M.premultiply(pM.copy(obj.parent.matrixWorld).invert()); }
    M.decompose(obj.position, obj.quaternion, obj.scale);
  };
}
// ---------------------------------------------------------------- agarres
// Regla de la escena (auditoría de personajes, 19 dic): todo lo que un
// personaje lleva se pone cada cuadro en mano · R (R fija, en el espacio de la
// mano), así nunca flota ni se separa de la palma.
// Medidas del teléfono de las escenas (telefono({ ancho: 0.56 }) a escala 0.3).
const TW = 0.56 * 0.3, TH = 0.56 * 1.95 * 0.3, TT = 0.07 * 0.3;
// Teléfono en la mano s (origen del teléfono: su centro): la palma detrás del
// teléfono, los dedos lo cruzan y se cierran sobre el canto de enfrente, el
// pulgar plano a lo largo de la palma. arriba = 1: la punta de arriba del lado
// del índice; -1: del lado del meñique.
// zc: cuánto sube el centro del teléfono sobre la línea de los nudillos (más
// alto: la mano lo agarra por la parte de abajo y se ve más teléfono).
function telEnMano(s, arriba = 1, zc = 0.05) {
  const Z = V(-s, 0, 0), Y = V(0, 0, arriba), X = new THREE.Vector3().crossVectors(Y, Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(-s * (0.083 + TT / 2 + 0.004), -0.036, zc * arriba);
}
// Caja sobre la palma (mano s, palma arriba, dedos hacia el frente de la caja):
// la palma toca el fondo a zPalma del centro (eje z de la caja). Origen de la caja: centro de la base.
function cajaEnMano(s, zPalma) {
  const H = new THREE.Matrix4().makeBasis(V(0, -s, 0), V(0, 0, -1), V(s, 0, 0)).setPosition(0, -0.086, zPalma);
  return H.invert();
}
// Dónde tiene que ir la mano s para que el objeto quede en M (mundo) con la relación R.
function manoPara(M, R, s) {
  const H = M.clone().multiply(R.clone().invert());
  return { p: V().setFromMatrixPosition(H), n: V(-s, 0, 0).transformDirection(H), f: V(0, -1, 0).transformDirection(H) };
}
// Devuelve poner(R): deja obj en mano · R (y, si se da, desplazado d en el espacio de la mano).
function enMano(m, s, obj) {
  const hand = m.userData.arms[s].hand, M = new THREE.Matrix4(), pM = new THREE.Matrix4(), T = new THREE.Matrix4();
  return (R, d = null) => {
    m.updateMatrixWorld(true);
    M.copy(hand.matrixWorld);
    if (d) M.multiply(T.makeTranslation(d.x, d.y, d.z));
    M.multiply(R);
    if (obj.parent) { obj.parent.updateMatrixWorld(true); M.premultiply(pM.copy(obj.parent.matrixWorld).invert()); }
    M.decompose(obj.position, obj.quaternion, obj.scale);
    obj.updateMatrixWorld(true);
  };
}
// Marco del teléfono (centro C, pantalla hacia nS, punta hacia arriba ~up).
function marcoTel(C, nS, upAprox) {
  const up = upAprox.clone().addScaledVector(nS, -upAprox.dot(nS)).normalize();
  const lado = new THREE.Vector3().crossVectors(up, nS).normalize();
  return new THREE.Matrix4().makeBasis(lado, up, nS).setPosition(C);
}
// Muñeca: el brazo del muñeco no tiene muñeca (4 giros: hombro y codo), así
// que la orientación final la da el giro local de la mano: queda con la de H (mundo).
// Devuelve el ángulo de la muñeca (rad). Se aplica después de pose() con la pose resuelta.
function muneca(m, s, H) {
  const hand = m.userData.arms[s].hand;
  m.updateMatrixWorld(true);
  const qd = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(H));
  const qp = hand.parent.getWorldQuaternion(new THREE.Quaternion());
  hand.quaternion.copy(qp.invert().multiply(qd));
  m.updateMatrixWorld(true);
  return 2 * Math.acos(Math.min(1, Math.abs(hand.quaternion.w)));
}
// Resuelve el brazo s para que el objeto quede en M (mundo) con la relación R:
// alcanzar (lugar y, lo que se pueda, orientación) y después la muñeca.
function brazoPara(m, s, M, R, p) {
  const o = manoPara(M, R, s);
  m.userData.arms[s].hand.quaternion.identity();
  alcanzar(m, s, o.p, o.n, p, { wN: 1.4, dedosDir: o.f, wD: 1.2 });
  m.pose(p);
  return muneca(m, s, M.clone().multiply(R.clone().invert()));
}
// Resuelve el brazo s para sostener el teléfono en el marco Mt (pose p) con
// el agarre R; quiere: hacia dónde deben apuntar los dedos (elige arriba).
function brazoTel(m, s, Mt, p, quiere, zc = 0.05) {
  // Prueba los dos sentidos del agarre: gana el de muñeca menos torcida (y, si empatan, los dedos hacia «quiere»).
  let mejor = null;
  for (const a of [1, -1]) {
    const R = telEnMano(s, a, zc), q = { ...p }, mu = brazoPara(m, s, Mt, R, q), k = manoPara(Mt, R, s).f.dot(quiere);
    const nota = mu - 0.15 * k;
    if (!mejor || nota < mejor.nota) mejor = { nota, k, a, R, muneca: mu };
  }
  mejor.muneca = brazoPara(m, s, Mt, mejor.R, p);
  return mejor;
}
// Cierra los dedos de la mano s sobre el teléfono (ya puesto en la mano) y deja el pulgar plano.
function cerrarEnTel(m, s, tel) {
  m.userData.dedos[s](0); pulgar(m, s, "plano"); m.updateMatrixWorld(true); tel.updateMatrixWorld(true);
  cerrarSobrePlano(m, s, tel.children[0].children[0]);
}
// Teléfono nuevo con su grupo (origen en el centro).
function telConGrupo(scene, o = {}) {
  const tel = telefono({ ancho: 0.56, ...o });
  const telG = new THREE.Group(); tel.scale.setScalar(0.3); tel.position.y = -TH / 2; telG.add(tel); scene.add(telG);
  return { tel, telG };
}
// Respira: el pecho crece 1.5 % de ancho, 1 % de alto y 2 % de fondo en un
// ciclo de T segundos. No mueve hombros ni manos.
function respirar(m, t, fase = 0, T = 3.2, A = 1) {
  const sp = m.userData.spine;
  if (!m.userData._pecho) m.userData._pecho = sp.children.filter((o) => o.isMesh && o.position.y > 0.2 && o.position.y < 0.6).map((o) => [o, o.scale.clone()]);
  const b = A * (0.5 - 0.5 * Math.cos(((t + fase) / T) * 2 * PI));
  for (const [o, s0] of m.userData._pecho) o.scale.set(s0.x * (1 + 0.015 * b), s0.y * (1 + 0.01 * b), s0.z * (1 + 0.02 * b));
}
// Cejas: «ang» positivo sube la punta de adentro (triste o preocupado),
// negativo la baja (decidido). Se aplica después de pose().
// base: giro de reposo de la ceja (0.12 como toy(); el repartidor usa -0.05,
// como en la escena «contra» de esc-c3.js).
function cejas(m, ang = 0, dy = 0, base = 0.12) {
  for (const e of m.userData.eyes) { e.brow.rotation.z = PI / 2 + base * e.s - ang * e.s; if (dy) e.brow.position.y += dy; }
}
const CEJA_REP = -0.05;
// Un solo repartidor en todo el video (auditoría v3, 12.0 contra 29.0): el
// conductor sin casco se peina como en «contra» (esc-c3.js): sin los mechones
// rebeldes largos (salían como púas) ni los del borde de la frente (tapaban las
// cejas), la boca 6 mm más adelante y las cejas arqueadas hacia afuera (CEJA_REP).
function comoEnContra(co) {
  const H0 = co.userData.head, mg = mechonGeo();
  for (const o of [...H0.children]) if (o.isMesh && o.geometry === mg) {
    const rebelde = Math.abs(o.scale.x - 0.058) < 1e-6 && Math.abs(o.scale.y - 0.04) < 1e-6;
    const frente = o.position.z > 0.2 && o.position.y < 0.34;
    if (rebelde || frente) H0.remove(o);
  }
  co.userData.mouth.position.z += 0.006;
  for (const e of co.userData.eyes) e.brow.rotation.z = PI / 2 + CEJA_REP * e.s;
  return co;
}
// Hombro dentro de la manga (auditoría v5, 20.0–20.75): en clienta() la manga es un
// cilindro que empieza en el hombro y la punta redonda del brazo (piel) asomaba por
// encima de ella como una bola. Le pone a la manga una copa del color de la camisa
// que tapa esa punta (el brazo queda dentro de la manga en cualquier giro).
function hombrosEnManga(m) {
  for (const s of [-1, 1]) {
    const sh = m.userData.arms[s].sh;
    const manga = sh.children.find((o) => o.isMesh && o.geometry.type === "CylinderGeometry" && Math.abs((o.geometry.parameters.radiusTop ?? 0) - 0.13) < 1e-6);
    if (manga) sh.add(at(mesh(G.sph(0.132, 20), manga.material), 0, -0.01, 0));
  }
  return m;
}
// Pulgar sobre la pantalla del teléfono que la mano s tiene con telEnMano(): cruza
// el canto del lado de la muñeca y se apoya en el vidrio (los otros dedos rodean
// el canto de enfrente). Antes quedaba detrás, por la espalda del teléfono, y de
// frente parecía un dedo que entraba por el borde (auditoría v3, 14.5).
function pulgarEnPantalla(m, s) {
  const th = m.userData.arms[s].hand.children[1];
  th.position.set(-s * (0.083 + TT + 0.004 + 0.04), 0.0, 0.035);
  th.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, 1, 0.3).normalize());
}
// Entra creciendo sin brincos: de 0 a 1.06 en los primeros 3/4 (curva suave
// en los dos extremos) y se asienta en 1 (antes outBack: el primer cuadro era
// diminuto y el segundo ya casi entero; auditoría v4, regla de 6 cuadros).
const crece = (t, a, d = 0.45) => { const k = clamp((t - a) / d); return k <= 0 ? 0.0001 : k < 0.75 ? Math.max(0.0001, 1.06 * E.inOutSine(k / 0.75)) : lerp(1.06, 1, E.inOutSine((k - 0.75) / 0.25)); };
// Sale achicándose.
const sale = (t, a, d = 0.3) => { const k = clamp((t - a) / d); return k >= 1 ? 0.0001 : 1 - E.in(k); };
function sombrasG(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); return g; }
// Polvo suave (auditoría v4: las bolitas beige sólidas de dustPuff flotaban a la
// altura de las rodillas): granos chicos y transparentes que nacen en el piso
// (el grupo va en y = 0, bajo el pie o la rueda), se abren a ras del suelo,
// suben a lo más 7 cm y se desvanecen. update(k 0..1, abre): aparece en el
// primer cuarto (llámalo con 0.8 s o más: 6+ cuadros de entrada) y se apaga
// en la segunda mitad (10+ cuadros).
function polvoSuave(n, color, seed = 1) {
  const g = new THREE.Group(), r = prng(seed);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0, depthWrite: false });
  const geo = new THREE.SphereGeometry(1, 10, 6);
  for (let i = 0; i < n * 2; i++) {
    const o = new THREE.Mesh(geo, m); o.castShadow = false; o.receiveShadow = false;
    const a = r() * PI * 2;
    o.userData.d = [Math.cos(a) * (0.5 + r() * 0.5), 0.3 + r() * 0.7, Math.sin(a) * (0.5 + r() * 0.5) * 0.6, 0.016 + r() * 0.018];
    g.add(o);
  }
  g.update = (k, abre = 0.8) => {
    const kk = clamp(k), e = E.out(kk);
    m.opacity = 0.3 * E.inOutSine(clamp(kk / 0.25)) * (1 - E.inOutSine(clamp((kk - 0.45) / 0.55)));
    g.visible = k > 0 && k < 1 && m.opacity > 0.004;
    for (const o of g.children) {
      const [dx, dy, dz, s] = o.userData.d;
      o.position.set(dx * abre * e, s * 0.7 + 0.07 * dy * Math.sin(PI * kk), dz * abre * e);
      o.scale.set(s * (0.7 + 0.6 * kk), s * 0.6 * (0.7 + 0.6 * kk), s * (0.7 + 0.6 * kk));
    }
  };
  g.update(0);
  return g;
}

// Cara larga: ojos a medio cerrar, cejas caídas y la boca hacia abajo.
const CARA_LARGA = { blink: 0.5, smile: -0.75, smileW: 0.85, brow: -0.022 };

// ---------------------------------------------------------------- utilería de la casa abandonada
function tablaTex(seed, base = "#9c7a52") {
  const r = prng(seed);
  return canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(60,40,20,${0.15 + r() * 0.2})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y + (r() - 0.5) * 6); c.stroke(); }
    c.fillStyle = "rgba(40,30,20,.55)"; c.beginPath(); c.arc(14, h / 2, 4, 0, 7); c.arc(w - 14, h / 2, 4, 0, 7); c.fill();
  });
}
// Fachada con tablillas desteñidas y pintura caída.
function paredTex() {
  const r = prng(17);
  return canvasTex(1024, 640, (c, w, h) => {
    c.fillStyle = "#93a6a3"; c.fillRect(0, 0, w, h);
    // Tablillas horizontales.
    for (let y = 0; y < h; y += 34) {
      c.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.05})`; c.fillRect(0, y + 4, w, 14);
      c.fillStyle = "rgba(40,50,48,.35)"; c.fillRect(0, y + 30, w, 4);
    }
    // Manchas de humedad que bajan.
    for (let i = 0; i < 14; i++) {
      const x = r() * w, y = r() * h * 0.5, l = 120 + r() * 260, gr = c.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, "rgba(70,72,60,.32)"); gr.addColorStop(1, "rgba(70,72,60,0)");
      c.fillStyle = gr; c.fillRect(x, y, 10 + r() * 22, l);
    }
    // Pintura caída: manchas irregulares de madera vieja y de imprimación.
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, s = 18 + r() * 60;
      c.fillStyle = i % 3 ? "#a88c68" : "#d9d2c2";
      c.beginPath();
      for (let a = 0; a < PI * 2; a += 0.45) { const rr = s * (0.5 + r() * 0.6); const px = x + Math.cos(a) * rr * 1.4, py = y + Math.sin(a) * rr * 0.6; a === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(60,55,45,.45)"; c.lineWidth = 2; c.stroke();
    }
  });
}
// Techo de tejas con huecos.
function tejasTex() {
  const r = prng(23);
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#4b4746"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) for (let x = -((y / 22) % 2) * 20; x < w; x += 40) {
      const f = r();
      c.fillStyle = f < 0.08 ? "#2a2423" : f < 0.3 ? "#5a5452" : "#535050";
      c.fillRect(x + 1, y + 1, 38, 20);
      c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x + 1, y + 18, 38, 3);
    }
    for (let i = 0; i < 5; i++) { c.fillStyle = "#6b5a3f"; c.fillRect(r() * w, r() * h, 60 + r() * 40, 22); }
  }, { repeat: [2, 1] });
}
// Telaraña en un plano (transparente), para las esquinas.
function telarana(seed = 1) {
  const r = prng(seed);
  const tex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(245,245,240,.85)"; c.lineWidth = 2;
    const n = 7;
    for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * w, Math.sin(a) * h); c.stroke(); }
    for (let k = 1; k <= 6; k++) {
      c.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (PI / 2), rr = (k / 6.5) * w * (0.92 + r() * 0.12); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? c.quadraticCurveTo(Math.cos(a - 0.13) * rr * 0.9, Math.sin(a - 0.13) * rr * 0.9, x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.25 }));
  m.geometry.translate(0.5, -0.5, 0); // la esquina del centro de la tela en el origen
  return m;
}
// Hierbas altas: hojas en un InstancedMesh (pocas llamadas de dibujo).
function maleza(puntos, seed = 5, alto = 0.7) {
  const r = prng(seed);
  const geo = new THREE.ConeGeometry(0.035, 1, 4, 1); geo.translate(0, 0.5, 0);
  const n = puntos.length * 9;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cols = ["#8a8f3e", "#a3a04a", "#6f7a34", "#b8a85a", "#7d8a3c"];
  let i = 0;
  for (const [x, z, s] of puntos) for (let k = 0; k < 9; k++) {
    e.set((r() - 0.5) * 0.7, r() * PI, (r() - 0.5) * 0.7); q.setFromEuler(e);
    const h = alto * (s ?? 1) * (0.45 + r() * 0.8);
    M.compose(V(x + (r() - 0.5) * 0.35, 0, z + (r() - 0.5) * 0.3), q, V(1 + r(), h, 1 + r()));
    im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])); i++;
  }
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
// Casa abandonada de un piso: tablillas desteñidas con pintura caída, ventanas
// tapiadas con tablas, puerta entreabierta con un aviso roto, porche con un
// poste chueco, baranda rota y telarañas, techo con tejas que faltan y una
// canaleta colgando. Frente en z = 0, piso del porche en y = 0.4.
function casaAbandonada() {
  const g = new THREE.Group();
  const W = 5.6, H = 2.7, D = 3.4, Y0 = 0.4;
  const base = mat("#857f74", { r: 0.95 });
  g.add(at(mesh(G.box(W + 0.1, Y0, D + 0.1, 0.03), base), 0, Y0 / 2, -D / 2));
  const pared = new THREE.MeshStandardMaterial({ map: paredTex(), roughness: 0.92 });
  g.add(at(mesh(G.box(W, H, D, 0.04), pared), 0, Y0 + H / 2, -D / 2));
  // Esquineros blancos sucios.
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.12, H, 0.12, 0.03), mat("#cfc8b6", { r: 0.9 })), s * (W / 2 - 0.02), Y0 + H / 2, 0.0));
  // Techo a dos aguas (prisma a lo largo de x) con tejas.
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.45, 0); sh.lineTo(D / 2 + 0.45, 0); sh.lineTo(0, 1.45); sh.closePath();
  const tg = new THREE.ExtrudeGeometry(sh, { depth: W + 0.5, bevelEnabled: false }); tg.rotateY(PI / 2); tg.translate(-(W + 0.5) / 2, 0, 0);
  const techo = mesh(tg, new THREE.MeshStandardMaterial({ map: tejasTex(), roughness: 0.9 })); techo.position.set(0, Y0 + H, -D / 2); g.add(techo);
  // Alero (borde del techo) y canaleta que cuelga de un lado.
  g.add(at(mesh(G.box(W + 0.5, 0.12, 0.14, 0.03), mat("#bdb5a3", { r: 0.9 })), 0, Y0 + H - 0.02, 0.43));
  const can = mesh(G.cyl(0.055, 0.055, 2.2, 12), mat("#9aa0a2", { r: 0.5, m: 0.4 })); can.rotation.z = -(PI / 2 - 0.42); can.position.set(-(W / 2 - 0.65), Y0 + H - 0.48, 0.52); g.add(can); // (a la izquierda: a la derecha cruzaba la cara de la vecina)
  // Chimenea chueca.
  const chi = at(mesh(G.box(0.5, 1.1, 0.5, 0.04), mat("#8d5a46", { r: 0.9 })), -1.6, Y0 + H + 1.0, -1.3); chi.rotation.z = 0.09; g.add(chi);
  // Ventanas tapiadas.
  const madera = [mat("#9c7a52", { r: 0.85 }), mat("#86694a", { r: 0.85 }), mat("#ad8b60", { r: 0.85 })];
  const tex = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: tablaTex(31 + i, ["#9c7a52", "#86694a", "#ad8b60"][i]), roughness: 0.85 }));
  for (const [x, sd] of [[-1.75, 3], [1.75, 9]]) {
    const r = prng(sd), wy = Y0 + 1.45;
    g.add(at(mesh(G.box(1.12, 1.22, 0.08, 0.03), mat("#d7d0bf", { r: 0.9 })), x, wy, 0.02));
    g.add(at(mesh(G.box(0.96, 1.06, 0.06, 0.02), mat("#1d1c1e", { r: 0.6 })), x, wy, 0.04));
    for (let i = 0; i < 3; i++) {
      const tb = mesh(G.box(1.25, 0.2, 0.05, 0.02), tex[i]); tb.position.set(x + (r() - 0.5) * 0.08, wy + (i - 1) * 0.34 + (r() - 0.5) * 0.06, 0.1 + i * 0.012);
      tb.rotation.z = (r() - 0.5) * 0.35; g.add(tb);
    }
    // Una tabla en diagonal encima.
    const dg = mesh(G.box(1.38, 0.18, 0.05, 0.02), tex[(sd % 3)]); dg.position.set(x, wy, 0.16); dg.rotation.z = sd % 2 ? 0.72 : -0.72; g.add(dg);
  }
  // Puerta entreabierta (hueco oscuro detrás) con un aviso roto pegado.
  const marco = mat("#cfc8b6", { r: 0.9 });
  g.add(at(mesh(G.box(1.2, 2.12, 0.1, 0.03), marco), 0, Y0 + 1.06, 0.02));
  g.add(at(mesh(G.box(1.0, 2.0, 0.08, 0.02), mat("#151416", { r: 0.8 })), 0, Y0 + 1.0, 0.03));
  const bis = at(new THREE.Group(), -0.48, Y0 + 1.0, 0.07); bis.rotation.y = -0.38; g.add(bis);
  bis.add(at(mesh(G.box(0.96, 1.96, 0.06, 0.02), mat("#6a5140", { r: 0.85 })), 0.48, 0, 0));
  for (const y of [0.5, -0.4]) bis.add(at(mesh(G.box(0.7, 0.6, 0.02, 0.02), mat("#5a4434", { r: 0.85 })), 0.48, y, 0.035));
  bis.add(at(mesh(G.sph(0.045, 10), mat("#8a7a5a", { r: 0.4, m: 0.6 })), 0.85, 0, 0.06));
  const aviso = at(mesh(new THREE.PlaneGeometry(0.34, 0.42), new THREE.MeshStandardMaterial({ map: canvasTex(128, 160, (c, w, h) => {
    c.fillStyle = "#efe7d2"; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 6); c.lineTo(w - 6, h * 0.7); c.lineTo(w * 0.6, h * 0.62); c.lineTo(w * 0.45, h); c.lineTo(4, h - 4); c.closePath(); c.fill();
    c.fillStyle = "#9a8f7a"; for (let i = 0; i < 6; i++) c.fillRect(14, 20 + i * 16, 60 + (i * 37) % 40, 6);
  }), transparent: true, roughness: 0.9 }), false), 0.5, 0.25, 0.064); aviso.rotation.z = 0.08; bis.add(aviso);
  // Porche: piso de tablas (una falta), escalones, poste chueco, techo caído.
  const PW = 3.6, PD = 1.3;
  const tablon = mat("#8f7656", { r: 0.9 }), tablon2 = mat("#7f6849", { r: 0.9 });
  for (let i = 0; i < 9; i++) {
    if (i === 6) continue;
    g.add(at(mesh(G.box(PW, 0.08, PD / 9 - 0.012, 0.01), i % 2 ? tablon : tablon2), 0, Y0 - 0.04, (i + 0.5) * (PD / 9)));
  }
  g.add(at(mesh(G.box(PW, Y0 - 0.08, PD, 0.02), mat("#3a3330", { r: 0.95 })), 0, (Y0 - 0.08) / 2, PD / 2)); // hueco oscuro bajo el porche
  for (const [k, z] of [[1, PD + 0.18], [2, PD + 0.48]]) g.add(at(mesh(G.box(1.5, 0.08, 0.32, 0.015), k === 1 ? tablon : tablon2), 0, Y0 - k * 0.135 - 0.03, z - 0.02));
  for (const [k, z] of [[1, PD + 0.18], [2, PD + 0.48]]) g.add(at(mesh(G.box(1.46, Y0 - k * 0.135 - 0.07, 0.3, 0.01), mat("#4a403a", { r: 0.95 })), 0, (Y0 - k * 0.135 - 0.07) / 2, z - 0.02));
  const poste = mat("#cbc3b0", { r: 0.9 });
  const pi = at(mesh(G.box(0.14, 2.45, 0.14, 0.03), poste), -PW / 2 + 0.1, Y0 + 1.22, PD - 0.08); g.add(pi);
  const pd = at(mesh(G.box(0.14, 2.42, 0.14, 0.03), poste), PW / 2 - 0.22, Y0 + 1.18, PD - 0.08); pd.rotation.z = -0.13; g.add(pd);
  const techoP = at(mesh(G.box(PW + 0.3, 0.12, PD + 0.25, 0.03), mat("#6b6461", { r: 0.9 })), 0, Y0 + 2.46, PD / 2 - 0.05); techoP.rotation.z = -0.045; g.add(techoP);
  // Baranda: la de la izquierda entera y vieja; la de la derecha rota (cuelga).
  for (let i = 0; i < 5; i++) g.add(at(mesh(G.box(0.05, 0.62, 0.05, 0.01), poste), -PW / 2 + 0.25 + i * 0.22, Y0 + 0.31, PD - 0.08));
  g.add(at(mesh(G.box(1.1, 0.07, 0.08, 0.015), poste), -PW / 2 + 0.6, Y0 + 0.64, PD - 0.08));
  const rota = mesh(G.box(1.0, 0.07, 0.08, 0.015), poste); rota.position.set(PW / 2 - 0.62, Y0 + 0.36, PD - 0.06); rota.rotation.z = 0.48; g.add(rota);
  for (const [x, h] of [[PW / 2 - 0.36, 0.5], [PW / 2 - 0.58, 0.28]]) g.add(at(mesh(G.box(0.05, h, 0.05, 0.01), poste), x, Y0 + h / 2, PD - 0.08));
  // Telarañas en las esquinas del porche y bajo el alero.
  for (const [x, y, z, sx, s, rz] of [[-PW / 2 + 0.17, Y0 + 2.4, PD - 0.02, 1, 0.75, 0], [PW / 2 - 0.08, Y0 + 2.36, PD - 0.02, -1, 0.6, -0.05], [-W / 2 + 0.06, Y0 + H - 0.08, 0.09, 1, 0.55, 0], [0.62, Y0 + 2.08, 0.1, -1, 0.42, 0]]) {
    const tl = telarana(Math.round(x * 10 + 50)); tl.position.set(x, y, z); tl.scale.set(sx * s, s, 1); tl.rotation.z = rz; g.add(tl);
  }
  g.userData = { Y0, PD };
  return sombrasG(g);
}
// Buzón torcido sobre un poste ladeado, con la tapa abierta colgando.
function buzon() {
  const g = new THREE.Group();
  const p = at(new THREE.Group(), 0, 0, 0); p.rotation.z = 0.32; p.rotation.x = -0.1; g.add(p);
  p.add(at(mesh(G.box(0.09, 1.1, 0.09, 0.02), mat("#8a7458", { r: 0.9 })), 0, 0.55, 0));
  const caj = at(new THREE.Group(), 0, 1.18, 0.05); caj.rotation.z = -0.15; p.add(caj);
  caj.add(at(mesh(G.box(0.3, 0.22, 0.5, 0.08), mat("#6f7a80", { r: 0.6, m: 0.3 })), 0, 0, 0));
  caj.add(at(mesh(G.box(0.3, 0.08, 0.5, 0.03), mat("#6f7a80", { r: 0.6, m: 0.3 })), 0, 0.1, 0));
  const tapa = at(new THREE.Group(), 0, -0.11, 0.25); tapa.rotation.x = 1.9; caj.add(tapa);
  tapa.add(at(mesh(G.box(0.29, 0.25, 0.02, 0.01), mat("#636d72", { r: 0.6, m: 0.3 })), 0, 0.12, 0));
  const band = at(mesh(G.box(0.03, 0.14, 0.03, 0.01), mat("#b8553f", { r: 0.6 })), 0.17, 0.06, -0.1); band.rotation.z = -1.3; caj.add(band);
  return sombrasG(g);
}
// Árbol seco de ramas peladas.
function arbolSeco(seed = 3) {
  const g = new THREE.Group(), r = prng(seed), m = mat("#6b5a4a", { r: 0.9 });
  const rama = (p, dir, L, rad, nivel) => {
    const q = p.clone().addScaledVector(dir, L);
    const c = mesh(G.cyl(rad * 0.7, rad, L, 8), m); c.position.copy(p).add(q).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir); g.add(c);
    if (nivel < 3) for (let i = 0; i < 2; i++) {
      const d = dir.clone().add(V((r() - 0.5) * 1.4, 0.3 + r() * 0.3, (r() - 0.5) * 0.6)).normalize();
      rama(q, d, L * (0.55 + r() * 0.15), rad * 0.62, nivel + 1);
    }
  };
  rama(V(0, 0, 0), V(0.05, 1, 0).normalize(), 1.7, 0.16, 0);
  return sombrasG(g);
}
// Cartel viejo «SE VENDE» clavado de lado.
function cartelVende() {
  const g = new THREE.Group();
  const p = at(new THREE.Group(), 0, 0, 0); p.rotation.z = -0.22; g.add(p);
  p.add(at(mesh(G.box(0.07, 1.2, 0.07, 0.02), mat("#8a7458", { r: 0.9 })), 0, 0.6, 0));
  const tx = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = "#e7dcc5"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#a33a2c"; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = "#a33a2c"; c.font = "700 90px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SE VENDE", w / 2, h / 2 + 6);
    c.fillStyle = "rgba(120,100,70,.35)"; for (let i = 0; i < 9; i++) c.fillRect((i * 97) % w, (i * 53) % h, 40, 120);
  });
  const t = at(mesh(G.box(0.78, 0.5, 0.04, 0.02), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })), 0.05, 1.05, 0.04); t.rotation.z = 0.1; p.add(t);
  return sombrasG(g);
}
// Suelo de tierra seca con pasto amarillento y un camino de concreto agrietado.
function sueloTex() {
  const r = prng(41);
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = "#a69a62"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = ["#9a8f55", "#b5a86c", "#8d8a4a", "#a89a5a", "#8f7d58"][i % 5]; c.globalAlpha = 0.5; c.beginPath(); c.arc(r() * w, r() * h, 6 + r() * 26, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }, { repeat: [3, 3] });
}
function caminoTex() {
  const r = prng(43);
  return canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = "#b8b1a3"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#a39c8e"; for (let y = 0; y < h; y += 128) c.fillRect(0, y, w, 5);
    c.strokeStyle = "#7f786c"; c.lineWidth = 3;
    for (let i = 0; i < 7; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += 15 + r() * 30; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = "rgba(120,140,60,.6)"; for (let i = 0; i < 30; i++) c.fillRect(r() * w, r() * h, 3, 10);
  });
}

// ---------------------------------------------------------------- la casa de al lado
// Casa del vecino, viva y cuidada (contraste con la abandonada): estuco
// coral claro de techo plano con pretil (estilo Florida), molduras blancas,
// puerta turquesa que se abre hacia afuera, ventana iluminada con jardinera
// y un zaguán hueco detrás de la puerta (de ahí sale la vecina). Frente en
// z = 0, base en y = 0; la puerta en x = PX. userData: { puerta, PX, Y0 }.
function casaVecina() {
  const g = new THREE.Group();
  // Puerta de 2.62 m (antes 2.0): la vecina mide 2.5 con el pelo y, dentro del
  // zaguán, el dintel le tapaba el pelo (salía calva: auditoría v4, 12.167).
  const W = 3.3, H = 3.05, D = 3.0, Y0 = 0.2, PX = -1.1, PW = 0.92, PH = 2.62;
  const pared = mat("#f6b3a2", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 }), base = mat("#e8ddcb", { r: 0.9 });
  g.add(at(mesh(G.box(W + 0.12, Y0, D + 0.1, 0.03), base), 0, Y0 / 2, -D / 2));
  // Losa del porche frente a la puerta (la vecina sale y se para aquí).
  g.add(at(mesh(G.box(1.5, Y0, 0.75, 0.03), base), PX, Y0 / 2, 0.35));
  // Muros en bloques alrededor del zaguán (hueco de la puerta, 0.9 de fondo).
  const x0 = -W / 2, xa = PX - PW / 2, xb = PX + PW / 2, ZF = 0.9;
  g.add(at(mesh(G.box(xa - x0, H, D, 0.04), pared), (x0 + xa) / 2, Y0 + H / 2, -D / 2));
  g.add(at(mesh(G.box(W / 2 - xb, H, D, 0.04), pared), (xb + W / 2) / 2, Y0 + H / 2, -D / 2));
  g.add(at(mesh(G.box(PW, H, D - ZF, 0.02), pared), PX, Y0 + H / 2, -ZF - (D - ZF) / 2));
  g.add(at(mesh(G.box(PW, H - PH, ZF, 0.02), pared), PX, Y0 + PH + (H - PH) / 2, -ZF / 2));
  // Adentro del zaguán: fondo cálido, piso de madera y una lámpara encendida.
  g.add(at(mesh(G.box(PW - 0.02, PH, 0.02, 0.01), mat("#e7c79a", { r: 0.9 })), PX, Y0 + PH / 2, -ZF + 0.02));
  g.add(at(mesh(G.box(PW - 0.02, 0.02, ZF, 0.01), mat("#b07a4a", { r: 0.8 })), PX, Y0 + 0.01, -ZF / 2));
  g.add(at(mesh(G.sph(0.07, 12), new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffd27a", emissiveIntensity: 1.2 }), false), PX, Y0 + PH - 0.12, -ZF / 2));
  // Pretil del techo plano y cornisa blanca.
  g.add(at(mesh(G.box(W + 0.14, 0.12, D + 0.14, 0.03), blanco), 0, Y0 + H + 0.06, -D / 2));
  g.add(at(mesh(G.box(W + 0.06, 0.3, 0.12, 0.03), pared), 0, Y0 + H + 0.27, 0.0));
  // Marco blanco de la puerta y puerta turquesa con bisagra a la izquierda (abre hacia afuera).
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.08, PH + 0.08, 0.06, 0.02), blanco), PX + s * (PW / 2 + 0.04), Y0 + PH / 2 + 0.04, 0.02));
  g.add(at(mesh(G.box(PW + 0.16, 0.08, 0.06, 0.02), blanco), PX, Y0 + PH + 0.08, 0.02));
  const puerta = at(new THREE.Group(), xa + 0.01, Y0, 0.03); g.add(puerta);
  puerta.add(at(mesh(G.box(PW - 0.03, PH - 0.02, 0.05, 0.02), mat("#2fb3a8", { r: 0.55 })), (PW - 0.03) / 2, PH / 2, 0));
  for (const y of [0.72, 1.85]) puerta.add(at(mesh(G.box(PW - 0.3, 0.72, 0.02, 0.02), mat("#28a196", { r: 0.55 })), (PW - 0.03) / 2, y, 0.03));
  puerta.add(at(mesh(G.sph(0.045, 12), mat("#e3b341", { r: 0.35, m: 0.8 })), PW - 0.14, 1.15, 0.05));
  // Ventana iluminada con persianas abiertas y jardinera con flores.
  const VX = 0.55, VY = Y0 + 1.5;
  g.add(at(mesh(G.box(1.1, 1.0, 0.06, 0.03), blanco), VX, VY, 0.02));
  g.add(at(mesh(G.box(0.94, 0.84, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: "#ffe6b0", emissive: "#ffcf80", emissiveIntensity: 0.55, roughness: 0.4 })), VX, VY, 0.04));
  g.add(at(mesh(G.box(0.04, 0.84, 0.05, 0.01), blanco), VX, VY, 0.06));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.3, 1.0, 0.05, 0.02), mat("#2fb3a8", { r: 0.6 })), VX + s * 0.72, VY, 0.03));
  g.add(at(mesh(G.box(1.1, 0.18, 0.22, 0.03), mat("#c9774f", { r: 0.8 })), VX, VY - 0.6, 0.13));
  const fl = ["#ff6f91", "#ffd23f", "#ffffff", "#ff8a5c"];
  for (let i = 0; i < 9; i++) g.add(at(mesh(G.sph(0.07, 10), mat(i % 3 ? "#4e9a46" : fl[i % 4], { r: 0.7 })), VX - 0.44 + i * 0.11, VY - 0.46 + (i % 2) * 0.05, 0.14));
  // Mata en maceta junto a la puerta y lámpara de pared.
  g.add(at(mesh(G.cyl(0.2, 0.16, 0.38, 18), mat("#f3f1ea", { r: 0.8 })), PX + 0.78, Y0 + 0.19, 0.3));
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph(0.17, 14), mat(i % 2 ? "#4e9a46" : "#66b552", { r: 0.8 })), PX + 0.78 + (i - 1.5) * 0.08, Y0 + 0.5 + (i % 2) * 0.1, 0.3));
  g.add(at(mesh(G.box(0.12, 0.2, 0.12, 0.03), new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffcf6a", emissiveIntensity: 0.7 })), PX + PW / 2 + 0.22, Y0 + 1.75, 0.08)); // (a la derecha de la puerta: a la izquierda quedaba fuera de la pared, en el aire)
  g.userData = { puerta, PX, Y0 };
  return sombrasG(g);
}
// Globo de diálogo con colita (sprite que mira a la cámara). La colita sale
// abajo a la derecha (hacia quien habla). Letra de 96 px en un lienzo de 300 px de alto.
function globoDialogo(texto) {
  const W = 800, H = 300;
  const tex = canvasTex(W, H, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const bh = 200, r = 70;
    c.fillStyle = "#ffffff"; c.strokeStyle = "#17181c"; c.lineWidth = 10;
    roundRect(c, 10, 10, w - 20, bh, r); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(w - 210, bh + 4); c.lineTo(w - 70, h - 12); c.lineTo(w - 120, bh + 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#ffffff"; c.fillRect(w - 204, bh - 4, 80, 14);
    c.fillStyle = "#17181c"; c.font = "800 96px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, w / 2, 10 + bh / 2 + 6);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.renderOrder = 31; sp.userData.aspecto = W / H;
  return sp;
}
// Check verde redondo (sprite): disco verde con borde blanco y la palomita blanca.
function checkSprite() {
  const tex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(128, 128, 124, 0, PI * 2); c.fill();
    c.fillStyle = "#22b45e"; c.beginPath(); c.arc(128, 128, 108, 0, PI * 2); c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 30; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(72, 134); c.lineTo(112, 174); c.lineTo(186, 92); c.stroke();
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.renderOrder = 32;
  return sp;
}

// ---------------------------------------------------------------- llamada
// Píldora «Llamando…» (sprite que mira a la cámara); los puntos se van
// encendiendo con el tiempo.
function pildoraLlamando() {
  const W = 720, H = 168;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let clave = -1;
  const dibujar = (n) => {
    if (n === clave) return; clave = n;
    const c = cv.getContext("2d"); c.clearRect(0, 0, W, H);
    c.fillStyle = "rgba(20,20,23,.94)"; roundRect(c, 6, 6, W - 12, H - 12, (H - 12) / 2); c.fill();
    c.lineWidth = 7; c.strokeStyle = DRC.naranja; c.stroke();
    // Ícono de teléfono (auricular) en un círculo naranja.
    c.fillStyle = DRC.naranja; c.beginPath(); c.arc(86, H / 2, 50, 0, PI * 2); c.fill();
    c.save(); c.translate(86, H / 2); c.rotate(-0.6); c.fillStyle = "#fff";
    roundRect(c, -11, -30, 22, 60, 9); c.fill(); roundRect(c, -22, -34, 24, 18, 7); c.fill(); roundRect(c, -22, 16, 24, 18, 7); c.fill(); c.restore();
    c.fillStyle = "#ffffff"; c.font = "700 82px Poppins"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("Llamando", 160, H / 2 + 5);
    const x0 = 160 + c.measureText("Llamando").width + 10;
    for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? DRC.naranja : "rgba(255,255,255,.25)"; c.beginPath(); c.arc(x0 + 12 + i * 30, H / 2 + 22, 10, 0, PI * 2); c.fill(); }
    tex.needsUpdate = true;
  };
  dibujar(0);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.renderOrder = 30;
  sp.scale.set(1.25 * W / 640, 1.25 * H / 640, 1);
  sp.userData.dibujar = dibujar; sp.userData.W = W; sp.userData.H = H;
  return sp;
}
// Ondas de llamada: tres arcos que salen del teléfono, crecen y se apagan.
function ondas() {
  const g = new THREE.Group();
  const arcos = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(DRC.naranja).multiplyScalar(1.6), transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40, 1.5).rotateZ(-0.75), m);
    a.renderOrder = 29; g.add(a); arcos.push(a);
  }
  g.userData.poner = (t, t0, fin = 1) => {
    arcos.forEach((a, i) => {
      const u = (t - t0) / 0.75 - i / 3;
      const f = ((u % 1) + 1) % 1, on = t >= t0 + (i / 3) * 0.75;
      a.visible = on;
      const r = lerp(0.09, 0.42, f);
      a.scale.set(r, r, 1);
      a.material.opacity = on ? Math.sin(PI * clamp(f * 1.15)) * 0.95 * fin : 0;
    });
  };
  return g;
}

// ======================================================================
// 4. ABANDONADA (8.72–13.15)
// Voz: No 8.79, dejamos 8.93, paquete 9.44, cualquier 9.84, lugar 10.20,
// intentamos 10.90, localizar 11.48, quien 12.13, recibe 12.46–13.0.
// ======================================================================
export async function abandonada(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#7fb4dc", bottom: "#f4dcb8", fog: "#efd9b9", fogNear: 22, fogFar: 60, fov: 36,
    keyColor: "#ffd9aa", key: 2.6, keyPos: [6, 9, 7], rimColor: "#c7dcff", rim: 0.9, rimPos: [-6, 5, -6],
    hemiTop: "#fff1de", hemiBottom: "#8b7a55", hemi: 0.75, shadowSize: 8,
  });
  sol.target.position.set(0, 0, 1);
  scene.add(camera);
  // Suelo, camino agrietado, la casa y el patio lleno de maleza.
  const suelo = mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: sueloTex(), roughness: 0.95 }), false);
  suelo.rotation.x = -PI / 2; suelo.position.z = 2; scene.add(suelo);
  const camino = mesh(new THREE.PlaneGeometry(1.5, 8), new THREE.MeshStandardMaterial({ map: caminoTex(), roughness: 0.95 }), false);
  camino.rotation.x = -PI / 2; camino.position.set(0, 0.006, 5.8); scene.add(camino);
  const casa = casaAbandonada(); scene.add(casa);
  const { Y0 } = casa.userData;
  const pts = [];
  const rm = prng(61);
  for (let i = 0; i < 70; i++) {
    const x = -7 + rm() * 14, z = -0.2 + rm() * 4.2;
    if (Math.abs(x) < 1.25 && z > 1.2) continue; // el camino y los escalones quedan libres
    if (Math.abs(x) < 2.2 && z > 1.4 && z < 3.4) continue; // donde se paran los personajes
    pts.push([x, z, z < 0.6 ? 1.3 : 1]);
  }
  for (let i = 0; i < 26; i++) { const x = -2.6 + rm() * 5.2; pts.push([x, 1.35 + rm() * 0.12, 0.7]); }
  scene.add(maleza(pts, 7, 0.75));
  const bz = buzon(); bz.position.set(-2.6, 0, 3.05); bz.rotation.y = 0.25; scene.add(bz);
  const ar = arbolSeco(5); ar.position.set(-4.4, 0, -0.6); ar.scale.setScalar(1.35); scene.add(ar);
  // «SE VENDE» clavado sobre las tablas de la ventana de la izquierda (sin poste).
  // Auditoría v5, 11.6–13.1: clavado en el patio quedaba justo detrás de la cadera
  // del conductor y parecía una tabla colgada de él. En la ventana entra entero en
  // el plano general y nadie se queda parado delante.
  const cv = cartelVende(); cv.children[0].children[0].visible = false;
  cv.position.set(-1.75 - 0.278, Y0 + 1.45 - 1.014, 0.19); scene.add(cv);
  // Llanta vieja tirada en el pasto.
  const llanta = mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 24), mat("#262427", { r: 0.9 })); llanta.rotation.set(-PI / 2 + 0.15, 0, 0.3); llanta.position.set(-3.4, 0.1, 3.6); scene.add(llanta);
  // Cerca de madera rota a los lados.
  const cerca = mat("#a08867", { r: 0.9 });
  // (A la derecha no: ahí está la casa de al lado.)
  for (const s of [-1]) for (let i = 0; i < 6; i++) {
    if (i === 2) continue;
    const t = at(mesh(G.box(0.16, 1.1 - (i % 3) * 0.1, 0.05, 0.02), cerca), s * (3.3 + i * 0.32), 0.55 - (i % 3) * 0.05, -0.4); t.rotation.z = (i % 2 ? 0.08 : -0.12) * s; scene.add(t);
  }
  // Fondo: palmeras de los vecinos y arbustos (el barrio sigue vivo; la casa no).
  [[-5.6, -4.2, 3.9, 5], [4.2, -5.4, 4.3, 9], [7.9, -4.6, 3.6, 14], [-7.4, -2.0, 3.4, 21]].forEach(([x, z, h, sd]) => { const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir: x > 0 ? 2.6 : 0.4 }); p.position.set(x, 0, z); scene.add(p); });
  {
    const hm = [mat("#5d7f3c", { r: 0.85 }), mat("#6f8f45", { r: 0.85 })], rb = prng(71);
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; if (s > 0) { rb(); rb(); rb(); continue; } const b = at(mesh(G.sph(0.45 + rb() * 0.35, 16), hm[i % 2]), s * (3.4 + rb() * 3.5), 0.25, -1.5 - rb() * 3); b.scale.y = 0.8; scene.add(b); }
  }
  // Cuervo en el techo (mira la escena).
  const cuervo = new THREE.Group(); cuervo.position.set(0.9, Y0 + 2.7 + 1.45 * 0.62 - 0.1, -1.0); scene.add(cuervo);
  {
    const n = mat("#1d1c22", { r: 0.6 });
    const cu = mesh(G.sph(0.17, 16), n); cu.scale.set(1, 0.9, 1.35); cu.position.y = 0.17; cuervo.add(cu);
    cuervo.add(at(mesh(G.sph(0.11, 16), n), 0, 0.33, 0.14));
    const pico = mesh(new THREE.ConeGeometry(0.04, 0.13, 8), mat("#e0a33a", { r: 0.5 })); pico.rotation.x = PI / 2; pico.position.set(0, 0.32, 0.29); cuervo.add(pico);
    for (const s of [-1, 1]) { const o = at(mesh(G.sph(0.022, 8), mat("#ffffff", { r: 0.3 })), s * 0.06, 0.36, 0.22); cuervo.add(o); }
    const cola = mesh(G.box(0.12, 0.04, 0.22, 0.02), n); cola.position.set(0, 0.16, -0.27); cola.rotation.x = -0.4; cuervo.add(cola);
    sombrasG(cuervo);
  }

  // ---------- el delivery aburrido, con la caja abajo (en las dos manos)
  const ab = deliveryAburrido(); scene.add(ab);
  const cj = caja({ ancho: 0.46, alto: 0.32, fondo: 0.36 });
  const pCarga = cargar(ab, cj, { y: 0.86, z: 0.48, pose: { bend: 0.18, nod: 0.08, shLz: 0.05, shRz: 0.05 } });
  const dCarga = capDedos(ab);
  // La caja va pegada a la mano izquierda (su lugar relativo en la pose de cargar):
  // sube con los brazos entre las dos palmas y nunca se separa de ellas.
  // (Relación del CENTRO de la caja: en el vuelo gira alrededor de su centro.)
  ab.updateMatrixWorld(true);
  const relCajaAb = new THREE.Matrix4().copy(ab.userData.arms[-1].hand.matrixWorld).invert().multiply(cj.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, 0.16, 0));
  // Lanza la caja hacia atrás por encima de la cabeza (los brazos del muñeco no
  // llegan arriba de la cabeza): sube los brazos al frente hasta la altura del
  // pecho y la suelta ahí con impulso hacia arriba; los brazos siguen el gesto.
  // Solo giran los hombros (mismo codo y misma apertura que al cargar): las
  // palmas no se separan y la caja sigue entre ellas hasta soltarla.
  const pArriba = { ...pCarga, shLx: (pCarga.shLx ?? 0) - 1.0, shRx: (pCarga.shRx ?? 0) - 1.0, bend: -0.1, nod: -0.04 };
  const pSigue = { ...pCarga, shLx: (pCarga.shLx ?? 0) - 1.25, shRx: (pCarga.shRx ?? 0) - 1.25, bend: -0.14, nod: -0.06 };
  // Brazos colgando (cara larga).
  const pFlojo = { bend: 0.22, nod: 0.1, shLx: 0.08, shRx: 0.05, shLz: 0.06, shRz: 0.06, elL: -0.25, elR: -0.2 };
  ab.pose(pFlojo); for (const s of [-1, 1]) { ab.userData.dedos[s](0.35); pulgar(ab, s, "normal"); ab.userData.arms[s].hand.quaternion.identity(); }
  const dFlojo = capDedos(ab);
  const cajaDe = new THREE.Group(); scene.add(cajaDe); cajaDe.add(cj); cj.position.set(0, -0.16, 0); cj.rotation.set(0, 0, 0);
  const Mcaja = new THREE.Matrix4();

  // ---------- nuestro conductor (sin casco): entra corriendo con la caja sobre la
  // palma izquierda abierta y el teléfono ya en la oreja derecha (llama mientras
  // llega). No suelta ninguno de los dos.
  const c = comoEnContra(conductor({ casco: false }));
  scene.add(c);
  // (CX 0.85 → 1.28: con el paneo a la vecina la caja de su mano quedaba cortada por el borde izquierdo; auditoría v4, 12.5–13.1.)
  const CX = 1.28, CZ = 2.45;
  c.position.set(CX, 0, CZ);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18, nod: -0.04 };
  const pLlama = { ...P0 };
  // Caja (auditoría v3, 11.0–12.9: iba sobre la punta de los dedos, casi
  // flotando, y tapaba el brazo): una caja más chica, apoyada sobre la palma
  // abierta (la palma bajo el centro de la caja), afuera y a un lado del cuerpo,
  // a la altura de la cintura: el brazo se ve desde el hombro hasta la caja.
  const cj2 = caja({ ancho: 0.36, alto: 0.26, fondo: 0.3 }); scene.add(cj2);
  const RC = cajaEnMano(-1, 0.0);
  c.pose(pLlama); c.updateMatrixWorld(true);
  const CAJA_C = [-0.78, 1.07, 0.16, -0.55]; // centro del fondo de la caja en body (x, y, z) y su giro en y
  {
    const Bc = new THREE.Matrix4().compose(c.userData.body.localToWorld(V(CAJA_C[0], CAJA_C[1], CAJA_C[2])), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, CAJA_C[3], 0)), V(1, 1, 1));
    brazoPara(c, -1, Bc, RC, pLlama);
  }
  // Teléfono en la oreja derecha (auditoría v3: de canto no se veía y parecía
  // que hablaba con el puño): funda naranja, la espalda girada hacia adelante y
  // afuera (se ve de frente) y la punta de abajo hacia la boca.
  const head = c.userData.head;
  const { tel, telG } = telConGrupo(scene, { color: DRC.naranja });
  tel.userData.dibujar([], { nombre: "Cliente", estado: "llamando…", inicial: "C" });
  c.pose(pLlama); c.updateMatrixWorld(true);
  // (Auditoría v5, 11.6–13.1: todavía se veía de canto, un palito naranja junto a la
  // mejilla: la espalda ahora mira más al frente, -0.45/-0.89, y va 4 cm más adelante.)
  const TEL_C = [0.53, -0.13, 0.14, -0.45, -0.89, 0.86, -0.5]; // en la cabeza: centro (x, y, z), pantalla (x, z), punta (y, z)
  const gT = (() => {
    const hq = head.getWorldQuaternion(new THREE.Quaternion());
    const Mt = marcoTel(head.localToWorld(V(TEL_C[0], TEL_C[1], TEL_C[2])), V(TEL_C[3], 0, TEL_C[4]).normalize().applyQuaternion(hq), V(0, TEL_C[5], TEL_C[6]).applyQuaternion(hq));
    return brazoTel(c, 1, Mt, pLlama, V(0, 0, -1).applyQuaternion(hq));
  })();
  c.pose(pLlama); c.updateMatrixWorld(true);
  const ponCaja = enMano(c, -1, cj2), ponTel = enMano(c, 1, telG);
  ponCaja(RC); ponTel(gT.R);
  // Dedos: la izquierda, estirada bajo la caja (a 4 mm del fondo); la derecha, sobre el canto del teléfono.
  c.userData.dedos[-1](0); pulgar(c, -1, "plano"); c.updateMatrixWorld(true); cerrarSobrePlano(c, -1, cj2.children[0]);
  cerrarEnTel(c, 1, tel);

  const llam = pildoraLlamando(); scene.add(llam);
  // Tamaño y altura del globo sobre la cabeza: la letra queda de unos 50 px de alto
  // en la pantalla de 1080x1920 (antes ~30 px) y el globo no toca la cara.
  // (LLAM_Y 0.88 → 1.05, unos 40 px más arriba: tocaba el pelo; auditoría v5, 11.75–12.4.)
  const LLAM_ESC = 1.85, LLAM_Y = 1.05;
  const on = ondas(); scene.add(on);
  // Polvo: al caer la caja, al huir el aburrido y al frenar el conductor.
  const polvoCaja = polvoSuave(6, "#c9b98c", 11); scene.add(polvoCaja);
  const polvoHuye = polvoSuave(8, "#cdbd92", 13); scene.add(polvoHuye);
  const polvoFrena = polvoSuave(7, "#cdbd92", 17); scene.add(polvoFrena);

  // ---------- el remate: la que recibe sale de la casa de AL LADO con el
  // teléfono en la oreja, saluda y dice «¡Aquí estoy!» (check verde).
  const vecina = casaVecina(); vecina.position.set(4.55, 0, -1.1); vecina.rotation.y = -0.25; scene.add(vecina);
  const vec = hombrosEnManga(clienta({ camisa: "turquesa" })); vecina.add(vec);
  const VROT = -0.38;
  vec.rotation.y = VROT;
  const vP0 = { shLx: 0.04, shRx: 0.04, shLz: 0.1, shRz: 0.1, elL: -0.25, elR: -0.25, nod: -0.03 };
  // Sale del zaguán y se para adelante y a la derecha de la puerta abierta: el
  // brazo del saludo queda lejos de la hoja de la puerta (antes la mano se metía
  // detrás de ella y solo asomaba un muñón).
  const VFIN = [0.47, 0.42];
  const vPos = (k) => V(vecina.userData.PX + 0.13 + (VFIN[0] - 0.13) * seg(k, 0.45, 1, E.inOut), vecina.userData.Y0, lerp(-0.55, VFIN[1], k));
  vec.position.copy(vPos(1)); vec.pose(vP0); vec.updateMatrixWorld(true);
  const vtel = telConGrupo(scene, { color: "#f5f1e8" });
  vtel.tel.userData.dibujar([], { nombre: "Delivery Rush", estado: "llamada", inicial: "DR" });
  const vHead = vec.userData.head;
  const gV = (() => {
    const hq = vHead.getWorldQuaternion(new THREE.Quaternion());
    // En la oreja del lado que mira a la cámara (s = 1), por fuera del mechón de pelo.
    // Funda blanca y la espalda girada hacia adelante (se ve de frente, sobre el pelo oscuro).
    const Mt = marcoTel(vHead.localToWorld(V(0.6, -0.13, 0.1)), V(-0.72, 0, -0.62).normalize().applyQuaternion(hq), V(0, 0.86, -0.5).applyQuaternion(hq));
    return brazoTel(vec, 1, Mt, vP0, V(0, 0, -1).applyQuaternion(hq));
  })();
  vec.pose(vP0); vec.updateMatrixWorld(true);
  const ponVTel = enMano(vec, 1, vtel.telG); ponVTel(gV.R);
  cerrarEnTel(vec, 1, vtel.tel);
  // Saludo con la mano izquierda (auditoría v3, 12.3–13.1: con el brazo abierto
  // de lado la mano se metía en la pared de su casa y de la manga solo asomaba un
  // muñón): la mano arriba, al lado de la cabeza y un poco al frente, la palma
  // hacia el conductor y los dedos arriba. Brazo entero a la vista.
  const pOla = { ...vP0 };
  {
    vec.pose(vP0); vec.updateMatrixWorld(true);
    const vb = vec.userData.body, o0 = vb.localToWorld(V(0, 0, 0));
    const dirB = (x, y, z) => vb.localToWorld(V(x, y, z)).sub(o0).normalize();
    vec.userData.arms[-1].hand.quaternion.identity();
    const OLA = [-0.5, 1.62, 0.32];
    alcanzar(vec, -1, vb.localToWorld(V(OLA[0], OLA[1], OLA[2])), dirB(-0.25, 0, 1), pOla, { wN: 0.8, dedosDir: dirB(-0.15, 1, 0.1), wD: 0.8 });
    vec.pose(vP0); vec.updateMatrixWorld(true);
  }
  vec.userData.dedos[-1](0.1);
  const globo = globoDialogo("¡Aquí estoy!"); scene.add(globo);
  const chk = checkSprite(); scene.add(chk);
  // Globo: letra de ~0.25 m (unos 48 px a 15 m de la cámara), a la izquierda de su cabeza.
  const GLOBO_H = 1.18, CHK_TAM = 0.56;

  // X roja gigante (en el espacio de la cámara: siempre tapa el centro de la acción).
  const xG = new THREE.Group(); camera.add(xG); xG.position.set(0, -0.005, -3);
  const rojo = new THREE.MeshStandardMaterial({ color: "#d8121a", emissive: "#b0060c", emissiveIntensity: 0.55, roughness: 0.55 });
  const rojo2 = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.35, roughness: 0.6 });
  const sombraX = new THREE.MeshBasicMaterial({ color: "#4a0d10", transparent: true, depthTest: false, depthWrite: false });
  const barras = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.rotation.z = s * PI / 4; xG.add(b);
    const fr = mesh(G.box(0.88, 0.16, 0.08, 0.05), rojo, false); fr.renderOrder = 12; b.add(fr);
    const borde = mesh(G.box(0.93, 0.205, 0.05, 0.07), rojo2, false); borde.position.z = -0.03; borde.renderOrder = 11; b.add(borde);
    const so = mesh(G.box(0.93, 0.205, 0.02, 0.07), sombraX, false); so.position.set(0.025, -0.03, -0.07); so.renderOrder = 10; b.add(so);
    barras.push(b);
  }
  // Velo que oscurece y quita color a la escena mientras está la X.
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: "#2a2a30", transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  velo.position.z = -3.2; velo.renderOrder = 5; camera.add(velo);
  for (const m of [rojo, rojo2]) { m.depthTest = false; m.depthWrite = false; m.transparent = true; }

  // puerta: se abre la puerta de al lado; contesta: se apaga «Llamando…»; aqui: «¡Aquí estoy!»; check: el check verde.
  // puerta: empieza a abrirse (11 cuadros); sale: la vecina camina del zaguán al porche (17 cuadros).
  const T = { tira: 9.3, suelta: 9.64, cae: 9.95, gira: 9.9, lugar: 10.2, huye: 10.3, xSale: 10.82, llega: 10.78, frena: 11.08, llama: 11.6, puerta: 11.7, sale: 11.84, contesta: 12.3, aqui: 12.45, check: 12.72 };
  const P_CAE = V(-1.05, Y0 + 0.001, 0.55);
  const tmp = V(), tmp2 = V(), eu = new THREE.Euler();
  // El aburrido en el segundo t (pose, lugar y caras). Devuelve el giro del cuerpo.
  function ponerAb(t) {
    // ---------- el aburrido: entra arrastrando los pies, tira la caja hacia atrás sin mirar y se va.
    const vivo = t < 10.75;
    ab.visible = vivo;
    let x = 0, rot = 0.55, p;
    const blink = Math.max(CARA_LARGA.blink, blinkAt(t, 4));
    if (t < T.tira) {
      // Camina despacio (fase lenta) hacia el centro.
      const kw = seg(t, 8.72, 9.28, E.out);
      x = lerp(-1.25, -0.22, kw);
      const w = walk((t - 8.72) * 1.5, 0.55 * (1 - seg(t, 9.15, 9.3)));
      p = { ...pCarga, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: w.y * 0.5 };
      rot = lerp(0.75, 0.0, seg(t, 9.0, 9.3));
    } else if (t < T.gira) {
      x = -0.22; rot = 0;
      // Baja la caja (toma impulso) y la lanza por encima de la cabeza.
      // Baja (4 cuadros) y sube a lanzarla (6 cuadros; antes 3: la caja pasaba de la cintura a la cara en un cuadro).
      const kb = seg(t, T.tira, T.tira + 0.14, E.inOutSine), ku = seg(t, T.tira + 0.14, T.suelta, E.inOutSine);
      p = mezcla(mezcla(pCarga, { ...pCarga, bend: 0.32, knL: 0.25, knR: 0.25, hipL: -0.12, hipR: -0.12, y: -0.04 }, kb * (1 - ku)), pArriba, ku);
      // Al soltar, los brazos siguen el gesto hacia arriba y luego caen flojos.
      p = mezcla(p, pSigue, seg(t, T.suelta, T.suelta + 0.1, E.out));
      p = mezcla(p, pFlojo, seg(t, T.suelta + 0.06, T.gira, E.inOutSine));
    } else {
      // Se da la vuelta y se va por la izquierda; con la X sale corriendo.
      // Giro de 12 cuadros (antes 3: auditoría v4, 9.86–9.96) con un paso: la
      // zancada arranca con el giro y da medio ciclo mientras se voltea.
      rot = lerp(0, -PI / 2 + 0.35, seg(t, T.gira, T.gira + 0.4, E.inOutSine));
      const kRun = seg(t, T.huye, T.huye + 0.24, E.inOutSine);
      const xw = 0.55 * (t - T.gira) * seg(t, T.gira, T.gira + 0.3, E.lin);
      const xr = Math.max(0, t - T.huye) * 9.5 * kRun;
      x = -0.22 - xw - xr;
      const w = walk((t - T.gira) * 1.6 + Math.max(0, t - T.huye) * 3.2 * kRun, (0.5 + kRun * 0.9) * seg(t, T.gira, T.gira + 0.12, E.lin));
      p = { ...mezcla(pFlojo, { bend: 0.35, nod: -0.05, elL: -1.2, elR: -1.2 }, kRun), hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, shLx: w.shLx * (0.4 + kRun), shRx: w.shRx * (0.4 + kRun), y: w.y + 0.12 * Math.sin(PI * seg(t, T.lugar, T.lugar + 0.26, E.lin)) };
    }
    ab.position.set(x, 0, 2.3);
    ab.rotation.y = rot;
    // Sobresalto con la X: ojos muy abiertos y las cejas arriba.
    const susto = seg(t, T.lugar, T.lugar + 0.2) * (1 - seg(t, 10.5, 10.7));
    ab.pose({ ...p, blink: lerp(blink, blinkAt(t, 4), susto), smile: lerp(CARA_LARGA.smile, -1.3, susto), smileW: lerp(CARA_LARGA.smileW, 0.6, susto), brow: lerp(CARA_LARGA.brow, 0.04, susto) });
    cejas(ab, lerp(0.3, 0.5, susto));
    respirar(ab, t, 0.7, 3.6, 1.4);
    // Dedos: agarra la caja hasta soltarla; luego flojos.
    ponDedos(ab, dCarga, dFlojo, seg(t, T.suelta, T.suelta + 0.15));
    ab.updateMatrixWorld(true);
    return rot;
  }
  // La caja en las manos del aburrido (hasta soltarla).
  const cajaEnAb = () => { Mcaja.multiplyMatrices(ab.userData.arms[-1].hand.matrixWorld, relCajaAb); Mcaja.decompose(cajaDe.position, cajaDe.quaternion, cajaDe.scale); };
  // Dónde y cómo la suelta (pose en T.suelta): de ahí sale el vuelo.
  ponerAb(T.suelta - 1e-3); cajaEnAb();
  const P0w = cajaDe.position.clone(), e0 = new THREE.Euler().setFromQuaternion(cajaDe.quaternion, "XYZ");
  // Vuelo (centro de la caja): Bézier cúbica que primero sube por delante de la
  // cara (sin tocar la visera), pasa alta por encima y a la izquierda de la
  // cabeza y baja por delante del techito del porche hasta el piso.
  const C_CAE = P_CAE.clone().add(V(0, 0.16, 0));
  const B1 = V(P0w.x - 0.1, 4.1, P0w.z + 0.55), B2 = V(-1.3, 2.3, 1.75);
  const bez = (u, o) => { const a = 1 - u; return o.set(0, 0, 0).addScaledVector(P0w, a * a * a).addScaledVector(B1, 3 * a * a * u).addScaledVector(B2, 3 * a * u * u).addScaledVector(C_CAE, u * u * u); };
  // El giro en x del vuelo termina en -2π (cae derecha): que vaya siempre hacia atrás.
  const rx0 = e0.x > 0 ? e0.x - 2 * PI : e0.x;
  if (globalThis.__dbgB) globalThis.__dbgB.abandonada = { THREE, scene, camera, ab, c, cj, cj2, telG, xG, casa, vec, vecina, gT, gV };

  return {
    scene, camera, bloom: 0.35, vig: 0.3,
    update(t) {
      // ---------- cámara: plano general que se acerca; temblor con la X; sigue al conductor;
      // con «quien lo recibe» se corre a la derecha y abre: aparece la casa de al lado
      // (antes de que se abra la puerta: la vecina sale caminando ya en cuadro; auditoría v3, 12.27).
      // (KV desde 11.56, antes 11.8: en 12.0 la vecina salía cortada por el borde derecho; auditoría v5.)
      const KV = [11.56, 12.06], CAMV = [2.55, 2.25];
      const k1 = seg(t, 8.72, 10.2, E.inOutSine), k2 = seg(t, 10.85, 12.15, E.inOutSine), kv = seg(t, KV[0], KV[1], E.inOut);
      const [sx, sy] = shake(t, T.lugar, 0.12, 0.45);
      camera.position.set(lerp(lerp(lerp(1.3, 0.9, k1), 1.5, k2), CAMV[0], kv) + sx, lerp(lerp(lerp(2.0, 1.9, k1), 1.82, k2), 1.92, kv) + sy, lerp(lerp(lerp(14.6, 13.8, k1), 12.8, k2), 13.5, kv));
      camera.lookAt(lerp(lerp(lerp(-0.05, -0.1, k1), 0.92, k2), CAMV[1], kv), lerp(lerp(1.55, 1.5, k2), 1.62, kv), lerp(lerp(2.3, 2.4, k2), 1.3, kv));
      camera.updateMatrixWorld(true);

      const rot = ponerAb(t);
      // La caja: en las manos (sube con ellas), vuela hacia atrás girando, rebota en el porche y se queda ahí.
      if (t < T.suelta) {
        cajaEnAb();
      } else {
        const u = seg(t, T.suelta, T.cae, E.lin);
        const pos = bez(u, tmp);
        let rx = lerp(rx0, -2 * PI, u), ry = lerp(e0.y, 0.35, u), rz = lerp(e0.z, 0, u), yb = 0;
        if (t >= T.cae) {
          // Rebote: salta 12 cm y se asienta chueca.
          const kb = seg(t, T.cae, T.cae + 0.26, E.lin);
          yb = 0.13 * Math.sin(PI * kb) * (1 - kb * 0.3);
          rx = -PI * 2; ry = 0.35; rz = 0.12 * Math.sin(PI * kb);
          pos.copy(C_CAE);
        }
        cajaDe.position.set(pos.x, Math.max(pos.y, C_CAE.y) + yb, pos.z);
        cajaDe.rotation.set(rx, ry, rz);
      }
      polvoCaja.position.copy(P_CAE); polvoCaja.update(seg(t, T.cae, T.cae + 0.8, E.lin), 0.55);
      polvoHuye.position.set(-0.75, 0, 2.3); polvoHuye.update(seg(t, T.huye + 0.05, T.huye + 0.9, E.lin), 0.9);

      // ---------- X roja: golpe en «lugar», se queda y sale volando en dos.
      const kx = clamp((t - T.lugar) / 0.2);
      xG.visible = t >= T.lugar && t < T.xSale + 0.3;
      const ex = kx < 1 ? lerp(2.6, 1, E.out(kx)) : 1 + 0.08 * Math.sin(PI * clamp((t - T.lugar - 0.2) / 0.2)) * (1 - clamp((t - T.lugar - 0.2) / 0.2));
      xG.scale.set(ex * (kx < 1 ? 1 : 1 + 0.05 * Math.sin((t - T.lugar) * 30) * Math.exp(-(t - T.lugar) * 6)), ex, 1);
      xG.rotation.z = lerp(-0.4, 0, E.out(kx));
      const ks = seg(t, T.xSale, T.xSale + 0.28, E.in);
      barras.forEach((b, i) => {
        const s = i ? 1 : -1;
        b.position.set(s * 1.6 * ks, -0.9 * ks * ks + 0.25 * ks, 0);
        b.rotation.z = s * PI / 4 + s * 1.2 * ks;
      });
      // Entra en 6 cuadros: crece desde lejos y se va haciendo opaca (nada de golpe).
      rojo.opacity = rojo2.opacity = seg(t, T.lugar, T.lugar + 0.2, E.out); sombraX.opacity = rojo.opacity;
      velo.material.opacity = 0.5 * seg(t, T.lugar, T.lugar + 0.2) * (1 - seg(t, T.xSale - 0.05, T.xSale + 0.25));

      // ---------- nuestro conductor: llega corriendo (caja en la mano, teléfono en la oreja) y busca.
      const vc = t >= T.llega - 0.02;
      c.visible = cj2.visible = telG.visible = vc;
      const kl = seg(t, T.llega, T.frena, E.out);
      c.position.set(lerp(4.2, CX, kl), 0, CZ);
      // Busca con la mirada (la casa abandonada, a su derecha) y con «¡Aquí estoy!» gira hacia la vecina.
      const busca = key(t, [[11.62, 0], [11.95, -0.42], [12.22, -0.38], [12.42, 0], [12.62, 0.66], [13.15, 0.7]]);
      c.rotation.y = lerp(-0.9, 0.1, seg(t, T.llega + 0.15, T.frena + 0.05)) + busca * 0.55;
      const run = 1 - seg(t, T.frena - 0.06, T.frena + 0.1);
      const wr = walk((t - T.llega) * 3.6, 1.35);
      const pRun = { ...pLlama, bend: 0.3, hipL: wr.hipL, hipR: wr.hipR, knL: wr.knL, knR: wr.knR, y: wr.y * 1.5 };
      // Frenazo: se inclina hacia atrás.
      const kf = seg(t, T.frena - 0.08, T.frena + 0.08) * (1 - seg(t, T.frena + 0.12, T.frena + 0.35));
      let pc = mezcla(pRun, { ...pLlama, bend: -0.2, tilt: -0.12, hipL: 0.25, hipR: -0.25, knL: 0.2, knR: 0.1 }, 1 - run);
      pc = mezcla(pc, pLlama, seg(t, T.frena + 0.12, T.frena + 0.35));
      pc.tilt = (pc.tilt ?? 0) * (1 - seg(t, T.frena + 0.12, T.frena + 0.35)) - 0.1 * kf;
      const preocupado = seg(t, T.llama, T.llama + 0.3) * (1 - seg(t, T.aqui, T.aqui + 0.2));
      const alivio = seg(t, T.aqui + 0.04, T.aqui + 0.28);
      const brinco = 0.07 * Math.sin(PI * seg(t, T.aqui + 0.1, T.aqui + 0.42, E.lin));
      c.pose({ ...pc, twist: busca * 0.45, nod: -0.04, lean: -busca * 0.08, y: (pc.y ?? 0) + 0.03 * Math.abs(busca) + brinco, blink: blinkAt(t, 2), smile: lerp(lerp(1, 0.55, preocupado), 1.6, alivio), smileW: lerp(lerp(1, 0.8, preocupado), 1.25, alivio), brow: 0.025 * preocupado + 0.03 * kf + 0.04 * alivio });
      cejas(c, 0.18 * preocupado - 0.06 * alivio, 0, CEJA_REP);
      respirar(c, t, 0.2, 2.6, 1.3);
      c.updateMatrixWorld(true);
      ponCaja(RC); ponTel(gT.R);
      // «Llamando…» y las ondas (hasta que ella contesta).
      telG.getWorldPosition(tmp);
      llam.visible = t >= T.llama && t < T.contesta + 0.22;
      c.userData.head.getWorldPosition(tmp2);
      // Con el paneo a la derecha el globo se corre hacia el centro (no se sale por la izquierda).
      llam.position.set(tmp2.x + 0.05 + 0.85 * kv, tmp2.y + LLAM_Y, tmp2.z + 0.1);
      llam.scale.set(LLAM_ESC * llam.userData.W / 640, LLAM_ESC * llam.userData.H / 640, 1).multiplyScalar(crece(t, T.llama, 0.35) * sale(t, T.contesta, 0.22));
      llam.userData.dibujar(t < T.llama ? 0 : 1 + (Math.floor((t - T.llama) / 0.3) % 3));
      on.position.copy(tmp).add(V(0.12, 0.05, 0.05)); on.quaternion.copy(camera.quaternion);
      on.visible = t >= T.llama && t < T.contesta;
      on.userData.poner(t, T.llama, 1 - seg(t, T.contesta - 0.2, T.contesta, E.lin));
      polvoFrena.position.set(CX + 0.25, 0, CZ + 0.1); polvoFrena.update(seg(t, T.frena - 0.1, T.frena + 0.75, E.lin), 0.7);

      // ---------- la vecina: abre la puerta de al lado, sale con el teléfono en la oreja y saluda.
      // Hasta 86° (a 100° la punta de la hoja se metía en la pared de la casa abandonada).
      // La puerta se abre en 11 cuadros y ella sale caminando en 17 (antes: puerta
      // de golpe y salto del marco al porche en un cuadro; auditoría v4, 12.13–12.23).
      // Está siempre en escena: antes de abrir, dentro del zaguán detrás de la puerta.
      vecina.userData.puerta.rotation.y = -1.5 * seg(t, T.puerta, T.puerta + 0.36, E.inOutSine);
      const kS = seg(t, T.sale, T.aqui - 0.03, E.inOutSine);
      vec.position.copy(vPos(kS));
      const vw = walk(Math.max(0, t - T.sale) * 2.4, 0.7 * seg(t, T.sale, T.sale + 0.1, E.lin) * (1 - seg(t, T.aqui - 0.16, T.aqui, E.lin)));
      const kSal = seg(t, T.aqui - 0.2, T.aqui + 0.12, E.inOutSine);
      const vp = { ...vP0, hipL: vw.hipL, hipR: vw.hipR, knL: vw.knL, knR: vw.knR, y: vw.y * 0.6 };
      // Saluda con la mano izquierda (s = -1); la derecha tiene el teléfono en la oreja.
      for (const n of ["shLx", "shLy", "shLz", "elL"]) vp[n] = lerp(vP0[n] ?? DEF[n] ?? 0, pOla[n] ?? DEF[n] ?? 0, kSal);
      vp.elL += 0.28 * Math.sin((t - T.aqui) * 15) * kSal;
      vec.pose({ ...vp, brow: 0.05, smile: 1.6, smileW: 1.25, blink: blinkAt(t, 3), y: vp.y + 0.05 * Math.sin(PI * seg(t, T.check, T.check + 0.3, E.lin)) });
      respirar(vec, t, 0.4, 2.6, 1.2);
      vec.updateMatrixWorld(true);
      ponVTel(gV.R);
      // «¡Aquí estoy!» a la izquierda de su cabeza (la colita la señala) y el check en la esquina.
      vHead.getWorldPosition(tmp2);
      globo.visible = t >= T.aqui;
      const gs = crece(t, T.aqui, 0.3);
      globo.position.set(tmp2.x - 1.3, tmp2.y + 0.85, tmp2.z + 0.3);
      globo.scale.set(GLOBO_H * globo.userData.aspecto * gs, GLOBO_H * gs, 1);
      chk.visible = t >= T.check;
      // (sobre la esquina de arriba del globo, sin tapar el «!»; la vecina ahora está más a la derecha)
      chk.position.set(tmp2.x + 0.08, tmp2.y + 0.85 + 0.62, tmp2.z + 0.32);
      chk.scale.setScalar(CHK_TAM * crece(t, T.check, 0.3));
      chk.material.rotation = -0.5 * (1 - seg(t, T.check, T.check + 0.3, E.out));
      // El cuervo ladea la cabeza con la X.
      cuervo.rotation.y = -0.4 + 0.3 * Math.sin(t * 1.7) + 0.5 * seg(t, T.lugar, T.lugar + 0.1) * (1 - seg(t, 11.0, 11.3));
    },
  };
}


// ---------------------------------------------------------------- brillos
// Estrella de cuatro puntas con halo (para los ojos y los destellos).
let _estrella;
function estrellaTex() {
  if (_estrella) return _estrella;
  _estrella = canvasTex(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,240,200,.85)"); gr.addColorStop(0.5, "rgba(255,190,110,.18)"); gr.addColorStop(1, "rgba(255,160,80,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 - PI / 2, r = i % 2 ? 9 : 62; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    c.closePath(); c.fill();
  });
  return _estrella;
}
function brillo(color = "#ffd27a") {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrellaTex(), color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.renderOrder = 25;
  return sp;
}
// Estallido de estrellitas desde un punto: update(k 0..1).
function estallido(n, color, seed = 1, R = 0.9, tam = 0.16) {
  const g = new THREE.Group(), r = prng(seed), it = [];
  for (let i = 0; i < n; i++) {
    const s = brillo(color); g.add(s);
    const a = (i / n) * PI * 2 + r() * 0.5, el = (r() - 0.3) * 0.9;
    it.push({ s, d: V(Math.cos(a) * Math.cos(el), Math.sin(el) + 0.25, Math.sin(a) * Math.cos(el) * 0.5).normalize().multiplyScalar(R * (0.6 + r() * 0.5)), tm: tam * (0.6 + r() * 0.7), ph: r() * 6 });
  }
  g.update = (k) => {
    for (const q of it) {
      const e = E.out(clamp(k));
      q.s.visible = k > 0 && k < 1;
      q.s.position.copy(q.d).multiplyScalar(e);
      q.s.scale.setScalar(Math.max(0.0001, q.tm * Math.sin(PI * clamp(k)) * (0.8 + 0.2 * Math.sin(k * 30 + q.ph))));
      q.s.material.rotation = k * 3 + q.ph;
    }
  };
  g.update(0);
  return g;
}

// ---------------------------------------------------------------- playa (motivado)
function tablasPaseoTex() {
  const r = prng(83);
  return canvasTex(512, 512, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ["#d9b98c", "#cfae80", "#e0c49a", "#d4b385"][i % 4]; c.fillRect(0, i * 64, w, 64);
      c.fillStyle = "rgba(90,60,30,.35)"; c.fillRect(0, i * 64 + 60, w, 4);
      for (let k = 0; k < 6; k++) { c.strokeStyle = "rgba(120,85,50,.18)"; c.lineWidth = 2; c.beginPath(); const y = i * 64 + 8 + r() * 48; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2); c.stroke(); }
      const x = r() * w; c.fillStyle = "rgba(90,60,30,.4)"; c.fillRect(x, i * 64, 3, 60);
    }
  }, { repeat: [5, 4] });
}
function marTex() {
  const r = prng(89);
  return canvasTex(512, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3fb9c9"); gr.addColorStop(1, "#57d2cf");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 50; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 6, x + l, y); c.stroke(); }
  }, { repeat: [6, 3] });
}
// Torre de salvavidas de colores (copiada de esc-calle.js).
function torreSalvavidas(o = {}) {
  const g = new THREE.Group();
  const c1 = mat(o.c1 ?? "#f4a6c0", { r: 0.75 }), c2 = mat(o.c2 ?? "#ffd86b", { r: 0.75 }), c3 = mat(o.c3 ?? "#5fc4c0", { r: 0.75 }), blanco = mat("#fbf6ee", { r: 0.8 });
  for (const x of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) g.add(at(mesh(G.box(0.12, 1.5, 0.12, 0.03), blanco), x, 0.75, z));
  g.add(at(mesh(G.box(1.6, 0.1, 1.4, 0.03), blanco), 0, 1.55, 0.1));
  g.add(at(mesh(G.box(1.3, 1.1, 1.1, 0.06), c1), 0, 2.15, 0));
  g.add(at(mesh(G.box(1.32, 0.22, 1.12, 0.04), c2), 0, 1.75, 0));
  g.add(at(mesh(G.box(0.7, 0.5, 0.04, 0.03), mat("#2f5f66", { r: 0.4 })), 0, 2.25, 0.56));
  const techo = at(mesh(new THREE.ConeGeometry(1.15, 0.5, 4), c3), 0, 2.95, 0); techo.rotation.y = PI / 4; g.add(techo);
  const rampa = at(mesh(G.box(0.6, 0.06, 2.0, 0.02), blanco), 0, 0.8, 1.55); rampa.rotation.x = 0.78; g.add(rampa);
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.05, 0.4, 1.4, 0.01), blanco), s * 0.78, 1.8, 0.1));
  return sombrasG(g);
}
function sombrilla(c1, c2, r = 0.9) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.025, 0.025, 1.7, 8), mat("#f7f3ec", { r: 0.7 })), 0, 0.85, 0));
  for (let i = 0; i < 8; i++) g.add(at(mesh(new THREE.ConeGeometry(r, 0.38, 2, 1, true, (i / 8) * PI * 2, PI / 4), mat(i % 2 ? c1 : c2, { r: 0.75, side: THREE.DoubleSide })), 0, 1.75, 0));
  return sombrasG(g);
}
function nube(seed = 1, s = 1) {
  const r = prng(seed), g = new THREE.Group(), m = mat("#ffffff", { r: 0.9, env: 0.5 });
  for (let i = 0; i < 6; i++) { const b = at(mesh(G.sph(0.5 + r() * 0.35, 20), m, false), (i - 2.5) * 0.45 + (r() - 0.5) * 0.2, r() * 0.25, (r() - 0.5) * 0.4); b.scale.y = 0.75; g.add(b); }
  g.scale.setScalar(s);
  return g;
}

// ======================================================================
// 5. MOTIVADO (13.15–17.85)
// Voz: Tu 13.22, conductor 13.30, queda 13.88, ochenta 14.39, cinco 14.97,
// por 15.26, ciento 15.50, tarifa 15.99, está 16.64, motivado 16.93–17.73.
// ======================================================================
export async function motivado(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#4fa6e0", bottom: "#ffe7c6", fog: "#ffe2c0", fogNear: 24, fogFar: 70, fov: 36,
    keyColor: "#ffe0b5", key: 2.7, keyPos: [-5, 9, 7], rimColor: "#bfe6ff", rim: 1.0, rimPos: [6, 5, -6],
    hemiTop: "#fff4e4", hemiBottom: "#b08f62", hemi: 0.8, shadowSize: 7,
  });
  sol.target.position.set(0, 0, 0.5);
  scene.add(camera);
  // Paseo de tablas frente a la playa: baranda celeste, arena, sombrillas,
  // torre de salvavidas, palmeras y el mar turquesa.
  const paseo = mesh(new THREE.PlaneGeometry(30, 9), new THREE.MeshStandardMaterial({ map: tablasPaseoTex(), roughness: 0.85 }), false);
  paseo.rotation.x = -PI / 2; paseo.position.set(0, 0, 2.6); scene.add(paseo);
  const arena = mesh(new THREE.PlaneGeometry(60, 14), mat("#f2deb2", { r: 0.95 }), false);
  arena.rotation.x = -PI / 2; arena.position.set(0, -0.35, -8.6); scene.add(arena);
  const marT = marTex();
  const mar = mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ map: marT, roughness: 0.35, metalness: 0.05 }), false);
  mar.rotation.x = -PI / 2; mar.position.set(0, -0.33, -35); scene.add(mar);
  // Espuma de la orilla.
  const espuma = mesh(new THREE.PlaneGeometry(60, 0.5), mat("#ffffff", { r: 0.6, opacity: 0.85 }), false); espuma.rotation.x = -PI / 2; espuma.position.set(0, -0.32, -15.2); scene.add(espuma);
  // Muro bajo y baranda al borde del paseo.
  const blanco = mat("#f7f1e6", { r: 0.8 }), celeste = mat("#5cc6d0", { r: 0.5, m: 0.2 });
  scene.add(at(mesh(G.box(30, 0.5, 0.3, 0.05), blanco), 0, -0.1, -1.85));
  for (let x = -14; x <= 14; x += 1.1) scene.add(at(mesh(G.cyl(0.035, 0.035, 0.9, 8), celeste), x, 0.6, -1.85));
  scene.add(at(mesh(G.cap(0.05, 30, 8), celeste), 0, 1.05, -1.85)).children.at(-1).rotation.z = PI / 2;
  scene.add(at(mesh(G.cap(0.03, 30, 8), celeste), 0, 0.6, -1.85)).children.at(-1).rotation.z = PI / 2;
  const torre = torreSalvavidas({}); torre.position.set(-3.2, -0.35, -7.2); torre.rotation.y = 0.3; scene.add(torre);
  [["#ff7a8a", "#ffffff", -0.6, -5.0], ["#3fb9c9", "#fff3c4", 2.6, -6.5], ["#ffd23f", "#ff7a3d", 5.4, -4.8], ["#7bd389", "#ffffff", -6.0, -5.5]].forEach(([a, b, x, z]) => { const s = sombrilla(a, b, 0.85); s.position.set(x, -0.35, z); s.rotation.z = 0.08; scene.add(s); });
  [[-2.6, -1.3, 3.6, 3], [3.8, -1.25, 4.0, 8], [-6.4, -1.3, 3.4, 12], [7.6, -1.3, 3.8, 19]].forEach(([x, z, h, sd]) => { const p = palmera({ alto: h, semilla: sd, inclinacion: 0.3, dir: x > 0 ? 2.5 : 0.5 }); p.position.set(x, 0, z); scene.add(p); });
  const nubes = [];
  [[-5, 8.5, -26, 2, 2.2], [4, 9.6, -30, 5, 2.6], [11, 7.6, -28, 9, 1.8]].forEach(([x, y, z, sd, s]) => { const n = nube(sd, s); n.position.set(x, y, z); scene.add(n); nubes.push([n, x]); });
  // Banca y bote de basura del paseo (llenan el frente).
  const banca = new THREE.Group(); banca.position.set(-2.4, 0, 0.6); banca.rotation.y = 0.25; scene.add(banca);
  banca.add(at(mesh(G.box(1.4, 0.08, 0.45, 0.03), mat("#4fb3bf", { r: 0.6 })), 0, 0.45, 0));
  banca.add(at(mesh(G.box(1.4, 0.32, 0.06, 0.03), mat("#4fb3bf", { r: 0.6 })), 0, 0.72, -0.2));
  for (const x of [-0.6, 0.6]) banca.add(at(mesh(G.box(0.07, 0.45, 0.42, 0.02), mat(DRC.carbon, { r: 0.5 })), x, 0.22, 0));
  sombrasG(banca);

  // Moto detenida (frente hacia +x) con la caja de reparto «DR» en la parrilla
  // (se ve desde el primer cuadro: el conductor está a su izquierda, no delante)
  // y la pata de apoyo del lado de la cámara.
  const MX = 1.0;
  const motoG = new THREE.Group(); motoG.position.set(MX, 0, -0.25); motoG.rotation.y = PI / 2; scene.add(motoG);
  const mt = moto(); motoG.add(mt);
  // Pata de apoyo: gira en su perno; abajo, inclinada hacia afuera hasta el piso;
  // arriba, plegada hacia atrás junto al chasis.
  const pataG = new THREE.Group(); pataG.position.set(-0.17, 0.34, -0.1); mt.add(pataG);
  const pataM = mat("#7d828c", { r: 0.4, m: 0.6 });
  pataG.add(at(mesh(G.cyl(0.022, 0.018, 0.36, 8), pataM), 0, -0.18, 0));
  pataG.add(at(mesh(G.box(0.07, 0.02, 0.09, 0.008), pataM), 0, -0.36, 0.0));
  const pataAbajo = new THREE.Euler(0.05, 0, -0.33), pataArriba = new THREE.Euler(1.5, 0, -0.08);
  const qPA = new THREE.Quaternion().setFromEuler(pataAbajo), qPB = new THREE.Quaternion().setFromEuler(pataArriba);
  // Conductor con casco abierto (sin mentonera: se le ve toda la cara y la
  // sonrisa), visor arriba toda la escena: el mismo casco de pie y en la moto.
  // Primero montado, para guardar la pose de la moto.
  const c = conductor({ casco: true, visorAbierto: 1 });
  const cas = c.userData.casco;
  // Hijos de casco(): 2 mentonera, 3 burlete de la ventana, 4 borde de abajo, 6–8 rejilla.
  for (const i of [2, 3, 4, 6, 7, 8]) cas.children[i].visible = false;
  // Cáscara naranja (coronilla, lados y nuca): de frente, de lado y de espaldas se
  // ve el mismo casco naranja (con la cáscara negra, de pie los lados parecían
  // coletas y en la moto, de perfil, parecía otro casco negro).
  { const cn = mat(DRC.naranja, { r: 0.42, side: THREE.DoubleSide }); cas.children[0].material = cn; cas.children[1].material = cn; }
  // Borde de goma nuevo solo por atrás y los lados (de una patilla a la otra).
  {
    const pts = [], R = CASCO.R;
    for (let i = 0; i <= 48; i++) { const f = PI / 2 + 1.0 + ((2 * PI - 2.0) * i) / 48, th = lerp(2.2, 2.42, Math.pow((Math.cos(f - PI / 2) + 1) / 2, 2.2)); pts.push(V(-Math.cos(f) * Math.sin(th) * R, Math.cos(th) * R, Math.sin(f) * Math.sin(th) * R)); }
    cas.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, CASCO.T + 0.006, 8, false), mat("#101013", { r: 0.85 })));
  }
  // Visor bien arriba, echado sobre la coronilla (auditoría v4, 17.36–17.6: de
  // perfil, con el visor a -0.98 sobre la frente, parecía bajado y que la nariz
  // atravesaba el casco). Igual toda la escena: el casco no cambia.
  cas.userData.visor.rotation.x = -1.32;
  const pMoto = montar(mt, c);
  // Manos que envuelven los puños del manillar (auditoría v3, 17.4–17.85: de
  // perfil la mano quedaba encima del puño, a la altura del tanque, y parecía un
  // puño apoyado en él): la palma baja y abraza el puño por arriba y por detrás,
  // la muñeca la orienta (palma hacia abajo y al frente) y los dedos se cierran
  // alrededor del puño por delante y por abajo (a 4 mm, sin atravesarlo).
  {
    mt.updateMatrixWorld(true);
    const arriba = V(0, 1, 0).transformDirection(mt.matrixWorld), frente = V(0, 0, 1).transformDirection(mt.matrixWorld);
    const PAL = [0.065, -0.06, 0.9];
    for (const s of [-1, 1]) {
      const cp = mt.userData.punos[s].localToWorld(V(s * 0.03, 0, 0));
      const obj = cp.clone().addScaledVector(arriba, PAL[0]).addScaledVector(frente, PAL[1]);
      const nrm = arriba.clone().negate().addScaledVector(frente, PAL[2]).normalize();
      const dd = frente.clone().addScaledVector(arriba, -0.7).normalize();
      c.userData.arms[s].hand.quaternion.identity();
      alcanzar(c, s, obj, nrm, pMoto, { wN: 0.6, dedosDir: dd, wD: 0.6 });
      c.pose(pMoto);
      const xh = nrm.clone().multiplyScalar(-s), yh = dd.clone().negate();
      yh.addScaledVector(xh, -yh.dot(xh)).normalize();
      muneca(c, s, new THREE.Matrix4().makeBasis(xh, yh, new THREE.Vector3().crossVectors(xh, yh)).setPosition(obj));
    }
    c.pose(pMoto);
    for (const s of [-1, 1]) { c.userData.dedos[s](1); cerrarSobre(c, s, mt.userData.punos[s].getObjectByName("puno")); }
  }
  const dMoto = capDedos(c);
  const posMoto = c.position.clone();
  // De pie a la izquierda de la moto, del lado de la cámara (coordenadas de la moto).
  const posPie = V(-1.0, 0, -(MX + 0.6)), rotPie = -PI / 2 + 0.22;
  c.position.copy(posPie); c.rotation.set(0, rotPie, 0);
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18 };
  // Mira el teléfono: lo tiene agarrado en la mano derecha (s = 1), frente al pecho,
  // la pantalla hacia los ojos (los dedos cruzan el teléfono por detrás y envuelven el canto).
  const pLee = { ...P0, nod: 0.2, bend: 0.05, shLz: 0.18, elL: -0.25 };
  c.pose(pLee); c.updateMatrixWorld(true);
  // Funda naranja: se distingue sobre la chaqueta negra (de frente se ve el dorso del teléfono).
  const { tel, telG } = telConGrupo(scene, { color: DRC.naranja });
  tel.userData.dibujar([{ texto: "¡Pago recibido!", mio: false }, { texto: "85 % es tuyo", mio: false }], { nombre: "Delivery Rush", estado: "en línea", inicial: "DR" });
  const gTel = (() => {
    // Los brazos del muñeco son cortos: apuntado justo a los ojos el teléfono
    // quedaba acostado sobre la mano. Va casi de pie a la altura de la barbilla,
    // inclinado hacia la cara, agarrado por la parte de abajo (los dedos envuelven
    // el canto): de frente se ve el teléfono asomando sobre el puño.
    const b = c.userData.body, o0 = b.localToWorld(V(0, 0, 0));
    const C = b.localToWorld(V(0.16, 1.44, 0.5));
    const nS = o0.clone().sub(b.localToWorld(V(0, 0, 1))).add(V(0, 0.75, 0)).normalize();
    const Mt = marcoTel(C, nS, V(0, 1, 0));
    const haciaDentro = b.localToWorld(V(-1, 0, 0)).sub(o0);
    // zc 0.03: la mano agarra el teléfono por el medio (antes, por la punta de
    // abajo, y parecía apoyado encima del puño: auditoría v3, 14.5).
    return brazoTel(c, 1, Mt, pLee, haciaDentro, 0.03);
  })();
  c.pose(pLee); c.updateMatrixWorld(true);
  const ponTel = enMano(c, 1, telG); ponTel(gTel.R);
  cerrarEnTel(c, 1, tel); pulgarEnPantalla(c, 1);
  const dLee = capDedos(c);
  // Lo guarda en el bolsillo de la chaqueta (abajo, adelante, del lado de la mano
  // del teléfono; ribete naranja). Auditoría v5, 16.53–16.57: en el MP4 el teléfono
  // iba de canto (la palma hacia la cadera) y de él solo asomaba una tirita que se
  // iba en 2 cuadros. Ahora: la mano lo lleva parado contra la chaqueta, la espalda
  // naranja hacia la cámara, agarrado por la punta de arriba, con la punta de abajo
  // en la boca del bolsillo (pBol0); lo empuja hacia abajo (la mano baja BAJA m) y
  // en el mismo tramo el teléfono se le resbala entre los dedos (DESL): entra todo,
  // de abajo hacia arriba, en 8 cuadros. Lo que pasó la boca se recorta con un plano
  // (en el espacio del torso, spine); la mano queda en la boca, vacía, y sube a los puños.
  // Boca del bolsillo en spine: sobre la superficie del torso (cápsula de radio 0.36,
  // centro en y 0.33, aplastada a 0.82 en z), su normal y su tangente.
  const BOCA = V(0.16, 0.13, 0), RTX = 0.359, RTZ = 0.359 * 0.82;
  const zSup = (x) => RTZ * Math.sqrt(Math.max(0, 1 - (x / RTX) ** 2));
  BOCA.z = zSup(BOCA.x);
  const NB = V(BOCA.x / RTX ** 2, 0, BOCA.z / RTZ ** 2).normalize();
  const BAJA = 0.2, ZC_BOL = -0.09, DESL = TH + 0.012 - BAJA;
  // La misma inclinación al empujar (la boca no se mueve mientras entra).
  const pBol0 = { ...P0, nod: 0.08, bend: 0.14 }, pBol1 = { ...P0, nod: 0.12, bend: 0.14 };
  const marcoBolsa = (dy) => {
    const sp = c.userData.spine, o0 = sp.localToWorld(V(0, 0, 0));
    const C = BOCA.clone().addScaledVector(NB, TT / 2 + 0.008); C.y += TH / 2 + 0.006 - dy;
    return marcoTel(sp.localToWorld(C), sp.localToWorld(NB.clone().negate()).sub(o0).normalize(), sp.localToWorld(V(0, 1, 0)).sub(o0));
  };
  // El mismo sentido del agarre que al leer (gTel.a): sin dar la vuelta al teléfono en la mano.
  const RB = telEnMano(1, gTel.a, ZC_BOL);
  const errBolsa = [];
  const bolsaEn = (p, dy) => {
    c.pose(p); c.updateMatrixWorld(true);
    c.userData.arms[1].hand.quaternion.identity();
    const Mt = marcoBolsa(dy);
    brazoPara(c, 1, Mt, RB, p);
    ponTel(RB); cerrarEnTel(c, 1, tel);
    errBolsa.push(+V().setFromMatrixPosition(telG.matrixWorld).distanceTo(V().setFromMatrixPosition(Mt)).toFixed(3));
    return capDedos(c);
  };
  const dBol0 = bolsaEn(pBol0, 0), dBol1 = bolsaEn(pBol1, BAJA);
  // Ribete naranja de la boca del bolsillo, pegado a la chaqueta (sigue su curva).
  {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const x = BOCA.x - (TW / 2 + 0.03) * NB.z + (i / 12) * (TW + 0.06) * NB.z; pts.push(V(x, BOCA.y, zSup(x) + 0.006)); }
    const lab = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.009, 8, false), mat(DRC.naranja, { r: 0.55 }), false);
    c.userData.spine.add(lab);
  }
  // Puño arriba: los dos brazos en V, manos cerradas (¡vamos!).
  const pPuno = { ...P0, shLx: -0.2, shLz: 2.55, elL: -0.45, shRx: -0.2, shRz: 2.55, elR: -0.45, bend: -0.08, nod: -0.12 };
  c.pose(pPuno); for (const s of [-1, 1]) c.userData.arms[s].hand.quaternion.identity(); c.userData.dedos[-1](1); c.userData.dedos[1](1);
  const dPuno = capDedos(c);
  c.pose(P0); for (const s of [-1, 1]) c.userData.dedos[s](0.4);
  const dLibre = capDedos(c);
  // Subirse a la moto (auditoría v4, 17.13–17.40: saltaba por delante, las
  // piernas atravesaban la rueda delantera y el casco parecía caerle a los ojos
  // al agacharse). Ahora la moto no se mueve: él trota con los puños arriba hasta
  // el lado de la moto que da a la cámara (junto al asiento, mirando al frente de
  // la moto) y monta por el lado: se impulsa, la pierna izquierda pasa por encima
  // del asiento hacia el otro lado y cae sentado. Sin agacharse: la cabeza no se
  // inclina y el casco se ve igual.
  const posLado = V(-0.62, 0, -0.5);
  // Lugar del montar (k 0..1; auditoría v5, 17.30–17.43: en el MP4 pasaba del piso
  // a estar de pie sobre la moto y las piernas atravesaban el asiento). El asiento
  // le queda más alto que la cadera (muñeco chico): da un brinco de lado. Primero
  // sube en su lugar (encoge la pierna de la moto: la rodilla arriba), cuando ya
  // está más alto que el asiento se corre por encima de él y baja sentado.
  // MONTA_Y: cuánto más alto que sentado pasa por encima del asiento.
  const MONTA_Y = 0.2;
  const montarEn = (k, o) => {
    const kx = E.inOutSine(seg(k, 0.3, 0.82, E.lin));
    const yPk = posMoto.y + MONTA_Y;
    const y = k < 0.5 ? yPk * E.inOutSine(k / 0.5) : lerp(yPk, posMoto.y, E.inOutSine(seg(k, 0.55, 1, E.lin)));
    o.set(lerp(posLado.x, posMoto.x, kx), y, lerp(posLado.z, posMoto.z, kx));
    return o;
  };
  // Pierna de la moto encogida (la rodilla arriba) mientras pasa por encima del asiento.
  const ENCOGE = { hip: -1.75, kn: 2.15, hipz: 0.65 };
  // «85 %» grande que sale del teléfono, sobre una placa carbón con borde naranja.
  const cartel = new THREE.Group(); scene.add(cartel);
  const placa = new THREE.Group(); cartel.add(placa);
  placa.add(mesh(G.box(1.86, 0.98, 0.12, 0.2), mat(DRC.naranja, { r: 0.55 })));
  placa.add(at(mesh(G.box(1.74, 0.86, 0.14, 0.15), mat(DRC.carbon, { r: 0.6 })), 0, 0, 0.01));
  const n85 = text3d(ctx.font, "85", { size: 0.6, depth: 0.12, bevel: 0.02, bevelSize: 0.014, mat: mat("#ffffff", { r: 0.45 }), side: mat("#d9d9de", { r: 0.6 }) });
  const nPct = text3d(ctx.font, "%", { size: 0.48, depth: 0.12, bevel: 0.02, bevelSize: 0.014, mat: mat(DRC.naranja, { r: 0.5 }), side: mat(DRC.naranja2, { r: 0.6 }) });
  const g85 = new THREE.Group(); g85.position.set(-0.3, 0, 0.12); g85.add(n85); cartel.add(g85);
  const gPct = new THREE.Group(); gPct.position.set(0.52, -0.02, 0.12); gPct.add(nPct); cartel.add(gPct);
  // Su lugar final, fijo en la pantalla (arriba a la derecha de la acción, a 6 m de la cámara).
  const CARTEL_CAM = V(0.43, 0.5, -6), CARTEL_ESC = 0.5;
  const CARTEL = V();
  mt.updateMatrixWorld(true);
  const chispas = estallido(14, "#ffcf6a", 5, 1.3, 0.22); scene.add(chispas);
  const chispasPuno = estallido(12, "#ffe08a", 9, 0.9, 0.2); scene.add(chispasPuno);
  // Ojos que se iluminan.
  const brillos = [brillo("#ffd27a"), brillo("#ffd27a")]; brillos.forEach((b) => scene.add(b));
  // Polvo suave a ras del piso: bajo la rueda de atrás al arrancar y bajo los pies al montar.
  const polvoArr = polvoSuave(7, "#e2c99c", 23); scene.add(polvoArr);
  const polvoCae = polvoSuave(5, "#e2c99c", 29); scene.add(polvoCae);
  const tmp = V(), tmp2 = V();
  // bolsa: la mano lleva el teléfono a la boca del bolsillo (7 cuadros); entra: lo empuja y
  // entra todo (8 cuadros, lo que pasa la boca se recorta); suelta: la mano sale vacía;
  // corre–lado: trota al lado de la moto (8 cuadros); lado–monta: brinca de lado a la moto (10 cuadros);
  // pata: sube la pata (6 cuadros); arranca: sale la moto (sonido de arranque).
  const T = { mira: 13.25, sale85: 14.39, pct: 15.26, ojos: 14.95, bolsa: 16.2, entra: 16.44, suelta: 16.7, fuera85: 16.62, puno: 16.93, corre: 16.96, lado: 17.22, monta: 17.56, pata: 17.52, arranca: 17.58 };
  // Bolsillo: lo que del teléfono pasó la boca se recorta con un plano (en el
  // torso, por BOCA, hacia arriba). Materiales propios del teléfono (los
  // de mat() se comparten) con el plano siempre puesto; fuera del bolsillo el plano
  // queda lejos y no recorta nada. (Verificado en el render real: el recorte sí
  // funciona en el MP4; lo que fallaba era que el teléfono iba de canto.)
  ctx.renderer.localClippingEnabled = true;
  const planoBolsa = new THREE.Plane(V(0, 1, 0), 1e4);
  telG.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [planoBolsa]; o.material.clipShadows = true; } });
  const bUp = V(), bocaW = V();
  if (globalThis.__dbgB) globalThis.__dbgB.motivado = { THREE, scene, camera, c, mt, motoG, telG, cartel, gTel, pataG, errBolsa, planoBolsa };

  return {
    scene, camera, bloom: 0.45, vig: 0.26,
    update(t) {
      // Cámara: se acerca a su cara con el 85 % y abre para el salto y el arranque.
      const kc = seg(t, 13.15, 15.4, E.inOutSine), ka = seg(t, 16.1, 17.4, E.inOut), kr = seg(t, 17.5, 17.85, E.inOut);
      const [sx, sy] = shake(t, T.puno, 0.05, 0.3);
      // (El encuadre de antes corrido 0.35 m a la izquierda: el conductor ahora está junto a la caja «DR», no delante.)
      camera.position.set(lerp(lerp(-0.05, 0.1, kc), 0.2, ka) + 0.9 * kr + sx, lerp(lerp(1.85, 1.98, kc), 1.9, ka) + sy, lerp(lerp(11.2, 9.6, kc), 10.9, ka));
      camera.lookAt(lerp(lerp(-0.2, -0.1, kc), 0.2, ka) + 1.0 * kr, lerp(lerp(1.4, 1.58, kc), 1.45, ka), lerp(0.3, 0.4, kc));
      camera.updateMatrixWorld(true);
      nubes.forEach(([n, x]) => { n.position.x = x + t * 0.08; });
      marT.offset.set(t * 0.012, -t * 0.02);

      // ---------- poses del conductor
      let p, dA = dLee, dB = dLee, kd = 0;
      const kB = seg(t, T.bolsa, T.entra, E.inOutSine);                 // la mano lleva el teléfono a la boca del bolsillo (7 cuadros)
      const kIn = seg(t, T.entra, T.suelta, E.inOutSine);               // lo empuja adentro (8 cuadros)
      const kP0 = seg(t, T.suelta, T.puno, E.inOutSine);                // de la cadera a los puños arriba (7 cuadros)
      const kM = seg(t, T.lado, T.monta, E.lin);                        // montar (10 cuadros)
      const kCo = seg(t, T.corre, T.lado, E.inOutSine);                 // trote hasta el lado de la moto (8 cuadros)
      if (t < T.bolsa) { p = { ...pLee }; }
      else if (t < T.entra) { p = mezcla(pLee, pBol0, kB); dA = dLee; dB = dBol0; kd = kB; }
      else if (t < T.suelta) { p = mezcla(pBol0, pBol1, kIn); dA = dBol0; dB = dBol1; kd = kIn; }
      else if (t < T.lado) {
        p = mezcla(pBol1, pPuno, kP0); dA = dBol1; dB = dPuno; kd = kP0;
        // Bombea los puños mientras trota (ciclo de 0.3 s: 9 cuadros).
        const bo = 0.16 * Math.sin(Math.max(0, t - T.puno) * 2 * PI / 0.3) * seg(t, T.puno, T.puno + 0.1, E.lin) * (1 - seg(t, T.lado - 0.12, T.lado, E.lin));
        p.shLz += bo; p.shRz += bo;
        // Trote: la zancada arranca y para suave.
        const w = walk(Math.max(0, t - T.corre) * 2.6, 0.75 * Math.sin(PI * kCo));
        Object.assign(p, { hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: w.y * 1.4 });
      }
      else {
        // Monta: los brazos van de arriba a los puños del manubrio y el cuerpo se inclina
        // al frente mientras la cabeza se levanta (la cara mira siempre al frente).
        const kb = E.inOutSine(kM);
        p = mezcla(pPuno, pMoto, kb); dA = dPuno; dB = dMoto; kd = kb;
        // Piernas (medido: la derecha, s = 1, es la del lado de la moto): la derecha se
        // encoge con la rodilla arriba mientras sube, pasa así por encima del asiento y
        // baja al otro lado al estribo; la izquierda (la de la cámara) se dobla en el
        // brinco (la rodilla al frente) y llega al estribo de este lado.
        const kE = E.inOutSine(seg(kM, 0, 0.35, E.lin)), kR = E.inOutSine(seg(kM, 0.7, 1, E.lin));
        p.hipR = lerp(lerp(0, ENCOGE.hip, kE), pMoto.hipR, kR);
        p.knR = lerp(lerp(0, ENCOGE.kn, kE), pMoto.knR, kR);
        // (La pierna se abre hacia la moto solo cuando ya está arriba: antes la rodilla rozaba el canto del asiento.)
        p.hipzR = lerp(lerp(0, ENCOGE.hipz, E.inOutSine(seg(kM, 0.25, 0.5, E.lin))), pMoto.hipzR, kR);
        // (La izquierda se dobla ya en el brinco: colgando estirada parecía de pie sobre la moto.)
        const kL = E.inOutSine(seg(kM, 0.12, 0.55, E.lin));
        p.hipL = lerp(0, pMoto.hipL, kL); p.knL = lerp(0, pMoto.knL, kL); p.hipzL = lerp(0, pMoto.hipzL, kL);
      }
      // Antes del 85 % lee tranquilo; con el 85 % se le iluminan los ojos y sonríe grande.
      const kO = seg(t, T.ojos, T.ojos + 0.3, E.out);
      const feliz = Math.max(kO, seg(t, T.sale85, T.sale85 + 0.3) * 0.5);
      const vivo = { blink: t > T.ojos - 0.05 && t < 16.2 ? 0 : blinkAt(t, 6), smile: lerp(0.9, 1.7, feliz), smileW: lerp(1, 1.3, feliz), brow: lerp(0, 0.05, feliz) };
      // Al leer, mira el teléfono; con el 85 % levanta la cara (sorpresa).
      const nodSor = -0.25 * seg(t, T.sale85 + 0.05, T.sale85 + 0.3, E.outBack) * (1 - seg(t, 15.9, 16.3));
      c.pose({ ...p, ...vivo, nod: (p.nod ?? 0) + nodSor, look: 0.15 * seg(t, T.sale85, T.sale85 + 0.3) * (1 - seg(t, 15.9, 16.3)) });
      cejas(c, 0.12 - 0.17 * kO);
      ponDedos(c, dA, dB, kd);
      respirar(c, t, 0.5, 2.4, 1.3);
      // Lugar: de pie; trota al lado de la moto; monta por el lado.
      if (t < T.lado) c.position.lerpVectors(posPie, posLado, kCo); else montarEn(kM, c.position);
      // Giro: de frente a la cámara a mirar al frente de la moto, durante el trote (10 cuadros).
      c.rotation.y = lerp(rotPie, 0, seg(t, T.corre, T.lado + 0.04, E.inOutSine));
      c.updateMatrixWorld(true);
      // Teléfono: en la mano; al llegar a la boca del bolsillo la mano lo empuja y se le
      // resbala entre los dedos (el centro baja en el agarre: zc). Lo que pasó la boca
      // se recorta. Cuando ya entró todo (la punta de arriba bajo la boca) se esconde.
      ponTel(t < T.bolsa ? gTel.R : telEnMano(1, gTel.a, t < T.entra ? lerp(0.03, ZC_BOL, kB) : ZC_BOL - DESL * kIn));
      if (t >= T.entra - 0.04) {
        const sp = c.userData.spine;
        bUp.set(0, 1, 0).transformDirection(sp.matrixWorld);
        sp.localToWorld(bocaW.copy(BOCA));
        planoBolsa.setFromNormalAndCoplanarPoint(bUp, bocaW);
      } else planoBolsa.set(V(0, 1, 0), 1e4);
      telG.visible = t < T.suelta;
      // «85» sale del teléfono y crece; «%» en «por ciento».
      telG.getWorldPosition(tmp);
      CARTEL.copy(CARTEL_CAM); camera.localToWorld(CARTEL);
      const k85 = seg(t, T.sale85, T.sale85 + 0.4, E.out);
      cartel.position.lerpVectors(tmp, CARTEL, k85); cartel.position.y += 0.35 * Math.sin(PI * k85) + 0.03 * Math.sin(t * 2.4) * k85;
      cartel.quaternion.copy(camera.quaternion);
      cartel.visible = t >= T.sale85 && t < T.fuera85 + 0.25;
      const s85 = crece(t, T.sale85, 0.45) * sale(t, T.fuera85, 0.25);
      cartel.scale.setScalar(CARTEL_ESC * s85 * (1 - 0.1 * Math.sin(PI * seg(t, T.pct, T.pct + 0.2))));
      gPct.scale.setScalar(crece(t, T.pct, 0.35));
      g85.scale.setScalar(1 + 0.08 * Math.sin(PI * seg(t, 14.97, 15.2)));
      // El «85» va centrado en la placa (sin hueco) y se corre a la izquierda cuando entra el «%».
      g85.position.x = lerp(0, -0.3, seg(t, T.pct - 0.04, T.pct + 0.22, E.outBack));
      chispas.position.copy(CARTEL); chispas.scale.setScalar(0.6); chispas.update(seg(t, T.pct - 0.05, T.pct + 0.75, E.lin));
      // Brillo en los ojos.
      c.userData.eyes.forEach((e, i) => {
        e.eye.getWorldPosition(tmp2); tmp2.addScaledVector(V().subVectors(camera.position, tmp2).normalize(), 0.06);
        const b = brillos[i]; b.position.copy(tmp2);
        const kb = seg(t, T.ojos, T.ojos + 0.25, E.outBack) * (1 - seg(t, 16.15, 16.4));
        b.visible = kb > 0.001;
        b.scale.setScalar(Math.max(0.0001, kb * (0.3 + 0.05 * Math.sin(t * 14 + i))));
        b.material.rotation = t * 1.5 + i;
      });
      c.userData.arms[-1].hand.getWorldPosition(tmp);
      chispasPuno.position.copy(tmp); chispasPuno.update(seg(t, T.puno, T.puno + 0.6, E.lin));
      // Moto: QUIETA en su lugar hasta que arranca (antes brincaba bajo él); al sentarse
      // se hunde 4 cm en la suspensión (8 cuadros), sube la pata (6 cuadros) y arranca.
      const dv = t > T.arranca ? 0.5 * 10 * (t - T.arranca) ** 2 : 0;
      motoG.position.set(MX + dv, -0.04 * Math.sin(PI * seg(t, T.monta - 0.08, T.monta + 0.2, E.lin)), -0.25);
      mt.userData.rodar(dv);
      mt.rotation.x = -0.06 * seg(t, T.arranca, T.arranca + 0.2, E.inOutSine) * (1 - seg(t, 17.72, 17.85, E.inOutSine));
      pataG.quaternion.copy(qPA).slerp(qPB, seg(t, T.pata, T.pata + 0.2, E.inOutSine));
      polvoArr.position.set(MX + dv - 0.78, 0, -0.25); polvoArr.update(seg(t, T.arranca, T.arranca + 0.8, E.lin), 0.7);
      polvoCae.position.set(MX - 0.4, 0, 0.12); polvoCae.update(seg(t, T.monta - 0.1, T.monta + 0.7, E.lin), 0.5);
    },
  };
}

// ---------------------------------------------------------------- foto
// Ventanita de café y bodega de Florida (frente +z, base en y = 0): pared
// amarilla, ventana con mostrador, estantes con productos adentro, toldo a
// rayas y letrero «BODEGA».
function ventanita() {
  const g = new THREE.Group();
  const pared = mat("#f6d77a", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 });
  // Pared con el hueco de la ventana (cuatro piezas).
  const W = 3.6, H = 3.3, VW = 1.7, VY0 = 1.0, VY1 = 2.32;
  g.add(at(mesh(G.box(W, VY0, 0.3, 0.04), pared), 0, VY0 / 2, 0));
  g.add(at(mesh(G.box(W, H - VY1, 0.3, 0.04), pared), 0, (H + VY1) / 2, 0));
  for (const s of [-1, 1]) g.add(at(mesh(G.box((W - VW) / 2, VY1 - VY0, 0.3, 0.04), pared), s * (W + VW) / 4, (VY0 + VY1) / 2, 0));
  g.add(at(mesh(G.box(W + 0.1, 0.2, 0.36, 0.05), mat("#3fae9f", { r: 0.75 })), 0, 0.1, 0));
  // Mostrador de la ventana.
  // (Hondo hasta z = 0.82: el paquete cabe entero en la punta, junto a la pared.)
  g.add(at(mesh(G.box(VW + 0.3, 0.08, 0.97, 0.03), mat("#c98a52", { r: 0.6 })), 0, VY0 + 0.04, 0.335));
  // Adentro: fondo, estantes y productos de colores.
  g.add(at(mesh(G.box(W - 0.1, H - 0.1, 0.1, 0.02), mat("#e9dcc6", { r: 0.9 })), 0, H / 2, -1.2));
  const r = prng(97), cols = ["#e2554f", "#3fae9f", "#ffd23f", "#5b7fd6", "#ff8a5c", "#7bc96f", "#f3f1ea"];
  for (const y of [1.3, 1.75, 2.2]) {
    g.add(at(mesh(G.box(2.4, 0.04, 0.3, 0.01), mat("#a87a4a", { r: 0.7 })), 0, y, -1.05));
    for (let x = -1.1; x < 1.1; x += 0.15 + r() * 0.06) {
      const h = 0.14 + r() * 0.14, lata = r() < 0.5;
      const o = lata ? mesh(G.cyl(0.05, 0.05, h, 12), mat(cols[Math.floor(r() * cols.length)], { r: 0.5 })) : mesh(G.box(0.1, h, 0.08, 0.01), mat(cols[Math.floor(r() * cols.length)], { r: 0.6 }));
      o.position.set(x, y + 0.02 + h / 2, -1.05); g.add(o);
    }
  }
  // Piso de adentro y paredes laterales (que no se vea el vacío).
  g.add(at(mesh(G.box(W - 0.2, 0.05, 1.3, 0.01), mat("#cbb79a", { r: 0.9 })), 0, 0.02, -0.6));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.08, H, 1.3, 0.01), mat("#e9dcc6", { r: 0.9 })), s * (W / 2 - 0.1), H / 2, -0.6));
  g.add(at(mesh(G.box(W - 0.2, 0.08, 1.3, 0.01), mat("#d9c9ad", { r: 0.9 })), 0, H - 0.05, -0.6));
  // Toldo a rayas sobre la ventana.
  const rayas = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#e2554f"; c.fillRect((i * w) / 10, 0, w / 10 + 1, h); } });
  const toldo = at(mesh(G.box(VW + 0.5, 0.06, 0.75, 0.02), new THREE.MeshStandardMaterial({ map: rayas, roughness: 0.7 })), 0, VY1 + 0.25, 0.45); toldo.rotation.x = 0.38; g.add(toldo);
  // Letrero «BODEGA».
  const tx = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = "#2b2c32"; roundRect(c, 0, 0, w, h, 60); c.fill(); c.fillStyle = "#ffe9a8"; c.font = "700 170px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BODEGA", w / 2, h / 2 + 8); });
  g.add(at(mesh(G.box(1.9, 0.48, 0.06, 0.04), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0.15 })), 0, H - 0.25, 0.18));
  // Maceta junto a la puerta.
  g.add(at(mesh(G.cyl(0.25, 0.2, 0.45, 20), mat("#e9876a", { r: 0.8 })), W / 2 - 0.35, 0.22, 0.45));
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph(0.2, 14), mat(i % 2 ? "#4e9a46" : "#66b552", { r: 0.8 })), W / 2 - 0.35 + (i - 1.5) * 0.1, 0.6 + (i % 2) * 0.12, 0.45));
  g.userData = { VY0, mostrador: V(0, VY0 + 0.08, 0.2) };
  return sombrasG(g);
}
// Frente de la casa de Ana (base en y = 0, frente +z): puerta de 2.6 m (Ana mide
// 2.5 con el pelo) con bisagra a la derecha que abre hacia afuera, zaguán hueco
// detrás (de ahí sale Ana), escalón, tapete, lámpara, ventana y una maceta.
// userData: { puerta (grupo de la bisagra), Y0 (piso del zaguán y del escalón) }.
function frenteCasa() {
  const g = new THREE.Group();
  const pared = mat("#a9e3cf", { r: 0.85 }), blanco = mat("#fbf6ee", { r: 0.8 });
  const W = 3.6, H = 3.3, Y0 = 0.12, PW = 1.04, PH = 2.6, ZF = 0.7;
  // Pared en tres piezas alrededor del hueco de la puerta, y el zaguán detrás.
  g.add(at(mesh(G.box((W - PW) / 2, H, 0.3, 0.04), pared), -(W + PW) / 4, H / 2, -0.15));
  g.add(at(mesh(G.box((W - PW) / 2, H, 0.3, 0.04), pared), (W + PW) / 4, H / 2, -0.15));
  g.add(at(mesh(G.box(PW, H - PH - Y0, 0.3, 0.02), pared), 0, (H + PH + Y0) / 2, -0.15));
  g.add(at(mesh(G.box(PW, PH, 0.04, 0.01), mat("#f3d9b0", { r: 0.9 })), 0, Y0 + PH / 2, -ZF));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.04, PH, ZF, 0.01), mat("#f3d9b0", { r: 0.9 })), s * (PW / 2 + 0.02), Y0 + PH / 2, -ZF / 2));
  g.add(at(mesh(G.box(PW, 0.04, ZF, 0.01), mat("#efe3cf", { r: 0.9 })), 0, Y0 + PH + 0.02, -ZF / 2));
  g.add(at(mesh(G.box(PW + 0.08, Y0, ZF, 0.01), mat("#b07a4a", { r: 0.8 })), 0, Y0 / 2, -ZF / 2));
  g.add(at(mesh(G.sph(0.07, 12), new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffd27a", emissiveIntensity: 1.1 }), false), 0, Y0 + PH - 0.14, -ZF / 2));
  g.add(at(mesh(G.box(W + 0.1, 0.2, 0.36, 0.05), mat("#f08fae", { r: 0.75 })), 0, 0.1, -0.15));
  // Escalón, marco blanco y la puerta (bisagra en el lado derecho, abre hacia la calle).
  g.add(at(mesh(G.box(1.6, Y0, 0.62, 0.03), mat("#e8e0d2", { r: 0.85 })), 0, Y0 / 2, 0.29));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.1, PH + 0.1, 0.08, 0.03), blanco), s * (PW / 2 + 0.05), Y0 + PH / 2 + 0.05, 0.02));
  g.add(at(mesh(G.box(PW + 0.2, 0.1, 0.08, 0.03), blanco), 0, Y0 + PH + 0.05, 0.02));
  const puerta = at(new THREE.Group(), PW / 2 - 0.01, Y0, 0.04); g.add(puerta);
  puerta.add(at(mesh(G.box(PW - 0.03, PH - 0.02, 0.05, 0.02), mat("#f08f6a", { r: 0.6 })), -(PW - 0.03) / 2, PH / 2, 0));
  puerta.add(at(mesh(G.box(0.5, 0.5, 0.02, 0.02), mat("#7fb6c8", { r: 0.3 })), -(PW - 0.03) / 2, 1.95, 0.03));
  puerta.add(at(mesh(G.box(0.62, 0.8, 0.02, 0.02), mat("#e3805c", { r: 0.6 })), -(PW - 0.03) / 2, 0.75, 0.03));
  puerta.add(at(mesh(G.sph(0.05, 12), mat("#e3b341", { r: 0.35, m: 0.8 })), -(PW - 0.15), 1.15, 0.05));
  // Tapete «HOLA» y lámpara de pared (a la derecha, fuera del giro de la puerta: no la toca).
  const tap = canvasTex(256, 160, (c, w, h) => { c.fillStyle = "#b88a5a"; roundRect(c, 0, 0, w, h, 20); c.fill(); c.strokeStyle = "#8a6238"; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = "#6e4b28"; c.font = "700 64px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOLA", w / 2, h / 2 + 4); });
  const tp = mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ map: tap, roughness: 0.95 }), false); tp.rotation.x = -PI / 2; tp.position.set(0, Y0 + 0.005, 0.32); g.add(tp);
  g.add(at(mesh(G.box(0.16, 0.26, 0.16, 0.04), mat("#2b2c32", { r: 0.5 })), 0.95, 2.3, 0.08));
  g.add(at(mesh(G.box(0.1, 0.16, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffcf6a", emissiveIntensity: 0.6 })), 0.95, 2.3, 0.13));
  // Ventana con contraventanas a la izquierda y una mata en maceta a la derecha.
  const x = -1.28;
  g.add(at(mesh(G.box(0.8, 0.9, 0.06, 0.03), blanco), x, 1.85, 0.02));
  g.add(at(mesh(G.box(0.66, 0.76, 0.04, 0.02), mat("#7fb6c8", { r: 0.3 })), x, 1.85, 0.04));
  for (const k of [-1, 1]) g.add(at(mesh(G.box(0.22, 0.9, 0.05, 0.02), mat("#3fae9f", { r: 0.6 })), x + k * 0.53, 1.85, 0.03));
  const sc = 0.85, mx = 1.2;
  g.add(at(mesh(G.cyl(0.22 * sc, 0.17 * sc, 0.4 * sc, 18), mat("#f3f1ea", { r: 0.8 })), mx, 0.2 * sc, 0.45));
  for (let i = 0; i < 4; i++) g.add(at(mesh(G.sph(0.18 * sc, 14), mat(i % 2 ? "#4e9a46" : "#66b552", { r: 0.8 })), mx + (i - 1.5) * 0.09 * sc, (0.5 + (i % 2) * 0.12) * sc, 0.45));
  g.userData = { puerta, Y0 };
  return sombrasG(g);
}
// Polaroid ancha, recta: marco blanco, foto apaisada (16:10) arriba y el pie abajo
// en una o dos líneas grandes, con la palomita verde al final de la última.
// Origen en el centro. Medidas: PW x PH (en metros, antes de escalar).
const POL = { PW: 0.32, FW: 0.29, FH: 0.18, PIE: 0.13 };
POL.PH = 0.016 + POL.FH + POL.PIE;
function polaroid(fotoTex, lineas) {
  const g = new THREE.Group();
  const { PW, PH, FW, FH, PIE } = POL;
  const marco = mesh(G.box(PW, PH, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: "#f7f5ef" }), false); g.add(marco);
  const fotoM = new THREE.MeshBasicMaterial({ map: fotoTex, color: "#000000" });
  const foto = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), fotoM); foto.position.set(0, PH / 2 - 0.016 - FH / 2, 0.0045); g.add(foto);
  const TXW = 1024, TXH = Math.round((TXW * PIE) / (PW * 0.96));
  const tx = canvasTex(TXW, TXH, (c, w, h) => {
    const n = lineas.length, f0 = n > 1 ? 150 : 190;
    const lh = h / n;
    lineas.forEach((l, i) => {
      const ultima = i === n - 1;
      let f = ultima && n > 1 ? 165 : f0; c.font = `700 ${f}px Poppins`;
      const extra = ultima ? 110 : 0;
      while (f > 90 && c.measureText(l).width + extra > w - 30) { f -= 2; c.font = `700 ${f}px Poppins`; }
      const tw = c.measureText(l).width, x0 = (w - tw - extra) / 2, y = lh * i + lh / 2 + 6;
      c.fillStyle = "#33333a"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(l, x0, y);
      if (ultima) {
        const x = x0 + tw + 26, s = f / 150;
        c.strokeStyle = "#1f9d55"; c.lineWidth = 24 * s; c.lineCap = "round"; c.lineJoin = "round";
        c.beginPath(); c.moveTo(x, y + 2 * s); c.lineTo(x + 28 * s, y + 34 * s); c.lineTo(x + 80 * s, y - 38 * s); c.stroke();
      }
    });
  });
  const pieM = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.96, PIE), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
  pieM.position.set(0, -PH / 2 + PIE / 2 + 0.002, 0.0045); g.add(pieM);
  // Sombra suave detrás (se separa del fondo).
  const so = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.06, PH * 1.06), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.28, depthWrite: false }));
  so.position.set(0.006, -0.008, -0.006); g.add(so);
  so.renderOrder = 0; marco.renderOrder = 1; foto.renderOrder = 2; pieM.renderOrder = 2;
  g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; o.material.transparent = true; } });
  g.userData = { fotoM, pieM, mats: [] };
  g.traverse((o) => { if (o.material) g.userData.mats.push([o.material, o.material.opacity]); });
  return g;
}
// Check verde grande (disco con la palomita blanca), cara hacia +z.
function checkVerde() {
  const g = new THREE.Group();
  const d = mesh(G.cyl(0.075, 0.075, 0.02, 40), new THREE.MeshBasicMaterial({ color: "#22b45e" }), false); d.rotation.x = PI / 2; g.add(d);
  const aro = mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: "#ffffff" }), false); aro.position.z = 0.011; g.add(aro);
  const w = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const a = mesh(G.cap(0.011, 0.04, 8), w, false); a.position.set(-0.022, -0.006, 0.012); a.rotation.z = 0.8; g.add(a);
  const b = mesh(G.cap(0.011, 0.075, 8), w, false); b.position.set(0.014, 0.008, 0.012); b.rotation.z = -0.62; g.add(b);
  d.renderOrder = 0; aro.renderOrder = 1; a.renderOrder = 2; b.renderOrder = 2;
  g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; o.material.transparent = true; } });
  return g;
}
// Pantalla de cámara del teléfono: visor con esquinas y botón (sin texto).
function pantallaCamara(tel) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 998;
  const cg = cv.getContext("2d");
  cg.fillStyle = "#1c2430"; cg.fillRect(0, 0, 512, 998);
  cg.fillStyle = "#c99560"; cg.fillRect(156, 420, 200, 150);
  cg.strokeStyle = "#ffffff"; cg.lineWidth = 10;
  for (const [x, y, dx, dy] of [[96, 330, 1, 1], [416, 330, -1, 1], [96, 660, 1, -1], [416, 660, -1, -1]]) { cg.beginPath(); cg.moveTo(x, y + dy * 60); cg.lineTo(x, y); cg.lineTo(x + dx * 60, y); cg.stroke(); }
  cg.fillStyle = "#ffffff"; cg.beginPath(); cg.arc(256, 880, 56, 0, PI * 2); cg.fill(); cg.strokeStyle = DRC.naranja; cg.lineWidth = 10; cg.beginPath(); cg.arc(256, 880, 72, 0, PI * 2); cg.stroke();
  const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
  tel.userData.pantalla.material.map = ct; tel.userData.pantalla.material.emissiveMap = ct; tel.userData.pantalla.material.needsUpdate = true;
}
// Paquete con asa (caja «DR» con un asa de cuerda arriba): se agarra con una
// mano como una bolsa, así la otra mano sigue con el teléfono. Base en y = 0.
// userData: { medidas, asa (cilindro del agarre, eje y local), hAsa (altura del eje del asa) }.
function cajaAsa() {
  const cj = caja({ ancho: 0.38, alto: 0.25, fondo: 0.3 });
  const { h } = cj.userData.medidas, HA = 0.085;
  const cuerda = mat("#2b2c32", { r: 0.7 });
  for (const s of [-1, 1]) cj.add(at(mesh(G.box(0.03, HA, 0.03, 0.01), cuerda), s * 0.12, h + HA / 2, 0));
  const asa = mesh(G.cyl(0.02, 0.02, 0.27, 12), cuerda); asa.rotation.z = PI / 2; asa.position.set(0, h + HA, 0); cj.add(asa);
  cj.userData.asa = asa; cj.userData.hAsa = h + HA;
  return sombrasG(cj);
}
// La caja en la mano s agarrada del asa (palma vertical hacia la caja, dedos abajo
// alrededor del asa, el asa a lo largo de los nudillos): matriz de la caja en el
// espacio de la mano. Ejes de la caja en la mano: x = (0, 0, s), y = (0, 1, 0), z = (-s, 0, 0)
// (la cara de enfrente de la caja mira hacia donde mira la palma).
function cajaDelAsa(s, hAsa) {
  return new THREE.Matrix4().makeBasis(V(0, 0, s), V(0, 1, 0), V(-s, 0, 0)).setPosition(-s * 0.104, -0.098 - hAsa, 0);
}

// ======================================================================
// 6. FOTO (17.85–20.82)
// Voz: Foto 17.90, evidencia 18.33, recoger 19.24, entregar 20.01–20.73.
// Un solo conductor (no hay dobles que se relevan): en la bodega toma la foto
// con el teléfono en la mano derecha, da un paso al mostrador mientras lo guarda
// en el bolsillo, recoge el paquete con las dos manos, corre con él a la casa, lo
// deja en la mesita de la entrada, da un paso atrás, saca el teléfono del
// bolsillo y le toma la foto.
// ======================================================================
export async function foto(ctx) {
  const { scene, camera, key: sol } = stage({
    top: "#6fb4e4", bottom: "#ffe6c4", fog: "#ffe2c0", fogNear: 20, fogFar: 60, fov: 36,
    keyColor: "#ffdcb0", key: 2.6, keyPos: [4, 9, 8], rimColor: "#c7e4ff", rim: 0.9, rimPos: [-6, 5, -6],
    hemiTop: "#fff2e0", hemiBottom: "#a58a66", hemi: 0.8, shadowSize: 12,
  });
  sol.target.position.set(0, 0, 0);
  scene.add(camera);
  // Acera de baldosas y calle de Florida: a la izquierda la ventanita de la bodega (recoger),
  // a la derecha la casa del cliente (entregar).
  const acera = mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w) => {
    c.fillStyle = "#efe3cf"; c.fillRect(0, 0, w, w); c.strokeStyle = "#d9c7aa"; c.lineWidth = 4;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, w); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
  }, { repeat: [15, 5] }), roughness: 0.9 }), false);
  acera.rotation.x = -PI / 2; acera.position.set(0, 0, 3); scene.add(acera);
  const XT = -3.4, XC = 3.4;
  // Encuadre final en la casa (lookAt x y distancia): Ana y él a la derecha, las polaroids a la izquierda.
  const CAM_X1 = 1.92, CAM_Z1 = 14.7; // (13.2 → 14.7: con el paso atrás los dos necesitan más ancho; auditoría v5)
  const vt = ventanita(); vt.position.set(XT, 0, 0); scene.add(vt);
  const casa = frenteCasa(); casa.position.set(XC, 0, 0); scene.add(casa);
  // Entre las dos: un seto con una palmera.
  scene.add(at(mesh(G.box(3.2, 1.1, 0.8, 0.3), mat("#5f9a45", { r: 0.85 })), 0, 0.55, -0.3));
  const pm = palmera({ alto: 3.6, semilla: 27, inclinacion: 0.25, dir: 2.2 }); pm.position.set(0.2, 0, -0.6); scene.add(pm);
  for (const x of [-7.2, 7.2]) scene.add(at(mesh(G.box(3.6, 3.4, 0.3, 0.05), mat(x < 0 ? "#f4b9c4" : "#a9d8f1", { r: 0.85 })), x, 1.7, -0.15));
  // El de la bodega, detrás del mostrador: saluda y posa para la foto.
  const dep = toy({ shirt: "#f3f1ea", apron: "#3fae9f", hair: "short", hairColor: "#2a1d15", mustache: true, skin: "#d9a27c", skin2: "#c48c66" });
  dep.position.set(XT - 0.1, -0.06, -0.5); dep.rotation.y = 0.2; scene.add(dep);
  // Saluda con la mano izquierda arriba (la palma hacia la calle, los dedos arriba).
  const pRep = { shLz: 0.1, shRz: 0.1, elL: -0.3, elR: -0.3 };
  const pOla = { ...pRep };
  dep.pose(pRep); dep.updateMatrixWorld(true);
  alcanzar(dep, -1, dep.userData.body.localToWorld(V(-0.6, 1.8, 0.2)), V(0, 0, 1), pOla, { wN: 0.8, dedosDir: V(0, 1, 0), wD: 0.8 });
  const poneDep = (t) => {
    const kA = seg(t, 17.95, 18.25, E.out);
    const p = mezcla(pRep, pOla, kA);
    p.shLz = (p.shLz ?? 0.1) + 0.28 * Math.sin((t - 17.95) * 11) * kA * (1 - seg(t, 19.0, 19.15));
    const parpa = t > T.flash1 - 0.01 && t < T.flash1 + 0.14 ? 0.9 : blinkAt(t, 8);
    dep.pose({ ...p, cock: 0.12 * seg(t, 18.95, 19.15), look: -0.15, blink: parpa, smile: 1.5, smileW: 1.2, brow: 0.03 });
    respirar(dep, t, 0.9, 2.8, 1.2);
    dep.userData.dedos[-1](0.05); dep.userData.dedos[1](0.4);
  };

  // ---------- el conductor: el teléfono en la mano derecha (s = 1) TODA la escena y
  // el paquete, agarrado del asa, en la izquierda (s = -1). Auditoría v4: el
  // teléfono desaparecía de la mano al agarrar la caja (19.43) y volvía sin sacarlo
  // (20.00); ahora no se guarda nunca: baja a la cintura después de la primera foto
  // (7 cuadros) y sube para la segunda (6 cuadros).
  const d = comoEnContra(conductor({ casco: false })); scene.add(d);
  const body = d.userData.body;
  const P0 = { shLx: 0.06, shRx: -0.05, shLz: 0.1, shRz: 0.16, elL: -0.28, elR: -0.18 };
  // En la bodega: de perfil junto a la punta del mostrador (ROT_A: recoge); para la
  // foto gira un poco hacia la cámara (ROT_F) y está un paso más atrás (PF).
  const PA = V(-1.95, 0, 0.6), ROT_A = -PI / 2, ROT_F = -PI / 2 + 0.38;
  const PF = V(-1.8, 0, 0.62);
  // En la casa: frente a Ana (los dos de perfil, mirándose), le da el paquete.
  const P2 = V(2.2, 0, 0.66), ROT_B = PI / 2 + 0.15;
  // Después de dárselo da un paso atrás (y un poco hacia la cámara) y desde ahí le
  // toma la foto con el brazo estirado (auditoría v5, 20.00–20.75: casi nariz con
  // nariz, el teléfono a 2–3 cm de la cara de Ana; parecía que se iban a besar).
  const P3 = P2.clone().add(V(-0.26, 0, 0.3));
  const ST = 1, SC = -1;
  const { tel, telG } = telConGrupo(scene);
  pantallaCamara(tel);
  // Lente: en la espalda del teléfono, arriba.
  const lente = new THREE.Group(); lente.position.set(0, TH / 2 - 0.04, -0.016); telG.add(lente);
  lente.add(mesh(G.cyl(0.018, 0.018, 0.01, 16), mat("#0b0b0c", { r: 0.2 })).rotateX(PI / 2));
  const ponTel = enMano(d, ST, telG);
  const colocar = (pos, rot) => { d.position.copy(pos); d.rotation.set(0, rot, 0); d.updateMatrixWorld(true); };
  const bodyM = (pos, rot) => { colocar(pos, rot); return body.matrixWorld.clone(); };
  // El paquete con asa y su agarre en la mano izquierda.
  const cajaP = cajaAsa(); scene.add(cajaP);
  const { h: CH, d: CD } = cajaP.userData.medidas, HA = cajaP.userData.hAsa;
  const RA = cajaDelAsa(SC, HA);
  const ponCaja = enMano(d, SC, cajaP);
  // Matriz de la caja con la cara de enfrente (z) hacia zDir, el asa horizontal y la base en o (mundo o body).
  const marcoCaja = (o, zDir) => { const z = zDir.clone().normalize(), y = V(0, 1, 0), x = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(o); };
  // En la punta del mostrador, delante de él y a su izquierda (el lado lejos de la
  // cámara); el asa apunta hacia el mostrador y la palma que la agarra mira hacia
  // adentro (como al llevarla colgando: el agarre no cambia al levantarla).
  const M_MOSTRADOR = marcoCaja(V(PA.x - 0.57, vt.userData.VY0 + 0.08, PA.z - 0.3), V(0, 0, 1));
  // Al correr: colgando del asa al costado izquierdo (en el espacio de body), la palma hacia la pierna.
  const B_LLEVA = marcoCaja(V(-0.56, 0.6 - HA, 0.02), V(1, 0, 0));
  // Al darla: delante de él a la altura del pecho, con el mismo agarre que al llevarla
  // (la palma hacia adentro, el asa a lo largo del brazo), en body.
  const B_DA = marcoCaja(V(-0.2, 1.22 - HA, 0.62), V(1, 0, 0));
  // Brazo izquierdo resuelto para una caja en M (mundo) con el cuerpo en (pos, rot); p base.
  const errArm = [];
  const brazoCaja = (pos, rot, M, base) => {
    colocar(pos, rot);
    const p = { ...base };
    brazoPara(d, SC, M, RA, p);
    d.updateMatrixWorld(true);
    errArm.push(V().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(d.userData.arms[SC].hand.matrixWorld, RA)).distanceTo(V().setFromMatrixPosition(M)).toFixed(3));
    return { p, q: d.userData.arms[SC].hand.quaternion.clone() };
  };
  const B_TOMA = brazoCaja(PA, ROT_A, M_MOSTRADOR, { ...P0, bend: 0.18, nod: 0.02 });
  const B_CARRY = brazoCaja(P2, ROT_B, bodyM(P2, ROT_B).multiply(B_LLEVA), { ...P0, bend: 0.04, nod: 0.02 });
  const M_DA = bodyM(P2, ROT_B).multiply(B_DA);
  const B_GIVE = brazoCaja(P2, ROT_B, M_DA, { ...P0, bend: 0.1, nod: 0.08 });
  // Dedos de la izquierda: abiertos (llega al asa) y cerrados sobre el asa.
  colocar(PA, ROT_A); d.pose(B_TOMA.p); d.userData.arms[SC].hand.quaternion.copy(B_TOMA.q); d.updateMatrixWorld(true);
  d.userData.dedos[SC](0.1); pulgar(d, SC, "normal");
  const dAbre = capDedos(d);
  ponCaja(RA); cajaP.updateMatrixWorld(true);
  d.userData.dedos[SC](1); cerrarSobre(d, SC, cajaP.userData.asa);
  const dAsa = capDedos(d);
  // Medida: cuánto erró cada brazo (para la consola de pruebas).
  const errCaja = (M) => V().setFromMatrixPosition(cajaP.matrixWorld).distanceTo(V().setFromMatrixPosition(M));
  // La mano libre y los dedos del teléfono.
  const F1 = (() => {
    colocar(PF, ROT_F);
    const p = { ...P0, nod: 0.14, bend: 0.06 };
    d.pose(p); d.updateMatrixWorld(true);
    const cT0 = V().setFromMatrixPosition(M_MOSTRADOR).add(V(0, CH / 2, 0));
    const ojos = d.userData.head.localToWorld(V(0, 0.05, 0.42));
    const dir = cT0.clone().sub(ojos).normalize();
    const C = ojos.clone().addScaledVector(dir, 0.37);
    const Mt = marcoTel(C, ojos.clone().sub(C).normalize(), V(0, 1, 0));
    const haciaDentro = body.localToWorld(V(-1, 0, 0)).sub(body.localToWorld(V(0, 0, 0)));
    const g = brazoTel(d, ST, Mt, p, haciaDentro, 0.08);
    d.pose(p); d.updateMatrixWorld(true);
    return { p, g, mun: d.userData.arms[ST].hand.quaternion.clone() };
  })();
  const RT = F1.g.R;
  // ---------- Ana: abre la puerta, sale y recibe el paquete de las manos de él.
  const ana = hombrosEnManga(clienta({ camisa: "#ffb347" })); scene.add(ana);
  const aBody = ana.userData.body;
  const ROT_ANA = ROT_B - PI;
  const fAna = V(Math.sin(ROT_ANA), 0, Math.cos(ROT_ANA));
  // Donde queda Ana: la caja (en M_DA) a 0.62 delante de su pecho, con los brazos
  // estirados (así las cabezas de los dos quedan separadas). En las manos de Ana la caja
  // va girada 90° (el asa hacia él): cargar() se resuelve con una caja de prueba de
  // medidas cruzadas.
  const ZR = 0.66, ZA = 0.5, CY = V().setFromMatrixPosition(M_DA).y + CH / 2;
  const prueba = new THREE.Group(); prueba.add(at(mesh(G.box(CD, CH, 0.38, 0.03), mat("#c99560")), 0, CH / 2, 0));
  prueba.userData.medidas = { w: CD, h: CH, d: 0.38 };
  const RY90 = new THREE.Matrix4().makeRotationY(-PI / 2);
  const ANA_FIN = V().setFromMatrixPosition(M_DA).addScaledVector(fAna, -ZR); ANA_FIN.y = 0;
  // Sale del zaguán (detrás de la puerta cerrada, sobre el piso del zaguán).
  const ANA_INI = V(XC + 0.02, casa.userData.Y0, -0.2);
  const aP0 = { shLx: 0.04, shRx: 0.04, shLz: 0.1, shRz: 0.1, elL: -0.25, elR: -0.25, nod: -0.03 };
  // Poses de recibir (la caja en M_DA) y de abrazarla (más cerca del pecho).
  const cargaAna = (z) => {
    ana.position.copy(ANA_FIN); ana.rotation.set(0, ROT_ANA, 0);
    for (const s of [-1, 1]) ana.userData.arms[s].hand.quaternion.identity();
    const p = cargar(ana, prueba, { y: CY, z, pose: { ...aP0 } });
    ana.userData.agarrarCaja();
    const dq = capDedos(ana);
    aBody.remove(prueba);
    return { p, dq };
  };
  const A_RECIBE = cargaAna(ZR), A_ABRAZA = cargaAna(ZA);
  ana.pose(aP0); for (const s of [-1, 1]) { ana.userData.dedos[s](0.35); ana.userData.arms[s].hand.quaternion.identity(); }
  const aLibre = capDedos(ana);
  // Caja en las manos de Ana (en su body), con la distancia al pecho z.
  const Tana = new THREE.Matrix4();
  const cajaEnAna = (z) => { Tana.makeTranslation(0, CY - CH / 2, z).multiply(RY90); Tana.premultiply(aBody.matrixWorld); Tana.decompose(cajaP.position, cajaP.quaternion, cajaP.scale); };
  // El teléfono, después de la primera foto, a la altura de la cintura (antebrazo al frente).
  const pBajo = { ...P0, shRx: -0.5, shRz: 0.2, elR: -1.35 };
  colocar(PF, ROT_F); d.pose(F1.p); d.userData.arms[ST].hand.quaternion.copy(F1.mun); d.updateMatrixWorld(true); ponTel(RT); cerrarEnTel(d, ST, tel);
  d.userData.dedos[SC](0.4); pulgar(d, SC, "normal"); d.userData.arms[SC].hand.quaternion.identity();
  const dFoto1 = capDedos(d);
  d.pose({ ...F1.p, ...pBajo }); d.userData.arms[ST].hand.quaternion.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, 0.15)));
  const dBajo = capDedos(d);
  d.pose(P0); for (const s of [-1, 1]) { d.userData.dedos[s](0.4); d.userData.arms[s].hand.quaternion.identity(); }
  const dLibre = capDedos(d);
  // La segunda foto: un paso atrás (P3), el brazo derecho estirado con el teléfono
  // apuntando a la caja que Ana ya sostiene (el mismo agarre RT); la izquierda, suelta.
  // (z 0.5 → 0.4 y más arriba: al subirlo mientras se aleja, la mano del teléfono pasaba sobre
  // las manos de Ana; render real v5-fix, 20.07–20.1.)
  const F2_C = [0.2, 1.54, 0.4, 0.7]; // centro del teléfono en body (x, y, z) y cuánto mira la pantalla hacia arriba
  const F2 = (() => {
    colocar(P3, ROT_B);
    const p = { ...P0, nod: 0.06, bend: 0.04 };
    d.pose(p); d.updateMatrixWorld(true);
    // El brazo estirado al frente a la altura del pecho (los brazos del muñeco son
    // cortos: delante de los ojos no llegaba); la pantalla, inclinada hacia él.
    const o0 = body.localToWorld(V(0, 0, 0));
    const C = body.localToWorld(V(F2_C[0], F2_C[1], F2_C[2]));
    const nS = body.localToWorld(V(0, F2_C[3], -1)).sub(o0).normalize();
    const Mt = marcoTel(C, nS, V(0, 1, 0));
    d.userData.arms[ST].hand.quaternion.identity();
    brazoPara(d, ST, Mt, RT, p);
    d.pose(p); d.updateMatrixWorld(true);
    const err = +V().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(d.userData.arms[ST].hand.matrixWorld, RT)).distanceTo(C).toFixed(3);
    return { p, mun: d.userData.arms[ST].hand.quaternion.clone(), C, err };
  })();
  ponDedos(d, dFoto1, dFoto1, 0); d.userData.arms[ST].hand.quaternion.copy(F2.mun); const dFoto2 = capDedos(d);

  // Destello del flash: luz puntual, estrella en el lente y un velo blanco en la cámara.
  const luzFlash = new THREE.PointLight("#ffffff", 0, 6, 1.5); scene.add(luzFlash);
  const destello = brillo("#ffffff"); scene.add(destello);
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  velo.position.z = -1.0; velo.renderOrder = 40; camera.add(velo);
  const veloOsc = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: "#1a1b20", transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  veloOsc.position.z = -2.4; veloOsc.renderOrder = 20; camera.add(veloOsc);
  // Fotos de verdad (4:3): la escena vista desde el teléfono, en una textura (se pinta una vez).
  const rtT = new THREE.WebGLRenderTarget(640, 400, { type: THREE.HalfFloatType, samples: 4 });
  const rtC = new THREE.WebGLRenderTarget(640, 400, { type: THREE.HalfFloatType, samples: 4 });
  const camT = new THREE.PerspectiveCamera(36, 1.6, 0.05, 60), camC = new THREE.PerspectiveCamera(40, 1.6, 0.05, 60);
  const cT = V().setFromMatrixPosition(M_MOSTRADOR).add(V(0, CH / 2, 0));
  camT.position.set(cT.x + 0.85, cT.y + 0.5, cT.z + 1.15); camT.lookAt(cT.x - 0.25, cT.y - 0.02, cT.z - 0.3);
  // La foto de la entrega: desde el teléfono (un poco más atrás), Ana con el paquete en las manos.
  camC.position.copy(F2.C).addScaledVector(fAna, 0.3).add(V(0, 0.08, 0));
  camC.lookAt(ANA_FIN.clone().add(V(0, CY + 0.38, 0)).addScaledVector(fAna, 0.3));
  let fotosListas = false;
  const ocultar = [];
  const pintarFotos = () => {
    if (fotosListas) return;
    const r = ctx.renderer, prev = r.getRenderTarget();
    const vis = ocultar.map((o) => o.visible);
    ocultar.forEach((o) => (o.visible = false));
    for (const [rt, cm, tf] of [[rtT, camT, T.flash1], [rtC, camC, T.flash2]]) {
      poneDep(tf); const kAb = poneAna(tf);
      if (tf === T.flash1) M_MOSTRADOR.decompose(cajaP.position, cajaP.quaternion, cajaP.scale); else cajaEnAna(lerp(ZR, ZA, kAb));
      scene.updateMatrixWorld(true);
      r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, cm);
    }
    r.setRenderTarget(prev);
    ocultar.forEach((o, i) => (o.visible = vis[i]));
    fotosListas = true;
  };
  // Polaroids y check, en el espacio de la cámara (a 2 m), rectas.
  const pol1 = polaroid(rtT.texture, ["Recogido"]), pol2 = polaroid(rtC.texture, ["Entregado a:", "Ana"]);
  camera.add(pol1); camera.add(pol2);
  const chk = checkVerde(); camera.add(chk);
  [pol1, pol2, chk].forEach((o, i) => o.traverse((m) => { if (m.isMesh) m.renderOrder += 50 + i * 4; }));
  ocultar.push(d, telG, destello, velo, veloOsc, pol1, pol2, chk);
  const chispas = estallido(12, "#ffffff", 31, 0.12, 0.05); camera.add(chispas);
  // flash1: foto en «recoger»; baja: el teléfono baja a la cintura; alcanza–toma: la
  // izquierda va al asa y lo agarra; sube: lo levanta del mostrador al costado;
  // corre0–corre1: la carrera (la cámara la sigue: pan); puerta: Ana abre (11 cuadros);
  // sale–anaLlega: Ana sale del zaguán (8 cuadros); da–suelta: al llegar él le extiende
  // el paquete y ella lo agarra con las dos manos (5–6 cuadros); suelta: él suelta el asa
  // y ella lo acerca al pecho; atras: él da un paso atrás (6 cuadros) y a la vez alza el
  // teléfono al frente (alza, 6 cuadros; solo después de soltar: la mano del teléfono no
  // pasa por encima de las de Ana); flash2: foto en «entregar»; check.
  const T = { flash1: 19.24, baja: 19.32, alcanza: 19.34, toma: 19.58, sube: 19.6, corre0: 19.62, corre1: 19.94, pan: 19.54, puerta: 19.56, sale: 19.68, anaLlega: 19.94, da: 19.78, suelta: 19.96, atras: 19.96, alza: 19.96, flash2: 20.18, check: 20.54 };
  const polvoSale = polvoSuave(5, "#e0d2bb", 37); scene.add(polvoSale);
  const polvoLlega = polvoSuave(5, "#e0d2bb", 41); scene.add(polvoLlega);
  const tmp = V(), tmp2 = V(), Mc = new THREE.Matrix4(), Ma = new THREE.Matrix4(), Mb = new THREE.Matrix4();
  // Lugares de las polaroids en la cámara (a D): columna de la izquierda, una encima
  // de la otra (x 80–441 px, y 570–938 y 950–1318: encima de los subtítulos); la acción
  // queda a la derecha. Ancho de 361 px: el pie mide 47–64 px de letra en la pantalla.
  const D = -2.0, ESC_POL = 0.764;
  const SLOT1 = [-0.1892, 0.1395], SLOT2 = [-0.1892, -0.1178];
  const CHK = [-0.0677, -0.2065];

  // Mezcla de dos matrices (lugar lineal, giro esférico).
  const _pa = V(), _pb = V(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _s = V(), _one = V(1, 1, 1);
  const mezclaM = (A, B, k, out, arco = 0) => { A.decompose(_pa, _qa, _s); B.decompose(_pb, _qb, _s); _pa.lerp(_pb, k); _pa.y += arco * Math.sin(PI * k); _qa.slerp(_qb, k); return out.compose(_pa, _qa, _one); };
  const izq = (q, A, B, k) => { for (const n of ["shLx", "shLy", "shLz", "elL"]) q[n] = lerp(A[n] ?? DEF[n] ?? 0, B[n] ?? DEF[n] ?? 0, k); return q; };
  const der = (q, A, B, k) => { for (const n of ["shRx", "shRy", "shRz", "elR"]) q[n] = lerp(A[n] ?? DEF[n] ?? 0, B[n] ?? DEF[n] ?? 0, k); return q; };
  const B0_MOSTRADOR = new THREE.Matrix4().copy(bodyM(PA, ROT_A)).invert().multiply(M_MOSTRADOR);

  // ---------- Ana en el segundo t: puerta, lugar, giro, pose y dedos.
  function poneAna(t) {
    casa.userData.puerta.rotation.y = 1.5 * seg(t, T.puerta, T.puerta + 0.36, E.inOutSine);
    const kS = seg(t, T.sale, T.anaLlega, E.inOutSine);
    ana.position.lerpVectors(ANA_INI, ANA_FIN, kS);
    // Baja del zaguán y del escalón a la acera sin brincos.
    ana.position.y = casa.userData.Y0 * (1 - seg(ana.position.z, 0.3, 0.62, E.inOutSine));
    ana.rotation.set(0, lerp(0, ROT_ANA, seg(t, T.sale, T.anaLlega - 0.02, E.inOutSine)), 0);
    const w = walk(Math.max(0, t - T.sale) * 2.4, 0.6 * Math.sin(PI * kS));
    const kR = seg(t, T.da + 0.02, T.suelta + 0.02, E.inOutSine), kAb = seg(t, T.suelta + 0.02, T.suelta + 0.24, E.inOutSine);
    let p = mezcla(mezcla(aP0, A_RECIBE.p, kR), A_ABRAZA.p, kAb);
    p = { ...p, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, y: (p.y ?? 0) + w.y * 0.6 };
    const contenta = seg(t, T.sale, T.sale + 0.3);
    ana.pose({ ...p, smile: lerp(0.9, 1.6, contenta), smileW: lerp(1, 1.25, contenta), brow: 0.04, blink: t > T.flash2 - 0.02 && t < T.flash2 + 0.12 ? 0.8 : blinkAt(t, 5), nod: (p.nod ?? 0) + 0.06 * kR });
    respirar(ana, t, 0.6, 2.7, 1.2);
    if (kAb > 0) ponDedos(ana, A_RECIBE.dq, A_ABRAZA.dq, kAb); else ponDedos(ana, aLibre, A_RECIBE.dq, kR);
    ana.updateMatrixWorld(true);
    return kAb;
  }

  // ---------- el conductor en el segundo t: lugar, giro, pose, dedos, teléfono y paquete.
  function ponerConductor(t) {
    // Lugar y giro: un paso al mostrador; con el paquete, media vuelta gradual (de -π/2
    // a π/2 pasando de frente a la cámara) mientras arranca a correr hasta Ana.
    const kc = seg(t, T.corre0, T.corre1, E.inOut);
    let rot = lerp(ROT_F, ROT_A, seg(t, T.baja, T.baja + 0.2, E.inOutSine));
    // Media vuelta en 11 cuadros (19.60–19.96).
    rot = lerp(rot, ROT_B, seg(t, T.corre0 - 0.02, T.corre1 + 0.02, E.inOutSine));
    d.position.lerpVectors(PA, P2, kc);
    const kPaso = seg(t, T.baja, T.baja + 0.2, E.inOutSine);
    if (kPaso < 1) d.position.lerpVectors(PF, PA, kPaso);
    d.rotation.set(0, rot, 0);
    // Zancada: arranca, corre a tope y frena al llegar.
    const amp = 1.2 * seg(t, T.corre0 - 0.02, T.corre0 + 0.1) * (1 - seg(t, T.corre1 - 0.1, T.corre1 + 0.01));
    const wr = walk(Math.max(0, t - (T.corre0 - 0.02)) * 3.4, amp);
    // Brazo derecho (teléfono): foto 1 → cintura → foto 2.
    const kF1 = seg(t, 17.85, 18.08, E.out);
    const kBa = seg(t, T.baja, T.baja + 0.24, E.inOutSine), kAl = seg(t, T.alza, T.flash2 - 0.02, E.inOutSine);
    let p = mezcla({ ...P0, nod: 0.14, bend: 0.06, elR: -1.2, shRx: -0.6 }, F1.p, kF1);
    const dd = [];
    if (t < T.baja) dd.push([ST, dFoto1, dFoto1, 0]);
    else if (t < T.alza) { der(p, F1.p, pBajo, kBa); dd.push([ST, dFoto1, dBajo, kBa]); }
    else { der(p, pBajo, F2.p, kAl); dd.push([ST, dBajo, dFoto2, kAl]); }
    // Brazo izquierdo (paquete): al asa, lo levanta, lo lleva colgando, se lo da a Ana y lo suelta.
    let caja = null, ik = null;
    const kAlc = seg(t, T.alcanza, T.toma, E.inOutSine), kSu = seg(t, T.sube, T.sube + 0.2, E.inOutSine);
    const kDa = seg(t, T.da, T.suelta, E.inOutSine), kVu = seg(t, T.suelta + 0.04, T.suelta + 0.28, E.inOutSine);
    // Cuerpo: la inclinación de la foto se suelta; se inclina un poco al alcanzar el asa
    // en el mostrador y al darle la caja a Ana (las mismas inclinaciones con que se
    // resolvieron esos brazos: la mano cae justo en el asa).
    const kCu = seg(t, T.baja, T.baja + 0.24, E.inOutSine);
    p.nod = lerp(p.nod ?? 0, 0.02, kCu) + 0.06 * seg(t, T.alza, T.flash2, E.inOutSine);
    p.bend = lerp(p.bend ?? 0, 0.04, kCu) + 0.14 * kAlc * (1 - kSu) + 0.06 * kDa * (1 - kVu);
    if (t < T.alcanza) { izq(p, P0, P0, 0); dd.push([SC, dFoto1, dFoto1, 0]); caja = "mostrador"; }
    else if (t < T.sube) { izq(p, P0, B_TOMA.p, kAlc); dd.push([SC, dFoto1, t < T.toma - 0.08 ? dAbre : dAsa, t < T.toma - 0.08 ? kAlc : seg(t, T.toma - 0.08, T.toma + 0.02, E.inOutSine)]); caja = "mostrador"; ik = null; }
    else if (t < T.sube + 0.2) { izq(p, B_TOMA.p, B_CARRY.p, kSu); dd.push([SC, dAsa, dAsa, 0]); ik = "sube"; }
    else if (t < T.da) { izq(p, B_CARRY.p, B_CARRY.p, 0); dd.push([SC, dAsa, dAsa, 0]); ik = "lleva"; }
    else if (t < T.suelta) { izq(p, B_CARRY.p, B_GIVE.p, kDa); dd.push([SC, dAsa, dAsa, 0]); ik = kDa < 1 ? "da" : "dada"; }
    else { izq(p, B_GIVE.p, P0, kVu); dd.push([SC, dAsa, dLibre, seg(t, T.suelta, T.suelta + 0.14, E.inOutSine)]); caja = "ana"; ik = "suelta"; }
    p = { ...p, hipL: wr.hipL, hipR: wr.hipR, knL: wr.knL, knR: wr.knR, y: (p.y ?? 0) + wr.y * 1.3 };
    if (kPaso > 0 && kPaso < 1) { const ws = walk(kPaso * 0.5, 0.7 * Math.sin(PI * kPaso)); p.hipL = ws.hipL; p.hipR = ws.hipR; p.knL = ws.knL; p.knR = ws.knR; p.y = (p.y ?? 0) + ws.y; }
    // Paso atrás después de soltar el paquete (6 cuadros).
    const kAt = seg(t, T.atras, T.atras + 0.2, E.inOutSine);
    if (kAt > 0) d.position.lerpVectors(P2, P3, kAt);
    if (kAt > 0 && kAt < 1) { const ws = walk(-kAt * 0.5, 0.6 * Math.sin(PI * kAt)); p.hipL = ws.hipL; p.hipR = ws.hipR; p.knL = ws.knL; p.knR = ws.knR; p.y = (p.y ?? 0) + ws.y; }
    return { p, dd, ik, caja, kSu, kDa, kVu };
  }
  // Muñeca izquierda en cada tramo (la de la pose resuelta, o la del brazo que sigue a la caja).
  const _qi = new THREE.Quaternion();
  const qMunIzq = (ik, kVu) => (ik === "lleva" ? B_CARRY.q : ik === "dada" ? B_GIVE.q : ik === "suelta" ? _qi.copy(B_GIVE.q).slerp(new THREE.Quaternion(), kVu) : null);

  // Punta de arriba del teléfono y su lente en cada foto (de ahí sale la polaroid).
  const punta = {};
  for (const [k, tf] of [["f1", T.flash1], ["f2", T.flash2]]) {
    const { p, dd } = ponerConductor(tf);
    d.pose(p); for (const [s, A, B, kk] of dd) ponDedos(d, A, B, kk, s); d.updateMatrixWorld(true); ponTel(RT); telG.updateMatrixWorld(true);
    punta[k] = telG.localToWorld(V(0, 0, 0.02));
    punta[k + "lente"] = lente.getWorldPosition(V());
  }
  if (globalThis.__dbgB) globalThis.__dbgB.foto = { THREE, scene, camera, d, ana, telG, cajaP, pol1, pol2, camT, camC, F1, F2, M_MOSTRADOR, M_DA, errCaja, errArm, P3 };
  // Mueve una polaroid desde la pantalla del teléfono (mundo, en el disparo) a su lugar
  // en la cámara: sale chiquita de la pantalla y crece mientras vuela (10 cuadros),
  // siempre recta. Se revela de oscuro a la foto.
  const ponerPol = (t, pol, pnt, t0, slot, tDev) => {
    pol.visible = t >= t0;
    if (!pol.visible) return;
    tmp.copy(pnt); camera.worldToLocal(tmp);
    // A la profundidad D, el punto de la pantalla del teléfono.
    tmp.multiplyScalar(D / tmp.z);
    const ks = seg(t, t0, t0 + 0.2, E.inOutSine), kv = seg(t, t0 + 0.06, t0 + 0.4, E.inOutSine);
    pol.position.set(lerp(tmp.x, slot[0], kv), lerp(tmp.y, slot[1], kv) + 0.03 * Math.sin(PI * kv), D);
    pol.scale.setScalar(Math.max(0.0001, lerp(0.12, ESC_POL, kv) * E.inOutSine(clamp(0.25 + ks))));
    pol.rotation.set(0, 0, 0);
    const kr = seg(t, t0 + 0.1, tDev, E.inOut);
    pol.userData.fotoM.color.setRGB(lerp(0.16, 1, kr), lerp(0.15, 1, kr), lerp(0.14, 1, kr));
    // Aparece en 6 cuadros (nada de golpe).
    const op = seg(t, t0, t0 + 0.2, E.inOutSine);
    for (const [m, o] of pol.userData.mats) m.opacity = o * op;
  };

  return {
    scene, camera, bloom: 0.5, vig: 0.24,
    update(t) {
      pintarFotos();
      poneDep(t);
      // Cámara: frente a la ventanita; con la carrera sigue al conductor a la casa (barrido).
      // En la casa los deja a la derecha del cuadro: las polaroids van en la columna de la izquierda.
      const kp = seg(t, T.pan, T.pan + 0.52, E.inOutSine);
      const kz1 = seg(t, 17.85, 19.3, E.inOutSine), kz2 = seg(t, 19.75, 20.82, E.inOutSine);
      const [sx, sy] = shake(t, T.flash1, 0.03, 0.2), [sx2, sy2] = shake(t, T.flash2, 0.03, 0.2);
      const x0 = XT + 0.95, x1 = CAM_X1;
      camera.position.set(lerp(x0 + 0.75 - 0.3 * kz1, x1 - 0.2, kp) + sx + sx2, lerp(2.05, 1.9, kz1) + sy + sy2 + 0.05 * kz2, lerp(lerp(13.6, 11.4, kz1), CAM_Z1, kp) - 0.3 * kz2);
      camera.lookAt(lerp(x0, x1, kp), 1.4 + 0.08 * kz2, 0.6);
      camera.rotation.z += 0.06 * Math.sin(PI * kp);
      camera.updateMatrixWorld(true);

      // ---------- Ana y el conductor
      const kAb = poneAna(t);
      const { p, dd, ik, caja, kSu, kDa, kVu } = ponerConductor(t);
      const tf = t < 19.7 ? T.flash1 : T.flash2;
      const apunta = 0.02 * Math.sin((t - 17.85) * 7) * (1 - seg(t, tf - 0.15, tf)) * (t < T.baja ? 1 : 0);
      const parpa = (t > T.flash1 - 0.02 && t < T.flash1 + 0.14) || (t > T.flash2 - 0.02 && t < T.flash2 + 0.14) ? 0.85 : blinkAt(t, 2);
      const contento = Math.max(seg(t, T.flash1 + 0.15, T.flash1 + 0.4) * (1 - seg(t, T.corre0, T.corre0 + 0.2)), seg(t, T.da, T.da + 0.3));
      const pp = { ...p, look: (p.look ?? 0) + apunta, blink: parpa, smile: lerp(0.7, 1.5, contento), smileW: lerp(0.85, 1.2, contento), brow: 0.03 * contento };
      // Brazo izquierdo que sigue a la caja (al levantarla y al darla): se resuelve en cada cuadro.
      let qIzq = qMunIzq(ik, kVu);
      if (ik === "sube" || ik === "da") {
        d.pose(pp); d.updateMatrixWorld(true);
        if (ik === "sube") mezclaM(Mb.copy(body.matrixWorld).multiply(B0_MOSTRADOR), Ma.copy(body.matrixWorld).multiply(B_LLEVA), kSu, Mc, 0.1);
        else mezclaM(Mb.copy(body.matrixWorld).multiply(B_LLEVA), M_DA, kDa, Mc, 0.04);
        brazoPara(d, SC, Mc, RA, pp);
        qIzq = d.userData.arms[SC].hand.quaternion.clone();
      }
      d.pose(pp);
      cejas(d, -0.08 * (1 - contento), 0, CEJA_REP);
      for (const [s, A, B, k] of dd) ponDedos(d, A, B, k, s);
      if (qIzq) d.userData.arms[SC].hand.quaternion.copy(qIzq);
      respirar(d, t, 0.3, 2.6, 1.2);
      d.updateMatrixWorld(true);
      // Teléfono: siempre en la mano derecha.
      ponTel(RT);
      // Paquete: en el mostrador; en la mano izquierda (del asa); en las manos de Ana.
      if (caja === "mostrador") M_MOSTRADOR.decompose(cajaP.position, cajaP.quaternion, cajaP.scale);
      else if (caja === "ana") cajaEnAna(lerp(ZR, ZA, kAb));
      else {
        ponCaja(RA);
        // Al dársela, la caja llega exacta al lugar donde Ana la agarra (la mano la
        // alcanza a menos de 1 cm): así no brinca cuando pasa a las manos de ella.
        if (ik === "da" || ik === "dada") { cajaP.updateMatrix(); mezclaM(Ma.copy(cajaP.matrix), M_DA, ik === "dada" ? 1 : kDa, Mc); Mc.decompose(cajaP.position, cajaP.quaternion, cajaP.scale); }
      }
      polvoSale.position.set(PA.x + 0.15, 0, PA.z); polvoSale.update(seg(t, T.corre0, T.corre0 + 0.8, E.lin), 0.6);
      polvoLlega.position.set(P2.x + 0.3, 0, P2.z + 0.1); polvoLlega.update(seg(t, T.corre1 - 0.12, T.corre1 + 0.7, E.lin), 0.55);
      // Flash: la luz y la estrella en el lente del teléfono que dispara.
      const fl = (tf) => { const k = (t - tf) / 0.22; return k < 0 || k > 1 ? 0 : Math.pow(1 - k, 2.2); };
      const k1 = fl(T.flash1), k2 = fl(T.flash2), kF = Math.max(k1, k2);
      tmp2.copy(k1 >= k2 ? punta.f1lente : punta.f2lente);
      luzFlash.position.copy(tmp2); luzFlash.intensity = 40 * kF;
      destello.position.copy(tmp2); destello.visible = kF > 0.01; destello.scale.setScalar(Math.max(0.0001, 1.1 * kF)); destello.material.rotation = t * 3;
      velo.material.opacity = 0.42 * kF;
      // Polaroids: salen de la pantalla del teléfono en el flash y van a la columna de la izquierda.
      ponerPol(t, pol1, punta.f1, T.flash1, SLOT1, T.flash1 + 0.65);
      ponerPol(t, pol2, punta.f2, T.flash2, SLOT2, T.flash2 + 0.5);
      veloOsc.material.opacity = 0.22 * seg(t, T.flash2 + 0.2, T.flash2 + 0.5);
      // Check verde que se estampa en la esquina de «Entregado a: Ana».
      chk.visible = t >= T.check;
      chk.position.set(CHK[0], CHK[1], D + 0.01);
      chk.scale.setScalar(crece(t, T.check, 0.25) * 0.55);
      chk.rotation.z = -0.5 * (1 - seg(t, T.check, T.check + 0.25, E.out));
      chispas.position.set(CHK[0], CHK[1], D + 0.02); chispas.update(seg(t, T.check + 0.05, T.check + 0.45, E.lin));
    },
  };
}
