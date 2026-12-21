import { JUDITOS, usd, type PlanJudito } from "@/lib/pricing";

/**
 * Juditos, los agentes de IA de Judo (Junior, 21 de diciembre de 2026): los
 * textos que salen en este sitio (la caja de /services, el complemento del
 * Plan Citas y la demo del chat), en inglés y en español. La página propia
 * (/juditos) vive en otra app y otro repo; lo que hay que pegar allá está en
 * docs/vendito/para-juditos.md.
 *
 * Diccionario tipado: el inglés define la forma y el español es `const es:
 * DictJuditos`, así que si falta una clave no compila. Los números salen de
 * pricing.json (JUDITOS), nunca escritos a mano. Sin rayas largas.
 *
 * Solo lo que se cumple: los planes, los extras, la instalación y la promesa
 * de «pagas y en menos de 3 días hábiles tu Judito contesta». La
 * comparación con una recepcionista sale de la Oficina de Estadísticas
 * Laborales de EE. UU. (BLS), con la fuente en la página: mediana de $18.27
 * la hora en mayo de 2025, comprobada el 21 de diciembre de 2026 en
 * https://www.bls.gov/ooh/office-and-administrative-support/receptionists.htm.
 * Si BLS publica otra cifra, se cambia aquí.
 */

const P = JUDITOS.planes;
const B = JUDITOS.bloque;
const I = JUDITOS.instalacion;
const DIAS = JUDITOS.diasHabiles;
const n = (x: number) => x.toLocaleString("en-US");

/** La fuente pública de la comparación de costo. */
export const FUENTE_RECEPCIONISTA = "https://www.bls.gov/ooh/office-and-administrative-support/receptionists.htm";

export type PlanTexto = { clave: PlanJudito; nombre: string; precio: string; detalle: string; recomendado?: string };

/** Un mensaje de la demo. `horas`: botones de horas libres; `cita`: la tarjeta de cita confirmada. */
export type MensajeDemo =
  | { de: "cliente"; texto: string }
  | { de: "judito"; texto: string; horas?: string[]; elegida?: string }
  | { de: "cita"; titulo: string; detalle: string }
  | { de: "aviso"; titulo: string; texto: string };

const en = {
  caja: {
    nombre: "Juditos: live virtual agents",
    linea: "They answer and book for you on Instagram, Facebook, WhatsApp and your website.",
    desde: "from",
    porMes: "/mo",
    promesa: `Pay your plan and your Judito is answering in under ${DIAS} business days.`,
    planes: [
      { clave: "contesta", nombre: "Answer", precio: `${usd(P.contesta.precio)}/mo`, detalle: `${n(P.contesta.conversaciones)} conversations a month · 1 channel` },
      {
        clave: "agenda",
        nombre: "Book & Sell",
        precio: `${usd(P.agenda.precio)}/mo`,
        detalle: `${n(P.agenda.conversaciones)} conversations · Instagram, Facebook, WhatsApp and your website chat · books appointments`,
        recomendado: "Recommended",
      },
      { clave: "pro", nombre: "Pro", precio: `${usd(P.pro.precio)}/mo`, detalle: `${n(P.pro.conversaciones)} conversations · everything in Book & Sell` },
    ] as PlanTexto[],
    conversacion: "One person writing to you in one day counts as one conversation.",
    extras: `Need more? Blocks of ${B.conversaciones} conversations for ${usd(B.precio)} (${usd(B.precioPro)} on Pro), and we tell you before we charge. Setup ${usd(I.precio)} (${usd(I.precioPro)} on Pro), free on Book & Sell if your website is with Judo.`,
    comparacion: "For reference: a receptionist in the US earns a median of $18.27 an hour.",
    fuente: "Source: U.S. Bureau of Labor Statistics, May 2025",
    cta: "See Juditos",
  },
  complemento: {
    kicker: "Add-on",
    titulo: "Add a Judito that answers and books for you",
    precio: `from ${usd(P.contesta.precio)}/month`,
    texto:
      "Your Judito answers on Instagram, Facebook, WhatsApp or your website chat with your prices and your hours, and books the appointment on your calendar.",
    promesa: `Pay your plan and your Judito is answering in under ${DIAS} business days.`,
    cta: "See Juditos plans",
  },
  demo: {
    ejemplo: "Example",
    negocio: "Studio Nova",
    cliente: "Client",
    estado: "Automatic assistant",
    escribiendo: "typing",
    escribe: "Message",
    resumen: "Example of a Judito answering a client of a booking business",
    mensajes: [
      { de: "cliente", texto: "Hi! How much is a haircut and what are your hours?" },
      {
        de: "judito",
        texto: "Hi! I'm Studio Nova's automatic assistant. A haircut is $30 and we're open Tuesday to Saturday, 9 to 6. Want me to save you a time?",
      },
      { de: "cliente", texto: "Yes, do you have anything tomorrow?" },
      { de: "judito", texto: "Tomorrow I have these times free:", horas: ["10:00", "11:30", "4:00"], elegida: "11:30" },
      { de: "cliente", texto: "11:30 works" },
      { de: "cita", titulo: "Appointment confirmed", detalle: "Haircut · Tomorrow, 11:30 AM" },
      { de: "judito", texto: "Done! You're booked for tomorrow at 11:30. I'll text you a reminder 1 hour before." },
      { de: "aviso", titulo: "Reminder · 1 hour before", texto: "See you today at 11:30 at Studio Nova." },
    ] as MensajeDemo[],
  },
};

