/**
 * /llms.txt: Judo Marketing en texto plano, para los asistentes de IA que lo
 * leen. Google no lo usa y pocos robots lo piden todavía: es un extra barato.
 * Lo que de verdad nos pone en ChatGPT, Claude y Perplexity es el HTML del
 * servidor y un robots.txt que los deja entrar (CEREBRO, sección 11).
 *
 * Desde el 14 de diciembre de 2026 (docs/POSICIONAMIENTO-JUDO.md): Judo ya no
 * se presenta como «agency in Miami» sino como estrategias para escalar
 * negocios en internet, para EE. UU. y Latinoamérica, con los servicios en el
 * orden aprobado (SEO, anuncios, websites, apps) y una línea por página.
 *
 * Los precios de los planes no van aquí: se remite a /services, que los saca
 * de src/content/pricing.json. Las dos cifras que sí van (el diagnóstico y el
 * presupuesto mínimo de anuncios) también salen de pricing.json.
 */
import { SITE_URL } from "@/lib/seo";
import { DIAS_DIAGNOSTICO, JUDITOS, PLAN_CITAS, PRECIO_DIAGNOSTICO, PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "@/lib/pricing";
import { nombresDeEjemplos, nombresDeSitios } from "@/content/landings";
import { FICHAS } from "@/content/servicios";

export const dynamic = "force-static";

const ejemplos = (s: keyof typeof FICHAS) => {
  const sitios = FICHAS[s].ejemplos;
  return sitios ? ` Examples: ${nombresDeSitios(sitios).join(", ")}.` : "";
};

const TEXTO = `# Judo Marketing

> Bilingual (English and Spanish) digital marketing agency: strategies to scale small businesses online and beat their competitors. Strongest in SEO and paid ads on Google, Facebook and Instagram; also builds websites, custom apps and automations. Based in Miami, Florida, working with businesses across the United States and Latin America. It starts with a ${usd(PRECIO_DIAGNOSTICO)} diagnostic.

## How it starts
The ${usd(PRECIO_DIAGNOSTICO)} diagnostic: we study the business and its competitors (website, Google, Maps, AI search, social media, reviews) and send a PDF strategy with priorities and deadlines in ${DIAS_DIAGNOSTICO} business days. One payment, no commitment. The monthly plan comes out of this strategy.

## Services
1. **SEO**: pages Google, Bing and AI assistants can read, titles and descriptions, sitemap and structured data, Google Business Profile, reviews and directories, measured with Search Console and Bing Webmaster Tools. We don't promise rankings.
2. **Paid ads (you set the budget)**: Google Ads, and Facebook and Instagram ads done for you (we make the videos and carousels). We build, measure and adjust the campaigns as part of the monthly plan. You set the ad budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, and pay it directly to Google or Meta. We don't promise numbers.
3. **Websites**: three ways to start. No website yet: a free draft, no payment (${SITE_URL}/free-draft). Already have one: the ${usd(PRECIO_DIAGNOSTICO)} diagnostic. Only need bookings: the Booking Plan, $0 design and ${usd(PLAN_CITAS.mensual)} a month. Bigger sites (online store, payments, more pages) are the Essential Website subscription, with your own admin panel, hosting and support; complex websites quoted per project.
4. **Juditos, live virtual agents**: they answer customers on Instagram, Facebook, WhatsApp and the website chat, and book appointments. Priced by conversations a month (one person writing in one day is one conversation): Answer ${usd(JUDITOS.planes.contesta.precio)}/month (${JUDITOS.planes.contesta.conversaciones}, 1 channel), Book & Sell ${usd(JUDITOS.planes.agenda.precio)}/month (${JUDITOS.planes.agenda.conversaciones}, all channels, books appointments), Pro ${usd(JUDITOS.planes.pro.precio)}/month (${JUDITOS.planes.pro.conversaciones.toLocaleString("en-US")}). Pay first and it's answering in under ${JUDITOS.diasHabiles} business days. ${SITE_URL}/juditos
5. **Apps and automations**: web apps, iOS and Android apps, and custom automations (automatic emails, reminders and reports, Google Calendar and Meet). Quoted per project, except phone apps, which have a monthly plan.

Judo Marketing also manages JuditoADS (${SITE_URL}/juditoads), a platform to run your own Facebook and Instagram ads.

Current prices: ${SITE_URL}/services (Spanish: ${SITE_URL}/es/servicios)

## Contact
- Phone and WhatsApp: +1 305 934 9981
- Email: admin@judomarketing.net
- Address: 66 W Flagler St, Suite 900, Miami, FL 33130
- Languages: English and Spanish
- Area served: United States and Latin America, online by video call

## Pages
- [Home](${SITE_URL}/) · [Inicio en español](${SITE_URL}/es)
- [${usd(PRECIO_DIAGNOSTICO)} diagnostic of your website and online presence](${SITE_URL}/diagnostic) · [Diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}](${SITE_URL}/es/diagnostico)
- [Services and prices](${SITE_URL}/services) · [Servicios y precios](${SITE_URL}/es/servicios)

### Services
- [SEO services for small businesses](${SITE_URL}/seo) · [Posicionamiento web (SEO)](${SITE_URL}/es/posicionamiento-web).${ejemplos("seo")}
- [Google Ads management](${SITE_URL}/google-ads) · [Publicidad en Google](${SITE_URL}/es/publicidad-en-google)
- [Facebook and Instagram ads management, done for you](${SITE_URL}/social-media-ads) · [Anuncios en Facebook e Instagram](${SITE_URL}/es/anuncios-en-redes-sociales)
- [Growth strategy: how to scale a business online](${SITE_URL}/growth-strategy) · [Estrategias para escalar un negocio en internet](${SITE_URL}/es/estrategia-para-escalar)
- [Custom app development and automations](${SITE_URL}/app-development) · [Desarrollo de aplicaciones a medida](${SITE_URL}/es/desarrollo-de-apps).${ejemplos("appDevelopment")}
- [Website design for small businesses](${SITE_URL}/website-design) · [Diseño de páginas web para negocios](${SITE_URL}/es/diseno-paginas-web).${ejemplos("websiteDesign")}

### Websites by type of business
- [Website design in Miami](${SITE_URL}/website-design-miami) · [Diseño de páginas web en Miami](${SITE_URL}/es/diseno-paginas-web-miami). Examples: ${nombresDeEjemplos("websiteDesignMiami").join(", ")}.
- [Restaurant websites with online ordering on your own site](${SITE_URL}/restaurant-websites) · [Páginas web para restaurantes](${SITE_URL}/es/paginas-web-restaurantes). Examples: ${nombresDeEjemplos("restaurantWebsites").join(", ")}.
- [Websites with online booking for barbershops, salons, clinics and therapists](${SITE_URL}/booking-websites) · [Páginas web con sistema de citas](${SITE_URL}/es/paginas-web-con-citas). Examples: ${nombresDeEjemplos("bookingWebsites").join(", ")}.
- [Booking Plan: a booking website with $0 design, you only pay ${usd(PLAN_CITAS.mensual)} a month for hosting](${SITE_URL}/booking-site) · [Plan Citas: website de citas con diseño $0](${SITE_URL}/es/citas). Draft in under 1 day, up to ${PLAN_CITAS.cambios} free changes, the monthly fee starts when the client approves the draft, no minimum term; ${usd(PLAN_CITAS.dominio)} one time only without a domain.
- [Free website draft for businesses with no website yet, no payment](${SITE_URL}/free-draft) · [Borrador gratis de tu página web](${SITE_URL}/es/borrador-gratis)
- [Websites for mental health clinics and ABA therapy providers](${SITE_URL}/mental-health) · [Páginas web para salud mental y terapia ABA](${SITE_URL}/es/salud-mental)

### About us
- [Portfolio of client websites](${SITE_URL}/showcase)
- [About](${SITE_URL}/about) · [Nosotros](${SITE_URL}/es/nosotros)
- [Contact and video call](${SITE_URL}/contact) · [Contacto](${SITE_URL}/es/contacto)
`;

export function GET() {
  return new Response(TEXTO, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
