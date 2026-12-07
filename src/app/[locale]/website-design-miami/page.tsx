import { setRequestLocale } from "next-intl/server";
import LandingNicho from "@/components/LandingNicho";
import { pageMetadata } from "@/lib/seo";

/**
 * «Diseño de páginas web en Miami» (/website-design-miami y /es/diseno-paginas-web-miami).
 * Una de las tres páginas para buscadores (docs/PLAN-BUSCADORES.md). La
 * plantilla y lo que lleva están en src/components/LandingNicho.tsx.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata("websiteDesignMiami", locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LandingNicho landing="websiteDesignMiami" locale={locale} />;
}
