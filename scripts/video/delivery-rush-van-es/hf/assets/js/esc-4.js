// Escenas 8b (el frenazo), 8c (la puerta sube) y 9 (la fiesta).
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, stage, canvasTex, blinkAt } from "./kit.js";
import { DRC, clienta, caja0, palmera, calco } from "./drf-kit.js";
import { PI, V3, paquete, vivo, parpadea, nave, enrollable, camion, humo, gorrito, confeti, vanCarga, suave, camaraC, camara, cuadro, rebote, luz, letrero, COLOR } from "./van-kit.js";
import { ninjaDR } from "./ninja.js";
import { pareja, regulador } from "./esc-1.js";
import { patio, sombreros } from "./esc-3.js";
import { W, F, S } from "./tiempo.js";

const gorroNinja = () => gorrito({ r: 0.25, h: 0.52, color: "#ffd45a", color2: "#ff7a3d" });
const K0 = 0.2, K1 = 0.155; // la puerta, casi cerrada
const enMov = (nj, t) => { nj.pose({ shLx: -2.9, shRx: -2.9, shLz: 0.3, shRz: 0.3, elL: -0.2, elR: -0.2, nod: -0.85, hipL: 0.15, hipR: 0.1, hipzL: 0.25, hipzR: 0.25, knL: 0.5, knR: 0.3, brow: 0.07 }); };

// ---------- 8b · el frenazo ----------
export function frenazo() {
  const st = patio({ sombra: 10 }), { scene, camera } = st; st.key.position.set(-6, 10, 11);
  const pa = mat("#e8c9a0", { r: 0.9 }), w = 4.4, h = 3.6; scene.add(at(mesh(caja0(9, 7.4, 0.5), pa), -w / 2 - 4.5, 3.7, -0.3), at(mesh(caja0(9, 7.4, 0.5), pa), w / 2 + 4.5, 3.7, -0.3), at(mesh(caja0(w, 7.4 - h, 0.5), pa), 0, h + (7.4 - h) / 2, -0.3));
  const pu = enrollable(w, h); scene.add(pu); const ne = mesh(caja0(w, h, 0.05), luz("#ffcf83", 0.7), false); ne.position.set(0, h / 2, -1.2); scene.add(ne);
  const le = letrero("DORAL", { h: 0.8, borde: COLOR.DORAL, ei: 0.2 }); le.position.set(0, h + 1.2, 0.1); scene.add(le);
  // Sensor: ojo y rayo rojo a la altura del suelo.
  const roj = luz("#ff2a1a", 2), ver = luz("#37e07a", 2), se = at(mesh(G.box(0.2, 0.3, 0.2, 0.05), mat("#1c1c21", { r: 0.6 })), -w / 2 - 0.1, 0.32, 0.36); scene.add(se); const oj = at(mesh(G.sph(0.075, 16), roj, false), -w / 2 - 0.04, 0.34, 0.48), ray = at(mesh(G.cyl(0.018, 0.018, w, 8), roj, false), 0, 0.3, 0.36); ray.rotation.z = PI / 2; scene.add(oj, ray);
  const v = vanCarga(), V = v.userData, g = new THREE.Group(); v.rotation.y = PI; g.add(v); scene.add(g); V.puertas(0);
  const nj = ninjaDR(); g.add(nj); const go = gorroNinja(); scene.add(go); const hs = [-1, 1].map((s) => { const q = humo(24, 8 + s, "#eae2d8"); scene.add(q); return q; });
  const T0 = S.frenazo, TP = T0 + 0.36, TG = TP - 0.04, TB = TG + 0.36, TX = TB + 0.2, T1 = S.abre;
  const P = [-10.4, 3.2, 15.4], Q = [1.3, 1.9, 3.5];
  return {
    scene, camera,
    update(t) {
      const kv = clamp((t - T0 + 0.15) / (TP - T0 + 0.15)), z = lerp(17, 5.9, 1 - Math.pow(1 - kv, 1.7)); g.position.set(1.5, 0, z); V.rodar(-z); const din = seg(t, TP - 0.24, TP) * (1 - seg(t, TP, TP + 0.12)) + rebote(t, TP + 0.1, 0.5, 0.35, 20); g.rotation.x = -0.09 * din; g.rotation.z = 0.02 * Math.sin(t * 40) * (1 - kv);
      hs.forEach((q, i) => { q.position.set(1.5 + (i ? 1.15 : -1.15), 0, z + 2.2); q.userData.poner(clamp((t - TP + 0.24) / 0.8), 1.2, 0.4); });
      // El ninja resbala por el techo hasta el parabrisas.
      const ka = seg(t, TP - 0.16, TP + 0.14, E.out); nj.position.set(0, lerp(2.4, 3.32, ka) + 0.35 * Math.sin(PI * ka), lerp(4.6, 1.2, ka)); nj.rotation.set(-PI / 2 + 0.12, 0, 0); nj.rotation.order = "YXZ"; nj.rotation.y = 0; nj.position.y -= 0; enMov(nj, t); nj.userData.viento(0.6, t);
      // El gorrito vuela, rebota y pasa por debajo de la puerta.
      const a = clamp((t - TG) / (TB - TG)), b2 = clamp((t - TB) / (TX - TB)), c = clamp((t - TX) / 0.3); const hp = b2 <= 0 ? V3(lerp(1.5, 0.35, a), lerp(3.6, 0.27, a) + 2.4 * a * (1 - a), lerp(3.6, 1.55, a)) : V3(lerp(0.35, 0.05, b2), 0.27 + 0.5 * b2 * (1 - b2) * (b2 < 1 ? 1 : 0), lerp(1.55, 0.35, b2) - 1.9 * c); if (t < TG) hp.set(1.5, 3.5, z - 2.3); go.position.copy(hp); go.visible = t > TG - 0.05; go.rotation.set(lerp(0, -PI * 2.5, a), 0, b2 * PI * 2 + c * 3);
      const vi = t > TX + 0.02; oj.material = ray.material = vi ? ver : roj; ray.visible = !vi || t < TX + 0.3; oj.scale.setScalar(1 + 0.8 * rebote(t, TX, 0.4, 1, 20) + (vi ? 0.4 : 0));
      pu.userData.abrir(suave(t, [[T0 - 0.1, K0 + 0.05], [TX, K1], [TX + 0.06, K1], [T1 + 0.2, K1 + 0.12]]));
      camaraC(camera, t, [[T0 - 0.1, { P, T: Q }], [TP, { P: [-9.6, 2.7, 14.2], T: [1.15, 1.85, 3.3] }], [TB + 0.05, { P: [-1.8, 0.95, 7.4], T: [0.2, 0.85, 0.4] }], [T1 + 0.2, { P: [-0.8, 0.5, 3.9], T: [0, 0.5, -0.4] }]]);
      camera.position.y += 0.05 * Math.sin(t * 70) * (seg(t, TP - 0.05, TP) * (1 - seg(t, TP, TP + 0.22)));
    },
  };
}

