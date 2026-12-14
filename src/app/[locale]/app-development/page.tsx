import { setRequestLocale } from "next-intl/server";
import LandingServicio from "@/components/LandingServicio";
import { pageMetadata } from "@/lib/seo";

/**
 * App development (/app-development y su versión en español, ver src/i18n/routing.ts). Una de
 * las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md). La plantilla
 * está en src/components/LandingServicio.tsx y el texto en src/content/servicios.ts.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata("appDevelopment", locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LandingServicio servicio="appDevelopment" locale={locale} />;
}
