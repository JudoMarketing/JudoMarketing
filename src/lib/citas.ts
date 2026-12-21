// Plan Citas, lado del servidor (Junior, 19 de diciembre de 2026;
// docs/CITAS.md). Lo usan:
// - /api/citas/pedido: guarda el pedido y abre el Checkout ($20 o $0).
// - /api/stripe/webhook: cuando Stripe confirma, deja el pedido «listo» con
//   la tarjeta guardada y avisa.
// - /api/admin/citas: el portal manda el borrador, cuenta los cambios y aprueba.
// - /api/citas/aprobar y la página /citas/aprobar: el cliente aprueba desde
//   el enlace firmado del correo.
// - /api/citas/tarjeta: el cliente cambia la tarjeta si la suya no pasó.
//
// La suscripción de $60 se crea al aprobar, con la tarjeta guardada, y lleva
// el website en la metadata del cliente de Stripe: así entra sola en la
// revisión diaria de cobros y en el apagado por impago (src/lib/cobros.ts y
// src/lib/sitios.ts), igual que las demás.

import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import { DIAS, type DatosCitas } from "@/lib/citas-datos";

export const ADMIN_CITAS = "admin@judomarketing.net";
export const SITIO = "https://www.judomarketing.net";
/** El precio mensual se busca por esta lookup_key; si no existe, se crea una vez. */
export const LOOKUP_CITAS = "citas_hosting_mensual";
const WHATSAPP = "https://wa.me/13059349981";

export type EstadoPedido =
  | "nuevo"
  | "listo"
  | "borrador_enviado"
  | "aprobando"
  | "aprobado"
  | "tarjeta_rechazada"
  | "descartado";

export type PedidoCitas = {
  id: string;
  created_at: string;
  locale: "es" | "en";
  business_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  tiene_dominio: boolean;
  dominio: string | null;
  datos: DatosCitas;
  estado: EstadoPedido;
  pago_hoy_cents: number;
  stripe_customer: string | null;
  stripe_checkout: string | null;
  stripe_payment_method: string | null;
  stripe_subscription: string | null;
  pagado_at: string | null;
  borrador_url: string | null;
  borrador_enviado_at: string | null;
  cambios_usados: number;
  aprobado_at: string | null;
  aprobado_por: string | null;
  aprobando_desde: string | null;
  site_id: string | null;
  notas: string | null;
};

export function supaCitas(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
}

export function stripeCitas(): Stripe | null {
  const s = process.env.STRIPE_SECRET_KEY;
  return s ? new Stripe(s) : null;
}

// ─────────────────────────────────────────────── enlaces firmados

/** CITAS_SECRET si existe; si no, LEADS_SECRET (ya está en Vercel). */
function secreto(): string | null {
  const s = process.env.CITAS_SECRET || process.env.LEADS_SECRET;
  return s && s.length >= 16 ? s : null;
}

type Accion = "aprobar" | "tarjeta";

export function firmaCitas(accion: Accion, id: string): string | null {
  const s = secreto();
  return s ? createHmac("sha256", s).update(`citas|${accion}|${id}`).digest("base64url").slice(0, 32) : null;
}

export function firmaValida(accion: Accion, id: string | null | undefined, t: string | null | undefined): boolean {
  if (!id || !t || !/^[0-9a-f-]{36}$/i.test(id)) return false;
  const esperada = firmaCitas(accion, id);
  if (!esperada) return false;
  const a = Buffer.from(esperada);
  const b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}

const rutaIdioma = (locale: string, es: string, en: string) => (locale === "es" ? `/es${es}` : en);

export function enlaceAprobar(id: string, locale: string, origen = SITIO): string | null {
  const t = firmaCitas("aprobar", id);
  return t ? `${origen}${rutaIdioma(locale, "/citas/aprobar", "/booking-site/approve")}?p=${id}&t=${t}` : null;
}

export function enlaceTarjeta(id: string, locale: string, origen = SITIO): string | null {
  const t = firmaCitas("tarjeta", id);
  return t ? `${origen}/api/citas/tarjeta?p=${id}&t=${t}&l=${locale === "es" ? "es" : "en"}` : null;
}

export const rutaPedido = (locale: string) => rutaIdioma(locale, "/citas/pedido", "/booking-site/order");

// ─────────────────────────────────────────────── base de datos

