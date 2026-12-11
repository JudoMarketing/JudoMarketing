// Utilería de «VanVenture MIA 3D» (borrador visual): la van privada, un auto
// genérico, los diez amigos y el chofer, en el estilo juguete de kit.js.
//
// ESCALA (pedido de Junior, 10 dic: «ten cuidado con los tamaños de las cosas»)
// Una unidad de la escena son unos 0.77 m: el muñeco toy() mide 2.28 (1.75 m).
// Todo lo demás sale de su medida real × 1.3. Nunca se agranda un objeto para
// que se lea: se acerca la cámara.
//   persona 2.28 · van (Sprinter de pasajeros, techo alto) 3.9 alto × 9.6 largo
//   × 3.6 ancho (más ancha que la real para que quepan 3 muñecos por fila) ·
//   rueda de la van R 0.62 · auto 1.95 × 5.6 × 2.5 · puerta corrediza 1.7 de
//   ancho × 2.95 de alto · palmera 8 a 12 · edificio de 3 pisos 12 a 15 ·
//   mural de Wynwood 6 a 8 · faro de Cape Florida 30 (siempre al fondo) ·
//   nevera 0.6 alto × 0.8 · lata 0.16 · botella de agua 0.3 · teléfono 0.2.
// Ejes: base en y = 0, frente hacia +z, centrado en x = 0 (como toy()).
// El lado derecho de la van (el de la puerta corrediza, la acera en Miami)
// es −x; el chofer va adelante a la izquierda (+x).
//
// FUNCIONES
// sprinter(o)  o: { color, luzColor }. userData:
//   ruedas[], rodar(d), abrirPuerta(k 0..1: sale y corre hacia atrás),
//   luces(k 0..1: tiras del techo), faros(k), asientos[] ({ x, y, z, fila }
//   en coordenadas de la van: 10 de pasajeros + chofer + copiloto, ver
//   ASIENTOS), partes { techo, paredIzq (+x), paredDer (−x, sin la puerta),
//   puerta, trasera, frente } para esconder al filmar adentro,
//   volante (Group), alto 3.9, largo 9.6, ancho 3.6.
// sentar(m, van, i)  sienta al muñeco m en el asiento i de la van (lo hace
//   hijo de la van) y devuelve la pose sentada (para sumarle blink, look…).
// sedan(o)     o: { color }. Auto genérico de 4 puertas, sin marca ni logos
//   (nada de Uber en pantalla). userData: ruedas[], rodar(d).
// amigo(i)     el amigo i (0..9) del grupo: diez muñecos distintos (piel,
//   pelo, ropa de colores de Miami, lentes, barba). Pies en y = 0.
// chofer()     el chofer local: polo negro con cuello turquesa y gorra.
// palmeraAlta(alto, semilla)  palmera a escala real (8 a 12).
// COLORES de la marca (el logo de VanVenture): MIA.
import * as THREE from "three";
import { mat, G, mesh, at, canvasTex, toy, prng, lerp, clamp, smooth } from "./kit.js";
import { rueda, rodador, prisma, sombras, caja0, clienta, palmera } from "./drf-kit.js";

const PI = Math.PI;
export const MIA = {
  coral: "#ff8a6b", amarillo: "#ffd75e", menta: "#7fe8c8", magenta: "#ff2f9e",
  cian: "#22e3ff", morado: "#2a1147", noche: "#140a26", crema: "#fff3dc",
  turquesa: "#18c2b8", arena: "#f4dfb5", mar: "#29b6d8",
};

// ---------------------------------------------------------------- la van
const L = 9.6, W = 3.6, H = 3.9, R = 0.62, yB = 0.55; // largo, ancho, alto, rueda, bajo de la carrocería
const ZF = 3.05, ZR = -3.15;                           // ejes
const yF = 0.85;                                       // piso de adentro
const yS = yF + 0.34;                                  // cara de arriba del asiento
// Asientos: [x, z, fila]. Chofer (+x) y copiloto (−x) adelante; detrás, filas
// de 2, 3, 3 y 2 = 10 pasajeros (el pasillo de la fila 1 da a la puerta).
const PASO = 1.12;
export const ASIENTOS = [
  [1.1, 1.55, "chofer"], [-1.1, 1.55, "copiloto"],
  [0, 0.05, 1], [PASO, 0.05, 1],
  [-PASO, -1.4, 2], [0, -1.4, 2], [PASO, -1.4, 2],
  [-PASO, -2.85, 3], [0, -2.85, 3], [PASO, -2.85, 3],
  [0, -4.15, 4], [PASO, -4.15, 4],
];

