import type { DictBorrador } from "@/content/borrador";

/**
 * La barra de avance: cinco tramos con nombre que se llenan con cada respuesta
 * (no solo al cambiar de paso), el porcentaje y cuánto falta. Los tramos ya
 * visitados son botones para volver.
 */
export default function Avance({
  t,
  paso,
  tramos,
  llegado,
  segundos,
  onIr,
}: {
  t: DictBorrador["form"];
  paso: number;
  /** De 0 a 1, cuánto lleva cada paso. */
  tramos: number[];
  /** El paso más lejano al que llegó. */
  llegado: number;
  segundos: number;
  onIr: (paso: number) => void;
}) {
  const total = t.pasos.length;
  const porciento = Math.round((tramos.reduce((a, b) => a + b, 0) / total) * 100);
  const falta = porciento >= 100 ? t.falta.nada : segundos > 90 ? t.falta.mucho : segundos > 40 ? t.falta.medio : t.falta.poco;
  const texto = `${t.pasoDe(paso, total)}: ${t.pasos[paso - 1]}. ${porciento} %. ${falta}.`;

  return (
    <div className="bf-avance">
      <div className="bf-avance-datos">
        <p>
          <b>{t.pasoDe(paso, total)}</b>
          <span>{falta}</span>
        </p>
        <strong className="display-num">{porciento}&nbsp;%</strong>
      </div>
      <div role="progressbar" aria-label={t.avance} aria-valuemin={0} aria-valuemax={100} aria-valuenow={porciento} aria-valuetext={texto} className="bf-tramos">
        {tramos.map((v, i) => (
          <span key={i} className={i + 1 === paso ? "actual" : undefined}>
            <i style={{ transform: `scaleX(${v})` }} />
          </span>
        ))}
      </div>
      <ol className="bf-pasos">
        {t.pasos.map((nombre, i) => {
          const n = i + 1;
          const hecho = n < llegado && tramos[i] >= 1 && n !== paso;
          return (
            <li key={nombre}>
              <button
                type="button"
                disabled={n > llegado}
                aria-current={n === paso ? "step" : undefined}
                aria-label={n === paso || n > llegado ? undefined : t.irAlPaso(nombre)}
                onClick={() => n !== paso && onIr(n)}
              >
                {hecho && (
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                  </svg>
                )}
                {nombre}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
