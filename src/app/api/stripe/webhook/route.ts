// Avisos de Stripe: cuando a un cliente le falla el cobro de su suscripción.
//
// Desde el 23 de noviembre de 2026 también le escribe al CLIENTE en el primer
// intento fallido, con el enlace para completar el pago (src/lib/cobros.ts).
// Y le avisa a Administración: Stripe lo llama en cada intento fallido
// y en cada suscripción que se cancela por falta de pago, y de aquí sale un
// correo a admin@judomarketing.net con quién, cuánto, qué falló y el enlace a
// la factura en Stripe.
//
// Una sola cuenta de Stripe para toda la casa (websites, JuditoADS, Juditos),
// así que un solo endpoint recibe todo. Solo suscripciones: los pagos sueltos
// (Zelle, USDT, un cobro único) no pasan por aquí.
//
// Registro en Stripe: Developers → Webhooks → Add endpoint →
//   https://www.judomarketing.net/api/stripe/webhook
//   eventos: invoice.payment_failed, customer.subscription.deleted,
//   invoice.paid y checkout.session.completed (diagnóstico y Plan Citas)
// y el "Signing secret" (whsec_...) va en Vercel como STRIPE_WEBHOOK_SECRET.
//
// Texto al teléfono de Junior (Junior, 21 dic 2026): SOLO aquí, cuando hay un
// pago confirmado o una tarjeta guardada (diagnóstico pagado, Plan Citas
// completado, un plan pagado desde /pay), más los avisos operativos de cobros
// y apagado (src/lib/cobros.ts, src/lib/sitios.ts). Formularios, chat y
// videollamadas avisan solo por correo. docs/COBROS.md, «Avisos a Junior por
// texto».

import { avisarPorTexto } from "@/lib/texto";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { lineasDiagnostico } from "@/lib/diagnostico";
import { DIAS_DIAGNOSTICO, PLANES } from "@/lib/pricing";
import { avisarCliente } from "@/lib/cobros";
import { encenderSiPago } from "@/lib/sitios";
import { correoConfirmacion, leerPedido, resumenPedido, supaCitas } from "@/lib/citas";

const ADMIN = "admin@judomarketing.net";

const dinero = (centavos: number | null | undefined, moneda: string | null | undefined) =>
  `$${((centavos ?? 0) / 100).toFixed(2)} ${(moneda ?? "usd").toUpperCase()}`;

