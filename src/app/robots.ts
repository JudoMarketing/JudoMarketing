import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/es/admin",
        "/api/",
        // El portal de clientes (JuditoADS) es privado: nada que indexar
        "/juditoads/app",
        "/juditoads/api/",
        "/intake",
        // Enlaces de aceptación de contratos: privados, uno por cliente
        "/acepto/",
        "/es/acepto/",
        // El cliente lee y firma sus documentos: solo para quien tenga el enlace
        "/sign",
        "/es/firmar",
        // Landing de promoción: solo para quien tenga el enlace
        "/judimental",
      ],
    },
    // Google solo lee el robots.txt de la raíz: el mapa de JuditoADS (sirve
    // /juditoads con su propio deploy) va nombrado aquí, o no encuentra
    // /juditoads/es, el registro ni los legales (auditoría de noviembre de 2026).
    sitemap: [
      "https://www.judomarketing.net/sitemap.xml",
      "https://www.judomarketing.net/juditoads/sitemap.xml",
    ],
  };
}
