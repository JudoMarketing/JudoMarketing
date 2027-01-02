"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  dictBorrador,
  NECESIDADES_BORRADOR,
  PAISES_BORRADOR,
  PALETAS_BORRADOR,
  esPromoBorrador,
  PROMO_BORRADOR,
  RUBROS_BORRADOR,
  type Necesidad,
  type Pais,
  type Paleta,
  type Rubro,
} from "@/content/borrador";
import Avance from "@/components/borrador/Avance";
import Bandera from "@/components/borrador/Bandera";
import Escena from "@/components/borrador/Escenas";
import Funcion from "@/components/borrador/Funciones";
import TuPagina from "@/components/borrador/TuPagina";
import "@/components/borrador/borrador.css";

/**
 * El formulario del borrador gratis, en cinco pasos cortos (Junior, 27 dic
 * 2026). Obligatorios, como siempre: negocio, tipo, nombre y correo. Manda a
 * /api/borrador, que lo guarda en el formulario de arranque y avisa a Junior.
 *
 * - La muestra de la página (TuPagina) se arma con cada respuesta.
 * - El avance se guarda en sessionStorage (se va al cerrar la pestaña) y se
 *   borra al enviar. Se lee DESPUÉS de montar y no se guarda antes de haberlo
 *   leído (CEREBRO, sección 3).
 * - Cada paso deja a la vista su comienzo, debajo de la cabecera fija, y el
 *   foco va al título (nunca a un campo: abriría el teclado).
 * - La barra de abajo se queda pegada para el pulgar, pero se suelta mientras
 *   se escribe en un campo: así no tapa nada con el teclado abierto.
 * - ?promo=ve-co-us (el video para Venezuela, Colombia y EE. UU.) enciende la cinta y viaja
 *   en el pedido. Cualquier otro valor se ignora.
 */

const WHATSAPP = "https://wa.me/13059349981";
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CLAVE = "judo-borrador-v1";
const TOTAL = 5;
const MAX_HISTORIA = 900;
/** Lo que toma cada paso, en segundos: para decir cuánto falta. */
const SEGUNDOS = [15, 20, 15, 45, 25];

const VACIO = {
  rubro: "" as Rubro | "",
  otroTipo: "",
  negocio: "",
  pais: "" as Pais | "",
  otroPais: "",
  ciudad: "",
  necesidades: [] as Necesidad[],
  historia: "",
  redes: "",
  paleta: "" as Paleta | "",
  nombre: "",
  correo: "",
  telefono: "",
};
type Datos = typeof VACIO;
type ConError = "rubro" | "otroTipo" | "negocio" | "nombre" | "correo";

/** Lo guardado se revisa campo por campo: puede venir de una versión vieja. */
function leerGuardado(): { d: Datos; paso: number; llegado: number; promo: boolean } | null {
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
    if (!g || typeof g !== "object" || typeof g.d !== "object" || !g.d) return null;
    const t = (k: keyof Datos, max: number) => (typeof g.d[k] === "string" ? g.d[k].slice(0, max) : "");
    const de = <T extends string>(lista: readonly T[], v: unknown): T | "" => (lista.includes(v as T) ? (v as T) : "");
    const num = (v: unknown) => (Number.isInteger(v) ? Math.min(TOTAL, Math.max(1, v as number)) : 1);
    const llegado = num(g.llegado);
    return {
      d: {
        rubro: de(RUBROS_BORRADOR, g.d.rubro),
        otroTipo: t("otroTipo", 80),
        negocio: t("negocio", 120),
        pais: de(PAISES_BORRADOR, g.d.pais),
        otroPais: t("otroPais", 60),
        ciudad: t("ciudad", 80),
        necesidades: NECESIDADES_BORRADOR.filter((n) => Array.isArray(g.d.necesidades) && g.d.necesidades.includes(n)),
        historia: t("historia", MAX_HISTORIA),
        redes: t("redes", 120),
        paleta: de(PALETAS_BORRADOR, g.d.paleta),
        nombre: t("nombre", 80),
        correo: t("correo", 160),
        telefono: t("telefono", 40),
      },
      paso: Math.min(num(g.paso), llegado),
      llegado,
      promo: g.promo === true,
    };
  } catch {
    return null;
  }
}

function borrarGuardado() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // Sin sessionStorage (modo privado viejo) no hay nada que borrar
  }
}