const cuando = (unix: number | null | undefined) =>
  unix
    ? new Date(unix * 1000).toLocaleString("es-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })
    : "—";

/** Qué producto es, leyendo la primera línea de la factura. */
function queSuscripcion(inv: Stripe.Invoice): string {
  const linea = inv.lines?.data?.[0];
  const desc = linea?.description ?? "";
  return desc || "Suscripción";
}

async function avisar(asunto: string, titulo: string, saludo: string, parrafos: string[], enlace?: string) {
  if (!isEmailConfigured()) return "SMTP no configurado";
  await sendBrandedEmail(ADMIN, asunto, brandedEmail({
    title: titulo,
    greeting: saludo,
    paragraphs: parrafos,
    ctaLabel: enlace ? "Ver en Stripe" : undefined,
    ctaUrl: enlace,
  }));
  return null;
}

export async function POST(req: NextRequest) {
  const secreto = process.env.STRIPE_SECRET_KEY;
  const firma = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto || !firma) {
    return NextResponse.json({ error: "Falta STRIPE_SECRET_KEY o STRIPE_WEBHOOK_SECRET" }, { status: 501 });
  }

  // La firma se comprueba sobre el cuerpo crudo, byte a byte: si se parsea
  // antes, deja de coincidir y todo llega como "falso".
  const cuerpo = await req.text();
  const cabecera = req.headers.get("stripe-signature") ?? "";
  const stripe = new Stripe(secreto);

  let evento: Stripe.Event;
  try {
    evento = stripe.webhooks.constructEvent(cuerpo, cabecera, firma);
  } catch (e) {
    // El detalle va al log; afuera solo se dice que la firma no sirve.
    console.error("stripe/webhook: firma inválida", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  // ── Plan Citas: guardó la tarjeta (y pagó $20 si no tenía dominio) ──
  if (evento.type === "checkout.session.completed" && (evento.data.object as Stripe.Checkout.Session).metadata?.plan === "citas") {
    return citasCompletado(stripe, evento.data.object as Stripe.Checkout.Session);
  }

  // ── Pagaron un plan desde /pay (Esencial, Complejo o Apps; mensual o pago
  //    único): correo y texto a Junior. Es un cobro confirmado (Junior, 21 dic
  //    2026: el texto llega solo cuando el cliente paga o cierra).
  if (evento.type === "checkout.session.completed") {
    const s = evento.data.object as Stripe.Checkout.Session;
    const plan = s.metadata?.plan;
    // Solo los planes de este sitio: la misma cuenta de Stripe cobra JuditoADS
    // y Juditos, que avisan desde sus propias apps.
    if (plan && (PLANES as readonly string[]).includes(plan) && s.metadata?.producto !== "diagnostico") {
      if (s.payment_status !== "paid") return NextResponse.json({ ok: true, ignorado: "sin pagar todavía" });
      const quien = s.customer_details?.name || s.customer_details?.email || "Alguien";
      const modo = s.metadata?.modalidad === "unico" ? "el año completo (pago único)" : "la suscripción mensual";
      const nombrePlan = plan === "essential" ? "Website Esencial" : plan === "apps" ? "App de teléfono" : plan === "complex" ? "Website Complejo" : plan;
      const fallo = await avisar(
        `✅ Pagó ${nombrePlan} · ${quien} · ${dinero(s.amount_total, s.currency)}`,
        `Pagaron el ${nombrePlan}`,
        "Junior:",
        [
          `<b>${escaparHtml(quien)}</b> pagó ${modo} del ${nombrePlan}: ${dinero(s.amount_total, s.currency)}.`,
          `Correo: ${escaparHtml(s.customer_details?.email ?? "sin correo")}${s.customer_details?.phone ? ` · Tel ${escaparHtml(s.customer_details.phone)}` : ""}.`,
          "Después del pago lo mandamos al formulario de arranque: sus datos llegan a la pestaña Formularios del portal.",
        ],
        typeof s.customer === "string" ? `https://dashboard.stripe.com/customers/${s.customer}` : undefined
      );
      await avisarPorTexto(`Judo: ✅ ${quien} pagó ${nombrePlan} (${dinero(s.amount_total, s.currency)}, ${s.metadata?.modalidad === "unico" ? "pago único" : "mensual"}).`);
      return NextResponse.json({ ok: true, plan, avisado: !fallo });
    }
  }

  // ── Pagaron el Full Diagnostic: los datos del negocio vienen en la metadata ──
  if (evento.type === "checkout.session.completed") {
    const s = evento.data.object as Stripe.Checkout.Session;
    if (s.metadata?.producto !== "diagnostico") return NextResponse.json({ ok: true, ignorado: "no es el diagnóstico" });
    if (s.payment_status !== "paid") return NextResponse.json({ ok: true, ignorado: "sin pagar todavía" });
    const m = s.metadata;
    const extra = (s.custom_fields ?? [])
      .filter((c) => c.text?.value)
      .map((c) => `<b>${c.key === "redes" ? "Redes" : c.key === "ciudad" ? "Ciudad" : c.key}:</b> ${escaparHtml(c.text?.value ?? "")}`);
    const fallo = await avisar(
      `✅ Pagó el diagnóstico · ${m.negocio ?? s.customer_details?.email ?? "cliente"} · ${dinero(s.amount_total, s.currency)}`,
      "Pagaron el Full Diagnostic",
      "Junior:",
      [
        ...lineasDiagnostico({ ...m, sinWeb: m.sin_website }),
        ...extra,
        `Idioma: ${m.idioma === "en" ? "inglés" : "español"}. El PDF se promete en ${DIAS_DIAGNOSTICO} días hábiles.`,
      ],
      typeof s.payment_intent === "string" ? `https://dashboard.stripe.com/payments/${s.payment_intent}` : undefined
    );
    await avisarPorTexto(
      `Judo: ✅ ${m.negocio ?? "Alguien"} pagó el diagnóstico (${dinero(s.amount_total, s.currency)}). Tel ${m.telefono ?? "-"} · ${m.email ?? s.customer_details?.email ?? "-"}. PDF en ${DIAS_DIAGNOSTICO} días hábiles.`
    );
    return NextResponse.json({ ok: true, avisado: !fallo, motivo: fallo ?? undefined });
  }

  // ── Un cobro de suscripción falló ─────────────────────────────────
  if (evento.type === "invoice.payment_failed") {
    const inv = evento.data.object as Stripe.Invoice;
    // Solo suscripciones. En la API nueva el vínculo va en parent.subscription_details.
    const sub = (inv as unknown as { subscription?: string | { id: string } | null }).subscription
      ?? (inv as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } }).parent?.subscription_details?.subscription;
    if (!sub) return NextResponse.json({ ok: true, ignorado: "no es suscripción" });

    const intento = inv.attempt_count ?? 1;
    const proximo = inv.next_payment_attempt;
    const motivo =
      (inv as unknown as { last_finalization_error?: { message?: string } }).last_finalization_error?.message ??
      "la tarjeta no aprobó el cobro";
    const enlace = `https://dashboard.stripe.com/invoices/${inv.id}`;

    const fallo = await avisar(
      `⚠ Cobro fallido · ${inv.customer_email ?? inv.customer_name ?? "cliente"} · ${dinero(inv.amount_due, inv.currency)}`,
      "Un cobro de suscripción falló",
      `${inv.customer_name ?? inv.customer_email ?? "Un cliente"}`,
      [
        `<b>${queSuscripcion(inv)}</b> · ${dinero(inv.amount_due, inv.currency)} · intento ${intento}.`,
        `Cliente: ${inv.customer_email ?? "sin correo"}${inv.customer_name ? ` (${inv.customer_name})` : ""}.`,
        `Motivo: ${motivo}.`,
        proximo
          ? `Stripe lo reintenta solo el ${cuando(proximo)}. Si vuelve a fallar, te llega otro aviso.`
          : "Stripe no va a reintentar: este era el último intento. Si el cliente no paga, la suscripción se cancela y te aviso.",
      ],
      enlace
    );
    // Al cliente, en el primer intento fallido: el enlace de su factura para
    // pagar con la misma tarjeta o con otra (src/lib/cobros.ts). Los reintentos
    // de Stripe no le mandan otro; la revisión del día siguiente sí, si sigue
    // sin pagar.
    const cliente = intento === 1
      ? await avisarCliente(stripe, inv, "fallo").catch((e) => `no se pudo: ${(e as Error).message}`)
      : "solo el primer intento";
    return NextResponse.json({ ok: true, avisado: !fallo, motivo: fallo ?? undefined, cliente });
  }

  // ── Se pagó una factura: si su website estaba apagado por impago, se enciende ──
  if (evento.type === "invoice.paid") {
    const inv = evento.data.object as Stripe.Invoice;
    const subId =
      (inv as unknown as { subscription?: string | { id: string } | null }).subscription ??
      (inv as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } }).parent?.subscription_details?.subscription;
    const id = typeof subId === "string" ? subId : subId?.id;
    if (!id) return NextResponse.json({ ok: true, ignorado: "no es suscripción" });
    const sub = await stripe.subscriptions.retrieve(id);
    const nombre = (inv.customer_name ?? "").trim().split(/\s+/)[0] ?? "";
    const sitio = await encenderSiPago(stripe, sub, { correo: inv.customer_email ?? "", nombre }).catch((e) => `no se pudo encender: ${(e as Error).message}`);
    if (sitio) await avisar(`✅ Website encendido · ${inv.customer_email ?? inv.customer_name ?? "cliente"}`, "Pagó y su website volvió", inv.customer_name ?? "", [sitio], `https://dashboard.stripe.com/subscriptions/${id}`);
    return NextResponse.json({ ok: true, sitio: sitio ? "encendido" : "nada que encender" });
  }

  // ── Una suscripción se canceló (por impago o a mano) ──────────────
  if (evento.type === "customer.subscription.deleted") {
    const s = evento.data.object as Stripe.Subscription;
    const porImpago = s.cancellation_details?.reason === "payment_failed";
    const item = s.items?.data?.[0];
    const producto = (item?.price?.nickname ?? item?.plan?.nickname ?? "Suscripción") as string;
    const monto = dinero(item?.price?.unit_amount ?? item?.plan?.amount ?? 0, s.currency);
    const clienteId = typeof s.customer === "string" ? s.customer : s.customer?.id;
    const enlace = `https://dashboard.stripe.com/subscriptions/${s.id}`;

    const fallo = await avisar(
      `${porImpago ? "⛔ Suscripción cancelada por impago" : "ℹ Suscripción cancelada"} · ${monto}`,
      porImpago ? "Suscripción cancelada por falta de pago" : "Suscripción cancelada",
      `Cliente ${clienteId ?? ""}`,
      [
        `<b>${producto}</b> · ${monto} al mes.`,
        porImpago
          ? "Stripe agotó los reintentos y cerró la suscripción. Si es un website, toca decidir si se suspende (Portal → Websites → Apagar)."
          : `Motivo: ${s.cancellation_details?.reason ?? "no indicado"}${s.cancellation_details?.comment ? ` · "${s.cancellation_details.comment}"` : ""}.`,
      ],
      enlace
    );
    return NextResponse.json({ ok: true, avisado: !fallo, motivo: fallo ?? undefined });
  }

  // Lo demás se acusa recibo y ya: Stripe reintenta si no contestamos 2xx.
  return NextResponse.json({ ok: true, ignorado: evento.type });
}

