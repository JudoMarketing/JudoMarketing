import type { IconName } from "@/components/Icono";
import { JUDITOS, PRECIO_DIAGNOSTICO, usd, type PlanJudito } from "@/lib/pricing";

/**
 * Automatizaciones y agentes virtuales (/automations, /es/automatizaciones):
 * una de las cinco categorías de /services (Junior, 22 de diciembre de 2026:
 * «cuando elijan cada uno de esa categoría háblales más y acláreles los
 * servicios, como pensamos hacer con automations, qué tiene el chat y eso»).
 *
 * Solo lo que se cumple, según pricing.json (bloque juditos),
 * docs/vendito/para-juditos.md y el contrato de Juditos
 * (src/content/documentos.ts):
 * - los tres planes, sus conversaciones, canales, bloques extra e instalación;
 * - «pagas el plan y en menos de 3 días hábiles tu Judito está contestando»;
 * - el chat contesta precios, horarios y ubicación con la información del
 *   negocio, toma nombre y teléfono, agenda en el calendario (Agenda y vende
 *   y Pro), pasa la conversación a una persona y se presenta como asistente
 *   automático en su primer mensaje;
 * - las automatizaciones a la medida (correos, recordatorios, reportes,
 *   formularios al panel, Google Calendar y Meet) se cotizan aparte: lo mismo
 *   que Judo ya usa en su propio sitio (decisión del 7 dic 2026);
 * - la IA puede equivocarse (contrato, cláusula 2): se dice en el FAQ.
 *
 * Diccionario tipado (el inglés define la forma). Los números salen de
 * pricing.json, nunca a mano. Sin rayas largas.
 */

const P = JUDITOS.planes;
const B = JUDITOS.bloque;
const I = JUDITOS.instalacion;
const DIAS = JUDITOS.diasHabiles;
const n = (x: number) => x.toLocaleString("en-US");

export type Capacidad = { icono: IconName; titulo: string; texto: string };
export type PlanAuto = {
  clave: PlanJudito;
  nombre: string;
  precio: string;
  conversaciones: string;
  canales: string;
  incluye: string[];
  instalacion: string;
  recomendado?: string;
};
export type Paso = { titulo: string; texto: string };
export type Pregunta = { q: string; a: string };

