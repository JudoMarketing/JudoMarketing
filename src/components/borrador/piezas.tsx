import { CABEZAS, DE_PIE, SENTADAS, TORSOS, type Tonos } from "./figuras";

/**
 * Lo que comparten todas las ilustraciones del borrador gratis: los colores y
 * las personas. El color principal sale de variables CSS (--il-*): en las
 * tarjetas valen el morado de la casa y, en la vista previa, los colores que la
 * persona elige. Así la escena de su rubro cambia con su paleta.
 */
export const M = "var(--il-a, #7b2dff)"; // principal
export const MD = "var(--il-d, #43208f)"; // principal en sombra
export const ML = "var(--il-l, #b98cff)"; // principal con luz
export const MT = "var(--il-t, #d9c8ff)"; // principal muy suave
export const PARED = "var(--il-w, #ede6ff)";
export const SUELO = "var(--il-s, #d5c6fa)";
export const TINTA = "#1f1939";
export const TINTA2 = "#3a3260";
export const BLANCO = "#ffffff";
export const NIEVE = "#f6f2ff";
export const METAL = "#c9c5dc";
export const METAL2 = "#9d98b8";

type Piel = "clara" | "media" | "morena" | "oscura";
const PIELES: Record<Piel, [string, string]> = {
  clara: ["#e9b996", "#d29f7b"],
  media: ["#cf9870", "#b57f59"],
  morena: ["#a9714c", "#8f5c3b"],
  oscura: ["#7d4f35", "#663e28"],
};

type DatosPersona = {
  x: number;
  y: number;
  /** Tamaño: una persona de pie mide 400 unidades a escala 1. */
  s: number;
  gira?: boolean;
  cabeza: keyof typeof CABEZAS;
  torso?: keyof typeof TORSOS;
  sentada?: keyof typeof SENTADAS;
  dePie?: keyof typeof DE_PIE;
  piel?: Piel;
  tonos?: Partial<Tonos>;
  /** Lo que va encima de la ropa (delantal, capa), en las unidades de la figura. */
  children?: React.ReactNode;
};

/** Una persona: piernas, torso y cabeza, con su piel y su ropa. */
export function Persona({ x, y, s, gira, cabeza, torso, sentada, dePie, piel = "media", tonos, children }: DatosPersona) {
  const [P, Q] = PIELES[piel];
  const c: Tonos = { A: M, B: MD, C: BLANCO, D: TINTA2, E: TINTA, P, Q, H: "#221a3d", Z: NIEVE, ...tonos };
  return (
    <g transform={`translate(${x} ${y}) scale(${gira ? -s : s} ${s})`}>
      <g transform="translate(82 0)">{CABEZAS[cabeza](c)}</g>
      {sentada && <g transform="translate(0 187)">{SENTADAS[sentada](c)}</g>}
      {dePie && <g transform="translate(0 187)">{DE_PIE[dePie](c)}</g>}
      {torso && <g transform="translate(22 82)">{TORSOS[torso](c)}</g>}
      {children}
    </g>
  );
}

/** La sombra suave que apoya algo en el suelo. */
export function Sombra({ x, y, rx, ry = 4 }: { x: number; y: number; rx: number; ry?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#2a1a5e" opacity={0.16} />;
}

/** La pared y el suelo de una escena de 300 x 200. */
export function Cuarto({ suelo = 172 }: { suelo?: number }) {
  return (
    <>
      <rect width="300" height="200" fill={PARED} />
      <rect y={suelo} width="300" height={200 - suelo} fill={SUELO} />
      <rect y={suelo - 3} width="300" height="3" fill={BLANCO} opacity={0.65} />
    </>
  );
}
