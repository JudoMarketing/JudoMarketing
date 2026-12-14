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
    es: "Se pide en la misma web, sin apps de terceros, para recoger o a domicilio. La orden va a la cocina.",
    en: "Customers order on the site, no third-party apps: pickup or delivery, straight to the kitchen.",
  },
};

const ZANOAH: Ejemplo = {
  nombre: "Zanoah",
  dominio: "zanoah.shop",
  url: "https://zanoah.shop",
  categoria: "food",
  descripcion: {
    es: "Postres saludables en Miami. El cliente pide en la web, con entrega en Miami o para recoger.",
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

/**
 * Los sitios del showcase que sirven de prueba, por nombre. Los usan también
 * las páginas de servicio (src/content/servicios.ts).
 */
export const SITIOS = {
  pachy: PACHY,
  zanoah: ZANOAH,
  denali: DENALI,
  johan: JOHAN,
  deliveryRush: DELIVERY_RUSH,
  vanventure: VANVENTURE,
} as const;
export type Sitio = keyof typeof SITIOS;

/** Dos por página: el PortfolioGrid va de dos en dos y así las filas quedan parejas. */
const EJEMPLOS: Record<Landing, Sitio[]> = {
  websiteDesignMiami: ["deliveryRush", "vanventure"],
  restaurantWebsites: ["pachy", "zanoah"],
  bookingWebsites: ["denali", "johan"],
};

/**
 * Dónde atiende cada página (el areaServed de su Service). Solo la de Miami
 * es local; las de restaurantes y citas sirven a todo EE. UU. y Latinoamérica
 * (docs/POSICIONAMIENTO-JUDO.md, 14 dic 2026).
 */
export const AREA_LANDING: Record<Landing, "miami" | "internacional"> = {
  websiteDesignMiami: "miami",
  restaurantWebsites: "internacional",
  bookingWebsites: "internacional",
};

/** EE. UU. y Latinoamérica, como lo declara el JSON-LD de las páginas que no son locales. */
export const AREA_INTERNACIONAL = [
  { "@type": "Country", name: "United States" },
  { "@type": "Place", name: "Latin America" },
];

/** Miami y el sur de Florida, solo para las páginas locales. */
export const AREA_MIAMI = [
  { "@type": "City", name: "Miami", containedInPlace: { "@type": "State", name: "Florida" } },
  { "@type": "AdministrativeArea", name: "South Florida" },
];

/**
 * Pega las dos últimas palabras con un espacio que no se parte, para que
 * ninguna quede sola en la última línea (en la ficha y en los títulos).
 * Solo si las dos juntas son cortas (13 letras o menos): «Diagnóstico
 * completo» y «negocios pequeños» pegados no cabían en un título a 360 px de
 * ancho y la página se salía por el lado (14 dic 2026).
 */
export function sinPalabraSola(texto: string): string {
  const m = texto.match(/(\S+)\s+(\S+)\s*$/);
  if (!m || m[1].length + m[2].length > 13) return texto;
  return texto.replace(/\s+(\S+)\s*$/, "\u00a0$1");
}

/** Los ejemplos de una página, con la forma que pinta PortfolioGrid. */
export function ejemplosDe(landing: Landing): Trabajo[] {
  return trabajosDe(EJEMPLOS[landing]);
}

/** Unos sitios del showcase, con la forma que pinta PortfolioGrid. */
export function trabajosDe(sitios: readonly Sitio[]): Trabajo[] {
  return sitios.map((clave) => {
    const e = SITIOS[clave];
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
  return nombresDeSitios(EJEMPLOS[landing]);
}

export function nombresDeSitios(sitios: readonly Sitio[]): string[] {
  return sitios.map((clave) => `${SITIOS[clave].nombre} (${SITIOS[clave].url})`);
}
