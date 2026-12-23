// Kit 3D de «Behind the screen 3D»: utilidades, materiales, personajes de
// juguete y utilería. Todo es función del tiempo (HyperFrames busca cada
// cuadro por separado): nada de Math.random ni relojes.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

// ---------- tiempo y azar sembrado ----------
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => k * k * (3 - 2 * k);
export const E = {
  lin: (k) => k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  in: (k) => k * k * k,
  outBack: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  outElastic: (k) => (k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  outBounce: (x) => {
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  },
  outQuint: (k) => 1 - Math.pow(1 - k, 5),
  inOutSine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
};
// Progreso 0..1 entre a y b con curva.
export const seg = (t, a, b, ease = E.inOut) => ease(clamp((t - a) / (b - a)));
// Fotogramas clave: [[t, valor, curva?], ...] (la curva es la del tramo que termina en ese punto).
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    const [t1, v1, ez] = ks[i];
    if (t <= t1) {
      const [t0, v0] = ks[i - 1];
      const k = (ez || E.inOut)(clamp((t - t0) / (t1 - t0)));
      return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k);
    }
  }
  return ks[ks.length - 1][1];
}

// ---------- materiales ----------
const cacheMat = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (cacheMat.has(k) && !o.unique) return cacheMat.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, ...(o.emissive ? { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 } : {}), ...(o.map ? { map: o.map } : {}), transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity ?? 1, ...(o.side ? { side: o.side } : {}), envMapIntensity: o.env ?? 0.8 });
  if (o.map) o.map.colorSpace = THREE.SRGBColorSpace;
  if (!o.unique) cacheMat.set(k, m);
  return m;
}
export const C = {
  purple: "#7b2dff", lilac: "#a855f7", ink: "#12111d", ink2: "#1b1928", white: "#f5f5f7",
  gold: "#f5b301", orange: "#ff5a1f", skin: "#c98b5c", skin2: "#b8794c", hair: "#231710",
};

// ---------- geometrías ----------
export const G = {
  box: (w, h, d, r = 0.06, s = 4) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, Math.min(w, h, d) / 2 - 0.001)),
  cap: (r, l, s = 12) => new THREE.CapsuleGeometry(r, l, 6, s),
  sph: (r, s = 32) => new THREE.SphereGeometry(r, s, Math.round(s * 0.75)),
  cyl: (rt, rb, h, s = 32) => new THREE.CylinderGeometry(rt, rb, h, s),
};
export function mesh(geo, material, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
export function at(obj, x = 0, y = 0, z = 0) { obj.position.set(x, y, z); return obj; }

// ---------- texturas de canvas ----------
export function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat[0], opt.repeat[1]); }
  return t;
}
export function camoTex(seed = 7) {
  const r = prng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#ff5a1f"; g.fillRect(0, 0, w, h);
    const cols = ["#15151a", "#3b3b46", "#15151a", "#e04a14"];
    for (let i = 0; i < 70; i++) {
      g.fillStyle = cols[i % cols.length];
      const x = r() * w, y = r() * h, s = 30 + r() * 70;
      g.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const rr = s * (0.6 + r() * 0.5);
        const px = x + Math.cos(a) * rr * 1.3, py = y + Math.sin(a) * rr * 0.8;
        a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    }
  }, { repeat: [1.4, 1.4] });
}
export function textTex(lines, o = {}) {
  const w = o.w ?? 1024, h = o.h ?? 256;
  return canvasTex(w, h, (g) => {
    if (o.bg) { g.fillStyle = o.bg; roundRect(g, 0, 0, w, h, o.radius ?? 40); g.fill(); }
    g.fillStyle = o.color ?? "#fff";
    g.textAlign = "center"; g.textBaseline = "middle";
    const size = o.size ?? 120;
    g.font = `${o.weight ?? 700} ${size}px Poppins`;
    const L = Array.isArray(lines) ? lines : [lines];
    L.forEach((s, i) => g.fillText(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * 1.08));
  });
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// ---------- cielo degradado y escena base ----------
export function sky(top, bottom, r = 80) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float k = smoothstep(-0.25, 0.65, vP.y); gl_FragColor = vec4(mix(bottom, top, k), 1.); }",
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), m);
  s.renderOrder = -1;
  return s;
}
export function stage(o) {
  const scene = new THREE.Scene();
  scene.add(sky(o.top, o.bottom));
  if (o.fog) scene.fog = new THREE.Fog(o.fog, o.fogNear ?? 12, o.fogFar ?? 60);
  const hemi = new THREE.HemisphereLight(o.hemiTop ?? "#cfd8ff", o.hemiBottom ?? "#3a2a1a", o.hemi ?? 0.6);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(o.keyColor ?? "#ffe2c0", o.key ?? 2.6);
  key.position.set(...(o.keyPos ?? [5, 9, 6]));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const s = o.shadowSize ?? 8;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 40 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(o.rimColor ?? "#8a7dff", o.rim ?? 1.4);
  rim.position.set(...(o.rimPos ?? [-6, 5, -6]));
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(o.fov ?? 34, 1080 / 1920, 0.05, 200);
  return { scene, camera, key, rim, hemi };
}
export function look(cam, p, target) { cam.position.set(...p); cam.lookAt(...target); }

