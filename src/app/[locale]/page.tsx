import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/Reveal";
import Icono, { type IconName } from "@/components/Icono";
import ShowDeWebsites from "@/components/ShowDeWebsites";
import VideoJudo from "@/components/VideoJudo";
import ResenasComunidad from "@/components/ResenasComunidad";
import { PERFIL_GOOGLE } from "@/components/SocialLinks";
import ListoOverlay from "@/components/ListoOverlay";
import { DIAS_DIAGNOSTICO, PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";
import type { Ruta } from "@/content/categorias";
import { homeAlternates, SITE_URL } from "@/lib/seo";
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
 * El home de Judo Marketing. Junior, 22 de diciembre de 2026: «el home
 * tampoco lo hagas todo sobre los $99, hazlo sobre judomarketing y a lo que
 * se dedica. Somos muy fuertes en business development, app development,
 * automation, website design». Cambia la del 14 dic (el diagnóstico de $99
 * como acción principal y su bloque arriba).
 *
 * Siete secciones: hero sobre Judo (la acción principal es hablar con una
 * persona: la videollamada; los servicios, de segunda) → el video «Behind the
 * screen» en el idioma de la página (Junior, 2 ene 2027: «luego de los textos
 * de presentación, el video. Y luego los websites») → el show de websites
 * (cada uno abre su sitio en otra pestaña, 21 dic) → lo que hacemos, en los
 * cuatro fuertes de Junior → cómo trabajamos (y el diagnóstico de $99 como
 * UNA opción, discreta) → reseñas → cierre.
 *
 * Un solo color (el morado de la casa, 22 dic 2026): los cuatro fuertes se
 * distinguen por número e icono, no por color. Iconos de Icono.tsx, nunca
 * emoji. JuditoADS y Juditos no se nombran aquí: los agentes van como
 * «automatización y agentes virtuales» y su página es /automations.
 */

type Fuerte = { id: "business" | "apps" | "automation" | "websites"; icono: IconName; href: Ruta };

/** Los cuatro fuertes de Judo, en las palabras de Junior (22 dic 2026). */
const FUERTES: readonly Fuerte[] = [
  { id: "business", icono: "crecer", href: "/growth-strategy" },
  { id: "apps", icono: "telefono", href: "/app-development" },
  { id: "automation", icono: "mensaje", href: "/automations" },
  { id: "websites", icono: "navegador", href: "/website-design" },
];

type Paso = { title: string; text: string };
type Review = { text: string; name: string; place: string };

/** El video de Judo, uno por idioma (public/video; se hace con scripts/video/web.sh). */
const VIDEO = {
  en: { slug: "behind-the-screen-en", duracion: "PT1M38S", subido: "2026-12-06" },
  es: { slug: "detras-de-la-pantalla-es", duracion: "PT1M44S", subido: "2027-01-02" },
} as const;

/** La acción discreta: un enlace, no un segundo botón (una acción por pantalla). */
const DISCRETO =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-judo-fog/75 underline decoration-judo-lilac/40 underline-offset-4 transition hover:text-judo-fog hover:decoration-judo-lilac";

/** El enlace al pie de cada fuerte. */
const ENLACE_FUERTE =
  "inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-judo-lilac transition hover:gap-3 hover:text-judo-fog";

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
  const conDatos = (texto: string) =>
    texto.replace("{price}", precio).replace("{days}", String(DIAS_DIAGNOSTICO));

  const video = VIDEO[locale === "es" ? "es" : "en"];
  const datosVideo = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: t("home.videoNombre"),
    description: t("home.videoDescripcion"),
    thumbnailUrl: `${SITE_URL}/video/${video.slug}.jpg`,
    contentUrl: `${SITE_URL}/video/${video.slug}.mp4`,
    uploadDate: `${video.subido}T12:00:00-05:00`,
    duration: video.duracion,
    inLanguage: locale === "es" ? "es" : "en",
    publisher: { "@id": `${SITE_URL}/#business` },
  };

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

        <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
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
            <Link href={{ pathname: "/contact", hash: "agendar" }} className="btn-primary">
              {t("hero.ctaPrimary")}
              <Icono nombre="flecha" tamano={18} />
            </Link>
            <Link href="/services" className={DISCRETO}>
              {t("hero.ctaServices")}
            </Link>
          </div>
        </div>
      </section>

      {/* ── 2. EL VIDEO: quién es Judo, en el idioma de la página (Junior, 2 ene 2027) ──
          Solo baja la portada; el video viaja cuando lo tocan. */}
      <section className="px-6 pt-8 pb-10 sm:pt-12 sm:pb-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="kicker">{t("home.videoKicker")}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t("home.videoTitle")}</h2>
        </Reveal>
        <div className="mt-8">
          <VideoJudo
            src={`/video/${video.slug}.mp4`}
            poster={`/video/${video.slug}.jpg`}
            portada={t("home.videoPortada")}
            reproducir={t("home.videoPlay")}
          />
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosVideo) }} />
      </section>

      {/* ── 3. LOS WEBSITES: el show, lo primero después del video (antes, del título: Junior, 14 dic 2026) ──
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

      {/* ── 4. LO QUE HACEMOS: los cuatro fuertes ───────────────────────
          Un índice de cuatro, separado por líneas finas: número, icono,
          nombre, una línea y su página. Sin tarjetas de colores. */}
      <section className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
        <Reveal className="max-w-2xl">
          <p className="kicker">{t("home.fuertesKicker")}</p>
          <h2 className="mt-4 text-3xl font-bold text-balance sm:text-5xl">{t("home.fuertesTitle")}</h2>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-judo-fog/65">{t("home.fuertesSub")}</p>
        </Reveal>
        <ul className="mt-12 grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {FUERTES.map((f, i) => (
            <li key={f.id} className="fuerte">
              <Reveal paso={i} className="flex h-full flex-col">
                <div className="flex items-center justify-between">
                  <span className="display-num text-sm font-semibold tracking-[0.08em] text-judo-fog/40">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="cat-icono" aria-hidden>
                    <Icono nombre={f.icono} tamano={20} />
                  </span>
                </div>
                <h3 className="mt-8 text-2xl font-semibold text-balance">{t(`home.fuertes.${f.id}.name`)}</h3>
                <p className="mt-3 flex-1 text-base leading-relaxed text-pretty text-judo-fog/65">
                  {t(`home.fuertes.${f.id}.text`)}
                </p>
                <Link href={f.href} className={`${ENLACE_FUERTE} mt-5`}>
                  {t(`home.fuertes.${f.id}.cta`)} <Icono nombre="flecha" tamano={16} />
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-8">
          <Link href="/services" className={DISCRETO}>
            {t("home.todosServicios")}
            <Icono nombre="flecha" tamano={16} />
          </Link>
        </p>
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
                  <h3 className="text-lg font-semibold md:mt-4">{paso.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-judo-fog/65">{paso.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        {/* El diagnóstico de $99: una opción, discreta (Junior, 22 dic 2026) */}
        <Reveal>
          <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm text-pretty text-judo-fog/70">{conDatos(t.raw("home.diagLinea") as string)}</p>
            <Link href="/diagnostic" className={`${DISCRETO} flex-none`}>
              {conDatos(t.raw("home.diagCta") as string)}
              <Icono nombre="flecha" tamano={16} />
            </Link>
          </div>
        </Reveal>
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
                <Link href={{ pathname: "/contact", hash: "agendar" }} className="btn-primary">
                  {t("hero.ctaPrimary")}
                  <Icono nombre="flecha" tamano={18} />
                </Link>
                <Link href="/diagnostic" className={DISCRETO}>
                  {conDatos(t.raw("home.diagCta") as string)}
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
