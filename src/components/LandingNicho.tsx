import { Fragment } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import PortfolioGrid from "@/components/PortfolioGrid";
import Icono, { type IconName } from "@/components/Icono";
import TresCaminos from "@/components/TresCaminos";
import { dictCaminos, RUTA_CAMINO } from "@/content/caminos";
import { DESDE_JUDITOS } from "@/content/juditos";
import {
  AREA_INTERNACIONAL,
  AREA_LANDING,
  AREA_MIAMI,
  ejemplosDe,
  LANDINGS,
  RUTA_LANDING,
  sinPalabraSola as j,
  type Landing,
} from "@/content/landings";
import { COMUN, llenar, paginaDe, RUTA_SERVICIO } from "@/content/servicios";
import { SITE_URL, urlDe } from "@/lib/seo";
import {
  cuotaInicio,
  cuotaInicioTexto,
  DIAS_DIAGNOSTICO,
  mesesGratisPagoUnico,
  pagoUnico,
  pagoUnicoTexto,
  PLAN_CITAS,
  precio,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  usd,
} from "@/lib/pricing";

/**
 * Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md, 7 de diciembre de
 * 2026): «Diseño de páginas web en Miami», «Páginas web para restaurantes» y
 * «Páginas web con citas». Una sola plantilla con el lenguaje de /services
 * (clases .svc-*), los textos en messages/*.json («landings») y:
 *
 * - la prueba arriba: dos sitios reales del showcase, con su video, pintados
 *   con el mismo PortfolioGrid (datos fijos en src/content/landings.ts);
 * - qué incluye, solo lo que dicen los planes de /services;
 * - el precio del Website Esencial, leído de src/lib/pricing.ts;
 * - preguntas frecuentes con FAQPage, y un Service con la entidad de Judo
 *   Marketing (`/#business`, la de JsonLd.tsx) como proveedor;
 * - el cierre con el Full Diagnostic y el contacto.
 *
 * Desde el 14 de diciembre de 2026 (docs/POSICIONAMIENTO-JUDO.md): la acción
 * de arriba es el diagnóstico de $99 y la videollamada va de segunda (textos de
 * src/content/servicios.ts); solo la de Miami declara Miami y el sur de
 * Florida como área, las otras dos EE. UU. y Latinoamérica.
 *
 * Desde el 21 de diciembre de 2026 (src/content/caminos.ts): el camino de
 * venta de los websites son tres, borrador gratis, diagnóstico de $99 o Plan
 * Citas de $60/mes. El botón de arriba lleva a esos tres (#empezar, justo
 * debajo). «Páginas web con citas» vende el Plan Citas (precio y botón a
 * /booking-site) y deja el Esencial para cobros, tienda o más páginas; las
 * otras dos enseñan el precio del Esencial con su garantía y su botón lleva
 * al borrador gratis, no al pago.
 *
 * Solo se afirma lo que se puede probar: nada de cifras de resultados ni de
 * reseñas, y cada ejemplo dice lo que se ve en su sitio en vivo.
 */

type Grupo = { title: string; items: string[] };
type Pregunta = { q: string; a: string };

const ICONO: Record<Landing, IconName> = {
  websiteDesignMiami: "pin",
  restaurantWebsites: "navegador",
  bookingWebsites: "calendario",
};

