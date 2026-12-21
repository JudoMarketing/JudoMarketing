import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import PortfolioGrid from "@/components/PortfolioGrid";
import Icono from "@/components/Icono";
import { sinPalabraSola as j, trabajosDe } from "@/content/landings";
import { dictCitas } from "@/content/citas";
import JuditoDemo from "@/components/JuditoDemo";
import { dictJuditos } from "@/content/juditos";
import { RUTA_SERVICIO } from "@/content/servicios";
import { PLAN_CITAS } from "@/lib/pricing";
import { pageMetadata, SITE_URL, urlDe } from "@/lib/seo";
import "@/components/citas.css";

/**
 * Plan Citas (Junior, 19 de diciembre de 2026; docs/CITAS.md): website de
 * citas con diseño $0 y hosting $60/mes. /es/citas (el video lleva a
 * judomarketing.net/citas, que redirige aquí) y /booking-site en inglés.
 *
 * Una sola oferta y un solo botón (el mismo arriba y al final), que lleva al
 * cuestionario en su propia página (/citas/pedido): un formulario largo no va
 * dentro de la página de ventas (CEREBRO, regla 41). Todo el texto sale del
 * servidor; los precios, de pricing.json; los ejemplos, de los sitios reales
 * de src/content/landings.ts. JSON-LD: Service con sus tres ofertas, FAQPage
 * y migas.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata("citas", locale);
}

// Un idioma por vista (CEREBRO, regla 5): las iniciales de los días van en el de la página.
const INICIALES = { es: ["L", "M", "M", "J", "V", "S", "D"], en: ["M", "T", "W", "T", "F", "S", "S"] };
const SEMANAS = [
  ["14", "15", "16", "17", "18", "19", "20"],
  ["21", "22", "23", "24", "25", "26", "27"],
];

export default async function CitasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const es = locale === "es";
  const t = dictCitas(locale).landing;
  const url = urlDe("citas", locale);
  const ejemplos = trabajosDe(["johan", "denali"]);
  const judito = dictJuditos(locale).complemento;

  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: `${t.kicker}: ${t.titulo}`,
        serviceType: es ? "Diseño de página web con sistema de citas" : "Booking website design",
        description: `${t.precio}. ${t.intro}`,
        url,
        inLanguage: es ? "es" : "en",
        availableLanguage: ["en", "es"],
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: [{ "@type": "Country", name: "United States" }],
        offers: [
          {
            "@type": "Offer",
            name: es ? "Diseño del website de citas" : "Booking website design",
            price: "0",
            priceCurrency: "USD",
            url,
          },
          {
            "@type": "Offer",
            name: es ? "Hosting mensual del Plan Citas" : "Booking Plan monthly hosting",
            price: String(PLAN_CITAS.mensual),
            priceCurrency: "USD",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: String(PLAN_CITAS.mensual),
              priceCurrency: "USD",
              unitCode: "MON",
            },
            url,
          },
          {
            "@type": "Offer",
            name: es ? "Dominio y puesta en marcha (pago único, solo sin dominio)" : "Domain and setup (one time, only without a domain)",
            price: String(PLAN_CITAS.dominio),
            priceCurrency: "USD",
            url,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: es ? "Inicio" : "Home", item: urlDe("home", locale) },
          { "@type": "ListItem", position: 2, name: t.kicker, item: url },
        ],
      },
    ],
  };

  const Boton = () => (
    <Link href="/booking-site/order" className="svc-btn min-h-12 text-lg">
      {t.cta}&nbsp;→
    </Link>
  );

  return (
    <div className="judo-glow">
      {/* ── LA OFERTA ────────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="text-center lg:text-left">
            <span className="hero-in svc-tag">
              <Icono nombre="calendario" tamano={14} /> {t.kicker}
            </span>
            <h1
              className="hero-in mt-5 text-4xl font-bold text-balance sm:text-6xl"
              style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
            >
              {j(t.titulo)}
            </h1>
            <p
              className="hero-in mt-4 text-2xl font-semibold text-balance sm:text-3xl"
              style={{ animationDelay: "calc(var(--tiempo) * 2)", color: "var(--svc-luz)" }}
            >
              {t.precio}
            </p>
            <p
              className="hero-in mx-auto mt-5 max-w-xl text-lg leading-relaxed text-pretty text-judo-fog/75 lg:mx-0"
              style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
            >
              {t.intro}
            </p>
            <div
              className="hero-in mx-auto mt-8 max-w-md lg:mx-0"
              style={{ animationDelay: "calc(var(--tiempo) * 4)" }}
            >
              <Boton />
              <p className="mt-3 text-sm text-pretty text-judo-fog/60">{t.ctaNota}</p>
            </div>
            <ul
              className="hero-in mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-judo-fog/70 lg:justify-start"
              style={{ animationDelay: "calc(var(--tiempo) * 5)" }}
            >
              {t.confianza.map((c) => (
                <li key={c} className="svc-check">
                  {c}
                </li>
              ))}
            </ul>
          </div>

          {/* La reserva en el teléfono y el texto de 1 hora antes. Dibujo
              decorativo: lo que dice ya está en el texto de al lado. */}
          <div className="hero-in px-4 pb-24" style={{ animationDelay: "calc(var(--tiempo) * 3)" }} aria-hidden>
            <div className="citas-tel">
              <div className="citas-tel-pantalla">
                <div className="citas-tel-isla" />
                <p className="text-xs font-semibold tracking-wide text-[#7b2dff] uppercase">{es ? "Reserva tu cita" : "Book your visit"}</p>
                <p className="mt-1 text-base font-bold">{es ? "Corte y barba · 45 min" : "Cut and beard · 45 min"}</p>
                <div className="citas-mes mt-3">
                  {[INICIALES[es ? "es" : "en"], ...SEMANAS].map((fila, i) =>
                    fila.map((d, k) => (
                      <span key={`${i}-${k}`} className={i === 2 && k === 3 ? "es-hoy" : i > 0 && (k === 1 || k === 4 || k === 5) ? "libre" : ""}>
                        {d}
                      </span>
                    ))
                  )}
                </div>
                <div className="citas-horas">
                  <span>10:00</span>
                  <span className="elegida">11:30</span>
                  <span>2:00</span>
                </div>
                <div className="citas-reservar">{es ? "Reservar" : "Book"}</div>
              </div>
              <div className="citas-burbuja">
                <Icono nombre="mensaje" tamano={18} className="mt-0.5 shrink-0 text-[#b98cff]" />
                <span>
                  <b>{es ? "Texto · 1 hora antes" : "Text · 1 hour before"}</b>
                  {es ? "Te esperamos hoy a las 11:30. Responde C para confirmar." : "See you today at 11:30. Reply C to confirm."}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="flecha" tamano={14} /> {t.comoKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.comoTitulo)}</h2>
        </Reveal>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.pasos.map((p, i) => (
            <Reveal key={p.titulo} paso={i} className="h-full">
              <li className="svc-card flex h-full flex-col gap-4 p-6">
                <div className="flex items-center gap-3">
                  <span className="citas-num">
                    <Icono nombre={p.icono} tamano={20} />
                  </span>
                  <span className="text-sm font-bold text-judo-fog/50">{i + 1}</span>
                </div>
                <h3 className="text-lg font-bold text-balance">{p.titulo}</h3>
                <p className="text-sm leading-relaxed text-pretty text-judo-fog/75">{p.texto}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── EL PRECIO ────────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <Reveal>
          <div className="svc-card p-6 sm:p-10">
            <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
              <div className="text-center md:text-left">
                <span className="svc-tag">
                  <Icono nombre="check" tamano={14} /> {t.precioKicker}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.precioTitulo)}</h2>
                <p className="citas-cero mt-6 text-7xl sm:text-8xl">$0</p>
                <p className="mt-2 text-sm font-semibold text-judo-fog/70">{es ? "de diseño" : "for the design"}</p>
              </div>
              <div>
                <dl className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-judo-black/40">
                  {t.filas.map((f) => (
                    <div key={f.que} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4">
                      <dt className="font-semibold">{f.que}</dt>
                      <dd className="text-xl font-bold" style={{ color: "var(--svc-luz)" }}>
                        {f.cuanto}
                      </dd>
                      <dd className="w-full text-sm text-pretty text-judo-fog/60">{f.nota}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-sm text-pretty text-judo-fog/70">{t.hoy}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── QUÉ INCLUYE ──────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="navegador" tamano={14} /> {t.incluyeKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.incluyeTitulo)}</h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.incluye.map((g, i) => (
            <Reveal key={g.titulo} paso={i} className="h-full">
              <div className="svc-card h-full p-6 sm:p-7">
                <h3 className="text-lg font-bold" style={{ color: "var(--svc-luz)" }}>
                  {g.titulo}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {g.items.map((item) => (
                    <li key={item} className="svc-check text-sm text-judo-fog/80">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-pretty text-judo-fog/60">
          {t.noIncluye}{" "}
          <Link href={RUTA_SERVICIO.websiteDesign} className="font-semibold text-judo-fog/80 underline underline-offset-4 hover:text-judo-fog">
            {t.noIncluyeEnlace}
          </Link>
        </p>
      </section>

      {/* ── COMPLEMENTO: un Judito que contesta y agenda (21 dic 2026) ──
          Aparte del Plan Citas, con su precio y la promesa de los 3 días
          hábiles. La demo es un ejemplo rotulado (JuditoDemo). Juditos es
          otra app bajo el mismo dominio: <a> normal, sin prefijo. */}
      <section className="svc svc-ai mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <Reveal>
          <div className="svc-card p-6 sm:p-10">
            <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
              <div className="text-center md:text-left">
                <span className="svc-tag">
                  <Icono nombre="mensaje" tamano={14} /> {judito.kicker}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(judito.titulo)}</h2>
                <p className="mt-3 text-2xl font-bold" style={{ color: "var(--svc-luz)" }}>
                  {judito.precio}
                </p>
                <p className="mt-4 text-pretty text-judo-fog/75">{judito.texto}</p>
                <p className="mt-3 text-sm font-semibold text-pretty text-judo-fog/80">{judito.promesa}</p>
                <div className="mx-auto mt-6 max-w-sm md:mx-0">
                  <a href="/juditos" className="svc-btn min-h-12">
                    {judito.cta}&nbsp;→
                  </a>
                </div>
              </div>
              <JuditoDemo locale={locale} />
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── LA PRUEBA: sitios de citas reales ────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="svc-tag">
            <Icono nombre="externo" tamano={14} /> {t.ejemplosKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.ejemplosTitulo)}</h2>
          <p className="mt-3 text-pretty text-judo-fog/65">{t.ejemplosSub}</p>
        </Reveal>
        <div className="mt-10">
          <PortfolioGrid trabajos={ejemplos} conFiltro={false} />
        </div>
      </section>

      {/* ── POR QUÉ $0 ───────────────────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <Reveal>
          <span className="svc-tag">
            <Icono nombre="pin" tamano={14} /> {t.porqueKicker}
          </span>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{j(t.porqueTitulo)}</h2>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-judo-fog/75">{t.porqueTexto}</p>
        </Reveal>
      </section>

      {/* ── PREGUNTAS (también en FAQPage) ───────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold text-balance sm:text-4xl">{t.faqTitulo}</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {t.faq.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-judo-lilac/20 bg-judo-surface/80 px-5 py-1.5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center py-1.5 font-semibold text-pretty text-judo-fog transition group-open:text-judo-lilac">
                {j(f.q)}
              </summary>
              <p className="mt-1 pb-3 text-sm leading-relaxed text-pretty text-judo-fog/75">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── EL MISMO BOTÓN, AL FINAL ─────────────────────────────────── */}
      <section className="svc svc-websites mx-auto max-w-3xl px-4 pt-4 pb-24 text-center sm:px-6">
        <Reveal>
          <div className="svc-card p-6 sm:p-10">
            <h2 className="text-3xl font-bold text-balance sm:text-4xl">{j(t.cierreTitulo)}</h2>
            <p className="mx-auto mt-3 max-w-xl text-pretty text-judo-fog/70">{t.cierreTexto}</p>
            <div className="mx-auto mt-6 max-w-md">
              <Boton />
            </div>
          </div>
        </Reveal>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
