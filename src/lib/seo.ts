import { DIAS_DIAGNOSTICO, JUDITOS, PLAN_CITAS, precioDesde, precioTexto, PRECIO_DIAGNOSTICO, PRECIO_JUDITOADS, PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "./pricing";
import type { Metadata } from "next";
import { dictCitas } from "@/content/citas";
import { dictBorrador } from "@/content/borrador";
import { DESDE_JUDITOS } from "@/content/juditos";

/**
 * SEO por página: título único con keywords, descripción, canonical y
 * hreflang. Estrategia del dueño: la marca "Judo Marketing" siempre
 * presente para ganar la búsqueda de marca frente a los artículos sobre
 * "estrategia judo en marketing".
 */

export const SITE_URL = "https://www.judomarketing.net";

type PageKey =
  | "services"
  | "diagnostic"
  | "showcase"
  | "about"
  | "contact"
  | "legal"
  | "mentalHealth"
  | "websiteDesignMiami"
  | "restaurantWebsites"
  | "bookingWebsites"
  // Plan Citas (docs/CITAS.md, 19 dic 2026)
  | "citas"
  // Borrador gratis, uno de los tres caminos de los websites (21 dic 2026)
  | "borrador"
  // Las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md, 14 dic 2026)
  | "seo"
  | "googleAds"
  | "socialAds"
  | "growth"
  | "appDevelopment"
  | "websiteDesign"
  // Automatizaciones y agentes virtuales (Juditos), 22 dic 2026
  | "automations";

const PATHS: Record<PageKey | "home", { en: string; es: string }> = {
  home: { en: "/", es: "/es" },
  services: { en: "/services", es: "/es/servicios" },
  diagnostic: { en: "/diagnostic", es: "/es/diagnostico" },
  showcase: { en: "/showcase", es: "/es/showcase" },
  about: { en: "/about", es: "/es/nosotros" },
  contact: { en: "/contact", es: "/es/contacto" },
  legal: { en: "/legal", es: "/es/legal" },
  mentalHealth: { en: "/mental-health", es: "/es/salud-mental" },
  websiteDesignMiami: { en: "/website-design-miami", es: "/es/diseno-paginas-web-miami" },
  restaurantWebsites: { en: "/restaurant-websites", es: "/es/paginas-web-restaurantes" },
  bookingWebsites: { en: "/booking-websites", es: "/es/paginas-web-con-citas" },
  citas: { en: "/booking-site", es: "/es/citas" },
  borrador: { en: "/free-draft", es: "/es/borrador-gratis" },
  seo: { en: "/seo", es: "/es/posicionamiento-web" },
  googleAds: { en: "/google-ads", es: "/es/publicidad-en-google" },
  socialAds: { en: "/social-media-ads", es: "/es/anuncios-en-redes-sociales" },
  growth: { en: "/growth-strategy", es: "/es/estrategia-para-escalar" },
  appDevelopment: { en: "/app-development", es: "/es/desarrollo-de-apps" },
  websiteDesign: { en: "/website-design", es: "/es/diseno-paginas-web" },
  automations: { en: "/automations", es: "/es/automatizaciones" },
};

/** La dirección completa de una página pública en un idioma. */
export function urlDe(page: PageKey | "home", locale: string): string {
  return `${SITE_URL}${PATHS[page][locale === "es" ? "es" : "en"]}`;
}

const COPY: Record<PageKey, Record<"en" | "es", { title: string; description: string }>> = {
  // Plan Citas: los textos viven con los de la página (src/content/citas.ts).
  citas: { en: dictCitas("en").meta, es: dictCitas("es").meta },
  borrador: { en: dictBorrador("en").meta, es: dictBorrador("es").meta },
  // Las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md, sección 3, 14
  // dic 2026): sin Miami, la búsqueda al principio, título de 60 caracteres o
  // menos y descripción de 155 o menos. Los precios salen de pricing.json.
  seo: {
    en: {
      title: "SEO Services for Small Business | Judo Marketing",
      description: `SEO services for small businesses: get found on Google, Bing, Maps and AI answers, in English and Spanish. Start with a ${usd(PRECIO_DIAGNOSTICO)} diagnostic.`,
    },
    es: {
      title: "Posicionamiento Web y Agencia SEO | Judo Marketing",
      description: `Posicionamiento web y SEO para negocios: sal en Google, Bing, Maps y las respuestas de la IA, en español y en inglés. Empieza con un diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}.`,
    },
  },
  googleAds: {
    en: {
      title: "Google Ads Management for Small Business | Judo Marketing",
      description: `Google Ads management for small businesses: we build, measure and adjust your campaigns. You set the budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, paid to Google.`,
    },
    es: {
      title: "Publicidad en Google: Gestión de Google Ads | Judo Marketing",
      description: `Publicidad en Google y gestión de Google Ads: armamos, medimos y ajustamos tus campañas. Tú pones el presupuesto, desde ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} al día.`,
    },
  },
  socialAds: {
    en: {
      title: "Facebook and Instagram Ads Management | Judo Marketing",
      description: `Facebook and Instagram ads management, done for you: ads, videos and campaigns we run and adjust. You set the budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day.`,
    },
    es: {
      title: "Agencia de Anuncios en Facebook e Instagram | Judo Marketing",
      description: `Agencia de anuncios en Facebook e Instagram: creamos, publicamos y ajustamos tus anuncios por ti. Tú pones el presupuesto, desde ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} al día.`,
    },
  },
  growth: {
    en: {
      title: "Scale Your Business Online: Growth Strategy | Judo Marketing",
      description: `How to scale a business online: we study your business and your competitors and give you a strategy with dates. Start with a ${usd(PRECIO_DIAGNOSTICO)} diagnostic.`,
    },
    es: {
      title: "Cómo Escalar tu Negocio en Internet | Judo Marketing",
      description: `Estrategias para escalar un negocio en internet: estudiamos tu negocio y tu competencia y te damos un plan con fechas. Diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}.`,
    },
  },
  appDevelopment: {
    en: {
      title: "Custom App Development for Businesses | Judo Marketing",
      description: `Custom app development for businesses: web apps, iOS and Android apps and automations. Phone apps from ${precioTexto("apps")} a month. Your code after 12 months.`,
    },
    es: {
      title: "Desarrollo de Aplicaciones a Medida | Judo Marketing",
      description: `Desarrollo de aplicaciones a medida: aplicaciones web, apps para iOS y Android y automatizaciones. Apps desde ${precioTexto("apps")} al mes. El código es tuyo.`,
    },
  },
  websiteDesign: {
    en: {
      title: "Website Design for Small Business | Judo Marketing",
      description: `Website design for small businesses, in English and Spanish. From ${precioDesde()} a month with your own admin panel, hosting and support. See real examples.`,
    },
    es: {
      title: "Diseño de Páginas Web para Negocios | Judo Marketing",
      description: `Diseño de páginas web para negocios, en español y en inglés. Desde ${precioDesde()} al mes con tu panel de control, alojamiento y soporte. Mira ejemplos reales.`,
    },
  },
  // Automatizaciones y agentes virtuales (Junior, 22 dic 2026): los Juditos y
  // las automatizaciones a la medida. Precios de pricing.json (juditos).
  automations: {
    en: {
      title: "AI Virtual Agents and Automations | Judo Marketing",
      description: `Juditos answer your customers on Instagram, Facebook, WhatsApp and your website, and book appointments. From ${DESDE_JUDITOS}/month, live in under ${JUDITOS.diasHabiles} business days.`,
    },
    es: {
      title: "Agentes Virtuales con IA y Automatización | Judo Marketing",
      description: `Los Juditos contestan a tus clientes en Instagram, Facebook, WhatsApp y tu página web, y agendan citas. Desde ${DESDE_JUDITOS}/mes, listos en menos de ${JUDITOS.diasHabiles} días hábiles.`,
    },
  },
  // Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md, 7 dic 2026).
  // Título de 60 caracteres o menos y descripción de 155 o menos, con la
  // palabra clave al principio. Desde el 14 dic 2026 solo la de diseño web
  // dice «Miami» (es la página local); las de rubro, no. El precio sale de
  // pricing.json.
  websiteDesignMiami: {
    es: {
      title: "Diseño de Páginas Web en Miami, en Español | Judo Marketing",
      description: `Diseño de páginas web en Miami para negocios pequeños, en español e inglés. Desde ${precioDesde()} al mes, con tu panel de control, hosting y soporte.`,
    },
    en: {
      title: "Website Design in Miami for Small Business | Judo Marketing",
      description: `Website design in Miami for small businesses, in English and Spanish. From ${precioDesde()} a month with your own admin panel, hosting and support.`,
    },
  },
  // Restaurantes y citas, sin Miami desde el 14 dic 2026: sirven a todo EE. UU.
  // y Latinoamérica (docs/POSICIONAMIENTO-JUDO.md). La de Miami se queda local.
  restaurantWebsites: {
    es: {
      title: "Páginas Web para Restaurantes con Pedidos | Judo Marketing",
      description: `Páginas web para restaurantes con pedidos en tu propia web, sin apps de terceros. Desde ${precioDesde()} al mes, en español y en inglés. Mira ejemplos reales.`,
    },
    en: {
      title: "Restaurant Websites with Online Ordering | Judo Marketing",
      description: `Restaurant websites with online ordering on your own site, no third-party apps. From ${precioDesde()} a month, in English and Spanish. See real examples.`,
    },
  },
  bookingWebsites: {
    es: {
      title: "Página Web con Sistema de Citas | Judo Marketing",
      description: `Página web con sistema de citas para barberías, salones, clínicas y terapias. Diseño $0 y ${usd(PLAN_CITAS.mensual)} al mes, con recordatorio por texto. En español y en inglés.`,
    },
    en: {
      title: "Websites with Online Booking for Businesses | Judo Marketing",
      description: `Websites with online booking for barbershops, salons, clinics and therapists. $0 design and ${usd(PLAN_CITAS.mensual)} a month, with text reminders. English and Spanish.`,
    },
  },
  mentalHealth: {
    es: {
      title: "Páginas Web para Salud Mental y Terapia ABA | Judo Marketing",
      description: `Páginas web y portales para clínicas de salud mental, terapia ABA y consejería: verificación de seguro y formulario de ingreso. Desde ${precioDesde()} al mes.`,
    },
    en: {
      title: "Websites for Mental Health & ABA Therapy | Judo Marketing",
      description: `Websites and portals for mental health clinics, ABA therapy and counseling: insurance check, intake forms and waitlists. From ${precioDesde()} a month.`,
    },
  },
  services: {
    es: {
      title: "Apps, Páginas Web, Anuncios y Agentes IA | Judo Marketing",
      description:
        `Desarrollo de apps, páginas web con diseño $0 y ${usd(PLAN_CITAS.mensual)}/mes, diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}, anuncios en redes desde ${usd(PRECIO_JUDITOADS)}/mes y agentes virtuales desde ${DESDE_JUDITOS}/mes.`,
    },
    en: {
      title: "Apps, Websites, Social Ads and AI Agents | Judo Marketing",
      description:
        `App development, websites with $0 design and ${usd(PLAN_CITAS.mensual)}/mo hosting, a ${usd(PRECIO_DIAGNOSTICO)} diagnostic, social media ads from ${usd(PRECIO_JUDITOADS)}/mo and AI agents from ${DESDE_JUDITOS}/mo.`,
    },
  },
  // El diagnóstico se busca como «website audit», «SEO audit», «auditoría
  // SEO» y «diagnóstico de marketing digital» (POSICIONAMIENTO-JUDO.md).
  diagnostic: {
    es: {
      title: `Auditoría SEO y de tu Página Web por ${usd(PRECIO_DIAGNOSTICO)} | Judo Marketing`,
      description: `Diagnóstico de marketing digital: auditoría SEO y de tu página web, Google, Maps, la IA, tus redes y tu competencia. PDF en ${DIAS_DIAGNOSTICO} días hábiles por ${usd(PRECIO_DIAGNOSTICO)}.`,
    },
    en: {
      title: `Website & SEO Audit for ${usd(PRECIO_DIAGNOSTICO)} | Judo Marketing`,
      description: `Website audit, SEO audit and online presence audit: Google, Maps, AI search, your social media and your competitors. A PDF in ${DIAS_DIAGNOSTICO} business days for ${usd(PRECIO_DIAGNOSTICO)}.`,
    },
  },
  showcase: {
    es: {
      title: "Portafolio: Páginas Web que Hemos Hecho | Judo Marketing",
      description:
        "Páginas web reales hechas por Judo Marketing para negocios de EE. UU. y Latinoamérica: tiendas, citas, delivery y servicios. Entra a cada una.",
    },
    en: {
      title: "Showcase: Websites We've Built | Judo Marketing",
      description:
        "Real websites built by Judo Marketing for businesses in the US and Latin America: online stores, bookings, delivery and services. Open each one.",
    },
  },
  about: {
    es: {
      title: "Nosotros: La Estrategia Judo en Marketing | Judo Marketing",
      description:
        "Judo Marketing es una agencia de marketing digital bilingüe de Miami: ayudamos a negocios de EE. UU. y Latinoamérica a ganarle a competidores más grandes.",
    },
    en: {
      title: "About Us: The Judo Strategy in Marketing | Judo Marketing",
      description:
        "Judo Marketing is a bilingual digital marketing agency from Miami: we help small businesses in the US and Latin America outrank bigger competitors.",
    },
  },
  contact: {
    es: {
      title: "Contacto: Agenda una Videollamada | Judo Marketing",
      description: `Habla con una persona: WhatsApp +1 305 934 9981, el formulario o una videollamada por Google Meet. O empieza con el diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}.`,
    },
    en: {
      title: "Contact: Book a Video Call | Judo Marketing",
      description: `Talk to a real person: WhatsApp +1 305 934 9981, the contact form or a Google Meet video call. Or start with the ${usd(PRECIO_DIAGNOSTICO)} diagnostic.`,
    },
  },
  legal: {
    es: {
      title: "Términos y Política de Servicio | Judo Marketing",
      description:
        "Política de servicio y acuerdo de clientes de Judo Marketing. Transparencia total: garantía del primer mes, propiedad del código y condiciones claras.",
    },
    en: {
      title: "Service Policy & Terms | Judo Marketing",
      description:
        "Judo Marketing's service policy and client agreement. Full transparency: first-month guarantee, code ownership, and clear conditions.",
    },
  },
};

/**
 * Keywords de la página de servicios, una o dos por cada uno de los cuatro
 * servicios (7 de diciembre de 2026). Google ya no lee la etiqueta keywords
 * para posicionar, pero Bing sí la considera y a los dos les sirve que estos
 * términos existan de verdad en el texto de la página, que es donde también
 * están. Las de JuditoADS salieron de aquí: es un negocio aparte.
 */
const KEYWORDS_SERVICIOS: Record<"en" | "es", string[]> = {
  es: [
    "agencia de marketing digital",
    "posicionamiento web",
    "agencia seo",
    "publicidad en google",
    "anuncios en facebook e instagram para negocios",
    "diseño de paginas web para negocios",
    "paginas web por suscripcion",
    "desarrollo de aplicaciones a medida",
    "automatizacion para pequeños negocios",
    "agentes virtuales para negocios",
    "diagnostico de marketing digital",
  ],
  en: [
    "digital marketing agency",
    "seo services for small business",
    "google ads management",
    "facebook and instagram ads management",
    "website design for small business",
    "subscription website design",
    "custom app development",
    "business automation for small business",
    "ai virtual agents for small business",
    "online presence audit",
  ],
};

/**
 * Keywords del nicho de salud mental (Junior, 2 de octubre de 2026). Viven
 * también en docs/BUSCADORES.md y en el texto de la página /salud-mental, que es
 * donde Google las lee de verdad.
 */
const KEYWORDS_SALUD_MENTAL: Record<"en" | "es", string[]> = {
  es: [
    "página web para clínica de salud mental",
    "diseño web para terapia ABA",
    "marketing para centros de terapia ABA",
    "página web para psicólogos",
    "página web para consultorio de psicología",
    "marketing para clínicas de salud mental en Miami",
    "página web para centro de autismo",
    "página web para terapia del habla",
    "sistema de citas para terapeutas",
    "verificación de seguro en línea para clínicas",
    "página web para centro de consejería",
    "marketing para centros de tratamiento de adicciones",
  ],
  en: [
    "mental health website design",
    "ABA therapy website design",
    "marketing for ABA therapy providers",
    "website for therapists in Florida",
    "behavioral health marketing agency Miami",
    "psychology practice website",
    "counseling center website",
    "autism center website",
    "speech therapy website design",
    "insurance verification form for clinics",
    "RBT recruiting website",
    "addiction treatment center marketing",
  ],
};

/**
 * Keywords de las tres páginas para buscadores (docs/BUSCADORES.md, «Palabras
 * clave»). También están en el texto de cada página, que es donde cuentan.
 */
const KEYWORDS_LANDINGS: Record<"websiteDesignMiami" | "restaurantWebsites" | "bookingWebsites", Record<"en" | "es", string[]>> = {
  websiteDesignMiami: {
    es: [
      "diseño de paginas web miami",
      "paginas web para negocios pequeños",
      "pagina web mensual",
      "diseño de paginas web en español estados unidos",
      "hacer una pagina web para mi negocio",
    ],
    en: [
      "website design miami",
      "website design for small business miami",
      "affordable website design miami",
      "small business website monthly subscription",
      "bilingual website design miami",
    ],
  },
  restaurantWebsites: {
    es: [
      "pagina web para restaurante",
      "paginas web para restaurantes",
      "pedidos en linea para restaurantes",
      "pagina web con menu y pedidos",
    ],
    en: [
      "restaurant website design",
      "restaurant websites",
      "online ordering website for restaurants",
      "restaurant website without third-party apps",
    ],
  },
  bookingWebsites: {
    es: [
      "pagina web con sistema de citas",
      "pagina web para barberias",
      "pagina web para salon de belleza",
      "citas en linea para clinicas",
    ],
    en: [
      "booking website for barbershop",
      "booking website for salon",
      "website with online booking",
      "appointment booking website for clinics",
    ],
  },
};

/**
 * Keywords de las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md,
 * sección 3: una página por búsqueda). «publicidad en Meta» y «publicidad en
 * redes sociales» no van aquí: son de JuditoADS. Lo local («Miami») se queda
 * en las páginas de Miami.
 */
const KEYWORDS_PAGINAS_SERVICIO: Record<
  "seo" | "googleAds" | "socialAds" | "growth" | "appDevelopment" | "websiteDesign",
  Record<"en" | "es", string[]>
> = {
  seo: {
    en: ["seo services for small business", "seo agency", "seo in spanish", "local seo", "ai search optimization"],
    es: ["posicionamiento web", "posicionamiento seo", "agencia seo", "seo en español", "salir en google"],
  },
  googleAds: {
    en: ["google ads management", "google ads agency", "google ads for small business", "google ads in spanish"],
    es: ["publicidad en google", "gestión de google ads", "agencia de google ads", "anuncios en google para negocios"],
  },
  socialAds: {
    en: ["facebook and instagram ads management", "social media ads agency", "facebook ads agency", "instagram ads for small business"],
    es: ["agencia de anuncios en facebook e instagram", "anuncios en facebook para negocios", "anuncios en instagram para negocios", "manejo de anuncios en facebook e instagram"],
  },
  growth: {
    en: ["how to scale a business online", "business growth strategy", "digital marketing strategy for small business", "grow my business online"],
    es: ["estrategias para escalar un negocio en internet", "consultoría para escalar negocios", "cómo escalar un negocio", "estrategia de marketing digital"],
  },
  appDevelopment: {
    en: ["custom app development", "web application development", "mobile app development for small business", "business automation"],
    es: ["desarrollo de aplicaciones a medida", "desarrollo de apps para negocios", "aplicaciones web a medida", "automatización para negocios"],
  },
  websiteDesign: {
    en: ["website design for small business", "subscription website", "small business website", "bilingual website design"],
    es: ["diseño de páginas web para negocios", "página web por suscripción", "página web para mi negocio", "diseño de páginas web en español"],
  },
};

/** Keywords de la página de automatizaciones y agentes virtuales (22 dic 2026). */
const KEYWORDS_AUTOMATIZACIONES: Record<"en" | "es", string[]> = {
  en: ["ai virtual agent for small business", "ai chatbot for instagram and whatsapp", "appointment booking chatbot", "business automation for small business", "ai receptionist"],
  es: ["agente virtual con ia para negocios", "chatbot para instagram y whatsapp", "chatbot que agenda citas", "automatización para negocios", "asistente virtual para negocios"],
};

/** Canonical y hreflang de la portada; el título y la descripción los pone el layout. */
export function homeAlternates(locale: string): Metadata["alternates"] {
  const loc = locale === "es" ? "es" : "en";
  return {
    canonical: `${SITE_URL}${PATHS.home[loc]}`,
    languages: {
      en: `${SITE_URL}${PATHS.home.en}`,
      es: `${SITE_URL}${PATHS.home.es}`,
      "x-default": `${SITE_URL}${PATHS.home.en}`,
    },
  };
}

/**
 * Páginas que no deben salir en Google: el checkout, el portal de admin, la
 * demo de suspensión. Llevan noindex y su propio canonical, para que ninguna
 * herede la de la portada y aparezca como duplicado de la home.
 */
export function privateMetadata(path: string): Metadata {
  return {
    robots: { index: false, follow: false },
    alternates: { canonical: `${SITE_URL}${path}` },
  };
}

export function pageMetadata(page: PageKey, locale: string): Metadata {
  const loc = locale === "es" ? "es" : "en";
  const { title, description } = COPY[page][loc];
  const paths = PATHS[page];
  return {
    title,
    description,
    ...(page === "services" ? { keywords: KEYWORDS_SERVICIOS[loc] } : {}),
    ...(page === "mentalHealth" ? { keywords: KEYWORDS_SALUD_MENTAL[loc] } : {}),
    ...(page === "automations" ? { keywords: KEYWORDS_AUTOMATIZACIONES[loc] } : {}),
    ...(page in KEYWORDS_LANDINGS ? { keywords: KEYWORDS_LANDINGS[page as keyof typeof KEYWORDS_LANDINGS][loc] } : {}),
    ...(page in KEYWORDS_PAGINAS_SERVICIO
      ? { keywords: KEYWORDS_PAGINAS_SERVICIO[page as keyof typeof KEYWORDS_PAGINAS_SERVICIO][loc] }
      : {}),
    alternates: {
      canonical: `${SITE_URL}${paths[loc]}`,
      languages: {
        en: `${SITE_URL}${paths.en}`,
        es: `${SITE_URL}${paths.es}`,
        "x-default": `${SITE_URL}${paths.en}`,
      },
    },
    // La imagen es la que hace que WhatsApp, Facebook y LinkedIn muestren
    // una vista previa al pegar el enlace; sin ella la tarjeta sale vacía.
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${paths[loc]}`,
      images: [{ url: "/brand/og-thumbnail-v2.jpg", width: 1200, height: 800, alt: "Judo Marketing · Smart marketing solutions that grow your business" }],
    },
  };
}
