// Apagar y encender el website de un cliente por impago (Junior, 3 dic 2026:
// «haz la desactivación automática del website si no pagan»).
//
// La regla: lo que no se paga se suma al mes siguiente (src/lib/cobros.ts,
// acumular). Si ese cobro tampoco pasa —quedan 2 meses o más sin pagar— y ya
// pasaron los días de gracia del sitio (Portal → Websites, «Días de gracia
// antes de apagar», 7 por defecto) después del vencimiento, el website se
// apaga. Cuando paga, se enciende solo (revisión diaria y webhook de Stripe).
//
// Cómo se apaga:
// 1. En el portal: `sites.status = deshabilitado`. Si el sitio tiene el Judo
//    Site Kit, sus visitantes ven la página «Temporalmente Desactivado».
// 2. Si el sitio NO tiene el Kit (se comprueba en vivo pidiendo
//    /judo-suspendido), se pausa su proyecto en Vercel. Hace falta la variable
//    VERCEL_TOKEN (token del equipo JudoMarketingTEAM). Sin ella, a admin le
//    llega el aviso para hacerlo a mano.
// Lo que se apagó queda anotado en la suscripción de Stripe
// (metadata `judo_sitio_apagado`): al encender se deshace solo eso.

import type Stripe from "stripe";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { brandedEmail, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { avisarPorTexto } from "@/lib/texto";
import { ADMIN, dinero, fecha, pendientesDe, vencimiento, WHATSAPP_PAGO } from "@/lib/cobros";

/** Interruptor general: en false, solo se avisa a admin lo que se haría. */
export const APAGAR_SITIOS = true;

const DIA = 24 * 60 * 60;
const EQUIPO_VERCEL = process.env.VERCEL_TEAM_ID || "team_6qa74KdAl25hECfnjkZbmPwX";
const GRACIA_POR_DEFECTO = 7;

type Sitio = { id: string; name: string; domain: string | null; status: string; vercel_project: string | null; grace_days: number | null };
type Apagado = { sitios: string[]; vercel: string[]; fecha: string };

function supa(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
}

const limpio = (d: string) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

/** Los sitios del portal de esta suscripción: por dominio; si no, por el correo del cliente (solo si tiene uno). */
async function sitiosDe(sb: SupabaseClient, website: string, correo: string): Promise<{ sitios: Sitio[]; nota?: string }> {
  const campos = "id,name,domain,status,vercel_project,grace_days";
  const dominios = website.split(",").map(limpio).filter(Boolean);
  if (dominios.length) {
    const { data } = await sb.from("sites").select(campos);
    const todos = (data ?? []) as Sitio[];
    const hallados = todos.filter((s) => s.domain && dominios.includes(limpio(s.domain)));
    if (hallados.length) return { sitios: hallados };
  }
  if (!correo) return { sitios: [], nota: "sin website ni correo para encontrar el sitio" };
  const { data } = await sb.from("sites").select(`${campos},clients!inner(email)`).ilike("clients.email", correo.trim());
  const delCliente = (data ?? []) as unknown as Sitio[];
  if (delCliente.length === 1) return { sitios: delCliente };
  return { sitios: [], nota: delCliente.length ? `el cliente tiene ${delCliente.length} sitios y no se sabe cuál es: revisar a mano` : "no se encontró su sitio en el portal" };
}

/** ¿El sitio tiene el Judo Site Kit? Su página de suspensión existe y dice «Temporarily out of service» (o «Temporalmente Desactivado», la versión anterior al 10 dic). */
async function tieneKit(dominio: string): Promise<boolean> {
  for (const host of [`www.${limpio(dominio)}`, limpio(dominio)]) {
    try {
      const r = await fetch(`https://${host}/judo-suspendido`, { signal: AbortSignal.timeout(6000), redirect: "follow", cache: "no-store" });
      if (r.ok && /Temporarily out of service|Temporalmente Desactivado/.test(await r.text())) return true;
    } catch {
      /* se prueba el otro */
    }
  }
  return false;
}

async function vercel(ruta: string, metodo: "GET" | "POST"): Promise<{ ok: boolean; status: number; json: Record<string, unknown> }> {
  const token = process.env.VERCEL_TOKEN;
  if (!token) return { ok: false, status: 0, json: {} };
  const sep = ruta.includes("?") ? "&" : "?";
  const r = await fetch(`https://api.vercel.com${ruta}${sep}teamId=${EQUIPO_VERCEL}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  return { ok: r.ok, status: r.status, json: (await r.json().catch(() => ({}))) as Record<string, unknown> };
}

/** El id del proyecto de Vercel del sitio: el anotado en el portal o el dueño de su dominio. */
async function proyectoVercel(s: Sitio): Promise<string | null> {
  if (s.vercel_project) {
    const p = await vercel(`/v9/projects/${encodeURIComponent(s.vercel_project)}`, "GET");
    if (p.ok && typeof p.json.id === "string") return p.json.id;
  }
  if (!s.domain) return null;
  for (const host of [`www.${limpio(s.domain)}`, limpio(s.domain)]) {
    const a = await vercel(`/v4/aliases/${encodeURIComponent(host)}`, "GET");
    if (a.ok && typeof a.json.projectId === "string") return a.json.projectId;
  }
  return null;
}

function leerApagado(sub: Stripe.Subscription): Apagado | null {
  const v = sub.metadata?.judo_sitio_apagado;
  if (!v) return null;
  try {
    return JSON.parse(v) as Apagado;
  } catch {
    return null;
  }
}

async function auditar(sb: SupabaseClient, accion: "site_disabled" | "site_enabled", s: Sitio, detalle: Record<string, unknown>) {
  await sb.from("audit_log").insert({ actor: null, action: accion, target: s.name, detail: { ...detalle, por: "cobros automáticos" } });
}

async function correoCliente(correo: string, nombre: string, apagado: boolean, d: { website: string; monto?: string; enlace?: string }) {
  if (!correo || !isEmailConfigured()) return;
  const html = apagado
    ? brandedEmail({
        title: "Tu website está desactivado",
        greeting: nombre ? `Hola ${nombre}` : "Hola",
        paragraphs: [
          `Como el pago de tu suscripción no se pudo cobrar en dos meses seguidos, <b>${d.website || "tu website"}</b> quedó desactivado por ahora.`,
          `En cuanto se pague${d.monto ? ` lo pendiente (<b>${d.monto}</b>)` : ""}, tu website vuelve a estar en línea solo, sin que tengas que hacer nada más.`,
          "Puedes pagar con la misma tarjeta o con otra en la página segura de Stripe.",
          "¿Necesitas ayuda o ya lo pagaste? Escríbenos por WhatsApp y lo vemos contigo.",
        ],
        ...(d.enlace ? { ctaLabel: "Pagar y reactivar mi website", ctaUrl: d.enlace } : {}),
        cta2Label: "Escríbenos por WhatsApp",
        cta2Url: WHATSAPP_PAGO,
      })
    : brandedEmail({
        title: "Tu website volvió a estar en línea",
        greeting: nombre ? `Hola ${nombre}` : "Hola",
        paragraphs: [
          `Recibimos tu pago, gracias. <b>${d.website || "Tu website"}</b> ya está en línea otra vez.`,
          "Puede tardar unos minutos en verse en todos los dispositivos. Si algo no se ve bien, escríbenos por WhatsApp.",
        ],
        cta2Label: "Escríbenos por WhatsApp",
        cta2Url: WHATSAPP_PAGO,
      });
  await sendBrandedEmail(correo, apagado ? "Tu website está desactivado" : "Tu website volvió a estar en línea", html, { replyTo: ADMIN, bcc: ADMIN });
}

/**
 * Si la suscripción debe 2 meses o más y ya pasaron los días de gracia,
 * apaga su website. Devuelve qué pasó, en palabras (para el correo a admin),
 * o null si no había nada que hacer.
 */
export async function apagarSiDebe(
  st: Stripe,
  sub: Stripe.Subscription,
  d: { website: string; correo: string; nombre: string },
  ahora: number,
  forzar = false
): Promise<string | null> {
  if (leerApagado(sub)) return null;
  const pend = await pendientesDe(st, sub.id);
  const debe = pend.reduce((t, i) => t + (i.amount_remaining ?? 0), 0);
  const meses = pend.reduce((t, i) => t + Math.max(1, (i.lines?.data ?? []).filter((l) => l.period).length), 0);
  if (!forzar && (debe <= 0 || meses < 2)) return null;
  const ultima = pend[pend.length - 1];
  const vence = vencimiento(ultima ?? null, sub);

  const sb = supa();
  if (!sb) return "debe 2 meses, pero falta la conexión con el portal (Supabase): apagar a mano";
  const { sitios, nota } = await sitiosDe(sb, d.website, d.correo);
  if (!sitios.length) return `debe ${meses} meses (${dinero(debe, sub.currency)}), pero ${nota}`;
  // Desde el 10 dic: 24 horas después del último aviso (cobros.ts,
  // ultimoAviso), si el aviso fue por una factura que sigue sin pagar. El cron
  // corre a la misma hora cada día: se deja un margen de 10 minutos para que la
  // revisión del día siguiente lo encuentre. Sin último aviso, los días de
  // gracia del sitio, como antes.
  const [avisoFactura, avisoSeg] = (sub.metadata?.judo_ultimo_aviso ?? "").split(":");
  const aviso = avisoFactura && pend.some((i) => i.id === avisoFactura) ? Number(avisoSeg) || 0 : 0;
  const gracia = Math.max(...sitios.map((s) => s.grace_days ?? GRACIA_POR_DEFECTO));
  const listo = aviso ? ahora >= aviso + DIA - 10 * 60 : ahora >= vence + gracia * DIA;
  if (!forzar && !listo) return null;
  if (!APAGAR_SITIOS) return `se apagaría ${sitios.map((s) => s.name).join(", ")} (modo prueba: APAGAR_SITIOS = false)`;

  const hecho: Apagado = { sitios: [], vercel: [], fecha: new Date().toISOString().slice(0, 10) };
  const partes: string[] = [];
  for (const s of sitios) {
    if (s.domain && limpio(s.domain).endsWith("judomarketing.net")) continue;
    if (s.status !== "deshabilitado") {
      const { error } = await sb.from("sites").update({ status: "deshabilitado" }).eq("id", s.id);
      if (error) {
        partes.push(`${s.name}: no se pudo marcar en el portal (${error.message})`);
        continue;
      }
      hecho.sitios.push(s.id);
    }
    if (s.domain && (await tieneKit(s.domain))) {
      partes.push(`${s.name}: apagado con el Kit (página «Temporarily out of service»)`);
    } else if (!process.env.VERCEL_TOKEN) {
      partes.push(`${s.name}: marcado en el portal, pero no tiene el Kit y falta VERCEL_TOKEN: <b>pausar a mano en Vercel</b>`);
    } else {
      const prj = await proyectoVercel(s);
      const r = prj ? await vercel(`/v1/projects/${prj}/pause`, "POST") : null;
      if (prj && r?.ok) {
        hecho.vercel.push(prj);
        partes.push(`${s.name}: proyecto de Vercel pausado`);
      } else {
        partes.push(`${s.name}: marcado en el portal, pero no se pudo pausar en Vercel (${prj ? `error ${r?.status}` : "no se encontró el proyecto"}): <b>pausar a mano</b>`);
      }
    }
    await auditar(sb, "site_disabled", s, { suscripcion: sub.id, debe, meses, vercel: hecho.vercel });
  }
  await st.subscriptions.update(sub.id, { metadata: { judo_sitio_apagado: JSON.stringify(hecho) } });
  await avisarPorTexto(`Judo: se apagó ${sitios.map((s) => s.domain || s.name).join(", ")} por impago (${meses} meses, ${dinero(debe, sub.currency)}). Se enciende solo cuando pague.`);
  await correoCliente(d.correo, d.nombre, true, { website: sitios.map((s) => s.domain || s.name).join(", "), monto: dinero(debe, sub.currency), enlace: ultima?.hosted_invoice_url ?? undefined }).catch(() => null);
  return `debe ${meses} meses (${dinero(debe, sub.currency)}, vencido el ${fecha(vence)}): ${partes.join("; ")}`;
}

/** Si la suscripción ya no debe nada y su website se apagó por impago, lo enciende. */
export async function encenderSiPago(st: Stripe, sub: Stripe.Subscription, d: { correo: string; nombre: string }, forzar = false): Promise<string | null> {
  const apagado = leerApagado(sub);
  if (!apagado) return null;
  if (!forzar) {
    const pend = await pendientesDe(st, sub.id);
    if (pend.some((i) => (i.amount_remaining ?? 0) > 0)) return null;
  }
  const sb = supa();
  if (!sb) return "pagó, pero falta la conexión con el portal (Supabase): encender a mano";
  const partes: string[] = [];
  const nombres: string[] = [];
  for (const id of apagado.sitios) {
    const { data } = await sb.from("sites").update({ status: "activo" }).eq("id", id).select("id,name,domain,status,vercel_project,grace_days");
    const s = (data?.[0] ?? null) as Sitio | null;
    if (!s) {
      partes.push(`sitio ${id}: no se pudo encender en el portal`);
      continue;
    }
    nombres.push(s.domain || s.name);
    await auditar(sb, "site_enabled", s, { suscripcion: sub.id });
    partes.push(`${s.name}: encendido en el portal`);
  }
  for (const prj of apagado.vercel) {
    const r = await vercel(`/v1/projects/${prj}/unpause`, "POST");
    partes.push(r.ok ? "proyecto de Vercel reanudado" : `no se pudo reanudar el proyecto de Vercel (error ${r.status}): <b>reanudar a mano</b>`);
  }
  await st.subscriptions.update(sub.id, { metadata: { judo_sitio_apagado: "" } });
  await correoCliente(d.correo, d.nombre, false, { website: nombres.join(", ") }).catch(() => null);
  return `pagó: ${partes.join("; ")}`;
}
