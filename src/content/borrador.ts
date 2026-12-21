import { PLAN_CITAS, PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

/**
 * Borrador gratis (Junior, 21 de diciembre de 2026): el camino de quien no
 * tiene website (src/content/caminos.ts). Un formulario corto, sin pago y sin
 * tarjeta; se guarda en el formulario de arranque de siempre (client_intake,
 * pestaña Formularios del portal) y a Junior le llega un correo. Sin texto al
 * teléfono: los textos son solo para pagos (docs/COBROS.md).
 *
 * Diccionario tipado (el inglés define la forma). Sin rayas largas. No se
 * promete plazo de entrega: Junior no lo fijó.
 */

const en = {
  meta: {
    title: "Free Website Draft for Your Business | Judo Marketing",
    description: `No website yet? Tell us about your business and we'll email you a free draft of your website. No payment and no card. In English and Spanish.`,
  },
  pagina: {
    kicker: "Free draft",
    titulo: "Your website draft, free",
    intro: "For businesses that don't have a website yet. Tell us about your business in 2 minutes and we'll prepare a draft of your website and email it to you.",
    confianza: ["No payment", "No card", "No commitment"],
    comoTitulo: "What happens next",
    pasos: [
      "You fill in this short form.",
      "We prepare a draft of your website with what you tell us.",
      "We email it to you, and you decide if you want to go ahead.",
    ],
    otros: "Already have a website?",
    otrosDiag: `Get the ${usd(PRECIO_DIAGNOSTICO)} diagnostic`,
    otrosCitas: `Only need bookings? Booking page for ${usd(PLAN_CITAS.mensual)}/month`,
  },
  form: {
    negocio: "Business name",
    tipo: "Type of business",
    tipoAyuda: "For example: barbershop, restaurant, cleaning, store",
    ciudad: "City",
    nombre: "Your name",
    correo: "Your email",
    correoAyuda: "Your draft arrives here.",
    telefono: "Phone",
    opcional: "optional",
    quiere: "What should your website do?",
    necesidades: [
      { id: "citas", texto: "Take bookings" },
      { id: "tienda", texto: "Sell products" },
      { id: "catalogo", texto: "Show my services" },
      { id: "delivery", texto: "Take orders" },
      { id: "cotizador", texto: "Get quote requests" },
    ],
    notas: "Anything else we should know?",
    notasAyuda: "Your Instagram or Facebook, colors you like, a site you like.",
    enviar: "Send and get my free draft",
    enviando: "Sending…",
    falta: "Fill in the fields marked with *.",
    error: "We couldn't send it right now. Try again in a minute, or message us on WhatsApp.",
    whatsapp: "Message us on WhatsApp",
    listoTitulo: "Got it!",
    listoTexto: (correo: string) => `We'll prepare your draft and email it to ${correo}. If you don't see it, check spam.`,
    privacidad: "We only use your details to prepare your draft and write to you about it.",
  },
};

export type DictBorrador = typeof en;

const es: DictBorrador = {
  meta: {
    title: "Borrador Gratis de tu Página Web | Judo Marketing",
    description: "¿No tienes página web? Cuéntanos de tu negocio y te mandamos por correo un borrador gratis de tu página. Sin pago y sin tarjeta, en español o en inglés.",
  },
  pagina: {
    kicker: "Borrador gratis",
    titulo: "El borrador de tu página web, gratis",
    intro: "Para negocios que todavía no tienen página web. Cuéntanos de tu negocio en 2 minutos y te preparamos un borrador de tu página web y te lo mandamos por correo.",
    confianza: ["Sin pago", "Sin tarjeta", "Sin compromiso"],
    comoTitulo: "Qué pasa después",
    pasos: [
      "Llenas este formulario corto.",
      "Preparamos un borrador de tu página web con lo que nos cuentes.",
      "Te lo mandamos por correo y tú decides si seguimos.",
    ],
    otros: "¿Ya tienes página web?",
    otrosDiag: `Pide el diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}`,
    otrosCitas: `¿Solo necesitas citas? Página de citas por ${usd(PLAN_CITAS.mensual)}/mes`,
  },
  form: {
    negocio: "Nombre del negocio",
    tipo: "Tipo de negocio",
    tipoAyuda: "Por ejemplo: barbería, restaurante, limpieza, tienda",
    ciudad: "Ciudad",
    nombre: "Tu nombre",
    correo: "Tu correo",
    correoAyuda: "Aquí te llega el borrador.",
    telefono: "Teléfono",
    opcional: "opcional",
    quiere: "¿Qué quieres que haga tu página web?",
    necesidades: [
      { id: "citas", texto: "Recibir citas" },
      { id: "tienda", texto: "Vender productos" },
      { id: "catalogo", texto: "Mostrar mis servicios" },
      { id: "delivery", texto: "Recibir pedidos" },
      { id: "cotizador", texto: "Recibir pedidos de cotización" },
    ],
    notas: "¿Algo más que debamos saber?",
    notasAyuda: "Tu Instagram o Facebook, colores que te gustan, una página que te gusta.",
    enviar: "Enviar y pedir mi borrador gratis",
    enviando: "Enviando…",
    falta: "Llena los campos marcados con *.",
    error: "No se pudo enviar ahora. Prueba otra vez en un minuto o escríbenos por WhatsApp.",
    whatsapp: "Escríbenos por WhatsApp",
    listoTitulo: "¡Listo!",
    listoTexto: (correo: string) => `Te preparamos el borrador y te lo mandamos a ${correo}. Si no lo ves, revisa el correo no deseado.`,
    privacidad: "Usamos tus datos solo para preparar tu borrador y escribirte sobre él.",
  },
};

export function dictBorrador(locale: string): DictBorrador {
  return locale === "es" ? es : en;
}

/** Los valores que acepta el servidor en «qué quieres que haga» (los mismos ids del intake). */
export const NECESIDADES_BORRADOR = ["citas", "tienda", "catalogo", "delivery", "cotizador"] as const;
