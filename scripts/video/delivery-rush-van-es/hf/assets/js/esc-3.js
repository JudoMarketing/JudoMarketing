// Escenas 4 (el ninja sale del regalo), 5 (las vanes) y 7 (el amarre).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, stage, canvasTex, blinkAt } from "./kit.js";
import { DRC, moto, palmera, caja0, matTex } from "./drf-kit.js";
import { PI, V3, paquete, vivo, parpadea, nave, enrollable, humo, gorrito, regalo, confeti, vanCarga, VAN, suave, camara, camaraC, cuadro, salto, rebote, luz, letrero } from "./van-kit.js";
import { ninjaDR } from "./ninja.js";
import { GR, PE, pareja, regulador } from "./esc-1.js";
import { W, F, S } from "./tiempo.js";

export const sombreros = (a, b) => { const g = gorrito({ r: 0.28, h: 0.58 }), p = gorrito({ r: 0.19, h: 0.42, color: "#39b5b0" }); g.rotation.z = 0.1; p.rotation.z = -0.1; a.userData.gorro.add(g); b.userData.gorro.add(p); return [g, p]; };

// ---------- 4 · el ninja ----------
export function ninja() {
  const st = stage({ top: "#0d1830", bottom: "#1b2b4a", hemiTop: "#cfe0ff", hemiBottom: "#3c4654", hemi: 0.8, key: 2.2, keyColor: "#ffdcae", keyPos: [2.6, 8.5, 8], rim: 1.9, rimColor: "#7fb1ff", rimPos: [-4, 6, -5], shadowSize: 7, fov: 50 });
  const { scene, camera } = st, n = nave(scene, { ancho: 14 }); n.userData.puerta.abrir(0);
  const [a, b] = pareja(), A = a.userData, B = b.userData; sombreros(a, b); scene.add(a, b);
  const re = regalo(1.3), R = re.userData; re.position.set(0.15, 0, 1.2); scene.add(re);
  const nj = ninjaDR(); scene.add(nj); const go = gorrito({ r: 0.25, h: 0.52, color: "#ffd45a", color2: "#ff7a3d" }); go.position.set(0, 0.43, 0); go.rotation.z = -0.14; nj.userData.head.add(go);
  const li = new THREE.PointLight("#ffb765", 0, 9, 1.5); li.position.set(0.15, 0.7, 1.2); scene.add(li);
  const co = confeti(110, 4); co.position.set(0.15, 1.1, 1.2); scene.add(co); const hu = humo(24, 7, "#fff1dc"); hu.position.set(0.15, 0, 2.9); scene.add(hu);
  const T0 = S.ninja, TO = W(4, 1) - 0.12, TL = TO + 0.72, T1 = S.vanes, luzs = regulador(st);
  const K = [{ z: 1.85, y0: 0, px0: 1290, y1: 1.9, px1: 560, x: 0.15, px: 560, alto: 1.5, ang: -0.3 }, { z: 1.85, y0: 0, px0: 1300, y1: 1.5, px1: 600, x: 0.15, px: 560, alto: 1.3, ang: -0.1 }, { z: 1.9, y0: 0, px0: 1330, y1: 3.4, px1: 430, x: 0.15, px: 580, alto: 1.5, ang: 0.02 }, { z: 2.9, y0: 0, px0: 1320, y1: 2.75, px1: 460, x: 0.15, px: 590, alto: 1.5, ang: 0.08 }, { z: 2.9, y0: 0, px0: 1322, y1: 2.75, px1: 400, x: 0.15, px: 570, alto: 1.7, ang: 0.12 }].map(cuadro);
  return {
    scene, camera,
    update(t) {
      const ab = seg(t, TO, TO + 0.12), on = lerp(0.3, 1, seg(t, TO, TO + 0.35)); luzs(on, 0.3); n.userData.lamparas(seg(t, TO + 0.05, TO + 0.3)); li.intensity = lerp(3 + 2 * Math.sin(t * 20), 26, ab) * (1 - 0.75 * seg(t, TO + 0.3, TO + 0.9));
      // El regalo tiembla en dos tandas y revienta.
      const te = seg(t, T0 + 0.05, T0 + 0.2) * (1 - seg(t, T0 + 0.4, T0 + 0.5)) + seg(t, T0 + 0.55, T0 + 0.62) * (1 - ab) * 1.4;
      re.rotation.z = Math.sin(t * 46) * 0.05 * te; re.position.y = Math.abs(Math.sin(t * 23)) * 0.09 * te; const sq = 0.12 * seg(t, TO - 0.16, TO - 0.02) * (1 - ab); re.scale.set(1 + sq * 0.6, 1 - sq + rebote(t, TO, 0.4, 0.14, 24), 1 + sq * 0.6);
      const kt = clamp((t - TO) / 0.95); R.tapa.position.set(1.5 * kt, 1.17 + 4.4 * kt - 5.4 * kt * kt, -1.6 * kt); R.tapa.rotation.set(-3.2 * kt, 0, -4.2 * kt); if (kt >= 1) R.tapa.position.y = 0.17;
      co.userData.poner(t - TO - 0.02, 2.4); hu.userData.poner(clamp((t - TL) / 0.55), 1.0, 0.25);
      // El ninja sale disparado y cae parado delante.
      const [p, k] = salto(t, TO + 0.02, TL, [0.15, -2.35, 1.2], [0.15, 0, 2.9], 2.35); nj.visible = t > TO; nj.position.copy(p); nj.rotation.y = lerp(PI * 2, 0, E.out(k));
      const cae = rebote(t, TL, 0.45, 0.2, 20), po = seg(t, TL + 0.1, TL + 0.34, E.outBack), ai = seg(t, TO + 0.05, TO + 0.25) * (1 - po); nj.scale.set(1 + cae * 0.4, 1 - Math.abs(cae), 1 + cae * 0.4);
      nj.pose({ y: 0.015 * Math.sin(t * 5), shLx: -2.7 * ai - 0.12 * po, shLz: lerp(0.2, 0.62, po), elL: lerp(-0.2, -1.75, po), shRx: -2.7 * ai - 1.55 * po, shRz: lerp(0.2, 0.05, po), elR: lerp(-0.2, -0.95, po), hipL: -0.5 * ai, hipR: -0.2 * ai, knL: 0.9 * ai, knR: 0.6 * ai, look: 0.12 * Math.sin(t * 2.6) * po, nod: -0.08 + 0.16 * rebote(t, W(4, 4), 0.4, 1, 14), brow: 0.03 * po, blink: blinkAt(t, 4) });
      nj.userData.viento(lerp(0.9, 0.25, seg(t, TL, TL + 0.4)), t); nj.userData.ojosFelices(po);
      vivo(a, t); vivo(b, t, 1); const su = seg(t, TO, TO + 0.12) * (1 - seg(t, TO + 0.45, TO + 0.7)), fe = seg(t, TL, TL + 0.3);
      a.position.set(-1.3, 0.28 * Math.sin(PI * clamp((t - TO) / 0.32)), -0.35); a.rotation.y = 0.35; b.position.set(1.5, 0.4 * Math.sin(PI * clamp((t - TO - 0.05) / 0.34)) + Math.abs(Math.sin(t * 9)) * 0.12 * fe, 0.1); b.rotation.y = -0.4;
      A.mirar(0.6, lerp(-0.3, 0.5, su)); B.mirar(-0.7, lerp(-0.1, 0.7, su)); A.animo(lerp(-0.5, 0.8, fe)); B.animo(lerp(-0.4, 1, fe)); A.solapa(1, 0.3 + 1.3 * su + 0.5 * fe); A.solapa(-1, 0.3 + 1.3 * su + 0.4 * fe); B.solapa(1, 0.3 + 1.4 * Math.max(su, fe)); B.solapa(-1, 0.3 + 1.4 * Math.max(su, fe)); A.ojosLuz(0.4 * (1 - ab)); B.ojosLuz(0.4 * (1 - ab)); A.parpado(parpadea(t, [T0 + 0.5, TL + 0.5], 0.16)); B.parpado(parpadea(t, [T0 + 0.3, TL + 0.7], 0.16));
      camaraC(camera, t, [[T0 - 0.1, K[0]], [TO - 0.03, K[1]], [TO + 0.4, K[2]], [TL + 0.1, K[3]], [T1 + 0.2, K[4]]]);
    },
  };
}

