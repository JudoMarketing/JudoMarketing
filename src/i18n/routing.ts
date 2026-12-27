import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "en",
  // El inglés (idioma por defecto) vive SIN prefijo: www.judomarketing.net
  // sirve directo; solo el español usa /es
  localePrefix: "as-needed",
  pathnames: {
    "/": "/",
    "/services": { es: "/servicios", en: "/services" },
    "/diagnostic": { es: "/diagnostico", en: "/diagnostic" },
    "/mental-health": { es: "/salud-mental", en: "/mental-health" },
    // Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md)
    "/website-design-miami": { es: "/diseno-paginas-web-miami", en: "/website-design-miami" },
    "/restaurant-websites": { es: "/paginas-web-restaurantes", en: "/restaurant-websites" },
    "/booking-websites": { es: "/paginas-web-con-citas", en: "/booking-websites" },
    // Las seis páginas de servicio (docs/POSICIONAMIENTO-JUDO.md, 14 dic 2026)
    "/seo": { es: "/posicionamiento-web", en: "/seo" },
    "/google-ads": { es: "/publicidad-en-google", en: "/google-ads" },
    "/social-media-ads": { es: "/anuncios-en-redes-sociales", en: "/social-media-ads" },
    "/growth-strategy": { es: "/estrategia-para-escalar", en: "/growth-strategy" },
    "/app-development": { es: "/desarrollo-de-apps", en: "/app-development" },
    "/website-design": { es: "/diseno-paginas-web", en: "/website-design" },
    // Automatizaciones y agentes virtuales (Juditos): una de las cinco
    // categorías de /services (Junior, 22 dic 2026).
    "/automations": { es: "/automatizaciones", en: "/automations" },
    "/showcase": "/showcase",
    "/intake": "/intake",
    "/about": { es: "/nosotros", en: "/about" },
    "/contact": { es: "/contacto", en: "/contact" },
    "/legal": "/legal",
    "/admin": "/admin",
    "/pay": { es: "/pagar", en: "/pay" },
    // El cliente lee y firma sus documentos (docs/FIRMAR.md, 27 dic 2026).
    // judomarketing.net/firmar elige el idioma (next.config.ts).
    "/sign": { es: "/firmar", en: "/sign" },
    // Consentimiento de SMS de los clientes que ya firmaron (docs/SMS-CONSENTIMIENTO.md)
    "/sms": "/sms",
    // Plan Citas (docs/CITAS.md, 19 dic 2026): la oferta, el cuestionario y
    // la aprobación del borrador. En español es corta a propósito, para el
    // video: judomarketing.net/citas redirige a /es/citas (next.config.ts).
    "/booking-site": { es: "/citas", en: "/booking-site" },
    "/booking-site/order": { es: "/citas/pedido", en: "/booking-site/order" },
    "/booking-site/approve": { es: "/citas/aprobar", en: "/booking-site/approve" },
    // Borrador gratis para quien no tiene website (Junior, 21 dic 2026): uno
    // de los tres caminos de los websites (src/content/caminos.ts).
    "/free-draft": { es: "/borrador-gratis", en: "/free-draft" },
    // /acepto/[code] (aceptación de contratos) no va aquí: no se traduce y
    // nunca se enlaza con <Link>, así que no necesita entrada. Meterla rompe
    // el tipado del selector de idioma, que maneja solo rutas fijas.
  },
});
