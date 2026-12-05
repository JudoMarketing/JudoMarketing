// Escenas 1 a 3: la cantera (0 a 5.2 s) y el cuarto de noche (5.2 a 14.8 s).
import * as THREE from "three";
import { decoCantera, decoCuarto } from "./ambientes.js";
import { prng, clamp, lerp, smooth, E, seg, key, mat, C, G, mesh, at, canvasTex, camoTex, stage, toy, sparkles, shake, blinkAt, roundRect, PALMA } from "./kit.js";

// ---------- polvo suave ----------
// Reemplaza a dustPuff (auditoría 4 dic: «el polvo parece burbujas grises»):
// muchas motas chicas de borde difuso, en dos tamaños, que se abren, suben un
// poco y se apagan. Misma forma de uso: g.update(k 0..1, spread).
let _motaTex;
function motaTex() {
  if (_motaTex) return _motaTex;
  _motaTex = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,.75)"); gr.addColorStop(0.45, "rgba(255,255,255,.28)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  return _motaTex;
}
export function polvo(count = 40, color = "#d8c4a8", seed = 3, size = 0.13) {
  const g = new THREE.Group();
  const r = prng(seed);
  const capas = [0.55, 1].map((s, j) => {
    const n = Math.round(count * (j ? 0.4 : 0.6));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ color, size: size * s, map: motaTex(), transparent: true, depthWrite: false, opacity: 0, sizeAttenuation: true });
    const p = new THREE.Points(geo, m); p.frustumCulled = false; g.add(p);
    const seeds = Array.from({ length: n }, () => { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6); return [Math.cos(a) * d, 0.1 + r() * 0.9, Math.sin(a) * d, r()]; });
    return { p, seeds, op: j ? 0.32 : 0.5 };
  });
  g.update = (k, spread = 1.4) => {
    const e = E.out(clamp(k));
    capas.forEach(({ p, seeds, op }) => {
      const a = p.geometry.attributes.position;
      seeds.forEach(([dx, dy, dz, w], i) => {
        const ee = E.out(clamp(k * (1.15 - w * 0.3)));
        a.setXYZ(i, dx * spread * (0.25 + ee * 0.85), dy * 0.55 * spread * ee * (0.6 + w * 0.6), dz * spread * 0.6 * (0.25 + ee * 0.85));
      });
      a.needsUpdate = true;
      p.material.opacity = op * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - e * 0.15) * (1 - clamp((k - 0.35) / 0.65));
      p.visible = k > 0 && k < 1;
    });
  };
  g.update(0);
  return g;
}

// ---------- utilería de la cantera ----------
function rockR(d) {
  return 1 + 0.13 * Math.sin(d.x * 3.1 + 1.3) * Math.cos(d.y * 2.7 - 0.4) + 0.09 * Math.sin(d.z * 4.3 + d.x * 2.1) + 0.05 * Math.sin(d.y * 7.7 + d.z * 5.1);
}
// Punto de la superficie de la roca en la dirección d (coordenadas de la roca).
function rockPt(d, k = 1) {
  const v = d.clone().normalize(), r = rockR(v) * k;
  return new THREE.Vector3(v.x * r * 1.15, Math.max(v.y * r, -0.62), v.z * r);
}
function rockGeo(phiStart = 0, phiLen = Math.PI * 2) {
  const geo = new THREE.SphereGeometry(1, 44, 30, phiStart, phiLen);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); p.setXYZ(i, ...rockPt(v).toArray()); }
  geo.computeVertexNormals();
  return geo;
}
// Media roca maciza: la cáscara y una tapa de doble cara en z = 0 (el corte),
// con un borde de piedra oscura para que se lea el grosor.
function rockHalf(front, m, capM, rimM) {
  const g = new THREE.Group();
  g.add(mesh(rockGeo(front ? 0 : Math.PI, Math.PI), m));
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    const p = rockPt(new THREE.Vector3(Math.sin(th), Math.cos(th), 0));
    pts.push(new THREE.Vector2(p.x, p.y));
  }
  const outer = new THREE.Shape(pts);
  const cap = mesh(new THREE.ShapeGeometry(outer, 2), capM, false);
  cap.material.side = THREE.DoubleSide;
  g.add(cap);
  // Borde: una franja de piedra entre la cáscara y la veta (grosor visible).
  const inner = new THREE.Path(pts.map((p) => p.clone().multiplyScalar(0.84)).reverse());
  const rimShape = new THREE.Shape(pts); rimShape.holes.push(inner);
  const rim = at(mesh(new THREE.ShapeGeometry(rimShape, 2), rimM, false), 0, 0, front ? -0.004 : 0.004);
  rimM.side = THREE.DoubleSide;
  g.add(rim);
  return g;
}
function veinTex() {
  // Corte de la roca: brillo cálido al centro y pintas de oro sueltas.
  const r = prng(5);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w * 0.42, h * 0.48, 10, w * 0.42, h * 0.48, w * 0.36);
    gr.addColorStop(0, "rgba(255,190,80,.7)"); gr.addColorStop(0.55, "rgba(255,150,40,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * w * 0.34;
      const x = w * 0.42 + Math.cos(a) * d, y = h * 0.48 + Math.sin(a) * d, s = 3 + r() * 7 * (1 - d / (w * 0.4));
      g.fillStyle = `rgba(255,${190 + Math.floor(r() * 50)},90,${0.5 + r() * 0.4})`;
      g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
    }
  });
}
// Pico de una mano (ronda 3: el de dos manos no cabía sin cruzar el casco).
// Mango sobre +z: el puño agarra en z = 0; la cabeza en z = 0.84 con la punta
// hacia -y (la que pega) y la pala plana hacia +y.
function pickaxe() {
  const g = new THREE.Group();
  const wood = mat("#9a6236", { r: 0.7 }), grip = mat("#3b2b20", { r: 0.85 });
  const steel = mat("#aab1bd", { r: 0.45, m: 0.55 });
  const handle = at(mesh(G.cyl(0.036, 0.043, 0.98, 12), wood), 0, 0, 0.4); handle.rotation.x = Math.PI / 2; g.add(handle);
  const wrap = at(mesh(G.cyl(0.046, 0.046, 0.2, 12), grip), 0, 0, 0.0); wrap.rotation.x = Math.PI / 2; g.add(wrap);
  const head = at(new THREE.Group(), 0, 0, 0.84); g.add(head);
  head.add(mesh(G.box(0.1, 0.14, 0.12, 0.025), steel));
  const punta = at(mesh(new THREE.ConeGeometry(0.052, 0.42, 12), steel), 0, -0.25, -0.02); punta.rotation.x = Math.PI + 0.1; head.add(punta);
  // Ronda 10: pala algo más corta (su punta ya no llega al ala del casco).
  const pala = at(mesh(G.box(0.1, 0.24, 0.03, 0.012), steel), 0, 0.18, -0.015); pala.rotation.x = -0.1; head.add(pala);
  g.userData.punta = punta;
  return g;
}
// IK de dos huesos para un brazo del muñeco (hombro, codo a 0.34, mano a 0.3).
// Lleva la mano a `target` (mundo) con el codo hacia `pole` (mundo).
const _ik = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion() };
export function brazoIK(arm, target, pole) {
  const sh = arm.sh, sp = sh.parent;
  sp.updateMatrixWorld(true);
  const P = sp.worldToLocal(_ik.a.copy(target)).sub(sh.position);
  const Pl = sp.worldToLocal(_ik.b.copy(pole)).sub(sh.position);
  const A = 0.34, B = 0.3;
  const D = clamp(P.length(), 0.1, A + B - 0.003);
  const beta = Math.PI - Math.acos(clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1));
  const H0 = _ik.c.set(0, -A - B * Math.cos(beta), B * Math.sin(beta)).normalize();
  const n = P.clone().normalize();
  const q = _ik.q.setFromUnitVectors(H0, n);
  const e = new THREE.Vector3(0, -1, 0).applyQuaternion(q);
  e.addScaledVector(n, -e.dot(n)); Pl.addScaledVector(n, -Pl.dot(n));
  if (e.lengthSq() > 1e-8 && Pl.lengthSq() > 1e-8) {
    e.normalize(); Pl.normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(e, Pl).dot(n), e.dot(Pl));
    q.premultiply(_ik.q2.setFromAxisAngle(n, ang));
  }
  sh.quaternion.copy(q);
  arm.el.rotation.set(-beta, 0, 0);
}
function excavator() {
  const g = new THREE.Group();
  const yel = mat("#ffbf1f", { r: 0.4 }), dark = mat("#26242e", { r: 0.7 }), glass = mat("#9fd3ff", { r: 0.1, m: 0.2, opacity: 0.55 });
  for (const s of [-1, 1]) {
    const tr = at(mesh(G.box(0.45, 0.42, 2.0, 0.2), dark), 0.62 * s, 0.21, 0); g.add(tr);
    for (let i = 0; i < 4; i++) { const w = at(mesh(G.cyl(0.14, 0.14, 0.47, 16), mat("#5a5866", { r: 0.5, m: 0.4 })), 0.62 * s, 0.21, -0.7 + i * 0.47); w.rotation.z = Math.PI / 2; g.add(w); }
  }
  const turret = at(new THREE.Group(), 0, 0.5, 0); g.add(turret);
  turret.add(at(mesh(G.box(1.5, 0.5, 1.7, 0.12), yel), 0, 0.25, -0.1));
  turret.add(at(mesh(G.box(0.7, 0.7, 0.75, 0.1), glass), 0.35, 0.85, 0.25));
  turret.add(at(mesh(G.box(0.74, 0.08, 0.8, 0.04), yel), 0.35, 1.22, 0.25));
  turret.add(at(mesh(G.box(1.4, 0.35, 0.4, 0.1), dark), 0, 0.4, -0.9));
  const boom = at(new THREE.Group(), -0.25, 0.55, 0.5); turret.add(boom);
  boom.add(at(mesh(G.box(0.28, 0.28, 1.8, 0.1), yel), 0, 0, 0.9));
  const stick = at(new THREE.Group(), 0, 0, 1.8); boom.add(stick);
  stick.add(at(mesh(G.box(0.22, 0.22, 1.3, 0.08), yel), 0, 0, 0.65));
  const bucket = at(new THREE.Group(), 0, 0, 1.3); stick.add(bucket);
  bucket.add(at(mesh(G.box(0.6, 0.45, 0.4, 0.08), dark), 0, -0.15, 0.15));
  g.userData = { turret, boom, stick, bucket };
  return g;
}

// Pose del obrero según k (0 = pico clavado, 1 = pico arriba, >1 = se carga
// hacia atrás antes del golpe). Los pies quedan en el piso: la altura del
// cuerpo sale del largo de las piernas.
function piernas(h, k) { return 0.3 * Math.cos(h) + 0.25 * Math.cos(h + k); }
function poseObrero(k, extra = {}, liftL = 0, liftR = 0) {
  // liftL/liftR (0..1): levanta esa pierna (muslo adelante, rodilla doblada)
  // para dar un paso; el cuerpo se apoya en la otra.
  const hipL = lerp(-0.45, -0.18, clamp(k)) - 0.55 * liftL, hipR = lerp(0.18, 0.06, clamp(k)) - 0.55 * liftR;
  const knL = lerp(0.62, 0.06, clamp(k)) + 0.95 * liftL, knR = lerp(0.42, 0.04, clamp(k)) + 0.95 * liftR;
  const ext = Math.max(piernas(hipL, knL), piernas(hipR, knR));
  const coil = Math.max(0, k - 1);
  return {
    // Los brazos los pone ponPico() con IK (mano en el mango, la otra en la cadera).
    // Ronda 10 (auditor v10, 1.0 s: en cada golpe la pala del pico se veía
    // cruzando el ala del casco): al clavar se inclina y baja la cabeza menos
    // (el ala ya no cae sobre la cabeza del pico).
    bend: lerp(0.1, -0.12, clamp(k)) - coil * 0.6, nod: lerp(0.0, 0.02, clamp(k)), twist: lerp(0.08, -0.22, clamp(k)) - coil * 0.3,
    hipL, hipR, knL, knR, y: ext - 0.555 + coil * 0.12,
    ...extra,
  };
}

