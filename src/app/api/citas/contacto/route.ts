// El contacto del paso 1 del cuestionario del Plan Citas (Junior, 21 dic
// 2026): negocio, nombre y teléfono, apenas los pone. Si no termina el pedido,
// Junior ya tiene a quién llamar (contestar en la primera hora es lo que más
// cierra). Lo llama CitasCuestionario una vez por teléfono y dispositivo.
//
// Solo correo a admin: NO texto (los textos son solo para pagos,
// docs/COBROS.md) y NO se guarda en la base: las dos tablas de pedidos
// (`citas_pedidos` y `client_intake`) piden un correo, y en el paso 1 todavía
// no lo hay. El pedido completo se guarda al terminar (/api/citas/pedido).
//
// Trampa para robots y tope por IP, como el pedido.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { ADMIN_CITAS } from "@/lib/citas";

export const dynamic = "force-dynamic";

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const cuerpo = (await req.json().catch(() => ({}))) as { locale?: string; datos?: Record<string, unknown>; trampa?: unknown };
  if (typeof cuerpo.trampa === "string" && cuerpo.trampa.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("citas-contacto", ipDe(req), 3, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const e = cuerpo.datos ?? {};
  const d = {
    negocio: txt(e.negocio, 120),
    tipo: txt(e.tipo, 80),
    ciudad: txt(e.ciudad, 80),
    contacto: txt(e.contacto, 80),
    telefono: txt(e.telefono, 40),
  };
  const digitos = d.telefono.replace(/\D/g, "").length;
  if (d.negocio.length < 2 || !d.contacto || digitos < 10 || digitos > 15) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!isEmailConfigured()) return NextResponse.json({ ok: false, motivo: "SMTP no configurado" });

  const idioma = cuerpo.locale === "es" ? "español" : "inglés";
  const enviado = await sendBrandedEmail(
    ADMIN_CITAS,
    `Plan Citas · ${d.negocio} empezó el pedido (paso 1)`,
    brandedEmail({
      title: "Alguien empezó el pedido del Plan Citas",
      greeting: "Junior:",
      paragraphs: [
        `<b>${escaparHtml(d.negocio)}</b>${d.tipo ? ` (${escaparHtml(d.tipo)}${d.ciudad ? `, ${escaparHtml(d.ciudad)}` : ""})` : ""} pasó el paso 1 del cuestionario.`,
        `Contacto: ${escaparHtml(d.contacto)} · ${escaparHtml(d.telefono)}. Idioma: ${idioma}.`,
        "Todavía no terminó ni pagó. Si en un rato no te llega el pedido completo, llámale para ayudarle a terminar.",
      ],
      ctaLabel: "Abrir el portal",
      ctaUrl: "https://www.judomarketing.net/es/admin",
    })
  ).catch((err) => {
    console.error("citas/contacto: aviso a admin", err instanceof Error ? err.message : err);
    return false;
  });
  return NextResponse.json({ ok: enviado });
}
