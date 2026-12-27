// «¿Te consiguen?», borrador: 29.7 s, 100 golpes por minuto. Todo sale del segundo T.
import { THREE, cl, lerp, P, sm, out, inn, back, press, rnd, M, mesh, box, ball, caps, cyl, grp, texto, estrellas, globo, mano, persona, tienda, flor, engrane, mundo } from './base.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FLORIDA } from '/delivery-rush-van-es/hf/assets/js/mapa-florida.js';
await Promise.all([document.fonts.load('700 40px P'), document.fonts.load('600 40px P')]);
const W = 1080, H = 1920, DUR = 29.7, V = THREE.Vector3;
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(devicePixelRatio); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02;
document.getElementById('gl').append(R.domElement);
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
const foto = (n) => new Promise((ok) => new THREE.TextureLoader().load('img/' + n + '.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }));
const [pm, pp, oi, ob] = await Promise.all(['pachy-menu', 'pachy-pincho', 'osadia-inicio', 'osadia-bolso'].map(foto));
const cam = (pos, mira) => { const c = new THREE.PerspectiveCamera(40, W / H, 0.1, 120); c.position.set(...pos); c.lookAt(...mira); return c; };
const E = []; const esc = (a, b, s, f) => { s.environment = env; s.environmentIntensity = 0.45; E.push({ a, b, s, f }); };
const v3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));

// ───────── 1 · te buscan y no sales
{ const s = mundo('#170a38', { piso: null, sol: '#e9dcff', amb: 0.9, fs: 2.4 });
  const pared = box(40, 40, 0.5, 0.1, M('#241054', { roughness: 0.9 }), 0, 5, -1.6); s.add(pared);
  const barra = grp(box(5.5, 1.05, 0.5, 0.25, M('#f7f2ff', { roughness: 0.25 }), 0, 0, 0)); barra.position.set(0, 7.3, 0.3); s.add(barra);
  const T1 = ['barbería Don Toñ', 'barbería Don Toño'].map((x) => { const t = texto(x, 4.2, 0.9, { tam: 0.41, al: 'left', color: '#241054' }); t.position.set(-0.55, 0, 0.26); barra.add(t); return t; });
  const lupa = grp(box(0.95, 0.8, 0.3, 0.14, M('#7b2dff', { roughness: 0.3 }), 0, 0, 0)); const an = mesh(new THREE.TorusGeometry(0.15, 0.045, 12, 24), M('#fff'), -0.05, 0.05, 0.18), pal = caps(0.04, 0.16, M('#fff'), 0.13, -0.13, 0.18); pal.rotation.z = 0.8; lupa.add(an, pal); lupa.position.set(2.15, 0, 0.32); barra.add(lupa);
  const h = mano(); s.add(h);
  const N = [[-1.4, 4], [1.4, 4], [-1.4, 0.7], [1.4, 0.7]].map(([x, y], i) => { s.add(box(2.6, 0.28, 2, 0.12, M('#3a1c80'), x, y - 0.14, 0)); return i < 3 ? (() => { const t = tienda(['#ff5d8f', '#ff9f1c', '#22c7b8'][i], ['BARBERÍA 1', 'BARBERÍA 2', 'BARBERÍA 3'][i]); t.position.set(x, y, 0); s.add(t); const l = new THREE.PointLight('#ffb648', 0, 5); l.position.set(x, y + 1, 2); s.add(l); t.l = l; return t; })() : null; });
  const hueco = box(2.5, 2.7, 0.3, 0.2, M('#0b0420'), 1.4, 2.05, -1.1); s.add(hueco);
  const toño = persona({ bigote: true, delantal: true, ropa: '#5b6cff' }); toño.scale.setScalar(0.76); toño.position.set(1.4, 0.7, -0.1); s.add(toño); const lt = new THREE.PointLight('#8f7bff', 5, 4); lt.position.set(0.4, 3.2, 2); s.add(lt);
  const sombra = texto('', 2.7, 3, { fondo: 'rgba(9,3,28,.55)', r: 0.2 }); sombra.position.set(1.4, 2.1, 1.05); s.add(sombra);
  esc(0, 3.3, s, (t) => {
    T1[0].visible = t < 0.12; T1[1].visible = t >= 0.12; const p = press(t, 0.6); lupa.position.z = 0.32 - p * 0.14;
    h.position.set(2.15 + out(P(t, 0.75, 1.5)) * 4, 7.3 - out(P(t, 0.75, 1.5)) * 3, lerp(1.25 - 0.7 * sm(P(t, 0.1, 0.5)), 2.5, out(P(t, 0.75, 1.4))) - p * 0.16);
    [1.2, 1.5, 1.8].forEach((a, i) => { const k = back(P(t, a - 0.12, a + 0.22)); N[i].scale.set(k * 0.98 || 0.001, k || 0.001, k * 0.98 || 0.001); N[i].l.intensity = 16 * P(t, a, a + 0.2); });
    const q = P(t, 2.05, 2.35), int = Math.sin(q * Math.PI) * 0.16; toño.position.y = 0.7 + int; // intenta subir y no sube
    toño.der.rotation.z = 2.5 + Math.sin(t * 13) * 0.35; toño.cab.rotation.z = Math.sin(t * 6.5) * 0.08; toño.cejas.forEach((c, i) => (c.rotation.z = Math.PI / 2 + (i ? -1 : 1) * 0.3 * P(t, 2.4, 2.8)));
    sombra.material.opacity = 0.9 - 0.75 * P(t, 2.1, 2.9); lt.intensity = 5 + 14 * P(t, 2.1, 3);
    const k = sm(P(t, 0.3, 1.7)), k2 = sm(P(t, 1.75, 3.35)); return cam(v3(v3([-0.4, 6.6, 15.2], [0, 4.2, 18.6], k), [1.3, 2.3, 7.4], k2), v3(v3([0, 5.9, 0], [0, 3.9, 0], k), [1.4, 1.75, 0], k2));
  }); }

