import type { MetadataRoute } from "next";

const BASE = "https://www.judomarketing.net";

/** Mapa del sitio bilingüe: inglés sin prefijo, español bajo /es. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes: { es: string; en: string; priority: number }[] = [
    { en: "/", es: "/es", priority: 1 },
    { en: "/services", es: "/es/servicios", priority: 0.9 },
    { en: "/diagnostic", es: "/es/diagnostico", priority: 0.9 },
    // Las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md, 14 dic 2026)
    { en: "/seo", es: "/es/posicionamiento-web", priority: 0.9 },
    { en: "/google-ads", es: "/es/publicidad-en-google", priority: 0.9 },
    { en: "/social-media-ads", es: "/es/anuncios-en-redes-sociales", priority: 0.9 },
    { en: "/growth-strategy", es: "/es/estrategia-para-escalar", priority: 0.9 },
    { en: "/app-development", es: "/es/desarrollo-de-apps", priority: 0.8 },
    { en: "/website-design", es: "/es/diseno-paginas-web", priority: 0.9 },
    // Automatizaciones y agentes virtuales: categoría de /services (22 dic 2026)
    { en: "/automations", es: "/es/automatizaciones", priority: 0.9 },
    { en: "/mental-health", es: "/es/salud-mental", priority: 0.8 },
    // Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md)
    { en: "/website-design-miami", es: "/es/diseno-paginas-web-miami", priority: 0.9 },
    { en: "/restaurant-websites", es: "/es/paginas-web-restaurantes", priority: 0.8 },
    { en: "/booking-websites", es: "/es/paginas-web-con-citas", priority: 0.8 },
    // Plan Citas: diseño $0 y hosting mensual (docs/CITAS.md, 19 dic 2026)
    { en: "/booking-site", es: "/es/citas", priority: 0.9 },
    // Borrador gratis: uno de los tres caminos de los websites (21 dic 2026)
    { en: "/free-draft", es: "/es/borrador-gratis", priority: 0.8 },
    { en: "/showcase", es: "/es/showcase", priority: 0.8 },
    { en: "/about", es: "/es/nosotros", priority: 0.8 },
    { en: "/contact", es: "/es/contacto", priority: 0.8 },
    { en: "/legal", es: "/es/legal", priority: 0.3 },
  ];

  const bilingues = routes.flatMap(({ es, en, priority }) =>
    [en, es].map((path) => ({
      url: `${BASE}${path}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority,
      alternates: {
        languages: { es: `${BASE}${es}`, en: `${BASE}${en}` },
      },
    }))
  );

  // Las páginas públicas de los dos productos viven en apps aparte (bajo
  // /juditoads y /juditos) y no tienen sitemap propio: se anuncian desde
  // aquí para que Google las encuentre como parte del sitio.
  const productos = ["/juditoads", "/juditos"].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...bilingues, ...productos];
}
