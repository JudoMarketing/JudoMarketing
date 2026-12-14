import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { use } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import { ArteAnuncios, ArteApps, ArteWebsites } from "@/components/ServiceArt";
import Icono, { type IconName } from "@/components/Icono";
import { pageMetadata } from "@/lib/seo";
import { LANDINGS, RUTA_LANDING } from "@/content/landings";
import {
  cuotaInicio,
  cuotaInicioTexto,
  descuento,
  DIAS_DIAGNOSTICO,
  mesesGratisPagoUnico,
  pagoUnico,
  pagoUnicoTexto,
  precioAntes,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRESUPUESTO_MINIMO_ANUNCIOS,
  usd,
  type Plan,
} from "@/lib/pricing";

/**
 * Los servicios de Judo (Junior, 14 de diciembre de 2026; antes, el orden del
 * 7 de diciembre). Estrategias para escalar negocios en internet y ganarle a
 * la competencia, en este orden:
 *
 * - SEO (posicionamiento en buscadores): solo lo que Judo hace de verdad en
 *   cada sitio (CEREBRO, sección 11): una página por búsqueda, títulos y datos
 *   que leen Google, Bing y la IA, Perfil de Google, Search Console y Bing, y
 *   la medición de cada mes. Sin precio publicado: va en el plan mensual que
 *   sale del diagnóstico. No se prometen posiciones.
 * - Anuncios pagados (Google, Facebook e Instagram): el cliente pone el
 *   presupuesto, desde $5 al día, y lo paga directo a Meta o Google.
 * - Websites: Esencial (precio de pricing.json) y Complejo (se cotiza).
 * - Apps y automatizaciones: Apps de teléfono (precio) y Automatizaciones (se
 *   cotizan; solo lo que Judo ya hace en su propio sitio).
 *
 * Arriba, «Empieza aquí: diagnóstico $99», y cada sección cierra con el
 * diagnóstico: es la acción principal del sitio. «Iniciar» (pagar el plan)
 * sigue en las tarjetas con precio, pero como enlace secundario. Cada sección
 * enlaza a su página de servicio (una por búsqueda).
 *
 * JuditoADS y Juditos son negocios aparte que Judo Marketing administra
 * (Junior, 25 de noviembre de 2026): viven solo en el menú de arriba.
 */
export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return pageMetadata("services", locale);
}

type DiffItem = { title: string; description: string };
type FaqItem = { q: string; a: string };

/** El índice de la página: un salto a cada sección, con su color. */
const INDICE: readonly { id: string; clase: string; icono: IconName; titulo: string }[] = [
  { id: "seo", clase: "svc-websites", icono: "buscar", titulo: "sections.seoTitle" },
  { id: "ads", clase: "svc-ads", icono: "crecer", titulo: "sections.adsTitle" },
  { id: "websites", clase: "svc-websites", icono: "navegador", titulo: "sections.websitesTitle" },
  { id: "apps", clase: "svc-ai", icono: "chispa", titulo: "sections.appsTitle" },
];

/**
 * «Por tipo de negocio»: las páginas para buscadores (docs/PLAN-BUSCADORES.md)
 * y la de salud mental, enlazadas desde Websites.
 */
const POR_NEGOCIO = [
  ...LANDINGS.map((l) => ({ href: RUTA_LANDING[l], etiqueta: l })),
  { href: "/mental-health" as const, etiqueta: "mentalHealth" as const },
];

/** El enlace discreto (la acción secundaria). */
const DISCRETO =
  "inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-judo-fog/75 underline decoration-[var(--svc-luz)]/40 underline-offset-4 transition hover:text-judo-fog";

