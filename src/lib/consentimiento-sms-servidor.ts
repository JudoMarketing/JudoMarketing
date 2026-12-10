// Guardar y leer el consentimiento de SMS de los clientes (solo servidor).
//
// Dos lugares, a propósito (docs/SMS-CONSENTIMIENTO.md):
// 1. La tabla `sms_consents` de Supabase (migración 0032): append-only, una
//    fila por cada vez que alguien marca o deja sin marcar la casilla. Es la
//    prueba ante Twilio o una operadora: qué texto vio (versión), cuándo,
//    desde dónde (IP y navegador), con qué teléfono y en qué página.
// 2. Una copia del estado actual en la metadata del cliente de Stripe
//    (`sms_consent`, `sms_consent_at`, `sms_consent_phone`,
//    `sms_consent_version`, `sms_consent_source`). cobros.ts ya tiene el
//    cliente de Stripe en la mano y la lee sin otra consulta; también se ve en
//    el panel de Stripe.
// Si las dos no coinciden, gana el «no» (Junior, 10 dic), y el consentimiento
// vale solo para el teléfono que se marcó: si el de Stripe es otro, no se manda.
// Sin ningún registro, no hay consentimiento.
//
// El intake es público (cualquiera puede llenarlo con el correo de otro), y
// el texto de cobro lleva el enlace de pago y el monto. Por eso un «sí» del
// intake solo vale para cobros si su teléfono es el mismo que el cliente ya
// tiene en Stripe (Customer → phone, en E.164); si no, se guarda en la tabla
// pero no se copia a Stripe ni se usa. Los de `acepto` y `confirmar` (con
// código de contrato) valen sin condición. Un «no» del intake sí apaga:
// equivocarse hacia no mandar es lo seguro.

import Stripe from "stripe";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mandarTexto, telefonoE164 } from "@/lib/texto";
import {
  MANDAR_CONFIRMACION_SMS,
  TEXTO_CONFIRMACION_SMS,
  VERSION_TEXTO,
  horarioPermitidoSms,
  SIN_CONSENTIMIENTO,
  type FuenteSms,
  type IdiomaSms,
} from "@/lib/consentimiento-sms";

export type Consentimiento = {
  consent: boolean;
  /** Ya en formato +1XXXXXXXXXX; null si no dio teléfono. */
  phone: string | null;
  email: string;
  name: string | null;
  source: FuenteSms;
  locale: IdiomaSms;
  documentCode?: string | null;
  ip: string;
  userAgent: string;
};

function base(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
}

function stripeServidor(): Stripe | null {
  const s = process.env.STRIPE_SECRET_KEY;
  return s ? new Stripe(s) : null;
}

/** Los clientes de Stripe con ese correo (el más nuevo primero). */
async function clientesPorCorreo(st: Stripe, correo: string): Promise<Stripe.Customer[]> {
  const r = await st.customers.list({ email: correo, limit: 10 });
  return r.data.filter((c) => !(c as unknown as Stripe.DeletedCustomer).deleted);
}

/**
 * Guarda un consentimiento (sí o no). Primero la fila en la tabla, que es la
 * prueba: si no se guarda, devuelve el error y no se toca Stripe. Después la
 * copia en Stripe, si el cliente ya existe; si no existe, queda solo en la
 * tabla y cobros.ts la encuentra por correo.
 */
export async function registrarConsentimiento(c: Consentimiento): Promise<{ ok: true; stripe: string[] } | { ok: false; error: string }> {
  const sb = base();
  if (!sb) return { ok: false, error: "sin llave de servicio de Supabase" };
  const correo = c.email.trim().toLowerCase();
  const ahora = new Date().toISOString();

  const st = stripeServidor();
  let clientes: Stripe.Customer[] = [];
  if (st && correo) {
    clientes = await clientesPorCorreo(st, correo).catch((e) => {
      console.error("consentimiento-sms: no se pudo buscar el cliente en Stripe", e instanceof Error ? e.message : e);
      return [];
    });
  }

  const { data, error } = await sb
    .from("sms_consents")
    .insert({
      created_at: ahora,
      consent: c.consent,
      phone: c.phone,
      email: correo,
      name: c.name?.trim().slice(0, 120) || null,
      stripe_customer_id: clientes[0]?.id ?? null,
      document_code: c.documentCode ?? null,
      source: c.source,
      text_version: VERSION_TEXTO,
      locale: c.locale,
      ip: c.ip.slice(0, 64),
      user_agent: c.userAgent.slice(0, 300),
    })
    .select("id");
  if (error || !data?.length) {
    console.error("consentimiento-sms: no se guardó", error?.message ?? "sin fila");
    return { ok: false, error: "no se guardó" };
  }

  const hechos: string[] = [];
  for (const cl of st ? clientes : []) {
    if (!vale({ consent: c.consent, phone: c.phone, source: c.source }, cl.phone)) continue;
    try {
      await st!.customers.update(cl.id, {
        metadata: {
          sms_consent: c.consent ? "si" : "no",
          sms_consent_at: ahora,
          // Un valor vacío borra la llave en Stripe: sin teléfono, no queda uno viejo.
          sms_consent_phone: c.phone ?? "",
          sms_consent_version: VERSION_TEXTO,
          sms_consent_source: c.source,
        },
      });
      hechos.push(cl.id);
    } catch (e) {
      console.error("consentimiento-sms: no se copió a Stripe", cl.id, e instanceof Error ? e.message : e);
    }
  }
  return { ok: true, stripe: hechos };
}

export type EstadoSms = {
  si: boolean;
  telefono: string | null;
  /** De dónde salió: la metadata de Stripe, la tabla, o ninguna. */
  desde: "stripe" | "tabla" | null;
  cuando: string | null;
  /** Por qué no se manda, en palabras para el resumen a Junior (vacío si se manda). */
  motivo: string;
};