const en = {
  nav: "Automations and virtual agents",
  kicker: "Automations · Virtual agents",
  h1: "Every customer gets an answer, even after hours.",
  intro:
    "Juditos are our virtual agents. They answer your customers on Instagram, Facebook, WhatsApp and your website chat with your prices and hours, take their details and book the appointment on your calendar.",
  ctaPlanes: "See the plans",
  ctaLlamada: "Or book a video call",
  confianza: [`From ${usd(P.contesta.precio)}/mo`, `Answering in under ${DIAS} business days`, "English and Spanish"],

  chatKicker: "What the chat does",
  chatTitulo: "What your Judito does in every conversation",
  chatSub: "It works with the information you give us: your prices, your hours, your location and your services.",
  capacidades: [
    { icono: "chispa", titulo: "It says who it is", texto: "Its first message says it is an automatic assistant. Honest with your customers, and what the platforms ask for." },
    { icono: "mensaje", titulo: "It answers with your information", texto: "Prices, hours, location and services, in seconds, with what you told us. Day or night." },
    { icono: "telefono", titulo: "It takes their details", texto: "Name and phone of each person who writes, so no customer is lost." },
    { icono: "calendario", titulo: "It books the appointment", texto: "Offers your free times and leaves the appointment on your calendar. On Book & Sell and Pro." },
    { icono: "flecha", titulo: "It hands you the conversation", texto: "When a question needs a person, or it doesn't know the answer, it passes the conversation to you." },
    { icono: "barras", titulo: "You see everything", texto: "Every conversation in your panel, where you also adjust its instructions." },
  ] as Capacidad[],

  demoKicker: "Example",
  demoTitulo: "This is how it books a client",
  demoSub: "A client asks for the price and the hours, picks a time and gets the appointment. No one had to pick up the phone.",

  canalesKicker: "Channels",
  canalesTitulo: "Where your customers already write to you",
  canales: ["Website chat", "Instagram", "Facebook", "WhatsApp"],
  canalesNota: "Answer works on 1 channel: Instagram, Facebook or WhatsApp. Book & Sell and Pro work on all four.",

  planesKicker: "Plans",
  planesTitulo: "Pay for conversations, not for features",
  planesSub: "One person writing to you in one day counts as one conversation.",
  porMes: "/mo",
  planes: [
    {
      clave: "contesta",
      nombre: "Answer",
      precio: usd(P.contesta.precio),
      conversaciones: `${n(P.contesta.conversaciones)} conversations a month`,
      canales: "1 channel: Instagram, Facebook or WhatsApp",
      incluye: ["Answers prices, hours and location", "Takes name and phone", "Hands you the conversation when needed"],
      instalacion: `Setup ${usd(I.precio)}, once`,
    },
    {
      clave: "agenda",
      nombre: "Book & Sell",
      precio: usd(P.agenda.precio),
      conversaciones: `${n(P.agenda.conversaciones)} conversations a month`,
      canales: "Instagram, Facebook, WhatsApp and your website chat",
      incluye: ["Everything in Answer", "Books appointments on your calendar", "All four channels"],
      instalacion: `Setup ${usd(I.precio)}, free if your website is with Judo`,
      recomendado: "Recommended",
    },
    {
      clave: "pro",
      nombre: "Pro",
      precio: usd(P.pro.precio),
      conversaciones: `${n(P.pro.conversaciones)} conversations a month`,
      canales: "Instagram, Facebook, WhatsApp and your website chat",
      incluye: ["Everything in Book & Sell", "The most conversations"],
      instalacion: `Setup ${usd(I.precioPro)}, once`,
    },
  ] as PlanAuto[],
  ctaPlan: "Get this plan",
  promesa: `Pay your plan and in under ${DIAS} business days your Judito is answering.`,
  extras: `Need more? Blocks of ${B.conversaciones} conversations for ${usd(B.precio)} (${usd(B.precioPro)} on Pro), and we tell you before we charge. Month to month: cancel whenever you want.`,
  comparacion: "For reference: a receptionist in the US earns a median of $18.27 an hour.",
  fuente: "Source: U.S. Bureau of Labor Statistics, May 2025",

  pasosKicker: "How it starts",
  pasosTitulo: `Answering in under ${DIAS} business days`,
  pasos: [
    { titulo: "Choose your plan and pay", texto: "Answer, Book & Sell or Pro. Month to month." },
    { titulo: "Send us your information", texto: "Your prices, hours, location and services, and access to the channels you want to connect." },
    { titulo: "Your Judito answers", texto: `In under ${DIAS} business days it is live. You see every conversation in your panel.` },
  ] as Paso[],

  otrasKicker: "Custom automations",
  otrasTitulo: "Beyond the chat: the work that repeats itself",
  otrasTexto: "The same automations we run in our own business, built for yours. Each one is quoted on its own.",
  otras: [
    "Emails and reminders that go out on their own",
    "Forms that land in your admin panel",
    "Reports sent to your email",
    "Bookings in your Google Calendar with a Meet link",
  ],
  otrasCta: "Tell us what you want to automate",

  faqTitulo: "Frequently asked questions",
  faq: [
    {
      q: "Is it a real person?",
      a: "No. A Judito is an automatic assistant powered by AI, and its first message says so. When a question needs a person, it hands you the conversation.",
    },
    {
      q: "How much does a Judito cost?",
      a: `Answer: ${usd(P.contesta.precio)} a month, ${n(P.contesta.conversaciones)} conversations, 1 channel. Book & Sell (recommended): ${usd(P.agenda.precio)} a month, ${n(P.agenda.conversaciones)} conversations, all four channels, and it books appointments. Pro: ${usd(P.pro.precio)} a month, ${n(P.pro.conversaciones)} conversations. Setup is ${usd(I.precio)} once (${usd(I.precioPro)} on Pro), free on Book & Sell if your website is with Judo.`,
    },
    {
      q: "What counts as a conversation?",
      a: `One person writing to you in one day, on any connected channel. If you go over your plan, we add blocks of ${B.conversaciones} conversations for ${usd(B.precio)} (${usd(B.precioPro)} on Pro), and we tell you before we charge.`,
    },
    {
      q: "How fast is it ready?",
      a: `You pay your plan and in under ${DIAS} business days your Judito is answering, once we have your information and access to your channels.`,
    },
    {
      q: "Can it make mistakes?",
      a: "Yes, like any AI it can misunderstand a question. We set it up with your information and to pass the conversation to a person when it doesn't know. You review its conversations in your panel and update your prices and hours when they change.",
    },
    {
      q: "Are WhatsApp fees included?",
      a: "No. What a platform charges per message or conversation, like WhatsApp Business fees, is paid by you directly to the platform.",
    },
    {
      q: "Can I cancel?",
      a: "Yes. It's month to month: you cancel whenever you want and it ends at the end of the period you already paid.",
    },
    {
      q: "What else can you automate?",
      a: "Emails and reminders that go out on their own, forms that land in your admin panel, reports to your email and bookings in your Google Calendar with a Meet link. Each one is quoted on its own on a video call.",
    },
  ] as Pregunta[],

  cierreTitulo: "Stop losing customers who wrote and got no answer",
  cierreTexto: `Choose your plan today and in under ${DIAS} business days your Judito is answering.`,
  cierreCta: "See Juditos plans",
  cierreDiag: `Not sure what you need? Start with the ${usd(PRECIO_DIAGNOSTICO)} diagnostic.`,
  home: "Home",
  servicios: "Services",
  serviceType: "AI virtual agents and business automation",
};

