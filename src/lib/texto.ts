import nodemailer from "nodemailer";

/**
 * Avisos por mensaje de texto al teléfono de Junior (pedido del 10 dic 2026:
 * «Quiero notificaciones de Judo Marketing por texto cuando alguien pida un
 * diagnóstico, llene la forma o le diga al bot que quiere hablar con alguien»).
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

export async function avisarPorTexto(mensaje: string): Promise<boolean> {
  const cuerpo = limpio(mensaje);
  try {
    const a = process.env.AVISO_SMS_A;
    const sid = process.env.TWILIO_ACCOUNT_SID, de = process.env.TWILIO_FROM, llave = llaveTwilio();
    if (a && sid && llave && de) {
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(llave).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: a, From: de, Body: cuerpo }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) console.error("aviso por texto: Twilio respondió", r.status);
      return r.ok;
    }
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
