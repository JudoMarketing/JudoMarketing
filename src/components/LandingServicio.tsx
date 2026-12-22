import { Fragment } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import PortfolioGrid from "@/components/PortfolioGrid";
import Icono, { type IconName } from "@/components/Icono";
import TresCaminos from "@/components/TresCaminos";
import { dictCaminos } from "@/content/caminos";
import { AREA_INTERNACIONAL, RUTA_LANDING, sinPalabraSola as j, trabajosDe } from "@/content/landings";
import { COMUN, FICHAS, llenar, paginaDe, RUTA_SERVICIO, SERVICIOS, type Servicio } from "@/content/servicios";
import type { Ruta } from "@/content/categorias";
import { SITE_URL, urlDe } from "@/lib/seo";
import {
  cuotaInicio,
  cuotaInicioTexto,
  mesesGratisPagoUnico,
  pagoUnico,
  pagoUnicoTexto,
  precio,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRESUPUESTO_MINIMO_ANUNCIOS,
  usd,
} from "@/lib/pricing";

/**
 * Las seis páginas de servicio (/seo, /google-ads, /social-media-ads,
 * /growth-strategy, /app-development, /website-design y sus versiones en
 * español). Misma plantilla y mismo lenguaje visual que las páginas por tipo
 * de negocio (LandingNicho.tsx: clases .svc-*, Reveal, Icono, PortfolioGrid);
 * el texto vive en src/content/servicios.ts.
 *
 * Orden, según docs/POSICIONAMIENTO-JUDO.md (sección 3):
 * 1. arriba, qué hacemos y para quién, y el diagnóstico de $99 como acción
 *    principal (la videollamada, discreta, de segunda);
 * 2. la prueba: dos sitios reales del showcase, si la página la tiene;
 * 3. qué incluye, en listas cortas;
 * 4. lo que no prometemos (SEO y anuncios) y el precio o el presupuesto;
 * 5. cómo empezamos y el cierre con el diagnóstico;
 * 6. preguntas frecuentes (también en FAQPage) y las páginas hermanas.
 *
 * JSON-LD: Service (proveedor `/#business`, la entidad de JsonLd.tsx; área
 * EE. UU. y Latinoamérica), FAQPage y BreadcrumbList.
 */

const ICONO_PASO: IconName[] = ["brujula", "calendario", "crecer"];

/** La clave de cada página en src/lib/seo.ts (PATHS y COPY). */
const CLAVE_SEO = {
  seo: "seo",
  googleAds: "googleAds",
  socialAds: "socialAds",
  growth: "growth",
  appDevelopment: "appDevelopment",
  websiteDesign: "websiteDesign",
} as const satisfies Record<Servicio, string>;

