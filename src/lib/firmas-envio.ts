// Mandar los documentos a firmar por correo y recordarlo hasta que el cliente
// termine (Junior, 27 de diciembre de 2026: «debes intentar reenviar el email
// hasta que esa persona complete la firma [...] y si no le llega notificarme
// para verificar el correo»). docs/FIRMAR.md, «Mandar y recordar».
//
// El estado de cada envío vive en `terminos.envio` de su fila. Lo corre
// /api/firmar/recordar (cron de vercel.json, tres veces al día).
//
// Solo servidor.

import { connect } from "node:tls";
import type { SupabaseClient } from "@supabase/supabase-js";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { ADMIN_FIRMAS, TABLA, enlaceFirma, type FilaFirma } from "@/lib/firmar";

export type Envio = {
  correo: string;
  /** Cuándo salió cada correo, del primero al último. */
  enviados: string[];
  /** La primera vez que alguien abrió el enlace en un navegador. */
  abierto_at: string | null;
  /** El correo rebotó o el servidor no lo aceptó: qué pasó. */
  fallo: string | null;
  /** Avisos que ya se le mandaron a Junior, para no repetirlos. */
  avisos: ("rebote" | "sin_abrir" | "vencido")[];
  pausado: boolean;
};

/** Días entre un correo y el siguiente. Después del último, cada 7. */
const ESPERAS = [1, 2, 2, 2];
const ESPERA_LARGA = 7;
/** A los 60 días se deja de insistir y se le avisa a Junior. */
const TOPE_DIAS = 60;
/** Con cuántos correos sin abrir el enlace se le pide a Junior verificar el correo. */
const SIN_ABRIR = 3;
const DIA = 86_400_000;

export const correoValido = (c: unknown): c is string => typeof c === "string" && /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,120}\.[A-Za-z]{2,24}$/.test(c);

export const envioDe = (f: { terminos: unknown }): Envio | null => {
  const e = (f.terminos as { envio?: Envio } | null)?.envio;
  return e && typeof e.correo === "string" && Array.isArray(e.enviados) ? e : null;
};

/** ¿Es un enlace que preparó Judo Marketing (y no el general)? */
export const esPreparado = (f: { created_by: string | null; terminos: unknown }) => Boolean(f.created_by || envioDe(f));

export const envioNuevo = (correo: string): Envio => ({ correo, enviados: [], abierto_at: null, fallo: null, avisos: [], pausado: false });

/** Guarda el estado del envío sin tocar el plan ni el precio. */
async function guardar(sb: SupabaseClient, f: FilaFirma, envio: Envio): Promise<boolean> {
  const { data } = await sb
    .from(TABLA)
    .update({ terminos: { ...f.terminos, envio } })
    .eq("id", f.id)
    .in("estado", ["preparado", "en_proceso"])
    .select("id")
    .maybeSingle();
  if (data) (f as { terminos: unknown }).terminos = { ...f.terminos, envio };
  return Boolean(data);
}

export const cambiarEnvio = guardar;

function correoPara(f: FilaFirma, n: number): { asunto: string; html: string } {
  const es = f.locale === "es";
  const empresa = escaparHtml(f.empresa ?? "");
  const para = empresa ? (es ? ` de <b>${empresa}</b>` : ` for <b>${empresa}</b>`) : "";
  const primero = n === 0;
  const nombre = escaparHtml((f.nombre ?? "").split(" ")[0]);
  return {
    asunto: primero
      ? es ? "Tus documentos para firmar · Judo Marketing" : "Your documents to sign · Judo Marketing"
      : es ? "Te falta firmar tus documentos · Judo Marketing" : "Your documents are waiting for your signature · Judo Marketing",
    html: brandedEmail({
      title: primero ? (es ? "Tus documentos están listos" : "Your documents are ready") : es ? "Te falta firmar" : "Your signature is still needed",
      greeting: `${es ? "Hola" : "Hi"}${nombre ? `, ${nombre}` : ""}`,
      paragraphs: [
        primero
          ? es
            ? `Aquí están los documentos${para} para trabajar juntos. Los lees, los firmas desde tu teléfono y te llega tu copia. Judo Marketing ya los firmó.`
            : `Here are the documents${para} so we can work together. Read them, sign from your phone and your copy arrives by email. Judo Marketing has already signed.`
          : es
            ? `Todavía falta tu firma en los documentos${para}. El enlace es el mismo y te toma unos 20 minutos.`
            : `Your signature is still missing on the documents${para}. The link is the same and it takes about 20 minutes.`,
        es ? "¿Tienes una duda antes de firmar? Responde a este correo." : "Do you have a question before signing? Reply to this email.",
      ],
      ctaLabel: es ? "Leer y firmar" : "Read and sign",
      ctaUrl: enlaceFirma(f.locale, f.codigo),
    }),
  };
}

