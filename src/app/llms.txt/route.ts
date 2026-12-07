/**
 * /llms.txt: Judo Marketing en texto plano, para los asistentes de IA que lo
 * leen. Google no lo usa y pocos robots lo piden todavía: es un extra barato.
 * Lo que de verdad nos pone en ChatGPT, Claude y Perplexity es el HTML del
 * servidor y un robots.txt que los deja entrar (CEREBRO, sección 11).
 *
 * Sin precios a propósito: cambian, y aquí se quedarían viejos. Se remite a
 * /services, que los saca de src/content/pricing.json. La única cifra es el
 * presupuesto mínimo de anuncios, que no es un precio de Judo y también sale
 * de pricing.json. Los cuatro servicios van en el orden de /services.
 */
import { SITE_URL } from "@/lib/seo";
import { PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "@/lib/pricing";
import { nombresDeEjemplos } from "@/content/landings";

export const dynamic = "force-static";

const TEXTO = `# Judo Marketing

> Bilingual (English and Spanish) web design and business growth agency in Miami, Florida. Four services: websites, app development and automations, a Full Diagnostic of your online presence, and paid ads with the budget you set.

## Services
1. **Websites**
   - Essential Websites: online stores, booking pages and service sales with modern design and your own admin panel. Monthly plan or one payment for the year.
   - Complex Websites: delivery, logistics, virtual classes and custom integrations. Quoted per project.
2. **App development & Automations**
   - Phone apps: iOS and Android apps with push notifications. Monthly plan or one payment for the year.
   - Automations, quoted per project: an AI chat that answers customers and books appointments (like the one on judomarketing.net), automatic emails, reminders and reports, forms that land in your admin panel, and Google Calendar and Meet connected.
3. **Full Diagnostic**: we review your website and online presence (Google, Maps, AI search, social media) against your competitors and send a PDF plan with priorities and deadlines. One payment. Your monthly plan comes out of this strategy.
4. **Paid Ads (set your budget)**: campaigns on Meta (Facebook and Instagram) and Google that we build, measure and adjust as part of the monthly plan from your Full Diagnostic. You set the ad budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, and pay it directly to Meta or Google. We don't promise results.

Judo Marketing also manages two separate businesses: JuditoADS (${SITE_URL}/juditoads), a platform to run your own Facebook and Instagram ads, and Juditos (${SITE_URL}/juditos), AI assistants that answer customers.

Current prices: ${SITE_URL}/services (Spanish: ${SITE_URL}/es/servicios)

## Contact
- Phone and WhatsApp: +1 305 934 9981
- Email: admin@judomarketing.net
- Address: 66 W Flagler St, Suite 900, Miami, FL 33130
- Languages: English and Spanish

## Pages
- [Home](${SITE_URL}/) · [Inicio en español](${SITE_URL}/es)
- [Services and prices](${SITE_URL}/services)
- [Full Diagnostic of your website and online presence](${SITE_URL}/diagnostic)
- [Website design in Miami for small businesses](${SITE_URL}/website-design-miami) · [Diseño de páginas web en Miami](${SITE_URL}/es/diseno-paginas-web-miami). Examples: ${nombresDeEjemplos("websiteDesignMiami").join(", ")}.
- [Restaurant websites with online ordering on your own site](${SITE_URL}/restaurant-websites) · [Páginas web para restaurantes](${SITE_URL}/es/paginas-web-restaurantes). Examples: ${nombresDeEjemplos("restaurantWebsites").join(", ")}.
- [Websites with online booking for barbershops, salons, clinics and therapists](${SITE_URL}/booking-websites) · [Páginas web con sistema de citas](${SITE_URL}/es/paginas-web-con-citas). Examples: ${nombresDeEjemplos("bookingWebsites").join(", ")}.
- [Portfolio of client websites](${SITE_URL}/showcase)
- [About](${SITE_URL}/about)
- [Contact](${SITE_URL}/contact)
`;

export function GET() {
  return new Response(TEXTO, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
