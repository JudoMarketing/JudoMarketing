// La revisión de las firmas pendientes: recuerda, mira si el correo rebotó y le
// avisa a Junior (src/lib/firmas-envio.ts; docs/FIRMAR.md).
//
// La llama el cron de Vercel (vercel.json, tres veces al día) con
// `Authorization: Bearer CRON_SECRET`; también vale LEADS_SECRET a mano.

import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { clienteDeServicio } from "@/lib/documentos";
import { revisarFirmas } from "@/lib/firmas-envio";
import { autorizado } from "@/lib/leads";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function esCron(cabecera: string | null): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !cabecera?.startsWith("Bearer ")) return false;
  const a = Buffer.from(cabecera.slice(7));
  const b = Buffer.from(secreto);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!esCron(auth) && !autorizado(auth)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const sb = clienteDeServicio();
  if (!sb) return NextResponse.json({ error: "Falta la base" }, { status: 503 });
  try {
    const r = await revisarFirmas(sb);
    if (r.errores.length) console.error("firmas: no salieron", r.errores.length);
    return NextResponse.json({ ok: true, ...r, errores: r.errores.length });
  } catch (e) {
    console.error("firmas: la revisión falló", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "La revisión falló" }, { status: 500 });
  }
}
