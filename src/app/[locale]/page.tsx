import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono, { type IconName } from "@/components/Icono";
import ShowDeWebsites from "@/components/ShowDeWebsites";
import ResenasComunidad from "@/components/ResenasComunidad";
import { PERFIL_GOOGLE } from "@/components/SocialLinks";
import ListoOverlay from "@/components/ListoOverlay";
import { DIAS_DIAGNOSTICO, PLAN_CITAS, PRECIO_DIAGNOSTICO, PRESUPUESTO_MINIMO_ANUNCIOS, precioDesde, usd } from "@/lib/pricing";
import { homeAlternates } from "@/lib/seo";
import type { Metadata } from "next";

/** Se regenera cada hora, para que un cambio de precio o de copia salga solo. */
export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: homeAlternates(locale) };
}

/*
 * El home de Judo Marketing (Junior, 14 de diciembre de 2026: «Sí, haz el
 * sitio nuevo, manteniendo mis visuales»; docs/POSICIONAMIENTO-JUDO.md,
 * sección 2).
 *
 * Judo: estrategias para escalar negocios en internet y ganarle a la
 * competencia. El fuerte es el SEO y los anuncios pagados; también websites y
 * apps. La acción principal es el diagnóstico de $99; la secundaria, agendar
 * videollamada. JuditoADS y Juditos son negocios aparte: viven solo en el
 * header, nunca en el cuerpo de esta página.
 *
 * Siete secciones. Junior, 14 dic 2026: «la lista de websites y el diagnóstico
 * sea lo primero que salga»: hero corto → el show de websites → el diagnóstico
 * → ¿qué necesitas? (4 servicios) → cómo funciona (3 pasos) → reseñas → cierre.
 * Mismos visuales de siempre: .svc-*, Reveal, iconos de Icono.tsx, nunca
 * emoji. Espacios de una sola serie (4, 8, 12, 16, 24, 32, 48, 64, 96).
 */

type Necesidad = {
  id: "seo" | "ads" | "website" | "apps";
  clase: string;
  icono: IconName;
};

/** Lo que hace Judo, en el orden de Junior: SEO, anuncios, websites y apps. */
const NECESIDADES: readonly Necesidad[] = [
  { id: "seo", clase: "svc-websites", icono: "buscar" },
  { id: "ads", clase: "svc-ads", icono: "crecer" },
  { id: "website", clase: "svc-websites", icono: "navegador" },
  { id: "apps", clase: "svc-ai", icono: "chispa" },
];

/** Google, Maps, IA, website, redes, competencia, seguridad y reputación (como /diagnostic). */
const ICONOS_REVISION: IconName[] = ["buscar", "pin", "chispa", "navegador", "mensaje", "barras", "escudo", "estrella"];

type Paso = { title: string; text: string };
type Review = { text: string; name: string; place: string };

/** La acción discreta: un enlace, no un segundo botón (una acción por pantalla). */
const DISCRETO =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-judo-fog/75 underline decoration-judo-lilac/40 underline-offset-4 transition hover:text-judo-fog hover:decoration-judo-lilac";

/** El enlace de color al pie de cada tarjeta de servicio. */
const ENLACE_SVC = "inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition hover:gap-3";

