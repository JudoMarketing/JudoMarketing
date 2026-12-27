import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { mandarTexto } from "@/lib/texto";
import { NEGOCIOS, limpiar, telefonoLegible, textoAviso, type Negocio } from "@/lib/aviso-persona";

/**
 * Un cliente de WhatsApp necesita a una persona: le llega un texto a Junior
 * (Junior, 23 dic 2026). Lo llama Juditos desde `escalar_a_humano`.
 * Contrato completo: docs/juditos-integracion.md.
 *
 *   POST  Authorization: Bearer JUDITOS_ADMIN_TOKEN
 *   { caso, negocio: "judo-marketing" | "delivery-rush", nombre?, telefono, resumen, orden? }
 *
 * `enviado: true` es lo único que permite decirle al cliente «ya avisé». El
 * teléfono que recibe NUNCA viene del pedido: es AVISO_PERSONA_SMS_A, en
 * Vercel. Así la ruta no sirve para mandarle textos a nadie más.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const HORA = 3_600_000;
const POR_HORA = 30;
// En memoria: frenan un reintento seguido o un ciclo. El «un aviso por caso»
// de verdad lo guarda Juditos en su base.
const recientes: number[] = [];
const casos = new Map<string, number>();

function autorizado(cabecera: string | null): boolean {
  const secreto = process.env.JUDITOS_ADMIN_TOKEN;
  if (!secreto || !cabecera?.startsWith("Bearer ")) return false;
  const a = Buffer.from(cabecera.slice(7)), b = Buffer.from(secreto);
  return a.length === b.length && timingSafeEqual(a, b);
}

const no = (motivo: string, status: number) => NextResponse.json({ enviado: false, motivo }, { status });

export async function POST(req: NextRequest) {
  if (!autorizado(req.headers.get("authorization"))) return no("no_autorizado", 401);

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return no("json_invalido", 400);
  const caso = limpiar(b.caso, 120);
  const telefono = telefonoLegible(b.telefono);
  const resumen = limpiar(b.resumen, 300);
  if (!caso) return no("falta_caso", 400);
  if (typeof b.negocio !== "string" || !Object.hasOwn(NEGOCIOS, b.negocio)) return no("negocio_invalido", 400);
  if (!telefono) return no("telefono_invalido", 400);
  if (!resumen) return no("falta_resumen", 400);

  const destino = process.env.AVISO_PERSONA_SMS_A;
  if (!destino) return no("sin_configurar", 501);

  const ahora = Date.now();
  for (const [k, t] of casos) if (ahora - t > 24 * HORA) casos.delete(k);
  if (casos.has(caso)) return NextResponse.json({ enviado: true, repetido: true });
  while (recientes.length && ahora - recientes[0] > HORA) recientes.shift();
  if (recientes.length >= POR_HORA) return no("demasiados_avisos", 429);
  recientes.push(ahora);

  const ok = await mandarTexto(destino, textoAviso({ negocio: b.negocio as Negocio, nombre: limpiar(b.nombre, 40), telefono, resumen, orden: limpiar(b.orden, 40) }));
  if (!ok) return no("texto_fallo", 502);
  casos.set(caso, ahora);
  return NextResponse.json({ enviado: true });
}
