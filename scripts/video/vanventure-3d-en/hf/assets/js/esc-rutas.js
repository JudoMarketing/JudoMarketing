// Escenas 4, 5 y 6 de «VanVenture MIA 3D» (borrador visual).
// 4 · dia (11 a 15 s): la van gris recorre de día tres lugares, uno por plano:
//     (a) 11.0-12.25 Wynwood: una pared enorme de murales abstractos, un
//     pintor con su spray, gente sacando fotos; (b) 12.25-13.3 la playa:
//     arena, mar turquesa, sombrillas, la caseta del salvavidas sobre pilotes y
//     el faro de Cape Florida al fondo; (c) 13.3-15 la Overseas Highway: puente
//     largo sobre agua turquesa, islotes con palmeras, el puente viejo al fondo.
// 5 · noche (15 a 19 s): al empezar se encienden las luces de adentro y los
//     faros; (a) 15.0-16.3 la terraza en la azotea con luces colgantes y el
//     skyline de Brickell; (b) 16.3-17.3 una calle de Wynwood con neón;
//     (c) 17.3-19 el muelle de South Pointe con la luna sobre el mar.
// 6 · ruta (19 a 21 s): un mapa de papel de juguete de Miami sobre una mesa
//     de picnic; un dedo traza una ruta punteada y detrás de él caen cuatro
//     chinchetas de colores con rebote.
// update(t) recibe los segundos del video y es determinista.
import * as THREE from "three";
import { prng, clamp, lerp, E, seg, mat, G, mesh, at, canvasTex, stage, walk, blinkAt, cloud, roundRect } from "./kit.js";
import { calle, sombras } from "./drf-kit.js";
import { MIA, sprinter, amigo, palmeraAlta, sedan } from "./vvm-kit.js";

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// Material que brilla (pasa el umbral del bloom con k > 1.3).
const luz = (c, k = 2.2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const plano = (w, d, m, y = 0) => { const p = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, false); p.position.y = y; p.receiveShadow = true; return p; };

// ---------------------------------------------------------------- cámara
// Cámara que orbita un punto c: az desde +x hacia +z, a distancia dist, alto h.
function orbita(cam, c, az, dist, h, ty) {
  cam.position.set(c.x + Math.cos(az) * dist, c.y + h, c.z + Math.sin(az) * dist);
  cam.lookAt(c.x, c.y + ty, c.z);
}
// Punto del fondo en la línea de vista: a dist de la cámara, lat a la derecha
// en pantalla, a la altura y.
function enVista(cp, tg, dist, lat, y) {
  const d = V3(tg.x - cp.x, 0, tg.z - cp.z).normalize(), r = V3(-d.z, 0, d.x);
  return V3(cp.x + d.x * dist + r.x * lat, y, cp.z + d.z * dist + r.z * lat);
}
// Ronda 3 (tamaños): lente más cerrado y cámara más lejos, para que la
// perspectiva no agrande la van frente a la gente de la acera. Mismo encuadre:
// la distancia crece en KF y la cámara baja (menos techo a la vista).
const FOV = 20, KF = Math.tan((17 * PI) / 180) / Math.tan((FOV / 2) * PI / 180);
function tele(cam, c, az, dist, h, ty, kh = 0.45) { orbita(cam, c, az, dist * KF, ty + (h - ty) * KF * kh, ty); }
// Ronda 4 (auditor v3: el tronco tapaba 70-90 % del cuadro en «beaches» y de
// noche las cortinillas casi negras parpadeaban): los cortes internos son un
// fundido corto. Justo después de pintar el cuadro (onAfterRender de la
// escena), se pinta el OTRO plano en un lienzo aparte y se mezcla encima con
// alfa k. poner(p, t) deja la escena (visibles, van, cámara, animaciones) en
// el plano p al segundo t. cortes: [[segundo, plano antes, plano después]].
function fundidos(S, poner, cortes, dur = 0.18) {
  let rt = null, quad = null, activo = null, dentro = false;
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const qm = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm); quad.frustumCulled = false; qs.add(quad);
  S.onAfterRender = (renderer, scene, camera) => {
    if (!activo || dentro) return;
    const destino = renderer.getRenderTarget();
    if (!destino) return;
    const [pOtro, pEste, alfa, t] = activo;
    if (!rt || rt.width !== destino.width || rt.height !== destino.height) {
      rt?.dispose();
      rt = new THREE.WebGLRenderTarget(destino.width, destino.height, { type: destino.texture.type, samples: destino.samples });
      qm.map = rt.texture; qm.needsUpdate = true;
    }
    dentro = true;
    poner(pOtro, t);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    poner(pEste, t);
    qm.opacity = alfa;
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.setRenderTarget(destino); renderer.render(qs, qc);
    renderer.autoClear = ac;
    dentro = false;
  };
  // Devuelve el plano que se pinta al segundo t y prepara la mezcla.
  return (t, pBase) => {
    activo = null;
    for (const [tc, pa, pb] of cortes) {
      const k = (t - (tc - dur / 2)) / dur; if (k <= 0 || k >= 1) continue;
      const p = k < 0.5 ? pa : pb;
      activo = [k < 0.5 ? pb : pa, p, k < 0.5 ? k : 1 - k, t];
      return p;
    }
    return pBase;
  };
}
function camEn(c, az, dist, h, ty) { const o = new THREE.Object3D(); orbita(o, c, az, dist, h, ty); return [o.position.clone(), V3(c.x, c.y + ty, c.z)]; }