export function sprinter(o = {}) {
  const g = new THREE.Group();
  const cuerpo = mat(o.color ?? "#9fabb3", { r: 0.5 });
  const negro = mat("#2a2c31", { r: 0.7 });
  const vidrio = mat("#25323b", { r: 0.2, m: 0.25 });
  const interior = mat("#3b3f47", { r: 0.85 });
  const tapiz = mat("#22252b", { r: 0.8 });
  const ribete = mat(MIA.turquesa, { r: 0.6 });
  const partes = {};
  const grupo = (n) => { const p = new THREE.Group(); p.name = n; g.add(p); partes[n] = p; return p; };

  // Ruedas negras como las de la van real.
  const ruedas = [];
  for (const z of [ZF, ZR]) for (const s of [-1, 1]) {
    const r = at(rueda(R, 0.44, { rin: "#1d1e22", aro: "#34363c", rayos: "#2c2e34", cubo: "#55585f", n: 6 }), s * (W / 2 - 0.2), R, z);
    g.add(r); ruedas.push(r);
  }
  // Chasis y piso.
  g.add(at(mesh(G.box(W - 0.3, 0.3, L - 1.2, 0.05), negro), 0, yB + 0.05, -0.2));
  g.add(at(mesh(G.box(W - 0.06, 0.16, L - 1.6, 0.04), interior), 0, yF - 0.08, -0.55));
  // Frente (capó y motor): perfil lateral, macizo.
  const frente = grupo("frente");
  const nariz = prisma([[3.55, 0], [4.72, 0], [4.8, 0.5], [4.72, 0.95], [3.95, 1.25], [3.55, 1.3]], W, 0.12, cuerpo);
  nariz.position.y = yB; frente.add(nariz);
  frente.add(at(mesh(G.box(W - 0.05, 0.5, 0.3, 0.1), negro), 0, yB + 0.18, 4.72)); // parachoques
  frente.add(at(mesh(G.box(W * 0.55, 0.42, 0.06, 0.05), mat("#1c1d21", { r: 0.6 })), 0, yB + 0.72, 4.79)); // parrilla sin marca
  const faroM = new THREE.MeshStandardMaterial({ color: "#fff6e2", emissive: "#ffeccb", emissiveIntensity: 0.6, roughness: 0.35 });
  for (const s of [-1, 1]) frente.add(at(mesh(G.box(0.55, 0.22, 0.08, 0.05), faroM, false), s * 1.15, yB + 0.82, 4.74));
  // Parabrisas inclinado (de y 1.3 a 3.15 sobre el bajo, de z 3.55 a 2.55).
  const pb = at(mesh(G.box(W - 0.32, 2.1, 0.05, 0.03), vidrio), 0, yB + 2.22, 3.07); pb.rotation.x = -0.5; frente.add(pb);
  for (const s of [-1, 1]) { const p = at(mesh(G.box(0.16, 2.15, 0.12, 0.05), cuerpo), s * (W / 2 - 0.08), yB + 2.22, 3.07); p.rotation.x = -0.5; frente.add(p); }
  // Tablero y volante.
  frente.add(at(mesh(G.box(W - 0.3, 0.5, 0.7, 0.1), interior), 0, yF + 1.05, 2.95));
  const volante = new THREE.Group();
  const aro = mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 30), tapiz); volante.add(aro);
  volante.add(at(mesh(G.cyl(0.07, 0.07, 0.08, 14), tapiz), 0, 0, 0)).children.at(-1).rotation.x = PI / 2;
  volante.position.set(1.1, yF + 1.55, 2.55); volante.rotation.x = -0.45; frente.add(volante);

  // Techo alto.
  const techo = grupo("techo");
  techo.add(at(mesh(G.box(W, 0.22, 6.95, 0.1), cuerpo), 0, H - 0.11, -1.25));
  const visera = prisma([[2.2, 0], [2.65, 0], [2.3, 0.22], [2.2, 0.22]], W, 0.05, cuerpo); visera.position.y = H - 0.22; techo.add(visera);
  // Tiras de luz adentro, a lo largo del techo (de noche se encienden).
  const luzM = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: o.luzColor ?? MIA.magenta, emissiveIntensity: 0, roughness: 0.4 });
  for (const s of [-1, 1]) techo.add(at(mesh(G.box(0.08, 0.05, 6.4, 0.02), luzM, false), s * (W / 2 - 0.3), H - 0.26, -1.3));

  // Paredes con la banda de ventanas oscuras (como la van real).
  const yV0 = yB + 1.62, yV1 = H - 0.5; // banda de ventanas
  const pared = (s, conPuerta) => {
    const p = grupo(s > 0 ? "paredIzq" : "paredDer"), x = s * (W / 2 - 0.05);
    const tramos = conPuerta ? [[-4.75, 0.55], [2.35, 2.55]] : [[-4.75, 2.55]];
    for (const [z0, z1] of tramos) {
      const zc = (z0 + z1) / 2, lz = z1 - z0;
      p.add(at(mesh(G.box(0.1, yV0 - yB, lz, 0.04), cuerpo), x, (yB + yV0) / 2, zc));
      p.add(at(mesh(G.box(0.1, H - yV1, lz, 0.04), cuerpo), x, (yV1 + H) / 2 - 0.05, zc));
      p.add(at(mesh(G.box(0.06, yV1 - yV0, lz - 0.1, 0.02), vidrio), x + s * 0.03, (yV0 + yV1) / 2, zc));
    }
    // Parantes entre ventanas.
    for (const z of conPuerta ? [-3.3, -1.5, 2.45] : [-3.3, -1.5, 0.6, 2.45]) p.add(at(mesh(G.box(0.14, yV1 - yV0, 0.16, 0.04), cuerpo), x, (yV0 + yV1) / 2, z));
    // Franja negra abajo y espejo.
    p.add(at(mesh(G.box(0.14, 0.42, L - 1.0, 0.06), negro), x + s * 0.02, yB + 0.28, -0.3));
    const esp = at(mesh(G.box(0.32, 0.42, 0.12, 0.05), negro), s * (W / 2 + 0.18), yB + 1.95, 3.25); p.add(esp);
    // Pared de adentro (tapiz) para que de cerca no se vea hueca.
    // (Del lado de la puerta va en dos tramos: antes tapaba el hueco de la puerta.)
    for (const [z0, z1] of conPuerta ? [[-5.05, 0.55], [2.35, 3.15]] : [[-5.05, 3.15]]) p.add(at(mesh(G.box(0.04, yV0 - yF, z1 - z0, 0.02), interior), s * (W / 2 - 0.13), (yF + yV0) / 2, (z0 + z1) / 2));
    return p;
  };
  pared(1, false);
  pared(-1, true);
  // Puerta corrediza (lado −x): z de 0.6 a 2.3, sale 0.14 y corre 1.85 hacia atrás.
  const puerta = grupo("puerta");
  const pz0 = 0.6, pz1 = 2.3, pzc = (pz0 + pz1) / 2, plz = pz1 - pz0, xp = -(W / 2 - 0.05);
  puerta.add(at(mesh(G.box(0.1, yV0 - yB, plz, 0.04), cuerpo), xp, (yB + yV0) / 2, pzc));
  puerta.add(at(mesh(G.box(0.1, H - yV1, plz, 0.04), cuerpo), xp, (yV1 + H) / 2 - 0.05, pzc));
  puerta.add(at(mesh(G.box(0.06, yV1 - yV0, plz - 0.12, 0.02), vidrio), xp - 0.03, (yV0 + yV1) / 2, pzc));
  puerta.add(at(mesh(G.box(0.14, 0.42, plz, 0.06), negro), xp - 0.02, yB + 0.28, pzc));
  puerta.add(at(mesh(G.box(0.08, 0.06, 0.32, 0.03), negro), xp - 0.08, yB + 1.45, pz1 - 0.3)); // manija
  const abrirPuerta = (k) => {
    const a = clamp(k / 0.22), b = smooth(clamp((k - 0.22) / 0.78));
    puerta.position.set(-0.16 * smooth(a), 0, -1.85 * b);
  };
  // Atrás: dos puertas con ventana y luces.
  const trasera = grupo("trasera");
  trasera.add(at(mesh(G.box(W - 0.05, H - yB - 0.12, 0.12, 0.08), cuerpo), 0, (yB + H - 0.12) / 2 + 0.06, -4.78));
  for (const s of [-1, 1]) trasera.add(at(mesh(G.box(1.2, 1.0, 0.04, 0.03), vidrio), s * 0.75, yV0 + 0.65, -4.85));
  trasera.add(at(mesh(G.box(0.03, H - yB - 0.4, 0.03, 0.01), negro), 0, (yB + H) / 2, -4.85));
  const traseraM = new THREE.MeshStandardMaterial({ color: "#ff4a3a", emissive: "#ff2a1a", emissiveIntensity: 0.5, roughness: 0.5 });
  for (const s of [-1, 1]) trasera.add(at(mesh(G.box(0.2, 0.9, 0.06, 0.04), traseraM, false), s * (W / 2 - 0.15), yB + 0.9, -4.84));
  trasera.add(at(mesh(G.box(W - 0.05, 0.4, 0.3, 0.1), negro), 0, yB + 0.15, -4.75));

  // Asientos.
  const asientos = [];
  for (const [x, z, fila] of ASIENTOS) {
    const a = new THREE.Group(); a.position.set(x, 0, z); g.add(a);
    a.add(at(mesh(G.box(0.98, 0.2, 0.78, 0.08), tapiz), 0, yS - 0.1, 0));
    a.add(at(mesh(G.box(0.7, yS - yF - 0.2, 0.5, 0.04), interior), 0, (yF + yS - 0.2) / 2, 0));
    const resp = at(mesh(G.box(0.98, 1.05, 0.2, 0.08), tapiz), 0, yS + 0.48, -0.42); resp.rotation.x = -0.1; a.add(resp);
    a.add(at(mesh(G.box(0.99, 0.05, 0.21, 0.02), ribete), 0, yS + 0.98, -0.47));
    asientos.push({ x, y: yS, z, fila });
  }
  const faroMs = [faroM];
  g.userData = {
    ruedas, rodar: rodador(ruedas), abrirPuerta, partes, volante, asientos,
    luces: (k) => { luzM.emissiveIntensity = 2.2 * k; },
    faros: (k) => { for (const m of faroMs) m.emissiveIntensity = 0.6 + 1.6 * k; },
    alto: H, largo: L, ancho: W,
  };
  abrirPuerta(0);
  return sombras(g);
}

