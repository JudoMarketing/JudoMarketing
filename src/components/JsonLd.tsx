import { SITE_URL } from "@/lib/seo";
import { PERFIL_GOOGLE } from "./SocialLinks";
import { DIAS_DIAGNOSTICO, precio, precioDesde, precioTexto, PRECIO_DIAGNOSTICO, PRECIO_JUDITOADS, PRESUPUESTO_MINIMO_ANUNCIOS, usd } from "@/lib/pricing";

/**
 * Datos estructurados (schema.org) para Google.
 * Le dicen a Google que "Judo Marketing" es un NEGOCIO real de Miami con
 * dirección, teléfono, precios y servicios, la ventaja decisiva sobre los
 * artículos genéricos de "estrategia judo en marketing" que hoy dominan
 * la búsqueda de marca.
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
        ? `Agencia de Miami para negocios pequeños y medianos: websites por suscripción desde ${precioDesde()} al mes, desarrollo de apps y automatizaciones, el Full Diagnostic de la presencia en internet y anuncios pagados en Meta y Google con el presupuesto que pone el cliente.`
        : `Miami agency for small and medium businesses: subscription websites from ${precioDesde()} a month, app development and automations, a Full Diagnostic of your online presence, and paid ads on Meta and Google with the budget you set.`,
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
      areaServed: ["Miami", "Florida", "United States", "Latin America"],
      makesOffer: [
        {
          "@type": "Offer",
          name: es ? "Websites Esenciales" : "Essential Websites",
          description: es
            ? "Tiendas online, páginas de citas y venta de servicios con diseño moderno y panel propio."
            : "Online stores, booking pages, and service sales with modern design and your own panel.",
          price: String(precio("essential")),
          priceCurrency: "USD",
        },
        {
          "@type": "Offer",
          name: es ? "Websites Complejos" : "Complex Websites",
          description: es
            ? "Delivery, logística, clases virtuales e integraciones personalizadas. Precio a la medida."
            : "Delivery, logistics, virtual classes, and custom integrations. Custom pricing.",
          // Sin precio a propósito: cada uno se cotiza aparte.
        },
        {
          "@type": "Offer",
          name: es ? "Apps para Teléfonos" : "Mobile Apps",
          description: es
            ? "Aplicaciones nativas iOS y Android con notificaciones push."
            : "Native iOS and Android apps with push notifications.",
          price: String(precio("apps")),
          priceCurrency: "USD",
        },
        {
          "@type": "Offer",
          name: es ? "Automatizaciones" : "Automations",
          description: es
            ? "Chat con IA que contesta y agenda citas, correos, recordatorios y reportes automáticos, formularios que llegan al panel y conexión con Google Calendar y Meet. Se cotiza aparte."
            : "AI chat that answers and books appointments, automatic emails, reminders and reports, forms that land in your admin panel, and Google Calendar and Meet connected. Quoted per project.",
          // Sin precio a propósito: cada una se cotiza aparte.
        },
        {
          "@type": "Offer",
          name: "Full Diagnostic",
          description: es
            ? `Diagnóstico completo del website y la presencia en internet (Google, Maps, IA, redes y competencia), en PDF en ${DIAS_DIAGNOSTICO} días hábiles. Un solo pago.`
            : `A full diagnostic of your website and online presence (Google, Maps, AI, social media and competitors), as a PDF in ${DIAS_DIAGNOSTICO} business days. One payment.`,
          price: String(PRECIO_DIAGNOSTICO),
          priceCurrency: "USD",
          url: es ? "https://www.judomarketing.net/es/diagnostico" : "https://www.judomarketing.net/diagnostic",
        },
        {
          "@type": "Offer",
          name: es ? "Anuncios pagados" : "Paid Ads",
          description: es
            ? `Campañas en Meta (Facebook e Instagram) y Google que armamos, medimos y ajustamos dentro del plan mensual que sale del Full Diagnostic. El presupuesto lo pones tú, desde ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} al día, y se paga directo a Meta o Google.`
            : `Campaigns on Meta (Facebook and Instagram) and Google that we build, measure and adjust as part of the monthly plan from your Full Diagnostic. You set the budget, from ${usd(PRESUPUESTO_MINIMO_ANUNCIOS)} a day, paid directly to Meta or Google.`,
          url: es ? "https://www.judomarketing.net/es/servicios#ads" : "https://www.judomarketing.net/services#ads",
          // Sin precio: el manejo va dentro del plan mensual y el presupuesto
          // de anuncios no es un precio de Judo.
        },
        // JuditoADS y Juditos no van en el catálogo de Judo: son negocios
        // aparte que Judo administra (Junior, 25 nov 2026). JuditoADS sigue
        // abajo como su propia aplicación, publicada por Judo.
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
        ? "Administrador de anuncios para pequeños negocios: conecta tu cuenta de Meta, sube tus fotos y lanza tu publicidad en Facebook e Instagram tú mismo, con estrategia guiada, métricas en tiempo real y reportes PDF."
        : "Ads manager for small businesses: connect your Meta account, upload your photos, and run your own Facebook and Instagram ads with guided strategy, real-time metrics, and PDF reports.",
      offers: {
        "@type": "Offer",
        price: String(PRECIO_JUDITOADS),
        priceCurrency: "USD",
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
