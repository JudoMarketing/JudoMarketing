// Prueba de aspecto: caras nuevas y mapa de día.
import * as THREE from "three";
import { mat, G, mesh, at, stage, clamp, lerp, canvasTex, prng } from "./kit.js";
import { caja0, sombras, calco, textoTex, DRC } from "./drf-kit.js";
import { PI, V3, luz, mini, letrero, tubo, curva, RUTA, RUTA_H, enMapa, ESC, SUELO, vanCarga, nave } from "./van-kit.js";
import { mapaDia, CDIA } from "./mapa-dia.js";
const arco = (R, r, a) => new THREE.TorusGeometry(R, r, 12, 32, a);
// Paquete dulce: ojos de botón, cejas finas, boquita y mejillas; cantos redondos.
export function dulce(o = {}) {
  const w = o.w ?? 1.7, h = o.h ?? 1.5, d = o.d ?? 1.4, u = Math.min(w, h), tipo = o.tipo ?? "A";
  const g = new THREE.Group(), ct = mat(o.tono ?? "#e2b27c", { r: 0.8 });
  g.add(at(mesh(G.box(w, h, d, u * 0.11), ct), 0, h / 2, 0));
  g.add(at(mesh(G.box(w * 0.16, 0.02, d * 0.86, 0.008), mat("#f4dcb0", { r: 0.5 })), 0, h + 0.002, 0));
  g.add(at(mesh(G.box(w * 0.16, h * 0.16, 0.02, 0.008), mat("#f4dcb0", { r: 0.5 })), 0, h * 0.925, d / 2));
  const triste = o.triste, z = d / 2 + 0.005, ye = h * 0.6, ex = u * 0.235, R = u * 0.088, neg = mat("#3a2418", { r: 0.35 }), bl = luz("#ffffff", 0.9);
  for (const s of [-1, 1]) {
    const e = at(new THREE.Group(), s * ex, ye, z); g.add(e);
    if (tipo === "B") { const b = mesh(G.sph(R * 1.35, 28), mat("#fffaf0", { r: 0.5 }), false); b.scale.set(1, 1.12, 0.22); e.add(b); }
    const q = tipo === "B" ? 0.95 : 1, p = mesh(G.sph(R * q, 28), neg, false); p.scale.set(1, 1.25, 0.3); p.position.set(0, triste ? -R * 0.12 : 0, tipo === "B" ? R * 0.18 : 0); e.add(p);
    const b1 = at(mesh(G.sph(R * 0.34, 14), bl, false), R * 0.3, R * 0.45, R * (tipo === "B" ? 0.44 : 0.26)); b1.scale.z = 0.35; e.add(b1);
    const b2 = at(mesh(G.sph(R * 0.17, 12), bl, false), -R * 0.3, -R * 0.45, R * (tipo === "B" ? 0.44 : 0.26)); b2.scale.z = 0.35; e.add(b2);
    const ce = at(mesh(new THREE.CapsuleGeometry(R * 0.13, R * 0.95, 6, 12), mat("#9a6a3c", { r: 0.8 }), false), 0, R * (triste ? 2.05 : 2.35), 0.01); ce.rotation.z = PI / 2 + s * (triste ? -0.42 : -0.2); e.add(ce);
    const m = at(mesh(G.sph(R, 20), mat("#ff9c8a", { r: 0.8 }), false), s * ex * 1.72, ye - R * 1.65, z - 0.004); m.scale.set(1.15, 0.72, 0.08); g.add(m);
  }
  const bo = mesh(arco(u * 0.075, u * 0.017, PI), neg, false); bo.position.set(0, ye - R * (triste ? 2.35 : 1.35), z + 0.004); bo.rotation.z = triste ? 0 : PI; if (triste) bo.scale.set(0.8, 0.7, 1); g.add(bo);
  if (triste && o.lagrima) { const l = mesh(G.sph(R * 0.42, 18), luz("#8fd8ff", 0.35), false); l.scale.set(0.8, 1.25, 0.4); l.position.set(ex + R * 0.5, ye - R * 1.75, z + 0.01); g.add(l); }
  // Bracitos y pies: bolitas de cartón.
  const br = mat("#cf9a62", { r: 0.85 });
  for (const s of [-1, 1]) { const a = at(mesh(new THREE.CapsuleGeometry(u * 0.05, u * 0.17, 8, 16), br), s * (w / 2 + u * 0.05), h * (triste ? 0.34 : 0.5), d * 0.12); a.rotation.z = s * (triste ? 0.25 : 2.3); g.add(a); g.add(at(mesh(G.sph(u * 0.09, 18), br), s * w * 0.24, u * 0.03, d * 0.42)); }
  if (o.etiqueta) {
    const ew = w * 0.62, eh = ew * 0.3, tx = canvasTex(1024, 307, (c, W, H) => { c.fillStyle = "#fffdf8"; c.beginPath(); c.roundRect(0, 0, W, H, 50); c.fill(); c.fillStyle = "#ff7a3d"; c.beginPath(); c.roundRect(28, 28, 26, H - 56, 13); c.fill(); c.fillStyle = "#3a2418"; c.textBaseline = "middle"; c.font = "700 150px Poppins"; c.fillText(o.etiqueta, 92, H / 2 + 10); });
    g.add(at(calco(tx, ew, eh), 0, h * 0.17, d / 2 + 0.006));
  }
  return sombras(g);
}
export function caras() {
  const st = stage({ top: "#bfe6f5", bottom: "#fdf3e2", hemiTop: "#ffffff", hemiBottom: "#d9b995", hemi: 1.25, key: 2.6, keyColor: "#fff0d8", keyPos: [3.5, 8, 7], rim: 1.2, rimColor: "#ffd0a0", rimPos: [-5, 5, -6], shadowSize: 8, fov: 40 });
  const { scene, camera } = st, su = mesh(new THREE.PlaneGeometry(60, 60), mat("#efe4d2", { r: 0.95 }), false); su.rotation.x = -PI / 2; scene.add(su);
  const a = dulce({ etiqueta: "PARA: ROSA" }), b = dulce({ w: 0.85, h: 0.8, d: 0.75, tono: "#efc593" }), c = dulce({ w: 1.0, h: 1.75, d: 0.95, tono: "#d9a46c" });
  a.position.set(-0.15, 0, 0); b.position.set(0.0, 1.5, 0.05); c.position.set(1.5, 0, -0.6); c.rotation.y = -0.25; const e = dulce({ w: 0.8, h: 0.62, d: 0.7, tono: "#f0cc9e" }); e.position.set(-1.35, 0, 0.9); e.rotation.y = 0.2; scene.add(a, b, c, e);
  return { scene, camera, update() { camera.position.set(0.1, 2.0, 11.2); camera.lookAt(0.12, 1.3, 0); } };
}
export function oscuro() {
  const st = stage({ top: "#0d1526", bottom: "#131c30", hemiTop: "#8fb0e6", hemiBottom: "#1a2234", hemi: 0.2, key: 0.3, keyColor: "#8fb0ff", keyPos: [-4, 8, 4], rim: 1.0, rimColor: "#6f97e8", rimPos: [2, 5, -8], shadowSize: 8, fov: 40 });
  const { scene, camera } = st, n = nave(scene, { ancho: 11, px: 1.0, pw: 4.6, ph: 4.7 }); n.userData.puerta.abrir(0.2); n.userData.lamparas(0);
  const sp = new THREE.SpotLight("#ffdca8", 120, 14, 0.36, 0.75, 1.5); sp.position.set(0.2, 6.6, 3.6); sp.target.position.set(-0.1, 0.4, 0); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); scene.add(sp, sp.target);
  const a = dulce({ etiqueta: "PARA: ROSA", triste: true, lagrima: true }), b = dulce({ w: 0.85, h: 0.8, d: 0.75, tono: "#efc593", triste: true }); a.position.set(-0.25, 0, 0); b.position.set(1.2, 0, 0.35); b.rotation.y = -0.3; scene.add(a, b);
  return { scene, camera, envI: 0.12, update() { camera.position.set(0.1, 1.9, 8.2); camera.lookAt(0.15, 1.25, 0); } };
}
export function dia() {
  const st = stage({ top: "#8fd0ee", bottom: "#e8f6fb", hemiTop: "#ffffff", hemiBottom: "#cfe0d0", hemi: 1.3, key: 2.7, keyColor: "#fff3dc", keyPos: [3, 22, 12], rim: 0.7, rimColor: "#cfe6ff", rimPos: [-8, 9, -9], shadowSize: 17, fov: 50 });
  st.key.target.position.set(-2, 0, 2); st.key.position.set(5, 22, 11); st.key.shadow.camera.far = 60; const { scene, camera } = st;
  mapaDia(scene, { rutas: [RUTA, RUTA_H] });
  const M = enMapa("MEDLEY", SUELO), D = enMapa("DORAL", SUELO), H = enMapa("HIALEAH", SUELO);
  for (const [n, p, dx, dz, dy] of [["MEDLEY", M, 0.6, -3.0, 1.4], ["DORAL", D, 4.7, 0.4, 1.2], ["HIALEAH", H, -0.6, -3.0, 1.4]]) { const w = mini({ color: "#ffffff", techo: CDIA[n].techo }); w.position.copy(p); scene.add(w); const s = letrero(n, { h: 1.15, fondo: "#ffffff", color: "#22303c", borde: CDIA[n].techo, ei: 0.3 }); s.position.set(p.x + dx, dy, p.z + dz); s.rotation.x = -0.8; scene.add(s); }
  const l2 = tubo(curva(RUTA_H), 0.17, luz("#3f82d8", 0.35)); scene.add(l2); const ln = tubo(curva(RUTA), 0.17, luz("#ff6a1f", 0.45)); scene.add(ln);
  for (const [r, k] of [[RUTA, 0.55], [RUTA_H, 0.4]]) { const c = curva(r), v = vanCarga(); v.scale.setScalar(0.36); const p = c.getPointAt(k), t = c.getTangentAt(k); v.position.set(p.x, SUELO + 0.03, p.z); v.rotation.y = Math.atan2(t.x, t.z); scene.add(v); }
  return { scene, camera, update() { camera.position.set(0.1, 28, 20.5); camera.lookAt(0.1, 0, 2.2); } };
}