// ───────── 2 y 3 · las reseñas se inflan, revientan y caen los mensajes
{ const s = mundo('#7a3cf5', { piso: '#6a2ce8', amb: 1.5, fs: 2.4 });
  const tel = grp(box(2.4, 4.9, 0.34, 0.17, M('#17122a', { roughness: 0.25 }))), pan = box(2.14, 4.6, 0.06, 0.03, M('#efe6ff', { emissive: '#d9c6ff', emissiveIntensity: 0.6 }), 0, 0, 0.17); const tw = texto(['TU', 'WEB'], 2, 2, { tam: 0.62, color: '#7b2dff' }); tw.position.z = 0.21; tel.add(pan, tw); s.add(tel);
  const fr = ['Excelente', '¡Buenísimo!', 'Volveré', 'El mejor corte', '10 de 10', 'Recomendado'], col = ['#ffffff', '#fff3d6', '#e9fbff', '#ffe9f3'];
  const pos = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) pos.push([(i - 1.5) * 2.25 + (j % 2 ? 0.55 : -0.55), (j - 3.5) * 1.62 + 5.6, (rnd() - 0.5) * 1.4]); pos.sort((a, b) => Math.hypot(a[0], a[1] - 5) - Math.hypot(b[0], b[1] - 5));
  const car = pos.map((p, i) => { const g = grp(box(2.2, 1.3, 0.9, 0.42, M(col[i % 4], { roughness: 0.22 }))); const e = estrellas(1.6, 0.36); e.position.set(0, 0.2, 0.46); const t = texto(fr[i % 6], 1.8, 0.42, { tam: 0.24, color: '#3a2a66' }); t.position.set(0, -0.2, 0.46); g.add(e, t); s.add(g); g.t0 = 3.42 + 1.95 * (i / pos.length) ** 0.62; g.p = p; g.r = (rnd() - 0.5) * 0.35; return g; });
  const got = Array.from({ length: 130 }, (_, i) => { const b = ball(0.07 + rnd() * 0.13, M(['#ffb400', '#ffffff', '#ff5d8f', '#22c7b8'][i % 4]), 0, 0, 0); b.v = [(rnd() - 0.5) * 17, (rnd() - 0.3) * 13, rnd() * 9]; b.o = [(rnd() - 0.5) * 6, 5 + (rnd() - 0.5) * 8]; s.add(b); return b; });
  const ms = [['¿Precio?', 2.5], ['¿Hay?', 1.9], ['Hola 👋', 2.1], ['¿Talla M?', 2.6], ['¿Sigues ahí?', 3], ['¿Tienes cupo?', 3.2], ['¿Haces envíos?', 3.3], ['¿Y el precio?', 3], ['Escribiendo…', 3]].map(([x, w], i) => { const g = globo(x, w, 0.86, i % 2 ? '#ffffff' : '#c9b2ff', '#2a1756', 0.38); g.w = w; s.add(g); g.t0 = 5.95 + i * 0.13; return g; });
  esc(3.3, 8.4, s, (t) => {
    const POP = 5.9, inf = 1 + 0.32 * inn(P(t, 4.4, POP));
    car.forEach((g) => { const k = P(t, g.t0, g.t0 + 0.5), b = back(k); g.visible = k > 0 && t < POP + 0.07; g.scale.setScalar(Math.max(0.001, b * inf * (1 + 0.35 * P(t, POP, POP + 0.07)))); const m = out(k); g.position.set(g.p[0] * m, lerp(2.6, g.p[1], m) + Math.sin(t * 3 + g.r * 20) * 0.05, lerp(0.4, 1.6 + g.p[2], m)); g.rotation.z = g.r * m + Math.sin(t * 22 + g.r * 30) * 0.03 * P(t, 5.2, POP); });
    got.forEach((b) => { const u = t - POP; b.visible = u > 0 && u < 1.3; b.position.set(b.o[0] + b.v[0] * u, Math.max(0.1, b.o[1] + b.v[1] * u - 11 * u * u), 1.6 + b.v[2] * u); });
    const cae = inn(P(t, 7.55, 8.0)), aco = sm(P(t, 5.9, 6.1)), alza = back(P(t, 7.95, 8.35));
    tel.position.set(0, lerp(lerp(2.6, 0.2, aco), 2.9, alza), lerp(0, 0.4, aco)); tel.rotation.x = lerp(lerp(0, -Math.PI / 2, aco), 0, alza); tel.scale.setScalar(1 + 0.25 * alza); tw.visible = t > 7.9;
    ms.forEach((g, i) => { const u = P(t, g.t0, g.t0 + 0.3), y0 = 0.95 + i * 0.94; g.visible = u > 0 && cae < 1; const tam = Math.sin((t - 6.1) * 7) * 0.035 * i * P(t, 6.9, 7.5) * i * 0.35; const ap = Math.sin(P(t, g.t0 + 0.27, g.t0 + 0.5) * Math.PI) * 0.16;
      g.position.set((i % 2 ? 0.22 : -0.22) * (1 - cae) + tam, lerp(lerp(14, y0, inn(u)), 0.4, cae), 0.5); g.rotation.z = -tam * 0.25; g.scale.set(lerp(1 + ap, 0.6, cae), lerp(1 - ap, 0.2, cae), lerp(1, 0.6, cae)); });
    const pu = ms[8].position.y; const k = sm(P(t, 3.3, 5.8)), k2 = sm(P(t, 5.9, 6.7)), k3 = sm(P(t, 7.5, 8.35)); void pu;
    return cam(v3(v3(v3([1, 4.2, 9.5], [-0.8, 5.8, 20.5], k), [2.2, 6, 19], k2), [0, 3.4, 11.5], k3), v3(v3(v3([0, 3, 0], [0, 5.4, 0], k), [0, 4.3, 0], k2), [0, 2.9, 0], k3));
  }); }