// ---------- personaje de juguete ----------
// Pies en y = 0, unos 2 de alto. pose() mueve las articulaciones por nombre.
// Capa de pelo que sigue la línea del pelo de verdad: alta en la frente, sobre
// las orejas a los lados y baja por la nuca, con el borde de atrás irregular
// (auditor, 4 dic: de espaldas el pelo terminaba en una raya recta, como gorro).
export function capaPelo(r, frente, lado, nuca, material, semilla = 3, fade = null, puntas = null) {
  // fade = { piel, pelo, banda }: el borde se degrada a la piel (como un corte
  // «fade» de barbería) en vez de terminar en una raya dura (auditor, 4 dic:
  // de espaldas todavía se leía como casco).
  // Ronda 13 (auditor v13, 87.6–93.7: por detrás el pelo de Junior todavía se
  // veía como un gorro compacto, con el borde de abajo redondo y liso).
  // puntas = { claro, n, alto, semilla } (opcional, con fade): atrás (nunca al
  // frente ni en los lados de la cara) el borde de la nuca se corta en
  // mechones separados, cada uno de su ancho y su largo, que terminan en
  // punta con la piel entre ellos; cada mechón tiene su tono y una raya de
  // sombra en la unión con el vecino que sube por la nuca.
  const res = puntas ? [192, 72] : [64, 40];
  const g = new THREE.SphereGeometry(r, res[0], res[1], 0, Math.PI * 2, 0, Math.PI * 0.88);
  const pos = g.attributes.position, v = new THREE.Vector3();
  const col = fade ? new Float32Array(pos.count * 3) : null;
  const cp = fade ? new THREE.Color(fade.piel) : null, ch = fade ? new THREE.Color(fade.pelo) : null, cc = new THREE.Color();
  // Mechones de la nuca: cortes en azimut (anchos al azar) con su largo y tono.
  let mech = null;
  const cl = puntas && fade ? new THREE.Color(puntas.claro) : null, cm = new THREE.Color();
  if (cl) {
    let k = (puntas.semilla ?? 17) * 7919 + 1;
    const rnd = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
    mech = [];
    for (let a = -Math.PI; a < Math.PI; ) { const w = ((Math.PI * 2) / (puntas.n ?? 26)) * (0.65 + rnd() * 0.7); mech.push({ a0: a, w, largo: 0.45 + rnd() * 0.55, tono: rnd() }); a += w; }
    // Que cierren justo la vuelta (sin costura en la nuca, az = ±π).
    const tot = mech.reduce((a, q) => a + q.w, 0);
    let a = -Math.PI;
    for (const q of mech) { q.w *= (Math.PI * 2) / tot; q.a0 = a; a += q.w; }
  }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const th = Math.acos(THREE.MathUtils.clamp(v.y / r, -1, 1)), az = Math.atan2(v.x, v.z), c = Math.cos(az);
    let lim = c > 0 ? lado + (frente - lado) * c : lado + (nuca - lado) * -c;
    if (c < 0.2) lim += (Math.sin(az * 9 + semilla) * 0.035 + Math.sin(az * 23 + semilla * 2) * 0.018) * Math.min(1, (0.2 - c) * 2);
    let surco = 1, tonoM = 0, wb = 0, lim0 = lim;
    if (mech) {
      // Solo atrás: wb va de 0 (lados) a 1 (nuca).
      wb = THREE.MathUtils.smoothstep(-c, 0.15, 0.55);
      let m = mech[mech.length - 1];
      for (const q of mech) if (az >= q.a0) m = q;
      const f = (az - m.a0) / m.w, d = 1 - Math.abs(2 * f - 1);
      // Punta: lados cóncavos (se afina rápido) y largo propio de cada mechón.
      const punta = Math.pow(d, 1.7) * m.largo;
      const A = puntas.alto ?? 0.34;
      lim = lim0 + wb * A * (punta - 0.72);
      // Sombra entre mechones: oscuro donde se juntan dos, en la parte baja.
      surco = 1 - wb * 0.62 * (1 - THREE.MathUtils.smoothstep(d, 0.0, 0.32)) * THREE.MathUtils.smoothstep(th, lim0 - 0.75, lim0 - 0.3);
      tonoM = wb * (0.2 + 0.55 * m.tono) * THREE.MathUtils.smoothstep(th, lim0 - 0.8, lim0 - 0.35);
    }
    if (fade) {
      // Con puntas, atrás el borde es nítido (las puntas no se borran en la piel).
      const banda = lerp(fade.banda ?? 0.22, 0.05, wb);
      const k = THREE.MathUtils.smoothstep((lim - th) / banda, 0, 1);
      cm.copy(ch);
      if (cl) cm.lerp(cl, tonoM).multiplyScalar(surco);
      cc.copy(cp).lerp(cm, lerp(0.12, 1, wb) + (1 - lerp(0.12, 1, wb)) * k);
      if (wb > 0 && th > lim) cc.copy(cp);
      col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    if (th > lim) {
      const sn = Math.sin(lim);
      v.set(Math.sin(az) * sn * r, Math.cos(lim) * r, Math.cos(az) * sn * r);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

// Mechón de pelo: una hoja (esfera de radio 1 estirada después con scale)
// que termina en punta hacia +z (el sentido del peinado) y cuya punta se
// curva hacia -y (el cuero cabelludo); la raíz (-z) queda redonda y alta.
let _mechon;
export function mechonGeo() {
  if (_mechon) return _mechon;
  const g = new THREE.SphereGeometry(1, 16, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = (z + 1) / 2; // 0 raíz, 1 punta
    const w = 1 - 0.82 * Math.pow(u, 1.7);
    p.setXYZ(i, x * w, y * w * (1 - 0.25 * u) - 0.55 * u * u + 0.18, z);
  }
  g.computeVertexNormals();
  _mechon = g;
  return g;
}

// Mano de los muñecos: escala de la palma y [falange 1, falange 2, radio] de
// cada dedo, del meñique al índice.
export const PALMA = [0.72, 0.85, 0.9];
const DEDO = [[0.05, 0.037, 0.019], [0.063, 0.047, 0.021], [0.07, 0.052, 0.022], [0.064, 0.047, 0.021]];
// Ronda 12 (auditor v12, 8.0 s: de perfil la boca y el bigote salían de la
// silueta de la cara y quedaban flotando, «como un gancho oscuro bajo la
// nariz»). La cara del muñeco es el elipsoide CRANEO (cráneo 0.46 ·
// [1, 1.02, 0.96]); estas funciones apoyan sobre él lo que se dibuja plano.
export const CRANEO = [0.46, 0.46 * 1.02, 0.46 * 0.96];
// z de la piel (frente de la cara) en el punto (x, y) de la cabeza.
export const pielZ = (x, y) => CRANEO[2] * Math.sqrt(Math.max(0, 1 - (x / CRANEO[0]) ** 2 - (y / CRANEO[1]) ** 2));
// Pega a la piel una pieza alargada (bigote): cada vértice conserva su
// distancia al eje de la pieza, pero el eje se apoya sobre la cara a «sobre»
// de la piel y lo que sobresale hacia adelante se aplana (flat).
export function pegarEje(m, sobre, flat = 0.6) {
  m.updateMatrix();
  const g = m.geometry.clone(); g.applyMatrix4(m.matrix);
  const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const L = m.geometry.parameters?.length ?? 0;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Punto del eje más cercano (cápsula: eje y local de largo L).
    const ly = clamp(m.geometry.attributes.position.getY(i), -L / 2, L / 2);
    c.set(0, ly, 0).applyMatrix4(m.matrix);
    const o = v.clone().sub(c);
    p.setXYZ(i, c.x + o.x, c.y + o.y, pielZ(c.x, c.y) + sobre + o.z * flat);
  }
  g.computeVertexNormals();
  m.geometry = g; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  return m;
}
// Pega a la piel una pieza plana (boca) centrada en (cx, cy): queda a «sobre»
// de la piel en todo su contorno, también con la escala típica (sx, sy).
export function pegarPlano(m, cx, cy, sobre, sx = 1, sy = 1) {
  const g = m.geometry.clone(), p = g.attributes.position, z0 = pielZ(cx, cy);
  for (let i = 0; i < p.count; i++) p.setZ(i, pielZ(cx + p.getX(i) * sx, cy + p.getY(i) * sy) - z0 + p.getZ(i));
  g.computeVertexNormals();
  m.geometry = g; m.position.set(cx, cy, z0 + sobre); m.rotation.set(0, 0, 0);
  return m;
}

// ---------- ojos: párpado y parpadeo ----------
// Auditoría (19 dic): al parpadear o guiñar se aplastaba el grupo del ojo y el
// ojo negro quedaba como una raya partida con la astilla blanca del brillo
// asomando (parecía una grieta), y la ceja caía sobre el ojo (cara de sueño).
// La API no cambia: pose({ blink }) y las escenas siguen aplastando
// `eye.scale.y` (1 abierto, ~0.1 cerrado). Ahora ese aplastado se lee como
// «cuánto se cerró»: el ojo y su brillo no se aplastan; la piel del cráneo
// los tapa desde arriba como un párpado y, cerrado del todo, queda un solo
// arco negro continuo (curva de pestaña, más gruesa al centro) a media altura
// del ojo, donde caen también los adornos que las escenas cuelgan del ojo
// (delineado, pestañas) cuando se aplastan. Todo depende de la pose (de t).
const OJO_AX = 0.062 * 0.85, OJO_AY = 0.062 * 1.15; // semiejes del ojo en su plano
// Coordenadas del ojo normalizadas (u, v): la parte visible (lo que sale del
// cráneo) es la elipse |u| < 0.75, |v| < 0.84. k: 0 abierto … 1 cerrado.
const GLSL_PARPADO = `
  if (uCierre > 0.0) {
    float u = vOjo.x, v = vOjo.y, q = u / 0.76;
    float bordeOjo = 0.9 * sqrt(max(0.0, 1.0 - u * u / 0.64)) + 0.04; // un poco por fuera de lo visible
    float arco = 0.08 + 0.1 * u * u;                       // borde de arriba del arco cerrado
    float grosor = 0.18 * max(0.15, 1.0 - 0.85 * q * q);    // más fino en las puntas
    float arriba = mix(bordeOjo, arco, uCierre);            // párpado de arriba
    float abajo = mix(-bordeOjo, arco - grosor, smoothstep(0.45, 1.0, uCierre)); // el de abajo sube al final
    float d = min(arriba - v, v - abajo);
    float a = clamp(d / max(fwidth(v), 1e-4) + 0.5, 0.0, 1.0); // borde suave (alpha to coverage, MSAA)
    if (a < 0.02) discard;
    gl_FragColor.a = a;
  }`;
function materialOjo(m, U, mapa) {
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCierre = U; sh.uniforms.uMapa = { value: mapa };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec4 uMapa;\nvarying vec2 vOjo;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvOjo = (position.xy * uMapa.xy + uMapa.zw) / vec2(${OJO_AX.toFixed(5)}, ${OJO_AY.toFixed(5)});`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uCierre;\nvarying vec2 vOjo;")
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n" + GLSL_PARPADO);
  };
  m.customProgramCacheKey = () => "ojo-parpado-1";
  return m;
}
// Grupo hijo del ojo que deshace su aplastado (solo el que cierra: scale.y < 1)
// y convierte ese aplastado en el cierre del párpado. Trae los materiales del
// ojo y del brillo (uno por ojo: el guiño cierra solo uno).
function parpado(eye) {
  const vis = new THREE.Group(); eye.add(vis);
  const U = { value: 0 };
  vis.ojo = materialOjo(mat("#0d0b10", { r: 0.15, unique: true }), U, new THREE.Vector4(0.85, 1.15, 0, 0));
  vis.brillo = materialOjo(mat("#ffffff", { emissive: "#ffffff", ei: 0.6, unique: true }), U, new THREE.Vector4(1, 1, 0.02, 0.03));
  vis.updateMatrix = function () {
    const sy = eye.scale.y;
    this.scale.y = sy < 1 ? 1 / Math.max(sy, 1e-3) : 1;
    U.value = cierreOjo(sy);
    THREE.Object3D.prototype.updateMatrix.call(this);
    // Adornos oscuros que la escena cuelga del ojo (delineado, pestañas).
    for (const ch of eye.children) if (!ch.userData.adornoOjo) adornoOjo(eye, ch);
  };
  return vis;
}
// blink 1 → scale.y 0.1; desde 0.85 ya se ve cerrado del todo.
const cierreOjo = (sy) => clamp((1 - sy) / 0.9 / 0.85);
// Delineado y pestañas (mallas oscuras del medio ojo de arriba, p. ej. la
// conductora de esc-c3): aplastados al centro quedaban de un hilo de 1 px que
// se partía en rayitas. Ahora bajan con el párpado y, cerrado el ojo, quedan
// volteados sobre el arco (curva hacia abajo, pestañas colgando), a 30 % de
// su alto. Los demás adornos (párpados de piel, ojeras) siguen como antes.
const _mAd = new THREE.Matrix4(), _mAd2 = new THREE.Matrix4();
const ADORNO_ALTO = 0.072; // alto del arco del delineado sobre el centro del ojo (abierto)
function adornoOjo(eye, ch) {
  ch.userData.adornoOjo = true;
  const c = ch.isMesh && ch.material && ch.material.color;
  const oscuro = c && 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b < 0.03;
  if (!oscuro || ch.position.y < -0.005) return;
  ch.updateMatrix = function () {
    THREE.Object3D.prototype.updateMatrix.call(this);
    const sy = eye.scale.y;
    if (sy >= 1) return;
    // En el plano del ojo (sin su aplastado): baja con el párpado hasta 30 %
    // de su alto y, casi cerrado, salta a volteado (sin pasar por un hilo).
    // Auditor caras v3 (25.066, fin del guiño): a medio cerrar la línea quedaba
    // flotando por encima del corte del párpado y la pupila se veía aplastada
    // debajo de ella. Ahora la punta del arco va siempre sobre el borde del
    // párpado (el mismo que corta el ojo en GLSL_PARPADO): línea y pupila
    // bajan juntas.
    const c = cierreOjo(sy), k = Math.min(1, c / 0.75);
    const S = c < 0.75 ? 1 - 0.7 * k : -0.3;
    const borde = ADORNO_ALTO * (1 - c * (1 - 0.08 / 0.94)); // arriba del párpado (v = 0.94 → 0.08) en el centro
    const ty = c < 0.75 ? borde - S * ADORNO_ALTO : 0.021;
    _mAd.makeScale(1, 1 / Math.max(sy, 1e-3), 1)
      .multiply(_mAd2.makeTranslation(0, ty, 0))
      .multiply(_mAd2.makeScale(1, S, 1));
    this.matrix.premultiply(_mAd);
  };
}
// La ceja es hija del ojo: con el aplastado bajaba hasta el ojo cerrado. Ahora
// solo baja un poco (20 % de lo que se cierra). Si la escena ya compensa el
// aplastado (guinar() de esc-c3 guarda la escala original en userData.sx y
// pone scale.x = sx / w), solo se suaviza lo que falta por compensar.
const _mCeja = new THREE.Matrix4();
function cejaQueNoCae(eye, brow) {
  brow.userData.adornoOjo = true; // la ceja no es un adorno del ojo
  brow.updateMatrix = function () {
    THREE.Object3D.prototype.updateMatrix.call(this);
    const sy = eye.scale.y;
    if (sy >= 1) return;
    const wc = clamp((this.userData.sx ?? this.scale.x) / this.scale.x, 1e-3, 1);
    const su = Math.min(1, sy / wc);
    if (su < 1) this.matrix.premultiply(_mCeja.makeScale(1, (1 - 0.2 * (1 - su)) / Math.max(su, 1e-3), 1));
  };
}

// Aplasta lo que queda por debajo de y = yb (k = cuánto queda de su alto).
function aplastarBajo(geo, yb, k = 0.3) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < yb) p.setY(i, yb + (y - yb) * k); }
  geo.computeVertexNormals();
  return geo;
}
export function toy(o = {}) {
  // Piel de arcilla: mate con un brillo aterciopelado cálido (sheen).
  const skinKey = "skin" + (o.skin ?? C.skin);
  if (!cacheMat.has(skinKey)) cacheMat.set(skinKey, new THREE.MeshPhysicalMaterial({ color: o.skin ?? C.skin, roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color("#ffd9c0"), sheenRoughness: 0.5, envMapIntensity: 0.8 }));
  const skin = cacheMat.get(skinKey);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); // rebote y giro general
  const hips = at(new THREE.Group(), 0, 0.62, 0); body.add(hips);
  const shirtMat = o.shirtMap ? mat("#ffffff", { map: o.shirtMap, r: 0.7, unique: true }) : mat(o.shirt ?? "#3b82f6", { r: 0.65 });
  const pantsMat = mat(o.pants ?? "#2b2f3a", { r: 0.7 });
  const shoeMat = mat(o.shoes ?? "#17171c", { r: 0.5 });
  // piernas
  const legs = {};
  for (const s of [-1, 1]) {
    const hip = at(new THREE.Group(), 0.17 * s, 0, 0); hips.add(hip);
    const thigh = at(mesh(G.cap(0.14, 0.18), pantsMat), 0, -0.16, 0); hip.add(thigh);
    const knee = at(new THREE.Group(), 0, -0.3, 0); hip.add(knee);
    const shin = at(mesh(G.cap(0.13, 0.12), pantsMat), 0, -0.1, 0); knee.add(shin);
    const foot = at(mesh(G.box(0.24, 0.13, 0.36, 0.06), shoeMat), 0, -0.25, 0.06); knee.add(foot);
    legs[s] = { hip, knee };
  }
  // torso
  const spine = at(new THREE.Group(), 0, 0.05, 0); hips.add(spine);
  // Auditor caras v3 (24.45 y 42.3 s): bajo el cinturón asomaba la media
  // esfera de abajo del torso, del color de la camisa, como un pañal. Ahora la
  // camisa termina en el cinturón (lo de abajo se aplasta) y la cadera es del
  // color del pantalón (como la de clienta()).
  const torso = at(mesh(aplastarBajo(G.cap(0.36, 0.34, 20), -0.025 - 0.33), shirtMat), 0, 0.33, 0); torso.scale.set(1, 1, 0.82); spine.add(torso);
  const belt = at(mesh(G.cyl(0.355, 0.36, 0.09), mat(o.belt ?? "#26201a", { r: 0.5 })), 0, 0.02, 0); belt.scale.set(1, 1, 0.82); spine.add(belt);
  const cadera = mesh(new THREE.SphereGeometry(0.346, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pantsMat);
  cadera.scale.set(1, 0.68, 0.815); spine.add(cadera);
  // brazos
  const arms = {};
  const dedos = {};
  const sleeve = o.sleeve === "skin" ? skin : shirtMat;
  for (const s of [-1, 1]) {
    const sh = at(new THREE.Group(), 0.43 * s, 0.6, 0); spine.add(sh);
    // Bola de hombro fija al torso: sin ella el brazo levantado se veía suelto (auditor v4).
    spine.add(at(mesh(G.sph(0.15, 24), sleeve), 0.365 * s, 0.585, 0));
    const up = at(mesh(G.cap(0.11, 0.2), sleeve), 0, -0.16, 0); sh.add(up);
    const el = at(new THREE.Group(), 0, -0.34, 0); sh.add(el);
    const fore = at(mesh(G.cap(0.1, 0.16), skin), 0, -0.13, 0); el.add(fore);
    const hand = at(new THREE.Group(), 0, -0.3, 0); el.add(hand);
    // Palma algo plana (la palma mira a -s·x): de canto ya no es una pelota.
    const palma = mesh(G.sph(0.115, 24), skin); palma.scale.set(...PALMA); hand.add(palma);
    // Pulgar: nace junto a la muñeca, del lado del índice, y apunta hacia
    // abajo, adelante y un poco a la palma (antes apuntaba a la muñeca y se
    // leía como un bulto). Su pose de reposo queda en thumb.userData.p0/r0.
    const thumb = at(mesh(G.cap(0.036, 0.075, 10), skin), -0.05 * s, -0.005, 0.098);
    thumb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.42 * s, -0.62, 0.66).normalize());
    thumb.userData.p0 = thumb.position.clone(); thumb.userData.r0 = thumb.rotation.clone(); hand.add(thumb);
    // Cuatro dedos de mano (auditor, 5 dic, 5.ª pasada: eran cortos y gordos,
    // se leían como dedos de pie). Ahora son finos, casi tan largos como la
    // palma, el del medio el más largo, con dos falanges que se doblan juntas:
    // la mano se cierra en puño de verdad. Orden: [0] meñique ... [3] índice
    // (el índice queda del lado del pulgar). Cada dedo es un grupo (hijo de
    // `hand` desde children[2]) cuyo children[0] es la falange de la base
    // (cápsula) y children[1] el nudillo con la punta.
    const fs = [];
    for (let i = 0; i < 4; i++) {
      const [P, D, r] = DEDO[i];
      const piv = at(new THREE.Group(), 0.004 * s, -0.064, -0.057 + i * 0.038);
      piv.add(at(mesh(G.cap(r, P, 10), skin), 0, -P / 2, 0));
      const nud = at(new THREE.Group(), 0, -P, 0); piv.add(nud);
      nud.add(at(mesh(G.cap(r * 0.94, D, 10), skin), 0, -D / 2, 0));
      hand.add(piv); fs.push(piv);
    }
    // Abiertos en abanico (las puntas se separan); al cerrar, las dos falanges
    // se doblan hacia la palma.
    dedos[s] = (k) => fs.forEach((f, i) => {
      f.rotation.set(-0.075 * (i - 1.5) * (1 + (1 - k) * 1.2), 0, -s * (0.1 + k * 1.4));
      f.children[1].rotation.set(0, 0, -s * (0.12 + k * 1.25));
    });
    dedos[s](0.35);
    arms[s] = { sh, el, hand };
  }
  // cabeza
  const neck = at(new THREE.Group(), 0, 0.72, 0); spine.add(neck);
  neck.add(at(mesh(G.cyl(0.11, 0.12, 0.14), skin), 0, 0.04, 0));
  const head = at(new THREE.Group(), 0, 0.42, 0); neck.add(head);
  const skull = mesh(G.sph(0.46, 40), skin); skull.scale.set(1, 1.02, 0.96); head.add(skull);
  // Oreja redonda del color de la piel (auditor, 5 dic: de perfil se leía una
  // ranura oscura): una concha ovalada que sale del cráneo, girada un poco
  // hacia adelante, con el borde enrollado en C (abierta hacia la cara).
  for (const s of [-1, 1]) {
    const ear = at(new THREE.Group(), 0.43 * s, -0.03, -0.01); ear.rotation.set(0, 0.35 * s, 0); head.add(ear);
    const concha = mesh(G.sph(0.085, 20), skin); concha.scale.set(0.42, 1, 0.78); concha.position.x = 0.012 * s; ear.add(concha);
    const borde = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 24, Math.PI * 1.55).rotateZ(Math.PI * 1.225), skin); borde.scale.set(1, 1.3, 1); borde.rotation.y = Math.PI / 2; borde.position.x = 0.03 * s; ear.add(borde);
  }
  const eyes = [];
  // Ojos pegados a la superficie de la cabeza (auditor, 5 dic: de perfil el ojo
  // y su brillo salían de la silueta). Cada ojo se apoya en el cráneo
  // (elipsoide 0.46 · [1, 1.02, 0.96]) y mira según la normal de ese punto.
  const SK = [0.46, 0.46 * 1.02, 0.46 * 0.96];
  for (const s of [-1, 1]) {
    const ex = 0.16, ey = 0.05;
    const ez = SK[2] * Math.sqrt(1 - (ex / SK[0]) ** 2 - (ey / SK[1]) ** 2);
    const nrm = new THREE.Vector3((ex * s) / SK[0] ** 2, ey / SK[1] ** 2, ez / SK[2] ** 2).normalize();
    const eye = at(new THREE.Group(), ex * s - nrm.x * 0.012, ey - nrm.y * 0.012, ez - nrm.z * 0.012); head.add(eye);
    eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm);
    // Casi al ras: sale 3 mm de la piel (de perfil ya no asoma de la silueta).
    // El ojo y su brillo van en `vis`, que deshace el aplastado del grupo y
    // cierra el ojo con un párpado (ver parpado()).
    const vis = parpado(eye);
    const e = mesh(G.sph(0.062, 24), vis.ojo, false); e.scale.set(0.85, 1.15, 0.25); vis.add(e);
    const br = at(mesh(G.sph(0.017, 10), vis.brillo, false), 0.02, 0.03, 0.011); br.scale.z = 0.3; vis.add(br);
    // Ceja apoyada en la frente: busca la profundidad (z del ojo) en la que
    // queda 6 mm sobre la piel.
    const browG = G.cap(0.022, 0.11, 8), bp = browG.attributes.position;
    // Curvada como la frente (de perfil la punta de adentro asomaba de la silueta).
    for (let i = 0; i < bp.count; i++) bp.setZ(i, bp.getZ(i) - bp.getY(i) ** 2 / 0.8);
    browG.computeVertexNormals();
    const brow = at(mesh(browG, mat(o.hairColor ?? C.hair, { r: 0.8 }), false), 0, 0.13, 0); brow.scale.z = 0.6; brow.rotation.z = Math.PI / 2 + 0.12 * s; eye.add(brow);
    eye.updateMatrix();
    for (let zl = 0.06, v = new THREE.Vector3(); zl > -0.12; zl -= 0.001) {
      v.set(0, 0.13, zl).applyMatrix4(eye.matrix);
      if (Math.hypot(v.x / SK[0], v.y / SK[1], v.z / SK[2]) < 1 + 0.006 / 0.45) { brow.position.z = zl; break; }
    }
    cejaQueNoCae(eye, brow);
    eyes.push({ eye, brow, s });
  }
  const nose = at(mesh(G.sph(0.07, 16), mat(o.skin2 ?? C.skin2, { r: 0.6 })), 0, -0.05, 0.45); nose.scale.set(1, 0.85, 0.8); head.add(nose);
  // Boca: media luna oscura pegada a la cara (sonrisa de juguete).
  const mouth = at(mesh(new THREE.CircleGeometry(0.075, 24, Math.PI, Math.PI), mat("#4a1616", { r: 0.6 }), false), 0, -0.165, 0.41);
  mouth.scale.y = 0.75; mouth.rotation.x = -0.25; head.add(mouth);
  const cheekM = mat("#e0705a", { r: 0.7, opacity: 0.35 });
  for (const s of [-1, 1]) { const ch = at(mesh(G.sph(0.06, 12), cheekM, false), 0.26 * s, -0.1, 0.36); ch.scale.set(1, 0.6, 0.3); head.add(ch); }

  // pelo, barba, lentes, casco
  const hairMat = mat(o.hairColor ?? C.hair, { r: 0.75 });
  if (o.hair === "wavy") {
    // Gorro liso que cubre atrás y arriba, con la línea del pelo alta al frente.
    const cap = capaPelo(0.49, Math.PI * 0.27, Math.PI * 0.45, Math.PI * 0.63, hairMat, 2);
    cap.castShadow = true; cap.position.set(0, 0.02, -0.02); head.add(cap);
    // Volumen ondulado arriba: pocas formas grandes para que se lea liso.
    for (const [x, y, z, sx, sy, sz, rz] of [
      [0.0, 0.38, 0.14, 0.36, 0.2, 0.3, 0.0], [-0.2, 0.33, 0.02, 0.27, 0.2, 0.32, 0.35], [0.21, 0.34, 0.0, 0.27, 0.2, 0.32, -0.3],
      [0.0, 0.34, -0.2, 0.4, 0.22, 0.32, 0.0], [0.08, 0.45, 0.05, 0.28, 0.14, 0.26, -0.15],
    ]) {
      const b = at(mesh(G.sph(1, 32), hairMat), x, y, z); b.scale.set(sx, sy, sz); b.rotation.z = rz; head.add(b);
    }
    // Onda del frente
    const wave = at(mesh(new THREE.TorusGeometry(0.16, 0.075, 12, 24, Math.PI * 1.1), hairMat), 0.06, 0.4, 0.27);
    wave.rotation.set(-0.35, 0.25, 2.6); head.add(wave);
  } else if (o.hair === "tufts") {
    // Pelo de verdad (pedido de Junior, 4 dic: «su pelo parece un casco»):
    // los lados rapados (una capa fina y pegada, un poco más clara) y arriba
    // mechones sueltos que dejan ver la forma, con la línea del pelo al frente.
    // La capa baja hasta el cuello por la nuca y se degrada a la piel.
    // Ronda 10 (auditor v10, 13.6 s y portada: el pelo de Junior se leía como
    // una cúpula de rizos con el borde marcado en la frente): solo para el de
    // lentes (Junior), flequillo de mechones irregulares que caen sobre la
    // frente, mechones sueltos junto a las orejas y menos volumen arriba.
    const flq = o.flequillo ?? !!o.glasses;
    const fade = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.95 });
    // Ronda 13: Junior (flq) lleva la nuca en mechones con punta (ver capaPelo).
    const base = capaPelo(0.468, Math.PI * 0.3, Math.PI * 0.5, Math.PI * 0.8, fade, 5, { piel: o.skin ?? C.skin, pelo: o.fadeColor ?? "#241912", banda: 0.26 }, flq ? { claro: "#6a4529", n: 24, alto: 0.34, semilla: 13 } : null);
    base.castShadow = true; base.position.set(0, 0, -0.01); head.add(base);
    let k = 7;
    const rnd = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
    // Ronda 6 (auditor v6: de espaldas seguía siendo una cúpula de bolitas
    // iguales): cada mechón es una hoja que termina en punta y se curva hacia
    // el cuero cabelludo, con la raíz levantada; atrás van en tejas (cada fila
    // tapa la raíz de la de abajo y deja una sombra), en tres tonos.
    const hairCol = new THREE.Color(o.hairColor ?? C.hair);
    const tonos = [hairMat, mat("#" + hairCol.clone().lerp(new THREE.Color("#7a5236"), 0.22).getHexString(), { r: 0.72 }), mat("#" + hairCol.clone().multiplyScalar(0.72).getHexString(), { r: 0.8 })];
    // Mechones: anillos de puntos sobre la parte de arriba de la cabeza.
    // Los anillos de abajo bajan por la nuca (auditor, 4 dic: de espaldas se veía
    // una franja con borde recto, como un gorro): cada vez más angostos y con el
    // borde irregular, para que la línea del pelo atrás no sea una raya.
    for (const [lat, n, len, atras] of [[0.12, 2, 0.16], [0.24, 8, 0.16], [0.4, 13, 0.15], [0.56, 18, 0.14], [0.72, 22, 0.12], [0.86, 24, 0.1], [1.0, 30, 0.07, 2.35], [1.17, 28, 0.06, 2.1], [1.33, 26, 0.055, 1.9], [1.49, 24, 0.05, 1.55], [1.64, 20, 0.045, 1.2], [1.78, 14, 0.04, 0.8]]) {
      for (let i = 0; i < n; i++) {
        const az = (i / n) * Math.PI * 2 + rnd() * 0.4;
        // En las dos filas más bajas, saltar algunos mechones deja el borde suelto.
        if (lat > 1.6 && rnd() < 0.3) continue;
        // Los anillos de abajo solo van atrás (la nuca), cada vez más cortos.
        if (atras && Math.abs(Math.atan2(Math.sin(az - Math.PI), Math.cos(az - Math.PI))) > atras) continue;
        // Al frente (az cerca de 0 = +z) el pelo nace más atrás: deja la frente.
        const front = Math.cos(az);
        // Junior: la fila de abajo del frente sube (deja la frente libre para
        // el flequillo de mechones sueltos, ver «cae»).
        const la = lat + (front > 0.35 ? (front - 0.35) * (flq && lat > 0.7 ? -0.05 : 0.35) : 0) + (atras ? (rnd() - 0.5) * 0.07 : 0);
        if (la > 1.9) continue;
        const r = 0.47;
        const x = Math.sin(az) * Math.sin(la) * r, z = Math.cos(az) * Math.sin(la) * r - 0.02, y = Math.cos(la) * r + 0.02;
        // Cada mechón va acostado sobre el cuero cabelludo y peinado hacia atrás.
        const nrm = new THREE.Vector3(x, y - 0.02, z + 0.02).normalize();
        // Arriba, peinado hacia atrás; los lados y la nuca, cortos y hacia arriba.
        // La nuca peinada hacia abajo, con largos distintos (agente E4, 4.ª pasada:
        // de espaldas se leían bolitas iguales).
        const flow = atras ? new THREE.Vector3((rnd() - 0.5) * 0.4, -1, 0) : new THREE.Vector3((rnd() - 0.5) * 0.5, 0.35, -1);
        flow.addScaledVector(nrm, -flow.dot(nrm)).normalize();
        const side = new THREE.Vector3().crossVectors(nrm, flow).normalize();
        // Atrás (la cara que se ve de espaldas) los mechones son más largos y
        // la raíz sube más: las filas se montan unas sobre otras.
        const detras = Math.max(0, -Math.cos(az)) * clamp((lat - 0.3) / 0.5);
        // Ronda 10 (Junior, el de lentes): menos volumen arriba (mechones más
        // pegados y delgados en la coronilla).
        const bajo = flq && !atras ? lerp(0.45, 1, clamp((lat - 0.3) / 0.6)) : 1;
        const alto = (atras ? 0.012 + rnd() * 0.015 : 0.035 + detras * 0.02) * bajo;
        const tuft = at(mesh(mechonGeo(), tonos[rnd() < 0.5 ? 0 : rnd() < 0.6 ? 1 : 2]), x + nrm.x * alto, y + nrm.y * alto, z + nrm.z * alto);
        tuft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, flow));
        // El centro de la hoja va media longitud adelante en el sentido del peinado.
        if (atras) tuft.scale.set(0.05 + rnd() * 0.035, 0.034 + rnd() * 0.02, len * (1.5 + rnd() * 0.7));
        else tuft.scale.set(0.065 + rnd() * 0.025, (0.05 + rnd() * 0.02) * lerp(0.7, 1, (bajo - 0.45) / 0.55), len * (1.15 + detras * 0.35 + rnd() * 0.2));
        tuft.position.addScaledVector(flow, tuft.scale.z * 0.35 * (atras ? 1 : detras));
        head.add(tuft);
      }
    }
    // Ronda 7 (auditor v7: de lejos el pelo seguía leyéndose como un bloque
    // de borde liso): mechones rebeldes, más largos y finos, que se levantan
    // del cuero cabelludo y salen del contorno (arriba, a los lados y en la
    // coronilla), cada uno con su largo y su inclinación. Ninguno cae sobre
    // la frente ni la cara.
    for (const [azg, lat, len0, tilt0] of [
      [-150, 0.35, 0.2, 0.55], [-118, 0.62, 0.22, 0.5], [-96, 0.88, 0.2, 0.45], [-80, 0.66, 0.24, 0.6], [-62, 0.48, 0.21, 0.55], [-40, 0.3, 0.22, 0.65],
      [-12, 0.2, 0.19, 0.5], [18, 0.26, 0.21, 0.5], [44, 0.36, 0.2, 0.6], [66, 0.55, 0.23, 0.55], [84, 0.74, 0.21, 0.5], [102, 0.9, 0.2, 0.45],
      [124, 0.6, 0.22, 0.55], [152, 0.42, 0.2, 0.6], [180, 0.3, 0.21, 0.6], [-176, 0.7, 0.18, 0.4], [168, 0.86, 0.17, 0.4], [-132, 0.95, 0.17, 0.4],
    ]) {
      // Los de la coronilla, más cortos y acostados (no llegan a la etiqueta «ME»).
      if (flq && lat < 0.4) continue;
      const len = len0 * 0.82 * (lat < 0.4 ? 0.8 : 1), tilt = tilt0 * (lat < 0.55 ? 0.42 : 0.72) * (flq ? 0.7 : 1);
      const az = (azg * Math.PI) / 180, r = 0.47;
      const base = new THREE.Vector3(Math.sin(az) * Math.sin(lat) * r, Math.cos(lat) * r + 0.02, Math.cos(az) * Math.sin(lat) * r - 0.02);
      const nrm = base.clone().setY(base.y - 0.02).setZ(base.z + 0.02).normalize();
      // Peinado hacia atrás y hacia afuera (lejos de la cara), levantado «tilt».
      const tan = new THREE.Vector3(Math.sin(az) * 0.8, 0.2, -1).addScaledVector(nrm, 0);
      tan.addScaledVector(nrm, -tan.dot(nrm)).normalize();
      const dir = tan.multiplyScalar(Math.cos(tilt)).addScaledVector(nrm, Math.sin(tilt)).normalize();
      const side = new THREE.Vector3().crossVectors(nrm, dir).normalize(), up = new THREE.Vector3().crossVectors(dir, side).normalize();
      const tuft = mesh(mechonGeo(), tonos[(azg + 200) % 3 === 0 ? 1 : 0]);
      tuft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, dir));
      tuft.scale.set(0.058, 0.04, len);
      tuft.position.copy(base).addScaledVector(nrm, 0.03).addScaledVector(dir, len * 0.6);
      head.add(tuft);
    }
    if (flq) {
      // Ronda 11 (auditor v11, 9.6–14.7: el pelo de Junior todavía se leía
      // como una masa compacta en el cuarto): mechones sueltos y finos que
      // salen del contorno de arriba y de los lados, más levantados que los
      // rebeldes y en el tono claro (la luz los recorta contra el fondo).
      // Ninguno va hacia la frente ni baja a la patilla de los lentes.
      let k2 = 11;
      const rnd2 = () => { k2 = (k2 * 16807) % 2147483647; return (k2 - 1) / 2147483646; };
      for (let i = 0; i < 40; i++) {
        const azg = -180 + (i / 40) * 360 + (rnd2() - 0.5) * 10;
        if (Math.abs(azg) < 40) continue; // el frente es del flequillo
        const lat = 0.5 + rnd2() * 0.42;
        if (lat > 0.8 && Math.abs(Math.abs(azg) - 90) < 35) continue; // lejos de las patillas
        const len = 0.075 + rnd2() * 0.04, tilt = 0.42 + rnd2() * 0.25;
        const az = (azg * Math.PI) / 180, r = 0.47;
        const base = new THREE.Vector3(Math.sin(az) * Math.sin(lat) * r, Math.cos(lat) * r + 0.02, Math.cos(az) * Math.sin(lat) * r - 0.02);
        const nrm = base.clone().setY(base.y - 0.02).setZ(base.z + 0.02).normalize();
        const tan = new THREE.Vector3(Math.sin(az) * 0.8 + (rnd2() - 0.5) * 0.6, 0.3, -1);
        tan.addScaledVector(nrm, -tan.dot(nrm)).normalize();
        const dir = tan.multiplyScalar(Math.cos(tilt)).addScaledVector(nrm, Math.sin(tilt)).normalize();
        const side = new THREE.Vector3().crossVectors(nrm, dir).normalize(), up = new THREE.Vector3().crossVectors(dir, side).normalize();
        const tuft = mesh(mechonGeo(), tonos[i % 3 === 2 ? 0 : 1]);
        tuft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, dir));
        tuft.scale.set(0.036, 0.026, len);
        tuft.position.copy(base).addScaledVector(nrm, 0.04).addScaledVector(dir, len * 0.55);
        head.add(tuft);
      }
      // Mechón que cae: nace en (az, lat) sobre el cuero cabelludo y baja por
      // la cabeza hasta la latitud «latFin» (siempre por encima de las cejas o
      // de la patilla de los lentes), un poco de lado («ladeo»).
      const cae = (azg, lat, latFin, ladeo, ancho, tono) => {
        const az = (azg * Math.PI) / 180, R = 0.475;
        const P = (la, a) => new THREE.Vector3(Math.sin(a) * Math.sin(la) * R, Math.cos(la) * R + 0.02, Math.cos(a) * Math.sin(la) * R - 0.02);
        const a1 = az + ladeo;
        const raiz = P(lat, az), punta = P(latFin, a1), medio = P((lat + latFin) / 2, (az + a1) / 2);
        const L = raiz.distanceTo(punta) / 2;
        const flow = punta.clone().sub(raiz).normalize();
        const nrm = medio.clone().setY(medio.y - 0.02).setZ(medio.z + 0.02).normalize();
        nrm.addScaledVector(flow, -nrm.dot(flow)).normalize();
        const side = new THREE.Vector3().crossVectors(nrm, flow).normalize();
        const tuft = mesh(mechonGeo(), tonos[tono]);
        tuft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, flow));
        tuft.scale.set(ancho, 0.032, L);
        // Centro de la cuerda, levantado lo que se hunde la curva de la cabeza.
        tuft.position.copy(raiz).add(punta).multiplyScalar(0.5).addScaledVector(nrm, (L * L) / (2 * R) + 0.012);
        head.add(tuft);
      };
      // Flequillo: largos distintos, cada uno ladeado a su manera; las puntas
      // quedan entre la línea del pelo y las cejas (no tapan los ojos).
      for (const [azg, lat, latFin, ladeo, ancho, tono] of [
        [-48, 0.78, 1.02, -0.12, 0.05, 0], [-30, 0.72, 1.1, -0.1, 0.06, 1], [-14, 0.7, 1.04, 0.05, 0.055, 0], [2, 0.66, 1.12, -0.06, 0.06, 2],
        [17, 0.7, 1.0, 0.1, 0.05, 1], [32, 0.72, 1.08, 0.08, 0.058, 0], [50, 0.8, 0.98, 0.14, 0.048, 2], [-6, 0.62, 0.95, 0.16, 0.045, 1],
      ]) cae(azg, lat - 0.06, latFin + 0.02, ladeo, ancho * 0.8, tono);
      // Junto a las orejas: mechones que bajan delante y encima de la oreja.
      for (const sd of [-1, 1]) for (const [azg, lat, latFin, ladeo, ancho, tono] of [[68, 0.95, 1.3, 0.05, 0.05, 0], [82, 1.0, 1.36, -0.04, 0.045, 1], [96, 1.02, 1.3, 0.06, 0.05, 2], [110, 1.0, 1.25, -0.05, 0.045, 0]]) cae(azg * sd, lat, latFin, ladeo * sd, ancho, tono);
      // Ronda 13 (auditor v13, 87.6–93.7: de espaldas, gorro compacto):
      // puntas sueltas en la nuca, sobre el borde en mechones de la capa.
      // Cuelgan hacia abajo y un poco hacia afuera, así rompen también el
      // contorno de la cabeza. Solo atrás (a más de 125° del frente): de
      // frente no se ven.
      let k3 = 23;
      const rnd3 = () => { k3 = (k3 * 16807) % 2147483647; return (k3 - 1) / 2147483646; };
      for (let i = 0; i < 14; i++) {
        const az = Math.PI + ((i + 0.5) / 14 - 0.5) * 1.9 + (rnd3() - 0.5) * 0.1, R = 0.478;
        const lat = 2.0 + rnd3() * 0.26 + (1 - Math.abs(Math.cos((az - Math.PI) * 0.8))) * -0.12;
        const base = new THREE.Vector3(Math.sin(az) * Math.sin(lat) * R, Math.cos(lat) * R + 0.02, Math.cos(az) * Math.sin(lat) * R - 0.02);
        const nrm = base.clone().setY(base.y - 0.02).setZ(base.z + 0.02).normalize();
        const tan = new THREE.Vector3((rnd3() - 0.5) * 0.5, -1, 0);
        tan.addScaledVector(nrm, -tan.dot(nrm)).normalize();
        const tilt = 0.18 + rnd3() * 0.22, len = 0.055 + rnd3() * 0.04;
        const dir = tan.multiplyScalar(Math.cos(tilt)).addScaledVector(nrm, Math.sin(tilt)).normalize();
        const side = new THREE.Vector3().crossVectors(nrm, dir).normalize(), up = new THREE.Vector3().crossVectors(dir, side).normalize();
        const tuft = mesh(mechonGeo(), tonos[i % 3]);
        tuft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, dir));
        tuft.scale.set(0.03 + rnd3() * 0.012, 0.02, len);
        tuft.position.copy(base).addScaledVector(dir, len * 0.5);
        head.add(tuft);
      }
    }
  } else if (o.hair === "short") {
    // Auditor v5: el casquete de borde recto dejaba la nuca calva (parecía un gorro).
    const cap = capaPelo(0.482, Math.PI * 0.3, Math.PI * 0.48, Math.PI * 0.72, hairMat, 6);
    cap.castShadow = true; cap.position.set(0, 0.012, -0.014); head.add(cap);
    for (const [x, y, z, sx, sy, sz, rz] of [[-0.13, 0.37, 0.12, 0.27, 0.14, 0.26, 0.3], [0.14, 0.38, 0.09, 0.28, 0.14, 0.28, -0.3], [0, 0.34, -0.17, 0.36, 0.17, 0.3, 0],
      // Mechones cortos en la frente: la línea del pelo no es una raya.
      ...[-58, -36, -14, 8, 30, 54].map((g, i) => { const a = (g * Math.PI) / 180, l = Math.PI * (0.285 + 0.018 * (i % 2)); return [Math.sin(a) * Math.sin(l) * 0.465, Math.cos(l) * 0.465 + 0.012, Math.cos(a) * Math.sin(l) * 0.465 - 0.014, 0.085, 0.075 + 0.02 * (i % 2), 0.05, (i % 2 ? 1 : -1) * 0.5]; })]) { const b = at(mesh(G.sph(1, 28), hairMat), x, y, z); b.scale.set(sx, sy, sz); b.rotation.z = rz; head.add(b); }
  }
  if (o.beard) {
    // Barba corta: banda de la mandíbula y la barbilla, bigote y patillas.
    // Ronda 8 (auditor v8: «mancha marrón oscura sobre el mentón»): tono más
    // claro y cálido, más corta y con textura de barba de pocos días.
    const BARBA = o.beardColor ?? "#5a3f2c";
    const bm = mat(BARBA, { r: 0.98 }); // más clara que el pelo (auditor: se leía como mascarilla)
    // Ronda 6 (auditor v6: «banda negra lisa que tapa media cara, la boca es
    // una rayita»): barba corta pegada a la piel (sigue la forma del cráneo a
    // 1 cm), que empieza bajo la boca, sube por la mandíbula hasta las
    // patillas, con el borde de arriba irregular y degradado a la piel.
    {
      const g = new THREE.SphereGeometry(1, 160, 96);
      const p = g.attributes.position, col = new Float32Array(p.count * 3);
      const cs = new THREE.Color(o.skin ?? C.skin), cb = new THREE.Color(BARBA), cc = new THREE.Color();
      const v = new THREE.Vector3();
      // Borde de arriba: bajo la boca al frente, sube por la mandíbula y
      // llega a la patilla delante de la oreja; ondulado (no una raya).
      const limite = (az) => {
        const aa = Math.abs(az);
        // Ronda 8: más corta (empieza más abajo en la barbilla y en la
        // mandíbula) y con el borde más irregular (puntas de pelo).
        return (aa < 0.32 ? 2.27 : aa < 1.05 ? lerp(2.27, 2.03, smooth((aa - 0.32) / 0.73)) : lerp(2.03, 1.78, smooth(clamp((aa - 1.05) / 0.4)))) + Math.sin(az * 15 + 1.3) * 0.03 + Math.sin(az * 27) * 0.016 + Math.sin(az * 53 + 0.7) * 0.012;
      };
      const LOW = 2.88, SIDE = 1.5;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize();
        let th = Math.acos(clamp(v.y, -1, 1)), az = Math.atan2(v.x, v.z);
        // Fuera de la barba: el vértice se lleva al borde más cercano (el
        // borde queda liso, sin escalones).
        if (Math.abs(az) > SIDE) az = Math.sign(az) * SIDE;
        const lim = limite(az);
        const d = Math.min(th - lim, LOW - th);
        th = clamp(th, lim, LOW);
        v.set(Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az));
        const dd = Math.min(d, (SIDE - Math.abs(Math.atan2(p.getX(i), p.getZ(i)))) * 1.5);
        const t = 1 / Math.sqrt((v.x / SK[0]) ** 2 + (v.y / SK[1]) ** 2 + (v.z / SK[2]) ** 2);
        const grosor = 0.003 + 0.009 * smooth(clamp(dd / 0.1)) + (dd > 0.05 ? 0.0015 * Math.sin(az * 61 + th * 47) : 0);
        v.multiplyScalar(t + grosor);
        p.setXYZ(i, v.x, v.y, v.z);
        // Textura: pintas de pelo (cada vértice con su propio tono) en vez
        // de un color liso; el borde se degrada a la piel.
        const h = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
        cc.copy(cs).lerp(cb, (0.25 + 0.55 * smooth(clamp(dd / 0.1))) * (0.72 + 0.5 * h));
        col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      head.add(mesh(g, new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.97 }), false));
    }
    // Bigote fino en dos mitades que bajan un poco hacia las comisuras.
    for (const s of [-1, 1]) {
      const st = at(mesh(G.cap(0.019, 0.072, 8), bm, false), 0.043 * s, -0.13, 0.43); st.rotation.set(-0.1, 0.32 * s, Math.PI / 2 + 0.28 * s);
      // Ronda 12: el eje del bigote se apoya en la piel (sobresale 2 cm como
      // máximo, sin hueco detrás) desde cualquier ángulo.
      pegarEje(st, 0.006, 0.55); head.add(st);
    }
    mouth.position.set(0, -0.19, 0.418); mouth.scale.set(0.95, 0.7, 1);
  }
  if (o.mustache) {
    const st = at(mesh(G.cap(0.045, 0.2, 8), hairMat), 0, -0.11, 0.44); st.rotation.z = Math.PI / 2; pegarEje(st, 0.012, 0.6); head.add(st);
  }
  if (o.glasses) {
    const frameM = new THREE.MeshPhysicalMaterial({ color: "#eef0f5", roughness: 0.3, clearcoat: 1 });
    // Ronda 7 (auditor v7: cristales naranjas que dejaban los ojos como
    // cuadros naranjas): cristal casi transparente, con un reflejo leve.
    const lensM = new THREE.MeshStandardMaterial({ color: "#e8f1ff", roughness: 0.12, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false });
    // Ronda 7 (auditor v7: de 3/4 de espaldas el aro del lado lejano y la
    // patilla asomaban de la cabeza como un bloque gris suelto): los lentes ya
    // no son planos. Cada vértice del aro, del cristal y de la patilla se
    // apoya sobre la superficie del cráneo (elipsoide SK) a una distancia fija,
    // así que siguen la curva de la cara y desde ningún ángulo salen de la
    // silueta de la cabeza más que unos milímetros.
    // Ronda 10 (auditor v10, 12.0 s: de tres cuartos el lente del lado lejano
    // flotaba fuera de la cara, más allá de la nariz): lentes un poco más
    // angostos y más metidos hacia la nariz, y el aro más pegado a la piel; en
    // el borde de afuera el aro se acerca todavía más (abraza la curva de la
    // cabeza), así desde ningún ángulo sale de la silueta de la cara.
    const W = 0.205, H = 0.132, CX = 0.142, Y0 = 0.05;
    const nrmS = new THREE.Vector3();
    // x, y en la cara (x como arco horizontal desde el centro) → punto sobre la piel + off por la normal.
    const sobrePiel = (x, y, off, out = new THREE.Vector3()) => {
      const yy = clamp(y, -0.44, 0.44), k = Math.sqrt(1 - (yy / SK[1]) ** 2), rx = SK[0] * k, rz = SK[2] * k;
      const a = x / ((rx + rz) / 2);
      out.set(rx * Math.sin(a), yy, rz * Math.cos(a));
      nrmS.set(out.x / SK[0] ** 2, out.y / SK[1] ** 2, out.z / SK[2] ** 2).normalize();
      return out.addScaledVector(nrmS, off);
    };
    const doblar = (g, cx, cy, off0) => {
      const p = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const x = cx + p.getX(i), pega = 1 - 0.6 * smooth(clamp((Math.abs(x) - 0.12) / 0.11));
        sobrePiel(x, cy + p.getY(i), (off0 + p.getZ(i)) * pega, v); p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      return g;
    };
    const gl = new THREE.Group(); head.add(gl);
    const fino = (sh) => new THREE.Shape(sh.getSpacedPoints(120));
    for (const s of [-1, 1]) {
      const outer = new THREE.Shape(); rr(outer, -W / 2, -H / 2, W, H, 0.045);
      const hole = new THREE.Path(); rr(hole, -W / 2 + 0.018, -H / 2 + 0.018, W - 0.036, H - 0.036, 0.03);
      const aroS = fino(outer); aroS.holes.push(new THREE.Path(hole.getSpacedPoints(120)));
      // Aro: de 1.1 a 2.6 cm sobre la piel (el ojo sale 3 mm).
      gl.add(mesh(doblar(new THREE.ExtrudeGeometry(aroS, { depth: 0.013, bevelEnabled: false, curveSegments: 4 }), CX * s, Y0, 0.008), frameM, false));
      gl.add(mesh(doblar(new THREE.PlaneGeometry(W - 0.03, H - 0.03, 16, 6), CX * s, Y0, 0.013), lensM, false));
      // Patilla pegada al cráneo desde la esquina de arriba del aro hasta
      // perderse bajo el pelo encima de la oreja.
      const curva = [];
      const x0 = CX + W / 2 - 0.006;
      for (const [x, y, off] of [[x0, 0.04, 0.012], [x0 + 0.03, 0.042, 0.009], [x0 + 0.07, 0.04, 0.008], [x0 + 0.12, 0.034, 0.007], [x0 + 0.17, 0.025, 0.006], [x0 + 0.22, 0.014, 0.005], [x0 + 0.27, 0.004, 0.002], [x0 + 0.31, -0.004, -0.004]]) {
        const v = sobrePiel(x, Y0 + y, off); v.x *= s; curva.push(v);
      }
      gl.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curva), 32, 0.0085, 6, false), frameM, false));
    }
    // Puente sobre la nariz, también curvo.
    gl.add(mesh(doblar(new THREE.BoxGeometry(2 * (CX - W / 2) + 0.03, 0.024, 0.014, 6, 1, 1), 0, Y0 + 0.03, 0.019), frameM, false));
  }
  if (o.hardhat) {
    const hm = mat(o.hardhat, { r: 0.42, env: 0.9 });
    const dome = at(mesh(new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hm), 0, 0.12, 0); dome.scale.set(1, 0.9, 1.05); head.add(dome);
    const brim = at(mesh(G.cyl(0.6, 0.6, 0.05, 40), hm), 0, 0.12, 0.05); brim.scale.set(1, 1, 1.1); head.add(brim);
    const band = at(mesh(G.cyl(0.47, 0.47, 0.06, 40), mat("#3a3226", { r: 0.6 })), 0, 0.16, 0); head.add(band);
  }
  if (o.vest) {
    const vm = mat(o.vest, { r: 0.6 });
    const vest = at(mesh(aplastarBajo(G.cap(0.375, 0.3, 20), (-0.025 - 0.35) / 0.95), vm), 0, 0.35, 0); vest.scale.set(1.02, 0.95, 0.86); spine.add(vest);
    const stripeM = mat("#e8eef5", { r: 0.2, emissive: "#ffffff", ei: 0.15 });
    for (const y of [0.25, 0.45]) { const st = at(mesh(G.cyl(0.39, 0.39, 0.05, 32), stripeM), 0, y, 0); st.scale.set(1, 1, 0.86); spine.add(st); }
  }
  if (o.apron) {
    const ap = at(mesh(G.box(0.5, 0.62, 0.05, 0.03), mat(o.apron, { r: 0.7 })), 0, 0.22, 0.31); ap.rotation.x = -0.08; spine.add(ap);
  }
  if (o.gi) {
    // Kimono de judo: el torso ya es blanco; cinturón de color.
    belt.material = mat(o.gi, { r: 0.6 });
    const lap = at(mesh(G.box(0.06, 0.5, 0.05, 0.02), mat(o.lapel ?? "#e6e6ea", { r: 0.8 })), 0.05, 0.38, 0.3); lap.rotation.z = 0.35; spine.add(lap);
  }

  // Ronda 12: la boca (media luna) se curva con la cara y queda a 4 mm de
  // la piel (antes era un disco plano inclinado, 1.5–2.5 cm por delante).
  pegarPlano(mouth, mouth.position.x, mouth.position.y, 0.004);
  root.userData = { body, hips, spine, head, neck, legs, arms, eyes, mouth, dedos };
  if (o.tag) { const tg = etiqueta(o.tag); tg.position.y = 2.82; root.add(tg); root.userData.tag = tg; }
  // Postura: valores en radianes; los que faltan quedan en cero.
  root.pose = (p = {}) => {
    body.position.y = p.y ?? 0; body.rotation.y = p.turn ?? 0; body.rotation.z = p.lean ?? 0; body.rotation.x = p.tilt ?? 0;
    spine.rotation.x = p.bend ?? 0; spine.rotation.y = p.twist ?? 0; spine.rotation.z = p.side ?? 0;
    neck.rotation.x = p.nod ?? 0; neck.rotation.y = p.look ?? 0; neck.rotation.z = p.cock ?? 0;
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      const A = arms[s];
      A.sh.rotation.set(p["sh" + n + "x"] ?? 0, p["sh" + n + "y"] ?? 0, (p["sh" + n + "z"] ?? 0.12) * s);
      A.el.rotation.set(p["el" + n] ?? -0.15, 0, 0);
      const Lg = legs[s];
      Lg.hip.rotation.set(p["hip" + n] ?? 0, 0, (p["hipz" + n] ?? 0) * s);
      Lg.knee.rotation.x = p["kn" + n] ?? 0;
    }
    const blink = p.blink ?? 0;
    for (const e of eyes) { e.eye.scale.y = 1 - blink * 0.9; e.brow.position.y = 0.13 + (p.brow ?? 0); }
    mouth.scale.set(p.smileW ?? 1, p.smile ?? 1, 1);
  };
  root.pose({});
  return root;
}
function rr(sh, x, y, w, h, r) {
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
  sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
  sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
}
export const roundedRectShape = (w, h, r) => { const s = new THREE.Shape(); rr(s, -w / 2, -h / 2, w, h, r); return s; };

// Ciclo de caminar: devuelve campos de pose para la fase ph (en ciclos).
export function walk(ph, amp = 1) {
  const a = Math.sin(ph * Math.PI * 2) * 0.55 * amp;
  return {
    hipL: a, hipR: -a, knL: Math.max(0, -Math.sin(ph * Math.PI * 2 - 0.6)) * 0.9 * amp, knR: Math.max(0, Math.sin(ph * Math.PI * 2 + 0.6)) * 0.9 * amp,
    shLx: -a * 0.8, shRx: a * 0.8, elL: -0.35, elR: -0.35, y: Math.abs(Math.cos(ph * Math.PI * 2)) * 0.05 * amp,
  };
}
// Parpadeo determinista: cerrado unos 0.12 s cada ~3 s.
export function blinkAt(t, seed = 0) {
  const period = 3.1 + (seed % 5) * 0.37;
  const ph = ((t + seed * 0.71) % period + period) % period;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
}

// ---------- utilería ----------
// Engranaje extruido.
export function gearGeo(r, teeth = 12, depth = 0.25, hole = 0.25, missing = []) {
  const s = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const q = i % 4;
    const broken = missing.includes(Math.floor(i / 4) % teeth);
    const rad = (q === 1 || q === 2) && !broken ? r : r * 0.82;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  const h = new THREE.Path(); h.absarc(0, 0, r * hole, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}
// Partículas de destellos (puntos) con posición calculada por tiempo.
export function sparkles(count, color, size = 0.06, seed = 1) {
  const r = prng(seed);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex(), sizeAttenuation: true });
  const pts = new THREE.Points(geo, m);
  pts.userData.seeds = Array.from({ length: count }, () => [r(), r(), r(), r()]);
  pts.frustumCulled = false;
  return pts;
}
let _dot;
export function dotTex() {
  if (_dot) return _dot;
  _dot = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  return _dot;
}
// Polvo: esferas suaves que crecen y se desvanecen.
export function dustPuff(count, color = "#d8c4a8", seed = 3) {
  const g = new THREE.Group();
  const r = prng(seed);
  // Granos chicos y muchos (auditor, 4 dic: las esferas grandes y translúcidas
  // se veían como burbujas). Cada grano cae un poco al final, como tierra.
  for (let i = 0; i < count * 4; i++) {
    const m = mesh(G.sph(0.045, 8), mat(color, { r: 1, opacity: 0.8, unique: true }), false);
    m.userData.d = [r() * 2 - 1, r() * 0.9 + 0.1, r() * 2 - 1, 0.5 + r() * 0.9];
    g.add(m);
  }
  g.update = (k, spread = 1.4) => {
    g.children.forEach((m) => {
      const [dx, dy, dz, s] = m.userData.d;
      const kk = clamp(k), e = E.out(kk);
      m.position.set(dx * spread * e, dy * 0.9 * e - 0.35 * kk * kk, dz * spread * e);
      m.scale.setScalar(Math.max(0.001, s * (1 - 0.6 * kk)));
      m.material.opacity = 0.75 * (1 - kk) * (k > 0 ? 1 : 0);
      m.visible = k > 0 && k < 1;
    });
  };
  g.update(0);
  return g;
}
// Moneda dorada.
export function coin(r = 0.25) {
  const g = new THREE.Group();
  const gm = mat(C.gold, { r: 0.3, m: 0.85, env: 1.2 });
  const body = mesh(G.cyl(r, r, r * 0.22, 40), gm); body.rotation.x = Math.PI / 2; g.add(body);
  const rim = mesh(new THREE.TorusGeometry(r * 0.92, r * 0.06, 8, 40), mat("#ffd45a", { r: 0.25, m: 0.9 })); rim.position.z = r * 0.11; g.add(rim);
  return g;
}
// Tuerca y tornillo.
export function nut(r = 0.12, color = C.purple) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; i === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.45, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.8, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: r * 0.08, bevelSegments: 2 });
  g.translate(0, 0, -r * 0.4);
  return mesh(g, mat(color, { r: 0.3, m: 0.6 }));
}
export function bolt(l = 0.45, color = "#2a2735") {
  const g = new THREE.Group();
  const m = mat(color, { r: 0.35, m: 0.7 });
  const head = mesh(G.cyl(0.11, 0.11, 0.08, 6), m); head.position.y = l / 2; g.add(head);
  const shaft = mesh(G.cyl(0.05, 0.05, l, 16), m); g.add(shaft);
  for (let i = 0; i < 6; i++) { const th = mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 16), m, false); th.rotation.x = Math.PI / 2; th.position.y = -l / 2 + 0.06 + i * 0.05; g.add(th); }
  return g;
}

// Texto 3D centrado (Poppins Bold). Devuelve un Group con la malla adentro.
export function text3d(font, str, o = {}) {
  const geo = new TextGeometry(str, { font, size: o.size ?? 1, depth: o.depth ?? 0.3, curveSegments: 6, bevelEnabled: true, bevelThickness: o.bevel ?? 0.05, bevelSize: o.bevelSize ?? 0.035, bevelSegments: 3 });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
  const front = o.mat ?? mat(o.color ?? C.white, { r: 0.35, m: 0.1 });
  const side = o.side ?? front;
  const m = mesh(geo, [front, side]);
  const g = new THREE.Group(); g.add(m);
  g.userData.w = bb.max.x - bb.min.x;
  return g;
}
// Temblor de cámara determinista que decae: devuelve [dx, dy].
export function shake(t, t0, amp = 0.15, dur = 0.5) {
  const k = (t - t0) / dur;
  if (k < 0 || k > 1) return [0, 0];
  const d = Math.pow(1 - k, 2) * amp;
  return [Math.sin(t * 91.3) * d, Math.cos(t * 73.7) * d];
}
// Etiqueta plana (canvas) que mira a la cámara si se le pide.
export function label(txt, o = {}) {
  const tex = textTex(txt, o);
  const w = o.width ?? 2, h = w * (o.h ?? 256) / (o.w ?? 1024);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  return m;
}

// Nube de juguete.
export function cloud(seed = 1, s = 1) {
  const r = prng(seed);
  const g = new THREE.Group();
  const m = mat("#ffffff", { r: 0.9, env: 0.5 });
  for (let i = 0; i < 6; i++) {
    const b = at(mesh(G.sph(0.5 + r() * 0.35, 20), m, false), (i - 2.5) * 0.45 + (r() - 0.5) * 0.2, r() * 0.25, (r() - 0.5) * 0.4);
    b.scale.y = 0.75; g.add(b);
  }
  g.scale.setScalar(s);
  return g;
}
function stripes(a, b, n = 8) {
  return canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * w) / n, 0, w / n + 1, h); } });
}
// Tienda pequeña con toldo, puerta, vitrina y letrero.
export function tienda(o = {}) {
  const g = new THREE.Group();
  const w = o.w ?? 1.8, h = o.h ?? 1.5, d = o.d ?? 1.4;
  const wallM = mat(o.wall ?? "#f3e6d6", { r: 0.8 });
  g.add(at(mesh(G.box(w, h, d, 0.08), wallM), 0, h / 2, 0));
  g.add(at(mesh(G.box(w + 0.12, 0.16, d + 0.12, 0.05), mat(o.roof ?? C.ink2, { r: 0.6 })), 0, h + 0.08, 0));
  const awning = at(mesh(G.box(w + 0.1, 0.08, 0.55, 0.03), mat("#ffffff", { map: stripes(o.aw1 ?? C.purple, o.aw2 ?? "#ffffff"), r: 0.6, unique: true })), 0, h * 0.72, d / 2 + 0.25);
  awning.rotation.x = 0.35; g.add(awning);
  g.add(at(mesh(G.box(0.42, 0.75, 0.06, 0.03), mat(o.door ?? "#6b3fd1", { r: 0.5 })), -w * 0.25, 0.38, d / 2 + 0.02));
  const glow = new THREE.MeshStandardMaterial({ color: "#ffe3a8", emissive: "#ffc46a", emissiveIntensity: o.lit ?? 0.6, roughness: 0.3 });
  const win = at(mesh(G.box(w * 0.38, 0.55, 0.06, 0.03), glow), w * 0.2, 0.55, d / 2 + 0.02); g.add(win);
  const sign = at(mesh(G.box(w * 0.7, 0.28, 0.06, 0.04), mat("#ffffff", { map: textTex(o.sign ?? "OPEN", { bg: o.signBg ?? C.ink2, color: "#fff", size: 150, w: 1024, h: 256, radius: 60 }), r: 0.5, unique: true })), 0, h * 0.9 + 0.1, d / 2 + 0.05);
  g.add(sign);
  g.userData = { win: glow, sign, awning };
  return g;
}
// Edificio alto con ventanas.
export function torre(o = {}) {
  const g = new THREE.Group();
  const w = o.w ?? 2.4, h = o.h ?? 9, d = o.d ?? 2.4;
  const tex = canvasTex(256, 1024, (c, W, H) => {
    c.fillStyle = o.color ?? "#2b3142"; c.fillRect(0, 0, W, H);
    for (let y = 20; y < H - 10; y += 34) for (let x = 14; x < W - 10; x += 34) { c.fillStyle = (x * 7 + y * 3) % 5 ? "#5d6a86" : "#9fb2d6"; c.fillRect(x, y, 22, 22); }
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.4 });
  g.add(at(mesh(G.box(w, h, d, 0.08), m), 0, h / 2, 0));
  g.add(at(mesh(G.box(w * 0.7, 0.5, d * 0.7, 0.06), mat("#20242f", { r: 0.5 })), 0, h + 0.25, 0));
  g.add(at(mesh(G.cyl(0.04, 0.04, 1.4, 8), mat("#cfd3dc", { m: 0.8, r: 0.3 })), 0, h + 1.2, 0));
  return g;
}
// Tubo que se dibuja a lo largo de una curva (para flechas de luz).
export function tuboLuz(points, color = "#a855f7", r = 0.06) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 80, r, 10, false);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.6) });
  const tube = new THREE.Mesh(geo, m);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 16), m);
  const g = new THREE.Group(); g.add(tube, head);
  const total = geo.index.count;
  g.reveal = (k) => {
    k = clamp(k);
    tube.geometry.setDrawRange(0, Math.floor((total * k) / 6) * 6);
    const p = curve.getPointAt(Math.max(0.001, k)), tg = curve.getTangentAt(Math.max(0.001, k));
    head.position.copy(p); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    g.visible = k > 0.001;
  };
  g.reveal(0);
  return g;
}

// Etiqueta discreta que siempre mira a la cámara («ME», «YOU»).
export function etiqueta(txt) {
  const tex = canvasTex(256, 104, (g, w, h) => {
    g.fillStyle = "rgba(18,17,29,0.82)"; roundRect(g, 4, 4, w - 8, h - 8, (h - 8) / 2); g.fill();
    g.lineWidth = 4; g.strokeStyle = "rgba(201,165,255,0.9)"; g.stroke();
    g.fillStyle = "#ffffff"; g.font = "700 56px Poppins"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(txt, w / 2, h / 2 + 3);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(1.15, 1.15, 1.15) }));
  sp.scale.set(0.62, 0.252, 1);
  sp.renderOrder = 20;
  return sp;
}
