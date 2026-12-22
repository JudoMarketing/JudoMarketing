import type { IconName } from "@/components/Icono";
import type { Sitio } from "@/content/landings";
import {
  cuotaInicioTexto,
  DIAS_DIAGNOSTICO,
  mesesGratisPagoUnico,
  JUDITOS,
  pagoUnicoTexto,
  PLAN_CITAS,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRECIO_JUDITOADS,
  PRESUPUESTO_MINIMO_ANUNCIOS,
  usd,
} from "@/lib/pricing";
import type { Ruta } from "@/content/categorias";

/**
 * Las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md, sección 3; sitio
 * nuevo del 14 de diciembre de 2026): una por búsqueda, en inglés y en
 * español, sin Miami en el título. Las pinta src/components/LandingServicio.tsx;
 * el título y la descripción de cada una viven en src/lib/seo.ts (COPY).
 *
 * Reglas del texto:
 * - frases de una idea, listas cortas, sin emojis ni rayas largas;
 * - solo lo que Judo hace de verdad (pricing.json, messages «services»,
 *   docs/vendito/decisiones.md); nada de cifras de resultados ni garantías;
 * - los anuncios: el presupuesto lo pone el cliente, desde $5 al día, y se
 *   paga directo a Google o a Meta; el manejo no tiene precio fijado;
 * - en español, «página web» y «anuncios», nunca «website» ni «ads»;
 * - /social-media-ads es el servicio manejado («lo hacemos por ti»): la
 *   búsqueda «publicidad en Meta / en redes sociales» es de otro negocio.
 *
 * Los precios no se escriben aquí: van como {marcas} que llenar() cambia por
 * lo que dice src/content/pricing.json.
 */

export const SERVICIOS = ["seo", "googleAds", "socialAds", "growth", "appDevelopment", "websiteDesign"] as const;
export type Servicio = (typeof SERVICIOS)[number];

/** La ruta interna de cada una (la de next-intl, en src/i18n/routing.ts). */
export const RUTA_SERVICIO = {
  seo: "/seo",
  googleAds: "/google-ads",
  socialAds: "/social-media-ads",
  growth: "/growth-strategy",
  appDevelopment: "/app-development",
  websiteDesign: "/website-design",
} as const satisfies Record<Servicio, string>;

/**
 * La familia de servicio. Desde el 22 de diciembre de 2026 todas llevan el
 * mismo color (el morado de la casa, globals.css): se queda como etiqueta.
 */
export type Familia = "websites" | "ads" | "ai" | "diag";

type Grupo = { title: string; items: string[]; familia?: Familia };
type Pregunta = { q: string; a: string };

/** Una opción dentro de la categoría (por ejemplo, JuditoADS o lo hacemos por ti). */
export type Opcion = {
  etiqueta: string;
  nombre: string;
  /** La cifra grande, con {marcas}; vacía si la opción no lleva precio. */
  precio: string;
  despues: string;
  nota: string;
  puntos: string[];
  cta: string;
  /** Ruta interna, o la app hermana (/juditoads) con `externa`. */
  href: Ruta | string;
  hrefEs?: string;
  externa?: boolean;
  destacada?: boolean;
};

export type Pagina = {
  /** El nombre corto: enlaces entre páginas hermanas, migas y el Service del JSON-LD. */
  nav: string;
  kicker: string;
  /** El H1: qué hacemos y para quién. */
  h1: string;
  intro: string;
  trust: string[];
  includedTitle: string;
  included: Grupo[];
  /** Solo si la página lleva sitios del showcase como prueba. */
  examples?: { title: string; sub: string };
  /** Lo que no prometemos, dicho de frente (SEO y anuncios). */
  honest?: string;
  /** El bloque de precio o de presupuesto, si la página lo lleva. */
  price?: { title: string; sub: string };
  /** Las formas de contratar dentro de la categoría, en tarjetas, debajo de la entrada. */
  opciones?: { kicker: string; title: string; items: Opcion[] };
  serviceType: string;
  faq: Pregunta[];
};

type Ficha = {
  familia: Familia;
  icono: IconName;
  ejemplos?: readonly Sitio[];
  /** Qué precio enseña: el plan Esencial, las apps o el presupuesto de anuncios. */
  precio?: "essential" | "apps" | "presupuesto";
  /** Dónde se paga el presupuesto, si es de anuncios. */
  plataforma?: string;
  en: Pagina;
  es: Pagina;
};

/** Cambia las {marcas} del texto por los precios de pricing.json. */
export function llenar(texto: string): string {
  return texto
    .replaceAll("{diagnostic}", usd(PRECIO_DIAGNOSTICO))
    .replaceAll("{days}", String(DIAS_DIAGNOSTICO))
    .replaceAll("{budget}", usd(PRESUPUESTO_MINIMO_ANUNCIOS))
    .replaceAll("{essential}", precioTexto("essential"))
    .replaceAll("{setup}", cuotaInicioTexto("essential"))
    .replaceAll("{oneTime}", pagoUnicoTexto("essential") ?? "")
    .replaceAll("{free}", String(mesesGratisPagoUnico("essential")))
    .replaceAll("{apps}", precioTexto("apps"))
    .replaceAll("{appsSetup}", cuotaInicioTexto("apps"))
    .replaceAll("{appsOneTime}", pagoUnicoTexto("apps") ?? "")
    .replaceAll("{appsFree}", String(mesesGratisPagoUnico("apps")))
    .replaceAll("{citas}", usd(PLAN_CITAS.mensual))
    .replaceAll("{juditos}", usd(JUDITOS.planes.contesta.precio))
    .replaceAll("{juditoads}", usd(PRECIO_JUDITOADS));
}

