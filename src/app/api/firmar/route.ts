// El cliente lee, acepta y firma sus documentos (docs/FIRMAR.md).
//
//   POST { accion: "empezar", c?, locale, empresa, nombre, cargo, correo, telefono, website, hipaa, autorizado, electronico }
//        → { codigo, clave, docs, firmados }
//   POST { accion: "retomar", codigo, clave }            → lo mismo, donde iba
//   POST { accion: "firmar", codigo, clave, doc, huella, firma? }
//        → { firmados } y, con el último, { fin: true, correoOk, baaPendiente }
//   POST { accion: "descargar", codigo, clave }          → { url } (1 hora)
//   POST { accion: "abierto", c }                        anota que abrió el enlace que se le mandó
//   GET  ?doc=contrato&locale=es&hipaa=0&c=…             el texto de un documento, para leerlo antes
//
// El cliente no tiene cuenta: el servidor actúa con la llave de servicio. La
// `clave` nace al empezar, vive en el navegador de quien firma y en la base
// solo está su resumen: con el código a secas nadie ve ni sigue una firma
// ajena. Las horas las pone el servidor. Los documentos se firman en orden, y
// solo si la huella es la del texto que se guardó al empezar.

import { NextRequest, NextResponse } from "next/server";
import { FIRMANTE_PAQUETE, paquete, type Idioma } from "@/content/firmar";
import { clienteDeServicio } from "@/lib/documentos";
import { cambiarEnvio, envioDe, esPreparado } from "@/lib/firmas-envio";
import { ipDe, limitePorIp } from "@/lib/limite";
import {
  BUCKET,
  TABLA,
  claveNueva,
  claveVale,
  codigoFirma,
  conHuella,
  enviarFirma,
  esCodigo,
  limpiarTerminos,
  nombrePdfFirma,
  pdfDeFirma,
  pngDeFirma,
  resumirClave,
  rutaPdfFirma,
  type FilaFirma,
  type RegistroDoc,
} from "@/lib/firmar";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Servicio = NonNullable<ReturnType<typeof clienteDeServicio>>;
const error = (codigo: string, status: number) => NextResponse.json({ error: codigo }, { status });

/** Una línea de texto: sin saltos ni caracteres de control, con tope. */
const linea = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Lo que ve el navegador: los documentos y cuáles van firmados. Nada más. */
const vista = (f: FilaFirma) => ({
  codigo: f.codigo,
  correo: f.correo,
  // Judo Marketing firma al emitir los documentos.
  judo: { ...FIRMANTE_PAQUETE, cuando: f.consentimiento_at },
  docs: f.documentos,
  firmados: f.registro.filter((r) => r.firmado_at).map((r) => ({ id: r.id, cuando: r.firmado_at })),
});

export async function POST(req: NextRequest) {
  const ip = ipDe(req);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const sb = clienteDeServicio();
  if (!sb) return error("noDisponible", 503);

  if (b.accion === "empezar") return empezar(req, sb, ip, b);
  if (b.accion === "abierto") return abierto(sb, ip, b);

  if (await limitePorIp("firmar", ip, 40, 600)) return error("limite", 429);
  const codigo = String(b.codigo ?? "").toUpperCase();
  if (!esCodigo(codigo)) return error("vencida", 400);
  const { data } = await sb.from(TABLA).select("*").eq("codigo", codigo).maybeSingle();
  const fila = data as FilaFirma | null;
  if (!fila || !claveVale(b.clave, fila.clave_hash)) return error("vencida", 404);

  if (b.accion === "retomar") {
    if (fila.estado !== "en_proceso") return error("vencida", 409);
    return NextResponse.json({ ok: true, ...vista(fila) });
  }

  if (b.accion === "descargar") {
    if (!fila.pdf_path) return error("red", 404);
    const { data: u } = await sb.storage.from(BUCKET).createSignedUrl(fila.pdf_path, 3600, { download: nombrePdfFirma(fila) });
    return u ? NextResponse.json({ url: u.signedUrl }) : error("red", 500);
  }

  if (b.accion === "firmar") return firmar(sb, fila, b);
  return error("falta", 400);
}

