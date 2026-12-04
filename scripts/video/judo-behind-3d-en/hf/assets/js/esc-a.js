// Escenas 1 a 3: la cantera (0 a 5.2 s) y el cuarto de noche (5.2 a 14.8 s).
import * as THREE from "three";
import { decoCantera, decoCuarto } from "./ambientes.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, camoTex, stage, toy, sparkles, dustPuff, shake, blinkAt, roundRect } from "./kit.js";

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

export async function cantera(ctx) {
  const T = { hits: [0.95, 1.95, 2.85, 3.72], split: 4.12 };
  const { scene, camera, key: sun } = stage({ top: "#5b7fe0", bottom: "#ffc58a", fog: "#f3b98a", fogNear: 14, fogFar: 42, keyColor: "#ffd9a8", key: 3.0, keyPos: [6, 8, 5], rimColor: "#9fb4ff", rim: 1.2, hemiTop: "#bcd0ff", hemiBottom: "#8a5a32", hemi: 0.7 });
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
  // Piedritas
  for (let i = 0; i < 40; i++) {
    const s = 0.06 + r() * 0.16;
    const p = at(mesh(new THREE.DodecahedronGeometry(s, 0), r() > 0.5 ? sand2 : mat("#a8774e", { r: 0.9 })), (r() - 0.5) * 12, s * 0.5, (r() - 0.5) * 10);
    p.rotation.set(r() * 3, r() * 3, r() * 3); scene.add(p);
  }
  // Roca
  const rockM = new THREE.MeshStandardMaterial({ color: "#8d7a6a", roughness: 0.85, flatShading: true });
  const capM = new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.6, emissive: "#ffb43a", emissiveMap: veinTex(), emissiveIntensity: 0 });
  const rock = at(new THREE.Group(), 0.3, 0.42, 0.55); rock.rotation.y = 1.39; rock.scale.setScalar(0.66); scene.add(rock);
  const hA = rockHalf(true, rockM, capM), hB = rockHalf(false, rockM, capM);
  rock.add(hA, hB);
  const goldLight = new THREE.PointLight("#ffb63a", 0, 6, 1.6); rock.add(goldLight);
  const gold = new THREE.Group(); rock.add(gold);
  const goldM = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.95, roughness: 0.22, emissive: "#ff9a1a", emissiveIntensity: 0.15, flatShading: true });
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

  // Obrero de juguete
  const worker = toy({ hardhat: "#ffc61a", vest: C.orange, shirt: "#f1f1f1", pants: "#2f4f86", mustache: true, hair: "short", skin: "#d39a6a", skin2: "#c0855a", belt: "#4a3420" });
  at(worker, -0.95, 0, -0.35); worker.rotation.y = 0.95; scene.add(worker);
  const pick = pickaxe(); worker.userData.arms[1].hand.add(pick);
  pick.position.set(-0.08, -0.04, 0.02);

  const exc = excavator(); at(exc, -5.2, 0, -4.2); exc.rotation.y = 0.55; exc.scale.setScalar(1.05); scene.add(exc);
  decoCantera(scene);

  const tmp = new THREE.Vector3();
  function swing(t) {
    // Fase entre el golpe anterior y el siguiente.
    const hs = T.hits;
    let i = hs.findIndex((h) => t < h + 0.12);
    if (i < 0) i = hs.length;
    const prev = i === 0 ? -0.55 : hs[i - 1], next = i < hs.length ? hs[i] : prev + 1.2;
    const up = next - 0.24;
    let k;
    if (t < prev + 0.12) k = 0; else if (t < up) k = E.inOutSine(clamp((t - prev - 0.12) / (up - prev - 0.12))); else k = 1 - E.in(clamp((t - up) / 0.24));
    if (i >= hs.length) k = E.outBack(clamp((t - prev - 0.1) / 0.45)) * 1.08;
    return k; // 0 = golpeando abajo, 1 = arriba
  }

  function update(t) {
    const k = swing(t);
    const big = t > T.hits[2] + 0.12 && t < T.hits[3] + 0.12 ? 1.18 : 1;
    worker.pose({
      shLx: lerp(-0.55, -2.75 * big, k), shRx: lerp(-0.6, -2.8 * big, k), shLz: lerp(0.35, 0.1, k), shRz: lerp(-0.25, 0.0, k),
      elL: lerp(-0.25, -0.5, k), elR: lerp(-0.2, -0.45, k),
      bend: lerp(0.38, -0.22, k), nod: lerp(0.18, -0.12, k), y: lerp(-0.08, 0.02, k), hipL: lerp(-0.35, -0.1, k), hipR: lerp(0.25, 0.1, k), knL: lerp(0.5, 0.15, k), knR: lerp(0.2, 0.05, k),
      blink: blinkAt(t, 2), smile: 1, brow: t > T.split ? 0.03 : 0,
    });
    // En lo alto el mango apunta hacia arriba y atrás: la cabeza del pico pasa por encima de la cara.
    pick.rotation.x = lerp(1.25, -0.15, Math.pow(k, 0.7));
    // Excavadora
    const ex = exc.userData;
    ex.turret.rotation.y = Math.sin(t * 0.9) * 0.25;
    ex.boom.rotation.x = -0.35 + Math.sin(t * 1.3) * 0.18;
    ex.stick.rotation.x = 0.9 + Math.sin(t * 1.3 + 0.8) * 0.25;
    ex.bucket.rotation.x = 0.6 + Math.sin(t * 1.3 + 1.6) * 0.4;
    // Grietas que se abren con cada golpe
    const hitsDone = T.hits.filter((h) => t >= h).length;
    let gap = [0, 0.008, 0.018, 0.035, 0.06][hitsDone];
    const sp = seg(t, T.split, T.split + 0.75, E.outBack);
    gap += sp * 0.75;
    hA.position.z = gap; hB.position.z = -gap;
    hA.rotation.x = sp * 0.35; hB.rotation.x = -sp * 0.3; hA.position.y = -sp * 0.12; hB.position.y = -sp * 0.12;
    const glow = [0, 0.5, 0.9, 1.5, 2.4][hitsDone] * (1 + Math.sin(t * 30) * 0.08);
    capM.emissiveIntensity = glow + sp * 1.2;
    goldLight.intensity = glow * 0.8 + sp * 2.2;
    gold.scale.setScalar(Math.max(0.001, E.outBack(clamp((t - T.split - 0.08) / 0.6)) * 1.05));
    gold.rotation.y = t * 0.6;
    // Chispas, polvo, pedacitos
    T.hits.forEach((h, i) => dusts[i].update(clamp((t - h) / 0.9), 0.9 + i * 0.15));
    T.hits.forEach((h, i) => dusts[i].position.set(0.05, 0.2, 0.35));
    bigDust.position.set(0.3, 0.25, 0.55); bigDust.update(clamp((t - T.split) / 1.2), 2.2);
    const ps = sparks.geometry.attributes.position;
    sparks.userData.seeds.forEach((s, i) => {
      const h = T.hits[i % 4], dt = t - h - s[3] * 0.05;
      const on = dt > 0 && dt < 0.5;
      ps.setXYZ(i, on ? 0.0 + (s[0] - 0.5) * 3 * dt : 0, on ? 0.75 + (2.5 * s[1] + 0.5) * dt - 4.9 * dt * dt : -9, on ? 0.3 + (s[2] - 0.3) * 2.5 * dt : 0);
    });
    ps.needsUpdate = true;
    sparks.material.opacity = 1;
    chips.forEach((c, i) => {
      const h = i < 6 ? T.hits[i % 3] : T.split; const dt = t - h;
      const [vx, vy, vz, rr] = c.userData.v;
      if (dt < 0 || dt > 1.4) { c.visible = false; return; }
      c.visible = true;
      const yy = 0.55 + vy * dt - 4.9 * dt * dt;
      c.position.set(0.2 + vx * dt * 0.6, Math.max(0.05, yy), 0.5 + vz * dt * 0.6);
      c.rotation.set(rr + dt * 8, rr * 2 + dt * 6, 0);
    });
    const gp = glint.geometry.attributes.position;
    glint.userData.seeds.forEach((s, i) => {
      const life = (t * 0.9 + s[3]) % 1;
      const on = t > T.split + 0.2;
      gp.setXYZ(i, (s[0] - 0.5) * 1.1, -0.2 + s[1] * 0.8 + life * 0.5, (s[2] - 0.5) * 0.5);
      void on;
    });
    gp.needsUpdate = true;
    glint.material.opacity = clamp((t - T.split - 0.2) / 0.4) * 0.95;
    // Cámara: entra en movimiento, tiembla en el golpe grande y se mete en el oro.
    const p = key(t, [[0, [-1.6, 2.4, 6.3]], [3.6, [-1.0, 1.95, 4.7], E.inOutSine], [4.35, [-0.55, 1.5, 3.3], E.inOut], [5.25, [0.1, 0.72, 1.7], E.in]]);
    const tg = key(t, [[0, [-0.35, 1.0, -0.05]], [3.6, [-0.2, 0.9, 0.15]], [4.35, [0.15, 0.6, 0.45]], [5.25, [0.3, 0.45, 0.55], E.in]]);
    const [sx, sy] = shake(t, T.hits[3], 0.09, 0.45);
    const [bx, by] = shake(t, T.split, 0.05, 0.6);
    camera.position.set(p[0] + sx + bx, p[1] + sy + by, p[2]);
    camera.lookAt(tg[0], tg[1], tg[2]);
    camera.fov = key(t, [[0, 50], [4.3, 46], [5.25, 34, E.in]]);
    camera.updateProjectionMatrix();
    void tmp; void sun;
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

export async function cuarto(ctx) {
  const { scene, camera } = stage({ top: "#120e2a", bottom: "#2a1850", keyColor: "#ffd6a8", key: 1.4, keyPos: [3, 6, 4], rimColor: "#8a5cff", rim: 2.2, rimPos: [-4, 4, -3], hemiTop: "#6a5aff", hemiBottom: "#1a1020", hemi: 0.45, shadowSize: 5 });
  const wood = mat("#6b4428", { r: 0.6 }), wood2 = mat("#8a5a36", { r: 0.55 }), wall = mat("#2a2346", { r: 0.9 }), dark = mat("#17151f", { r: 0.5 });
  scene.add(at(mesh(G.box(14, 0.2, 14, 0.05), mat("#3b2a22", { r: 0.8 })), 0, -0.1, 0));
  const back = at(mesh(G.box(14, 8, 0.3, 0.05), wall), 0, 4, -3.2); scene.add(back);
  const side = at(mesh(G.box(0.3, 8, 10, 0.05), mat("#231d3c", { r: 0.9 })), -4.2, 4, 1); scene.add(side);
  // Ventana con la ciudad
  const win = at(new THREE.Group(), 1.4, 3.4, -3.02); scene.add(win);
  win.add(mesh(new THREE.PlaneGeometry(3.6, 2.7), new THREE.MeshBasicMaterial({ map: cityTex(), toneMapped: true, color: new THREE.Color(1.15, 1.15, 1.15) }), false));
  const frameM = mat("#1a1530", { r: 0.5 });
  for (const [x, y, w, h] of [[0, 1.4, 3.8, 0.12], [0, -1.4, 3.8, 0.12], [-1.85, 0, 0.12, 2.9], [1.85, 0, 0.12, 2.9], [0, 0, 0.08, 2.8], [0, 0, 3.7, 0.08]]) win.add(at(mesh(G.box(w, h, 0.12, 0.03), frameM), x, y, 0.05));
  const moon = new THREE.DirectionalLight("#9f8cff", 0.8); moon.position.set(2, 4, -6); scene.add(moon);
  // Escritorio
  const desk = at(new THREE.Group(), 0, 0, -1.2); scene.add(desk);
  desk.add(at(mesh(G.box(3.4, 0.12, 1.5, 0.05), wood2), 0, 1.5, 0));
  for (const [x, z] of [[-1.55, -0.6], [1.55, -0.6], [-1.55, 0.6], [1.55, 0.6]]) desk.add(at(mesh(G.box(0.1, 1.5, 0.1, 0.03), wood), x, 0.75, z));
  // Monitor
  const mon = at(new THREE.Group(), 0, 1.56, -0.35); desk.add(mon);
  mon.add(at(mesh(G.box(0.5, 0.05, 0.3, 0.02), dark), 0, 0.02, 0));
  mon.add(at(mesh(G.box(0.08, 0.5, 0.06, 0.02), dark), 0, 0.27, -0.05));
  mon.add(at(mesh(G.box(1.9, 1.15, 0.08, 0.04), dark), 0, 0.95, 0));
  const code = codeTex();
  code.wrapT = THREE.RepeatWrapping; code.repeat.set(1, 0.55);
  const screenM = new THREE.MeshBasicMaterial({ map: code, color: new THREE.Color(0.95, 0.95, 1.05) });
  const screen = at(mesh(new THREE.PlaneGeometry(1.78, 1.03), screenM, false), 0, 0.95, 0.045); mon.add(screen);
  const screenLight = new THREE.PointLight("#9b6bff", 2.5, 4, 1.5); screenLight.position.set(0, 2.4, 0.2); desk.add(screenLight);
  // Teclado (4 dic, pedido de Junior: «el teclado se ve raro»): distribución
  // real de 5 filas con teclas anchas (Tab, Shift, Enter, espacio), caja con
  // borde, teclas claras sobre una placa oscura y un mouse con su alfombra.
  const kb = at(new THREE.Group(), 0, 1.57, 0.5); kb.rotation.x = 0.06; desk.add(kb);
  const U = 0.088, KW = 15 * U;
  kb.add(at(mesh(G.box(KW + 0.08, 0.05, 5 * U + 0.1, 0.025), mat("#1b1924", { r: 0.5 })), 0, 0, 0));
  kb.add(at(mesh(G.box(KW + 0.02, 0.02, 5 * U + 0.04, 0.008), mat("#0f0e15", { r: 0.7 })), 0, 0.03, 0));
  const keyM = mat("#d9d6e6", { r: 0.5 }), keyM2 = mat("#8f86b8", { r: 0.5 });
  const goldKey = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.6, roughness: 0.35, emissive: "#ff9a1a", emissiveIntensity: 0.25 });
  const FILAS = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  ];
  const keys = [];
  let goldK = null;
  FILAS.forEach((fila, row) => {
    let x = -KW / 2;
    fila.forEach((w, col) => {
      const ancha = w > 1;
      const isGold = row === 2 && col === 7; // la J
      const k = at(mesh(G.box(w * U - 0.012, 0.04, U - 0.012, 0.012, 2), isGold ? goldKey : ancha ? keyM2 : keyM), x + (w * U) / 2, 0.06, -2 * U + row * U);
      k.userData.base = 0.06; keys.push(k); kb.add(k);
      if (isGold) goldK = k;
      x += w * U;
    });
  });
  const pad = at(mesh(G.box(0.5, 0.012, 0.42, 0.01), mat("#2a2350", { r: 0.9 })), 1.0, 1.565, 0.52); desk.add(pad);
  const mouse = at(mesh(G.sph(0.07, 20), mat("#d9d6e6", { r: 0.45 })), 1.0, 1.6, 0.52); mouse.scale.set(0.85, 0.45, 1.25); desk.add(mouse);

  const keyGlint = sparkles(1, "#fff2c0", 0.12, 3); goldK.add(keyGlint);
  // Taza, lámpara, bandera, mouse
  const mug = at(new THREE.Group(), -0.95, 1.56, 0.2); desk.add(mug);
  mug.add(at(mesh(G.cyl(0.11, 0.1, 0.24, 24), mat(C.purple, { r: 0.35 })), 0, 0.12, 0));
  const hnd = at(mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), mat(C.purple, { r: 0.35 })), 0.12, 0.13, 0); mug.add(hnd);
  const lamp = at(new THREE.Group(), -1.3, 1.56, -0.3); desk.add(lamp);
  lamp.add(at(mesh(G.cyl(0.18, 0.2, 0.05, 24), dark), 0, 0.03, 0));
  const arm = at(mesh(G.cyl(0.025, 0.025, 0.8, 8), dark), 0.1, 0.42, 0); arm.rotation.z = -0.3; lamp.add(arm);
  const shade = at(mesh(new THREE.ConeGeometry(0.2, 0.25, 24, 1, true), mat("#ff5a1f", { r: 0.4, side: THREE.DoubleSide })), 0.28, 0.82, 0.05); shade.rotation.z = 0.9; lamp.add(shade);
  const bulb = at(mesh(G.sph(0.06, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1.8) })), 0.33, 0.76, 0.05); lamp.add(bulb);
  const lampLight = new THREE.PointLight("#ffc27a", 6, 5, 1.6); lampLight.position.set(0.4, 0.7, 0.1); lamp.add(lampLight);
  // La bandera va sola en la punta derecha del escritorio, lejos de la cara de
  // Junior (el 3 dic chocaba con sus lentes).
  const flag = at(new THREE.Group(), 1.5, 1.56, -0.25); flag.scale.setScalar(1.25); desk.add(flag);
  flag.add(at(mesh(G.cyl(0.06, 0.07, 0.04, 16), dark), 0, 0.02, 0));
  flag.add(at(mesh(G.cyl(0.01, 0.01, 0.6, 8), mat("#d8d8e0", { r: 0.3, m: 0.8 })), 0, 0.3, 0));
  const flagGeo = new THREE.PlaneGeometry(0.36, 0.24, 12, 4);
  const flagBase = flagGeo.attributes.position.array.slice();
  const fl = at(mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.7 })), 0.18, 0.48, 0); flag.add(fl);
  fl.material.map.colorSpace = THREE.SRGBColorSpace;
  // Silla
  const chair = at(new THREE.Group(), 0, 0, 0.15); scene.add(chair);
  chair.add(at(mesh(G.cyl(0.05, 0.05, 0.55, 12), dark), 0, 0.3, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = at(mesh(G.box(0.08, 0.06, 0.55, 0.02), dark), Math.sin(a) * 0.25, 0.06, Math.cos(a) * 0.25); l.rotation.y = a; chair.add(l); }
  const seatG = at(new THREE.Group(), 0, 0.6, 0); chair.add(seatG);
  seatG.add(at(mesh(G.box(0.9, 0.14, 0.85, 0.06), mat(C.purple, { r: 0.6 })), 0, 0, 0));
  seatG.add(at(mesh(G.box(0.85, 0.95, 0.14, 0.06), mat(C.purple, { r: 0.6 })), 0, 0.55, 0.42));
  // Junior de juguete
  const junior = toy({ hair: "tufts", beard: true, glasses: true, shirtMap: camoTex(7), pants: "#2a2d36", shoes: "#dcdce2", skin: "#c98f62", skin2: "#b87a4e", tag: "ME" });
  seatG.add(junior); junior.position.set(0, -0.1, 0.05); junior.rotation.y = Math.PI;
  const logo = logo3d(ctx.logo, 1.5); logo.visible = false; scene.add(logo);
  decoCuarto(scene);
  const logoSpark = sparkles(30, "#c9a5ff", 0.12, 12); scene.add(logoSpark);

  // Segundos de la voz informativa (4 dic): «Junior» 10.27, «Venezuela» 11.45,
  // «director» 12.72, «Judo Marketing» 13.52.
  const T = { swivel: 9.4, wave: 10.1, flag: 11.2, point: 12.55, logo: 13.4, rush: 14.35 };
  function typing(t, s) { return Math.max(0, Math.sin(t * 22 + s * 2.1)) * Math.max(0, Math.sin(t * 7.3 + s)); }

  function update(t) {
    // Teclas: pulsos sembrados mientras teclea.
    const typingOn = t < T.swivel ? 1 : t > 12.2 && t < 12.6 ? 0.5 : 0;
    keys.forEach((k, i) => {
      const hsh = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ph = (t * 6.5 + Math.abs(hsh) * 7) % 1;
      const press = typingOn && ph < 0.12 && Math.abs(hsh) > 0.45 ? 1 : 0;
      k.position.y = k.userData.base - press * 0.025;
    });
    goldK.position.y = 0.06 - (t > 5.55 && t < 5.7 ? 0.025 : 0);
    code.offset.y = -(t - 5.2) * 0.06;
    screenM.color.setScalar(1.0 + (t > 8.1 && t < 8.7 ? Math.sin((t - 8.1) / 0.6 * Math.PI) * 0.7 : 0));
    // Junior: teclea, gira la silla, saluda, mira la bandera, señala el monitor.
    const sw = seg(t, T.swivel, T.swivel + 0.75, E.outBack);
    seatG.rotation.y = lerp(0, Math.PI * 0.82, sw);
    const wave = t > T.wave && t < T.flag ? Math.sin((t - T.wave) * 14) : 0;
    const waving = seg(t, T.wave, T.wave + 0.25) * (1 - seg(t, T.flag - 0.2, T.flag + 0.1));
    const pointing = seg(t, T.point, T.point + 0.3, E.outBack) * (1 - seg(t, 14.1, 14.4));
    // ME se va antes de que salga el logo (el 3 dic se tapaban).
    if (junior.userData.tag) junior.userData.tag.visible = t < T.logo - 0.15;
    const ty = typingOn ? 1 : 0;
    const tL = typing(t, 0) * ty, tR = typing(t, 1.7) * ty;
    const lookFlag = seg(t, T.flag, T.flag + 0.3) * (1 - seg(t, 12.1, 12.4));
    junior.pose({
      shLx: lerp(-1.15 + tL * 0.08, -0.3, sw), shRx: lerp(-1.15 + tR * 0.08, -0.3, sw) - waving * 1.9 - pointing * 1.0,
      shLz: lerp(0.0, 0.15, sw), shRz: lerp(0.0, 0.15, sw) + waving * 0.9 + wave * 0.18 * waving + pointing * 0.7,
      elL: lerp(-0.55, -0.5, sw), elR: lerp(-0.55, -0.5, sw) - waving * 1.1 - pointing * 0.2,
      hipL: -1.45, hipR: -1.45, knL: 1.45, knR: 1.45,
      bend: lerp(0.12 + Math.sin(t * 2) * 0.02, -0.05, sw), nod: lerp(0.12, -0.05, sw) + Math.sin(t * 3.1) * 0.03,
      look: lerp(Math.sin(t * 0.8) * 0.12, 0, sw) + lookFlag * 0.75 - pointing * 0.35, cock: waving * 0.12,
      blink: blinkAt(t, 5), smile: 1 + sw * 0.4, smileW: 1 + sw * 0.15, brow: waving * 0.03,
    });
    // Bandera que ondea
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = flagBase[i * 3], y = flagBase[i * 3 + 1];
      const amp = (x + 0.18) * 0.12;
      fp.setXYZ(i, x, y + Math.sin(t * 5 + x * 9) * amp * 0.25, Math.sin(t * 6 - x * 10) * amp);
    }
    fp.needsUpdate = true;
    // Logo que sale del monitor
    const lk = seg(t, T.logo, T.logo + 0.7, E.outBack);
    logo.visible = t > T.logo;
    const monW = new THREE.Vector3(0, 2.51, -1.5);
    const rush = seg(t, T.rush, 14.95, E.in);
    logo.position.set(lerp(monW.x, 1.25, lk) - rush * 0.7, lerp(monW.y, 3.75, lk) + Math.sin(lk * Math.PI) * 0.5 + Math.sin(t * 2.2) * 0.04 * lk - rush * 0.3, lerp(monW.z, 0.55, lk) + rush * 2.6);
    logo.scale.setScalar(Math.max(0.001, lerp(0.15, 1, lk) * (1 + rush * 0.6)));
    logo.rotation.y = lerp(-0.6, 0, lk) + Math.sin(t * 1.6) * 0.18 * lk;
    logo.rotation.x = Math.sin(t * 1.3) * 0.06;
    const ls = logoSpark.geometry.attributes.position;
    logoSpark.userData.seeds.forEach((s, i) => {
      const life = clamp((t - T.logo - s[3] * 0.3) / 1.2);
      const a = s[0] * Math.PI * 2;
      ls.setXYZ(i, logo.position.x + Math.cos(a) * (0.3 + life * 1.4), logo.position.y + Math.sin(a) * (0.3 + life * 1.1) + (s[1] - 0.5) * 0.3, logo.position.z + (s[2] - 0.5) * 0.4);
    });
    ls.needsUpdate = true;
    logoSpark.material.opacity = t > T.logo ? 0.9 * (1 - clamp((t - T.logo - 0.6) / 1.4)) : 0;
    keyGlint.material.opacity = 1 - seg(t, 5.2, 5.9);
    keyGlint.geometry.attributes.position.setXYZ(0, 0.02, 0.04, 0.02); keyGlint.geometry.attributes.position.needsUpdate = true;
    // Cámara: de la tecla dorada hacia atrás hasta el cuarto; luego medio plano.
    const kbW = new THREE.Vector3(0.05, 1.62, -0.65);
    const p = key(t, [
      [5.2, [kbW.x + 0.3, kbW.y + 0.12, kbW.z + 0.1]],
      [6.3, [1.15, 2.15, -0.25], E.inOut],
      [7.6, [1.9, 2.8, 2.6], E.inOut],
      [9.3, [2.6, 2.9, 5.0], E.inOut],
      [11.5, [1.8, 2.6, 4.4], E.inOutSine],
      [13.2, [1.5, 3.0, 6.2], E.inOutSine],
      [14.8, [0.9, 3.4, 4.9], E.inOut],
    ]);
    const tg = key(t, [
      [5.2, [kbW.x, kbW.y, kbW.z]],
      [6.3, [0, 2.1, -1.4], E.inOut],
      [7.6, [0, 2.0, -1.0], E.inOut],
      [9.3, [0, 1.9, -0.5], E.inOut],
      [11.5, [-0.1, 2.0, 0.0], E.inOutSine],
      [13.2, [0.35, 2.85, 0.0], E.inOutSine],
      [14.8, [0.6, 3.35, 0.6], E.inOut],
    ]);
    camera.position.set(...p);
    camera.lookAt(...tg);
    camera.fov = key(t, [[5.2, 32], [6.3, 40], [7.6, 50], [9.3, 52], [14.8, 48]]);
    camera.updateProjectionMatrix();
    junior.userData.head.rotation.y = 0;
  }
  return { scene, camera, update, bloom: 0.7, envI: 0.35 };
}