export default function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("services");
  const tWebs = useTranslations("landings.nav");
  const tNav = useTranslations("nav");

  const precio = usd(PRECIO_DIAGNOSTICO);
  const presupuesto = usd(PRESUPUESTO_MINIMO_ANUNCIOS);
  const conDatos = (texto: string) =>
    texto.replace("{price}", precio).replace("{days}", String(DIAS_DIAGNOSTICO));
  const diffs = t.raw("diff.items") as DiffItem[];
  const faqs = (t.raw("faq.items") as FaqItem[]).map((faq) => ({
    q: faq.q,
    a: faq.a
      .replace("{essential}", precioTexto("essential"))
      .replace("{setup}", cuotaInicioTexto("essential"))
      .replace("{oneTime}", pagoUnicoTexto("essential") ?? "")
      .replace("{complex}", t("complex.customShort"))
      .replace("{apps}", precioTexto("apps"))
      .replace("{diagnostic}", precio)
      .replace("{budget}", presupuesto),
  }));

  /** El precio de un plan con precio publicado (Esencial y Apps). */
  const bloquePrecio = (plan: Plan) => (
    <p className="mt-5">
      {/* El precio de antes, tachado, sobre el vigente */}
      {precioAntes(plan) !== null && (
        <span className="mb-1 flex flex-wrap items-center gap-2 text-base text-judo-fog/45">
          <span className="sr-only">{t("was")} </span>
          <s className="decoration-2" style={{ textDecorationColor: "var(--svc-luz)" }}>
            {usd(precioAntes(plan)!)}
            {t("perMonth")}
          </s>
          {descuento(plan) ? (
            <span className="rounded-full bg-judo-purple px-2 py-0.5 text-xs font-bold tracking-wide text-white uppercase">
              {t("off", { pct: descuento(plan)! })}
            </span>
          ) : null}
        </span>
      )}
      <span className="align-top text-sm text-judo-fog/50">{t("from")} </span>
      <span className="display-num text-5xl font-bold">{precioTexto(plan)}</span>
      <span style={{ color: "var(--svc-luz)" }}>{t("perMonth")}</span>
      <span className="mt-1 block text-sm text-judo-fog/55">
        {cuotaInicio(plan) > 0 ? t("setupFee", { fee: cuotaInicioTexto(plan) }) : t("noSetupFee")}
      </span>
      {/* La otra forma de pagarlo: el año de una vez, 2 meses gratis y sin
          cuota de inicio */}
      {pagoUnico(plan) && (
        <span className="mt-2 block text-sm font-medium text-pretty" style={{ color: "var(--svc-luz)" }}>
          {t("oneTime", { total: pagoUnicoTexto(plan)!, free: mesesGratisPagoUnico(plan) })}
        </span>
      )}
    </p>
  );

  /**
   * Una tarjeta de plan. `clave` es el grupo de textos (essential, complex,
   * apps, automations). Lo que no tiene precio publicado se cotiza: en vez
   * del precio dice «Precio a la medida». El enlace de abajo es secundario
   * (pagar el plan, o agendar la llamada para cotizar): la acción principal
   * de la sección es el diagnóstico.
   */
  const tarjeta = (clave: "essential" | "complex" | "apps" | "automations", i: number) => {
    const features = t.raw(`${clave}.features`) as string[];
    const conPrecio = clave === "essential" || clave === "apps";
    return (
      <Reveal key={clave} paso={i} className="h-full">
        <div className="svc-card flex h-full flex-col p-7">
          <h3 className="text-lg font-bold">{t(`${clave}.name`)}</h3>
          <p className="mt-1 text-sm text-pretty text-judo-fog/60">{t(`${clave}.tagline`)}</p>
          {conPrecio ? (
            bloquePrecio(clave)
          ) : (
            // Los complejos y las automatizaciones no llevan precio: cada uno
            // se cotiza en persona, y el costo cambia mucho de un proyecto a otro.
            <p className="mt-5">
              <span className="display block text-2xl font-bold text-balance sm:text-3xl">{t(`${clave}.custom`)}</span>
              <span className="mt-1 block text-sm text-pretty text-judo-fog/55">{t(`${clave}.customNote`)}</span>
            </p>
          )}
          <ul className="mt-6 flex-1 space-y-2.5">
            {features.map((feature) => (
              <li key={feature} className="svc-check text-sm text-judo-fog/80">
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-6">
            {conPrecio ? (
              <Link href={{ pathname: "/pay", query: { plan: clave } }} className={DISCRETO}>
                {t("start")} →
              </Link>
            ) : (
              <Link href={{ pathname: "/contact", hash: "agendar" }} className={DISCRETO}>
                {t("chooser.book")} →
              </Link>
            )}
          </div>
        </div>
      </Reveal>
    );
  };

  /** La cabecera de cada sección: etiqueta, título, una línea y su dibujo. */
  const cabecera = (
    icono: IconName,
    kicker: string,
    titulo: React.ReactNode,
    sub: string,
    arte: React.ReactNode,
  ) => (
    <Reveal>
      <div className="grid items-center gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <span className="svc-tag">
            <Icono nombre={icono} tamano={14} /> {kicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{titulo}</h2>
          <p className="mt-3 max-w-md text-pretty text-judo-fog/65">{sub}</p>
        </div>
        {/* La ilustración es el argumento de esta sección: se le da el
            espacio, no las sobras. */}
        {arte}
      </div>
    </Reveal>
  );

  /**
   * El cierre de cada sección: el diagnóstico (la acción principal) y la
   * página de ese servicio, para quien quiere leer más.
   */
  const cierre = (enlaces: React.ReactNode) => (
    <Reveal className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-8">
      <div className="w-full sm:w-auto">
        <Link href="/diagnostic" className="svc-btn whitespace-nowrap">
          {t("cierre.cta")}&nbsp;→
        </Link>
      </div>
      <span className="flex flex-col items-center sm:flex-row sm:gap-6">{enlaces}</span>
    </Reveal>
  );

  const tituloAnuncios = (
    <>
      {t("sections.adsTitle")}{" "}
      <span className="block text-[0.72em]" style={{ color: "var(--svc-luz)" }}>
        {t("sections.adsBudget")}
      </span>
    </>
  );

  return (
    <div className="judo-glow">
      {/* ── ENTRADA: qué hacemos y por dónde empezar ───────────────────── */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-4 text-center">
        <h1 className="hero-in text-4xl font-bold sm:text-6xl">{t("title")}</h1>
        <p
          className="hero-in mx-auto mt-4 max-w-2xl text-lg text-balance text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {t("subtitle")}
        </p>

        {/* Empieza aquí: el diagnóstico de $99 */}
        <div
          className="svc svc-diag hero-in mx-auto mt-10 max-w-4xl"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          <div className="svc-card flex flex-col items-center gap-5 p-6 text-center sm:p-7 md:flex-row md:text-left">
            <span
              className="flex h-12 w-12 flex-none items-center justify-center rounded-xl"
              style={{
                color: "var(--svc-luz)",
                background: "color-mix(in srgb, var(--svc) 16%, transparent)",
                border: "1px solid color-mix(in srgb, var(--svc) 35%, transparent)",
              }}
            >
              <Icono nombre="brujula" tamano={26} />
            </span>
            <div className="flex-1">
              <p className="text-xs font-bold tracking-wide uppercase" style={{ color: "var(--svc-luz)" }}>
                {t("empieza.kicker")}
              </p>
              <p className="mt-1 text-2xl font-bold">{conDatos(t.raw("empieza.title") as string)}</p>
              <p className="mt-1 text-sm text-pretty text-judo-fog/65">{conDatos(t.raw("empieza.text") as string)}</p>
            </div>
            {/* .svc-btn mide el 100 % (CSS sin capa, le gana a w-auto): el ancho lo pone esta caja */}
            <div className="w-full flex-none md:w-auto">
              <Link href="/diagnostic" className="svc-btn whitespace-nowrap">
                {t("empieza.cta")}&nbsp;→
              </Link>
            </div>
          </div>
        </div>

        {/* Índice: un salto a cada servicio */}
        <nav
          aria-label={t("indice")}
          className="hero-in mt-8"
          style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
        >
          <ul className="flex flex-wrap justify-center gap-2">
            {INDICE.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={`svc ${s.clase} inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold text-judo-fog/85 transition hover:text-judo-fog`}
                  style={{ borderColor: "color-mix(in srgb, var(--svc) 45%, transparent)" }}
                >
                  <span style={{ color: "var(--svc-luz)" }}>
                    <Icono nombre={s.icono} tamano={16} />
                  </span>
                  {t(s.titulo)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* ── SEO ──────────────────────────────────────────────────────── */}
      <section id="seo" className="svc svc-websites mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12">
        {cabecera(
          "buscar",
          t("kicker.seo"),
          t("sections.seoTitle"),
          t("sections.seoSub"),
          <ArteSeo
            consulta={t("seoArte.consulta")}
            negocio={t("seoArte.negocio")}
            dominio={t("seoArte.dominio")}
            className="w-full max-w-md justify-self-center lg:justify-self-end"
          />,
        )}
        <Reveal>
          <div className="svc-card mt-12 p-7 sm:p-9">
            <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <h3 className="text-2xl font-bold text-balance sm:text-3xl">{t("seo.title")}</h3>
                <ul className="mt-6 space-y-2.5">
                  {(t.raw("seo.features") as string[]).map((feature) => (
                    <li key={feature} className="svc-check text-sm text-judo-fog/80">
                      {feature}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-sm text-pretty text-judo-fog/55">{t("seo.honest")}</p>
              </div>
              <div className="text-center md:text-left">
                <p className="display text-2xl font-bold text-balance sm:text-3xl">{t("seo.price")}</p>
                <p className="mt-2 text-sm text-pretty text-judo-fog/60">{t("seo.priceNote")}</p>
              </div>
            </div>
          </div>
        </Reveal>
        {cierre(
          <Link href="/seo" className={DISCRETO}>
            {t("cierre.seo")} →
          </Link>,
        )}
      </section>

      {/* ── ANUNCIOS PAGADOS (TÚ PONES EL PRESUPUESTO) ───────────────────
          El presupuesto es del cliente y va directo a Meta o Google. Lo de
          Judo va dentro del plan mensual que sale del diagnóstico, por eso el
          botón lleva al diagnóstico y no a un pago. */}
      <section id="ads" className="svc svc-ads mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12">
        {cabecera(
          "crecer",
          t("kicker.ads"),
          tituloAnuncios,
          t("sections.adsSub"),
          <ArteAnuncios className="w-full max-w-xl justify-self-center lg:justify-self-end" />,
        )}
        <Reveal>
          <div className="svc-card mt-12 p-7 sm:p-9">
            <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <h3 className="text-2xl font-bold text-balance sm:text-3xl">{t("ads.title")}</h3>
                <ul className="mt-6 space-y-2.5">
                  {(t.raw("ads.features") as string[]).map((feature) => (
                    <li key={feature} className="svc-check text-sm text-judo-fog/80">
                      {feature}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-sm text-pretty text-judo-fog/55">{t("ads.honest")}</p>
              </div>
              <div className="text-center md:text-left">
                <p>
                  <span className="align-top text-sm text-judo-fog/50">{t("from")} </span>
                  <span className="display-num text-5xl font-bold">{presupuesto}</span>
                  <span style={{ color: "var(--svc-luz)" }}>{t("ads.perDay")}</span>
                </p>
                <p className="mt-2 text-sm text-pretty text-judo-fog/60">{t("ads.budgetNote")}</p>
              </div>
            </div>
          </div>
        </Reveal>
        {cierre(
          <>
            <Link href="/google-ads" className={DISCRETO}>
              {t("cierre.google")} →
            </Link>
            <Link href="/social-media-ads" className={DISCRETO}>
              {t("cierre.social")} →
            </Link>
          </>,
        )}
      </section>

      {/* ── WEBSITES ─────────────────────────────────────────────────── */}
      <section id="websites" className="svc svc-websites mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12">
        {cabecera(
          "navegador",
          t("kicker.websites"),
          t("sections.websitesTitle"),
          t("sections.websitesSub"),
          <ArteWebsites className="w-full max-w-2xl justify-self-center lg:justify-self-end" />,
        )}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {(["essential", "complex"] as const).map(tarjeta)}
        </div>
        <p className="mt-6 text-center text-xs text-pretty text-judo-fog/45">
          {t("note", { setup: cuotaInicioTexto("essential") })}
        </p>
        {/* Por tipo de negocio: las páginas para buscadores, discretas. */}
        <nav aria-label={tWebs("byIndustry")} className="mt-8 text-center">
          <p className="text-xs font-semibold tracking-wide text-judo-fog/55 uppercase">{tWebs("byIndustry")}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {POR_NEGOCIO.map(({ href, etiqueta }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-full border border-judo-lilac/25 px-4 text-sm text-judo-fog/75 transition hover:border-judo-lilac/60 hover:text-judo-fog"
                >
                  {etiqueta === "mentalHealth" ? tNav("mentalHealth") : tWebs(etiqueta)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {cierre(
          <Link href="/website-design" className={DISCRETO}>
            {t("cierre.websites")} →
          </Link>,
        )}
      </section>

      {/* ── APPS Y AUTOMATIZACIONES ──────────────────────────────────── */}
      <section id="apps" className="svc svc-ai mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-20">
        {cabecera(
          "chispa",
          t("kicker.apps"),
          t("sections.appsTitle"),
          t("sections.appsSub"),
          <ArteApps className="w-full max-w-xl justify-self-center lg:justify-self-end" />,
        )}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {(["apps", "automations"] as const).map(tarjeta)}
        </div>
        <p className="mt-6 text-center text-xs text-pretty text-judo-fog/45">
          {t("appsNote", { setup: cuotaInicioTexto("apps") })}
        </p>
        {cierre(
          <Link href="/app-development" className={DISCRETO}>
            {t("cierre.apps")} →
          </Link>,
        )}
      </section>

      {/* ── POR QUÉ CON NOSOTROS ─────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold">{t("diffTitle")}</h2>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {diffs.map((diff, i) => (
            <Reveal key={diff.title} paso={i}>
              <div className="svc svc-card h-full p-5 text-center">
                <h3 className="text-sm font-bold" style={{ color: "var(--svc-luz)" }}>
                  {diff.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-judo-fog/60">{diff.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Preguntas frecuentes: contenido indexable + datos estructurados
          FAQPage para los resultados enriquecidos de Google */}
      <section className="mx-auto max-w-3xl px-6 pb-28">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold">{t("faq.title")}</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-2xl border border-judo-lilac/20 bg-judo-surface/80 px-5 py-4"
            >
              <summary className="cursor-pointer list-none font-semibold text-judo-fog transition group-open:text-judo-lilac">
                {faq.q}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-judo-fog/75">{faq.a}</p>
            </details>
          ))}
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: { "@type": "Answer", text: faq.a },
              })),
            }),
          }}
        />
      </section>
    </div>
  );
}

/**
 * El dibujo del SEO: una búsqueda y tu negocio arriba en los resultados. Es
 * una ilustración (no hay render en public/servicios para el SEO), hecha con
 * los mismos colores de la familia; no muestra una posición real de nadie.
 */
function ArteSeo({
  consulta,
  negocio,
  dominio,
  className = "",
}: {
  consulta: string;
  negocio: string;
  dominio: string;
  className?: string;
}) {
  const linea = "block h-2 rounded-full bg-white/10";
  return (
    <div aria-hidden className={`relative isolate ${className}`}>
      <div className="svc-halo absolute inset-0 -z-10 scale-110 rounded-full blur-2xl" />
      <div className="svc-card p-5 sm:p-6">
        {/* La barra de búsqueda */}
        <div className="flex items-center gap-3 rounded-full border border-white/15 bg-judo-black/60 px-4 py-2.5">
          <span style={{ color: "var(--svc-luz)" }}>
            <Icono nombre="buscar" tamano={18} />
          </span>
          <span className="truncate text-sm text-judo-fog/80">{consulta}</span>
        </div>
        {/* Tu negocio, arriba */}
        <div
          className="mt-5 rounded-xl p-4"
          style={{
            background: "color-mix(in srgb, var(--svc) 14%, transparent)",
            border: "1px solid color-mix(in srgb, var(--svc) 45%, transparent)",
          }}
        >
          <span className="block text-xs text-judo-fog/55">{dominio}</span>
          <span className="mt-1 block font-semibold" style={{ color: "var(--svc-luz)" }}>
            {negocio}
          </span>
          <span className="mt-2 flex items-center gap-1.5 text-judo-fog/45">
            <Icono nombre="pin" tamano={14} />
            <span className={`${linea} w-2/3`} />
          </span>
        </div>
        {/* Los demás, más abajo */}
        {[0, 1].map((i) => (
          <div key={i} className="mt-4 space-y-2 px-4 opacity-70">
            <span className={`${linea} w-1/3`} />
            <span className={`${linea} w-3/4`} />
            <span className={`${linea} w-1/2`} />
          </div>
        ))}
      </div>
    </div>
  );
}
