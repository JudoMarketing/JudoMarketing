// Consentimiento de mensajes de texto (SMS) de los clientes de Judo Marketing.
//
// Auditoría de Twilio, 10 de diciembre de 2026: el último aviso de cobro por
// texto (src/lib/cobros.ts, ultimoAviso) le salía a clientes que nunca
// marcaron una casilla. Twilio y las operadoras piden una casilla aparte,
// desmarcada y opcional, con este texto. Se registra así en la campaña A2P
// «Judo Marketing, avisos a clientes»: NO SE CAMBIA NI UNA PALABRA. Si algún
// día cambia, se registra el texto nuevo en Twilio y se sube VERSION_TEXTO.
//
// Este archivo no importa nada del servidor: lo usan la casilla (navegador),
// la API que guarda el consentimiento y cobros.ts.
// Dónde se guarda y por qué: docs/SMS-CONSENTIMIENTO.md.

export type IdiomaSms = "es" | "en";

/** De dónde vino el consentimiento. */
export type FuenteSms = "acepto" | "intake" | "confirmar";
export const FUENTES_SMS: FuenteSms[] = ["acepto", "intake", "confirmar"];

/** La versión del texto que se guarda con cada consentimiento. */
export const VERSION_TEXTO = "2026-12-10";

/** El texto exacto de la casilla, palabra por palabra (el registrado en Twilio). */
export const TEXTO_SMS: Record<IdiomaSms, string> = {
  en: "Text me about my account (optional). I agree to receive text messages (SMS) from Judo Marketing about my account: new orders, bookings or leads from my website, service status notices and billing reminders. Message frequency varies. Msg & data rates may apply. Reply STOP to cancel, HELP for help. Consent is not required to buy or use any Judo Marketing service. See our Privacy Policy and Terms.",
  es: "Envíenme mensajes de texto sobre mi cuenta (opcional). Acepto recibir mensajes de texto (SMS) de Judo Marketing sobre mi cuenta: pedidos, citas o contactos nuevos de mi sitio, avisos del estado del servicio y recordatorios de facturación. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar, HELP para ayuda. El consentimiento no es requisito para comprar ni usar ningún servicio de Judo Marketing. Consulta nuestra Política de Privacidad y Términos.",
};

/** Los enlaces dentro del texto: la frase exacta y a qué parte de /legal va. */
export const ENLACES_SMS: Record<IdiomaSms, { frase: string; hash?: string }[]> = {
  en: [{ frase: "Privacy Policy" }, { frase: "Terms", hash: "seccion-13" }],
  es: [{ frase: "Política de Privacidad" }, { frase: "Términos", hash: "seccion-13" }],
};

export type TrozoSms = { texto: string; enlace?: { hash?: string } };

/**
 * El texto partido para dibujarlo: el título (la primera oración, en negrita)
 * y el resto en trozos, con los enlaces marcados. Juntando el título, un
 * espacio y los trozos sale el texto exacto (lo comprueba la prueba).
 */
export function partesTextoSms(idioma: IdiomaSms): { titulo: string; resto: TrozoSms[] } {
  const completo = TEXTO_SMS[idioma];
  const corte = completo.indexOf(").") + 2;
  const titulo = completo.slice(0, corte);
  let resto = completo.slice(corte + 1);
  const trozos: TrozoSms[] = [];
  // Los enlaces están en la última oración: se buscan desde el final para no
  // tomar una palabra igual que aparezca antes.
  const ultima = resto.lastIndexOf(". ") + 2;
  trozos.push({ texto: resto.slice(0, ultima) });
  resto = resto.slice(ultima);
  for (const { frase, hash } of ENLACES_SMS[idioma]) {
    const i = resto.indexOf(frase);
    if (i < 0) continue;
    if (i > 0) trozos.push({ texto: resto.slice(0, i) });
    trozos.push({ texto: frase, enlace: { hash } });
    resto = resto.slice(i + frase.length);
  }
  if (resto) trozos.push({ texto: resto });
  return { titulo, resto: trozos };
}

/**
 * Mensaje de confirmación al marcar la casilla: escrito pero APAGADO hasta
 * que exista el número nuevo de Twilio y la campaña A2P esté aprobada. Para
 * prenderlo se cambia a true (lo manda /api/consentimiento-sms y /api/acepto).
 */
export const MANDAR_CONFIRMACION_SMS = false;

export const TEXTO_CONFIRMACION_SMS: Record<IdiomaSms, string> = {
  en: "Judo Marketing: you're subscribed to account texts (new orders, bookings or leads from your website, service status notices and billing reminders). Message frequency varies. Msg & data rates may apply. Reply STOP to cancel, HELP for help.",
  es: "Judo Marketing: te suscribiste a los mensajes de texto de tu cuenta (pedidos, citas o contactos nuevos de tu sitio, avisos del estado del servicio y recordatorios de facturación). La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar, HELP para ayuda.",
};

/** La zona horaria de la empresa (Florida). */
export const ZONA_SMS = "America/New_York";

/** Desde qué hora y hasta antes de qué hora se puede mandar un texto (hora de Florida). */
export const HORA_DESDE = 8;
export const HORA_HASTA = 21;

/** La hora y el minuto en Florida, con su horario de verano o de invierno. */
export function horaEnFlorida(d: Date): { hora: number; minuto: number } {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_SMS,
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const valor = (t: string) => Number(partes.find((p) => p.type === t)?.value ?? "0");
  return { hora: valor("hour") % 24, minuto: valor("minute") };
}

/**
 * ¿Se puede mandar un texto ahora? Nunca entre las 9 p.m. y las 8 a.m. hora
 * de Florida: de 8:00 a 20:59 sí; de 21:00 a 7:59 no.
 */
export function horarioPermitidoSms(d: Date = new Date()): boolean {
  const { hora } = horaEnFlorida(d);
  return hora >= HORA_DESDE && hora < HORA_HASTA;
}

/** Lo que dice el resumen a Junior cuando no se manda un texto. */
export const SIN_CONSENTIMIENTO = "sin consentimiento de SMS: no se mandó texto";
export const FUERA_DE_HORARIO = "fuera del horario de textos (9 p.m. a 8 a.m., hora de Florida): no se mandó texto";

/** Revisión ligera del teléfono en el navegador; el servidor lo pasa a +1XXXXXXXXXX. */
export function telefonoParece(t: string): boolean {
  const d = t.replace(/\D/g, "");
  return d.length >= 10 && d.length <= 15;
}

/** El código de un contrato (documents.code). */
export const CODIGO_CONTRATO = /^JM-[A-Z2-9]{12}$/;
