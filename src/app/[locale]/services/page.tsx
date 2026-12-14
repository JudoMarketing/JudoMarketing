import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { use } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono, { type IconName } from "@/components/Icono";
import { pageMetadata } from "@/lib/seo";
import { LANDINGS, RUTA_LANDING } from "@/content/landings";
import {
  cuotaInicioTexto,
  DIAS_DIAGNOSTICO,
  pagoUnicoTexto,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRECIO_JUDITOADS,
  PRESUPUESTO_MINIMO_ANUNCIOS,
  usd,
} from "@/lib/pricing";

/**
 * Los servicios de Judo, en cajas (Junior, 14 de diciembre de 2026: «en los
 * servicios ponlos como en cajas… hazlos como servicios separados… haz los
 * fondos de las cajas negros para que sea fácil de leer»). Cuatro servicios
 * separados, cada uno con su precio y su botón:
 *
 * 1. Diagnóstico de $99, con la estrategia incluida → /diagnostic.
 * 2. JuditoADS, $40 al mes (vuelve a /services; cambia la del 25 nov). Los
 *    puntos salen solo de su página en vivo (/juditoads): no se le inventan
 *    funciones. Es otra app bajo el mismo dominio: <a> normal, sin el
 *    enrutado de idiomas, como en el Header.
 * 3. Websites y apps de teléfono: Esencial y Apps con precio (pricing.json),
 *    complejos a cotizar. «Empezar» lleva al pago de cada plan.
 * 4. Automatizaciones y agentes virtuales: sin precio, «Contáctanos para un
 *    estimado». Solo lo que Judo ya hace (el chat de este sitio, Juditos en
 *    WhatsApp, Instagram y Messenger, avisos por correo y por texto).
 *
 * Debajo, compacto: el SEO y los anuncios como parte de la estrategia (cada
 * uno con su página), las páginas por tipo de negocio y el FAQ con su
 * JSON-LD. Todo precio sale de src/lib/pricing.ts.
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

type FaqItem = { q: string; a: string };

/** Cambia cada {clave} del texto por su valor (todas las veces que salga). */
function rellenar(texto: string, valores: Record<string, string>): string {
  return Object.entries(valores).reduce((t, [k, v]) => t.split(`{${k}}`).join(v), texto);
}

/**
 * «Por tipo de negocio»: las páginas para buscadores (docs/PLAN-BUSCADORES.md)
 * y la de salud mental.
 */
const POR_NEGOCIO = [
  ...LANDINGS.map((l) => ({ href: RUTA_LANDING[l], etiqueta: l })),
  { href: "/mental-health" as const, etiqueta: "mentalHealth" as const },
];

/** «Así hacemos crecer tu negocio»: una línea por servicio y su página. */
const CRECER = [
  { clave: "seo", href: "/seo", icono: "buscar", clase: "svc-websites" },
  { clave: "google", href: "/google-ads", icono: "crecer", clase: "svc-ads" },
  { clave: "social", href: "/social-media-ads", icono: "mensaje", clase: "svc-ads" },
] as const;

