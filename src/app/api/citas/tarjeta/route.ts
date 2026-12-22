// Enlace viejo del Plan Citas: «Actualizar mi tarjeta» salía en el correo de
// «Tu tarjeta no pasó» del flujo anterior (tarjeta guardada al pedir). Desde
// el 22 dic 2026 no se guarda tarjeta: se paga en Stripe al aprobar. Si
// alguien abre un enlace de esos, lo llevamos a la página de aprobar y pagar
// de su pedido (la tarjeta la pone ahí, en Stripe). No abre nada solo.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { enlaceAprobar, firmaValida } from "@/lib/citas";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const locale = q.get("l") === "es" ? "es" : "en";
  const volver = `${req.nextUrl.origin}${locale === "es" ? "/es/citas" : "/booking-site"}`;
  if (await limitePorIp("citas-tarjeta", ipDe(req), 10, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const id = q.get("p");
  if (!firmaValida("tarjeta", id, q.get("t"))) return NextResponse.redirect(volver, 303);
  return NextResponse.redirect(enlaceAprobar(id!, locale, req.nextUrl.origin) ?? volver, 303);
}
