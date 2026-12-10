// Prueba del consentimiento de SMS (docs/SMS-CONSENTIMIENTO.md):
//   npx tsx scripts/pruebas/consentimiento-sms.ts
//
// 1. El texto de la casilla es el registrado en Twilio, palabra por palabra,
//    y la casilla lo dibuja entero.
// 2. La regla de horario (8:00 sí, 20:59 sí, 21:00 no, 7:59 no; en EST y EDT).
// 3. cobros.ts (ultimoAviso) con un Stripe simulado: sin consentimiento no
//    manda texto; con consentimiento lo manda al teléfono de la casilla;
//    fuera de horario no lo manda.
// 4. Si la tabla tiene un registro más nuevo que Stripe, gana la tabla.
// No toca Twilio, Stripe ni Supabase de verdad: fetch está simulado.

import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

// Twilio de mentira (fetch simulado): mandarTexto cree que está configurado.
process.env.TWILIO_ACCOUNT_SID = "AC_prueba";
process.env.TWILIO_FROM = "+13050000000";
process.env.TWILIO_API_KEY = "SK_prueba";
process.env.TWILIO_API_SECRET = "prueba";
for (const k of ["SMTP_USER", "SMTP_PASS", "AVISO_SMS_A", "AVISO_SMS_CORREO", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]) delete process.env[k];

const textos: { to: string; body: string }[] = [];
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  if (String(url).includes("api.twilio.com")) {
    const p = new URLSearchParams(String(init?.body ?? ""));
    textos.push({ to: p.get("To") ?? "", body: p.get("Body") ?? "" });
    return new Response("{}", { status: 201 });
  }
  throw new Error(`fetch inesperado: ${url}`);
}) as typeof fetch;

let fallos = 0;
function ok(cond: boolean, que: string) {
  console.log(`${cond ? "✓" : "✗"} ${que}`);
  if (!cond) fallos++;
}

const BRIEF_EN =
  "Text me about my account (optional). I agree to receive text messages (SMS) from Judo Marketing about my account: new orders, bookings or leads from my website, service status notices and billing reminders. Message frequency varies. Msg & data rates may apply. Reply STOP to cancel, HELP for help. Consent is not required to buy or use any Judo Marketing service. See our Privacy Policy and Terms.";
const BRIEF_ES =
  "Envíenme mensajes de texto sobre mi cuenta (opcional). Acepto recibir mensajes de texto (SMS) de Judo Marketing sobre mi cuenta: pedidos, citas o contactos nuevos de mi sitio, avisos del estado del servicio y recordatorios de facturación. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar, HELP para ayuda. El consentimiento no es requisito para comprar ni usar ningún servicio de Judo Marketing. Consulta nuestra Política de Privacidad y Términos.";