// ---------------------------------------------------------------- la van
// Mancha suave (degradado radial con alfa) para luces en el piso y bajíos.
function manchaTex(c, c2 = c) {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, c); gr.addColorStop(0.55, c2); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
// Luz de los faros en el piso: abanico que sale del parachoques (v = 1) y se
// abre hacia adelante, con bordes suaves y desvanecida a lo largo.
function farosTex() {
  return canvasTex(128, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = y / h, u = (x / w - 0.5) * 2; // d: 0 en el parachoques (arriba del lienzo = −z), 1 lejos
      const ancho = 0.55 + 0.45 * Math.min(1, d * 1.6);
      const lado = Math.max(0, 1 - Math.pow(Math.abs(u) / ancho, 2.2));
      const largo = Math.pow(1 - d, 1.6) * Math.min(1, d * 12);
      const a = lado * largo, i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(255 * a);
    }
    g.putImageData(img, 0, 0);
  });
}
// Vidrio iluminado desde adentro: rosa claro arriba, magenta al medio, morado
// abajo; una raya diagonal de reflejo. tablero: la franja de abajo oscura.
function vidrioTex(tablero = false) {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#ffe6f6"); gr.addColorStop(0.22, "#ff8fd2"); gr.addColorStop(0.6, "#e0359f"); gr.addColorStop(1, "#5a1a6e");
    if (tablero) { gr.addColorStop(0.7, "#8a2585"); gr.addColorStop(0.74, "#1c1024"); gr.addColorStop(1, "#140a1c"); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r2 = g.createRadialGradient(w * 0.5, h * 0.12, 4, w * 0.5, h * 0.12, w * 0.7);
    r2.addColorStop(0, "rgba(255,255,255,.55)"); r2.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r2; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(w * 0.55, 0); g.lineTo(w * 0.75, 0); g.lineTo(w * 0.35, h); g.lineTo(w * 0.15, h); g.closePath(); g.fill();
  });
}
// Silueta de un amigo sentado visto por la ventana: solo cabeza redonda y
// hombros redondeados (ronda 3: los brazos y el cuello parecían antenas).
// Plano en XY (mira a +z local).
function silueta(m) {
  const g = new THREE.Group();
  const h = mesh(new THREE.CircleGeometry(0.27, 24), m, false); h.position.y = 0.56; g.add(h);
  const c = mesh(new THREE.CircleGeometry(0.5, 28, 0, PI), m, false); c.scale.y = 0.78; g.add(c);
  g.userData = { cabeza: h };
  return g;
}
function ventanasLuz(v) {
  const H = v.userData.alto, yV0 = 0.55 + 1.62, yV1 = H - 0.5, yc = (yV0 + yV1) / 2, hv = yV1 - yV0 - 0.06;
  const glow = new THREE.MeshBasicMaterial({ map: vidrioTex(), color: new THREE.Color(1.25, 1.25, 1.25), transparent: true, opacity: 0, depthWrite: false });
  const glowF = new THREE.MeshBasicMaterial({ map: vidrioTex(true), color: new THREE.Color(1.2, 1.2, 1.2), transparent: true, opacity: 0, depthWrite: false });
  const som = new THREE.MeshBasicMaterial({ color: "#3a0c3c", transparent: true, opacity: 0, depthWrite: false });
  const sils = [];
  // Ventanas laterales por lado: [z0, z1, siluetas [z, brazo]].
  const lado = (s) => [
    [-4.7, -3.38, [[-4.05, false]]],
    [-3.22, -1.58, [[-2.7, true], [-2.0, false]]],
    [-1.42, s < 0 ? 0.52 : 0.52, [[-0.95, false], [0.05, s < 0]]],
    [0.68, s < 0 ? 2.24 : 2.37, [[1.55, false]]],
  ];
  for (const s of [-1, 1]) {
    lado(s).forEach(([z0, z1, gente], i) => {
      const padre = s < 0 && i === 3 ? v.userData.partes.puerta : v;
      const x = s * (3.6 / 2 + 0.035) + (s < 0 && i === 3 ? -0.03 : 0);
      const p = mesh(new THREE.PlaneGeometry(z1 - z0, hv), glow, false);
      p.rotation.y = s * PI / 2; p.position.set(x, yc, (z0 + z1) / 2); p.renderOrder = 2; padre.add(p);
      for (const [z, br] of gente) {
        const si = silueta(som); si.rotation.y = s * PI / 2; si.position.set(x + s * 0.008, yV0 + 0.03, z);
        si.scale.setScalar(0.95); si.traverse((o) => { o.renderOrder = 3; }); padre.add(si); sils.push(si);
      }
    });
  }
  // Parabrisas: chofer y copiloto de espaldas a la luz.
  const pb = new THREE.Group(); pb.position.set(0, 0.55 + 2.22, 3.07); pb.rotation.x = -0.5; v.add(pb);
  const pf = mesh(new THREE.PlaneGeometry(3.6 - 0.42, 2.0), glowF, false); pf.position.z = 0.045; pf.renderOrder = 2; pb.add(pf);
  for (const x of [1.1, -1.1]) { const si = silueta(som); si.position.set(x, -0.62, 0.052); si.traverse((o) => { o.renderOrder = 3; }); pb.add(si); sils.push(si); }
  return {
    encender: (k) => { glow.opacity = k; glowF.opacity = k; som.opacity = 0.82 * k; },
    mover: (t) => sils.forEach((si, i) => {
      const { cabeza } = si.userData;
      cabeza.position.set(0.05 * Math.sin(t * 4.2 + i * 1.7), 0.56 + 0.035 * Math.abs(Math.sin(t * 4.2 + i)), 0);
      si.rotation.z = 0.06 * Math.sin(t * 4.2 + i * 1.7);
    }),
  };
}
// Van de la escena: va a lo largo de +x (rotación PI/2), la puerta mira a +z.
// Las ventanas son de vidrio opaco: para que se note la luz de adentro,
// el vidrio de ESTA van (material propio, no el compartido) brilla magenta.
function vanViva() {
  const v = sprinter();
  v.rotation.y = PI / 2;
  let vid = null;
  v.traverse((o) => {
    if (o.isMesh && o.material?.color && o.material.color.getHexString() === "25323b") {
      if (!vid) { vid = o.material.clone(); vid.emissive = new THREE.Color(MIA.magenta); vid.emissiveIntensity = 0; }
      o.material = vid;
    }
  });
  const pl = new THREE.PointLight(MIA.magenta, 0, 9, 1.6); pl.position.set(0, 3.0, -1); v.add(pl);
  // Ronda 2: la luz de adentro se ve por las ventanas como un degradado (más
  // clara arriba, junto a las tiras del techo), con un reflejo de vidrio y las
  // siluetas de los amigos que se mueven con la música. Son paneles finos
  // pegados por fuera del vidrio, dentro del marco de cada ventana.
  const vent = ventanasLuz(v);
  // Luz magenta que sale por los vidrios y pinta el piso a los dos lados.
  const derrame = new THREE.MeshBasicMaterial({ map: manchaTex("#ff4fb4"), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const s of [-1, 1]) { const d = mesh(new THREE.PlaneGeometry(4.2, 11).rotateX(-PI / 2), derrame, false); d.position.set(s * 3.4, 0.13, -0.6); v.add(d); }
  // Ronda 3: la luz de los faros es un degradado en el asfalto (fuerte junto
  // al parachoques, se abre y se desvanece), no conos de polígonos.
  const hazM = new THREE.MeshBasicMaterial({ map: farosTex(), color: "#ffe9b8", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const haz = mesh(new THREE.PlaneGeometry(4.4, 13).rotateX(-PI / 2), hazM, false); haz.position.set(0, 0.03, 4.75 + 6.5); haz.renderOrder = 2; v.add(haz);
  // Brillo suave junto a cada faro.
  const brilloM = new THREE.MeshBasicMaterial({ map: manchaTex("rgba(255,240,200,1)", "rgba(255,225,160,.35)"), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const s of [-1, 1]) { const b = mesh(new THREE.PlaneGeometry(1.3, 0.9), brilloM, false); b.position.set(s * 1.15, 0.55 + 0.82, 4.83); v.add(b); }
  v.userData.encender = (kL, kF) => {
    v.userData.luces(kL); v.userData.faros(kF);
    if (vid) vid.emissiveIntensity = 0.2 * kL;
    pl.intensity = 30 * kL;
    hazM.opacity = 0.55 * kF; brilloM.opacity = 0.9 * kF;
    vent.encender(kL); derrame.opacity = 0.32 * kL;
  };
  // Ronda 5 (auditor v4: «la van parece estacionada»): los rines son gris
  // oscuro sobre negro y con 6 rayos iguales el giro no se nota (y a 30 cps
  // casi se congela). Cada rueda lleva por fuera un tapacubos claro con UNA
  // franja blanca de centro a borde: sin simetría, el giro se lee siempre.
  const tapa = mat("#c9ced6", { r: 0.35, m: 0.5 }), franjaR = mat("#ffffff", { r: 0.4 });
  for (const r of v.userData.ruedas) {
    const s = Math.sign(r.position.x) || 1, ri = r.userData.R * 0.62;
    const c = mesh(G.cyl(ri * 0.42, ri * 0.42, 0.02, 20), tapa, false); c.rotation.z = PI / 2; c.position.x = s * 0.205; r.add(c);
    const f = mesh(new THREE.BoxGeometry(0.03, ri * 0.82, ri * 0.2), franjaR, false); f.position.set(s * 0.215, ri * 0.5, 0); r.add(f);
  }
  v.userData.fiesta = (t) => vent.mover(t);
  v.userData.mover = (x, z = 1.9, y = 0) => { v.position.set(x, y, z); v.userData.rodar(x); };
  return v;
}
// Ronda 5: la raya del centro de calle() es de trazos de 0.62 cada 1.2 (a la
// escala de la van, casi una línea punteada fina; muestreada cada 0.2 s se
// veía igual). Se esconde y se pinta una de trazos de 2.6 cada 6, como una
// raya real junto a una van de 9.6, para que el piso se vea correr.
function rayaLarga(c) {
  let m = null;
  for (const o of c.children) if (o.isMesh && o.position.z === 0 && Math.abs(o.position.y - 0.004) < 1e-4 && o.material?.color?.getHexString() === "f2c14e") { o.visible = false; m = o.material; }
  if (!m) return c;
  const L = c.userData.largo, geo = new THREE.BoxGeometry(2.6, 0.01, 0.13);
  for (let x = -L / 2 + 1; x < L / 2 - 2; x += 6) c.add(at(mesh(geo, m, false), x + 1.3, 0.006, 0));
  return c;
}
// Ronda 5: la van avanza DENTRO del cuadro. La cámara sigue el mismo punto
// que antes (los encuadres de cada lugar no cambian) y la van va un poco más
// rápido que ella: entra por la izquierda del encuadre y sale hacia la
// derecha (unos 200 px por lugar), con las ruedas girando. Velocidad pareja
// (E.lin): con una curva suave la van quedaba quieta en el cuadro al empezar y
// al terminar cada lugar. adelanto(k) = unidades de ventaja sobre el punto que mira la cámara.
const adelanto = (k, a, b) => lerp(a, b, k);
// Sombra que sigue a la van: la luz principal y su blanco se mueven con ella.
function sigueLuz(st, p, off) { st.key.position.set(p.x + off[0], p.y + off[1], p.z + off[2]); st.key.target.position.copy(p); }


// ---------------------------------------------------------------- personas
function respira(t, s = 0) { return { y: 0, look: 0.35 * Math.sin(t * 1.3 + s), nod: 0.06 * Math.sin(t * 2.1 + s), shLz: 0.12 + 0.04 * Math.sin(t * 2 + s), shRz: 0.12 + 0.04 * Math.sin(t * 2.2 + s), lean: 0.03 * Math.sin(t * 1.1 + s) }; }
function saluda(t, s = 0) { return { ...respira(t, s), shRz: 2.5, shRx: -0.2, elR: -0.5 + 0.45 * Math.sin(t * 12 + s) }; }
function baila(t, s = 0) {
  const b = Math.sin(t * 2 * PI * 2 + s);
  return { y: 0.06 * Math.abs(b), lean: 0.12 * b, look: 0.3 * Math.sin(t * 3 + s), shLz: 1.6 + 0.5 * b, shRz: 1.6 - 0.5 * b, elL: -1.3, elR: -1.3, hipL: 0.15 * b, hipR: -0.15 * b, knL: 0.2, knR: 0.2 };
}
function vivo(m, s) { m.userData.s = s; return m; }
function ojos(m, t) { const k = blinkAt(t, m.userData.s ?? 0); for (const e of m.userData.eyes ?? []) if (e.scale) e.scale.y = Math.max(0.1, 1 - k); }
// Camina de x0 a x0 + vel·(t − t0) en la línea z (dir +1 hacia +x).
function camina(m, t, t0, x0, z, vel) {
  const d = vel * (t - t0);
  m.position.set(x0 + d, 0, z); m.rotation.y = vel >= 0 ? PI / 2 : -PI / 2;
  m.pose({ ...walk(Math.abs(d) / 1.5), look: 0.2 * Math.sin(t * 1.7 + (m.userData.s ?? 0)) });
}

// ---------------------------------------------------------------- utilería común
function gaviota() {
  const g = new THREE.Group(), w = mat("#ffffff", { r: 0.7 }), gr = mat("#d3d8df", { r: 0.7 }), pu = mat("#3a3d44", { r: 0.7 });
  const b = mesh(G.sph(1, 14), w, false); b.scale.set(0.16, 0.14, 0.38); g.add(b);
  g.add(at(mesh(G.sph(0.12, 12), w, false), 0, 0.08, 0.36));
  const pico = at(mesh(new THREE.ConeGeometry(0.035, 0.16, 8), mat("#ffb02e")), 0, 0.07, 0.52); pico.rotation.x = PI / 2; g.add(pico);
  const alas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.1, 0.05, 0); g.add(p);
    p.add(at(mesh(G.box(0.55, 0.04, 0.3, 0.015), gr, false), s * 0.28, 0, 0));
    const pt = new THREE.Group(); pt.position.x = s * 0.55; p.add(pt);
    pt.add(at(mesh(G.box(0.4, 0.035, 0.22, 0.015), gr, false), s * 0.18, 0, -0.03));
    pt.add(at(mesh(G.box(0.14, 0.036, 0.2, 0.015), pu, false), s * 0.36, 0, -0.03));
    alas.push([p, pt, s]);
  }
  g.userData.aletear = (t, f = 3.2) => { const a = Math.sin(t * f * 2 * PI); for (const [p, pt, s] of alas) { p.rotation.z = s * 0.5 * a; pt.rotation.z = s * 0.35 * a; } };
  return g;
}
// Bandada: cada gaviota vuela en una recta por delante del fondo.
function bandada(scene, n, seed, area) {
  const r = prng(seed), gs = [];
  for (let i = 0; i < n; i++) {
    const g = gaviota(); scene.add(g);
    gs.push({ g, p: V3(area.x + (r() - 0.5) * area.w, area.y + r() * area.h, area.z + (r() - 0.5) * area.d), v: (r() < 0.5 ? -1 : 1) * (2.5 + r() * 1.5), f: r() * 9, s: 1 + r() * 0.3 });
  }
  return (t) => { for (const o of gs) { o.g.position.set(o.p.x + o.v * t, o.p.y + 0.5 * Math.sin(t * 1.5 + o.f), o.p.z); o.g.rotation.y = o.v > 0 ? PI / 2 : -PI / 2; o.g.rotation.z = 0.15 * Math.sin(t * 1.2 + o.f); o.g.scale.setScalar(o.s); o.g.userData.aletear(t + o.f); } };
}
function sol(scene, p, r = 7) {
  const s = at(mesh(G.sph(r, 32), luz("#fff3b8", 2.0), false), p.x, p.y, p.z); scene.add(s);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(r * 2.4, 40), new THREE.MeshBasicMaterial({ color: "#ffe9a0", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(p); scene.add(halo);
  return (cam) => halo.lookAt(cam.position);
}
function nubes(scene, cp, tg, seed, n = 5) {
  const r = prng(seed), ns = [];
  for (let i = 0; i < n; i++) {
    const c = cloud(seed + i, 5 + r() * 4); const d = 110 + r() * 60;
    c.position.copy(enVista(cp, tg, d, (r() - 0.5) * 0.5 * d, 28 + r() * 26)); c.lookAt(cp.x, c.position.y, cp.z); scene.add(c);
    ns.push([c, c.position.clone(), 0.6 + r() * 0.8]);
  }
  return (t) => { for (const [c, p, v] of ns) c.position.x = p.x + v * (t - 11); };
}
function aguaTex(c1, c2, seed, rep, rayas = 90) {
  const r = prng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    g.strokeStyle = c2; g.lineWidth = 4; g.lineCap = "round";
    for (let i = 0; i < rayas; i++) { const x = r() * w, y = r() * h, l = 18 + r() * 46; g.globalAlpha = 0.35 + r() * 0.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 7, x + l, y); g.stroke(); }
  }, { repeat: rep });
}
// Mural de Wynwood: formas abstractas de colores, sin letras ni firmas.
const PAL = ["#ff8a6b", "#ffd75e", "#7fe8c8", "#22e3ff", "#ff2f9e", "#7b2dff", "#ff5a1f", "#18c2b8", "#ffffff", "#1b1928", "#a6ff4d"];
function muralTex(seed) {
  const r = prng(seed), c = () => PAL[Math.floor(r() * PAL.length)];
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = PAL[Math.floor(r() * 8)]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { g.fillStyle = c(); g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.lineTo(x + 150 + r() * 220, 0); g.lineTo(x - 60 + r() * 120, h); g.lineTo(x - 320, h); g.closePath(); g.fill(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = c(); g.beginPath(); g.arc(r() * w, r() * h, 40 + r() * 120, 0, 2 * PI); g.fill(); }
    for (let i = 0; i < 4; i++) { g.strokeStyle = c(); g.lineWidth = 14 + r() * 16; g.beginPath(); g.arc(r() * w, r() * h, 50 + r() * 90, 0, 2 * PI); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.strokeStyle = c(); g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); const y = r() * h, x0 = r() * w * 0.6; for (let k = 0; k <= 60; k++) g.lineTo(x0 + k * 6, y + 26 * Math.sin(k * 0.16)); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = c(); const x0 = r() * w, y0 = r() * h; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { g.beginPath(); g.arc(x0 + a * 26, y0 + b * 26, 7, 0, 2 * PI); g.fill(); } }
    // Una cara abstracta (ojos grandes y sonrisa), como los murales de Wynwood.
    const fx = r() * w * 0.7 + 150, fy = h * 0.45, fr = 90 + r() * 40;
    g.fillStyle = c(); g.beginPath(); g.arc(fx, fy, fr, 0, 2 * PI); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(fx + s * fr * 0.38, fy - fr * 0.15, fr * 0.22, fr * 0.3, 0, 0, 2 * PI); g.fill(); g.fillStyle = "#1b1928"; g.beginPath(); g.arc(fx + s * fr * 0.38, fy - fr * 0.1, fr * 0.12, 0, 2 * PI); g.fill(); }
    g.strokeStyle = "#1b1928"; g.lineWidth = 10; g.beginPath(); g.arc(fx, fy + fr * 0.15, fr * 0.45, 0.2, PI - 0.2); g.stroke();
  });
}
function lata(color) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.045, 0.045, 0.16, 20), mat(color, { r: 0.35, m: 0.4 })), 0, 0.08, 0));
  g.add(at(mesh(G.cyl(0.04, 0.045, 0.012, 20), mat("#d9dde2", { r: 0.3, m: 0.8 })), 0, 0.166, 0));
  return g;
}
// ---- Ronda 2: detalles de Miami
// Sombra de la copa de una palmera (blanca con alfa; el material la tiñe).
function sombraPalmaTex(seed) {
  const r = prng(seed);
  const t = canvasTex(256, 256, (g, w, h) => {
    g.translate(w / 2, h / 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI + r() * 0.35, L = 92 + r() * 28, cv = 8 + r() * 10;
      g.save(); g.rotate(a);
      g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(L * 0.5, -cv - 4, L, cv * 0.4); g.quadraticCurveTo(L * 0.5, -cv + 4, 0, 4); g.fill();
      for (let k = 2; k < 13; k++) {
        const u = k / 13, x = L * u, y = -cv * Math.sin(u * PI) * 0.9 + cv * 0.4 * u * u, l = 24 * (1 - u * 0.65);
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + l * 0.55, y + s * l); g.lineTo(x + 5, y); g.fill(); }
      }
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, 13, 0, 2 * PI); g.fill();
  });
  t.center.set(0.5, 0.5);
  return t;
}
// Calcomanía cuadrada de lado s en el piso, partida en franjas de z para que
// siga el escalón de la acera: cortes = [[z0, z1, y], ...].
function calco(g, m, cx, cz, s, cortes, sz = s) {
  for (const [z0, z1, y] of cortes) {
    const a = Math.max(z0, cz - sz / 2), b = Math.min(z1, cz + sz / 2); if (b <= a) continue;
    const geo = new THREE.PlaneGeometry(s, b - a).rotateX(-PI / 2), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setY(i, 0.5 + (cz - (pos.getZ(i) + (a + b) / 2)) / sz);
    const p = mesh(geo, m, false); p.position.set(cx, y, (a + b) / 2); p.renderOrder = 1; g.add(p);
  }
}
// Sombras de las copas de las palmeras sobre la calle y las aceras (el sol
// está al fondo, así que las sombras vienen hacia la cámara). Se mecen.
function sombrasPalmas(g, xs, zs, cortes, seed, o = {}) {
  const texs = [sombraPalmaTex(seed), sombraPalmaTex(seed + 1), sombraPalmaTex(seed + 2)];
  const ms = texs.map((t) => new THREE.MeshBasicMaterial({ map: t, color: o.color ?? "#1b2a5a", transparent: true, opacity: o.op ?? 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const r = prng(seed), k = o.tam ?? 1;
  xs.forEach((x, i) => calco(g, ms[i % 3], x, zs[i % zs.length], (7.5 + r() * 2) * k, cortes, (5.2 + r()) * k));
  return (t) => texs.forEach((tx, i) => { tx.rotation = (o.mece ?? 0.05) * Math.sin(t * 1.3 + i * 2); });
}
// Bandera en su mástil, ondeando. w × h de la tela; alto del mástil.
function bandera(w, h, colores, alto) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.07, 0.1, alto, 10), mat("#e9edf2", { r: 0.35, m: 0.5 })), 0, alto / 2, 0));
  g.add(at(mesh(G.sph(0.15, 12), mat("#ffd75e", { r: 0.35, m: 0.5 })), 0, alto + 0.1, 0));
  const tex = canvasTex(128, 80, (c, W, H) => { colores.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, (i * H) / colores.length, W, H / colores.length + 1); }); });
  const geo = new THREE.PlaneGeometry(w, h, 18, 4); geo.translate(w / 2, 0, 0);
  const f = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.75 }), false);
  f.position.set(0.08, alto - h / 2 - 0.12, 0); g.add(f);
  const base = geo.attributes.position.array.slice();
  g.userData.ondear = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], k = x / w; p.setZ(i, 0.32 * k * Math.sin(t * 7 - x * 2.4) + 0.08 * Math.sin(t * 11 - x * 4)); p.setY(i, base[i * 3 + 1] - 0.1 * k * k + 0.05 * k * Math.sin(t * 5 - x * 1.8)); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}
