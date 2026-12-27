"use client";

/**
 * Los documentos que firman los clientes, en la pestaña «Documentos» del
 * portal (docs/FIRMAR.md): el enlace para mandar, los enlaces con plan y
 * precio puestos, y los expedientes firmados con su PDF.
 *
 * Con el correo del cliente, el sitio se lo manda y se lo recuerda hasta que
 * firme (src/lib/firmas-envio.ts). El BAA de HIPAA entra en vigor cuando Junior
 * activa HIPAA aquí, con el sitio ya en proveedores con BAA.
 */

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { PLAN_CITAS, precio, cuotaInicio } from "@/lib/pricing";

export type Fila = {
  id: string;
  codigo: string;
  estado: "preparado" | "en_proceso" | "firmado" | "completo";
  locale: "es" | "en";
  empresa: string | null;
  nombre: string | null;
  cargo: string | null;
  correo: string | null;
  telefono: string | null;
  website: string | null;
  hipaa: boolean | null;
  terminos: {
    envio?: { correo: string; enviados: string[]; abierto_at: string | null; fallo: string | null; pausado: boolean };
    plan?: string | null; precioMensual?: number | null; cuotaInicio?: number | null;
  };
  registro: { id: string; firmado_at: string | null }[];
  firmado_at: string | null;
  baa_judo_at: string | null;
  correo_error: string | null;
  created_by: string | null;
  /** Cuándo la vio Junior en el portal. Vacío = nueva. */
  visto_at?: string | null;
  created_at: string;
};

const SITIO = "https://www.judomarketing.net";
const enlaceDe = (l: "es" | "en", codigo?: string) => `${SITIO}${l === "es" ? "/es/firmar" : "/sign"}${codigo ? `?c=${codigo}` : ""}`;

const PLANES = [
  { nombre: { es: "Landing page", en: "Landing page" }, precio: PLAN_CITAS.mensual, cuota: 0, plazo: "libre" },
  { nombre: { es: "Website Esencial", en: "Essential Website" }, precio: precio("essential"), cuota: cuotaInicio("essential"), plazo: "12" },
  { nombre: { es: "App para teléfonos", en: "Mobile App" }, precio: precio("apps"), cuota: cuotaInicio("apps"), plazo: "12" },
  { nombre: { es: "Website a la medida", en: "Custom Website" }, precio: 0, cuota: 0, plazo: "12" },
] as const;

const campo =
  "w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-2.5 text-base text-judo-fog placeholder:text-judo-fog/35 outline-none focus:border-judo-lilac";
const boton = "rounded-full border border-judo-lilac/30 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/[0.06] disabled:opacity-50";

const ESTADO = {
  preparado: { texto: "Enlace listo, sin abrir", clase: "bg-white/10 text-judo-fog/80" },
  en_proceso: { texto: "A medias", clase: "bg-amber-400/90 text-judo-black" },
  firmado: { texto: "Firmado · falta activar HIPAA", clase: "bg-red-500/90 text-white" },
  completo: { texto: "Firmado", clase: "bg-emerald-400 text-judo-black" },
};