export type DictJuditos = typeof en;

const es: DictJuditos = {
  caja: {
    nombre: "Juditos: agentes virtuales en vivo",
    linea: "Contestan y agendan por ti en Instagram, Facebook, WhatsApp y tu página web.",
    desde: "desde",
    porMes: "/mes",
    promesa: `Pagas el plan y en menos de ${DIAS} días hábiles tu Judito está contestando.`,
    planes: [
      { clave: "contesta", nombre: "Contesta", precio: `${usd(P.contesta.precio)}/mes`, detalle: `${n(P.contesta.conversaciones)} conversaciones al mes · 1 canal` },
      {
        clave: "agenda",
        nombre: "Agenda y vende",
        precio: `${usd(P.agenda.precio)}/mes`,
        detalle: `${n(P.agenda.conversaciones)} conversaciones · Instagram, Facebook, WhatsApp y el chat de tu página web · agenda citas`,
        recomendado: "Recomendado",
      },
      { clave: "pro", nombre: "Pro", precio: `${usd(P.pro.precio)}/mes`, detalle: `${n(P.pro.conversaciones)} conversaciones · todo lo de Agenda y vende` },
    ],
    conversacion: "Una persona que te escribe en un día cuenta como una conversación.",
    extras: `¿Necesitas más? Bloques de ${B.conversaciones} conversaciones por ${usd(B.precio)} (${usd(B.precioPro)} en Pro), y te avisamos antes de cobrar. Instalación ${usd(I.precio)} (${usd(I.precioPro)} en Pro), gratis en Agenda y vende si tu página web es con Judo.`,
    comparacion: "Para comparar: en EE. UU. una recepcionista gana una mediana de $18.27 la hora.",
    fuente: "Fuente: Oficina de Estadísticas Laborales de EE. UU. (BLS), mayo de 2025",
    cta: "Ver Juditos",
  },
  complemento: {
    kicker: "Complemento",
    titulo: "Agrega un Judito que conteste y agende por ti",
    precio: `desde ${usd(P.contesta.precio)}/mes`,
    texto:
      "Tu Judito contesta en Instagram, Facebook, WhatsApp o el chat de tu página con tus precios y tus horarios, y deja la cita en tu calendario.",
    promesa: `Pagas el plan y en menos de ${DIAS} días hábiles tu Judito está contestando.`,
    cta: "Ver los planes de Juditos",
  },
  demo: {
    ejemplo: "Ejemplo",
    negocio: "Studio Nova",
    cliente: "Cliente",
    estado: "Asistente automático",
    escribiendo: "escribiendo",
    escribe: "Mensaje",
    resumen: "Ejemplo de un Judito contestándole a un cliente de un negocio de citas",
    mensajes: [
      { de: "cliente", texto: "¡Hola! ¿Cuánto cuesta el corte y qué horario tienen?" },
      {
        de: "judito",
        texto: "¡Hola! Soy el asistente automático de Studio Nova. El corte cuesta $30 y abrimos de martes a sábado, de 9 a 6. ¿Quieres que te aparte una hora?",
      },
      { de: "cliente", texto: "Sí, ¿tienes algo mañana?" },
      { de: "judito", texto: "Mañana tengo libres estas horas:", horas: ["10:00", "11:30", "4:00"], elegida: "11:30" },
      { de: "cliente", texto: "A las 11:30" },
      { de: "cita", titulo: "Cita confirmada", detalle: "Corte · Mañana, 11:30 a. m." },
      { de: "judito", texto: "¡Listo! Quedó tu cita mañana a las 11:30. Te mando un recordatorio por texto 1 hora antes." },
      { de: "aviso", titulo: "Recordatorio · 1 hora antes", texto: "Te esperamos hoy a las 11:30 en Studio Nova." },
    ],
  },
};

export function dictJuditos(locale: string): DictJuditos {
  return locale === "es" ? es : en;
}

/** El precio más bajo, para los «desde $35/mes». */
export const DESDE_JUDITOS = usd(P.contesta.precio);
