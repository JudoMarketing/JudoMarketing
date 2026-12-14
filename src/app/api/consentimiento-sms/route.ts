// Guarda el consentimiento de SMS de un cliente (la casilla «Text me about
// my account»). Lo llaman:
// - /sms (fuente «confirmar»): clientes que ya firmaron. Exige el código de
//   un contrato aceptado (documents.code); el correo y el nombre salen del
//   contrato, nunca del navegador.
// - el intake (fuente «intake»), después de guardar el formulario. El correo
//   es el del formulario y tiene que haber un intake recién guardado con ese
//   correo y ese teléfono: así nadie registra a otro desde afuera sin más.
// /api/acepto guarda el suyo directo, con la aceptación del contrato.
//
// Detalle y por qué así: docs/SMS-CONSENTIMIENTO.md.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { clienteDeServicio } from "@/lib/documentos";
import { telefonoE164 } from "@/lib/texto";
import { CODIGO_CONTRATO } from "@/lib/consentimiento-sms";
import { confirmarPorTexto, registrarConsentimiento } from "@/lib/consentimiento-sms-servidor";

const MENSAJES = {
  es: {
    muchos: "Demasiados intentos. Espera un minuto.",
    datos: "Faltan datos.",
    telefono: "Escribe un teléfono válido (10 dígitos) para recibir mensajes de texto.",
    codigo: "Ese código no es válido. Está en tu contrato y en el correo donde te llegó (JM-…).",
    sinAceptar: "Ese contrato todavía no está aceptado. Primero acéptalo desde el enlace del correo.",
    intake: "No encontramos tu formulario. Vuelve a enviarlo.",
    fallo: "No se pudo guardar. Inténtalo de nuevo o escríbenos por WhatsApp.",
  },
  en: {
    muchos: "Too many attempts. Wait a minute.",
    datos: "Some information is missing.",
    telefono: "Enter a valid phone number (10 digits) to receive text messages.",
    codigo: "That code is not valid. It is on your contract and in the email it came with (JM-…).",
    sinAceptar: "That contract has not been accepted yet. Please accept it from the link in the email first.",
    intake: "We couldn't find your form. Please send it again.",
    fallo: "It could not be saved. Try again or message us on WhatsApp.",
  },
};

export async function POST(req: NextRequest) {
  const ip = ipDe(req);
  const cuerpo = (await req.json().catch(() => ({}))) as {
    source?: string;
    code?: string;
    email?: string;
    phone?: string;
    consent?: unknown;
    locale?: string;
  };
  const idioma = cuerpo.locale === "es" ? "es" : "en";
  const m = MENSAJES[idioma];
  if (await limitePorIp("consentimiento-sms", ip, 5, 60)) {
    return NextResponse.json({ error: m.muchos }, { status: 429 });
  }

  const fuente = cuerpo.source;
  if (fuente !== "confirmar" && fuente !== "intake") return NextResponse.json({ error: m.datos }, { status: 400 });
  if (typeof cuerpo.consent !== "boolean") return NextResponse.json({ error: m.datos }, { status: 400 });
  const consent = cuerpo.consent;
  const crudo = String(cuerpo.phone ?? "").slice(0, 40).trim();
  const phone = crudo ? telefonoE164(crudo) : null;
  // El teléfono es obligatorio solo si marca la casilla; si lo escribe, tiene que servir.
  if ((consent && !phone) || (crudo && !phone)) return NextResponse.json({ error: m.telefono }, { status: 400 });

  const supabase = clienteDeServicio();
  if (!supabase) return NextResponse.json({ error: m.fallo }, { status: 501 });

  let email = "";
  let name: string | null = null;
  let documentCode: string | null = null;

  if (fuente === "confirmar") {
    const codigo = String(cuerpo.code ?? "").trim().toUpperCase();
    if (!CODIGO_CONTRATO.test(codigo)) return NextResponse.json({ error: m.codigo }, { status: 400 });
    const { data: doc } = await supabase
      .from("documents")
      .select("code, recipient_email, recipient_name, accepted_at, accepted_name")
      .eq("code", codigo)
      .maybeSingle();
    if (!doc) return NextResponse.json({ error: m.codigo }, { status: 404 });
    if (!doc.accepted_at) return NextResponse.json({ error: m.sinAceptar }, { status: 409 });
    email = String(doc.recipient_email ?? "");
    name = (doc.accepted_name as string | null) ?? (doc.recipient_name as string | null);
    documentCode = codigo;
  } else {
    email = String(cuerpo.email ?? "").trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: m.datos }, { status: 400 });
    // El intake se guarda desde el navegador justo antes: tiene que estar ahí,
    // con ese correo, hace menos de una hora.
    const desde = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: intakes } = await supabase
      .from("client_intake")
      .select("contact_name, contact_phone, created_at")
      .eq("contact_email", email)
      .gte("created_at", desde)
      .order("created_at", { ascending: false })
      .limit(1);
    const intake = intakes?.[0] as { contact_name: string | null; contact_phone: string | null } | undefined;
    if (!intake) return NextResponse.json({ error: m.intake }, { status: 404 });
    if (phone && telefonoE164(intake.contact_phone) !== phone) return NextResponse.json({ error: m.intake }, { status: 409 });
    name = intake.contact_name;
  }

  if (!email) return NextResponse.json({ error: m.fallo }, { status: 500 });

  const r = await registrarConsentimiento({
    consent,
    phone,
    email,
    name,
    source: fuente,
    locale: idioma,
    documentCode,
    ip,
    userAgent: req.headers.get("user-agent") ?? "",
  });
  if (!r.ok) return NextResponse.json({ error: m.fallo }, { status: 500 });
  if (consent && phone) await confirmarPorTexto(phone, idioma);
  return NextResponse.json({ ok: true, consent });
}
