import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { IconoRed, PERFIL_GOOGLE, REDES } from "./SocialLinks";
import { LANDINGS, RUTA_LANDING, sinPalabraSola } from "@/content/landings";
import { PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

/**
 * Pie de página en cinco bloques: marca, navegación, servicios (una página por
 * búsqueda), páginas por tipo de negocio y contacto con las redes.
 *
 * Sitio nuevo (Junior, 14 dic 2026): el pie enlaza las seis páginas de
 * servicio; «Diseño web en Miami» queda como una de las páginas locales, junto
 * a las de cada rubro, y «Salud mental» pasa de la navegación a esa lista.
 */

const NAVEGACION = [
  { href: "/", key: "home" },
  { href: "/services", key: "services" },
  { href: "/showcase", key: "showcase" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

/**
 * Las páginas de servicio: primero las cinco categorías de /services, en su
 * orden (Junior, 22 dic 2026), y después las que viven dentro de ellas (SEO,
 * Google Ads y la estrategia para escalar).
 */
const SERVICIOS = [
  { href: "/app-development", key: "appDevelopment" },
  { href: "/website-design", key: "websiteDesign" },
  { href: "/diagnostic", key: "diagnostic" },
  { href: "/social-media-ads", key: "socialAds" },
  { href: "/automations", key: "automations" },
  { href: "/seo", key: "seo" },
  { href: "/google-ads", key: "googleAds" },
  { href: "/growth-strategy", key: "growth" },
] as const;

export default function Footer() {
  const t = useTranslations("footer");
  const tLegal = useTranslations("footerLegal");
  const tNav = useTranslations("nav");
  const tWebs = useTranslations("landings.nav");
  const year = new Date().getFullYear();

  const titulo = "mb-3 text-xs font-semibold tracking-wider text-judo-fog/60 uppercase";
  const enlace = "text-judo-fog/60 transition hover:text-judo-lilac";

  return (
    <footer className="border-t border-judo-lilac/15 bg-judo-surface">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 text-sm sm:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          {/* Marca */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Image
              src="/brand/logo-white-transparent.png"
              alt="Judo Marketing"
              width={96}
              height={96}
              className="h-12 w-12 object-contain"
            />
            <p className="mt-4 max-w-xs leading-relaxed font-semibold text-judo-fog">{t("tagline")}</p>
            <p className="mt-2 max-w-xs leading-relaxed text-judo-fog/60">{t("desde")}</p>
          </div>

          {/* Navegación */}
          <nav aria-label={t("navTitle")}>
            <p className={titulo}>{t("navTitle")}</p>
            <ul className="flex flex-col gap-2.5">
              {NAVEGACION.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className={enlace}>
                    {tNav(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Servicios: una página por búsqueda */}
          <nav aria-label={t("servicesTitle")}>
            <p className={titulo}>{t("servicesTitle")}</p>
            <ul className="flex flex-col gap-2.5">
              {SERVICIOS.map((s) => (
                <li key={s.key}>
                  <Link href={s.href} className={enlace}>
                    {s.key === "diagnostic"
                      ? tNav("diagnostic", { price: usd(PRECIO_DIAGNOSTICO) })
                      : t(`servicios.${s.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Por tipo de negocio: la página local de Miami, las de cada rubro
              y la de salud mental */}
          <nav aria-label={tWebs("byIndustry")}>
            <p className={titulo}>{tWebs("byIndustry")}</p>
            <ul className="flex flex-col gap-2.5">
              {LANDINGS.map((l) => (
                <li key={l}>
                  <Link href={RUTA_LANDING[l]} className={enlace}>
                    {sinPalabraSola(tWebs(l))}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/mental-health" className={enlace}>
                  {tNav("mentalHealth")}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Contacto y redes */}
          <div>
            <p className={titulo}>{t("contactTitle")}</p>
            <ul className="flex flex-col gap-2.5">
              <li>
                <a href="tel:+13059349981" className={enlace}>
                  +1 305 934 9981
                </a>
              </li>
              <li>
                <a href="mailto:admin@judomarketing.net" className={enlace}>
                  admin@judomarketing.net
                </a>
              </li>
              <li>
                <a
                  href={PERFIL_GOOGLE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${enlace} block max-w-[15rem] leading-relaxed`}
                >
                  {t("address")}
                </a>
              </li>
            </ul>
            <p className={`${titulo} mt-6`}>{t("socialTitle")}</p>
            <ul className="flex flex-col gap-2.5">
              {REDES.map((red) => (
                <li key={red.id}>
                  <a
                    href={red.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${enlace} inline-flex items-center gap-2.5`}
                  >
                    <IconoRed id={red.id} className="h-4.5 w-4.5 shrink-0" />
                    {red.usuario}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Línea final */}
        <div className="mt-12 flex flex-col items-center gap-3 border-t border-judo-lilac/10 pt-6 text-xs text-judo-fog/60 sm:flex-row sm:justify-between">
          <p>
            © {year} Judo Marketing. {t("rights")}
          </p>
          <Link href="/legal" className="transition hover:text-judo-lilac">
            {tLegal("legal")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