const fecha = (iso: string) => new Date(iso).toLocaleString("es-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });

const firmada = (f: Fila) => f.estado === "firmado" || f.estado === "completo";
/** Lo que espera por Junior, para el contador de la pestaña y el Resumen. */
export const avisosDeFirmas = (filas: Fila[] | null) => {
  const l = filas ?? [];
  const nuevas = l.filter((f) => firmada(f) && !f.visto_at);
  const hipaa = l.filter((f) => f.estado === "firmado");
  const sinLlegar = l.filter((f) => !firmada(f) && f.terminos?.envio?.fallo);
  return {
    nuevas: nuevas.length,
    hipaa: hipaa.length,
    sinLlegar: sinLlegar.length,
    pendientes: l.filter((f) => !firmada(f) && f.terminos?.envio && !f.terminos.envio.fallo).length,
    total: new Set([...nuevas, ...hipaa, ...sinLlegar].map((f) => f.id)).size,
  };
};

/** La lista, con la sesión del portal. Null si no se pudo leer. */
export async function leerFirmas(): Promise<Fila[] | null> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  const r = await fetch("/api/admin/firmas", { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  return r?.ok ? (((await r.json().catch(() => ({}))) as { firmas?: Fila[] }).firmas ?? []) : null;
}

export default function FirmasClientes({ flash, onFilas }: { flash: (m: string) => void; onFilas: (f: Fila[]) => void }) {
  const [filas, setFilas] = useState<Fila[] | null>(null);
  // Las que eran nuevas al entrar: se marcan aunque ya cuenten como vistas.
  const [nuevas, setNuevas] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [idioma, setIdioma] = useState<"es" | "en">("es");
  const [n, setN] = useState(0);
  const [c, setC] = useState<{ plan: string; precio: string; cuota: string; plazo: string; empresa: string; correo: string }>({ plan: PLANES[0].nombre.es, precio: String(PLANES[0].precio), cuota: "0", plazo: "libre", empresa: "", correo: "" });
  const [creado, setCreado] = useState<string | null>(null);

  const pedir = useCallback(async (metodo: "GET" | "POST", cuerpo?: Record<string, unknown>, consulta = "") => {
    const { data } = await getSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Sesión vencida, vuelve a entrar.");
    return fetch(`/api/admin/firmas${consulta}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${token}`, ...(cuerpo ? { "Content-Type": "application/json" } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  }, []);

  const cargar = useCallback(async () => {
    try {
      const r = await pedir("GET");
      const b = (await r.json().catch(() => ({}))) as { firmas?: Fila[]; error?: string };
      if (!r.ok) setError(b.error ?? `Error ${r.status}`);
      else {
        setError(null);
        const lista = b.firmas ?? [];
        const sinVer = lista.filter((f) => firmada(f) && !f.visto_at).map((f) => f.id);
        setFilas(lista);
        if (sinVer.length) {
          setNuevas((n) => new Set([...n, ...sinVer]));
          const v = await pedir("POST", { accion: "vistas", ids: sinVer }).then((x) => x.json()).catch(() => null);
          const ahora = new Date().toISOString();
          onFilas(v?.ok ? lista.map((f) => (sinVer.includes(f.id) ? { ...f, visto_at: ahora } : f)) : lista);
        } else onFilas(lista);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo leer la lista.");
    }
  }, [pedir, onFilas]);

  useEffect(() => {
    void cargar();
    const reloj = window.setInterval(() => {
      if (document.visibilityState === "visible") void cargar();
    }, 60_000);
    return () => window.clearInterval(reloj);
  }, [cargar]);

  const copiar = async (enlace: string) => {
    try {
      await navigator.clipboard.writeText(enlace);
      flash("Enlace copiado ✓");
    } catch {
      window.prompt("Copia el enlace:", enlace);
    }
  };

  const mandar = async (cuerpo: Record<string, unknown>): Promise<{ ok?: boolean; error?: string; enlace?: string } | null> => {
    setOcupado(true);
    try {
      const r = await pedir("POST", cuerpo);
      const b = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; enlace?: string };
      if (b.error) flash(b.error);
      await cargar();
      return b;
    } catch (e) {
      flash(e instanceof Error ? e.message : "No se pudo contactar al servidor.");
      return null;
    } finally {
      setOcupado(false);
    }
  };

  const elegir = (i: number, l = idioma) => {
    const p = PLANES[i];
    setN(i);
    setC({ ...c, plan: p.nombre[l], precio: p.precio ? String(p.precio) : "", cuota: String(p.cuota), plazo: p.plazo });
  };

  const crear = async () => {
    const b = await mandar({ accion: "crear", locale: idioma, plan: c.plan, precio: Number(c.precio), cuota: Number(c.cuota || 0), plazo: c.plazo, empresa: c.empresa, correo: c.correo });
    if (b?.enlace) {
      setCreado(b.enlace);
      if (c.correo.trim() && b.ok) flash(`Enviado a ${c.correo.trim()} ✓ Le recuerdo hasta que firme.`);
      else if (!c.correo.trim()) void copiar(b.enlace);
      if (b.ok) setC({ ...c, empresa: "", correo: "" });
    }
  };

  const borrar = async (f: Fila) => {
    if (!firmada(f)) {
      if (!window.confirm(`¿Borrar ${f.empresa ?? f.codigo}? Todavía no está firmado.`)) return;
      const b = await mandar({ accion: "eliminar", id: f.id });
      if (b?.ok) flash("Borrado ✓");
      return;
    }
    const nombre = window.prompt(
      `Vas a borrar los documentos FIRMADOS de ${f.empresa}, con su PDF. No se pueden recuperar, y son la prueba del contrato. Si es un cliente de verdad, descarga el PDF antes.\n\nPara borrarlos escribe el nombre de la empresa: ${f.empresa}`
    );
    if (nombre === null) return;
    const b = await mandar({ accion: "eliminar", id: f.id, confirmo: nombre });
    if (b?.ok) flash(`Documentos de ${f.empresa} borrados ✓`);
  };

  const pdf = async (f: Fila) => {
    const w = window.open("", "_blank");
    w?.document.write('<title>PDF</title><body style="margin:0;display:grid;place-items:center;height:100vh;background:#12111d;color:#f5f5f7;font:18px system-ui;text-align:center"><p>Estamos generando el documento.<br>No cierres esta pantalla.</p>');
    try {
      const r = await pedir("GET", undefined, `?descargar=${encodeURIComponent(f.id)}`);
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "No se pudo abrir el PDF");
      const url = URL.createObjectURL(await r.blob());
      if (w) w.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      w?.close();
      flash(e instanceof Error ? e.message : "No se pudo abrir el PDF");
    }
  };

  const activar = async (f: Fila) => {
    const si = window.confirm(
      `Vas a confirmarle a ${f.empresa} por correo que su sitio está en su configuración para HIPAA. Desde hoy el BAA está en vigor.\n\nActívalo solo si:\n• La base de datos, el alojamiento y el correo de ese sitio están en planes con BAA firmado con cada proveedor.\n• Los formularios con datos de pacientes no pasan por correo ni chat comunes.\n\n¿Ya está todo así?`
    );
    if (!si) return;
    const b = await mandar({ accion: "activar", id: f.id, confirmo: true });
    if (b?.ok) flash("HIPAA activado y avisado ✓");
  };

  return (
    <div className="mb-10">
      <h2 className="text-lg font-semibold">Firmas de clientes</h2>
      <p className="text-sm text-judo-fog/70">Un solo enlace: el cliente pone su empresa, lee, acepta y firma todo. Si maneja información de salud, también sale el BAA.</p>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(["es", "en"] as const).map((l) => (
          <div key={l} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-judo-lilac/25 bg-judo-purple/10 p-4">
            <div className="min-w-0">
              <p className="font-semibold text-white">{l === "es" ? "Enlace en español" : "Enlace en inglés"}</p>
              <p className="break-all text-sm text-judo-fog/70">{enlaceDe(l).replace("https://www.", "")}</p>
            </div>
            <button type="button" onClick={() => void copiar(enlaceDe(l))} className="rounded-full bg-emerald-400 px-4 py-2 text-xs font-bold text-judo-black hover:bg-emerald-300">
              Copiar enlace
            </button>
          </div>
        ))}
      </div>

      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} className={`${boton} mt-3`}>
        {abierto ? "Cerrar" : "Mandar a firmar a un cliente"}
      </button>
      {abierto && (
        <div className="mt-3 rounded-xl border border-judo-lilac/20 bg-white/[0.03] p-4">
          <p className="text-sm text-judo-fog/70">El contrato sale con este precio escrito. Pon su correo: se lo mando y se lo recuerdo hasta que firme. Sin correo, solo crea el enlace.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-judo-fog/70">
              Idioma
              <select value={idioma} onChange={(e) => { const l = e.target.value as "es" | "en"; setIdioma(l); setC({ ...c, plan: PLANES[n].nombre[l] }); }} className={`${campo} mt-1`}>
                <option value="es" className="bg-judo-black">Español</option>
                <option value="en" className="bg-judo-black">Inglés</option>
              </select>
            </label>
            <label className="text-xs text-judo-fog/70">
              Plan
              <select value={n} onChange={(e) => elegir(Number(e.target.value))} className={`${campo} mt-1`}>
                {PLANES.map((p, i) => (
                  <option key={p.nombre.es} value={i} className="bg-judo-black">{p.nombre.es}{p.precio ? ` · $${p.precio}` : ""}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-judo-fog/70">
              Nombre del plan en el contrato
              <input value={c.plan} onChange={(e) => setC({ ...c, plan: e.target.value })} maxLength={80} className={`${campo} mt-1`} />
            </label>
            <label className="text-xs text-judo-fog/70">
              Precio al mes (USD)
              <input type="number" min={1} inputMode="decimal" value={c.precio} onChange={(e) => setC({ ...c, precio: e.target.value })} className={`${campo} mt-1`} />
            </label>
            <label className="text-xs text-judo-fog/70">
              Cuota de inicio (0 si no lleva)
              <input type="number" min={0} inputMode="decimal" value={c.cuota} onChange={(e) => setC({ ...c, cuota: e.target.value })} className={`${campo} mt-1`} />
            </label>
            <label className="text-xs text-judo-fog/70">
              Plazo
              <select value={c.plazo} onChange={(e) => setC({ ...c, plazo: e.target.value })} className={`${campo} mt-1`}>
                <option value="libre" className="bg-judo-black">Sin plazo mínimo</option>
                <option value="12" className="bg-judo-black">12 meses</option>
              </select>
            </label>
            <label className="text-xs text-judo-fog/70">
              Correo del cliente
              <input type="email" inputMode="email" autoCapitalize="none" value={c.correo} onChange={(e) => setC({ ...c, correo: e.target.value })} maxLength={160} className={`${campo} mt-1`} />
            </label>
            <label className="text-xs text-judo-fog/70 sm:col-span-2">
              Empresa (opcional; el cliente la puede corregir)
              <input value={c.empresa} onChange={(e) => setC({ ...c, empresa: e.target.value })} maxLength={160} className={`${campo} mt-1`} />
            </label>
          </div>
          <button type="button" disabled={ocupado || !(Number(c.precio) > 0) || !c.plan.trim()} onClick={() => void crear()} className="mt-3 rounded-full bg-emerald-400 px-5 py-2 text-xs font-bold text-judo-black hover:bg-emerald-300 disabled:opacity-50">
            {c.correo.trim() ? "Mandar a firmar" : "Crear y copiar enlace"}
          </button>
          {creado && <p className="mt-3 break-all text-sm text-emerald-200">{creado}</p>}
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {!error && filas?.length === 0 && <p className="mt-4 text-sm text-judo-fog/60">Todavía no ha firmado nadie. Manda el enlace y aparecen aquí.</p>}
      {!error && filas && filas.length > 0 && (
        <ul className="mt-4 divide-y divide-judo-lilac/10 rounded-xl border border-judo-lilac/20">
          {filas.map((f) => {
            const firmados = f.registro.filter((r) => r.firmado_at).length;
            const listo = firmada(f);
            return (
              <li key={f.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="font-semibold text-white">
                    {f.empresa ?? "Sin empresa todavía"}
                    {nuevas.has(f.id) && <span className="ml-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-judo-black">Nuevo</span>}
                  </p>
                  {f.nombre && <p className="text-sm text-judo-fog/75">{f.nombre}, {f.cargo}</p>}
                  {f.correo && <p className="text-sm text-judo-fog/75 [overflow-wrap:anywhere]">{[f.correo, f.telefono, f.website].filter(Boolean).join(" · ")}</p>}
                  <p className="mt-1 text-xs text-judo-fog/60">
                    {f.terminos?.precioMensual ? `${f.terminos.plan ?? "Plan"} $${f.terminos.precioMensual}/mes · ` : ""}
                    {f.hipaa === null ? "" : f.hipaa ? "HIPAA: sí · " : "HIPAA: no · "}
                    {f.firmado_at ? `firmado el ${fecha(f.firmado_at)}` : `creado el ${fecha(f.created_at)}`} · {f.codigo}
                  </p>
                  {!listo && f.terminos?.envio && (
                    <p className={`mt-1 text-xs [overflow-wrap:anywhere] ${f.terminos.envio.fallo ? "text-red-300" : "text-judo-fog/75"}`}>
                      {f.terminos.envio.fallo
                        ? `No le llega a ${f.terminos.envio.correo}. Verifica el correo.`
                        : `${f.terminos.envio.enviados.length} ${f.terminos.envio.enviados.length === 1 ? "correo" : "correos"} a ${f.terminos.envio.correo} · ${f.terminos.envio.abierto_at ? `abrió el enlace el ${fecha(f.terminos.envio.abierto_at)}` : "todavía no abre el enlace"}${f.terminos.envio.pausado ? " · recordatorios en pausa" : ""}`}
                    </p>
                  )}
                  {f.correo_error && <p className="mt-1 text-xs text-amber-300">La copia no salió por correo: {f.correo_error}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ESTADO[f.estado].clase}`}>
                    {ESTADO[f.estado].texto}
                    {f.estado === "en_proceso" ? ` (${firmados} firmados)` : ""}
                  </span>
                  {listo && <button type="button" onClick={() => void pdf(f)} className={boton}>PDF</button>}
                  {listo && <button type="button" disabled={ocupado} onClick={() => void mandar({ accion: "reenviar", id: f.id }).then((b) => { if (b?.ok) flash("Copia enviada ✓"); })} className={boton}>Reenviar copia</button>}
                  {f.estado === "firmado" && <button type="button" disabled={ocupado} onClick={() => void activar(f)} className="rounded-full bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-judo-black disabled:opacity-50">Activar HIPAA</button>}
                  {!listo && (f.created_by || f.terminos?.envio) && <button type="button" onClick={() => void copiar(enlaceDe(f.locale, f.codigo))} className={boton}>Copiar enlace</button>}
                  {!listo && f.terminos?.envio && !f.terminos.envio.fallo && !f.terminos.envio.pausado && (
                    <>
                      <button type="button" disabled={ocupado} onClick={() => void mandar({ accion: "mandar", id: f.id }).then((b) => { if (b?.ok) flash("Recordatorio enviado ✓"); })} className={boton}>Recordar ahora</button>
                      <button type="button" disabled={ocupado} onClick={() => void mandar({ accion: "pausar", id: f.id })} className={boton}>Pausar</button>
                    </>
                  )}
                  {!listo && f.terminos?.envio?.pausado && <button type="button" disabled={ocupado} onClick={() => void mandar({ accion: "reanudar", id: f.id }).then((b) => { if (b?.ok) flash("Enviado otra vez ✓"); })} className={boton}>Reanudar</button>}
                  {!listo && (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => {
                        const correo = window.prompt("Correo del cliente. Se lo mando ahora y se lo recuerdo hasta que firme:", f.terminos?.envio?.correo ?? f.correo ?? "");
                        if (correo?.trim()) void mandar({ accion: "mandar", id: f.id, correo: correo.trim() }).then((b) => { if (b?.ok) flash(`Enviado a ${correo.trim()} ✓`); });
                      }}
                      className={f.terminos?.envio?.fallo ? "rounded-full bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-judo-black" : boton}
                    >
                      {f.terminos?.envio ? "Corregir correo" : "Mandar por correo"}
                    </button>
                  )}
                  <button type="button" disabled={ocupado} onClick={() => void borrar(f)} className="rounded-full border border-red-400/40 px-3.5 py-1.5 text-xs text-red-300 disabled:opacity-50">
                    Borrar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
