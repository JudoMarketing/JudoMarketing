import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { use } from "react";
import { getPathname, Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono from "@/components/Icono";
import { pageMetadata, SITE_URL, urlDe } from "@/lib/seo";
import { LANDINGS, RUTA_LANDING } from "@/content/landings";
import { dictCategorias, ICONO_CATEGORIA, type Enlace } from "@/content/categorias";
import {
  cuotaInicioTexto,
  DIAS_DIAGNOSTICO,
  pagoUnicoTexto,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRECIO_JUDITOADS,
  JUDITOS,
  PLAN_CITAS,
  PRESUPUESTO_MINIMO_ANUNCIOS,
  usd,
} from "@/lib/pricing";

/**
 * Los servicios de Judo en cinco categorías (Junior, 22 de diciembre de
 * 2026): «En los servicios divídelos por: app development, websites,
 * diagnostics, ads in social media, automations and virtual agents. Y cuando
 * elijan cada uno de esa categoría háblales más y acláreles los servicios».
 * Cambia la de las cuatro cajas de colores del 14 dic: «estos colores le
 * quitan seriedad al website… somos una agencia de marketing cara y
 * profesional».
 *
 * Un índice editorial, no un arcoíris: cada categoría es un renglón con su
 * número, su icono, qué resuelve en una línea, su precio de entrada y el
 * enlace a su página, que es la que explica. Un solo color (el morado de la
 * casa) y la jerarquía la llevan el tamaño y el peso de la letra.
 *
 * El texto de las categorías vive en src/content/categorias.ts; el FAQ, en
 * messages («services.faq»). Todo precio sale de src/lib/pricing.ts.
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

/** «Por tipo de negocio»: las páginas para buscadores y la de salud mental. */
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
  const c = dictCategorias(locale);

  const valores = {
    diagnostic: usd(PRECIO_DIAGNOSTICO),
    days: String(DIAS_DIAGNOSTICO),
    juditoads: usd(PRECIO_JUDITOADS),
    budget: usd(PRESUPUESTO_MINIMO_ANUNCIOS),
    essential: precioTexto("essential"),
    setup: cuotaInicioTexto("essential"),
    oneTime: pagoUnicoTexto("essential") ?? "",
    apps: precioTexto("apps"),
    appsSetup: cuotaInicioTexto("apps"),
    appsOneTime: pagoUnicoTexto("apps") ?? "",
    citas: usd(PLAN_CITAS.mensual),
    juditosAnswer: usd(JUDITOS.planes.contesta.precio),
    juditosBook: usd(JUDITOS.planes.agenda.precio),
    juditosPro: usd(JUDITOS.planes.pro.precio),
    convAnswer: JUDITOS.planes.contesta.conversaciones.toLocaleString("en-US"),
    convBook: JUDITOS.planes.agenda.conversaciones.toLocaleString("en-US"),
    convPro: JUDITOS.planes.pro.conversaciones.toLocaleString("en-US"),
    juditosDays: String(JUDITOS.diasHabiles),
  };

  const faqs = (t.raw("faq.items") as FaqItem[]).map((faq) => ({
    q: rellenar(faq.q, valores),
    a: rellenar(faq.a, valores),
  }));

  /** Un enlace chico de «dentro de la categoría»: interno con next-intl, o la app hermana con <a>. */
  const enlaceChico = (e: Enlace) => {
    const clase =
      "inline-flex min-h-11 items-center text-sm font-medium text-judo-fog/60 underline decoration-white/15 underline-offset-4 transition hover:text-judo-fog hover:decoration-judo-lilac";
    return e.externa ? (
      <a href={e.href} className={clase}>
        {e.texto}
      </a>
    ) : (
      <Link href={e.href} className={clase}>
        {e.texto}
      </Link>
    );
  };

  /** ItemList: las cinco categorías y su página, para buscadores y la IA. */
  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "@id": `${urlDe("services", locale)}#categorias`,
        name: c.indice,
        itemListElement: c.categorias.map((cat, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: cat.nombre,
          description: cat.linea,
          url: `${SITE_URL}${getPathname({ href: cat.href, locale })}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };

  return (
    <div className="judo-glow">
      {/* ── ENTRADA ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-10 sm:px-6 sm:pt-24 sm:pb-14">
        <p className="hero-in kicker">{c.kicker}</p>
        <h1
          className="hero-in mt-4 max-w-4xl text-4xl font-bold text-balance sm:text-6xl"
          style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
        >
          {c.titulo}
        </h1>
        <p
          className="hero-in mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-judo-fog/70"
          style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
        >
          {c.sub}
        </p>
      </section>

      {/* ── LAS CINCO CATEGORÍAS ─────────────────────────────────────────
          Un renglón por categoría, separados por una línea fina. En la
          computadora: número · nombre y línea · precio · botón. En el
          teléfono se apilan, con el botón a lo ancho. */}
      <section aria-label={c.indice} className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <ol className="cat-indice">
          {c.categorias.map((cat, i) => (
            <li key={cat.clave}>
              <Reveal paso={Math.min(i, 3)}>
                <article className="cat-fila">
                  <div className="cat-num" aria-hidden>
                    <span className="display-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="cat-icono">
                      <Icono nombre={ICONO_CATEGORIA[cat.clave]} tamano={22} />
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-2xl font-semibold text-balance text-white sm:text-3xl">
                      <Link href={cat.href} className="transition hover:text-judo-lilac">
                        {cat.nombre}
                      </Link>
                    </h2>
                    <p className="mt-2 max-w-xl text-base leading-relaxed text-pretty text-judo-fog/70">{cat.linea}</p>
                    {cat.enlaces.length > 0 && (
                      <p className="mt-2 flex flex-wrap items-center gap-x-5">
                        <span className="text-xs font-semibold tracking-[0.14em] text-judo-fog/40 uppercase">{c.dentro}</span>
                        {cat.enlaces.map((e) => (
                          <span key={e.href}>{enlaceChico(e)}</span>
                        ))}
                      </p>
                    )}
                  </div>

                  <div className="cat-precio">
                    <p className="text-xs font-semibold tracking-[0.14em] text-judo-fog/50 uppercase">{cat.antes}</p>
                    <p className="mt-1 leading-none whitespace-nowrap">
                      {/* Los rangos ($60–$250) van un punto más chicos para caber en una línea */}
                      <span className={`display-num font-bold text-white ${cat.cifra.length > 6 ? "text-[1.95rem]" : "text-4xl"}`}>{cat.cifra}</span>
                      {cat.despues && <span className="ml-0.5 text-base font-semibold text-judo-lilac">{cat.despues}</span>}
                    </p>
                    <p className="mt-2 text-sm leading-snug text-pretty text-judo-fog/55">{cat.nota}</p>
                  </div>

                  <div className="cat-accion">
                    <Link href={cat.href} className="cat-btn" aria-label={cat.cta}>
                      <span className="cat-btn-texto">{cat.cta}</span>
                      <Icono nombre="flecha" tamano={20} />
                    </Link>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>

        {/* ¿No sabes por dónde empezar? El diagnóstico, discreto, al final */}
        <Reveal>
          <div className="mt-14 flex flex-col gap-5 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold text-balance">{c.dudaTitulo}</h2>
              <p className="mt-2 text-base leading-relaxed text-pretty text-judo-fog/70">{c.dudaTexto}</p>
            </div>
            <div className="flex flex-col items-stretch gap-1 sm:items-center md:items-end">
              <Link href="/diagnostic" className="btn-primary whitespace-nowrap">
                {c.dudaCta}&nbsp;→
              </Link>
              <Link
                href={{ pathname: "/contact", hash: "agendar" }}
                className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-judo-fog/70 underline decoration-judo-lilac/40 underline-offset-4 transition hover:text-judo-fog"
              >
                {c.llamada}
              </Link>
            </div>
          </div>
        </Reveal>

        {/* Por tipo de negocio: las páginas para buscadores, discretas. */}
        <nav aria-label={tWebs("byIndustry")} className="mt-14">
          <p className="kicker">{tWebs("byIndustry")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {POR_NEGOCIO.map(({ href, etiqueta }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-full border border-white/12 px-4 text-sm text-judo-fog/75 transition hover:border-judo-lilac/60 hover:text-judo-fog"
                >
                  {etiqueta === "mentalHealth" ? tNav("mentalHealth") : tWebs(etiqueta)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* Preguntas frecuentes: contenido indexable + FAQPage */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-28 sm:px-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <Reveal>
          <h2 className="text-3xl font-bold text-balance lg:sticky lg:top-28">{t("faq.title")}</h2>
        </Reveal>
        <div className="divide-y divide-white/10 border-y border-white/10">
          {faqs.map((faq) => (
            <details key={faq.q} className="group">
              {/* El toque es todo el renglón (44 px o más), no solo el texto */}
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-judo-fog transition group-open:text-judo-lilac">
                <span>{faq.q}</span>
                <span aria-hidden className="flex-none text-xl leading-none text-judo-fog/40 transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-5 text-base leading-relaxed text-pretty text-judo-fog/75">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
    </div>
  );
}