export type DictAutomatizaciones = typeof en;

const es: DictAutomatizaciones = {
  nav: "Automatizaciones y agentes virtuales",
  kicker: "Automatizaciones · Agentes virtuales",
  h1: "Cada cliente recibe respuesta, también fuera de horario.",
  intro:
    "Los Juditos son nuestros agentes virtuales. Contestan a tus clientes en Instagram, Facebook, WhatsApp y el chat de tu página web con tus precios y tus horarios, toman sus datos y dejan la cita en tu calendario.",
  ctaPlanes: "Ver los planes",
  ctaLlamada: "O agenda una videollamada",
  confianza: [`Desde ${usd(P.contesta.precio)}/mes`, `Contestando en menos de ${DIAS} días hábiles`, "En español y en inglés"],

  chatKicker: "Qué hace el chat",
  chatTitulo: "Lo que tu Judito hace en cada conversación",
  chatSub: "Trabaja con la información que nos das: tus precios, tus horarios, tu ubicación y tus servicios.",
  capacidades: [
    { icono: "chispa", titulo: "Dice quién es", texto: "En su primer mensaje dice que es un asistente automático. Honesto con tus clientes, y lo que piden las plataformas." },
    { icono: "mensaje", titulo: "Contesta con tu información", texto: "Precios, horarios, ubicación y servicios, en segundos, con lo que nos dijiste. De día o de noche." },
    { icono: "telefono", titulo: "Toma sus datos", texto: "El nombre y el teléfono de cada persona que escribe, para que ningún cliente se pierda." },
    { icono: "calendario", titulo: "Agenda la cita", texto: "Ofrece tus horas libres y deja la cita en tu calendario. En Agenda y vende y en Pro." },
    { icono: "flecha", titulo: "Te pasa la conversación", texto: "Cuando una pregunta necesita a una persona, o no sabe la respuesta, te pasa la conversación." },
    { icono: "barras", titulo: "Tú lo ves todo", texto: "Cada conversación en tu panel, donde además ajustas sus instrucciones." },
  ],

  demoKicker: "Ejemplo",
  demoTitulo: "Así agenda a un cliente",
  demoSub: "Un cliente pregunta el precio y el horario, elige una hora y queda con su cita. Nadie tuvo que contestar el teléfono.",

  canalesKicker: "Canales",
  canalesTitulo: "Donde tus clientes ya te escriben",
  canales: ["Chat de tu página web", "Instagram", "Facebook", "WhatsApp"],
  canalesNota: "Contesta trabaja en 1 canal: Instagram, Facebook o WhatsApp. Agenda y vende y Pro trabajan en los cuatro.",

  planesKicker: "Planes",
  planesTitulo: "Pagas por conversaciones, no por funciones",
  planesSub: "Una persona que te escribe en un día cuenta como una conversación.",
  porMes: "/mes",
  planes: [
    {
      clave: "contesta",
      nombre: "Contesta",
      precio: usd(P.contesta.precio),
      conversaciones: `${n(P.contesta.conversaciones)} conversaciones al mes`,
      canales: "1 canal: Instagram, Facebook o WhatsApp",
      incluye: ["Contesta precios, horarios y ubicación", "Toma el nombre y el teléfono", "Te pasa la conversación cuando hace falta"],
      instalacion: `Instalación ${usd(I.precio)}, una sola vez`,
    },
    {
      clave: "agenda",
      nombre: "Agenda y vende",
      precio: usd(P.agenda.precio),
      conversaciones: `${n(P.agenda.conversaciones)} conversaciones al mes`,
      canales: "Instagram, Facebook, WhatsApp y el chat de tu página web",
      incluye: ["Todo lo de Contesta", "Agenda las citas en tu calendario", "Los cuatro canales"],
      instalacion: `Instalación ${usd(I.precio)}, gratis si tu página web es con Judo`,
      recomendado: "Recomendado",
    },
    {
      clave: "pro",
      nombre: "Pro",
      precio: usd(P.pro.precio),
      conversaciones: `${n(P.pro.conversaciones)} conversaciones al mes`,
      canales: "Instagram, Facebook, WhatsApp y el chat de tu página web",
      incluye: ["Todo lo de Agenda y vende", "La mayor cantidad de conversaciones"],
      instalacion: `Instalación ${usd(I.precioPro)}, una sola vez`,
    },
  ],
  ctaPlan: "Quiero este plan",
  promesa: `Pagas el plan y en menos de ${DIAS} días hábiles tu Judito está contestando.`,
  extras: `¿Necesitas más? Bloques de ${B.conversaciones} conversaciones por ${usd(B.precio)} (${usd(B.precioPro)} en Pro), y te avisamos antes de cobrar. Mes a mes: cancelas cuando quieras.`,
  comparacion: "Para comparar: en EE. UU. una recepcionista gana una mediana de $18.27 la hora.",
  fuente: "Fuente: Oficina de Estadísticas Laborales de EE. UU. (BLS), mayo de 2025",

  pasosKicker: "Cómo empieza",
  pasosTitulo: `Contestando en menos de ${DIAS} días hábiles`,
  pasos: [
    { titulo: "Eliges tu plan y pagas", texto: "Contesta, Agenda y vende o Pro. Mes a mes." },
    { titulo: "Nos mandas tu información", texto: "Tus precios, horarios, ubicación y servicios, y el acceso a los canales que quieres conectar." },
    { titulo: "Tu Judito contesta", texto: `En menos de ${DIAS} días hábiles está en línea. Ves cada conversación en tu panel.` },
  ],

  otrasKicker: "Automatizaciones a la medida",
  otrasTitulo: "Más allá del chat: el trabajo que se repite solo",
  otrasTexto: "Las mismas automatizaciones que usamos en nuestro propio negocio, hechas para el tuyo. Cada una se cotiza aparte.",
  otras: [
    "Correos y recordatorios que salen solos",
    "Formularios que llegan a tu panel",
    "Reportes que llegan a tu correo",
    "Citas en tu Google Calendar con enlace de Meet",
  ],
  otrasCta: "Cuéntanos qué quieres automatizar",

  faqTitulo: "Preguntas frecuentes",
  faq: [
    {
      q: "¿Es una persona de verdad?",
      a: "No. Un Judito es un asistente automático con inteligencia artificial, y lo dice en su primer mensaje. Cuando una pregunta necesita a una persona, te pasa la conversación.",
    },
    {
      q: "¿Cuánto cuesta un Judito?",
      a: `Contesta: ${usd(P.contesta.precio)} al mes, ${n(P.contesta.conversaciones)} conversaciones, 1 canal. Agenda y vende (el recomendado): ${usd(P.agenda.precio)} al mes, ${n(P.agenda.conversaciones)} conversaciones, los cuatro canales, y agenda citas. Pro: ${usd(P.pro.precio)} al mes, ${n(P.pro.conversaciones)} conversaciones. La instalación cuesta ${usd(I.precio)} una sola vez (${usd(I.precioPro)} en Pro), gratis en Agenda y vende si tu página web es con Judo.`,
    },
    {
      q: "¿Qué cuenta como una conversación?",
      a: `Una persona que te escribe en un día, por cualquiera de los canales conectados. Si pasas el límite de tu plan, agregamos bloques de ${B.conversaciones} conversaciones por ${usd(B.precio)} (${usd(B.precioPro)} en Pro), y te avisamos antes de cobrar.`,
    },
    {
      q: "¿En cuánto tiempo está listo?",
      a: `Pagas el plan y en menos de ${DIAS} días hábiles tu Judito está contestando, cuando ya tenemos tu información y el acceso a tus canales.`,
    },
    {
      q: "¿Se puede equivocar?",
      a: "Sí, como toda inteligencia artificial puede entender mal una pregunta. Lo configuramos con tu información y para que pase la conversación a una persona cuando no sabe. Tú revisas sus conversaciones en tu panel y actualizas tus precios y horarios cuando cambian.",
    },
    {
      q: "¿Las tarifas de WhatsApp están incluidas?",
      a: "No. Lo que una plataforma cobra por mensaje o por conversación, como las tarifas de WhatsApp Business, lo pagas tú directo a la plataforma.",
    },
    {
      q: "¿Puedo cancelar?",
      a: "Sí. Es mes a mes: cancelas cuando quieras y termina al final del periodo que ya pagaste.",
    },
    {
      q: "¿Qué más pueden automatizar?",
      a: "Correos y recordatorios que salen solos, formularios que llegan a tu panel, reportes a tu correo y citas en tu Google Calendar con enlace de Meet. Cada una se cotiza aparte en una videollamada.",
    },
  ],

  cierreTitulo: "Deja de perder clientes que escribieron y nadie les contestó",
  cierreTexto: `Elige tu plan hoy y en menos de ${DIAS} días hábiles tu Judito está contestando.`,
  cierreCta: "Ver los planes de Juditos",
  cierreDiag: `¿No sabes qué necesitas? Empieza con el diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}.`,
  home: "Inicio",
  servicios: "Servicios",
  serviceType: "Agentes virtuales con IA y automatización para negocios",
};

export function dictAutomatizaciones(locale: string): DictAutomatizaciones {
  return locale === "es" ? es : en;
}