export async function cantera(ctx) {
  // Golpes del pico (con los efectos de mezcla.py: 0.93, 1.93, 2.83 y 3.70).
  // El cuarto golpe parte la roca en ese mismo instante.
  // Ronda 8 (auditor v8: la roca se abría 0.6 s antes de «best», 4.35): el
  // cuarto golpe (3.72) termina de rajarla y la grieta brilla cada vez más;
  // la roca se abre en 4.2, justo antes de «best» (la «roca» de mezcla.py
  // suena en 4.10 y el «brillo» en 4.33).
  const T = { hits: [0.95, 1.95, 2.85, 3.72], split: 4.2 };
  const { scene, camera } = stage({ top: "#5b7fe0", bottom: "#ffc58a", fog: "#f3b98a", fogNear: 14, fogFar: 42, keyColor: "#ffd9a8", key: 3.0, keyPos: [6, 8, 5], rimColor: "#9fb4ff", rim: 1.2, hemiTop: "#bcd0ff", hemiBottom: "#8a5a32", hemi: 0.62 });
  const sand = mat("#e0a46a", { r: 0.95 }), sand2 = mat("#c98a55", { r: 0.95 });
  scene.add(at(mesh(G.cyl(16, 16, 0.6, 64), sand), 0, -0.3, 0));
  // Paredes de la cantera en terrazas.
  const r = prng(21);
  const strata = ["#d99a5e", "#c47c48", "#e9b47c", "#b06a3c", "#dca06a"].map((c) => mat(c, { r: 0.92 }));
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI * 1.0 + (i / 21) * Math.PI * 1.0, R = 10.5 + r() * 1.5;
    for (let j = 0; j < 4; j++) {
      const b = at(mesh(G.box(2.6 + r() * 1.8, 1.1 + r() * 0.5, 2.2, 0.12), strata[(i + j * 2) % 5]), Math.cos(a) * (R + j * 1.3), 0.45 + j * 1.15, Math.sin(a) * (R + j * 1.3));
      b.rotation.set((r() - 0.5) * 0.08, -a + Math.PI / 2 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.06); scene.add(b);
    }
  }
  // Piedritas (lejos de la roca y del obrero).
  for (let i = 0; i < 40; i++) {
    const s = 0.06 + r() * 0.16;
    const x = (r() - 0.5) * 12, z = (r() - 0.5) * 10;
    if (Math.hypot(x + 0.4, z - 0.1) < 1.9) continue;
    const p = at(mesh(new THREE.DodecahedronGeometry(s, 0), r() > 0.5 ? sand2 : mat("#a8774e", { r: 0.9 })), x, s * 0.5, z);
    p.rotation.set(r() * 3, r() * 3, r() * 3); scene.add(p);
  }
  // Roca: entera (con la grieta que crece golpe a golpe) hasta que se parte.
  const rockM = new THREE.MeshStandardMaterial({ color: "#8d7a6a", roughness: 0.88, flatShading: true });
  const vein = veinTex(); vein.repeat.set(0.43, 0.43); vein.offset.set(0.5, 0.5);
  const capM = new THREE.MeshStandardMaterial({ color: "#5a4434", roughness: 0.85, emissive: "#ff9a2a", emissiveMap: vein, emissiveIntensity: 0 });
  const rimM = new THREE.MeshStandardMaterial({ color: "#6f5f52", roughness: 0.9, flatShading: true });
  const rock = at(new THREE.Group(), 0.3, 0.42, 0.55); rock.rotation.y = 1.39; rock.scale.setScalar(0.66); scene.add(rock);
  const whole = mesh(rockGeo(), rockM); rock.add(whole);
  // Cada mitad gira sobre una bisagra atrás (x local = 0.95): se abre como un
  // libro hacia la cámara y deja ver el corte y el oro.
  const pivA = at(new THREE.Group(), 0.95, 0, 0.004), pivB = at(new THREE.Group(), 0.95, 0, -0.004);
  rock.add(pivA, pivB);
  const hA = at(rockHalf(true, rockM, capM, rimM), -0.95, 0, 0), hB = at(rockHalf(false, rockM, capM, rimM), -0.95, 0, 0);
  pivA.add(hA); pivB.add(hB);
  // Grieta: tramos sobre la costura (plano z = 0) que nacen donde pega el
  // pico y se alargan con cada golpe; ramitas en el 2.º y el 3.º.
  const crackM = new THREE.MeshStandardMaterial({ color: "#140d08", roughness: 0.9, emissive: "#ff8a1a", emissiveIntensity: 0 });
  const TH0 = 0.2; // donde pega el pico (arriba, hacia la cámara)
  const cr = prng(77);
  const crackSegs = [];
  const seamPt = (th, dz) => rockPt(new THREE.Vector3(-Math.sin(th), Math.cos(th), dz), 1.012);
  function tramo(a, b, rad) {
    const d = b.clone().sub(a), L = d.length();
    const m = mesh(new THREE.CylinderGeometry(rad, rad * 0.8, L, 6), crackM, false);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    rock.add(m);
    return m;
  }
  {
    const N = 64, a0 = -1.0, a1 = 2.35;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const th = a0 + (i / N) * (a1 - a0);
      const p = seamPt(th, (cr() - 0.5) * 0.09);
      if (prev) { const m = tramo(prev.p, p, 0.03 - 0.012 * Math.min(1, Math.abs(th - TH0) / 2)); crackSegs.push({ m, th: (prev.th + th) / 2, branch: 0 }); }
      prev = { p, th };
    }
    for (const [thB, side, hit] of [[TH0 + 0.45, 1, 2], [TH0 - 0.3, -1, 2], [TH0 + 0.95, -1, 3], [TH0 + 1.45, 1, 3]]) {
      let q = seamPt(thB, 0), th = thB, dz = 0;
      for (let j = 0; j < 5; j++) {
        th += 0.07 + cr() * 0.05; dz += side * (0.07 + cr() * 0.04);
        const p = seamPt(th, dz);
        crackSegs.push({ m: tramo(q, p, 0.02 - j * 0.003), th: thB, branch: hit, j });
        q = p;
      }
    }
  }
  // Hasta dónde llega la grieta (en radianes de la costura) tras cada golpe.
  const REACH = [[0, 0], [0.14, 0.22], [0.34, 0.62], [0.62, 1.15]];
  const goldLight = new THREE.PointLight("#ffb63a", 0, 4, 1.8); goldLight.position.set(-0.3, 0.1, 0); rock.add(goldLight);
  // Ronda 6 (auditor v6: «columna de esferas que flota sobre la grieta, sin
  // tocar la roca»): una pepita ancha y baja, apoyada en el piso dentro de la
  // roca abierta (entre las dos caras del corte, que la tocan de lado), con
  // su sombra de contacto. No sube ni crece: aparece porque la roca se abre.
  const gold = new THREE.Group(); gold.position.set(-0.3, -0.636, 0); gold.scale.setScalar(1.35); rock.add(gold);
  // La pepita descansa sobre el cascajo del centro de la roca (un montoncito
  // de piedra partida dentro del corte), así queda arriba de la franja del
  // subtítulo sin flotar.
  const PILA = 0.22;
  const pila = new THREE.Group(); gold.add(pila);
  {
    const rp = prng(61);
    const tierra = mesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#6f5a48", roughness: 0.95, flatShading: true }));
    tierra.scale.set(0.62, PILA, 0.42); pila.add(tierra);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rp() * 0.4, d = 0.25 + rp() * 0.3;
      const c = mesh(new THREE.DodecahedronGeometry(0.05 + rp() * 0.05, 0), i % 3 ? rockM : rimM);
      const x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d * 0.62;
      const yy = PILA * Math.sqrt(Math.max(0, 1 - (x / 0.62) ** 2 - (z / 0.42) ** 2));
      c.position.set(x, yy, z); c.rotation.set(rp() * 3, rp() * 3, rp() * 3); pila.add(c);
    }
  }
  const pepita = at(new THREE.Group(), 0, PILA * 0.82, 0); gold.add(pepita);
  const goldM = new THREE.MeshStandardMaterial({ color: "#ffc93a", metalness: 0.9, roughness: 0.32, emissive: "#ffa21a", emissiveIntensity: 0.14, flatShading: true, envMapIntensity: 1.4 });
  {
    const rg = prng(58);
    // Bultos de una sola pepita: el del centro grande y los de los lados más
    // bajos; todos apoyados (la base queda en y = 0, el piso).
    for (const [x, z, rr, sy] of [[0, 0, 0.3, 0.78], [-0.3, 0.06, 0.22, 0.7], [0.27, -0.05, 0.21, 0.72], [-0.12, -0.18, 0.17, 0.75], [0.12, 0.18, 0.17, 0.7], [-0.46, -0.06, 0.13, 0.7], [0.43, 0.1, 0.12, 0.72], [0.04, 0.05, 0.16, 0.9]]) {
      const n = mesh(new THREE.IcosahedronGeometry(rr, 1), goldM);
      const pp = n.geometry.attributes.position;
      for (let i = 0; i < pp.count; i++) { const k = 1 + (rg() - 0.5) * 0.18; pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k, pp.getZ(i) * k); }
      n.geometry.computeVertexNormals();
      n.scale.set(1.25, sy * 0.8, 1.05);
      n.position.set(x, rr * sy * 0.8 * 0.8 + (x === 0.04 ? 0.07 : 0), z);
      n.rotation.set(rg() * 3, rg() * 3, rg() * 3);
      pepita.add(n);
    }
  }
  // Sombra de contacto del cascajo en el piso (la de la pepita sobre el
  // cascajo la da el mapa de sombras).
  const sombraOro = at(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ map: (() => { const t = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(20,10,4,0.85)"); gr.addColorStop(0.5, "rgba(20,10,4,0.45)"); gr.addColorStop(1, "rgba(20,10,4,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }); return t; })(), transparent: true, depthWrite: false })), 0, 0.006, 0);
  sombraOro.rotation.x = -Math.PI / 2; gold.add(sombraOro);
  const glint = sparkles(10, "#fff1c0", 0.14, 9); rock.add(glint);
  const chips = [];
  for (let i = 0; i < 16; i++) { const c = mesh(new THREE.DodecahedronGeometry(0.04 + r() * 0.05, 0), rockM); c.userData.v = [(r() - 0.5) * 2.2, 1.2 + r() * 1.2, (r() - 0.2) * 2.0, r() * 10]; if (i % 4 === 3) c.userData.v[2] = -Math.abs(c.userData.v[2]) - 0.6; scene.add(c); chips.push(c); }
  const sparks = sparkles(32, "#ffd27a", 0.07, 4); scene.add(sparks);
  const dusts = T.hits.map((h, i) => { const d = polvo(36, "#e9c9a0", 30 + i, 0.11); scene.add(d); return d; });
  const bigDust = polvo(80, "#c9a67c", 77, 0.2); scene.add(bigDust);
  // Donde pega el pico, en el mundo.
  rock.updateMatrixWorld(true);
  const hitW = rock.localToWorld(seamPt(TH0, 0));

  // Obrero de juguete (casco amarillo). Se coloca para que la punta del pico
  // caiga justo en la grieta.
  const worker = toy({ hardhat: "#ffc61a", vest: C.orange, shirt: "#f1f1f1", pants: "#2f4f86", mustache: true, hair: "short", skin: "#d39a6a", skin2: "#c0855a", belt: "#4a3420" });
  // Ronda 3: de 3/4 de frente (la cámara a su derecha) y el pico en la mano
  // derecha, que sube por el costado y queda detrás del hombro: el mango nunca
  // pasa por encima del casco ni el puño delante de la cara.
  const WROT = 0.67;
  worker.rotation.y = WROT; scene.add(worker);
  const WA = worker.userData.arms;
  const pick = pickaxe(); scene.add(pick);
  const XL = new THREE.Vector3(1, 0, 0);
  // Claves: mano respecto del hombro derecho (ejes del obrero) y dirección del
  // mango. k = 0 clavado, 0.45 subiendo por el costado, 1 arriba detrás del
  // hombro, 1.25 cargado (anticipación). La dirección del golpe sale de resolver
  // que la punta caiga en la grieta (D0).
  let D0 = new THREE.Vector3(0, 0, 1);
  // Ronda 11 (auditor v11, 1.2 s: al levantar el pico su cabeza pasaba por
  // delante de la cara del obrero): el pico sale de la roca hacia abajo y
  // atrás, pasa por el costado a la altura del pecho (del lado de la cámara,
  // a la izquierda de la cara en el cuadro) y recién ahí sube detrás del
  // hombro. La bajada hace el mismo camino al revés.
  const PK = [
    [0, [0.1, -0.1, 0.5], null],
    [0.4, [-0.3, -0.25, 0.05], [-0.5, -0.3, 0.8]],
    [0.75, [-0.42, 0.2, -0.05], [-0.7, 0.65, -0.3]],
    [1.0, [-0.42, 0.37, 0.02], [-0.3, 0.6, -0.74]],
    [1.25, [-0.41, 0.36, -0.08], [-0.25, 0.42, -0.87]],
  ];
  const _h = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4();
  function clavePico(k) {
    k = clamp(k, 0, 1.25);
    let i = 1; while (i < PK.length - 1 && k > PK[i][0]) i++;
    const [k0, h0, d0] = PK[i - 1], [k1, h1, d1] = PK[i];
    // Ronda 11: tramos lineales (con inOutSine el pico se frenaba en cada
    // clave y la bajada iba a tirones: 181, 87, 275 px por cuadro).
    const u = clamp((k - k0) / (k1 - k0));
    _h.set(lerp(h0[0], h1[0], u), lerp(h0[1], h1[1], u), lerp(h0[2], h1[2], u));
    const a = d0 ? new THREE.Vector3(...d0).normalize() : D0, b = new THREE.Vector3(...d1).normalize();
    _d.copy(a).lerp(b, u).normalize();
    return { h: _h, d: _d };
  }
  const shW = new THREE.Vector3(), handW = new THREE.Vector3(), poleW = new THREE.Vector3();
  function ponPico(k, dir) {
    worker.updateMatrixWorld(true);
    const { h, d } = clavePico(k);
    if (dir) d.copy(dir);
    WA[-1].sh.getWorldPosition(shW);
    handW.copy(h).applyQuaternion(worker.quaternion).add(shW);
    const Bv = new THREE.Vector3().crossVectors(XL, d).normalize();
    const yb = Bv.clone().negate(), xb = new THREE.Vector3().crossVectors(yb, d).normalize();
    _m.makeBasis(xb, yb, d);
    pick.quaternion.setFromRotationMatrix(_m).premultiply(worker.quaternion);
    pick.position.copy(handW);
    pick.updateMatrixWorld(true);
    poleW.set(-1, -0.7, -0.35).applyQuaternion(worker.quaternion).add(shW);
    brazoIK(WA[-1], handW, poleW);
    // Ronda 4: la muñeca gira para que el mango corra a lo largo de los
    // nudillos (el pulgar hacia la cabeza del pico) y los dedos, cerrados, lo
    // rodean por debajo sin cruzarlo.
    {
      const H = WA[-1].hand;
      worker.updateMatrixWorld(true);
      const hw = H.getWorldPosition(new THREE.Vector3()), ew = WA[-1].el.getWorldPosition(new THREE.Vector3());
      const z = new THREE.Vector3(0, 0, 1).applyQuaternion(pick.quaternion);
      const y = ew.sub(hw).normalize(); y.addScaledVector(z, -y.dot(z)).normalize();
      const x = new THREE.Vector3().crossVectors(y, z);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      H.quaternion.copy(q.premultiply(H.parent.getWorldQuaternion(new THREE.Quaternion()).invert()));
      worker.userData.dedos[-1](GRIP);
    }
    // La otra mano en la cadera (puño apoyado, codo afuera).
    const sp = worker.userData.spine;
    const hip = sp.localToWorld(new THREE.Vector3(0.47, 0.1, 0.06));
    const sh2 = WA[1].sh.getWorldPosition(new THREE.Vector3());
    brazoIK(WA[1], hip, new THREE.Vector3(1.2, -0.2, -0.8).applyQuaternion(worker.quaternion).add(sh2));
  }
  // Mano del pico: dedos cerrados alrededor del mango y el pulgar apoyado a lo
  // largo del mango, por fuera (antes cruzaban el mango).
  const GRIP = 0.7;
  { const th = WA[-1].hand.children[1]; th.position.set(0.05, 0.08, 0.06); th.rotation.set(Math.PI / 2, 0, 0); }
  const punta = () => pick.userData.punta.localToWorld(new THREE.Vector3(0, 0.21, 0));
  at(worker, -1.0, 0, -0.6);
  worker.pose(poseObrero(0));
  // Ángulo del mango al clavar: que la punta quede a la altura de la grieta.
  {
    let lo = 0.7, hi = 2.3;
    const dirA = (th) => new THREE.Vector3(0, -Math.cos(th), Math.sin(th));
    for (let it = 0; it < 30; it++) {
      const m = (lo + hi) / 2;
      ponPico(0, dirA(m));
      if (punta().y > hitW.y) hi = m; else lo = m;
    }
    D0 = dirA((lo + hi) / 2);
    ponPico(0);
    const d = hitW.clone().sub(punta()); d.y = 0;
    worker.position.add(d);
  }
  const W0 = worker.position.clone();
  const back = new THREE.Vector3(-Math.sin(WROT), 0, -Math.cos(WROT));

  // Ronda 5 (auditor, 5 dic: la excavadora del guion nunca entraba en cuadro y
  // la vagoneta con sus rieles quedaba cortada en el borde derecho): la
  // excavadora pasa al fondo a la derecha, entera en todo el plano, y la
  // vagoneta y los rieles se quitan. Las cajas de la izquierda (cortadas en el
  // borde) salen del cuadro.
  const exc = excavator(); at(exc, 2.2, 0, -6.0); exc.rotation.y = -0.45; exc.scale.setScalar(0.64); scene.add(exc);
  const antes = scene.children.length;
  decoCantera(scene);
  scene.children.slice(antes).forEach((o, i) => {
    if (i < 3) o.position.x -= 1.0; // cajas
    const x = o.position.x, z = o.position.z;
    if ((o.isMesh && Math.abs(x - 3.4) < 0.4) || (o.isGroup && x === 3.4 && z === -2.6)) o.visible = false; // rieles, durmientes, vagoneta
    if (o.isGroup && i > 6 && z <= -5 && z > -8.1 && x > 1.1 && x < 3.4) o.position.z = -7.9; // arbustos: detrás de la excavadora
  });
  // Arbustos y oro de la vagoneta más apagados (el 2 dic se quemaban).
  scene.children.slice(antes).forEach((o) => o.traverse((m) => {
    if (!m.isMesh || !m.material || !m.material.color) return;
    const hx = m.material.color.getHexString();
    if (hx === "6aa84f" || hx === "7cb85a") { m.material = m.material.clone(); m.material.color.multiplyScalar(0.78); m.material.roughness = 0.95; }
    if (m.material.metalness > 0.8) { m.material = m.material.clone(); m.material.roughness = 0.45; m.material.color.multiplyScalar(0.85); }
  }));

  // Ciclo del pico: sube despacio, se carga atrás (anticipación), baja rápido,
  // rebota al pegar y se asienta. El último golpe se carga más.
  // Largo del camino de la cabeza del pico (en ejes del obrero) según k, y su
  // inversa: para mover el pico a velocidad pareja en el cuadro.
  const KT = [], LT = [];
  {
    let prev = null, L = 0;
    for (let i = 0; i <= 250; i++) {
      const kk = (i / 250) * 1.25, { h, d } = clavePico(kk);
      const q = h.clone().addScaledVector(d, 0.84);
      if (prev) L += q.distanceTo(prev);
      prev = q; KT.push(kk); LT.push(L);
    }
  }
  const LK = (kk) => { const f = clamp(kk / 1.25) * 250, i = Math.min(249, Math.floor(f)); return lerp(LT[i], LT[i + 1], f - i); };
  const kDeL = (L) => { let lo = 0, hi = 250; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (LT[m] < L) lo = m; else hi = m; } const a = LT[lo], b = LT[hi]; return lerp(KT[lo], KT[hi], b > a ? clamp((L - a) / (b - a)) : 0); };
  function swing(t) {
    const hs = T.hits;
    let i = hs.findIndex((h) => t < h + 0.14);
    if (i < 0) {
      // Después del golpe final: suelta el pico de la roca y se echa atrás.
      const h = hs[hs.length - 1];
      return lerp(0, 0.38, seg(t, h + 0.14, h + 0.55, E.out));
    }
    const h = hs[i], p = i === 0 ? -0.6 : hs[i - 1];
    const last = i === hs.length - 1;
    // Ronda 11 (auditor v11, 3.70→3.73: el pico pasaba de detrás del hombro
    // a la roca sin cuadros intermedios): la bajada dura más (0.25 s el último
    // golpe) y acelera con una curva más suave, así el recorrido se ve en 5 o
    // más cuadros (rápido, pero sin teletransportarse). El instante del golpe
    // no cambia (va con el sonido).
    // La subida y la bajada se reparten por el camino de la cabeza del pico
    // (kDeL): la cabeza avanza pareja en el cuadro, sin tramos de un salto.
    const top = last ? 1.22 : 1.1, hold = last ? 0.45 : 0.42, strike = last ? 0.28 : 0.25;
    if (t >= h) return Math.sin(clamp((t - h) / 0.14) * Math.PI) * 0.07; // rebote del pico
    if (t >= h - strike) return kDeL(LK(top) * (1 - Math.pow(clamp((t - h + strike) / strike), 1.35)));
    if (t >= h - hold) return lerp(1, top, E.out(clamp((t - h + hold) / (hold - strike))));
    return kDeL(LK(1) * E.inOutSine(clamp((t - p - 0.14) / (h - hold - p - 0.14))));
  }

  function update(t) {
    // Cámara primero (todo lo demás la usa en este mismo cuadro).
    // Ronda 3: todo (golpe, roca y piernas) arriba de la franja del subtítulo;
    // al final un plano de la roca abierta con el obrero entero detrás.
    // Ronda 8: el acercamiento se reparte (3.0 a 4.25) y sigue de corrido al
    // plano de la roca abierta (sin salto de cámara en el golpe).
    // Ronda 9 (auditor v9: de 4.4 a 5.0 la mitad izquierda de la roca tapaba
    // las piernas del obrero): el plano final se abre un poco (cámara 0.6 más
    // atrás y 0.3 a la izquierda) y el obrero se aparta a su izquierda antes
    // de que la roca se abra (ver «paso»): queda entero al lado de la roca.
    const cx = -0.3, tx = -0.3, cz = 0.6, tx0 = -0.2, cz0 = 0.4;
    const p = key(t, [[0, [-1.7, 2.35, 6.2]], [3.0, [-1.5, 2.3, 5.75], E.inOutSine], [4.25, [-1.2, 2.2, 5.3 + cz0], E.inOutSine], [4.85, [0.1 + cx, 1.95, 5.7 + cz], E.inOutSine], [5.25, [0.13 + cx, 2.3, 6.9 + cz], E.out]]);
    // Ronda 4: de 3.85 al final mira más abajo (la roca que se parte y el oro
    // quedan arriba de la franja del subtítulo).
    const tg = key(t, [[0, [-0.4, 0.0, -0.05]], [3.0, [-0.45, 0.0, 0.05]], [4.25, [-0.3 + tx0, -0.1, 0.15], E.inOutSine], [4.85, [0.0 + tx, 0.0, 0.1], E.inOutSine], [5.25, [0.05 + tx, 0.04, 0.15], E.out]]);
    // Temblor suave (auditor v8: el de kit, de 14 Hz y 7 cm, saltaba de un
    // cuadro al siguiente): 4 a 5 Hz, sube en 0.08 s y se apaga solo.
    const tiembla = (t0, amp, dur) => { const k = (t - t0) / dur; if (k < 0 || k > 1) return 0; return amp * Math.sin(Math.min(1, k * dur / 0.08) * Math.PI / 2) * Math.pow(1 - k, 2); };
    const ta = tiembla(T.hits[3], 0.03, 0.45) + tiembla(T.split, 0.022, 0.5);
    const sx = Math.sin(t * 29) * ta, sy = Math.cos(t * 25) * ta * 0.7;
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(tg[0], tg[1], tg[2]);
    // Ronda 7 (auditor v7: el pico entraba en la zona alta de la app): el
    // plano se abre un poco (fov 44 → 47.5) y el centro queda donde estaba:
    // el casco y el pico bajan y la roca sube (nada arriba de y 220 ni la
    // roca en la franja del subtítulo).
    camera.fov = key(t, [[0, 47.5], [3.0, 48.5], [4.25, 50, E.inOutSine], [4.85, 52, E.inOutSine], [5.25, 50, E.out]]);
    camera.updateProjectionMatrix();

    const k = swing(t);
    const split = t >= T.split;
    const after = seg(t, T.split + 0.12, T.split + 0.6, E.out);
    // Ronda 9: el paso al costado empieza cuando suelta el pico de la roca
    // (3.9) y termina al abrirse (4.35): dos pasos (cada pierna se levanta)
    // hacia su izquierda y un poco atrás, sin deslizarse quieto.
    const kStep = 0.25, kSide = 0.7, kP0 = -0.3, kP1 = 0.15;
    const paso = seg(t, T.split + kP0, T.split + kP1, E.inOut), pasoL = clamp((t - T.split - kP0) / (kP1 - kP0));
    const liftA = Math.sin(clamp(pasoL / 0.55) * Math.PI), liftB = Math.sin(clamp((pasoL - 0.45) / 0.55) * Math.PI);
    worker.position.copy(W0).addScaledVector(back, paso * kStep); worker.position.x -= paso * kSide;
    worker.pose(poseObrero(k, split ? { brow: 0.05 * after, smile: 1 + after * 0.5, smileW: 1 + after * 0.2, nod: lerp(0.28, 0.12, after), blink: blinkAt(t, 2) } : { blink: blinkAt(t, 2), smile: 1, brow: 0 }, liftB * 0.8, liftA * 0.8));
    ponPico(k);
    // Excavadora
    const ex = exc.userData;
    // La torreta mira a la pared de la cantera y cava ahí: el brazo nunca
    // queda detrás del obrero ni del oro.
    ex.turret.rotation.y = -2.5 + Math.sin(t * 0.9) * 0.22;
    ex.boom.rotation.x = -0.35 + Math.sin(t * 1.3) * 0.18;
    ex.stick.rotation.x = 0.9 + Math.sin(t * 1.3 + 0.8) * 0.25;
    ex.bucket.rotation.x = 0.6 + Math.sin(t * 1.3 + 1.6) * 0.4;
    // Grieta: crece en cada golpe (0.15 s) y brilla un poco más cada vez.
    const done = T.hits.filter((h) => t >= h).length;
    const grow = (i) => (i <= 0 ? 0 : E.out(clamp((t - T.hits[i - 1]) / 0.15)));
    const reachAt = (n) => REACH[clamp(n, 0, REACH.length - 1)];
    const r0 = reachAt(done - 1), r1 = reachAt(done);
    const g1 = grow(done);
    const lo = TH0 - lerp(r0[0], r1[0], g1), hi = TH0 + lerp(r0[1], r1[1], g1);
    // Se abre en 0.38 s con un rebote y queda abierta. La grieta sigue
    // encendida en los primeros cuadros de la apertura y el oro aparece
    // cuando ya hay hueco (en 4.2 asomaba por fuera de la roca cerrada).
    // Ronda 11 (auditor v11, 4.20→4.23: la roca pasaba de entera a abierta
    // con el oro en un solo cuadro): se abre en 0.45 s, arrancando suave (la
    // grieta se ensancha y deja ver el brillo) y con un rebote chico al final.
    const op = split ? key(t - T.split, [[0, 0], [0.42, 1.06, E.inOutSine], [0.58, 1, E.inOutSine]]) : 0;
    const cerrada = op < 0.14;
    crackSegs.forEach((s) => {
      if (s.branch) s.m.visible = cerrada && done >= s.branch && s.j <= Math.floor(grow(s.branch) * 5);
      else s.m.visible = cerrada && done > 0 && s.th >= lo && s.th <= hi;
    });
    // Tras el último golpe la grieta se enciende poco a poco hasta que la
    // roca se abre (la espera tiene tensión y no es un hueco).
    crackM.emissiveIntensity = [0, 0, 0.25, 0.6, 0.6][done] + (done >= 4 ? 0.5 * seg(t, T.hits[3] + 0.1, T.split, E.inOutSine) : 0);
    // La roca tiembla un poco antes de abrirse (no sale de su sitio).
    const tens = done >= 4 && !split ? seg(t, T.hits[3] + 0.15, T.split, E.in) : 0;
    rock.rotation.z = Math.sin(t * 34) * 0.012 * tens;
    whole.visible = !split;
    hA.visible = hB.visible = split;
    pivA.rotation.y = op * 0.45; pivB.rotation.y = -op * 0.45;
    capM.emissiveIntensity = split ? 0.35 + 0.45 * seg(t, T.split, T.split + 0.5) : 0;
    // Sin apagones: la luz sube del brillo de la grieta al del oro.
    const luzGrieta = 0.25 * Math.max(0, done - 1) + (done >= 4 ? 0.25 * seg(t, T.hits[3] + 0.1, T.split, E.inOutSine) : 0);
    goldLight.intensity = split ? lerp(luzGrieta, 1.1, seg(t, T.split, T.split + 0.6)) : luzGrieta;
    gold.visible = !cerrada;
    // Queda quieta en el piso; solo da un saltito cuando la roca golpea el
    // suelo al abrirse (4.10) y vuelve a apoyarse.
    pepita.position.y = PILA * 0.82 + 0.045 * Math.sin(clamp((t - T.split - 0.36) / 0.22) * Math.PI);
    goldLight.position.set(-0.55, 0.0, 0.25);
    // Chispas, polvo y pedacitos desde donde pega el pico.
    T.hits.forEach((h, i) => { dusts[i].position.copy(hitW).y -= 0.15; dusts[i].update(clamp((t - h) / 0.9), 0.7 + i * 0.12); });
    bigDust.position.set(0.3, 0.15, 0.6); bigDust.update(clamp((t - T.split - 0.3) / 1.1), 1.9);
    const ps = sparks.geometry.attributes.position;
    sparks.userData.seeds.forEach((s, i) => {
      const h = T.hits[i % 4], dt = t - h - s[3] * 0.04;
      const on = dt > 0 && dt < 0.4;
      ps.setXYZ(i, on ? hitW.x + (s[0] - 0.5) * 2.4 * dt : 0, on ? hitW.y + (2.2 * s[1] + 0.4) * dt - 4.9 * dt * dt : -9, on ? hitW.z + (s[2] - 0.3) * 2.2 * dt : 0);
    });
    ps.needsUpdate = true;
    chips.forEach((c, i) => {
      const h = T.hits[i % 4]; const dt = t - h;
      const [vx, vy, vz, rr] = c.userData.v;
      // Los pedacitos caen y se encogen en 0.5 s (no se apagan de golpe).
      if (dt < 0 || dt > 1.3) { c.visible = false; return; }
      c.visible = true; c.scale.setScalar(Math.max(0.001, 1 - smooth(clamp((dt - 0.8) / 0.5))));
      const yy = hitW.y + vy * dt - 4.9 * dt * dt;
      c.position.set(hitW.x + vx * dt * 0.6, Math.max(0.04, yy), hitW.z + vz * dt * 0.6);
      c.rotation.set(rr + dt * 8, rr * 2 + dt * 6, 0);
    });
    const gp = glint.geometry.attributes.position;
    glint.userData.seeds.forEach((s, i) => {
      const life = (t * 0.7 + s[3]) % 1;
      gp.setXYZ(i, -0.95 + s[0] * 0.9, gold.position.y + 0.45 + s[1] * 0.45 + life * 0.25, (s[2] - 0.5) * 0.5);
    });
    gp.needsUpdate = true;
    glint.material.opacity = split ? clamp((t - T.split - 0.4) / 0.4) * 0.55 : 0;
  }
  // Solo para medir choques desde la vista previa (?medir=1); no cambia nada.
  if (typeof location !== "undefined" && /[?&]medir=/.test(location.search)) { window.__escA = window.__escA || {}; window.__escA.cantera = { THREE, scene, camera, worker, pick, rock, hA, hB, rockPt, gold, renderer: ctx.renderer }; }
  return { scene, camera, update, bloom: 0.3 };
}

