// Escenas del mapa de día: 3 (Rosa a cinco millas) y el final de la 5 (las vanes se reparten).
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, stage, blinkAt } from "./kit.js";
import { clienta } from "./drf-kit.js";
import { PI, V3, luz, mini, letrero, tubo, curva, RUTA, RUTA_H, enMapa, SUELO, vanCarga, suave, camara, cuadro, rebote, alfiler } from "./van-kit.js";
import { mapaDia, CDIA } from "./mapa-dia.js";
import { casa, reloj, miraReloj } from "./barrio.js";
import { grande, chico, vivo } from "./v2-muelle.js";
import { W, F, S } from "./tiempo.js";
const M = enMapa("MEDLEY", SUELO), D = enMapa("DORAL", SUELO), H = enMapa("HIALEAH", SUELO);
// De Medley a Hialeah y de Medley al oeste (inventadas, solo para que se repartan).
const RUTA_N = [[-1.05, -1.25], [-0.45, -0.75], [0.6, -0.62], [1.7, -0.6], [2.3, -1.12]];
const RUTA_O = [[-1.05, -1.25], [-1.5, -0.62], [-2.3, -0.35], [-2.95, 0.1], [-3.05, 0.75]];
function set(rutas) {
  const st = stage({ top: "#8fd0ee", bottom: "#e8f6fb", hemiTop: "#ffffff", hemiBottom: "#cfe0d0", hemi: 1.3, key: 2.7, keyColor: "#ffefd0", keyPos: [3, 22, 12], rim: 0.7, rimColor: "#cfe6ff", rimPos: [-8, 9, -9], shadowSize: 17, fov: 50 });
  st.key.target.position.set(-2, 0, 2); st.key.position.set(-10, 19, 11); st.key.shadow.camera.far = 60; mapaDia(st.scene, { rutas }); return st;
}
const cartel = (scene, n, p, [dx, dy, dz], h = 1.15) => { const s = letrero(n, { h, fondo: "#ffffff", color: "#22303c", borde: CDIA[n].techo, ei: 0.3 }); s.position.set(p.x + dx, dy, p.z + dz); s.rotation.x = -0.8; scene.add(s); return s; };
const _t = V3(), _p = V3();
function enRuta(o, c, k) { c.getPointAt(clamp(k), _p); c.getTangentAt(clamp(k), _t); o.position.set(_p.x, SUELO + 0.05, _p.z); o.rotation.y = Math.atan2(_t.x, _t.z); return _p; }

