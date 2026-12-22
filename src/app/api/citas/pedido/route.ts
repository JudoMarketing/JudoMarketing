// El pedido del Plan Citas (docs/CITAS.md): llega del cuestionario de
// /citas/pedido (o /booking-site/order), se guarda, se avisa a Junior y se le
// confirma al cliente por correo, en su idioma.
//
// Sin Stripe (Junior, 22 dic 2026: «trabajamos primero, cobramos luego»):
// hoy no se cobra ni se guarda tarjeta. El pago ($60/mes y $20 una sola vez
// si no tiene dominio) se abre cuando el cliente aprueba su borrador, desde
// el botón «Aprobar y pagar» del correo (src/lib/citas.ts, sesionAprobacion).
//
// El pedido cuenta como recibido si quedó en algún lado: la base o el correo
// a Junior. Si no quedó en ninguno, se devuelve error y el cuestionario
// conserva los datos para intentarlo otra vez.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { limpiarDatos } from "@/lib/citas-datos";
import { ADMIN_CITAS, correoPedido, resumenPedido, supaCitas } from "@/lib/citas";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import { brandedEmail, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { avisarPorTexto, telefonoE164 } from "@/lib/texto";
import { registrarConsentimiento } from "@/lib/consentimiento-sms-servidor";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = ipDe(req);
  const cuerpo = (await req.json().catch(() => ({}))) as { locale?: string; datos?: unknown; trampa?: unknown };
  const locale = cuerpo.locale === "es" ? "es" : "en";
  // La trampa para robots: un campo que una persona no ve. Se responde igual
  // que un pedido incompleto, sin guardar ni avisar.
  if (typeof cuerpo.trampa === "string" && cuerpo.trampa.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("citas-pedido", ip, 5, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const d = limpiarDatos(cuerpo.datos);
  if (!d) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const tieneDominio = d.tieneDominio === "si";

  // 1. Guardar. Si la tabla no existe todavía (migración 0033 sin aplicar),
  //    el pedido igual llega entero por correo a Junior.
  const sb = supaCitas();
  let id: string | null = null;
  if (sb) {
    const { data, error } = await sb
      .from("citas_pedidos")
      .insert({
        locale,
        business_name: d.negocio,
        contact_name: d.contacto,
        contact_email: d.correo,
        contact_phone: telefonoE164(d.telefono) ?? d.telefono,
        tiene_dominio: tieneDominio,
        dominio: tieneDominio ? d.dominio : null,
        datos: d,
        archivos: [...d.logo, ...d.fotos],
        pago_hoy_cents: 0,
      })
      .select("id");
    if (error || !data?.length) console.error("citas/pedido: no se guardó en la base", error?.message ?? "sin fila");
    else id = String((data[0] as { id: string }).id);
  }

  // 2. Avisar a Junior ya (correo y texto): toca hacer el borrador en máximo
  //    2 días, y llamarle en la primera hora multiplica los cierres.
  let avisado = false;
  if (isEmailConfigured()) {
    avisado = await sendBrandedEmail(
      ADMIN_CITAS,
      `Plan Citas · ${d.negocio} pidió su website de citas (borrador en máximo 2 días)`,
      brandedEmail({
        title: "Llegó un pedido de website de citas",
        greeting: "Junior:",
        paragraphs: [
          ...resumenPedido(d),
          `Idioma: ${locale === "es" ? "español" : "inglés"}. ${id ? "Está en el portal, pestaña Citas." : "<b>No se guardó en la base</b> (¿falta la migración 0033?): este correo es la única copia."}`,
          `Hoy no pagó nada: paga al aprobar el borrador (${usd(PLAN_CITAS.mensual)}/mes${tieneDominio ? "" : ` + ${usd(PLAN_CITAS.dominio)} del dominio`}). Siguiente: el borrador en máximo 2 días; pega su enlace en el portal (pestaña Citas, «Mandar borrador») y le llega con el botón «Aprobar y pagar».`,
        ],
        ctaLabel: "Abrir el portal",
        ctaUrl: "https://www.judomarketing.net/es/admin",
      }),
      { replyTo: d.correo }
    ).catch((e) => {
      console.error("citas/pedido: aviso a admin", e instanceof Error ? e.message : e);
      return false;
    });
  }
  // «Guardado» solo si de verdad quedó en algún lado: la base o el correo.
  const guardado = Boolean(id) || avisado;
  await avisarPorTexto(`Judo: ${d.negocio} (${d.tipo}, ${d.ciudad}) pidió el Plan Citas. Tel ${d.telefono} · ${d.correo}. Borrador en máximo 2 días; paga al aprobar.`);

  // 3. El consentimiento de SMS de su cuenta (la casilla de siempre; vale
  //    como el del intake: docs/SMS-CONSENTIMIENTO.md). Si la tabla 0032 no
  //    está, no se guarda y no se manda ningún texto: nada se rompe.
  const telefono = telefonoE164(d.telefono);
  if (d.sms ? telefono : true) {
    await registrarConsentimiento({
      consent: d.sms,
      phone: telefono,
      email: d.correo,
      name: d.contacto,
      source: "intake",
      locale,
      ip,
      userAgent: req.headers.get("user-agent") ?? "",
    }).catch((e) => console.error("citas/pedido: consentimiento", e instanceof Error ? e.message : e));
  }

  // 4. Al cliente: lo recibimos, el borrador llega en máximo 2 días y hoy no
  //    paga nada. Solo si el pedido quedó guardado en algún lado.
  if (!guardado) return NextResponse.json({ error: "no_guardado" }, { status: 503 });
  await correoPedido({ locale, business_name: d.negocio, contact_name: d.contacto, contact_email: d.correo, tiene_dominio: tieneDominio }).catch((e) =>
    console.error("citas/pedido: confirmación al cliente", e instanceof Error ? e.message : e)
  );
  return NextResponse.json({ ok: true });
}
