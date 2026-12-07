import { DIAS_DIAGNOSTICO, precioDesde, PRECIO_DIAGNOSTICO, usd } from "./pricing";
import type { Metadata } from "next";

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
  | "bookingWebsites";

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
};

/** La dirección completa de una página pública en un idioma. */
export function urlDe(page: PageKey | "home", locale: string): string {
  return `${SITE_URL}${PATHS[page][locale === "es" ? "es" : "en"]}`;
}

const COPY: Record<PageKey, Record<"en" | "es", { title: string; description: string }>> = {
  // Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md, 7 dic 2026).
  // Título de 60 caracteres o menos y descripción de 155 o menos, los dos con
  // la palabra clave y «Miami». El precio sale de pricing.json.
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
  restaurantWebsites: {
    es: {
      title: "Páginas Web para Restaurantes en Miami | Judo Marketing",
      description: `Páginas web para restaurantes en Miami, con pedidos en tu propia web y sin apps de terceros. Desde ${precioDesde()} al mes. Mira ejemplos reales.`,
    },
    en: {
      title: "Restaurant Website Design in Miami | Judo Marketing",
      description: `Restaurant websites in Miami with online ordering on your own site, no third-party apps. From ${precioDesde()} a month. See real examples.`,
    },
  },
  bookingWebsites: {
    es: {
      title: "Página Web con Sistema de Citas en Miami | Judo Marketing",
      description: `Página web con sistema de citas para barberías, salones, clínicas y terapias en Miami. Tu cliente elige día y hora. Desde ${precioDesde()} al mes.`,
    },
    en: {
      title: "Websites with Online Booking in Miami | Judo Marketing",
      description: `Websites with online booking for barbershops, salons, clinics and therapists in Miami. Customers pick a day and time. From ${precioDesde()} a month.`,
    },
  },
  mentalHealth: {
    es: {
      title: "Páginas Web para Clínicas de Salud Mental y Terapia ABA | Judo Marketing",
      description: `Websites, portales y asistentes para clínicas de salud mental, terapia ABA, consejería y psicología en Florida. Verificación de seguro, formulario de ingreso y lista de espera. Desde ${precioDesde()} al mes.`,
    },
    en: {
      title: "Websites for Mental Health Clinics & ABA Therapy Providers | Judo Marketing",
      description: `Websites, portals and AI assistants for mental health clinics, ABA therapy, counseling and psychology practices in Florida. Insurance check, intake forms and waitlists. From ${precioDesde()} a month.`,
    },
  },
  services: {
    es: {
      title: "Páginas Web, Apps, Automatizaciones y Anuncios en Miami | Judo Marketing",
      description:
        `Websites desde ${precioDesde()} al mes con tu propio panel, apps y automatizaciones, un Full Diagnostic de ${usd(PRECIO_DIAGNOSTICO)} y anuncios en Meta y Google con el presupuesto que tú pones. Miami, en español y en inglés.`,
    },
    en: {
      title: "Websites, Apps, Automations & Paid Ads in Miami | Judo Marketing",
      description:
        `Websites from ${precioDesde()} a month with your own admin panel, apps and automations, a ${usd(PRECIO_DIAGNOSTICO)} Full Diagnostic, and paid ads on Meta and Google with the budget you set. Miami, in English and Spanish.`,
    },
  },
  diagnostic: {
    es: {
      title: `Diagnóstico de tu Website y tu Presencia en Internet por $${PRECIO_DIAGNOSTICO} | Judo Marketing`,
      description: `Full Diagnostic de Judo Marketing: revisamos tu website, Google, Google Maps, la IA (ChatGPT, Gemini, Claude, Perplexity), tus redes y tu competencia. Informe en PDF en ${DIAS_DIAGNOSTICO} días hábiles por $${PRECIO_DIAGNOSTICO}.`,
    },
    en: {
      title: `Website & Online Presence Diagnostic for $${PRECIO_DIAGNOSTICO} | Judo Marketing`,
      description: `Judo Marketing's Full Diagnostic reviews your website, Google, Google Maps, AI search (ChatGPT, Gemini, Claude, Perplexity), your social media and your competitors. A PDF report in ${DIAS_DIAGNOSTICO} business days for $${PRECIO_DIAGNOSTICO}.`,
    },
  },
  showcase: {
    es: {
      title: "Showcase: Páginas Web que Hemos Hecho en Miami | Judo Marketing",
      description:
        "Mira páginas web reales hechas por Judo Marketing en Miami: tiendas online, apps de delivery y sitios de servicios. Entra a cada una y compruébalo tú mismo.",
    },
    en: {
      title: "Showcase: Websites We've Built in Miami | Judo Marketing",
      description:
        "See real websites built by Judo Marketing in Miami: online stores, delivery apps, and service sites. Open each one and judge for yourself.",
    },
  },
  about: {
    es: {
      title: "Nosotros: La Estrategia Judo Aplicada al Marketing | Judo Marketing",
      description:
        "Judo Marketing es la agencia de Miami que aplica la estrategia judo al marketing real: ayudamos a negocios pequeños a competir contra gigantes con tecnología e inteligencia artificial.",
    },
    en: {
      title: "About Us: The Judo Strategy Applied to Marketing | Judo Marketing",
      description:
        "Judo Marketing is the Miami agency that applies the judo strategy to real marketing: we help small businesses compete against giants using technology and artificial intelligence.",
    },
  },
  contact: {
    es: {
      title: "Contacto: Agenda tu Llamada o Videollamada | Judo Marketing",
      description:
        "Hablemos de tu proyecto: WhatsApp +1 305 934 9981, formulario de contacto o agenda una videollamada por Google Meet. Judo Marketing, 66 W Flagler St, Miami, FL.",
    },
    en: {
      title: "Contact: Book a Call or Google Meet | Judo Marketing",
      description:
        "Let's talk about your project: WhatsApp +1 305 934 9981, contact form, or book a Google Meet call. Judo Marketing, 66 W Flagler St, Miami, FL.",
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
    "diseño de paginas web miami",
    "paginas web por suscripcion",
    "desarrollo de apps para negocios",
    "automatizacion para pequeños negocios",
    "chat con inteligencia artificial que agenda citas",
    "diagnostico de presencia en internet",
    "anuncios en facebook e instagram para negocios",
    "publicidad en google para pequeños negocios",
    "agencia de marketing en miami",
  ],
  en: [
    "website design miami",
    "subscription website design",
    "app development for small business",
    "business automation for small business",
    "ai chat that books appointments",
    "online presence audit",
    "facebook and instagram ads management",
    "google ads for small business",
    "marketing agency miami",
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
      "paginas web para restaurantes miami",
      "pedidos en linea para restaurantes",
      "pagina web con menu y pedidos",
    ],
    en: [
      "restaurant website design miami",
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
      "website with online booking miami",
      "appointment booking website for clinics",
    ],
  },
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
    ...(page in KEYWORDS_LANDINGS ? { keywords: KEYWORDS_LANDINGS[page as keyof typeof KEYWORDS_LANDINGS][loc] } : {}),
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
