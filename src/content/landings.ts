import { portadaFija, videoDePortada, type Categoria, type Trabajo } from "@/content/portfolio";

/**
 * Las tres páginas para buscadores (docs/PLAN-BUSCADORES.md, 7 de diciembre de
 * 2026): «Diseño de páginas web en Miami», «Páginas web para restaurantes» y
 * «Páginas web con citas», cada una en inglés y en español.
 *
 * Los ejemplos salen de datos fijos y no de trabajosPublicados(): sin la llave
 * de servicio de Supabase (previews, build local) el showcase solo trae los
 * proyectos fijos, y estas páginas tienen que verse completas igual. Usan el
 * mismo video y la misma portada que el showcase (VIDEOS_PORTADA y
 * PORTADAS_FIJAS, solo leídos) y se pintan con el mismo PortfolioGrid.
 *
 * Cada descripción dice solo lo que se ve en el sitio en vivo (comprobado el
 * 7 de diciembre de 2026) y cabe en las 5 líneas de la ficha en un teléfono de
 * 360 px (unos 100 caracteres): lo que importa para la página va primero. Si
 * un sitio cambia o sale del showcase, se cambia aquí.
 */

export const LANDINGS = ["websiteDesignMiami", "restaurantWebsites", "bookingWebsites"] as const;
export type Landing = (typeof LANDINGS)[number];

/** La ruta interna de cada una (la de next-intl, en src/i18n/routing.ts). */
export const RUTA_LANDING = {
  websiteDesignMiami: "/website-design-miami",
  restaurantWebsites: "/restaurant-websites",
  bookingWebsites: "/booking-websites",
} as const satisfies Record<Landing, string>;

type Ejemplo = {
  nombre: string;
  /** El dominio tal como está en el portal: de ahí salen el video y la portada. */
  dominio: string;
  /** La dirección pública que abre la ficha. */
  url: string;
  categoria: Categoria;
  descripcion: { es: string; en: string };
};

const PACHY: Ejemplo = {
  nombre: "Pachy Pinchos",
  dominio: "pachy-pinchos.vercel.app",
  url: "https://pachypinchos.com",
  categoria: "food",
  descripcion: {
    es: "Se pide en la misma web, sin apps de terceros: pickup o delivery, y la orden va directo a la cocina.",
    en: "Customers order on the site, no third-party apps: pickup or delivery, straight to the kitchen.",
  },
};

const ZANOAH: Ejemplo = {
  nombre: "Zanoah",
  dominio: "zanoah.shop",
  url: "https://zanoah.shop",
  categoria: "food",
  descripcion: {
    es: "Postres saludables en Miami. El cliente pide en la web, con delivery por Miami o pickup.",
    en: "Healthy desserts in Miami. Customers order on the site, for delivery across Miami or pickup.",
  },
};

const DENALI: Ejemplo = {
  nombre: "Denali CRT",
  dominio: "denalibehaviorcrt.com",
  url: "https://www.denalibehaviorcrt.com",
  categoria: "servicios",
  descripcion: {
    es: "Terapia ABA y salud mental en Miami. La familia elige día y hora y el equipo confirma la cita.",
    en: "ABA therapy and mental health in Miami. Families pick a day and time on the calendar and the team confirms.",
  },
};

const JOHAN: Ejemplo = {
  nombre: "Johan Tailoring",
  dominio: "johanmorenotailor.com",
  url: "https://www.johanmorenotailor.com",
  categoria: "servicios",
  descripcion: {
    es: "Sastre a domicilio en Miami, solo con cita. El cliente elige servicio, piezas y una hora libre del calendario.",
    en: "Tailoring at your door in Miami, by appointment. Clients pick the service, the pieces and an hour.",
  },
};

const DELIVERY_RUSH: Ejemplo = {
  nombre: "Delivery Rush Florida",
  dominio: "deliveryrushflorida.com",
  url: "https://www.deliveryrushflorida.com",
  categoria: "delivery",
  descripcion: {
    es: "Mensajería del mismo día en Miami-Dade. El cliente pone su precio y sigue el envío en vivo.",
    en: "Same-day courier across Miami-Dade. Customers make an offer, drivers bid, and they track it live.",
  },
};

const VANVENTURE: Ejemplo = {
  nombre: "VanVenture MIA",
  dominio: "vanventuremia.com",
  url: "https://vanventuremia.com",
  categoria: "servicios",
  descripcion: {
    es: "Tours privados en van por Miami, de día y de noche. El viajero elige ruta y fecha y reserva en línea.",
    en: "Private van tours around Miami, day and night. Travelers choose the route and date and book online.",
  },
};

/** Dos por página: el PortfolioGrid va de dos en dos y así las filas quedan parejas. */
const EJEMPLOS: Record<Landing, Ejemplo[]> = {
  websiteDesignMiami: [DELIVERY_RUSH, VANVENTURE],
  restaurantWebsites: [PACHY, ZANOAH],
  bookingWebsites: [DENALI, JOHAN],
};

/**
 * Pega las dos últimas palabras con un espacio que no se parte, para que
 * ninguna quede sola en la última línea (en la ficha y en los títulos).
 */
export function sinPalabraSola(texto: string): string {
  return texto.replace(/\s+(\S+)\s*$/, "\u00a0$1");
}

/** Los ejemplos de una página, con la forma que pinta PortfolioGrid. */
export function ejemplosDe(landing: Landing): Trabajo[] {
  return EJEMPLOS[landing].map((e) => {
    const video = videoDePortada(e.dominio);
    return {
      nombre: sinPalabraSola(e.nombre),
      dominio: e.dominio,
      url: e.url,
      categoria: e.categoria,
      descripcion: { es: sinPalabraSola(e.descripcion.es), en: sinPalabraSola(e.descripcion.en) },
      video,
      imagen: portadaFija(e.dominio) ?? video?.poster ?? "",
      // Todos tienen su dominio propio y están entregados.
      enDesarrollo: false,
    };
  });
}

/** Los nombres de los ejemplos, para el texto plano de llms.txt. */
export function nombresDeEjemplos(landing: Landing): string[] {
  return EJEMPLOS[landing].map((e) => `${e.nombre} (${e.url})`);
}