export default function LandingServicio({ servicio, locale }: { servicio: Servicio; locale: string }) {
  const es = locale === "es";
  const ficha = FICHAS[servicio];
  const t = paginaDe(servicio, locale);
  const c = COMUN[es ? "es" : "en"];
  const url = urlDe(CLAVE_SEO[servicio], locale);
  const color = `svc-${ficha.familia}`;

  const faq = t.faq.map((f) => ({ q: llenar(f.q), a: llenar(f.a) }));
  const ejemplos = ficha.ejemplos ? trabajosDe(ficha.ejemplos) : [];
  const hermanas = SERVICIOS.filter((s) => s !== servicio);
  const cta = llenar(c.diagnosticCta);
  // Diseño de páginas web: el camino de venta son los tres caminos (Junior,
  // 21 dic 2026; src/content/caminos.ts), no «tres pasos con el diagnóstico».
  const esWeb = servicio === "websiteDesign";

  // El precio que se ve, si la página lo lleva: siempre de pricing.json.
  const oferta =
    ficha.precio === "essential" || ficha.precio === "apps"
      ? {
          "@type": "Offer",
          name: ficha.precio === "essential" ? c.essentialName : c.appsName,
          price: String(precio(ficha.precio)),
          priceCurrency: "USD",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: String(precio(ficha.precio)),
            priceCurrency: "USD",
            unitCode: "MON",
          },
          url,
        }
      : servicio === "growth"
        ? {
            "@type": "Offer",
            name: es ? "Diagnóstico de marketing digital" : "Full Diagnostic",
            price: String(PRECIO_DIAGNOSTICO),
            priceCurrency: "USD",
            url: urlDe("diagnostic", locale),
          }
        : undefined;

  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: t.nav,
        serviceType: t.serviceType,
        description: llenar(t.intro),
        url,
        inLanguage: es ? "es" : "en",
        availableLanguage: ["en", "es"],
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: AREA_INTERNACIONAL,
        ...(oferta ? { offers: oferta } : {}),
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
          { "@type": "ListItem", position: 1, name: c.home, item: urlDe("home", locale) },
          { "@type": "ListItem", position: 2, name: c.services, item: urlDe("services", locale) },
          { "@type": "ListItem", position: 3, name: t.nav, item: url },
        ],
      },
    ],
  };

  const enlaceDiscreto =
    "inline-flex min-h-11 items-center justify-center text-sm font-semibold text-judo-fog/75 underline decoration-[var(--svc-luz)]/40 underline-offset-4 transition hover:text-judo-fog";
  const pastilla =
    "inline-flex min-h-11 items-center rounded-full border border-judo-lilac/25 px-5 text-sm font-medium text-judo-fog/80 transition hover:border-judo-lilac/60 hover:text-judo-fog";

  return (
    <div className="judo-glow">
      {/* ── ENTRADA: qué hacemos, para quién, y el diagnóstico ─────────── */}
      <section className={`svc ${color} mx-auto max-w-5xl px-6 pt-20 pb-10 text-center`}>
        <span className="hero-in svc-tag">
          <Icono nombre={ficha.icono} tamano={14} /> {llenar(t.kicker)}
        </span>
        <h1
          className="hero-in mx-auto mt-5 max-w-4xl text-4xl font-bold text-balance sm:text-6xl"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {j(t.h1)}
        </h1>
        <p
          className="hero-in mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          {j(llenar(t.intro))}
        </p>
        <div
          className="hero-in mx-auto mt-8 flex max-w-md flex-col items-center gap-2 sm:max-w-none sm:flex-row sm:justify-center sm:gap-6"
          style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
        >
          <div className="w-full sm:w-80">
            {esWeb ? (
              <a href="#empezar" className="svc-btn">
                {dictCaminos(locale).irA}&nbsp;↓
              </a>
            ) : (
              <Link href="/diagnostic" className="svc-btn">
                {cta}&nbsp;→
              </Link>
            )}
          </div>
          <Link href={{ pathname: "/contact", hash: "agendar" }} className={enlaceDiscreto}>
            {c.callCta}
          </Link>
        </div>
        <ul
          className="hero-in mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-judo-fog/65"
          style={{ animationDelay: "calc(var(--tiempo) * 4)" }}
        >
          {t.trust.map((item) => (
            <li key={item} className="svc-check">
              {llenar(item)}
            </li>
          ))}
        </ul>
      </section>

      {esWeb && <TresCaminos locale={locale} />}

      {/* ── LAS FORMAS DE CONTRATAR (anuncios en redes: JuditoADS, lo
          hacemos por ti, y Google y SEO en la misma estrategia) ──────── */}
      {t.opciones && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="kicker">{t.opciones.kicker}</p>
            <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.opciones.title)}</h2>
          </Reveal>
          <ul className="mt-10 grid gap-6 lg:grid-cols-3 lg:items-stretch">
            {t.opciones.items.map((o, i) => {
              const href = es && o.hrefEs ? o.hrefEs : o.href;
              const boton = o.destacada ? "btn-primary" : "btn-secondary";
              return (
                <li key={o.nombre} className="h-full">
                  <Reveal paso={i} className="h-full">
                    <article className={`plan-auto ${o.destacada ? "plan-auto-si" : ""}`}>
                      <p className="text-xs font-semibold tracking-[0.14em] text-judo-fog/55 uppercase">{o.etiqueta}</p>
                      <h3 className="mt-2 text-xl font-semibold">{o.nombre}</h3>
                      {o.precio && (
                        <p className="mt-4 leading-none">
                          <span className="display-num text-4xl font-bold text-white">{llenar(o.precio)}</span>
                          <span className="ml-0.5 text-base font-semibold text-judo-lilac">{o.despues}</span>
                        </p>
                      )}
                      <p className="mt-3 text-sm leading-relaxed text-pretty text-judo-fog/60">{j(llenar(o.nota))}</p>
                      <ul className="mt-5 flex-1 space-y-2.5 border-t border-white/10 pt-5">
                        {o.puntos.map((x) => (
                          <li key={x} className="check-item text-base leading-snug text-judo-fog/80">
                            {j(llenar(x))}
                          </li>
                        ))}
                      </ul>
                      {o.externa ? (
                        <a href={href} className={`${boton} mt-6 w-full`}>
                          {llenar(o.cta)}
                        </a>
                      ) : (
                        <Link href={href as Ruta} className={`${boton} mt-6 w-full`}>
                          {llenar(o.cta)}
                        </Link>
                      )}
                    </article>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ── LA PRUEBA: sitios reales, en vivo ─────────────────────────── */}
      {t.examples && ejemplos.length > 0 && (
        <section id="ejemplos" className={`svc ${color} mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6`}>
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="svc-tag">
              <Icono nombre="externo" tamano={14} /> {c.examplesKicker}
            </span>
            <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.examples.title)}</h2>
            <p className="mt-3 text-pretty text-judo-fog/65">{j(t.examples.sub)}</p>
          </Reveal>
          <div className="mt-10">
            <PortfolioGrid trabajos={ejemplos} conFiltro={false} />
          </div>
          <p className="mt-6 text-center">
            <Link href="/showcase" className={enlaceDiscreto}>
              {c.seeShowcase}&nbsp;→
            </Link>
          </p>
        </section>
      )}

      {/* ── QUÉ INCLUYE ──────────────────────────────────────────────── */}
      <section className={`svc ${color} mx-auto max-w-6xl px-6 py-14`}>
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="check" tamano={14} /> {c.includedKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.includedTitle)}</h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.included.map((g, i) => (
            <Reveal key={g.title} paso={i} className="h-full">
              <div className={`svc svc-${g.familia ?? ficha.familia} svc-card h-full p-7`}>
                <h3 className="text-lg font-bold text-balance" style={{ color: "var(--svc-luz)" }}>
                  {j(g.title)}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {g.items.map((item) => (
                    <li key={item} className="svc-check text-sm text-judo-fog/80">
                      {j(llenar(item))}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        {t.honest && (
          <Reveal className="mx-auto mt-8 max-w-3xl">
            <p className="flex items-start gap-3 rounded-2xl border border-judo-lilac/20 bg-judo-surface/80 px-5 py-4 text-left text-sm leading-relaxed text-pretty text-judo-fog/80">
              <span className="mt-0.5 flex-none" style={{ color: "var(--svc-luz)" }}>
                <Icono nombre="escudo" tamano={18} />
              </span>
              <span>
                <strong className="font-semibold text-judo-fog">{c.honestKicker}.</strong> {t.honest}
              </span>
            </p>
          </Reveal>
        )}
      </section>

      {/* ── PRECIO O PRESUPUESTO (de pricing.json) ───────────────────── */}
      {t.price && ficha.precio && (
        <section className={`svc ${color} mx-auto max-w-6xl px-6 py-14`}>
          <Reveal>
            <div className="svc-card p-7 sm:p-9">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.3fr_1fr] md:items-center">
                <div>
                  <span className="svc-tag">
                    <Icono nombre={ficha.precio === "presupuesto" ? "barras" : ficha.icono} tamano={14} />{" "}
                    {ficha.precio === "presupuesto" ? c.budgetKicker : c.priceKicker}
                  </span>
                  <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.price.title)}</h2>
                  <p className="mt-3 text-pretty text-judo-fog/70">{j(llenar(t.price.sub))}</p>
                </div>
                <div className="text-center md:text-left">
                  {ficha.precio === "presupuesto" ? (
                    <>
                      <p className="mt-1">
                        <span className="align-top text-sm text-judo-fog/50">{c.from} </span>
                        <span className="display-num text-5xl font-bold">{usd(PRESUPUESTO_MINIMO_ANUNCIOS)}</span>
                        <span style={{ color: "var(--svc-luz)" }}>{c.perDay}</span>
                      </p>
                      <p className="mt-2 text-sm text-pretty text-judo-fog/60">
                        {c.budgetNote.replace("{platform}", ficha.plataforma ?? "")}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-judo-fog/70">
                        {ficha.precio === "essential" ? c.essentialName : c.appsName}
                      </p>
                      <p className="mt-1">
                        <span className="align-top text-sm text-judo-fog/50">{c.from} </span>
                        <span className="display-num text-5xl font-bold">{precioTexto(ficha.precio)}</span>
                        <span style={{ color: "var(--svc-luz)" }}>{c.perMonth}</span>
                      </p>
                      {cuotaInicio(ficha.precio) > 0 && (
                        <p className="mt-1 text-sm text-judo-fog/55">
                          {c.setupFee.replace("{fee}", cuotaInicioTexto(ficha.precio))}
                        </p>
                      )}
                      {pagoUnico(ficha.precio) && (
                        <p className="mt-2 text-sm font-medium text-pretty" style={{ color: "var(--svc-luz)" }}>
                          {c.oneTime
                            .replace("{total}", pagoUnicoTexto(ficha.precio)!)
                            .replace("{free}", String(mesesGratisPagoUnico(ficha.precio)))}
                        </p>
                      )}
                      {/* La garantía que ya existe (FAQ), junto al precio del website */}
                      {ficha.precio === "essential" && (
                        <p className="mt-3 text-sm font-semibold text-pretty text-judo-fog/75">{c.guarantee}</p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* ── CÓMO EMPEZAMOS y el diagnóstico ──────────────────────────── */}
      <section className="svc svc-diag mx-auto max-w-6xl px-6 py-14">
        {!esWeb && (
          <>
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="brujula" tamano={14} /> {c.stepsKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(c.stepsTitle)}</h2>
        </Reveal>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {c.steps.map((paso, i) => (
            <li key={paso.title} className="h-full">
              <Reveal paso={i} className="h-full">
              <div className="svc-card h-full p-7">
                <span className="flex items-center gap-3" style={{ color: "var(--svc-luz)" }}>
                  <span className="display-num text-3xl font-bold">{i + 1}</span>
                  <Icono nombre={ICONO_PASO[i]} tamano={20} />
                </span>
                <h3 className="mt-3 text-lg font-bold text-balance">{j(llenar(paso.title))}</h3>
                <p className="mt-2 text-sm leading-relaxed text-pretty text-judo-fog/75">{j(llenar(paso.text))}</p>
              </div>
              </Reveal>
            </li>
          ))}
        </ol>
          </>
        )}

        <Reveal className={esWeb ? "" : "mt-8"}>
          <div className="svc-card p-7 sm:p-9">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <span className="svc-tag">
                  <Icono nombre="flecha" tamano={14} /> {c.closeKicker}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(llenar(c.closeTitle))}</h2>
                <p className="mt-3 text-pretty text-judo-fog/70">{j(c.closeBody)}</p>
              </div>
              <div className="text-center md:text-left">
                <p className="display-num text-5xl font-bold">{usd(PRECIO_DIAGNOSTICO)}</p>
                {/* Cada parte de la nota entera en su línea: «Sin compromiso» nunca se parte */}
                <p className="mt-2 text-sm text-judo-fog/60">
                  {llenar(c.closeNote)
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
                  {cta}&nbsp;→
                </Link>
                <Link href={{ pathname: "/contact", hash: "agendar" }} className={`${enlaceDiscreto} mt-2 w-full`}>
                  {c.callCta}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── PREGUNTAS FRECUENTES (también en FAQPage) ────────────────── */}
      <section className="mx-auto max-w-3xl px-6 py-14">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold text-balance sm:text-4xl">{c.faqTitle}</h2>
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

      {/* ── LAS PÁGINAS HERMANAS ─────────────────────────────────────── */}
      <nav aria-label={c.moreTitle} className={`svc ${color} mx-auto max-w-3xl px-6 pb-24 text-center`}>
        <p className="text-sm font-semibold text-judo-fog/60">{c.moreTitle}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-3">
          {hermanas.map((s) => (
            <li key={s}>
              <Link href={RUTA_SERVICIO[s]} className={pastilla}>
                {paginaDe(s, locale).nav}
              </Link>
            </li>
          ))}
          {/* Las dos categorías de /services que no usan esta plantilla */}
          <li>
            <Link href="/diagnostic" className={pastilla}>
              {llenar(c.diagnostic)}
            </Link>
          </li>
          <li>
            <Link href="/automations" className={pastilla}>
              {c.automations}
            </Link>
          </li>
        </ul>
        {servicio === "websiteDesign" && (
          <>
            <p className="mt-8 text-sm font-semibold text-judo-fog/60">{c.byIndustry}</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-3">
              {(Object.keys(RUTA_LANDING) as (keyof typeof RUTA_LANDING)[]).map((l) => (
                <li key={l}>
                  <Link href={RUTA_LANDING[l]} className={pastilla}>
                    {c.industries[l]}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/mental-health" className={pastilla}>
                  {c.industries.mentalHealth}
                </Link>
              </li>
            </ul>
          </>
        )}
      </nav>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
