// Borrador gratis (Junior, 21 de diciembre de 2026; src/content/borrador.ts):
// el camino de quien no tiene website. Sin pago y sin tarjeta.
//
// Reusa el formulario de arranque de siempre: se guarda en `client_intake`
// (pestaña Formularios del portal) con la llave de servicio, y a Junior le
// llega un correo. NO se manda texto al teléfono: los textos a Junior son
// solo para pagos (docs/COBROS.md, «Avisos a Junior por texto»).
//
// Trampa para robots y tope por IP. El correo a admin lleva replyTo con el
// del cliente, para contestarle desde ahí.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ipDe, limitePorIp } from "@/lib/limite";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { NECESIDADES_BORRADOR } from "@/content/borrador";

export const dynamic = "force-dynamic";

const ADMIN = "admin@judomarketing.net";
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

function base() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
}

export async function POST(req: NextRequest) {
  const cuerpo = (await req.json().catch(() => ({}))) as { locale?: string; datos?: Record<string, unknown>; trampa?: unknown };
  const locale = cuerpo.locale === "es" ? "es" : "en";
  if (typeof cuerpo.trampa === "string" && cuerpo.trampa.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("borrador", ipDe(req), 5, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const e = cuerpo.datos ?? {};
  const d = {
    negocio: txt(e.negocio, 120),
    tipo: txt(e.tipo, 80),
    ciudad: txt(e.ciudad, 80),
    nombre: txt(e.nombre, 80),
    correo: txt(e.correo, 160).toLowerCase(),
    telefono: txt(e.telefono, 40),
    notas: txt(e.notas, 1500),
    necesidades: (Array.isArray(e.necesidades) ? e.necesidades : []).filter((x): x is (typeof NECESIDADES_BORRADOR)[number] =>
      (NECESIDADES_BORRADOR as readonly string[]).includes(x as string)
    ),
  };
  if (d.negocio.length < 2 || d.nombre.length < 2 || !CORREO_RE.test(d.correo) || !d.tipo) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  // 1. Guardar en el formulario de arranque (pestaña Formularios del portal).
  let guardado = false;
  const sb = base();
  if (sb) {
    const { data, error } = await sb
      .from("client_intake")
      .insert({
        business_name: d.negocio,
        industry: d.tipo,
        contact_name: d.nombre,
        contact_email: d.correo,
        contact_phone: d.telefono || null,
        language: locale,
        needs: d.necesidades,
        notes: `Borrador gratis (judomarketing.net${locale === "es" ? "/es/borrador-gratis" : "/free-draft"}). Ciudad: ${d.ciudad || "s/d"}.${d.notas ? ` ${d.notas}` : ""}`,
      })
      .select("id");
    if (error || !data?.length) console.error("borrador: no se guardó en la base", error?.message ?? "sin fila");
    else guardado = true;
  }

  // 2. El correo a Junior (solo correo: no es un pago).
  let avisado = false;
  if (isEmailConfigured()) {
    avisado = await sendBrandedEmail(
      ADMIN,
      `Borrador gratis · ${d.negocio} (${d.tipo}${d.ciudad ? `, ${d.ciudad}` : ""})`,
      brandedEmail({
        title: "Pidieron un borrador gratis",
        greeting: "Junior:",
        paragraphs: [
          `<b>${escaparHtml(d.negocio)}</b> (${escaparHtml(d.tipo)}${d.ciudad ? `, ${escaparHtml(d.ciudad)}` : ""}) no tiene página web y pidió su borrador gratis.`,
          `Contacto: ${escaparHtml(d.nombre)} · ${escaparHtml(d.correo)}${d.telefono ? ` · ${escaparHtml(d.telefono)}` : ""}`,
          d.necesidades.length ? `Quiere que su página: ${escaparHtml(d.necesidades.join(", "))}.` : "No marcó qué quiere que haga su página.",
          d.notas ? `Notas: ${escaparHtml(d.notas)}` : "",
          `Idioma: ${locale === "es" ? "español" : "inglés"}. ${guardado ? "Está en el portal, pestaña Formularios." : "<b>No se guardó en la base</b>: este correo es la única copia."}`,
          "Responde este correo para escribirle (va a su dirección).",
        ].filter(Boolean),
        ctaLabel: "Abrir el portal",
        ctaUrl: "https://www.judomarketing.net/es/admin",
      }),
      { replyTo: d.correo }
    ).catch((err) => {
      console.error("borrador: aviso a admin", err instanceof Error ? err.message : err);
      return false;
    });
  }

  if (!guardado && !avisado) return NextResponse.json({ error: "server_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
