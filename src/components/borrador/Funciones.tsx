import type { Necesidad } from "@/content/borrador";
import { BLANCO, M, MD, METAL, METAL2, ML, MT, NIEVE, PARED, Sombra, SUELO, TINTA, TINTA2 } from "./piezas";

/**
 * Lo que puede hacer la página, en un dibujo de 120 x 96 por función. Son
 * objetos grandes y sin gente: se ven a 96 px de ancho y ahí tienen que
 * entenderse. Decorativos: el nombre va escrito al lado.
 */

function Citas() {
  return (
    <>
      <Sombra x={60} y={86} rx={40} ry={3} />
      <rect x="24" y="16" width="66" height="66" rx="8" fill={BLANCO} />
      <path d="M24 32V24q0-8 8-8h50q8 0 8 8v8z" fill={M} />
      <path d="M40 11v10M74 11v10" stroke={TINTA} strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3].map((f) =>
        [0, 1, 2, 3, 4].map((c) => {
          const elegido = f === 2 && c === 2;
          return (
            <rect
              key={`${f}${c}`}
              x={31 + c * 11}
              y={38 + f * 10}
              width="8"
              height="7"
              rx="2"
              fill={elegido ? M : (f + c) % 3 === 0 ? MT : NIEVE}
            />
          );
        })
      )}
      <circle cx="88" cy="68" r="17" fill={PARED} />
      <circle cx="88" cy="68" r="14" fill={TINTA} />
      <path d="M88 60v8.5l6 3.5" stroke={BLANCO} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

function Tienda() {
  return (
    <>
      <Sombra x={62} y={86} rx={38} ry={3} />
      <rect x="18" y="20" width="46" height="60" rx="7" fill={BLANCO} />
      <rect x="23" y="25" width="36" height="30" rx="4" fill={MT} />
      <path d="M26 48c0-3 2-4 5-5l9-8q3 6 10 7c4 1 6 2 6 6z" fill={TINTA2} />
      <path d="M26 48.5h30" stroke={BLANCO} strokeWidth="2.5" />
      <path d="M24 62h22" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24 71h13" stroke={M} strokeWidth="4" strokeLinecap="round" />
      <path d="M68 46v-6c0-14 20-14 20 0v6" fill="none" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M57 43h42l4 41H53z" fill={M} />
      <path d="M91 43h8l4 41H93z" fill={MD} />
      <circle cx="68" cy="50" r="2.2" fill={BLANCO} />
      <circle cx="86" cy="50" r="2.2" fill={BLANCO} />
    </>
  );
}

function Catalogo() {
  const fila = (y: number, dibujo: React.ReactNode) => (
    <g key={y} transform={`translate(24 ${y})`}>
      <rect width="72" height="20" rx="5" fill={BLANCO} />
      <rect x="3" y="3" width="18" height="14" rx="3" fill={MT} />
      {dibujo}
      <path d="M27 7.5h22" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />
      <path d="M27 13.5h14" stroke={METAL} strokeWidth="3" strokeLinecap="round" />
      <path d="M62 6.5l3.5 3.5-3.5 3.5" stroke={M} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
  return (
    <>
      <Sombra x={60} y={88} rx={40} ry={3} />
      <rect x="18" y="10" width="84" height="76" rx="8" fill={TINTA} />
      {fila(15, <path d="m3 15 6-7 4 4 2-2 6 5v0q0 2-3 2H6q-3 0-3-2z" fill={M} />)}
      {fila(38, <path d="m12 5 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={M} />)}
      {fila(61, <path d="M7 6h10v3H7zM7 11h6v3H7z" fill={M} />)}
    </>
  );
}

function Delivery() {
  return (
    <>
      <path d="M0 80h120v16H0z" fill={SUELO} />
      <path d="M4 40h16M0 50h14M8 60h10" stroke={ML} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <Sombra x={62} y={86} rx={42} ry={3} />
      {/* La caja */}
      <rect x="24" y="24" width="30" height="27" rx="4" fill={M} />
      <path d="M24 34h30" stroke={MD} strokeWidth="2.5" />
      <path d="M36 24h6v14l-3-2-3 2z" fill={BLANCO} />
      {/* La moto */}
      <path d="M22 54h34q4 0 4 4v3q2 8 11 8h6l7-26" fill="none" stroke={TINTA} strokeWidth="5" strokeLinejoin="round" />
      <path d="M20 53h36q5 0 6 5l2 9q1 5-4 5H32q-14 0-14-13 0-6 2-6z" fill={TINTA2} />
      <path d="M22 50h32q4 0 4 4H20q0-4 2-4z" fill={TINTA} />
      <path d="M58 68h20l5-14 9 8q4 4 3 10H80q-4 6-10 6H56z" fill={BLANCO} />
      <path d="M78 34h7l8 26" fill="none" stroke={TINTA} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 33h7" stroke={TINTA} strokeWidth="5" strokeLinecap="round" />
      <path d="M85 40l8 1q3 1 3 4l-9 3z" fill={ML} />
      <circle cx="36" cy="76" r="10" fill={TINTA} />
      <circle cx="36" cy="76" r="4" fill={METAL} />
      <circle cx="94" cy="76" r="10" fill={TINTA} />
      <circle cx="94" cy="76" r="4" fill={METAL} />
      <path d="M84 70q8-9 19 1" fill="none" stroke={M} strokeWidth="4.5" strokeLinecap="round" />
    </>
  );
}

function Cotizador() {
  return (
    <>
      <Sombra x={58} y={88} rx={36} ry={3} />
      <path d="M26 14q0-5 5-5h36l19 19v52q0 5-5 5H31q-5 0-5-5z" fill={BLANCO} />
      <path d="M67 9v14q0 5 5 5h14z" fill={ML} />
      <path d="M35 24h20" stroke={M} strokeWidth="5" strokeLinecap="round" />
      <path d="M35 38h28M35 48h22M35 58h26" stroke={METAL} strokeWidth="3" strokeLinecap="round" />
      <path d="M71 38h7M71 48h7M71 58h7" stroke={TINTA2} strokeWidth="3" strokeLinecap="round" />
      <rect x="34" y="66" width="45" height="12" rx="3" fill={MT} />
      <path d="M39 72h12" stroke={TINTA2} strokeWidth="3" strokeLinecap="round" />
      <path d="M66 72h9" stroke={M} strokeWidth="4" strokeLinecap="round" />
      {/* El lápiz */}
      <g transform="translate(77 78) rotate(-52)">
        <path d="M0 0l9-5.5v11z" fill="#e9b996" />
        <path d="M0 0l3.5-2.1v4.2z" fill={TINTA} />
        <rect x="9" y="-5.5" width="30" height="11" fill={M} />
        <rect x="9" y="1.5" width="30" height="4" fill={MD} />
        <rect x="39" y="-5.5" width="4" height="11" fill={METAL2} />
        <path d="M43-5.5h3q3 0 3 3v5q0 3-3 3h-3z" fill={TINTA} />
      </g>
    </>
  );
}

const DIBUJOS: Record<Necesidad, () => React.ReactElement> = {
  citas: Citas,
  tienda: Tienda,
  catalogo: Catalogo,
  delivery: Delivery,
  cotizador: Cotizador,
};

export default function Funcion({ id, className }: { id: Necesidad; className?: string }) {
  const Dibujo = DIBUJOS[id];
  return (
    <svg viewBox="0 0 120 96" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
      <rect width="120" height="96" fill={PARED} />
      <Dibujo />
    </svg>
  );
}
