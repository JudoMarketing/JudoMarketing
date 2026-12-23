// Escenas del mapa: 3 (Rosa a cinco millas), 6 (la cuenta) y 8 (la carrera).
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, stage, canvasTex, blinkAt, roundRect } from "./kit.js";
import { DRC, clienta, matTex, calco } from "./drf-kit.js";
import { PI, V3, mapa, mini, letrero, enMapa, curva, tubo, RUTA, RUTA_H, SUELO, COLOR, paquete, vivo, parpadea, regalo, gorrito, vanCarga, camion, suave, camara, cuadro, rebote, luz } from "./van-kit.js";
import { ninjaDR } from "./ninja.js";
import { GR, PE, pareja } from "./esc-1.js";
import { W, F, S } from "./tiempo.js";

const M = enMapa("MEDLEY", SUELO), D = enMapa("DORAL", SUELO), H = enMapa("HIALEAH", SUELO);
const NAR = () => luz("#ff6a1c", 1.25);
function noche() {
  const st = stage({ top: "#0b1534", bottom: "#29406e", hemiTop: "#dfe8ff", hemiBottom: "#3a4664", hemi: 1.0, key: 2.5, keyColor: "#ffe6c0", keyPos: [3, 22, 12], rim: 1.2, rimColor: "#86a8ff", rimPos: [-8, 9, -9], shadowSize: 15, fov: 50 });
  st.key.target.position.set(-2, 0, 2); st.key.position.set(4, 22, 14); st.key.shadow.camera.far = 60;
  mapa(st.scene, { rutas: [RUTA, RUTA_H] }); return st;
}
const cartel = (n, h = 1.0) => letrero(n, { h, fondo: "#fffdf8", borde: COLOR[n], ei: 0.35 });
// Pone un vehículo en el punto k de una curva, con desvío lateral (carril).
const _t = V3(), _p = V3();
function enRuta(o, c, k, lado = 0) { c.getPointAt(clamp(k), _p); c.getTangentAt(clamp(k), _t); const l = Math.hypot(_t.x, _t.z); o.position.set(_p.x - (_t.z / l) * lado, _p.y - 0.09, _p.z + (_t.x / l) * lado); o.rotation.y = Math.atan2(_t.x, _t.z); return _p; }

