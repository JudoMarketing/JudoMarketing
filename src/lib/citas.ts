// Plan Citas, lado del servidor (Junior, 19 de diciembre de 2026;
// docs/CITAS.md). Desde el 22 de diciembre: «trabajamos primero, cobramos
// luego». El pedido no cobra ni guarda tarjeta; el pago se abre cuando el
// cliente aprueba su borrador. Lo usan:
// - /api/citas/pedido: guarda el pedido, avisa a Junior y le confirma al
//   cliente por correo (correoPedido). Sin Stripe.
// - /api/admin/citas: el portal manda el borrador (correoBorrador, con el
//   enlace al borrador; el pago lo manda Junior), cuenta los cambios y copia
//   un enlace de pago de Stripe si hace falta.
// - /api/citas/aprobar y la página /citas/aprobar: el cliente aprueba desde
//   el enlace firmado del correo y se abre el Checkout de Stripe en modo
//   suscripción: $60/mes + $20 una sola vez si no tiene dominio
//   (sesionAprobacion).
// - /api/stripe/webhook (y la página de aprobar al volver de Stripe): el pago
//   confirmado deja el pedido «aprobado» y avisa (marcarPagado).
//
// La suscripción lleva el website en su metadata y en la del cliente de
// Stripe: así entra sola en la revisión diaria de cobros y en el apagado por
// impago (src/lib/cobros.ts y src/lib/sitios.ts), igual que las demás.

import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import { avisarPorTexto } from "@/lib/texto";
import { DIAS, type DatosCitas } from "@/lib/citas-datos";

export const ADMIN_CITAS = "admin@judomarketing.net";
export const SITIO = "https://www.judomarketing.net";
/** El precio mensual se busca por esta lookup_key; si no existe, se crea una vez. */
export const LOOKUP_CITAS = "citas_hosting_mensual";
const WHATSAPP = "https://wa.me/13059349981";

/**
 * Los estados de la tabla (0033). Desde el 22 dic 2026 el camino es
 * nuevo → borrador_enviado → aprobado (aprobó y pagó). «Publicado» no es un
 * estado: es aprobado con su website del portal vinculado y activo.
 * «listo», «aprobando» y «tarjeta_rechazada» son del flujo anterior (tarjeta
 * guardada al pedir): pueden quedar en pedidos viejos y se tratan como
 * «nuevo» o «borrador enviado».
 */
export type EstadoPedido =
  | "nuevo"
  | "listo"
  | "borrador_enviado"
  | "aprobando"
  | "aprobado"
  | "tarjeta_rechazada"
  | "descartado";

/** Estados desde los que el cliente puede aprobar y pagar (si ya tiene borrador). */
export const ESTADOS_POR_APROBAR: EstadoPedido[] = ["borrador_enviado", "listo", "aprobando", "tarjeta_rechazada"];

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

async function dominioFinal(sb: SupabaseClient | null, p: Pick<PedidoCitas, "site_id" | "dominio">): Promise<string> {
  if (sb && p.site_id) {
    const { data } = await sb.from("sites").select("domain").eq("id", p.site_id).maybeSingle();
    const d = (data as { domain: string | null } | null)?.domain;
    if (d) return d;
  }
  return p.dominio ?? "";
}

/** Lo que paga al aprobar, en centavos: $60 del primer mes y $20 si no tiene dominio. */
export function cobroAlAprobar(p: Pick<PedidoCitas, "tiene_dominio">): { mensual: number; dominio: number; total: number } {
  const mensual = PLAN_CITAS.mensual * 100;
  const dominio = p.tiene_dominio ? 0 : PLAN_CITAS.dominio * 100;
  return { mensual, dominio, total: mensual + dominio };
}

export type ResultadoSesion =
  | { ok: true; url: string }
  | { ok: true; ya: true }
  | { ok: false; motivo: "no_existe" | "no_listo" | "error"; detalle?: string };