// Destellos del sol en el agua: rayitas blancas que se prenden y apagan, más
// juntas en el camino entre la cámara y el sol.
function destellos(scene, cp, solP, n, seed, y, d0, d1, dentro = () => true) {
  const r = prng(seed), m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const dir = V3(solP.x - cp.x, 0, solP.z - cp.z).normalize(), lat = V3(-dir.z, 0, dir.x), ds = [];
  for (let i = 0; i < n; i++) {
    const d = d0 + (d1 - d0) * Math.pow(r(), 0.8), l = (r() - 0.5) * (0.12 + 0.35 * r()) * d;
    const x = cp.x + dir.x * d + lat.x * l, z = cp.z + dir.z * d + lat.z * l;
    if (!dentro(x, z)) continue;
    const p = mesh(new THREE.PlaneGeometry(0.02 * d, 0.0045 * d).rotateX(-PI / 2), m, false);
    p.position.set(x, y, z); p.rotation.y = Math.atan2(lat.x, lat.z) + PI / 2; scene.add(p);
    ds.push([p, r() * 9, 3 + r() * 5]);
  }
  return (t) => { for (const [p, f, w] of ds) p.scale.setScalar(Math.pow(Math.max(0, Math.sin(t * w + f)), 3)); };
}
// Lancha de 5 m (8.5 de largo) con su piloto y una estela en V detrás.
function estelaTex() {
  return canvasTex(512, 256, (g, w, h) => {
    const r = prng(5);
    for (let i = 0; i < 1400; i++) {
      const u = Math.pow(r(), 1.4), lado = r() < 0.5 ? -1 : 1, brazo = r() < 0.55;
      const v = brazo ? 0.5 + lado * (0.06 + 0.42 * u) + (r() - 0.5) * 0.05 : 0.5 + (r() - 0.5) * (0.08 + 0.3 * u);
      g.globalAlpha = Math.min(1, (1 - u) * (brazo ? 1.1 : 0.9) * (0.6 + r() * 0.5));
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse((1 - u) * w, v * h, 6 + r() * 10, 2 + r() * 3, 0, 0, 2 * PI); g.fill();
    }
  });
}
function bote(colorFranja, piloto) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c);
  const sh = new THREE.Shape(); sh.moveTo(-4.1, -1.35); sh.lineTo(1.8, -1.5); sh.quadraticCurveTo(3.7, -1.1, 4.4, 0); sh.quadraticCurveTo(3.7, 1.1, 1.8, 1.5); sh.lineTo(-4.1, 1.35); sh.closePath();
  const casco = mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }).rotateX(-PI / 2), mat("#ffffff", { r: 0.4 }));
  casco.position.y = -0.3; c.add(casco);
  const fr = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false }).rotateX(-PI / 2), mat(colorFranja, { r: 0.5 })); fr.scale.set(1.035, 1, 1.09); fr.position.y = 0.42; c.add(fr);
  c.add(at(mesh(G.box(7.4, 0.06, 2.4, 0.03), mat("#e9e1d0", { r: 0.8 })), -0.4, 0.72, 0));
  c.add(at(mesh(G.box(1.0, 1.1, 1.3, 0.1), mat("#f3f3f3", { r: 0.5 })), 0.4, 1.25, 0));
  const pb = at(mesh(G.box(0.06, 0.55, 1.2, 0.02), mat("#9fe0ff", { r: 0.1, opacity: 0.6 }), false), 0.95, 2.0, 0); pb.rotation.z = 0.35; c.add(pb);
  c.add(at(mesh(G.box(0.9, 0.7, 0.5, 0.06), mat("#2a2c31")), -3.8, 0.9, 0));
  if (piloto) { piloto.position.set(-0.8, 0.75, 0); piloto.rotation.y = PI / 2; c.add(piloto); }
  const est = mesh(new THREE.PlaneGeometry(36, 18).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: estelaTex(), transparent: true, depthWrite: false, opacity: 0.9 }), false);
  est.position.set(-4.1 - 18, 0.06, 0); est.renderOrder = 3; g.add(est);
  const spray = [];
  for (let i = 0; i < 8; i++) { const b = mesh(G.sph(0.22, 8), mat("#ffffff", { r: 0.6 }), false); g.add(b); spray.push(b); }
  g.userData.olas = (t) => {
    c.rotation.z = 0.05 + 0.025 * Math.sin(t * 9); c.rotation.x = 0.02 * Math.sin(t * 6);
    spray.forEach((b, i) => { const u = (t * 2.5 + i / 8) % 1, s = i % 2 ? 1 : -1; b.position.set(3.2 - u * 2.2, 0.15 + 0.6 * Math.sin(u * PI), s * (1.4 + u * 1.2)); b.scale.setScalar(1 - u * 0.7); });
    if (piloto) piloto.pose({ ...respira(t, 4), shRx: -0.9, shLx: -0.9, elL: -0.6, elR: -0.6, look: 0.25 * Math.sin(t * 1.4) });
  };
  return sombras(g);
}
// Palmera recortada contra el cielo de noche (verde muy oscuro).
function palmeraNoche(alto, semilla) {
  const p = palmeraAlta(alto, semilla);
  p.traverse((o) => { if (o.isMesh) o.material = mat(o.material.color.getHex() > 0x888888 ? "#1d2a2a" : "#1a1424", { r: 0.9, side: THREE.DoubleSide }); });
  return p;
}

// Primer plano (abajo del cuadro, detrás de los subtítulos): seto bajo con
// flores o murito pintado, a 0.8 de alto para no tapar las ruedas de la van.
function primerPlano(g, z, tipo, seed) {
  const r = prng(seed);
  if (tipo === "mural") {
    const t = muralTex(seed);
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(12, 1);
    g.add(at(mesh(G.box(220, 0.8, 0.5, 0.06), [mat("#efe6da"), mat("#efe6da"), mat("#efe6da"), mat("#efe6da"), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), mat("#efe6da")]), -40, 0.4, z));
  }
  const hojas = [mat("#4e9a46", { r: 0.85 }), mat("#66b552", { r: 0.85 })], flor = [MIA.magenta, MIA.amarillo, MIA.coral, "#ffffff"].map((c) => mat(c, { r: 0.6 }));
  for (let x = -110; x < 50; x += 2.4) {
    const sy = 0.5 + r() * 0.1, b = mesh(G.sph(1, 14), hojas[Math.floor(r() * 2)]); b.scale.set(1.3, sy, 0.8); b.position.set(x + r(), 0.15, z); g.add(b);
    for (let k = 0; k < 3; k++) { const fx = (r() - 0.5) * 1.4; g.add(at(mesh(G.sph(0.12, 8), flor[Math.floor(r() * 4)], false), b.position.x + fx, b.position.y + sy * Math.sqrt(1 - (fx / 1.3) ** 2) * 0.8, b.position.z + 0.2)); }
  }
}

