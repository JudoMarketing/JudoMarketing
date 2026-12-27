// Los expedientes que firman los clientes, desde el portal (docs/FIRMAR.md).
//
//   GET                       la lista (sin los textos ni la firma)
//   GET ?descargar=<id>       el PDF, armado de la copia guardada
//   POST { accion: "crear", locale, plan, precio, cuota, plazo, nota, empresa, correo? }
//        enlace para un cliente; con correo, se le manda y se le recuerda hasta que firme
//   POST { accion: "mandar", id, correo? }                 le escribe ahora; con correo nuevo, lo corrige
//   POST { accion: "pausar" | "reanudar", id }             los recordatorios
//   POST { accion: "activar", id, confirmo: true }         HIPAA: el BAA entra en vigor
//   POST { accion: "reenviar", id }                        manda otra vez la copia
//   POST { accion: "vistas", ids }                         ya las vio: salen del contador
//   POST { accion: "eliminar", id, confirmo? }             si está firmado, confirmo = nombre de la empresa
//
// Con la sesión del admin y sus políticas RLS. Desde un chat de Claude, con
// `Authorization: Bearer LEADS_SECRET`: solo ver la lista, crear, mandar, pausar
// y reanudar. Activar HIPAA, bajar PDF y borrar, solo Junior en el portal.

import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { clienteDeServicio } from "@/lib/documentos";
import { cambiarEnvio, correoValido, envioDe, envioNuevo, mandarParaFirmar } from "@/lib/firmas-envio";
import { autorizado } from "@/lib/leads";
import { BUCKET, TABLA, codigoFirma, enlaceFirma, enviarFirma, limpiarTerminos, nombrePdfFirma, pdfDeFirma, rutaPdfFirma, type FilaFirma } from "@/lib/firmar";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const COLUMNAS =
  "id, codigo, estado, locale, empresa, nombre, cargo, correo, telefono, website, hipaa, terminos, registro, firmado_at, baa_judo_at, baa_judo_por, pdf_path, correo_error, created_by, created_at";

type Admin = { supabase: SupabaseClient; uid: string | null; email: string };
/** Lo único que se puede hacer desde un chat, con LEADS_SECRET. */
const DESDE_CHAT = ["crear", "mandar", "pausar", "reanudar"];

async function comoAdmin(req: NextRequest): Promise<Admin | null> {
  const h = req.headers.get("authorization") || "";
  if (autorizado(h)) {
    const servicio = clienteDeServicio();
    return servicio ? { supabase: servicio, uid: null, email: "chat" } : null;
  }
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
    if (!admin.uid) return mal("Solo desde el portal", 403);
    const { data } = await supabase.from(TABLA).select("*").eq("id", id).maybeSingle();
    const f = data as FilaFirma | null;
    if (!f || !f.firmado_at) return mal("Ese expediente no está firmado", 404);
    const pdf = await pdfDeFirma(f);
    return new NextResponse(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombrePdfFirma(f)}"`, "Cache-Control": "private, no-store" },
    });
  }
  const leer = (columnas: string) => supabase.from(TABLA).select(columnas).order("created_at", { ascending: false }).limit(500);
  let { data, error } = await leer(`${COLUMNAS}, visto_at`);
  // Sin la migración 0035 no hay visto_at: la lista sale igual.
  if (error?.code === "42703") ({ data, error } = await leer(COLUMNAS));
  if (error) return deBase(error);
  return NextResponse.json({ firmas: data ?? [] });
}

