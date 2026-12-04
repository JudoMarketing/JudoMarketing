// Escenas 4 y 5: el dojo (14.8 a 22.4 s) y las tiendas contra el gigante (22.4 a 34.6 s).
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, toy, sparkles, dustPuff, shake, blinkAt, text3d, walk, gearGeo, cloud, tienda, torre, tuboLuz } from "./kit.js";
import { logo3d } from "./esc-a.js";
import { decoDojo, decoGigantes } from "./ambientes.js";

function judoka(belt, gi, scale, o = {}) {
  const t = toy({ shirt: gi, pants: gi, shoes: o.feet ?? "#c98f62", belt, gi: belt, hair: o.hair ?? "short", skin: o.skin ?? "#c98f62", skin2: o.skin2 ?? "#b57a4c", hairColor: o.hairColor });
  t.scale.setScalar(scale);
  return t;
}

export async function dojo(ctx) {
  const { scene, camera } = stage({ top: "#1d120c", bottom: "#3b2416", fog: "#2a1a10", fogNear: 12, fogFar: 28, keyColor: "#ffe0b8", key: 2.5, keyPos: [3, 9, 6], rimColor: "#a77bff", rim: 1.5, rimPos: [-5, 4, -4], hemiTop: "#ffd9b0", hemiBottom: "#3a2414", hemi: 0.5, shadowSize: 7 });
  // Tatami: borde claro y área de combate morada (color de la marca).
  const matA = mat("#c9c28a", { r: 0.85 }), matB = mat("#b8b177", { r: 0.85 }), matP = mat("#6c3fd6", { r: 0.75 }), matP2 = mat("#5f35c4", { r: 0.75 });
  for (let i = -5; i <= 5; i++) for (let j = -4; j <= 3; j++) {
    const inside = Math.abs(i) <= 3 && j >= -2 && j <= 1;
    const tm = at(mesh(G.box(0.98, 0.16, 0.98, 0.05), inside ? ((i + j) % 2 ? matP : matP2) : (i + j) % 2 ? matA : matB), i * 1.0, -0.08, j * 1.0 + 0.5);
    scene.add(tm);
  }
  // Paredes de madera con shoji
  const woodM = mat("#7a4a2a", { r: 0.6 }), paperM = new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffcf8f", emissiveIntensity: 0.45, roughness: 0.9 });
  scene.add(at(mesh(G.box(12, 6, 0.3, 0.05), woodM), 0, 3, -3.8));
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const p = at(new THREE.Group(), i * 2.0, 2.3, -3.6); scene.add(p);
    p.add(mesh(G.box(1.6, 2.6, 0.05, 0.02), paperM));
    for (let k = -1; k <= 1; k++) p.add(at(mesh(G.box(0.05, 2.6, 0.08, 0.01), woodM), k * 0.53, 0, 0.03));
    for (let k = -2; k <= 2; k++) p.add(at(mesh(G.box(1.6, 0.05, 0.08, 0.01), woodM), 0, k * 0.52, 0.03));
  }
  // Estandarte con el logo: se desenrolla con el golpe de 15.05 s (en lugar
  // del título 3D: el subtítulo ya dice «Why Judo?»).
  const banPiv = at(new THREE.Group(), 0, 4.55, -3.55); scene.add(banPiv);
  const ban = at(new THREE.Group(), 0, -1.35, 0); banPiv.add(ban);
  ban.add(mesh(G.box(1.5, 2.6, 0.05, 0.02), mat("#2a1d4a", { r: 0.75 })));
  const lg = logo3d(ctx.logo, 1.2); lg.position.z = 0.06; lg.scale.setScalar(0.9); ban.add(lg);
  lg.children.forEach((m) => m.material.color.multiplyScalar(0.8));
  const rod = at(mesh(G.cyl(0.05, 0.05, 1.8, 10), woodM), 0, 0, 0.05); rod.rotation.z = Math.PI / 2; banPiv.add(rod);
  // Piso de madera hasta la cámara (abajo del cuadro no queda vacío).
  scene.add(at(mesh(new THREE.PlaneGeometry(30, 14), mat("#6e4529", { r: 0.7 })), 0, -0.21, 11.5)).children.at(-1).rotation.x = -Math.PI / 2;
  const antes = scene.children.length;
  decoDojo(scene);
  // Los bonsáis van a las esquinas, lejos de los judokas (el 2 dic uno quedaba
  // sobre la mano del grande).
  scene.children.slice(antes).forEach((o) => { if (o.isGroup && Math.abs(Math.abs(o.position.x) - 3.8) < 0.01 && Math.abs(o.position.z + 2.9) < 0.01) o.position.set(Math.sign(o.position.x) * 4.7, 0, -3.1); });

  // Judokas: el pequeño (cinturón morado) y el grande (judogi azul).
  const small = toy({ shirt: "#f4f4f6", pants: "#f4f4f6", shoes: "#c98f62", belt: C.purple, gi: C.purple, hair: "wavy", hairColor: "#231710", skin: "#c98f62", skin2: "#b57a4c" });
  scene.add(small);
  const S = small.userData;
  const BIG = 1.3;
  const bigRoot = new THREE.Group(); scene.add(bigRoot); // en la cadera; gira sobre z al volar
  const big = toy({ shirt: "#2f5fd0", pants: "#2f5fd0", shoes: "#e0b088", belt: "#141414", gi: "#141414", hair: "short", skin: "#e0b088", skin2: "#cf9a72" });
  big.scale.setScalar(BIG); big.rotation.y = -Math.PI / 2; big.position.y = -0.62 * BIG; bigRoot.add(big);
  const B = big.userData;
  // Sombras de contacto bajo los pies (discos oscuros suaves).
  const sombraM = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.35, depthWrite: false });
  const sombra = (r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), sombraM.clone()); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; scene.add(m); return m; };
  const shS = sombra(0.42), shB = sombra(0.62);

  // Anillo, polvo y chispas bajos alrededor de la caída (opacos los cuerpos;
  // nada pasa delante del grande).
  const ring = mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a5ff").multiplyScalar(1.4), transparent: true, depthWrite: false }), false);
  ring.rotation.x = Math.PI / 2; scene.add(ring);
  const dustL = dustPuff(6, "#e8dcc0", 91), dustR = dustPuff(6, "#e8dcc0", 92); scene.add(dustL, dustR);
  const sp = sparkles(14, "#e6d4ff", 0.07, 5); scene.add(sp);
  const arrow = tuboLuz([new THREE.Vector3(1.9, 2.4, -0.2), new THREE.Vector3(0.9, 3.55, -0.3), new THREE.Vector3(-0.6, 3.6, -0.3), new THREE.Vector3(-2.0, 2.4, -0.2), new THREE.Vector3(-2.6, 1.2, -0.1)], C.lilac, 0.035);
  scene.add(arrow);

  // Brazo de dos huesos: lleva la mano al punto T con el codo hacia «pole».
  const V3 = THREE.Vector3, Q = THREE.Quaternion;
  const wp = (o) => o.getWorldPosition(new V3());
  const DOWN = new V3(0, -1, 0);
  function alcanzar(A, T, pole) {
    A.sh.parent.updateWorldMatrix(true, false);
    const Sp = wp(A.sh), Ep = wp(A.el), Hp = wp(A.hand);
    const L1 = Sp.distanceTo(Ep), L2 = Ep.distanceTo(Hp);
    const toT = T.clone().sub(Sp); let d = toT.length();
    d = clamp(d, Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.995);
    const dir = toT.normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const n = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const El = Sp.clone().add(dir.clone().multiplyScalar(a)).add(n.multiplyScalar(h));
    const Hd = Sp.clone().add(dir.clone().multiplyScalar(d));
    const pq = A.sh.parent.getWorldQuaternion(new Q());
    const u = El.clone().sub(Sp).normalize().applyQuaternion(pq.clone().invert());
    A.sh.quaternion.setFromUnitVectors(DOWN, u);
    A.sh.updateWorldMatrix(false, false);
    const sq = A.sh.getWorldQuaternion(new Q());
    const f = Hd.clone().sub(El).normalize().applyQuaternion(sq.invert());
    A.el.quaternion.setFromUnitVectors(DOWN, f);
  }
  // Pies en el piso: altura del cuerpo según las piernas (escala s).
  const ext = (h, k) => 0.3 * Math.cos(h) + 0.25 * Math.cos(h + k);
  const apoyo = (p, s = 1) => (Math.max(ext(p.hipL ?? 0, p.knL ?? 0), ext(p.hipR ?? 0, p.knR ?? 0)) - 0.555) * s;
  // Ajuste fino: baja o sube el muñeco hasta que el pie más bajo toque el piso.
  const caja = new THREE.Box3();
  function plantar(U, mover) {
    let lo = 9;
    for (const s of [-1, 1]) { U.legs[s].knee.updateWorldMatrix(true, true); caja.setFromObject(U.legs[s].knee.children[1]); lo = Math.min(lo, caja.min.y); }
    mover(-lo);
  }

  // Momentos (voz del 4 dic): «Why» 14.94, «judo?» 15.25, «In» 16.06,
  // «biggest» 17.17, «fighter» 17.63, «win» 18.71, «turns» 19.46,
  // «opponent's» 20.13, «momentum» 20.44, «advantage» 21.49, «does» 22.17.
  // Efectos de mezcla.py: golpe 15.05, soplido 15.95 y 19.25, caída 20.83.
  const HY_LAND = 0.45;
  // Esferas que envuelven cada parte del muñeco (para que nadie atraviese a
  // nadie: si se tocan, se separan antes de pintar el cuadro).
  function esferas(U, sc, sinManos) {
    const L = [[U.head, [0, 0.03, 0.02], 0.57], [U.spine, [0, 0.12, 0], 0.36], [U.spine, [0, 0.5, 0], 0.36], [U.hips, [0, -0.02, 0], 0.32]];
    for (const s of [-1, 1]) {
      L.push([U.arms[s].sh, [0, 0, 0], 0.12], [U.arms[s].sh, [0, -0.15, 0], 0.12], [U.arms[s].sh, [0, -0.3, 0], 0.12]);
      if (!sinManos) L.push([U.arms[s].el, [0, -0.14, 0], 0.1], [U.arms[s].hand, [0, 0, 0], 0.115]);
      L.push([U.legs[s].hip, [0, -0.06, 0], 0.15], [U.legs[s].hip, [0, -0.26, 0], 0.15], [U.legs[s].knee, [0, 0, 0], 0.14], [U.legs[s].knee, [0, -0.12, 0], 0.14], [U.legs[s].knee, [0, -0.25, 0.06], 0.14], [U.legs[s].knee, [0, -0.25, 0.18], 0.1]);
    }
    return L.map(([o, c, r]) => ({ o, c: new V3(...c), r: r * sc }));
  }
  const esS = esferas(S, 1, false), esSg = esferas(S, 1, true), esB = esferas(B, BIG, false);
  const _a = new V3(), _b = new V3();
  // Cuánto se meten uno en el otro (>0 = se tocan) y en qué dirección empujar al grande.
  function choque(A, Bs) {
    let worst = -9; const dir = new V3();
    for (const a of A) { a.o.localToWorld(_a.copy(a.c));
      for (const b of Bs) { b.o.localToWorld(_b.copy(b.c)); const d = _a.distanceTo(_b); const pen = a.r + b.r - d; if (pen > worst) { worst = pen; dir.copy(_b).sub(_a).normalize(); } } }
    return { pen: worst, dir };
  }
  const T = { ban: 14.95, bow: 15.15, guard: 16.05, flex: 16.95, run: 17.75, grip: 18.95, turn: 19.2, load: 19.5, land: 20.83, up: 21.05, bow2: 21.75 };
  const SX0 = 0.35, BX0 = 3.0, GRIPX = SX0 + 0.15 + 1.1;
  const v = new V3();

  function update(t) {
    // ---- cámara primero ----
    // Plano general a la altura del pecho: los pies quedan arriba del
    // subtítulo y el vuelo, debajo de los 220 px de arriba.
    const p = key(t, [[14.8, [1.3, 1.11, 8.3]], [16.4, [1.4, 1.11, 8.5], E.inOutSine], [17.8, [1.5, 1.11, 8.6], E.inOutSine], [19.4, [0.8, 1.13, 8.7], E.inOut], [20.85, [-0.75, 1.11, 8.7], E.inOutSine], [22.4, [-0.6, 1.08, 8.0], E.inOut]]);
    const tg = key(t, [[14.8, [1.3, 0.36, 0.6]], [16.4, [1.4, 0.36, 0.6], E.inOutSine], [17.8, [1.5, 0.36, 0.6], E.inOutSine], [19.4, [0.8, 0.38, 0.6], E.inOut], [20.85, [-0.75, 0.36, 0.6], E.inOutSine], [22.4, [-0.6, 0.34, 0.6], E.inOut]]);
    const [sx, sy] = shake(t, T.land, 0.1, 0.5);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(tg[0] + sx * 0.3, tg[1], tg[2]);
    camera.fov = 50;
    camera.updateProjectionMatrix();

    // ---- estandarte ----
    banPiv.scale.y = Math.max(0.02, E.outBounce(clamp((t - T.ban) / 0.42)));
    banPiv.rotation.x = Math.sin(clamp((t - T.ban - 0.3) / 1.2) * Math.PI * 3) * 0.04 * (1 - clamp((t - T.ban - 0.3) / 1.2));

    // ---- el pequeño ----
    const bow = Math.sin(clamp((t - T.bow) / 0.85) * Math.PI);
    const guard = seg(t, T.guard, T.guard + 0.35, E.outBack) * (1 - seg(t, T.grip - 0.25, T.grip));
    const bob = Math.sin(t * 6.2) * 0.02 * guard;
    const reach = seg(t, T.grip - 0.3, T.grip, E.out);
    const turn = seg(t, T.turn, T.load, E.inOut);
    const loadK = seg(t, T.load - 0.1, 19.85, E.out) * (1 - seg(t, 20.55, T.land + 0.25));
    const rise = seg(t, T.up, T.up + 0.45, E.inOut);
    const bow2 = Math.sin(clamp((t - T.bow2) / 0.65) * Math.PI);
    // Avanza al agarrar, retrocede hacia el grande al girar (su espalda contra
    // el vientre del grande) y al final se para y saluda.
    const sx0 = SX0 + 0.15 * seg(t, T.grip - 0.35, T.grip, E.inOut);
    // Grande: dónde está su cadera en x antes de volar.
    const runK = seg(t, T.run, T.grip, (k) => k * k * (2.2 - 1.2 * k)); // arranca, acelera, llega con impulso
    let bx = lerp(BX0, GRIPX, runK);
    bx -= 0.16 * seg(t, T.grip, T.load, E.out); // su impulso lo sigue llevando
    const backX = bx - 0.8; // espalda del pequeño contra su frente
    small.position.x = lerp(sx0, backX, turn) + 0.3 * rise;
    small.rotation.y = lerp(Math.PI / 2, -Math.PI / 2, turn);
    const sp0 = {
      bend: bow * 0.6 + guard * 0.1 + reach * -0.08 + loadK * 0.9 - rise * 0.02 + bow2 * 0.5,
      nod: -guard * 0.08 + bow * 0.2 + loadK * 0.35 + bow2 * 0.25,
      shLx: -guard * 0.9, shRx: -guard * 0.9, shLz: guard * 0.2, shRz: guard * 0.2,
      elL: -0.35 - guard * 0.8, elR: -0.35 - guard * 0.8,
      hipL: -guard * 0.3 - loadK * 0.75 - bow2 * 0.1, hipR: guard * 0.25 - loadK * 0.75 - bow2 * 0.1,
      knL: guard * 0.42 + loadK * 1.2, knR: guard * 0.32 + loadK * 1.2,
      twist: loadK * 0.25,
      blink: blinkAt(t, 1), smile: 1 + seg(t, T.up, T.up + 0.4) * 0.5, brow: -loadK * 0.03 - guard * 0.02,
    };
    sp0.y = 0;
    small.pose(sp0);
    small.position.set(small.position.x, 0, 0.6);
    plantar(S, (dy) => { S.body.position.y = dy + bob; });

    // ---- el grande ----
    const bowB = Math.sin(clamp((t - T.bow - 0.05) / 0.9) * Math.PI);
    const flex = seg(t, T.flex, T.flex + 0.3, E.outBack) * (1 - seg(t, T.run - 0.35, T.run));
    const stomp = Math.sin(clamp((t - T.flex - 0.32) / 0.22) * Math.PI);
    const running = t >= T.run && t < T.grip + 0.1;
    const runPh = (t - T.run) * 1.75;
    const rp = running ? walk(runPh, 1.35) : {};
    const runIn = seg(t, T.run, T.run + 0.3);
    const bp = {
      bend: bowB * 0.55 + runIn * 0.18 * (running ? 1 : 0) - flex * 0.12,
      nod: flex * -0.15 + bowB * 0.2,
      shLz: flex * 1.35 + 0.08, shRz: flex * 1.35 + 0.08, elL: -0.3 - flex * 1.7, elR: -0.3 - flex * 1.7,
      shLx: (rp.shLx ?? 0) * 1.5 - (running ? 0.25 : 0), shRx: (rp.shRx ?? 0) * 1.5 - (running ? 0.25 : 0),
      hipL: (rp.hipL ?? 0) - (running ? 0.18 : 0), hipR: (rp.hipR ?? 0) - (running ? 0.18 : 0),
      knL: (rp.knL ?? 0) * 1.25, knR: (rp.knR ?? 0) * 1.25,
      blink: blinkAt(t, 3), brow: -0.05, smile: 0.7, smileW: 1,
    };
    if (running) { bp.elL = -1.35; bp.elR = -1.35; }
    const flying = t >= T.load;
    // Vuelo: cadera y giro (0 de pie, 4.71 de espaldas en el tatami).
    const xt = backX; // dónde quedó el pequeño
    const hx = key(t, [[T.load, bx], [19.75, xt + 0.2, E.out], [20.05, xt - 0.5, E.inOutSine], [20.35, xt - 1.5, E.inOutSine], [20.6, xt - 2.2, E.inOutSine], [T.land, xt - 2.55, E.out]]);
    const hy = key(t, [[T.load, 0.62 * BIG], [19.75, 1.7, E.out], [20.05, 2.45, E.out], [20.35, 2.45, E.inOutSine], [20.6, 1.5, E.in], [T.land, HY_LAND, E.out]]);
    const th = key(t, [[T.grip, 0], [T.load, 0.25, E.inOut], [19.75, 1.0, E.in], [20.05, 2.0, E.lin], [20.35, 3.4, E.lin], [20.6, 4.3, E.lin], [T.land, 4.71, E.out]]);
    const bounce = t > T.land ? Math.sin(clamp((t - T.land) / 0.25) * Math.PI) * 0.06 : 0;
    if (flying) {
      bigRoot.position.set(hx, hy + bounce, 0.6 - 0.55 * Math.sin(clamp((t - T.load) / (T.land - T.load)) * Math.PI));
      bigRoot.rotation.z = th;
      Object.assign(bp, {
        bend: 0.15 * (1 - seg(t, T.land - 0.1, T.land + 0.1)), nod: t > T.land - 0.15 ? 0.55 : -0.2,
        hipL: -0.3 - 0.9 * Math.sin(clamp((t - T.load) / 1.25) * Math.PI), hipR: -0.15 - 0.8 * Math.sin(clamp((t - T.load) / 1.25) * Math.PI),
        knL: 0.3 + 1.0 * Math.sin(clamp((t - T.load) / 1.25) * Math.PI), knR: 0.2 + 0.9 * Math.sin(clamp((t - T.load) / 1.25) * Math.PI), y: 0,
        // El brazo libre golpea el tatami al caer (ukemi).
        shLx: -0.4, shLz: lerp(0.9, 1.25, seg(t, T.land - 0.15, T.land)), elL: -0.2,
        blink: 0, brow: 0.07, smile: 0.35, smileW: 0.7,
      });
    } else {
      bp.y = 0;
      const lean = running ? 0.12 : -flex * 0.05;
      bigRoot.rotation.z = th + lean;
      bigRoot.position.set(bx, 0.62 * BIG, 0.6);
    }
    big.pose(bp);
    if (!flying) plantar(B, (dy) => { bigRoot.position.y += dy + (running ? Math.abs(Math.sin(runPh * Math.PI * 2)) * 0.06 : 0) + stomp * 0.04; });
    // Nadie atraviesa a nadie: de pie, el grande se queda un poco más atrás;
    // en el aire, pasa un poco más alto; en el piso, el pequeño da el paso.
    for (let it = 0; it < 8; it++) {
      small.updateWorldMatrix(true, true); big.updateWorldMatrix(true, true);
      const c = choque(reach > 0 && t < T.land - 0.2 ? esSg : esS, esB);
      if (c.pen <= -0.01) break;
      const m = c.pen + 0.012;
      if (t < T.load) bigRoot.position.x += m;
      else if (t < T.land - 0.05) bigRoot.position.z -= m * 1.2;
      else small.position.x += m;
    }
    // Y nadie queda bajo el tatami.
    if (flying) { big.updateWorldMatrix(true, true); let lo = 9; for (const e of esB) { e.o.localToWorld(_a.copy(e.c)); lo = Math.min(lo, _a.y - e.r); } if (lo < 0) bigRoot.position.y -= lo; }

    // ---- agarre: manos del pequeño en la solapa y la manga del grande ----
    if (reach > 0 && t < T.land + 0.05) {
      big.updateWorldMatrix(true, true);
      small.updateWorldMatrix(true, true);
      // Solapa: frente del pecho del grande; manga: su antebrazo derecho (el que
      // queda del lado de la mano derecha del pequeño).
      const lap = B.spine.localToWorld(new V3(0.1, 0.42, 0.33));
      const slv = B.arms[1].el.localToWorld(new V3(0.05, -0.08, 0.1));
      const shL = wp(S.arms[-1].sh), shR = wp(S.arms[1].sh);
      const gL = lap.clone().add(shR.clone().sub(lap).normalize().multiplyScalar(0.12));
      const gR = slv.clone().add(shL.clone().sub(slv).normalize().multiplyScalar(0.12));
      const restL = wp(S.arms[-1].hand), restR = wp(S.arms[1].hand);
      const k = reach * (1 - seg(t, T.land - 0.3, T.land + 0.05));
      alcanzar(S.arms[1], restR.lerp(gL, k), new V3(0, -1, -0.4));
      alcanzar(S.arms[-1], restL.lerp(gR, k), new V3(0, -1, 0.4));
    }
    // El grande, mientras lo agarran, estira el brazo de la manga hacia él.
    // ---- sombras de contacto ----
    shS.position.set(small.position.x, 0.006, 0.6); shS.material.opacity = 0.32;
    big.updateWorldMatrix(true, true);
    const bh = wp(B.hips);
    const alto = Math.max(0, bh.y - 0.62 * BIG);
    shB.position.set(bh.x, 0.006, bh.z); shB.scale.setScalar(flying && t < T.land ? clamp(1 - alto * 0.25, 0.4, 1) : 1);
    shB.material.opacity = 0.34 * (flying && t < T.land ? clamp(1 - alto * 0.3, 0.3, 1) : 1);
    if (t >= T.land) { shB.scale.set(2.4, 1, 1); }

    // ---- flecha del impulso, anillo, polvo y chispas ----
    arrow.reveal(seg(t, 19.3, 20.6, E.inOut));
    arrow.children.forEach((m) => { m.material.transparent = true; m.material.opacity = 0.85 * (1 - seg(t, 21.0, 21.5)); });
    const LX = backX - 2.0;
    const ik = clamp((t - T.land) / 0.6);
    ring.visible = t > T.land && ik < 1;
    ring.position.set(LX, 0.03, 0.45); ring.scale.setScalar(0.6 + E.out(ik) * 2.0); ring.material.opacity = 0.6 * (1 - ik);
    dustL.position.set(LX - 1.6, 0.1, 0.35); dustR.position.set(LX + 1.2, 0.1, 0.35);
    dustL.update(clamp((t - T.land) / 0.9), 0.7); dustR.update(clamp((t - T.land) / 0.9), 0.7);
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => {
      const k = clamp((t - T.land - s[3] * 0.1) / 0.6);
      const a = s[0] * Math.PI * 2;
      ps.setXYZ(i, LX + Math.cos(a) * (0.8 + k * 1.2), 0.05 + s[1] * 0.5 * Math.sin(k * Math.PI), 0.45 + Math.sin(a) * (0.3 + k * 0.6) * 0.6 - 0.2);
    });
    ps.needsUpdate = true;
    sp.material.opacity = t > T.land ? 0.8 * (1 - clamp((t - T.land - 0.2) / 0.4)) : 0;
    void v;
  }
  return { scene, camera, update, bloom: 0.4, envI: 0.45 };
}