// ================================================================ DÍA
// ---------- (a) Wynwood
function wynwood(st) {
  const g = new THREE.Group(), an = [];
  g.add(plano(500, 500, mat("#cfc2aa", { r: 0.95 }), -0.1));
  g.add(rayaLarga(calle({ largo: 220, ancho: 8, acera: 3 })));
  // La pared de murales: 7.5 de alto, paneles de 14 de largo.
  const zW = -7.6, hW = 7.5;
  const texs = [1, 2, 3, 4, 5, 6, 7].map((s) => muralTex(s * 31));
  for (let i = 0; i < 12; i++) {
    const x = -120 + i * 14;
    g.add(at(mesh(G.box(14, hW, 0.6, 0.05), mat("#e8e1d6", { r: 0.9 })), x, hW / 2, zW - 0.3));
    const m = new THREE.MeshStandardMaterial({ map: texs[i % 7], roughness: 0.85 });
    const p = mesh(new THREE.PlaneGeometry(13.6, hW - 0.3), m, false); p.position.set(x, hW / 2, zW + 0.02); p.receiveShadow = true; g.add(p);
    g.add(at(mesh(G.box(0.5, hW + 0.3, 0.8, 0.05), mat("#efe6da", { r: 0.8 })), x + 7, (hW + 0.3) / 2, zW - 0.3));
  }
  // Banderines de colores encima de la pared (se mueven con el viento).
  const band = [];
  for (let i = 0; i < 70; i++) {
    const f = mesh(new THREE.ConeGeometry(0.28, 0.6, 3), mat(PAL[i % 8], { r: 0.7 }), false);
    f.rotation.x = PI; f.position.set(-110 + i * 2.2, hW + 1.0 - 0.25 * Math.sin(((i % 5) / 5) * PI), zW + 0.1); g.add(f); band.push(f);
  }
  for (let i = 0; i < 16; i++) g.add(at(mesh(G.cyl(0.05, 0.05, 1.8, 8), mat("#2b2b33")), -110 + i * 10, hW + 0.6, zW + 0.1));
  // Galpones detrás de la pared, también pintados.
  const r = prng(77);
  for (let i = 0; i < 9; i++) {
    const h = 10 + r() * 4, w = 14 + r() * 6, x = -110 + i * 18;
    const m = new THREE.MeshStandardMaterial({ map: texs[(i + 3) % 7], roughness: 0.85 });
    g.add(at(mesh(G.box(w, h, 10, 0.1), [mat("#efe6da"), mat("#efe6da"), mat("#d9cfc0"), mat("#efe6da"), m, m]), x, h / 2, -16));
  }
  for (let i = 0; i < 10; i++) { const p = palmeraAlta(9 + r() * 2.5, 20 + i); p.position.set(-100 + i * 15 + r() * 4, 0, -10.3); g.add(p); }
  primerPlano(g, 8.0, "seto", 3);
  const cortesW = [[-7.14, -4.07, 0.106], [-4.07, 4.07, 0.012], [4.07, 7.14, 0.106]];
  an.push(sombrasPalmas(g, Array.from({ length: 16 }, (_, i) => -96 + i * 9.5 + (i % 3) * 1.7), [-5.6, 5.6, 1.2, -5.0, 6.0, -1.5], cortesW, 410, { op: 0.4 }));
  // El pintor: de espaldas, con el spray arriba; sale una nube de color.
  const pintor = vivo(amigo(5), 1); pintor.position.set(-3, 0.1, -6.3); pintor.rotation.y = PI; g.add(pintor);
  const spray = at(mesh(G.cyl(0.05, 0.05, 0.22, 14), mat(MIA.magenta, { r: 0.4 })), 0, -0.1, 0.02);
  pintor.userData.arms[1].hand.add(spray);
  const nube = new THREE.Group(); g.add(nube);
  const nm = mat(MIA.magenta, { r: 1, opacity: 0.7 });
  for (let i = 0; i < 14; i++) nube.add(mesh(G.sph(0.06, 8), nm, false));
  // Una amiga saca fotos con el teléfono; dos caminan por la acera.
  const foto = vivo(amigo(2), 2); foto.position.set(-12, 0.1, -5.0); foto.rotation.y = PI + 0.3; g.add(foto);
  const tel = at(mesh(G.box(0.12, 0.2, 0.02, 0.02), mat("#1b1928")), 0, -0.12, 0.06); foto.userData.arms[1].hand.add(tel);
  const c1 = vivo(amigo(1), 3), c2 = vivo(amigo(8), 4); g.add(c1, c2);
  const c3 = vivo(amigo(9), 5); g.add(c3);
  an.push((t) => {
    const k = Math.sin(t * 9) * 0.5 + 0.5;
    pintor.pose({ shRx: -2.6 + 0.25 * Math.sin(t * 6), shRz: 0.2 + 0.25 * Math.sin(t * 3), elR: -0.2, shLz: 0.2, look: 0.15 * Math.sin(t * 3), nod: -0.25 });
    pintor.updateMatrixWorld(true);
    const pt = spray.getWorldPosition(V3(0, 0, 0));
    nube.children.forEach((b, i) => { const u = ((t * 2.2 + i / 14) % 1); b.position.set(pt.x + Math.sin(i * 7.1) * 0.3 * u, pt.y + 0.05 + Math.cos(i * 3.3) * 0.25 * u, pt.z - 0.1 - 0.6 * u); b.scale.setScalar(0.6 + u * 2.4); });
    nm.opacity = 0.55 * (0.7 + 0.3 * k);
    // La fotógrafa sube el teléfono, saca la foto y lo baja para mirarla.
    const up = clamp(Math.sin(t * 2.6) * 1.6 + 0.6);
    foto.pose({ shRx: lerp(-0.7, -1.5, up), elR: lerp(-1.4, -0.9, up), shLx: -0.4, elL: -0.8, look: -0.1 + 0.15 * Math.sin(t * 2), nod: lerp(0.25, -0.05, up), y: 0.02 * Math.sin(t * 4) });
    // Ronda 5 (auditor v4, 11.6: «miden menos de la mitad de la van»): iban
    // 15-20 unidades detrás de la van, y con la cámara en diagonal eso los
    // dejaba un 30 % más lejos. Ahora caminan por el borde de la acera de
    // enfrente, a la altura de la van (2-3 % más lejos que ella): se ven a
    // escala real, van ≈ 1.7 personas.
    camina(c1, t, 11, 1.2, -4.85, 1.6); camina(c2, t, 11, 0.2, -5.4, 1.6); camina(c3, t, 11, 5.5, -4.3, -1.5);
    for (const m of [pintor, foto, c1, c2, c3]) m.position.y = 0.1;
    band.forEach((f, i) => { f.rotation.z = 0.25 * Math.sin(t * 4 + i * 0.7); });
  });
  return { g, an };
}
// ---------- (b) La playa
function sombrilla(c1, c2) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.04, 0.04, 2.6, 8), mat("#f5f1e8")), 0, 1.3, 0));
  const n = 8;
  for (let i = 0; i < n; i++) {
    const s = mesh(new THREE.ConeGeometry(1.45, 0.55, 3, 1, true, (i / n) * 2 * PI, (2 * PI) / n), mat(i % 2 ? c1 : c2, { r: 0.7, side: THREE.DoubleSide }));
    s.position.y = 2.6 - 0.27; g.add(s);
  }
  g.add(at(mesh(G.sph(0.07, 10), mat("#f5f1e8")), 0, 2.62, 0));
  return sombras(g);
}
function toalla(c) { return at(mesh(G.box(1.1, 0.03, 2.2, 0.01), mat(c, { r: 0.9 })), 0, 0.015, 0); }
// Caseta de salvavidas de Miami Beach: casita de colores sobre pilotes.
function salvavidas(c1, c2, c3) {
  const g = new THREE.Group(), bl = mat("#f7f3ea", { r: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(mesh(G.box(0.24, 2.4, 0.24, 0.04), bl), sx * 1.25, 1.2, sz * 1.05));
  g.add(at(mesh(G.box(3.4, 0.2, 3.0, 0.05), mat(c3, { r: 0.7 })), 0, 2.5, 0.25));
  // Casita a rayas verticales.
  const tex = canvasTex(256, 128, (c, w, h) => { const cs = [c1, "#ffffff", c2, "#ffffff", c3, "#ffffff"]; for (let i = 0; i < 12; i++) { c.fillStyle = cs[i % 6]; c.fillRect((i * w) / 12, 0, w / 12 + 1, h); } });
  const hm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  g.add(at(mesh(G.box(2.6, 2.1, 2.2, 0.08), hm), 0, 3.65, -0.1));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.7, 0.6, 0.04, 0.02), mat("#3a6a8a", { r: 0.2, m: 0.2 })), s * 0.65, 3.95, 1.01));
  g.add(at(mesh(G.box(0.7, 1.6, 0.04, 0.02), mat(c2, { r: 0.7 })), 0, 3.4, 1.02));
  const techo = at(mesh(G.box(3.2, 0.2, 3.0, 0.06), mat(c1, { r: 0.7 })), 0, 4.85, 0); techo.rotation.x = -0.12; g.add(techo);
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.08, 0.9, 0.08, 0.02), bl), s * 1.6, 3.05, 1.65));
  g.add(at(mesh(G.box(3.3, 0.08, 0.08, 0.02), bl), 0, 3.5, 1.65));
  const rampa = at(mesh(G.box(1.1, 0.12, 4.6, 0.04), bl), 0, 1.3, 3.55); rampa.rotation.x = 0.56; g.add(rampa);
  g.add(at(mesh(G.cyl(0.04, 0.04, 2.0, 8), bl), 1.4, 5.8, -0.8));
  const bandera = mesh(new THREE.PlaneGeometry(1.5, 1.0, 10, 2), mat("#ffcf2e", { r: 0.7, side: THREE.DoubleSide }), false); bandera.position.set(2.15, 6.3, -0.8); g.add(bandera);
  g.userData.bandera = bandera;
  return sombras(g);
}
// Faro de Cape Florida: torre blanca cónica de 30 con la linterna negra.
function faro() {
  const g = new THREE.Group(), bl = mat("#fbf8f1", { r: 0.7 }), ng = mat("#26282e", { r: 0.5 });
  g.add(at(mesh(G.cyl(1.35, 2.0, 25.5, 28), bl), 0, 12.75, 0));
  g.add(at(mesh(G.cyl(2.0, 2.0, 0.45, 28), ng), 0, 25.7, 0));
  g.add(at(mesh(G.cyl(1.15, 1.15, 2.2, 16), luz("#fff3c4", 1.4)), 0, 27.0, 0));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; g.add(at(mesh(G.box(0.12, 2.2, 0.12, 0.02), ng), Math.cos(a) * 1.18, 27.0, Math.sin(a) * 1.18)); }
  g.add(at(mesh(new THREE.ConeGeometry(1.5, 1.6, 16), ng), 0, 28.9, 0));
  g.add(at(mesh(G.cyl(0.08, 0.08, 1.1, 8), ng), 0, 30, 0));
  g.add(at(mesh(G.box(3.2, 3.0, 3.2, 0.1), bl), 2.4, 1.5, 0));
  return g;
}
function velero(c) {
  const g = new THREE.Group();
  const casco = mesh(G.box(1.6, 0.7, 5.2, 0.3), mat("#ffffff", { r: 0.6 })); casco.position.y = 0.2; g.add(casco);
  g.add(at(mesh(G.cyl(0.07, 0.07, 7, 8), mat("#d8d8d8")), 0, 3.9, 0.3));
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 6.2); sh.lineTo(3.0, 0.2); sh.closePath();
  const vela = mesh(new THREE.ShapeGeometry(sh), mat(c, { r: 0.7, side: THREE.DoubleSide }), false); vela.rotation.y = -PI / 2; vela.position.set(0, 0.9, 0.4); g.add(vela);
  return g;
}
function playa(st) {
  const g = new THREE.Group(), an = [];
  g.add(plano(600, 600, mat("#e9d3a6", { r: 0.95 }), -0.1));
  const arena = plano(600, 300, mat(MIA.arena, { r: 0.95 }), -0.004); arena.position.z = -7.0 - 150; g.add(arena);
  g.add(rayaLarga(calle({ largo: 220, ancho: 8, acera: 2.4, baldosa: "#f7e9d2" })));
  primerPlano(g, 7.4, "seto", 9);
  // Muro bajo de coral y fila de palmeras.
  g.add(at(mesh(G.box(220, 0.6, 0.5, 0.1), mat("#f0d6b8", { r: 0.9 })), 0, 0.3, -7.2));
  const r = prng(5);
  // (Ronda 4: sin la palmera 9, que tapaba el faro entre 12.6 y 12.9.)
  for (let i = 0; i < 16; i++) { const p = palmeraAlta(9 + r() * 2.5, 40 + i); p.position.set(-110 + i * 11 + r() * 3, 0, -8.6 - r() * 1.5); if (i !== 9) g.add(p); }
  // Mar y espuma.
  const marT = aguaTex(MIA.mar, "#bff6ff", 9, [50, 25]);
  const marM = new THREE.MeshStandardMaterial({ map: marT, roughness: 0.25, metalness: 0.1 });
  const mar = plano(900, 500, marM, 0.0); mar.position.z = -44 - 250; g.add(mar);
  const orilla = plano(900, 7, mat("#3fd6d0", { r: 0.3 }), 0.01); orilla.position.z = -42; g.add(orilla);
  const esp = [];
  for (let i = 0; i < 3; i++) { const e = plano(900, 0.5, mat("#ffffff", { r: 0.6, opacity: 0.85 }), 0.03 + i * 0.002); g.add(e); esp.push(e); }
  // Sombrillas, toallas y gente.
  const cols = [[MIA.coral, "#ffffff"], [MIA.amarillo, MIA.turquesa], [MIA.magenta, "#ffffff"], [MIA.menta, MIA.coral], ["#7b2dff", MIA.amarillo], [MIA.cian, "#ffffff"]];
  for (let i = 0; i < 16; i++) {
    const s = sombrilla(...cols[i % 6]); const x = -95 + i * 7 + r() * 3, z = -14 - r() * 18;
    s.position.set(x, 0, z); s.rotation.z = (r() - 0.5) * 0.12; g.add(s);
    const tw = toalla(PAL[i % 8]); tw.position.set(x + 1.3, 0.015, z + 0.3); tw.rotation.y = r() * 0.6; g.add(tw);
  }
  const cortesP = [[-6.54, -4.07, 0.106], [-4.07, 4.07, 0.012], [4.07, 6.54, 0.106]];
  an.push(sombrasPalmas(g, Array.from({ length: 18 }, (_, i) => -100 + i * 9 + (i % 4) * 1.3), [-5.2, 5.4, 1.4, -5.0, 5.8, -1.2], cortesP, 430, { op: 0.4 }));
  const ban = bandera(2.3, 1.4, [MIA.coral, MIA.turquesa], 7.8); ban.position.set(-20, 0.1, -5.6); g.add(ban);
  an.push((t) => ban.userData.ondear(t));
  // Más vida: una amiga toma sol boca abajo y patalea; otro trota por la arena.
  const tsol = vivo(amigo(6), 9); tsol.rotation.set(PI / 2, 0.5, 0); g.add(tsol);
  const tw0 = toalla(MIA.magenta); tw0.position.set(-1.6, 0.015, -16.4); tw0.rotation.y = 0.5; g.add(tw0);
  const trote = vivo(amigo(7), 10); g.add(trote);
  an.push((t) => {
    tsol.position.set(-1.6 - 0.95 * Math.sin(0.5), 0.33, -16.4 - 0.95 * Math.cos(0.5));
    tsol.pose({ knL: 1.3 + 0.55 * Math.sin(t * 5), knR: 1.3 + 0.55 * Math.sin(t * 5 + 2.2), shLx: -2.7, shRx: -2.7, elL: -1.5, elR: -1.5, look: 0.3 * Math.sin(t * 1.5), nod: -0.5 });
    const d = 4.2 * (t - 12.25); trote.position.set(-34 + d, 0, -21); trote.rotation.y = PI / 2;
    trote.pose({ ...walk(d / 1.1), lean: 0.12, y: 0.08 * Math.abs(Math.sin(d * 2.85)) });
  });
  const sv1 = salvavidas("#ff5d8f", "#ffd75e", "#29c6d8"); sv1.position.set(-16, 0, -24); sv1.rotation.y = PI + 0.2; g.add(sv1);
  const sv2 = salvavidas("#7b2dff", "#7fe8c8", "#ff8a6b"); sv2.position.set(-58, 0, -27); sv2.rotation.y = PI - 0.15; g.add(sv2);
  // Dos amigos se pasan una pelota de playa; otro saluda junto a la caseta.
  const a = vivo(amigo(3), 6), b = vivo(amigo(4), 7), c = vivo(amigo(0), 8);
  // Ronda 5 (auditor v4, 12.5: la de rosa medía la mitad de la van): estaban
  // 14-20 unidades detrás de la van. Juegan más cerca, junto al muro, y una
  // amiga camina por el paseo a la altura de la van (a escala real).
  a.position.set(-2.5, 0, -10.2); b.position.set(-8.5, 0, -12.4); c.position.set(-13.5, 0, -17); g.add(a, b, c);
  const paseo = vivo(amigo(2), 11); g.add(paseo);
  an.push((t) => { camina(paseo, t, 12.25, -1.6, -4.5, 1.5); paseo.position.y = 0.1; });
  const pel = new THREE.Group(); g.add(pel);
  for (let i = 0; i < 6; i++) pel.add(mesh(new THREE.SphereGeometry(0.32, 16, 12, (i / 6) * 2 * PI, (2 * PI) / 6), mat(["#ff2f9e", "#ffffff", "#ffd75e", "#ffffff", "#22e3ff", "#ffffff"][i], { r: 0.5 })));
  // Cosas lejanas: faro, veleros, nubes, sol, gaviotas (se ubican en la
  // línea de vista de la cámara a mitad del plano).
  const [cp, tg] = camEn(V3(0, 0, 1.9), 0.69, 36, 8.5, 3.2);
  // Ronda 4 (auditor v3: «no está el faro»): estaba detrás del titular. Ahora
  // está en una punta de arena en el mar, a 11 de alto (unas 6 personas), y
  // la cámara lo pasea de x≈510 a x≈870 entre 12.4 y 13.55, con la punta
  // debajo de las etiquetas (y≈480-500) y la base en y≈740-775.
  const f = faro(); f.scale.setScalar(0.36); f.position.set(-120, 0, -105); f.rotation.y = 0.8; g.add(f);
  const isla = mesh(G.sph(1, 24), mat("#f1ddb0", { r: 0.95 })); isla.scale.set(13, 0.9, 6); isla.position.set(-117, -0.35, -104); g.add(isla);
  for (let i = 0; i < 4; i++) { const p = palmeraAlta(8 + i % 2, 60 + i); p.scale.setScalar(0.42); p.position.set(f.position.x + 3.5 + i * 2.2, 0.2, f.position.z + (i % 2 ? 1.5 : -1.2)); g.add(p); }
  const v1 = velero(MIA.coral), v2 = velero(MIA.amarillo); g.add(v1, v2);
  const pv1 = enVista(cp, tg, 120, 10, 0), pv2 = enVista(cp, tg, 170, -8, 0);
  an.push((t) => {
    marT.offset.x = t * 0.04; marT.offset.y = Math.sin(t * 0.8) * 0.02;
    esp.forEach((e, i) => { e.position.z = -40.2 - i * 1.6 + 0.9 * Math.sin(t * 1.8 + i * 1.7); e.scale.z = 1 + 0.4 * Math.sin(t * 2 + i); });
    // Pelota: va de a a b y vuelve (0.9 s por pase).
    const ph = (t - 12) / 0.9, i = Math.floor(ph), u = ph - i;
    const A = (i % 2 === 0 ? a : b).position, B = (i % 2 === 0 ? b : a).position;
    pel.position.set(lerp(A.x, B.x, u), 2.3 + 2.4 * Math.sin(u * PI), lerp(A.z, B.z, u)); pel.rotation.set(t * 5, t * 3, 0);
    const mira = (m, o) => Math.atan2(o.x - m.position.x, o.z - m.position.z);
    a.rotation.y = mira(a, b.position); b.rotation.y = mira(b, a.position);
    const brazos = (cerca) => ({ shLx: -2.6 * cerca, shRx: -2.6 * cerca, elL: -0.3, elR: -0.3 });
    a.pose({ ...respira(t, 1), ...brazos(clamp(1 - Math.min(u, 1 - u) * 4) * (i % 2 ? 1 : 0.4)), y: 0.05 * Math.abs(Math.sin(t * 5)) });
    b.pose({ ...respira(t, 2), ...brazos(clamp(1 - Math.min(u, 1 - u) * 4) * (i % 2 ? 0.4 : 1)), y: 0.05 * Math.abs(Math.sin(t * 5 + 1)) });
    c.rotation.y = 0.6; c.pose(saluda(t, 3));
    for (const sv of [sv1, sv2]) { const bp = sv.userData.bandera.geometry.attributes.position; for (let k = 0; k < bp.count; k++) { const x = bp.getX(k); bp.setZ(k, 0.16 * Math.sin(t * 8 + x * 4) * (x + 0.75)); } bp.needsUpdate = true; }
    v1.position.set(pv1.x + (t - 12) * 1.2, 0.1 * Math.sin(t * 2), pv1.z); v1.rotation.y = PI / 2; v1.rotation.z = 0.05 * Math.sin(t * 1.7);
    v2.position.set(pv2.x - (t - 12) * 0.9, 0.1 * Math.sin(t * 2 + 1), pv2.z); v2.rotation.y = -PI / 2; v2.rotation.z = 0.05 * Math.sin(t * 1.4);
  });
  return { g, an, cp, tg };
}
// ---------- (c) Overseas Highway
function islote(r, semilla) {
  const g = new THREE.Group(), rr = prng(semilla);
  const s = mesh(G.sph(1, 28), mat("#f1ddb0", { r: 0.95 })); s.scale.set(r, 0.9, r * 0.6); g.add(s);
  for (let i = 0; i < 5; i++) { const b = mesh(G.sph(1, 16), mat(i % 2 ? "#3f8f4a" : "#5aa84f", { r: 0.9 })); b.scale.set(r * 0.25, 1.4, r * 0.18); b.position.set((rr() - 0.5) * r, 0.5, (rr() - 0.5) * r * 0.4); g.add(b); }
  for (let i = 0; i < Math.max(2, Math.round(r / 3)); i++) { const p = palmeraAlta(8 + rr() * 3.5, semilla + i); p.position.set((rr() - 0.5) * r * 1.1, 0.4, (rr() - 0.5) * r * 0.5); g.add(p); }
  return sombras(g);
}
function cayos(st) {
  const g = new THREE.Group(), an = [];
  // Ronda 2: agua de dos tonos. El fondo es el canal profundo (azul); encima,
  // bajíos turquesa claro de borde suave alrededor de los islotes y a lo largo
  // del puente, con arena que se trasluce en el centro.
  const aguaT = aguaTex("#1690c2", "#8fe3ff", 21, [70, 70], 80);
  const agua = plano(900, 900, new THREE.MeshStandardMaterial({ map: aguaT, roughness: 0.25, metalness: 0.1 }), 0); g.add(agua);
  const bajoT = manchaTex("rgba(196,255,238,1)", "rgba(96,232,214,.92)");
  const bajoM = new THREE.MeshStandardMaterial({ map: bajoT, transparent: true, depthWrite: false, roughness: 0.3 });
  // Ronda 4 (auditor v3, 14.4-15.0: «mancha turquesa desenfocada en el 30 %
  // de abajo»): sin bajíos delante del puente; ahí el agua es el canal azul
  // con sus rayitas de olas, nítido y con contraste.
  const bajios = [[-40, -50, 46, 22], [-120, -70, 70, 30], [10, -90, 56, 26], [-30, -22, 30, 18], [-75, -60, 40, 26], [-12, -75, 30, 18], [-120, -30, 36, 22], [-160, -80, 46, 28], [25, -50, 26, 16],
    [-70, -10, 50, 10], [-190, -20, 60, 18]];
  bajios.forEach(([x, z, sx, sz], i) => { const b = mesh(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), bajoM, false); b.scale.set(sx, 1, sz); b.rotation.y = (i % 3 - 1) * 0.15; b.position.set(x, 0.015 + i * 0.0004, z); b.renderOrder = 1; g.add(b); });
  // Una lancha corre al lado del puente, en el agua de adelante, con su estela.
  const bt = bote(MIA.coral, vivo(amigo(9), 50)); g.add(bt);
  // El puente: tablero a 4.2, barandas, pilares cada 12.
  const yD = 4.2, hor = mat("#e6e1d8", { r: 0.85 }), hor2 = mat("#cfc8bb", { r: 0.85 });
  g.add(at(mesh(G.box(300, 0.8, 9.4, 0.1), hor), -90, yD - 0.4, 0));
  g.add(at(mesh(G.box(300, 0.02, 8.4, 0.01), mat("#55575f", { r: 0.9 })), -90, yD + 0.005, 0));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(300, 0.85, 0.35, 0.08), hor), -90, yD + 0.42, s * 4.5));
  for (let x = -238; x < 60; x += 4) g.add(at(mesh(new THREE.BoxGeometry(2, 0.012, 0.14), mat("#f4f1ea")), x, yD + 0.02, 0));
  for (const s of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(300, 0.012, 0.12), mat("#ffd23f")), -90, yD + 0.02, s * 3.9));
  for (let x = -234; x < 60; x += 12) { g.add(at(mesh(G.box(1.4, yD - 0.8, 1.4, 0.1), hor2), x, (yD - 0.8) / 2, -2.6)); g.add(at(mesh(G.box(1.4, yD - 0.8, 1.4, 0.1), hor2), x, (yD - 0.8) / 2, 2.6)); g.add(at(mesh(G.box(1.6, 0.5, 7.2, 0.08), hor2), x, yD - 1.0, 0)); }
  // El puente viejo al fondo, con un tramo caído.
  const viejo = mat("#d9c7a8", { r: 0.9 });
  for (let x = -230; x < 60; x += 14) {
    if (x > -100 && x < -70) continue;
    g.add(at(mesh(G.box(14, 0.9, 6, 0.1), viejo), x, 3.4, -38));
    g.add(at(mesh(G.box(1.8, 3.0, 5, 0.1), viejo), x - 7, 1.5, -38));
  }
  // Islotes con palmeras.
  for (const [x, z, r, s] of [[-30, -22, 9, 81], [-75, -60, 14, 91], [-12, -75, 10, 71], [-120, -30, 12, 61], [-160, -80, 16, 51], [25, -50, 8, 41]]) { const i = islote(r, s); i.position.set(x, 0, z); g.add(i); }
  // Un auto que viene de frente por el otro carril y veleros.
  const auto = sedan({ color: MIA.coral }); auto.rotation.y = -PI / 2; g.add(auto);
  const auto2 = sedan({ color: MIA.menta }); auto2.rotation.y = -PI / 2; g.add(auto2);
  const v1 = velero(MIA.magenta), v2 = velero(MIA.menta); g.add(v1, v2);
  an.push((t) => {
    aguaT.offset.set(t * 0.03, t * 0.01);
    const xa = 14 - (t - 13.3) * 13; auto.position.set(xa, yD, -1.9); auto.userData.rodar(-xa);
    const xb = xa + 22; auto2.position.set(xb, yD, -1.9); auto2.userData.rodar(-xb);
    v1.position.set(-40 + (t - 13) * 1.5, 0.1 * Math.sin(t * 2), -55); v1.rotation.y = PI / 2; v1.rotation.z = 0.06 * Math.sin(t * 1.6);
    v2.position.set(-95 - (t - 13) * 1.0, 0.1 * Math.sin(t * 2.3), -30); v2.rotation.y = -PI / 2; v2.rotation.z = 0.06 * Math.sin(t * 1.3);
    const xv = -13 + 8.5 * (t - 13.3); bt.position.set(xv - 54 + 4 * (t - 13.3), 0.02, -30); bt.userData.olas(t);
  });
  return { g, an, yD };
}