export async function POST(req: NextRequest) {
  const admin = await comoAdmin(req);
  if (!admin) return mal("Solo para Administración", 403);
  const { supabase, uid, email } = admin;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!uid && !DESDE_CHAT.includes(String(b.accion))) return mal("Solo desde el portal", 403);

  if (b.accion === "crear") {
    const locale = b.locale === "en" ? "en" : "es";
    const terminos = limpiarTerminos({ plan: b.plan, precioMensual: b.precio, cuotaInicio: b.cuota, plazo: b.plazo, nota: b.nota });
    if (!terminos.plan || !terminos.precioMensual) return mal("Pon el plan y el precio mensual");
    const empresa = typeof b.empresa === "string" ? b.empresa.trim().slice(0, 160) : "";
    const correo = typeof b.correo === "string" ? b.correo.trim().toLowerCase() : "";
    if (correo && !correoValido(correo)) return mal("Ese correo no se ve bien");
    if (!uid && !correo) return mal("Falta el correo del cliente");
    const codigo = codigoFirma();
    const { data: nueva, error } = await supabase
      .from(TABLA)
      .insert({
        codigo,
        estado: "preparado",
        locale,
        terminos: { ...terminos, ...(correo ? { envio: envioNuevo(correo) } : {}) },
        empresa: empresa.length >= 2 ? empresa : null,
        correo: correo || null,
        created_by: uid,
      })
      .select("*")
      .single();
    if (error || !nueva) return deBase(error ?? { message: "No se guardó" });
    const enlace = enlaceFirma(locale, codigo);
    if (!correo) return NextResponse.json({ ok: true, enlace });
    const m = await mandarParaFirmar(supabase, nueva as FilaFirma);
    return NextResponse.json({ ok: m.ok, enlace, codigo, enviado: m.ok, error: m.ok ? undefined : `El enlace quedó creado, pero el correo no salió: ${m.error}` });
  }

  if (b.accion === "vistas") {
    const ids = Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === "string").slice(0, 200) : [];
    if (!ids.length) return NextResponse.json({ ok: true });
    const { error } = await supabase.from(TABLA).update({ visto_at: new Date().toISOString() }).in("id", ids).is("visto_at", null);
    return NextResponse.json({ ok: !error });
  }

  if (typeof b.id !== "string") return mal("Petición inválida");
  const { data } = await supabase.from(TABLA).select("*").eq("id", b.id).maybeSingle();
  const f = data as FilaFirma | null;
  if (!f) return mal("Ese expediente ya no existe", 404);

  if (b.accion === "eliminar") {
    // Lo firmado se borra solo si escribe el nombre de la empresa: es la única
    // copia que guarda el sitio.
    const firmado = f.estado === "firmado" || f.estado === "completo";
    const igual = (x: unknown) => String(x ?? "").trim().toLowerCase();
    if (firmado && igual(b.confirmo) !== igual(f.empresa)) return mal("El nombre no coincide. No se borró nada.", 409);
    const { data: borrada, error } = await supabase.from(TABLA).delete().eq("id", f.id).select("id");
    if (error) return /ya está firmado/.test(error.message) ? mal("Falta correr la migración 0035 en Supabase para poder borrar lo firmado.", 409) : deBase(error);
    if (!borrada?.length) return mal("No se borró", 500);
    if (f.pdf_path) await supabase.storage.from(BUCKET).remove([f.pdf_path]);
    return NextResponse.json({ ok: true });
  }

  if (b.accion === "mandar" || b.accion === "pausar" || b.accion === "reanudar") {
    if (f.estado !== "preparado" && f.estado !== "en_proceso") return mal("Ya está firmado", 409);
    const antes = envioDe(f);
    if (b.accion === "pausar") {
      if (!antes) return mal("Este no tiene recordatorios", 409);
      return (await cambiarEnvio(supabase, f, { ...antes, pausado: true })) ? NextResponse.json({ ok: true }) : mal("No se guardó", 500);
    }
    const correo = typeof b.correo === "string" && b.correo.trim() ? b.correo.trim().toLowerCase() : (antes?.correo ?? f.correo ?? "");
    if (!correoValido(correo)) return mal("Falta un correo válido");
    // Un correo distinto, o retomar uno parado, empieza la cuenta de nuevo.
    const sigue = antes && antes.correo === correo && b.accion === "mandar" && !antes.fallo && !antes.pausado;
    if (!(await cambiarEnvio(supabase, f, sigue ? antes : envioNuevo(correo)))) return mal("No se guardó", 500);
    const m = await mandarParaFirmar(supabase, f);
    return NextResponse.json({ ok: m.ok, enviado: m.ok, error: m.ok ? undefined : `El correo no salió: ${m.error}` });
  }

  if (b.accion === "activar") {
    if (!f.hipaa || f.estado !== "firmado") return mal("Este expediente no tiene HIPAA por activar", 409);
    if (b.confirmo !== true) return mal("Falta confirmar que el sitio ya está listo para HIPAA");
    const { data: d, error } = await supabase
      .from(TABLA)
      .update({ estado: "completo", baa_judo_at: new Date().toISOString(), baa_judo_por: email })
      .eq("id", f.id)
      .eq("estado", "firmado")
      .select("*")
      .maybeSingle();
    if (error) return deBase(error);
    if (!d) return mal("Ya estaba activado", 409);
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
