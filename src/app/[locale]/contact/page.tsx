import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { use } from "react";
import TiltCard from "@/components/TiltCard";
import Reveal from "@/components/Reveal";
import ContactForm from "@/components/ContactForm";
import BookingWidget from "@/components/BookingWidget";
import { IconoRed, PERFIL_GOOGLE } from "@/components/SocialLinks";
import { pageMetadata } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import Icono from "@/components/Icono";
import { DIAS_DIAGNOSTICO, PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return pageMetadata("contact", locale);
}

export default function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("contact");
  const conDatos = (texto: string) =>
    texto.replace("{price}", usd(PRECIO_DIAGNOSTICO)).replace("{days}", String(DIAS_DIAGNOSTICO));

  const channels = [
    {
      icon: "💬",
      title: t("whatsapp"),
      desc: t("whatsappDesc"),
      href: "https://wa.me/13059349981",
    },
    {
      icon: "📞",
      title: t("call"),
      desc: t("callDesc"),
      href: "tel:+13059349981",
    },
    {
      icon: "✉️",
      title: t("emailTitle"),
      desc: t("emailDesc"),
      href: "mailto:admin@judomarketing.net",
    },
    {
      icon: "📍",
      title: t("addressTitle"),
      desc: "66 W Flagler St Suite 900, Miami, FL 33130",
      href: PERFIL_GOOGLE,
      linkLabel: t("maps"),
    },
    {
      social: "instagram",
      title: "Instagram",
      desc: t("instagramDesc"),
      href: "https://www.instagram.com/judo.marketing/",
    },
    {
      social: "facebook",
      title: "Facebook",
      desc: t("facebookDesc"),
      href: "https://www.facebook.com/Judomarketi/",
    },
  ];

  return (
    <div className="judo-glow">
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-24">
        <div className="text-center">
          <h1 className="hero-in text-4xl font-bold sm:text-6xl">{t("title")}</h1>
          <p
            className="hero-in mt-3 text-judo-fog/70"
            style={{ animationDelay: "calc(var(--tiempo) * 1)" }}
          >
            {t("subtitle")}
          </p>
        </div>

        {/* Arriba, el diagnóstico de $99: la acción principal del sitio
            (Junior, 14 dic 2026). Quien no sabe qué necesita empieza aquí. */}
        <Reveal className="svc svc-diag mt-10">
          <div className="svc-card flex flex-col items-center gap-5 p-6 text-center sm:p-7 md:flex-row md:text-left">
            <span
              className="flex h-12 w-12 flex-none items-center justify-center rounded-xl"
              style={{
                color: "var(--svc-luz)",
                background: "color-mix(in srgb, var(--svc) 16%, transparent)",
                border: "1px solid color-mix(in srgb, var(--svc) 35%, transparent)",
              }}
            >
              <Icono nombre="brujula" tamano={26} />
            </span>
            <div className="flex-1">
              <p className="text-xs font-bold tracking-wide uppercase" style={{ color: "var(--svc-luz)" }}>
                {t("diag.kicker")}
              </p>
              <p className="mt-1 text-xl font-bold text-balance">{conDatos(t.raw("diag.title") as string)}</p>
              <p className="mt-1 text-sm text-pretty text-judo-fog/65">{conDatos(t.raw("diag.text") as string)}</p>
            </div>
            {/* .svc-btn mide el 100 % (CSS sin capa, le gana a w-auto): el ancho lo pone esta caja */}
            <div className="w-full flex-none md:w-auto">
              <Link href="/diagnostic" className="svc-btn whitespace-nowrap">
                {t("diag.cta")}&nbsp;→
              </Link>
            </div>
          </div>
        </Reveal>

        {/* Cita por videollamada. El ancla la usan los websites complejos:
            "agendar una cita" cae aquí directo. */}
        <Reveal className="mt-8 scroll-mt-24" id="agendar">
          <TiltCard className="p-7 sm:p-9">
            <BookingWidget />
          </TiltCard>
        </Reveal>

        <div className="mt-8 grid gap-8 lg:grid-cols-5">
          {/* Formulario */}
          <Reveal className="lg:col-span-3">
            <TiltCard className="p-7 sm:p-9">
              <ContactForm />
            </TiltCard>
          </Reveal>

          {/* Canales */}
          <div className="flex flex-col gap-4 lg:col-span-2">
            {channels.map((channel, i) => (
              <Reveal key={channel.title} paso={i}>
                <a
                  href={channel.href}
                  target={channel.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="block"
                >
                  <TiltCard className="flex items-center gap-4 p-5">
                    {"social" in channel && channel.social ? (
                      <span className="text-judo-lilac">
                        <IconoRed id={channel.social} className="h-6 w-6" />
                      </span>
                    ) : (
                      <span className="text-2xl">{channel.icon}</span>
                    )}
                    <span>
                      <span className="block font-semibold">{channel.title}</span>
                      <span className="block text-sm text-judo-fog/60">
                        {channel.desc}
                      </span>
                      {"linkLabel" in channel && channel.linkLabel && (
                        <span className="mt-1 block text-sm font-semibold text-judo-lilac">
                          {channel.linkLabel} →
                        </span>
                      )}
                    </span>
                  </TiltCard>
                </a>
              </Reveal>
            ))}
            <Reveal paso={3}>
              <p className="px-2 text-center text-sm text-judo-fog/50">
                {t("chatSoon")}
              </p>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
