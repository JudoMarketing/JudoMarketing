// Ayudas para los personajes con esqueleto de las escenas «de cero»,
// «escalones» y «caminata» (4 dic 2026): cinemática inversa de dos huesos
// para brazos y piernas (pies en los escalones, manos que agarran sin
// atravesar), caminar sin patinar, sombra de contacto y etiquetas ME / YOU.
import * as THREE from "three";
import { clamp, lerp, canvasTex, etiqueta } from "./kit.js";

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const suave = (k) => k * k * (3 - 2 * k);

function rotarHueso(h, desde, hacia, nuevo) {
  const d1 = hacia.clone().sub(desde), d2 = nuevo.clone().sub(desde);
  if (d1.lengthSq() < 1e-10 || d2.lengthSq() < 1e-10) return;
  const q = new THREE.Quaternion().setFromUnitVectors(d1.normalize(), d2.normalize());
  h.getWorldQuaternion(_qa); _qa.premultiply(q);
  h.parent.getWorldQuaternion(_qb);
  h.quaternion.copy(_qb.invert().multiply(_qa));
  h.updateMatrixWorld(true);
}
/** Pone un hueso con una orientación del mundo. */
export function fijarMundo(h, qMundo) {
  h.parent.getWorldQuaternion(_qb);
  h.quaternion.copy(_qb.invert().multiply(qMundo));
  h.updateMatrixWorld(true);
}

/**
 * Dos huesos (hombro-codo-muñeca o cadera-rodilla-tobillo) llevan el tercero
 * a «meta»; la articulación del medio apunta hacia «polo». peso 0..1.
 * conservar: el último hueso guarda la orientación que traía (pie plano).
 */
export function ik2(p, n1, n2, n3, meta, polo, peso = 1, conservar = false) {
  if (peso <= 0) return;
  const a = p.hueso(n1), b = p.hueso(n2), c = p.hueso(n3);
  p.root.updateMatrixWorld(true);
  const qc = c.getWorldQuaternion(new THREE.Quaternion());
  const A = a.getWorldPosition(V3()), B = b.getWorldPosition(V3()), Cc = c.getWorldPosition(V3());
  const l1 = A.distanceTo(B), l2 = B.distanceTo(Cc);
  const T = Cc.clone().lerp(meta, clamp(peso));
  const dir = T.clone().sub(A);
  const d = Math.max(1e-4, Math.min(dir.length(), (l1 + l2) * 0.999));
  dir.normalize();
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.acos(clamp(cosA, -1, 1));
  const hp = polo.clone().sub(A);
  hp.sub(dir.clone().multiplyScalar(hp.dot(dir))).normalize();
  const codo = A.clone().addScaledVector(dir, Math.cos(ang) * l1).addScaledVector(hp, Math.sin(ang) * l1);
  rotarHueso(a, A, B, codo);
  const B2 = b.getWorldPosition(V3()), C2 = c.getWorldPosition(V3());
  rotarHueso(b, B2, C2, A.clone().addScaledVector(dir, d));
  if (conservar) fijarMundo(c, qc);
}
/** Brazo: la muñeca a «meta» (mundo); el codo hacia afuera y abajo (polo en coordenadas del cuerpo). */
export function brazo(p, lado, meta, peso = 1, polo = null) {
  const s = lado === "l" ? 1 : -1;
  const pl = polo ?? [s * 1.3, 0.3, -0.8];
  ik2(p, "upperarm_" + lado, "lowerarm_" + lado, "hand_" + lado, meta, local(p, pl[0] * (polo ? 1 : 1), pl[1], pl[2]), peso);
}
/** Pierna: el tobillo a «meta» (mundo), la rodilla hacia adelante, el pie plano. */
export function pierna(p, lado, meta, peso = 1) {
  const s = lado === "l" ? 1 : -1;
  ik2(p, "thigh_" + lado, "calf_" + lado, "foot_" + lado, meta, local(p, s * 0.15, 1.0, 2.5), peso, true);
}
/** Punto del personaje en el mundo (coordenadas locales del cuerpo). */
export function local(p, x, y, z) {
  p.root.updateMatrixWorld(true);
  return p.root.localToWorld(V3(x, y, z));
}
export const pos = (p, n) => { p.root.updateMatrixWorld(true); return p.hueso(n).getWorldPosition(V3()); };