function Campo({
  etiqueta,
  valor,
  onChange,
  max,
  requerido,
  opcional,
  ayuda,
  ejemplo,
  tipo = "text",
  autoComplete,
  autoCapitalize,
  inputMode,
  error,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  max: number;
  requerido?: boolean;
  opcional?: string;
  ayuda?: string;
  ejemplo?: string;
  tipo?: string;
  autoComplete?: string;
  autoCapitalize?: string;
  inputMode?: "text" | "email" | "tel";
  error?: string;
}) {
  const id = useId();
  const describe = [error && `${id}-error`, ayuda && `${id}-ayuda`].filter(Boolean).join(" ");
  return (
    <div className="bf-campo">
      <label htmlFor={id}>
        {etiqueta}
        {requerido && (
          <span className="bf-req" aria-hidden="true">
            {" "}
            *
          </span>
        )}
        {opcional && <span className="bf-opc"> ({opcional})</span>}
      </label>
      {ayuda && (
        <p id={`${id}-ayuda`} className="bf-ayuda">
          {ayuda}
        </p>
      )}
      <input
        id={id}
        type={tipo}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="citas-campo"
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        inputMode={inputMode}
        placeholder={ejemplo}
        aria-required={requerido || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe || undefined}
        maxLength={max}
      />
      {error && <Aviso id={`${id}-error`}>{error}</Aviso>}
    </div>
  );
}