// ---------- 3 · Rosa a cinco millas ----------
export function mapaRosa() {
  const st = noche(), { scene, camera } = st, T0 = S.mapa, T1 = S.ninja;
  // El warehouse de Medley, con los dos y el regalo adentro.
  const wm = mini({ color: "#dfeef0", techo: "#2f8f9d" }); wm.position.copy(M); wm.userData.puerta.abrir(0); scene.add(wm);
  const [a, b] = pareja(); for (const [p, x, z] of [[a, -0.42, 0.05], [b, 0.52, 0.12]]) { p.scale.setScalar(0.4); p.position.set(x, 0.55, z); wm.add(p); }
  // Tarima baja: así los dos se asoman por encima de la pared de enfrente.
  wm.add(at(mesh(G.box(1.9, 0.5, 0.75, 0.04), mat("#b98350", { r: 0.8 })), 0.05, 0.3, 0.08));
  a.userData.gorro.add(gorrito({ r: 0.3, h: 0.66 })); b.userData.gorro.add(gorrito({ r: 0.19, h: 0.42, color: "#39b5b0" }));
  const re = regalo(0.95); re.scale.setScalar(0.4); re.position.set(0.95, 0.05, 0.62); wm.add(re);
  const sm = cartel("MEDLEY", 1.5); sm.position.set(M.x + 5.4, 1.6, M.z - 0.4); sm.rotation.x = -0.75; scene.add(sm);
  // El de Rosa, en Doral.
  const wd = mini({ color: "#ffe3c4", techo: "#c8512a", W: 3.0, H: 1.95, D: 2.2 }); wd.position.copy(D); scene.add(wd);
  const li = new THREE.PointLight("#ffd48a", 7, 5, 1.4); li.position.set(0, 0.95, 0); wd.add(li);
  const sd = cartel("DORAL", 0.62); sd.position.set(D.x, SUELO + 2.36, D.z + 1.0); sd.rotation.x = -0.35; scene.add(sd);
  const rosa = clienta({ camisa: "turquesa" }); rosa.scale.setScalar(0.6); rosa.position.set(D.x - 0.1, SUELO + 0.03, D.z + 1.95); scene.add(rosa);
  const go = gorrito({ r: 0.24, h: 0.55, color: "#ffd45a", color2: "#ff7a3d" }); go.position.set(-0.42, 0.92, -0.42); go.rotation.set(-0.2, 0, 0.75); rosa.add(go);
  const c = curva(RUTA), ln = tubo(c, 0.2, NAR()); scene.add(ln);
  const tc = W(3, 4), ty = W(3, 6), RA = cuadro({ z: D.z + 1.9, y0: SUELO, px0: 1300, y1: 2.72, px1: 590, x: D.x, px: 540, alto: 2.3, ang: 0.12 }), RB = cuadro({ z: D.z + 1.9, y0: SUELO, px0: 1318, y1: 2.72, px1: 548, x: D.x, px: 540, alto: 1.7, ang: 0.02 });
  return {
    scene, camera,
    update(t) {
      wm.userData.techo(seg(t, T0 - 0.05, T0 + 0.4, E.out)); vivo(a, t); vivo(b, t, 1);
      a.userData.mirar(0.1, 0.9); b.userData.mirar(-0.2, 0.9); a.userData.solapa(1, 0.5 + 0.2 * Math.sin(t * 11)); b.userData.solapa(-1, 1.6 + 0.3 * Math.sin(t * 13)); a.userData.animo(-0.4); b.userData.animo(-0.4);
      const k = seg(t, W(3, 1), tc + 0.35, E.inOut); ln.userData.tramo(0, k);
      const ab = suave(t, [[T0, 0.97], [ty - 0.35, 0.97], [T1 + 0.1, 0.42]]); wd.userData.puerta.abrir(ab);
      const su = seg(t, ty + 0.25, ty + 0.55);
      rosa.rotation.y = 0.72; rosa.pose({ y: Math.abs(Math.sin(t * 5)) * 0.02, shLx: 0.62, shRx: 0.75, shLz: 0.12, shRz: -0.12, elL: -0.75, elR: -0.7, look: lerp(-0.6, 0.75, su), nod: lerp(-0.1, -0.15, su), brow: 0.05 * su, side: 0.05 * Math.sin(t * 5), smile: lerp(1, 0.6, su), blink: blinkAt(t, 5) });
      camara(camera, t,
        [[T0 - 0.1, [M.x + 0.2, 3.9, M.z + 3.0]], [T0 + 0.35, [M.x + 0.2, 4.6, M.z + 3.4]], [tc - 0.1, [-2.0, 29.5, 18.8]], [tc + 0.45, [-2.0, 31, 19.8]], [ty - 0.15, RA.P], [T1 + 0.2, RB.P]],
        [[T0 - 0.1, [M.x + 0.05, 0.45, M.z]], [T0 + 0.35, [M.x + 0.05, 0.4, M.z]], [tc - 0.1, [-2.0, 0, 3.9]], [tc + 0.45, [-2.0, 0, 3.9]], [ty - 0.15, RA.T], [T1 + 0.2, RB.T]]);
    },
  };
}

