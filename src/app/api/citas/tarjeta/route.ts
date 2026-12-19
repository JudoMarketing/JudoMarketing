// Cambiar la tarjeta de un pedido del Plan Citas cuando la suya no pasó al
// aprobar. El enlace va firmado en el correo «Tu tarjeta no pasó»: abre una
// sesión de Checkout en modo setup (hoy no se cobra nada) para el mismo
// cliente de Stripe y vuelve a la página de aprobar. Si un filtro de correo
// abre el enlace solo, lo único que pasa es que se crea una sesión que nadie
// usa.

import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { firmaValida, leerPedido, sesionTarjeta, stripeCitas, supaCitas } from "@/lib/citas";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const locale = q.get("l") === "es" ? "es" : "en";
  const volver = `${req.nextUrl.origin}${locale === "es" ? "/es/citas" : "/booking-site"}`;
  if (await limitePorIp("citas-tarjeta", ipDe(req), 10, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const id = q.get("p");
  if (!firmaValida("tarjeta", id, q.get("t"))) return NextResponse.json({ error: "invalido" }, { status: 401 });

  const st = stripeCitas();
  const sb = supaCitas();
  if (!st || !sb) return NextResponse.redirect(volver, 303);
  const p = await leerPedido(sb, id!);
  if (!p || !p.stripe_customer) return NextResponse.redirect(volver, 303);
  try {
    return NextResponse.redirect(await sesionTarjeta(st, p, req.nextUrl.origin, locale), 303);
  } catch (e) {
    console.error("citas/tarjeta: Stripe", e instanceof Error ? e.message : e);
    return NextResponse.redirect(volver, 303);
  }
}
