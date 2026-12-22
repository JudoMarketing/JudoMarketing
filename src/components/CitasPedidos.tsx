"use client";

/**
 * Pestaña «Citas» del portal: los pedidos del Plan Citas (docs/CITAS.md).
 *
 * Trabajamos primero, cobramos luego (Junior, 22 dic 2026). El flujo de cada
 * pedido, en el orden en que pasa:
 * 1. «Nuevo»: llenó el cuestionario (hoy no pagó nada). Hay que mandarle el
 *    borrador en máximo 2 días: pegar el enlace y «Mandar borrador». Le llega
 *    con el enlace al borrador (el pago lo manda Junior).
 * 2. «Borrador enviado»: cada cambio que pide se cuenta aquí (0 a 3).
 * 3. «Aprobado y pagado»: aprobó y pagó en Stripe ($60/mes + $20 si no tenía
 *    dominio). Lo marca el webhook. Toca publicarlo con el kit de apagado.
 * 4. «Publicado»: aprobado y con su website del portal vinculado y activo
 *    (así entra al apagado por impago). No es un estado de la tabla: sale
 *    del website vinculado.
 * «Copiar enlace de pago» da el mismo enlace del botón del correo, para
 * mandarlo por WhatsApp.
 *
 * Lee la tabla con la sesión de admin (RLS) y hace las acciones por
 * /api/admin/citas, que comprueba la sesión en el servidor. Una lectura que
 * falla se avisa; no se pinta como lista vacía.
 */

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import { BUCKET_CITAS } from "@/content/citas";
import { DIAS, type DatosCitas } from "@/lib/citas-datos";
import type { SitioBreve } from "./IntakeInbox";

type Pedido = {
  id: string;
  created_at: string;
  locale: string;
  business_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  tiene_dominio: boolean;
  dominio: string | null;
  datos: DatosCitas;
  archivos: string[];
  estado: string;
  pago_hoy_cents: number;
  stripe_customer: string | null;
  stripe_subscription: string | null;
  pagado_at: string | null;
  borrador_url: string | null;
  borrador_enviado_at: string | null;
  cambios_usados: number;
  aprobado_at: string | null;
  aprobado_por: string | null;
  site_id: string | null;
};

// «listo», «aprobando» y «tarjeta_rechazada» son del flujo anterior (tarjeta
// guardada al pedir): se muestran como el paso equivalente de hoy.
const NUEVO = { texto: "Nuevo · hacer borrador", clase: "bg-amber-400/15 text-amber-200 border-amber-300/40" };
const ENVIADO = { texto: "Borrador enviado", clase: "bg-sky-400/15 text-sky-200 border-sky-300/40" };
const ESTADO: Record<string, { texto: string; clase: string }> = {
  nuevo: NUEVO,
  listo: NUEVO,
  borrador_enviado: ENVIADO,
  aprobando: ENVIADO,
  tarjeta_rechazada: ENVIADO,
  aprobado: { texto: "Aprobado y pagado · publicar", clase: "bg-emerald-400/15 text-emerald-200 border-emerald-300/40" },
  publicado: { texto: "Publicado", clase: "bg-judo-purple/25 text-judo-fog border-judo-lilac/40" },
  descartado: { texto: "Descartado", clase: "bg-white/5 text-judo-fog/50 border-white/10" },
};

const box = "rounded-2xl border border-judo-lilac/20 bg-judo-surface p-5";
const btn = "rounded-full px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap disabled:opacity-40";
const btnGhost = `${btn} border border-judo-lilac/30 text-judo-lilac hover:bg-judo-purple/15`;
const btnGreen = `${btn} bg-emerald-500/90 text-white hover:bg-emerald-500`;
const btnDanger = `${btn} border border-red-400/40 text-red-300 hover:bg-red-400/10`;
const campo =
  "w-full min-w-0 rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-3 py-2 text-base text-judo-fog outline-none focus:border-judo-lilac sm:text-sm";

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) : "";

