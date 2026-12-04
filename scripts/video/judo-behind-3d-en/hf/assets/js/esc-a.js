// Escenas 1 a 3: la cantera (0 a 5.2 s) y el cuarto de noche (5.2 a 14.8 s).
import * as THREE from "three";
import { decoCantera, decoCuarto } from "./ambientes.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, stage, sparkles, dustPuff, shake, roundRect, etiqueta } from "./kit.js";
import { ikBrazo, mirar } from "./personajes.js";
import { obrero, junior as juniorP } from "./elenco.js";

// Gira un hueso alrededor de un eje del mundo (después de la animación).
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
function rotarMundo(h, eje, ang) {
  if (!h || !ang) return;
  _qa.setFromAxisAngle(eje, ang);
  h.getWorldQuaternion(_qb);
  _qb.premultiply(_qa);
  h.parent.getWorldQuaternion(_qc);
  h.quaternion.copy(_qc.invert().multiply(_qb));
  h.updateMatrixWorld(true);
}
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Dobla los dedos hacia abajo (manos sobre el teclado): cada falange gira
// alrededor del eje que va del índice al meñique, hacia la palma.
const ABAJO = new THREE.Vector3(0, -1, 0);
function curlar(p, lado, k) {
  if (k <= 0) return;
  const pos = (n) => p.hueso(n).getWorldPosition(new THREE.Vector3());
  const L = pos("pinky_01_" + lado).sub(pos("index_01_" + lado)).normalize();
  for (const f of ["index", "middle", "ring", "pinky"]) {
    [0.55, 0.7, 0.4].forEach((a, j) => {
      const h = p.hueso(`${f}_0${j + 1}_${lado}`), sig = p.hueso(`${f}_0${j + 2}_${lado}`) || p.hueso(`${f}_04_leaf_${lado}`);
      if (!h || !sig) return;
      const d = pos(sig.name).sub(pos(h.name)).normalize();
      const s = d.clone().applyAxisAngle(L, a).dot(ABAJO) > d.clone().applyAxisAngle(L, -a).dot(ABAJO) ? 1 : -1;
      rotarMundo(h, L, s * a * k);
    });
  }
}

// ---------- utilería de la cantera ----------
function rockR(d) {
  return 1 + 0.13 * Math.sin(d.x * 3.1 + 1.3) * Math.cos(d.y * 2.7 - 0.4) + 0.09 * Math.sin(d.z * 4.3 + d.x * 2.1) + 0.05 * Math.sin(d.y * 7.7 + d.z * 5.1);
}
function rockHalf(front, m, capM) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 40, 28, front ? 0 : Math.PI, Math.PI);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = rockR(v);
    const y = v.y * r;
    p.setXYZ(i, v.x * r * 1.15, Math.max(y, -0.62), v.z * r);
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, m));
  // Tapa plana en z = 0 con el mismo contorno.
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI;
    const d = new THREE.Vector3(-Math.sin(th), Math.cos(th), 0);
    const r = rockR(d);
    pts.push(new THREE.Vector2(d.x * r * 1.15, Math.max(d.y * r, -0.62)));
  }
  for (let i = 39; i >= 1; i--) {
    const th = (i / 40) * Math.PI;
    const d = new THREE.Vector3(Math.sin(th), Math.cos(th), 0);
    const r = rockR(d);
    pts.push(new THREE.Vector2(d.x * r * 1.15, Math.max(d.y * r, -0.62)));
  }
  const cap = mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), capM, false);
  if (!front) cap.rotation.y = Math.PI;
  g.add(cap);
  return g;
}
function veinTex() {
  const r = prng(5);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#2a1c12"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#ffcf4a"; g.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      g.lineWidth = 3 + r() * 9; g.beginPath();
      let x = w / 2 + (r() - 0.5) * 80, y = h / 2 + (r() - 0.5) * 80; g.moveTo(x, y);
      for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 140; y += (r() - 0.5) * 140; g.lineTo(x, y); }
      g.stroke();
    }
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(255,210,90,.95)"); gr.addColorStop(0.45, "rgba(255,170,40,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function pickaxe() {
  const g = new THREE.Group();
  const wood = mat("#9a6236", { r: 0.7 });
  const steel = mat("#d3d8e2", { r: 0.35, m: 0.35 });
  const handle = at(mesh(G.cyl(0.045, 0.05, 1.25, 12), wood), 0, 0, 0.5); handle.rotation.x = Math.PI / 2; g.add(handle);
  const head = at(new THREE.Group(), 0, 0, 1.08); g.add(head);
  for (const s of [-1, 1]) {
    const c = mesh(new THREE.ConeGeometry(0.06, 0.48, 12), steel);
    c.position.set(0, 0.25 * s, 0); c.rotation.x = s > 0 ? 0 : Math.PI; c.rotation.z = 0.12 * s; head.add(c);
  }
  head.add(mesh(G.box(0.11, 0.11, 0.11, 0.03), steel));
  g.userData.tip = head;
  return g;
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

// Grieta del golpe: una línea dorada sobre la costura de la roca que crece con cada golpe.
function grietaRoca(lado, r) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const th = lado * (i / 40) * 1.75;
    const d = new THREE.Vector3(-Math.sin(th), Math.cos(th), 0);
    const rr = rockR(d) * 1.012;
    const j = i === 0 ? 0 : (r() - 0.5) * 0.07;
    pts.push(new THREE.Vector3(d.x * rr * 1.15, Math.max(d.y * rr, -0.6), j));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.022, 6, false);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, 0.35) });
  const tube = new THREE.Mesh(geo, m);
  tube.userData.total = geo.index.count;
  return tube;
}