// ---------- 6 · la cuenta ----------
// La ruta deja un «$6» por milla; la línea se levanta y se vuelve el marco de la cuenta.
export function cuenta() {
  const st = noche(), { scene, camera } = st, T0 = S.cuenta; scene.add(camera);
  const wm = mini({ color: "#dfeef0", techo: "#2f8f9d" }), wd = mini({ color: "#ffe3c4", techo: "#c8512a", W: 2.9, H: 1.75, D: 2.2 }); wm.position.copy(M); wd.position.copy(D); wm.userData.puerta.abrir(0.9); wd.userData.puerta.abrir(0.5); wm.userData.techo(0); scene.add(wm, wd);
  const sm = cartel("MEDLEY", 1.4), sd = cartel("DORAL", 1.4); sm.position.set(M.x + 5.2, 1.6, M.z - 0.6); sd.position.set(D.x + 4.6, 1.2, D.z - 1.6); for (const s of [sm, sd]) { s.rotation.x = -0.85; scene.add(s); }
  const c = curva(RUTA), van = vanCarga(); van.scale.setScalar(0.5); scene.add(van);
  const mon = [0, 1, 2, 3, 4].map((i) => {
    const g = new THREE.Group(), d = mesh(G.cyl(0.95, 0.95, 0.16, 40), mat("#ff7a3d", { r: 0.5 })); d.rotation.x = PI / 2; g.add(d);
    const tx = canvasTex(256, 256, (x) => { x.fillStyle = "#17171a"; x.font = "700 150px Poppins"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("$6", 128, 136); }); const q = calco(tx, 1.7, 1.7); q.position.z = 0.085; g.add(q); g.rotation.x = -0.95; scene.add(g); return g;
  });
  // Todo lo de la cuenta va pegado a la cámara (z = -6): 1 unidad = 343 px.
  const hud = new THREE.Group(); camera.add(hud); const PX = (x, y, z = -6) => V3((x - 540) / 343, (960 - y) / 343, z);
  const caja = { x0: 356, x1: 936, y0: 396, y1: 852 }, pap = new THREE.Group(); hud.add(pap); pap.position.copy(PX((caja.x0 + caja.x1) / 2, (caja.y0 + caja.y1) / 2, -6.05));
  const pw = (caja.x1 - caja.x0) / 343, ph = (caja.y1 - caja.y0) / 343; pap.add(mesh(G.box(pw, ph, 0.05, 0.02), mat("#fffaf0", { r: 0.85 }), false));
  const fila = (i, d) => {
    const tx = canvasTex(1100, 200, (x, w, h) => { x.fillStyle = "#17171a"; x.textBaseline = "middle"; x.font = "700 118px Poppins"; x.textAlign = "left"; x.fillText(d[0], 30, h / 2 + 6); x.textAlign = "right"; x.fillStyle = "#c8431a"; x.fillText(d[1], w - 30, h / 2 + 6); x.fillStyle = "rgba(23,23,26,.18)"; x.fillRect(30, h - 8, w - 60, 5); });
    const q = calco(tx, pw * 0.92, (pw * 0.92 * 200) / 1100), g = new THREE.Group(); g.add(q); g.position.set(0, ph / 2 - 0.18 - i * 0.268, 0.045); pap.add(g); return g;
  };
  const fs = [["5 millas", "$30"], ["+ carga", "$10"], ["+ descarga", "$10"]].map((d, i) => fila(i, d));
  const tot = letrero("DESDE $50", { h: 0.4, w: pw * 0.96, fondo: "#ff7a3d", color: "#17171a", ei: 0.4 }); hud.add(tot); const pt = PX((caja.x0 + caja.x1) / 2, 806, -5.0);
  const a = paquete({ ...GR, etiqueta: ["PARA:", "ROSA"] }), A = a.userData; a.scale.setScalar(0.58); hud.add(a);
  const b = paquete({ ...PE, tono: "#dcae78" }), B = b.userData; b.scale.setScalar(0.6); hud.add(b);
  A.gorro.add(gorrito({ r: 0.26, h: 0.52 })); B.gorro.add(gorrito({ r: 0.19, h: 0.4, color: "#39b5b0" }));
  const N = 90, ml = NAR(), lin = new THREE.Mesh(new THREE.BufferGeometry(), ml); hud.add(lin); lin.frustumCulled = false;
  const marco = (k) => { const w = caja.x1 - caja.x0, h = caja.y1 - caja.y0, L = 2 * (w + h); let s = k * L; if (s < h) return PX(caja.x1, caja.y0 + s, -5.99); s -= h; if (s < w) return PX(caja.x1 - s, caja.y1, -5.99); s -= w; if (s < h) return PX(caja.x0, caja.y1 - s, -5.99); s -= h; return PX(caja.x0 + s, caja.y0, -5.99); };
  const tv = W(6, 4) + 0.15, tl = W(6, 5) - 0.12, t30 = W(6, 7) - 0.05, tca = W(6, 9), tde = W(6, 11), tt = W(6, 13) - 0.18;
  return {
    scene, camera,
    update(t) {
      const kv = suave(t, [[T0 - 0.1, 0.02], [tv, 0.96], [tv + 0.3, 0.97]]), p = enRuta(van, c, kv, 0); van.userData.rodar(kv * 40);
      mon.forEach((g, i) => { const u = 0.1 + i * 0.2, ti = lerp(T0, tv, (u - 0.02) / 0.94) + 0.06, k = seg(t, ti, ti + 0.22, E.outBack), v = seg(t, tl + 0.05 + i * 0.03, tl + 0.3 + i * 0.03, E.in); const q = c.getPointAt(u); g.visible = k > 0.01 && v < 0.99; g.scale.setScalar(Math.max(0.01, k * (1 - v))); g.position.set(q.x, 1.15 + 0.25 * Math.sin(PI * clamp((t - ti) / 0.4)), q.z); });
      const cs = [[[T0 - 0.1, [-3.0, 28.5, 18.3]], [tl, [-3.0, 27, 17.5]], [tt + 1.6, [-3.2, 29, 19]]], [[T0 - 0.1, [-3.0, 0, 3.7]], [tl, [-3.0, 0, 3.7]], [tt + 1.6, [-3.2, 0, 4.0]]]];
      camara(camera, t, cs[0], cs[1]); camera.updateMatrixWorld(true);
      // La línea: de la ruta al marco.
      const kl = seg(t, tl, tl + 0.5, E.inOut), pts = [];
      for (let i = 0; i <= N; i++) { const u = i / N, q = camera.worldToLocal(c.getPointAt(u * clamp(kv + 0.02)).clone()); q.lerp(marco(u), kl); q.y += Math.sin(u * PI) * 0.35 * Math.sin(kl * PI); pts.push(q); }
      const cu = new THREE.CatmullRomCurve3(pts); cu.getPointAt = cu.getPoint; cu.getTangentAt = cu.getTangent; lin.geometry.dispose(); lin.geometry = new THREE.TubeGeometry(cu, 220, lerp(0.09, 0.026, kl), 8, false); ml.emissiveIntensity = lerp(1.25, 0.7, kl);
      const kp = seg(t, tl + 0.42, tl + 0.62, E.out); pap.visible = kp > 0.01; pap.scale.set(1, Math.max(0.01, kp), 1);
      [t30, tca, tde].forEach((ti, i) => { const k = seg(t, ti, ti + 0.24, E.outBack); fs[i].visible = k > 0.01; fs[i].scale.setScalar(Math.max(0.01, k)); });
      const kt = clamp((t - tt) / 0.24); tot.visible = kt > 0; tot.position.set(pt.x, lerp(pt.y + 2.6, pt.y, kt * kt), pt.z); tot.rotation.z = lerp(0.3, -0.02, kt) + rebote(t, tt + 0.24, 0.5, 0.06, 26); const ap = rebote(t, tt + 0.24, 0.4, 0.12, 26); tot.scale.set((1 + ap) * 0.847, (1 - ap) * 0.847, 0.847);
      // Los dos suben desde abajo.
      const su = seg(t, tl + 0.15, tl + 0.55, E.outBack); const pa = PX(610, lerp(2150, 1312, su), -5.6), pb = PX(250, lerp(2150, 1312, seg(t, tl + 0.25, tl + 0.65, E.outBack)), -5.5); a.position.copy(pa); b.position.copy(pb); a.visible = b.visible = t > tl + 0.1; a.rotation.y = 0.08; b.rotation.y = 0.35;
      vivo(a, t); vivo(b, t, 2);
      const tap = seg(t, tca - 0.05, tca + 0.22, E.out) * (1 - seg(t, tt + 0.42, tt + 0.7, E.inOut)), al = seg(t, tt + 0.5, tt + 0.75), tem = tap * (1 - seg(t, tt + 0.2, tt + 0.4)) * Math.sin(t * 34) * 0.03;
      A.mirar(0.1, 0.95); A.tapar(tap, 0.12); A.animo(lerp(-0.7, 0.8, al)); a.rotation.z = tem; A.solapa(-1, lerp(0.25, 0.9, al * (1 - seg(t, tt + 0.9, tt + 1.2)))); A.solapa(1, lerp(0.25, 0.9, al * (1 - seg(t, tt + 0.9, tt + 1.2)))); A.aplastar(rebote(t, tt + 0.24, 0.35, 0.07, 26)); A.parpado(parpadea(t, [tt + 1.15], 0.16));
      B.mirar(0.75, lerp(0.75, 0.1, al)); B.animo(lerp(-0.3, 0.7, al)); B.solapa(1, 0.4 + 0.9 * al); B.solapa(-1, 0.3); B.tapar(0, 0.15); B.parpado(parpadea(t, [tca + 0.5, tt + 0.85], 0.16));
    },
  };
}

