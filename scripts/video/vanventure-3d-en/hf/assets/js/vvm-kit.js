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
import { mat, G, mesh, at, canvasTex, toy, prng, lerp, clamp, smooth, capaPelo, mechonGeo } from "./kit.js";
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
  // Taxi (Junior, 11 dic: «Hazlos taxis, si voy a hacer paid ads»): amarillo,
  // franja de cuadros a los dos lados y letrero «TAXI» en el techo. Sin marca.
  if (o.taxi) {
    const cuadros = canvasTex(512, 32, (cx, W, H) => {
      cx.fillStyle = "#111"; cx.fillRect(0, 0, W, H); cx.fillStyle = "#fff";
      for (let i = 0; i < W / 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) cx.fillRect(i * 16, j * 16, 16, 16);
    });
    for (const s of [-1, 1]) {
      const f = mesh(new THREE.PlaneGeometry(4.6, 0.16), new THREE.MeshStandardMaterial({ map: cuadros, roughness: 0.6 }), false);
      f.rotation.y = s * PI / 2; f.position.set(s * (Wc / 2 + 0.065), yb + 0.62, -0.05); g.add(f);
    }
    const letrero = canvasTex(256, 96, (cx, W, H) => {
      cx.fillStyle = "#fffdf2"; cx.fillRect(0, 0, W, H);
      cx.fillStyle = "#151515"; cx.font = "700 70px Fredoka, Poppins, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
      cx.fillText("TAXI", W / 2, H / 2 + 4);
    });
    const ml = new THREE.MeshStandardMaterial({ map: letrero, emissive: "#fff6d8", emissiveIntensity: 0.25, emissiveMap: letrero, roughness: 0.4 });
    const lado = mat("#fffdf2", { r: 0.4 });
    // caras: +x, -x (texto a los lados), +y, -y, +z, -z (texto adelante y atrás)
    const caja = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 1.0), [ml, ml, lado, lado, ml, ml]);
    caja.position.set(0, yb + 0.92 + 0.68 + 0.2, -0.5); caja.castShadow = true; g.add(caja);
    g.add(at(mesh(G.box(0.3, 0.06, 0.7, 0.02), mat("#26282d", { r: 0.7 })), 0, yb + 0.92 + 0.68 + 0.02, -0.5));
  }
  g.userData = { ruedas, rodar: rodador(ruedas), alto: o.taxi ? 2.35 : 1.95, largo: 5.6, ancho: Wc };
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
  const k = ((i % 10) + 10) % 10, a = AMIGOS[k];
  const m = a.tipo === "clienta"
    ? clienta({ camisa: a.camisa, piel: a.piel, pelo: a.pelo, pantalon: a.pantalon })
    : toy({ hair: a.hair, shirt: a.shirt, skin: a.skin, skin2: a.skin2, hairColor: a.hairColor, pants: a.pants, shoes: "#f3f1ec", belt: "#2a2420", glasses: a.glasses, beard: a.beard, beardColor: a.beardColor });
  peinar(m, k, a);
  return m;
}