export default function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations();

  const precio = usd(PRECIO_DIAGNOSTICO);
  const pasos = t.raw("home.pasos") as Paso[];
  const reviews = t.raw("reviews.items") as Review[];
  const revisamos = (t.raw("diagnostic.items") as { title: string }[]).map((item, i) => ({
    title: item.title,
    icono: ICONOS_REVISION[i] ?? ("check" as IconName),
  }));
  const conDatos = (texto: string) =>
    texto.replace("{price}", precio).replace("{days}", String(DIAS_DIAGNOSTICO));

  return (
    <div className="judo-glow overflow-hidden">
      {/* Cierre para quien acaba de pagar y confirmar sus datos */}
      <Suspense fallback={null}>
        <ListoOverlay />
      </Suspense>

      {/* ── 1. HERO ──────────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-6xl px-6 pt-12 pb-6 sm:pt-20">
        {/* Trazo de fondo, solo en pantallas grandes */}
        <svg
          aria-hidden
          className="float-slow pointer-events-none absolute left-0 top-16 hidden opacity-40 lg:block"
          width="120"
          height="132"
          viewBox="0 0 100 110"
        >
          <g className="spin-slow" style={{ transformOrigin: "50px 55px" }}>
            <polygon points="50,5 95,30 95,80 50,105 5,80 5,30" fill="none" stroke="#a855f7" strokeWidth="1.2" />
            <line x1="50" y1="5" x2="50" y2="105" stroke="#a855f7" strokeWidth="0.7" />
            <line x1="5" y1="30" x2="95" y2="80" stroke="#a855f7" strokeWidth="0.7" />
            <line x1="95" y1="30" x2="5" y2="80" stroke="#a855f7" strokeWidth="0.7" />
          </g>
        </svg>
        <div
          aria-hidden
          className="float-slower pointer-events-none absolute -right-16 top-24 hidden h-40 w-40 rounded-full opacity-60 lg:block"
          style={{
            background: "radial-gradient(circle at 35% 30%, rgba(168,85,247,0.7), rgba(123,45,255,0.25) 55%, transparent 75%)",
            filter: "blur(2px)",
          }}
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="kicker hero-in">
            {/* Se parte solo entre piezas, nunca a mitad de una */}
            {t("home.kicker")
              .split(" · ")
              .map((pieza, i) => (
                <span key={pieza}>
                  {i > 0 && <span className="text-judo-lilac"> · </span>}
                  <span className="whitespace-nowrap">{pieza}</span>
                </span>
              ))}
          </p>
          <h1
            className="hero-in mt-4 text-[2.6rem] leading-[1.08] font-bold text-balance sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
          >
            {t("hero.title")}{" "}
            <span className="bg-gradient-to-r from-judo-purple via-judo-lilac to-judo-purple bg-clip-text text-transparent">
              {t("hero.titleAccent")}
            </span>
          </h1>
          <p
            className="hero-in mt-6 max-w-2xl text-lg text-pretty text-judo-fog/70"
            style={{ animationDelay: "calc(var(--tiempo) * 2)" }}
          >
            {conDatos(t.raw("hero.subtitle") as string)}
          </p>
          <div
            className="hero-in mt-8 flex flex-col items-center gap-4 sm:flex-row sm:gap-6"
            style={{ animationDelay: "calc(var(--tiempo) * 3)" }}
          >
            <Link href="/diagnostic" className="btn-primary">
              {conDatos(t.raw("hero.ctaPrimary") as string)}
              <Icono nombre="flecha" tamano={18} />
            </Link>
            <Link href={{ pathname: "/contact", hash: "agendar" }} className={DISCRETO}>
              {t("hero.ctaCall")}
            </Link>
          </div>
        </div>
      </section>

      {/* ── 2. LOS WEBSITES: el show, lo primero después del título (Junior, 14 dic 2026) ──
          Sitios de nuestros clientes, en línea hoy, rondando; se pueden
          apurar de lado (components/ShowPista.tsx). Cada ficha abre el
          sitio del cliente de una vez, en otra pestaña (21 dic 2026). */}
      <section className="pt-6 pb-10 sm:pt-8 sm:pb-12">
        <Reveal className="mx-auto max-w-2xl px-6 text-center">
          <p className="kicker">{t("home.pruebaKicker")}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t("home.pruebaTitle")}</h2>
        </Reveal>
        <div className="mt-10">
          <ShowDeWebsites locale={locale} />
        </div>
        <p className="mx-auto mt-4 max-w-6xl px-6 text-balance text-center text-sm text-judo-fog/55">
          {t("home.ancla")}
        </p>
      </section>

      {/* ── 3. EL DIAGNÓSTICO: qué revisamos, $99 y el botón ─────────────
          Solo los títulos, cada uno con su icono (Junior, 25 nov 2026). */}
      <section className="svc svc-diag mx-auto max-w-6xl px-6 py-12 sm:py-16">
        <Reveal>
          <div className="svc-card p-7 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-center">
              <div>
                <span className="svc-tag">
                  <Icono nombre="brujula" tamano={14} /> {t("home.diagKicker")}
                </span>
                <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{conDatos(t.raw("home.diagTitle") as string)}</h2>
                <p className="mt-6 text-xs font-bold tracking-wide text-judo-fog/55 uppercase">{t("home.diagSub")}</p>
                <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                  {revisamos.map((item) => (
                    <li key={item.title} className="flex items-center gap-2.5 text-sm font-semibold leading-snug">
                      <span className="flex-none" style={{ color: "var(--svc-luz)" }}>
                        <Icono nombre={item.icono} tamano={18} />
                      </span>
                      {item.title}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="text-center lg:text-left">
                <p className="display-num text-6xl font-bold">{precio}</p>
                <p className="mt-2 text-sm text-judo-fog/65">{conDatos(t.raw("home.diagNote") as string)}</p>
                <Link href="/diagnostic" className="svc-btn mt-6">
                  {conDatos(t.raw("hero.ctaPrimary") as string)}
                  <Icono nombre="flecha" tamano={18} />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── 4. ¿QUÉ NECESITAS? ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="kicker">{t("home.necesitasKicker")}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t("home.necesitasTitle")}</h2>
        </Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {NECESIDADES.map((n, i) => (
            <Reveal key={n.id} paso={i} className="h-full">
              <div className={`svc ${n.clase} svc-card flex h-full flex-col p-7`}>
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl"
                  style={{
                    color: "var(--svc-luz)",
                    background: "color-mix(in srgb, var(--svc) 16%, transparent)",
                    border: "1px solid color-mix(in srgb, var(--svc) 35%, transparent)",
                  }}
                >
                  <Icono nombre={n.icono} tamano={26} />
                </span>
                <p className="mt-6 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--svc-luz)" }}>
                  {t(`home.${n.id}.kicker`)}
                </p>
                <h3 className="mt-2 text-xl font-bold text-balance">{t(`home.${n.id}.name`)}</h3>
                <p className="mt-3 flex-1 text-sm text-pretty text-judo-fog/70">
                  {(t.raw(`home.${n.id}.text`) as string)
                    .replace("{budget}", usd(PRESUPUESTO_MINIMO_ANUNCIOS))
                    .replace("{price}", precioDesde())
                    .replace("{diagnostic}", usd(PRECIO_DIAGNOSTICO))
                    .replace("{citas}", usd(PLAN_CITAS.mensual))}
                </p>
                <div className="mt-4 flex flex-col items-start" style={{ color: "var(--svc-luz)" }}>
                  {n.id === "seo" && (
                    <Link href="/seo" className={ENLACE_SVC}>
                      {t("home.seo.cta")} <Icono nombre="flecha" tamano={16} />
                    </Link>
                  )}
                  {/* Anuncios: dos páginas, una por búsqueda (Google y redes) */}
                  {n.id === "ads" && (
                    <>
                      <Link href="/google-ads" className={ENLACE_SVC}>
                        {t("home.ads.google")} <Icono nombre="flecha" tamano={16} />
                      </Link>
                      <Link href="/social-media-ads" className={ENLACE_SVC}>
                        {t("home.ads.social")} <Icono nombre="flecha" tamano={16} />
                      </Link>
                    </>
                  )}
                  {n.id === "website" && (
                    <Link href="/website-design" className={ENLACE_SVC}>
                      {t("home.website.cta")} <Icono nombre="flecha" tamano={16} />
                    </Link>
                  )}
                  {n.id === "apps" && (
                    <Link href="/app-development" className={ENLACE_SVC}>
                      {t("home.apps.cta")} <Icono nombre="flecha" tamano={16} />
                    </Link>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 5. CÓMO FUNCIONA: 3 pasos ────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="kicker">{t("home.pasosKicker")}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t("home.pasosTitle")}</h2>
        </Reveal>
        <div className="relative mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
          {/* La línea que une los pasos, en pantallas anchas */}
          <span
            aria-hidden
            className="absolute top-5 right-[16.6%] left-[16.6%] hidden h-px bg-gradient-to-r from-judo-purple/0 via-judo-purple/60 to-judo-purple/0 md:block"
          />
          {pasos.map((paso, i) => (
            <Reveal key={paso.title} paso={i}>
              <div className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="display-num relative flex h-10 w-10 flex-none items-center justify-center rounded-full border border-judo-lilac/50 bg-judo-black text-sm font-bold text-judo-lilac">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold md:mt-4">{conDatos(paso.title)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-judo-fog/65">{conDatos(paso.text)}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 6. RESEÑAS ─────────────────────────────────────────────── */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h3 className="text-center text-xl font-semibold">{t("home.resenasTitle")}</h3>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((review, i) => (
              <Reveal key={review.name} paso={i} className="h-full">
                <figure className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-7">
                  <div className="text-judo-lilac" role="img" aria-label={t("home.cincoEstrellas")}>
                    {"★★★★★"}
                  </div>
                  <blockquote className="mt-4 flex-1 leading-relaxed text-judo-fog/85">“{review.text}”</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    {/* La inicial en un disco: honesto, sin cara comprada */}
                    <span className="display-num flex h-10 w-10 flex-none items-center justify-center rounded-full bg-judo-purple/25 text-sm font-bold text-judo-lilac">
                      {review.name.charAt(0)}
                    </span>
                    <span className="text-sm">
                      <span className="block font-semibold">{review.name}</span>
                      <span className="block text-judo-fog/55">{review.place}</span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
          {/* Reseñas aprobadas de visitantes (leídas en el servidor) + botón
              discreto para enviar una */}
          <Suspense fallback={null}>
            <ResenasComunidad />
          </Suspense>
          <div className="mt-8 text-center">
            <Link href="/showcase" className={DISCRETO}>
              {t("home.verTodo")}
              <Icono nombre="flecha" tamano={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── 7. CIERRE: la acción otra vez y de dónde somos ────────────── */}
      <section className="mx-auto max-w-4xl px-6 pt-12 pb-24 sm:pt-16">
        <Reveal>
          <div className="relative overflow-hidden rounded-[1.25rem] border border-judo-purple/30 bg-[linear-gradient(160deg,#262338_0%,#1b1928_60%,#171522_100%)] px-5 py-12 text-center sm:px-12">
            {/* Trama de puntos detrás del panel, por debajo del 13% */}
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]">
              <defs>
                <pattern id="puntos-cierre" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.2" fill="#b98cff" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#puntos-cierre)" />
            </svg>
            <div className="relative">
              <h2 className="text-3xl font-bold text-balance sm:text-4xl">{t("home.cierreTitle")}</h2>
              <p className="mx-auto mt-6 max-w-xl text-pretty text-judo-fog/70">{t("home.cierreSub")}</p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
                <Link href="/diagnostic" className="btn-primary">
                  {conDatos(t.raw("hero.ctaPrimary") as string)}
                  <Icono nombre="flecha" tamano={18} />
                </Link>
                <Link href={{ pathname: "/contact", hash: "agendar" }} className={DISCRETO}>
                  {t("hero.ctaCall")}
                </Link>
              </div>
              <div className="mt-12 flex flex-col items-center justify-center gap-2 border-t border-white/10 pt-8 text-sm text-judo-fog/65 sm:flex-row sm:gap-8">
                <a href="tel:+13059349981" className="inline-flex min-h-11 items-center gap-2 transition hover:text-judo-fog">
                  <Icono nombre="telefono" tamano={18} className="flex-none text-judo-lilac" />
                  305-934-9981
                </a>
                <a
                  href={PERFIL_GOOGLE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 transition hover:text-judo-fog"
                >
                  <Icono nombre="pin" tamano={18} className="flex-none text-judo-lilac" />
                  {t("home.desde")}
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
