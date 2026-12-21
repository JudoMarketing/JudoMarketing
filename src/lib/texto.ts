import nodemailer from "nodemailer";

/**
 * Avisos por mensaje de texto al teléfono de Junior. Empezó el 10 dic 2026
 * («cuando alguien pida un diagnóstico, llene la forma o le diga al bot que
 * quiere hablar con alguien»); desde el 21 dic 2026 la regla es otra: «Solo
 * cuando cierre o complete con un pago». avisarPorTexto se llama SOLO desde el
 * webhook de Stripe (diagnóstico pagado, Plan Citas completado, plan pagado
 * desde /pay) y desde los avisos operativos de cobros y apagado (cobros.ts,
 * sitios.ts). Formularios, chat, videollamadas y pedidos sin pagar avisan
 * solo por correo. docs/COBROS.md, «Avisos a Junior por texto».
 *
 * Variables en Vercel (sin ellas no se manda nada y nada se rompe; el correo a
 * admin@judomarketing.net sigue saliendo igual):
 *   AVISO_SMS_A         el teléfono que recibe, con +1 (no va en el código: el
 *                       repositorio es público).
 *   Con Twilio:         TWILIO_ACCOUNT_SID (empieza con AC), TWILIO_FROM (el
 *                       número de Twilio, con +1) y la llave: TWILIO_API_KEY
 *                       (empieza con SK) con TWILIO_API_SECRET, o si no hay
 *                       llave, TWILIO_AUTH_TOKEN.
 *   Sin Twilio:         AVISO_SMS_CORREO, la dirección de correo a texto de la
 *                       compañía del teléfono (por ejemplo 3055550123@tmomail.net);
 *                       sale por el mismo SMTP de los correos.
 *
 * Nunca lanza un error: un aviso que falla no puede tumbar un pago ni una cita.
 */

const MAX = 300;

function limpio(s: string): string {
  // Sin saltos raros ni caracteres de control; corto para que llegue en 1 o 2
  // mensajes. Los enlaces que escribe un visitante no llegan al teléfono (lo
  // que entra por el chat o una forma puede traer un enlace de phishing).
  return s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[enlace]").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, MAX);
}

// Usuario y clave para Twilio: una llave de API (SK… y su secreto) o, si no
// hay, la cuenta (AC…) con su Auth Token.
function llaveTwilio(): string | null {
  const sid = process.env.TWILIO_ACCOUNT_SID, k = process.env.TWILIO_API_KEY, sec = process.env.TWILIO_API_SECRET;
  if (k && sec) return `${k}:${sec}`;
  if (sid && process.env.TWILIO_AUTH_TOKEN) return `${sid}:${process.env.TWILIO_AUTH_TOKEN}`;
  return null;
}

export function avisoPorTextoConfigurado(): boolean {
  const a = process.env.AVISO_SMS_A;
  const twilio = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_FROM && llaveTwilio();
  return Boolean((a && twilio) || process.env.AVISO_SMS_CORREO);
}

/** Un teléfono de EE. UU. en formato +1XXXXXXXXXX; null si no se entiende. */
export function telefonoE164(t: string | null | undefined): string | null {
  if (!t) return null;
  const d = t.replace(/\D/g, "");
  if (t.trim().startsWith("+") && d.length >= 10 && d.length <= 15) return `+${d}`;
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}

/**
 * Manda un texto por Twilio a cualquier número (por ejemplo, el último aviso
 * de cobro a un cliente). Los mensajes los escribe el sistema, así que aquí sí
 * pueden llevar enlaces (el de pago de Stripe). Devuelve si Twilio lo aceptó.
 */
export async function mandarTexto(a: string, mensaje: string): Promise<boolean> {
  const para = telefonoE164(a);
  const sid = process.env.TWILIO_ACCOUNT_SID, de = process.env.TWILIO_FROM, llave = llaveTwilio();
  if (!para || !sid || !de || !llave) return false;
  const cuerpo = mensaje.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, 600);
  try {
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(llave).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: para, From: de, Body: cuerpo }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("texto: Twilio respondió", r.status);
    return r.ok;
  } catch (e) {
    console.error("texto: falló", e instanceof Error ? e.message : e);
    return false;
  }
}

export async function avisarPorTexto(mensaje: string): Promise<boolean> {
  const cuerpo = limpio(mensaje);
  try {
    const a = process.env.AVISO_SMS_A;
    if (a && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_FROM && llaveTwilio()) return await mandarTexto(a, cuerpo);
    const correo = process.env.AVISO_SMS_CORREO;
    if (correo && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const t = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await t.sendMail({ from: '"Judo Marketing" <info@judomarketing.net>', to: correo, subject: "Judo", text: cuerpo });
      return true;
    }
  } catch (e) {
    console.error("aviso por texto: falló", e instanceof Error ? e.message : e);
  }
  return false;
}