/** Le escribe a Junior. */
async function avisar(asunto: string, parrafos: string[]) {
  await sendBrandedEmail(
    ADMIN_FIRMAS,
    asunto.replace(/[\r\n]+/g, " "),
    brandedEmail({ title: "Firmas de clientes", greeting: "Junior:", paragraphs: parrafos, ctaLabel: "Abrir el portal", ctaUrl: "https://www.judomarketing.net/es/admin" })
  ).catch((e) => console.error("firmas: aviso a Junior", e instanceof Error ? e.message : e));
}

const quien = (f: FilaFirma, e: Envio) => `${f.empresa ? `<b>${escaparHtml(f.empresa)}</b> · ` : ""}${escaparHtml(e.correo)} · ${f.codigo}`;

async function avisarFallo(f: FilaFirma, e: Envio): Promise<Envio> {
  if (e.avisos.includes("rebote")) return e;
  await avisar(`Verifica el correo: no le llega a ${e.correo}`, [
    `El correo para firmar no le llegó a ${quien(f, e)}.`,
    `Motivo: ${escaparHtml(e.fallo ?? "")}`,
    "Ya no le escribo a esa dirección. Pídele el correo correcto y cámbialo en el portal, pestaña Documentos, botón «Corregir correo»: ahí vuelve a salir.",
  ]);
  return { ...e, avisos: [...e.avisos, "rebote"] };
}

/** Manda un correo (el primero o un recordatorio) y anota lo que pasó. */
export async function mandarParaFirmar(sb: SupabaseClient, f: FilaFirma): Promise<{ ok: boolean; error?: string }> {
  let e = envioDe(f);
  if (!e) return { ok: false, error: "Este expediente no tiene un correo al que mandarlo" };
  if (!isEmailConfigured()) return { ok: false, error: "El envío de correo no está configurado." };
  const c = correoPara(f, e.enviados.length);
  try {
    await sendBrandedEmail(e.correo, c.asunto, c.html, { replyTo: ADMIN_FIRMAS });
    e = { ...e, enviados: [...e.enviados, new Date().toISOString()], fallo: null };
    await guardar(sb, f, e);
    return { ok: true };
  } catch (x) {
    const err = x as { message?: string; responseCode?: number };
    const motivo = (err.message ?? "No se pudo enviar").slice(0, 300);
    // 5xx = esa dirección no existe o no recibe. Lo demás es pasajero: se
    // vuelve a intentar en la próxima revisión.
    if (err.responseCode && err.responseCode >= 550 && err.responseCode < 560) {
      e = await avisarFallo(f, { ...e, fallo: motivo });
      await guardar(sb, f, e);
    }
    return { ok: false, error: motivo };
  }
}

/* ── Rebotes ───────────────────────────────────────────────────────── */

/**
 * ¿Rebotó alguno de estos correos? Un correo a una dirección que no existe
 * sale bien y rebota minutos después, a la bandeja de la cuenta que lo mandó.
 * Se pregunta por IMAP con la misma clave de aplicación con la que se manda, en
 * modo de solo lectura: solo se pide CUÁNTOS avisos de «mailer-daemon» nombran
 * esa dirección. No se abre, no se baja ni se marca ningún correo.
 *
 * Si no se puede entrar (IMAP apagado), devuelve null y queda la otra señal:
 * que nadie abrió el enlace.
 */
export async function rebotados(correos: string[]): Promise<Set<string> | null> {
  const usuario = process.env.SMTP_USER;
  const clave = process.env.SMTP_PASS;
  const lista = correos.filter(correoValido);
  if (!usuario || !clave || !lista.length) return lista.length ? null : new Set();
  const cita = (s: string) => `"${s.replace(/[\r\n]/g, "").replace(/(["\\])/g, "\\$1")}"`;
  return new Promise((listo) => {
    const hallados = new Set<string>();
    let bufer = "";
    let espera: { tag: string; ok: (r: string) => void; no: (e: Error) => void } | null = null;
    let n = 0;
    let cerrado = false;
    const s = connect({ host: "imap.gmail.com", port: 993, servername: "imap.gmail.com" });
    const fin = (r: Set<string> | null) => {
      if (cerrado) return;
      cerrado = true;
      s.destroy();
      listo(r);
    };
    s.setEncoding("utf8");
    s.setTimeout(15_000, () => fin(null));
    s.on("error", () => fin(null));
    s.on("close", () => fin(null));
    s.on("data", (d: string) => {
      bufer += d;
      if (!espera) return;
      const m = bufer.match(new RegExp(`(?:^|\\r\\n)${espera.tag} (OK|NO|BAD)[^\\r\\n]*\\r\\n`));
      if (!m) return;
      const e = espera;
      const r = bufer;
      espera = null;
      bufer = "";
      if (m[1] === "OK") e.ok(r);
      else e.no(new Error("IMAP"));
    });
    const pedir = (orden: string) =>
      new Promise<string>((ok, no) => {
        const tag = `j${++n}`;
        espera = { tag, ok, no };
        s.write(`${tag} ${orden}\r\n`);
      });
    s.once("secureConnect", () => {
      void (async () => {
        try {
          await pedir(`LOGIN ${cita(usuario)} ${cita(clave)}`);
          await pedir("EXAMINE INBOX");
          for (const c of lista) {
            const r = await pedir(`UID SEARCH X-GM-RAW ${cita(`from:(mailer-daemon OR postmaster) "${c}" newer_than:60d`)}`);
            if (/\* SEARCH \d/.test(r)) hallados.add(c);
          }
          fin(hallados);
        } catch {
          fin(null);
        }
      })();
    });
  });
}