export default async function LandingNicho({ landing, locale }: { landing: Landing; locale: string }) {
  const es = locale === "es";
  const t = await getTranslations({ locale, namespace: `landings.${landing}` });
  const c = await getTranslations({ locale, namespace: "landings.common" });
  const nav = await getTranslations({ locale, namespace: "landings.nav" });
  const s = await getTranslations({ locale, namespace: "services" });
  const planes = await getTranslations({ locale, namespace: "plans" });

  const llenar = (texto: string) =>
    texto
      .replaceAll("{essential}", precioTexto("essential"))
      .replaceAll("{setup}", cuotaInicioTexto("essential"))
      .replaceAll("{oneTime}", pagoUnicoTexto("essential") ?? "")
      .replaceAll("{free}", String(mesesGratisPagoUnico("essential")))
      .replaceAll("{diagnostic}", usd(PRECIO_DIAGNOSTICO))
      .replaceAll("{days}", String(DIAS_DIAGNOSTICO))
      .replaceAll("{citas}", usd(PLAN_CITAS.mensual))
      .replaceAll("{dominio}", usd(PLAN_CITAS.dominio))
      .replaceAll("{textos}", String(PLAN_CITAS.textosMes))
      .replaceAll("{cambios}", String(PLAN_CITAS.cambios))
      .replaceAll("{juditos}", DESDE_JUDITOS);
  const esCitas = landing === "bookingWebsites";
  const caminos = dictCaminos(locale);

  const confianza = t.raw("trust") as string[];
  const grupos = (t.raw("included") as Grupo[]).map((g) => ({ title: g.title, items: g.items.map(llenar) }));
  const faq = (t.raw("faq") as Pregunta[]).map((f) => ({ q: f.q, a: llenar(f.a) }));
  const ejemplos = ejemplosDe(landing);
  const otras = LANDINGS.filter((l) => l !== landing);
  const url = urlDe(landing, locale);
  const comun = COMUN[es ? "es" : "en"];

  // Service + FAQPage + migas. El proveedor es la misma entidad que pone el
  // layout (JsonLd.tsx), por su @id: así Google no ve un negocio nuevo.
  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: t("title"),
        serviceType: t("serviceType"),
        description: llenar(t.raw("intro") as string),
        url,
        inLanguage: es ? "es" : "en",
        availableLanguage: ["en", "es"],
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: AREA_LANDING[landing] === "miami" ? AREA_MIAMI : AREA_INTERNACIONAL,
        offers: esCitas
          ? {
              "@type": "Offer",
              name: es ? "Hosting mensual del Plan Citas (diseño $0)" : "Booking Plan monthly hosting ($0 design)",
              price: String(PLAN_CITAS.mensual),
              priceCurrency: "USD",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: String(PLAN_CITAS.mensual),
                priceCurrency: "USD",
                unitCode: "MON",
              },
              url: urlDe("citas", locale),
            }
          : {
              "@type": "Offer",
              name: planes("essential.name"),
              price: String(precio("essential")),
              priceCurrency: "USD",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: String(precio("essential")),
                priceCurrency: "USD",
                unitCode: "MON",
              },
              url,
            },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: c("home"), item: urlDe("home", locale) },
          { "@type": "ListItem", position: 2, name: c("services"), item: urlDe("services", locale) },
          { "@type": "ListItem", position: 3, name: t("title"), item: url },
        ],
      },
    ],
  };

  const enlaceDiscreto =
    "inline-flex min-h-11 items-center justify-center text-sm font-semibold text-judo-fog/75 underline decoration-[var(--svc-luz)]/40 underline-offset-4 transition hover:text-judo-fog";

  return (
    <div className="judo-glow">
      {/* ── ENTRADA ──────────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-5xl px-6 pt-20 pb-10 text-center">
        <span className="hero-in svc-tag">
          <Icono nombre={ICONO[landing]} tamano={14} /> {t("kicker")}
        </span>
        <h1
          className="hero-in mx-auto mt-5 max-w-4xl text-4xl font-bold text-balance sm:text-6xl"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {j(t("title"))}
        </h1>
        <p
          className="hero-in mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          {j(llenar(t.raw("intro") as string))}
        </p>
        <div
          className="hero-in mx-auto mt-8 flex max-w-md flex-col items-center gap-2 sm:max-w-none sm:flex-row sm:justify-center sm:gap-6"
          style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
        >
          <div className="w-full sm:w-80">
            {/* Los tres caminos van justo debajo (Junior, 21 dic 2026) */}
            <a href="#empezar" className="svc-btn">
              {caminos.irA}&nbsp;↓
            </a>
          </div>
          <Link href={{ pathname: "/contact", hash: "agendar" }} className={enlaceDiscreto}>
            {comun.callCta}
          </Link>
        </div>
        <ul
          className="hero-in mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-judo-fog/65"
          style={{ animationDelay: "calc(var(--tiempo) * 4)" }}
        >
          {confianza.map((item) => (
            <li key={item} className="svc-check">
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* ── LOS TRES CAMINOS (#empezar) ──────────────────────────────── */}
      <TresCaminos locale={locale} conNota={!esCitas} />

      {/* ── LA PRUEBA: sitios reales, en vivo ─────────────────────────── */}
      <section id="ejemplos" className="svc svc-websites mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="externo" tamano={14} /> {c("examplesKicker")}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t("examplesTitle"))}</h2>
          <p className="mt-3 text-pretty text-judo-fog/65">{j(t("examplesSub"))}</p>
        </Reveal>
        <div className="mt-10">
          <PortfolioGrid trabajos={ejemplos} conFiltro={false} />
        </div>
        <p className="mt-6 text-center">
          <Link href="/showcase" className={enlaceDiscreto}>
            {c("seeShowcase")}&nbsp;→
          </Link>
        </p>
      </section>

      {/* ── QUÉ INCLUYE ──────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-6xl px-6 py-14">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="check" tamano={14} /> {c("includedKicker")}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t("includedTitle"))}</h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {grupos.map((g, i) => (
            <Reveal key={g.title} paso={i} className="h-full">
              {/* Las automatizaciones son otro servicio: van con su color (cian) */}
              <div
                className={`svc ${landing === "bookingWebsites" && i === 2 ? "svc-ai" : "svc-websites"} svc-card h-full p-7`}
              >
                <h3 className="text-lg font-bold text-balance" style={{ color: "var(--svc-luz)" }}>
                  {j(g.title)}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {g.items.map((item) => (
                    <li key={item} className="svc-check text-sm text-judo-fog/80">
                      {j(item)}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── PRECIO: el Plan Citas en «con citas»; el Esencial en las otras ── */}
      <section className="svc svc-websites mx-auto max-w-6xl px-6 py-14">
        <Reveal>
          <div className="svc-card p-7 sm:p-9">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.3fr_1fr] md:items-center">
              <div>
                <span className="svc-tag">
                  <Icono nombre={esCitas ? "calendario" : "navegador"} tamano={14} /> {c("priceKicker")}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(llenar(t.raw("priceTitle") as string))}</h2>
                <p className="mt-3 text-pretty text-judo-fog/70">{j(llenar(t.raw("priceSub") as string))}</p>
                {esCitas ? (
                  <p className="mt-6 text-sm text-pretty text-judo-fog/55">{j(llenar(t.raw("priceMore") as string))}</p>
                ) : (
                  <>
                    <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                      {(s.raw("essential.features") as string[]).map((f) => (
                        <li key={f} className="svc-check text-sm text-judo-fog/80">
                          {f}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-6 text-sm text-pretty text-judo-fog/55">{j(c("complexNote"))}</p>
                  </>
                )}
              </div>
              {esCitas ? (
                <div className="text-center md:text-left">
                  <p className="text-sm font-semibold text-judo-fog/70">{caminos.planCitas}</p>
                  <p className="mt-1">
                    <span className="display-num text-5xl font-bold">{usd(PLAN_CITAS.mensual)}</span>
                    <span style={{ color: "var(--svc-luz)" }}>{s("perMonth")}</span>
                  </p>
                  <p className="mt-1 text-sm text-pretty text-judo-fog/55">{caminos.disenoCero}</p>
                  <Link href={RUTA_CAMINO.citas} className="svc-btn mt-6">
                    {caminos.caminos[2].cta}&nbsp;→
                  </Link>
                </div>
              ) : (
                <div className="text-center md:text-left">
                  <p className="text-sm font-semibold text-judo-fog/70">{planes("essential.name")}</p>
                  <p className="mt-1">
                    <span className="align-top text-sm text-judo-fog/50">{s("from")} </span>
                    <span className="display-num text-5xl font-bold">{precioTexto("essential")}</span>
                    <span style={{ color: "var(--svc-luz)" }}>{s("perMonth")}</span>
                  </p>
                  <p className="mt-1 text-sm text-judo-fog/55">
                    {cuotaInicio("essential") > 0
                      ? s("setupFee", { fee: cuotaInicioTexto("essential") })
                      : s("noSetupFee")}
                  </p>
                  {pagoUnico("essential") && (
                    <p className="mt-2 text-sm font-medium text-pretty" style={{ color: "var(--svc-luz)" }}>
                      {s("oneTime", {
                        total: pagoUnicoTexto("essential")!,
                        free: mesesGratisPagoUnico("essential"),
                      })}
                    </p>
                  )}
                  {/* La garantía que ya existe, junto al precio */}
                  <p className="mt-3 text-sm font-semibold text-pretty text-judo-fog/75">{j(c("priceNote"))}</p>
                  {/* El camino de venta es el borrador gratis, no el pago directo */}
                  <Link href={RUTA_CAMINO.borrador} className="svc-btn mt-6">
                    {caminos.caminos[0].cta}&nbsp;→
                  </Link>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── PREGUNTAS FRECUENTES (también en FAQPage) ────────────────── */}
      <section className="mx-auto max-w-3xl px-6 py-14">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold text-balance sm:text-4xl">{c("faqTitle")}</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {faq.map((f) => (
            <details
              key={f.q}
              className="group rounded-2xl border border-judo-lilac/20 bg-judo-surface/80 px-5 py-1.5"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center py-1.5 font-semibold text-pretty text-judo-fog transition group-open:text-judo-lilac">
                {j(f.q)}
              </summary>
              <p className="mt-1 pb-3 text-sm leading-relaxed text-pretty text-judo-fog/75">{j(f.a)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CIERRE: el Full Diagnostic y el contacto ─────────────────── */}
      <section className="svc svc-diag mx-auto max-w-6xl px-6 pt-6 pb-14">
        <Reveal>
          <div className="svc-card p-7 sm:p-9">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <span className="svc-tag">
                  <Icono nombre="brujula" tamano={14} /> {c("diagnosticKicker")}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(c("diagnosticTitle"))}</h2>
                <p className="mt-3 text-pretty text-judo-fog/70">{j(c("diagnosticBody"))}</p>
              </div>
              <div className="text-center md:text-left">
                <p className="display-num text-5xl font-bold">{usd(PRECIO_DIAGNOSTICO)}</p>
                {/* Cada parte de la nota entera en su línea: «Sin compromiso» nunca se parte */}
                <p className="mt-2 text-sm text-judo-fog/60">
                  {c("diagnosticNote", { days: DIAS_DIAGNOSTICO })
                    .split(" · ")
                    .map((parte, i, todas) => (
                      <Fragment key={parte}>
                        <span className="whitespace-nowrap">
                          {parte}
                          {i < todas.length - 1 ? " ·" : ""}
                        </span>
                        {i < todas.length - 1 ? " " : ""}
                      </Fragment>
                    ))}
                </p>
                <Link href="/diagnostic" className="svc-btn mt-5">
                  {c("diagnosticCta")}&nbsp;→
                </Link>
                <Link href={{ pathname: "/contact", hash: "agendar" }} className={`${enlaceDiscreto} mt-2 w-full`}>
                  {c("contactCta")}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── LAS OTRAS PÁGINAS ────────────────────────────────────────── */}
      <nav aria-label={c("moreTitle")} className="svc svc-websites mx-auto max-w-3xl px-6 pb-24 text-center">
        <p className="text-sm font-semibold text-judo-fog/60">{c("moreTitle")}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-3">
          {otras.map((l) => (
            <li key={l}>
              <Link
                href={RUTA_LANDING[l]}
                className="inline-flex min-h-11 items-center rounded-full border border-judo-lilac/25 px-5 text-sm font-medium text-judo-fog/80 transition hover:border-judo-lilac/60 hover:text-judo-fog"
              >
                {nav(l)}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={RUTA_SERVICIO.websiteDesign}
              className="inline-flex min-h-11 items-center rounded-full border border-judo-lilac/25 px-5 text-sm font-medium text-judo-fog/80 transition hover:border-judo-lilac/60 hover:text-judo-fog"
            >
              {paginaDe("websiteDesign", locale).nav}
            </Link>
          </li>
        </ul>
      </nav>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
