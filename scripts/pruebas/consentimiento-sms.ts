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
// 5. El intake es público: su «sí» solo vale para cobros con el mismo
//    teléfono que el cliente tiene en Stripe; un «no» del intake sí apaga.
// No toca Twilio, Stripe ni Supabase de verdad: fetch está simulado.

import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

// Twilio de mentira (fetch simulado): mandarTexto cree que está configurado.
process.env.TWILIO_ACCOUNT_SID = "AC_prueba";
process.env.TWILIO_FROM = "+13050000000";
process.env.TWILIO_API_KEY = "SK_prueba";
process.env.TWILIO_API_SECRET = "prueba";
for (const k of ["SMTP_USER", "SMTP_PASS", "AVISO_SMS_A", "AVISO_SMS_CORREO", "STRIPE_SECRET_KEY"]) delete process.env[k];
// Supabase de mentira (también por el fetch simulado): la tabla sms_consents
// contesta lo que haya en `tabla`.
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase-falso.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "prueba";
let tabla: { consent: boolean; phone: string | null; created_at: string; source: string }[] = [];

const textos: { to: string; body: string }[] = [];
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (u.includes("supabase-falso.invalid/rest/v1/sms_consents")) {
    const filas = [...tabla].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return new Response(JSON.stringify(filas), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (u.includes("api.twilio.com")) {
    const p = new URLSearchParams(String(init?.body ?? ""));
    textos.push({ to: p.get("To") ?? "", body: p.get("Body") ?? "" });
    return new Response("{}", { status: 201 });
  }
  throw new Error(`fetch inesperado: ${u}`);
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
    const { st, inv, sub } = escenario({ sms_consent: "no", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199", sms_consent_source: "confirmar" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 0 && r.includes(c.SIN_CONSENTIMIENTO), "consentimiento en «no»: no sale texto");
  }
  {
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550100", sms_consent_source: "confirmar" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 1 && textos[0].to === "+13055550100", `con consentimiento y el mismo teléfono que Stripe: un texto (${textos[0]?.to})`);
    ok(r.includes("texto a +13055550100"), `el resumen lo dice: «${r}»`);
  }
  {
    // Regla 2 (Junior, 10 dic): el consentimiento vale para el teléfono que se marcó.
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550199", sms_consent_source: "confirmar" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    ok(textos.length === 0 && r.includes("el teléfono de Stripe (+13055550100) no es el que dio el consentimiento (+13055550199)"), `regla 2, Stripe con otro teléfono: no sale texto y el resumen lo dice: «${r}»`);
  }
  {
    textos.length = 0;
    const { st, inv, sub } = escenario({ sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: "+13055550100", sms_consent_source: "confirmar" });
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaNoche);
    ok(textos.length === 0 && r.includes(c.FUERA_DE_HORARIO), `a las 10 p.m.: no sale texto y el resumen lo dice: «${r}»`);
  }

  // 4. La tabla más nueva gana a Stripe
  const tablaFalsa = (filas: { consent: boolean; phone: string | null; created_at: string; source: string }[]) => {
    const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: filas, error: null }) };
    return { from: () => q } as unknown as SupabaseClient;
  };
  const conSi = (telefono: string) => ({ id: "cus_1", phone: "+13055550199", metadata: { sms_consent: "si", sms_consent_at: "2026-12-10T15:00:00Z", sms_consent_phone: telefono, sms_consent_source: "acepto" } }) as unknown as Stripe.Customer;
  const cliente = conSi("+13055550199");
  const e1 = await estadoConsentimiento(cliente, "cliente@ejemplo.com", tablaFalsa([{ consent: false, phone: null, created_at: "2026-12-11T15:00:00Z", source: "intake" }]));
  ok(!e1.si && /no coinciden/.test(e1.motivo), `regla 1: tabla «no» y Stripe «sí» → gana el «no» («${e1.motivo}»)`);
  const e1b = await estadoConsentimiento(cliente, "cliente@ejemplo.com", tablaFalsa([{ consent: false, phone: null, created_at: "2026-12-01T15:00:00Z", source: "acepto" }]));
  ok(!e1b.si && /no coinciden/.test(e1b.motivo), "regla 1: aunque el «no» de la tabla sea más viejo que el «sí» de Stripe, gana el «no»");
  const e1c = await estadoConsentimiento(cliente, "cliente@ejemplo.com", tablaFalsa([{ consent: true, phone: "+13055550177", created_at: "2026-12-10T15:00:00Z", source: "acepto" }]));
  ok(!e1c.si && /no coinciden/.test(e1c.motivo), "regla 1: los dos dicen «sí» pero con teléfonos distintos → no");
  const e1d = await estadoConsentimiento(cliente, "cliente@ejemplo.com", tablaFalsa([{ consent: true, phone: "(305) 555-0199", created_at: "2026-12-10T15:00:00Z", source: "acepto" }]));
  ok(e1d.si && e1d.telefono === "+13055550199", "tabla y Stripe coinciden (sí, mismo teléfono, el de la ficha) → se manda");
  const caida = { from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: null, error: new Error("caída") }) }) }) }) }) } as unknown as SupabaseClient;
  const e1e = await estadoConsentimiento(cliente, "cliente@ejemplo.com", caida);
  ok(!e1e.si, "si la tabla no contesta, no se puede comparar con Stripe → no se manda");
  const e2 = await estadoConsentimiento(null, "cliente@ejemplo.com", tablaFalsa([{ consent: true, phone: "(305) 555-0123", created_at: "2026-12-11T15:00:00Z", source: "confirmar" }]));
  ok(!e2.si && /no tiene teléfono/.test(e2.motivo), `regla 2: sin ficha de Stripe con teléfono no se manda («${e2.motivo}»)`);
  const e3 = await estadoConsentimiento(null, "nadie@ejemplo.com", tablaFalsa([]));
  ok(!e3.si && e3.desde === null, "sin ningún registro: no hay consentimiento");

  // 5. Intake contra cobros (la tabla por el Supabase de mentira; Stripe sin metadata).
  //    El teléfono del cliente en Stripe es +13055550100.
  const casosIntake: [string, typeof tabla, string | null][] = [
    ["intake «sí» con un teléfono distinto al de Stripe → no se manda", [{ consent: true, phone: "+13055550199", created_at: "2026-12-10T15:00:00Z", source: "intake" }], null],
    ["intake «sí» con el mismo teléfono que Stripe → se manda", [{ consent: true, phone: "(305) 555-0100", created_at: "2026-12-10T15:00:00Z", source: "intake" }], "+13055550100"],
    ["acepto «sí» con el teléfono de Stripe → se manda", [{ consent: true, phone: "+13055550100", created_at: "2026-12-10T15:00:00Z", source: "acepto" }], "+13055550100"],
    ["confirmar «sí» con el teléfono de Stripe → se manda", [{ consent: true, phone: "+13055550100", created_at: "2026-12-10T15:00:00Z", source: "confirmar" }], "+13055550100"],
    ["acepto «sí» con otro teléfono que el de Stripe → no se manda (regla 2)", [{ consent: true, phone: "+13055550177", created_at: "2026-12-10T15:00:00Z", source: "acepto" }], null],
    [
      "acepto «sí» y después un intake «sí» con otro teléfono → no cuenta el intake; sigue el de acepto",
      [
        { consent: true, phone: "+13055550100", created_at: "2026-12-09T15:00:00Z", source: "acepto" },
        { consent: true, phone: "+13055550199", created_at: "2026-12-10T15:00:00Z", source: "intake" },
      ],
      "+13055550100",
    ],
    [
      "acepto «sí» y después un intake «no» → apaga",
      [
        { consent: true, phone: "+13055550177", created_at: "2026-12-09T15:00:00Z", source: "acepto" },
        { consent: false, phone: null, created_at: "2026-12-10T15:00:00Z", source: "intake" },
      ],
      null,
    ],
  ];
  for (const [que, filas, esperado] of casosIntake) {
    tabla = filas;
    textos.length = 0;
    const { st, inv, sub } = escenario({});
    const r = await ultimoAviso(st, inv, sub, "ejemplo.com", diezDeLaManana);
    const bien = esperado ? textos.length === 1 && textos[0].to === esperado : textos.length === 0 && (r.includes(c.SIN_CONSENTIMIENTO) || r.includes("no es el que dio el consentimiento"));
    ok(bien, `${que} (${textos.map((t) => t.to).join(", ") || "sin texto"})`);
  }
  tabla = [];
  const { vale } = await import("../../src/lib/consentimiento-sms-servidor");
  ok(!vale({ consent: true, phone: "+13055550199", source: "intake" }, "+13055550100"), "a Stripe no se copia un intake «sí» con otro teléfono");
  ok(vale({ consent: true, phone: "3055550100", source: "intake" }, "+1 (305) 555-0100"), "a Stripe sí se copia un intake «sí» con el mismo teléfono (comparado en E.164)");
  ok(vale({ consent: false, phone: null, source: "intake" }, null), "un intake «no» siempre se copia (apaga)");

  console.log(fallos ? `\n${fallos} fallo(s)` : "\nTodo bien.");
  process.exit(fallos ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
