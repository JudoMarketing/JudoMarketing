// Las acciones del portal sobre los pedidos del Plan Citas (pestaña Citas):
// mandar el borrador (le llega con «Aprobar y pagar»), contar los cambios,
// anotar el dominio, colgarlo de un website, descartar o recuperar y copiar
// el enlace de aprobar y pagar (para mandarlo por WhatsApp). El cobro lo hace
// el cliente en Stripe al aprobar (Junior, 22 dic 2026): desde aquí no se
// cobra nada.
//
// Solo Administración: la sesión de Supabase con rol admin (como
// /api/indexnow) o `Authorization: Bearer LEADS_SECRET` para hacerlo con curl.
// Toda escritura lleva .select() y se comprueba que tocó una fila (CEREBRO,
// sección 3: Supabase no avisa cuando no cambia nada).

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { autorizado } from "@/lib/leads";
import { correoBorrador, enlaceAprobar, leerPedido, supaCitas } from "@/lib/citas";
import { dominioLimpio } from "@/lib/citas-datos";
import { PLAN_CITAS } from "@/lib/pricing";

export const dynamic = "force-dynamic";

async function esAdmin(req: NextRequest): Promise<boolean> {
  const cabecera = req.headers.get("authorization");
  if (autorizado(cabecera)) return true;
  const jwt = cabecera?.startsWith("Bearer ") ? cabecera.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!jwt || !url || !anon) return false;
  const sb = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${jwt}` } }, auth: { persistSession: false } });
  const { data } = await sb.auth.getUser(jwt);
  if (!data.user) return false;
  const { data: perfil } = await sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return (perfil as { role?: string } | null)?.role === "admin";
}

type Cuerpo = { accion?: string; id?: string; url?: string; delta?: number; dominio?: string; site_id?: string | null; estado?: string };

export async function POST(req: NextRequest) {
  if (!(await esAdmin(req))) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Cuerpo;
  const sb = supaCitas();
  if (!sb) return NextResponse.json({ error: "Falta la conexión con Supabase (llave de servicio)" }, { status: 503 });
  const id = String(b.id ?? "");
  const p = await leerPedido(sb, id);
  if (!p) return NextResponse.json({ error: "No existe ese pedido (o falta aplicar la migración 0033)" }, { status: 404 });
  const ahora = new Date().toISOString();
  const guardar = async (cambios: Record<string, unknown>, estados?: string[]) => {
    let q = sb.from("citas_pedidos").update({ ...cambios, updated_at: ahora }).eq("id", id);
    if (estados) q = q.in("estado", estados);
    const { data, error } = await q.select("id");
    if (error) console.error("admin/citas: no se guardó", id, error.message);
    return Boolean(data?.length);
  };

  switch (b.accion) {
    case "borrador": {
      const url = String(b.url ?? "").trim();
      if (!/^https:\/\/[^\s"'<>]+$/.test(url) || url.length > 300) return NextResponse.json({ error: "El enlace del borrador tiene que empezar con https://" }, { status: 400 });
      if (p.estado === "aprobado" || p.estado === "descartado") {
        return NextResponse.json({ error: `El pedido está «${p.estado}»: ${p.estado === "aprobado" ? "ya aprobó y pagó" : "recupéralo primero"}` }, { status: 409 });
      }
      const estados = ["nuevo", "listo", "borrador_enviado", "aprobando", "tarjeta_rechazada"];
      if (!(await guardar({ borrador_url: url, borrador_enviado_at: ahora, estado: "borrador_enviado", aprobando_desde: null }, estados))) {
        return NextResponse.json({ error: "No se guardó (¿cambió de estado? recarga)" }, { status: 409 });
      }
      const enviado = await correoBorrador({ ...p, borrador_url: url, estado: "borrador_enviado" }, url).catch((e) => {
        console.error("admin/citas: correo del borrador", (e as Error).message);
        return false;
      });
      return NextResponse.json({ ok: true, enviado });
    }
    case "cambio": {
      const n = Math.min(PLAN_CITAS.cambios, Math.max(0, p.cambios_usados + (b.delta === -1 ? -1 : 1)));
      if (!(await guardar({ cambios_usados: n }))) return NextResponse.json({ error: "No se guardó" }, { status: 500 });
      return NextResponse.json({ ok: true, cambios_usados: n });
    }
    case "dominio": {
      const d = dominioLimpio(String(b.dominio ?? ""));
      if (!d) return NextResponse.json({ error: "Escribe el dominio así: negocio.com" }, { status: 400 });
      if (!(await guardar({ dominio: d }))) return NextResponse.json({ error: "No se guardó" }, { status: 500 });
      return NextResponse.json({ ok: true, dominio: d });
    }
    case "sitio": {
      const site = b.site_id && /^[0-9a-f-]{36}$/i.test(b.site_id) ? b.site_id : null;
      if (!(await guardar({ site_id: site }))) return NextResponse.json({ error: "No se guardó" }, { status: 500 });
      return NextResponse.json({ ok: true });
    }
    case "estado": {
      // Descartar, o recuperar un descartado: vuelve a «borrador enviado» si
      // ya tenía borrador, o a «nuevo».
      const estado = b.estado === "descartado" ? "descartado" : b.estado === "recuperar" ? (p.borrador_url ? "borrador_enviado" : "nuevo") : null;
      if (!estado) return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
      const desde = estado === "descartado" ? ["nuevo", "listo", "borrador_enviado", "aprobando", "tarjeta_rechazada"] : ["descartado"];
      if (!(await guardar({ estado, aprobando_desde: null }, desde))) {
        return NextResponse.json({ error: "No se cambió (¿ya está aprobado?)" }, { status: 409 });
      }
      return NextResponse.json({ ok: true, estado });
    }
    case "enlace": {
      // El mismo enlace del botón «Aprobar y pagar» del correo.
      if (!p.borrador_url) return NextResponse.json({ error: "Primero manda el borrador" }, { status: 409 });
      const enlace = enlaceAprobar(p.id, p.locale);
      if (!enlace) return NextResponse.json({ error: "Falta CITAS_SECRET o LEADS_SECRET en Vercel" }, { status: 503 });
      return NextResponse.json({ ok: true, enlace });
    }
    default:
      return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
  }
}
