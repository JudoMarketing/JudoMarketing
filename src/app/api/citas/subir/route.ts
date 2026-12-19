// Subida del logo y las fotos del cuestionario del Plan Citas.
//
// El navegador no escribe directo en Storage: pide aquí un permiso de subida
// de un solo uso (createSignedUploadUrl) para una ruta que decide el
// servidor, con límite por IP, y después sube el archivo con ese permiso. El
// bucket «citas-archivos» es privado, con tope de tamaño y de tipo
// (migración 0033); solo Administración lo lee, con enlaces firmados.

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ipDe, limitePorIp } from "@/lib/limite";
import { supaCitas } from "@/lib/citas";
import { BUCKET_CITAS, MAX_ARCHIVO, TIPOS_ARCHIVO } from "@/content/citas";

export const dynamic = "force-dynamic";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { carpeta?: unknown; tipo?: unknown; tamano?: unknown; trampa?: unknown };
  if (typeof b.trampa === "string" && b.trampa) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("citas-subir", ipDe(req), 20, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const carpeta = typeof b.carpeta === "string" && /^[0-9a-f-]{36}$/i.test(b.carpeta) ? b.carpeta.toLowerCase() : null;
  const tipo = typeof b.tipo === "string" && TIPOS_ARCHIVO.includes(b.tipo) ? b.tipo : null;
  const tamano = typeof b.tamano === "number" ? b.tamano : 0;
  if (!carpeta || !tipo || tamano <= 0 || tamano > MAX_ARCHIVO) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const sb = supaCitas();
  if (!sb) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const ruta = `${carpeta}/${randomUUID()}.${EXT[tipo]}`;
  const { data, error } = await sb.storage.from(BUCKET_CITAS).createSignedUploadUrl(ruta);
  if (error || !data) {
    console.error("citas/subir: sin permiso de subida", error?.message ?? "sin datos");
    return NextResponse.json({ error: "no_disponible" }, { status: 503 });
  }
  return NextResponse.json({ ruta, token: data.token });
}
