import * as THREE from "three";
import { prng, clamp, mat, mesh, canvasTex } from "./kit.js";
import { matTex } from "./drf-kit.js";
import { PI, luz, ESC, SUELO, TEJA, LUG } from "./van-kit.js";
import { MAPA } from "./mapa-datos.js";
export const CDIA = { MEDLEY: { suelo: "#a9dcc4", techo: "#1fa88a" }, DORAL: { suelo: "#ffd58f", techo: "#ff7a3d" }, HIALEAH: { suelo: "#b9d3f5", techo: "#3f82d8" } };
export function mapaDia(scene, o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const base = mesh(new THREE.PlaneGeometry(90, 90), mat("#e6eadb", { r: 0.95 }), false); base.rotation.x = -PI / 2; g.add(base);
  // Manzanas: rejilla de calles sobre el color de cada ciudad (1 teja = 1.4 unidades).
  const manz = (col) => { const tx = canvasTex(512, 512, (x, W) => { x.fillStyle = col; x.fillRect(0, 0, W, W); x.fillStyle = "rgba(255,255,255,.28)"; for (const i of [0, 1]) for (const j of [0, 1]) if ((i + j) % 2) x.fillRect(i * 256, j * 256, 256, 256); x.fillStyle = "rgba(255,255,255,.95)"; x.fillRect(0, 0, W, 26); x.fillRect(0, 0, 26, W); x.fillRect(0, 256, W, 16); x.fillRect(256, 0, 16, W);  }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / TEJA, 1 / TEJA); return matTex(tx, { r: 0.9 }); };
  for (const [n, pts] of Object.entries(MAPA.lugares)) {
    const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x * ESC, -z * ESC) : sh.moveTo(x * ESC, -z * ESC))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: SUELO - 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); geo.rotateX(-PI / 2);
    const m = mesh(geo, manz(CDIA[n].suelo)); g.add(m);
  }
  // Vías: cintas de luz a ras del mapa.
  const cinta = (p, w, y, m) => {
    const v = [], ix = [];
    p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) v.push(x * ESC - (dz / l) * w * s, y, z * ESC + (dx / l) * w * s); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(ix); geo.computeVertexNormals();
    const q = new THREE.Mesh(geo, m); m.side = THREE.DoubleSide; q.receiveShadow = true; return q;
  };
  const asf = new THREE.MeshStandardMaterial({ color: "#8b97a3", roughness: 0.9 }), lin = luz("#ffffff", 0.35), dentro = (p) => p.filter(([x, z]) => Math.abs(x) < 15 && Math.abs(z) < 16);
  const vias = [...MAPA.vias, ...(o.rutas ?? []).map((p) => ({ p, w: 1 }))];
  MAPA.vias.forEach((r, i) => { const p = dentro(r.p); if (p.length < 2) return; g.add(cinta(p, 0.06 + r.w * 0.075, SUELO + 0.012 + i * 0.0004, asf)); if (r.w > 1) g.add(cinta(p, 0.022, SUELO + 0.03 + i * 0.0004, lin)); });
  // Casitas y naves chicas, para que se sienta ciudad.
  const r = prng(12), pos = [];
  const adentro = (x, z, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const lejos = (x, z) => vias.every((v) => v.p.every((a, i) => { if (!i) return true; const b = v.p[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) > (v.w === 1 ? 0.3 : 0.2); }));
  const libres = Object.values(LUG);
  for (let i = -24; i < 40; i++) for (let j = -34; j < 32; j++) {
    const q = TEJA / 2, cx = i * q + q * 0.53, cz = j * q + q * 0.47, x = cx / ESC, z = cz / ESC;
    if (r() < 0.18 || !lejos(x, z) || libres.some(([a, b]) => Math.hypot(a - x, b - z) < 0.62) || (Math.abs(x - LUG.DORAL[0]) < 0.95 && z > LUG.DORAL[1] && z < LUG.DORAL[1] + 2.7)) continue; if (!Object.values(MAPA.lugares).some((p) => adentro(x, z, p))) continue;
    const dos = r() > 0.55; for (const s of dos ? [-1, 1] : [0]) pos.push([cx + s * 0.135, cz + (r() - 0.5) * 0.06, dos ? 0.2 : 0.32 + r() * 0.16, 0.1 + r() * r() * (dos ? 0.65 : 0.28), 0.26 + r() * 0.2, r()]);
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.85 }), pos.length), M = new THREE.Matrix4(), co = new THREE.Color();
  pos.forEach(([x, z, w, h, d, q], i) => { M.makeScale(w, h, d).setPosition(x, SUELO + h / 2, z); im.setMatrixAt(i, M); im.setColorAt(i, co.set(["#ffffff", "#f6efe2", "#ffd9b5", "#dfe9ee"][Math.floor(q * 4)])); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  g.userData.cinta = cinta; return g;
}