export async function cantera(ctx) {
  const T = { hits: [0.95, 1.95, 2.85, 3.72], split: 4.12 };
  const { scene, camera, key: sun } = stage({ top: "#5b7fe0", bottom: "#ffc58a", fog: "#f3b98a", fogNear: 14, fogFar: 42, keyColor: "#ffd9a8", key: 3.0, keyPos: [6, 8, 5], rimColor: "#9fb4ff", rim: 1.2, hemiTop: "#bcd0ff", hemiBottom: "#8a5a32", hemi: 0.7, shadowSize: 5 });
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 22; sun.shadow.camera.updateProjectionMatrix();
  const sand = mat("#d99c64", { r: 0.95 }), sand2 = mat("#c98a55", { r: 0.95 });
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
  // Piedritas
  for (let i = 0; i < 40; i++) {
    const s = 0.06 + r() * 0.16;
    const p = at(mesh(new THREE.DodecahedronGeometry(s, 0), r() > 0.5 ? sand2 : mat("#a8774e", { r: 0.9 })), (r() - 0.5) * 12, s * 0.5, (r() - 0.5) * 10);
    if (Math.hypot(p.position.x + 0.6, p.position.z + 0.1) < 1.3) p.position.x -= 2.6;
    p.rotation.set(r() * 3, r() * 3, r() * 3); scene.add(p);
  }
  // Roca
  const rockM = new THREE.MeshStandardMaterial({ color: "#8d7a6a", roughness: 0.88, flatShading: true });
  const capM = new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.6, emissive: "#ffb43a", emissiveMap: veinTex(), emissiveIntensity: 0 });
  const rock = at(new THREE.Group(), 0.3, 0.42, 0.55); rock.rotation.y = 1.39; rock.scale.setScalar(0.66); scene.add(rock);
  const hA = rockHalf(true, rockM, capM), hB = rockHalf(false, rockM, capM);
  rock.add(hA, hB);
  const rg = prng(64);
  const grietas = [grietaRoca(1, rg), grietaRoca(-1, rg)];
  for (const g of grietas) rock.add(g);
  const goldLight = new THREE.PointLight("#ffb63a", 0, 6, 1.6); rock.add(goldLight);
  const gold = new THREE.Group(); rock.add(gold);
  const goldM = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.9, roughness: 0.3, emissive: "#ff9a1a", emissiveIntensity: 0.12, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const n = mesh(new THREE.IcosahedronGeometry(0.16 + r() * 0.16, 0), goldM);
    n.position.set((r() - 0.5) * 0.7, -0.25 + r() * 0.6, (r() - 0.5) * 0.25); n.rotation.set(r() * 3, r() * 3, r() * 3); gold.add(n);
  }
  const glint = sparkles(26, "#fff1b0", 0.22, 9); rock.add(glint);
  const chips = [];
  for (let i = 0; i < 14; i++) { const c = mesh(new THREE.DodecahedronGeometry(0.05 + r() * 0.07, 0), rockM); c.userData.v = [(r() - 0.5) * 3, 2 + r() * 2.5, (r() - 0.2) * 2.5, r() * 10]; scene.add(c); chips.push(c); }
  const sparks = sparkles(40, "#ffd27a", 0.09, 4); scene.add(sparks);
  const dusts = T.hits.map((h, i) => { const d = dustPuff(8, "#e9c9a0", 30 + i); scene.add(d); return d; });
  const bigDust = dustPuff(14, "#c9a67c", 77); scene.add(bigDust);

  // El obrero (personaje con esqueleto): casco amarillo y pico con las dos manos.
  const ob = (await obrero()).montar(scene);
  const ang = Math.atan2(1.25, 0.9);
  ob.root.position.set(-0.87, 0, -0.29); ob.root.rotation.y = ang;
  const F = V3(Math.sin(ang), 0, Math.cos(ang)), U = V3(0, 1, 0), X = V3(Math.cos(ang), 0, -Math.sin(ang));
  const pick = pickaxe(); pick.scale.setScalar(0.8); scene.add(pick);
  const PICK = { cabeza: 1.08 * 0.8, punta: 0.49 * 0.8 };
  // Donde pega la punta: arriba de la roca, sobre la grieta.
  const K = ob.root.position.clone().add(F.clone().multiplyScalar(1.42)).add(V3(0, 1.08, 0));
  const dir = (a) => U.clone().multiplyScalar(Math.cos(a)).add(F.clone().multiplyScalar(Math.sin(a)));
  const PSI_HIT = 1.72, PHI_TOP = -0.28, R_TOP = 0.6;

  const exc = excavator(); at(exc, -5.2, 0, -4.2); exc.rotation.y = 0.55; exc.scale.setScalar(1.05); scene.add(exc);
  decoCantera(scene);

  function swing(t) {
    // Fase entre el golpe anterior y el siguiente: 0 = golpeando abajo, 1 = arriba.
    const hs = T.hits;
    let i = hs.findIndex((h) => t < h + 0.12);
    if (i < 0) i = hs.length;
    const prev = i === 0 ? -0.55 : hs[i - 1], next = i < hs.length ? hs[i] : prev + 1.2;
    const up = next - 0.26;
    let k;
    if (t < prev + 0.12) k = 0; else if (t < up) k = E.inOutSine(clamp((t - prev - 0.12) / (up - prev - 0.12))); else k = 1 - E.in(clamp((t - up) / 0.26));
    if (i >= hs.length) k = E.out(clamp((t - prev - 0.15) / 0.6)) * 0.55;
    return k;
  }
  const mat4 = new THREE.Matrix4();

  function update(t) {
    const k = swing(t);
    const big = t > T.hits[2] + 0.12 && t < T.hits[3] + 0.12 ? 1 : 0;
    const despues = seg(t, T.split, T.split + 0.6);
    ob.anima([["Idle_Loop", t, 1]]);
    // Se dobla hacia adelante al golpear y hacia atrás al levantar el pico.
    const lean = lerp(0.3, -0.12 - big * 0.06, k) * (1 - despues) - despues * 0.08;
    rotarMundo(ob.hueso("spine_01"), X, lean * 0.45);
    rotarMundo(ob.hueso("spine_02"), X, lean * 0.35);
    rotarMundo(ob.hueso("spine_03"), X, lean * 0.2);
    ob.root.position.y = -0.025 * (1 - k) * (1 - despues);
    ob.root.updateMatrixWorld(true);
    const S = ob.hueso("upperarm_l").getWorldPosition(V3()).add(ob.hueso("upperarm_r").getWorldPosition(V3())).multiplyScalar(0.5);
    // En el golpe la punta toca K: de ahí salen la cabeza del pico y las manos.
    const Dh = dir(PSI_HIT), Ph = dir(PSI_HIT + Math.PI / 2);
    const headH = K.clone().sub(Ph.clone().multiplyScalar(PICK.punta));
    const rearH = headH.clone().sub(Dh.clone().multiplyScalar(PICK.cabeza));
    const rel = rearH.clone().sub(S);
    const phiH = Math.atan2(rel.dot(F), rel.dot(U)), rH = Math.min(rel.length(), 0.66);
    const phiTop = PHI_TOP - big * 0.25;
    const phi = lerp(phiH, phiTop, k), R = lerp(rH, R_TOP + big * 0.03, k);
    const rear = S.clone().add(dir(phi).multiplyScalar(R));
    const psi = phi + lerp(PSI_HIT - phiH, -2.35 - big * 0.2, Math.pow(k, 0.55));
    const D = dir(psi), Pn = dir(psi + Math.PI / 2);
    const Xp = new THREE.Vector3().crossVectors(Pn, D);
    mat4.makeBasis(Xp, Pn, D); pick.quaternion.setFromRotationMatrix(mat4);
    pick.position.copy(rear);
    const gl = rear.clone().add(D.clone().multiplyScalar(0.03));
    const gr = rear.clone().add(D.clone().multiplyScalar(lerp(0.13, 0.34, k)));
    const polo = (s) => S.clone().add(X.clone().multiplyScalar(0.7 * s)).add(U.clone().multiplyScalar(lerp(-0.6, 0.15, k))).add(F.clone().multiplyScalar(lerp(-0.25, 0.55, k)));
    ikBrazo(ob, "l", gl, polo(1));
    ikBrazo(ob, "r", gr, polo(-1));
    mirar(ob, t > T.split ? K.clone().add(V3(0, -0.2, 0)) : K, 0.55);
    ob.seguir();
    // Excavadora
    const ex = exc.userData;
    ex.turret.rotation.y = Math.sin(t * 0.9) * 0.25;
    ex.boom.rotation.x = -0.35 + Math.sin(t * 1.3) * 0.18;
    ex.stick.rotation.x = 0.9 + Math.sin(t * 1.3 + 0.8) * 0.25;
    ex.bucket.rotation.x = 0.6 + Math.sin(t * 1.3 + 1.6) * 0.4;
    // Grietas que se abren con cada golpe
    const hitsDone = T.hits.filter((h) => t >= h).length;
    const crece = [0, 0.22, 0.45, 0.7, 1][hitsDone] - (hitsDone ? (1 - seg(t, T.hits[hitsDone - 1], T.hits[hitsDone - 1] + 0.18, E.out)) * 0.12 : 0);
    for (const g of grietas) { g.geometry.setDrawRange(0, Math.floor((g.userData.total * clamp(crece)) / 3) * 3); g.visible = crece > 0 && t < T.split + 0.1; }
    let gap = [0, 0.006, 0.014, 0.026, 0.045][hitsDone];
    const sp = seg(t, T.split, T.split + 0.75, E.outBack);
    gap += sp * 0.75;
    hA.position.z = gap; hB.position.z = -gap;
    hA.rotation.x = sp * 0.35; hB.rotation.x = -sp * 0.3; hA.position.y = -sp * 0.12; hB.position.y = -sp * 0.12;
    const glow = [0, 0.5, 0.9, 1.5, 2.2][hitsDone] * (1 + Math.sin(t * 30) * 0.08);
    capM.emissiveIntensity = glow + sp * 1.0;
    goldLight.intensity = glow * 0.7 + sp * 1.8;
    gold.scale.setScalar(Math.max(0.001, E.outBack(clamp((t - T.split - 0.08) / 0.6)) * 1.05));
    gold.rotation.y = t * 0.6;
    // Chispas, polvo, pedacitos: salen de donde pega la punta.
    T.hits.forEach((h, i) => { dusts[i].update(clamp((t - h) / 0.9), 0.7 + i * 0.12); dusts[i].position.set(K.x, K.y - 0.25, K.z); });
    bigDust.position.set(0.3, 0.25, 0.55); bigDust.update(clamp((t - T.split) / 1.2), 2.2);
    const ps = sparks.geometry.attributes.position;
    sparks.userData.seeds.forEach((s, i) => {
      const h = T.hits[i % 4], dt = t - h - s[3] * 0.05;
      const on = dt > 0 && dt < 0.5;
      ps.setXYZ(i, on ? K.x + (s[0] - 0.5) * 3 * dt : 0, on ? K.y + (2.5 * s[1] + 0.5) * dt - 4.9 * dt * dt : -9, on ? K.z + (s[2] - 0.5) * 2.5 * dt : 0);
    });
    ps.needsUpdate = true;
    chips.forEach((c, i) => {
      const h = i < 6 ? T.hits[i % 3] : T.split; const dt = t - h;
      const [vx, vy, vz, rr] = c.userData.v;
      if (dt < 0 || dt > 1.4) { c.visible = false; return; }
      c.visible = true;
      const yy = K.y + vy * dt * 0.8 - 4.9 * dt * dt;
      c.position.set(K.x + vx * dt * 0.6, Math.max(0.05, yy), K.z + vz * dt * 0.6);
      c.rotation.set(rr + dt * 8, rr * 2 + dt * 6, 0);
    });
    const gp = glint.geometry.attributes.position;
    glint.userData.seeds.forEach((s, i) => {
      const life = (t * 0.9 + s[3]) % 1;
      gp.setXYZ(i, (s[0] - 0.5) * 1.1, -0.2 + s[1] * 0.8 + life * 0.5, (s[2] - 0.5) * 0.5);
    });
    gp.needsUpdate = true;
    glint.material.opacity = clamp((t - T.split - 0.2) / 0.4) * 0.95;
    // Cámara: entra en movimiento, tiembla en el golpe grande y se mete en el oro.
    const p = key(t, [[0, [-1.2, 2.05, 4.7]], [3.6, [-0.75, 1.8, 3.7], E.inOutSine], [4.35, [-0.45, 1.45, 3.0], E.inOut], [5.25, [0.1, 0.72, 1.7], E.in]]);
    const tg = key(t, [[0, [-0.3, 1.15, -0.05]], [3.6, [-0.15, 1.0, 0.15]], [4.35, [0.15, 0.6, 0.45]], [5.25, [0.3, 0.45, 0.55], E.in]]);
    const [sx, sy] = shake(t, T.hits[3], 0.07, 0.45);
    const [bx, by] = shake(t, T.split, 0.04, 0.6);
    camera.position.set(p[0] + sx + bx, p[1] + sy + by, p[2]);
    camera.lookAt(tg[0], tg[1], tg[2]);
    camera.fov = key(t, [[0, 50], [4.3, 46], [5.25, 34, E.in]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.42 };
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
      const bw = 60 + r() * 90, bh = 180 + r() * 380;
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
export function logo3d(logoTex, w = 2.2) {
  const g = new THREE.Group();
  const h = w * (1233 / 1400);
  const geo = new THREE.PlaneGeometry(w, h);
  const layers = 10;
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    const c = new THREE.Color().lerpColors(new THREE.Color(1.25, 1.2, 1.45), new THREE.Color(0.45, 0.14, 1.0), Math.pow(k, 0.6));
    const m = new THREE.MeshBasicMaterial({ map: logoTex, color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 1 - k * 0.35 });
    const p = new THREE.Mesh(geo, m); p.position.z = -k * 0.14; p.renderOrder = 10 + (layers - i);
    g.add(p);
  }
  return g;
}

// Teclado de verdad: filas con teclas de distinto ancho (Tab, Caps, Shift,
// Enter, barra espaciadora), letras en cada tecla, caja inclinada y luz morada
// por debajo. u = ancho de una tecla normal. El Enter es dorado.
function teclado(u = 0.03) {
  const L = (s) => s.split("").map((c) => [c, 1]);
  const filas = [
    [["Esc", 1, "acento"], [null, 0.25], ...["F1", "F2", "F3", "F4"].map((f) => [f, 1, "fn"]), [null, 0.25], ...["F5", "F6", "F7", "F8"].map((f) => [f, 1, "fn"]), [null, 0.25], ...["F9", "F10", "F11", "F12"].map((f) => [f, 1, "fn"]), [null, 0.25], ["Del", 1, "mod"]],
    [["`", 1], ...L("1234567890"), ["-", 1], ["=", 1], ["⌫", 2, "mod"]],
    [["Tab", 1.5, "mod"], ...L("QWERTYUIOP"), ["[", 1], ["]", 1], ["\\", 1.5, "mod"]],
    [["Caps", 1.75, "mod"], ...L("ASDFGHJKL"), [";", 1], ["'", 1], ["Enter", 2.25, "acento"]],
    [["Shift", 2.25, "mod"], ...L("ZXCVBNM"), [",", 1], [".", 1], ["/", 1], ["Shift", 2.75, "mod"]],
    [["Ctrl", 1.25, "mod"], ["Win", 1.25, "mod"], ["Alt", 1.25, "mod"], ["", 6.25, "mod"], ["Alt", 1.25, "mod"], ["Fn", 1.25, "mod"], ["Menu", 1.25, "mod"], ["Ctrl", 1.25, "mod"]],
  ];
  const ANCHO = 15, ALTO = 6;
  const g = new THREE.Group();
  // Leyendas: un solo dibujo con todas las letras, en el lugar de cada tecla.
  const S = 72;
  const legend = canvasTex(ANCHO * S, ALTO * S, (c) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    filas.forEach((fila, ri) => {
      let x = 0;
      for (const [txt, w, tipo] of fila) {
        if (txt) {
          const cx = (x + w / 2) * S, cy = (ri + 0.5) * S;
          c.fillStyle = txt === "Enter" ? "#5a3a00" : tipo === "acento" ? "#ffffff" : tipo === "fn" ? "#b9b2d6" : "#ece9f6";
          c.font = `600 ${txt.length > 1 ? 0.26 * S : 0.42 * S}px Poppins`;
          c.fillText(txt, cx, cy - 0.04 * S);
        }
        x += w;
      }
    });
  });
  legend.anisotropy = 8;
  const caseM = mat("#1c1a26", { r: 0.5 });
  const plateM = new THREE.MeshStandardMaterial({ color: "#2a1d4d", emissive: "#8f4dff", emissiveIntensity: 0.55, roughness: 0.6 });
  const keyMs = {
    normal: mat("#2c2a38", { r: 0.62 }), mod: mat("#3d3a50", { r: 0.62 }), fn: mat("#35324a", { r: 0.62 }),
    acento: mat(C.purple, { r: 0.5 }), oro: new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.75, roughness: 0.32, emissive: "#ff9a1a", emissiveIntensity: 0.2 }),
  };
  const ancho = ANCHO * u, fondo = ALTO * u;
  g.add(at(mesh(G.box(ancho + 0.7 * u, 0.6 * u, fondo + 0.7 * u, 0.25 * u), caseM), 0, 0.3 * u, 0));
  g.add(at(mesh(new THREE.PlaneGeometry(ancho + 0.1 * u, fondo + 0.1 * u).rotateX(-Math.PI / 2), plateM, false), 0, 0.61 * u, 0));
  const h = 0.42 * u;
  const capGeo = new THREE.CylinderGeometry((0.74 * u) / Math.SQRT2, (0.92 * u) / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0);
  const teclas = [];
  filas.forEach((fila, ri) => {
    let x = 0;
    for (const [txt, w, tipo] of fila) {
      if (txt !== null) {
        const k = new THREE.Group();
        const cx = (x + w / 2) * u - ancho / 2, cz = (ri + 0.5) * u - fondo / 2;
        k.position.set(cx, 0.6 * u, cz);
        const m = txt === "Enter" ? keyMs.oro : keyMs[tipo ?? "normal"];
        const cap = mesh(capGeo, m);
        cap.scale.x = (w - 0.08) / 0.92;
        k.add(cap);
        // Cara de arriba con su letra (mismo lugar en el dibujo de leyendas).
        const tw = (w - 0.08) * 0.8 * u, td = 0.74 * u;
        const pg = new THREE.PlaneGeometry(tw, td).rotateX(-Math.PI / 2);
        const uv = pg.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const ux = (cx + ancho / 2 + (uv.getX(i) - 0.5) * tw) / ancho;
          const vy = 1 - (cz + fondo / 2 - (uv.getY(i) - 0.5) * td) / fondo;
          uv.setXY(i, ux, vy);
        }
        const top = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: legend, transparent: true, depthWrite: false, color: new THREE.Color(0.85, 0.85, 0.9) }));
        top.position.y = h + 0.0006;
        k.add(top);
        k.userData = { txt, x: cx, z: cz, fila: ri };
        g.add(k);
        teclas.push(k);
      }
      x += w;
    }
  });
  g.userData = { teclas, u, ancho, fondo, por: (c) => teclas.find((k) => k.userData.txt === c) };
  return g;
}