/** Lo que se repite en las seis páginas. */
export const COMUN = {
  en: {
    diagnosticCta: "Get my {diagnostic} diagnostic",
    callCta: "Or book a video call",
    examplesKicker: "Live today",
    seeShowcase: "See all our work",
    includedKicker: "What's included",
    honestKicker: "No empty promises",
    priceKicker: "Price",
    budgetKicker: "Your budget",
    from: "from",
    perMonth: "/mo",
    perDay: "/day",
    setupFee: "+ {fee} one-time setup",
    oneTime: "or the full year at once: {total}, with {free} months free and no setup fee",
    budgetNote: "Paid directly to {platform}. Management goes in the monthly plan from your diagnostic.",
    essentialName: "Essential Website",
    guarantee: "Delivered in under a month, or we refund your first payment.",
    appsName: "Phone apps",
    stepsKicker: "How we start",
    stepsTitle: "Three steps, starting with the diagnostic",
    steps: [
      { title: "The {diagnostic} diagnostic", text: "We study your business and your competitors. PDF in {days} business days." },
      { title: "Your strategy, with dates", text: "What to do first, what it costs and by when." },
      { title: "We do it and measure it", text: "Every month you see what changed." },
    ],
    closeKicker: "Start here",
    closeTitle: "Start with the {diagnostic} diagnostic",
    closeBody: "We study your business and your competitors and give you the strategy, with dates.",
    closeNote: "One payment · PDF in {days} business days · No commitment",
    faqTitle: "Frequently asked questions",
    moreTitle: "Other services",
    byIndustry: "Websites by type of business",
    industries: {
      websiteDesignMiami: "Website design in Miami",
      restaurantWebsites: "Restaurant websites",
      bookingWebsites: "Websites with online booking",
      mentalHealth: "Mental health and ABA therapy",
    },
    home: "Home",
    services: "Services",
    automations: "Automations and virtual agents",
    diagnostic: "{diagnostic} diagnostic",
  },
  es: {
    diagnosticCta: "Quiero mi diagnóstico de {diagnostic}",
    callCta: "O agenda una videollamada",
    examplesKicker: "En línea hoy",
    seeShowcase: "Ver todos nuestros trabajos",
    includedKicker: "Qué incluye",
    honestKicker: "Sin promesas vacías",
    priceKicker: "Precio",
    budgetKicker: "Tu presupuesto",
    from: "desde",
    perMonth: "/mes",
    perDay: "/día",
    setupFee: "+ {fee} de inicio, una sola vez",
    oneTime: "o el año completo de una vez: {total}, con {free} meses gratis y sin cuota de inicio",
    budgetNote: "Se lo pagas directo a {platform}. El manejo va en el plan mensual que sale de tu diagnóstico.",
    essentialName: "Página web Esencial",
    guarantee: "Lista en menos de un mes, o te devolvemos tu primer pago.",
    appsName: "Apps para teléfonos",
    stepsKicker: "Cómo empezamos",
    stepsTitle: "Tres pasos, y el primero es el diagnóstico",
    steps: [
      { title: "El diagnóstico de {diagnostic}", text: "Estudiamos tu negocio y tu competencia. PDF en {days} días hábiles." },
      { title: "Tu estrategia, con fechas", text: "Qué hacer primero, cuánto cuesta y para cuándo." },
      { title: "La ejecutamos y la medimos", text: "Cada mes ves qué cambió." },
    ],
    closeKicker: "Empieza aquí",
    closeTitle: "Empieza con el diagnóstico de {diagnostic}",
    closeBody: "Estudiamos tu negocio y tu competencia y te entregamos la estrategia, con fechas.",
    closeNote: "Un solo pago · PDF en {days} días hábiles · Sin compromiso",
    faqTitle: "Preguntas frecuentes",
    moreTitle: "Otros servicios",
    byIndustry: "Páginas web por tipo de negocio",
    industries: {
      websiteDesignMiami: "Diseño de páginas web en Miami",
      restaurantWebsites: "Páginas web para restaurantes",
      bookingWebsites: "Páginas web con citas",
      mentalHealth: "Salud mental y terapia ABA",
    },
    home: "Inicio",
    services: "Servicios",
    automations: "Automatizaciones y agentes virtuales",
    diagnostic: "Diagnóstico de {diagnostic}",
  },
} as const;

/* Lo que se repite entre las dos páginas de anuncios. */
const MES_ANUNCIOS = {
  en: {
    title: "Every month",
    items: ["We measure what each customer costs you", "We keep what works and turn off what doesn't", "We adjust them with you"],
  },
  es: {
    title: "Cada mes",
    items: ["Medimos cuánto te cuesta cada cliente", "Dejamos lo que funciona y apagamos lo que no", "Los ajustamos contigo"],
  },
};
const HONESTO_ANUNCIOS = {
  en: "We don't promise numbers: we keep what works and turn off what doesn't.",
  es: "No prometemos números: dejamos lo que funciona y apagamos lo que no.",
};
const MANEJO_ANUNCIOS = {
  en: "There's no fixed price: management goes in the monthly plan that comes out of your {diagnostic} diagnostic, depending on what your business needs.",
  es: "No hay un precio fijo: el manejo va en el plan mensual que sale de tu diagnóstico de {diagnostic}, según lo que necesite tu negocio.",
};
const SIN_GARANTIA = {
  en: { q: "Do you guarantee results?", a: "No. We don't promise numbers. We measure what each customer costs you and keep only what works." },
  es: { q: "¿Garantizan resultados?", a: "No. No prometemos números. Medimos cuánto te cuesta cada cliente y dejamos solo lo que funciona." },
};
const DUENO_CODIGO = {
  en: {
    q: "Who owns the code?",
    a: "During the first 12 months the code, the design and the domain belong to Judo Marketing. Once you complete your year under contract, the code becomes completely yours.",
  },
  es: {
    q: "¿De quién es el código?",
    a: "Durante los primeros 12 meses, el código, el diseño y el dominio son de Judo Marketing. Al cumplir tu año de contrato, el código pasa a ser completamente tuyo.",
  },
};