// Sienta a m en el asiento i (índice en ASIENTOS) de la van v. Devuelve la pose.
export const POSE_SENTADO = { hipL: -1.5, hipR: -1.5, knL: 1.5, knR: 1.5, shLx: -0.35, shRx: -0.35, shLz: 0.08, shRz: 0.08, elL: -1.0, elR: -1.0 };
export function sentar(m, v, i, extra = {}) {
  const a = v.userData.asientos[i];
  v.add(m);
  m.position.set(a.x, a.y + 0.13 - 0.62, a.z - 0.06);
  const p = { ...POSE_SENTADO, ...extra };
  m.pose(p);
  m.userData.poseSentado = p;
  return p;
}

// ---------------------------------------------------------------- auto genérico
export function sedan(o = {}) {
  const g = new THREE.Group();
  const c = mat(o.color ?? "#d9dde2", { r: 0.45 });
  const negro = mat("#26282d", { r: 0.7 });
  const vidrio = mat("#2a3944", { r: 0.2, m: 0.25 });
  const Wc = 2.5, Rr = 0.48, yb = 0.3;
  const ruedas = [];
  for (const z of [1.75, -1.75]) for (const s of [-1, 1]) { const r = at(rueda(Rr, 0.34, { rin: "#1d1e22", aro: "#8a8f98", rayos: "#8a8f98", n: 5 }), s * (Wc / 2 - 0.12), Rr, z); g.add(r); ruedas.push(r); }
  const caja = prisma([[-2.8, 0], [2.75, 0], [2.8, 0.55], [2.6, 0.85], [1.4, 0.95], [-2.4, 0.95], [-2.8, 0.75]], Wc, 0.12, c);
  caja.position.y = yb; g.add(caja);
  const cabina = prisma([[1.25, 0], [0.45, 0.68], [-1.45, 0.68], [-2.15, 0]], Wc - 0.25, 0.1, c);
  cabina.position.y = yb + 0.92; g.add(cabina);
  // Ventanas: dos por lado y parabrisas.
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[0.2, 1.05], [-1.35, 0.05]]) {
      const v = prisma([[z1, 0.06], [Math.min(z1, 0.5 + (z1 - 1.05)), 0.58], [z0, 0.58], [z0 - (z0 < -1 ? 0.45 : 0), 0.06]], 0.03, 0.01, vidrio);
      v.position.set(s * ((Wc - 0.25) / 2 + 0.005), yb + 0.92, 0); g.add(v);
    }
  }
  const pb = at(mesh(G.box(Wc - 0.45, 0.82, 0.04, 0.02), vidrio), 0, yb + 1.27, 0.88); pb.rotation.x = -0.86; g.add(pb);
  const lu = at(mesh(G.box(Wc - 0.45, 0.8, 0.04, 0.02), vidrio), 0, yb + 1.27, -1.82); lu.rotation.x = 0.8; g.add(lu);
  g.add(at(mesh(G.box(Wc + 0.02, 0.3, 0.3, 0.1), negro), 0, yb + 0.15, 2.72));
  g.add(at(mesh(G.box(Wc + 0.02, 0.3, 0.3, 0.1), negro), 0, yb + 0.15, -2.75));
  const faro = new THREE.MeshStandardMaterial({ color: "#fff6e2", emissive: "#ffeccb", emissiveIntensity: 0.5, roughness: 0.35 });
  for (const s of [-1, 1]) g.add(at(mesh(G.box(0.5, 0.14, 0.06, 0.04), faro, false), s * 0.78, yb + 0.6, 2.82));
  g.userData = { ruedas, rodar: rodador(ruedas), alto: 1.95, largo: 5.6, ancho: Wc };
  return sombras(g);
}