// Patio de carga al atardecer. Devuelve el escenario; la pared queda en z = zp.
export function patio(o = {}) {
  const st = stage({ top: "#ff8f66", bottom: "#ffe0ae", hemiTop: "#ffe6cf", hemiBottom: "#6a6470", hemi: 1.05, key: 2.8, keyColor: "#ffe2bd", keyPos: [-5, 11, 9], rim: 1.7, rimColor: "#ff9c70", rimPos: [6, 6, -8], shadowSize: o.sombra ?? 11, fov: 50 });
  const tx = canvasTex(1024, 1024, (c, L) => { c.fillStyle = "#6d6a75"; c.fillRect(0, 0, L, L); const r = prng(5); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() > 0.5 ? "255,240,220" : "20,20,30"},${0.02 + r() * 0.03})`; c.beginPath(); c.arc(r() * L, r() * L, 6 + r() * 50, 0, 7); c.fill(); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 5); const p = mesh(new THREE.PlaneGeometry(90, 90), matTex(tx, { r: 0.95 }), false); p.rotation.x = -PI / 2; p.position.y = -0.005; st.scene.add(p);
  return st;
}

// ---------- 5 · las vanes ----------
export function vanes() {
  const st = patio(), { scene, camera } = st; st.key.target.position.set(0, 0, 0);
  const pa = mat("#3f7f94", { r: 0.9 }), g = new THREE.Group(); scene.add(g); g.position.z = -13;
  g.add(at(mesh(caja0(34, 6.6, 0.6), pa), 0, 3.3, -0.4)); g.add(at(mesh(caja0(34, 0.5, 0.9), mat("#f6efe2", { r: 0.8 })), 0, 6.7, -0.3)); for (const x of [-7.4, -2.2, 3.0, 8.2]) { const e = enrollable(3.4, 3.4); e.position.set(x, 0, 0); e.userData.abrir(0); g.add(e); }
  for (const x of [-9.8, 6.4]) { const q = palmera({ alto: 6.6, semilla: 4 + x }); q.position.set(x, 0, -10.5); scene.add(q); }
  const [a, b] = pareja(), A = a.userData, B = b.userData; sombreros(a, b); scene.add(a, b);
  const mt = moto(); const mg = new THREE.Group(); mg.add(mt); mt.rotation.y = PI / 2; scene.add(mg);
  const X = [[-4.9, -7.2], [-1.95, -3.9], [1.05, -1.0]], vs = X.map(([x, z]) => { const v = vanCarga(), q = new THREE.Group(); q.add(v); v.rotation.y = PI; q.position.set(x, 0, z); q.userData = v.userData; scene.add(q); return q; });
  const hs = [0, 1].map((i) => { const h = humo(34, 5 + i, "#fff3e4"); h.position.set(X[i][0], 0, X[i][1] + 3.2); scene.add(h); return h; }), h3 = humo(24, 11, "#fff3e4"); scene.add(h3);
  const T0 = S.vanes, TN = W(5, 2) - 0.02, TC = W(5, 4) - 0.08, T2 = W(5, 6) + 0.05, T3 = W(5, 8) + 0.05, TF = W(5, 10) - 0.02, T1 = S.cuenta;
  const mx = 0.35, mz = 5.2;
  const K = [{ z: mz + 0.7, y0: 0, px0: 1300, y1: 3.4, px1: 480, x: mx, px: 490, alto: 1.7, ang: -0.25 }, { z: mz + 0.7, y0: 0, px0: 1310, y1: 2.6, px1: 560, x: mx, px: 480, alto: 1.4, ang: -0.1 }, { z: -4.0, y0: 0, px0: 1130, y1: 3.3, px1: 560, x: -4.3, px: 560, alto: 1.9, ang: 0.0 }, { z: -0.7, y0: 0, px0: 1180, y1: 3.3, px1: 520, x: -2.2, px: 560, alto: 1.9, ang: 0.05 }, { z: 2.0, y0: 0, px0: 1230, y1: 3.3, px1: 560, x: 0.1, px: 620, alto: 2.1, ang: 0.0 }, { z: 2.0, y0: 0, px0: 1290, y1: 3.3, px1: 470, x: 0.75, px: 610, alto: 1.9, ang: 0.0 }].map(cuadro);
  return {
    scene, camera,
    update(t) {
      // El grande cae sobre la moto; la moto se aplasta como un acordeón y se va cojeando.
      const TA = T0 + 0.42, cai = clamp((t - T0 + 0.05) / 0.47), pl = seg(t, TN, TN + 0.16, E.in), ap = 0.55 * pl + 0.12 * rebote(t, TN + 0.16, 0.6, 1, 24) + 0.35 * rebote(t, TA, 0.45, 0.35, 24), se = 0.93 * (1 - ap), fu = seg(t, TC + 0.05, TC + 0.75, E.in);
      mg.position.set(mx + 8.5 * fu, Math.abs(Math.sin(fu * 26)) * 0.12, mz); mg.scale.set(1 + ap * 0.35, 1 - ap, 1 + ap * 0.3); mt.userData.girar(0.5 * pl * Math.sin(t * 30) * (1 - seg(t, TN, TN + 0.6))); mt.userData.rodar(fu * 20); mg.rotation.z = 0.1 * Math.sin(fu * 30);
      const [sa, k] = salto(t, TC, TC + 0.4, [mx, se, mz], [-1.75, 0, 1.5], 0.9); a.position.set(sa.x, k > 0 ? sa.y : lerp(4.6, se, cai * cai), sa.z); a.rotation.y = suave(t, [[T0, 0.5], [TA, 0.12], [TC, 0.05], [TC + 0.4, 0.5], [T3 + 0.2, 0.75], [TF + 0.5, 0.35]]); a.rotation.z = 0.05 * Math.sin(t * 7) * (1 - pl) * (k > 0 ? 0 : 1);
      vivo(a, t); vivo(b, t, 2); const gu = rebote(t, TA, 0.45, 0.16, 24) + rebote(t, TC + 0.4, 0.4, 0.14, 24); if (Math.abs(gu) > 1e-4) A.aplastar(gu);
      const pe = seg(t, TN + 0.1, TN + 0.3), sor = seg(t, TC, TC + 0.2);
      A.mirar(lerp(lerp(0, 0, pe), 0.4, sor), lerp(lerp(-0.2, 0.05, pe), 0.3, sor)); A.animo(lerp(lerp(0.4, -0.9, pe), 0.7, sor)); A.solapa(1, lerp(1.6, 0.25, cai) + 0.5 * pe * (1 - sor)); A.solapa(-1, lerp(1.6, 0.25, cai) + 0.5 * pe * (1 - sor)); A.parpado(parpadea(t, [TN + 0.42, TC + 0.7, TF + 0.8], 0.18));
      // Dos vanes salen de la nube de humo; la tercera llega tarde.
      [TC + 0.1, T2].forEach((ti, i) => { const s = seg(t, ti, ti + 0.34, E.outBack); vs[i].visible = t > ti; vs[i].scale.set(Math.max(0.01, s), Math.max(0.01, s * (1 + rebote(t, ti + 0.3, 0.45, 0.09, 24))), Math.max(0.01, s)); hs[i].userData.poner(clamp((t - ti + 0.12) / 0.95), 2.0, 1.7); vs[i].userData.puertas(0); });
      const v = vs[2], kv = clamp((t - T3) / (TF - T3)), z3 = lerp(19, X[2][1], E.out(kv)); v.position.set(lerp(2.6, X[2][0], E.inOut(kv)), 0, z3); v.visible = t > T3; v.rotation.x = -0.055 * Math.sin(PI * seg(t, TF - 0.3, TF + 0.1)) + rebote(t, TF, 0.5, 0.03, 20); v.userData.rodar(z3); const ap3 = seg(t, TF, TF + 0.24, E.outBack); v.userData.puertas(ap3); v.userData.interior(0); h3.position.set(1.05, 0, 2.6); h3.userData.poner(clamp((t - TF + 0.1) / 0.6), 1.7, 0.3);
      // El pequeño corre adentro y se pierde: al fondo solo se ven sus ojos.
      const J = TF + 0.26, [s1, k1] = salto(t, J, J + 0.3, [-0.2, 0, 3.3], [1.05, VAN.y0 + 0.02, 1.4], 0.55), de = seg(t, J + 0.32, J + 0.72, E.inOut);
      const esp = V3(lerp(1.86, -0.2, seg(t, TC + 0.2, TC + 0.7)), Math.abs(Math.sin(t * 10)) * 0.1 * (1 - k1), lerp(5.4, 3.3, seg(t, TC + 0.2, TC + 0.7)));
      if (k1 > 0) b.position.set(s1.x + 0.35 * de, s1.y + Math.abs(Math.sin(de * 14)) * 0.12 * (1 - de), lerp(s1.z, -1.5, de)); else b.position.copy(esp);
      b.rotation.y = k1 > 0 ? lerp(PI * 0.9, 0, seg(t, J + 0.6, J + 0.85)) : suave(t, [[T0, -0.6], [TC, -0.5], [TC + 0.5, 0.3], [T3, 0.6]]); B.mirar(k1 > 0 ? 0.25 * Math.sin((t - J) * 5) : -0.6, k1 > 0 ? 0.1 : 0.4); B.animo(0.5); B.ojosLuz(0.75 * de); B.parpado(parpadea(t, [TN + 0.3, J + 1.0, J + 1.28], 0.14)); B.solapa(1, k1 > 0 ? 0.3 : 0.5 + 0.4 * sor); B.solapa(-1, 0.4);
      camaraC(camera, t, [[T0 - 0.1, K[0]], [TN, K[1]], [TC, K[1]], [TC + 0.6, K[2]], [T2 + 0.45, K[3]], [TF - 0.1, K[4]], [T1 + 0.2, K[5]]]);
    },
  };
}

// ---------- 7 · el amarre ----------
export function amarre() {
  const st = patio({ sombra: 9 }), { scene, camera } = st;
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i % 2 === (s > 0 ? 0 : 1)) continue; const q = palmera({ alto: 6.2, semilla: i * 3 + s }); q.position.set(s * 6.4, 0, 2 - i * 5.5); scene.add(q); }
  for (let i = 0; i < 16; i++) scene.add(at(mesh(caja0(0.18, 0.01, 1.7), mat("#fff1d6", { r: 0.8 }), false), -2.3, 0.003, 8 - i * 3.4)); for (const s of [-1, 1]) { scene.add(at(mesh(caja0(3.2, 0.16, 80), mat("#b9b2ab", { r: 0.9 })), s * 6.8, 0.05, -26)); for (let i = 0; i < 6; i++) scene.add(at(mesh(caja0(3.6, 3.5 + ((i * 7) % 4), 6.6), mat(["#f3c79a", "#e98f6d", "#7fb3b8", "#f7dcb8"][(i + (s > 0 ? 1 : 0)) % 4], { r: 0.9 })), s * 10.6, 2, -5 - i * 7.4)); }
  const v = vanCarga(), V = v.userData, g = new THREE.Group(); v.rotation.y = PI; g.add(v); scene.add(g); V.puertas(1); V.interior(1);
  const [a, b] = pareja(), A = a.userData, B = b.userData; sombreros(a, b); a.position.set(-0.24, VAN.y0 + 0.02, 0.4); b.position.set(-0.68, VAN.y0 + 0.02, 1.8); b.rotation.y = 0.12; g.add(a, b);
  // Correas: dos mitades que se encuentran en la hebilla.
  const cor = mat("#ff7a3d", { r: 0.6 }), met = mat("#d7dbe2", { r: 0.35, m: 0.6 }), mk = (x0, x1, y, z, h, xc) => { const L = at(mesh(G.box(xc - x0, h, 0.035, 0.01), cor), 0, y, z), R = at(mesh(G.box(x1 - xc, h, 0.035, 0.01), cor), 0, y, z), H = new THREE.Group(); H.add(mesh(G.box(h * 2.4, h * 1.9, 0.07, 0.02), met)); H.add(at(mesh(G.box(h * 1.1, h * 0.9, 0.08, 0.015), mat("#c8342a", { r: 0.5 })), 0, 0, 0.012)); H.position.set(xc, y, z + 0.02); g.add(L, R, H); return (k, c) => { L.position.x = (x0 + xc) / 2 - (1 - k) * (xc - x0); R.position.x = (x1 + xc) / 2 + (1 - k) * (x1 - xc); L.visible = R.visible = k > 0.02; L.scale.x = Math.max(0.02, k); L.position.x = x0 + ((xc - x0) * k) / 2; R.scale.x = Math.max(0.02, k); R.position.x = x1 - ((x1 - xc) * k) / 2; H.visible = c > 0.01; H.scale.setScalar(Math.max(0.01, c)); }; };
  const c1 = mk(-1.12, 1.12, VAN.y0 + 0.755, 0.4 + 0.77, 0.1, 0.1), c2 = mk(-1.12, -0.18, VAN.y0 + 0.345, 1.8 + 0.44, 0.065, -0.62);
  const nj = ninjaDR(); nj.scale.setScalar(0.9); scene.add(nj); const go = gorrito({ r: 0.25, h: 0.5, color: "#ffd45a", color2: "#ff7a3d" }); go.position.set(0, 0.43, 0); nj.userData.head.add(go);
  const hu = humo(26, 6, "#e9dfd2"), he = humo(26, 12, "#d9d2ca"); scene.add(hu, he); const es = [0, 1, 2, 3].map((i) => { const m = mesh(new THREE.OctahedronGeometry(0.1), luz("#ffd45a", 1.2), false); scene.add(m); return m; });
  const T0 = S.amarre, TK = W(7, 3) + 0.02, TV = W(7, 4) - 0.02, TS = TV + 0.34, TP = W(7, 6) - 0.3, T1 = S.carrera; // clic, arranca, sale, queda sentado
  const K = [{ z: 1.6, y0: 0.72, px0: 1270, y1: 3.05, px1: 500, x: -0.05, px: 500, alto: 1.9, ang: -0.2 }, { z: 1.6, y0: 0.72, px0: 1312, y1: 3.05, px1: 440, x: 0.0, px: 510, alto: 1.8, ang: -0.05 }, { z: 3, y0: 0, px0: 1310, y1: 3.2, px1: 460, x: 0.1, px: 540, alto: 1.7, ang: 0.02 }, { z: 5.0, y0: 0, px0: 1320, y1: 3.1, px1: 440, x: 0.7, px: 660, alto: 1.7, ang: 0.02 }, { z: 5.4, y0: 0, px0: 1320, y1: 2.8, px1: 440, x: 0.7, px: 680, alto: 1.7, ang: 0.02 }].map(cuadro);
  return {
    scene, camera,
    update(t) {
      const kc = seg(t, T0 + 0.1, TK, E.inOut), cl = seg(t, TK, TK + 0.14, E.outBack); c1(kc, cl); c2(seg(t, T0 + 0.2, TK + 0.05, E.inOut), seg(t, TK + 0.05, TK + 0.2, E.outBack));
      const s = Math.max(0, t - TV), z = -(1.1 * s * s + 2.6 * Math.pow(s, 2.6) * 0.55); g.position.z = z; V.rodar(-z); g.rotation.x = 0.035 * Math.sin(PI * clamp(s / 0.5)); g.position.y = s > 0 ? 0.015 * Math.sin(t * 31) : 0;
      vivo(a, t, 0, s > 0 ? 0 : 1); vivo(b, t, 1, s > 0 ? 0 : 1); const q = rebote(t, TK, 0.4, 0.07, 26); if (t > TK && t < TK + 0.4) { A.aplastar(q); B.aplastar(q); }
      const ve = seg(t, TS - 0.05, TS + 0.15); A.mirar(lerp(0.5, 0.4, ve), lerp(0.2, -0.4, ve)); B.mirar(lerp(0.6, 0.55, ve), lerp(0.7, -0.2, ve)); A.animo(lerp(0.6, -0.3, ve)); B.animo(lerp(0.6, -0.2, ve)); A.parpado(parpadea(t, [T0 + 0.4, TV + 0.1, TP + 0.3], 0.16)); B.parpado(parpadea(t, [T0 + 0.7, TP + 0.1], 0.16)); A.solapa(1, 0.12); A.solapa(-1, 0.12); B.solapa(1, 0.2); B.solapa(-1, 0.3);
      // El ninja: de pie en la puerta; amarra, da el visto bueno, la van arranca y sale rodando.
      const am = 1 - seg(t, TK + 0.02, TK + 0.2), ok = seg(t, TK + 0.1, TK + 0.3, E.outBack) * (1 - seg(t, TV, TV + 0.12)), br = seg(t, TV, TV + 0.1) * (1 - seg(t, TS, TS + 0.12)), k = clamp((t - TS) / (TP - TS)), fin = seg(t, TP - 0.05, TP + 0.12);
      const x0 = 0.72, z0 = 2.35, vz = z0 + z * (1 - seg(t, TV, TS)) * 0.3, y = k <= 0 ? VAN.y0 + 0.02 : Math.max(0.0, Math.abs(Math.cos(Math.min(k * 1.0, 1) * PI * 1.5)) * (1 - k) * 1.0) + (1 - k) * 0.2;
      const rod = clamp(k) * PI * 4, r = 0.72 * (1 - fin);
      nj.position.set(lerp(x0, 0.7, k), y + (k > 0 && k < 1 ? 0 : 0), lerp(vz, 5.4, E.out(k)));
      if (k > 0 && fin < 1) { const cy = 0.85, an = rod; nj.rotation.set(-an * 1, lerp(PI, 0, k) * 0 , 0); nj.position.y += cy * (1 - Math.cos(an)); nj.position.z += cy * Math.sin(an); }
      else nj.rotation.set(0, k > 0 ? 0 : lerp(PI * 1.12, 0, seg(t, TK + 0.02, TK + 0.24)), 0);
      if (k <= 0) nj.rotation.x = -0.32 * br * Math.abs(Math.sin((t - TV) * 9)) ; 
      const bo = k > 0 ? 1 - fin : 0, sen = fin; if (sen > 0) nj.position.y = lerp(nj.position.y, -0.5, sen);
      const mo = Math.sin(t * 34) * br;
      nj.pose({ bend: 0.12 * am + 1.0 * bo + 0.12 * sen, shLx: -1.25 * am - 0.1 * ok - 2.2 * br + mo - 1.2 * bo - 0.35 * sen, shRx: -1.35 * am - 1.5 * ok - 2.2 * br - mo - 1.2 * bo - 0.35 * sen, elL: -0.5 * am - 1.6 * ok - 0.2 - 1.2 * bo, elR: -0.5 * am - 0.9 * ok - 0.2 - 1.2 * bo, shLz: 0.15 + 0.45 * ok + 0.35 * br + 0.3 * sen, shRz: 0.15 + 0.35 * br + 0.3 * sen, hipL: -1.9 * bo - 1.5 * sen, hipR: -1.9 * bo - 1.5 * sen, hipzL: 0.35 * sen, hipzR: 0.35 * sen, knL: 2.0 * bo + 0.12 * sen, knR: 2.0 * bo + 0.12 * sen, nod: 0.1 * am + 0.5 * bo - 0.05 * sen, look: 0.0, cock: 0.22 * Math.sin((t - TP) * 9) * sen * (1 - 0.6 * seg(t, TP + 0.4, TP + 0.8)), brow: 0.05 * br + 0.03 * sen, blink: Math.max(blinkAt(t, 6) * (1 - bo), 0) });
      nj.userData.ojosFelices(ok); nj.userData.viento(0.3 + 0.6 * bo, t); go.rotation.z = -0.1 - 0.3 * fin; go.position.set(0.05 * fin, 0.43 + 0.05 * fin, 0); go.scale.y = lerp(0.5, 1, seg(t, TS + 0.05, TS + 0.2, E.outBack));
      es.forEach((m, i) => { const w = seg(t, TP + 0.05, TP + 0.2) * (1 - seg(t, T1 - 0.2, T1)), an = t * 5 + (i * PI) / 2; m.visible = w > 0.01; m.scale.setScalar(Math.max(0.01, w)); m.position.set(0.7 + Math.cos(an) * 0.68, 2.02, 5.4 + Math.sin(an) * 0.68); m.rotation.y = an; });
      hu.position.set(0.7, 0, 5.2); hu.userData.poner(clamp((t - TP + 0.12) / 0.7), 1.3, 0.3); he.position.set(0, 0, 3.0 + z * 0.4); he.userData.poner(clamp((t - TV) / 0.8), 1.4, 0.4);
      camaraC(camera, t, [[T0 - 0.1, K[0]], [TK + 0.02, K[1]], [TK + 0.3, K[1]], [TS, K[2]], [TP, K[3]], [T1 + 0.2, K[4]]]);
    },
  };
}