// ---------- el cuarto de noche ----------
function codeTex() {
  const r = prng(33);
  const cols = ["#c792ea", "#a855f7", "#82aaff", "#f5f5f7", "#7fdbca", "#ffcb6b", "#6b6b80"];
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = "#14122a"; g.fillRect(0, 0, w, h);
    g.font = "600 22px monospace";
    let y = 30;
    for (let i = 0; i < 40; i++) {
      let x = 24 + Math.floor(r() * 4) * 26;
      const n = 2 + Math.floor(r() * 5);
      for (let j = 0; j < n; j++) {
        const ww = 30 + r() * 110;
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        roundRect(g, x, y - 10, ww, 14, 7); g.fill();
        x += ww + 14;
      }
      y += 25;
    }
  }, { repeat: [1, 1] });
}
function cityTex() {
  const r = prng(41);
  return canvasTex(1024, 768, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#0d0b2b"); gr.addColorStop(0.6, "#2b1b5e"); gr.addColorStop(1, "#6a2d8f");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(800, 150, 46, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.5, 2, 2); }
    let x = 0;
    while (x < w) {
      // Ronda 8 (auditor v8: «marketing», del logo, se perdía sobre las
      // ventanas encendidas): a la izquierda de la ventana, donde flota el
      // logo, los edificios son bajos (quedan detrás del monitor) y el logo
      // se lee sobre el cielo oscuro.
      const bw = 60 + r() * 90, bh = (x < w * 0.5 ? 0.3 : 1) * (180 + r() * 380);
      g.fillStyle = r() > 0.5 ? "#140f2e" : "#1b1540"; g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 14; yy < h - 10; yy += 22) for (let xx = x + 8; xx < x + bw - 10; xx += 16) if (r() > 0.55) { g.fillStyle = r() > 0.3 ? "#ffd27a" : "#b78cff"; g.fillRect(xx, yy, 7, 10); }
      x += bw + 6;
    }
  });
}
function flagTex() {
  return canvasTex(300, 200, (g, w, h) => {
    g.fillStyle = "#f7c600"; g.fillRect(0, 0, w, h / 3);
    g.fillStyle = "#1f3f9e"; g.fillRect(0, h / 3, w, h / 3);
    g.fillStyle = "#d3122a"; g.fillRect(0, (2 * h) / 3, w, h / 3);
    g.fillStyle = "#fff";
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.18 + (i / 7) * 0.64);
      const x = w / 2 - Math.cos(a) * 52, y = h / 2 + 22 - Math.sin(a) * 40;
      g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 2.6 : 6.5, aa = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } g.fill();
    }
  });
}
// Logo con volumen (auditor v6: 10 copias apiladas del PNG rayado se veían
// borrosas, con estela). Ahora: una sola capa nítida del PNG adelante y,
// detrás, un canto macizo de color (la silueta del logo con las rayas
// rellenas, sin repetir la textura) y una sombra suave. Misma firma: un
// Group cuyos hijos son mallas con material.color.
const _siluetas = new Map();
function siluetaLogo(logoTex) {
  if (_siluetas.has(logoTex)) return _siluetas.get(logoTex);
  const img = logoTex.image, W = 700, H = Math.round((700 * img.height) / img.width);
  const lienzo = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  // Dilata (une copias corridas en un círculo) y luego erosiona: las rayas
  // quedan unidas en letras macizas con el mismo contorno.
  const dilata = (src, r) => {
    const c = lienzo(), g = c.getContext("2d");
    for (let a = 0; a < 24; a++) for (const f of [0.5, 1]) g.drawImage(src, Math.cos((a / 24) * Math.PI * 2) * r * f, Math.sin((a / 24) * Math.PI * 2) * r * f, W, H);
    g.drawImage(src, 0, 0, W, H);
    return c;
  };
  const base = lienzo(); base.getContext("2d").drawImage(img, 0, 0, W, H);
  const A = dilata(base, 5);
  const inv = lienzo(); { const g = inv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "destination-out"; g.drawImage(A, 0, 0); }
  const B = dilata(inv, 3.5);
  const maciza = lienzo(); { const g = maciza.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "destination-out"; g.drawImage(B, 0, 0); }
  const sombra = lienzo(); { const g = sombra.getContext("2d"); g.filter = "blur(14px)"; g.drawImage(maciza, 0, 0); }
  const tx = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const out = { maciza: tx(maciza), sombra: tx(sombra) };
  _siluetas.set(logoTex, out);
  return out;
}
export function logo3d(logoTex, w = 2.2) {
  const g = new THREE.Group();
  const h = w * (1233 / 1400);
  const geo = new THREE.PlaneGeometry(w, h);
  const sil = siluetaLogo(logoTex);
  logoTex.anisotropy = 8;
  // Canto: capas muy juntas de la silueta maciza, de lila a morado oscuro
  // (a esta distancia se leen como un solo bloque, no como copias).
  const N = 18, D = w * 0.06;
  for (let i = N; i >= 1; i--) {
    const k = i / N;
    const c = new THREE.Color().lerpColors(new THREE.Color(0.5, 0.3, 0.95), new THREE.Color(0.17, 0.05, 0.42), Math.pow(k, 0.7));
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: sil.maciza, color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.35 }));
    p.position.z = -k * D; p.renderOrder = 10 + (N - i);
    g.add(p);
  }
  // Sombra suave detrás del canto (despega el logo del fondo).
  const sh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: sil.sombra, color: new THREE.Color(0.03, 0.01, 0.08), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  sh.position.set(w * 0.025, -w * 0.035, -D - 0.02); sh.renderOrder = 9; sh.scale.setScalar(1.04);
  g.add(sh);
  // La cara: el PNG una sola vez, nítido.
  const cara = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: logoTex, color: new THREE.Color(1.22, 1.18, 1.38), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  cara.renderOrder = 10 + N + 1;
  g.add(cara);
  return g;
}