// ---------------------------------------------------------------- personas
// Diez amigos distintos. Colores de ropa del logo y de Miami.
const AMIGOS = [
  { tipo: "clienta", camisa: MIA.coral, piel: "#c98f62", pelo: "#20140f" },
  { hair: "short", shirt: MIA.cian, skin: "#8d5a3b", skin2: "#7a4b30", hairColor: "#141010", pants: "#e9e2d4" },
  { tipo: "clienta", camisa: MIA.amarillo, piel: "#f0c9a6", pelo: "#a8642e", pantalon: "#f1f1f1" },
  { hair: "tufts", shirt: MIA.menta, skin: "#d6a57c", skin2: "#c08e66", hairColor: "#2b1a10", pants: "#33415e", glasses: true },
  { tipo: "clienta", camisa: MIA.magenta, piel: "#7a4a2f", pelo: "#0f0a08", pantalon: "#2d2b3a" },
  { hair: "short", shirt: "#ffffff", skin: "#e8b995", skin2: "#d4a27d", hairColor: "#5a3b22", pants: "#3a6ea5", beard: true, beardColor: "#5a3b22" },
  { tipo: "clienta", camisa: MIA.turquesa, piel: "#b9825a", pelo: "#3b2414", pantalon: "#f4e3c3" },
  { hair: "wavy", shirt: "#b98cff", skin: "#c48a5e", skin2: "#ad764d", hairColor: "#1a120d", pants: "#2d3850" },
  { tipo: "clienta", camisa: "#ffffff", piel: "#f2cfb0", pelo: "#e3c27a", pantalon: MIA.coral },
  { hair: "tufts", shirt: MIA.coral, skin: "#6e432a", skin2: "#5d3822", hairColor: "#0e0a08", pants: "#f0ead8" },
];
export function amigo(i) {
  const a = AMIGOS[((i % 10) + 10) % 10];
  if (a.tipo === "clienta") return clienta({ camisa: a.camisa, piel: a.piel, pelo: a.pelo, pantalon: a.pantalon });
  return toy({ hair: a.hair, shirt: a.shirt, skin: a.skin, skin2: a.skin2, hairColor: a.hairColor, pants: a.pants, shoes: "#f3f1ec", belt: "#2a2420", glasses: a.glasses, beard: a.beard, beardColor: a.beardColor });
}
export function chofer() {
  const m = toy({ hair: "short", shirt: "#16181d", pants: "#2a2d35", shoes: "#141417", belt: "#121214", skin: "#a8724a", skin2: "#94633f", hairColor: "#18110c" });
  const sp = m.userData.spine;
  const cu = at(mesh(G.cyl(0.2, 0.24, 0.1, 28), mat(MIA.turquesa, { r: 0.6 })), 0, 0.8, 0); cu.scale.set(1, 1, 0.9); sp.add(cu);
  // Gorra de béisbol turquesa (auditor v3: «media esfera lisa, se lee como
  // casco o tazón»). Copa baja de seis gajos con costuras y botón, banda en el
  // borde y visera curva en media luna. La copa termina arriba de las orejas:
  // abajo se ven el pelo de la nuca, las patillas y las orejas.
  const head = m.userData.head, gm = mat(MIA.turquesa, { r: 0.6 }), gc = mat("#0d8a83", { r: 0.65 });
  const pm = mat("#18110c", { r: 0.8 });
  // Pelo corto bajo la gorra: franja sobre las orejas (sin la frente) y nuca.
  const franja = mesh(new THREE.SphereGeometry(0.474, 40, 6, PI / 2 + 0.95, PI * 2 - 1.9, PI * 0.3, PI * 0.13), pm); franja.position.y = 0.02; head.add(franja);
  const nuca = mesh(new THREE.SphereGeometry(0.47, 24, 8, PI * 1.5 - 1.05, 2.1, PI * 0.42, PI * 0.2), pm); nuca.position.set(0, 0.02, -0.01); head.add(nuca);
  const gorra = new THREE.Group(); gorra.position.set(0, 0.06, -0.01); gorra.rotation.x = -0.12; head.add(gorra);
  const AB = PI * 0.36, RC = 0.5; // la copa baja hasta 0.36π desde arriba
  const copa = mesh(new THREE.SphereGeometry(RC, 36, 14, 0, PI * 2, 0, AB), gm); copa.scale.set(1, 0.95, 1); gorra.add(copa);
  for (let k = 0; k < 6; k++) {
    const c = new THREE.Group(); c.rotation.y = (k / 6) * PI * 2; copa.add(c);
    const cos = mesh(new THREE.TorusGeometry(RC * 1.006, 0.009, 4, 18, AB), gc, false); cos.rotation.z = PI / 2 - AB; c.add(cos);
  }
  copa.add(at(mesh(G.sph(0.045, 12), gc, false), 0, RC, 0));                       // botón
  const yB = RC * Math.cos(AB), rB = RC * Math.sin(AB);
  const banda = mesh(new THREE.TorusGeometry(rB + 0.004, 0.022, 8, 44), gc); banda.rotation.x = PI / 2; banda.position.y = yB * 0.95; gorra.add(banda);
  // Visera: media luna entre el borde de la copa y una elipse que sale 0.3 al
  // frente; curva hacia abajo en los lados.
  const sh = new THREE.Shape();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * PI; const p = [(rB + 0.01) * Math.cos(a), 0.74 * Math.sin(a)]; i ? sh.lineTo(...p) : sh.moveTo(...p); }
  for (let i = 24; i >= 0; i--) { const a = (i / 24) * PI; sh.lineTo((rB - 0.03) * Math.cos(a), (rB - 0.03) * Math.sin(a)); }
  const vg = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 });
  vg.rotateX(PI / 2);
  const vp = vg.attributes.position;
  for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), z = vp.getZ(i); vp.setY(i, vp.getY(i) - 0.55 * x * x - 0.1 * Math.max(0, z - rB)); }
  vg.computeVertexNormals();
  const vis = mesh(vg, gm); vis.position.y = yB * 0.95 + 0.01; gorra.add(vis);
  return sombras(m);
}
export function palmeraAlta(alto = 10, semilla = 11, o = {}) {
  const p = palmera({ alto: 3.4, semilla, inclinacion: o.inclinacion ?? 0.3, dir: o.dir ?? 0.6, hojas: 9, largoHoja: 1.45 });
  p.scale.setScalar(alto / 3.9);
  return p;
}