// ───────── 4 y 5 · Pachy Pinchos y Osadía
{ const s = mundo('#140a08', { piso: '#1c0f0a', sol: '#ffe2c4', amb: 0.9, fs: 2.6 }), PW = 2.62, PH = PW * 844 / 390;
  const tel = grp(box(PW + 0.2, PH + 0.2, 0.36, 0.18, M('#1b1722', { roughness: 0.22, metalness: 0.4 }))); s.add(tel);
  const pg = (map, z, ry) => { const g = new THREE.ShapeGeometry((() => { const q = new THREE.Shape(), a = PW / 2, b = PH / 2, r = 0.2; q.moveTo(-a + r, -b); q.lineTo(a - r, -b); q.quadraticCurveTo(a, -b, a, -b + r); q.lineTo(a, b - r); q.quadraticCurveTo(a, b, a - r, b); q.lineTo(-a + r, b); q.quadraticCurveTo(-a, b, -a, b - r); q.lineTo(-a, -b + r); q.quadraticCurveTo(-a, -b, -a + r, -b); return q; })(), 8); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / PW + 0.5, p.getY(i) / PH + 0.5); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true })); m.position.z = z; m.rotation.y = ry; tel.add(m); return m; };
  const a1 = pg(pm, 0.186, 0), a2 = pg(pp, 0.189, 0), b1 = pg(oi, -0.186, Math.PI), b2 = pg(ob, -0.189, Math.PI);
  const h = mano(); tel.add(h); const pt = (x, y) => [(x / 390 - 0.5) * PW, (0.5 - y / 844) * PH]; const onda = mesh(new THREE.RingGeometry(0.2, 0.25, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, side: 2 })); onda.castShadow = false; tel.add(onda);
  // la parrilla con sus brasas
  const par = new THREE.Group(); s.add(par); par.add(box(7, 0.7, 2.6, 0.2, M('#2b2422', { metalness: 0.5, roughness: 0.4 }), 0, 0.3, 1.2)); const br = mesh(new THREE.PlaneGeometry(6.6, 2.2), new THREE.MeshBasicMaterial({ color: '#ff5a14' }), 0, 0.66, 1.2); br.rotation.x = -Math.PI / 2; par.add(br); for (let i = 0; i < 17; i++) { const b = caps(0.045, 2.2, M('#4a423f', { metalness: 0.8, roughness: 0.3 }), -3.1 + i * 0.39, 0.76, 1.2); b.rotation.x = Math.PI / 2; par.add(b); }
  const aro = new THREE.PointLight('#ff8a3d', 70, 9); aro.position.set(0, 6, -2.2); s.add(aro);
  const luz = new THREE.PointLight('#ff6a1f', 60, 12); luz.position.set(0, 1.2, 2.6); s.add(luz);
  const pincho = () => { const g = new THREE.Group(); const p = caps(0.05, 3, M('#d9a766'), 0, 0, 0); p.rotation.z = Math.PI / 2; g.add(p); for (let i = 0; i < 5; i++) g.add(box(0.46, 0.5, 0.48, 0.16, M(i % 2 ? '#a8441a' : '#c9621f', { roughness: 0.35 }), -0.95 + i * 0.47, 0, 0)); s.add(g); return g; }; const pi = [pincho(), pincho()];
  const brasas = Array.from({ length: 60 }, () => { const b = mesh(new THREE.SphereGeometry(0.03 + rnd() * 0.04, 8, 6), new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? '#ffb13d' : '#ff6a1f' })); b.castShadow = false; b.d = [(rnd() - 0.5) * 8, rnd() * 9, -2 + rnd() * 4.5, 0.7 + rnd() * 1.6]; s.add(b); return b; });
  // la caja con el bolso
  const caja = new THREE.Group(); s.add(caja); const mc = M('#f3c6c9'); [[0, 0.7, -0.85, 2.7, 1.4, 0.12], [0, 0.7, 0.85, 2.7, 1.4, 0.12], [-1.3, 0.7, 0, 0.12, 1.4, 1.7], [1.3, 0.7, 0, 0.12, 1.4, 1.7], [0, 0.06, 0, 2.7, 0.12, 1.8]].forEach(([x, y, z, w, he, d]) => caja.add(box(w, he, d, 0.05, mc, x, y, z))); for (let i = 0; i < 9; i++) { const p = mesh(new THREE.ConeGeometry(0.42, 0.7, 5), M('#fff', { flatShading: true }), -1 + i * 0.25, 1.15, i % 2 ? 0.42 : -0.42); p.rotation.set(rnd(), rnd() * 3, rnd() - 0.5); caja.add(p); }
  const tapa = grp(box(2.9, 0.42, 2.0, 0.1, M('#231f20'), 0, 0, 0)), cinta = box(0.34, 0.44, 2.03, 0.05, M('#e79a9f'), 0, 0.01, 0); const lo = texto('Osadía', 1.6, 0.36, { tam: 0.28, color: '#f3c6c9' }); lo.position.set(-0.1, 0, 1.03); tapa.add(cinta, lo); caja.add(tapa);
  const bolso = grp(box(1.25, 1.15, 0.6, 0.2, M('#8a4526', { roughness: 0.35 }), 0, 0, 0)); const asa = mesh(new THREE.TorusGeometry(0.36, 0.055, 12, 30, Math.PI), M('#6d341b'), 0, 0.55, 0); bolso.add(asa, box(0.2, 0.1, 0.08, 0.03, M('#f0c454', { metalness: 0.8, roughness: 0.2 }), 0, 0.2, 0.32)); s.add(bolso);
  const c1 = new THREE.Color('#140a08'), c2 = new THREE.Color('#f6cfd3'), pz1 = new THREE.Color('#1c0f0a'), pz2 = new THREE.Color('#efb9bf');
  const TAP = [[9.3, ...pt(96, 786)], [10.2, ...pt(239, 802)], [11.7, ...pt(195, 420)], [12.3, ...pt(324, 812)]];
  esc(8.4, 13.2, s, (t) => {
    const f = sm(P(t, 10.65, 11.1)); s.background.copy(c1).lerp(c2, f); s.fog.color.copy(s.background); s.piso.material.color.copy(pz1).lerp(pz2, f); s.children[2].intensity = lerp(0.9, 1.7, f); luz.intensity = 60 * (1 - f) + Math.sin(t * 17) * 4 * (1 - f);
    const va = sm(P(t, 12.4, 13.0)); tel.position.set(0, 3.8 + Math.sin(t * 1.9) * 0.07 + va * 1.9, 0); tel.rotation.set(-0.03, f * Math.PI + Math.sin((t - 8.4) * 1.5) * 0.17 * (1 - Math.sin(f * Math.PI)), Math.sin(t * 1.3) * 0.02); tel.position.z = Math.sin(f * Math.PI) * -1.5;
    a2.visible = t > 9.36; a2.material.opacity = P(t, 9.36, 9.5); b2.visible = t > 11.76; b2.material.opacity = P(t, 11.76, 11.9);
    const q = TAP.findIndex(([a]) => t < a + 0.3), T = TAP[q < 0 ? 3 : q], An = TAP[Math.max(0, (q < 0 ? 3 : q) - 1)], de = q === 2, m = sm(P(t, T[0] - 0.42, T[0] - 0.08)), lado = t > 10.875 ? -1 : 1, p = press(t, T[0]);
    const x0 = q === 0 || de ? 2.3 : An[1], y0 = q === 0 || de ? -3 : An[2], fu = q < 0 ? sm(P(t, 12.6, 12.9)) : 0;
    h.position.set(lado * (lerp(x0, T[1], m) + fu * 4), lerp(y0, T[2], m) - fu * 2, lado * (0.42 + 0.3 * Math.sin(m * Math.PI) - p * 0.21)); h.rotation.y = lado < 0 ? Math.PI : 0; h.visible = !(t > 10.5 && t < 11.2);
    const uo = TAP.filter(([a]) => t >= a).at(-1); onda.visible = !!uo && t - uo[0] < 0.4; if (uo) { onda.position.set((t > 10.875 ? -1 : 1) * uo[1], uo[2], t > 10.875 ? -0.2 : 0.2); onda.scale.setScalar(1 + (t - uo[0]) * 4); onda.material.opacity = 0.9 * (1 - P(t, uo[0], uo[0] + 0.4)); }
    par.position.y = -4 * f; par.visible = f < 1; pi.forEach((g, i) => { const a = [9.3, 10.2][i], u = P(t, a + 0.02, a + 0.36); g.visible = u > 0 && f < 1; const reb = Math.sin(P(t, a + 0.36, a + 0.56) * Math.PI) * 0.18; g.position.set(i ? 1.35 : -1.35, lerp(9, 1.12, inn(u)) + reb - 4 * f, 1.0 + i * 0.75); g.rotation.set(u * 3, 0, (1 - u) * 1.2 + (i ? 0.05 : -0.05)); });
    brasas.forEach((b) => { const [x, y, z, v] = b.d; b.position.set(x + Math.sin(t * v + x * 5) * 0.3, (y + t * v) % 9, z); b.visible = f < 0.4; });
    caja.position.set(0, -2.2 + 2.2 * back(P(t, 12.32, 12.62)), 1.5); caja.visible = t > 12.32; const ub = P(t, 12.42, 12.86); bolso.visible = ub > 0; bolso.position.set(0, lerp(4.1, 0.95, inn(ub)), 1.5); bolso.scale.setScalar(back(P(t, 12.38, 12.56)) || 0.001); bolso.rotation.y = (1 - ub) * 2.5;
    const ut = P(t, 12.8, 13.08); tapa.position.set((1 - out(P(t, 12.4, 12.8))) * 5, lerp(3.6, 1.5, sm(ut)), 0); tapa.rotation.z = (1 - ut) * -0.12;
    const k = sm(P(t, 8.4, 10.2)), w = Math.sin((t - 8.4) * 1.1) * 0.5; return cam(v3([w, 3.5 + 0.4 * (1 - k), lerp(16.4, 14.6, k)], [0.7, 4.2, 14.4], va), v3([0, 3.05, 0], [0, 2.6, 0.6], va));
  }); }