// ---------- tiendas contra el gigante ----------
// Rehecha el 4 dic (pedido de Junior: «Leverage se ve muy washed y parece un
// pedazo de tierra flotante»): una ciudad de juguete que sigue hasta el
// horizonte, sol de lado con sombras largas y un cielo azul de verdad. Las
// tiendas van sobre una plataforma pegada al rascacielos; la cremallera está
// en la pared del gigante y los engranajes TECH, AI y STRATEGY van montados en
// la plataforma: cuando giran, la plataforma trepa por la cremallera.
function gearLabel(txt, r, o) {
  const tex = canvasTex(512, 512, (g, w) => {
    g.fillStyle = o.bg; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, Math.PI * 2); g.fill();
    g.lineWidth = 14; g.strokeStyle = o.ring; g.stroke();
    g.fillStyle = o.color; g.textAlign = "center"; g.textBaseline = "middle";
    const size = txt.length > 4 ? 92 : txt.length > 2 ? 132 : 190;
    g.font = `700 ${size}px Poppins`;
    g.fillText(txt, w / 2, w / 2 + size * 0.05);
  });
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
}
// Cremallera: barra con dientes del lado izquierdo (-x). Dientes en y0 + k·p.
function rack(len, p, y0) {
  const g = new THREE.Group();
  const m = mat("#9aa1b3", { r: 0.5, m: 0.6 }), tm = mat("#d0d5df", { r: 0.5, m: 0.6 });
  g.add(at(mesh(G.box(0.2, len, 0.3, 0.03), m), 0.08, len / 2, 0));
  for (let y = y0 - Math.floor(y0 / p) * p; y < len - 0.1; y += p) {
    const th = new THREE.Shape();
    th.moveTo(0, -p * 0.3); th.lineTo(-0.16, -p * 0.12); th.lineTo(-0.16, p * 0.12); th.lineTo(0, p * 0.3); th.closePath();
    const geo = new THREE.ExtrudeGeometry(th, { depth: 0.26, bevelEnabled: false }); geo.translate(0, 0, -0.13);
    g.add(at(mesh(geo, tm), 0, y, 0));
  }
  return g;
}
function ventanasTex(base, seed) {
  const r = prng(seed);
  return canvasTex(128, 256, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let y = 14; y < H - 12; y += 30) for (let x = 12; x < W - 12; x += 28) { c.fillStyle = r() > 0.8 ? "#ffd98a" : "rgba(20,24,40,0.55)"; c.fillRect(x, y, 16, 18); }
  });
}
function sueloTex() {
  // Manzana de 8 x 8: calle oscura, acera clara, pasto y un poco de plaza.
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#34333d"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#b8ae9f"; g.fillRect(56, 56, w - 112, h - 112);
    g.fillStyle = "#3f8a43"; g.fillRect(84, 84, w - 168, h - 168);
    g.fillStyle = "#357a3a"; for (let i = 0; i < 6; i++) g.fillRect(84, 84 + i * 58, w - 168, 24);
    // Senderos en cruz, fuente y canteros con flores (se ve vivido desde arriba).
    g.fillStyle = "#c9b99c"; g.fillRect(w / 2 - 14, 84, 28, h - 168); g.fillRect(84, h / 2 - 14, w - 168, 28);
    g.beginPath(); g.arc(w / 2, h / 2, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#4f8fd6"; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, Math.PI * 2); g.fill();
    const fl = ["#ff5a1f", "#ffd23f", "#c06bff", "#ffffff"];
    for (let i = 0; i < 4; i++) { const cx = i % 2 ? w * 0.68 : w * 0.32, cy = i < 2 ? h * 0.32 : h * 0.68; g.fillStyle = "#2c6a31"; g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 18; k++) { g.fillStyle = fl[(k + i) % 4]; g.beginPath(); g.arc(cx + Math.cos(k * 2.4) * (12 + k * 2), cy + Math.sin(k * 2.4) * (12 + k * 2), 5, 0, Math.PI * 2); g.fill(); } }
    g.strokeStyle = "#e9d27a"; g.lineWidth = 5; g.setLineDash([22, 18]);
    g.beginPath(); g.moveTo(0, 28); g.lineTo(w, 28); g.moveTo(28, 0); g.lineTo(28, h); g.stroke();
  }, { repeat: [40, 40] });
}

