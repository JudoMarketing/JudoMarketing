// Piezas del borrador: materiales, textos en 3D, muñequitos, tienditas, flores.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const P = (t, a, b) => cl((t - a) / (b - a));
export const sm = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, inn = (k) => k * k * k;
export const back = (k) => { const c = 1.9; return k <= 0 ? 0 : 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const press = (t, at) => (t < at ? sm(P(t, at - 0.12, at)) : 1 - sm(P(t, at + 0.04, at + 0.22))); // 0 a 1 a 0 alrededor del clic
let _s = 7; export const rnd = () => ((_s = (_s * 16807) % 2147483647) / 2147483647);
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const box = (w, h, d, r, m, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m, x, y, z);
export const ball = (r, m, x, y, z) => mesh(new THREE.SphereGeometry(r, 28, 20), m, x, y, z);
export const caps = (r, l, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 8, 18), m, x, y, z);
export const cyl = (a, b, h, m, x, y, z) => mesh(new THREE.CylinderGeometry(a, b, h, 40), m, x, y, z);
export const grp = (...h) => { const g = new THREE.Group(); h.forEach((o) => g.add(o)); return g; };

export function lienzo(w, h, dibuja, res = 200) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res; const x = c.getContext('2d'); x.scale(res, res); dibuja(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function texto(lineas, w, h, o = {}) {
  const { color = '#1a1030', tam = h * 0.5, fondo = null, r = 0.12, peso = 700, al = 'center', luz = 1 } = o; const L = [].concat(lineas);
  const map = lienzo(w, h, (x) => {
    if (fondo) { x.fillStyle = fondo; x.beginPath(); x.roundRect(0, 0, w, h, r); x.fill(); }
    x.fillStyle = color; x.textAlign = al; x.textBaseline = 'middle'; x.font = `${peso} ${tam}px P`;
    L.forEach((l, i) => x.fillText(l, al === 'left' ? tam * 0.4 : w / 2, h / 2 + (i - (L.length - 1) / 2) * tam * 1.2 + tam * 0.04));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, color: new THREE.Color(luz, luz, luz) })); m.renderOrder = 2; return m;
}
export function estrellas(w, h) {
  const map = lienzo(w, h, (x) => { x.fillStyle = '#ffb400'; for (let i = 0; i < 5; i++) { const cx = w * (0.14 + i * 0.18), R = h * 0.42; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.45 : R; x.lineTo(cx + Math.cos(a) * q, h / 2 + Math.sin(a) * q); } x.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true })); m.renderOrder = 2; return m;
}
export function globo(lineas, w, h, color, tcolor, tam) { // globo de chat gordito
  const g = grp(box(w, h, 0.42, 0.21, M(color, { roughness: 0.35 }))); const c = mesh(new THREE.ConeGeometry(0.18, 0.4, 20), g.children[0].material, -w * 0.32, -h / 2 - 0.08, 0); c.rotation.z = Math.PI + 0.5; g.add(c);
  const t = texto(lineas, w * 0.94, h * 0.92, { color: tcolor, tam }); t.position.z = 0.216; g.add(t); return g;
}
export function mano() { // la mano redonda del cliente: la punta del dedo está en el origen
  const m = M('#f2b48c', { roughness: 0.6 }), g = new THREE.Group(), d = caps(0.17, 0.55, m, 0, 0, 0.44); d.rotation.x = Math.PI / 2; const p = ball(0.42, m, 0.08, -0.08, 1.1); p.scale.set(1, 0.85, 1);
  const pu = caps(0.13, 0.25, m, -0.32, 0.02, 0.86); pu.rotation.set(1.2, 0, 0.6); const mg = cyl(0.36, 0.42, 0.7, M('#22c7b8'), 0.12, -0.14, 1.7); mg.rotation.x = Math.PI / 2; g.add(d, p, pu, mg); g.rotation.set(0.75, 0.35, 0); return grp(g);
}
export function persona({ ropa = '#22c7b8', piel = '#f2b48c', pelo = '#3a2417', bigote = false, esmoquin = false, delantal = false } = {}) {
  const g = new THREE.Group(), mp = M(piel, { roughness: 0.6 }), mr = M(esmoquin ? '#15131c' : ropa), mh = M(pelo, { roughness: 0.8 }), ne = M('#120c14', { roughness: 0.2 });
  g.add(caps(0.56, 0.6, mr, 0, 1.02, 0)); [-0.24, 0.24].forEach((x) => g.add(caps(0.17, 0.2, M('#2a2438'), x, 0.24, 0), box(0.34, 0.2, 0.5, 0.1, ne, x, 0.1, 0.08)));
  const cab = new THREE.Group(); cab.position.y = 1.78; g.add(cab); cab.add(ball(0.64, mp, 0, 0.42, 0), ball(0.1, M('#e79a72'), 0, 0.36, 0.63)); [-0.63, 0.63].forEach((x) => cab.add(ball(0.13, mp, x, 0.38, 0)));
  const casco = mesh(new THREE.SphereGeometry(0.68, 28, 16, 0, 7, 0, 1.25), mh, 0, 0.46, -0.05); casco.rotation.x = -0.32; cab.add(casco, caps(0.16, 0.4, mh, 0.05, 1.02, 0.28)); cab.children.at(-1).rotation.z = 1.35;
  const ojos = [-0.22, 0.22].map((x) => { const o = ball(0.082, ne, x, 0.5, 0.575); cab.add(o, ball(0.026, M('#fff', { emissive: '#fff' }), x + 0.03, 0.535, 0.645)); return o; });
  const cejas = [-0.22, 0.22].map((x) => { const c = caps(0.035, 0.16, mh, x, 0.7, 0.57); c.rotation.z = Math.PI / 2; cab.add(c); return c; });
  if (bigote) [-1, 1].forEach((s) => { const b = caps(0.075, 0.2, mh, s * 0.14, 0.24, 0.61); b.rotation.z = s * 1.25; cab.add(b); });
  else { const b = mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 20, Math.PI), ne, 0, 0.24, 0.6); b.rotation.z = Math.PI; b.castShadow = false; cab.add(b); }
  let lazo = null;
  if (esmoquin) { const c = mesh(new THREE.SphereGeometry(0.575, 24, 20, Math.PI / 2 - 0.42, 0.84, 0.75, 1.1), M('#fbfaff'), 0, 1.22, 0.02); g.add(c); lazo = new THREE.Group(); [-1, 1].forEach((s) => { const k = mesh(new THREE.ConeGeometry(0.13, 0.24, 16), M('#e2264d'), s * 0.13, 0, 0); k.rotation.z = s * Math.PI / 2; lazo.add(k); }); lazo.add(ball(0.07, M('#b3163a'))); lazo.position.set(0, 1.56, 0.58); g.add(lazo); }
  if (delantal) { const d = mesh(new THREE.CapsuleGeometry(0.585, 0.5, 8, 24, 1), M('#fbf7ff'), 0, 0.94, 0.03); d.scale.set(0.86, 0.94, 1); g.add(d); }
  const brazo = (s) => { const a = new THREE.Group(); a.position.set(s * 0.56, 1.5, 0); a.add(caps(0.155, 0.5, mr, 0, -0.34, 0), ball(0.19, mp, 0, -0.78, 0)); g.add(a); a.rotation.z = s * 0.25; return a; };
  return Object.assign(g, { cab, ojos, cejas, lazo, izq: brazo(-1), der: brazo(1) });
}
export function tienda(color, letrero, luz = 1) {
  const g = new THREE.Group(), cu = M('#fff1df'), vid = M('#ffd98a', { emissive: '#ffb648', emissiveIntensity: 1.3 * luz }); if (!luz) { cu.color.set('#3a2f5c'); vid.color.set('#1a1430'); }
  g.add(box(2.1, 1.8, 1.3, 0.12, cu, 0, 0.9, 0), box(0.6, 1.05, 0.1, 0.05, M(luz ? color : '#251c44'), 0.55, 0.53, 0.65), box(0.95, 0.75, 0.1, 0.06, vid, -0.4, 0.75, 0.65));
  for (let i = 0; i < 6; i++) { const f = box(0.36, 0.1, 0.75, 0.05, M(luz ? (i % 2 ? '#ffffff' : color) : i % 2 ? '#4a3d73' : '#2b2150'), -0.9 + i * 0.36, 1.4, 0.92); f.rotation.x = 0.42; g.add(f); }
  g.add(box(1.7, 0.46, 0.16, 0.08, M(luz ? color : '#2b2150'), 0, 2.0, 0.45)); const t = texto(letrero, 1.6, 0.4, { color: '#fff', tam: 0.25 }); t.position.set(0, 2.0, 0.54); if (!luz) t.material.color.set('#6a5a9a'); g.add(t); return g;
}
export function flor(color) { // flor con el tallo en dos tramos, para que se duerma
  const v = M('#3aa655'), g = new THREE.Group(), a = cyl(0.028, 0.034, 0.62, v, 0, 0.31, 0), c = new THREE.Group(); c.position.y = 0.6; const b = cyl(0.026, 0.028, 0.36, v, 0, 0.18, 0), k = new THREE.Group(); k.position.y = 0.36; k.add(ball(0.095, M('#ffc83d')));
  const pet = []; for (let i = 0; i < 7; i++) { const p = ball(0.115, M(color, { roughness: 0.45 }), Math.cos(i * 0.898) * 0.16, 0, Math.sin(i * 0.898) * 0.16); p.scale.set(1, 0.5, 1); k.add(p); pet.push(p); } k.rotation.x = 0.7; c.add(b, k); g.add(a, c);
  g.duerme = (w) => { c.rotation.x = w * 2.1; a.rotation.x = w * 0.12; k.rotation.x = 0.7 + w * 0.5; pet.forEach((p) => p.scale.setScalar(lerp(1, 0.62, w)).multiply(new THREE.Vector3(1, 0.5, 1))); }; return g;
}
export function engrane(R, n, h, m) {
  const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = (Math.PI * 2) / n; [[0, R * 0.84], [0.22, R * 0.84], [0.32, R], [0.62, R], [0.72, R * 0.84]].forEach(([f, r], j) => s[i || j ? 'lineTo' : 'moveTo'](Math.cos(a + f * u) * r, Math.sin(a + f * u) * r)); }
  const ho = new THREE.Path(); ho.absarc(0, 0, R * 0.2, 0, 7, true); s.holes.push(ho); for (let i = 0; i < 5; i++) { const q = new THREE.Path(), a = i * 1.2566; q.absarc(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.15, 0, 7, true); s.holes.push(q); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -h / 2); return mesh(g, m);
}
export function mundo(fondo, { piso = fondo, sol = '#fff', fs = 2.6, amb = 1.0, cielo = '#ffffff', nie = [22, 48], yPiso = 0 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(fondo); s.fog = new THREE.Fog(fondo, ...nie);
  const l = new THREE.DirectionalLight(sol, fs); l.position.set(-5, 11, 9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -9, right: 9, top: 12, bottom: -7, near: 1, far: 40 }); l.shadow.radius = 5; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03;
  s.add(l, l.target, new THREE.HemisphereLight(cielo, piso, amb)); if (piso) { const p = mesh(new THREE.PlaneGeometry(120, 120), M(piso, { roughness: 0.95 }), 0, yPiso, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; s.add(p); s.piso = p; } s.sol = l; return s;
}
