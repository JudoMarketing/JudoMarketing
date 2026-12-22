"use client";

/**
 * El cuestionario del Plan Citas (docs/CITAS.md), por pasos y de lo fácil a
 * lo difícil: primero el nombre del negocio, al final las condiciones (pie en
 * la puerta: un sí pequeño lleva al grande). Una barra de avance dice cuánto
 * falta. Hoy no se paga ni se pide tarjeta (Junior, 22 dic 2026: «trabajamos
 * primero, cobramos luego»): se paga al aprobar el borrador.
 *
 * - El avance se guarda en este dispositivo (localStorage) y se retoma al
 *   volver. Se lee DESPUÉS de montar, nunca en el primer render (rompe la
 *   hidratación), y no se guarda antes de haberlo retomado (CEREBRO, sección 3).
 * - Cada paso sube la página al empezar (el contenido cambia, la página no).
 * - Todo campo tiene 16 px de letra (citas.css): el iPhone no hace zoom.
 * - El logo y las fotos se suben con un permiso de un solo uso que da el
 *   servidor (/api/citas/subir). Si la subida no está disponible, se dice y
 *   se puede seguir: se mandan después por correo.
 * - Al pasar el paso 1 (negocio, nombre y teléfono), /api/citas/contacto le
 *   avisa a Junior por correo: si no termina, ya tiene cómo llamarle.
 * - Al final, /api/citas/pedido guarda el pedido, avisa a Junior y le manda
 *   al cliente la confirmación por correo. Aquí se muestra la pantalla de
 *   «Listo» (lo mismo con `terminado`, que además borra el avance guardado).
 *
 * Los campos viven FUERA del componente: definidos adentro, React los
 * vuelve a montar con cada tecla y el cursor se sale (IntakeForm.tsx).
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import CasillaSms from "@/components/CasillaSms";
import Icono from "@/components/Icono";
import { getSupabase } from "@/lib/supabase";
import { safeUuid } from "@/lib/safe";
import { PLAN_CITAS } from "@/lib/pricing";
import {
  BUCKET_CITAS,
  DURACIONES,
  MAX_ARCHIVO,
  MAX_FOTOS,
  TIPOS_ARCHIVO,
  WHATSAPP_CITAS,
  dictCitas,
  type DictCitas,
} from "@/content/citas";
import {
  DIAS,
  SERVICIO_VACIO,
  TOTAL_PASOS,
  datosIniciales,
  faltaEnPaso,
  type Cancelacion,
  type DatosCitas,
  type Domicilio,
} from "@/lib/citas-datos";

const CLAVE = "judo-citas-pedido-v1";
/** El teléfono del último contacto del paso 1 que ya se avisó (para no repetir). */
const CLAVE_CONTACTO = "judo-citas-contacto-v1";
type F = DictCitas["form"];

function Etiqueta({ texto, requerido, opcional, ayuda, htmlFor }: { texto: string; requerido?: boolean; opcional?: string; ayuda?: string; htmlFor?: string }) {
  return (
    <div className="mb-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-judo-fog/90">
        {texto}
        {requerido && <span className="text-amber-300"> *</span>}
        {opcional && <span className="font-normal text-judo-fog/45"> ({opcional})</span>}
      </label>
      {ayuda && <p className="mt-1 text-sm text-pretty text-judo-fog/55">{ayuda}</p>}
    </div>
  );
}