export function mapaRosa() {
  const st = set([RUTA, RUTA_H]), { scene, camera } = st, T0 = S.mapa, T1 = S.cabe;
  const wm = mini({ color: "#ffffff", techo: CDIA.MEDLEY.techo }); wm.position.copy(M); wm.userData.puerta.abrir(0); scene.add(wm); const a = grande(), b = chico(), A = a.userData, B = b.userData;
  for (const [p, x, z, s] of [[a, -0.42, 0.1, 0.52], [b, 0.62, 0.2, 0.52]]) { p.userData.s = s; p.scale.setScalar(s); p.position.set(x, 0.86, z); wm.add(p); } wm.add(at(mesh(G.box(2.2, 0.84, 1.0, 0.04), mat("#cf9a62", { r: 0.8 })), 0.05, 0.44, 0.1)); A.mirar(0, 0.6); B.mirar(-0.1, 0.8); A.animo(1); B.animo(1);
  const sm = cartel(scene, "MEDLEY", M, [-5.4, 1.2, 0.2], 1.5); const sd = cartel(scene, "DORAL", D, [5.3, 1.2, -1.6], 1.5);
  const wh = mini({ color: "#ffffff", techo: CDIA.HIALEAH.techo }); wh.position.copy(H); scene.add(wh); const sh = cartel(scene, "HIALEAH", H, [-1.6, 1.4, 3.0], 1.2);
  const cs = casa({ pared: "#ffe0b8", px: 0.7 }); cs.scale.setScalar(0.62); cs.position.set(D.x - 0.2, SUELO, D.z - 0.3); scene.add(cs); scene.add(at(mesh(G.box(5.6, 0.05, 4.2, 0.02), mat("#a5d98c", { r: 0.95 })), D.x, SUELO + 0.02, D.z + 1.6), at(mesh(G.box(1.1, 0.06, 3.0, 0.02), mat("#f6ecdd", { r: 0.95 })), D.x + 0.23, SUELO + 0.025, D.z + 2.2)); const rosa = clienta({ camisa: "turquesa" }); rosa.scale.setScalar(0.62); reloj(rosa); rosa.position.set(D.x - 0.45, SUELO + 0.02, D.z + 1.65); scene.add(rosa);
  const ln = tubo(curva(RUTA), 0.2, luz("#ff6a1f", 0.45)); scene.add(ln);
  const tc = W(4, 3), ty = W(4, 5), RA = cuadro({ z: D.z + 1.6, y0: SUELO, px0: 1300, y1: SUELO + 1.42, px1: 690, x: D.x - 0.1, px: 540, alto: 2.2, ang: 0.1 }), RB = cuadro({ z: D.z + 1.6, y0: SUELO, px0: 1305, y1: SUELO + 1.42, px1: 640, x: D.x - 0.15, px: 540, alto: 1.7, ang: 0.02 });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      wm.userData.techo(seg(t, T0 - 0.1, T0 + 0.32, E.out)); A.brazos(0.7 + 0.15 * Math.sin(t * 14)); B.brazos(0.8 + 0.15 * Math.sin(t * 16)); vivo(a, t); vivo(b, t, 1);
      sm.visible = sh.visible = sd.visible = t > tc - 0.27;  { const f = 1 - seg(t, tc + 0.3, tc + 0.48); for (const s of [sm, sh, sd]) { s.scale.setScalar(Math.max(0.001, f)); if (f <= 0) s.visible = false; } } ln.userData.tramo(0, seg(t, W(4, 1) - 0.05, tc, E.inOut)); cs.userData.puerta(0.85);
      // Rosa mira el reloj de la muñeca izquierda y después a la calle.
      const su = seg(t, ty + 0.6, ty + 0.85); rosa.rotation.y = 0.12; miraReloj(rosa, 1 - su, { nod: lerp(0.3, -0.05, su), look: lerp(-0.12, 0.45, su), brow: 0.04 * su, smile: 0.8, blink: blinkAt(t, 5) }, t);
      camara(camera, t, [[T0 - 0.1, [M.x + 0.1, 4.3, M.z + 3.5]], [T0 + 0.25, [M.x + 0.1, 4.8, M.z + 3.8]], [tc - 0.25, [-0.9, 35.5, 27.6]], [tc + 0.2, [-0.9, 35.8, 27.8]], [ty + 0.42, RA.P], [T1 + 0.2, RB.P]], [[T0 - 0.1, [M.x + 0.05, 0.75, M.z]], [T0 + 0.25, [M.x + 0.05, 0.7, M.z]], [tc - 0.25, [-0.9, 0, 3.6]], [tc + 0.2, [-0.9, 0, 3.6]], [ty + 0.42, RA.T], [T1 + 0.2, RB.T]]);
    },
  };
}
export function abanico() {
  const st = set([RUTA, RUTA_N, RUTA_O]), { scene, camera } = st, T0 = S.abanico, T1 = S.nevera;
  for (const [n, p, d] of [["MEDLEY", M, [-5.4, 1.4, 0.1]], ["DORAL", D, [5.3, 1.4, -0.6]], ["HIALEAH", H, [-2.0, 1.1, 5.4]]]) { if (n !== "DORAL") { const w = mini({ color: "#ffffff", techo: CDIA[n].techo }); w.position.copy(p); w.userData.puerta.abrir(1); scene.add(w); } cartel(scene, n, p, d, 1.3); }
  const casita = (x, z, c) => { const q = casa(c); q.scale.setScalar(0.46); q.position.set(x, SUELO, z); scene.add(q); }; casita(D.x, D.z + 0.75, { pared: "#ffe0b8" }); casita(-3.05 * 2.6, 0.75 * 2.6 + 2.2, { pared: "#cfeee2", techo: "#ef8a5a" });
  // Tres vanes, tres destinos: cada una sale sola del warehouse y al llegar cae su alfiler.
  const R = [[RUTA, "#ff6a1f", 0.9], [RUTA_N, "#3f82d8", 0.86], [RUTA_O, "#14a085", 0.9]].map(([r, col, fin], i) => { const c = curva(r), l = tubo(c, 0.18, luz(col, 0.42)), v = vanCarga(), a = alfiler(col, 1.05), f = c.getPointAt(1); a.position.set(f.x + [-1.7, 0, 1.75][i], SUELO + (i === 1 ? 1.5 : 1.0), f.z + (i === 1 ? -0.1 : [1.5, 0, 1.7][i])); v.scale.setScalar(0.5); scene.add(l, v, a); return { c, l, v, al: a, fin, a: T0 + [-0.6, 0.25, 0.6][i], b: T0 + [1.05, 1.3, 1.55][i], len: c.getLength() }; });
  return {
    scene, camera, vig: 0.1, envI: 0.7,
    update(t) {
      for (const r of R) { const k = seg(t, r.a, r.b, E.inOut) * r.fin; r.v.visible = t > r.a; enRuta(r.v, r.c, 0.13 + k * (r.fin - 0.13) / r.fin); r.v.scale.setScalar(0.5 * seg(t, r.a, r.a + 0.27, E.inOut) + 0.001); r.v.userData.rodar((k * r.len) / 0.5); r.v.position.y += 0.02 * Math.abs(Math.sin(t * 16)) * (t < r.b ? 1 : 0); r.l.userData.tramo(0, t > r.a ? 0.13 + k * (r.fin - 0.13) / r.fin : 0); r.al.userData.cae(seg(t, r.b - 0.12, r.b + 0.1, E.in), rebote(t, r.b + 0.1, 0.5, 0.2, 22)); }
      const q = clamp((t - T0) / (T1 - T0)); camara(camera, t, [[0, [-0.9, 35.4 - 1.0 * q, 27.4 - 0.8 * q]]], [[0, [-0.9, 0, 2.75]]]);
    },
  };
}
