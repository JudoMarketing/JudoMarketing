// El cliente acepta su contrato.
//
// Llega desde /acepto/<código> con su nombre. No tiene cuenta, así que el
// servidor actúa con la llave de servicio: busca el contrato por código,
// comprueba que no estuviera aceptado, y guarda nombre, fecha, IP y
// navegador. Después vuelve a emitir el PDF con el bloque de aceptación y
// manda la copia definitiva al cliente y a Administración.
//
// Si el cliente marcó la casilla de SMS («Text me about my account»), el
// consentimiento se guarda aquí mismo (tabla sms_consents y metadata del
// cliente de Stripe; docs/SMS-CONSENTIMIENTO.md). Es opcional: el contrato se
// acepta igual sin marcarla, y si el consentimiento no se guarda, la
// aceptación sigue valiendo y se le dice al cliente.
//
// El código es la única llave. Es largo y aleatorio, y una vez aceptado no
// se puede volver a aceptar: quien tenga el enlace después ya no cambia nada.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import {
  BUCKET,
  COLUMNAS_DOCUMENTO,
  clienteDeServicio,
  enviarCopiaAceptada,
  pdfDeFila,
  type FilaDocumento,
} from "@/lib/documentos";
import { telefonoE164 } from "@/lib/texto";
import { confirmarPorTexto, registrarConsentimiento } from "@/lib/consentimiento-sms-servidor";

// Un mismo origen no acepta contratos a chorro: 5 intentos por minuto,
// compartido entre instancias.

export async function POST(req: NextRequest) {
  const ip = ipDe(req);
  if (await limitePorIp("acepto", ip, 5, 60)) {
    return NextResponse.json({ error: "Demasiados intentos. Espera un minuto." }, { status: 429 });
  }

  const { code, nombre, telefono, sms, locale } = (await req.json().catch(() => ({}))) as {
    code?: string;
    nombre?: string;
    telefono?: string;
    sms?: unknown;
    locale?: string;
  };
  const idioma = locale === "es" ? "es" : "en";
  const smsSi = sms === true;
  const telCrudo = String(telefono ?? "").slice(0, 40).trim();
  const tel = telCrudo ? telefonoE164(telCrudo) : null;
  const codigo = (code ?? "").trim().toUpperCase();
  const quien = (nombre ?? "").trim();
  if (!/^JM-[A-Z2-9]{12}$/.test(codigo)) {
    return NextResponse.json({ error: "Ese enlace no es válido." }, { status: 400 });
  }
  if (quien.length < 3 || quien.length > 120) {
    return NextResponse.json({ error: "Escribe tu nombre completo." }, { status: 400 });
  }

  if ((smsSi && !tel) || (telCrudo && !tel)) {
    return NextResponse.json(
      {
        error:
          idioma === "es"
            ? "Escribe un teléfono móvil válido (10 dígitos) o deja la casilla de mensajes de texto sin marcar."
            : "Enter a valid mobile phone (10 digits) or leave the text message box unchecked.",
      },
      { status: 400 }
    );
  }

  const supabase = clienteDeServicio();
  if (!supabase) {
    return NextResponse.json(
      { error: "El servidor no tiene la llave de servicio (SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 501 }
    );
  }

  const { data: existente } = await supabase
    .from("documents")
    .select(COLUMNAS_DOCUMENTO)
    .eq("code", codigo)
    .single();
  if (!existente) return NextResponse.json({ error: "Ese enlace no es válido." }, { status: 404 });
  if ((existente as FilaDocumento).accepted_at) {
    return NextResponse.json({ error: "Este contrato ya fue aceptado." }, { status: 409 });
  }

  // La condición accepted_at IS NULL en el propio update evita que dos
  // aceptaciones al mismo tiempo se pisen: solo una encuentra la fila.
  const { data: aceptada } = await supabase
    .from("documents")
    .update({
      accepted_at: new Date().toISOString(),
      accepted_name: quien,
      accepted_ip: ip,
      accepted_agent: (req.headers.get("user-agent") ?? "").slice(0, 300),
    })
    .eq("code", codigo)
    .is("accepted_at", null)
    .select(COLUMNAS_DOCUMENTO)
    .single();
  if (!aceptada) return NextResponse.json({ error: "Este contrato ya fue aceptado." }, { status: 409 });

  const fila = aceptada as FilaDocumento;
  const pdf = await pdfDeFila(fila);
  await supabase.storage
    .from(BUCKET)
    .upload(fila.pdf_path, pdf, { contentType: "application/pdf", upsert: true });
  const falloCorreo = await enviarCopiaAceptada(fila, pdf);

  // El consentimiento de SMS (sí o no), con el correo del contrato.
  const consentimiento = await registrarConsentimiento({
    consent: smsSi,
    phone: tel,
    email: fila.recipient_email,
    name: quien,
    source: "acepto",
    locale: idioma,
    documentCode: fila.code,
    ip,
    userAgent: req.headers.get("user-agent") ?? "",
  }).catch(() => ({ ok: false as const, error: "falló" }));
  if (consentimiento.ok && smsSi && tel) await confirmarPorTexto(tel, idioma);
  const avisoSms =
    smsSi && !consentimiento.ok
      ? idioma === "es"
        ? `Tu preferencia de mensajes de texto no se guardó. Puedes darla aquí: judomarketing.net/es/sms?code=${fila.code}`
        : `Your text message preference was not saved. You can give it here: judomarketing.net/sms?code=${fila.code}`
      : null;

  return NextResponse.json({
    ok: true,
    cuando: fila.accepted_at,
    copia: [falloCorreo ? `Aceptado, pero la copia por correo no salió: ${falloCorreo}` : null, avisoSms].filter(Boolean).join(" ") || null,
  });
}
