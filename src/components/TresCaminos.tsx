import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono, { type IconName } from "@/components/Icono";
import { sinPalabraSola as j } from "@/content/landings";
import { dictCaminos, RUTA_CAMINO, type CaminoClave } from "@/content/caminos";

/**
 * Los tres caminos para un website (src/content/caminos.ts; Junior, 21 dic
 * 2026): borrador gratis, diagnóstico de $99 o Plan Citas de $60/mes.
 *
 * - «tarjetas»: una sección con su título y tres tarjetas (una columna en el
 *   teléfono). Va justo debajo de la entrada de las páginas de websites, con
 *   id="empezar" para el botón de arriba.
 * - «filas»: tres renglones compactos, para la caja de websites de /services.
 *
 * Todo el texto sale del servidor. Cada camino lleva su color de /services:
 * el borrador y las citas son websites (morado), el diagnóstico es ámbar.
 */

const ICONO: Record<CaminoClave, IconName> = { borrador: "navegador", diagnostico: "brujula", citas: "calendario" };
const COLOR: Record<CaminoClave, string> = { borrador: "svc-websites", diagnostico: "svc-diag", citas: "svc-websites" };

export default function TresCaminos({
  locale,
  variante = "tarjetas",
  conNota = true,
}: {
  locale: string;
  variante?: "tarjetas" | "filas";
  /** La línea del Website Esencial para sitios más grandes. */
  conNota?: boolean;
}) {
  const t = dictCaminos(locale);

  if (variante === "filas") {
    return (
      <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
        {t.caminos.map((c) => (
          <li key={c.clave} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
            <div className="min-w-0">
              <p className="svc-gris text-sm">{c.pregunta}</p>
              <p className="font-semibold text-white">{c.titulo}</p>
              <p className="text-base" style={{ color: "var(--svc-luz)" }}>
                {c.precio}
              </p>
            </div>
            <Link href={RUTA_CAMINO[c.clave]} className="svc-btn-borde">
              {c.cta}&nbsp;→
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section id="empezar" className="svc svc-websites mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6">
      <Reveal className="mx-auto max-w-2xl text-center">
        <span className="svc-tag">
          <Icono nombre="flecha" tamano={14} /> {t.kicker}
        </span>
        <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.titulo)}</h2>
        <p className="mt-3 text-pretty text-judo-fog/65">{t.sub}</p>
      </Reveal>
      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {t.caminos.map((c, i) => (
          <li key={c.clave} className="h-full">
            <Reveal paso={i} className="h-full">
              <div className={`svc ${COLOR[c.clave]} svc-card flex h-full flex-col p-6 sm:p-7`}>
                <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--svc-luz)" }}>
                  <Icono nombre={ICONO[c.clave]} tamano={18} /> {c.pregunta}
                </span>
                <h3 className="mt-3 text-xl font-bold text-balance">{j(c.titulo)}</h3>
                <p className="mt-1 text-lg font-bold" style={{ color: "var(--svc-luz)" }}>
                  {c.precio}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-pretty text-judo-fog/75">{c.nota}</p>
                <Link href={RUTA_CAMINO[c.clave]} className="svc-btn mt-6">
                  {c.cta}&nbsp;→
                </Link>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
      {conNota && <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-pretty text-judo-fog/60">{t.grande}</p>}
    </section>
  );
}
