// «Aprobar y pagar» del Plan Citas (Junior, 22 dic 2026: «trabajamos primero,
// cobramos luego»). El cliente llega desde el enlace firmado del correo del
// borrador (página /citas/aprobar) y el botón manda este POST, que abre el
// Checkout de Stripe en modo suscripción: $60/mes y $20 una sola vez si no
// tiene dominio (src/lib/citas.ts, sesionAprobacion). Es un POST a propósito:
// los filtros de correo abren los enlaces solos, y un GET no debe abrir
// cobros. La firma (HMAC con CITAS_SECRET o LEADS_SECRET) prueba que el
// enlace lo mandamos nosotros; sesionAprobacion reusa la sesión abierta, así
// dos clics no abren dos suscripciones.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { firmaValida, sesionAprobacion, stripeCitas, supaCitas } from "@/lib/citas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { p?: string; t?: string; trampa?: unknown };
  if (typeof b.trampa === "string" && b.trampa) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("citas-aprobar", ipDe(req), 10, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (!firmaValida("aprobar", b.p, b.t)) return NextResponse.json({ error: "invalido" }, { status: 401 });

  const st = stripeCitas();
  const sb = supaCitas();
  if (!st || !sb) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const r = await sesionAprobacion(st, sb, b.p!, req.nextUrl.origin);
  if (r.ok) return "url" in r ? NextResponse.json({ url: r.url }) : NextResponse.json({ ok: true, ya: true });
  const estado = r.motivo === "no_existe" ? 404 : r.motivo === "error" ? 502 : 409;
  return NextResponse.json({ error: r.motivo }, { status: estado });
}