/** El enlace discreto (la acción secundaria). */
const DISCRETO =
  "inline-flex min-h-11 items-center justify-center gap-1.5 text-base font-semibold text-[#c9c7d6] underline decoration-[var(--svc-luz)]/50 underline-offset-4 transition hover:text-white";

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

  const valores = {
    price: usd(PRECIO_DIAGNOSTICO),
    diagnostic: usd(PRECIO_DIAGNOSTICO),
    days: String(DIAS_DIAGNOSTICO),
    juditoads: usd(PRECIO_JUDITOADS),
    budget: usd(PRESUPUESTO_MINIMO_ANUNCIOS),
    essential: precioTexto("essential"),
    setup: cuotaInicioTexto("essential"),
    oneTime: pagoUnicoTexto("essential") ?? "",
    apps: precioTexto("apps"),
    appsOneTime: pagoUnicoTexto("apps") ?? "",
  };
  /** Un texto de messages con sus datos (los precios, de pricing.ts). */
  const r = (clave: string) => rellenar(t.raw(clave) as string, valores);
  const lista = (clave: string) => (t.raw(clave) as string[]).map((x) => rellenar(x, valores));

  const faqs = (t.raw("faq.items") as FaqItem[]).map((faq) => ({
    q: rellenar(faq.q, valores),
    a: rellenar(faq.a, valores),
  }));

  // JuditoADS tiene su página en español en /juditoads/es.
  const hrefJuditoAds = locale === "es" ? "/juditoads/es" : "/juditoads";

  /** Los puntos de una caja, con el visto de su color. */
  const puntos = (items: string[]) => (
    <ul className="mt-5 space-y-2.5">
      {items.map((item) => (
        <li key={item} className="svc-check svc-gris text-base leading-snug">
          {item}
        </li>
      ))}
    </ul>
  );

  /** La cabecera de una caja: icono, nombre y una línea. */
  const cabeza = (icono: IconName, nombre: string, linea: string) => (
    <div className="flex items-start gap-4">
      <span className="svc-icono" aria-hidden>
        <Icono nombre={icono} tamano={24} />
      </span>
      <div className="min-w-0">
        <h2 className="text-xl font-bold text-white sm:text-2xl">{nombre}</h2>
        <p className="svc-gris mt-1 text-base text-pretty">{linea}</p>
      </div>
    </div>
  );

  /** Una fila de precio de la caja de websites y apps. */
  const fila = (nombre: string, precio: string, detalle: string | null, accion: React.ReactNode) => (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
      <div className="min-w-0">
        <p className="font-semibold text-white">{nombre}</p>
        <p className="text-base" style={{ color: "var(--svc-luz)" }}>
          {precio}
        </p>
        {detalle && <p className="svc-gris text-base">{detalle}</p>}
      </div>
      {accion}
    </li>
  );

  const caja = "svc-card svc-caja flex h-full flex-col p-5 sm:p-7";

  return (
    <div className="judo-glow">
      {/* ── ENTRADA ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-8 text-center sm:px-6 sm:pt-20">
        <h1 className="hero-in text-4xl font-bold sm:text-6xl">{t("title")}</h1>
        <p
          className="hero-in mx-auto mt-4 max-w-2xl text-lg text-balance text-judo-fog/75"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {t("subtitle")}
        </p>
      </section>

      {/* ── LAS CUATRO CAJAS ─────────────────────────────────────────────
          Fondo negro y borde fino de su color (.svc-caja). 2x2 en la
          computadora, una columna en el teléfono. */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          {/* 1. Diagnóstico de $99, con la estrategia incluida */}
          <Reveal className="h-full">
            <article className={`svc svc-diag ${caja}`}>
              {cabeza("brujula", r("cajas.diag.name"), t("cajas.diag.tagline"))}
              <p className="mt-5">
                <span className="display-num text-5xl font-bold text-white">{usd(PRECIO_DIAGNOSTICO)}</span>{" "}
                <span className="text-base font-semibold" style={{ color: "var(--svc-luz)" }}>
                  {t("cajas.diag.priceNote")}
                </span>
              </p>
              <div className="flex-1">{puntos(lista("cajas.diag.features"))}</div>
              <div className="mt-6">
                <Link href="/diagnostic" className="svc-btn min-h-12">
                  {t("cajas.diag.cta")}&nbsp;→
                </Link>
              </div>
            </article>
          </Reveal>

          {/* 2. JuditoADS, $40 al mes */}
          <Reveal paso={1} className="h-full">
            <article className={`svc svc-ads ${caja}`}>
              {cabeza("crecer", t("cajas.ads.name"), t("cajas.ads.tagline"))}
              <p className="mt-5">
                <span className="display-num text-5xl font-bold text-white">{usd(PRECIO_JUDITOADS)}</span>
                <span className="text-lg font-semibold" style={{ color: "var(--svc-luz)" }}>
                  {t("perMonth")}
                </span>
                <span className="mt-1 block text-base font-semibold" style={{ color: "var(--svc-luz)" }}>
                  {t("cajas.ads.priceNote")}
                </span>
              </p>
              <div className="flex-1">
                {puntos(lista("cajas.ads.features"))}
                <p className="svc-gris mt-4 text-base text-pretty">{t("cajas.ads.note")}</p>
              </div>
              <div className="mt-6">
                {/* Otra app bajo el mismo dominio: <a> normal, sin prefijo de idioma */}
                <a href={hrefJuditoAds} className="svc-btn min-h-12">
                  {t("cajas.ads.cta")}&nbsp;→
                </a>
              </div>
            </article>
          </Reveal>

          {/* 3. Websites y apps de teléfono */}
          <Reveal paso={2} className="h-full">
            <article className={`svc svc-websites ${caja}`}>
              {cabeza("navegador", t("cajas.webs.name"), t("cajas.webs.tagline"))}
              <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                {fila(
                  t("cajas.webs.essential"),
                  rellenar(t.raw("cajas.webs.monthly") as string, {
                    price: precioTexto("essential"),
                    fee: cuotaInicioTexto("essential"),
                  }),
                  pagoUnicoTexto("essential")
                    ? rellenar(t.raw("cajas.webs.year") as string, { total: pagoUnicoTexto("essential")! })
                    : null,
                  <Link href={{ pathname: "/pay", query: { plan: "essential" } }} className="svc-btn-borde">
                    {t("cajas.webs.start")}&nbsp;→
                  </Link>,
                )}
                {fila(
                  t("cajas.webs.apps"),
                  rellenar(t.raw("cajas.webs.monthly") as string, {
                    price: precioTexto("apps"),
                    fee: cuotaInicioTexto("apps"),
                  }),
                  pagoUnicoTexto("apps")
                    ? rellenar(t.raw("cajas.webs.year") as string, { total: pagoUnicoTexto("apps")! })
                    : null,
                  <Link href={{ pathname: "/pay", query: { plan: "apps" } }} className="svc-btn-borde">
                    {t("cajas.webs.start")}&nbsp;→
                  </Link>,
                )}
                {fila(
                  t("cajas.webs.complex"),
                  t("cajas.webs.quoted"),
                  null,
                  <Link href={{ pathname: "/contact", hash: "agendar" }} className="svc-btn-borde">
                    {t("cajas.webs.quote")}&nbsp;→
                  </Link>,
                )}
              </ul>
              <div className="flex-1">
                {puntos(lista("cajas.webs.features"))}
                <p className="svc-gris mt-4 text-base">{t("cajas.webs.note")}</p>
              </div>
              <div className="mt-4">
                <Link href="/diagnostic" className={DISCRETO}>
                  {t("cajas.webs.diag")}&nbsp;→
                </Link>
              </div>
            </article>
          </Reveal>

          {/* 4. Automatizaciones y agentes virtuales: se cotizan */}
          <Reveal paso={3} className="h-full">
            <article className={`svc svc-ai ${caja}`}>
              {cabeza("mensaje", t("cajas.agents.name"), t("cajas.agents.tagline"))}
              <p className="display mt-5 text-2xl font-bold text-balance" style={{ color: "var(--svc-luz)" }}>
                {t("cajas.agents.price")}
              </p>
              <div className="flex-1">{puntos(lista("cajas.agents.features"))}</div>
              <div className="mt-6">
                <Link href="/contact" className="svc-btn min-h-12">
                  {t("cajas.agents.cta")}&nbsp;→
                </Link>
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      {/* ── ASÍ HACEMOS CRECER TU NEGOCIO ─────────────────────────────────
          El SEO y los anuncios van dentro de la estrategia del diagnóstico:
          una línea cada uno y su página. */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold text-balance">{t("crecer.title")}</h2>
          <p className="mx-auto mt-2 max-w-xl text-base text-pretty text-judo-fog/70">{t("crecer.sub")}</p>
        </Reveal>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {CRECER.map((s, i) => (
            <li key={s.clave}>
              <Reveal paso={i} className="h-full">
                <Link
                  href={s.href}
                  className={`svc ${s.clase} svc-card flex h-full items-start gap-4 p-5 transition`}
                >
                  <span className="svc-icono" aria-hidden>
                    <Icono nombre={s.icono} tamano={22} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{t(`crecer.${s.clave}.name`)}</span>
                    <span className="mt-1 block text-base text-pretty text-judo-fog/75">
                      {r(`crecer.${s.clave}.text`)}
                    </span>
                    <span className="mt-2 block text-sm font-semibold" style={{ color: "var(--svc-luz)" }}>
                      {t("crecer.more")}&nbsp;→
                    </span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>

        {/* Por tipo de negocio: las páginas para buscadores, discretas. */}
        <nav aria-label={tWebs("byIndustry")} className="mt-10 text-center">
          <p className="text-sm font-semibold tracking-wide text-judo-fog/60 uppercase">{tWebs("byIndustry")}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {POR_NEGOCIO.map(({ href, etiqueta }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-full border border-judo-lilac/25 px-4 text-sm text-judo-fog/80 transition hover:border-judo-lilac/60 hover:text-judo-fog"
                >
                  {etiqueta === "mentalHealth" ? tNav("mentalHealth") : tWebs(etiqueta)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* Preguntas frecuentes: contenido indexable + datos estructurados
          FAQPage para los resultados enriquecidos de Google */}
      <section className="mx-auto max-w-3xl px-4 pb-28 sm:px-6">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold">{t("faq.title")}</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {faqs.map((faq) => (
            <details key={faq.q} className="group rounded-2xl border border-judo-lilac/20 bg-judo-surface/80">
              {/* El toque es todo el renglón (44 px o más), no solo el texto */}
              <summary className="block min-h-11 cursor-pointer list-none px-5 py-4 font-semibold text-judo-fog transition group-open:text-judo-lilac">
                {faq.q}
              </summary>
              <p className="px-5 pb-4 text-base leading-relaxed text-judo-fog/80">{faq.a}</p>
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
