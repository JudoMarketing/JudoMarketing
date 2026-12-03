// Apagar o encender a mano el website de un cliente de Stripe (lo mismo que
// hace la revisión diaria, sin esperar la regla de los 2 meses).
//
//   curl -X POST -H "Authorization: Bearer $LEADS_SECRET" -H "Content-Type: application/json" \
//     -d '{"cliente":"cus_…","accion":"apagar"}' https://www.judomarketing.net/api/cobros/sitio
//
// «apagar» o «encender». Al cliente le llega su correo; a admin, la copia.

import { NextRequest, NextResponse } from "next/server";
import { autorizado } from "@/lib/leads";
import { ADMIN, fila, stripe, websitesPorCorreo } from "@/lib/cobros";
import { brandedEmail, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import { apagarSiDebe, encenderSiPago } from "@/lib/sitios";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!autorizado(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const st = stripe();
  if (!st) return NextResponse.json({ error: "Falta STRIPE_SECRET_KEY" }, { status: 501 });
  const body = (await req.json().catch(() => null)) as { cliente?: unknown; accion?: unknown } | null;
  const cliente = typeof body?.cliente === "string" && /^cus_[A-Za-z0-9]+$/.test(body.cliente) ? body.cliente : null;
  const accion = body?.accion === "apagar" || body?.accion === "encender" ? body.accion : null;
  if (!cliente || !accion) return NextResponse.json({ error: "Manda {cliente: \"cus_…\", accion: \"apagar\" | \"encender\"}" }, { status: 400 });

  const subs = await st.subscriptions.list({ customer: cliente, status: "all", limit: 10, expand: ["data.latest_invoice", "data.customer"] });
  const viva = subs.data.find((s) => ["active", "past_due", "unpaid", "incomplete", "trialing"].includes(s.status));
  if (!viva) return NextResponse.json({ error: "El cliente no tiene una suscripción viva" }, { status: 404 });
  const f = await fila(st, viva, await websitesPorCorreo().catch(() => new Map<string, string>()));
  const nombre = f.cliente.trim().split(/\s+/)[0] ?? "";
  const r =
    accion === "apagar"
      ? await apagarSiDebe(st, viva, { website: f.website, correo: f.correo, nombre }, Math.floor(Date.now() / 1000), true)
      : await encenderSiPago(st, viva, { correo: f.correo, nombre }, true);
  if (r && isEmailConfigured()) {
    await sendBrandedEmail(ADMIN, `Website ${accion === "apagar" ? "apagado" : "encendido"} a mano · ${f.cliente}`, brandedEmail({ title: `Website ${accion === "apagar" ? "apagado" : "encendido"}`, greeting: f.cliente, paragraphs: [r] }));
  }
  // La respuesta no trae datos del cliente: solo si se hizo.
  return NextResponse.json({ accion, hecho: Boolean(r), detalle: r ? "listo: el detalle va por correo a admin" : accion === "apagar" ? "ya estaba apagado" : "no estaba apagado por impago" });
}