export const FICHAS: Record<Servicio, Ficha> = {
  /* ── SEO ─────────────────────────────────────────────────────────── */
  seo: {
    familia: "websites",
    icono: "buscar",
    ejemplos: ["deliveryRush", "zanoah"],
    en: {
      nav: "SEO services",
      kicker: "SEO · Google, Bing and AI search",
      h1: "SEO services for small businesses that want to show up on Google",
      intro:
        "We get your business found when customers search for what you sell. On Google, Bing, Maps and AI answers, in English and Spanish.",
      trust: ["English and Spanish", "Google, Bing and AI search", "Measured with Search Console"],
      includedTitle: "What we do so customers find you",
      included: [
        {
          title: "Your website, ready for Google",
          items: [
            "A title and description for every page",
            "Text that Google and AI can read",
            "Sitemap and structured data",
            "Fast on phones",
          ],
        },
        {
          title: "Outside your website",
          items: [
            "Your Google Business Profile",
            "A link to ask for reviews",
            "The same name, phone and website in every directory",
          ],
        },
        {
          title: "Measured every month",
          items: [
            "Search Console and Bing Webmaster Tools",
            "What people searched and where you showed up",
            "Google and Bing notified when a page changes",
          ],
        },
      ],
      examples: {
        title: "Sites we built, ready for Google and AI",
        sub: "Delivery Rush Florida and Zanoah have structured data, a sitemap and a file for AI assistants (llms.txt). Open them and check.",
      },
      honest:
        "No one can promise you first place on Google. We tell you where you show up today, what we changed and what moved.",
      serviceType: "Search engine optimization (SEO)",
      faq: [
        {
          q: "How long does SEO take to work?",
          a: "It depends on your competitors and your website. Technical fixes count once Google reads the page again; moving up usually takes months. The diagnostic tells you where you start.",
        },
        {
          q: "Can you guarantee first place on Google?",
          a: "No. Nobody controls Google's results. What we do promise is the work: what we change, what we measure and what we report to you every month.",
        },
        {
          q: "Do you do SEO in Spanish?",
          a: "Yes. We write and optimize pages in English and Spanish, each language with its own address, so Google shows the right one.",
        },
        {
          q: "Does SEO include showing up in ChatGPT and AI answers?",
          a: "Yes. AI assistants read the text your server sends, not what loads later. We make sure your pages have it and that your robots.txt lets their search bots in.",
        },
        {
          q: "How much does SEO cost?",
          a: "It depends on what your business needs. Start with the {diagnostic} diagnostic: we compare you with your competitors and the strategy says what to do and what it costs. The work goes in the monthly plan that comes out of it.",
        },
      ],
    },
    es: {
      nav: "Posicionamiento web (SEO)",
      kicker: "SEO · Google, Bing y la IA",
      h1: "Posicionamiento web para negocios que quieren salir en Google",
      intro:
        "Hacemos que tu negocio aparezca cuando tus clientes buscan lo que vendes. En Google, Bing, Maps y las respuestas de la IA, en español y en inglés.",
      trust: ["En español y en inglés", "Google, Bing y la IA", "Medido con Search Console"],
      includedTitle: "Lo que hacemos para que te encuentren",
      included: [
        {
          title: "Tu página web, lista para Google",
          items: [
            "Título y descripción en cada página",
            "Texto que Google y la IA pueden leer",
            "Mapa del sitio y datos estructurados",
            "Rápida en el teléfono",
          ],
        },
        {
          title: "Fuera de tu página web",
          items: [
            "Tu Perfil de Empresa de Google",
            "Un enlace para pedir reseñas",
            "El mismo nombre, teléfono y página web en cada directorio",
          ],
        },
        {
          title: "Medido cada mes",
          items: [
            "Search Console y Bing Webmaster Tools",
            "Qué buscó la gente y dónde saliste",
            "Aviso a Google y Bing cuando cambia una página",
          ],
        },
      ],
      examples: {
        title: "Páginas web que hicimos, listas para Google y la IA",
        sub: "Delivery Rush Florida y Zanoah tienen datos estructurados, mapa del sitio y un archivo para la IA (llms.txt). Entra y compruébalo.",
      },
      honest:
        "Nadie puede prometerte el primer lugar en Google. Te decimos dónde sales hoy, qué cambiamos y qué se movió.",
      serviceType: "Posicionamiento web (SEO)",
      faq: [
        {
          q: "¿Cuánto tarda el posicionamiento web en dar resultados?",
          a: "Depende de tu competencia y de tu página web. Los arreglos técnicos cuentan desde que Google vuelve a leer la página; subir de posición suele tomar meses. El diagnóstico te dice desde dónde empiezas.",
        },
        {
          q: "¿Me garantizan el primer lugar en Google?",
          a: "No. Nadie controla los resultados de Google. Lo que sí prometemos es el trabajo: qué cambiamos, qué medimos y qué te reportamos cada mes.",
        },
        {
          q: "¿Hacen SEO en español?",
          a: "Sí. Escribimos y optimizamos páginas en español y en inglés, cada idioma con su propia dirección, para que Google muestre la correcta.",
        },
        {
          q: "¿El SEO incluye salir en ChatGPT y en las respuestas de la IA?",
          a: "Sí. La IA lee el texto que manda el servidor, no lo que carga después. Nos aseguramos de que tus páginas lo tengan y de que tu robots.txt deje entrar a sus robots de búsqueda.",
        },
        {
          q: "¿Cuánto cuesta el posicionamiento web?",
          a: "Depende de lo que necesite tu negocio. Empieza con el diagnóstico de {diagnostic}: te comparamos con tu competencia y la estrategia dice qué hacer y cuánto cuesta. El trabajo va en el plan mensual que sale de ahí.",
        },
      ],
    },
  },

  /* ── GOOGLE ADS ──────────────────────────────────────────────────── */
  googleAds: {
    familia: "ads",
    icono: "barras",
    precio: "presupuesto",
    plataforma: "Google",
    en: {
      nav: "Google Ads management",
      kicker: "Google Ads · You set the budget",
      h1: "Google Ads management for small businesses",
      intro:
        "We build, measure and adjust your campaigns so you show up when people search for what you sell. You set the budget and pay it directly to Google.",
      trust: ["Budget from {budget} a day", "Paid directly to Google", "English and Spanish"],
      includedTitle: "What we do with your Google ads",
      included: [
        {
          title: "Before the first ad",
          items: ["What your customers search for (keywords)", "Your competitors' ads", "A page ready to receive the click"],
        },
        {
          title: "The campaigns",
          items: ["Ads on Google Search", "Only where your customers are", "In English, Spanish or both", "Calls, forms and bookings measured"],
        },
        MES_ANUNCIOS.en,
      ],
      honest: HONESTO_ANUNCIOS.en,
      price: {
        title: "You set the budget",
        sub: "Start small, measure for a month and decide with data.",
      },
      serviceType: "Google Ads management",
      faq: [
        {
          q: "How much do I need to spend on Google Ads?",
          a: "You set the budget, from {budget} a day, and pay it directly to Google. We recommend starting small, measuring for a month and then deciding with data.",
        },
        { q: "How much do you charge to manage my Google Ads?", a: MANEJO_ANUNCIOS.en },
        SIN_GARANTIA.en,
        {
          q: "Can you run ads in Spanish?",
          a: "Yes. We build campaigns in English, Spanish or both, for the United States and Latin America.",
        },
        {
          q: "Google Ads or Facebook and Instagram ads?",
          a: "Google reaches people who are already searching for what you sell. Facebook and Instagram reach people who aren't searching yet. The diagnostic tells you where to start.",
        },
      ],
    },
    es: {
      nav: "Publicidad en Google",
      kicker: "Google Ads · Tú pones el presupuesto",
      h1: "Publicidad en Google para negocios: manejamos tus campañas de Google Ads",
      intro:
        "Armamos, medimos y ajustamos tus anuncios para que salgas cuando alguien busca lo que vendes. Tú pones el presupuesto y se lo pagas directo a Google.",
      trust: ["Presupuesto desde {budget} al día", "Lo pagas directo a Google", "En español y en inglés"],
      includedTitle: "Lo que hacemos con tus anuncios en Google",
      included: [
        {
          title: "Antes del primer anuncio",
          items: ["Qué busca tu cliente (palabras clave)", "Los anuncios de tu competencia", "Una página lista para recibir el clic"],
        },
        {
          title: "Las campañas",
          items: ["Anuncios en la búsqueda de Google", "Solo donde están tus clientes", "En español, en inglés o en los dos", "Llamadas, formularios y citas medidos"],
        },
        MES_ANUNCIOS.es,
      ],
      honest: HONESTO_ANUNCIOS.es,
      price: {
        title: "Tú pones el presupuesto",
        sub: "Empieza con poco, mide un mes y decide con datos.",
      },
      serviceType: "Gestión de Google Ads",
      faq: [
        {
          q: "¿Cuánto tengo que invertir en publicidad en Google?",
          a: "Tú pones el presupuesto, desde {budget} al día, y se lo pagas directo a Google. Te recomendamos empezar con poco, medir un mes y decidir con datos.",
        },
        { q: "¿Cuánto cobran por manejar mis anuncios de Google Ads?", a: MANEJO_ANUNCIOS.es },
        SIN_GARANTIA.es,
        {
          q: "¿Hacen anuncios en español?",
          a: "Sí. Armamos campañas en español, en inglés o en los dos, para Estados Unidos y Latinoamérica.",
        },
        {
          q: "¿Anuncios en Google o en Facebook e Instagram?",
          a: "Google llega a quien ya está buscando lo que vendes. Facebook e Instagram llegan a quien todavía no lo busca. El diagnóstico te dice por dónde empezar.",
        },
      ],
    },
  },

  /* ── FACEBOOK E INSTAGRAM (servicio manejado) ────────────────────── */
  socialAds: {
    familia: "ads",
    icono: "mensaje",
    precio: "presupuesto",
    plataforma: "Meta",
    en: {
      nav: "Ads in social media",
      kicker: "Ads in social media · Facebook and Instagram",
      h1: "Facebook and Instagram ads management for small businesses",
      intro:
        "Two ways to run your Facebook and Instagram ads: yourself, with JuditoADS from {juditoads} a month, or done for you by our team. Either way, you set the budget and pay it directly to Meta.",
      trust: ["JuditoADS: 14-day free trial", "Or done for you", "Budget from {budget} a day"],
      opciones: {
        kicker: "Two ways",
        title: "Run them yourself, or let us run them",
        items: [
          {
            etiqueta: "Do it yourself",
            nombre: "JuditoADS",
            precio: "{juditoads}",
            despues: "/mo",
            nota: "14-day free trial. Ad spend is paid to Meta, separately from the subscription.",
            puntos: [
              "Builds your campaign with the right objective, audience and placements",
              "Connect your Facebook and Instagram in one click",
              "You set the budget and pause or resume whenever you want",
              "See who messages you or buys, what each one costs, and PDF reports",
            ],
            cta: "Try JuditoADS",
            href: "/juditoads",
            hrefEs: "/juditoads/es",
            externa: true,
          },
          {
            etiqueta: "Done for you",
            nombre: "Managed ads",
            precio: "{budget}",
            despues: "/day, your budget",
            nota: "Your budget, from {budget} a day, paid directly to Meta. Management goes in the monthly plan from your diagnostic.",
            puntos: [
              "We make the vertical videos, carousels and photos",
              "We set up and run the campaigns in your ad account",
              "Every month we measure what each customer costs and adjust",
            ],
            cta: "Start with the diagnostic",
            href: "/diagnostic",
            destacada: true,
          },
          {
            etiqueta: "In the same strategy",
            nombre: "Google Ads and SEO",
            precio: "",
            despues: "",
            nota: "When your customers search instead of scroll, we add Google to the plan from your diagnostic.",
            puntos: [
              "Google Ads: show up when they search, from {budget} a day paid to Google",
              "SEO: get found on Google, Bing, Maps and AI answers",
              "Measured every month, with no ranking promises",
            ],
            cta: "See Google Ads",
            href: "/google-ads",
          },
        ],
      },
      includedTitle: "What we do for you on Facebook and Instagram",
      included: [
        {
          title: "The ads",
          items: ["Vertical videos, carousels and photos", "The text of every ad", "Who sees them: area, age and interests"],
        },
        {
          title: "The campaigns",
          items: ["Set up in your ad account", "For messages, calls or visits to your website", "In English, Spanish or both"],
        },
        MES_ANUNCIOS.en,
      ],
      honest: HONESTO_ANUNCIOS.en,
      price: {
        title: "You set the budget",
        sub: "Start small, measure for a month and decide with data.",
      },
      serviceType: "Facebook and Instagram ads management",
      faq: [
        {
          q: "JuditoADS or do you run my ads?",
          a: "With JuditoADS you run your own Facebook and Instagram ads, for {juditoads} a month with a 14-day free trial. If you'd rather we do it, managed ads go in the monthly plan from your {diagnostic} diagnostic. In both cases the ad budget is yours and you pay it directly to Meta.",
        },
        {
          q: "Do you also do Google Ads and SEO?",
          a: "Yes. They go in the same strategy from your diagnostic: Google Ads for people who search, and SEO so you show up on Google, Bing, Maps and AI answers without paying per click.",
        },
        {
          q: "How much do I need to spend on Facebook and Instagram ads?",
          a: "You set the budget, from {budget} a day, and pay it directly to Meta. We recommend starting small, measuring for a month and then deciding with data.",
        },
        { q: "How much do you charge to manage my ads?", a: MANEJO_ANUNCIOS.en },
        {
          q: "Do I have to make the videos and photos?",
          a: "No. We make them: vertical videos and carousels about your business. If you have real photos of your business, we use them.",
        },
        SIN_GARANTIA.en,
        {
          q: "Can you also manage my social media posts?",
          a: "Yes, as a separate plan. Tell us on the video call and we'll send you the proposal.",
        },
      ],
    },
    es: {
      nav: "Anuncios en redes sociales",
      kicker: "Anuncios en redes sociales · Facebook e Instagram",
      h1: "Agencia de anuncios en Facebook e Instagram para negocios",
      intro:
        "Dos formas de tener tus anuncios en Facebook e Instagram: lanzarlos tú con JuditoADS, desde {juditoads} al mes, o que nuestro equipo los haga por ti. En las dos, tú pones el presupuesto y se lo pagas directo a Meta.",
      trust: ["JuditoADS: 14 días de prueba gratis", "O lo hacemos por ti", "Presupuesto desde {budget} al día"],
      opciones: {
        kicker: "Dos formas",
        title: "Lánzalos tú, o déjanos manejarlos",
        items: [
          {
            etiqueta: "Lo haces tú",
            nombre: "JuditoADS",
            precio: "{juditoads}",
            despues: "/mes",
            nota: "14 días de prueba gratis. Lo que inviertes en los anuncios se lo pagas a Meta, aparte de la suscripción.",
            puntos: [
              "Arma tu campaña con el objetivo, el público y las ubicaciones correctos",
              "Conecta tu Facebook e Instagram con un clic",
              "Tú decides el presupuesto y pausas o reanudas cuando quieras",
              "Ves quién te escribe o te compra, cuánto te cuesta cada uno y reportes en PDF",
            ],
            cta: "Probar JuditoADS",
            href: "/juditoads",
            hrefEs: "/juditoads/es",
            externa: true,
          },
          {
            etiqueta: "Lo hacemos por ti",
            nombre: "Anuncios manejados",
            precio: "{budget}",
            despues: "/día, tu presupuesto",
            nota: "Tu presupuesto, desde {budget} al día, se lo pagas directo a Meta. El manejo va en el plan mensual que sale de tu diagnóstico.",
            puntos: [
              "Hacemos los videos verticales, los carruseles y las fotos",
              "Armamos y manejamos las campañas en tu cuenta de anuncios",
              "Cada mes medimos cuánto te cuesta cada cliente y ajustamos",
            ],
            cta: "Empezar con el diagnóstico",
            href: "/diagnostic",
            destacada: true,
          },
          {
            etiqueta: "En la misma estrategia",
            nombre: "Google Ads y SEO",
            precio: "",
            despues: "",
            nota: "Cuando tus clientes buscan en vez de deslizar, sumamos Google al plan que sale de tu diagnóstico.",
            puntos: [
              "Publicidad en Google: sal cuando te buscan, desde {budget} al día pagados a Google",
              "Posicionamiento web (SEO): sal en Google, Bing, Maps y las respuestas de la IA",
              "Medido cada mes, sin promesas de posiciones",
            ],
            cta: "Ver publicidad en Google",
            href: "/google-ads",
          },
        ],
      },
      includedTitle: "Lo que hacemos por ti en Facebook e Instagram",
      included: [
        {
          title: "Los anuncios",
          items: ["Videos verticales, carruseles y fotos", "El texto de cada anuncio", "A quién mostrárselos: zona, edad e intereses"],
        },
        {
          title: "Las campañas",
          items: ["Armadas en tu cuenta de anuncios", "Para mensajes, llamadas o visitas a tu página web", "En español, en inglés o en los dos"],
        },
        MES_ANUNCIOS.es,
      ],
      honest: HONESTO_ANUNCIOS.es,
      price: {
        title: "Tú pones el presupuesto",
        sub: "Empieza con poco, mide un mes y decide con datos.",
      },
      serviceType: "Manejo de anuncios en Facebook e Instagram",
      faq: [
        {
          q: "¿JuditoADS o ustedes manejan mis anuncios?",
          a: "Con JuditoADS lanzas tú tus anuncios en Facebook e Instagram, por {juditoads} al mes y con 14 días de prueba gratis. Si prefieres que lo hagamos nosotros, el manejo va en el plan mensual que sale de tu diagnóstico de {diagnostic}. En los dos casos el presupuesto de anuncios es tuyo y se lo pagas directo a Meta.",
        },
        {
          q: "¿También hacen publicidad en Google y SEO?",
          a: "Sí. Van en la misma estrategia que sale de tu diagnóstico: publicidad en Google para quien busca, y posicionamiento web para que salgas en Google, Bing, Maps y las respuestas de la IA sin pagar por clic.",
        },
        {
          q: "¿Cuánto tengo que invertir en anuncios en Facebook e Instagram?",
          a: "Tú pones el presupuesto, desde {budget} al día, y se lo pagas directo a Meta. Te recomendamos empezar con poco, medir un mes y decidir con datos.",
        },
        { q: "¿Cuánto cobran por manejar mis anuncios?", a: MANEJO_ANUNCIOS.es },
        {
          q: "¿Tengo que hacer yo los videos y las fotos?",
          a: "No. Los hacemos nosotros: videos verticales y carruseles de tu negocio. Si tienes fotos reales de tu negocio, las usamos.",
        },
        SIN_GARANTIA.es,
        {
          q: "¿También manejan mis publicaciones en redes?",
          a: "Sí, en un plan aparte. Cuéntanos en la videollamada y te mandamos la propuesta.",
        },
      ],
    },
  },

  /* ── ESTRATEGIA PARA ESCALAR ─────────────────────────────────────── */
  growth: {
    familia: "diag",
    icono: "crecer",
    en: {
      nav: "Growth strategy",
      kicker: "Strategy · Grow online",
      h1: "A growth strategy to scale your business online and beat your competitors",
      intro:
        "We study your business and your competitors and give you a plan with dates. Then we put it to work: SEO, ads, website and apps, in the order your business needs.",
      trust: ["A strategy with dates", "Starts at {diagnostic}", "English and Spanish"],
      includedTitle: "What your strategy covers",
      included: [
        {
          title: "Where you are today",
          items: ["Your website and how fast it loads", "Google, Maps and AI answers", "Your social media and reviews", "Your competitors"],
        },
        {
          title: "What to do first",
          items: ["Priorities, in order", "A deadline for each step", "What each step costs"],
        },
        {
          title: "Then we do it",
          items: ["SEO to show up on Google", "Ads on Google, Facebook and Instagram", "Websites, apps and automations", "Measured every month"],
        },
      ],
      serviceType: "Business growth strategy",
      faq: [
        {
          q: "What's the first step to scale my business online?",
          a: "Knowing where you stand against your competitors. That's the {diagnostic} diagnostic: a PDF in {days} business days with what to fix first and by when.",
        },
        {
          q: "Do I have to hire you after the diagnostic?",
          a: "No. The diagnostic has no commitment: the plan is yours, whether you do it yourself or with us.",
        },
        {
          q: "What if I don't have a website yet?",
          a: "You get a strategy from scratch to get started online.",
        },
        {
          q: "Do you work with businesses outside Miami?",
          a: "Yes. From Miami we work with businesses across the United States and Latin America, in English and Spanish. Everything happens online, with a video call.",
        },
      ],
    },
    es: {
      nav: "Estrategia para escalar",
      kicker: "Estrategia · Crece en internet",
      h1: "Estrategias para escalar tu negocio en internet y ganarle a tu competencia",
      intro:
        "Estudiamos tu negocio y tu competencia y te damos un plan con fechas. Después lo ejecutamos: posicionamiento, anuncios, página web y apps, en el orden que tu negocio necesita.",
      trust: ["Estrategia con fechas", "Empieza con {diagnostic}", "En español y en inglés"],
      includedTitle: "Lo que cubre tu estrategia",
      included: [
        {
          title: "Dónde estás hoy",
          items: ["Tu página web y su velocidad", "Google, Maps y las respuestas de la IA", "Tus redes y tus reseñas", "Tu competencia"],
        },
        {
          title: "Qué hacer primero",
          items: ["Las prioridades, en orden", "Una fecha para cada paso", "Cuánto cuesta cada paso"],
        },
        {
          title: "Y lo hacemos",
          items: ["Posicionamiento en Google", "Anuncios en Google, Facebook e Instagram", "Páginas web, apps y automatizaciones", "Lo medimos cada mes"],
        },
      ],
      serviceType: "Estrategia para escalar negocios en internet",
      faq: [
        {
          q: "¿Cuál es el primer paso para escalar mi negocio en internet?",
          a: "Saber dónde estás frente a tu competencia. Eso es el diagnóstico de {diagnostic}: un PDF en {days} días hábiles con lo que conviene arreglar primero y para cuándo.",
        },
        {
          q: "¿Tengo que contratarlos después del diagnóstico?",
          a: "No. El diagnóstico no te compromete a nada: el plan es tuyo, lo hagas tú o lo hagamos nosotros.",
        },
        {
          q: "¿Y si todavía no tengo página web?",
          a: "Recibes una estrategia desde cero para empezar en internet.",
        },
        {
          q: "¿Trabajan con negocios fuera de Miami?",
          a: "Sí. Desde Miami trabajamos con negocios de Estados Unidos y Latinoamérica, en español y en inglés. Todo se hace en línea, con videollamada.",
        },
      ],
    },
  },

  /* ── APPS Y AUTOMATIZACIONES ─────────────────────────────────────── */
  appDevelopment: {
    familia: "ai",
    icono: "telefono",
    ejemplos: ["deliveryRush", "pachy"],
    precio: "apps",
    en: {
      nav: "App development",
      kicker: "App development · Web and phone",
      h1: "Custom app development for small and growing businesses",
      intro:
        "We build web apps and phone apps around how your business works: orders, deliveries, bookings and payments, with your own admin panel.",
      trust: ["iOS and Android", "Web apps", "Your code after 12 months"],
      includedTitle: "What we build",
      included: [
        {
          title: "Web apps",
          items: ["Orders, deliveries and live tracking", "Bookings and payments", "Your own admin panel", "Custom integrations"],
        },
        {
          title: "Phone apps",
          items: ["iOS and Android", "Push notifications", "Native design", "Updates included"],
        },
        {
          title: "Automations inside your app",
          items: [
            "Emails, reminders and reports that go out on their own",
            "Forms that land in your admin panel",
            "Connected to Google Calendar and Meet",
          ],
        },
      ],
      examples: {
        title: "Apps already working for our clients",
        sub: "On Delivery Rush, customers make an offer and track the delivery live. On Pachy Pinchos, the order goes straight to the kitchen.",
      },
      price: {
        title: "Phone apps, with a clear price",
        sub: "A monthly plan with design and updates included. Web apps are quoted per project.",
      },
      serviceType: "Custom app development",
      faq: [
        {
          q: "How much does a custom app cost?",
          a: "Phone apps are {apps} a month with a 12-month agreement, plus a one-time {appsSetup} setup fee. Or {appsOneTime} for the full year, with {appsFree} months free and no setup fee. Web apps and automations are quoted per project.",
        },
        DUENO_CODIGO.en,
        {
          q: "What can you automate in my business?",
          a: "The same things we run in our own business: emails and reminders that go out on their own, forms that land in your admin panel, reports sent to your email and bookings in your Google Calendar with a Meet link. Each automation is quoted on its own. To answer and book on Instagram, Facebook, WhatsApp or your website chat, there are Juditos, from {juditos} a month: see Automations and virtual agents.",
        },
        {
          q: "Do I need an app or a website?",
          a: "Start with the {diagnostic} diagnostic: we study how your business works and tell you which one pays off first.",
        },
      ],
    },
    es: {
      nav: "Desarrollo de apps",
      kicker: "Desarrollo de apps · Web y teléfono",
      h1: "Desarrollo de aplicaciones a medida para negocios que quieren crecer",
      intro:
        "Hacemos aplicaciones web y apps para teléfonos a la medida de cómo trabaja tu negocio: pedidos, entregas, citas y pagos, con tu propio panel de control.",
      trust: ["iOS y Android", "Aplicaciones web", "El código es tuyo a los 12 meses"],
      includedTitle: "Lo que construimos",
      included: [
        {
          title: "Aplicaciones web",
          items: ["Pedidos, entregas y seguimiento en vivo", "Citas y pagos", "Tu propio panel de control", "Integraciones a la medida"],
        },
        {
          title: "Apps para teléfonos",
          items: ["iOS y Android", "Notificaciones en el teléfono", "Diseño nativo", "Actualizaciones incluidas"],
        },
        {
          title: "Automatizaciones dentro de tu app",
          items: [
            "Correos, recordatorios y reportes que salen solos",
            "Formularios que llegan a tu panel",
            "Conectado a Google Calendar y Meet",
          ],
        },
      ],
      examples: {
        title: "Aplicaciones que ya trabajan para nuestros clientes",
        sub: "En Delivery Rush el cliente pone su precio y sigue el envío en vivo. En Pachy Pinchos la orden va directo a la cocina.",
      },
      price: {
        title: "Apps para teléfonos, con precio claro",
        sub: "Un plan mensual con el diseño y las actualizaciones incluidos. Las aplicaciones web se cotizan por proyecto.",
      },
      serviceType: "Desarrollo de aplicaciones a medida",
      faq: [
        {
          q: "¿Cuánto cuesta una aplicación a medida?",
          a: "Las apps para teléfonos cuestan {apps} al mes con contrato de 12 meses, más una cuota de inicio de {appsSetup}, una sola vez. O {appsOneTime} por el año completo, con {appsFree} meses gratis y sin cuota de inicio. Las aplicaciones web y las automatizaciones se cotizan por proyecto.",
        },
        DUENO_CODIGO.es,
        {
          q: "¿Qué pueden automatizar en mi negocio?",
          a: "Lo mismo que usamos en nuestro propio negocio: correos y recordatorios que salen solos, formularios que llegan a tu panel, reportes a tu correo y citas en tu Google Calendar con enlace de Meet. Cada automatización se cotiza aparte. Para contestar y agendar en Instagram, Facebook, WhatsApp o el chat de tu página están los Juditos, desde {juditos} al mes: mira Automatizaciones y agentes virtuales.",
        },
        {
          q: "¿Necesito una app o una página web?",
          a: "Empieza con el diagnóstico de {diagnostic}: estudiamos cómo trabaja tu negocio y te decimos qué conviene primero.",
        },
      ],
    },
  },

  /* ── DISEÑO DE PÁGINAS WEB ───────────────────────────────────────── */
  websiteDesign: {
    familia: "websites",
    icono: "navegador",
    ejemplos: ["vanventure", "denali"],
    precio: "essential",
    en: {
      nav: "Website design",
      kicker: "Websites · English and Spanish",
      h1: "Website design for small businesses that want to sell online",
      intro:
        "We design your website, put it online and stay with you after launch. A monthly plan with your own admin panel, hosting and support.",
      trust: ["Delivered in under a month", "Your own admin panel", "English and Spanish"],
      includedTitle: "Everything your website needs, in one plan",
      included: [
        {
          title: "Built to sell",
          items: ["Online store or booking page", "Designed for phones first", "Ready for Google, Bing and AI"],
        },
        {
          title: "In your hands",
          items: ["Your own admin panel", "Manage content, users and sales", "Support included"],
        },
        {
          title: "No surprises",
          items: ["Hosting, security and daily backups", "Maintenance included", "The code is yours after 12 months"],
        },
      ],
      examples: {
        title: "Websites already taking bookings",
        sub: "VanVenture MIA and Denali CRT are online today. Open them and judge for yourself.",
      },
      price: {
        title: "One clear monthly price",
        sub: "The Essential Website is for bigger sites: up to 5 pages, SEO and room to grow online, with an online store or online payments if you need them. If you only need bookings, the Booking Plan is {citas} a month with $0 design. Delivery, virtual classes and custom integrations are quoted.",
      },
      serviceType: "Website design for small businesses",
      faq: [
        {
          q: "How much does website design cost?",
          a: "There are three ways to start. No website yet: ask for your free draft. Already have one: the {diagnostic} diagnostic. Only need bookings: the Booking Plan, $0 design and {citas} a month. Bigger sites are the Essential Website: {essential} a month with a 12-month agreement, plus a one-time {setup} setup fee, or {oneTime} for the full year, with {free} months free and no setup fee. Complex websites are quoted on a call.",
        },
        {
          q: "How long does it take to build my website?",
          a: "Less than a month. If we don't finish in that time, we refund your first payment.",
        },
        {
          q: "Do you work with businesses outside Miami?",
          a: "Yes. We build websites for businesses across the United States and Latin America, in English, Spanish or both. Everything happens online.",
        },
        {
          q: "Who owns the website?",
          a: "During the first 12 months the code, the design and the domain belong to Judo Marketing. Once you complete your year under contract, the code becomes completely yours.",
        },
        {
          q: "What does the monthly fee include?",
          a: "Hosting, maintenance, security and daily backups, support, and your admin panel to manage your content, users and sales.",
        },
      ],
    },
    es: {
      nav: "Diseño de páginas web",
      kicker: "Páginas web · En español y en inglés",
      h1: "Diseño de páginas web para negocios que quieren vender en internet",
      intro:
        "Diseñamos tu página web, la ponemos en línea y seguimos contigo después. Con un plan mensual que incluye tu panel de control, alojamiento y soporte.",
      trust: ["Lista en menos de un mes", "Tu propio panel de control", "En español y en inglés"],
      includedTitle: "Todo lo que tu página web necesita, en un plan",
      included: [
        {
          title: "Hecha para vender",
          items: ["Tienda en línea o página de citas", "Pensada primero para el teléfono", "Lista para Google, Bing y la IA"],
        },
        {
          title: "En tus manos",
          items: ["Tu propio panel de control", "Manejas contenido, usuarios y ventas", "Soporte incluido"],
        },
        {
          title: "Sin sorpresas",
          items: ["Alojamiento, seguridad y respaldos diarios", "Mantenimiento incluido", "El código es tuyo a los 12 meses"],
        },
      ],
      examples: {
        title: "Páginas web que ya reciben reservas y citas",
        sub: "VanVenture MIA y Denali CRT están en línea hoy. Entra y compruébalo tú.",
      },
      price: {
        title: "Un precio al mes, claro",
        sub: "La página web Esencial es para los sitios más grandes: hasta 5 páginas, SEO y espacio para crecer en línea, con tienda o cobros en línea si los necesitas. Si solo necesitas citas, el Plan Citas cuesta {citas} al mes con diseño $0. Las entregas, las clases virtuales y las integraciones se cotizan.",
      },
      serviceType: "Diseño de páginas web para negocios",
      faq: [
        {
          q: "¿Cuánto cuesta el diseño de una página web?",
          a: "Hay tres caminos para empezar. Si no tienes página web, pide tu borrador gratis. Si ya tienes una, el diagnóstico de {diagnostic}. Si solo necesitas citas, el Plan Citas, con diseño $0 y {citas} al mes. Los sitios más grandes son la página web Esencial: {essential} al mes con contrato de 12 meses, más una cuota de inicio de {setup}, una sola vez, o {oneTime} el año completo, con {free} meses gratis y sin cuota de inicio. Las páginas web complejas se cotizan en una llamada.",
        },
        {
          q: "¿Cuánto tardan en hacer mi página web?",
          a: "Menos de un mes. Si no terminamos en ese plazo, te devolvemos tu primer pago.",
        },
        {
          q: "¿Trabajan con negocios fuera de Miami?",
          a: "Sí. Hacemos páginas web para negocios de Estados Unidos y Latinoamérica, en español, en inglés o en los dos. Todo se hace en línea.",
        },
        {
          q: "¿De quién es la página web?",
          a: "Durante los primeros 12 meses, el código, el diseño y el dominio son de Judo Marketing. Al cumplir tu año de contrato, el código pasa a ser completamente tuyo.",
        },
        {
          q: "¿Qué incluye el pago mensual?",
          a: "Alojamiento, mantenimiento, seguridad y respaldos diarios, soporte y tu panel para manejar tu contenido, tus usuarios y tus ventas.",
        },
      ],
    },
  },
};

/** El texto de una página en un idioma (el inglés si el idioma no es español). */
export function paginaDe(servicio: Servicio, locale: string): Pagina {
  return FICHAS[servicio][locale === "es" ? "es" : "en"];
}