// ───────── 6 y 7 · vestido y alborotado, y la solución
{ const s = mundo('#ffb68a', { piso: '#f49a6d', sol: '#fff0dc', amb: 1.5, fs: 2.4 });
  s.add(box(30, 16, 0.4, 0.1, M('#ffc6a0', { roughness: 0.95 }), 0, 8, -3.4)); for (let i = 0; i < 12; i++) s.add(box(0.1, 3, 0.1, 0.03, M('#f4a97e'), -6 + i * 1.1, 1.5, -3.15)); s.add(box(26, 0.2, 0.3, 0.08, M('#fff1e2'), 0, 3.1, -3.1));
  const poste = grp(cyl(0.3, 0.3, 2.2, M('#fff'), 0, 0, 0), ball(0.34, M('#c9d2e6', { metalness: 0.7, roughness: 0.25 }), 0, 1.2, 0), ball(0.34, M('#c9d2e6', { metalness: 0.7, roughness: 0.25 }), 0, -1.2, 0)); for (let i = 0; i < 5; i++) { const a = mesh(new THREE.TorusGeometry(0.305, 0.06, 10, 30), M(i % 2 ? '#2f6bff' : '#e2264d'), 0, -0.85 + i * 0.42, 0); a.rotation.set(Math.PI / 2 + 0.45, 0, 0); poste.add(a); } poste.position.set(-2.6, 4.6, -2.6); s.add(poste);
  const silla = grp(cyl(0.7, 0.8, 0.18, M('#c9d2e6', { metalness: 0.7, roughness: 0.3 }), 0, 0.09, 0), cyl(0.14, 0.14, 1, M('#c9d2e6', { metalness: 0.7, roughness: 0.3 }), 0, 0.6, 0), box(1.5, 0.35, 1.3, 0.16, M('#c62845', { roughness: 0.35 }), 0, 1.2, 0), box(1.4, 1.7, 0.32, 0.15, M('#c62845', { roughness: 0.35 }), 0, 2.2, -0.55)); silla.position.set(2.5, 0, -1.3); silla.rotation.y = -0.45; s.add(silla);
  const D = persona({ bigote: true, esmoquin: true }); D.scale.setScalar(1.42); s.add(D);
  const ramo = new THREE.Group(), F = ['#ff5d8f', '#ffffff', '#ff7ab0', '#ffd1e3', '#ff5d8f', '#ffffff', '#ff7ab0'].map((c, i) => { const f = flor(c), a = (i / 7) * Math.PI * 2; f.position.set(Math.cos(a) * 0.1 * (i > 0), -0.05, Math.sin(a) * 0.1 * (i > 0)); f.rotation.set(Math.sin(a) * 0.42 * (i > 0), 0, -Math.cos(a) * 0.42 * (i > 0)); const g = grp(f); g.children[0].duerme = f.duerme; ramo.add(g); return f; }); const cono = mesh(new THREE.ConeGeometry(0.4, 0.95, 24, 1, true), M('#fff7ef', { side: 2 }), 0, -0.05, 0); cono.rotation.x = Math.PI; ramo.add(cono); ramo.scale.setScalar(1.35); s.add(ramo);
  const cel = grp(box(0.62, 1.15, 0.12, 0.06, M('#17122a')), box(0.54, 1.02, 0.04, 0.02, M('#d9c6ff', { emissive: '#b79bff', emissiveIntensity: 1 }), 0, 0, 0.06)); s.add(cel);
  const bur = globo(['Oye, disculpa, se me olvidó', 'que hoy teníamos una', 'cita pautada 🙏'], 4.5, 2.05, '#ffffff', '#2a1756', 0.3); s.add(bur);
  // el tablero que da la vuelta: por delante la reserva, por detrás los dos calendarios
  const tab = new THREE.Group(); s.add(tab); tab.add(box(4.2, 2.6, 0.36, 0.16, M('#c98a4b', { roughness: 0.7 })));
  const bl = [['Corte y barba · 10 USD', 0.8, '#fff7ef', '#3a2417'], ['Hoy · 11:30', 0, '#fff7ef', '#3a2417'], ['Reservar', -0.8, '#7b2dff', '#fff']].map(([x, y, c, tc]) => { tab.add(box(3.85, 0.7, 0.05, 0.02, M('#8d5a2b'), 0, y, 0.17)); const g = grp(box(3.75, 0.62, 0.42, 0.14, M(c, { roughness: 0.4 }))); const l = texto(x, 3.6, 0.56, { tam: 0.31, color: tc }); l.position.z = 0.215; g.add(l); g.position.set(0, y, 0.42); tab.add(g); return g; });
  const cal = [['El tuyo', 1.05], ['El de tu cliente', -1.05]].map(([x, cx]) => { const g = grp(box(1.95, 2.4, 0.16, 0.08, M('#fff')), box(1.95, 0.6, 0.2, 0.09, M('#e2264d'), 0, 0.9, 0)); const l = texto(x, 1.9, 0.44, { tam: 0.21, color: '#fff' }); l.position.set(0, 0.9, 0.105); g.add(l); for (let i = 0; i < 12; i++) g.add(box(0.36, 0.36, 0.04, 0.02, M('#efe8f7'), -0.66 + (i % 4) * 0.44, 0.35 - ((i / 4) | 0) * 0.45, 0.09)); const c = grp(box(1.6, 0.52, 0.12, 0.06, M('#7b2dff')));  const lc = texto('11:30 ✓', 1.5, 0.46, { tam: 0.29, color: '#fff' }); lc.position.z = 0.065; c.add(lc); g.add(c); g.cita = c; const gg = grp(g); gg.position.set(cx, 0, -0.24); gg.rotation.y = Math.PI; tab.add(gg); return g; });
  const h = mano(); s.add(h); const TT = [16.9, 17.45, 18.0];
  esc(13.2, 18.9, s, (t) => {
    const susto = Math.sin(P(t, 14.25, 14.6) * Math.PI), triste = sm(P(t, 14.7, 15.8)) * (1 - sm(P(t, 18.3, 18.6))), feliz = back(P(t, 18.3, 18.65));
    D.rotation.x = -0.16 * susto; D.position.y = feliz * 0.05 + Math.sin(P(t, 18.35, 18.7) * Math.PI) * 0.35; D.cab.rotation.set(0.3 * triste, Math.sin(t * 2.2) * 0.12 * P(t, 13.2, 13.6) * (1 - triste), 0.12 * triste); D.cejas.forEach((c, i) => { c.rotation.z = Math.PI / 2 + (i ? -1 : 1) * 0.5 * triste; c.position.y = 0.7 + 0.07 * susto + 0.05 * triste; });
    const aj = 1 - sm(P(t, 13.9, 14.1)); D.der.rotation.set(lerp(-0.95, -1.95, aj), 0, lerp(0.1, -0.62 + Math.sin(t * 18) * 0.07 * aj, aj)); D.izq.rotation.set(-1.25 + 0.35 * triste, 0, 0.12);
    const caeL = inn(P(t, 15.75, 16.1)), sube = back(P(t, 18.35, 18.6)); D.lazo.position.set(0, lerp(lerp(1.56, 0.1, caeL), 1.56, sube), 0.6 + 0.35 * caeL * (1 - sube)); D.lazo.rotation.z = Math.sin(t * 18) * 0.12 * aj + caeL * 0.5 * (1 - sube);
    ramo.position.set(-0.86, 2.0 - 0.3 * triste + D.position.y, 1.55); ramo.rotation.set(0.12, 0, 0.12 + 0.12 * triste); F.forEach((f, i) => f.duerme(sm(P(t, 14.75 + i * 0.15, 15.15 + i * 0.15)) * (1 - back(P(t, 18.3 + i * 0.03, 18.6 + i * 0.03)))));
    const vib = P(t, 14.0, 14.05) * (1 - P(t, 14.5, 14.6)); cel.position.set(0.98 + Math.sin(t * 95) * 0.035 * vib, 2.15, 1.5); cel.rotation.set(-0.15, -0.2, -0.12 + Math.sin(t * 80) * 0.05 * vib);
    const kb = back(P(t, 14.25, 14.65)) * (1 - inn(P(t, 16.35, 16.6))); bur.visible = kb > 0.01; bur.scale.setScalar(Math.max(kb * 0.86, 0.001)); bur.position.set(lerp(0.98, -0.22, kb), lerp(2.6, 5.9, kb) + Math.sin(t * 2.4) * 0.05, lerp(1.6, 1.3, kb));
    const st = back(P(t, 16.4, 16.8)), gi = sm(P(t, 18.12, 18.42)); tab.position.set(0, lerp(-5, 1.22, st), 3); tab.rotation.set(-0.08, gi * Math.PI, 0); let hz = 0;
    bl.forEach((b, i) => { const p = P(t, TT[i] - 0.08, TT[i]), r = Math.sin(P(t, TT[i], TT[i] + 0.2) * Math.PI) * 0.05; b.position.z = 0.42 - 0.26 * sm(p) + r; hz = Math.max(hz, press(t, TT[i])); });
    const i = t < 17.0 ? 0 : t < 17.55 ? 1 : 2, m = sm(P(t, TT[i] - 0.38, TT[i] - 0.1)), y0 = i ? 0.8 - 0.8 * (i - 1) : -3; h.visible = t > 16.45; h.position.set(lerp(i ? 1.2 : 2.6, 1.2, m) + sm(P(t, 18.1, 18.4)) * 4, 1.22 + lerp(y0, 0.8 - 0.8 * i, m), 3.98 + Math.sin(m * Math.PI) * 0.2 - hz * 0.24);
    cal.forEach((c, j) => { const k = P(t, 18.42 + j * 0.0, 18.56); c.cita.scale.setScalar(k ? 1 : 0.001); c.cita.position.set(0, -0.05, lerp(1.4, 0.15, inn(k))); });
    const k = sm(P(t, 13.2, 14.2)), k1 = sm(P(t, 14.6, 16.3)), k2 = sm(P(t, 16.3, 16.95)); return cam(v3(v3(v3([1.2, 3.2, 11], [0, 3.6, 13.6], k), [-0.4, 3.4, 13.0], k1), [0.3, 2.3, 15.6], k2), v3(v3(v3([0, 2.8, 0], [0, 3.5, 0], k), [-0.1, 3.45, 0], k1), [0, 1.5, 0], k2));
  }); }