/** El texto de un documento, para leerlo antes de poner los datos. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (await limitePorIp("firmar-leer", ipDe(req), 60, 600)) return error("limite", 429);
  const es = q.get("locale") === "es";
  const codigo = String(q.get("c") ?? "").toUpperCase();
  let terminos = limpiarTerminos(null);
  let empresa: string | null = null;
  if (esCodigo(codigo)) {
    const { data } = (await clienteDeServicio()?.from(TABLA).select("empresa, terminos, estado").eq("codigo", codigo).maybeSingle()) ?? { data: null };
    if (data?.estado === "preparado") {
      terminos = limpiarTerminos(data.terminos);
      empresa = data.empresa;
    }
  }
  const doc = paquete(es ? "es" : "en", {
    codigo: es ? "se asigna al empezar" : "assigned when you start",
    empresa: empresa ?? (es ? "[tu empresa]" : "[your company]"),
    nombre: es ? "[tu nombre]" : "[your name]",
    cargo: es ? "[tu cargo]" : "[your title]",
    correo: es ? "[tu correo]" : "[your email]",
    telefono: null,
    website: null,
    hipaa: q.get("hipaa") === "1" || q.get("doc") === "baa",
    terminos,
  }).find((d) => d.id === q.get("doc"));
  return doc ? NextResponse.json({ doc }) : error("falta", 404);
}

/** Abrió el enlace que se le mandó: sabemos que el correo llegó. */
async function abierto(sb: Servicio, ip: string, b: Record<string, unknown>) {
  if (await limitePorIp("firmar-abierto", ip, 30, 600)) return error("limite", 429);
  const codigo = String(b.c ?? "").toUpperCase();
  if (!esCodigo(codigo)) return error("falta", 400);
  const { data } = await sb.from(TABLA).select("*").eq("codigo", codigo).maybeSingle();
  const e = data ? envioDe(data) : null;
  if (e && !e.abierto_at) await cambiarEnvio(sb, data as FilaFirma, { ...e, abierto_at: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}

async function empezar(req: NextRequest, sb: Servicio, ip: string, b: Record<string, unknown>) {
  // La trampa para robots: un campo que una persona no ve.
  if (typeof b.trampa === "string" && b.trampa.trim()) return error("falta", 400);
  if (await limitePorIp("firmar-empezar", ip, 8, 600)) return error("limite", 429);

  const locale: Idioma = b.locale === "es" ? "es" : "en";
  const empresa = linea(b.empresa, 160);
  const nombre = linea(b.nombre, 120);
  const cargo = linea(b.cargo, 80);
  const correo = linea(b.correo, 160).toLowerCase();
  const telefono = linea(b.telefono, 40) || null;
  const website = linea(b.website, 160) || null;
  if (empresa.length < 2 || nombre.length < 3 || cargo.length < 2 || typeof b.hipaa !== "boolean" || b.autorizado !== true || b.electronico !== true) return error("falta", 400);
  if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]{2,}$/.test(correo)) return error("correo", 400);

  // Un enlace que Junior preparó trae su código, con el plan y el precio.
  const preparado = b.c ? String(b.c).toUpperCase() : null;
  let terminos = limpiarTerminos(null);
  if (preparado) {
    if (!esCodigo(preparado)) return error("vencida", 400);
    const { data } = await sb.from(TABLA).select("estado, terminos, created_by").eq("codigo", preparado).maybeSingle();
    if (!data || !esPreparado(data) || !["preparado", "en_proceso"].includes(data.estado)) return error("vencida", 409);
    terminos = limpiarTerminos(data.terminos);
  }

  const codigo = preparado ?? codigoFirma();
  const clave = claveNueva();
  const ahora = new Date().toISOString();
  const documentos = paquete(locale, { codigo, empresa, nombre, cargo, correo, telefono, website, hipaa: b.hipaa, terminos }).map(conHuella);
  const registro: RegistroDoc[] = documentos.slice(0, 1).map((d) => ({ id: d.id, abierto_at: ahora, firmado_at: null }));
  const valores = {
    estado: "en_proceso",
    locale,
    empresa,
    nombre,
    cargo,
    correo,
    telefono,
    website,
    hipaa: b.hipaa,
    documentos,
    registro,
    firma_png: null,
    clave_hash: resumirClave(clave),
    consentimiento_at: ahora,
    ip,
    navegador: (req.headers.get("user-agent") ?? "").slice(0, 300),
  };
  const { data, error: e } = preparado
    ? await sb.from(TABLA).update(valores).eq("codigo", codigo).in("estado", ["preparado", "en_proceso"]).select("*").maybeSingle()
    : await sb.from(TABLA).insert({ codigo, terminos, ...valores }).select("*").single();
  if (e || !data) {
    console.error("firmar: no se pudo empezar", e?.message ?? "sin fila");
    return error("noDisponible", 503);
  }
  return NextResponse.json({ ok: true, clave, ...vista(data as FilaFirma) });
}

