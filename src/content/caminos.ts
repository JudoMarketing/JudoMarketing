import { DIAS_DIAGNOSTICO, PLAN_CITAS, PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

/**
 * Los tres caminos para un website (Junior, 21 de diciembre de 2026): «Debe
 * pagar primero y recibe el producto en menos de 3 días, para todo, menos
 * para los websites: los websites pueden solicitar un borrador si no tienen
 * nada, o pueden pedir el de diagnóstico de $99, o está el otro servicio de
 * solo landing page para citas, conectada a sus calendarios y correos con
 * recordatorios, por $60».
 *
 * Las páginas de websites (website-design, website-design-miami,
 * booking-websites, restaurant-websites, /services y la portada) ofrecen
 * estos tres y nada más como camino de venta. El Website Esencial sigue
 * (pricing.json) como el plan de los sitios más grandes, al que se llega por
 * el borrador o el diagnóstico.
 *
 * Diccionario tipado (el inglés define la forma). Precios de pricing.json.
 * Sin rayas largas. El borrador no promete plazo: Junior no lo fijó.
 */

export type CaminoClave = "borrador" | "diagnostico" | "citas";
export type Camino = { clave: CaminoClave; pregunta: string; titulo: string; precio: string; nota: string; cta: string };

const en = {
  kicker: "How to start",
  titulo: "Three ways to start your website",
  sub: "Pick the one that fits where you are today.",
  irA: "Choose how to start",
  caminos: [
    {
      clave: "borrador",
      pregunta: "Don't have a website?",
      titulo: "Ask for your free draft",
      precio: "$0",
      nota: "Tell us about your business in 2 minutes. We prepare a draft of your website and email it to you. No payment, no card.",
      cta: "Ask for my free draft",
    },
    {
      clave: "diagnostico",
      pregunta: "Already have a website?",
      titulo: `The ${usd(PRECIO_DIAGNOSTICO)} diagnostic`,
      precio: `${usd(PRECIO_DIAGNOSTICO)} once`,
      nota: `We review your website, Google, Maps, AI search and your competitors. A PDF with what to fix first, in ${DIAS_DIAGNOSTICO} business days.`,
      cta: "Get my diagnostic",
    },
    {
      clave: "citas",
      pregunta: "Only need bookings?",
      titulo: `A booking page for ${usd(PLAN_CITAS.mensual)}/month`,
      precio: `$0 design · ${usd(PLAN_CITAS.mensual)}/mo`,
      nota: "A booking page connected to your calendar and your email, with reminders. $0 today: your draft arrives within 2 days and you pay only when you approve it.",
      cta: "See the Booking Plan",
    },
  ] as Camino[],
  planCitas: "Booking Plan",
  disenoCero: `$0 design. Domain ${usd(PLAN_CITAS.dominio)} once, only if you don't have one.`,
  grande: "Bigger sites with a store, online payments or more pages are the Essential Website. Start with the free draft or the diagnostic and we'll tell you if you need it.",
};

export type DictCaminos = typeof en;

const es: DictCaminos = {
  kicker: "Cómo empezar",
  titulo: "Tres caminos para tu página web",
  sub: "Elige el que va con lo que tienes hoy.",
  irA: "Elige cómo empezar",
  caminos: [
    {
      clave: "borrador",
      pregunta: "¿No tienes página web?",
      titulo: "Pide tu borrador gratis",
      precio: "$0",
      nota: "Cuéntanos de tu negocio en 2 minutos. Te preparamos un borrador de tu página web y te lo mandamos por correo. Sin pago y sin tarjeta.",
      cta: "Pedir mi borrador gratis",
    },
    {
      clave: "diagnostico",
      pregunta: "¿Ya tienes página web?",
      titulo: `Diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}`,
      precio: `${usd(PRECIO_DIAGNOSTICO)}, un solo pago`,
      nota: `Revisamos tu página web, Google, Maps, la IA y tu competencia. Un PDF con lo que conviene arreglar primero, en ${DIAS_DIAGNOSTICO} días hábiles.`,
      cta: "Quiero mi diagnóstico",
    },
    {
      clave: "citas",
      pregunta: "¿Solo necesitas citas?",
      titulo: `Página de citas por ${usd(PLAN_CITAS.mensual)}/mes`,
      precio: `Diseño $0 · ${usd(PLAN_CITAS.mensual)}/mes`,
      nota: "Una página de citas conectada a tu calendario y a tu correo, con recordatorios. Hoy $0: tu borrador llega en máximo 2 días y pagas solo cuando lo apruebas.",
      cta: "Ver el Plan Citas",
    },
  ],
  planCitas: "Plan Citas",
  disenoCero: `Diseño $0. Dominio ${usd(PLAN_CITAS.dominio)} una sola vez, solo si no tienes.`,
  grande:
    "Los sitios más grandes, con tienda, cobros en línea o más páginas, son el Website Esencial. Empieza por el borrador gratis o por el diagnóstico y te decimos si lo necesitas.",
};

export function dictCaminos(locale: string): DictCaminos {
  return locale === "es" ? es : en;
}

/** Adónde lleva cada camino (rutas internas de next-intl). */
export const RUTA_CAMINO = {
  borrador: "/free-draft",
  diagnostico: "/diagnostic",
  citas: "/booking-site",
} as const satisfies Record<CaminoClave, string>;