// ---------- 8c · la puerta sube ----------
export function abre() {
  const st = stage({ top: "#ffb27c", bottom: "#ffe7c2", hemiTop: "#ffe2c2", hemiBottom: "#4a4a58", hemi: 0.75, key: 2.6, keyColor: "#ffd9a4", keyPos: [1.5, 7, -17], rim: 1.2, rimColor: "#9ab8ff", rimPos: [-4, 6, 7], shadowSize: 9, fov: 50 });
  st.key.target.position.set(0, 0, -3.5); st.key.shadow.camera.far = 40;
  const { scene, camera } = st, n = nave(scene, { ancho: 11, pw: 4.6, ph: 5.0 }); n.userData.lamparas(0.15);
  const su = mesh(new THREE.PlaneGeometry(60, 40), mat("#b7a596", { r: 0.95 }), false); su.rotation.x = -PI / 2; su.position.set(0, -0.02, -27); scene.add(su); const ci = mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ color: "#ffd9a6" }), false); ci.position.set(0, 10, -40); scene.add(ci); for (const x of [-7, 5.2]) { const p = palmera({ alto: 6.4, semilla: 5 + x }); p.position.set(x, 0, -23); scene.add(p); }
  const v = vanCarga(), V = v.userData; v.position.set(0.9, 0, -12.2); scene.add(v); const nj = ninjaDR(); nj.position.set(0.9, 3.28, -11.7); scene.add(nj);
  const rosa = clienta({ camisa: "turquesa" }); rosa.position.set(-0.75, 0, -3.3); rosa.rotation.y = PI; scene.add(rosa);
  const g1 = gorrito({ r: 0.24, h: 0.55, color: "#39b5b0" }); g1.position.set(0.02, 0.98, -0.5); g1.rotation.set(-0.3, 0, 0.35); rosa.add(g1); const go = gorroNinja(); scene.add(go);
  const li = new THREE.PointLight("#ffd18a", 0, 16, 1.2); li.position.set(0, 2.2, -7.6); scene.add(li); const T0 = S.abre, T1 = S.fiesta, luzs = regulador(st);
  const K = [{ z: -3.3, y0: 0, px0: 1310, y1: 3.3, px1: 560, x: -0.4, px: 500, alto: 1.5, ang: 0.16 }, { z: -3.3, y0: 0, px0: 1315, y1: 3.3, px1: 520, x: -0.4, px: 510, alto: 1.7, ang: 0.04 }].map(cuadro);
  return {
    scene, camera,
    update(t) {
      const k = suave(t, [[T0 - 0.1, K1], [T0 + 0.15, K1 + 0.06], [T0 + 0.95, 1], [T1, 1]]), l = clamp((k - K1) / (1 - K1)); n.userData.puerta.abrir(k); luzs(lerp(0.4, 1, l), 0.35); li.intensity = 6 + 34 * l;
      const kg = seg(t, T0 - 0.15, T0 + 0.42, E.out); go.position.set(lerp(0.1, 0.35, kg), 0.27, lerp(-6.6, -2.9, kg)); go.rotation.set(-PI / 2, 0, lerp(-7, 0.4, kg)); go.rotation.order = "YXZ"; go.rotation.y = lerp(5, 0.5, kg);
      const ve = seg(t, T0 + 0.05, T0 + 0.25), al = seg(t, T0 + 0.5, T0 + 0.75), sa = al * Math.abs(Math.sin((t - T0 - 0.5) * 8)) * 0.14;
      rosa.position.y = sa; rosa.pose({ shLx: 0.62, shRx: 0.72, shLz: 0.02, shRz: 0.02, elL: -0.8, elR: -0.8, nod: lerp(0.05, 0.42, ve) * (1 - al) - 0.18 * al, look: 0.18 * ve * (1 - al) - 0.1 * al, side: 0.05 * Math.sin(t * 6) * al });
      V.rodar(0); V.interior(1); const p = seg(t, T0 + 0.35, T0 + 0.6, E.outBack); nj.pose({ y: 0.03 * Math.abs(Math.sin(t * 8)), shRx: -2.7 * p, shRz: 0.35 + 0.3 * Math.sin(t * 13), elR: -0.35, shLx: -0.1, shLz: 0.5, elL: -1.5, brow: 0.04, blink: blinkAt(t, 2) }); nj.userData.ojosFelices(p); nj.userData.viento(0.4, t);
      camaraC(camera, t, [[T0 - 0.1, K[0]], [T1 + 0.2, K[1]]]);
    },
  };
}

