// Borrador gratis (Junior, 21 de diciembre de 2026; src/content/borrador.ts):
// el camino de quien no tiene website. Sin pago y sin tarjeta.
//
// Reusa el formulario de arranque de siempre: se guarda en `client_intake`
// (pestaña Formularios del portal) con la llave de servicio, y a Junior le
// llega un correo. NO se manda texto al teléfono: los textos a Junior son
// solo para pagos (docs/COBROS.md, «Avisos a Junior por texto»).
//
// 27 dic 2026: el formulario va por pasos. Lo nuevo (país, redes, colores y la
// promoción del video) no tiene columna propia: va con su etiqueta dentro de
// `notes` y en el correo. Cada lista es cerrada y cada texto tiene su tope; lo
// que no esté en la lista se ignora. La promoción solo acepta «ve-co-us» y la
// vieja «ve-co», que hoy son la misma (Junior, 2 ene 2027).
//
// Trampa para robots y tope por IP. El correo a admin lleva replyTo con el
// del cliente, para contestarle desde ahí.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ipDe, limitePorIp } from "@/lib/limite";
import { brandedEmail, escaparHtml, isEmailConfigured, sendBrandedEmail } from "@/lib/email";
import {
  dictBorrador,
  NECESIDADES_BORRADOR,
  PAISES_BORRADOR,
  PALETAS_BORRADOR,
  esPromoBorrador,
  PROMO_BORRADOR,
  RUBROS_BORRADOR,
} from "@/content/borrador";

export const dynamic = "force-dynamic";

const ADMIN = "admin@judomarketing.net";
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

/** El valor si está en la lista cerrada; si no, vacío. */
const deLista = <T extends string>(lista: readonly T[], v: unknown): T | "" => (lista.includes(v as T) ? (v as T) : "");

function base() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && llave ? createClient(url, llave, { auth: { persistSession: false } }) : null;
}

export async function POST(req: NextRequest) {
  const cuerpo = ((await req.json().catch(() => null)) ?? {}) as { locale?: string; datos?: Record<string, unknown>; trampa?: unknown; promo?: unknown };
  const locale = cuerpo.locale === "es" ? "es" : "en";
  if (typeof cuerpo.trampa === "string" && cuerpo.trampa.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await limitePorIp("borrador", ipDe(req), 5, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  // Junior lee en español: las etiquetas salen del diccionario en español
  const es = dictBorrador("es").form;
  const e = cuerpo.datos && typeof cuerpo.datos === "object" ? cuerpo.datos : {};
  const rubro = deLista(RUBROS_BORRADOR, e.rubro);
  const idPais = deLista(PAISES_BORRADOR, e.pais);
  const paleta = deLista(PALETAS_BORRADOR, e.paleta);
  const promo = esPromoBorrador(cuerpo.promo);
  const d = {
    negocio: txt(e.negocio, 120),
    tipo: rubro && rubro !== "otro" ? es.rubros[rubro].nombre : txt(e.tipo, 80),
    pais: idPais === "otro" ? txt(e.otroPais, 60) || "Otro país" : idPais ? es.paises[idPais] : "",
    redes: txt(e.redes, 120),
    estilo: paleta ? es.paletas[paleta] : "",
    ciudad: txt(e.ciudad, 80),
    nombre: txt(e.nombre, 80),
    correo: txt(e.correo, 160).toLowerCase(),
    telefono: txt(e.telefono, 40),
    notas: txt(e.notas, 1500),
    necesidades: NECESIDADES_BORRADOR.filter((n) => Array.isArray(e.necesidades) && e.necesidades.includes(n)),
  };
  if (d.negocio.length < 2 || d.nombre.length < 2 || !CORREO_RE.test(d.correo) || !d.tipo) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const lugar = [d.ciudad, d.pais].filter(Boolean).join(", ");
  // La promoción es para Venezuela, Colombia y Estados Unidos: si marcó otro país, se avisa
  const promoTexto = promo
    ? `Promo ${PROMO_BORRADOR}: viene del video, para Venezuela, Colombia y Estados Unidos${idPais === "otro" ? `. Ojo: marcó ${d.pais}` : idPais ? "" : ". No marcó país"}`
    : "";
  const notas = [
    `Borrador gratis (judomarketing.net${locale === "es" ? "/es/borrador-gratis" : "/free-draft"}).`,
    promoTexto && `${promoTexto}.`,
    `Ciudad: ${d.ciudad || "s/d"}.`,
    d.pais && `País: ${d.pais}.`,
    d.redes && `Redes: ${d.redes}.`,
    d.estilo && `Colores: ${d.estilo}.`,
    d.notas && `Cuenta: ${d.notas}`,
  ]
    .filter(Boolean)
    .join(" ");

  // 1. Guardar en el formulario de arranque (pestaña Formularios del portal).
  let guardado = false;
  const sb = base();
  if (sb) {
    const { data, error } = await sb
      .from("client_intake")
      .insert({
        business_name: d.negocio,
        industry: d.tipo,
        contact_name: d.nombre,
        contact_email: d.correo,
        contact_phone: d.telefono || null,
        language: locale,
        needs: d.necesidades,
        notes: notas,
      })
      .select("id");
    if (error || !data?.length) console.error("borrador: no se guardó en la base", error?.message ?? "sin fila");
    else guardado = true;
  }

  // 2. El correo a Junior (solo correo: no es un pago).
  let avisado = false;
  if (isEmailConfigured()) {
    avisado = await sendBrandedEmail(
      ADMIN,
      `Borrador gratis${promo ? ` · promo ${PROMO_BORRADOR}` : ""} · ${d.negocio} (${d.tipo}${lugar ? `, ${lugar}` : ""})`,
      brandedEmail({
        title: "Pidieron un borrador gratis",
        greeting: "Junior:",
        paragraphs: [
          `<b>${escaparHtml(d.negocio)}</b> (${escaparHtml(d.tipo)}${lugar ? `, ${escaparHtml(lugar)}` : ""}) no tiene página web y pidió su borrador gratis.`,
          promoTexto ? `<b>${escaparHtml(promoTexto)}.</b>` : "",
          `Contacto: ${escaparHtml(d.nombre)} · ${escaparHtml(d.correo)}${d.telefono ? ` · ${escaparHtml(d.telefono)}` : ""}`,
          d.necesidades.length ? `Quiere que su página sirva para: ${escaparHtml(es.necesidades.filter((n) => d.necesidades.includes(n.id)).map((n) => n.texto.toLowerCase()).join(", "))}.` : "No marcó para qué quiere su página.",
          d.notas ? `Lo que cuenta: ${escaparHtml(d.notas)}` : "",
          d.redes ? `Instagram o Facebook: ${escaparHtml(d.redes)}` : "",
          d.estilo ? `Colores: ${escaparHtml(d.estilo)}` : "",
          `Idioma: ${locale === "es" ? "español" : "inglés"}. ${guardado ? "Está en el portal, pestaña Formularios." : "<b>No se guardó en la base</b>: este correo es la única copia."}`,
          "Responde este correo para escribirle (va a su dirección).",
        ].filter(Boolean),
        ctaLabel: "Abrir el portal",
        ctaUrl: "https://www.judomarketing.net/es/admin",
      }),
      { replyTo: d.correo }
    ).catch((err) => {
      console.error("borrador: aviso a admin", err instanceof Error ? err.message : err);
      return false;
    });
  }

  if (!guardado && !avisado) return NextResponse.json({ error: "server_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
