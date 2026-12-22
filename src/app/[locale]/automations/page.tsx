import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono from "@/components/Icono";
import JuditoDemo from "@/components/JuditoDemo";
import { pageMetadata, SITE_URL, urlDe } from "@/lib/seo";
import { AREA_INTERNACIONAL } from "@/content/landings";
import { dictAutomatizaciones } from "@/content/automatizaciones";
import { FUENTE_RECEPCIONISTA } from "@/content/juditos";
import { JUDITOS } from "@/lib/pricing";

/**
 * Automatizaciones y agentes virtuales (/automations y /es/automatizaciones):
 * la quinta categoría de /services (Junior, 22 de diciembre de 2026). Explica
 * qué hace el chat de un Judito, en qué canales, los tres planes con sus
 * conversaciones e instalación, cómo empieza, la demo del chat y las
 * automatizaciones a la medida. El texto vive en
 * src/content/automatizaciones.ts y los números en pricing.json.
 *
 * Los planes se contratan en /juditos, que es otra app bajo el mismo dominio:
 * <a> normal, sin el enrutado de idiomas (como en el Header).
 *
 * JSON-LD: Service con los tres planes como Offer, FAQPage y BreadcrumbList.
 */

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata("automations", locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = dictAutomatizaciones(locale);
  const es = locale === "es";
  const url = urlDe("automations", locale);
  const juditos = "/juditos";

  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: t.nav,
        serviceType: t.serviceType,
        description: t.intro,
        url,
        inLanguage: es ? "es" : "en",
        availableLanguage: ["en", "es"],
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: AREA_INTERNACIONAL,
        offers: t.planes.map((p) => ({
          "@type": "Offer",
          name: `Juditos ${p.nombre}`,
          description: `${p.conversaciones} · ${p.canales}`,
          price: String(JUDITOS.planes[p.clave].precio),
          priceCurrency: "USD",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: String(JUDITOS.planes[p.clave].precio),
            priceCurrency: "USD",
            unitCode: "MON",
          },
          url: `${SITE_URL}${juditos}`,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: t.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t.home, item: urlDe("home", locale) },
          { "@type": "ListItem", position: 2, name: t.servicios, item: urlDe("services", locale) },
          { "@type": "ListItem", position: 3, name: t.nav, item: url },
        ],
      },
    ],
  };

  const discreto =
    "inline-flex min-h-11 items-center justify-center text-sm font-semibold text-judo-fog/70 underline decoration-judo-lilac/40 underline-offset-4 transition hover:text-judo-fog";

  return (
    <div className="judo-glow">
      {/* ── ENTRADA: la promesa y, al lado, la demo del chat ──────────── */}
      <section className="mx-auto grid max-w-6xl gap-12 px-4 pt-14 pb-16 sm:px-6 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16">
        <div>
          <p className="hero-in kicker">{t.kicker}</p>
          <h1
            className="hero-in mt-4 text-4xl font-bold text-balance sm:text-6xl"
            style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
          >
            {t.h1}
          </h1>
          <p
            className="hero-in mt-5 max-w-xl text-lg leading-relaxed text-pretty text-judo-fog/70"
            style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
          >
            {t.intro}
          </p>
          <div
            className="hero-in mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6"
            style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
          >
            <a href="#planes" className="btn-primary">
              {t.ctaPlanes}&nbsp;↓
            </a>
            <Link href={{ pathname: "/contact", hash: "agendar" }} className={discreto}>
              {t.ctaLlamada}
            </Link>
          </div>
          <ul
            className="hero-in mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-judo-fog/60"
            style={{ animationDelay: "calc(var(--tiempo) * 4)" }}
          >
            {t.confianza.map((c) => (
              <li key={c} className="check-item">
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div id="demo" className="scroll-mt-24">
          <JuditoDemo locale={locale} />
        </div>
      </section>

      {/* ── QUÉ HACE EL CHAT ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal className="max-w-2xl">
          <p className="kicker">{t.chatKicker}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t.chatTitulo}</h2>
          <p className="mt-3 text-base leading-relaxed text-pretty text-judo-fog/65">{t.chatSub}</p>
        </Reveal>
        <ul className="mt-12 grid gap-x-10 gap-y-10 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-3">
          {t.capacidades.map((c, i) => (
            <li key={c.titulo}>
              <Reveal paso={i % 3}>
                <div className="flex items-start gap-4">
                  <span className="cat-icono flex-none" aria-hidden>
                    <Icono nombre={c.icono} tamano={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold">{c.titulo}</h3>
                    <p className="mt-1.5 text-base leading-relaxed text-pretty text-judo-fog/65">{c.texto}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      {/* ── CANALES ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Reveal>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div>
                <p className="kicker">{t.canalesKicker}</p>
                <h2 className="mt-4 text-3xl font-bold text-balance">{t.canalesTitulo}</h2>
                <p className="mt-3 text-base leading-relaxed text-pretty text-judo-fog/65">{t.canalesNota}</p>
              </div>
              <ul className="grid grid-cols-2 gap-3">
                {t.canales.map((c) => (
                  <li
                    key={c}
                    className="flex min-h-16 items-center justify-center rounded-xl border border-white/10 bg-judo-black/60 px-3 text-center text-base font-semibold"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── PLANES ───────────────────────────────────────────────────── */}
      <section id="planes" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
        <Reveal className="max-w-2xl">
          <p className="kicker">{t.planesKicker}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t.planesTitulo}</h2>
          <p className="mt-3 text-base leading-relaxed text-pretty text-judo-fog/65">{t.planesSub}</p>
        </Reveal>
        <ul className="mt-12 grid gap-6 lg:grid-cols-3 lg:items-stretch">
          {t.planes.map((p, i) => (
            <li key={p.clave} className="h-full">
              <Reveal paso={i} className="h-full">
                <article className={`plan-auto ${p.recomendado ? "plan-auto-si" : ""}`}>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold">{p.nombre}</h3>
                    {p.recomendado && <span className="plan-sello">{p.recomendado}</span>}
                  </div>
                  <p className="mt-5 leading-none">
                    <span className="display-num text-5xl font-bold text-white">{p.precio}</span>
                    <span className="ml-0.5 text-base font-semibold text-judo-lilac">{t.porMes}</span>
                  </p>
                  <p className="mt-4 text-base font-semibold text-judo-fog">{p.conversaciones}</p>
                  <p className="mt-1 text-sm leading-snug text-pretty text-judo-fog/60">{p.canales}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 border-t border-white/10 pt-6">
                    {p.incluye.map((x) => (
                      <li key={x} className="check-item text-base leading-snug text-judo-fog/80">
                        {x}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 text-sm text-pretty text-judo-fog/55">{p.instalacion}</p>
                  <a href={juditos} className={`mt-5 ${p.recomendado ? "btn-primary" : "btn-secondary"} w-full`}>
                    {t.ctaPlan}
                  </a>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal>
          <div className="mt-10 max-w-3xl space-y-2">
            <p className="text-lg font-semibold text-pretty text-judo-fog">{t.promesa}</p>
            <p className="text-base leading-relaxed text-pretty text-judo-fog/65">{t.extras}</p>
            <p className="text-sm text-pretty text-judo-fog/50">
              {t.comparacion}{" "}
              <a
                href={FUENTE_RECEPCIONISTA}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-judo-fog"
              >
                {t.fuente}
              </a>
            </p>
          </div>
        </Reveal>
      </section>

      {/* ── CÓMO EMPIEZA ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal className="max-w-2xl">
          <p className="kicker">{t.pasosKicker}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t.pasosTitulo}</h2>
        </Reveal>
        <ol className="mt-12 grid gap-8 border-t border-white/10 pt-10 md:grid-cols-3 md:gap-10">
          {t.pasos.map((p, i) => (
            <li key={p.titulo}>
              <Reveal paso={i}>
                <span className="display-num text-sm font-semibold tracking-[0.08em] text-judo-lilac">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-xl font-semibold">{p.titulo}</h3>
                <p className="mt-2 text-base leading-relaxed text-pretty text-judo-fog/65">{p.texto}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* ── AUTOMATIZACIONES A LA MEDIDA ─────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Reveal>
          <div className="grid gap-8 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <p className="kicker">{t.otrasKicker}</p>
              <h2 className="mt-4 text-3xl font-bold text-balance">{t.otrasTitulo}</h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-judo-fog/65">{t.otrasTexto}</p>
              <Link href={{ pathname: "/contact", hash: "agendar" }} className="btn-secondary mt-6 w-full sm:w-auto">
                {t.otrasCta}
              </Link>
            </div>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {t.otras.map((x) => (
                <li key={x} className="check-item py-4 text-base text-judo-fog/85">
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* ── PREGUNTAS FRECUENTES (también en FAQPage) ────────────────── */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <Reveal>
          <h2 className="text-3xl font-bold text-balance sm:text-4xl lg:sticky lg:top-28">{t.faqTitulo}</h2>
        </Reveal>
        <div className="divide-y divide-white/10 border-y border-white/10">
          {t.faq.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-judo-fog transition group-open:text-judo-lilac">
                <span>{f.q}</span>
                <span aria-hidden className="flex-none text-xl leading-none text-judo-fog/40 transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-5 text-base leading-relaxed text-pretty text-judo-fog/75">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CIERRE ───────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 pt-4 pb-28 text-center sm:px-6">
        <Reveal>
          <h2 className="text-3xl font-bold text-balance sm:text-4xl">{t.cierreTitulo}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-pretty text-judo-fog/70">{t.cierreTexto}</p>
          <div className="mx-auto mt-8 max-w-sm">
            <a href={juditos} className="btn-primary w-full">
              {t.cierreCta}&nbsp;→
            </a>
          </div>
          <p className="mt-4">
            <Link href="/diagnostic" className={discreto}>
              {t.cierreDiag}
            </Link>
          </p>
        </Reveal>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
