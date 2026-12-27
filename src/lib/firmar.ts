// El expediente que el cliente firma desde un solo enlace (docs/FIRMAR.md).
// Lo comparten /api/firmar (el cliente) y /api/admin/firmas (el portal).
//
// Solo servidor.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { fechaHoraEste } from "@/lib/documentos";
import { generarPaquete } from "@/lib/documentos-pdf";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { FIRMANTE_PAQUETE, SIN_TERMINOS, VERSION_PAQUETE, type DocumentoFirmable, type Idioma, type Terminos } from "@/content/firmar";
import { dictFirmar } from "@/content/firmar-textos";

export const TABLA = "firmas_clientes";
export const BUCKET = "contracts";
export const ADMIN_FIRMAS = "admin@judomarketing.net";
const SITIO = "https://www.judomarketing.net";

export type DocGuardado = DocumentoFirmable & { huella: string };
export type RegistroDoc = { id: string; abierto_at: string; firmado_at: string | null };

export type FilaFirma = {
  id: string;
  codigo: string;
  estado: "preparado" | "en_proceso" | "firmado" | "completo";
  locale: Idioma;
  empresa: string | null;
  nombre: string | null;
  cargo: string | null;
  correo: string | null;
  telefono: string | null;
  website: string | null;
  hipaa: boolean | null;
  terminos: Partial<Terminos>;
  documentos: DocGuardado[];
  registro: RegistroDoc[];
  firma_png: string | null;
  clave_hash: string | null;
  consentimiento_at: string | null;
  ip: string | null;
  navegador: string | null;
  firmado_at: string | null;
  baa_judo_at: string | null;
  baa_judo_por: string | null;
  pdf_path: string | null;
  correo_error: string | null;
  created_at: string;
};

/** Sin 0/O ni 1/I: se puede dictar. 32^12 combinaciones: no se adivina. */
export function codigoFirma(): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `JF-${[...randomBytes(12)].map((b) => alfabeto[b % 32]).join("")}`;
}
export const esCodigo = (c: string) => /^JF-[A-Z2-9]{12}$/.test(c);

export const claveNueva = () => randomBytes(24).toString("base64url");
export const resumirClave = (c: string) => createHash("sha256").update(c).digest("hex");
export function claveVale(clave: unknown, hash: string | null): boolean {
  if (typeof clave !== "string" || !hash) return false;
  const a = Buffer.from(resumirClave(clave));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** La huella del texto exacto que ve el cliente. */
export function conHuella(d: DocumentoFirmable): DocGuardado {
  const texto = JSON.stringify([VERSION_PAQUETE, d.id, d.titulo, d.sub, d.secciones.map((s) => [s.titulo, s.parrafos])]);
  return { ...d, huella: createHash("sha256").update(texto).digest("hex") };
}

/** Los términos guardados, con cada campo en su tipo. */
export function limpiarTerminos(t: unknown): Terminos {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100000 ? v : null);
  const txt = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  return {
    ...SIN_TERMINOS,
    plan: txt(o.plan, 80),
    precioMensual: num(o.precioMensual),
    cuotaInicio: num(o.cuotaInicio),
    plazo: o.plazo === "libre" || o.plazo === "12" ? o.plazo : null,
    nota: txt(o.nota, 300),
  };
}

const MAX_FIRMA = 160_000;
/** El PNG de la firma, o null si no lo es. Llega del navegador: no se confía. */
export function pngDeFirma(dataUrl: unknown): Buffer | null {
  if (typeof dataUrl !== "string" || dataUrl.length > MAX_FIRMA) return null;
  const m = dataUrl.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const b = Buffer.from(m[1], "base64");
  const firma = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (b.length < 200 || !b.subarray(0, 8).equals(firma)) return null;
  // Ancho y alto del encabezado IHDR: una imagen enorme no entra.
  const w = b.readUInt32BE(16);
  const h = b.readUInt32BE(20);
  return w > 0 && h > 0 && w <= 2000 && h <= 1000 ? b : null;
}

export const enlaceFirma = (locale: Idioma, codigo?: string) =>
  `${SITIO}${locale === "es" ? "/es/firmar" : "/sign"}${codigo ? `?c=${codigo}` : ""}`;

export const rutaPdfFirma = (f: Pick<FilaFirma, "codigo">) => `clientes/${f.codigo}.pdf`;
export const nombrePdfFirma = (f: Pick<FilaFirma, "codigo">) => `Judo-Marketing-${f.codigo}.pdf`;

const cuando = (iso: string | null) => (iso ? fechaHoraEste(new Date(iso)) : "");