type FilaSms = { consent: boolean; phone: string | null; created_at: string; source: string | null };

/**
 * ¿Este registro vale para mandarle textos de cuenta al cliente? Un «no»
 * siempre vale (apaga). Un «sí» de `acepto` o `confirmar` vale. Un «sí» del
 * intake (o de origen desconocido) vale solo si su teléfono es el que el
 * cliente ya tiene en Stripe.
 */
export function vale(f: Pick<FilaSms, "consent" | "phone" | "source">, telefonoStripe: string | null | undefined): boolean {
  if (!f.consent) return true;
  if (f.source === "acepto" || f.source === "confirmar") return true;
  const a = telefonoE164(f.phone);
  return Boolean(a && a === telefonoE164(telefonoStripe));
}

/** Los últimos registros de la tabla por id de Stripe y por correo. */
async function filasDeLaTabla(sb: SupabaseClient, clienteId: string | null, correo: string): Promise<FilaSms[]> {
  const filas: FilaSms[] = [];
  const columnas = "consent, phone, created_at, source";
  if (clienteId) {
    const { data, error } = await sb.from("sms_consents").select(columnas).eq("stripe_customer_id", clienteId).order("created_at", { ascending: false }).limit(20);
    if (error) throw error;
    filas.push(...((data ?? []) as FilaSms[]));
  }
  if (correo) {
    const { data, error } = await sb.from("sms_consents").select(columnas).eq("email", correo.trim().toLowerCase()).order("created_at", { ascending: false }).limit(20);
    if (error) throw error;
    filas.push(...((data ?? []) as FilaSms[]));
  }
  return filas;
}

/**
 * ¿Este cliente aceptó textos, y a qué teléfono? Reglas de Junior (10 dic 2026):
 * 1. Si la tabla y la ficha de Stripe no coinciden, gana el «no».
 * 2. El consentimiento vale para el teléfono que se marcó: si el teléfono de
 *    Stripe es otro (o no hay), no se manda y el resumen lo dice.
 * Se toma el registro más nuevo que vale de cada lado (un «sí» del intake con
 * un teléfono distinto al de Stripe no vale). Si la tabla no contesta, no se
 * puede comprobar la regla 1 y tampoco se manda.
 */
export async function estadoConsentimiento(
  cliente: Stripe.Customer | null,
  correo: string,
  sb: SupabaseClient | null = base()
): Promise<EstadoSms> {
  const no = (motivo: string, desde: EstadoSms["desde"] = null, cuando: string | null = null, telefono: string | null = null): EstadoSms => ({ si: false, telefono, desde, cuando, motivo });
  const m = cliente?.metadata ?? {};
  const deStripe: FilaSms | null = m.sms_consent
    ? { consent: m.sms_consent === "si", phone: m.sms_consent_phone || null, created_at: m.sms_consent_at || "", source: m.sms_consent_source || null }
    : null;
  let filas: FilaSms[] = [];
  if (sb) {
    try {
      filas = await filasDeLaTabla(sb, cliente?.id ?? null, correo);
    } catch (e) {
      console.error("consentimiento-sms: la tabla no contestó", e instanceof Error ? e.message : e);
      return no(`${SIN_CONSENTIMIENTO} (no se pudo leer la tabla de consentimientos para compararla con Stripe)`);
    }
  } else if (deStripe?.consent) {
    return no(`${SIN_CONSENTIMIENTO} (sin conexión a la tabla de consentimientos para compararla con Stripe)`);
  }
  const masNueva = (xs: FilaSms[]) => xs.filter((f) => vale(f, cliente?.phone)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  const tabla = masNueva(filas);
  const stripe = deStripe && vale(deStripe, cliente?.phone) ? deStripe : null;
  if (!tabla && !stripe) return no(SIN_CONSENTIMIENTO);
  // Regla 1: si los dos lados dicen algo y no coinciden (sí/no o teléfono), gana el «no».
  if (tabla && stripe && (tabla.consent !== stripe.consent || (tabla.consent && telefonoE164(tabla.phone) !== telefonoE164(stripe.phone)))) {
    return no(`${SIN_CONSENTIMIENTO} (la tabla de consentimientos y la ficha de Stripe no coinciden: gana el «no»)`, "tabla", tabla.created_at || null);
  }
  const gana = tabla ?? stripe!;
  const desde = tabla ? "tabla" : "stripe";
  const telefono = telefonoE164(gana.phone);
  if (!gana.consent || !telefono) return no(SIN_CONSENTIMIENTO, desde, gana.created_at || null, telefono);
  // Regla 2: el consentimiento vale para el teléfono que se marcó.
  const deFicha = telefonoE164(cliente?.phone);
  if (deFicha !== telefono) {
    return no(
      deFicha
        ? `el teléfono de Stripe (${deFicha}) no es el que dio el consentimiento (${telefono}): no se mandó texto`
        : `la ficha de Stripe no tiene teléfono y el consentimiento es para ${telefono}: no se mandó texto`,
      desde, gana.created_at || null, telefono
    );
  }
  return { si: true, telefono, desde, cuando: gana.created_at || null, motivo: "" };
}

/**
 * El texto de confirmación al marcar la casilla. APAGADO
 * (MANDAR_CONFIRMACION_SMS = false) hasta que exista el número nuevo.
 */
export async function confirmarPorTexto(telefono: string, idioma: IdiomaSms): Promise<boolean> {
  if (!MANDAR_CONFIRMACION_SMS || !horarioPermitidoSms()) return false;
  return mandarTexto(telefono, TEXTO_CONFIRMACION_SMS[idioma]);
}