async function firmar(sb: Servicio, fila: FilaFirma, b: Record<string, unknown>) {
  if (fila.estado !== "en_proceso") return error("vencida", 409);
  // En orden: el siguiente sin firmar, con la misma huella que se guardó.
  const n = fila.registro.filter((r) => r.firmado_at).length;
  const doc = fila.documentos[n];
  if (!doc || b.doc !== doc.id || b.huella !== doc.huella || b.leido !== true) return error("falta", 400);

  let firma = fila.firma_png;
  if (b.firma !== undefined && b.firma !== null) {
    // La firma es la misma en todo el expediente: se puede cambiar solo antes
    // de firmar el primer documento.
    if (n > 0) return error("firma", 400);
    if (!pngDeFirma(b.firma)) return error("firma", 400);
    firma = b.firma as string;
  }
  if (!firma) return error("firma", 400);

  const ahora = new Date().toISOString();
  const registro = fila.registro.map((r) => (r.id === doc.id ? { ...r, firmado_at: ahora } : r));
  const siguiente = fila.documentos[n + 1];
  if (siguiente) {
    const { data } = await sb
      .from(TABLA)
      .update({ firma_png: firma, registro: [...registro, { id: siguiente.id, abierto_at: ahora, firmado_at: null }] })
      .eq("id", fila.id)
      .eq("estado", "en_proceso")
      .eq("clave_hash", fila.clave_hash ?? "")
      .select("*")
      .maybeSingle();
    if (!data) return error("red", 503);
    return NextResponse.json({ ok: true, ...vista(data as FilaFirma) });
  }

  // El último. Primero se arma el PDF: si la firma no sirve, no se cierra nada.
  const cerrada: FilaFirma = { ...fila, firma_png: firma, registro, firmado_at: ahora, estado: fila.hipaa ? "firmado" : "completo" };
  let pdf: Uint8Array;
  try {
    pdf = await pdfDeFirma(cerrada);
  } catch (e) {
    console.error("firmar: el PDF no se armó", e instanceof Error ? e.message : e);
    return error("red", 500);
  }
  const ruta = rutaPdfFirma(cerrada);
  // Solo una petición cierra el expediente, aunque lleguen dos a la vez.
  const { data } = await sb
    .from(TABLA)
    .update({ firma_png: firma, registro, firmado_at: ahora, estado: cerrada.estado })
    .eq("id", fila.id)
    .eq("estado", "en_proceso")
    .eq("clave_hash", fila.clave_hash ?? "")
    .select("*")
    .maybeSingle();
  if (!data) return error("vencida", 409);

  // Ya está firmado y guardado. Si el archivo o el correo fallan, se anota: el
  // PDF se puede volver a armar desde la fila (portal, botón PDF).
  const subida = await sb.storage.from(BUCKET).upload(ruta, pdf, { contentType: "application/pdf", upsert: true });
  if (subida.error) console.error("firmar: el PDF no se guardó", subida.error.message);
  const fallo = await enviarFirma(data as FilaFirma, pdf, "firmado");
  await sb.from(TABLA).update({ pdf_path: subida.error ? null : ruta, correo_error: fallo }).eq("id", fila.id);

  return NextResponse.json({
    ok: true,
    fin: true,
    ...vista(data as FilaFirma),
    correoOk: !fallo,
    pdf: !subida.error,
    baaPendiente: Boolean(fila.hipaa),
  });
}