/** El PDF entero, desde la copia guardada: nunca desde el texto de hoy. */
export async function pdfDeFirma(f: FilaFirma): Promise<Uint8Array> {
  const es = f.locale === "es";
  const png = pngDeFirma(f.firma_png);
  if (!png) throw new Error("La fila no tiene una firma válida");
  const t = limpiarTerminos(f.terminos);
  const datos: [string, string][] = [
    [es ? "Empresa" : "Company", f.empresa ?? ""],
    [es ? "Firma" : "Signed by", `${f.nombre}, ${f.cargo}`],
    [es ? "Correo" : "Email", f.correo ?? ""],
  ];
  if (f.telefono) datos.push([es ? "Teléfono" : "Phone", f.telefono]);
  if (f.website) datos.push(["Website", f.website]);
  if (t.precioMensual !== null) datos.push([es ? "Plan" : "Plan", `${t.plan ?? ""} $${t.precioMensual} USD ${es ? "al mes" : "per month"}`.trim()]);
  datos.push([es ? "Información de salud" : "Health information", f.hipaa ? (es ? "Sí: incluye BAA" : "Yes: includes BAA") : es ? "No" : "No"]);
  datos.push([es ? "Código" : "Code", f.codigo]);

  return generarPaquete({
    idioma: f.locale,
    codigo: f.codigo,
    datos,
    documentos: f.documentos.map((d) => {
      const r = f.registro.find((x) => x.id === d.id);
      return { id: d.id, titulo: d.titulo, sub: d.sub, secciones: d.secciones, huella: d.huella, abierto: cuando(r?.abierto_at ?? null), firmado: cuando(r?.firmado_at ?? null) };
    }),
    firmaPng: png,
    nombre: f.nombre ?? "",
    cargo: f.cargo ?? "",
    empresa: f.empresa ?? "",
    registro: [
      [es ? "Firmado por" : "Signed by", `${f.nombre} (${f.correo})`],
      [es ? "Aceptó firmar en línea" : "Agreed to sign online", `${cuando(f.consentimiento_at)} ${es ? "(hora del Este)" : "(Eastern Time)"}`],
      [es ? "Dirección IP" : "IP address", f.ip ?? ""],
      [es ? "Navegador" : "Browser", f.navegador ?? ""],
      [es ? "Versión de los textos" : "Text version", VERSION_PAQUETE],
    ],
    correo: f.correo ?? "",
    judoCuando: cuando(f.consentimiento_at),
    judoCorreo: FIRMANTE_PAQUETE.correo,
    hipaaActivo: f.baa_judo_at ? cuando(f.baa_judo_at) : null,
  });
}

/** La copia para el cliente y para Junior. Devuelve el motivo si no salió. */
export async function enviarFirma(f: FilaFirma, pdf: Uint8Array, motivo: "firmado" | "baa"): Promise<string | null> {
  if (!isEmailConfigured()) return "El envío de correo no está configurado.";
  const es = f.locale === "es";
  const d = dictFirmar(f.locale);
  const e = (s: string | null) => escaparHtml(s ?? "");
  const adjuntos = [{ nombre: nombrePdfFirma(f), contenido: Buffer.from(pdf) }];
  const lista = f.documentos.map((x) => `• ${e(x.titulo)}`).join("<br>");
  const pendiente = f.hipaa && !f.baa_judo_at;
  const cliente =
    motivo === "baa"
      ? brandedEmail({
          title: es ? "Tu sitio ya está activado para HIPAA" : "Your site is now active for HIPAA",
          greeting: `${es ? "Hola" : "Hi"}, ${e(f.nombre)}`,
          paragraphs: [
            es
              ? `Judo Marketing confirma que el sitio de <b>${e(f.empresa)}</b> está en su configuración para HIPAA. El Acuerdo de Asociado de Negocio (BAA) está en vigor desde hoy. Ya puede recibir información de salud por las partes del sitio acordadas.`
              : `Judo Marketing confirms that the site of <b>${e(f.empresa)}</b> is in its HIPAA configuration. The Business Associate Agreement (BAA) is in effect as of today. The site can now receive health information through the agreed parts of the site.`,
            es ? "Te adjuntamos la copia final. Guárdala." : "The final copy is attached. Please keep it.",
          ],
        })
      : brandedEmail({
          title: es ? "Tus documentos firmados" : "Your signed documents",
          greeting: `${es ? "Gracias" : "Thank you"}, ${e(f.nombre)}`,
          paragraphs: [
            es ? `Te adjuntamos la copia de lo que firmaste por <b>${e(f.empresa)}</b>:<br>${lista}` : `Attached is the copy of what you signed for <b>${e(f.empresa)}</b>:<br>${lista}`,
            ...(pendiente ? [`<b>${d.listoBaa}</b>`] : []),
            es ? `Código: <b>${f.codigo}</b>. Si no fuiste tú quien firmó, responde a este correo.` : `Code: <b>${f.codigo}</b>. If it wasn't you who signed, reply to this email.`,
          ],
        });
  const asunto = motivo === "baa" ? (es ? `Tu sitio está activado para HIPAA · ${f.codigo}` : `Your site is active for HIPAA · ${f.codigo}`) : es ? `Tus documentos firmados · ${f.codigo}` : `Your signed documents · ${f.codigo}`;

  let fallo: string | null = null;
  try {
    await sendBrandedEmail(f.correo ?? "", asunto, cliente, { replyTo: ADMIN_FIRMAS, adjuntos });
  } catch (x) {
    fallo = x instanceof Error ? x.message : "No se pudo enviar el correo.";
  }
  if (motivo === "firmado") {
    await sendBrandedEmail(
      ADMIN_FIRMAS,
      `${pendiente ? "Firmado, falta activar HIPAA" : "Firmado"} · ${(f.empresa ?? "").replace(/[\r\n]+/g, " ")} · ${f.codigo}`,
      brandedEmail({
        title: "Un cliente firmó sus documentos",
        greeting: "Junior:",
        paragraphs: [
          `<b>${e(f.empresa)}</b> firmó. ${e(f.nombre)}, ${e(f.cargo)}, ${e(f.correo)}${f.telefono ? `, ${e(f.telefono)}` : ""}.`,
          lista,
          ...(pendiente ? ["<b>Maneja información de salud (HIPAA).</b> El BAA entra en vigor cuando actives HIPAA en el portal. Hazlo solo cuando el sitio ya esté en proveedores con BAA firmado (docs/FIRMAR.md)."] : []),
          ...(fallo ? [`La copia al cliente no salió: ${e(fallo)}. Descárgala del portal y mándasela.`] : []),
        ],
        ctaLabel: "Abrir el portal",
        ctaUrl: `${SITIO}/es/admin`,
      }),
      { replyTo: f.correo ?? undefined, adjuntos }
    ).catch((x) => console.error("firmar: aviso a admin", x instanceof Error ? x.message : x));
  }
  return fallo;
}