// ---------------------------------------------------------------- peinados
// Auditor v4 (7.2-8.5, 21-26, 27-29, 31.6-33: «el pelo parece casco: domos
// lisos y bloques de pelo»). Cada amigo lleva su peinado: rulos cortos (1),
// raya al lado (5), ondas (7), melena con raya al lado y flequillo (0), coleta
// alta (2), rulos con volumen irregular (4), moño (6), melena con raya al medio
// (8). Los dos de «tufts» (3, 9) ya tienen mechones. Todo sale de dos
// geometrías compartidas (el mechón del kit y una esferita) y cada peinado se
// funde en una malla por tono: 2 o 3 mallas por cabeza.
// Coordenadas de la cabeza (head): cráneo de radio 0.46, frente hacia +z; las
// capas de pelo del kit están centradas en (0, 0.02, -0.02).
const V3 = THREE.Vector3;
const C0 = new V3(0, 0.02, -0.02);
let _rulo, _fadeM;
const ruloGeo = () => (_rulo ??= new THREE.SphereGeometry(1, 10, 8));
const fadeMat = () => (_fadeM ??= new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.95 }));
// Dirección unitaria desde C0 para (lat desde arriba, az desde el frente hacia +x).
const dirP = (lat, az) => new V3(Math.sin(az) * Math.sin(lat), Math.cos(lat), Math.cos(az) * Math.sin(lat));
// Borde de una capa de pelo (capaPelo): latitud donde termina en el azimut az.
const borde = (frente, lado, nuca) => (az) => { const c = Math.cos(az); return c > 0 ? lado + (frente - lado) * c : lado + (nuca - lado) * -c; };
// Tres tonos del color del pelo: base, mechón claro (la luz lo recorta) y sombra.
function tonosPelo(hex) {
  const c = new THREE.Color(hex), osc = c.getHSL({}).l < 0.15;
  const claro = "#" + c.clone().lerp(new THREE.Color(osc ? "#6b4a36" : "#ffd9a0"), osc ? 0.3 : 0.14).getHexString();
  const sombra = "#" + c.clone().multiplyScalar(osc ? 0.6 : 0.74).getHexString();
  return [mat(hex, { r: 0.75 }), mat(claro, { r: 0.68 }), mat(sombra, { r: 0.82 })];
}
// Hoja (mechón) del punto a al b; «n» es hacia dónde mira su cara de arriba.
function hoja(lista, a, b, n, ancho, grueso) {
  const flow = b.clone().sub(a), L = flow.length() / 2; flow.normalize();
  const nrm = n.clone().addScaledVector(flow, -n.dot(flow)).normalize();
  const side = new V3().crossVectors(nrm, flow).normalize();
  const m = new THREE.Mesh(mechonGeo());
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, flow));
  m.scale.set(ancho, grueso, L * 1.12);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  lista.push(m);
}
// Mechón acostado sobre una esfera (centro c, radio R) de la dirección d0 a la
// d1, por el círculo máximo, de una sola pieza curva; «ola» lo
// ondula de lado y «alza» lo despega del cuero cabelludo.
function mechonSobre(lista, c, R, d0, d1, ancho, grueso, alza = 0.01, ola = 0, afina = true) {
  const w = Math.acos(clamp(d0.dot(d1), -1, 1));
  const lado = new V3().crossVectors(d0, d1); if (lado.lengthSq() < 1e-8) lado.set(1, 0, 0); lado.normalize();
  const pt = (t) => {
    const d = w < 1e-4 ? d0.clone() : d0.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(d1, Math.sin(t * w) / Math.sin(w));
    d.addScaledVector(lado, ola * Math.sin(t * PI * 2)).normalize();
    return [d, c.clone().addScaledVector(d, R + alza * (0.6 + 0.4 * Math.sin(t * PI)))];
  };
  // Un solo mechón curvo (sin tramos que se lean como escamas): cada vértice
  // del mechón del kit se lleva a lo largo del arco. Raíz redonda, punta fina.
  const base = mechonGeo(), P = base.attributes.position, g = new THREE.BufferGeometry();
  const pos = new Float32Array(P.count * 3), K = 24, arco = [];
  for (let i = 0; i <= K; i++) arco.push(pt(i / K));
  const tg = new V3(), sd = new V3(), q = new V3();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), u = (P.getZ(i) + 1) / 2, f = u * K, j = Math.min(K - 1, Math.floor(f)), wf = f - j;
    const d = arco[j][0].clone().lerp(arco[j + 1][0], wf).normalize(), p = arco[j][1].clone().lerp(arco[j + 1][1], wf);
    tg.subVectors(arco[j + 1][1], arco[j][1]).normalize(); sd.crossVectors(d, tg).normalize();
    q.copy(p).addScaledVector(sd, x * ancho * (afina ? 1 - 0.2 * u : 1)).addScaledVector(d, y * grueso);
    pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z;
  }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(base.index); g.computeVertexNormals();
  lista.push(new THREE.Mesh(g));
}
function rulo(lista, c, d, R, r) { const m = new THREE.Mesh(ruloGeo()); m.position.copy(c).addScaledVector(d, R); m.scale.set(r, r * 0.92, r); lista.push(m); }
// Una malla por material con todas las piezas (posición y normal).
function fundir(piezas, material) {
  let nv = 0, ni = 0;
  for (const p of piezas) { p.updateMatrix(); nv += p.geometry.attributes.position.count; ni += p.geometry.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const v = new V3(), nm = new THREE.Matrix3();
  let ov = 0, oi = 0;
  for (const p of piezas) {
    const g = p.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index;
    nm.getNormalMatrix(p.matrix);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(p.matrix); pos[(ov + i) * 3] = v.x; pos[(ov + i) * 3 + 1] = v.y; pos[(ov + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(ov + i) * 3] = v.x; nor[(ov + i) * 3 + 1] = v.y; nor[(ov + i) * 3 + 2] = v.z;
    }
    for (let i = 0; i < I.count; i++) idx[oi + i] = I.getX(i) + ov;
    ov += P.count; oi += I.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return mesh(g, material);
}
// Raya: mechones que nacen en la línea de la raya (azimut aR, de la frente a
// la coronilla) y bajan hasta el borde «lim» de la capa, a cada lado.
function raya(L, R, aR, lim, o = {}) {
  const n = o.n ?? 11, r = prng(o.semilla ?? 5);
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const th = 0.1 + (PI - 0.2) * (k / (n - 1));
    const a = aR + s * th;
    const latR = (o.frente ?? 0.8) * Math.max(0, 1 - th / 1.9) + 0.06;
    const d0 = dirP(latR, aR + s * 0.05), d1 = dirP(lim(a) - (o.margen ?? 0.04) - r() * 0.05, a + s * (o.barrido ?? 0.1));
    L[r() < 0.5 ? 0 : r() < 0.6 ? 1 : 2].push([d0, d1, (o.ancho ?? 0.085) * (0.85 + r() * 0.3), o.grueso ?? 0.05, (o.alza ?? 0.008) + r() * 0.01, (o.ola ?? 0) * (r() < 0.5 ? 1 : -1)]);
  }
}
function peinar(m, k, a) {
  const head = m.userData.head;
  const color = a.pelo ?? a.hairColor, T = tonosPelo(color), base = mat(color, { r: 0.75 });
  const L = [[], [], [], []];                      // piezas por tono (el 3 es el adorno de color)
  const M = [[], [], []];                         // mechones por tono: [d0, d1, ancho, grueso, alza, ola]
  const quitar = (f) => { for (const c of [...head.children]) if (c.isMesh && f(c)) head.remove(c); };
  const geo = (c, tipo, r) => c.geometry.type === tipo && (r == null || Math.abs(c.geometry.parameters.radius - r) < 1e-3);
  const r = prng(31 + k * 7);
  let R = 0.505, adorno = null;
  if (k === 1) {
    // Rulos cortos y apretados sobre una capa que se degrada a la piel.
    quitar((c) => c.material === base && geo(c, "SphereGeometry", 0.48));
    const lim = borde(PI * 0.29, PI * 0.44, PI * 0.62);
    const cap = capaPelo(0.47, PI * 0.29, PI * 0.44, PI * 0.62, fadeMat(), 4, { piel: a.skin, pelo: color, banda: 0.16 });
    cap.castShadow = true; cap.position.copy(C0); head.add(cap);
    const N = 420;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, lat = Math.acos(y), az = ((i * 2.39996) % (2 * PI)) - PI;
      if (lat > lim(az) - 0.1) continue;
      rulo(L[r() < 0.45 ? 0 : r() < 0.6 ? 1 : 2], C0, dirP(lat, az), 0.468 + 0.025 + r() * 0.02, 0.05 + r() * 0.018);
    }
  } else if (k === 5) {
    // Corto con raya al lado, copete al frente y remolinos en la coronilla.
    quitar((c) => c.material === base && geo(c, "SphereGeometry", 0.48));
    const lim = borde(PI * 0.28, PI * 0.43, PI * 0.6);
    const cap = capaPelo(0.468, PI * 0.28, PI * 0.43, PI * 0.6, fadeMat(), 6, { piel: a.skin, pelo: color, banda: 0.14 });
    cap.castShadow = true; cap.position.copy(C0); head.add(cap);
    R = 0.47;
    raya(M, R, 0.55, lim, { n: 12, frente: 0.78, ancho: 0.075, grueso: 0.04, alza: 0.01, barrido: 0.25, semilla: 9 });
    for (const [az, lat] of [[-0.35, 0.55], [-0.1, 0.62], [0.15, 0.6], [0.38, 0.62]]) {
      M[1].push([dirP(lat + 0.15, az + 0.2), dirP(lat - 0.25, az - 0.3), 0.08, 0.05, 0.05, 0]);  // copete levantado
    }
    for (let i = 0; i < 6; i++) {                     // remolino: puntas cortas que se paran
      const az = PI + (i - 2.5) * 0.35, b = C0.clone().addScaledVector(dirP(0.55, az), R), d = dirP(0.2, az + 0.6);
      hoja(L[i % 3], b, b.clone().addScaledVector(d, 0.11 + r() * 0.04), dirP(0.55, az), 0.04, 0.03);
    }
  } else if (k === 7) {
    // Ondas peinadas hacia atrás, con una onda que se levanta en la frente.
    quitar((c) => c.material === base && (geo(c, "SphereGeometry", 1) || geo(c, "TorusGeometry", 0.16)));
    const lim = borde(PI * 0.27, PI * 0.45, PI * 0.63);
    R = 0.49;
    raya(M, R, -0.4, lim, { n: 12, frente: 0.74, ancho: 0.085, grueso: 0.05, alza: 0.012, ola: 0.07, barrido: 0.2, margen: -0.03, semilla: 4 });
    for (const [az, w] of [[-0.2, 0.07], [0.1, 0.08], [0.4, 0.065]]) M[1].push([dirP(0.86, az), dirP(0.3, az + 0.7), w, 0.045, 0.035, 0.05]);
    for (let i = 0; i < 9; i++) {                     // puntas onduladas en la nuca
      const az = PI + (i - 4) * 0.28, b = C0.clone().addScaledVector(dirP(1.72, az), R + 0.02);
      hoja(L[i % 3], b, b.clone().add(new V3(Math.sin(az) * 0.05 + (r() - 0.5) * 0.06, -0.15 - r() * 0.06, -0.04)), dirP(1.9, az), 0.07, 0.04);
    }
  } else if (a.tipo === "clienta") {
    const lim = borde(PI * 0.27, PI * 0.6, PI * 0.74);
    quitar((c) => c.material === base && geo(c, "SphereGeometry", 1));
    const recogido = k === 2 || k === 6 || k === 4;
    if (recogido) quitar((c) => geo(c, "CapsuleGeometry", 0.12));
    if (k === 0 || k === 8) {
      // Melena: raya al lado con flequillo de lado (0) o raya al medio (8).
      raya(M, R, k === 0 ? 0.55 : 0, lim, { n: 12, frente: 0.82, ancho: 0.095, grueso: 0.055, alza: 0.012, ola: 0.03, barrido: 0.15, semilla: 3 + k });
      if (k === 0) for (const [l0, l1, a1, w] of [[0.32, 0.98, -0.25, 0.1], [0.42, 1.02, -0.55, 0.1], [0.55, 1.0, -0.85, 0.09], [0.62, 0.95, -1.1, 0.08]]) M[1 + (w < 0.1 ? 1 : 0)].push([dirP(l0, 0.55), dirP(l1, a1), w, 0.06, 0.03, 0.02]);
      // Puntas sueltas que caen por la espalda (rompen el borde liso de la melena).
      for (let i = 0; i < 7; i++) {
        const x = -0.3 + i * 0.1 + (r() - 0.5) * 0.03, y0 = 0.0 - r() * 0.08;
        hoja(L[i % 3], new V3(x, y0, -0.46), new V3(x * 1.15 + (r() - 0.5) * 0.06, -0.62 - r() * 0.2, -0.43 - r() * 0.04), new V3(0, 0.15, -1), 0.075, 0.04);
      }
    } else if (k === 2 || k === 6) {
      // Recogido: mechones tirantes del borde hasta la liga (coleta alta, 2) o el moño (6).
      const meta = k === 2 ? dirP(1.02, PI) : dirP(0.62, PI);
      for (let i = 0; i < 30; i++) {
        const az = -PI + ((i + 0.5) / 30) * 2 * PI + (r() - 0.5) * 0.06;
        const fin = meta.clone().addScaledVector(dirP(PI / 2, az + PI / 2), 0.05 * Math.sin(az)).normalize();
        M[[0, 2, 0, 1][i % 4]].push([dirP(lim(az) - 0.01, az), fin, 0.042, 0.022, 0.003, 0]);  // finos y pegados: se leen como peinado tirante, no como escamas
      }
      if (k === 2) {
        // Liga magenta y coleta (la liga, en el mismo sitio que la de «nadie»).
        adorno = mat(MIA.magenta, { r: 0.5 });
        const liga = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 8, 20)); liga.position.set(0, 0.3, -0.5); liga.rotation.x = 0.9; L[3].push(liga);
        for (let i = 0; i < 5; i++) {
          // La coleta sale hacia atrás y cae separada de la nuca (de espaldas se ve).
          const x = (i - 2) * 0.04, a0 = new V3(x * 0.6, 0.3, -0.56), mid = new V3(x * 1.3, 0.24, -0.8 - (i % 2) * 0.03), fin = new V3(x * 2.0 + (r() - 0.5) * 0.05, -0.32 - r() * 0.14, -0.86 + (r() - 0.5) * 0.05);
          hoja(L[i % 3], a0, mid, new V3(0, 1, -0.2), 0.09, 0.075);
          hoja(L[(i + 1) % 3], mid, fin, new V3(0, 0.25, -1), 0.085, 0.07);
        }
      } else {
        // Moño en la coronilla, envuelto en mechones.
        const cB = C0.clone().addScaledVector(dirP(0.6, PI), 0.55), rB = 0.17;
        const bola = new THREE.Mesh(ruloGeo()); bola.position.copy(cB); bola.scale.set(rB, rB * 0.85, rB); L[0].push(bola);
        for (let i = 0; i < 7; i++) {
          const az = (i / 7) * 2 * PI;
          mechonSobre(L[(i + 1) % 3], cB, rB * 0.95, dirP(0.25, az), dirP(1.7, az + 1.4), 0.07, 0.045, 0.006, 0, false);
        }
      }
    } else if (k === 4) {
      // Rulos: esferitas sobre la capa, con más volumen a los lados y atrás
      // (hasta los hombros) y el contorno irregular. La cara queda libre.
      quitar((c) => geo(c, "CapsuleGeometry", 0.1));
      const N = 520;
      for (let i = 0; i < N; i++) {
        const y = 1 - (2 * (i + 0.5)) / N, lat = Math.acos(y), az = ((i * 2.39996) % (2 * PI)) - PI;
        const c = Math.cos(az);
        const max = c > 0.45 ? 0.84 + (1 - c) * 0.9 : Math.abs(az) < 1.75 ? 1.95 : 2.35;
        if (lat > max) continue;
        const vol = 0.04 + 0.05 * clamp((lat - 0.5) / 1.2) * (1 - Math.max(0, c)) + 0.025 * Math.sin(az * 3 + lat * 4);
        rulo(L[r() < 0.45 ? 0 : r() < 0.55 ? 1 : 2], C0, dirP(lat, az), 0.49 + vol, 0.07 + r() * 0.03);
      }
    }
  }
  m.userData.peinado = ["melena", "rulos cortos", "coleta", "tufts", "rulos", "raya", "moño", "ondas", "melena", "tufts"][k];
  for (let t = 0; t < 3; t++) for (const [d0, d1, w, g, al, ola] of M[t]) mechonSobre(L[t], C0, R, d0, d1, w, g, al, ola);
  L.forEach((piezas, t) => { if (piezas.length) { const f = fundir(piezas, t < 3 ? T[t] : adorno); head.add(f); } });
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