export async function dia() {
  const st = stage({ top: "#3fb7ff", bottom: "#d9f3ff", hemi: 1.0, hemiTop: "#e0f2ff", hemiBottom: "#e9cfa6", key: 2.7, keyColor: "#fff1d6", keyPos: [10, 18, 12], shadowSize: 16, rim: 0.8, rimColor: "#ffd6f0" });
  const S = st.scene; st.camera.far = 700; st.camera.updateProjectionMatrix();
  const v = vanViva(); S.add(v);
  const A = wynwood(st), B = playa(st), Cc = cayos(st);
  S.add(A.g, B.g, Cc.g);
  // Sol, nubes y gaviotas de cada plano (en la línea de vista a mitad de plano).
  const [cpA, tgA] = camEn(V3(-1, 0, 1.9), 0.71, 35, 8.5, 3.2);
  const [cpC, tgC] = camEn(V3(-8, 4.2, 1.9), 0.62, 37, 12.7, 3.0);
  const solA = sol(A.g, enVista(cpA, tgA, 250, 30, 95)); const nA = nubes(A.g, cpA, tgA, 3);
  const solB = sol(B.g, enVista(B.cp, B.tg, 260, 26, 85)); const nB = nubes(B.g, B.cp, B.tg, 13);
  const solC = sol(Cc.g, enVista(cpC, tgC, 260, -30, 80)); const nC = nubes(Cc.g, cpC, tgC, 23, 6);
  // Destellos del sol en el mar (solo sobre el agua).
  const dB = destellos(B.g, B.cp, enVista(B.cp, B.tg, 260, 6, 0), 110, 61, 0.04, 70, 280, (x, z) => z < -47);
  const dC = destellos(Cc.g, cpC, enVista(cpC, tgC, 260, -8, 0), 130, 62, 0.07, 25, 220, (x, z) => Math.abs(z) > 5.2);
  const gA = bandada(A.g, 4, 7, { x: -25, y: 11, z: -4, w: 30, h: 4, d: 6 });
  const gB = bandada(B.g, 5, 17, { x: -20, y: 9, z: -14, w: 34, h: 5, d: 10 });
  const gC = bandada(Cc.g, 5, 27, { x: -30, y: 12, z: -10, w: 40, h: 6, d: 14 });
  st.camera.fov = FOV; st.camera.updateProjectionMatrix();
  // Ronda 4: cada lugar cae en su palabra y se cambia con un fundido corto:
  // la playa entra con «Three» (12.43) y los Cayos con «or» (13.59).
  const C1 = 12.4, C2 = 13.55;
  const poner = (p, t) => {
    const cam = st.camera;
    A.g.visible = p === 0; B.g.visible = p === 1; Cc.g.visible = p === 2;
    if (p === 0) {
      const x = -6 + 7.5 * (t - 11); v.userData.mover(x + adelanto(seg(t, 11, C1, E.lin), -1.6, 1.8));
      const k = seg(t, 11, C1, E.lin);
      tele(cam, V3(x, 0, 1.9), lerp(0.8, 0.62, k), lerp(34, 36, k), lerp(8.0, 9.0, k), 2.9);
      for (const f of A.an) f(t); gA(t); nA(t); solA(cam);
    } else if (p === 1) {
      const x = -5 + 7.5 * (t - 12.25); v.userData.mover(x + adelanto(seg(t, C1, C2, E.lin), -1.6, 2.2));
      const k = seg(t, 12.25, C2, E.lin);
      tele(cam, V3(x, 0, 1.9), lerp(0.76, 0.62, k), lerp(35, 37, k), lerp(8.0, 9.0, k), 2.9);
      for (const f of B.an) f(t); gB(t); nB(t); solB(cam); dB(t);
    } else {
      const x = -4 - 9 + 8.5 * (t - 13.3); v.userData.mover(x + adelanto(seg(t, C2, 15, E.lin), -2.6, 1.6), 1.9, Cc.yD);
      const k = seg(t, 13.3, 15, E.lin);
      tele(cam, V3(x, Cc.yD, 1.9), lerp(0.52, 0.72, k), lerp(36, 38, k), lerp(12, 13.5, k), 2.7, 0.8);
      for (const f of Cc.an) f(t); gC(t); nC(t); solC(cam); dC(t);
    }
    sigueLuz(st, v.position, [10, 18, 12]);
  };
  const mezcla = fundidos(S, poner, [[C1, 0, 1], [C2, 1, 2]]);
  return {
    scene: S, camera: st.camera, bloom: 0.35,
    update(t) {
      v.userData.encender(0, 0);
      poner(mezcla(t, t < C1 ? 0 : t < C2 ? 1 : 2), t);
    },
  };
}

