import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Icono from "@/components/Icono";
import BorradorForm from "@/components/BorradorForm";
import { sinPalabraSola as j } from "@/content/landings";
import { dictBorrador } from "@/content/borrador";
import { pageMetadata, SITE_URL, urlDe } from "@/lib/seo";
import "@/components/citas.css";

/**
 * Borrador gratis (/free-draft y /es/borrador-gratis; Junior, 21 dic 2026):
 * el camino de quien no tiene website (src/content/caminos.ts). Formulario
 * corto en la misma página (es corto: 4 campos obligatorios), sin pago. El
 * texto sale del servidor; JSON-LD con la oferta de $0 y las migas.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata("borrador", locale);
}

export default async function BorradorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const es = locale === "es";
  const t = dictBorrador(locale).pagina;
  const url = urlDe("borrador", locale);

  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: t.titulo,
        serviceType: es ? "Diseño de páginas web para negocios" : "Website design for small businesses",
        description: t.intro,
        url,
        inLanguage: es ? "es" : "en",
        availableLanguage: ["en", "es"],
        provider: { "@id": `${SITE_URL}/#business` },
        areaServed: [{ "@type": "Country", name: "United States" }],
        offers: { "@type": "Offer", name: t.kicker, price: "0", priceCurrency: "USD", url },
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

  const enlace =
    "inline-flex min-h-11 items-center text-sm font-semibold text-judo-fog/80 underline decoration-[var(--svc-luz)]/50 underline-offset-4 transition hover:text-judo-fog";

  return (
    <div className="judo-glow">
      <section className="svc svc-websites mx-auto max-w-3xl px-4 pt-12 pb-8 text-center sm:px-6 sm:pt-20">
        <span className="hero-in svc-tag">
          <Icono nombre="navegador" tamano={14} /> {t.kicker}
        </span>
        <h1 className="hero-in mt-5 text-4xl font-bold text-balance sm:text-5xl" style={{ animationDelay: "calc(var(--tiempo) * 1)" }}>
          {j(t.titulo)}
        </h1>
        <p
          className="hero-in mx-auto mt-4 max-w-xl text-lg leading-relaxed text-pretty text-judo-fog/75"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          {t.intro}
        </p>
        <ul
          className="hero-in mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
        >
          {t.confianza.map((c) => (
            <li key={c} className="svc-check">
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section className="svc svc-websites mx-auto max-w-3xl px-4 pb-12 sm:px-6">
        <div className="svc-card p-5 sm:p-8">
          <BorradorForm locale={locale} />
        </div>
      </section>

      <section className="svc svc-websites mx-auto max-w-3xl px-4 pb-10 sm:px-6">
        <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">{t.comoTitulo}</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {t.pasos.map((p, i) => (
            <li key={p} className="svc-card flex gap-3 p-5 text-sm leading-relaxed text-pretty text-judo-fog/80 sm:flex-col">
              <span className="display-num text-2xl font-bold" style={{ color: "var(--svc-luz)" }}>
                {i + 1}
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </section>

      <nav aria-label={t.otros} className="svc svc-websites mx-auto flex max-w-3xl flex-col items-center gap-1 px-4 pb-24 text-center sm:px-6">
        <p className="text-sm text-judo-fog/60">{t.otros}</p>
        <Link href="/diagnostic" className={enlace}>
          {t.otrosDiag}&nbsp;→
        </Link>
        <Link href="/booking-site" className={enlace}>
          {t.otrosCitas}&nbsp;→
        </Link>
      </nav>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
