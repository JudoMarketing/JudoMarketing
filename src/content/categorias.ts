import type { IconName } from "@/components/Icono";
import type { routing } from "@/i18n/routing";
import {
  cuotaInicioTexto,
  DIAS_DIAGNOSTICO,
  JUDITOS,
  pagoUnicoTexto,
  PLAN_CITAS,
  precioTexto,
  PRECIO_DIAGNOSTICO,
  PRECIO_JUDITOADS,
  usd,
} from "@/lib/pricing";

/**
 * Las cinco categorías de /services (Junior, 22 de diciembre de 2026): «En
 * los servicios divídelos por: app development, websites, diagnostics, ads
 * in social media, automations and virtual agents. Y cuando elijan cada uno
 * de esa categoría háblales más y acláreles los servicios».
 *
 * Cada categoría dice en una línea qué resuelve, su precio de entrada (de
 * pricing.json, nunca escrito a mano) y lleva a su página, que es la que
 * explica. Debajo, enlaces chicos a lo que vive dentro de la categoría (el
 * borrador gratis, el Plan Citas, JuditoADS, Google Ads, el SEO…), para que
 * ninguna página quede huérfana.
 *
 * Sin color por categoría: las distinguen el número, el icono y el orden.
 * Diccionario tipado (el inglés define la forma). Sin rayas largas. Nunca
 * «website gratis» solo: diseño $0 y hosting de $60 al mes.
 */

export type CategoriaClave = "apps" | "websites" | "diagnostico" | "anuncios" | "automatizaciones";

/** Una ruta interna de next-intl (src/i18n/routing.ts). */
export type Ruta = keyof typeof routing.pathnames;

/** Ruta interna, o `externa` para las apps hermanas bajo el mismo dominio (/juditoads, /juditos). */
export type Enlace = { texto: string; href: Ruta; externa?: false } | { texto: string; href: string; externa: true };

export type Categoria = {
  clave: CategoriaClave;
  nombre: string;
  /** Qué resuelve, en una línea. */
  linea: string;
  /** «desde», «un solo pago»…: va encima de la cifra. */
  antes: string;
  cifra: string;
  /** «/mes», o vacío. */
  despues: string;
  /** La letra chica del precio. */
  nota: string;
  cta: string;
  href: Ruta;
  enlaces: Enlace[];
};

/** Icono de cada categoría (src/components/Icono.tsx). */
export const ICONO_CATEGORIA: Record<CategoriaClave, IconName> = {
  apps: "telefono",
  websites: "navegador",
  diagnostico: "brujula",
  anuncios: "crecer",
  automatizaciones: "mensaje",
};

const appsNota = (setup: string, anio: string) => `+ ${cuotaInicioTexto("apps")} ${setup}, ${anio.replace("{total}", pagoUnicoTexto("apps") ?? "")}`;

const en = {
  kicker: "Services",
  titulo: "We build it, we put it to work, we measure it.",
  sub: "Five ways we grow businesses online, in English and Spanish. Pick one to see exactly what's included.",
  indice: "Our services",
  ver: "Explore",
  dentro: "Inside",
  dudaTitulo: "Not sure where to start?",
  dudaTexto: `Start with the ${usd(PRECIO_DIAGNOSTICO)} diagnostic. We study your business and your competitors and tell you what pays off first.`,
  dudaCta: "Get my diagnostic",
  llamada: "Or book a video call",
  categorias: [
    {
      clave: "apps",
      nombre: "App development",
      linea: "Web and phone apps built around how your business works: orders, deliveries, bookings and payments.",
      antes: "from",
      cifra: precioTexto("apps"),
      despues: "/mo",
      nota: appsNota("setup", "or {total} a year"),
      cta: "Explore app development",
      href: "/app-development",
      enlaces: [],
    },
    {
      clave: "websites",
      nombre: "Websites",
      linea: `Websites that sell and get found on Google and AI. Booking Plan, ${usd(PLAN_CITAS.mensual)}/mo: a one-page booking site with $0 design. Essential Website, ${precioTexto("essential")}/mo: up to 5 pages, SEO and room to grow online.`,
      antes: "from",
      cifra: `${usd(PLAN_CITAS.mensual)}–${precioTexto("essential")}`,
      despues: "/mo",
      nota: `Essential Website + ${cuotaInicioTexto("essential")} setup. Complex websites quoted.`,
      cta: "Explore websites",
      href: "/website-design",
      enlaces: [
        { texto: "Essential Website", href: "/website-design" },
        { texto: "Booking Plan", href: "/booking-site" },
        { texto: "Our work", href: "/showcase" },
      ],
    },
    {
      clave: "diagnostico",
      nombre: "Diagnostics",
      linea: "We review your website, Google, Maps, AI and your competitors, and give you the strategy with dates.",
      antes: "one payment",
      cifra: usd(PRECIO_DIAGNOSTICO),
      despues: "",
      nota: `PDF in ${DIAS_DIAGNOSTICO} business days. No commitment.`,
      cta: "Explore the diagnostic",
      href: "/diagnostic",
      enlaces: [{ texto: "Growth strategy", href: "/growth-strategy" }],
    },
    {
      clave: "anuncios",
      nombre: "Ads in social media",
      linea: "Facebook and Instagram ads: run them yourself with JuditoADS, or let us run them for you.",
      antes: "from",
      cifra: usd(PRECIO_JUDITOADS),
      despues: "/mo",
      nota: "JuditoADS, 14-day free trial. Ad spend is paid to Meta.",
      cta: "Explore social media ads",
      href: "/social-media-ads",
      enlaces: [
        { texto: "JuditoADS", href: "/juditoads", externa: true },
        { texto: "Google Ads", href: "/google-ads" },
        { texto: "SEO", href: "/seo" },
      ],
    },
    {
      clave: "automatizaciones",
      nombre: "Automations and virtual agents",
      linea: "Juditos answer your customers on Instagram, Facebook, WhatsApp and your website, and book appointments.",
      antes: "from",
      cifra: `${usd(JUDITOS.planes.contesta.precio)}–${usd(JUDITOS.planes.pro.precio)}`,
      despues: "/mo",
      nota: `Answer ${usd(JUDITOS.planes.contesta.precio)} · Book & Sell ${usd(JUDITOS.planes.agenda.precio)} · Pro ${usd(JUDITOS.planes.pro.precio)}. Setup from ${usd(JUDITOS.instalacion.precio)}. Answering in under ${JUDITOS.diasHabiles} business days.`,
      cta: "Explore automations",
      href: "/automations",
      enlaces: [{ texto: "Juditos", href: "/juditos", externa: true }],
    },
  ] as Categoria[],
};