// ───────── 8 · 5 dólares al día y el negocio arranca
const DIAS = [19.35, 20.25, 20.85]; { let d = 0.42, t = 20.85; while (DIAS.length < 29) { d = Math.max(0.045, d * 0.8); t += d; DIAS.push(t); } } const kD = (22.75 - 20.85) / (DIAS[28] - 20.85); for (let i = 3; i < 29; i++) DIAS[i] = 20.85 + (DIAS[i] - 20.85) * kD; DIAS.push(22.95);
export const dia = (t) => DIAS.filter((d) => t >= d).length;
{ const s = mundo('#16111f', { piso: '#1c1628', sol: '#ffe7c2', amb: 0.35, fs: 0.7 });
  const fondo = box(30, 24, 0.4, 0.1, M('#2a2238', { roughness: 0.9 }), 0, 8, -2.2); s.add(fondo);
  const met = (c) => M(c, { metalness: 0.75, roughness: 0.35 }); const G = [[-0.2, 2.1, 1.5, 20, '#d99a3a', 1], [1.95, 3.35, 1.0, 13, '#b9c3d9', -20 / 13], [-2.25, 3.4, 1.05, 14, '#c76a3a', -20 / 14], [2.0, 1.1, 0.95, 12, '#d9b36a', -20 / 12], [-2.3, 0.95, 0.95, 12, '#8f9bb8', -20 / 12]].map(([x, y, r, n, c, v], i) => { const g = engrane(r, n, 0.34, met(c)); g.position.set(x, y, i ? -0.5 : 0.1); g.v = v; s.add(g, cyl(0.2, 0.2, 0.9, met('#6b6480'), x, y, i ? -0.5 : 0.1)); s.children.at(-1).rotation.x = Math.PI / 2; return g; });
  s.add(box(6.6, 0.34, 2.4, 0.12, M('#5a3a8f'), 0, 4.75, 0)); const tie = tienda('#7b2dff', 'DON TOÑO', 1); tie.scale.setScalar(1.35); tie.position.set(0, 4.92, 0); s.add(tie); const vid = tie.children[2].material; const poste = cyl(0.13, 0.13, 1.4, M('#fff'), -2.1, 5.7, 0.5); s.add(poste); const an = [0, 1, 2, 3].map((i) => { const a = mesh(new THREE.TorusGeometry(0.135, 0.035, 8, 24), M(i % 2 ? '#2f6bff' : '#e2264d'), -2.1, 5.2, 0.5); a.rotation.x = Math.PI / 2 + 0.5; s.add(a); return a; });
  const bom = Array.from({ length: 22 }, (_, i) => { const k = i / 21, a = Math.PI * k, m = M('#4a3d52', { emissive: '#ffc04a', emissiveIntensity: 0, roughness: 0.2 }); const b = ball(0.16, m, -Math.cos(a) * 3.0, 5.0 + Math.sin(a) * 3.1, 0.2); s.add(b); return b; });
  const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 40), met('#ffc93d')); void pt; const cara = (x) => { const t = texto(x, 1.1, 1.1, { tam: 0.5, color: '#7a4a00' }); t.position.z = 0.09; return t; };
  const mon = DIAS.map((d, i) => { const c = cyl(0.62, 0.62, 0.16, M('#f2a900', { metalness: 0.35, roughness: 0.35 }), 0, 0, 0); c.rotation.x = Math.PI / 2; const g = grp(c, cara(i === 29 ? '+10' : '+5')); g.scale.setScalar(i === 29 ? 1.7 : i < 3 ? 1.25 : 0.85); g.x = i < 3 || i === 29 ? 0 : (rnd() - 0.5) * 3.2; s.add(g); return g; });
  const ran = box(1.9, 0.16, 0.5, 0.07, M('#0c0814'), 0, 4.86, 1.35); s.add(ran, box(2.4, 0.5, 0.7, 0.12, M('#5a3a8f'), 0, 4.7, 1.25));
  const polvo = Array.from({ length: 50 }, () => { const b = mesh(new THREE.SphereGeometry(0.05 + rnd() * 0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#8d809c', transparent: true })); b.castShadow = false; b.d = [(rnd() - 0.5) * 6, rnd() * 4.5, rnd() * 1.2, rnd() * 3 - 1.5]; s.add(b); return b; });
  const P1 = new THREE.PointLight('#ffb648', 0, 24); P1.position.set(0, 5, 9); s.add(P1); const vel = (t) => (t < 19.4 ? 0 : t < 20.3 ? 0.7 : t < 20.9 ? 1.5 : 2.4 + 15 * inn(P(t, 20.9, 23.2))); const ANG = [0]; for (let i = 1; i < 3000; i++) ANG[i] = ANG[i - 1] + vel(18.6 + i / 500) / 500;
  const b0 = new THREE.Color('#16111f'), b1 = new THREE.Color('#ffcf7a'), f0 = new THREE.Color('#2a2238'), f1 = new THREE.Color('#ffb44d');
  esc(18.9, 23.7, s, (t) => {
    const n = dia(t), e = cl(n / 30), L = n ? 0.12 + 0.88 * e ** 1.15 : 0, g = ANG[Math.min(2999, Math.max(0, Math.round((t - 18.6) * 500)))], br = P(t, 22.95, 23.6);
    G.forEach((o, i) => (o.rotation.z = o.v * g + (i ? 0.13 : 0))); an.forEach((a, i) => (a.position.y = 5.1 + ((i * 0.33 + g * 0.35) % 1.3))); bom.forEach((b, i) => (b.material.emissiveIntensity = lerp(b.material.emissiveIntensity * 0, 1, cl(L * 24 - i)) * (1.4 + 2.5 * L + 6 * br))); vid.emissiveIntensity = n ? 0.4 + 2.4 * L + 6 * br : 0.02; vid.color.set(n ? '#ffd98a' : '#3a3346');
    s.background.copy(b0).lerp(b1, L * 0.75 + br * 0.25); s.fog.color.copy(s.background); fondo.material.color.copy(f0).lerp(f1, L * 0.8); s.sol.intensity = 0.7 + 2.2 * L + 5 * br; s.children[2].intensity = 0.4 + 1.3 * L + 4 * br; P1.intensity = 10 * (n > 0) + 130 * L + 500 * br;
    mon.forEach((m, i) => { const u = P(t, DIAS[i] - (i < 3 || i === 29 ? 0.42 : 0.3), DIAS[i]); m.visible = u > 0 && t < DIAS[i] + 0.1; m.position.set(m.x, lerp(12.5, 5.3, inn(u)) - P(t, DIAS[i], DIAS[i] + 0.1) * 1.2, 1.35); m.rotation.y = (1 - u) * (i < 3 ? 1.2 : 5); });
    polvo.forEach((b) => { const u = t - 19.4, [x, y, z, v] = b.d; b.visible = u > 0 && u < 1.3; b.position.set(x + v * u, y + 1.4 * u - 0.9 * u * u, z + 0.8 + u); b.material.opacity = 0.6 * (1 - u / 1.3); });
    const gol = DIAS.reduce((a, d, i) => a + (t >= d && t < d + 0.16 ? (1 - (t - d) / 0.16) * (i < 3 ? 0.07 : 0.03) : 0), 0); tie.scale.set(1.35 + gol, 1.35 - gol, 1.35 + gol); const k = sm(P(t, 18.9, 19.75)), k2 = inn(P(t, 20.9, 23.7)); return cam(v3(v3([-2.4, 2.8, 11], [0.6, 5.6, 18.6], k), [0, 5.6, 9.5], k2), v3(v3([-0.4, 2.6, 0], [0, 5.05, 0], k), [0, 5.9, 0], k2));
  }); }

// ───────── 9 · la calma
{ const s = mundo('#fff4e6', { piso: '#e9c79b', sol: '#fff3d8', amb: 1.7, fs: 2.7 });
  s.add(box(30, 18, 0.4, 0.1, M('#c9b6f2', { roughness: 0.95 }), 0, 9, -2.6), box(30, 2.6, 0.5, 0.1, M('#fff7ee', { roughness: 0.9 }), 0, 1.3, -2.55));
  const mar = grp(box(4.9, 2.35, 0.2, 0.09, M('#8a5a34')), box(4.6, 2.05, 0.1, 0.04, M('#fffaf0'), 0, 0, 0.08)); const tx = texto(['Tu competencia no tuvo', 'la suerte de encontrarse', 'con nosotros'], 4.5, 2, { tam: 0.355, color: '#3a1c80' }); tx.position.z = 0.14; mar.add(tx); mar.position.set(-0.1, 5.75, -2.25); s.add(mar);
  const D = persona({ bigote: true, delantal: true, ropa: '#5b6cff' }); D.scale.setScalar(1.05); D.position.set(-1.45, 0, -0.5); D.rotation.y = 0.85; s.add(D);
  const silla = grp(cyl(0.75, 0.85, 0.16, M('#c9d2e6', { metalness: 0.7, roughness: 0.3 }), 0, 0.08, 0), cyl(0.14, 0.14, 0.7, M('#c9d2e6', { metalness: 0.7, roughness: 0.3 }), 0, 0.45, 0), box(1.5, 0.3, 1.3, 0.14, M('#c62845', { roughness: 0.35 }), 0, 0.85, 0), box(1.4, 1.5, 0.3, 0.14, M('#c62845', { roughness: 0.35 }), 0, 1.6, -0.6)); silla.position.set(0.35, 0, 0); s.add(silla);
  const C = persona({ ropa: '#ffffff' }); C.scale.setScalar(0.95); C.position.set(0.35, 0.45, 0.05); s.add(C); const capa = mesh(new THREE.ConeGeometry(1.0, 1.55, 30), M('#22c7b8'), 0.35, 1.45, 0.12); s.add(capa);
  const Q = [['#ff9f1c', '#1c120d'], ['#ff5d8f', '#7a3b12']].map(([r, p]) => { const q = persona({ ropa: r, pelo: p }); q.scale.setScalar(0.86); s.add(q); return q; }); const tj = grp(caps(0.035, 0.42, M('#c9d2e6', { metalness: 0.8, roughness: 0.2 }), 0, 0.2, 0), caps(0.035, 0.42, M('#c9d2e6', { metalness: 0.8, roughness: 0.2 }), 0, 0.2, 0.02)); s.add(tj);
  const pla = grp(cyl(0.34, 0.26, 0.6, M('#e2784a'), 0, 0.3, 0)); for (let i = 0; i < 8; i++) { const f = ball(0.32, M('#4fae62'), Math.cos(i) * 0.34, 0.95 + (i % 3) * 0.28, Math.sin(i) * 0.3); f.scale.set(0.5, 1.2, 0.5); f.rotation.z = Math.cos(i) * -0.7; pla.add(f); } pla.position.set(-2.5, 0, 0.9); s.add(pla);
  esc(23.7, 26.7, s, (t) => {
    const c = Math.max(0, Math.sin(t * Math.PI / 0.3)); D.der.rotation.set(-1.75 + c * 0.08, 0, -0.3); D.izq.rotation.set(-1.3, 0, 0.1); D.cab.rotation.set(0.12, 0, Math.sin(t * 2.1) * 0.05); C.cab.rotation.z = Math.sin(t * 1.9) * 0.04; tj.position.set(-0.32, 2.75, 0.35); tj.rotation.z = -1.1; tj.children[0].rotation.z = 0.32 * c; tj.children[1].rotation.z = -0.32 * c;
    Q.forEach((q, i) => { const u = sm(P(t, 24.2 + i * 0.5, 25.6 + i * 0.5)); q.position.set(lerp(5.5, 1.8 + i * 0.62, u), Math.abs(Math.sin(u * 13)) * 0.12, 0.6 - i * 2.0); q.rotation.y = lerp(-1.4, -0.5, u); q.der.rotation.z = 0.25 + (i ? 0 : 2.1 * Math.sin(P(t, 25.4, 26.2) * Math.PI)); });
    const k = sm(P(t, 23.7, 26.9)); return cam(v3([1.6, 4.0, 16.8], [0, 4.0, 14.2], k), [0, 3.35, 0]);
  }); }

// ───────── 10 · judomarketing.net y Florida
{ const s = mundo('#130730', { piso: null, sol: '#d9c6ff', amb: 0.7, fs: 1.9, nie: [16, 40] }), K = 0.0142;
  const mapa = new THREE.Group(), mv = M('#7b2dff', { roughness: 0.16, metalness: 0.15, emissive: '#5a14d8', emissiveIntensity: 0.55 }); FLORIDA.tierra.forEach((r) => { const q = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x * K, -z * K))); const g = new THREE.ExtrudeGeometry(q, { depth: 0.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 3 }); mapa.add(mesh(g, mv)); const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(r.map(([x, z]) => new V(x * K, -z * K, 0.41))), new THREE.LineBasicMaterial({ color: '#d2b3ff' })); mapa.add(l); });
  const agua = mesh(new THREE.PlaneGeometry(60, 60, 1, 1), M('#1b0b45', { roughness: 0.35 }), 0, 0, -0.02); mapa.add(agua); for (let i = -14; i <= 14; i++) [0, 1].forEach((e) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(e ? [new V(i * 1.1, -20, 0), new V(i * 1.1, 20, 0)] : [new V(-20, i * 1.1, 0), new V(20, i * 1.1, 0)]), new THREE.LineBasicMaterial({ color: '#35187a' })); mapa.add(l); });
  const mx = 14 * K, my = -11 * K; const pun = ball(0.12, new THREE.MeshBasicMaterial({ color: '#ffd25e' }), mx, my, 0.52); const ar = [0, 1].map(() => { const a = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 60), new THREE.MeshBasicMaterial({ color: '#ffd25e', transparent: true, side: 2 })); a.position.set(mx, my, 0.45); mapa.add(a); return a; }); mapa.add(pun); const lp = new THREE.PointLight('#ffd25e', 5, 3.5); lp.position.set(mx, my, 1.1); mapa.add(lp); mapa.position.set(1.35, -1.5, 0); const incl = grp(mapa); incl.rotation.x = -0.72; s.add(incl);
  const barra = grp(box(5.3, 1.0, 0.45, 0.22, M('#f7f2ff', { roughness: 0.25 }))); const bt = texto('judomarketing.net', 4.3, 0.86, { tam: 0.385, al: 'left', color: '#241054' }); bt.position.set(-0.42, 0, 0.235); const lupa = grp(box(0.9, 0.76, 0.3, 0.14, M('#7b2dff', { roughness: 0.3 }), 0, 0, 0)); const an = mesh(new THREE.TorusGeometry(0.14, 0.042, 12, 24), M('#fff'), -0.05, 0.05, 0.18), pal = caps(0.038, 0.15, M('#fff'), 0.12, -0.12, 0.18); pal.rotation.z = 0.8; lupa.add(an, pal); lupa.position.set(2.08, 0, 0.28); barra.add(bt, lupa); s.add(barra); const h = mano(); s.add(h);
  esc(26.7, 29.7, s, (t) => {
    const k = out(P(t, 26.6, 27.7)), p = press(t, 27.6); lupa.position.z = 0.28 - p * 0.13; barra.scale.setScalar(0.76); h.scale.setScalar(0.8); barra.position.set(-0.2, lerp(6, 2.55, back(P(t, 26.6, 27.05))), 1.5); h.position.set(1.38 + sm(P(t, 27.8, 28.2)) * 3.2, 2.55 - (1 - sm(P(t, 26.9, 27.4))) * 4 - sm(P(t, 27.8, 28.2)) * 3, 2.0 - p * 0.12);
    ar.forEach((a, i) => { const u = ((t - 26.7) / 1.2 + i * 0.5) % 1; a.scale.setScalar(0.14 + u * 0.75); a.material.opacity = 0.75 * (1 - u); }); return cam([lerp(1.4, 0, k), lerp(-1.5, 0.2, k), lerp(11, 14.2, k)], [0, 0.35, 0]);
  }); }