/**
 * «Aprobar y pagar»: abre el Checkout de Stripe del pedido en modo
 * suscripción. $60/mes (el precio de precioMensualCitas) y, si no tiene
 * dominio, $20 una sola vez en la primera factura. Managed Payments apagado,
 * como en /api/checkout: un website hecho a la medida no entra ahí, y con él
 * encendido Stripe rechaza la sesión.
 *
 * Una sola suscripción por pedido aunque toquen dos veces:
 * - si ya está aprobado, no se abre nada;
 * - si la sesión guardada en el pedido sigue abierta, se devuelve esa;
 * - si se completó y el aviso de Stripe no ha llegado, se marca pagado aquí;
 * - dos clics a la vez mandan la misma llave de idempotencia y Stripe
 *   devuelve la misma sesión.
 */
export async function sesionAprobacion(st: Stripe, sb: SupabaseClient, id: string, origen = SITIO): Promise<ResultadoSesion> {
  const p = await leerPedido(sb, id);
  if (!p) return { ok: false, motivo: "no_existe" };
  if (p.estado === "aprobado") return { ok: true, ya: true };
  if (!ESTADOS_POR_APROBAR.includes(p.estado) || !p.borrador_url) return { ok: false, motivo: "no_listo" };
  const locale = p.locale === "es" ? "es" : "en";

  try {
    // 1. La sesión que ya tiene (solo las de este flujo: las viejas eran de
    //    guardar la tarjeta).
    if (p.stripe_checkout) {
      const previa = await st.checkout.sessions.retrieve(p.stripe_checkout).catch(() => null);
      if (previa?.metadata?.tipo === "aprobacion") {
        if (previa.status === "complete") {
          await marcarPagado(st, sb, previa, "pagina");
          return { ok: true, ya: true };
        }
        if (previa.status === "open" && previa.url) return { ok: true, url: previa.url };
      }
    }

    // 2. El cliente de Stripe: el del pedido o uno nuevo con sus datos.
    let cliente: string | null = null;
    if (p.stripe_customer) {
      const c = await st.customers.retrieve(p.stripe_customer).catch(() => null);
      if (c && !(c as Stripe.DeletedCustomer).deleted) cliente = c.id;
    }
    const website = await dominioFinal(sb, p);
    const metaCliente = { plan: "citas", pedido: id, contacto: p.contact_name.slice(0, 200), ...(website ? { website } : {}) };
    if (cliente) {
      await st.customers.update(cliente, { preferred_locales: [locale], metadata: metaCliente });
    } else {
      cliente = (
        await st.customers.create(
          {
            email: p.contact_email,
            name: p.business_name,
            phone: p.contact_phone ?? undefined,
            preferred_locales: [locale],
            description: `Plan Citas · ${p.contact_name}`,
            metadata: metaCliente,
          },
          { idempotencyKey: `citas-cliente-aprobar-${id}` }
        )
      ).id;
    }

    // 3. La sesión: la mensualidad y, si no tiene dominio, los $20.
    const precio = await precioMensualCitas(st);
    const cobro = cobroAlAprobar(p);
    const M = usd(PLAN_CITAS.mensual);
    const metadata = { plan: "citas", tipo: "aprobacion", pedido: id, negocio: p.business_name.slice(0, 200) };
    const volver = enlaceAprobar(id, locale, origen) ?? `${origen}${rutaPedido(locale)}?pedido=${id}`;
    const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = [{ price: precio, quantity: 1 }];
    if (cobro.dominio) {
      line_items.push({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: cobro.dominio,
          product_data: {
            name: locale === "es" ? "Plan Citas: registro de tu dominio" : "Booking Plan: your domain registration",
            description:
              locale === "es"
                ? `Una sola vez. El dominio queda a tu nombre y la renovación anual va incluida en los ${M}/mes.`
                : `One time. The domain is in your name and the yearly renewal is included in the ${M}/month.`,
          },
        },
      });
    }
    const sesion = await st.checkout.sessions.create(
      {
        mode: "subscription",
        managed_payments: { enabled: false },
        customer: cliente,
        line_items,
        locale,
        metadata,
        subscription_data: {
          description: `Plan Citas: hosting mensual · ${p.business_name}`,
          metadata: { plan: "citas", pedido: id, ...(website ? { website } : {}), aprobado_por: "cliente" },
        },
        custom_text: {
          submit: {
            message:
              locale === "es"
                ? `Al pagar apruebas tu borrador y lo publicamos. ${M}/mes de hosting${cobro.dominio ? `, más ${usd(cobro.dominio / 100)} una sola vez por tu dominio` : ""}. Sin plazo mínimo.`
                : `By paying you approve your draft and we publish it. ${M}/month for hosting${cobro.dominio ? `, plus ${usd(cobro.dominio / 100)} one time for your domain` : ""}. No minimum term.`,
          },
        },
        success_url: `${volver}&pagado=1&s={CHECKOUT_SESSION_ID}`,
        cancel_url: `${volver}&volver=1`,
      },
      { idempotencyKey: `citas-aprobacion-${id}-${p.stripe_checkout ?? "primera"}` }
    );
    await sb
      .from("citas_pedidos")
      .update({ stripe_customer: cliente, stripe_checkout: sesion.id, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (!sesion.url) throw new Error("Stripe no devolvió la dirección del pago");
    return { ok: true, url: sesion.url };
  } catch (e) {
    const err = e as Stripe.errors.StripeError;
    console.error("citas: no se pudo abrir el pago al aprobar", id, err?.code ?? "", err?.message ?? e);
    return { ok: false, motivo: "error", detalle: err?.code ?? "sin código" };
  }
}

/**
 * El pago de la aprobación quedó confirmado: el pedido pasa a «aprobado» y
 * se avisa (correo al cliente, correo y texto a Junior). Lo llaman el webhook
 * (checkout.session.completed) y la página de aprobar al volver de Stripe,
 * lo que llegue primero: el UPDATE va condicionado a que no esté aprobado,
 * así los avisos salen una sola vez. Sin base de datos (o sin el pedido),
 * solo el webhook avisa, con lo que trae la sesión.
 */
export async function marcarPagado(
  st: Stripe,
  sb: SupabaseClient | null,
  s: Stripe.Checkout.Session,
  quien: "webhook" | "pagina"
): Promise<"aprobado" | "ya" | "sin_pagar"> {
  if (s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) return "sin_pagar";
  const id = s.metadata?.pedido ?? "";
  const clienteId = typeof s.customer === "string" ? s.customer : s.customer?.id ?? null;
  const subId = typeof s.subscription === "string" ? s.subscription : s.subscription?.id ?? null;
  const pedido = sb && id ? await leerPedido(sb, id) : null;
  const ahora = new Date().toISOString();

  if (sb && pedido) {
    const { data } = await sb
      .from("citas_pedidos")
      .update({
        estado: "aprobado",
        stripe_customer: clienteId ?? pedido.stripe_customer,
        stripe_subscription: subId,
        stripe_checkout: s.id,
        pago_hoy_cents: s.amount_total ?? 0,
        pagado_at: ahora,
        aprobado_at: ahora,
        aprobado_por: "cliente",
        aprobando_desde: null,
        updated_at: ahora,
      })
      .eq("id", id)
      .neq("estado", "aprobado")
      .select("id");
    if (!data?.length) return "ya";
  } else if (quien !== "webhook") {
    return "ya";
  }

  const website = pedido ? await dominioFinal(sb, pedido) : "";
  // El website en la ficha del cliente: así lo encuentran la revisión de
  // cobros y el apagado por impago (cobros.ts y sitios.ts).
  if (clienteId) {
    await st.customers
      .update(clienteId, { metadata: { plan: "citas", pedido: id, ...(website ? { website } : {}) } })
      .catch((e) => console.error("citas: metadata del cliente", (e as Error).message));
  }
  const datos = {
    locale: (pedido?.locale ?? (s.locale === "es" ? "es" : "en")) as "es" | "en",
    business_name: pedido?.business_name ?? s.metadata?.negocio ?? "",
    contact_name: pedido?.contact_name ?? s.customer_details?.name ?? "",
    contact_email: pedido?.contact_email ?? s.customer_details?.email ?? "",
  };
  const aviso = !pedido
    ? "el pedido no está en la base (¿Supabase?): márcalo a mano"
    : !website
      ? "sin dominio anotado: ponlo en el pedido («Dominio final») o en Stripe (metadata «website» del cliente) para que entre en el apagado por impago"
      : undefined;
  await correosAprobado(datos, { suscripcion: subId, total: s.amount_total ?? 0, website, aviso }).catch((e) =>
    console.error("citas: correo de aprobado", (e as Error).message)
  );
  await avisarPorTexto(
    `Judo: ✅ ${datos.business_name || "Un cliente"} aprobó y pagó el Plan Citas (${usd((s.amount_total ?? 0) / 100)}). Publica su website.`
  );
  return "aprobado";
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

const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? "";

/**
 * Al cliente, al llenar el pedido: lo recibimos, el borrador llega en máximo
 * 2 días y hoy no paga nada (paga al aprobar). En su idioma.
 */
export async function correoPedido(p: Pick<PedidoCitas, "locale" | "business_name" | "contact_name" | "contact_email" | "tiene_dominio">) {
  if (!isEmailConfigured()) return false;
  const es = p.locale === "es";
  const nombre = primerNombre(p.contact_name);
  const D = usd(PLAN_CITAS.dominio);
  const html = brandedEmail({
    title: es ? "Recibimos tu pedido" : "We got your order",
    greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
    paragraphs: es
      ? [
          `Gracias. Ya tenemos todo para hacer el website de citas de <b>${e(p.business_name)}</b>.`,
          `Te mandamos el borrador a este correo en <b>máximo 2 días</b>. Puedes pedir hasta <b>${PLAN_CITAS.cambios} cambios sin costo</b> respondiendo ese correo.`,
          `<b>Hoy no pagas nada.</b> Pagas cuando apruebes tu borrador: <b>${M}/mes</b> de hosting${p.tiene_dominio ? "" : `, más <b>${D} una sola vez</b> por tu dominio`}. Sin plazo mínimo.`,
        ]
      : [
          `Thank you. We have everything we need to build the booking website for <b>${e(p.business_name)}</b>.`,
          `We'll email your draft to this address <b>within 2 days</b>. You can ask for up to <b>${PLAN_CITAS.cambios} free changes</b> by replying to that email.`,
          `<b>You pay nothing today.</b> You pay when you approve your draft: <b>${M}/month</b> for hosting${p.tiene_dominio ? "" : `, plus <b>${D} one time</b> for your domain`}. No minimum term.`,
        ],
    cta2Label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
    cta2Url: WHATSAPP,
  });
  await sendBrandedEmail(
    p.contact_email,
    es ? "Recibimos tu pedido: tu borrador llega en máximo 2 días" : "We got your order: your draft arrives within 2 days",
    html,
    { replyTo: ADMIN_CITAS }
  );
  return true;
}

/** Al cliente: su borrador. El enlace de pago lo manda Junior. */
export async function correoBorrador(p: PedidoCitas, urlBorrador: string, origen = SITIO): Promise<boolean> {
  if (!isEmailConfigured()) return false;
  const es = p.locale === "es";
  // Sin botón de pago: Junior manda él mismo el enlace de pago cuando el
  // cliente aprueba (22 dic 2026: «Yo les envío el link de pago, no te
  // preocupes en colección de pagos»). El portal sigue pudiendo copiar un
  // enlace de pago de Stripe si algún día lo quiere usar.
  void origen;
  const quedan = Math.max(0, PLAN_CITAS.cambios - p.cambios_usados);
  const nombre = primerNombre(p.contact_name);
  const cobro = cobroAlAprobar(p);
  const html = brandedEmail({
    title: es ? "Tu borrador está listo" : "Your draft is ready",
    greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
    paragraphs: es
      ? [
          `Este es el borrador del website de citas de <b>${e(p.business_name)}</b>: <a href="${e(urlBorrador)}" style="color:#b98cff">${e(urlBorrador)}</a>`,
          `¿Quieres cambiar algo? Responde este correo con lo que quieres cambiar. Te quedan <b>${quedan} de ${PLAN_CITAS.cambios} cambios sin costo</b>.`,
          `Si te gusta así, respóndenos «aprobado» y te mandamos el enlace de pago: <b>${M}/mes</b> de hosting${cobro.dominio ? `, más <b>${usd(cobro.dominio / 100)} una sola vez</b> por tu dominio` : ""}. Al pagar, lo publicamos. Sin plazo mínimo.`,
        ]
      : [
          `Here is the draft of the booking website for <b>${e(p.business_name)}</b>: <a href="${e(urlBorrador)}" style="color:#b98cff">${e(urlBorrador)}</a>`,
          `Want something changed? Reply to this email with what you'd like changed. You have <b>${quedan} of ${PLAN_CITAS.cambios} free changes</b> left.`,
          `If you like it, reply «approved» and we'll send you the payment link: <b>${M}/month</b> for hosting${cobro.dominio ? `, plus <b>${usd(cobro.dominio / 100)} one time</b> for your domain` : ""}. Once paid, we publish it. No minimum term.`,
        ],
    ctaLabel: es ? "Ver mi borrador" : "See my draft",
    ctaUrl: urlBorrador,
  });
  await sendBrandedEmail(p.contact_email, es ? `Tu borrador de ${p.business_name} está listo` : `Your ${p.business_name} draft is ready`, html, {
    replyTo: ADMIN_CITAS,
    bcc: ADMIN_CITAS,
  });
  return true;
}

/** Al cliente (recibo y lo que sigue) y a Junior (publícalo), cuando el pago quedó confirmado. */
async function correosAprobado(
  p: Pick<PedidoCitas, "locale" | "business_name" | "contact_name" | "contact_email">,
  x: { suscripcion: string | null; total: number; website: string; aviso?: string }
) {
  if (!isEmailConfigured()) return;
  const es = p.locale === "es";
  const nombre = primerNombre(p.contact_name);
  const pagado = usd(x.total / 100);
  if (p.contact_email) {
    await sendBrandedEmail(
      p.contact_email,
      es ? "Pago recibido: estamos publicando tu website" : "Payment received: we're publishing your website",
      brandedEmail({
        title: es ? "¡Aprobado y pagado!" : "Approved and paid!",
        greeting: es ? `Hola ${e(nombre)}` : `Hi ${e(nombre)}`,
        paragraphs: es
          ? [
              `Gracias por aprobar el website de <b>${e(p.business_name)}</b>. Recibimos tu pago de <b>${pagado}</b>; Stripe te manda el recibo a este correo.`,
              "Lo estamos publicando y te escribimos cuando esté en línea, con los pasos para conectar tu dominio si hace falta.",
              `Tu mensualidad de <b>${M}</b> se cobra sola cada mes con la misma tarjeta. Sin plazo mínimo.`,
            ]
          : [
              `Thanks for approving the <b>${e(p.business_name)}</b> website. We received your payment of <b>${pagado}</b>; Stripe emails you the receipt.`,
              "We're publishing it and we'll email you when it's live, with the steps to connect your domain if needed.",
              `Your <b>${M}/month</b> is charged automatically each month to the same card. No minimum term.`,
            ],
        cta2Label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
        cta2Url: WHATSAPP,
      }),
      { replyTo: ADMIN_CITAS }
    );
  }
  await sendBrandedEmail(
    ADMIN_CITAS,
    `✅ ${p.business_name || "Un cliente"} aprobó y pagó el Plan Citas: publica su website`,
    brandedEmail({
      title: "Aprobaron y pagaron un website de citas",
      greeting: "Junior:",
      paragraphs: [
        `<b>${e(p.business_name)}</b> aprobó su borrador y pagó <b>${pagado}</b> (${M}/mes${x.total > PLAN_CITAS.mensual * 100 ? ` + ${usd(PLAN_CITAS.dominio)} del dominio` : ""}).`,
        `Suscripción ${e(x.suscripcion ?? "sin número")} · website: ${e(x.website || "sin dominio anotado")}.`,
        ...(x.aviso ? [`<b>Ojo:</b> ${e(x.aviso)}.`] : []),
        "Siguiente: publicar con el Kit de apagado instalado (docs/CITAS.md), dejar su website «activo» en el portal (pestaña Websites, vinculado en la ficha del pedido) y avisarle al cliente.",
      ],
      ...(x.suscripcion ? { ctaLabel: "Ver en Stripe", ctaUrl: `https://dashboard.stripe.com/subscriptions/${x.suscripcion}` } : {}),
    })
  );
}