export async function leerPedido(sb: SupabaseClient, id: string): Promise<PedidoCitas | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await sb.from("citas_pedidos").select("*").eq("id", id).maybeSingle();
  if (error) {
    console.error("citas: no se pudo leer el pedido", id, error.message);
    return null;
  }
  return (data as PedidoCitas | null) ?? null;
}

// ─────────────────────────────────────────────── Stripe

/**
 * El precio mensual del plan: STRIPE_PRICE_CITAS si está (price_… o prod_…),
 * o el de la lookup_key `citas_hosting_mensual`. Si no hay ninguno, se crea
 * una vez el producto «Plan Citas: hosting mensual» con su precio. Si el
 * precio guardado no es el de pricing.json, se crea uno nuevo con el monto
 * correcto y se le pasa la lookup_key (nunca se cobra un número viejo).
 */
export async function precioMensualCitas(st: Stripe): Promise<string> {
  const esperado = PLAN_CITAS.mensual * 100;
  const fijo = process.env.STRIPE_PRICE_CITAS?.trim();
  if (fijo) {
    if (fijo.startsWith("price_")) return fijo;
    if (fijo.startsWith("prod_")) {
      const p = await st.products.retrieve(fijo);
      const def = typeof p.default_price === "string" ? p.default_price : p.default_price?.id;
      if (def) return def;
    }
  }
  const lista = await st.prices.list({ lookup_keys: [LOOKUP_CITAS], active: true, limit: 1 });
  const actual = lista.data[0];
  if (actual && actual.unit_amount === esperado && actual.recurring?.interval === "month") return actual.id;

  const producto = actual
    ? typeof actual.product === "string"
      ? actual.product
      : actual.product.id
    : (
        await st.products.create(
          {
            name: "Plan Citas: hosting mensual",
            description: "Hosting del website de citas, dominio (renovación) y recordatorios por texto incluidos. Sin plazo mínimo.",
            metadata: { plan: "citas" },
          },
          { idempotencyKey: `citas-producto-v1` }
        )
      ).id;
  const nuevo = await st.prices.create(
    {
      product: producto,
      currency: "usd",
      unit_amount: esperado,
      recurring: { interval: "month" },
      lookup_key: LOOKUP_CITAS,
      transfer_lookup_key: true,
      nickname: "Plan Citas mensual",
      metadata: { plan: "citas" },
    },
    { idempotencyKey: `citas-precio-${producto}-${esperado}` }
  );
  return nuevo.id;
}

/** La tarjeta para cobrar: la del pedido o la predeterminada del cliente. */
async function tarjetaDe(st: Stripe, p: PedidoCitas): Promise<string | null> {
  if (p.stripe_payment_method) return p.stripe_payment_method;
  if (!p.stripe_customer) return null;
  const c = await st.customers.retrieve(p.stripe_customer);
  if ((c as Stripe.DeletedCustomer).deleted) return null;
  const pm = (c as Stripe.Customer).invoice_settings?.default_payment_method;
  return typeof pm === "string" ? pm : pm?.id ?? null;
}

async function dominioFinal(sb: SupabaseClient, p: PedidoCitas): Promise<string> {
  if (p.site_id) {
    const { data } = await sb.from("sites").select("domain").eq("id", p.site_id).maybeSingle();
    const d = (data as { domain: string | null } | null)?.domain;
    if (d) return d;
  }
  return p.dominio ?? "";
}

export type ResultadoAprobar =
  | { ok: true; ya?: boolean; suscripcion: string; aviso?: string }
  | { ok: false; motivo: "no_existe" | "no_listo" | "en_curso" | "sin_tarjeta" | "tarjeta" | "error"; detalle?: string };

/**
 * Aprueba un pedido: crea la suscripción de $60/mes con la tarjeta guardada.
 * Lleva candado (CEREBRO, sección 3): el pedido pasa a «aprobando» con un
 * solo UPDATE condicionado, así dos clics a la vez crean una sola
 * suscripción. Si la tarjeta no pasa, no se crea nada: el pedido queda en
 * «tarjeta_rechazada» y al cliente le llega el enlace para cambiarla.
 */
