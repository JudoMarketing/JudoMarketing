// El final de la v3: 100 millas en el mapa de Florida, el trato (de $700 a $400) y
// el cierre en el mismo muelle del principio, ahora con una van.
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, stage, blinkAt, canvasTex } from "./kit.js";
import { alcanzar, clienta } from "./drf-kit.js";
import { PI, V3, luz, letrero, tubo, vanCarga, VAN, camara, camaraC, cuadro, rebote, humo, alfiler } from "./van-kit.js";
import { sofa } from "./dulce.js";
import { escenario, brinca, fila, toy } from "./barrio.js";
import { ninjaDR } from "./ninja.js";
import { muelle, grande, chico, vivo } from "./v2-muelle.js";
import { FLORIDA } from "./mapa-florida.js";
import { W, F, S } from "./tiempo.js";

// ---------- ¿Va más lejos? ----------
const K = 0.12, ALTO = 0.4; // unidades por kilómetro; grueso de la tierra
export function lejos() {
  const st = stage({ top: "#8fd0ee", bottom: "#e8f6fb", hemiTop: "#ffffff", hemiBottom: "#cfe0d0", hemi: 1.3, key: 2.7, keyColor: "#ffefd0", keyPos: [3, 22, 12], rim: 0.7, rimColor: "#cfe6ff", rimPos: [-8, 9, -9], shadowSize: 20, fov: 50 }), { scene, camera } = st, T0 = S.lejos, T1 = S.trato;
  st.key.target.position.set(0, 0, -8); st.key.position.set(-10, 19, 3); st.key.shadow.camera.far = 60;
  const mar = mesh(new THREE.PlaneGeometry(160, 160), mat("#8fd3ea", { r: 0.7 }), false); mar.rotation.x = -PI / 2; mar.receiveShadow = true; scene.add(mar);
  const forma = (p, y0, h, m, b = 0.06) => { const sh = new THREE.Shape(); p.forEach(([x, z], i) => (i ? sh.lineTo(x * K, -z * K) : sh.moveTo(x * K, -z * K))); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); g.rotateX(-PI / 2); const o = mesh(g, m); o.position.y = y0; o.frustumCulled = false; return o; };
  FLORIDA.tierra.forEach((p) => { scene.add(forma(p, 0, ALTO - 0.06, mat("#f3e3bf", { r: 0.95 }), 0.16)); scene.add(forma(p, ALTO + 0.08, 0.05, mat("#b4dfa3", { r: 0.95 }), 0)); });
  scene.add(forma(FLORIDA.lago, ALTO + 0.135, 0.02, mat("#74c6e6", { r: 0.6 }), 0));
  const pts = FLORIDA.ruta.map(([x, z]) => V3(x * K, ALTO + 0.18, z * K)), c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), A = pts[0], B = pts.at(-1);
  scene.add(tubo(c, 0.15, mat("#ffffff", { r: 0.9 }), 240)); const ln = tubo(c, 0.26, luz("#ff6a1f", 0.45), 240); ln.position.y = 0.05; scene.add(ln);
  const cartel = (n, p, dx, dz, h) => { const s = letrero(n, { h, fondo: "#ffffff", color: "#22303c", borde: "#ff7a3d", ei: 0.3 }); s.position.set(p.x + dx, 1.0, p.z + dz); s.rotation.x = -0.85; s.children[1].position.z = 0.12; scene.add(s); return s; };
  const cA = cartel("MIAMI", A, -4.9, -0.2, 1.8), cB = cartel("STUART", B, -5.0, 0.4, 1.7);
  // Bandera de llegada: un alfiler naranja que cae cuando la van llega.
  const pin = alfiler("#ff7a3d", 1.5); pin.position.set(B.x, ALTO + 0.1, B.z); scene.add(pin);
  const v = vanCarga(), V = v.userData; scene.add(v); const p = V3(), q = V3(), TV0 = T0 + 0.18, TV = T0 + 1.15, L = c.getLength(), el = document.getElementById("millas");
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      const k = E.inOut(clamp((t - TV0) / (TV - TV0))); c.getPointAt(clamp(k * 0.9 + 0.012), p); q.copy(c.getPointAt(clamp(k * 0.9 + 0.07))).sub(c.getPointAt(clamp(k * 0.9 - 0.05))); v.position.set(p.x, ALTO + 0.2 + 0.03 * Math.abs(Math.sin(t * 22)), p.z); v.rotation.y = Math.atan2(q.x, q.z); v.scale.setScalar(lerp(0.42, 0.6, k)); V.rodar(k * L * 1.6); V.puertas(0); ln.userData.tramo(0, k * 0.99); const z = E.inOut(clamp((t - T0) / (TV - T0))); cA.scale.setScalar(lerp(0.42, 1, z)); cA.position.z = A.z - lerp(0.2, 1.5, z); cA.position.x = A.x - lerp(2.3, 4.9, z);
      { const s = seg(t, T0 + 0.75, T0 + 0.95, E.outBack); cB.visible = s > 0; cB.scale.setScalar(Math.max(0.001, s)); }
      if (el) { const m = Math.round(k * 100) + " MILLAS"; if (el.textContent !== m) el.textContent = m; }
      const b = seg(t, TV - 0.12, TV + 0.08, E.in), r = rebote(t, TV + 0.08, 0.5, 0.2, 22); pin.userData.cae(b, r);
      camara(camera, t, [[T0 - 0.1, [-0.9, 10, 9]], [T0 + 0.25, [-1.0, 11.5, 9.5]], [TV, [-3.2, 53, 12.6]], [T1 + 0.2, [-3.2, 52, 12.4]]], [[T0 - 0.1, [-0.9, 0, -0.5]], [T0 + 0.25, [-1.0, 0, -1.2]], [TV, [-3.2, 0, -10.2]], [T1 + 0.2, [-3.2, 0, -10.2]]]);
    },
  };
}

