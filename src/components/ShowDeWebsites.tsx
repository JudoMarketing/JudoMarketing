import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { trabajosPublicados } from "@/lib/portfolio";
import ShowPista from "./ShowPista";

/**
 * El show de websites del home (Junior, 25 de noviembre de 2026: «reduce el
 * tamaño y que vayan moviéndose horizontalmente, como un show»; 14 de
 * diciembre: «que las personas le puedan dar scroll hacia los lados para
 * apurarlo»).
 *
 * Son los mismos trabajos del showcase (src/lib/portfolio.ts), todos, con su
 * portada; los que siguen en desarrollo llevan su marca. La fila va dos veces seguida y
 * se desliza la mitad, así el giro no tiene costura. El movimiento y el
 * arrastre los maneja ShowPista (dedo, mouse, rueda o trackpad de lado; al
 * soltar sigue rondando sola).
 *
 * Cada ficha abre el website del cliente de una vez, en otra pestaña (Junior,
 * 21 dic 2026: «que cuando se dé click a un website de los que están rondando
 * se pueda abrir de una vez»). Así judomarketing.net queda abierto detrás. Un
 * arrastre no cuenta como click (ShowPista), así que nadie sale sin querer.
 *
 * Cada ficha es el website de un cliente con su nombre: son negocios de
 * nuestros clientes, no Judo Marketing.
 */
export default async function ShowDeWebsites({ locale }: { locale: string }) {
  // Todos los del Portafolio, también los que siguen en desarrollo, con su
  // marca «en desarrollo» (Junior, 14 dic 2026: «que se vean todos en el live»).
  const trabajos = await trabajosPublicados();
  if (trabajos.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "home" });
  const tp = await getTranslations({ locale, namespace: "portfolio" });

  const base = trabajos.map((trabajo) => ({
    nombre: trabajo.nombre,
    url: trabajo.url,
    // La dirección pública (HR Gutters vive en su dominio, no en el de Vercel).
    dominio: trabajo.url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, ""),
    imagen: trabajo.video?.poster ?? trabajo.imagen,
    enDesarrollo: trabajo.enDesarrollo,
  }));
  // Con pocos sitios la fila no llenaría la pantalla: se repite hasta tener
  // al menos ocho, para que el show siempre se vea lleno.
  let fichas = base;
  while (fichas.length < 8) fichas = fichas.concat(base);

  return (
    // Dos pulsos por sitio por vuelta (globals.css, --pulso = 2.4 s): el mismo
    // compás que el resto de la página.
    <ShowPista segundosPorVuelta={fichas.length * 2 * 2.4}>
      {[0, 1].map((copia) =>
        fichas.map((ficha, i) => (
          <a
            key={`${copia}-${i}-${ficha.dominio}`}
            href={ficha.url}
            target="_blank"
            rel="noopener"
            // La segunda copia solo existe para que el giro no tenga costura:
            // el lector de pantalla y el tabulador la saltan.
            aria-hidden={copia === 1 ? true : undefined}
            tabIndex={copia === 1 ? -1 : undefined}
            draggable={false}
            className="show-ficha group"
          >
            <span className="block overflow-hidden rounded-xl border border-white/10 bg-judo-surface shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] transition duration-300 group-hover:border-judo-lilac/40">
              <span className="flex items-center gap-1 border-b border-white/10 px-2.5 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                <span className="ml-1.5 truncate text-[11px] text-judo-fog/45">{ficha.dominio}</span>
              </span>
              <Image
                src={ficha.imagen}
                alt={copia === 0 ? t("showAlt", { nombre: ficha.nombre }) : ""}
                width={480}
                height={300}
                sizes="260px"
                draggable={false}
                className="block aspect-[16/10] h-auto w-full object-cover object-top"
              />
            </span>
            {/* El nombre se corta con «…» si es largo; la marca «en desarrollo»
                se ve entera siempre (Prime Imports & Motors, 21 dic 2026). */}
            <span className="mt-2 flex min-w-0 items-baseline text-sm font-semibold text-judo-fog/85">
              <span className="truncate">{ficha.nombre}</span>
              {ficha.enDesarrollo && (
                <span className="ml-1.5 shrink-0 text-xs font-medium text-judo-lilac">· {tp("wip")}</span>
              )}
            </span>
          </a>
        ))
      )}
    </ShowPista>
  );
}