/* ── La revisión ───────────────────────────────────────────────────── */

/** ¿Ya toca el siguiente? Con dos horas de margen: el cron no es exacto. */
export function toca(e: Envio, ahora: number): boolean {
  if (!e.enviados.length) return true;
  const espera = ESPERAS[e.enviados.length - 1] ?? ESPERA_LARGA;
  return ahora - Date.parse(e.enviados[e.enviados.length - 1]) >= espera * DIA - 2 * 3_600_000;
}

export type Revision = { pendientes: number; enviados: number; rebotados: number; avisados: number; errores: string[]; rebotesLeidos: boolean };

export async function revisarFirmas(sb: SupabaseClient, buscarRebotes = rebotados, ahora = Date.now()): Promise<Revision> {
  const { data, error } = await sb.from(TABLA).select("*").in("estado", ["preparado", "en_proceso"]).order("created_at").limit(300);
  if (error) throw new Error(error.message);
  const filas = ((data ?? []) as FilaFirma[]).filter((f) => {
    const e = envioDe(f);
    return e && !e.pausado;
  });
  const r: Revision = { pendientes: filas.length, enviados: 0, rebotados: 0, avisados: 0, errores: [], rebotesLeidos: false };
  // Solo pueden rebotar los que ya salieron, nadie abrió y no están marcados.
  const dudosos = filas.map((f) => envioDe(f)!).filter((e) => e.enviados.length && !e.abierto_at && !e.fallo).map((e) => e.correo);
  const malos = await buscarRebotes([...new Set(dudosos)]);
  r.rebotesLeidos = malos !== null;

  for (const f of filas) {
    let e = envioDe(f)!;
    if (!e.fallo && !e.abierto_at && malos?.has(e.correo)) {
      e = await avisarFallo(f, { ...e, fallo: "El correo rebotó: esa dirección no existe o no recibe mensajes." });
      await guardar(sb, f, e);
      r.rebotados++;
      r.avisados++;
    }
    if (e.fallo) continue;
    if (e.enviados.length && ahora - Date.parse(e.enviados[0]) > TOPE_DIAS * DIA) {
      await avisar(`Sin firmar después de ${TOPE_DIAS} días · ${f.empresa ?? e.correo}`, [
        `${quien(f, e)} no ha firmado después de ${e.enviados.length} correos.`,
        "Dejé de insistir. Llámalo o escríbele tú; para seguir mandando recordatorios, pulsa «Reanudar» en el portal.",
      ]);
      await guardar(sb, f, { ...e, pausado: true, avisos: [...e.avisos, "vencido"] });
      r.avisados++;
      continue;
    }
    if (!e.abierto_at && e.enviados.length >= SIN_ABRIR && !e.avisos.includes("sin_abrir") && toca(e, ahora)) {
      await avisar(`Verifica el correo: ${e.correo} no ha abierto el enlace`, [
        `Le escribí ${e.enviados.length} veces a ${quien(f, e)} y nadie ha abierto el enlace.`,
        "Puede que el correo esté mal escrito o que caiga en no deseado. Confírmale la dirección, o mándale el enlace por WhatsApp desde el portal. Yo sigo recordándole.",
      ]);
      e = { ...e, avisos: [...e.avisos, "sin_abrir"] };
      await guardar(sb, f, e);
      r.avisados++;
    }
    if (!toca(e, ahora)) continue;
    const m = await mandarParaFirmar(sb, f);
    if (m.ok) r.enviados++;
    else r.errores.push(`${f.codigo}: ${m.error}`);
  }
  return r;
}