// ---------- Negociamos ----------
// Letrero giratorio en su poste: $700 por un lado, $400 por el otro.
function precio() {
  const g = new THREE.Group(), giro = new THREE.Group(); g.add(at(mesh(G.cyl(0.06, 0.06, 0.12, 16), mat("#f5f5f7", { r: 0.6 })), 0, 0.05, 0), at(mesh(G.cyl(0.42, 0.46, 0.1, 28), mat("#2a2b31", { r: 0.7 })), 0, 0.04, 0)); g.add(giro);
  const w = 3.5, h = 1.42; giro.add(mesh(G.box(w + 0.16, h + 0.16, 0.16, 0.08), mat("#17171a", { r: 0.6 })));
  const cara = (n, f, tx) => { const t = canvasTex(1024, Math.round((1024 * h) / w), (c, A, B) => { c.fillStyle = f; c.fillRect(0, 0, A, B); c.fillStyle = tx; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 70px Poppins"; c.fillText("EJEMPLO · 100 MILLAS", A / 2, 62); c.font = "700 285px Poppins"; c.fillText(n, A / 2, B * 0.645); }); return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.25 }), false); };
  const a = cara("$700", "#ffffff", "#17171a"), b = cara("$400", "#ff7a3d", "#17171a"); a.position.z = 0.085; b.position.z = -0.085; b.rotation.y = PI; giro.add(a, b);
  const ra = mesh(G.box(1, 0.11, 0.05, 0.02), mat("#e2342a", { r: 0.5 }), false); ra.position.z = 0.12; ra.rotation.z = 0.16; const rg = new THREE.Group(); rg.position.set(-1.05, -0.42, 0); rg.rotation.z = 0.2; ra.rotation.z = 0; ra.position.x = 0.5; rg.add(ra); giro.add(rg);
  g.userData = { giro, tachar(k) { rg.visible = k > 0; rg.scale.x = Math.max(0.001, 2.15 * k); } }; return g;
}
export function trato() {
  const st = escenario("dia", { sombra: 9, suelo: "#e6ddcc" }), { scene, camera } = st, T0 = S.trato, T1 = S.cierre; st.key.position.set(-3, 11, 11); fila(scene, -15, 9, 6.4, -26, 4);
  const v = vanCarga(), V = v.userData; v.rotation.y = -PI / 2 - 0.06; v.position.set(-0.1, 0, -3.1); scene.add(v); V.puertas(0); V.interior(0); v.traverse((o) => { if (o.name === "rotulo") { o.position.y += 0.52; o.position.z += 0.32; } });
  const pr = precio(); pr.position.set(0, VAN.alto, -3.1); scene.add(pr); const P = pr.userData;
  const nj = ninjaDR(), du = toy({ shirt: "#1fa88a", pants: "#3a4660", hair: "short", hairColor: "#3a2418" }); scene.add(nj, du); const X = 0.7; nj.position.set(-X, 0, 0); nj.rotation.y = PI / 2 - 0.08; du.position.set(X, 0, 0); du.rotation.y = -PI / 2 + 0.4;
  // Las dos derechas se encuentran en el centro: se resuelve una vez arriba y otra abajo.
  const mano = (m, z, n) => [0.98, 1.2].map((y) => { const p = { elL: -0.7, shLx: -1.0, elR: -0.2, bend: 0.12, twist: m === nj ? 0.25 : 0.2 }; const e = alcanzar(m, -1, V3(0, y, 0.2 + z), V3(0, 0, n), p, { dedosDir: V3(m === nj ? 1 : -1, 0, 0), wD: 0.3 }); if (e > 0.06) console.warn(`mano a ${e.toFixed(2)}`); return p; });
  const pn = mano(nj, 0.05, -1), pd = mano(du, -0.05, 1), mez = (a, b, k) => Object.fromEntries(Object.keys(a).map((x) => [x, lerp(a[x], b[x], k)]));
  const so = sofa(), SO = so.userData; so.scale.setScalar(0.6); so.position.set(1.86, 0, -0.72); so.rotation.y = -0.35; scene.add(so);
  const TN = W(14, 0), TB = F(14) - 0.2, C0 = cuadro({ z: 0, y0: 0, px0: 1285, y1: 2.1, px1: 860, x: 0, px: 535, alto: 1.9 }), C1 = cuadro({ z: 0, y0: 0, px0: 1292, y1: 2.1, px1: 845, x: 0, px: 535, alto: 1.85 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      const j = seg(t, T0 - 0.02, TN + 0.12, E.outBack), s = seg(t, TN + 0.1, TN + 0.2) * (1 - seg(t, TB + 0.5, TB + 0.75)), y = 0.5 + 0.5 * Math.sin((t - TN - 0.1) * 17) * s, fe = seg(t, TB + 0.1, TB + 0.46);
      const q = (p, d) => { const m = mez(p[0], p[1], y); for (const x of ["shLx", "shLy", "shLz", "elL"]) if (m[x] !== undefined) m[x] = lerp(x === "shLz" ? 0.15 : x === "elL" ? -0.3 : 0, m[x], j); return { ...m, bend: 0.12 * j, look: lerp(d ? 0.4 : -0.6, d ? 0.6 : -0.95, seg(t, TB, TB + 0.3)), nod: 0.08 * s * Math.sin(t * 17), smile: lerp(0.7, 1.3, fe), brow: 0.05 * fe, shRx: lerp(-0.1, -2.9, fe) + 0.12 * fe * Math.sin(t * 15 + d), shRz: lerp(0.15, d ? 0.8 : 0.45, fe) + 0.7 * Math.sin(PI * fe), elR: -0.3, blink: blinkAt(t, 3 + d) }; };
      nj.pose(q(pn, 0)); du.pose(q(pd, 1)); nj.userData.ojosFelices(fe); nj.userData.viento(0.3, t);
      P.tachar(seg(t, TN + 0.15, TN + 0.4)); const g = seg(t, TB, TB + 0.36, E.outBack); P.giro.rotation.y = PI * g + 0.12 * Math.sin((t - T0) * 5) * (1 - g); P.giro.position.y = 0.82 + 0.04 * Math.sin(PI * clamp((t - TB) / 0.36));
      SO.animo(1); SO.boca(0.35 + 0.5 * fe); SO.mirar(-0.6, 0.3); so.position.y = 0.1 * Math.abs(Math.sin((t - TB) * 8)) * fe; v.position.y = 0;
      camaraC(camera, t, [[T0 - 0.1, C0], [T1 + 0.2, C1]]);
    },
  };
}

// ---------- Cierre ----------
// El mismo muelle del primer cuadro, de día: donde estaba el camión hay una van y el grande sí se sube.
export function cierre() {
  const o = muelle("PARA: TI"), { a, b, cm, scene, camera } = o, A = a.userData, B = b.userData, T0 = S.cierre, T1 = S.bucle; cm.visible = false; o.rojo.intensity = 0; o.spo.intensity = 0; o.puerta(1); o.amb(1, 1); o.n.userData.lamparas(1);
  const XV = 1.35, ZV = -4.7, v = vanCarga(), V = v.userData; v.rotation.y = PI; v.position.set(XV, 0, ZV); scene.add(v); V.puertas(1.3); V.interior(1.5); const zi = ZV - VAN.zR - 0.85;
  const nj = ninjaDR(), ro = clienta({ camisa: "turquesa" }); nj.position.set(XV - 2.12, 0, -0.9); nj.rotation.y = 0.3; ro.position.set(XV + 1.82, 0, -0.75); ro.rotation.y = -0.35; scene.add(nj, ro); const hu = humo(22, 5, "#fff6ea"); hu.position.set(XV, VAN.y0, zi + 0.5); scene.add(hu);
  const J = W(15, 2) - 0.02, L = W(15, 5) + 0.02, TC = W(15, 6), pa = [XV - 0.35, 0, 0.1], pv = [XV - 0.32, VAN.y0 + 0.02, zi]; const C0 = cuadro({ z: 0, y0: 0, px0: 1300, y1: 3.3, px1: 705, x: XV, px: 535, alto: 2.0 }), C1 = cuadro({ z: 0, y0: 0, px0: 1318, y1: 3.3, px1: 685, x: XV, px: 535, alto: 1.85 });
  return {
    scene, camera, vig: 0.12, envI: 0.6,
    update(t) {
      brinca(a, t, J, pa, pv, 1.15, L - J, 0, 0.12, 0.04); vivo(a, t); const e = t > L ? 1 : 0; A.animo(1); A.boca(0.8 * (1 - seg(t, L + 0.15, L + 0.3))); A.brazos(0.75 + 0.2 * Math.sin(t * 13)); A.mirar(0, 0.05); A.fijarLagrima(0); A.et.material.color.setScalar(1);
      b.position.set(XV + 0.85, VAN.y0 + 0.02 + 0.14 * Math.abs(Math.sin((t - T0) * 7.5)), zi + 0.1); b.rotation.set(0, -0.12, 0); vivo(b, t, 1); B.animo(1); B.boca(0.7 * (1 - e)); B.brazos(0.8 + 0.18 * Math.sin(t * 15)); B.mirar(-0.4 * (1 - e), 0);
      const q = rebote(t, L, 0.6, 0.06, 18); v.position.y = -0.8 * Math.abs(q); hu.userData.poner(clamp((t - L) / 0.5), 1.2, 0.25);
      const f = seg(t, L - 0.05, L + 0.2, E.outBack), c = seg(t, TC, TC + 0.25, E.outBack), h = 0.15 * Math.abs(Math.sin((t - L) * 8)) * f * (1 - c);
      nj.position.y = h; nj.pose({ shLx: lerp(-0.2, -2.7, f), shLz: 0.35 + 0.18 * Math.sin(t * 13) * f, elL: -0.25, shRx: lerp(lerp(-1.3, -2.7, f), -2.95, c), shRz: lerp(0.35, 0.12, c), elR: lerp(-0.4, -0.05, c), nod: -0.12 * c, blink: blinkAt(t, 5) }); nj.userData.ojosFelices(f * (1 - c)); nj.userData.viento(0.3, t);
      ro.position.y = h; ro.pose({ shLx: lerp(-0.5, -0.75, f), shLz: lerp(0.2, 0.05, f), elL: lerp(-0.4, -1.75 + 0.2 * Math.sin(t * 14), f), shRx: lerp(-0.5, -2.6, f), shRz: lerp(0.2, 0.4 - 0.2 * Math.sin(t * 14), f), elR: -0.4, smile: 1.3, smileW: 1.1, brow: 0.05, look: -0.2 * (1 - f), blink: blinkAt(t, 1) });
      camaraC(camera, t, [[T0 - 0.1, C0], [T1 + 0.2, C1]]);
    },
  };
}