/**
 * Plan Citas (docs/CITAS.md): Checkout terminó. En modo «payment» pagó los
 * $20 del dominio; en modo «setup» solo guardó la tarjeta. En los dos casos
 * la tarjeta queda como la predeterminada del cliente para la mensualidad,
 * que se crea al aprobar el borrador (src/lib/citas.ts). El pedido pasa a
 * «listo» una sola vez: si Stripe repite el evento, no se repiten los correos.
 * Con metadata tipo=tarjeta es el cambio de tarjeta después de un rechazo.
 */
async function citasCompletado(stripe: Stripe, s: Stripe.Checkout.Session) {
  const m = s.metadata ?? {};
  if (s.mode === "payment" && s.payment_status !== "paid") return NextResponse.json({ ok: true, ignorado: "sin pagar todavía" });
  if (s.status !== "complete") return NextResponse.json({ ok: true, ignorado: "sesión sin terminar" });
  const clienteId = typeof s.customer === "string" ? s.customer : s.customer?.id ?? null;

  let pm: string | null = null;
  try {
    if (s.mode === "setup" && s.setup_intent) {
      const si = await stripe.setupIntents.retrieve(typeof s.setup_intent === "string" ? s.setup_intent : s.setup_intent.id);
      pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method?.id ?? null;
    } else if (s.payment_intent) {
      const pi = await stripe.paymentIntents.retrieve(typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent.id);
      pm = typeof pi.payment_method === "string" ? pi.payment_method : pi.payment_method?.id ?? null;
    }
    if (pm && clienteId) await stripe.customers.update(clienteId, { invoice_settings: { default_payment_method: pm } });
  } catch (e) {
    console.error("stripe/webhook citas: no se pudo dejar la tarjeta predeterminada", e instanceof Error ? e.message : e);
  }

  const sb = supaCitas();
  const id = m.pedido ?? "";
  const pedido = sb && id ? await leerPedido(sb, id) : null;
  const ahora = new Date().toISOString();

  if (m.tipo === "tarjeta") {
    if (sb && pedido) {
      await sb.from("citas_pedidos").update({ stripe_payment_method: pm, updated_at: ahora }).eq("id", id).select("id");
    }
    await avisar(
      `💳 Plan Citas: tarjeta nueva · ${m.negocio ?? "cliente"}`,
      "El cliente cambió su tarjeta",
      "Junior:",
      [`<b>${escaparHtml(m.negocio ?? "")}</b> guardó una tarjeta nueva. Ya se puede aprobar otra vez (él desde su correo o tú desde el portal, pestaña Citas).`],
      clienteId ? `https://dashboard.stripe.com/customers/${clienteId}` : undefined
    );
    return NextResponse.json({ ok: true, citas: "tarjeta nueva" });
  }

  // El pedido pasa a «listo» solo una vez (desde «nuevo»).
  let cambio = false;
  if (sb && pedido) {
    const { data } = await sb
      .from("citas_pedidos")
      .update({
        estado: "listo",
        stripe_customer: clienteId,
        stripe_payment_method: pm,
        stripe_checkout: s.id,
        pago_hoy_cents: s.amount_total ?? 0,
        pagado_at: ahora,
        updated_at: ahora,
      })
      .eq("id", id)
      .eq("estado", "nuevo")
      .select("id");
    cambio = Boolean(data?.length);
    if (!cambio) return NextResponse.json({ ok: true, citas: "ya estaba listo" });
  }

  const correo = pedido?.contact_email ?? s.customer_details?.email ?? "";
  const datosCliente = {
    locale: (pedido?.locale ?? (s.locale === "es" ? "es" : "en")) as "es" | "en",
    business_name: pedido?.business_name ?? m.negocio ?? "",
    contact_name: pedido?.contact_name ?? s.customer_details?.name ?? "",
    contact_email: correo,
  };
  if (correo) await correoConfirmacion(datosCliente, s.amount_total ?? 0).catch((e) => console.error("stripe/webhook citas: confirmación", (e as Error).message));

  const hoy = (s.amount_total ?? 0) > 0 ? `pagó ${dinero(s.amount_total, s.currency)} del dominio` : "guardó su tarjeta (hoy $0)";
  const fallo = await avisar(
    `✅ Plan Citas · ${datosCliente.business_name || "cliente"} ${hoy}`,
    "Pedido de website de citas listo para el borrador",
    "Junior:",
    [
      `<b>${escaparHtml(datosCliente.business_name)}</b> ${hoy}. La tarjeta quedó guardada para los $60/mes, que empiezan al aprobar.`,
      ...(pedido ? resumenPedido(pedido.datos) : ["<b>No está en la base</b> (¿falta la migración 0033?): el pedido completo llegó en el correo anterior."]),
      "Siguiente: el borrador en menos de 1 día. Cuando esté, pega su enlace en el portal (pestaña Citas, «Mandar borrador») y le llega con el botón «Aprobar y publicar».",
    ],
    clienteId ? `https://dashboard.stripe.com/customers/${clienteId}` : undefined
  );
  await avisarPorTexto(`Judo: ✅ ${datosCliente.business_name || "Alguien"} ${hoy} en el Plan Citas. Borrador en menos de 1 día.`);
  return NextResponse.json({ ok: true, citas: "listo", avisado: !fallo });
}
