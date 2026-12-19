// Las acciones del portal sobre los pedidos del Plan Citas (pestaña Citas):
// mandar el borrador, contar los cambios, anotar el dominio, colgarlo de un
// website, descartar y «Aprobar e iniciar cobro».
//
// Solo Administración: la sesión de Supabase con rol admin (como
// /api/indexnow) o `Authorization: Bearer LEADS_SECRET` para hacerlo con curl.
// Toda escritura lleva .select() y se comprueba que tocó una fila (CEREBRO,
// sección 3: Supabase no avisa cuando no cambia nada).

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { autorizado } from "@/lib/leads";
import { aprobarPedido, correoBorrador, leerPedido, stripeCitas, supaCitas } from "@/lib/citas";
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
      if (!["listo", "borrador_enviado", "tarjeta_rechazada"].includes(p.estado)) {
        return NextResponse.json({ error: `El pedido está «${p.estado}»: el borrador se manda cuando ya guardó la tarjeta` }, { status: 409 });
      }
      const estado = p.estado === "tarjeta_rechazada" ? "tarjeta_rechazada" : "borrador_enviado";
      if (!(await guardar({ borrador_url: url, borrador_enviado_at: ahora, estado }))) return NextResponse.json({ error: "No se guardó" }, { status: 500 });
      const enviado = await correoBorrador({ ...p, borrador_url: url }, url).catch((e) => {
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
      const estado = b.estado === "descartado" ? "descartado" : b.estado === "listo" ? "listo" : null;
      if (!estado) return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
      if (estado === "listo" && !p.stripe_customer) return NextResponse.json({ error: "Sin tarjeta guardada no puede quedar listo" }, { status: 409 });
      if (!(await guardar({ estado }, ["nuevo", "listo", "borrador_enviado", "tarjeta_rechazada", "descartado"]))) {
        return NextResponse.json({ error: "No se cambió (¿ya está aprobado?)" }, { status: 409 });
      }
      return NextResponse.json({ ok: true, estado });
    }
    case "aprobar": {
      const st = stripeCitas();
      if (!st) return NextResponse.json({ error: "Falta STRIPE_SECRET_KEY" }, { status: 503 });
      const r = await aprobarPedido(st, sb, id, "admin", req.nextUrl.origin);
      if (r.ok) return NextResponse.json({ ok: true, ya: Boolean(r.ya), suscripcion: r.suscripcion, aviso: r.aviso });
      const texto: Record<string, string> = {
        no_existe: "No existe ese pedido",
        no_listo: "Todavía no se puede aprobar: falta que guarde la tarjeta (o ya está descartado)",
        en_curso: "Ya se está aprobando: espera un minuto y recarga",
        sin_tarjeta: "No hay tarjeta guardada en Stripe",
        tarjeta: "La tarjeta no pasó. Al cliente le llegó el enlace para cambiarla",
        error: "Stripe no dejó crear la suscripción. Mira los logs de Vercel",
      };
      return NextResponse.json({ error: texto[r.motivo] ?? "No se pudo", codigo: r.detalle }, { status: r.motivo === "tarjeta" ? 402 : 409 });
    }
    default:
      return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
  }
}