// ---------- 8 · la carrera ----------
export function carrera() {
  const st = noche(), { scene, camera } = st, T0 = S.carrera, T1 = S.frenazo;
  const wm = mini({ color: "#dfeef0", techo: "#2f8f9d" }), wd = mini({ color: "#ffe3c4", techo: "#c8512a", W: 2.9, H: 1.75, D: 2.2 }), wh = mini({ color: "#ece4fa", techo: "#5d47ab" });
  wm.position.copy(M); wd.position.copy(D); wh.position.copy(H); wm.userData.puerta.abrir(1); wh.userData.puerta.abrir(1); wd.userData.puerta.abrir(0.22); wd.rotation.y = PI; scene.add(wm, wd, wh);
  for (const [n, p, dx, dy, dz] of [["MEDLEY", M, 0.1, 2.4, -2.3], ["HIALEAH", H, -1.2, 2.4, -3.6], ["DORAL", D, 0.1, 2.75, 0]]) { const s = cartel(n, 1.15); s.position.set(p.x + dx, dy, p.z + dz); s.rotation.x = -0.42; scene.add(s); }
  const c = curva(RUTA), ch = curva(RUTA_H), cr = curva([[-1.05, -1.25], [-1.9, -0.75], [-3.1, 0.1], [-3.4, 1.4]]), vs = [0, 1, 2].map(() => { const v = vanCarga(); v.scale.setScalar(0.3); scene.add(v); return v; });
  const es = [c, ch, cr].map((q) => { const x = tubo(q, 0.075, NAR()); scene.add(x); return x; });
  const cm = camion(); cm.scale.setScalar(0.27); scene.add(cm);
  // El ninja, colgado de la puerta de atrás de la primera van.
  const nj = ninjaDR(); nj.position.set(0, 2.05, -3.35 - 1.9); nj.rotation.x = 1.32; vs[0].add(nj); const go = gorrito({ r: 0.25, h: 0.5 }); go.position.set(0, 0.44, 0); nj.userData.head.add(go);
  vs[0].userData.interior(1); const P = (k) => c.getPointAt(clamp(k)).clone(), Tg = (k) => c.getTangentAt(clamp(k)).clone();
  return {
    scene, camera,
    update(t) {
      const s = clamp((t - T0) / (T1 - T0), -0.1, 1.1), k = suave(s, [[-0.1, 0.0], [0.25, 0.14], [1.1, 0.93]]), kc = 0.33 + 0.24 * clamp(s, 0, 1.1);
      enRuta(vs[0], c, k, -0.12 * seg(k, 0.3, 0.42)); vs[0].userData.rodar(k * 45); vs[0].rotation.z = 0.05 * Math.sin(t * 19);
      es[0].userData.tramo(k - 0.34, k - 0.045); enRuta(vs[1], ch, 0.04 + 0.8 * s); vs[1].userData.rodar(t * 20); es[1].userData.tramo(0, 0.0 + 0.8 * s); enRuta(vs[2], cr, 0.04 + 0.85 * s); vs[2].userData.rodar(t * 20); es[2].userData.tramo(0, 0.85 * s);
      enRuta(cm, c, kc, 0.95 + 0.7 * seg(s, 0.6, 0.85)); cm.userData.rodar(kc * 40); cm.userData.luces(0.8);
      nj.rotation.x = 1.32 + 0.1 * Math.sin(t * 15); nj.rotation.z = 0.12 * Math.sin(t * 11); nj.pose({ shLx: -3.0, shRx: -3.0, elL: -0.1, elR: -0.1, nod: -0.75, hipL: 0.35 * Math.sin(t * 21), hipR: -0.35 * Math.sin(t * 21), knL: 0.4, knR: 0.4, brow: 0.05 }); nj.userData.viento(1, t);
      // De alto (los tres lugares) a ras, detrás de la van.
      const kk = k, q = P(kk), g = Tg(kk), baj = seg(s, 0.27, 0.6, E.inOut), at0 = [0.5, 31.5 - 2.5 * s, 20.6 - 1.6 * s], lo = [q.x - g.x * 4.4 + g.z * 0.55, SUELO + 1.6, q.z - g.z * 4.4 - g.x * 0.55];
      const t0 = [0.5, 0, 3.4], tl = [q.x + g.x * 1.4, SUELO + 0.35, q.z + g.z * 1.4];
      camera.fov = lerp(50, 56, baj); camera.updateProjectionMatrix(); camera.position.set(...at0.map((v, i) => lerp(v, lo[i], baj))); camera.lookAt(...t0.map((v, i) => lerp(v, tl[i], baj)));
    },
  };
}