export default function CitasPedidos({
  flash,
  sitios,
  onIrASitio,
}: {
  flash: (m: string) => void;
  sitios: SitioBreve[];
  onIrASitio: (id: string) => void;
}) {
  const supabase = getSupabase();
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [errorLectura, setErrorLectura] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const [dominio, setDominio] = useState<Record<string, string>>({});
  const [enlaces, setEnlaces] = useState<Record<string, string[]>>({});
  const [verDescartados, setVerDescartados] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from("citas_pedidos")
      .select(
        "id,created_at,locale,business_name,contact_name,contact_email,contact_phone,tiene_dominio,dominio,datos,archivos,estado,pago_hoy_cents,stripe_customer,stripe_subscription,pagado_at,borrador_url,borrador_enviado_at,cambios_usados,aprobado_at,aprobado_por,site_id"
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      setErrorLectura(
        /citas_pedidos/.test(error.message) || error.code === "42P01" || error.code === "PGRST205"
          ? "Falta aplicar la migración 0033_plan_citas.sql (docs/CITAS.md, paso 1). Mientras tanto, cada pedido te llega completo por correo."
          : `No se pudieron leer los pedidos: ${error.message}. Recarga o vuelve a iniciar sesión.`
      );
      return;
    }
    setErrorLectura(null);
    setPedidos((data ?? []) as Pedido[]);
  }, [supabase]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const accion = async (id: string, cuerpo: Record<string, unknown>, listo: string) => {
    if (ocupado) return;
    setOcupado(id);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        flash("Tu sesión se cerró: vuelve a entrar.");
        return;
      }
      const r = await fetch("/api/admin/citas", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, ...cuerpo }),
      });
      const d = (await r.json().catch(() => ({}))) as { error?: string; aviso?: string; enviado?: boolean };
      if (!r.ok) flash(`No se pudo: ${d.error ?? `error ${r.status}`}`);
      else flash(d.aviso ? `${listo} Ojo: ${d.aviso}` : d.enviado === false ? `${listo} (el correo no salió: revisa SMTP)` : listo);
      await cargar();
    } catch {
      flash("No se pudo: sin conexión. Inténtalo otra vez.");
    } finally {
      setOcupado(null);
    }
  };

  // El enlace de «Aprobar y pagar», copiado para mandarlo por WhatsApp.
  const copiarEnlace = async (id: string) => {
    if (ocupado) return;
    setOcupado(id);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return flash("Tu sesión se cerró: vuelve a entrar.");
      const r = await fetch("/api/admin/citas", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, accion: "enlace" }),
      });
      const d = (await r.json().catch(() => ({}))) as { error?: string; enlace?: string };
      if (!r.ok || !d.enlace) return flash(`No se pudo: ${d.error ?? `error ${r.status}`}`);
      try {
        await navigator.clipboard.writeText(d.enlace);
        flash("Enlace de pago copiado ✓");
      } catch {
        window.prompt("Copia el enlace de aprobar y pagar:", d.enlace);
      }
    } catch {
      flash("No se pudo: sin conexión. Inténtalo otra vez.");
    } finally {
      setOcupado(null);
    }
  };

  const verArchivos = async (p: Pedido) => {
    if (!p.archivos.length) return;
    const { data, error } = await supabase.storage.from(BUCKET_CITAS).createSignedUrls(p.archivos, 60 * 60);
    if (error || !data) return flash(`No se pudieron abrir los archivos: ${error?.message ?? "sin datos"}`);
    setEnlaces((e) => ({ ...e, [p.id]: data.map((x) => x.signedUrl).filter(Boolean) as string[] }));
  };

  if (errorLectura) return <p className={`${box} mt-6 text-sm text-amber-200`}>{errorLectura}</p>;
  if (!pedidos) return <p className="mt-6 text-sm text-judo-fog/50">Cargando pedidos…</p>;

  const visibles = pedidos.filter((p) => verDescartados || p.estado !== "descartado");

  return (
    <section className="mt-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Pedidos del Plan Citas</h2>
          <p className="text-xs text-judo-fog/55">
            Hoy $0 · borrador en máximo 2 días · {PLAN_CITAS.cambios} cambios · paga al aprobar: {usd(PLAN_CITAS.mensual)}/mes + {usd(PLAN_CITAS.dominio)} si no tiene dominio.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-judo-fog/60">
          <input type="checkbox" checked={verDescartados} onChange={(e) => setVerDescartados(e.target.checked)} />
          Ver descartados
        </label>
      </div>

      {visibles.length === 0 && <p className="text-sm text-judo-fog/50">Todavía no llega ningún pedido.</p>}

      {visibles.map((p) => {
        const abiertoAqui = abierto === p.id;
        const sitio = sitios.find((s) => s.id === p.site_id);
        const publicado = p.estado === "aprobado" && sitio?.status === "activo";
        const e = ESTADO[publicado ? "publicado" : p.estado] ?? { texto: p.estado, clase: "border-white/10" };
        const d = p.datos;
        const puedeBorrador = p.estado !== "aprobado" && p.estado !== "descartado";
        const puedeEnlace = puedeBorrador && Boolean(p.borrador_url);
        return (
          <div key={p.id} className={`rounded-2xl border bg-judo-surface ${abiertoAqui ? "border-emerald-400/60" : "border-judo-lilac/15"}`}>
            <button onClick={() => setAbierto(abiertoAqui ? null : p.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-left">
              <span className="font-semibold">{p.business_name}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${e.clase}`}>{e.texto}</span>
              <span className="text-xs text-judo-fog/50">
                {d?.tipo} · {d?.ciudad} · {fecha(p.created_at)}
              </span>
              <span className="ml-auto text-xs text-judo-fog/60">
                Cambios {p.cambios_usados}/{PLAN_CITAS.cambios}
              </span>
            </button>

            {abiertoAqui && (
              <div className="flex flex-col gap-4 border-t border-white/10 px-4 py-4 text-sm">
                <div className="grid gap-1 text-judo-fog/80">
                  <p>
                    <b>Contacto:</b> {p.contact_name} · <a className="text-judo-lilac underline" href={`mailto:${p.contact_email}`}>{p.contact_email}</a> ·{" "}
                    {p.contact_phone && <a className="text-judo-lilac underline" href={`tel:${p.contact_phone}`}>{p.contact_phone}</a>}
                  </p>
                  <p>
                    <b>Dominio:</b> {p.tiene_dominio ? `${p.dominio} (${d?.registrador || "registrador sin decir"})` : `no tiene · le gustan: ${d?.nombres?.filter(Boolean).join(", ")}`}
                    {!p.tiene_dominio && p.dominio ? ` · elegido: ${p.dominio}` : ""}
                  </p>
                  <p>
                    <b>Pago:</b>{" "}
                    {p.estado === "aprobado" ? (
                      <span className="text-emerald-200">
                        pagó {usd((p.pago_hoy_cents ?? 0) / 100)}
                        {p.pagado_at ? ` el ${fecha(p.pagado_at)}` : ""}
                      </span>
                    ) : (
                      <span className="text-judo-fog/60">
                        sin pagar (paga al aprobar: {usd((PLAN_CITAS.mensual + (p.tiene_dominio ? 0 : PLAN_CITAS.dominio)))} hoy, luego {usd(PLAN_CITAS.mensual)}/mes)
                      </span>
                    )}{" "}
                    {p.stripe_customer && <a className="text-judo-lilac underline" href={`https://dashboard.stripe.com/customers/${p.stripe_customer}`} target="_blank" rel="noreferrer">cliente en Stripe</a>}
                    {p.stripe_subscription && (
                      <>
                        {" · "}
                        <a className="text-judo-lilac underline" href={`https://dashboard.stripe.com/subscriptions/${p.stripe_subscription}`} target="_blank" rel="noreferrer">
                          suscripción
                        </a>
                      </>
                    )}
                  </p>
                  {d && (
                    <>
                      <p>
                        <b>Servicios:</b> {d.servicios.map((s) => `${s.nombre} (${s.duracion} min${s.precio ? `, ${s.desde ? "desde " : ""}${s.precio}` : ""})`).join("; ")}
                      </p>
                      <p>
                        <b>Horario:</b>{" "}
                        {DIAS.map((k) => (d.dias[k].abierto ? `${k} ${d.dias[k].desde}-${d.dias[k].hasta}` : `${k} cerrado`)).join(" · ")} · {d.aLaVez} a la vez
                      </p>
                      <p>
                        <b>Dónde:</b> {d.direccion} ({d.domicilio})
                      </p>
                      <p>
                        <b>Marca:</b> {d.eligenColores ? "que elijamos los colores" : d.colores || "sin colores"}
                        {d.calendario ? ` · Calendar: ${d.calendario}` : ""}
                      </p>
                      <p className="break-words">
                        <b>Enlaces:</b> {[d.perfilGoogle, d.instagram, d.facebook, d.otras].filter(Boolean).join(" · ") || "ninguno"}
                      </p>
                      <p>
                        <b>Cancelación:</b> {d.cancelacion === "otra" ? d.cancelacionTexto : d.cancelacion}
                        {" · "}
                        <b>SMS de su cuenta:</b> {d.sms ? "sí" : "no"}
                      </p>
                    </>
                  )}
                  {p.archivos.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <b>Archivos:</b> {p.archivos.length}
                      <button className={btnGhost} onClick={() => verArchivos(p)}>
                        Abrir (enlaces de 1 hora)
                      </button>
                      {(enlaces[p.id] ?? []).map((u, i) => (
                        <a key={u} href={u} target="_blank" rel="noreferrer" className="text-judo-lilac underline">
                          {i + 1}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* El website del portal: así entra al apagado por impago */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs text-judo-fog/60">
                    Dominio final (va a Stripe al aprobar)
                    <div className="flex gap-2">
                      <input
                        className={campo}
                        placeholder="negocio.com"
                        value={dominio[p.id] ?? p.dominio ?? ""}
                        onChange={(ev) => setDominio((x) => ({ ...x, [p.id]: ev.target.value }))}
                      />
                      <button className={btnGhost} disabled={ocupado === p.id} onClick={() => accion(p.id, { accion: "dominio", dominio: dominio[p.id] ?? p.dominio ?? "" }, "Dominio guardado ✓")}>
                        Guardar
                      </button>
                    </div>
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-judo-fog/60">
                    Website del portal (pestaña Websites)
                    <div className="flex gap-2">
                      <select
                        className={campo}
                        value={p.site_id ?? ""}
                        disabled={ocupado === p.id}
                        onChange={(ev) => accion(p.id, { accion: "sitio", site_id: ev.target.value || null }, "Website vinculado ✓")}
                      >
                        <option value="">Sin vincular</option>
                        {sitios.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                            {s.domain ? ` · ${s.domain}` : ""}
                          </option>
                        ))}
                      </select>
                      {sitio && (
                        <button className={btnGhost} onClick={() => onIrASitio(sitio.id)}>
                          Abrir
                        </button>
                      )}
                    </div>
                  </label>
                </div>

                {/* El borrador */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs text-judo-fog/60">
                    Enlace del borrador {p.borrador_enviado_at ? `(enviado ${fecha(p.borrador_enviado_at)})` : ""}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className={`${campo} flex-1`}
                      placeholder="https://borrador-negocio.vercel.app"
                      value={borrador[p.id] ?? p.borrador_url ?? ""}
                      onChange={(ev) => setBorrador((x) => ({ ...x, [p.id]: ev.target.value }))}
                    />
                    <button
                      className={btnGhost}
                      disabled={!puedeBorrador || ocupado === p.id}
                      onClick={() => accion(p.id, { accion: "borrador", url: borrador[p.id] ?? p.borrador_url ?? "" }, "Borrador enviado al cliente ✓")}
                    >
                      {p.borrador_url ? "Mandar borrador otra vez" : "Mandar borrador"}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-judo-fog/60">
                    Cambios usados: <b className="text-judo-fog">{p.cambios_usados}</b> de {PLAN_CITAS.cambios}
                  </span>
                  <button className={btnGhost} disabled={ocupado === p.id || p.cambios_usados <= 0} onClick={() => accion(p.id, { accion: "cambio", delta: -1 }, "Cambio descontado ✓")}>
                    −1
                  </button>
                  <button className={btnGhost} disabled={ocupado === p.id || p.cambios_usados >= PLAN_CITAS.cambios} onClick={() => accion(p.id, { accion: "cambio", delta: 1 }, "Cambio contado ✓")}>
                    +1 cambio
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                  <button className={btnGreen} disabled={!puedeEnlace || ocupado === p.id} onClick={() => copiarEnlace(p.id)}>
                    {ocupado === p.id ? "Un momento…" : "Copiar enlace de pago"}
                  </button>
                  {p.estado !== "aprobado" && p.estado !== "descartado" && (
                    <button className={btnDanger} disabled={ocupado === p.id} onClick={() => accion(p.id, { accion: "estado", estado: "descartado" }, "Descartado")}>
                      Descartar
                    </button>
                  )}
                  {p.estado === "descartado" && (
                    <button className={btnGhost} disabled={ocupado === p.id} onClick={() => accion(p.id, { accion: "estado", estado: "recuperar" }, "Recuperado ✓")}>
                      Recuperar
                    </button>
                  )}
                  {p.aprobado_at && <span className="text-xs text-judo-fog/55">Aprobado y pagado {fecha(p.aprobado_at)}</span>}
                  {puedeBorrador && !p.borrador_url && <span className="text-xs text-amber-200/80">Primero manda el borrador. El enlace de pago lo mandas tú cuando lo apruebe.</span>}
                  {p.estado === "aprobado" && !publicado && (
                    <span className="text-xs text-emerald-200/80">
                      Siguiente: publícalo con el kit de apagado, vincula su website arriba y déjalo «activo» en la pestaña Websites.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
