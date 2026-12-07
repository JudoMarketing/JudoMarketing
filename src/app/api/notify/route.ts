import { NextRequest, NextResponse } from "next/server";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { ipDe, limitePorIp } from "@/lib/limite";

/**
 * Notificaciones por email con diseño de marca.
 * Único tipo vigente: "intake". Un cliente llenó el formulario de datos y
 * Administración recibe el aviso sin tener que entrar al panel a mirar.
 * (Los avisos del programa de vendedores se retiraron junto con el programa.)
 */

// Límite por IP (anti-spam): 3 avisos por minuto, compartido entre instancias.

export async function POST(req: NextRequest) {
  if (!isEmailConfigured()) {
    return NextResponse.json({ sent: false, reason: "smtp_not_configured" });
  }

  const cuerpo = (await req.json()) as {
    type?: string;
    email?: string;
    name?: string;
  };
  const { type, email, name } = cuerpo;
  if (
    !email ||
    !name ||
    !type ||
    email.length > 120 ||
    name.length > 80 ||
    !email.includes("@")
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const ip = ipDe(req);

  if (type === "intake") {
    if (await limitePorIp("aviso", ip, 3, 60)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const html = brandedEmail({
      title: "Un cliente llenó sus datos 📋",
      greeting: escaparHtml(name),
      paragraphs: [
        `<b>${escaparHtml(name)}</b> completó el formulario de arranque.`,
        `Contacto: <a href="mailto:${escaparHtml(email)}" style="color:#a855f7;">${escaparHtml(email)}</a>`,
        "Ábrelo en tu portal, pestaña Formularios, para ver todo lo que dejó y crear su website desde ahí.",
      ],
      ctaLabel: "Ver en mi portal",
      ctaUrl: "https://www.judomarketing.net/es/admin",
    });
    await sendBrandedEmail(
      "admin@judomarketing.net",
      `Datos recibidos: ${name}`,
      html
    );
    return NextResponse.json({ sent: true });
  }

  return NextResponse.json({ error: "unknown_type" }, { status: 400 });
}
