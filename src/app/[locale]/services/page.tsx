import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { use } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import EleccionContacto from "@/components/EleccionContacto";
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
 * Los servicios de Judo, en el orden en que Junior los nombró (7 de diciembre
 * de 2026): «Websites, App development & Automations, Full Diagnostic, Paid
 * ADS (set your budget)». Cada uno con su color (clases .svc-* en
 * globals.css), su sección y poco texto.
 *
 * - Websites: Esencial (precio) y Complejo (se cotiza).
 * - Apps y automatizaciones: Apps de teléfono (precio) y Automatizaciones (se
 *   cotizan). Solo se promete lo que Judo ya hace en su propio sitio: el chat
 *   que contesta y agenda, los correos y recordatorios, los formularios que
 *   llegan al panel, Google Calendar y Meet, los reportes por correo.
 * - Full Diagnostic: $99, con su página.
 * - Paid Ads: el cliente pone el presupuesto y lo paga directo a Meta o
 *   Google; Judo arma, mide y ajusta las campañas dentro del plan mensual que
 *   sale del Full Diagnostic (decisión del 4 de diciembre). Sin precio de
 *   manejo: Junior no lo ha fijado. No se prometen resultados.
 *
 * JuditoADS y Juditos son negocios aparte que Judo Marketing administra
 * (Junior, 25 de noviembre de 2026): viven solo en el menú de arriba, que
 * enlaza a sus apps. Aquí no se ofrecen ni se ponen sus precios.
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

/** La entrada: lo que hace Judo, de un vistazo y con su color. */
const FAMILIAS: readonly {
  id: string;
  clase: string;
  icono: IconName;
  kicker: string;
  titulo: string;
  /** Lo que va entre paréntesis después del nombre, en el color de la familia. */
  extra?: string;
  sub: string;
}[] = [
  { id: "websites", clase: "svc-websites", icono: "navegador", kicker: "kicker.websites", titulo: "sections.websitesTitle", sub: "sections.websitesSub" },
  { id: "apps", clase: "svc-ai", icono: "chispa", kicker: "kicker.apps", titulo: "sections.appsTitle", sub: "sections.appsCardSub" },
  { id: "diagnostic", clase: "svc-diag", icono: "brujula", kicker: "kicker.diagnostic", titulo: "diagnostic.title", sub: "sections.diagnosticSub" },
  { id: "ads", clase: "svc-ads", icono: "crecer", kicker: "kicker.ads", titulo: "sections.adsTitle", extra: "sections.adsBudget", sub: "sections.adsCardSub" },
];

/**
 * «Por tipo de negocio»: las páginas para buscadores (docs/PLAN-BUSCADORES.md)
 * y la de salud mental, enlazadas desde Websites.
 */
const POR_NEGOCIO = [
  ...LANDINGS.map((l) => ({ href: RUTA_LANDING[l], etiqueta: l })),
  { href: "/mental-health" as const, etiqueta: "mentalHealth" as const },
];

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

  const presupuesto = usd(PRESUPUESTO_MINIMO_ANUNCIOS);
  const diffs = t.raw("diff.items") as DiffItem[];
  const faqs = (t.raw("faq.items") as FaqItem[]).map((faq) => ({
    q: faq.q,
    a: faq.a
      .replace("{essential}", precioTexto("essential"))
      .replace("{setup}", cuotaInicioTexto("essential"))
      .replace("{oneTime}", pagoUnicoTexto("essential") ?? "")
      .replace("{complex}", t("complex.customShort"))
      .replace("{apps}", precioTexto("apps"))
      .replace("{diagnostic}", usd(PRECIO_DIAGNOSTICO))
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
   * del precio dice «Precio a la medida» y el botón abre los dos caminos de
   * contacto (EleccionContacto).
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
          {conPrecio ? (
            <Link href={{ pathname: "/pay", query: { plan: clave } }} className="svc-btn mt-7">
              {t("start")}&nbsp;→
            </Link>
          ) : (
            <EleccionContacto className="mt-7" />
          )}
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
      {/* ── ENTRADA: los cuatro servicios, de un vistazo y con su color ── */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-4 text-center">
        <h1 className="hero-in text-4xl font-bold sm:text-6xl">{t("title")}</h1>
        <p
          className="hero-in mx-auto mt-4 max-w-2xl text-lg text-balance text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {t("subtitle")}
        </p>

        <div
          className="hero-in mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          {FAMILIAS.map((f) => (
            <a
              key={f.id}
              href={`#${f.id}`}
              className={`svc ${f.clase} svc-card flex flex-col p-6 text-left`}
            >
              <span style={{ color: "var(--svc-luz)" }}>
                <Icono nombre={f.icono} tamano={26} />
              </span>
              <p
                className="mt-3 text-xs font-bold tracking-wide uppercase"
                style={{ color: "var(--svc-luz)" }}
              >
                {t(f.kicker)}
              </p>
              <p className="mt-1 text-xl font-bold text-balance">
                {t(f.titulo)}
                {f.extra && (
                  <>
                    {" "}
                    <span className="text-base font-semibold" style={{ color: "var(--svc-luz)" }}>
                      {t(f.extra)}
                    </span>
                  </>
                )}
              </p>
              <p className="mt-1.5 text-sm text-pretty text-judo-fog/60">
                {t(f.sub, { budget: presupuesto })}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* ── WEBSITES ─────────────────────────────────────────────────── */}
      <section
        id="websites"
        className="svc svc-websites mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12"
      >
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
      </section>

      {/* ── APP DEVELOPMENT & AUTOMATIONS ───────────────────────────── */}
      <section
        id="apps"
        className="svc svc-ai mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12"
      >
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
      </section>

      {/* ── FULL DIAGNOSTIC ──────────────────────────────────────────────
          El primer paso para quien no sabe qué necesita. Tiene su propia
          página con lo que incluye y el pago. */}
      <section
        id="diagnostic"
        className="svc svc-diag mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-12"
      >
        <Reveal>
          <div className="svc-card p-7 sm:p-9">
            <div className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <span className="svc-tag"><Icono nombre="brujula" tamano={14} /> {t("diagnostic.kicker")}</span>
                <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{t("diagnostic.title")}</h2>
                <p className="mt-3 text-pretty text-judo-fog/70">{t("diagnostic.body")}</p>
              </div>
              <div className="text-center md:text-left">
                <p className="display-num text-5xl font-bold">{usd(PRECIO_DIAGNOSTICO)}</p>
                <p className="mt-2 text-sm text-judo-fog/60">{t("diagnostic.note", { days: DIAS_DIAGNOSTICO })}</p>
                <Link href="/diagnostic" className="svc-btn mt-5">
                  {t("diagnostic.cta")}&nbsp;→
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── PAID ADS (SET YOUR BUDGET) ───────────────────────────────────
          El presupuesto es del cliente y va directo a Meta o Google. Lo de
          Judo va dentro del plan mensual que sale del Full Diagnostic, por
          eso el botón lleva al diagnóstico y no a un pago. */}
      <section
        id="ads"
        className="svc svc-ads mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-20"
      >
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
                <Link href="/diagnostic" className="svc-btn mt-5">
                  {t("ads.cta")}&nbsp;→
                </Link>
                <Link
                  href="/contact"
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-judo-fog/75 underline decoration-[var(--svc-luz)]/40 underline-offset-4 transition hover:text-judo-fog"
                >
                  {t("ads.talk")}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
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
                <h3
                  className="text-sm font-bold"
                  style={{ color: "var(--svc-luz)" }}
                >
                  {diff.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-judo-fog/60">
                  {diff.description}
                </p>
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