function Campo({
  etiqueta,
  valor,
  onChange,
  requerido,
  opcional,
  ayuda,
  invalido,
  tipo = "text",
  autoComplete,
  inputMode,
  placeholder,
  lista,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  requerido?: boolean;
  opcional?: string;
  ayuda?: string;
  invalido?: boolean;
  tipo?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "url" | "numeric";
  placeholder?: string;
  lista?: string[];
}) {
  const id = useId();
  return (
    <div>
      <Etiqueta texto={etiqueta} requerido={requerido} opcional={opcional} ayuda={ayuda} htmlFor={id} />
      <input
        id={id}
        type={tipo}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="citas-campo"
        aria-invalid={invalido || undefined}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        list={lista ? `${id}-lista` : undefined}
        maxLength={300}
      />
      {lista && (
        <datalist id={`${id}-lista`}>
          {lista.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
      )}
    </div>
  );
}

function Opcion({ nombre, valor, marcada, onChange, children }: { nombre: string; valor: string; marcada: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="citas-opcion">
      <input type="radio" name={nombre} value={valor} checked={marcada} onChange={onChange} />
      <span className="text-base">{children}</span>
    </label>
  );
}

function Casilla({ marcada, onChange, children }: { marcada: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="citas-opcion">
      <input type="checkbox" checked={marcada} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-base text-pretty">{children}</span>
    </label>
  );
}

/** Subir el logo o las fotos: pide el permiso al servidor y sube con él. */
function Subida({
  etiqueta,
  ayuda,
  rutas,
  max,
  carpeta,
  t,
  onCambio,
}: {
  etiqueta: string;
  ayuda?: string;
  rutas: string[];
  max: number;
  carpeta: string;
  t: F;
  onCambio: (rutas: string[]) => void;
}) {
  const id = useId();
  const [subiendo, setSubiendo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const subir = async (lista: FileList | null) => {
    if (!lista?.length || subiendo) return;
    setSubiendo(true);
    setFallo(false);
    const nuevas: string[] = [];
    for (const archivo of Array.from(lista).slice(0, Math.max(0, max - rutas.length))) {
      if (!TIPOS_ARCHIVO.includes(archivo.type) || archivo.size > MAX_ARCHIVO) {
        setFallo(true);
        continue;
      }
      try {
        const r = await fetch("/api/citas/subir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ carpeta, tipo: archivo.type, tamano: archivo.size }),
        });
        const d = (await r.json().catch(() => ({}))) as { ruta?: string; token?: string };
        if (!r.ok || !d.ruta || !d.token) throw new Error("sin permiso");
        const { error } = await getSupabase().storage.from(BUCKET_CITAS).uploadToSignedUrl(d.ruta, d.token, archivo, { contentType: archivo.type });
        if (error) throw error;
        nuevas.push(d.ruta);
      } catch {
        setFallo(true);
      }
    }
    if (nuevas.length) onCambio([...rutas, ...nuevas].slice(0, max));
    setSubiendo(false);
    if (input.current) input.current.value = "";
  };

  return (
    <div>
      <Etiqueta texto={etiqueta} opcional={t.opcional} ayuda={ayuda} htmlFor={id} />
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={id} className={`citas-btn-sec cursor-pointer ${subiendo || rutas.length >= max ? "pointer-events-none opacity-50" : ""}`}>
          {subiendo ? t.subiendo : t.subir}
        </label>
        <input
          ref={input}
          id={id}
          type="file"
          accept={TIPOS_ARCHIVO.join(",")}
          multiple={max > 1}
          className="sr-only"
          onChange={(e) => subir(e.target.files)}
          disabled={subiendo || rutas.length >= max}
        />
        {rutas.length > 0 && (
          <>
            <span className="text-sm text-emerald-300">{t.subido(rutas.length)}</span>
            <button type="button" onClick={() => onCambio([])} className="min-h-11 text-sm text-judo-fog/60 underline underline-offset-4">
              {t.quitar}
            </button>
          </>
        )}
      </div>
      <p className="mt-2 text-xs text-judo-fog/45">{t.tipoArchivo}</p>
      {fallo && <p className="mt-2 text-sm text-amber-300">{t.noSubio}</p>}
    </div>
  );
}

export default function CitasCuestionario({ locale, terminado = false }: { locale: "es" | "en"; terminado?: boolean }) {
  const t = dictCitas(locale).form;
  const [paso, setPaso] = useState(1);
  const [datos, setDatos] = useState<DatosCitas>(datosIniciales);
  const [carpeta, setCarpeta] = useState("");
  const [restaurado, setRestaurado] = useState(false);
  const [mostrarFaltas, setMostrarFaltas] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<"" | "envio">("");
  const [hecho, setHecho] = useState(terminado);
  const [trampa, setTrampa] = useState("");
  const primerPaso = useRef(true);

  // Retomar lo guardado (después de montar) o, si ya terminó, borrarlo.
  useEffect(() => {
    try {
      if (terminado) {
        localStorage.removeItem(CLAVE);
        return;
      }
      const crudo = localStorage.getItem(CLAVE);
      const g = crudo ? (JSON.parse(crudo) as { paso?: number; datos?: Partial<DatosCitas>; carpeta?: string }) : null;
      if (g?.datos) setDatos({ ...datosIniciales(), ...g.datos });
      if (g?.paso && g.paso >= 1 && g.paso <= TOTAL_PASOS) setPaso(g.paso);
      setCarpeta(g?.carpeta && /^[0-9a-f-]{36}$/i.test(g.carpeta) ? g.carpeta : safeUuid());
    } catch {
      setCarpeta(safeUuid());
    }
    setRestaurado(true);
  }, [terminado]);

  useEffect(() => {
    if (!restaurado || terminado || hecho) return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ paso, datos, carpeta }));
    } catch {
      /* sin almacenamiento: se sigue igual */
    }
  }, [restaurado, terminado, hecho, paso, datos, carpeta]);

  // Cada paso empieza arriba (no en la primera carga).
  useEffect(() => {
    if (primerPaso.current) {
      primerPaso.current = false;
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
    // Arriba del todo, ahora y en el siguiente cuadro (como VueltaArriba).
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
  }, [paso]);

  if (hecho) return <Listo t={t} />;

  const set = <K extends keyof DatosCitas>(k: K, v: DatosCitas[K]) => setDatos((d) => ({ ...d, [k]: v }));
  const faltas = faltaEnPaso(paso, datos);
  const falta = (k: string) => mostrarFaltas && faltas.includes(k);
  // Lo que pagará al aprobar por el dominio (hoy no paga nada).
  const dominio = datos.tieneDominio === "no" ? PLAN_CITAS.dominio : 0;

  const siguiente = () => {
    if (faltas.length) {
      setMostrarFaltas(true);
      return;
    }
    if (paso === 1) avisarContacto();
    setMostrarFaltas(false);
    setPaso((p) => Math.min(TOTAL_PASOS, p + 1));
  };

  // El contacto del paso 1, guardado apenas lo pone (Junior, 21 dic 2026):
  // si no termina, a Junior le llega un correo con su nombre y teléfono para
  // ayudarle. Una vez por teléfono en este dispositivo; nunca frena el paso.
  const avisarContacto = () => {
    const tel = datos.telefono.replace(/\D/g, "");
    try {
      if (localStorage.getItem(CLAVE_CONTACTO) === tel) return;
      localStorage.setItem(CLAVE_CONTACTO, tel);
    } catch {
      /* sin almacenamiento: se avisa igual */
    }
    void fetch("/api/citas/contacto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale,
        trampa,
        datos: { negocio: datos.negocio, tipo: datos.tipo, ciudad: datos.ciudad, contacto: datos.contacto, telefono: datos.telefono },
      }),
      keepalive: true,
    }).catch(() => {});
  };
  const atras = () => {
    setMostrarFaltas(false);
    setError("");
    setPaso((p) => Math.max(1, p - 1));
  };

  const enviar = async () => {
    if (enviando) return;
    for (let p = 1; p <= TOTAL_PASOS; p++) {
      if (faltaEnPaso(p, datos).length) {
        setPaso(p);
        setMostrarFaltas(true);
        return;
      }
    }
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/citas/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, datos, trampa }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (r.ok && d.ok) {
        // Recibido: se borra el avance de este dispositivo y se muestra «Listo».
        try {
          localStorage.removeItem(CLAVE);
        } catch {
          /* nada */
        }
        setHecho(true);
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        return;
      }
      setError("envio");
    } catch {
      setError("envio");
    }
    setEnviando(false);
  };

  const progreso = Math.round((paso / TOTAL_PASOS) * 100);

  return (
    <div>
      {/* Avance */}
      <div className="mb-6">
        <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
          <span className="font-semibold text-judo-fog/85">{t.paso(paso, TOTAL_PASOS)}</span>
          <span className="truncate text-judo-fog/55">{t.pasos[paso - 1]}</span>
        </div>
        <div className="citas-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso} aria-label={t.paso(paso, TOTAL_PASOS)}>
          <span style={{ width: `${progreso}%` }} />
        </div>
      </div>

      <form
        className="svc-card flex flex-col gap-6 p-5 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (paso < TOTAL_PASOS) siguiente();
          else void enviar();
        }}
        noValidate
      >
        <h2 className="text-2xl font-bold text-balance">{t.pasos[paso - 1]}</h2>

        {/* La trampa para robots: una persona no la ve ni la llena. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
          </label>
        </div>

        {paso === 1 && (
          <>
            <Campo etiqueta={t.negocio} valor={datos.negocio} onChange={(v) => set("negocio", v)} requerido invalido={falta("negocio")} autoComplete="organization" />
            <Campo etiqueta={t.tipo} ayuda={t.tipoAyuda} valor={datos.tipo} onChange={(v) => set("tipo", v)} requerido invalido={falta("tipo")} lista={t.tipos} />
            <Campo etiqueta={t.ciudad} valor={datos.ciudad} onChange={(v) => set("ciudad", v)} requerido invalido={falta("ciudad")} autoComplete="address-level2" />
            <Campo etiqueta={t.contacto} valor={datos.contacto} onChange={(v) => set("contacto", v)} requerido invalido={falta("contacto")} autoComplete="name" />
            <Campo
              etiqueta={t.telefono}
              ayuda={t.telefonoAyuda}
              valor={datos.telefono}
              onChange={(v) => set("telefono", v)}
              requerido
              invalido={falta("telefono")}
              tipo="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+1 305 555 0123"
            />
          </>
        )}

        {paso === 2 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-judo-fog/90">
                {t.tieneDominio}
                <span className="text-amber-300"> *</span>
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Opcion nombre="dominio" valor="si" marcada={datos.tieneDominio === "si"} onChange={() => set("tieneDominio", "si")}>
                  {t.si}
                </Opcion>
                <Opcion nombre="dominio" valor="no" marcada={datos.tieneDominio === "no"} onChange={() => set("tieneDominio", "no")}>
                  {t.no}
                </Opcion>
              </div>
              {falta("tieneDominio") && <p className="mt-2 text-sm text-amber-300">{t.falta}</p>}
            </fieldset>
            {datos.tieneDominio === "si" && (
              <>
                <Campo
                  etiqueta={t.dominio}
                  valor={datos.dominio}
                  onChange={(v) => set("dominio", v)}
                  requerido
                  invalido={falta("dominio")}
                  inputMode="url"
                  placeholder="tunegocio.com"
                  autoComplete="url"
                />
                <div>
                  <Etiqueta texto={t.registrador} opcional={t.opcional} />
                  <select className="citas-campo" value={datos.registrador} onChange={(e) => set("registrador", e.target.value)} aria-label={t.registrador}>
                    <option value="">-</option>
                    {t.registradores.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            {datos.tieneDominio === "no" && (
              <>
                <div>
                  <Etiqueta texto={t.nombres} ayuda={t.nombresAyuda} requerido />
                  <div className="grid gap-3">
                    {[0, 1, 2].map((i) => (
                      <input
                        key={i}
                        className="citas-campo"
                        value={datos.nombres[i]}
                        aria-label={`${t.nombres} ${i + 1}`}
                        aria-invalid={(falta("nombres") && i === 0) || undefined}
                        placeholder={`${i + 1}. ${locale === "es" ? "minegocio.com" : "mybusiness.com"}`}
                        maxLength={80}
                        onChange={(e) => {
                          const n = [...datos.nombres] as DatosCitas["nombres"];
                          n[i] = e.target.value;
                          set("nombres", n);
                        }}
                      />
                    ))}
                  </div>
                </div>
                <p className="rounded-xl border border-[#b98cff]/40 bg-[#7b2dff]/10 px-4 py-3 text-sm text-pretty text-judo-fog/85">{t.avisoDominio}</p>
              </>
            )}
          </>
        )}

        {paso === 3 && (
          <>
            <p className="-mt-3 text-sm text-pretty text-judo-fog/60">{t.serviciosAyuda}</p>
            {datos.servicios.map((s, i) => {
              const cambiar = (cambio: Partial<typeof s>) =>
                set(
                  "servicios",
                  datos.servicios.map((x, k) => (k === i ? { ...x, ...cambio } : x))
                );
              return (
                <div key={i} className="citas-fila">
                  <div className="citas-fila-servicio grid gap-3">
                    <Campo etiqueta={t.servicio} valor={s.nombre} onChange={(v) => cambiar({ nombre: v })} requerido={i === 0} invalido={falta("servicios") && i === 0} />
                    <div>
                      <Etiqueta texto={t.duracion} />
                      <select className="citas-campo" value={s.duracion} onChange={(e) => cambiar({ duracion: e.target.value })} aria-label={t.duracion}>
                        {DURACIONES.map((m) => (
                          <option key={m} value={String(m)}>
                            {t.minutos(m)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Campo etiqueta={t.precio} valor={s.precio} onChange={(v) => cambiar({ precio: v })} placeholder="$35" inputMode="text" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex min-h-11 items-center gap-3 text-sm text-judo-fog/80">
                      <input type="checkbox" className="h-5 w-5 accent-[#7b2dff]" checked={s.desde} onChange={(e) => cambiar({ desde: e.target.checked })} />
                      {t.desde}
                    </label>
                    {datos.servicios.length > 1 && (
                      <button
                        type="button"
                        className="min-h-11 text-sm text-judo-fog/60 underline underline-offset-4"
                        onClick={() => set("servicios", datos.servicios.filter((_, k) => k !== i))}
                      >
                        {t.quitar}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {datos.servicios.length < 30 && (
              <button type="button" className="citas-btn-sec self-start" onClick={() => set("servicios", [...datos.servicios, { ...SERVICIO_VACIO }])}>
                + {t.otroServicio}
              </button>
            )}
          </>
        )}

        {paso === 4 && (
          <>
            <div>
              <Etiqueta texto={t.horario} requerido />
              {DIAS.map((k, i) => {
                const dia = datos.dias[k];
                const cambiar = (cambio: Partial<typeof dia>) => set("dias", { ...datos.dias, [k]: { ...dia, ...cambio } });
                return (
                  <div key={k} className="citas-dia">
                    <label className="flex min-h-11 items-center gap-3 font-semibold">
                      <input type="checkbox" className="h-5 w-5 accent-[#7b2dff]" checked={dia.abierto} onChange={(e) => cambiar({ abierto: e.target.checked })} />
                      {t.dias[i]}
                    </label>
                    {dia.abierto ? (
                      <div className="citas-dia-horas">
                        <input
                          type="time"
                          className="citas-campo"
                          value={dia.desde}
                          aria-label={`${t.dias[i]}: ${t.de}`}
                          aria-invalid={falta(`dia-${k}`) || undefined}
                          onChange={(e) => cambiar({ desde: e.target.value })}
                        />
                        <input
                          type="time"
                          className="citas-campo"
                          value={dia.hasta}
                          aria-label={`${t.dias[i]}: ${t.a}`}
                          aria-invalid={falta(`dia-${k}`) || undefined}
                          onChange={(e) => cambiar({ hasta: e.target.value })}
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-judo-fog/45">{t.cerrado}</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div>
              <Etiqueta texto={t.aLaVez} />
              <select className="citas-campo" value={datos.aLaVez} onChange={(e) => set("aLaVez", e.target.value)} aria-label={t.aLaVez}>
                {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {paso === 5 && (
          <>
            <Campo etiqueta={t.direccion} ayuda={t.direccionAyuda} valor={datos.direccion} onChange={(v) => set("direccion", v)} requerido invalido={falta("direccion")} autoComplete="street-address" />
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-judo-fog/90">{t.domicilio}</legend>
              <div className="grid gap-3">
                {(Object.keys(t.domicilios) as Domicilio[]).map((k) => (
                  <Opcion key={k} nombre="domicilio" valor={k} marcada={datos.domicilio === k} onChange={() => set("domicilio", k)}>
                    {t.domicilios[k]}
                  </Opcion>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {paso === 6 && (
          <>
            <Campo etiqueta={t.correo} ayuda={t.correoAyuda} valor={datos.correo} onChange={(v) => set("correo", v)} requerido invalido={falta("correo")} tipo="email" inputMode="email" autoComplete="email" />
            <Campo etiqueta={t.calendario} ayuda={t.calendarioAyuda} opcional={t.opcional} valor={datos.calendario} onChange={(v) => set("calendario", v)} invalido={falta("calendario")} tipo="email" inputMode="email" />
          </>
        )}

        {paso === 7 && (
          <>
            {carpeta && (
              <>
                <Subida etiqueta={t.logo} rutas={datos.logo} max={2} carpeta={carpeta} t={t} onCambio={(r) => set("logo", r)} />
                <Subida etiqueta={t.fotos} ayuda={t.fotosAyuda} rutas={datos.fotos} max={MAX_FOTOS} carpeta={carpeta} t={t} onCambio={(r) => set("fotos", r)} />
              </>
            )}
            {!datos.eligenColores && (
              <Campo etiqueta={t.colores} ayuda={t.coloresAyuda} opcional={t.opcional} valor={datos.colores} onChange={(v) => set("colores", v)} />
            )}
            <Casilla marcada={datos.eligenColores} onChange={(v) => set("eligenColores", v)}>
              {t.eligen}
            </Casilla>
            <Campo etiqueta={t.perfil} opcional={t.opcional} valor={datos.perfilGoogle} onChange={(v) => set("perfilGoogle", v)} inputMode="url" placeholder="https://g.page/…" />
            <Campo etiqueta={t.instagram} opcional={t.opcional} valor={datos.instagram} onChange={(v) => set("instagram", v)} placeholder="@" />
            <Campo etiqueta={t.facebook} opcional={t.opcional} valor={datos.facebook} onChange={(v) => set("facebook", v)} />
            <Campo etiqueta={t.otras} opcional={t.opcional} valor={datos.otras} onChange={(v) => set("otras", v)} />
          </>
        )}

        {paso === 8 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-judo-fog/90">{t.cancelacion}</legend>
              <div className="grid gap-3">
                {(Object.keys(t.cancelaciones) as Cancelacion[]).map((k) => (
                  <Opcion key={k} nombre="cancelacion" valor={k} marcada={datos.cancelacion === k} onChange={() => set("cancelacion", k)}>
                    {t.cancelaciones[k]}
                  </Opcion>
                ))}
              </div>
            </fieldset>
            {datos.cancelacion === "otra" && (
              <div>
                <Etiqueta texto={t.cancelacionTexto} />
                <textarea
                  className="citas-campo"
                  rows={4}
                  maxLength={600}
                  value={datos.cancelacionTexto}
                  onChange={(e) => set("cancelacionTexto", e.target.value)}
                  aria-label={t.cancelacionTexto}
                />
              </div>
            )}
          </>
        )}

        {paso === 9 && (
          <>
            <div className="rounded-2xl border border-[#b98cff]/40 bg-[#7b2dff]/10 p-5 text-center">
              <p className="text-2xl font-bold">{t.hoyTitulo}</p>
              <p className="mt-2 text-sm text-pretty text-judo-fog/75">{t.hoyNota(dominio)}</p>
            </div>
            <div>
              <h3 className="text-base font-bold">{t.resumen}</h3>
              <ul className="mt-2 space-y-1 text-sm text-judo-fog/75">
                <li className="break-words">
                  <b className="text-judo-fog/90">{datos.negocio}</b> · {datos.tipo} · {datos.ciudad}
                </li>
                <li className="break-words">{datos.tieneDominio === "si" ? datos.dominio : datos.nombres.filter(Boolean).join(", ")}</li>
                <li className="break-words">
                  {datos.servicios.filter((s) => s.nombre.trim()).map((s) => s.nombre).join(", ")}
                </li>
                <li className="break-words">
                  {datos.contacto} · {datos.correo}
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-base font-bold">{t.condicionesTitulo}</h3>
              <ul className="mt-3 space-y-2">
                {t.condiciones.map((c) => (
                  <li key={c} className="svc-check text-sm text-judo-fog/80">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <label className="citas-opcion" data-invalido={falta("terminos") || undefined}>
              <input type="checkbox" checked={datos.terminos} onChange={(e) => set("terminos", e.target.checked)} aria-invalid={falta("terminos") || undefined} />
              <span className="text-base text-pretty">
                {t.terminos}{" "}
                <Link href="/legal" target="_blank" className="text-[#b98cff] underline underline-offset-2">
                  {t.terminosEnlace}
                </Link>
                .<span className="text-amber-300"> *</span>
              </span>
            </label>
            {/* La casilla de SMS de su cuenta: aparte, desmarcada y opcional (docs/SMS-CONSENTIMIENTO.md). */}
            <CasillaSms locale={locale} telefono={datos.telefono} onTelefono={(v) => set("telefono", v)} marcada={datos.sms} onMarcada={(v) => set("sms", v)} conTelefono={false} />
          </>
        )}

        {mostrarFaltas && faltas.length > 0 && <p className="text-sm font-semibold text-amber-300">{t.falta}</p>}
        {error === "envio" && (
          <p role="alert" className="text-sm text-amber-300">
            {t.errorEnvio}{" "}
            <a href={WHATSAPP_CITAS} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t.escribenos}
            </a>
            .
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {paso > 1 ? (
            <button type="button" className="citas-btn-sec" onClick={atras} disabled={enviando}>
              ← {t.atras}
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className="svc-btn min-h-12 sm:w-auto sm:min-w-[16rem]" disabled={enviando}>
            {paso < TOTAL_PASOS ? `${t.siguiente} →` : enviando ? t.enviando : `${t.enviar} →`}
          </button>
        </div>
        {paso === TOTAL_PASOS && <p className="-mt-2 text-center text-xs text-pretty text-judo-fog/50">{t.nota}</p>}
      </form>
      <p className="mt-4 text-center text-xs text-judo-fog/45">{t.guardado}</p>
    </div>
  );
}

/** La pantalla de «Listo»: hoy no paga nada, el borrador llega en máximo 2 días. */
function Listo({ t }: { t: DictCitas["form"] }) {
  return (
    <div role="status" className="svc-card p-6 text-center sm:p-10">
      <Icono nombre="check" tamano={44} className="mx-auto text-[#b98cff]" />
      <h2 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t.listoTitulo}</h2>
      <p className="mt-4 text-lg font-semibold" style={{ color: "var(--svc-luz)" }}>
        {t.listoHoy}
      </p>
      <ul className="mx-auto mt-6 max-w-md space-y-3 text-left">
        {t.listoTexto.map((x) => (
          <li key={x} className="svc-check text-judo-fog/85">
            {x}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-pretty text-judo-fog/60">{t.listoCorreo}</p>
      <a href={WHATSAPP_CITAS} target="_blank" rel="noopener noreferrer" className="citas-btn-sec mt-6">
        {t.whatsapp}
      </a>
    </div>
  );
}