// Teclado mecánico de 60 % con letras impresas (pedido de Junior, 4 dic: «el
// teclado se ve raro»). Teclas de borde casi recto, placa oscura con la misma
// separación entre todas y la J dorada como una tecla más.
const FILAS = [
  [[1, "`"], [1, "1"], [1, "2"], [1, "3"], [1, "4"], [1, "5"], [1, "6"], [1, "7"], [1, "8"], [1, "9"], [1, "0"], [1, "-"], [1, "="], [2, "Back"]],
  [[1.5, "Tab"], [1, "Q"], [1, "W"], [1, "E"], [1, "R"], [1, "T"], [1, "Y"], [1, "U"], [1, "I"], [1, "O"], [1, "P"], [1, "["], [1, "]"], [1.5, "\\"]],
  [[1.75, "Caps"], [1, "A"], [1, "S"], [1, "D"], [1, "F"], [1, "G"], [1, "H"], [1, "J"], [1, "K"], [1, "L"], [1, ";"], [1, "'"], [2.25, "Enter"]],
  [[2.25, "Shift"], [1, "Z"], [1, "X"], [1, "C"], [1, "V"], [1, "B"], [1, "N"], [1, "M"], [1, ","], [1, "."], [1, "/"], [2.75, "Shift"]],
  [[1.25, "Ctrl"], [1.25, "Cmd"], [1.25, "Alt"], [6.25, ""], [1.25, "Alt"], [1.25, "Fn"], [1.25, "Menu"], [1.25, "Ctrl"]],
];
function teclado() {
  const U = 0.088, KW = 15 * U, gap = 0.01;
  const g = new THREE.Group();
  g.add(at(mesh(G.box(KW + 0.07, 0.045, 5 * U + 0.07, 0.012, 2), mat("#1b1924", { r: 0.55 })), 0, 0, 0));
  g.add(at(mesh(G.box(KW + 0.012, 0.012, 5 * U + 0.012, 0.004, 1), mat("#0c0b12", { r: 0.7 })), 0, 0.026, 0));
  // Atlas de letras: una celda de 128 px por tecla (texto oscuro o claro).
  const all = FILAS.flat();
  const cols = 16, rows = Math.ceil(all.length / cols);
  const atlas = canvasTex(cols * 128, rows * 128, (c) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    all.forEach(([w, s], i) => {
      const x = (i % cols) * 128, y = Math.floor(i / cols) * 128;
      const mod = w > 1;
      c.fillStyle = mod ? "#f1eefb" : s === "J" ? "#4a2a00" : "#2a2540";
      const size = s.length > 2 ? 34 : s.length === 2 ? 46 : 64;
      c.font = `700 ${size}px Poppins`;
      c.fillText(s, x + 64, y + 66);
      if (s === "F" || s === "J") { c.fillRect(x + 50, y + 104, 28, 5); }
    });
  });
  const keyM = mat("#dcd8ea", { r: 0.62 }), modM = mat("#6f62a8", { r: 0.62 });
  const goldM = new THREE.MeshStandardMaterial({ color: "#e8a915", metalness: 0.55, roughness: 0.45, emissive: "#ff9a1a", emissiveIntensity: 0.06 });
  const legM = new THREE.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false, toneMapped: true, color: new THREE.Color(0.82, 0.82, 0.82) });
  const keys = [];
  let gold = null, idx = 0;
  FILAS.forEach((fila, row) => {
    let x = -KW / 2;
    fila.forEach(([w, s]) => {
      const isGold = s === "J";
      const kw = w * U - gap, kd = U - gap;
      const k = at(new THREE.Group(), x + (w * U) / 2, 0.052, -2 * U + row * U);
      // Tecla con dos alturas: la falda y la cara de arriba un poco más chica.
      k.add(mesh(G.box(kw, 0.03, kd, 0.004, 1), isGold ? goldM : w > 1 ? modM : keyM));
      k.add(at(mesh(G.box(kw - 0.012, 0.014, kd - 0.014, 0.004, 1), isGold ? goldM : w > 1 ? modM : keyM), 0, 0.019, -0.002));
      // Letra en la cara de arriba (UV de su celda del atlas).
      if (s) {
        const lw = Math.min(kw - 0.016, kd - 0.016);
        const pg = new THREE.PlaneGeometry(lw, lw);
        const cx = (idx % cols) / cols, cy = 1 - (Math.floor(idx / cols) + 1) / rows;
        const uv = pg.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, cx + uv.getX(i) / cols, cy + uv.getY(i) / rows);
        const lg = at(new THREE.Mesh(pg, legM), 0, 0.0265, -0.002); lg.rotation.x = -Math.PI / 2; lg.renderOrder = 2;
        k.add(lg);
      }
      idx++;
      k.userData.base = 0.052; k.userData.w = kw; k.userData.d = kd; keys.push(k); g.add(k);
      if (isGold) gold = k;
      x += w * U;
    });
  });
  g.userData = { keys, gold, goldM };
  return g;
}
// Boca nueva para Junior: sonrisa cerrada (un arco) y boca abierta con
// dientes y lengua cuando habla. Ya no es un hueco negro.
function bocaJunior(head) {
  const g = at(new THREE.Group(), 0, -0.198, 0.423); g.rotation.x = -0.28; head.add(g);
  const lipM = mat("#6e2a22", { r: 0.7 });
  // Ronda 6 (auditor v6: en la portada la boca era una rayita): sonrisa más
  // ancha y gruesa, y la boca abierta nunca queda como una ranura.
  const smile = mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 24, Math.PI), lipM, false);
  smile.rotation.z = Math.PI; g.add(smile);
  const open = new THREE.Group(); g.add(open);
  const inside = mesh(new THREE.CircleGeometry(0.055, 24), mat("#4a161b", { r: 0.8 }), false); open.add(inside);
  const teeth = at(mesh(new THREE.PlaneGeometry(0.07, 0.016), mat("#f4efe8", { r: 0.6 }), false), 0, 0.03, 0.002); open.add(teeth);
  const tongue = at(mesh(new THREE.CircleGeometry(0.03, 16), mat("#c9545a", { r: 0.7 }), false), 0, -0.03, 0.003); tongue.scale.y = 0.55; open.add(tongue);
  return (abre, sonrisa = 1) => {
    open.visible = abre > 0.22;
    open.scale.set(0.85 + sonrisa * 0.15, lerp(0.34, 0.68, clamp((abre - 0.22) / 0.78)), 1);
    open.position.y = -0.006 * abre;
    smile.visible = abre <= 0.22;
    smile.scale.set(0.9 + sonrisa * 0.15, 0.55 + sonrisa * 0.3, 1);
  };
}

