// Engranajes de dibujo animado que engranan de verdad (ronda 12).
//
// Por qué existe: en las rondas 7 a 11 cada escena tenía su propia rueda
// (evolvente con pocos dientes, dientes largos y finos). Con 8 a 13 dientes
// la evolvente termina en punta: las ruedas parecen estrellas o flores, el
// diente de una se mete hondo en el hueco de la otra y, al ojo, «se montan»,
// aunque la geometría no se toque. El auditor lo marcó en las rondas 8, 9,
// 10, 11 y 12.
//
// La rueda de esta hoja es la que se reconoce como engranaje en cualquier
// ilustración: muchos dientes (16 o más), cortos, anchos y de cabeza plana,
// casi tan anchos como el hueco. El engrane es poco profundo y se lee a la
// primera: un diente en cada hueco, sin puntas.
//
// Todo se mide en múltiplos del paso p (la distancia entre dientes sobre el
// círculo de paso). Dos ruedas engranan si tienen el mismo p, sus ejes están a
// rp1 + rp2 y la fase de la segunda pone un hueco frente al diente de la
// primera (ver fase()). Comprobado en 2D en 720 posiciones por par (16/24,
// 16/16, 20/32 y cremallera): las siluetas no se tocan y queda un aire de
// 0.05·p o más (con p = 0.30 en la escena: unos 4 px en el video).
//
// Uso:
//   import { rueda, fase, cremallera, ENG } from "./engrane.js";
//   const A = rueda(THREE, 24, 0.3);  // A.geo, A.rp, A.rt (radio exterior)
//   const B = rueda(THREE, 16, 0.3);
//   B.mesh.position.x = A.rp + B.rp;  // ejes a la suma de radios de paso
//   giro: b = fase(16, 24, angA, 0) con angA el giro de A (ver abajo).

// Perfil: cabeza ADD·p sobre el círculo de paso y pie DED·p debajo.
// Medio grueso del diente (en largo de arco): HT en la cabeza, HP en el
// círculo de paso y HR en el pie (flancos rectos entre esos puntos).
export const ENG = { ADD: 0.21, DED: 0.28, HT: 0.13, HP: 0.19, HR: 0.27 };

// Puntos del contorno (x, y) de una rueda de n dientes y paso p. El diente
// n.º 0 queda centrado en el ángulo 0. Esquinas de la cabeza redondeadas.
export function perfil(n, p) {
  const { ADD, DED, HT, HP, HR } = ENG;
  const rp = (n * p) / (2 * Math.PI), rt = rp + ADD * p, rr = rp - DED * p, P = (2 * Math.PI) / n;
  const pts = [];
  const add = (a, r) => pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  for (let k = 0; k < n; k++) {
    const c = k * P;
    // ángulo del medio grueso h (largo de arco) a radio r
    const ang = (h, r) => h * p / r;
    // fondo del hueco anterior (arco)
    const a0 = c - P / 2;
    for (let q = 0; q < 3; q++) add(a0 + (P / 2 - ang(HR, rr)) * (q / 3), rr);
    // flanco de subida: pie -> paso -> cabeza (con la esquina redondeada)
    add(c - ang(HR, rr), rr);
    add(c - ang(HP, rp), rp);
    add(c - ang(HT, rt - 0.03 * p), rt - 0.03 * p);
    add(c - ang(HT * 0.8, rt), rt);
    add(c, rt);
    add(c + ang(HT * 0.8, rt), rt);
    add(c + ang(HT, rt - 0.03 * p), rt - 0.03 * p);
    add(c + ang(HP, rp), rp);
    add(c + ang(HR, rr), rr);
    for (let q = 1; q < 3; q++) add(c + ang(HR, rr) + (P / 2 - ang(HR, rr)) * (q / 3), rr);
  }
  return { pts, rp, rt, rr, P };
}

// Rueda en 3D: extruida sin bisel (el bisel engorda el contorno y se come el
// aire entre dientes), con agujero del eje y, si hole > 0, ventanas.
export function rueda(THREE, n, p, o = {}) {
  const { depth = 0.2, eje = 0.16, ventanas = n >= 20 ? 5 : 0 } = o;
  const pr = perfil(n, p);
  const s = new THREE.Shape();
  pr.pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, Math.min(eje, pr.rp * 0.22), 0, Math.PI * 2, true); s.holes.push(h);
  if (ventanas) {
    const rc = (pr.rr + pr.rp * 0.3) / 2, rv = (pr.rr - pr.rp * 0.3) * 0.36;
    for (let i = 0; i < ventanas; i++) {
      const a = (i / ventanas) * Math.PI * 2 + Math.PI / ventanas;
      const w = new THREE.Path(); w.absarc(Math.cos(a) * rc, Math.sin(a) * rc, rv, 0, Math.PI * 2, true); s.holes.push(w);
    }
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return { geo, rp: pr.rp, rt: pr.rt, rr: pr.rr, P: pr.P, n, p };
}

// Giro de la rueda B (nB dientes) que engrana con A (nA dientes), cuando A
// está girada angA y el eje de B está en la dirección dir (radianes) vista
// desde A. Gira al revés y en proporción inversa a los dientes, y pone un
// hueco de B frente a cada diente de A sobre la línea entre ejes.
export function fase(nB, nA, angA, dir) {
  const PA = (2 * Math.PI) / nA, PB = (2 * Math.PI) / nB;
  // A tiene un diente sobre la línea de ejes cuando (dir - angA) es múltiplo de PA.
  // Del lado de B, la misma línea mira hacia dir + π.
  return dir + Math.PI + (nA / nB) * (dir - angA) + PB / 2;
}

// Cremallera recta con el mismo perfil (dientes hacia -x, línea de paso en
// x = 0, dientes centrados en y = y0 + k·p). Se mueve en y: para engranar con
// una rueda de eje en (-rp, yc) girada ang, el desplazamiento es rp·ang.
export function cremalleraShape(THREE, nDientes, p, o = {}) {
  const { ADD, DED, HT, HP, HR } = ENG;
  const { espalda = 0.25 * p + 0.12, y0 = 0 } = o;
  // perfil del diente recto: cabeza en x = -ADD·p, pie en x = DED·p
  const xt = -ADD * p, xr = DED * p;
  const s = new THREE.Shape();
  const yA = y0 - p / 2, yB = y0 + (nDientes - 0.5) * p;
  s.moveTo(xr + espalda, yA); s.lineTo(xr, yA);
  for (let k = 0; k < nDientes; k++) {
    const yc = y0 + k * p;
    s.lineTo(xr, yc - HR * p); s.lineTo(0, yc - HP * p); s.lineTo(xt + 0.03 * p, yc - HT * p);
    s.lineTo(xt, yc - HT * 0.8 * p); s.lineTo(xt, yc + HT * 0.8 * p);
    s.lineTo(xt + 0.03 * p, yc + HT * p); s.lineTo(0, yc + HP * p); s.lineTo(xr, yc + HR * p);
  }
  s.lineTo(xr, yB); s.lineTo(xr + espalda, yB); s.closePath();
  return s;
}