export async function aprobarPedido(
  st: Stripe,
  sb: SupabaseClient,
  id: string,
  por: "cliente" | "admin",
  origen = SITIO
): Promise<ResultadoAprobar> {
  const antes = await leerPedido(sb, id);
  if (!antes) return { ok: false, motivo: "no_existe" };
  if (antes.estado === "aprobado" && antes.stripe_subscription) return { ok: true, ya: true, suscripcion: antes.stripe_subscription };

  // El candado: de dos peticiones a la vez, solo una cambia la fila. Si quedó
  // un «aprobando» de hace más de 5 minutos (un intento que se cortó), se
  // puede volver a tomar.
  const marca = { estado: "aprobando", aprobando_desde: new Date().toISOString() };
  const hace5 = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  let { data: tomado } = await sb
    .from("citas_pedidos")
    .update(marca)
    .eq("id", id)
    .in("estado", ["listo", "borrador_enviado", "tarjeta_rechazada"])
    .select("id");
  if (!tomado?.length && antes.estado === "aprobando") {
    ({ data: tomado } = await sb.from("citas_pedidos").update(marca).eq("id", id).eq("estado", "aprobando").lt("aprobando_desde", hace5).select("id"));
  }
  if (!tomado?.length) return { ok: false, motivo: antes.estado === "aprobando" ? "en_curso" : "no_listo" };
  const soltar = (estado: EstadoPedido) =>
    sb.from("citas_pedidos").update({ estado, aprobando_desde: null, updated_at: new Date().toISOString() }).eq("id", id).select("id");
  const anterior: EstadoPedido = antes.estado === "aprobando" ? (antes.borrador_url ? "borrador_enviado" : "listo") : antes.estado;

  try {
    if (!antes.stripe_customer) {
      await soltar(anterior);
      return { ok: false, motivo: "sin_tarjeta", detalle: "el pedido no tiene cliente de Stripe" };
    }
    const pm = await tarjetaDe(st, antes);
    if (!pm) {
      await soltar(anterior);
      return { ok: false, motivo: "sin_tarjeta", detalle: "no hay tarjeta guardada" };
    }

    // Si ya hay una suscripción viva de este pedido (un intento anterior que
    // sí llegó a Stripe), se usa esa en vez de crear otra.
    const existentes = await st.subscriptions.list({ customer: antes.stripe_customer, status: "all", limit: 20 });
    const viva = existentes.data.find(
      (s) => s.metadata?.pedido === id && ["active", "trialing", "past_due", "unpaid"].includes(s.status)
    );
    const website = await dominioFinal(sb, antes);
    let sub: Stripe.Subscription;
    if (viva) {
      sub = viva;
    } else {
      const precio = await precioMensualCitas(st);
      sub = await st.subscriptions.create(
        {
          customer: antes.stripe_customer,
          items: [{ price: precio }],
          default_payment_method: pm,
          off_session: true,
          payment_behavior: "error_if_incomplete",
          description: `Plan Citas: hosting mensual · ${antes.business_name}`,
          metadata: { plan: "citas", pedido: id, website, aprobado_por: por },
        },
        { idempotencyKey: `citas-sub-${id}-${pm}` }
      );
    }
    // El website en la ficha del cliente: así lo encuentran la revisión de
    // cobros y el apagado por impago (cobros.ts, fila y sitios.ts).
    await st.customers.update(antes.stripe_customer, {
      invoice_settings: { default_payment_method: pm },
      metadata: { plan: "citas", pedido: id, ...(website ? { website } : {}) },
    });
    const { data: guardado } = await sb
      .from("citas_pedidos")
      .update({
        estado: "aprobado",
        stripe_subscription: sub.id,
        stripe_payment_method: pm,
        aprobado_at: new Date().toISOString(),
        aprobado_por: por,
        aprobando_desde: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id");
    const aviso = !guardado?.length
      ? "la suscripción se creó, pero el pedido no se pudo marcar como aprobado en la base"
      : !website
        ? "sin dominio anotado: pon el website en el pedido o en Stripe (metadata «website» del cliente) para que entre en el apagado por impago"
        : undefined;
    await correosAprobado(antes, sub, website, por, aviso).catch((e) => console.error("citas: correo de aprobado", (e as Error).message));
    return { ok: true, suscripcion: sub.id, aviso };
  } catch (e) {
    const err = e as Stripe.errors.StripeError;
    const esTarjeta = err?.type === "StripeCardError" || err?.code === "card_declined" || err?.code === "authentication_required";
    console.error("citas: no se pudo aprobar", id, err?.code ?? "", err?.message ?? e);
    if (esTarjeta) {
      await soltar("tarjeta_rechazada");
      await correosTarjeta(antes, err?.message ?? "", origen).catch((x) => console.error("citas: correo de tarjeta", (x as Error).message));
      return { ok: false, motivo: "tarjeta", detalle: err?.decline_code ?? err?.code ?? "" };
    }
    await soltar(anterior);
    return { ok: false, motivo: "error", detalle: err?.code ?? "sin código" };
  }
}

/** Una sesión de Checkout en modo setup para cambiar la tarjeta del pedido. */
export async function sesionTarjeta(st: Stripe, p: PedidoCitas, origen: string, locale: "es" | "en"): Promise<string> {
  if (!p.stripe_customer) throw new Error("sin cliente de Stripe");
  const volver = enlaceAprobar(p.id, locale, origen) ?? `${origen}${rutaPedido(locale)}`;
  const metadata = { plan: "citas", tipo: "tarjeta", pedido: p.id, negocio: p.business_name.slice(0, 200) };
  const s = await st.checkout.sessions.create({
    mode: "setup",
    currency: "usd",
    customer: p.stripe_customer,
    locale,
    metadata,
    setup_intent_data: { metadata, description: `Plan Citas · ${p.business_name}` },
    custom_text: {
      submit: {
        message:
          locale === "es"
            ? `Hoy no pagas nada. Guardamos tu tarjeta nueva para la mensualidad de ${usd(PLAN_CITAS.mensual)}, que empieza cuando apruebes tu borrador.`
            : `You pay nothing today. We save your new card for the ${usd(PLAN_CITAS.mensual)}/month, which starts when you approve your draft.`,
      },
    },
    success_url: volver,
    cancel_url: volver,
  });
  if (!s.url) throw new Error("Stripe no devolvió la dirección del pago");
  return s.url;
}

// ─────────────────────────────────────────────── correos

const e = (t: string | null | undefined) => escaparHtml(String(t ?? ""));
const M = usd(PLAN_CITAS.mensual);

/** El pedido entero, en filas, para el correo a Junior. */
export function resumenPedido(d: DatosCitas): string[] {
  const nombresDias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const horario = DIAS.map((k, i) => (d.dias[k].abierto ? `${nombresDias[i]} ${d.dias[k].desde}-${d.dias[k].hasta}` : `${nombresDias[i]} cerrado`)).join(" · ");
  const servicios = d.servicios
    .map((s) => `${e(s.nombre)} (${e(s.duracion)} min${s.precio ? `, ${s.desde ? "desde " : ""}${e(s.precio)}` : ""})`)
    .join("; ");
  return [
    `<b>Negocio:</b> ${e(d.negocio)} · ${e(d.tipo)} · ${e(d.ciudad)}`,
    d.tieneDominio === "si"
      ? `<b>Dominio:</b> ${e(d.dominio)} (registrado en ${e(d.registrador || "no dijo")})`
      : `<b>Sin dominio.</b> Nombres que le gustan: ${d.nombres.filter(Boolean).map(e).join(", ")}`,
    `<b>Servicios:</b> ${servicios}`,
    `<b>Horario:</b> ${horario} · ${e(d.aLaVez)} a la vez`,
    `<b>Dónde:</b> ${e(d.direccion)} (${d.domicilio === "local" ? "en su local" : d.domicilio === "domicilio" ? "a domicilio" : "local y a domicilio"})`,
    `<b>Contacto:</b> ${e(d.contacto)} · ${e(d.telefono)} · ${e(d.correo)}${d.calendario ? ` · Calendar: ${e(d.calendario)}` : ""}`,
    `<b>Marca:</b> ${d.eligenColores ? "que elijamos los colores" : e(d.colores || "sin colores")} · logo: ${d.logo.length} · fotos: ${d.fotos.length}`,
    `<b>Enlaces:</b> ${[d.perfilGoogle, d.instagram, d.facebook, d.otras].filter(Boolean).map(e).join(" · ") || "ninguno"}`,
    `<b>Cancelación:</b> ${d.cancelacion === "otra" ? e(d.cancelacionTexto) : d.cancelacion === "sin" ? "sin política" : `con ${d.cancelacion} de anticipación`}`,
    `<b>SMS de su cuenta:</b> ${d.sms ? "marcó la casilla" : "no marcó la casilla"}`,
  ];
}

/** Al cliente, cuando Stripe confirma: qué pagó hoy y qué sigue. */
export async function correoConfirmacion(p: Pick<PedidoCitas, "locale" | "business_name" | "contact_name" | "contact_email">, montoCents: number) {
  if (!isEmailConfigured()) return;
  const es = p.locale === "es";
  const nombre = p.contact_name.split(/\s+/)[0] ?? "";
  const hoy = montoCents > 0 ? usd(montoCents / 100) : "";
  const html = brandedEmail({
    title: es ? "Recibimos tu pedido" : "We got your order",
    greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
    paragraphs: es
      ? [
          `Gracias. Ya tenemos todo para hacer el website de citas de <b>${e(p.business_name)}</b>.`,
          hoy ? `Hoy pagaste <b>${hoy}</b> por tu dominio, una sola vez.` : "Hoy no pagaste nada: tu tarjeta quedó guardada.",
          `Te mandamos el borrador a este correo en <b>máximo 2 días</b>. Puedes pedir hasta <b>${PLAN_CITAS.cambios} cambios sin costo</b> respondiendo ese correo.`,
          `La mensualidad de <b>${M}</b> empieza cuando apruebes tu borrador. Sin plazo mínimo.`,
        ]
      : [
          `Thank you. We have everything we need to build the booking website for <b>${e(p.business_name)}</b>.`,
          hoy ? `Today you paid <b>${hoy}</b> for your domain, one time.` : "Today you paid nothing: your card is saved.",
          `We'll email your draft to this address in <b>2 days at most</b>. You can ask for up to <b>${PLAN_CITAS.cambios} free changes</b> by replying to that email.`,
          `The <b>${M}/month</b> starts when you approve your draft. No minimum term.`,
        ],
    cta2Label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
    cta2Url: WHATSAPP,
  });
  await sendBrandedEmail(p.contact_email, es ? "Recibimos tu pedido: tu borrador llega en máximo 2 días" : "We got your order: your draft arrives within 2 days", html, {
    replyTo: ADMIN_CITAS,
    bcc: ADMIN_CITAS,
  });
}

/** Al cliente: su borrador, con «Aprobar y publicar». */
export async function correoBorrador(p: PedidoCitas, urlBorrador: string, origen = SITIO): Promise<boolean> {
  if (!isEmailConfigured()) return false;
  const es = p.locale === "es";
  const aprobar = enlaceAprobar(p.id, p.locale, origen);
  const quedan = Math.max(0, PLAN_CITAS.cambios - p.cambios_usados);
  const nombre = p.contact_name.split(/\s+/)[0] ?? "";
  const html = brandedEmail({
    title: es ? "Tu borrador está listo" : "Your draft is ready",
    greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
    paragraphs: es
      ? [
          `Este es el borrador del website de citas de <b>${e(p.business_name)}</b>: <a href="${e(urlBorrador)}" style="color:#b98cff">${e(urlBorrador)}</a>`,
          `¿Quieres cambiar algo? Responde este correo con lo que quieres cambiar. Te quedan <b>${quedan} de ${PLAN_CITAS.cambios} cambios sin costo</b>.`,
          `Si te gusta así, toca <b>Aprobar y publicar</b>. Lo publicamos y la mensualidad de <b>${M}</b> empieza ese día con la tarjeta que guardaste. Sin plazo mínimo.`,
        ]
      : [
          `Here is the draft of the booking website for <b>${e(p.business_name)}</b>: <a href="${e(urlBorrador)}" style="color:#b98cff">${e(urlBorrador)}</a>`,
          `Want something changed? Reply to this email with what you'd like changed. You have <b>${quedan} of ${PLAN_CITAS.cambios} free changes</b> left.`,
          `If you like it, tap <b>Approve and publish</b>. We publish it and the <b>${M}/month</b> starts that day with the card you saved. No minimum term.`,
        ],
    ...(aprobar ? { ctaLabel: es ? "Aprobar y publicar" : "Approve and publish", ctaUrl: aprobar } : {}),
    cta2Label: es ? "Ver mi borrador" : "See my draft",
    cta2Url: urlBorrador,
  });
  await sendBrandedEmail(p.contact_email, es ? `Tu borrador de ${p.business_name} está listo` : `Your ${p.business_name} draft is ready`, html, {
    replyTo: ADMIN_CITAS,
    bcc: ADMIN_CITAS,
  });
  return true;
}

async function correosAprobado(p: PedidoCitas, sub: Stripe.Subscription, website: string, por: string, aviso?: string) {
  if (!isEmailConfigured()) return;
  const es = p.locale === "es";
  const nombre = p.contact_name.split(/\s+/)[0] ?? "";
  await sendBrandedEmail(
    p.contact_email,
    es ? "Aprobado: estamos publicando tu website" : "Approved: we're publishing your website",
    brandedEmail({
      title: es ? "¡Aprobado!" : "Approved!",
      greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
      paragraphs: es
        ? [
            `Gracias por aprobar el website de <b>${e(p.business_name)}</b>. Lo estamos publicando y te escribimos cuando esté en línea.`,
            `Tu mensualidad de <b>${M}</b> empezó hoy con la tarjeta que guardaste. Stripe te manda el recibo. Sin plazo mínimo.`,
          ]
        : [
            `Thanks for approving the <b>${e(p.business_name)}</b> website. We're publishing it and we'll email you when it's live.`,
            `Your <b>${M}/month</b> started today with the card you saved. Stripe sends you the receipt. No minimum term.`,
          ],
      cta2Label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
      cta2Url: WHATSAPP,
    }),
    { replyTo: ADMIN_CITAS }
  );
  await sendBrandedEmail(
    ADMIN_CITAS,
    `✅ Plan Citas aprobado · ${p.business_name} · ${M}/mes`,
    brandedEmail({
      title: "Aprobaron un website de citas",
      greeting: "Junior:",
      paragraphs: [
        `<b>${e(p.business_name)}</b> quedó aprobado (${por === "cliente" ? "lo aprobó el cliente desde el correo" : "lo aprobaste desde el portal"}).`,
        `Suscripción ${sub.id} · estado en Stripe: ${sub.status}. Website: ${e(website || "sin dominio anotado")}.`,
        ...(aviso ? [`<b>Ojo:</b> ${e(aviso)}.`] : []),
        "Siguiente: publicar con el Kit de apagado instalado (docs/CITAS.md), dejar el website activo en el portal y avisarle al cliente.",
      ],
      ctaLabel: "Ver en Stripe",
      ctaUrl: `https://dashboard.stripe.com/subscriptions/${sub.id}`,
    })
  );
}

async function correosTarjeta(p: PedidoCitas, motivo: string, origen: string) {
  if (!isEmailConfigured()) return;
  const es = p.locale === "es";
  const enlace = enlaceTarjeta(p.id, p.locale, origen);
  const nombre = p.contact_name.split(/\s+/)[0] ?? "";
  await sendBrandedEmail(
    p.contact_email,
    es ? "Tu tarjeta no pasó: actualízala para publicar tu website" : "Your card didn't go through: update it to publish your website",
    brandedEmail({
      title: es ? "Tu tarjeta no pasó" : "Your card didn't go through",
      greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
      paragraphs: es
        ? [
            `Intentamos empezar la mensualidad de ${M} del website de <b>${e(p.business_name)}</b> y el banco no aprobó el cobro. No se cobró nada.`,
            "Actualiza tu tarjeta en la página segura de Stripe y vuelve a aprobar. Tu borrador sigue guardado.",
          ]
        : [
            `We tried to start the ${M}/month for the <b>${e(p.business_name)}</b> website and the bank declined it. Nothing was charged.`,
            "Update your card on Stripe's secure page and approve again. Your draft is still saved.",
          ],
      ...(enlace ? { ctaLabel: es ? "Actualizar mi tarjeta" : "Update my card", ctaUrl: enlace } : {}),
      cta2Label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
      cta2Url: WHATSAPP,
    }),
    { replyTo: ADMIN_CITAS, bcc: ADMIN_CITAS }
  );
  await sendBrandedEmail(
    ADMIN_CITAS,
    `⚠ Plan Citas: la tarjeta no pasó · ${p.business_name}`,
    brandedEmail({
      title: "La tarjeta no pasó al aprobar",
      greeting: "Junior:",
      paragraphs: [
        `Al aprobar <b>${e(p.business_name)}</b>, Stripe rechazó la tarjeta (${e(motivo || "sin detalle")}). No se creó la suscripción.`,
        "Al cliente le llegó el enlace para cambiar la tarjeta. Cuando la cambie, aprueba otra vez (él desde su correo o tú desde el portal).",
      ],
    })
  );
}