// ───────── cómo se pasa de una a otra: el círculo se abre desde donde se tocó
const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.round(W * devicePixelRatio), Math.round(H * devicePixelRatio), { type: THREE.HalfFloatType, samples: 4 }));
const mix = new THREE.ShaderMaterial({ uniforms: { a: { value: rt[0].texture }, b: { value: rt[1].texture }, r: { value: 0 }, c: { value: new THREE.Vector2(0.5, 0.5) }, w: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float r,w;uniform vec2 c;void main(){vec2 d=(v-c)*vec2(1.,1.7778);float l=length(d);vec3 A=texture2D(a,v).rgb;if(r>0.){vec3 B=texture2D(b,v).rgb;A=mix(A,B,1.-smoothstep(r-.006,r,l));A=mix(A,vec3(.82,.66,1.),(1.-smoothstep(0.,.022,abs(l-r)))*.85);}
  vec2 q=v-.5;A*=1.-dot(q,q)*.42;A=mix(A,vec3(1.25),w);gl_FragColor=vec4(A,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, depthTest: false });
const cuadro = new THREE.Scene(); const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mix); qm.frustumCulled = false; cuadro.add(qm); const oc = new THREE.Camera();
const CORTE = { 3.3: [0.5, 0.52], 8.4: [0.5, 0.5], 13.2: [0.5, 0.42], 18.9: [0.5, 0.42], 26.7: [0.46, 0.62] };
// ───────── letras (en el borrador la voz va escrita)
const TIT = [[0, 2.05, 'TE BUSCAN.<br>¿Y TE CONSIGUEN?'], [6.35, 8.2, '¿PRECIO?<br>¿TALLA? ¿HAY?'], [8.65, 10.7, 'TOCAN Y PIDEN'], [11.05, 13.0, 'COMPRAN DE UNA', '#5a1530'], [16.75, 18.75, 'HORARIO, PRECIO Y LISTO', '#4a1a2c', 64], [19.1, 21.1, '¿PUBLICIDAD? JUDITO ADS:<br>14 DÍAS GRATIS', 0, 62], [21.15, 22.95, 'LLEGUÉ A TI POR<br>MENOS DE $0.10 USD', 0, 74]];
const SUB = [[0.08, 0.6, 'Épale.'], [0.62, 1.95, 'Te recomiendan, te buscan,'], [1.97, 3.2, '¿y te consiguen?'], [3.4, 5.1, 'El boca a boca es poderoso.'], [5.12, 6.25, 'Con tu web, más.'], [6.4, 8.3, 'Comprar por mensajitos cansa.'], [8.5, 9.6, 'Dales un menú así.'], [9.62, 10.7, 'Tocan y piden.'], [10.9, 12.0, 'O una tienda así.'], [12.02, 13.1, 'Compran de una.'], [13.3, 14.1, '¿Das citas?'], [14.15, 16.4, 'Que no te dejen vestido<br>y alborotado.'], [16.6, 18.8, 'Ven horario, precio y reservan.'], [19.0, 21.1, 'Judito Ads, catorce días gratis.'], [21.15, 22.2, 'Así llegué a ti,'], [22.22, 23.3, 'por menos de diez centavos.'], [24.0, 25.3, 'Te hacemos el sistema.'], [25.32, 26.6, 'Tú, a atender.'], [26.85, 29.7, 'Entra a judomarketing.net']];
const el = (i) => document.getElementById(i), en = (L, t) => L.find(([a, b]) => t >= a && t < b);
window.pinta = (t) => {
  const i = Math.max(0, E.findIndex((e) => t >= e.a && t < e.b)), e = E[t >= DUR ? E.length - 1 : i]; let r = 0, sig = null;
  for (const c in CORTE) { const x = +c; if (t >= x - 0.02 && t < x + 0.36) { const j = E.findIndex((q) => q.a === x); sig = [E[j - 1], E[j]]; r = 1.15 * sm(P(t, x - 0.02, x + 0.36)) + 0.001; mix.uniforms.c.value.set(...CORTE[c]); } }
  const pinto = (x, k) => { const c = x.f(k ? Math.max(t, x.a) : Math.min(t, x.b)); R.setRenderTarget(rt[k]); R.render(x.s, c); };
  if (sig) { pinto(sig[0], 0); pinto(sig[1], 1); } else pinto(e, 0);
  mix.uniforms.r.value = r; mix.uniforms.w.value = t < 23.7 ? sm(P(t, 23.0, 23.6)) : 1 - sm(P(t, 23.8, 24.6)); R.setRenderTarget(null); R.render(cuadro, oc);
  const T = en(TIT, t), C = en(SUB, t), tt = el('t'); tt.innerHTML = T ? T[2] : ''; if (T) { tt.style.color = T[3] || '#fff'; tt.style.textShadow = T[3] ? 'none' : ''; tt.style.fontSize = (T[4] || 84) + 'px'; const k = out(P(t, T[0], T[0] + (T[0] ? 0.25 : 0.001))); tt.style.opacity = k * (1 - P(t, T[1] - 0.12, T[1])); tt.style.transform = `translateY(${(1 - k) * 34}px)`; }
  el('c').innerHTML = C ? `<span>${C[2]}</span>` : ''; const n = dia(t), d = el('d'), ult = t > 27.0; el('n').textContent = t > 19.2 && t < 23.2 ? 'Después, 40 USD al mes, más lo que pagas a Meta' : ''; el('logo').style.opacity = P(t, 26.95, 27.3);
  d.innerHTML = n && t < 23.3 && t > 19 ? `<span style="background:#ffc93d;color:#3a1c00;padding:10px 30px;border-radius:26px;font-weight:700">DÍA ${n} &nbsp;·&nbsp; +${n === 30 ? 10 : 5} USD</span>` : ult ? '66 W Flagler St, Suite 900<br>Miami, FL 33130' : t > 11.2 && t < 12.4 ? '' : ''; d.style.top = ult ? '1180px' : '395px'; d.style.fontSize = ult ? '44px' : '58px'; d.style.opacity = ult ? P(t, 27.1, 27.4) : 1; el('b').textContent = t > 11.1 && t < 13.1 ? 'BORRADOR · TIENDA DE EJEMPLO' : 'BORRADOR'; el('b').style.color = (t > 11 && t < 18.9) || (t > 23.2 && t < 26.8) ? '#4a1a2c' : '#fff';
};
window.DIAS = DIAS; window.pinta(0); window.listo = true;