// ---------- 9 · la fiesta ----------
export function fiesta() {
  const st = stage({ top: "#ff9d6a", bottom: "#ffe2b4", hemiTop: "#ffeeda", hemiBottom: "#5b6a7a", hemi: 0.95, key: 2.5, keyColor: "#ffe6c6", keyPos: [2.6, 8.8, 9], rim: 1.9, rimColor: "#ffb27a", rimPos: [2, 5, -8], shadowSize: 8, fov: 50 });
  const { scene, camera } = st; scene.add(camera); const n = nave(scene, { ancho: 14, px: 2.0, pw: 4.4, ph: 4.4 }); n.userData.puerta.abrir(1);
  const su = mesh(new THREE.PlaneGeometry(70, 40), mat("#8d8790", { r: 0.95 }), false); su.rotation.x = -PI / 2; su.position.set(0, -0.03, -27); scene.add(su);
  const [a, b] = pareja(), A = a.userData, B = b.userData; a.position.set(-0.15, 0, 0.1); b.position.set(0.66, 0, 1.6); a.rotation.y = 0.04; b.rotation.y = -0.1; scene.add(a, b); sombreros(a, b);
  const rosa = clienta({ camisa: "turquesa" }); rosa.position.set(-1.55, 0, 0.5); rosa.rotation.y = 0.22; scene.add(rosa); const gr = gorrito({ r: 0.25, h: 0.55, color: "#39b5b0" }); scene.add(gr);
  const nj = ninjaDR(); nj.position.set(1.48, 0, 0.45); nj.rotation.y = -0.22; scene.add(nj); const gn = gorroNinja(); gn.position.set(0, 0.43, 0); nj.userData.head.add(gn);
  // Los demás paquetes, sobre cajas.
  const cj = mat("#a9784a", { r: 0.9 }), cs = ["#ff7a3d", "#39b5b0", "#ffd45a", "#e4571f"], otros = [[-2.35, 1.35, -1.9, 1.0, 0.86], [-1.15, 1.75, -2.3, 1.05, 0.95], [0.1, 1.75, -2.4, 0.95, 0.85], [1.25, 1.35, -2.1, 0.9, 0.8], [2.35, 1.0, -1.7, 0.95, 0.9], [-1.75, 2.9, -2.9, 0.8, 0.72], [-0.45, 3.05, -3.0, 0.85, 0.74]].map(([x, y, z, w, h], i) => {
    const p = paquete({ w, h, d: 0.8, ojo: 0.19, tono: ["#cf9a62", "#dcae78", "#c08a55"][i % 3], sello: ["FRÁGIL", "HOY", "ARRIBA"][i % 3] }); p.position.set(x, y, z); scene.add(p); scene.add(at(mesh(G.box(1.22, y - 0.01, 1.05, 0.04), cj), x, y / 2, z)); const g = gorrito({ r: 0.19, h: 0.42, color: cs[i % 4], color2: i % 2 ? "#ffffff" : "#fff1d6" }); p.userData.gorro.add(g); return { p, g, i, y };
  });
  const cm = camion(), cg = new THREE.Group(); cg.add(cm); scene.add(cg); const gc = gorrito({ r: 0.5, h: 1.0, color: "#ffd45a", color2: "#3c78b4" }); gc.position.set(0, 3.05, 2.8); cm.add(gc);
  const co = confeti(150, 8), c2 = confeti(120, 21); co.position.set(-1.4, 1.6, 0.6); c2.position.set(1.4, 1.6, 0.6); scene.add(co, c2);
  // La foto: marco blanco pegado a la cámara.
  const hud = new THREE.Group(); hud.scale.setScalar(1 / 3); camera.add(hud); const fo = new THREE.Group(); hud.add(fo); const px = (v) => v / 343, bl = new THREE.MeshStandardMaterial({ color: "#fffdf6", emissive: "#fff6e6", emissiveIntensity: 0.35, roughness: 0.8 });
  const X0 = 96, X1 = 944, Y0 = 388, Y1 = 1312, B0 = 34, B2 = 128, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2; const ba = (x0, y0, x1, y1) => fo.add(at(mesh(caja0(px(x1 - x0), px(y1 - y0), 0.03), bl, false), px((x0 + x1) / 2 - cx), px(cy - (y0 + y1) / 2), 0)); ba(X0, Y0, X1, Y0 + B0); ba(X0, Y0, X0 + B0, Y1); ba(X1 - B0, Y0, X1, Y1); ba(X0, Y1 - B2, X1, Y1);
  const tx = canvasTex(1024, 150, (c, w, h) => { c.fillStyle = "#17171a"; c.font = "700 92px Poppins"; c.textAlign = "center"; c.textBaseline = "middle"; const s = "RECIBIÓ: ROSA"; c.fillText(s, w / 2 - 50, h / 2 + 6); const q = c.measureText(s).width / 2; c.strokeStyle = "#1fa855"; c.lineWidth = 16; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(w / 2 + q - 10, 78); c.lineTo(w / 2 + q + 20, 108); c.lineTo(w / 2 + q + 76, 40); c.stroke(); }); const le = new THREE.Mesh(new THREE.PlaneGeometry(px(780), px(780 * 150 / 1024)), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); le.position.set(0, px(cy - (Y1 - B2 / 2 - 4)), 0.02); fo.add(le);
  const T0 = S.fiesta, TL = T0 + 0.52, TR = W(10, 2) - 0.5, TF = W(10, 4) + 0.1, TC = W(10, 5) - 0.35, T1 = S.cierre, luzs = regulador(st);
  const K = [{ z: 0.8, y0: 0.4, px0: 1260, y1: 3.1, px1: 520, x: 0, px: 540, alto: 1.6, ang: -0.08 }, { z: 0.8, y0: 0, px0: 1290, y1: 3.5, px1: 500, x: 0, px: 530, alto: 1.7, ang: -0.03 }, { z: 0.8, y0: 0, px0: 1235, y1: 3.9, px1: 470, x: 0.05, px: 520, alto: 2.9, ang: 0.02 }, { z: 0.8, y0: 0, px0: 1165, y1: 3.9, px1: 480, x: 0.05, px: 520, alto: 3.1, ang: 0.03 }].map(cuadro);
  const cab = V3();
  return {
    scene, camera,
    update(t) {
      const l = seg(t, TL, TL + 0.1), osc = 1 - l; luzs(lerp(0.02, 1, l), 0.1); n.userData.lamparas(l);
      const br = Math.abs(Math.sin((t - TL) * 7.5));
      const vi = (p, s, y0) => { const U = p.userData, j = l * (0.16 * Math.abs(Math.sin((t - TL) * 7.5 + s))) * (1 - 0.5 * seg(t, TF, TF + 0.3)); p.position.y = y0 + j; vivo(p, t, s); U.ojosLuz(0.95 * osc); U.animo(l); U.solapa(1, lerp(0.15, 1.9 + 0.35 * Math.sin(t * 12 + s), l)); U.solapa(-1, lerp(0.15, 1.9 + 0.35 * Math.sin(t * 12 + s + 1), l)); U.mirar(0.3 * Math.sin(t * 2 + s) * osc, 0.05 - 0.12 * l); U.parpado(parpadea(t, [T0 + 0.12 + 0.05 * (s % 4), T0 + 0.36, TF - 0.5 + 0.13 * s], 0.13)); U.tapar(0, 0.1); };
      vi(a, 0, 0); vi(b, 1, 0); otros.forEach(({ p, g, i, y }) => { vi(p, i + 2, y); const k = seg(t, TL + 0.04 * i, TL + 0.04 * i + 0.24, E.outBack); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
      // Rosa saca el suyo de la espalda y se lo pone.
      const s1 = seg(t, TR, TR + 0.3, E.inOut), s2 = seg(t, TR + 0.3, TR + 0.55, E.inOut), li = seg(t, TR + 0.6, TR + 0.85, E.outBack), h = s1 * (1 - li);
      rosa.position.y = 0.1 * br * li; rosa.pose({ shRx: lerp(0.6, -0.3, s1) - 2.4 * li, shLx: lerp(0.7, -2.55, s1) - 0.2 * li, shRz: 0.12 + 0.35 * li, shLz: lerp(0.02, 0.3 - 0.2 * s2, s1) + 0.35 * li, elR: lerp(-0.8, -0.4, s1), elL: lerp(-0.8, -0.85 - 0.3 * s2, s1) + 0.6 * li, nod: -0.05, look: 0.1 * Math.sin(t * 4) * l, brow: 0.05 * l, smile: lerp(0.8, 1.25, l), smileW: 1 + 0.2 * l, blink: blinkAt(t, 3) }); rosa.updateMatrixWorld(true);
      rosa.userData.head.localToWorld(cab.set(0, 0.5, -0.02)); const q = rosa.userData.arms[-1].hand.getWorldPosition(V3()); q.y += 0.02 + 0.08 * s1; q.z += 0.08 * s1; q.lerp(cab, s2); gr.position.copy(q); gr.rotation.set(0, 0, lerp(0.7, 0.06, Math.max(s1 * 0.6, s2))); gr.visible = true;
      nj.position.y = 0.1 * Math.abs(Math.sin((t - TL) * 7.5 + 0.8)) * l; const ju = lerp(0, 1, l); nj.pose({ shLx: -2.6 * ju, shRx: -0.1, shLz: 0.3 + 0.15 * Math.sin(t * 11), shRz: 0.5, elL: -0.35, elR: -1.5, look: -0.1, nod: -0.05, brow: 0.03, blink: blinkAt(t, 5) }); nj.userData.ojosFelices(ju); nj.userData.viento(0.35, t);
      co.userData.poner(t - TL, 2.3); c2.userData.poner(t - TL - 0.12, 2.3);
      // El camión del principio se asoma por la puerta de atrás.
      const kc = seg(t, TC, TC + 0.5, E.outBack); cg.visible = true; cm.position.set(lerp(6.6, 2.5, kc), 0, -10.4); cm.rotation.z = lerp(-0.12, 0.05, kc) + 0.03 * Math.sin(t * 8) * kc; cm.userData.luces(0.5 + 0.5 * seg(t, TC + 0.5, TC + 0.6)); cm.userData.rodar(kc * 6);
      const kf = seg(t, TF, TF + 0.3, E.out); fo.visible = kf > 0.001; fo.position.set(px(cx - 540), px(960 - cy) + (1 - kf) * 5.2, -6); fo.rotation.z = lerp(0.3, -0.025, kf) + rebote(t, TF + 0.28, 0.5, 0.035, 22); fo.scale.setScalar(1 + rebote(t, TF + 0.28, 0.4, 0.05, 24));
      camaraC(camera, t, [[T0 - 0.1, K[0]], [TL, K[1]], [TF, K[2]], [TF + 0.35, K[3]], [T1 + 0.2, K[3]]]);
    },
  };
}
