// Los expedientes que firman los clientes, desde el portal (docs/FIRMAR.md).
//
//   GET                       la lista (sin los textos ni la firma)
//   GET ?descargar=<id>       el PDF, armado de la copia guardada
//   POST { accion: "crear", locale, plan, precio, cuota, plazo, nota, empresa }   enlace con plan y precio
//   POST { accion: "contrafirmar", id, confirmo: true }    firma el BAA por Judo Marketing
//   POST { accion: "reenviar", id }                        manda otra vez la copia
//   POST { accion: "eliminar", id }                        solo lo que no está firmado
//
// Todo con la sesión del admin y sus políticas RLS, sin la llave de servicio.

import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { BUCKET, TABLA, codigoFirma, enlaceFirma, enviarFirma, limpiarTerminos, nombrePdfFirma, pdfDeFirma, rutaPdfFirma, type FilaFirma } from "@/lib/firmar";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const COLUMNAS =
  "id, codigo, estado, locale, empresa, nombre, cargo, correo, telefono, website, hipaa, terminos, registro, firmado_at, baa_judo_at, baa_judo_por, pdf_path, correo_error, created_by, created_at";

async function comoAdmin(req: NextRequest): Promise<{ supabase: SupabaseClient; uid: string; email: string } | null> {
  const h = req.headers.get("authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) return null;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return null;
  const { data: prof } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  return prof?.role === "admin" ? { supabase, uid: data.user.id, email: data.user.email ?? "" } : null;
}

const mal = (texto: string, status = 400) => NextResponse.json({ error: texto }, { status });
const deBase = (e: { code?: string; message: string }) =>
  mal(e.code === "42P01" || e.code === "PGRST205" ? "Falta correr la migración 0034 (tabla firmas_clientes) en Supabase." : e.message, 500);

export async function GET(req: NextRequest) {
  const admin = await comoAdmin(req);
  if (!admin) return mal("Solo para Administración", 403);
  const { supabase } = admin;
  const id = req.nextUrl.searchParams.get("descargar");
  if (id) {
    const { data } = await supabase.from(TABLA).select("*").eq("id", id).maybeSingle();
    const f = data as FilaFirma | null;
    if (!f || !f.firmado_at) return mal("Ese expediente no está firmado", 404);
    const pdf = await pdfDeFirma(f);
    return new NextResponse(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombrePdfFirma(f)}"`, "Cache-Control": "private, no-store" },
    });
  }
  const { data, error } = await supabase.from(TABLA).select(COLUMNAS).order("created_at", { ascending: false }).limit(500);
  if (error) return deBase(error);
  return NextResponse.json({ firmas: data ?? [] });
}

export async function POST(req: NextRequest) {
  const admin = await comoAdmin(req);
  if (!admin) return mal("Solo para Administración", 403);
  const { supabase, uid, email } = admin;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (b.accion === "crear") {
    const locale = b.locale === "en" ? "en" : "es";
    const terminos = limpiarTerminos({ plan: b.plan, precioMensual: b.precio, cuotaInicio: b.cuota, plazo: b.plazo, nota: b.nota });
    if (!terminos.plan || !terminos.precioMensual) return mal("Pon el plan y el precio mensual");
    const empresa = typeof b.empresa === "string" ? b.empresa.trim().slice(0, 160) : "";
    const codigo = codigoFirma();
    const { error } = await supabase
      .from(TABLA)
      .insert({ codigo, estado: "preparado", locale, terminos, empresa: empresa.length >= 2 ? empresa : null, created_by: uid });
    if (error) return deBase(error);
    return NextResponse.json({ ok: true, enlace: enlaceFirma(locale, codigo) });
  }

  if (typeof b.id !== "string") return mal("Petición inválida");
  const { data } = await supabase.from(TABLA).select("*").eq("id", b.id).maybeSingle();
  const f = data as FilaFirma | null;
  if (!f) return mal("Ese expediente ya no existe", 404);

  if (b.accion === "eliminar") {
    if (f.estado === "firmado" || f.estado === "completo") return mal("Ya está firmado y no se borra. Si hace falta anularlo, se hace por escrito.", 409);
    const { error } = await supabase.from(TABLA).delete().eq("id", f.id);
    return error ? deBase(error) : NextResponse.json({ ok: true });
  }

  if (b.accion === "contrafirmar") {
    if (!f.hipaa || f.estado !== "firmado") return mal("Este expediente no tiene un BAA pendiente", 409);
    if (b.confirmo !== true) return mal("Falta confirmar que el sitio ya está listo para HIPAA");
    const { data: d, error } = await supabase
      .from(TABLA)
      .update({ estado: "completo", baa_judo_at: new Date().toISOString(), baa_judo_por: email })
      .eq("id", f.id)
      .eq("estado", "firmado")
      .select("*")
      .maybeSingle();
    if (error) return deBase(error);
    if (!d) return mal("Ya estaba contrafirmado", 409);
    return entregar(supabase, d as FilaFirma, "baa");
  }

  if (b.accion === "reenviar") {
    if (!f.firmado_at) return mal("Todavía no está firmado", 409);
    return entregar(supabase, f, f.baa_judo_at ? "baa" : "firmado");
  }
  return mal("Petición inválida");
}

/** Rehace el PDF, lo guarda y manda la copia. */
async function entregar(supabase: SupabaseClient, f: FilaFirma, motivo: "firmado" | "baa") {
  const pdf = await pdfDeFirma(f);
  const ruta = rutaPdfFirma(f);
  const subida = await supabase.storage.from(BUCKET).upload(ruta, pdf, { contentType: "application/pdf", upsert: true });
  const fallo = await enviarFirma(f, pdf, motivo);
  await supabase.from(TABLA).update({ correo_error: fallo, ...(subida.error ? {} : { pdf_path: ruta }) }).eq("id", f.id);
  return NextResponse.json({ ok: !fallo, error: fallo ? `El correo no salió: ${fallo}` : undefined });
}
