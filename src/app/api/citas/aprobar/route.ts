// El cliente aprueba su borrador desde el enlace firmado del correo
// (página /citas/aprobar, botón «Aprobar y publicar»). Es un POST a
// propósito: los filtros de correo abren los enlaces solos, y un GET no puede
// cobrar. La firma (HMAC con CITAS_SECRET o LEADS_SECRET) prueba que el
// enlace lo mandamos nosotros; el candado de aprobarPedido evita dos cobros.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { aprobarPedido, firmaValida, stripeCitas, supaCitas } from "@/lib/citas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { p?: string; t?: string; trampa?: unknown };
  if (typeof b.trampa === "string" && b.trampa) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("citas-aprobar", ipDe(req), 10, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (!firmaValida("aprobar", b.p, b.t)) return NextResponse.json({ error: "invalido" }, { status: 401 });

  const st = stripeCitas();
  const sb = supaCitas();
  if (!st || !sb) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const r = await aprobarPedido(st, sb, b.p!, "cliente", req.nextUrl.origin);
  if (r.ok) return NextResponse.json({ ok: true, ya: Boolean(r.ya) });
  const estado = r.motivo === "no_existe" ? 404 : r.motivo === "tarjeta" ? 402 : r.motivo === "error" ? 502 : 409;
  return NextResponse.json({ error: r.motivo }, { status: estado });
}