/**
 * Caminar sin patinar (Walk_Loop): el pie apoyado se queda clavado en su
 * huella y el cuerpo avanza con él. Las huellas van cada PASO a lo largo de
 * una recta. piso(s) da la altura del suelo en la recta: en los escalones
 * las rodillas se doblan (IK) y la cadera sube paso a paso.
 *  o = { t0, ritmo, rotY, origen (Vector3), s0 (huella 0), pasos, piso, quieto, extra }
 * Devuelve { s, y, fin } (dónde quedó la raíz).
 */
export const MEDIO = 1.3333 / 2, PASO = 0.759;
export function andar(p, t, o) {
  const ritmo = o.ritmo ?? 1, piso = o.piso ?? (() => 0);
  const aMax = o.pasos * MEDIO;
  const a = clamp((t - o.t0) * ritmo, 0, aMax);
  // 1) Pies del ciclo, con el cuerpo en el origen.
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
  p.anima([["Walk_Loop", a, 1]]);
  p.root.updateMatrixWorld(true);
  const fl = p.hueso("foot_l").getWorldPosition(V3()), fr = p.hueso("foot_r").getWorldPosition(V3());
  const j = Math.min(Math.floor(a / MEDIO), o.pasos - 1);
  const u = clamp((a - j * MEDIO) / MEDIO);
  const apoyo = j % 2 === 0 ? fl : fr;
  const huella = (k) => o.s0 + k * PASO;
  const s = huella(j) - apoyo.z;
  const g0 = piso(huella(j - 1)), g1 = piso(huella(j)), g2 = piso(huella(j + 1));
  const y = lerp(g0, g1, suave(u));
  // 2) Mezcla con la pose quieta al empezar y al terminar.
  const wIn = clamp((t - o.t0) / 0.22), wOut = 1 - clamp((t - (o.t0 + aMax / ritmo)) / 0.35);
  const w = Math.min(wIn, wOut);
  const capas = [["Walk_Loop", a, Math.max(0.001, w)], [o.quieto ?? "Idle_Loop", t, 1 - w + 0.001], ...(o.extra ?? [])];
  p.anima(capas);
  const dir = V3(Math.sin(o.rotY), 0, Math.cos(o.rotY));
  p.root.position.copy(o.origen).addScaledVector(dir, s); p.root.position.y += y;
  p.root.rotation.set(0, o.rotY, 0);
  p.root.updateMatrixWorld(true);
  // 3) Pies sobre su escalón.
  if (Math.abs(g0 - g2) > 1e-4 || Math.abs(g1 - y) > 1e-4) {
    const gApoyo = g1, gVuelo = lerp(g0, g2, suave(u)) + Math.sin(u * Math.PI) * 0.06;
    for (const [lado, gg] of [[j % 2 === 0 ? "l" : "r", gApoyo], [j % 2 === 0 ? "r" : "l", gVuelo]]) {
      const pie = p.hueso("foot_" + lado).getWorldPosition(V3());
      pie.y += gg - y;
      pierna(p, lado, pie, w);
    }
  }
  return { s, y, fin: a >= aMax };
}

// Sombra suave de contacto bajo los pies (asienta al personaje en el piso).
let _st;
function sombraTex() {
  if (_st) return _st;
  _st = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,0.75)"); gr.addColorStop(0.5, "rgba(0,0,0,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  return _st;
}
export function sombra(r = 0.6, op = 0.4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, opacity: op, color: "#000000" }));
  m.renderOrder = 2;
  return m;
}
/** Coloca la sombra bajo la pelvis, en la altura del piso «y». */
export function bajo(p, s, y = 0) {
  const c = pos(p, "pelvis");
  s.position.set(c.x, y + 0.008, c.z);
  s.visible = p.root.visible;
}

/** Etiqueta ME / YOU que sigue a la cabeza. */
export function etiquetaSobre(txt) {
  const e = etiqueta(txt);
  e.scale.multiplyScalar(1.3);
  return e;
}
export function ponerEtiqueta(p, e, alfa = 1, alto = 0.72) {
  const h = pos(p, "Head");
  e.position.set(h.x, h.y + alto, h.z);
  e.material.opacity = alfa;
  e.visible = alfa > 0.01 && p.root.visible;
}
