/**
 * /llms.txt: Judo Marketing en texto plano, para los asistentes de IA que lo
 * leen. Google no lo usa y pocos robots lo piden todavía: es un extra barato.
 * Lo que de verdad nos pone en ChatGPT, Claude y Perplexity es el HTML del
 * servidor y un robots.txt que los deja entrar (CEREBRO, sección 11).
 *
 * Desde el 14 de diciembre de 2026 (docs/POSICIONAMIENTO-JUDO.md): Judo ya no
 * se presenta como «agency in Miami» sino como estrategias para escalar
 * negocios en internet, para EE. UU. y Latinoamérica, con los servicios en el
 * orden aprobado y una línea por página. Desde el 22 dic 2026, las cinco
 * categorías de /services: apps, websites, diagnósticos, anuncios en redes y
 * automatizaciones y agentes virtuales.
 *
 * Los precios de los planes no van aquí: se remite a /services, que los saca
 * de src/content/pricing.json. Las dos cifras que sí van (el diagnóstico y el
 * presupuesto mínimo de anuncios) también salen de pricing.json.
 */
import { SITE_URL } from "@/lib/seo";
import { DIAS_DIAGNOSTICO, JUDITOS, PLAN_CITAS, PRECIO_DIAGNOSTICO, PRECIO_JUDITOADS, PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "@/lib/pricing";
import { nombresDeEjemplos, nombresDeSitios } from "@/content/landings";
import { FICHAS } from "@/content/servicios";

export const dynamic = "force-static";

const ejemplos = (s: keyof typeof FICHAS) => {
  const sitios = FICHAS[s].ejemplos;
  return sitios ? ` Examples: ${nombresDeSitios(sitios).join(", ")}.` : "";
};

const TEXTO = `# Judo Marketing

> Bilingual (English and Spanish) digital marketing agency: strategies to scale small businesses online and beat their competitors. Strong in business development, app development, automation and AI virtual agents, website design, SEO and paid ads on Google, Facebook and Instagram. Based in Miami, Florida, working with businesses across the United States and Latin America. It starts with a ${usd(PRECIO_DIAGNOSTICO)} diagnostic.

## How it starts
The ${usd(PRECIO_DIAGNOSTICO)} diagnostic: we study the business and its competitors (website, Google, Maps, AI search, social media, reviews) and send a PDF strategy with priorities and deadlines in ${DIAS_DIAGNOSTICO} business days. One payment, no commitment. The monthly plan comes out of this strategy.

## Services
Five categories, in this order (each one has its own page):
1. **App development**: web apps and iOS and Android phone apps built around how the business works (orders, deliveries, bookings, payments). Phone apps have a monthly plan with a 12-month agreement; web apps are quoted per project. ${SITE_URL}/app-development
2. **Websites**: three ways to start. No website yet: a free draft, no payment (${SITE_URL}/free-draft). Already have one: the ${usd(PRECIO_DIAGNOSTICO)} diagnostic. Only need bookings: the Booking Plan, $0 design and ${usd(PLAN_CITAS.mensual)} a month of hosting, draft within 2 days, $0 today: the client pays when approving the draft. Bigger sites (online store, payments, more pages) are the Essential Website subscription, with your own admin panel, hosting and support; complex websites quoted per project. ${SITE_URL}/website-design
3. **Diagnostics**: the ${usd(PRECIO_DIAGNOSTICO)} diagnostic, a PDF strategy in ${DIAS_DIAGNOSTICO} business days. ${SITE_URL}/diagnostic
4. **Ads in social media**: Facebook and Instagram ads, two ways. Do it yourself with JuditoADS (${usd(PRECIO_JUDITOADS)} a month, 14-day free trial, ad spend paid to Meta separately; ${SITE_URL}/juditoads), or done for you: we make the videos and carousels and run, measure and adjust the campaigns as part of the monthly plan from the diagnostic. Google Ads and SEO go in the same strategy (pages Google, Bing and AI assistants can read, Google Business Profile, reviews, measured with Search Console and Bing Webmaster Tools). You set the ad budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, paid directly to Meta or Google. We don't promise rankings or numbers. ${SITE_URL}/social-media-ads
5. **Automations and virtual agents**: Juditos answer customers on Instagram, Facebook, WhatsApp and the website chat with the business's prices, hours and location, take name and phone, book appointments on the calendar (Book & Sell and Pro), hand the conversation to a person when needed, and say they are an automatic assistant in their first message. Priced by conversations a month (one person writing in one day is one conversation): Answer ${usd(JUDITOS.planes.contesta.precio)}/month (${JUDITOS.planes.contesta.conversaciones}, 1 channel), Book & Sell ${usd(JUDITOS.planes.agenda.precio)}/month (${JUDITOS.planes.agenda.conversaciones}, all four channels, books appointments), Pro ${usd(JUDITOS.planes.pro.precio)}/month (${JUDITOS.planes.pro.conversaciones.toLocaleString("en-US")}). Setup ${usd(JUDITOS.instalacion.precio)} (${usd(JUDITOS.instalacion.precioPro)} on Pro), free on Book & Sell with a Judo website. Pay first and it's answering in under ${JUDITOS.diasHabiles} business days. Custom automations (automatic emails, reminders and reports, forms, Google Calendar and Meet) are quoted per project. ${SITE_URL}/automations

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
- [Automations and AI virtual agents (Juditos)](${SITE_URL}/automations) · [Automatizaciones y agentes virtuales](${SITE_URL}/es/automatizaciones)

### Websites by type of business
- [Website design in Miami](${SITE_URL}/website-design-miami) · [Diseño de páginas web en Miami](${SITE_URL}/es/diseno-paginas-web-miami). Examples: ${nombresDeEjemplos("websiteDesignMiami").join(", ")}.
- [Restaurant websites with online ordering on your own site](${SITE_URL}/restaurant-websites) · [Páginas web para restaurantes](${SITE_URL}/es/paginas-web-restaurantes). Examples: ${nombresDeEjemplos("restaurantWebsites").join(", ")}.
- [Websites with online booking for barbershops, salons, clinics and therapists](${SITE_URL}/booking-websites) · [Páginas web con sistema de citas](${SITE_URL}/es/paginas-web-con-citas). Examples: ${nombresDeEjemplos("bookingWebsites").join(", ")}.
- [Booking Plan: a booking website with $0 design, you only pay ${usd(PLAN_CITAS.mensual)} a month for hosting](${SITE_URL}/booking-site) · [Plan Citas: website de citas con diseño $0](${SITE_URL}/es/citas). We work first, the client pays after approving: $0 today and no card, draft within 2 days, up to ${PLAN_CITAS.cambios} free changes, then ${usd(PLAN_CITAS.mensual)}/month for hosting (+${usd(PLAN_CITAS.dominio)} one time only without a domain), no minimum term.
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