async function main() {
  const c = await import("../../src/lib/consentimiento-sms");
  const { ultimoAviso } = await import("../../src/lib/cobros");
  const { estadoConsentimiento } = await import("../../src/lib/consentimiento-sms-servidor");

  // 1. El texto
  ok(c.TEXTO_SMS.en === BRIEF_EN, "texto en inglés idéntico al registrado");
  ok(c.TEXTO_SMS.es === BRIEF_ES, "texto en español idéntico al registrado");
  for (const l of ["en", "es"] as const) {
    const { titulo, resto } = c.partesTextoSms(l);
    ok(`${titulo} ${resto.map((r) => r.texto).join("")}` === c.TEXTO_SMS[l], `[${l}] la casilla dibuja el texto entero, sin cambiar nada`);
    ok(resto.filter((r) => r.enlace).length === 2, `[${l}] dos enlaces (privacidad y términos): ${resto.filter((r) => r.enlace).map((r) => r.texto).join(", ")}`);
  }
  ok(c.MANDAR_CONFIRMACION_SMS === false, "SMS de confirmación apagado");
  ok(/Reply STOP to cancel, HELP for help/.test(c.TEXTO_CONFIRMACION_SMS.en) && /Responde STOP para cancelar, HELP para ayuda/.test(c.TEXTO_CONFIRMACION_SMS.es), "la confirmación dice STOP y HELP en los dos idiomas");

  // 2. Horario (EST: enero, UTC-5; EDT: julio, UTC-4)
  const casos: [string, string, boolean][] = [
    ["EST 8:00", "2027-01-15T13:00:00Z", true],
    ["EST 20:59", "2027-01-16T01:59:00Z", true],
    ["EST 21:00", "2027-01-16T02:00:00Z", false],
    ["EST 7:59", "2027-01-15T12:59:00Z", false],
    ["EDT 8:00", "2026-07-15T12:00:00Z", true],
    ["EDT 20:59", "2026-07-16T00:59:00Z", true],
    ["EDT 21:00", "2026-07-16T01:00:00Z", false],
    ["EDT 7:59", "2026-07-15T11:59:00Z", false],
    ["EST medianoche", "2027-01-15T05:00:00Z", false],
  ];
  for (const [que, iso, esperado] of casos) {
    const h = c.horaEnFlorida(new Date(iso));
    ok(c.horarioPermitidoSms(new Date(iso)) === esperado, `${que} (${h.hora}:${String(h.minuto).padStart(2, "0")} en Florida) → ${esperado ? "sí" : "no"}`);
  }

  // 3. cobros.ts con un Stripe simulado
  const ahora = Math.floor(Date.now() / 1000);
  function escenario(metadata: Record<string, string>) {
    const cliente = { id: "cus_1", object: "customer", email: "cliente@ejemplo.com", name: "Ana Cliente", phone: "+13055550100", preferred_locales: ["es"], metadata } as unknown as Stripe.Customer;
    const inv = {
      id: "in_1",
      customer: "cus_1",
      customer_email: "cliente@ejemplo.com",
      customer_name: "Ana Cliente",
      customer_phone: "+13055550100",
      hosted_invoice_url: "https://invoice.stripe.com/i/prueba",
      amount_remaining: 6000,
      currency: "usd",
      created: ahora,
      lines: { data: [{ period: { start: ahora - 30 * 86400, end: ahora } }, { period: { start: ahora, end: ahora + 30 * 86400 } }] },
      metadata: {},
    } as unknown as Stripe.Invoice;
    const sub = { id: "sub_1", currency: "usd", metadata: {}, items: { data: [] } } as unknown as Stripe.Subscription;
    const st = {
      invoices: {
        list: (p: { status: string }) => (p.status === "open" ? [inv] : []),
        update: async () => inv,
      },
      customers: { retrieve: async () => cliente },
      subscriptions: { update: async () => sub },
    } as unknown as Stripe;
    return { st, inv, sub };
  }
  const diezDeLaManana = new Date("2026-12-11T15:00:00Z"); // 10:00 a.m. EST
  const diezDeLaNoche = new Date("2026-12-12T03:00:00Z"); // 10:00 p.m. EST

  {
    textos.length = 0;
    const { st, inv, sub } = escenario({});
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 0, "sin consentimiento (aunque Stripe tenga teléfono): no sale ningún texto");
    ok(r.includes("sin consentimiento de SMS: no se mandó texto"), `el resumen lo dice: «${r}»`);
  }
  {
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "no", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 0 && r.includes(c.SIN_CONSENTIMIENTO), "consentimiento en «no»: no sale texto");
  }
  {
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 1 && textos[0].to === "+13055550199", `con consentimiento: un texto al teléfono de la casilla, no al de Stripe (${textos[0]?.to})`);
    ok(r.includes("texto a +13055550199"), `el resumen lo dice: «${r}»`);
  }
  {
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaNoche);
    ok(textos.length === 0 && r.includes(c.FUERA_DE_HORARIO), `a las 10 p.m.: no sale texto y el resumen lo dice: «${r}»`);
  }

  // 4. La tabla más nueva gana a Stripe
  const tablaFalsa = (filas: { consent: boolean; phone: string | null; created_at: string }[]) => {
    const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: filas, error: null }) };
    return { from: () => q } as unknown as SupabaseClient;
  };
  const cliente = { id: "cus_1", metadata: { sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199" } } as unknown as Stripe.Customer;
  const e1 = await estadoConsentimiento(cliente, "cliente@ejemplo.com", tablaFalsa([{ consent: false, phone: null, created_at: "2026-12-11T15:00:00Z" }]));
  ok(!e1.si && e1.desde === "tabla", "un «no» más nuevo en la tabla gana al «sí» de Stripe");
  const e2 = await estadoConsentimiento(null, "cliente@ejemplo.com", tablaFalsa([{ consent: true, phone: "(305) 555-0123", created_at: "2026-12-11T15:00:00Z" }]));
  ok(e2.si && e2.telefono === "+13055550123", "sin cliente en Stripe, vale la tabla por correo");
  const e3 = await estadoConsentimiento(null, "nadie@ejemplo.com", tablaFalsa([]));
  ok(!e3.si && e3.desde === null, "sin ningún registro: no hay consentimiento");

  console.log(fallos ? `\n${fallos} fallo(s)` : "\nTodo bien.");
  process.exit(fallos ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
