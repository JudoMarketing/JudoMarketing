import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { privateMetadata } from "@/lib/seo";
import { CODIGO_CONTRATO } from "@/lib/consentimiento-sms";
import ConfirmarSms from "./ConfirmarSms";

/**
 * /sms: los clientes que ya firmaron su contrato dan (o no) su consentimiento
 * para recibir mensajes de texto sobre su cuenta. Es la página pública que se
 * le muestra a Twilio para la campaña A2P «Judo Marketing, avisos a
 * clientes»: la casilla se ve sin código; el código del contrato se pide al
 * guardar. No se indexa: es un enlace de trabajo que Junior manda a cada
 * cliente (docs/SMS-CONSENTIMIENTO.md).
 */

const TEXTOS = {
  es: {
    titulo: "Mensajes de texto sobre tu cuenta",
    meta: "Elige si quieres recibir mensajes de texto de Judo Marketing sobre tu cuenta.",
    intro:
      "Es opcional: tu servicio y tu contrato siguen exactamente igual marques o no la casilla.",
  },
  en: {
    titulo: "Text messages about your account",
    meta: "Choose whether you want text messages from Judo Marketing about your account.",
    intro: "It's optional: your service and your contract stay exactly the same whether you check the box or not.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = TEXTOS[locale === "es" ? "es" : "en"];
  return {
    title: `${t.titulo} | Judo Marketing`,
    description: t.meta,
    ...privateMetadata(locale === "es" ? "/es/sms" : "/sms"),
  };
}

export default async function SmsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const idioma = locale === "es" ? "es" : "en";
  const t = TEXTOS[idioma];
  const { code } = await searchParams;
  const codigo = (code ?? "").trim().toUpperCase();

  return (
    <div className="judo-glow min-h-[70vh]">
      <section className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-2xl border border-judo-lilac/15 bg-[#0e0e16] p-6 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-judo-lilac">Judo Marketing</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{t.titulo}</h1>
          <p className="mt-3 text-sm leading-relaxed text-judo-fog/70">{t.intro}</p>
          <ConfirmarSms locale={idioma} codigoInicial={CODIGO_CONTRATO.test(codigo) ? codigo : ""} />
        </div>
      </section>
    </div>
  );
}
