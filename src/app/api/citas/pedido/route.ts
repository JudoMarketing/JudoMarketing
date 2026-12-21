// El pedido del Plan Citas (docs/CITAS.md): llega del cuestionario de
// /citas/pedido, se guarda, se avisa a Junior y se abre el pago de Stripe.
//
// - Sin dominio: Checkout en modo «payment» por $20 (pricing.json), que
//   además guarda la tarjeta para la mensualidad (setup_future_usage).
// - Con dominio: Checkout en modo «setup»: hoy no se cobra nada, solo se
//   guarda la tarjeta.
// En los dos casos el cliente de Stripe se crea antes (con el correo, el
// nombre y el teléfono del cuestionario) y se le pasa a Checkout: en modo
// setup Checkout no crea clientes, y así los dos caminos dejan la tarjeta en
// el mismo cliente. La mensualidad de $60 se crea al aprobar el borrador
// (src/lib/citas.ts, aprobarPedido).
//
// El monto lo decide el servidor (tiene dominio o no); del navegador solo
// llegan los datos. Lo primero que se hace es guardar y avisar: si Stripe
// falla, el pedido no se pierde.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { limpiarDatos } from "@/lib/citas-datos";
import { ADMIN_CITAS, resumenPedido, rutaPedido, stripeCitas, supaCitas } from "@/lib/citas";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import { brandedEmail, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { telefonoE164 } from "@/lib/texto";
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
  const montoCents = tieneDominio ? 0 : PLAN_CITAS.dominio * 100;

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
        pago_hoy_cents: montoCents,
      })
      .select("id");
    if (error || !data?.length) console.error("citas/pedido: no se guardó en la base", error?.message ?? "sin fila");
    else id = String((data[0] as { id: string }).id);
  }

  // 2. Avisar a Junior por correo ya, aunque no termine de pagar: es el
  //    momento de llamarle (contestar en la primera hora multiplica los
  //    cierres). Solo correo: el texto es solo para pagos.
  let avisado = false;
  if (isEmailConfigured()) {
    avisado = await sendBrandedEmail(
      ADMIN_CITAS,
      `Plan Citas · ${d.negocio} llenó el pedido (${tieneDominio ? "falta guardar la tarjeta" : `falta pagar ${usd(PLAN_CITAS.dominio)}`})`,
      brandedEmail({
        title: "Llegó un pedido de website de citas",
        greeting: "Junior:",
        paragraphs: [
          ...resumenPedido(d),
          `Idioma: ${locale === "es" ? "español" : "inglés"}. ${id ? "Está en el portal, pestaña Citas." : "<b>No se guardó en la base</b> (¿falta la migración 0033?): este correo es la única copia."}`,
          "Ya lo mandamos a Stripe. Si termina, te llega otro aviso; si no, puedes escribirle para ayudarle.",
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
  // Sin texto al teléfono de Junior: todavía no pagó ni guardó la tarjeta. El
  // texto sale del webhook de Stripe cuando completa (Junior, 21 dic 2026;
  // docs/COBROS.md, «Avisos a Junior por texto»).
  const guardado = Boolean(id) || avisado;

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

  // 4. Stripe. Sin clave, el pedido ya quedó guardado y avisado.
  const st = stripeCitas();
  if (!st) return NextResponse.json({ error: "not_configured", guardado }, { status: 503 });

  const origen = req.nextUrl.origin;
  const pagina = `${origen}${rutaPedido(locale)}`;
  const metadata = { plan: "citas", tipo: "pedido", pedido: id ?? "", negocio: d.negocio.slice(0, 200), dominio: tieneDominio ? "si" : "no" };
  const M = usd(PLAN_CITAS.mensual);
  const C = PLAN_CITAS.cambios;
  const mensaje =
    locale === "es"
      ? `${montoCents ? `Hoy pagas ${usd(PLAN_CITAS.dominio)}, una sola vez, por tu dominio.` : "Hoy no pagas nada: solo guardas tu tarjeta."} Te mandamos el borrador en menos de 1 día, con hasta ${C} cambios sin costo. La mensualidad de ${M} empieza cuando apruebes tu borrador.`
      : `${montoCents ? `Today you pay ${usd(PLAN_CITAS.dominio)}, one time, for your domain.` : "Today you pay nothing: you only save your card."} We'll send your draft in under 1 day, with up to ${C} free changes. The ${M}/month starts when you approve your draft.`;

  try {
    const cliente = await st.customers.create(
      {
        email: d.correo,
        name: d.negocio,
        phone: telefono ?? undefined,
        preferred_locales: [locale],
        description: `Plan Citas · ${d.contacto}`,
        metadata: { plan: "citas", pedido: id ?? "", contacto: d.contacto.slice(0, 200) },
      },
      id ? { idempotencyKey: `citas-cliente-${id}` } : undefined
    );
    const comun = {
      customer: cliente.id,
      locale,
      metadata,
      custom_text: { submit: { message: mensaje } },
      success_url: `${pagina}?listo=1&hoy=${montoCents / 100}`,
      cancel_url: `${pagina}?volver=1`,
    } as const;
    const sesion = montoCents
      ? await st.checkout.sessions.create({
          ...comun,
          mode: "payment",
          // Como en /api/checkout: un servicio hecho a la medida no entra en
          // Managed Payments.
          managed_payments: { enabled: false },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: montoCents,
                product_data: {
                  name: locale === "es" ? "Plan Citas: dominio y puesta en marcha" : "Booking Plan: domain and setup",
                  description:
                    locale === "es"
                      ? `Una sola vez: el registro de tu dominio, a tu nombre. La renovación anual va incluida en los ${M}/mes, que empiezan cuando apruebes tu borrador.`
                      : `One time: your domain registration, in your name. Yearly renewal is included in the ${M}/month, which starts when you approve your draft.`,
                },
              },
            },
          ],
          invoice_creation: { enabled: true },
          payment_intent_data: {
            setup_future_usage: "off_session",
            metadata,
            description: `Plan Citas: dominio y puesta en marcha · ${d.negocio}`,
          },
        })
      : await st.checkout.sessions.create({
          ...comun,
          mode: "setup",
          currency: "usd",
          setup_intent_data: { metadata, description: `Plan Citas · ${d.negocio}` },
        });
    if (sb && id) {
      await sb.from("citas_pedidos").update({ stripe_customer: cliente.id, stripe_checkout: sesion.id }).eq("id", id).select("id");
    }
    if (!sesion.url) throw new Error("sin url");
    return NextResponse.json({ url: sesion.url });
  } catch (e) {
    // El detalle va al log; al navegador, solo que no se pudo (el pedido ya
    // quedó guardado y avisado).
    console.error("citas/pedido: Stripe", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "stripe_error", guardado }, { status: 502 });
  }
}