export async function cuarto(ctx) {
  const { scene, camera } = stage({ top: "#120e2a", bottom: "#2a1850", keyColor: "#ffd6a8", key: 1.35, keyPos: [3, 6, 4], rimColor: "#8a5cff", rim: 1.8, rimPos: [-4, 4, -3], hemiTop: "#6a5aff", hemiBottom: "#1a1020", hemi: 0.45, shadowSize: 5 });
  const wood = mat("#6b4428", { r: 0.6 }), wood2 = mat("#8a5a36", { r: 0.6 }), wall = mat("#2a2346", { r: 0.9 }), dark = mat("#17151f", { r: 0.55 });
  scene.add(at(mesh(G.box(14, 0.2, 14, 0.05), mat("#3b2a22", { r: 0.8 })), 0, -0.1, 0));
  const back = at(mesh(G.box(14, 8, 0.3, 0.05), wall), 0, 4, -3.2); scene.add(back);
  const side = at(mesh(G.box(0.3, 8, 10, 0.05), mat("#231d3c", { r: 0.9 })), -4.2, 4, 1); scene.add(side);
  // Ventana con la ciudad
  const win = at(new THREE.Group(), 1.4, 3.4, -3.02); scene.add(win);
  win.add(mesh(new THREE.PlaneGeometry(3.6, 2.7), new THREE.MeshBasicMaterial({ map: cityTex(), toneMapped: true, color: new THREE.Color(0.95, 0.95, 0.95) }), false));
  const frameM = mat("#1a1530", { r: 0.5 });
  for (const [x, y, w, h] of [[0, 1.4, 3.8, 0.12], [0, -1.4, 3.8, 0.12], [-1.85, 0, 0.12, 2.9], [1.85, 0, 0.12, 2.9], [0, 0, 0.08, 2.8], [0, 0, 3.7, 0.08]]) win.add(at(mesh(G.box(w, h, 0.12, 0.03), frameM), x, y, 0.05));
  const moon = new THREE.DirectionalLight("#9f8cff", 0.8); moon.position.set(2, 4, -6); scene.add(moon);
  // Escritorio a la altura de un muñeco sentado (tabla en y = 1.11).
  const desk = at(new THREE.Group(), 0, -0.45, -1.2); scene.add(desk);
  desk.add(at(mesh(G.box(3.4, 0.12, 1.5, 0.05), wood2), 0, 1.5, 0));
  for (const [x, z] of [[-1.55, -0.6], [1.55, -0.6], [-1.55, 0.6], [1.55, 0.6]]) desk.add(at(mesh(G.box(0.1, 1.05, 0.1, 0.03), wood), x, 0.975, z));
  // Monitor
  const mon = at(new THREE.Group(), 0, 1.56, -0.35); desk.add(mon);
  mon.add(at(mesh(G.box(0.5, 0.05, 0.3, 0.02), dark), 0, 0.02, 0));
  mon.add(at(mesh(G.box(0.08, 0.5, 0.06, 0.02), dark), 0, 0.27, -0.05));
  mon.add(at(mesh(G.box(1.9, 1.15, 0.08, 0.04), dark), 0, 0.95, 0));
  // Ronda 10: tira de luz morada en la espalda del monitor (solo se ve de
  // atrás, cuando la cámara pasa detrás de él antes de descubrir a Junior).
  {
    const ledM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.36, 1.0) });
    for (const [x, y, w, h] of [[0, 0.42, 1.5, 0.025], [0, -0.42, 1.5, 0.025], [-0.74, 0, 0.025, 0.86], [0.74, 0, 0.025, 0.86]]) {
      mon.add(at(mesh(G.box(w, h, 0.012, 0.005, 1), ledM, false), x, 0.95 + y, -0.046));
    }
    const dorso = at(mesh(new THREE.PlaneGeometry(0.42, 0.42 * (1233 / 1400)), new THREE.MeshBasicMaterial({ map: ctx.logo, transparent: true, depthWrite: false, color: new THREE.Color(0.75, 0.7, 0.9) }), false), 0, 1.0, -0.047);
    dorso.rotation.y = Math.PI; mon.add(dorso);
  }
  const code = codeTex();
  code.wrapT = THREE.RepeatWrapping; code.repeat.set(1, 0.55);
  const screenM = new THREE.MeshBasicMaterial({ map: code, color: new THREE.Color(0.85, 0.85, 0.95) });
  const screen = at(mesh(new THREE.PlaneGeometry(1.78, 1.03), screenM, false), 0, 0.95, 0.045); mon.add(screen);
  const screenLight = new THREE.PointLight("#9b6bff", 2.0, 4, 1.5); screenLight.position.set(0, 2.4, 0.2); desk.add(screenLight);
  const kb = teclado(); at(kb, 0, 1.585, 0.5); desk.add(kb);
  const keys = kb.userData.keys, goldK = kb.userData.gold;
  const pad = at(mesh(G.box(0.5, 0.012, 0.42, 0.01), mat("#2a2350", { r: 0.9 })), 1.0, 1.565, 0.52); desk.add(pad);
  const mouse = at(mesh(G.sph(0.07, 20), mat("#d9d6e6", { r: 0.5 })), 1.0, 1.6, 0.52); mouse.scale.set(0.85, 0.45, 1.25); desk.add(mouse);
  // Ronda 3: teléfono y notas entre el teclado y el monitor (en el paso de
  // la cámara del teclado a la pantalla ya no hay escritorio vacío).
  const phone = at(new THREE.Group(), -0.45, 1.562, 0.04); phone.rotation.y = 0.35; desk.add(phone);
  phone.add(mesh(G.box(0.17, 0.016, 0.32, 0.02, 2), mat("#15131c", { r: 0.4 })));
  const phS = at(mesh(new THREE.PlaneGeometry(0.15, 0.29), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.22, 0.7) }), false), 0, 0.0085, 0); phS.rotation.x = -Math.PI / 2; phone.add(phS);
  for (const [x, z, ry, c] of [[0.02, 0.04, -0.2, "#ffc93a"], [0.2, -0.04, 0.25, "#c9a5ff"], [0.12, 0.1, 0.05, "#7fdbca"]]) {
    const n = at(mesh(G.box(0.15, 0.006, 0.15, 0.002, 1), mat(c, { r: 0.85 })), x, 1.559 + (c === "#7fdbca" ? 0.006 : 0), z); n.rotation.y = ry; desk.add(n);
  }
  // Taza y lámpara a la izquierda (la lámpara, suave: no quema el cuadro).
  const mug = at(new THREE.Group(), -0.95, 1.56, 0.2); desk.add(mug);
  mug.add(at(mesh(G.cyl(0.11, 0.1, 0.24, 24), mat(C.purple, { r: 0.5 })), 0, 0.12, 0));
  const hnd = at(mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), mat(C.purple, { r: 0.5 })), 0.12, 0.13, 0); mug.add(hnd);
  // Ronda 4: lámpara chica en la esquina de adelante a la izquierda (la
  // pantalla le tocaba la sien a Junior desde la cámara del saludo).
  // Ronda 8 (auditor v8: en la portada la lámpara salía cortada por el
  // borde izquierdo). Probada más adentro del escritorio, su pantalla quedaba
  // detrás de la mano que saluda (10.4–11.0) y junto a su cara en el plano de
  // tres cuartos (8.0): se quita la lámpara y se queda solo su luz cálida.
  const lamp = at(new THREE.Group(), -1.6, 1.56, 0.4); lamp.scale.setScalar(0.6); lamp.rotation.y = Math.PI; desk.add(lamp);
  lamp.add(at(mesh(G.cyl(0.18, 0.2, 0.05, 24), dark), 0, 0.03, 0));
  const arm = at(mesh(G.cyl(0.025, 0.025, 0.8, 8), dark), 0.1, 0.42, 0); arm.rotation.z = -0.3; lamp.add(arm);
  const shade = at(mesh(new THREE.ConeGeometry(0.2, 0.25, 24, 1, true), mat("#c8471c", { r: 0.6, side: THREE.DoubleSide })), 0.28, 0.82, 0.05); shade.rotation.z = 0.9; lamp.add(shade);
  const bulb = at(mesh(G.sph(0.06, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.85) })), 0.33, 0.76, 0.05); lamp.add(bulb);
  const lampLight = new THREE.PointLight("#ffc27a", 2.6, 4, 1.8); lampLight.position.set(0.4, 0.7, 0.1); lamp.add(lampLight);
  lamp.children.forEach((o) => { if (o.isMesh) o.visible = false; });
  // Bandera de Venezuela en la esquina derecha del escritorio, lejos de su
  // cara; salta con un rebote cuando dice «Venezuela».
  // Ronda 4: la base ya está en la mesa desde el principio; en «Venezuela» el
  // mástil sube (0.25 s) y la tela se despliega desde el mástil (0.35 s).
  const flag = at(new THREE.Group(), 1.05, 1.56, -0.1); desk.add(flag);
  const flagIn = new THREE.Group(); flagIn.scale.setScalar(1.3); flag.add(flagIn);
  flagIn.add(at(mesh(G.cyl(0.07, 0.08, 0.05, 16), dark), 0, 0.025, 0));
  const poste = at(new THREE.Group(), 0, 0.05, 0); flagIn.add(poste);
  poste.add(at(mesh(G.cyl(0.011, 0.011, 0.78, 8), mat("#d8d8e0", { r: 0.45, m: 0.6 })), 0, 0.34, 0));
  poste.add(at(mesh(G.sph(0.022, 10), mat(C.gold, { r: 0.45, m: 0.6 })), 0, 0.74, 0));
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.28, 12, 4);
  const flagBase = flagGeo.attributes.position.array.slice();
  const fl = at(mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.75 })), 0.21, 0.57, 0); poste.add(fl);
  fl.material.map.colorSpace = THREE.SRGBColorSpace;
  // Silla con ruedas: rueda un poco hacia atrás al girar.
  const chair = at(new THREE.Group(), 0, 0, -0.05); scene.add(chair);
  chair.add(at(mesh(G.cyl(0.05, 0.05, 0.55, 12), dark), 0, 0.3, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = at(mesh(G.box(0.08, 0.06, 0.55, 0.02), dark), Math.sin(a) * 0.25, 0.06, Math.cos(a) * 0.25); l.rotation.y = a; chair.add(l); }
  const seatG = at(new THREE.Group(), 0, 0.6, 0); chair.add(seatG);
  const seatM = mat("#5b22c4", { r: 0.7 });
  seatG.add(at(mesh(G.box(0.9, 0.14, 0.85, 0.06), seatM), 0, 0, 0));
  seatG.add(at(mesh(G.box(0.85, 0.95, 0.14, 0.06), seatM), 0, 0.55, 0.42));
  // Junior de juguete, sentado de verdad: los muslos sobre el cojín.
  const junior = toy({ hair: "tufts", beard: true, glasses: true, shirtMap: camoTex(7), pants: "#2a2d36", shoes: "#dcdce2", skin: "#c98f62", skin2: "#b87a4e", tag: "ME" });
  seatG.add(junior); junior.position.set(0, -0.41, 0.05); junior.rotation.y = Math.PI;
  const J = junior.userData;
  J.mouth.visible = false;
  // Ronda 3: muslos un poco más largos (la rodilla sale del borde del cojín),
  // espinillas a la vista y los pies apoyados en el aro de la silla, con su
  // sombra (antes las zapatillas colgaban bajo el asiento).
  junior.position.z = 0.0;
  const LEGS = { hipL: -1.56, hipR: -1.56, knL: 1.5, knR: 1.56 };
  for (const s of [-1, 1]) {
    const [thigh, knee] = J.legs[s].hip.children;
    thigh.scale.y = 1.45; thigh.position.y = -0.23; knee.position.y = -0.46;
    const [shin, foot] = knee.children;
    shin.scale.y = 1.5; shin.position.y = -0.16;
    foot.position.y = -0.37;
  }
  junior.pose(LEGS); seatG.updateMatrixWorld(true);
  const pie = new THREE.Box3().setFromObject(J.legs[1].knee.children[1]);
  const pc = pie.getCenter(new THREE.Vector3());
  const pieC = seatG.worldToLocal(pc.clone());
  const pieY = seatG.worldToLocal(new THREE.Vector3(pc.x, pie.min.y, pc.z)).y;
  const AROR = Math.hypot(pieC.x, pieC.z);
  const aroM = mat("#3a3548", { r: 0.35, m: 0.6 });
  const aro = at(mesh(new THREE.TorusGeometry(AROR, 0.024, 10, 48), aroM), 0, pieY - 0.024, 0); aro.rotation.x = Math.PI / 2; seatG.add(aro);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const sp = at(mesh(G.cyl(0.014, 0.014, AROR, 6), aroM), Math.sin(a) * AROR / 2, pieY - 0.024, Math.cos(a) * AROR / 2); sp.rotation.order = "YXZ"; sp.rotation.set(Math.PI / 2, a, 0); seatG.add(sp); }
  const boca = bocaJunior(J.head);
  // Ronda 11 (auditor v11: en el cuarto el pelo se leía como una masa oscura
  // y compacta): luz de contorno suave desde atrás y arriba que recorta los
  // mechones contra el fondo (solo alumbra de atrás: no quema la cara).
  const luzPelo = new THREE.SpotLight("#c9b2ff", 2.2, 4.5, 0.42, 0.6, 1.2);
  luzPelo.position.set(0.2, 3.9, 1.6); scene.add(luzPelo); scene.add(luzPelo.target);
  // Ronda 4: mano del saludo legible (auditor: «cilindro sin dedos»). Mientras
  // saluda, la palma se aplana y mira a la cámara, los 4 dedos se alargan y se
  // abren en abanico y el pulgar sale de lado.
  const HW = J.arms[-1].hand, HR = J.arms[1].hand;
  HW.rotation.order = "ZYX"; HR.rotation.order = "ZYX";
  const manos = {};
  for (const s of [-1, 1]) {
    const H = J.arms[s].hand, pul = H.children[1];
    manos[s] = {
      palma: H.children[0], pul, dedos: H.children.slice(2, 6),
      p0: pul.position.clone(), q0: pul.quaternion.clone(),
      p1: new THREE.Vector3(-0.01 * s, -0.005, 0.115),
      q1: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.45, 1).normalize()),
    };
  }
  function manoAbierta(s, w, k0 = 0.35) {
    const M = manos[s], palmaW = M.palma, pulgarW = M.pul, dedosW = M.dedos;
    // Ronda 5: los dedos de kit ya son largos y finos; aquí solo se aplana la
    // palma, sale el pulgar de lado y los dedos se abren en abanico, rectos.
    palmaW.scale.set(lerp(PALMA[0], 0.55, w), lerp(PALMA[1], 0.78, w), lerp(PALMA[2], 0.95, w));
    pulgarW.position.lerpVectors(M.p0, M.p1, w);
    pulgarW.quaternion.slerpQuaternions(M.q0, M.q1, w);
    pulgarW.scale.set(1, 1, 1);
    J.dedos[s](lerp(k0, 0, w));
    dedosW.forEach((f, i) => {
      f.position.z = lerp(-0.057 + i * 0.038, -0.066 + i * 0.044, w);
      f.rotation.x = lerp(f.rotation.x, -0.16 * (i - 1.5), w);
      f.rotation.z = lerp(f.rotation.z, -0.05 * s, w);
      f.children[1].rotation.z = lerp(f.children[1].rotation.z, -0.06 * s, w);
    });
  }
  // Orienta una mano en el mundo: hacia dónde apuntan los dedos y hacia dónde
  // mira la palma (la palma es -s·x local, los dedos -y local), mezclado con
  // la pose que ya tiene (w de 0 a 1).
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mb = new THREE.Matrix4();
  function orientaMano(hand, s, dedosDir, palmaDir, w) {
    if (w <= 0) return;
    const y = dedosDir.clone().normalize().negate();
    const x = palmaDir.clone().multiplyScalar(-s);
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    _qb.setFromRotationMatrix(_mb.makeBasis(x, y, z));
    hand.parent.getWorldQuaternion(_qa);
    _qb.premultiply(_qa.invert());
    hand.quaternion.slerp(_qb, clamp(w));
  }
  const logo = logo3d(ctx.logo, 1.2); logo.visible = false; scene.add(logo);
  logo.children.forEach((m) => m.material.color.multiplyScalar(0.82));
  const antesDeco = scene.children.length;
  decoCuarto(scene);
  // Ronda 11 (auditor v11, 8.1 s: la planta asomaba detrás de la cabeza de
  // Junior, como si le saliera de la cabeza): la planta pasa al rincón del
  // fondo, entre la repisa y la pared de la ventana, lejos de su silueta en
  // todos los planos.
  const planta = scene.children.slice(antesDeco).find((o) => o.isGroup && o.position.x === -3.3 && o.position.z === 1.6);
  if (planta) planta.position.set(3.4, 0, -2.7);
  const logoSpark = sparkles(24, "#c9a5ff", 0.09, 12); scene.add(logoSpark);

  // Segundos de la voz (4 dic): «few» 5.72, «talk» 6.26, «Latinos» 7.07,
  // «tech» 8.32, «My» 9.56, «Junior» 10.27, «from» 11.18, «Venezuela» 11.45,
  // «director» 12.72, «Judo» 13.52, «Marketing» 13.75.
  // Ronda 3: la bandera ya está completa a 11.25 (antes de «Venezuela», 11.45);
  // la mano que la presenta queda al lado del cuerpo (lejos del mástil), la mano
  // al pecho es la del lado de la bandera y la que sube al logo es la otra.
  const T = { ant: 8.8, swivel: 9.0, settle: 9.98, wave: 10.05, waveEnd: 10.9, look: 11.1, flag: 11.4, present: 11.35, lookBack: 12.15, chest: 12.5, logo: 13.48, rush: 14.5 };
  const SILABAS = [9.56, 9.78, 9.98, 10.27, 10.42, 10.95, 11.18, 11.45, 11.58, 11.72, 11.88, 12.32, 12.45, 12.6, 12.72, 12.86, 13.0, 13.3, 13.52, 13.64, 13.75, 13.9, 14.05];
  const habla = (t) => {
    let a = 0;
    for (const s of SILABAS) { const d = (t - s) / 0.11; if (d > -1 && d < 1.6) a = Math.max(a, Math.sin(((d + 1) / 2.6) * Math.PI)); }
    return a;
  };
  const SEAT_END = -(Math.PI - 0.1);
  const v = new THREE.Vector3();
  // Recorrido del retroceso del teclado al cuarto (mundo). La cámara pasa a
  // más de 0.8 de la cabeza de Junior (≈ 0, 2.0, -0.15) en todo el camino.
  goldK.getWorldPosition(v); scene.updateMatrixWorld(true); goldK.getWorldPosition(v);
  const upV = new THREE.Vector3();
  // Ronda 8 (auditor v8: de 7.6 a 9.3 solo se veía su nuca, cortada por el
  // borde): el retroceso termina a su derecha y un poco por delante de él, de
  // tres cuartos: se le ve la cara de perfil (lentes, barba, boca) con las
  // manos en el teclado, y desde ahí la cámara lo rodea mientras gira la silla.
  const RETRO = { p1: [3.3, 2.95, -1.75], t1: [0.0, 1.22, -0.4], kb: v.clone() };
  // Ronda 7 (auditor v7: de 6.00 a 6.35 el teclado salía de lado en 0.3 s,
  // como un corte, y la cámara pasaba rozando la mano, que llenaba el
  // cuadro): la J está bajo su barbilla, así que la cámara se aparta a la
  // derecha y SUBE a la vez (a 0.75 de su cabeza) mientras levanta la vista
  // hacia la pantalla (sus manos y su cara quedan detrás de la cámara); ya
  // alta se va atrás, por encima de su hombro. El rumbo de la mirada gira
  // siempre hacia el mismo lado (0° → 35° → 54°): la imagen no rueda de ida
  // y vuelta.
  // Ronda 9 (auditor v9: de 6.2 a 7.0 la cámara pasaba rasante por el
  // escritorio y por casi 1 s solo se veían notas y un rincón del teclado):
  // la cámara sube casi en vertical sobre el teclado (de la J a 1 sobre la
  // mesa) y se ve el teclado entero con sus manos; desde ahí se abre hacia
  // su derecha y entra su cara. La mirada nunca baja a la esquina de las
  // notas.
  // Ronda 10 (auditor v10, GRAVE 6.4–7.0: al retroceder, la cámara pasaba
  // por dentro de la cara y la cabeza de Junior). Dos causas: la curva pasaba
  // a 3 cm de su nariz y, encima, el dolly de escenas.js (la cámara se aleja
  // de su punto de mira ×1.3 entre 6.0 y 7.6) la empujaba hacia su cabeza.
  // Ahora la curva está escrita en coordenadas finales (con el dolly ya
  // descontado, ver dollyCuarto) y nunca pasa cerca de él: de la J la cámara
  // sube mirando el teclado, levanta la vista hacia el monitor sin rodar, rodea
  // el monitor por su costado derecho y pasa detrás de él (Junior queda
  // tapado por el monitor, nunca cortado por un borde del cuadro) y, al
  // seguir a la derecha, lo descubre entero, de tres cuartos. La imagen no
  // rueda: solo se inclina y gira de lado.
  const DOLLY_FIN = 1.3;
  RETRO.fin = new THREE.Vector3(...RETRO.t1).lerp(new THREE.Vector3(...RETRO.p1), DOLLY_FIN);
  // Ronda 11 (auditor v11, GRAVE 6.6–7.7: casi 1 s la pantalla era solo la
  // espalda del monitor y no se veía a nadie mientras la voz dice «about the
  // Latinos»). El recorrido ya no pasa por detrás del monitor: de la J sube y
  // se adelanta (lejos de su cabeza) mirando la pantalla de frente, se abre
  // a la derecha por delante del monitor y gira la vista hacia Junior, que
  // queda entero y de tres cuartos desde ~6.8; después se aleja despacio al
  // plano de siempre.
  const RC = [[0.6, 2.7, -0.9], [2.5, 3.3, -0.65], [3.2, 3.4, -1.4]].map((a) => new THREE.Vector3(...a));
  const RM = [[0.15, 1.3, -0.9], [0.05, 1.45, 0.0], [0.02, 1.4, -0.35]].map((a) => new THREE.Vector3(...a));
  RETRO.cam = new THREE.CatmullRomCurve3([new THREE.Vector3(v.x + 0.01, v.y + 0.34, v.z + 0.09), ...RC, RETRO.fin.clone()], false, "centripetal");
  RETRO.mira = new THREE.CatmullRomCurve3([new THREE.Vector3(v.x, v.y, v.z + 0.03), ...RM, new THREE.Vector3(...RETRO.t1)], false, "centripetal");
  // Rumbo del «arriba» de la pantalla: de mirar al fondo del escritorio (-z)
  // al rumbo final, repartido parejo (mirando casi a plomo, el rumbo que sale
  // de la posición es inestable y la imagen rodaba).
  RETRO.yaw1 = Math.atan2(-(RETRO.t1[0] - RETRO.p1[0]), -(RETRO.t1[2] - RETRO.p1[2]));
  // Pose del retroceso para u en [0, 1] (posición, mirada y «arriba»).
  RETRO.pose = (u, wt = null) => {
    const p = RETRO.cam.getPoint(u).toArray(), tg = RETRO.mira.getPoint(u).toArray();
    // Mirando casi a plomo manda el rumbo repartido; cuando la cámara ya
    // mira más de frente (menos de 60° hacia abajo) manda el rumbo real de
    // la mirada (así las líneas verticales no se inclinan).
    // Ronda 10: el único tramo a plomo es el de la J, con el «arriba» hacia
    // el monitor (el teclado como lo ve Junior); al levantar la vista manda
    // el rumbo real y la imagen nunca rueda.
    // Ronda 11: el rumbo del «arriba» gira de a poco, repartido a lo largo
    // de todo el tramo a plomo (u de 0 a RETRO.uGiro), y no de golpe cuando la
    // cámara levanta la vista: el teclado gira despacio bajo la cámara que
    // sube y, cuando ya mira de frente, la imagen no está inclinada.
    const dx = tg[0] - p[0], dy = tg[1] - p[1], dz = tg[2] - p[2], dh = Math.hypot(dx, dz);
    const pitch = Math.atan2(-dy, dh) * 180 / Math.PI;
    const w = Math.max(smooth(clamp((pitch - 75) / -18)), wt ?? (RETRO.uGiro ? E.inOutSine(clamp(u / RETRO.uGiro)) : 0));
    const a0 = Math.PI, aR = Math.atan2(dx, dz);
    let da = aR - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = a0 + da * w;
    return { p, tg, up: [Math.sin(a), 1, Math.cos(a)], pitch };
  };
  // Hasta dónde llega el tramo a plomo: donde la mirada sube de 62° bajo el
  // horizonte (ahí el rumbo ya es el real).
  for (let i = 1; i <= 400; i++) { if (RETRO.pose(i / 400).pitch < 62) { RETRO.uGiro = i / 400; break; } }
  // Ronda 7 (auditor v7: de 6.00 a 6.35 la cámara giraba y se desplazaba de
  // la J al teclado inclinado en unos 0.3 s, como un corte): pegada a las
  // teclas, el mismo recorrido se ve muchísimo más rápido que lejos. Se mide
  // cuánto cambia la imagen en cada tramo de la curva (giro de la cámara +
  // desplazamiento dividido por la distancia a lo que mira) y el tiempo se
  // reparte por ese cambio visual: la imagen avanza pareja, con aceleración
  // al principio y frenado al final, de 5.8 a 7.6 (1.8 s).
  {
    const N = 400, o = new THREE.PerspectiveCamera(), q0 = new THREE.Quaternion(), p0 = new THREE.Vector3();
    RETRO.S = [0];
    for (let i = 0; i <= N; i++) {
      const { p, tg, up } = RETRO.pose(i / N);
      o.position.set(...p); o.up.set(...up).normalize(); o.lookAt(...tg);
      if (i > 0) {
        // Distancia a lo que se ve: lo que mira o el teclado, lo más cercano.
        // Ronda 10: también la espalda y el canto del monitor (la cámara lo
        // rodea; cerca de él la imagen cambia mucho más rápido).
        const dMon = Math.hypot(Math.max(0, Math.abs(p[0]) - 0.95), Math.max(0, Math.abs(p[1] - 2.06) - 0.58), Math.max(0, Math.abs(p[2] + 1.55) - 0.05));
        const d = Math.min(Math.hypot(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]), Math.hypot(RETRO.kb.x - p[0], RETRO.kb.y - p[1], RETRO.kb.z - p[2]), dMon + 0.25);
        // Detrás del monitor (cuando su canto barre el cuadro y descubre a
        // Junior) la cámara va más despacio.
        const tras = 1;
        RETRO.S.push(RETRO.S[i - 1] + (q0.angleTo(o.quaternion) + p0.distanceTo(o.position) / Math.pow(Math.max(0.2, d), 1.4)) * tras);
      }
      q0.copy(o.quaternion); p0.copy(o.position);
    }
    const tot = RETRO.S[N];
    RETRO.S = RETRO.S.map((x) => x / tot);
    RETRO.u = (sv) => {
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RETRO.S[m] < sv) lo = m; else hi = m; }
      const a = RETRO.S[lo], b = RETRO.S[hi];
      return (lo + (b > a ? (sv - a) / (b - a) : 0)) / N;
    };
  }
  RETRO.ta = 5.5; RETRO.tb = 7.3;
  // Copia del dolly del cuarto en escenas.js (1 → 1.3 entre 6.0 y 7.6). Si
  // allí cambia, hay que cambiarlo aquí también.
  const dollyCuarto = (t) => 1 + 0.3 * clamp((t - 6.0) / 1.6);

  // ---- tecleo (ronda 10) ----
  // Golpes de tecla: uno cada ~0.125 s, alternando manos; cada dedo se
  // levanta 1.4 cm, baja y hunde su tecla 1 cm junto con ella.
  const hsh = (n) => Math.abs((Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1);
  const GOLPES = [];
  for (let n = 0; n < 34; n++) {
    const tt = 5.25 + n * 0.125 + (hsh(n) - 0.5) * 0.05;
    GOLPES.push({ t: tt, s: n % 2 ? 1 : -1, i: Math.floor(hsh(n + 50) * 4) });
  }
  const dedoGolpe = (s, i, t) => {
    let lift = 0, press = 0;
    for (const g of GOLPES) {
      if (g.s !== s || g.i !== i) continue;
      const d = t - g.t;
      if (d > -0.1 && d < 0) lift = Math.max(lift, Math.sin(((d + 0.1) / 0.1) * Math.PI));
      if (d >= 0 && d < 0.07) press = Math.max(press, Math.sin((d / 0.07) * Math.PI));
    }
    return { lift: lift * (1 - press), press };
  };
  // Mano en el mundo: centro de la palma sobre la fila del medio.
  const kbInv = new THREE.Matrix4();
  const HOME = { [1]: new THREE.Vector3(-0.31, 1.31, -0.55), [-1]: new THREE.Vector3(0.31, 1.31, -0.55) };
  const DEDOS_DIR = new THREE.Vector3(0, -0.55, -1), PALMA_DIR = new THREE.Vector3();
  const _tp = new THREE.Vector3(), _pole = new THREE.Vector3(), _sh = new THREE.Vector3();
  const curl = (f, i, s, k) => { f.rotation.set(-0.075 * (i - 1.5) * (1 + (1 - k) * 1.2), 0, -s * (0.1 + k * 1.4)); f.children[1].rotation.set(0, 0, -s * (0.12 + k * 1.25)); };
  // Distancia de la yema a lo que tiene debajo (tecla o placa), en local del
  // teclado. Devuelve también la tecla.
  const yema = (f) => {
    const nud = f.children[1], cap = nud.children[0], P = cap.geometry.parameters;
    f.updateMatrixWorld(true);
    _tp.set(0, cap.position.y - P.length / 2, 0); nud.localToWorld(_tp);
    _tp.applyMatrix4(kbInv);
    // La yema (2 cm de radio) no cabe entre dos teclas (1 cm): se apoya en la
    // tecla más alta que toca su huella.
    let top = -1, key = null;
    for (const k of keys) {
      if (Math.abs(_tp.x - k.position.x) <= k.userData.w / 2 + P.radius * 0.7 && Math.abs(_tp.z - k.position.z) <= k.userData.d / 2 + P.radius * 0.7) {
        const tk = k.position.y + 0.026;
        const dentro = Math.abs(_tp.x - k.position.x) <= k.userData.w / 2 && Math.abs(_tp.z - k.position.z) <= k.userData.d / 2;
        if (tk > top || (dentro && tk === top)) { top = tk; if (dentro || !key) key = k; }
        if (dentro) key = k;
      }
    }
    if (top < 0) top = 0.032;
    return { gap: _tp.y - P.radius - top, key };
  };
  function teclea(t, w) {
    if (w <= 0) return;
    kb.updateMatrixWorld(true); kbInv.copy(kb.matrixWorld).invert();
    for (const s of [-1, 1]) {
      const A = J.arms[s], H = A.hand, fs = manos[s].dedos;
      const qFK = A.sh.quaternion.clone(), eFK = A.el.rotation.x;
      A.sh.getWorldPosition(_sh);
      _pole.set(-s * 0.55, -0.6, 0.4).add(_sh);
      const tg = HOME[s].clone();
      tg.x += Math.sin(t * 3.1 + s) * 0.012; tg.z += Math.sin(t * 2.3 + s * 2) * 0.01;
      const pon = (ww) => {
        brazoIK(A, tg, _pole);
        A.sh.quaternion.copy(qFK.clone().slerp(A.sh.quaternion, ww));
        A.el.rotation.x = lerp(eFK, A.el.rotation.x, ww);
        H.rotation.set(0, 0, 0);
        H.updateMatrixWorld(true);
        PALMA_DIR.set(s * 0.22, -1, 0.25);
        orientaMano(H, s, DEDOS_DIR, PALMA_DIR, ww);
      };
      // La mano baja hasta que el dedo que queda más alto (el meñique),
      // curvado a 0.38, toca su tecla: los demás la alcanzan curvándose menos.
      for (let it = 0; it < 3; it++) {
        pon(1);
        fs.forEach((f, i) => curl(f, i, s, 0.38));
        let g = -1e9; fs.forEach((f) => { g = Math.max(g, yema(f).gap); });
        tg.y -= g - 0.004;
      }
      // Al dejar de teclear la mano se levanta de las teclas mientras vuelve a
      // la pose de empujar el escritorio.
      tg.y += (1 - w) * 0.07;
      pon(w);
      // Cada dedo: curva que deja la yema a la distancia que pide su golpe.
      fs.forEach((f, i) => {
        const { lift, press } = dedoGolpe(s, i, t);
        curl(f, i, s, 0.3);
        const under = yema(f).key;
        if (under && press > 0 && under !== goldK) under.position.y = under.userData.base - 0.01 * press;
        const want = 0.0015 + 0.014 * lift;
        // Entre 0.02 y 0.42 la yema baja al curvar más el dedo (monótono).
        let lo = 0.02, hi = 0.42;
        for (let it = 0; it < 14; it++) {
          const m = (lo + hi) / 2; curl(f, i, s, m);
          if (yema(f).gap > want) lo = m; else hi = m;
        }
        curl(f, i, s, lerp(0.35, (lo + hi) / 2, w));
      });
    }
  }

  function update(t) {
    // ---- cámara primero ----
    // Del primer plano de la J se abre hacia la derecha mirando la pantalla
    // (por encima de sus manos) y queda detrás de su hombro derecho.
    // Ronda 6/7: del primer plano de la J la cámara retrocede en UN solo
    // movimiento continuo de 2.3 s (RETRO.ta a RETRO.tb) por una curva suave,
    // con la imagen avanzando pareja (ver RETRO.S). Sin paradas en el medio.
    let p, tg;
    upV.set(0, 1, -1);
    if (t < RETRO.ta) {
      const u = E.inOutSine(clamp((t - 5.2) / (RETRO.ta - 5.2)));
      const kbW = RETRO.kb; // la J sin presionar (nada del cuadro anterior)
      p = [kbW.x + 0.01 * u, kbW.y + 0.37 - 0.03 * u, kbW.z + 0.1 - 0.01 * u];
      tg = [kbW.x, kbW.y, kbW.z + 0.03];
    } else if (t < RETRO.tb) {
      // El «arriba» gira parejo en el tiempo (5.5 a 6.55, con ease).
      const r = RETRO.pose(RETRO.u(E.inOutSine(clamp((t - RETRO.ta) / (RETRO.tb - RETRO.ta)))), E.inOutSine(clamp((t - RETRO.ta) / (6.55 - RETRO.ta))));
      p = r.p; tg = r.tg; upV.set(...r.up);
      // La curva está en coordenadas finales: se descuenta el dolly que
      // main.js aplica después (cámara = mira + (cámara - mira)·K).
      const K = dollyCuarto(t);
      p = p.map((x, i) => tg[i] + (x - tg[i]) / K);
    } else {
      // Ronda 8: de RETRO.tb a 8.85 se queda a su derecha, de tres cuartos
      // (se acerca apenas); de 8.85 a 10.1 lo rodea por la derecha hasta
      // quedar de frente, en un solo arco (ángulo, radio y altura alrededor
      // de la silla): la silla gira hacia la cámara y su cara no se pierde.
      const ORB = (a, r, y) => [0.1 + Math.sin(a) * r, y, -0.1 + Math.cos(a) * r];
      const a0 = Math.atan2(RETRO.p1[0] - 0.1, RETRO.p1[2] + 0.1), r0 = Math.hypot(RETRO.p1[0] - 0.1, RETRO.p1[2] + 0.1);
      const a1 = a0 + 0.06, r1 = r0 - 0.05, a2 = Math.atan2(0.1, 4.2), r2 = Math.hypot(0.1, 4.2);
      const oa = key(t, [[RETRO.tb, [a0, r0, RETRO.p1[1]]], [8.85, [a1, r1, RETRO.p1[1] - 0.05], E.inOutSine], [10.1, [a2, r2, 1.88], E.inOut]]);
      p = t < 10.1 ? ORB(...oa) : key(t, [
        // Ronda 7 (auditor v7: el subtítulo le caía en el pecho y la mano
        // que gesticula llegaba a y≈1055): cámara más baja y algo más lejos;
        // la etiqueta queda bajo y 220 y el torso y las manos arriba de y 1050
        // (el subtítulo pasa por las rodillas y la silla).
        // Junior centrado (el saludo ya no se corta por la izquierda) y al
        // final un plano más abierto: Junior entero y el logo arriba sin tocarlo.
        [10.1, [0.2, 1.88, 4.1], E.inOut],
        [12.4, [0.22, 1.88, 4.0], E.inOutSine],
        [13.5, [0.2, 2.15, 4.35], E.inOutSine],
        [14.8, [0.2, 2.25, 4.05], E.inOut],
      ]);
      tg = key(t, [
        [RETRO.tb, RETRO.t1],
        [8.85, [0.0, 1.22, -0.38], E.inOutSine],
        [9.45, [0.08, 1.2, 0.0], E.inOutSine],
        // Ronda 4: Junior un poco más arriba en el cuadro: sus gestos quedan
        // sobre la franja del subtítulo.
        [10.1, [0.08, 0.97, -0.2], E.inOut],
        [12.4, [0.12, 0.99, -0.2], E.inOutSine],
        [13.5, [0.15, 1.26, -0.3], E.inOutSine],
        [14.8, [0.15, 1.33, -0.4], E.inOut],
      ]);
      upV.set(0, 1, 0);
      // Ronda 11: el retroceso termina en 7.3, antes que el dolly de
      // escenas.js (6.0 a 7.6): hasta 7.6 se descuenta lo que falta de dolly
      // para que la cámara no salte ni se mueva sola.
      const Kd = dollyCuarto(t);
      if (Kd < DOLLY_FIN) p = p.map((x, i) => tg[i] + ((x - tg[i]) * DOLLY_FIN) / Kd);
    }
    camera.position.set(...p);
    camera.up.copy(upV).normalize();
    camera.lookAt(...tg);
    camera.fov = key(t, [[5.2, 50], [5.5, 48], [8.8, 53, E.inOutSine], [10.1, 54], [12.4, 54], [13.5, 56], [14.8, 55]]);
    camera.updateProjectionMatrix();

    // ---- teclado y pantalla ----
    const typingOn = t < T.ant ? 1 : 0;
    // Ronda 10: las teclas bajan solo bajo el dedo que las pulsa (ver teclea).
    keys.forEach((k) => { k.position.y = k.userData.base; });
    // La J baja y sube suave (ronda 10: antes saltaba de un cuadro al otro).
    goldK.position.y = goldK.userData.base - 0.014 * Math.sin(Math.PI * clamp((t - 5.46) / 0.24));
    code.offset.y = -(t - 5.2) * 0.06;
    screenM.color.setScalar(0.88 + (t > 8.1 && t < 8.7 ? Math.sin(((t - 8.1) / 0.6) * Math.PI) * 0.3 : 0));

    // ---- silla: anticipación y giro hacia la cámara ----
    // Ronda 10 (auditor v10, 9.2–9.4: «gira unos 90° en 0.2 s, como un
    // brinco», porque la silla giraba en sentido contrario a la cámara que lo
    // rodeaba). Ahora el giro se mide como lo ve la cámara: la silla sigue a
    // la cámara y el ángulo con que se le ve pasa de tres cuartos a de frente
    // en 1 s (8.95 a 9.95) con aceleración y frenado, sin pasarse. Antes se
    // echa un poco al lado contrario (anticipación).
    const chairZ = (tt) => -0.05 + 0.38 * seg(tt, T.ant, T.settle + 0.1, E.out);
    chair.position.z = chairZ(t);
    // Ángulo con que la cámara (ya con el dolly) ve el frente de la silla
    // girada «sy»: 0 = de frente.
    const Kd = dollyCuarto(t), camF = [tg[0] + (p[0] - tg[0]) * Kd, tg[2] + (p[2] - tg[2]) * Kd];
    const aparente = (sy) => {
      const hx = Math.sin(sy + Math.PI) * 0.25, hz = chair.position.z + Math.cos(sy + Math.PI) * 0.25; // cabeza, 25 cm delante del eje
      let a = sy + Math.PI - Math.atan2(camF[0] - hx, camF[1] - hz);
      while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
      return a;
    };
    const giroK = (tt) => seg(tt, 8.95, 9.95, E.inOutSine);
    const ant = Math.sin(Math.PI * clamp((t - 8.7) / 0.5)) * 0.12;
    const kG = giroK(t);
    const A_END = 0.035;
    let sy = ant;
    if (t >= 8.7 && kG > 0) {
      // Desde el ángulo con que se le ve al empezar (8.95: 1.205 rad).
      const want = lerp(1.205, A_END, kG);
      for (let it = 0; it < 4; it++) sy += want - aparente(sy);
    }
    seatG.rotation.y = t < 8.7 ? 0 : t >= 10.1 ? SEAT_END : lerp(sy, SEAT_END, seg(t, 9.95, 10.1, E.inOutSine));
    // Velocidad del giro (para que los brazos se queden atrás por la inercia).
    const wG = (giroK(t + 0.05) - giroK(t - 0.05)) / 0.1;
    const turned = seg(t, T.swivel + 0.2, T.settle);

    // ---- brazos ----
    // Teclea: manos sobre las teclas (antebrazos casi horizontales).
    const ty = typingOn ? 1 : 0;
    const tL = Math.max(0, Math.sin(t * 21 + 0.3)) * Math.max(0, Math.sin(t * 7.3)) * ty;
    const tR = Math.max(0, Math.sin(t * 19 + 1.7)) * Math.max(0, Math.sin(t * 6.1 + 1.0)) * ty;
    const push = seg(t, T.ant - 0.05, T.ant + 0.18) * (1 - seg(t, T.swivel + 0.05, T.swivel + 0.4));
    const desk2lap = seg(t, T.ant + 0.1, T.swivel + 0.45);
    // Saludo con la mano derecha (a la izquierda del cuadro): codo afuera,
    // antebrazo arriba y la muñeca que va y viene.
    const waveUp = seg(t, T.wave, T.wave + 0.25, E.outBack) * (1 - seg(t, T.waveEnd, T.waveEnd + 0.25));
    const waveOsc = Math.sin((t - T.wave - 0.2) * 12) * seg(t, T.wave + 0.15, T.wave + 0.35);
    // Presenta la bandera con la otra mano: brazo afuera a la altura del
    // hombro y la palma hacia arriba, abierta hacia ella.
    const present = seg(t, T.present - 0.25, T.present + 0.2, E.out) * (1 - seg(t, 12.5, 12.8, E.inOutSine));
    // Ronda 4 («director»): ya no va al pecho (quedaba detrás del subtítulo).
    // Explica con la palma arriba a media altura, marca las sílabas con la
    // mano, se inclina un poco hacia la cámara y asiente.
    // Ronda 9 (auditor v9: de 12.2 a 12.4 el brazo pasaba en 0.2 s de
    // extendido a bajado y a palma arriba): va directo de presentar a
    // explicar en 0.5 s con ease, sin bajar en el medio (presentar se suelta
    // cuando explicar ya llegó).
    const chest = seg(t, 12.15, 12.65, E.inOutSine) * (1 - seg(t, 13.25, 13.6, E.inOutSine));
    const asiente = Math.sin(clamp((t - 12.6) / 0.4) * Math.PI) + 0.6 * Math.sin(clamp((t - 13.0) / 0.3) * Math.PI);
    const up = seg(t, T.logo - 0.05, T.logo + 0.35, E.outBack) * (1 - seg(t, 14.3, 14.6));
    // Más vida: antes de subir el brazo lo baja y se encoge (anticipación); al
    // terminar de girar la silla rebota en el asiento; al hablar marca las
    // sílabas con la cabeza y respira.
    const upAnt = t < T.logo ? Math.sin(clamp((t - (T.logo - 0.34)) / 0.32) * Math.PI) : 0;
    const rebote = Math.sin(clamp((t - T.settle + 0.06) / 0.32) * Math.PI) * (t > T.settle - 0.06 ? 1 : 0);
    const acento = t > 9.5 && t < 14.3 ? habla(t) : 0;
    const respira = Math.sin(t * 1.7) * 0.014;
    // Ronda 10: al girar recoge los antebrazos (antes la mano del lado del
    // escritorio rozaba el canto de la mesa y el teclado a 9.23–9.33).
    const recoge = Math.sin(Math.PI * clamp((t - 8.95) / 0.8));
    const palmadas = Math.max(0, Math.sin(((t - 9.9) / 0.34) * Math.PI * 2)) * seg(t, 9.85, 9.95) * (1 - seg(t, 10.45, 10.6));
    // Cada brazo mezcla poses: teclear, en las piernas, saludo, pecho, bandera, logo.
    const restK = desk2lap;
    const mix = (base, ...ps) => ps.reduce((a, [w, v]) => lerp(a, v, w), base);
    // Ronda 4: manos 2 cm más altas (la palma rozaba las teclas al teclear).
    const tyLx = -1.07 + tL * 0.05 - push * 0.35, tyRx = -1.07 + tR * 0.05 - push * 0.35;
    const tyLe = -1.15 - tL * 0.1 + push * 0.75, tyRe = -1.15 - tR * 0.1 + push * 0.75;
    junior.pose({
      shLx: mix(lerp(tyLx, -0.45, restK), [waveUp, -0.25], [up, -2.6]) + upAnt * 0.35,
      shRx: mix(lerp(tyRx, -0.45, restK), [present, -0.55], [chest, -1.2]),
      shLz: mix(lerp(0.0, 0.12, restK), [waveUp, 1.75], [up, 0.45]),
      shRz: mix(lerp(0.0, 0.12, restK), [present, 1.5], [chest, 0.3]),
      elL: mix(lerp(tyLe, -0.85, restK), [waveUp, 0], [up, -0.1]) - recoge * 0.75,
      elR: mix(lerp(tyRe, -0.85, restK), [present, -0.75], [chest, -1.7 + habla(t) * 0.16]) - palmadas * 0.22 - recoge * 0.75,
      // Ronda 10 (auditor v10: de 9.4 a 10.0 quedaba rígido): durante el giro
      // los brazos se quedan un poco atrás por la inercia y al frenar se
      // adelantan; al llegar da dos palmaditas en la rodilla.
      shLy: -wG * 0.22, shRy: -wG * 0.22,
      ...LEGS,
      bend: lerp(0.03 + Math.sin(t * 2) * 0.012, -0.04, turned) - push * 0.12 + chest * 0.07 + upAnt * 0.07 + rebote * 0.05 + respira * turned,
      side: waveUp * 0.07 - present * 0.05 + Math.sin(t * 1.3) * 0.015 * turned,
      y: -rebote * 0.035,
      twist: present * 0.1 - chest * 0.06 + up * 0.06,
      nod: lerp(0.06, -0.04, turned) + Math.sin(t * 3.1) * 0.02 * turned - up * 0.28 + asiente * 0.13 + acento * 0.06 + upAnt * 0.08 + rebote * 0.06,
      look: lerp(Math.sin(t * 0.8) * 0.1, 0, turned) + seg(t, T.look, T.look + 0.3) * (1 - seg(t, T.lookBack, T.lookBack + 0.3)) * 0.7 - up * 0.12,
      cock: waveUp * 0.1 + present * 0.06,
      blink: blinkAt(t, 5), brow: waveUp * 0.025 + up * 0.03,
    });
    // Codo y muñeca del saludo; mano al pecho; palma hacia la bandera.
    J.arms[-1].el.rotation.z = waveUp * (-1.25 + waveOsc * 0.32);
    J.arms[1].el.rotation.z = 0;
    const wk = clamp(waveUp);
    const uk = clamp(up);
    manoAbierta(-1, Math.max(wk, uk));
    HW.rotation.set(0, 0, 0);
    HR.rotation.set(0, 0, 0);
    const palmaR = clamp(Math.max(present, chest));
    manoAbierta(1, palmaR);
    // Matrices de este cuadro (la silla giró): nada del cuadro anterior.
    chair.updateMatrixWorld(true);
    // Ronda 10 (auditor v10, 6.8 s: las manos flotaban sobre el teclado con
    // la palma hacia arriba): mientras teclea, cada mano va con IK a su lugar
    // del teclado, la palma hacia abajo, y cada dedo se apoya en su tecla.
    teclea(t, 1 - seg(t, T.ant - 0.08, T.ant + 0.3, E.inOutSine));
    // Saludo: la palma mira a la cámara, los dedos arriba y la muñeca que va
    // y viene alrededor de la palma.
    if (wk > 0) {
      const hp = HW.getWorldPosition(new THREE.Vector3());
      const pal = camera.position.clone().sub(hp).normalize();
      const fin = new THREE.Vector3(-0.12, 1, 0);
      fin.addScaledVector(pal, -fin.dot(pal)).normalize().applyAxisAngle(pal, waveOsc * 0.4);
      orientaMano(HW, -1, fin, pal, wk);
    }
    // «Judo Marketing»: la mano que sube al logo va abierta, la palma hacia
    // la cámara y los dedos hacia el logo.
    if (uk > 0 && wk <= 0) orientaMano(HW, -1, new THREE.Vector3(0.35, 1, -0.1), new THREE.Vector3(0.25, 0.15, 1), uk);
    // La otra mano: palma arriba hacia la bandera al presentar; palma arriba
    // y dedos hacia la cámara al explicar.
    if (palmaR > 0) {
      const F = new THREE.Vector3(0.75, 0.2, 0.6).multiplyScalar(present).add(new THREE.Vector3(0.85, 0.2, 0.5).multiplyScalar(chest));
      const P = new THREE.Vector3(0, 0.85, 0.5).multiplyScalar(present).add(new THREE.Vector3(-0.1, 0.85, 0.45).multiplyScalar(chest));
      orientaMano(HR, 1, F, P, palmaR);
    }
    boca(t > 9.5 && t < 14.3 ? habla(t) : 0, 1 + turned * 0.4);
    // La luz del pelo sigue a la cabeza (siempre detrás y arriba de ella,
    // del lado contrario a la cámara).
    J.head.getWorldPosition(luzPelo.target.position);
    {
      const dx = luzPelo.target.position.x - camera.position.x, dz = luzPelo.target.position.z - camera.position.z, dl = Math.hypot(dx, dz) || 1;
      luzPelo.position.set(luzPelo.target.position.x + (dx / dl) * 1.4, luzPelo.target.position.y + 1.7, luzPelo.target.position.z + (dz / dl) * 1.4);
      luzPelo.intensity = 7 * seg(t, 8.6, 9.6, E.inOutSine);
    }
    // Ronda 6: la etiqueta «ME» entra y sale con un fundido de 0.45 s (antes
    // aparecía y se apagaba de golpe).
    if (J.tag) {
      const tk = seg(t, 10.1, 10.55, E.inOutSine) * (1 - seg(t, T.logo - 0.55, T.logo - 0.1, E.inOutSine));
      J.tag.visible = tk > 0.001; J.tag.material.opacity = tk; J.tag.position.y = 2.6;
    }

    // ---- bandera: salta en «Venezuela» y ondea ----
    // Ronda 6: el mástil sube en 0.55 s y la tela se despliega en 0.55 s.
    // Ronda 9 (auditor v9: crecía mientras la voz aún decía «Junior»): el
    // mástil sube de 11.15 a 11.7 y la tela se abre de 11.45 («Venezuela»)
    // a 12.0.
    const fk = seg(t, T.flag - 0.25, T.flag + 0.3, E.inOutSine);
    const fu = seg(t, T.flag + 0.05, T.flag + 0.6, E.out);
    poste.scale.y = Math.max(0.001, fk);
    poste.visible = fk > 0;
    fl.visible = fu > 0;
    fl.scale.x = Math.max(0.001, fu);
    fl.position.x = 0.21 * fu;
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = flagBase[i * 3], y = flagBase[i * 3 + 1];
      const amp = (x + 0.21) * (0.12 + (1 - fu) * 0.25);
      fp.setXYZ(i, x, y + Math.sin(t * 5 + x * 9) * amp * 0.25 - (1 - fu) * (x + 0.21) * 0.25, Math.sin(t * 6 - x * 10) * amp);
    }
    fp.needsUpdate = true;

    // ---- logo: sale del monitor en «Judo» y queda dentro del cuadro ----
    // Ronda 11 (auditor v11, 14.55–14.75: el logo bajaba detrás del pelo de
    // Junior y, con el zoom del corte de 14.8, entraba en los 220 px de
    // arriba). Ahora nace del borde de arriba del monitor (sobre su cabeza,
    // sin cruzarla en el cuadro), sube a su lugar y se queda quieto encima de
    // él; cuando termina «Judo Marketing» se recoge hacia su centro (0.5 s,
    // con destellos) y ya no está cuando empieza el zoom del corte (14.55):
    // nunca baja a la cabeza ni lo empuja el zoom hacia arriba.
    const lk = seg(t, T.logo, T.logo + 0.6, E.outBack);
    const lout = seg(t, 14.05, 14.55, E.inOutSine);
    logo.visible = t > T.logo && lout < 0.999;
    mon.getWorldPosition(v); v.y += 1.62;
    const dest = new THREE.Vector3(-0.1, 3.2, -1.15);
    logo.position.set(lerp(v.x, dest.x, lk), lerp(v.y, dest.y, lk) + Math.sin(lk * Math.PI) * 0.12 + Math.sin(t * 2.2) * 0.03 * lk, lerp(v.z + 0.1, dest.z, lk));
    logo.scale.setScalar(Math.max(0.001, lerp(0.12, 0.88, lk) * (1 - lout)));
    logo.rotation.y = lerp(-0.5, 0, lk) + Math.sin(t * 1.6) * 0.12 * lk;
    logo.rotation.x = Math.sin(t * 1.3) * 0.05;
    const ls = logoSpark.geometry.attributes.position;
    logoSpark.userData.seeds.forEach((s, i) => {
      const life = clamp((t - T.logo - s[3] * 0.3) / 1.1);
      const a = s[0] * Math.PI * 2;
      ls.setXYZ(i, logo.position.x + Math.cos(a) * (0.3 + life * 0.8), logo.position.y + Math.sin(a) * (0.25 + life * 0.6) + (s[1] - 0.5) * 0.2, logo.position.z + (s[2] - 0.5) * 0.3);
    });
    ls.needsUpdate = true;
    // Ronda 11: los destellos se apagan antes del zoom del corte (14.55).
    logoSpark.material.opacity = t > T.logo ? 0.7 * (1 - clamp((t - T.logo - 0.4) / 0.6)) : 0;
  }
  if (typeof location !== "undefined" && /[?&]medir=/.test(location.search)) { window.__escA = window.__escA || {}; window.__escA.cuarto = { THREE, scene, camera, junior, planta, logo, mon, kb, keys, J, chair, seatG, renderer: ctx.renderer, dedos: () => { kb.updateMatrixWorld(true); kbInv.copy(kb.matrixWorld).invert(); return [-1, 1].map((s) => manos[s].dedos.map((f) => { const g = yema(f).gap; return Math.abs(_tp.x) < 0.7 && Math.abs(_tp.z) < 0.26 ? g : null; })); }}; }
  return { scene, camera, update, bloom: 0.45, envI: 0.35 };
}
