import type Anthropic from "@anthropic-ai/sdk";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { avisarPorTexto } from "@/lib/texto";
import { limitePorIp } from "@/lib/limite";
import { agendarCita, cuposTomados, fechaLegible } from "@/lib/agendar";
import { DIAS_A_FUTURO, cuposEnRango, miamiAUtc } from "@/lib/booking";

/**
 * Las herramientas del chat de la mascota: ver horarios libres y agendar la
 * videollamada (Junior, 25 de noviembre de 2026: «que pueda hacer citas desde
 * ese chat»).
 *
 * El modelo nunca decide si un horario está libre ni guarda nada por su
 * cuenta: pide los cupos a ver_horarios y agendar_cita pasa por la misma
 * función que el calendario de la página de contacto (src/lib/agendar.ts),
 * que vuelve a revisar choques, valida el correo y aplica el tope por IP.
 *
 * La lista no cambia entre mensajes ni de orden: va en la caché del prompt.
 */
export const HERRAMIENTAS: Anthropic.Beta.BetaTool[] = [
  {
    name: "ver_horarios",
    description:
      "Devuelve la fecha y hora actuales en Miami y los horarios libres para una videollamada por Google Meet con el equipo de Judo Marketing, en hora de Miami. Úsala antes de ofrecer cualquier horario. Cada horario trae su `slot` (el valor exacto que se le pasa a agendar_cita) y `cuando` (cómo decírselo al visitante).",
    input_schema: {
      type: "object",
      properties: {
        desde: {
          type: "string",
          description: "Día desde el que buscar, en formato AAAA-MM-DD (hora de Miami). Si no se da, desde ahora.",
        },
        dias: {
          type: "integer",
          description: "Cuántos días revisar a partir de `desde`, de 1 a 14. Por defecto 5.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "agendar_cita",
    description:
      "Agenda la videollamada y le manda al visitante la invitación con el enlace de Google Meet a su correo. Úsala solo después de que el visitante confirmó el día, la hora, su nombre y su correo. El `slot` tiene que ser uno de los que devolvió ver_horarios.",
    input_schema: {
      type: "object",
      properties: {
        slot: { type: "string", description: "El `slot` exacto que devolvió ver_horarios." },
        nombre: { type: "string", description: "Nombre del visitante." },
        correo: { type: "string", description: "Correo del visitante, donde le llega la invitación." },
        telefono: { type: "string", description: "Teléfono del visitante, si lo dio. Vacío si no." },
        nota: {
          type: "string",
          description:
            "En español, de 1 a 3 líneas: a qué se dedica su negocio, dónde está, cuál es su problema y qué le interesa.",
        },
      },
      required: ["slot", "nombre", "correo", "nota"],
      additionalProperties: false,
    },
  },
  {
    name: "pedir_persona",
    description:
      "Le avisa al equipo de Judo Marketing (un texto al teléfono de Junior y un correo) que el visitante quiere hablar con una persona y cómo contactarlo. Úsala cuando el visitante pida hablar con alguien, que lo llamen o que le escriban, y no quiera agendar la videollamada ahora. Antes, pídele su nombre y un teléfono o correo, y confírmalos con él.",
    input_schema: {
      type: "object",
      properties: {
        nombre: { type: "string", description: "Nombre del visitante." },
        contacto: { type: "string", description: "Teléfono o correo del visitante, tal como lo dio." },
        motivo: {
          type: "string",
          description: "En español, 1 o 2 líneas: su negocio, su ciudad y qué quiere hablar. Incluye si prefiere llamada, WhatsApp o correo.",
        },
      },
      required: ["nombre", "contacto", "motivo"],
      additionalProperties: false,
    },
  },
];

const HORA = 60 * 60_000;
const DIA = 24 * HORA;

/** Lo que sale de una herramienta: el texto para el modelo y, si agendó, la cita. */
export type Salida = { texto: string; error?: boolean; cita?: { cuando: string; meet: string | null } };

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

async function verHorarios(entrada: Record<string, unknown>, locale: string): Promise<Salida> {
  const ahora = new Date();
  const dias = Math.min(14, Math.max(1, Math.round(Number(entrada.dias) || 5)));
  // Con dos horas de aviso como mínimo: nadie agenda para dentro de diez minutos.
  let inicio = new Date(ahora.getTime() + 2 * HORA);
  const desde = texto(entrada.desde);
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(desde);
  if (partes) {
    const medianoche = miamiAUtc(Number(partes[1]), Number(partes[2]), Number(partes[3]), 0);
    if (medianoche > inicio) inicio = medianoche;
  }
  const fin = new Date(Math.min(inicio.getTime() + dias * DIA, ahora.getTime() + DIAS_A_FUTURO * DIA));
  if (fin <= inicio) {
    return { texto: JSON.stringify({ ahora_en_miami: fechaLegible(ahora, locale), horarios: [], nota: "Ese día está fuera de los próximos dos meses." }) };
  }
  const tomados = await cuposTomados(inicio, fin).catch(() => new Set<string>());
  const libres = cuposEnRango(inicio, fin)
    .filter((c) => c >= inicio && c <= fin && !tomados.has(c.toISOString()))
    .slice(0, 30);
  return {
    texto: JSON.stringify({
      ahora_en_miami: fechaLegible(ahora, locale),
      horarios: libres.map((c) => ({ slot: c.toISOString(), cuando: fechaLegible(c, locale) })),
    }),
  };
}

async function agendar(entrada: Record<string, unknown>, locale: string, ip: string): Promise<Salida> {
  const nota = texto(entrada.nota);
  const resultado = await agendarCita(
    {
      slot: texto(entrada.slot),
      name: texto(entrada.nombre),
      email: texto(entrada.correo),
      phone: texto(entrada.telefono) || null,
      note: `Agendada desde el chat de la mascota. ${nota}`.trim(),
      locale,
    },
    ip
  );
  if (resultado.ok) {
    const cuando = fechaLegible(resultado.inicio, locale);
    return {
      texto: JSON.stringify({
        agendada: true,
        cuando: `${cuando} (hora de Miami)`,
        meet: resultado.meet,
        invitacion: "Se le mandó la confirmación y la invitación de calendario a su correo.",
      }),
      cita: { cuando, meet: resultado.meet },
    };
  }
  const motivos: Record<string, string> = {
    bad_request: "Faltan datos o el correo no es válido. Pídele que lo revise.",
    slot_invalid: "Ese horario no es válido. Vuelve a usar ver_horarios y ofrece uno de los que devuelva.",
    slot_taken: "Ese horario se acaba de ocupar. Vuelve a usar ver_horarios y ofrece otro.",
    rate_limited: "Ya se agendaron varias citas desde esta conexión. Que escriba por WhatsApp al 305-934-9981.",
    server_error: "No se pudo guardar la cita. Que agende en la página de Contacto o escriba por WhatsApp al 305-934-9981.",
  };
  return { texto: JSON.stringify({ agendada: false, motivo: motivos[resultado.error] }), error: true };
}

// El visitante pidió hablar con una persona (Junior, 10 dic 2026: avisarle
// por texto). Tope por IP para que el chat no sirva para llenarle el teléfono.
async function pedirPersona(entrada: Record<string, unknown>, locale: string, ip: string): Promise<Salida> {
  const nombre = texto(entrada.nombre).slice(0, 80);
  const contacto = texto(entrada.contacto).slice(0, 120);
  const motivo = texto(entrada.motivo).slice(0, 300);
  const esCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contacto);
  const esTelefono = contacto.replace(/\D/g, "").length >= 7;
  if (!nombre || (!esCorreo && !esTelefono)) {
    return { texto: JSON.stringify({ avisado: false, motivo: "Falta su nombre o un teléfono o correo válido. Pídeselo." }), error: true };
  }
  if (await limitePorIp("pide-persona", ip, 2, 3600)) {
    return { texto: JSON.stringify({ avisado: false, motivo: "Ya se avisó al equipo desde esta conexión. Que escriba por WhatsApp al 305-934-9981." }), error: true };
  }
  const idioma = locale === "en" ? "inglés" : "español";
  await avisarPorTexto(`Judo: alguien quiere hablar contigo (chat del sitio). ${nombre} · ${contacto} · ${motivo} (${idioma})`);
  if (isEmailConfigured()) {
    await sendBrandedEmail(
      "admin@judomarketing.net",
      `Quiere hablar con alguien: ${nombre}`,
      brandedEmail({
        title: "Un visitante quiere hablar con una persona 🙋",
        greeting: "Junior:",
        paragraphs: [
          `<b>${escaparHtml(nombre)}</b> lo pidió en el chat del sitio (en ${idioma}).`,
          `Contacto: ${escaparHtml(contacto)}`,
          `Qué quiere: ${escaparHtml(motivo)}`,
        ],
      }),
      esCorreo ? { replyTo: contacto } : undefined
    ).catch((e) => console.error("chat: aviso de persona", e instanceof Error ? e.message : e));
  }
  return { texto: JSON.stringify({ avisado: true, siguiente: "Dile que ya le avisamos al equipo y que una persona lo contacta pronto, en horario de oficina (hora de Miami)." }) };
}

export async function ejecutarHerramienta(
  nombre: string,
  entrada: unknown,
  contexto: { locale: string; ip: string }
): Promise<Salida> {
  const datos = entrada && typeof entrada === "object" ? (entrada as Record<string, unknown>) : {};
  try {
    if (nombre === "ver_horarios") return await verHorarios(datos, contexto.locale);
    if (nombre === "agendar_cita") return await agendar(datos, contexto.locale, contexto.ip);
    if (nombre === "pedir_persona") return await pedirPersona(datos, contexto.locale, contexto.ip);
    return { texto: `No existe la herramienta ${nombre}.`, error: true };
  } catch (e) {
    console.error(`chat: la herramienta ${nombre} falló:`, e instanceof Error ? e.message : e);
    return {
      texto: "La herramienta falló. Ofrece el WhatsApp 305-934-9981 o la página de Contacto.",
      error: true,
    };
  }
}
