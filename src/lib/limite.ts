// Límite por IP compartido entre todas las instancias del sitio.
//
// En Vercel cada instancia tiene su propia memoria: un Map por IP deja pasar
// tantos golpes como instancias haya. Este límite cuenta en la base (tabla
// `limites`, migración 0029) y, si la base no contesta o la migración todavía
// no está aplicada, cae al conteo en memoria de antes. Nunca bloquea a nadie
// por un error nuestro. (CEREBRO, sección 9, ataques 6 y 18.)

import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const memoria = new Map<string, number[]>();
let cliente: SupabaseClient | null | undefined;
let avisoDado = false;

function base(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cliente = url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
  return cliente;
}

/** La IP del visitante según Vercel. */
export function ipDe(req: NextRequest): string {
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "desconocida"
  );
}

function enMemoria(clave: string, tope: number, ventanaSeg: number): boolean {
  const ahora = Date.now();
  const recientes = (memoria.get(clave) ?? []).filter((t) => ahora - t < ventanaSeg * 1000);
  recientes.push(ahora);
  if (memoria.size > 5000) memoria.clear();
  memoria.set(clave, recientes);
  return recientes.length > tope;
}

/**
 * Cuenta un golpe de `ip` en `grupo` y dice si ya pasó el tope dentro de la
 * ventana. La IP se guarda resumida (hash), nunca tal cual.
 */
export async function limitePorIp(grupo: string, ip: string, tope: number, ventanaSeg: number): Promise<boolean> {
  const clave = `${grupo}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
  const enLocal = enMemoria(clave, tope, ventanaSeg);
  const supabase = base();
  if (!supabase) return enLocal;
  try {
    const { data, error } = await supabase.rpc("limite_golpe", { p_clave: clave, p_ventana: ventanaSeg });
    if (error || typeof data !== "number") throw error ?? new Error("sin conteo");
    return data > tope || enLocal;
  } catch (e) {
    if (!avisoDado) {
      avisoDado = true;
      console.error("limite: la base no contó el golpe; uso el conteo en memoria.", e instanceof Error ? e.message : e);
    }
    return enLocal;
  }
}
