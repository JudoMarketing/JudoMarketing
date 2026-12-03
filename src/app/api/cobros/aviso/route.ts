// El aviso de pago rechazado, a pedido (Junior, 3 de diciembre de 2026).
// Al cliente, en español: su pago fue rechazado, se suma al próximo cobro y,
// si ese tampoco pasa, su website se desactiva hasta resolverlo. Con el botón
// para pagar en Stripe y otro de WhatsApp. Una sola vez por factura; copia
// oculta a admin.
//
//   curl -X POST -H "Authorization: Bearer $LEADS_SECRET" -H "Content-Type: application/json" \
//     -d '{"clientes":["cus_…"]}' https://www.judomarketing.net/api/cobros/aviso
//
// La respuesta no trae datos de los clientes: solo qué pasó con cada id.

import { NextRequest, NextResponse } from "next/server";
import { autorizado } from "@/lib/leads";
import { avisarRechazo, stripe } from "@/lib/cobros";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!autorizado(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const st = stripe();
  if (!st) return NextResponse.json({ error: "Falta STRIPE_SECRET_KEY" }, { status: 501 });
  const body = (await req.json().catch(() => null)) as { clientes?: unknown } | null;
  const clientes = Array.isArray(body?.clientes) ? body!.clientes.filter((c): c is string => typeof c === "string" && /^cus_[A-Za-z0-9]+$/.test(c)) : [];
  if (!clientes.length || clientes.length > 10) {
    return NextResponse.json({ error: "Manda de 1 a 10 ids de cliente de Stripe (cus_…)" }, { status: 400 });
  }
  const resultados: Record<string, string> = {};
  for (const c of clientes) {
    resultados[c] = await avisarRechazo(st, c).catch((e) => `no se pudo: ${(e as Error).message}`);
  }
  return NextResponse.json({ resultados });
}