// ================================================================ NOCHE
// Torre de Brickell con ventanas encendidas, corona de color y luz roja arriba.
function torreNoche(h, w, d, seed, corona) {
  const r = prng(seed), cols = Math.max(3, Math.round(w / 1.6)), filas = Math.round(h / 2.2);
  const tex = canvasTex(cols * 16, filas * 16, (g, W, H) => {
    g.fillStyle = "#1c1533"; g.fillRect(0, 0, W, H);
    for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) { const k = r(); g.fillStyle = k < 0.42 ? "#2c2550" : k < 0.72 ? "#ffd08a" : k < 0.86 ? "#fff3dc" : k < 0.95 ? "#8ff0ff" : "#ff9ad6"; g.fillRect(c * 16 + 3, f * 16 + 4, 10, 9); }
  });
  tex.magFilter = THREE.NearestFilter;
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#ffffff", emissiveIntensity: 0.95, roughness: 0.5 });
  const g = new THREE.Group();
  g.add(at(mesh(new THREE.BoxGeometry(w, h, d), m, false), 0, h / 2, 0));
  const cm = luz(corona, 2.4);
  g.add(at(mesh(new THREE.BoxGeometry(w + 0.3, 0.7, d + 0.3), cm, false), 0, h - 1.2, 0));
  g.add(at(mesh(new THREE.BoxGeometry(w * 0.6, 3, d * 0.6), mat("#1c1533"), false), 0, h + 1.5, 0));
  // Tira LED en las esquinas (cambia de color).
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(corona).multiplyScalar(2) });
  for (const sx of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.25, h, 0.25), led, false), sx * (w / 2 + 0.05), h / 2, d / 2 + 0.05));
  g.add(at(mesh(G.cyl(0.1, 0.1, 5, 6), mat("#3a3550"), false), 0, h + 5.5, 0));
  const roja = luz("#ff2a2a", 3); g.add(at(mesh(G.sph(0.45, 10), roja, false), 0, h + 8, 0));
  g.userData = { led, roja, base: new THREE.Color(corona) };
  return g;
}
// Guirnalda de luces entre a y b (catenaria).
function guirnalda(a, b, caida, n, colores) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; const p = a.clone().lerp(b, u); p.y -= caida * 4 * u * (1 - u); pts.push(p); }
  const curva = new THREE.CatmullRomCurve3(pts);
  g.add(mesh(new THREE.TubeGeometry(curva, 40, 0.015, 5, false), mat("#1a1a22"), false));
  const ms = colores.map((c) => luz(c, 2.6)), focos = [];
  for (let i = 0; i < n; i++) { const p = curva.getPointAt((i + 0.5) / n); const f = at(mesh(G.sph(0.08, 10), ms[i % ms.length], false), p.x, p.y - 0.08, p.z); g.add(f); focos.push(f); }
  g.userData = { ms, focos };
  return g;
}
// Letrero de neón: tubos sobre una placa oscura. formas: listas de [x, y].
function neon(formas, color, cerrado = []) {
  const g = new THREE.Group(), m = luz(color, 2.8);
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  formas.forEach((f, i) => {
    for (const [x, y] of f) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    const c = new THREE.CatmullRomCurve3(f.map(([x, y]) => V3(x, y, 0.1)), !!cerrado[i], "catmullrom", 0.2);
    g.add(mesh(new THREE.TubeGeometry(c, f.length * 8, 0.06, 6, !!cerrado[i]), m, false));
  });
  const placa = mesh(G.box(maxx - minx + 0.7, maxy - miny + 0.7, 0.1, 0.05), mat("#17121f", { r: 0.6 }), false);
  placa.position.set((minx + maxx) / 2, (miny + maxy) / 2, 0); g.add(placa);
  g.userData = { m, base: new THREE.Color(color).multiplyScalar(2.8) };
  return g;
}
const circ = (cx, cy, r, n = 16, a0 = 0, a1 = 2 * PI) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const FORMAS = {
  flamenco: [[[0, 0], [0, 1.0]], [[0.25, 0], [0.15, 0.5], [0, 1.0]], [[-0.6, 1.4], [-0.2, 1.1], [0.5, 1.15], [0.8, 1.5], [0.4, 1.8], [-0.3, 1.75], [-0.6, 1.4]], [[0.55, 1.65], [0.75, 2.2], [0.55, 2.7], [0.75, 3.0], [1.05, 2.9], [1.2, 2.6]]],
  palma: [[[0, 0], [0.1, 1], [0.3, 2.1]], [[0.3, 2.1], [-0.5, 2.3], [-1.0, 1.8]], [[0.3, 2.1], [1.0, 2.4], [1.4, 1.9]], [[0.3, 2.1], [0.1, 2.8], [-0.4, 3.0]], [[0.3, 2.1], [0.8, 2.9], [1.3, 2.9]]],
  estrella: [Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.55 : 1.3; return [Math.cos(a) * r, Math.sin(a) * r]; })],
  corazon: [Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI; return [0.075 * 16 * Math.sin(a) ** 3, 0.075 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; })],
  ola: [[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [i * 0.4, 0.35 * Math.sin(i * 1.4)]), [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [i * 0.4, -0.6 + 0.35 * Math.sin(i * 1.4 + 1)])],
  rayo: [[[0.2, 1.4], [-0.5, 0], [0.1, 0.05], [-0.3, -1.4], [0.6, 0.3], [0, 0.25], [0.5, 1.4], [0.2, 1.4]]],
  sol: [circ(0, 0, 0.6, 18), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI; return [[Math.cos(a) * 0.85, Math.sin(a) * 0.85], [Math.cos(a) * 1.3, Math.sin(a) * 1.3]]; })],
  luna: [[...circ(0, 0, 1, 14, PI * 0.35, PI * 1.65), ...circ(0.45, 0, 0.75, 12, PI * 1.5, PI * 0.5 - 2 * PI).slice(1)]],
  nota: [[[0, 0], [0, 2.0], [1.0, 2.3], [1.0, 0.4]], circ(-0.35, 0, 0.38, 14), circ(0.65, 0.35, 0.38, 14)],
  gafas: [circ(-0.75, 0, 0.55, 16), circ(0.75, 0, 0.55, 16), [[-0.25, 0.15], [0, 0.3], [0.25, 0.15]], [[-1.3, 0.1], [-1.7, 0.4]], [[1.3, 0.1], [1.7, 0.4]]],
  flecha: [[[-1.6, 0.3], [0.4, 0.3], [0.4, 0.8], [1.5, 0], [0.4, -0.8], [0.4, -0.3], [-1.6, -0.3], [-1.6, 0.3]]],
  ondas: [[-3, -2, -1, 0, 1, 2, 3].map((i) => [i * 0.45, 0.3 * Math.sin(i * 1.6)]), [-3, -2, -1, 0, 1, 2, 3].map((i) => [i * 0.45, -0.5 + 0.3 * Math.sin(i * 1.6 + 1.2)])],
};
const CERRADO = { flamenco: [false, false, true, false], estrella: [true], corazon: [true], rayo: [true], sol: [true], luna: [true], nota: [false, true, true], gafas: [true, true], flecha: [true] };
function letrero(tipo, color) { return neon(FORMAS[tipo], color, CERRADO[tipo] ?? []); }
// Ronda 2: reflejo de una luz en el piso mojado: una franja que sale de la
// pared hacia la cámara, fuerte junto a la luz y con rayitas de charco.
let _refT = null;
function reflejoTex() {
  if (_refT) return _refT;
  const r = prng(9);
  _refT = canvasTex(64, 256, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, "rgba(255,255,255,.8)"); base.addColorStop(0.5, "rgba(255,255,255,.35)"); base.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = base; g.fillRect(w * 0.2, 0, w * 0.6, h);
    for (let i = 0; i < 90; i++) {
      const y = r() * h, a = Math.pow(1 - y / h, 0.8), ww = w * (0.35 + 0.65 * r());
      g.fillStyle = `rgba(255,255,255,${(0.35 + 0.6 * r()) * a})`; g.fillRect((w - ww) / 2 + (r() - 0.5) * 10, y, ww, 2 + r() * 5);
    }
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.3, "rgba(0,0,0,0)"); gr.addColorStop(0.7, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return _refT;
}
function reflejo(g, x, zLejos, zCerca, w, color, cortes, op = 0.5) {
  const m = new THREE.MeshBasicMaterial({ map: reflejoTex(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  calco(g, m, x, (zLejos + zCerca) / 2, w, cortes, zCerca - zLejos);
  m.userData.op = op;
  return m;
}
const CORTES_N = [[-7.14, -4.07, 0.108], [-4.07, 4.07, 0.014], [4.07, 7.14, 0.108]];
function farola(color = "#ffd9a0") {
  const g = new THREE.Group(), ng = mat("#26222f", { r: 0.6 });
  g.add(at(mesh(G.cyl(0.09, 0.12, 5.6, 10), ng), 0, 2.8, 0));
  g.add(at(mesh(G.box(0.9, 0.12, 0.2, 0.04), ng), 0.35, 5.6, 0));
  g.add(at(mesh(G.sph(0.24, 14), luz(color, 2.6), false), 0.7, 5.45, 0));
  const pool = mesh(new THREE.CircleGeometry(2.4, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }), false);
  pool.position.set(0.7, 0.13, 0); g.add(pool);
  return g;
}
function estrellas(scene, cp, tg, seed) {
  const r = prng(seed), n = 160, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const p = enVista(cp, tg, 300, (r() - 0.5) * 220, 40 + r() * 200); pos.set([p.x, p.y, p.z], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: "#ffffff", size: 1.4, sizeAttenuation: true, transparent: true, depthWrite: false });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; scene.add(p);
  return (t) => { m.opacity = 0.75 + 0.25 * Math.sin(t * 7); };
}
function calleNoche() {
  const g = new THREE.Group();
  g.add(plano(600, 600, mat("#241a33", { r: 0.95 }), -0.1));
  g.add(rayaLarga(calle({ largo: 220, ancho: 8, acera: 3, asfalto: "#2a2833", baldosa: "#8d82a6" })));
  return g;
}
// ---------- (a) Terraza en la azotea + Brickell
function azotea(st) {
  const g = calleNoche(), an = [];
  for (let x = -100; x < 40; x += 14) { const f = farola(); f.position.set(x, 0.1, -6.5); g.add(f); }
  const ed = new THREE.Group(); ed.position.x = -14; g.add(ed);
  // Edificio art déco, pared lila, ventanas cálidas (ronda 2: más cerca de la
  // calle para que la terraza baje en el cuadro y no toque los titulares).
  const zE = -11, hE = 4.8, wE = 40;
  const tex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = "#b48ad6"; c.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { c.fillStyle = i % 3 ? "#ffd59a" : "#ff9ad6"; c.fillRect(14 + i * 50, 40, 34, 170); } });
  const em = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.8 });
  ed.add(at(mesh(new THREE.BoxGeometry(wE, hE, 12), [mat("#8a63ad"), mat("#8a63ad"), mat("#8a63ad"), mat("#8a63ad"), em, mat("#8a63ad")]), -12, hE / 2, zE - 6));
  ed.add(at(mesh(G.box(wE + 0.4, 0.4, 12.4, 0.1), mat("#f3e9ff")), -12, hE + 0.2, zE - 6));
  ed.add(at(mesh(new THREE.BoxGeometry(wE + 0.5, 0.14, 0.14), luz(MIA.cian, 2.6), false), -12, hE - 0.1, zE + 0.25));
  for (const x of [-26.8, 2.8]) ed.add(at(mesh(new THREE.BoxGeometry(0.14, hE, 0.14), luz(MIA.magenta, 2.6), false), x, hE / 2, zE + 0.25));
  // Baranda de vidrio y guirnaldas de luces sobre la azotea.
  ed.add(at(mesh(G.box(wE, 1.1, 0.08, 0.02), mat("#9fe8ff", { r: 0.1, opacity: 0.35 }), false), -12, hE + 0.95, zE - 0.3));
  ed.add(at(mesh(G.box(wE, 0.08, 0.12, 0.02), mat("#e8e8f0")), -12, hE + 1.5, zE - 0.3));
  const postes = [-26, -18, -10, -2, 2];
  for (const x of postes) ed.add(at(mesh(G.cyl(0.06, 0.06, 3.4, 8), mat("#2a2433")), x, hE + 2.1, zE - 1.0));
  const gs = [];
  for (let i = 0; i < postes.length - 1; i++) { const gu = guirnalda(V3(postes[i], hE + 3.7, zE - 1.0), V3(postes[i + 1], hE + 3.7, zE - 1.0), 0.8, 12, ["#ffe2a0", MIA.magenta, MIA.cian, "#ffd75e"]); ed.add(gu); gs.push(gu); }
  for (let i = 0; i < 3; i++) { const gu = guirnalda(V3(postes[i], hE + 3.7, zE - 1.0), V3(postes[i + 1], hE + 3.6, zE - 9), 0.9, 10, ["#ffe2a0", MIA.magenta]); ed.add(gu); gs.push(gu); }
  // Gente bailando en la terraza; una mesa alta con vasos de colores.
  const gente = [0, 3, 4, 7, 9].map((i, k) => { const m = vivo(amigo(i), 10 + k); m.position.set(-22 + k * 4.2, hE + 0.4, zE - 2.2 - (k % 2) * 1.2); ed.add(m); return m; });
  // (Ronda 3: la mesa estaba dentro de la bailarina de magenta; va entre dos.)
  const mesa = new THREE.Group(); mesa.position.set(-15.7, hE + 0.4, zE - 1.7); ed.add(mesa);
  mesa.add(at(mesh(G.cyl(0.08, 0.08, 1.4, 10), mat("#2a2433")), 0, 0.7, 0)); mesa.add(at(mesh(G.cyl(0.5, 0.5, 0.06, 20), mat("#f3e9ff")), 0, 1.42, 0));
  [MIA.cian, MIA.magenta, MIA.amarillo].forEach((c, i) => mesa.add(at(mesh(G.cyl(0.06, 0.05, 0.18, 12), mat(c, { r: 0.3 })), -0.2 + i * 0.2, 1.54, (i % 2) * 0.12)));
  ed.add(at(mesh(G.box(wE, 0.4, 12, 0.05), mat("#3a2d4f")), -12, hE + 0.2, zE - 6));
  // Letreros de neón con forma sobre la azotea: un flamenco y una palmera.
  const sg = [];
  for (const [tipo, col, x, sc] of [["flamenco", MIA.magenta, -29.5, 1.15], ["palma", "#5dff9a", 4.2, 1.05], ["estrella", "#ffd75e", -2.6, 0.75]]) {
    const s = letrero(tipo, col); s.scale.setScalar(sc); s.position.set(x, hE + 0.6 + (tipo === "estrella" ? 2.2 : 0), zE - 0.6); ed.add(s); sg.push(s);
  }
  ed.add(at(mesh(G.box(0.12, 2.2, 0.12, 0.03), mat("#2a2433")), -2.6, hE + 1.5, zE - 0.7));
  // Reflejos en la calle mojada: farolas, las tiras de neón del edificio.
  const refl = [];
  for (let x = -100; x < 40; x += 14) refl.push(reflejo(g, x + 0.7, -6.6, 1.5, 1.3, "#ffcf8a", CORTES_N, 0.7));
  for (const [x, c] of [[-14 - 26.8, MIA.magenta], [-14 + 2.8, MIA.magenta], [-14 - 29.5, MIA.magenta], [-14 + 4.6, "#5dff9a"], [-14 - 12, MIA.cian], [-14 - 20, MIA.cian]]) refl.push(reflejo(g, x, -7.1, 3.2, 1.8, c, CORTES_N, 0.75));
  // Skyline de Brickell en la línea de vista.
  const [cp, tg] = camEn(V3(-2, 0, 1.9), 0.68, 36, 8.7, 3.8);
  const torres = [];
  const r = prng(4);
  const coronas = [MIA.magenta, MIA.cian, "#a855f7", MIA.cian, MIA.magenta, "#ffd75e", "#a855f7", MIA.cian, MIA.magenta];
  for (let i = 0; i < 9; i++) {
    const d = 95 + r() * 70, h = 40 + r() * 30, w = 9 + r() * 6;
    const tw = torreNoche(h, w, w * (0.8 + r() * 0.4), 100 + i, coronas[i]);
    tw.position.copy(enVista(cp, tg, d, (i - 4) * 0.045 * d + (r() - 0.5) * 6, 0)); tw.lookAt(cp.x, 0, cp.z); g.add(tw); torres.push(tw);
  }
  const est = estrellas(g, cp, tg, 5);
  const lunaP = enVista(cp, tg, 280, 40, 95);
  g.add(at(mesh(G.sph(6, 24), luz("#fff4d6", 1.6), false), lunaP.x, lunaP.y, lunaP.z));
  an.push((t) => {
    gente.forEach((m, i) => { m.rotation.y = 0.4 * Math.sin(t * 1.5 + i) + 0.2; m.pose(i === 2 ? { ...baila(t, i * 1.3), shRz: 2.6, shLz: 2.6, elL: -0.3, elR: -0.3 } : i === 4 ? { ...respira(t, 4), shRx: -1.3, elR: -1.4, look: 0.5 * Math.sin(t * 2) } : baila(t, i * 1.3)); m.position.y = hE + 0.4; });
    sg.forEach((s, i) => s.userData.m.color.copy(s.userData.base).multiplyScalar(0.85 + 0.15 * Math.sin(t * 11 + i * 2)));
    refl.forEach((m, i) => { m.opacity = m.userData.op * (0.85 + 0.15 * Math.sin(t * 3 + i)); });
    gs.forEach((gu, i) => gu.userData.focos.forEach((f, k) => f.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 6 + k * 1.3 + i)))));
    torres.forEach((tw, i) => { const c = tw.userData.base.clone().offsetHSL(0.12 * Math.sin(t * 2 + i), 0, 0).multiplyScalar(2); tw.userData.led.color.copy(c); tw.userData.roja.color.setRGB(Math.sin(t * 5 + i) > 0.3 ? 3 : 0.4, 0.1, 0.1); });
    est(t);
  });
  return { g, an };
}
// ---------- (b) Wynwood de noche, con neón
function wynNoche(st) {
  const g = calleNoche(), an = [];
  const r = prng(12), signs = [], refl = [];
  const tipos = [["flamenco", MIA.magenta], ["palma", "#5dff9a"], ["estrella", "#ffd75e"], ["corazon", MIA.magenta], ["ola", MIA.cian], ["rayo", "#ffd75e"], ["sol", "#ff8a3d"], ["luna", MIA.cian]];
  const texs = [11, 12, 13, 14].map((s) => muralTex(s * 17));
  for (let i = 0; i < 10; i++) {
    const x = -100 + i * 13, h = 8 + r() * 2.5;
    const m = new THREE.MeshStandardMaterial({ map: texs[i % 4], roughness: 0.85, color: "#6a5a8a" });
    g.add(at(mesh(new THREE.BoxGeometry(12.6, h, 9), [mat("#3a2d4f"), mat("#3a2d4f"), mat("#2a2238"), mat("#3a2d4f"), m, mat("#3a2d4f")]), x, h / 2, -12.4));
    // Puerta del bar, iluminada.
    g.add(at(mesh(G.box(2.2, 2.95, 0.1, 0.04), luz(i % 2 ? "#ffb36b" : "#ff7ad1", 1.4), false), x - 3, 1.5, -7.85));
    g.add(at(mesh(G.box(2.6, 0.3, 1.1, 0.05), mat(i % 2 ? MIA.magenta : MIA.turquesa)), x - 3, 3.25, -7.4));
    const [tipo, col] = tipos[i % tipos.length];
    const s = letrero(tipo, col); s.position.set(x + 2.6, 5.2, -7.8); s.scale.setScalar(1.25); g.add(s); signs.push(s);
    // Ronda 2: un segundo letrero arriba, el marco de neón de la puerta y los
    // reflejos de todo en el piso mojado.
    const [t2, c2] = [["nota", MIA.cian], ["gafas", MIA.magenta], ["flecha", "#ffd75e"], ["ondas", "#a855f7"], ["corazon", "#ff8a3d"]][i % 5];
    const s2 = letrero(t2, c2); s2.position.set(x - 3.2, h - 1.9, -7.8); s2.scale.setScalar(0.95); g.add(s2); signs.push(s2);
    const arco = neon([[[-1.25, 0], [-1.25, 2.6], ...circ(0, 2.6, 1.25, 12, PI, 0).slice(1), [1.25, 0]]], i % 2 ? MIA.cian : MIA.magenta);
    arco.children.at(-1).visible = false; arco.position.set(x - 3, 0.1, -7.75); g.add(arco); signs.push(arco);
    const rc = (cc) => [reflejo(g, x + 2.6, -7.1, 2.4, 2.6, cc, CORTES_N, 0.95)];
    refl.push([signs.length - 3, ...rc(col)]);
    refl.push([signs.length - 1, reflejo(g, x - 3, -7.1, 0.5, 2.8, i % 2 ? MIA.cian : MIA.magenta, CORTES_N, 0.8)]);
    refl.push([-1, reflejo(g, x - 3, -7.1, -1.5, 1.6, i % 2 ? "#ffb36b" : "#ff7ad1", CORTES_N, 0.6)]);
  }
  // Guirnaldas a lo largo de la acera de enfrente.
  const gs = [];
  for (let x = -104; x < 30; x += 13) { const gu = guirnalda(V3(x, 7, -7.6), V3(x + 13, 7, -7.6), 0.9, 12, ["#ffe2a0", MIA.cian, MIA.magenta]); g.add(gu); gs.push(gu); }
  for (let x = -100; x < 40; x += 26) { const f = farola("#c9a0ff"); f.position.set(x, 0.1, -5.8); g.add(f); }
  // Grupo en la puerta de un bar: charlan y bailan.
  const gente = [1, 2, 6, 5].map((i, k) => { const m = vivo(amigo(i), 20 + k); m.position.set(-10 + k * 1.6 + (k > 1 ? 1.2 : 0), 0.1, -5.6 + (k % 2) * 0.7); g.add(m); return m; });
  const [cp, tg] = camEn(V3(-3, 0, 1.9), 0.73, 35, 7.5, 3.3);
  const est = estrellas(g, cp, tg, 15);
  for (let i = 0; i < 4; i++) { const tw = torreNoche(40 + i * 8, 10, 9, 300 + i, [MIA.cian, MIA.magenta, "#a855f7", MIA.cian][i]); tw.position.copy(enVista(cp, tg, 150 + i * 20, (i - 1.5) * 22, 0)); g.add(tw); }
  an.push((t) => {
    const ons = signs.map((s, i) => {
      const t0 = 16.55 + (i % 30) * 0.03, on = t < t0 ? 0.06 : t < t0 + 0.25 ? (Math.sin(t * 90 + i) > 0 ? 1 : 0.15) : 0.85 + 0.15 * Math.sin(t * 13 + i * 2);
      s.userData.m.color.copy(s.userData.base).multiplyScalar(on); return on;
    });
    for (const [si, m] of refl) m.opacity = m.userData.op * (si < 0 ? 1 : ons[si]);
    gente.forEach((m, i) => { m.rotation.y = i % 2 ? -0.5 + 0.2 * Math.sin(t * 2) : 0.6 + 0.2 * Math.sin(t * 1.6); m.pose(i === 3 ? baila(t, 2) : { ...respira(t, i), shRx: i === 1 ? -0.9 : 0, elR: i === 1 ? -1.2 + 0.3 * Math.sin(t * 5) : -0.15 }); m.position.y = 0.1; });
    gs.forEach((gu, i) => gu.userData.focos.forEach((f, k) => f.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 6 + k * 1.1 + i)))));
    est(t);
  });
  return { g, an };
}
// ---------- (c) South Pointe: el muelle y la luna
function southPointe(st) {
  const g = new THREE.Group(), an = [];
  const suelo = plano(600, 300, mat("#2a3a3a", { r: 0.95 }), -0.1); suelo.position.z = -14.5 + 150; g.add(suelo);
  g.add(rayaLarga(calle({ largo: 220, ancho: 8, acera: 2.6, asfalto: "#2a2833", baldosa: "#8d82a6", aceras: "frente" })));
  // Paseo de arena clara y muro del mar.
  g.add(at(mesh(new THREE.BoxGeometry(220, 0.1, 10), mat("#6f6488", { r: 0.95 })), 0, -0.03, -9));
  g.add(at(mesh(G.box(220, 0.9, 0.6, 0.1), mat("#b9aed0", { r: 0.9 })), 0, 0.45, -14.2));
  const marT = aguaTex("#27409a", "#8a7dff", 33, [60, 30], 60);
  const mar = plano(900, 500, new THREE.MeshStandardMaterial({ map: marT, emissiveMap: marT, emissive: "#ffffff", emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.3 }), -0.4); mar.position.z = -14.5 - 250; g.add(mar);
  const cesped = plano(220, 30, mat("#2c4a46", { r: 0.95 }), -0.09); cesped.position.z = 20; g.add(cesped);
  // Ronda 4 (auditor v3, 18.4-19.0: un arbusto tapaba la rueda delantera):
  // arbustos más bajos y sin el que quedaba entre la cámara y la van parada.
  for (let i = 0; i < 12; i++) { if (i === 8) continue; const b = mesh(G.sph(1, 14), mat(i % 2 ? "#3d6b4a" : "#2f5a52", { r: 0.9 })); b.scale.set(1.6, 0.6, 1.2); b.position.set(-90 + i * 12, 0.0, 9.5); g.add(b); for (let k = 0; k < 4; k++) g.add(at(mesh(G.sph(0.16, 8), luz(k % 2 ? MIA.magenta : MIA.amarillo, 1.2), false), b.position.x - 1 + k * 0.6, 0.55, 9.5 + (k % 2) * 0.5)); }
  // Muelle de South Pointe: tablero a 1.6 que entra 60 al mar, con faroles.
  const xM = -14, mad = mat("#8a7a9c", { r: 0.85 });
  g.add(at(mesh(G.box(4, 0.3, 60, 0.05), mad), xM, 1.6, -14.4 - 30));
  for (let z = -16; z > -74; z -= 6) for (const s of [-1, 1]) g.add(at(mesh(G.cyl(0.18, 0.18, 2.2, 8), mat("#4a3d5c")), xM + s * 1.7, 0.4, z));
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.08, 0.08, 60, 0.02), mat("#e8e0f5")), xM + s * 1.9, 2.75, -44.4));
  const faroles = [];
  for (let z = -18; z > -74; z -= 8) for (const s of [-1, 1]) { const f = new THREE.Group(); f.add(at(mesh(G.cyl(0.05, 0.05, 2.6, 6), mat("#2a2433")), 0, 1.3, 0)); const b = at(mesh(G.sph(0.18, 10), luz("#9ff3ff", 2.6), false), 0, 2.7, 0); f.add(b); f.position.set(xM + s * 1.9, 1.75, z); g.add(f); faroles.push(b); }
  // Palmeras recortadas, farolas en el paseo.
  const r = prng(31);
  for (let i = 0; i < 14; i++) { const p = palmeraNoche(9 + r() * 3, 80 + i); p.position.set(-100 + i * 10 + r() * 3, 0, -7 - r() * 4); g.add(p); }
  for (let x = -100; x < 40; x += 16) { const f = farola("#ffd9a0"); f.position.set(x, 0, -5.4); g.add(f); }
  // Gente paseando en el muelle.
  const pas = [0, 8, 6].map((i, k) => { const m = vivo(amigo(i), 30 + k); g.add(m); return m; });
  // Luna, su reflejo, el crucero y las estrellas.
  const [cp, tg] = camEn(V3(-4, 0, 1.9), 0.82, 34, 10, 3.2);
  const lunaP = enVista(cp, tg, 260, 4, 30);
  // (Ronda 3: con el lente más cerrado la luna se agranda; se achica para que
  // se vea del mismo tamaño que antes.)
  const luna = at(mesh(G.sph(5.5, 32), luz("#fff4d6", 1.8), false), lunaP.x, lunaP.y, lunaP.z); g.add(luna);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(13, 40), new THREE.MeshBasicMaterial({ color: "#b9a8ff", transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(lunaP); g.add(halo);
  const refT = canvasTex(64, 512, (c, w, h) => { for (let i = 0; i < 90; i++) { const y = (i / 90) * h, ww = w * (0.2 + 0.8 * ((i * 37) % 11) / 11); c.fillStyle = `rgba(255,244,214,${0.25 + ((i * 13) % 7) / 10})`; c.fillRect((w - ww) / 2, y, ww, 3); } });
  refT.wrapT = THREE.RepeatWrapping;
  const refl = mesh(new THREE.PlaneGeometry(18, 200).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: refT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), false);
  const mid = cp.clone().lerp(lunaP, 0.5); mid.y = -0.3; refl.position.copy(mid); refl.rotation.y = Math.atan2(lunaP.x - cp.x, lunaP.z - cp.z); g.add(refl);
  const crucero = new THREE.Group();
  crucero.add(at(mesh(G.box(60, 7, 9, 1), mat("#e9e6f5")), 0, 3.5, 0));
  crucero.add(at(mesh(G.box(46, 6, 7.5, 0.6), mat("#f6f3ff")), -4, 10, 0));
  for (let k = 0; k < 4; k++) crucero.add(at(mesh(new THREE.BoxGeometry(k < 2 ? 58 : 44, 0.5, 9.2), luz(k % 2 ? "#ffe3a8" : "#9ff3ff", 1.8), false), k < 2 ? 0 : -4, 2.5 + k * 2.6, 0));
  crucero.add(at(mesh(G.box(4, 4, 4, 0.5), mat(MIA.magenta)), -18, 15, 0));
  const pc = enVista(cp, tg, 230, -34, -0.4); crucero.position.copy(pc); crucero.rotation.y = Math.atan2(tg.x - cp.x, tg.z - cp.z) + PI / 2; g.add(crucero);
  const est = estrellas(g, cp, tg, 25);
  // Ronda 2: reflejos de los faroles del muelle y del crucero en el agua
  // (franjas que vienen hacia la cámara y tiemblan con las olas).
  const rAgua = [];
  const camC = camEn(V3(-3, 0, 1.9), 0.82, 34.5, 10, 3)[0];
  const franja = (x, z, largo, ancho, color, op) => {
    const m = new THREE.MeshBasicMaterial({ map: reflejoTex(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const d = V3(camC.x - x, 0, camC.z - z).normalize();
    const p = mesh(new THREE.PlaneGeometry(ancho, largo).rotateX(-PI / 2), m, false);
    p.position.set(x + d.x * largo / 2, -0.36, z + d.z * largo / 2); p.rotation.y = Math.atan2(d.x, d.z); g.add(p);
    rAgua.push([m, op, p, ancho]);
  };
  for (let z = -18; z > -74; z -= 8) for (const s of [-1, 1]) franja(xM + s * 2.3, z, 8, 0.9, "#7ff6ff", 1.0);
  for (let k = 0; k < 6; k++) franja(pc.x - 24 + k * 9, pc.z, 30, 2.2, k % 2 ? "#ffe3a8" : "#9ff3ff", 0.6);
  // Caseta de salvavidas en la arena con el contorno en neón.
  const sv = salvavidas("#3b2d5c", "#2c2446", "#4a3a70"); sv.position.set(-21, 0, -11.2); sv.rotation.y = 0.55; g.add(sv);
  const svN = [];
  for (const [forma, col, pos, sc] of [
    [[[-1.3, 0], [-1.3, 2.1], [1.3, 2.1], [1.3, 0], [-1.3, 0]], MIA.cian, [0, 2.6, 1.06], 1],
    [[[-1.65, 0], [1.65, -0.38]], MIA.magenta, [0, 4.98, 1.55], 1],
    [FORMAS.ola[0], MIA.magenta, [-0.8, 3.0, 1.08], 0.9],
  ]) { const n = neon([forma], col); n.children.at(-1).visible = false; n.position.set(...pos); n.scale.setScalar(sc); sv.add(n); svN.push(n); }
  an.push((t) => {
    rAgua.forEach(([m, op, p, w], i) => { m.opacity = op * (0.75 + 0.25 * Math.sin(t * 5 + i * 1.3)); p.scale.x = 1 + 0.25 * Math.sin(t * 3.3 + i); });
    svN.forEach((n, i) => n.userData.m.color.copy(n.userData.base).multiplyScalar(0.85 + 0.15 * Math.sin(t * 9 + i)));
  });
  an.push((t) => {
    marT.offset.x = t * 0.03;
    refT.offset.y = t * 0.25;
    halo.lookAt(st.camera.position);
    faroles.forEach((b, i) => b.scale.setScalar(0.9 + 0.15 * Math.sin(t * 4 + i)));
    pas.forEach((m, i) => { const z = -22 - i * 5 - (t - 17) * 1.3 * (i % 2 ? -1 : 1); m.position.set(xM + (i % 2 ? 0.8 : -0.7), 1.75, z); m.rotation.y = i % 2 ? 0 : PI; m.pose(walk(Math.abs(t - 17) * 1.3 / 1.5)); });
    crucero.position.x = pc.x + (t - 17) * 1.5;
    est(t);
  });
  return { g, an };
}

export async function noche() {
  const st = stage({ top: "#0e0620", bottom: "#4a1670", hemi: 0.55, hemiTop: "#7a5cff", hemiBottom: "#2a0f3a", key: 0.9, keyColor: "#a9b8ff", keyPos: [-8, 16, -10], shadowSize: 16, rim: 1.6, rimColor: MIA.magenta, rimPos: [10, 6, 8] });
  const S = st.scene; st.camera.far = 700; st.camera.updateProjectionMatrix();
  S.fog = new THREE.Fog("#2a1048", 120, 420);
  const v = vanViva(); S.add(v);
  const A = azotea(st), B = wynNoche(st), Cc = southPointe(st);
  S.add(A.g, B.g, Cc.g);
  const cian = new THREE.PointLight(MIA.cian, 40, 30, 1.5); S.add(cian);
  st.camera.fov = FOV; st.camera.updateProjectionMatrix();
  // Ronda 3: cada lugar cae con su palabra: «rooftops» 16.0-16.6,
  // «Wynwood bars» 16.6-17.75, «South Pointe beach» desde 17.75.
  // Ronda 4: los cortes son un fundido corto (antes, cortinillas casi negras).
  const poner = (p, t) => {
    const cam = st.camera;
    A.g.visible = p === 0; B.g.visible = p === 1; Cc.g.visible = p === 2;
    if (p === 0) {
      // Parada corta mientras se encienden las luces y luego arranca; desde
      // 15.5 la cámara sube a la fiesta de la azotea (se ve con «rooftops»).
      const dt = Math.max(0, t - 15.45), x = -6 + (dt < 0.5 ? 7 * dt * dt : 1.75 + 7 * (dt - 0.5));
      // Ronda 5: ya rueda despacio desde 15.2, mientras se prenden las luces.
      v.userData.mover(x + adelanto(seg(t, 15.2, 16.6, E.lin) ** 2, -2.0, 1.2));
      const k = seg(t, 15, 16.6, E.lin), ks = seg(t, 15.3, 16.1, E.inOut);
      tele(cam, V3(x, 0, 1.9), lerp(0.62, 0.74, k), lerp(35, 37, k), lerp(8.5, 9.6, ks), lerp(3.8, 4.6, ks));
      for (const f of A.an) f(t);
    } else if (p === 1) {
      const x = -7 + 8 * (t - 16.6); v.userData.mover(x + adelanto(seg(t, 16.6, 17.75, E.lin), -1.8, 1.6));
      const k = seg(t, 16.6, 17.75, E.lin);
      tele(cam, V3(x, 0, 1.9), lerp(0.8, 0.66, k), lerp(34, 36, k), 7.5, 3.0);
      for (const f of B.an) f(t);
    } else {
      // Ronda 5: frena, pero sigue rodando hasta el corte (antes paraba en 18.9).
      const k = seg(t, 17.75, 18.9, E.out); const x = -10 + 8 * k; v.userData.mover(x + adelanto(seg(t, 17.75, 19, E.lin), -1.6, 0.6));
      const kc = seg(t, 17.75, 19, E.lin);
      tele(cam, V3(x, 0, 1.9), lerp(0.7, 0.95, kc), lerp(33, 36, kc), lerp(9.5, 10.5, kc), 2.9);
      for (const f of Cc.an) f(t);
    }
    cian.position.set(v.position.x - 6, 6, -4);
    sigueLuz(st, v.position, [-8, 16, -10]);
  };
  const mezcla = fundidos(S, poner, [[16.6, 0, 1], [17.75, 1, 2]]);
  return {
    scene: S, camera: st.camera, bloom: 1.0, vig: 0.38,
    update(t) {
      // Al empezar: luces de adentro (parpadean y quedan) y faros.
      const kL = t < 15.12 ? 0 : t < 15.4 ? (Math.sin(t * 80) > -0.2 ? 1 : 0.2) * seg(t, 15.12, 15.4, E.lin) : 1;
      v.userData.encender(kL, seg(t, 15.3, 15.55));
      v.userData.fiesta(t);
      poner(mezcla(t, t < 16.6 ? 0 : t < 17.75 ? 1 : 2), t);
    },
  };
}

// ================================================================ RUTA
// Mapa de papel de juguete de Miami (sin nombres ni logos). u: oeste→este,
// v: norte→sur. Medidas del papel en la escena: MW × MD.
const MW = 1.4, MD = 1.75, YM = 1.0 + 0.006;
const PINS = [[0.4, 0.2, MIA.coral], [0.72, 0.4, MIA.amarillo], [0.6, 0.6, MIA.turquesa], [0.3, 0.84, MIA.magenta]];
function mapaTex() {
  return canvasTex(700, 875, (g, w, h) => {
    const P = (u, v) => [u * w, v * h];
    g.fillStyle = "#7fd3ec"; g.fillRect(0, 0, w, h);
    // Rayitas de olas en el océano.
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const x = (0.78 + ((i * 37) % 20) / 100) * w, y = ((i * 53) % 100) / 100 * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 6, x + 20, y); g.stroke(); }
    // Tierra firme (oeste) con la costa de la bahía.
    const tierra = [[0, 0], [0.56, 0], [0.54, 0.12], [0.5, 0.3], [0.52, 0.42], [0.46, 0.55], [0.4, 0.66], [0.3, 0.74], [0.16, 0.8], [0, 0.84]];
    g.fillStyle = "#f5e6c0"; g.beginPath(); tierra.forEach(([u, v], i) => (i ? g.lineTo(...P(u, v)) : g.moveTo(...P(u, v)))); g.closePath(); g.fill();
    g.strokeStyle = "#e0c58e"; g.lineWidth = 4; g.stroke();
    // Everglades y parques.
    g.fillStyle = "#a6dc8c"; g.beginPath(); g.ellipse(...P(0.08, 0.45), 0.1 * w, 0.32 * h, 0, 0, 2 * PI); g.fill();
    for (const [u, v, r] of [[0.3, 0.12, 0.04], [0.42, 0.4, 0.035], [0.22, 0.55, 0.05], [0.33, 0.3, 0.03]]) { g.beginPath(); g.arc(...P(u, v), r * w, 0, 2 * PI); g.fill(); }
    // Calles (líneas claras, sin nombres).
    g.strokeStyle = "#ffffff"; g.lineWidth = 5;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(...P(0.18, i * 0.11)); g.lineTo(...P(0.5, i * 0.11 - 0.01)); g.stroke(); }
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(...P(0.22 + i * 0.08, 0.02)); g.lineTo(...P(0.2 + i * 0.07, 0.68)); g.stroke(); }
    g.strokeStyle = "#ffcf5a"; g.lineWidth = 7; g.beginPath(); g.moveTo(...P(0.44, 0)); g.quadraticCurveTo(...P(0.4, 0.4), ...P(0.2, 0.78)); g.stroke();
    // Isla de Miami Beach y su calzada, Key Biscayne y los Cayos.
    g.fillStyle = "#fbe7bd"; g.beginPath(); g.moveTo(...P(0.7, 0)); g.lineTo(...P(0.77, 0)); g.quadraticCurveTo(...P(0.79, 0.25), ...P(0.75, 0.45)); g.lineTo(...P(0.71, 0.44)); g.quadraticCurveTo(...P(0.73, 0.2), ...P(0.7, 0)); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 5; for (const v of [0.2, 0.36]) { g.beginPath(); g.moveTo(...P(0.52, v)); g.lineTo(...P(0.73, v + 0.02)); g.stroke(); }
    g.fillStyle = "#fbe7bd"; g.beginPath(); g.ellipse(...P(0.62, 0.6), 0.035 * w, 0.06 * h, 0.4, 0, 2 * PI); g.fill();
    g.beginPath(); g.moveTo(...P(0.5, 0.5)); g.lineTo(...P(0.6, 0.56)); g.stroke();
    for (let i = 0; i < 9; i++) { const u = 0.38 - i * 0.045, v = 0.8 + i * 0.02 + 0.0015 * i * i; g.fillStyle = "#fbe7bd"; g.beginPath(); g.ellipse(...P(u, v), 0.03 * w, 0.012 * h, -0.35, 0, 2 * PI); g.fill(); }
    // Palmeritas dibujadas y la rosa de los vientos (sin letras).
    const palmita = (u, v) => { const [x, y] = P(u, v); g.strokeStyle = "#2f8f4a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 18); g.stroke(); for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 2, y - 18); g.quadraticCurveTo(x + 2 + Math.cos(k * 1.2) * 10, y - 26, x + 2 + Math.cos(k * 1.2 + 0.3) * 16, y - 14); g.stroke(); } };
    for (const [u, v] of [[0.74, 0.12], [0.75, 0.3], [0.63, 0.63], [0.12, 0.88], [0.26, 0.82], [0.3, 0.2], [0.15, 0.3]]) palmita(u, v);
    const [cx, cy] = P(0.86, 0.86);
    g.fillStyle = "#ff6f61"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i * PI) / 4, r = i % 2 ? 14 : 46; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(cx, cy, 7, 0, 2 * PI); g.fill();
    // Pliegues del papel y borde.
    for (const u of [1 / 3, 2 / 3]) { const gr = g.createLinearGradient(u * w - 14, 0, u * w + 14, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(60,40,20,.16)"); gr.addColorStop(0.51, "rgba(255,255,255,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(u * w - 14, 0, 28, h); }
    { const gr = g.createLinearGradient(0, h / 2 - 14, 0, h / 2 + 14); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(60,40,20,.16)"); gr.addColorStop(0.51, "rgba(255,255,255,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, h / 2 - 14, w, 28); }
    g.strokeStyle = "#fffaf0"; g.lineWidth = 22; g.strokeRect(0, 0, w, h);
    g.strokeStyle = "#ff8a6b"; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(18, 18, w - 36, h - 36);
  });
}
const enMapa = (u, v) => V3((u - 0.5) * MW, YM, (v - 0.5) * MD);
function chincheta(color) {
  const g = new THREE.Group();
  g.add(at(mesh(G.cyl(0.008, 0.004, 0.12, 8), mat("#c9ced6", { r: 0.3, m: 0.8 })), 0, 0.06, 0));
  g.add(at(mesh(G.cyl(0.03, 0.035, 0.05, 16), mat(color, { r: 0.35 })), 0, 0.125, 0));
  g.add(at(mesh(G.sph(0.058, 20), mat(color, { r: 0.3 })), 0, 0.19, 0));
  return g;
}
// La mano de un muñeco (como las de toy()): punta del índice en el origen,
// el índice y el brazo a lo largo de +x local, manga coral.
// Ronda 4 (auditor v3: «una salchicha con un muñón, sin mano»): mano derecha
// con la palma hacia abajo. El índice estirado (dos falanges y la uña arriba)
// sale del lado del pulgar; el medio, el anular y el meñique van doblados
// debajo de la palma (se ven los nudillos y las puntas recogidas); el pulgar
// se apoya al costado. La muñeca es más angosta que el antebrazo.
function manoDedo() {
  const g = new THREE.Group();
  const piel = new THREE.MeshPhysicalMaterial({ color: "#c98f62", roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color("#ffd9c0") });
  const una = mat("#f2c4a6", { r: 0.35 });
  const aX = (m, x, y, z) => { m.rotation.z = PI / 2; m.position.set(x, y, z); g.add(m); return m; }; // cápsula a lo largo de x
  const zI = 0.07; // el índice va del lado del pulgar (+z); la palma se corre a −z
  // Índice: falange de la punta, falange del medio y nudillo.
  aX(mesh(G.cap(0.026, 0.06, 12), piel), 0.056, 0, 0);
  aX(mesh(G.cap(0.028, 0.07, 12), piel), 0.15, 0.003, 0);
  const u = mesh(G.sph(0.021, 14), una); u.scale.set(1.25, 0.35, 0.9); u.position.set(0.028, 0.021, 0); g.add(u);
  // Palma: losa redondeada, un poco más ancha en los nudillos.
  const palma = mesh(G.box(0.2, 0.075, 0.19, 0.035), piel); palma.position.set(0.28, 0.012, -zI + 0.005); g.add(palma);
  // Nudillos arriba y los tres dedos doblados debajo de la palma.
  for (let i = 0; i < 4; i++) {
    const z = -i * 0.047;
    const n = mesh(G.sph(0.03, 12), piel); n.scale.set(1, 0.8, 1); n.position.set(0.19, 0.02, z); g.add(n);
    if (i === 0) continue;
    const d1 = mesh(G.cap(0.025, 0.04, 10), piel); d1.position.set(0.178, -0.035, z); d1.rotation.z = 0.35; g.add(d1);
    aX(mesh(G.cap(0.023, 0.04, 10), piel), 0.215, -0.062, z);
  }
  // Pulgar al costado, apuntando hacia adelante y un poco hacia adentro.
  const pul = mesh(G.cap(0.03, 0.075, 12), piel); pul.rotation.set(0, -0.35, PI / 2); pul.position.set(0.23, -0.018, 0.045); g.add(pul);
  const pulB = mesh(G.sph(0.045, 14), piel); pulB.scale.set(1.3, 0.75, 0.8); pulB.position.set(0.31, -0.005, 0.035); g.add(pulB);
  // Muñeca, antebrazo, puño de la camisa y manga.
  aX(mesh(G.cap(0.07, 0.08, 14), piel), 0.43, 0.012, -0.025);
  aX(mesh(G.cap(0.088, 0.36, 14), piel), 0.62, 0.012, -0.025);
  const manga = mesh(G.cyl(0.14, 0.15, 3.0, 20), mat(MIA.coral, { r: 0.65 })); manga.rotation.z = PI / 2; manga.position.set(0.8 + 1.5, 0.012, -0.025); g.add(manga);
  g.add(at(mesh(G.cyl(0.155, 0.155, 0.08, 20), mat("#ffffff", { r: 0.6 })), 0.8, 0.012, -0.025)).children.at(-1).rotation.z = PI / 2;
  return g;
}
export async function ruta() {
  // Ronda 2: luz de atardecer (fin del tour de día): sol bajo y dorado desde
  // atrás a la izquierda, sombras largas, relleno rosado del otro lado.
  const st = stage({ top: "#ff9f6e", bottom: "#ffe0b0", hemi: 0.8, hemiTop: "#ffc59a", hemiBottom: "#a8785a", key: 3.2, keyColor: "#ffa35a", keyPos: [-5, 5.2, -3.2], shadowSize: 4, rim: 1.0, rimColor: "#ff8fc8", rimPos: [5, 3, 6] });
  const S = st.scene; st.camera.far = 400; st.camera.updateProjectionMatrix();
  // Parque frente al mar: pasto, camino de arena, palmeras, la van estacionada.
  S.add(plano(400, 400, mat("#9cc85e", { r: 0.95 }), 0));
  S.add(at(mesh(new THREE.BoxGeometry(60, 0.04, 7), mat(MIA.arena, { r: 0.95 })), 0, 0.0, -6));
  const marT = aguaTex(MIA.mar, "#c9fbff", 41, [40, 20]);
  const mar = plano(600, 300, new THREE.MeshStandardMaterial({ map: marT, roughness: 0.25 }), 0.03); mar.position.z = -12 - 150; S.add(mar);
  const v = sprinter(); v.rotation.y = PI / 2; v.position.set(-11, 0, -8.5); S.add(v); v.userData.abrirPuerta(0); // ronda 3: la van cerrada, igual que en las otras escenas
  const r = prng(8);
  for (let i = 0; i < 8; i++) { const p = palmeraAlta(8.5 + r() * 3, 120 + i); p.position.set(-26 + i * 7 + r() * 2, 0, -10.5 - r() * 2); S.add(p); }
  const amigos = [3, 0].map((i, k) => { const m = vivo(amigo(i), 40 + k); m.position.set(4.6 + k * 1.3, 0, -3.6 - k * 0.6); S.add(m); return m; });
  // Mesa de picnic (tapa a 1.0) con el mapa, una lata y lentes de sol.
  const mesa = new THREE.Group(); S.add(mesa);
  const mad = mat("#c98a55", { r: 0.8 }), mad2 = mat("#b2774a", { r: 0.8 });
  for (let i = 0; i < 5; i++) mesa.add(at(mesh(G.box(2.6, 0.08, 0.4, 0.03), i % 2 ? mad : mad2), 0, 0.96, -0.84 + i * 0.42));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesa.add(at(mesh(G.box(0.12, 0.92, 0.12, 0.03), mad2), sx * 1.1, 0.46, sz * 0.8));
  const mapa = mesh(new THREE.PlaneGeometry(MW, MD).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: mapaTex(), roughness: 0.85 }), false); mapa.position.y = YM - 0.001; mapa.receiveShadow = true; mesa.add(mapa);
  const la = lata(MIA.cian); la.position.set(-1.0, 1.0, -0.55); mesa.add(la);
  // Sombras de hojas de palmera que se mecen sobre la orilla de la mesa.
  const sombraR = sombrasPalmas(mesa, [-1.45, 1.55], [-0.7, 0.95], [[-0.88, 0.88, 1.0035]], 470, { tam: 0.42, color: "#4a2236", op: 0.32, mece: 0.09 });
  const lentes = new THREE.Group(); for (const s of [-1, 1]) lentes.add(at(mesh(G.cyl(0.07, 0.07, 0.02, 16), mat("#1b1928", { r: 0.2 })), s * 0.08, 0, 0)); lentes.add(at(mesh(G.box(0.06, 0.015, 0.015, 0.005), mat(MIA.magenta)), 0, 0, 0)); lentes.position.set(1.0, 1.012, 0.6); mesa.add(lentes);
  // Ruta: tramos curvos entre las chinchetas; guiones que aparecen detrás del dedo.
  const P = PINS.map(([u, v]) => enMapa(u, v));
  const tramos = [];
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[i + 1], m = a.clone().lerp(b, 0.5), d = b.clone().sub(a), n = V3(-d.z, 0, d.x).normalize().multiplyScalar(0.12 * (i % 2 ? -1 : 1));
    tramos.push(new THREE.QuadraticBezierCurve3(a, m.add(n), b));
  }
  const guiones = [], gm = mat("#ff2f6e", { r: 0.5 });
  tramos.forEach((c, i) => { const L = c.getLength(), n = Math.floor(L / 0.055); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, p = c.getPointAt(u), tg = c.getTangentAt(u); const gq = mesh(new THREE.BoxGeometry(0.026, 0.004, 0.022), gm, false); gq.position.set(p.x, YM + 0.002, p.z); gq.rotation.y = Math.atan2(tg.x, tg.z); gq.userData = { tramo: i, u }; S.add(gq); guiones.push(gq); } });
  const pins = PINS.map(([u, v, c]) => { const p = chincheta(c); S.add(p); return p; });
  const mano = manoDedo(); S.add(mano);
  // Tiempos: toque en P0, tramos y caída de cada chincheta justo detrás del dedo.
  const T = { llega: 19.16, tramos: [[19.22, 19.56], [19.62, 19.98], [20.04, 20.4]] };
  const caida = [19.22, 19.62, 20.04, 20.46];
  return {
    scene: S, camera: st.camera, bloom: 0.3,
    update(t) {
      const cam = st.camera;
      marT.offset.x = t * 0.03;
      // Cámara: baja y de frente, luego se levanta sobre el mapa.
      const k = seg(t, 18.9, 20.9, E.inOut);
      const el = lerp(0.55, 0.95, k), dist = lerp(6.6, 5.6, k), az = lerp(0.14, -0.1, k);
      const tgt = V3(lerp(0.05, 0.0, k), 1.0, lerp(0.05, 0.12, k));
      cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * dist, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(tgt);
      // Punta del dedo.
      let tip, lev = 0;
      if (t < T.llega) { const u = seg(t, 18.85, T.llega, E.out); tip = P[0].clone().add(V3(1.0 * (1 - u), 0, 0.5 * (1 - u))); lev = 0.25 * (1 - u); }
      else {
        tip = P[0].clone();
        for (let i = 0; i < 3; i++) {
          const [a, b] = T.tramos[i];
          if (t >= a) { const u = seg(t, a, b, E.inOut); tip = tramos[i].getPointAt(u); lev = 0; }
          if (t > b && (i === 2 || t < T.tramos[i + 1][0])) lev = 0.03 * Math.sin(seg(t, b, b + 0.06, E.lin) * PI);
        }
        if (t > 20.42) { const u = seg(t, 20.42, 20.9, E.inOut); tip = P[3].clone().add(V3(0.6 * u, 0, 0.35 * u)); lev = 0.5 * u; }
      }
      mano.position.set(tip.x, YM + 0.027 + lev, tip.z);
      mano.rotation.set(0, -0.53, 0.55 + 0.08 * Math.sin(t * 7));
      // Guiones: visibles detrás del dedo.
      for (const gq of guiones) { const [a, b] = T.tramos[gq.userData.tramo]; gq.visible = t > a && seg(t, a, b, E.inOut) >= gq.userData.u; }
      // Chinchetas: caen con rebote.
      pins.forEach((p, i) => { const k2 = seg(t, caida[i], caida[i] + 0.3, E.outBounce); p.visible = t >= caida[i]; p.position.set(P[i].x, YM + 0.9 * (1 - k2), P[i].z); p.rotation.y = t * 0.5; });
      amigos.forEach((m, i) => { m.rotation.y = -0.4 + 0.3 * Math.sin(t * 1.2 + i); m.pose(i ? saluda(t, i) : respira(t, i)); });
      v.userData.luces(0);
      sigueLuz(st, V3(0, 1, 0), [-5, 5.2, -3.2]);
      sombraR(t);
    },
  };
}
