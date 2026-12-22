import { SITE_URL, urlDe } from "@/lib/seo";
import { PERFIL_GOOGLE } from "./SocialLinks";
import { DIAS_DIAGNOSTICO, precio, precioDesde, precioTexto, PRECIO_DIAGNOSTICO, PRECIO_JUDITOADS, PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "@/lib/pricing";

/**
 * Datos estructurados (schema.org) para Google.
 * Le dicen a Google que "Judo Marketing" es un NEGOCIO real con dirección en
 * Miami, teléfono, precios y servicios, la ventaja decisiva sobre los
 * artículos genéricos de "estrategia judo en marketing" que hoy dominan
 * la búsqueda de marca.
 *
 * Desde el 14 de diciembre de 2026 (docs/POSICIONAMIENTO-JUDO.md): atiende EE.
 * UU. y Latinoamérica, no solo Miami, y el catálogo va en el orden aprobado
 * (SEO, anuncios, websites, apps), con la URL de la página de cada servicio.
 */

export default function JsonLd({ locale }: { locale: string }) {
  const es = locale === "es";
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#business`,
      name: "Judo Marketing",
      url: SITE_URL,
      logo: `${SITE_URL}/brand/logo-white-transparent.png`,
      image: `${SITE_URL}/brand/og-thumbnail-v2.jpg`,
      telephone: "+13059349981",
      email: "admin@judomarketing.net",
      slogan: "Build Trust, Create Value",
      description: es
        ? `Agencia de marketing digital en español y en inglés: estrategias para escalar negocios en internet y ganarle a la competencia. Posicionamiento web (SEO), anuncios en Google, Facebook e Instagram, páginas web por suscripción desde ${precioDesde()} al mes, y apps y automatizaciones. Empieza con un diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}. Desde Miami para Estados Unidos y Latinoamérica.`
        : `Bilingual digital marketing agency: strategies to scale businesses online and beat the competition. SEO, Google, Facebook and Instagram ads, subscription websites from ${precioDesde()} a month, and apps and automations. It starts with a ${usd(PRECIO_DIAGNOSTICO)} diagnostic. From Miami to the United States and Latin America.`,
      address: {
        "@type": "PostalAddress",
        streetAddress: "66 W Flagler St Suite 900",
        addressLocality: "Miami",
        addressRegion: "FL",
        postalCode: "33130",
        addressCountry: "US",
      },
      geo: { "@type": "GeoCoordinates", latitude: 25.7743, longitude: -80.1937 },
      priceRange: `${precioTexto("essential")} - ${precioTexto("apps")}`,
      currenciesAccepted: "USD",
      // Mismo negocio en Google, Instagram y Facebook (amarra la identidad)
      sameAs: [
        PERFIL_GOOGLE,
        "https://www.instagram.com/judo.marketing/",
        "https://www.facebook.com/Judomarketi/",
        "https://github.com/JudoMarketing",
      ],
      knowsLanguage: ["es", "en"],
      // EE. UU. y Latinoamérica (Junior, 14 dic 2026: «no te limites solamente
      // a Miami»). España no va: ninguna
      // decisión ni página dice que atendemos allá; se suma si Junior lo decide.
      areaServed: [
        { "@type": "Country", name: "United States" },
        { "@type": "Place", name: "Latin America" },
      ],
      makesOffer: [
        {
          "@type": "Offer",
          name: es ? "Posicionamiento web (SEO)" : "SEO services",
          description: es
            ? "Páginas que Google, Bing y la IA pueden leer, Perfil de Empresa de Google, reseñas y directorios, medido cada mes con Search Console y Bing Webmaster Tools. Sin promesas de posiciones."
            : "Pages that Google, Bing and AI can read, Google Business Profile, reviews and directories, measured every month with Search Console and Bing Webmaster Tools. No ranking promises.",
          url: urlDe("seo", locale),
          // Sin precio: va dentro del plan mensual que sale del diagnóstico.
        },
        {
          "@type": "Offer",
          name: es ? "Publicidad en Google (Google Ads)" : "Google Ads management",
          description: es
            ? `Campañas en Google que armamos, medimos y ajustamos. El presupuesto lo pones tú, desde ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} al día, y se paga directo a Google.`
            : `Google campaigns we build, measure and adjust. You set the budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, paid directly to Google.`,
          url: urlDe("googleAds", locale),
          // Sin precio: el manejo va en el plan mensual y el presupuesto de
          // anuncios no es un precio de Judo.
        },
        {
          "@type": "Offer",
          name: es ? "Anuncios en Facebook e Instagram" : "Facebook and Instagram ads management",
          description: es
            ? `Anuncios en Facebook e Instagram hechos por nosotros: videos, carruseles y campañas que medimos y ajustamos. El presupuesto lo pones tú, desde ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} al día, y se paga directo a Meta.`
            : `Facebook and Instagram ads done for you: videos, carousels and campaigns we measure and adjust. You set the budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, paid directly to Meta.`,
          url: urlDe("socialAds", locale),
        },
        {
          "@type": "Offer",
          name: es ? "Páginas web Esenciales" : "Essential Websites",
          description: es
            ? "Tiendas online, páginas de citas y venta de servicios con diseño moderno y panel propio."
            : "Online stores, booking pages, and service sales with modern design and your own panel.",
          price: String(precio("essential")),
          priceCurrency: "USD",
          url: urlDe("websiteDesign", locale),
        },
        {
          "@type": "Offer",
          name: es ? "Páginas web complejas" : "Complex Websites",
          description: es
            ? "Delivery, logística, clases virtuales e integraciones personalizadas. Precio a la medida."
            : "Delivery, logistics, virtual classes, and custom integrations. Custom pricing.",
          // Sin precio a propósito: cada uno se cotiza aparte.
          url: urlDe("websiteDesign", locale),
        },
        {
          "@type": "Offer",
          name: es ? "Apps para Teléfonos" : "Mobile Apps",
          description: es
            ? "Aplicaciones nativas iOS y Android con notificaciones push."
            : "Native iOS and Android apps with push notifications.",
          price: String(precio("apps")),
          priceCurrency: "USD",
          url: urlDe("appDevelopment", locale),
        },
        {
          "@type": "Offer",
          name: es ? "Automatizaciones a la medida" : "Custom automations",
          description: es
            ? "Correos, recordatorios y reportes automáticos, formularios que llegan al panel y conexión con Google Calendar y Meet. Se cotiza aparte."
            : "Automatic emails, reminders and reports, forms that land in your admin panel, and Google Calendar and Meet connected. Quoted per project.",
          // Sin precio a propósito: cada una se cotiza aparte. Desde el 22 dic
          // 2026 viven en su categoría, con los Juditos (/automations).
          url: urlDe("automations", locale),
        },
        {
          "@type": "Offer",
          name: es ? "Diagnóstico de marketing digital" : "Full Diagnostic",
          description: es
            ? `Diagnóstico completo del website y la presencia en internet (Google, Maps, IA, redes y competencia), en PDF en ${DIAS_DIAGNOSTICO} días hábiles. Un solo pago.`
            : `A full diagnostic of your website and online presence (Google, Maps, AI, social media and competitors), as a PDF in ${DIAS_DIAGNOSTICO} business days. One payment.`,
          price: String(PRECIO_DIAGNOSTICO),
          priceCurrency: "USD",
          url: urlDe("diagnostic", locale),
        },
        // JuditoADS y Juditos no van en el catálogo de Judo: son negocios
        // aparte que Judo administra (Junior, 25 nov 2026), aunque desde el
        // 21 dic 2026 Juditos tenga su caja con precio en /services.
        // JuditoADS sigue abajo como su propia aplicación, publicada por Judo.
      ],
    },
    // JuditoADS como producto de software con nombre propio: es lo que puede
    // salir en Google cuando alguien busca herramientas de publicidad
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/juditoads#app`,
      name: "JuditoADS",
      url: `${SITE_URL}/juditoads`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: es
        ? "Administrador de anuncios para pequeños negocios: conecta tu cuenta de Meta, sube tus fotos y lanza tu publicidad en Facebook e Instagram tú mismo, con estrategia guiada, métricas y reportes PDF."
        : "Ads manager for small businesses: connect your Meta account, upload your photos, and run your own Facebook and Instagram ads with guided strategy, metrics, and PDF reports.",
      // $40 al mes (pricing.json, extras.juditoads; Junior, 25 nov y 14 dic 2026).
      offers: {
        "@type": "Offer",
        price: String(PRECIO_JUDITOADS),
        priceCurrency: "USD",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(PRECIO_JUDITOADS),
          priceCurrency: "USD",
          unitCode: "MON",
        },
        description: es ? "Pruébalo gratis" : "Try for free",
      },
      publisher: { "@id": `${SITE_URL}/#business` },
      inLanguage: ["es", "en"],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Judo Marketing",
      inLanguage: es ? "es" : "en",
      publisher: { "@id": `${SITE_URL}/#business` },
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
