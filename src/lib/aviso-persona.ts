/**
 * El texto que recibe Junior cuando un cliente de WhatsApp necesita a una
 * persona (Junior, 23 dic 2026). Lo pide Juditos por /api/avisos/persona.
 *
 * Reglas: hasta 300 caracteres y sin enlaces. Si no cabe, se corta el resumen;
 * el teléfono y la orden siempre quedan, porque sin ellos el aviso no sirve.
 */

export const NEGOCIOS = { "judo-marketing": "Judo Marketing", "delivery-rush": "Delivery Rush" } as const;
export type Negocio = keyof typeof NEGOCIOS;

const MAX = 300;
const SIN_ESCRIBIR = /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
// Con http, con www o el dominio solo («algo.com/x»): el teléfono los vuelve
// enlaces igual, y lo que cuenta un cliente puede traer uno de phishing.
const ENLACE = /\b(?:https?:\/\/|www\.)\S+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/gi;

/** Una sola línea, sin enlaces ni caracteres invisibles, hasta `max`. */
export function limpiar(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  const t = v.replace(SIN_ESCRIBIR, " ").replace(ENLACE, "[enlace]").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 3).trimEnd()}...` : t;
}

/**
 * El teléfono del cliente para leerlo y tocarlo. WhatsApp lo manda sin «+»
 * («17865550101», «573001234567»). Null si no parece un teléfono.
 */
export function telefonoLegible(v: unknown): string | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const t = String(v).trim();
  if (!/^\+?[\d\s().-]+$/.test(t)) return null;
  const d = t.replace(/\D/g, "");
  const us = d.length === 11 && d.startsWith("1") ? d.slice(1) : d.length === 10 && !t.startsWith("+") ? d : null;
  if (us) return `${us.slice(0, 3)}-${us.slice(3, 6)}-${us.slice(6)}`;
  return d.length >= 8 && d.length <= 15 ? `+${d}` : null;
}

export function textoAviso(d: { negocio: Negocio; nombre: string; telefono: string; resumen: string; orden: string }): string {
  const antes = `WhatsApp · ${NEGOCIOS[d.negocio]}: ${d.nombre || "sin nombre"}, ${d.telefono}, `;
  const despues = d.orden ? ` Orden ${d.orden}.` : "";
  const resumen = limpiar(d.resumen, MAX - antes.length - despues.length - 1).replace(/\.$/, "");
  return `${antes}${resumen}.${despues}`;
}