export type DictCategorias = typeof en;

const es: DictCategorias = {
  kicker: "Servicios",
  titulo: "Lo construimos, lo ponemos a vender y lo medimos.",
  sub: "Cinco formas de hacer crecer tu negocio en internet, en español y en inglés. Elige una y te explicamos qué incluye.",
  indice: "Nuestros servicios",
  ver: "Ver más",
  dentro: "Incluye",
  dudaTitulo: "¿No sabes por dónde empezar?",
  dudaTexto: `Empieza con el diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}. Estudiamos tu negocio y tu competencia y te decimos qué conviene primero.`,
  dudaCta: "Quiero mi diagnóstico",
  llamada: "O agenda una videollamada",
  categorias: [
    {
      clave: "apps",
      nombre: "Desarrollo de apps",
      linea: "Aplicaciones web y para teléfonos a la medida de tu negocio: pedidos, entregas, citas y pagos.",
      antes: "desde",
      cifra: precioTexto("apps"),
      despues: "/mes",
      nota: appsNota("de inicio", "o {total} al año"),
      cta: "Ver desarrollo de apps",
      href: "/app-development",
      enlaces: [],
    },
    {
      clave: "websites",
      nombre: "Páginas web",
      linea: `Páginas web que venden y salen en Google y en la IA. Plan Citas, ${usd(PLAN_CITAS.mensual)}/mes: una página de citas (landing page) con diseño $0. Página web Esencial, ${precioTexto("essential")}/mes: hasta 5 páginas, SEO y espacio para crecer en línea.`,
      antes: "desde",
      cifra: `${usd(PLAN_CITAS.mensual)}–${precioTexto("essential")}`,
      despues: "/mes",
      nota: `Página web Esencial + ${cuotaInicioTexto("essential")} de inicio. Las páginas web complejas se cotizan.`,
      cta: "Ver páginas web",
      href: "/website-design",
      enlaces: [
        { texto: "Página web Esencial", href: "/website-design" },
        { texto: "Plan Citas", href: "/booking-site" },
        { texto: "Nuestros trabajos", href: "/showcase" },
      ],
    },
    {
      clave: "diagnostico",
      nombre: "Diagnósticos",
      linea: "Revisamos tu página web, Google, Maps, la IA y tu competencia, y te damos la estrategia con fechas.",
      antes: "un solo pago",
      cifra: usd(PRECIO_DIAGNOSTICO),
      despues: "",
      nota: `PDF en ${DIAS_DIAGNOSTICO} días hábiles. Sin compromiso.`,
      cta: "Ver el diagnóstico",
      href: "/diagnostic",
      enlaces: [{ texto: "Estrategia para escalar", href: "/growth-strategy" }],
    },
    {
      clave: "anuncios",
      nombre: "Anuncios en redes sociales",
      linea: "Anuncios en Facebook e Instagram: lánzalos tú con JuditoADS o deja que los manejemos por ti.",
      antes: "desde",
      cifra: usd(PRECIO_JUDITOADS),
      despues: "/mes",
      nota: "JuditoADS, 14 días de prueba gratis. Lo que inviertes en anuncios se lo pagas a Meta.",
      cta: "Ver anuncios en redes",
      href: "/social-media-ads",
      enlaces: [
        { texto: "JuditoADS", href: "/juditoads/es", externa: true },
        { texto: "Publicidad en Google", href: "/google-ads" },
        { texto: "Posicionamiento web (SEO)", href: "/seo" },
      ],
    },
    {
      clave: "automatizaciones",
      nombre: "Automatizaciones y agentes virtuales",
      linea: "Los Juditos contestan a tus clientes en Instagram, Facebook, WhatsApp y tu página web, y agendan citas.",
      antes: "desde",
      cifra: `${usd(JUDITOS.planes.contesta.precio)}–${usd(JUDITOS.planes.pro.precio)}`,
      despues: "/mes",
      nota: `Contesta ${usd(JUDITOS.planes.contesta.precio)} · Agenda y vende ${usd(JUDITOS.planes.agenda.precio)} · Pro ${usd(JUDITOS.planes.pro.precio)}. Instalación desde ${usd(JUDITOS.instalacion.precio)}. Contestando en menos de ${JUDITOS.diasHabiles} días hábiles.`,
      cta: "Ver automatizaciones",
      href: "/automations",
      enlaces: [{ texto: "Juditos", href: "/juditos", externa: true }],
    },
  ],
};

export function dictCategorias(locale: string): DictCategorias {
  return locale === "es" ? es : en;
}