export async function cuarto(ctx) {
  const { scene, camera, key: sol } = stage({ top: "#120e2a", bottom: "#2a1850", keyColor: "#ffd6a8", key: 1.5, keyPos: [2.6, 5.5, 4.2], rimColor: "#8a5cff", rim: 2.0, rimPos: [-4, 4, -3], hemiTop: "#6a5aff", hemiBottom: "#1a1020", hemi: 0.5, shadowSize: 3.2 });
  sol.shadow.camera.near = 2; sol.shadow.camera.far = 14; sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.radius = 4;
  const wood = mat("#6b4428", { r: 0.65 }), wood2 = mat("#8a5a36", { r: 0.62 }), wall = mat("#2a2346", { r: 0.9 }), dark = mat("#17151f", { r: 0.55 });
  scene.add(at(mesh(G.box(14, 0.2, 14, 0.05), mat("#3b2a22", { r: 0.85 })), 0, -0.1, 0));
  scene.add(at(mesh(G.box(14, 8, 0.3, 0.05), wall), 0, 4, -3.2));
  scene.add(at(mesh(G.box(0.3, 8, 10, 0.05), mat("#231d3c", { r: 0.9 })), -4.2, 4, 1));
  // Ventana con la ciudad
  const win = at(new THREE.Group(), 1.2, 3.05, -3.02); scene.add(win);
  win.add(mesh(new THREE.PlaneGeometry(3.6, 2.7), new THREE.MeshBasicMaterial({ map: cityTex(), color: new THREE.Color(1.05, 1.05, 1.05) }), false));
  const frameM = mat("#1a1530", { r: 0.5 });
  for (const [x, y, w, h] of [[0, 1.4, 3.8, 0.12], [0, -1.4, 3.8, 0.12], [-1.85, 0, 0.12, 2.9], [1.85, 0, 0.12, 2.9], [0, 0, 0.08, 2.8], [0, 0, 3.7, 0.08]]) win.add(at(mesh(G.box(w, h, 0.12, 0.03), frameM), x, y, 0.05));
  const moon = new THREE.DirectionalLight("#9f8cff", 0.7); moon.position.set(2, 4, -6); scene.add(moon);

  // Escritorio a la medida de Junior sentado (tabla a 0.94, como uno real).
  const TOPE = 0.94;
  const desk = at(new THREE.Group(), 0, 0, -0.98); scene.add(desk);
  desk.add(at(mesh(G.box(2.5, 0.06, 1.2, 0.025), wood2), 0, TOPE - 0.03, 0));
  for (const [x, z] of [[-1.17, -0.52], [1.17, -0.52], [-1.17, 0.52], [1.17, 0.52]]) desk.add(at(mesh(G.box(0.07, TOPE - 0.06, 0.07, 0.02), wood), x, (TOPE - 0.06) / 2, z));
  desk.add(at(mesh(G.box(2.3, 0.4, 0.04, 0.01), wood), 0, TOPE - 0.28, -0.55));
  // Cajonera a la derecha, lejos de las rodillas.
  const caj = at(new THREE.Group(), 0.86, 0, 0.05); desk.add(caj);
  caj.add(at(mesh(G.box(0.5, TOPE - 0.1, 1.0, 0.02), wood), 0, (TOPE - 0.1) / 2, 0));
  for (let i = 0; i < 3; i++) { caj.add(at(mesh(G.box(0.46, 0.22, 0.02, 0.01), wood2), 0, 0.16 + i * 0.27, 0.51)); caj.add(at(mesh(G.box(0.14, 0.025, 0.03, 0.01), mat("#d9d4e8", { r: 0.3, m: 0.6 })), 0, 0.2 + i * 0.27, 0.53)); }
  // Monitor
  const mon = at(new THREE.Group(), 0, TOPE, -0.32); desk.add(mon);
  mon.add(at(mesh(G.box(0.42, 0.03, 0.26, 0.012), dark), 0, 0.015, 0));
  mon.add(at(mesh(G.box(0.07, 0.34, 0.05, 0.02), dark), 0, 0.19, -0.05));
  mon.add(at(mesh(G.box(1.22, 0.72, 0.05, 0.025), dark), 0, 0.6, 0));
  const code = codeTex();
  code.wrapT = THREE.RepeatWrapping; code.repeat.set(1, 0.55);
  const screenM = new THREE.MeshBasicMaterial({ map: code, color: new THREE.Color(0.85, 0.85, 0.95) });
  mon.add(at(mesh(new THREE.PlaneGeometry(1.16, 0.66), screenM, false), 0, 0.6, 0.027));
  const screenLight = new THREE.PointLight("#9b6bff", 1.8, 3, 1.6); screenLight.position.set(0, TOPE + 0.6, -0.1); desk.add(screenLight);
  // Teclado y mouse
  const kb = teclado(0.03); kb.rotation.x = 0.06; at(kb, 0, TOPE, 0.42); desk.add(kb);
  const KB = kb.userData;
  const mouse = at(new THREE.Group(), 0.42, TOPE, 0.45); desk.add(mouse);
  mouse.add(at(mesh(G.box(0.36, 0.006, 0.28, 0.003), mat("#241f38", { r: 0.9 })), 0, 0.003, 0));
  const mb = at(mesh(G.sph(0.045, 16), mat("#2c2a38", { r: 0.5 })), 0, 0.02, 0); mb.scale.set(0.75, 0.45, 1.1); mouse.add(mb);
  // Taza, lámpara
  const mug = at(new THREE.Group(), 0.78, TOPE, 0.22); desk.add(mug);
  mug.add(at(mesh(G.cyl(0.06, 0.055, 0.13, 24), mat(C.purple, { r: 0.55 })), 0, 0.065, 0));
  mug.add(at(mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16), mat(C.purple, { r: 0.55 })), 0.065, 0.07, 0));
  const lamp = at(new THREE.Group(), 1.0, TOPE, -0.35); desk.add(lamp);
  lamp.add(at(mesh(G.cyl(0.12, 0.13, 0.035, 24), dark), 0, 0.02, 0));
  const arm = at(mesh(G.cyl(0.018, 0.018, 0.55, 8), dark), -0.07, 0.29, 0); arm.rotation.z = 0.3; lamp.add(arm);
  const shade = at(mesh(new THREE.ConeGeometry(0.13, 0.17, 24, 1, true), mat("#ff5a1f", { r: 0.5, side: THREE.DoubleSide })), -0.19, 0.56, 0.05); shade.rotation.z = -0.9; lamp.add(shade);
  const bulb = at(mesh(G.sph(0.04, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.4) })), -0.22, 0.52, 0.05); lamp.add(bulb);
  const lampLight = new THREE.PointLight("#ffc27a", 3.2, 4, 1.6); lampLight.position.set(-0.28, 0.45, 0.1); lamp.add(lampLight);
  // Bandera de Venezuela: sale en la esquina izquierda del escritorio, lejos de todo.
  const flag = at(new THREE.Group(), -0.95, TOPE, 0.25); desk.add(flag);
  flag.add(at(mesh(G.cyl(0.07, 0.08, 0.04, 20), dark), 0, 0.02, 0));
  flag.add(at(mesh(G.cyl(0.008, 0.008, 0.78, 8), mat("#d8d8e0", { r: 0.35, m: 0.7 })), 0, 0.39, 0));
  flag.add(at(mesh(G.sph(0.018, 10), mat(C.gold, { r: 0.35, m: 0.7 })), 0, 0.79, 0));
  const flagGeo = new THREE.PlaneGeometry(0.48, 0.32, 16, 6);
  flagGeo.translate(0.24, 0, 0);
  const flagBase = flagGeo.attributes.position.array.slice();
  const fl = at(mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.75 })), 0.008, 0.6, 0); flag.add(fl);
  fl.material.map.colorSpace = THREE.SRGBColorSpace;
  fl.rotation.y = 0.5;

  // Silla con rueditas: el asiento queda a 0.6, como Junior sentado.
  const chair = new THREE.Group(); scene.add(chair);
  const chairM = mat(C.purple, { r: 0.7 });
  chair.add(at(mesh(G.cyl(0.035, 0.035, 0.42, 12), mat("#8f8aa3", { r: 0.3, m: 0.7 })), 0, 0.3, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const l = at(mesh(G.box(0.05, 0.04, 0.32, 0.015), dark), Math.sin(a) * 0.16, 0.07, Math.cos(a) * 0.16); l.rotation.y = a; chair.add(l);
    chair.add(at(mesh(G.sph(0.035, 10), dark), Math.sin(a) * 0.31, 0.035, Math.cos(a) * 0.31));
  }
  const seatG = new THREE.Group(); chair.add(seatG);
  seatG.add(at(mesh(G.box(0.62, 0.12, 0.7, 0.05), chairM), 0, 0.54, -0.03));
  const resp = at(mesh(G.box(0.6, 0.78, 0.12, 0.05), chairM), 0, 1.06, 0.33); resp.rotation.x = -0.1; seatG.add(resp);
  seatG.add(at(mesh(G.box(0.06, 0.4, 0.05, 0.02), dark), 0, 0.68, 0.33));
  // Junior (personaje con esqueleto), sentado mirando la pantalla.
  const jr = (await juniorP()).montar(scene);
  seatG.add(jr.root);
  jr.root.position.set(0, 0, -0.34); jr.root.rotation.y = Math.PI;
  // Lentes en su sitio: a la altura de los ojos, pegados a la cara y de montura fina
  // (valores absolutos: si elenco.js trae los mismos, no se suman).
  // Lentes en su sitio y de montura fina (valores absolutos: si elenco.js trae
  // los mismos, no se suman). Se ponen una vez en la pose de partida y después
  // siguen el giro completo de la cabeza (también al mirar hacia abajo).
  for (const a of jr.accesorios) {
    Object.assign(a.ajuste, { alto: 0.01, frente: 0.01, escala: 0.9 });
    a.obj.traverse((m) => { if (m.isMesh && m.geometry.type === "TorusGeometry") { m.geometry.dispose(); m.geometry = new THREE.TorusGeometry(0.026, 0.0028, 8, 28); } });
  }
  const HJ = jr.hueso("Head");
  jr.seguir();
  const qh0i = HJ.getWorldQuaternion(new THREE.Quaternion()).invert();
  const hp0 = HJ.getWorldPosition(V3());
  const bind = jr.accesorios.map((a) => ({ off: a.obj.position.clone().sub(hp0), q: a.obj.quaternion.clone() }));
  function lentesEnCara() {
    const R = HJ.getWorldQuaternion(new THREE.Quaternion()).multiply(qh0i);
    const hp = HJ.getWorldPosition(V3());
    jr.accesorios.forEach((a, i) => {
      a.obj.position.copy(hp).add(bind[i].off.clone().applyQuaternion(R));
      a.obj.quaternion.copy(R).multiply(bind[i].q);
    });
  }
  const tag = etiqueta("ME"); tag.scale.set(0.4, 0.163, 1); scene.add(tag);

  const logo = logo3d(ctx.logo, 0.85); logo.visible = false; scene.add(logo);
  decoCuarto(scene);
  const logoSpark = sparkles(30, "#c9a5ff", 0.1, 12); scene.add(logoSpark);
  const keyGlint = sparkles(1, "#fff2c0", 0.1, 3); KB.por("Enter").add(keyGlint);

  // Tiempos de la voz (clip 3 a los 9.55 s): «Junior» 10.44, «Venezuela» 11.82,
  // «director» 13.10, «Judo Marketing» 13.82.
  const T = { suelta: 9.15, gira: 9.45, saluda: 10.3, bandera: 11.72, señala: 11.85, logo: 13.45, presenta: 13.55, rush: 14.35 };
  // Tecleo: cada 1/9 s una tecla, alternando manos (sembrado, sin azar).
  const IZQ = "QWERTASDFGZXCVB12345".split(""), DER = "YUIOPHJKLNM,.67890".split("");
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const kbW = (k) => k.getWorldPosition(V3());
  const tmpV = V3();

  function update(t) {
    // ---- teclado: qué tecla baja en este cuadro ----
    const tecleando = t < T.suelta ? 1 : 0;
    const n = Math.floor(t * 9), fase = t * 9 - n;
    const pulsada = new Map();
    for (const m of [n - 1, n]) {
      const lado = m % 2 === 0 ? IZQ : DER;
      const tx = lado[Math.floor(hash(m) * lado.length)];
      const amt = m === n ? Math.sin(clamp(fase / 0.55) * Math.PI) : 0;
      if (tecleando && amt > 0) pulsada.set(tx, amt);
    }
    if (t > 5.5 && t < 5.75) pulsada.set("Enter", Math.sin(((t - 5.5) / 0.25) * Math.PI));
    for (const k of KB.teclas) k.position.y = 0.6 * KB.u - (pulsada.get(k.userData.txt) ?? 0) * 0.008;
    code.offset.y = -(t - 5.2) * 0.06;
    screenM.color.setScalar(0.85 + (t > 8.1 && t < 8.7 ? Math.sin(((t - 8.1) / 0.6) * Math.PI) * 0.5 : 0));
    // ---- silla: se echa para atrás y gira hacia la cámara ----
    const atras = seg(t, T.suelta, T.gira + 0.45, E.inOut);
    chair.position.set(lerp(0, 0.12, atras), 0, lerp(-0.1, 0.32, atras));
    const sw = seg(t, T.gira, T.gira + 0.85, E.outBack);
    seatG.rotation.y = lerp(0, Math.PI * 0.88, sw) + Math.sin(t * 1.1) * 0.03 * sw;
    // ---- logo: sale del monitor y queda arriba a la derecha ----
    const monW = mon.getWorldPosition(V3()).add(V3(0, 0.6, 0));
    const lk = seg(t, T.logo, T.logo + 0.7, E.outBack);
    logo.visible = t > T.logo;
    const rush = seg(t, T.rush, 14.95, E.in);
    logo.position.set(lerp(monW.x, 0.58, lk) - rush * 0.3, lerp(monW.y, 2.25, lk) + Math.sin(lk * Math.PI) * 0.3 + Math.sin(t * 2.2) * 0.03 * lk - rush * 0.2, lerp(monW.z, 0.45, lk) + rush * 2.2);
    logo.scale.setScalar(Math.max(0.001, lerp(0.15, 1, lk) * (1 + rush * 0.5)));
    logo.rotation.y = lerp(-0.6, -0.25, lk) + Math.sin(t * 1.6) * 0.12 * lk;
    logo.rotation.x = Math.sin(t * 1.3) * 0.05;
    const ls = logoSpark.geometry.attributes.position;
    logoSpark.userData.seeds.forEach((s, i) => {
      const life = clamp((t - T.logo - s[3] * 0.3) / 1.2);
      const a = s[0] * Math.PI * 2;
      ls.setXYZ(i, logo.position.x + Math.cos(a) * (0.25 + life * 1.0), logo.position.y + Math.sin(a) * (0.25 + life * 0.8) + (s[1] - 0.5) * 0.25, logo.position.z + (s[2] - 0.5) * 0.3);
    });
    ls.needsUpdate = true;
    logoSpark.material.opacity = t > T.logo ? 0.9 * (1 - clamp((t - T.logo - 0.6) / 1.4)) : 0;
    keyGlint.material.opacity = 1 - seg(t, 5.2, 5.9);
    keyGlint.geometry.attributes.position.setXYZ(0, 0, 0.025, 0); keyGlint.geometry.attributes.position.needsUpdate = true;
    // ---- cámara: del Enter dorado hacia atrás, de costado, y de frente ----
    const jW = kb.getWorldPosition(V3());
    const p = key(t, [
      [5.2, [jW.x + 0.95, jW.y + 0.5, jW.z - 0.22]],
      [5.9, [jW.x + 0.88, jW.y + 0.48, jW.z - 0.2], E.inOutSine],
      [6.6, [0.55, 1.45, 0.2], E.inOut],
      [7.7, [1.15, 1.55, 0.05], E.inOut],
      [9.2, [1.25, 1.8, 1.4], E.inOut],
      [10.4, [0.85, 1.75, 2.55], E.inOutSine],
      [12.2, [0.55, 1.75, 2.45], E.inOutSine],
      [13.4, [0.8, 1.85, 2.8], E.inOutSine],
      [14.8, [0.75, 1.95, 2.7], E.inOut],
    ]);
    const tg = key(t, [
      [5.2, [jW.x + 0.06, jW.y + 0.04, jW.z + 0.02]],
      [5.9, [jW.x + 0.04, jW.y + 0.04, jW.z + 0.02], E.inOutSine],
      [6.6, [0, 1.25, -1.1], E.inOut],
      [7.7, [-0.05, 1.15, -0.5], E.inOut],
      [9.2, [0, 1.15, -0.3], E.inOut],
      [10.4, [0.05, 1.2, 0.15], E.inOutSine],
      [12.2, [-0.25, 1.2, 0.1], E.inOutSine],
      [13.4, [0.3, 1.45, 0.2], E.inOutSine],
      [14.8, [0.42, 1.62, 0.3], E.inOut],
    ]);
    camera.position.set(...p);
    camera.lookAt(...tg);
    camera.fov = key(t, [[5.2, 24], [5.9, 26], [6.6, 38], [7.7, 44], [9.3, 48], [12.2, 48], [13.4, 50], [14.8, 50]]);
    camera.updateProjectionMatrix();
    // ---- cuerpo ----
    const hablar = seg(t, T.gira, T.gira + 0.6);
    jr.anima([["Sitting_Idle_Loop", t, 1 - hablar * 0.7], ["Sitting_Talking_Loop", t * 0.9, hablar * 0.7]]);
    jr.root.updateMatrixWorld(true);
    const shL = jr.hueso("upperarm_l").getWorldPosition(V3()), shR = jr.hueso("upperarm_r").getWorldPosition(V3());
    const jrM = jr.root.matrixWorld;
    const loc = (x, y, z) => V3(x, y, z).applyMatrix4(jrM);
    // Manos en el teclado (índices en F y J), con un toque en cada tecla.
    const wTec = 1 - seg(t, T.suelta - 0.05, T.suelta + 0.3);
    if (wTec > 0) {
      for (const [lado, base, tecs] of [["l", "F", IZQ], ["r", "J", DER]]) {
        const kp = kbW(KB.por(base));
        // La tecla de este momento en esta mano
        let dx = 0, dz = 0, dip = 0;
        for (const [tx, amt] of pulsada) if (tecs.includes(tx)) { const kw = kbW(KB.por(tx)); dx = (kw.x - kp.x) * 0.5; dz = (kw.z - kp.z) * 0.5; dip = amt; }
        const meta = V3(kp.x + (lado === "l" ? -0.035 : 0.035) + dx, kp.y + 0.06 - dip * 0.018, kp.z + 0.11 + dz);
        // La mano derecha va al Enter dorado y lo aprieta (5.5 s).
        const wEnt = lado === "r" ? seg(t, 5.25, 5.48) * (1 - seg(t, 5.8, 6.05)) : 0;
        if (wEnt > 0) {
          const ew = kbW(KB.por("Enter")), dipE = pulsada.get("Enter") ?? 0;
          meta.lerp(V3(ew.x - 0.02, ew.y + 0.055 - dipE * 0.02, ew.z + 0.1), wEnt);
        }
        const polo = (lado === "l" ? shL : shR).clone().add(V3(lado === "l" ? -0.5 : 0.5, -0.55, 0.45));
        ikBrazo(jr, lado, meta, polo, wTec);
        curlar(jr, lado, wTec);
      }
    }
    // Saluda con la mano derecha al decir su nombre.
    const wSal = seg(t, T.saluda, T.saluda + 0.3) * (1 - seg(t, T.bandera - 0.25, T.bandera + 0.1));
    if (wSal > 0) {
      const ola = Math.sin((t - T.saluda) * 11) * 0.1;
      const meta = jr.root.worldToLocal(shR.clone());
      ikBrazo(jr, "r", loc(meta.x - 0.36 + ola, meta.y + 0.4, meta.z + 0.14), loc(meta.x - 0.8, meta.y - 0.3, meta.z - 0.05), wSal);
    }
    // Muestra la bandera con la mano derecha abierta.
    const flagW = flag.getWorldPosition(V3()).add(V3(0.1, 0.62, 0));
    const wBan = seg(t, T.señala, T.señala + 0.35, E.out) * (1 - seg(t, 12.85, 13.2));
    if (wBan > 0) {
      // Mano abierta hacia su derecha (donde está la bandera), lejos de la cara.
      const m = jr.root.worldToLocal(shR.clone());
      ikBrazo(jr, "r", loc(m.x - 0.47, m.y - 0.14, m.z + 0.12), loc(m.x - 0.3, m.y - 0.7, m.z + 0.4), wBan);
    }
    // Presenta el logo con la mano izquierda.
    const wLogo = seg(t, T.presenta, T.presenta + 0.35, E.out) * (1 - seg(t, 14.45, 14.8));
    if (wLogo > 0) {
      const d = logo.position.clone().sub(shL).normalize();
      ikBrazo(jr, "l", shL.clone().add(d.multiplyScalar(0.4)), shL.clone().add(V3(0.25, -0.6, 0.25)), wLogo);
    }
    // Cabeza: pantalla, cámara, bandera, logo.
    const wBanMira = seg(t, T.bandera, T.bandera + 0.25) * (1 - seg(t, 12.55, 12.85));
    const wLogoMira = seg(t, T.logo + 0.1, T.logo + 0.35) * (1 - seg(t, 14.0, 14.3));
    mirar(jr, monW, 0.5 * (1 - sw));
    mirar(jr, V3(...p), 0.55 * sw * (1 - wBanMira) * (1 - wLogoMira));
    mirar(jr, flagW, 0.75 * wBanMira);
    mirar(jr, logo.position, 0.7 * wLogoMira);
    jr.seguir();
    lentesEnCara();
    const head = jr.hueso("Head").getWorldPosition(V3());
    tag.position.copy(head).add(V3(0, 0.46, 0));
    tag.material.opacity = seg(t, 9.0, 9.4) * (1 - seg(t, 13.3, 13.55));
    // ---- bandera: aparece en «Venezuela» y ondea ----
    const fk = seg(t, T.bandera, T.bandera + 0.45, E.outBack);
    flag.visible = t > T.bandera;
    flag.scale.setScalar(Math.max(0.001, fk));
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = flagBase[i * 3], y = flagBase[i * 3 + 1];
      const amp = x * 0.16;
      fp.setXYZ(i, x * (0.75 + 0.25 * fk), y + Math.sin(t * 5 + x * 9) * amp * 0.2, Math.sin(t * 6 - x * 11) * amp);
    }
    fp.needsUpdate = true;
    fl.geometry.computeVertexNormals();
    void tmpV;
  }
  return { scene, camera, update, bloom: 0.6, envI: 0.35 };
}