function Aviso({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} className="bf-error">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" />
        <path d="M8 4.5v4.2M8 11.4v.1" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export default function BorradorForm({ locale }: { locale: string }) {
  const t = dictBorrador(locale).form;
  const [d, setD] = useState<Datos>(VACIO);
  const [paso, setPaso] = useState(1);
  const [llegado, setLlegado] = useState(1);
  /** Vino desde el repaso a cambiar algo: el botón lo devuelve allá. */
  const [editando, setEditando] = useState(false);
  const [intento, setIntento] = useState(false);
  const [promo, setPromo] = useState(false);
  const [trampa, setTrampa] = useState("");
  const [leido, setLeido] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<"" | "general" | "tope">("");
  const [listo, setListo] = useState<string | null>(null);

  const caja = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const historia = useRef<HTMLTextAreaElement>(null);
  const cambio = useRef(0);
  const id = useId();

  const set = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((p) => ({ ...p, [k]: v }));

  // Retomar lo guardado y mirar si viene del video, después de montar.
  useEffect(() => {
    const g = leerGuardado();
    if (g) {
      setD(g.d);
      setPaso(g.paso);
      setLlegado(g.llegado);
    }
    const deUrl = esPromoBorrador(new URLSearchParams(window.location.search).get("promo"));
    setPromo(deUrl || Boolean(g?.promo));
    setLeido(true);
  }, []);

  useEffect(() => {
    if (!leido || listo !== null) return;
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify({ d, paso, llegado, promo }));
    } catch {
      // Sin espacio o sin permiso: se sigue igual, solo que no se retoma
    }
  }, [d, paso, llegado, promo, leido, listo]);

  /** Deja a la vista el comienzo del paso (la barra de avance), debajo de la cabecera fija. */
  const alComienzo = useCallback(() => {
    const inicio = caja.current?.querySelector("form") ?? caja.current;
    if (!inicio) return;
    const cabecera = document.querySelector("header")?.offsetHeight ?? 0;
    const y = inicio.getBoundingClientRect().top + window.scrollY - cabecera;
    window.scrollTo({ top: Math.max(0, y), behavior: "instant" as ScrollBehavior });
  }, []);

  // Al cambiar de paso (o al terminar): foco al título y vista al comienzo.
  useEffect(() => {
    if (!cambio.current) return;
    titulo.current?.focus({ preventScroll: true });
    alComienzo();
    const raf = requestAnimationFrame(alComienzo);
    return () => cancelAnimationFrame(raf);
  }, [paso, listo, alComienzo]);

  const correo = d.correo.trim();
  const falla: Record<ConError, string> = {
    rubro: d.rubro ? "" : t.errores.rubro,
    otroTipo: d.rubro === "otro" && d.otroTipo.trim().length < 2 ? t.errores.otroTipo : "",
    negocio: d.negocio.trim().length < 2 ? t.errores.negocio : "",
    nombre: d.nombre.trim().length < 2 ? t.errores.nombre : "",
    correo: !correo ? t.errores.correoVacio : CORREO_RE.test(correo) ? "" : t.errores.correoMal,
  };
  const fallasDe = (n: number) =>
    n === 1 ? falla.rubro || falla.otroTipo : n === 2 ? falla.negocio : n === 5 ? falla.nombre || falla.correo : "";
  const ver = (k: ConError) => (intento ? falla[k] : "");

  // Cuánto lleva cada paso: por respuestas, y lleno cuando ya se pasó.
  const parte = [
    d.rubro ? (falla.otroTipo ? 0.5 : 1) : 0,
    (falla.negocio ? 0 : 0.6) + (d.pais ? 0.2 : 0) + (d.ciudad.trim() ? 0.2 : 0),
    d.necesidades.length ? 1 : 0,
    (d.historia.trim().length >= 60 ? 0.5 : d.historia.trim().length >= 10 ? 0.3 : 0) + (d.redes.trim() ? 0.25 : 0) + (d.paleta ? 0.25 : 0),
    (falla.nombre ? 0 : 0.5) + (falla.correo ? 0 : 0.5),
  ];
  const tramos = parte.map((v, i) => (i + 1 < llegado && !fallasDe(i + 1) ? 1 : Math.min(1, v)));
  const segundos = SEGUNDOS.reduce((s, x, i) => s + x * (1 - tramos[i]), 0);
  const total = tramos.reduce((a, b) => a + b, 0) / TOTAL;

  const irA = (n: number, desdeRepaso = false) => {
    cambio.current = Date.now();
    setIntento(false);
    setError("");
    setEditando(desdeRepaso);
    setLlegado((l) => Math.max(l, n));
    setPaso(n);
  };

  const mostrarFallas = () => {
    setIntento(true);
    // Después de pintar los errores: el primero que falla recibe el foco
    requestAnimationFrame(() => {
      caja.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido="true"] input')?.focus();
    });
  };

  const enviar = async () => {
    // Si algo obligatorio de antes quedó vacío, se vuelve a ese paso
    const roto = [1, 2].find((n) => fallasDe(n));
    if (roto) {
      irA(roto, true);
      mostrarFallas();
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/borrador", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          trampa,
          promo: promo ? PROMO_BORRADOR : undefined,
          datos: {
            rubro: d.rubro,
            tipo: d.rubro === "otro" ? d.otroTipo.trim() : d.rubro ? t.rubros[d.rubro].nombre : "",
            negocio: d.negocio.trim(),
            pais: d.pais,
            otroPais: d.pais === "otro" ? d.otroPais.trim() : "",
            ciudad: d.ciudad.trim(),
            necesidades: d.necesidades,
            notas: d.historia.trim(),
            redes: d.redes.trim(),
            paleta: d.paleta,
            nombre: d.nombre.trim(),
            correo,
            telefono: d.telefono.trim(),
          },
        }),
      });
      if (!r.ok) {
        setError(r.status === 429 ? "tope" : "general");
        return;
      }
      borrarGuardado();
      cambio.current = Date.now();
      setListo(correo);
    } catch {
      setError("general");
    } finally {
      setEnviando(false);
    }
  };

  const alSeguir = (e: React.FormEvent) => {
    e.preventDefault();
    // El segundo toque de un doble toque no cae en el botón del paso nuevo
    if (enviando || Date.now() - cambio.current < 350) return;
    if (fallasDe(paso)) return mostrarFallas();
    if (paso === TOTAL) return void enviar();
    irA(editando ? TOTAL : paso + 1);
  };

  const irDesdeLaBarra = (n: number) => {
    if (n > paso && fallasDe(paso)) return mostrarFallas();
    irA(n);
  };

  const ponerFrase = (frase: string) => {
    const v = d.historia.trimEnd();
    const nuevo = v ? `${v}${/[.!?:]$/.test(v) ? " " : ". "}${frase}` : frase;
    if (nuevo.length > MAX_HISTORIA) return;
    // De una vez, dentro del toque: si el foco llega después, el iPhone no abre
    // el teclado y se pierde lo primero que se escribe.
    flushSync(() => set("historia", nuevo));
    const c = historia.current;
    if (!c) return;
    c.focus();
    c.setSelectionRange(nuevo.length, nuevo.length);
    c.scrollTop = c.scrollHeight;
  };

  // Solo a quien viene del video: los métodos de pago se dicen por mensaje
  // (Junior, 27 dic 2026: «contactar para método de pago»).
  const pago = (
    <p className="bf-privacidad bf-pago">
      {t.pago}{" "}
      <a href={`${WHATSAPP}?text=${encodeURIComponent(t.pagoMensaje)}`} target="_blank" rel="noopener noreferrer">
        {t.pagoEnlace}
      </a>
    </p>
  );

  if (listo !== null) {
    return (
      <div ref={caja} className="bf-caja bf-listo">
        <div role="status">
          <svg viewBox="0 0 64 64" className="bf-listo-visto" aria-hidden="true">
            <circle cx="32" cy="32" r="29" />
            <path d="m20 33 8.5 8.5L45 24" />
          </svg>
          <h2 ref={titulo} tabIndex={-1}>
            {t.listoTitulo}
          </h2>
          <p>{t.listoTexto(listo)}</p>
        </div>
        <TuPagina locale={locale} d={d} siempreAbierta />
        <p className="bf-ayuda">{t.listoMuestra}</p>
        {promo && pago}
      </div>
    );
  }

  const r = d.rubro ? t.rubros[d.rubro] : t.rubros.otro;
  const idTitulo = `${id}-titulo`;
  const encabezado = (texto: string, ayuda: string, opcional?: boolean) => (
    <div className="bf-encabezado">
      <h2 id={idTitulo} ref={titulo} tabIndex={-1}>
        {texto}
        {opcional && <span className="bf-opc"> ({t.opcional})</span>}
      </h2>
      <p>{ayuda}</p>
    </div>
  );
  const largo = d.historia.trim().length;
  const nombreNecesidad = (n: Necesidad) => t.necesidades.find((x) => x.id === n)?.texto ?? n;
  const repaso = [
    {
      que: t.repasoFilas.negocio,
      valor: [d.negocio.trim(), d.rubro === "otro" ? d.otroTipo.trim() : r.nombre, d.ciudad.trim(), d.pais === "otro" ? d.otroPais.trim() : d.pais ? t.paises[d.pais] : ""]
        .filter(Boolean)
        .join("\u00a0· "),
      ir: 2,
    },
    { que: t.repasoFilas.hace, valor: d.necesidades.map(nombreNecesidad).join("\u00a0· "), ir: 3 },
    { que: t.repasoFilas.cuenta, valor: d.historia.trim(), ir: 4 },
    { que: t.repasoFilas.estilo, valor: d.paleta ? t.paletas[d.paleta] : "", ir: 4 },
  ];

  return (
    <div ref={caja} className="bf-caja">
      {promo && (
        <p className="bf-promo">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 4.5h14v11H3zM8.5 7.3l4 2.7-4 2.7z" />
          </svg>
          <span>{t.promo}</span>
        </p>
      )}
      <form onSubmit={alSeguir} noValidate className="bf-form">
        {/* La trampa para robots: una persona no la ve */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
          </label>
        </div>

        <Avance t={t} paso={paso} tramos={tramos} llegado={llegado} segundos={segundos} onIr={irDesdeLaBarra} />

        <aside className="bf-lado" aria-label={dictBorrador(locale).vista.titulo}>
          <div className="bf-lado-fijo">
            <p className="bf-lado-titulo">{dictBorrador(locale).vista.titulo}</p>
            <TuPagina locale={locale} d={d} />
          </div>
        </aside>

        <div key={paso} className="bf-paso">
          {paso === 1 && (
            <>
              {encabezado(t.rubroTitulo, t.rubroAyuda)}
              <div
                role="radiogroup"
                aria-labelledby={idTitulo}
                aria-required="true"
                aria-describedby={ver("rubro") ? `${id}-rubro` : undefined}
                data-invalido={ver("rubro") ? "true" : undefined}
                className="bf-rubros"
              >
                {RUBROS_BORRADOR.map((x) => (
                  <label key={x} className={`bf-tarjeta${x === "otro" ? " ancha" : ""}`}>
                    <input type="radio" name={`${id}-rubro`} value={x} checked={d.rubro === x} onChange={() => set("rubro", x)} />
                    <span className="bf-dibujo">
                      <Escena rubro={x} />
                    </span>
                    <span className="bf-tarjeta-nombre">{t.rubros[x].nombre}</span>
                    <Marca />
                  </label>
                ))}
              </div>
              {ver("rubro") && <Aviso id={`${id}-rubro`}>{ver("rubro")}</Aviso>}
              {d.rubro === "otro" && (
                <Campo etiqueta={t.otroTipo} ejemplo={t.otroTipoEjemplo} valor={d.otroTipo} onChange={(v) => set("otroTipo", v)} max={80} requerido error={ver("otroTipo")} />
              )}
            </>
          )}

          {paso === 2 && (
            <>
              {encabezado(t.negocioTitulo(r.tuyo), t.negocioAyuda)}
              <Campo
                etiqueta={t.negocio}
                ejemplo={t.negocioEjemplo}
                valor={d.negocio}
                onChange={(v) => set("negocio", v)}
                max={120}
                requerido
                autoComplete="organization"
                error={ver("negocio")}
              />
              <fieldset className="bf-grupo">
                <legend>
                  {t.pais} <span className="bf-opc">({t.opcional})</span>
                </legend>
                <div className="bf-paises">
                  {PAISES_BORRADOR.map((p) => (
                    <label key={p} className="bf-pais">
                      <input type="radio" name={`${id}-pais`} value={p} checked={d.pais === p} onChange={() => set("pais", p)} />
                      <Bandera pais={p} />
                      <span>{t.paises[p]}</span>
                    </label>
                  ))}
                </div>
                {promo && d.pais === "otro" && (
                  <p className="bf-nota" role="status">
                    {t.promoFuera}
                  </p>
                )}
              </fieldset>
              {d.pais === "otro" && (
                <Campo etiqueta={t.otroPais} opcional={t.opcional} valor={d.otroPais} onChange={(v) => set("otroPais", v)} max={60} autoComplete="country-name" />
              )}
              <Campo
                etiqueta={t.ciudad}
                opcional={t.opcional}
                ejemplo={t.ciudadEjemplo[d.pais || "otro"]}
                valor={d.ciudad}
                onChange={(v) => set("ciudad", v)}
                max={80}
                autoComplete="address-level2"
              />
            </>
          )}

          {paso === 3 && (
            <>
              {encabezado(t.quiereTitulo, t.quiereAyuda, true)}
              <div role="group" aria-labelledby={idTitulo} className="bf-funciones">
                {t.necesidades.map((n) => (
                  <label key={n.id} className="bf-funcion">
                    <input
                      type="checkbox"
                      checked={d.necesidades.includes(n.id)}
                      onChange={(e) => {
                        const si = e.target.checked;
                        setD((p) => ({ ...p, necesidades: si ? [...p.necesidades.filter((x) => x !== n.id), n.id] : p.necesidades.filter((x) => x !== n.id) }));
                      }}
                    />
                    <span className="bf-dibujo">
                      <Funcion id={n.id} />
                    </span>
                    <span className="bf-funcion-texto">
                      <b>{n.texto}</b>
                      <small>{n.nota}</small>
                      {d.rubro && r.sugerida === n.id && <em>{t.sugerido}</em>}
                    </span>
                    <Marca />
                  </label>
                ))}
              </div>
            </>
          )}

          {paso === 4 && (
            <>
              {encabezado(t.cuentaTitulo(r.tuyo), t.cuentaAyuda, true)}
              <div className="bf-cuenta">
                <div className="bf-guia">
                  <p id={`${id}-guia`}>{t.frasesAyuda}</p>
                  <ul aria-labelledby={`${id}-guia`}>
                    {r.guia.map((g) => {
                      const usada = d.historia.includes(g.frase.trim());
                      return (
                        <li key={g.frase}>
                          <button type="button" aria-disabled={usada} onClick={() => (usada ? historia.current?.focus() : ponerFrase(g.frase))}>
                            <span>
                              <b>{g.pregunta}</b>
                              <small>{g.frase.trim().replace(/:$/, "")}…</small>
                            </span>
                            <svg viewBox="0 0 12 12" aria-hidden="true">
                              {usada ? <path d="m2.5 6.5 2.5 2.5 4.5-5.5" /> : <path d="M6 2v8M2 6h8" />}
                            </svg>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="bf-campo">
                  <label htmlFor={`${id}-historia`}>{t.cuentaCampo}</label>
                  <textarea
                    id={`${id}-historia`}
                    ref={historia}
                    rows={5}
                    value={d.historia}
                    onChange={(e) => set("historia", e.target.value)}
                    className="citas-campo"
                    maxLength={MAX_HISTORIA}
                    aria-describedby={`${id}-largo${d.rubro === "salud" ? ` ${id}-salud` : ""}`}
                  />
                  <p id={`${id}-largo`} aria-live="polite" className={`bf-largo${largo >= 60 ? " bien" : ""}`}>
                    <i aria-hidden="true">
                      <b style={{ transform: `scaleX(${Math.min(1, largo / 120)})` }} />
                    </i>
                    {largo >= 60 ? t.largo.bien : largo >= 10 ? t.largo.poco : t.largo.nada}
                  </p>
                  {d.rubro === "salud" && (
                    <p id={`${id}-salud`} className="bf-nota">
                      {t.saludNota}
                    </p>
                  )}
                </div>
                <details className="bf-ejemplo">
                  <summary>{t.ejemploTitulo}</summary>
                  <blockquote>{r.ejemplo}</blockquote>
                  <p>{t.ejemploNota}</p>
                </details>
              </div>
              <Campo
                etiqueta={t.redes}
                opcional={t.opcional}
                ayuda={t.redesAyuda}
                ejemplo={t.redesEjemplo}
                valor={d.redes}
                onChange={(v) => set("redes", v)}
                max={120}
                autoComplete="off"
                autoCapitalize="none"
              />
              <fieldset className="bf-grupo">
                <legend>
                  {t.estilo} <span className="bf-opc">({t.opcional})</span>
                </legend>
                <p className="bf-ayuda">{t.estiloAyuda}</p>
                <div className="bf-paletas">
                  {PALETAS_BORRADOR.map((p) => (
                    <label key={p} className={`bf-paleta bf-paleta-${p}`}>
                      <input type="radio" name={`${id}-paleta`} value={p} checked={d.paleta === p} onChange={() => set("paleta", p)} />
                      {p !== "logo" && p !== "libre" && (
                        <i aria-hidden="true">
                          <b />
                          <b />
                          <b />
                        </i>
                      )}
                      <span>{t.paletas[p]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {paso === 5 && (
            <>
              {encabezado(t.contactoTitulo, t.contactoAyuda)}
              <Campo etiqueta={t.nombre} valor={d.nombre} onChange={(v) => set("nombre", v)} max={80} requerido autoComplete="name" error={ver("nombre")} />
              <Campo
                etiqueta={t.correo}
                ayuda={t.correoAyuda}
                valor={d.correo}
                onChange={(v) => set("correo", v)}
                max={160}
                requerido
                tipo="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                error={ver("correo")}
              />
              <Campo etiqueta={t.telefono} opcional={t.opcional} valor={d.telefono} onChange={(v) => set("telefono", v)} max={40} tipo="tel" inputMode="tel" autoComplete="tel" />
              <section className="bf-repaso" aria-labelledby={`${id}-repaso`}>
                <h3 id={`${id}-repaso`}>{t.repaso}</h3>
                <dl>
                  {repaso.map((f) => (
                    <div key={f.que}>
                      <dt>{f.que}</dt>
                      <dd className={f.valor ? undefined : "vacio"}>{f.valor || t.repasoVacio}</dd>
                      <dd>
                        <button type="button" onClick={() => irA(f.ir, true)} aria-label={t.cambiarQue(f.que)}>
                          {t.cambiar}
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
              {promo && pago}
              <p className="bf-privacidad">{t.privacidad}</p>
            </>
          )}
        </div>

        <div className="bf-pie">
          <span className="bf-pie-avance" aria-hidden="true">
            <i style={{ transform: `scaleX(${total})` }} />
          </span>
          {error && (
            <div role="alert" className="bf-error bf-error-envio">
              <p>
                {error === "tope" ? t.errorTope : t.error}{" "}
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
                  {t.whatsapp}
                </a>
              </p>
            </div>
          )}
          <div className="bf-botones">
            {paso > 1 && (
              <button type="button" className="bf-atras" onClick={() => irA(paso - 1)} disabled={enviando}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 12H5m6-6-6 6 6 6" />
                </svg>
                <span>{t.atras}</span>
              </button>
            )}
            <button type="submit" disabled={enviando} className="svc-btn bf-seguir">
              {enviando ? t.enviando : paso === TOTAL ? t.enviar : editando ? t.volverRepaso : t.siguiente[paso - 1]}
              {!enviando && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** El visto de la tarjeta elegida. */
function Marca() {
  return (
    <span className="bf-marca" aria-hidden="true">
      <svg viewBox="0 0 12 12">
        <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
      </svg>
    </span>
  );
}
