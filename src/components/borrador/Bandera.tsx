import type { Pais } from "@/content/borrador";

/** Las banderas del país, en 30 x 20. «Otro» es un globo. Decorativas: el nombre va al lado. */
const DIBUJOS: Record<Pais, React.ReactNode> = {
  us: (
    <>
      <path d="M0 0h30v20H0z" fill="#fff" />
      <path d="M0 0h30v2.86H0zM0 5.72h30v2.86H0zM0 11.44h30v2.86H0zM0 17.14h30V20H0z" fill="#b83a48" />
      <path d="M0 0h13v11.44H0z" fill="#2f3f74" />
      <g fill="#fff">
        {[2.4, 5.7, 9].flatMap((y) => [2.6, 6.5, 10.4].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r=".85" />))}
      </g>
    </>
  ),
  ve: (
    <>
      <path d="M0 0h30v6.7H0z" fill="#f2cc3d" />
      <path d="M0 6.7h30v6.6H0z" fill="#2f4d9e" />
      <path d="M0 13.3h30V20H0z" fill="#c73545" />
      <g fill="#fff">
        {[200, 220, 240, 260, 280, 300, 320, 340].map((a) => (
          <circle key={a} cx={(15 + 6 * Math.cos((a * Math.PI) / 180)).toFixed(2)} cy={(13 + 5 * Math.sin((a * Math.PI) / 180)).toFixed(2)} r=".75" />
        ))}
      </g>
    </>
  ),
  co: (
    <>
      <path d="M0 0h30v10H0z" fill="#f2cc3d" />
      <path d="M0 10h30v5H0z" fill="#2f4d9e" />
      <path d="M0 15h30v5H0z" fill="#c73545" />
    </>
  ),
  otro: (
    <>
      <path d="M0 0h30v20H0z" fill="#43208f" />
      <g fill="none" stroke="#d9c8ff" strokeWidth="1.2">
        <circle cx="15" cy="10" r="6.5" />
        <path d="M8.5 10h13M15 3.5c-4.5 4-4.5 9 0 13M15 3.5c4.5 4 4.5 9 0 13" />
      </g>
    </>
  ),
};

export default function Bandera({ pais }: { pais: Pais }) {
  return (
    <svg viewBox="0 0 30 20" className="bf-bandera" aria-hidden="true" focusable="false">
      {DIBUJOS[pais]}
    </svg>
  );
}