export async function gigantes(ctx) {
  const { scene, camera, key: sol } = stage({ top: "#1652d8", bottom: "#a9d4ff", fog: "#b4d6f6", fogNear: 26, fogFar: 80, keyColor: "#ffd9a6", key: 3.6, keyPos: [11, 7.5, 4], rimColor: "#8fb4ff", rim: 1.0, rimPos: [-7, 5, -5], hemiTop: "#b9cfff", hemiBottom: "#3a3346", hemi: 0.55, shadowSize: 11 });
  sol.target.position.set(-0.5, 2, -0.5);
  sol.shadow.camera.far = 50;
  const r = prng(55);
  // Suelo de ciudad continuo: llega al horizonte y la niebla lo funde.
  const suelo = mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: sueloTex(), roughness: 0.9 }), false);
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(4, 0, 4); scene.add(suelo);
  // Calle frente a las tiendas (oscura: queda detrás de los subtítulos).
  scene.add(at(mesh(G.box(40, 0.02, 3.2, 0.005), mat("#2e2d36", { r: 0.9 }), false), 0, 0.01, 3.4));
  for (let x = -18; x < 18; x += 1.6) scene.add(at(mesh(G.box(0.8, 0.025, 0.09, 0.005), mat("#e9d27a", { r: 0.8 }), false), x, 0.012, 3.4));
  scene.add(at(mesh(G.box(40, 0.08, 0.7, 0.02), mat("#6f6a70", { r: 0.85 })), 0, 0.04, 2.0));
  // Ciudad: edificios que llenan el fondo hasta la niebla (nada flotando).
  const colores = ["#c4553b", "#3a5cb8", "#c98f22", "#5a3db0", "#2b8a74", "#8c8274", "#a3374f"];
  const texs = colores.map((c, i) => ventanasTex(c, 90 + i));
  for (let i = 0; i < 140; i++) {
    const x = (r() - 0.5) * 90, z = -6 - r() * 60;
    const lateral = Math.abs(x) > 7.5;
    if (!lateral && z > -7) continue;
    const h = 1.5 + r() * (Math.abs(x) < 12 && z > -20 ? 4.5 : 9), w = 1.4 + r() * 2.2, d = 1.4 + r() * 2;
    const b = at(mesh(G.box(w, h, d, 0.06), new THREE.MeshStandardMaterial({ map: texs[i % texs.length], roughness: 0.75 })), x, h / 2, z);
    scene.add(b);
  }
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1, x = s * (7 + r() * 9), z = 3 - r() * 9;
    const h = 1.2 + r() * 3, w = 1.6 + r() * 1.6;
    scene.add(at(mesh(G.box(w, h, w, 0.06), new THREE.MeshStandardMaterial({ map: texs[(i + 3) % texs.length], roughness: 0.75 })), x, h / 2, z));
  }
  // Árboles y faroles en la acera (lejos de la plataforma y de la torre).
  const troncoM = mat("#6a4226", { r: 0.8 }), copaM = mat("#3f8f45", { r: 0.8 }), copa2 = mat("#57a64a", { r: 0.8 });
  for (const x of [-6.2, -4.9, 4.6, 6.0, 7.6, -7.8]) {
    const tr = at(new THREE.Group(), x, 0, 2.0); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.07, 0.1, 0.7, 8), troncoM), 0, 0.35, 0));
    tr.add(at(mesh(G.sph(0.42, 16), x > 0 ? copaM : copa2), 0, 0.95, 0));
  }
  // Acera de enfrente con arbolitos y dos autos de juguete que pasan.
  scene.add(at(mesh(G.box(40, 0.08, 0.7, 0.02), mat("#6f6a70", { r: 0.85 })), 0, 0.04, 5.35));
  for (const x of [-9, -7.4, -5.8, 4.2, 5.8, 7.4]) {
    const tr = at(new THREE.Group(), x, 0.08, 5.35); scene.add(tr);
    tr.add(at(mesh(G.cyl(0.05, 0.07, 0.45, 8), troncoM), 0, 0.22, 0));
    tr.add(at(mesh(G.sph(0.3, 14), x > 1 ? copaM : copa2), 0, 0.62, 0));
  }
  function auto(color) {
    const g = new THREE.Group();
    g.add(at(mesh(G.box(0.95, 0.26, 0.46, 0.08), mat(color, { r: 0.5 })), 0, 0.22, 0));
    g.add(at(mesh(G.box(0.52, 0.2, 0.42, 0.07), mat("#e8eef7", { r: 0.5 })), -0.06, 0.43, 0));
    const ruedas = [];
    for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) { const w = at(mesh(G.cyl(0.11, 0.11, 0.08, 14), mat("#1b1928", { r: 0.7 })), x, 0.11, z); w.rotation.x = Math.PI / 2; g.add(w); ruedas.push(w); }
    g.userData.ruedas = ruedas;
    return g;
  }
  const autos = [[auto("#e63946"), 2.6, 1, -12, 2.6], [auto("#3b82f6"), 4.2, -1, 9, 2.2]].map(([a, z, dir, x0, v]) => { a.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(a); return { a, z, dir, x0, v }; });
  for (let i = 0; i < 9; i++) { const c = cloud(60 + i, 1.2 + r() * 0.9); c.position.set((r() - 0.5) * 50, 13 + r() * 7, -30 - r() * 14); scene.add(c); }

  // El gigante: rascacielos oscuro con la cremallera en su pared izquierda.
  const TX = 2.4, TZ = -1.2;
  const tower = torre({ h: 10, w: 2.6, d: 2.6, color: "#232a3c" }); at(tower, TX, 0, TZ); scene.add(tower);
  // Engranajes: radio de paso 0.91·r; paso de los dientes ≈ 0.405.
  const RP = (rr) => rr * 0.91;
  const gearDef = [
    { txt: "TECH", r: 0.85, teeth: 12, m: mat("#6a2ae0", { r: 0.5, m: 0.3 }), lab: { bg: "#5a1fd0", ring: "#c9a5ff", color: "#ffffff" }, at: 29.45 },
    { txt: "AI", r: 0.64, teeth: 9, m: mat("#2c2a3e", { r: 0.5, m: 0.4 }), lab: { bg: "#12111d", ring: "#c9a5ff", color: "#ffffff" }, at: 30.3 },
    { txt: "STRATEGY", r: 1.06, teeth: 15, m: mat("#aeb3c0", { r: 0.5, m: 0.75 }), lab: { bg: "#e7e9ef", ring: "#5b6070", color: "#1b1928" }, at: 31.7 },
  ];
  const PITCH = (2 * Math.PI * RP(0.85)) / 12;
  // Plataforma (ascensor) con las tiendas, el mástil y los engranajes.
  const lift = new THREE.Group(); scene.add(lift);
  const GZ = -0.35; // plano de los engranajes y de la cremallera
  const RACKX = TX - 1.3 - 0.16; // punta de los dientes de la cremallera: x = RACKX - 0.16
  const xPaso = RACKX - 0.08;
  const DH = 0.6; // alto de la plataforma (caja oscura)
  const c0 = new THREE.Vector3(xPaso - RP(0.85), DH + 0.92, GZ);
  const a1 = 1.9, a2 = 1.6;
  const c1 = c0.clone().add(new THREE.Vector3(Math.cos(a1), Math.sin(a1), 0).multiplyScalar(RP(0.85) + RP(0.64)));
  const c2 = c1.clone().add(new THREE.Vector3(Math.cos(a2), Math.sin(a2), 0).multiplyScalar(RP(0.64) + RP(1.06)));
  const centers = [c0, c1, c2];
  const rk = rack(10, PITCH, c0.y); at(rk, RACKX - TX, 0, GZ - TZ); tower.add(rk);
  const deckM = mat("#2b2738", { r: 0.6, m: 0.2 });
  lift.add(at(mesh(G.box(4.6, DH, 2.3, 0.06), deckM), -1.75, DH / 2, 0.35));
  lift.add(at(mesh(G.box(4.5, 0.04, 2.2, 0.02), mat("#8a6446", { r: 0.75 })), -1.75, DH + 0.01, 0.35));
  // Franja de aviso amarilla en el borde (se lee como plataforma que se mueve).
  lift.add(at(mesh(G.box(4.62, 0.08, 0.02, 0.01), mat("#e2b33c", { r: 0.55 })), -1.75, DH - 0.12, 1.51));
  // Baranda delantera baja (no tapa las tiendas).
  const barM = mat("#e2b33c", { r: 0.5, m: 0.3 });
  lift.add(at(mesh(G.box(4.5, 0.05, 0.05, 0.02), barM), -1.75, DH + 0.27, 1.42));
  for (let x = -3.9; x <= 0.4; x += 0.6) lift.add(at(mesh(G.cyl(0.025, 0.025, 0.26, 6), barM), x, DH + 0.14, 1.42));
  // Mástil de acero amarillo: dos postes y travesaños donde van los ejes de los
  // engranajes, con guías que abrazan la cremallera. Sale de la plataforma
  // justo antes de que llegue TECH.
  const mast = new THREE.Group(); mast.position.y = DH; lift.add(mast);
  const mastM = mat("#e2b33c", { r: 0.55, m: 0.3 }), MZ = GZ - 0.34;
  const altoM = c2.y + 0.4 - DH;
  for (const x of [-1.5, 0.62]) mast.add(at(mesh(G.box(0.16, altoM, 0.16, 0.03), mastM), x, altoM / 2, MZ));
  for (const c of centers) mast.add(at(mesh(G.box(2.28, 0.16, 0.14, 0.03), mastM), -0.44, c.y - DH, MZ));
  for (const [ya, yb] of [[0, c0.y - DH], [c0.y - DH, c1.y - DH], [c1.y - DH, c2.y - DH]]) {
    const d = mesh(G.box(0.08, Math.hypot(2.12, yb - ya), 0.08, 0.02), mastM); d.position.set(-0.44, (ya + yb) / 2, MZ - 0.02); d.rotation.z = Math.atan2(2.12, yb - ya); mast.add(d);
  }
  for (const y of [0.2, altoM - 0.2]) mast.add(at(mesh(G.box(0.4, 0.3, 0.46, 0.05), mastM), RACKX - 0.02, y, GZ));
  mast.add(at(mesh(G.box(0.6, 0.12, 0.2, 0.02), mastM), RACKX - 0.32, 0.2, MZ + 0.1));
  const shop = tienda({ sign: "OPEN", lit: 0.05 }); shop.scale.setScalar(0.72); at(shop, -3.15, DH + 0.02, 0.55); lift.add(shop);
  const cafe = tienda({ sign: "CAFÉ", w: 1.6, h: 2.1, wall: "#ffd9b8", aw1: "#ff5a1f", signBg: "#ff5a1f", lit: 0.6 }); cafe.scale.setScalar(0.72); at(cafe, -1.75, DH + 0.02, 0.45); lift.add(cafe);
  const shopLight = new THREE.PointLight("#ffc46a", 0, 3, 1.8); shopLight.position.set(-3.0, DH + 0.6, 1.4); lift.add(shopLight);
  // La dueña de la tienda: más chica que su tienda.
  const duena = toy({ shirt: "#ff5a1f", pants: "#2b2f3a", hair: "tufts", hairColor: "#2a1a12", apron: "#f3e6d6", skin: "#c98b5c" });
  duena.scale.setScalar(0.34); at(duena, -2.55, DH + 0.02, 1.15); lift.add(duena);
  const gears = gearDef.map((d, i) => {
    const g = new THREE.Group();
    const wheel = mesh(gearGeo(d.r, d.teeth, 0.28, 0.16), d.m); g.add(wheel);
    const lab = gearLabel(d.txt, d.r * 0.64, d.lab); lab.position.z = 0.19; g.add(lab);
    const ax = at(mesh(G.cyl(0.09, 0.09, 0.42, 12), mat("#e2b33c", { m: 0.3, r: 0.5 })), 0, 0, -0.18); ax.rotation.x = Math.PI / 2; g.add(ax);
    g.position.copy(centers[i]); lift.add(g);
    g.userData = { wheel, d };
    return g;
  });
  // Fases para que los dientes engranen (punta contra valle).
  const fase = (ang, rot, n) => { const f = ((ang - rot) / ((2 * Math.PI) / n)) % 1; return f < 0 ? f + 1 : f; };
  const rot0 = [-0.875 * ((2 * Math.PI) / 12)];
  { const f = fase(a1, rot0[0], 12); const gph = ((0.25 - f) % 1 + 1) % 1; rot0[1] = a1 + Math.PI - gph * ((2 * Math.PI) / 9); }
  { const f = fase(a2, rot0[1], 9); const gph = ((0.25 - f) % 1 + 1) % 1; rot0[2] = a2 + Math.PI - gph * ((2 * Math.PI) / 15); }
  const glow = sparkles(30, "#d7b8ff", 0.1, 71); scene.add(glow);
  const dust = dustPuff(18, "#cdbda6", 5); scene.add(dust);
  const chispas = sparkles(24, "#ffe08a", 0.09, 72); scene.add(chispas);

  const T = { lights: 24.1, wave: 26.1, cafe: 26.6, rise: 27.6, giants: 28.8, spin: 32.55 };
  function update(t) {
    // Cámara primero (todo lo demás la puede usar). Sube junto con la plataforma.
    const sp = Math.max(0, t - T.spin);
    const rise = Math.min(sp * sp * 0.75 + sp * 0.35, 4.4);
    const p = key(t, [[22.4, [-3.0, 1.6, 5.2]], [24.0, [-2.8, 1.7, 5.8], E.inOut], [26.3, [-2.2, 1.9, 6.8], E.inOutSine],
      [27.5, [-1.6, 1.5, 8.2], E.inOut], [28.8, [-1.9, 1.3, 9.0], E.inOut], [29.5, [-1.3, 2.2, 11.6], E.inOut], [32.5, [-1.15, 2.25, 11.3], E.inOutSine],
      [34.6, [-2.0, 2.0, 8.8], E.inOut]]);
    const tg = key(t, [[22.4, [-3.0, 0.55, 0.9]], [24.0, [-2.85, 0.55, 0.9], E.inOut], [26.3, [-2.4, 0.6, 0.8], E.inOutSine],
      [27.5, [-0.5, 1.0, -0.6], E.inOut], [28.8, [0.1, 1.4, -0.8], E.inOut], [29.5, [-1.45, 0.95, -0.2], E.inOut], [32.5, [-1.45, 0.95, -0.2], E.inOutSine],
      [34.6, [-1.75, 1.3, -0.2], E.inOut]]);
    const [sx, sy] = shake(t, T.rise + 0.1, 0.06, 1.4);
    camera.position.set(p[0] + sx, p[1] + sy + rise, p[2]);
    camera.lookAt(tg[0], tg[1] + rise, tg[2]);
    camera.fov = key(t, [[22.4, 44], [26.3, 46], [27.5, 52], [28.8, 58], [29.5, 50]]);
    camera.updateProjectionMatrix();

    autos.forEach(({ a, z, dir, x0, v }) => {
      const x = x0 + dir * (t - 22.4) * v;
      a.position.set(x, 0.02 + Math.abs(Math.sin(x * 3)) * 0.01, z);
      a.userData.ruedas.forEach((w) => { w.rotation.y = -x * 9; });
    });
    // Luces de la tienda y café que aparece
    const lk = seg(t, T.lights, T.lights + 0.4);
    shop.userData.win.emissiveIntensity = 0.05 + lk * 0.8;
    shopLight.intensity = lk * 1.6;
    shop.userData.awning.rotation.x = 0.35 + Math.sin(t * 3) * 0.03;
    const ck = seg(t, T.cafe, T.cafe + 0.55, E.outBack);
    cafe.scale.setScalar(0.72 * Math.max(0.001, ck));
    cafe.visible = ck > 0.001;
    // La dueña: enciende el letrero (brazo arriba), saluda con «small» y se agarra al subir.
    const prende = Math.sin(clamp((t - (T.lights - 0.35)) / 0.8) * Math.PI);
    const saluda = seg(t, T.wave - 0.2, T.wave + 0.2) * (1 - seg(t, T.wave + 1.2, T.wave + 1.6));
    const mira = seg(t, T.rise, T.rise + 0.5) * (1 - seg(t, 29.2, 29.8));
    const agarra = seg(t, T.spin - 0.1, T.spin + 0.3);
    duena.rotation.y = lerp(-0.25, 0.5, mira) + prende * -0.6;
    duena.pose({
      shRx: -prende * 2.2 - saluda * 2.5 - agarra * 0.6, shRz: 0.12 + saluda * 0.5 + Math.sin(t * 12) * 0.25 * saluda, elR: -0.3 - saluda * 0.6 - prende * 0.4,
      shLx: -agarra * 0.6 + Math.sin(t * 2.2) * 0.05, elL: -0.3 - agarra * 0.5, nod: -mira * 0.5 + agarra * 0.1, bend: -mira * 0.1,
      knL: agarra * 0.25, knR: agarra * 0.25, hipL: -agarra * 0.2, hipR: -agarra * 0.2, y: -agarra * 0.03 + Math.abs(Math.sin(t * 4)) * 0.02 * saluda,
      blink: blinkAt(t, 2), smile: 1 - mira * 0.4 + agarra * 0.3, brow: mira * 0.03,
    });
    // El gigante sale del suelo con temblor y polvo
    const tk = seg(t, T.rise, T.giants, E.out);
    tower.position.y = lerp(-10.5, 0, tk);
    tower.visible = tk > 0.001;
    dust.position.set(TX, 0.15, TZ + 1.0); dust.update(clamp((t - T.rise) / 1.6), 3.4);
    // Engranajes: entran a su eje, engranan y suben la plataforma por la cremallera
    lift.position.y = rise;
    const mk = seg(t, 29.0, 29.4, E.outBack);
    mast.scale.y = Math.max(0.001, mk); mast.visible = mk > 0.001;
    const ang = -rise / RP(0.85);
    const ratios = [1, -RP(0.85) / RP(0.64), RP(0.85) / RP(1.06)];
    gears.forEach((g, i) => {
      const d = g.userData.d;
      const k = seg(t, d.at, d.at + 0.55, E.outBack);
      g.visible = t > d.at;
      g.scale.setScalar(Math.max(0.001, k));
      // Bajan desde arriba y un poco de frente, girando, y se calzan en su eje.
      const kk = seg(t, d.at, d.at + 0.55, E.out);
      g.position.set(centers[i].x, centers[i].y + (1 - kk) * 2.4, centers[i].z + (1 - kk) * 1.5);
      const intro = (1 - kk) * 3 * (i % 2 ? 1 : -1);
      const clic = t > d.at + 0.5 ? Math.sin(clamp((t - d.at - 0.5) / 0.25) * Math.PI) * 0.04 : 0;
      g.userData.wheel.rotation.z = rot0[i] + intro + ang * ratios[i] + clic;
    });
    // Chispas donde TECH muerde la cremallera
    const cp = chispas.geometry.attributes.position;
    chispas.userData.seeds.forEach((s, i) => {
      const k = ((t - T.spin) * 2.2 + s[3]) % 1;
      cp.setXYZ(i, xPaso + (s[0] - 0.7) * 0.6 * k, c0.y + rise + (s[1] - 0.5) * 0.4 - k * 0.6, GZ + 0.2 + s[2] * 0.3);
    });
    cp.needsUpdate = true;
    chispas.material.opacity = seg(t, T.spin + 0.1, T.spin + 0.3) * 0.9;
    const gp = glow.geometry.attributes.position;
    glow.userData.seeds.forEach((s, i) => {
      const c = centers[i % 3];
      const k = ((t - T.spin) * 0.8 + s[3]) % 1;
      const a = s[0] * Math.PI * 2 + t;
      gp.setXYZ(i, c.x + Math.cos(a) * (0.9 + k), c.y + rise + Math.sin(a) * (0.9 + k) + k * 0.4, c.z + 0.25);
    });
    gp.needsUpdate = true;
    glow.material.opacity = seg(t, T.spin, T.spin + 0.3) * 0.7;
  }
  return { scene, camera, update, bloom: 0.3, envI: 0.5 };
}
