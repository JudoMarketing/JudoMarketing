"use client";

/**
 * Leer y firmar los documentos del cliente (docs/FIRMAR.md).
 *
 * 1. Sus datos y si maneja información de salud (de eso depende el BAA).
 * 2. Cada documento entero en la página. La casilla «He leído y acepto» y la
 *    firma se activan solo al llegar al final.
 * 3. La firma se dibuja o se escribe una vez y se usa en todos.
 * 4. El resumen de lo firmado y la copia en PDF.
 *
 * El avance vive en el servidor; el navegador guarda solo el código y la llave
 * de la sesión, para seguir donde iba si se cierra la página.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DocId, DocumentoFirmable, Idioma } from "@/content/firmar";
import { dictFirmar } from "@/content/firmar-textos";

type Doc = DocumentoFirmable & { huella: string };
type Firmado = { id: string; cuando: string };
type Sesion = { codigo: string; clave: string };
type Judo = { nombre: string; cargo: string; correo: string; cuando: string };
type Respuesta = {
  judo?: Judo;
  ok?: boolean;
  error?: string;
  codigo?: string;
  clave?: string;
  correo?: string;
  docs?: Doc[];
  firmados?: Firmado[];
  fin?: boolean;
  correoOk?: boolean;
  pdf?: boolean;
  baaPendiente?: boolean;
  url?: string;
};
type Fin = { correoOk: boolean; pdf: boolean; baaPendiente: boolean };

const campo =
  "w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-3 text-base text-judo-fog placeholder:text-judo-fog/35 outline-none transition focus:border-judo-lilac focus:ring-1 focus:ring-judo-lilac";

async function pedir(cuerpo: Record<string, unknown>): Promise<Respuesta> {
  try {
    const r = await fetch("/api/firmar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
    return (await r.json().catch(() => ({ error: "red" }))) as Respuesta;
  } catch {
    return { error: "red" };
  }
}

export default function FirmarDocumentos({
  locale,
  codigo,
  preparado,
}: {
  locale: Idioma;
  /** El código de un enlace preparado por Junior, o null en el enlace de siempre. */
  codigo: string | null;
  preparado: { empresa: string; correo: string; plan: string; precio: number | null; cuota: number | null } | null;
}) {
  const t = dictFirmar(locale);
  const guardado = `judo-firmar-${codigo ?? "libre"}`;
  const [f, setF] = useState({ empresa: preparado?.empresa ?? "", nombre: "", cargo: "", correo: preparado?.correo ?? "", telefono: "", website: "" });
  const [hipaa, setHipaa] = useState<boolean | null>(null);
  const [autorizado, setAutorizado] = useState(false);
  const [electronico, setElectronico] = useState(false);
  const [trampa, setTrampa] = useState("");
  const [revisar, setRevisar] = useState(false);

  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [judo, setJudo] = useState<Judo | null>(null);
  const [leer, setLeer] = useState<DocId | null>(null);
  const [firmados, setFirmados] = useState<Firmado[]>([]);
  const [firma, setFirma] = useState<string | null>(null);
  const [fin, setFin] = useState<Fin | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retomada, setRetomada] = useState(false);
  const [correoFinal, setCorreoFinal] = useState("");
  const arriba = useRef<HTMLDivElement>(null);
  const cambio = useRef(false);

  const n = firmados.length;
  const doc = !fin && docs[n] ? docs[n] : null;
  const decir = useCallback((e?: string) => setError(t.errores[(e ?? "red") as keyof typeof t.errores] ?? t.errores.red), [t]);

  // Abrió el enlace que se le mandó por correo: así sabemos que le llegó.
  useEffect(() => {
    if (codigo) void pedir({ accion: "abierto", c: codigo });
  }, [codigo]);

  // Si dejó una firma a medias en este navegador, sigue donde iba.
  useEffect(() => {
    let s: Sesion | null = null;
    try {
      s = JSON.parse(localStorage.getItem(guardado) ?? "null") as Sesion | null;
    } catch {}
    if (!s?.codigo || !s.clave) return;
    const previa = s;
    void pedir({ accion: "retomar", ...previa }).then((r) => {
      if (r.ok && r.docs && r.firmados) {
        cambio.current = true;
        setSesion(previa);
        setDocs(r.docs);
        setJudo(r.judo ?? null);
        setFirmados(r.firmados);
        setRetomada(true);
      } else if (r.error === "vencida") {
        try {
          localStorage.removeItem(guardado);
        } catch {}
      }
    });
  }, [guardado]);

  // Cada paso empieza arriba (CEREBRO, sección 2, regla 16) y con el foco en el
  // título. En useLayoutEffect: tiene que pasar antes de que el documento nuevo
  // mida cuánto se leyó, o hereda el final del anterior y se da por leído.
  useLayoutEffect(() => {
    if (!cambio.current) return;
    cambio.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    arriba.current?.focus({ preventScroll: true });
  }, [n, docs, fin]);

  // Mientras se genera el PDF, el navegador también pregunta antes de cerrar.
  const generando = ocupado && Boolean(doc) && n === docs.length - 1;
  useEffect(() => {
    if (!generando) return;
    const frenar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", frenar);
    return () => window.removeEventListener("beforeunload", frenar);
  }, [generando]);

  const correoBien = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.correo.trim());
  const mal = {
    empresa: f.empresa.trim().length < 2,
    nombre: f.nombre.trim().length < 3,
    cargo: f.cargo.trim().length < 2,
    correo: !correoBien,
    hipaa: hipaa === null,
    autorizado: !autorizado,
    electronico: !electronico,
  };

  const empezar = async () => {
    setRevisar(true);
    setError(null);
    if (Object.values(mal).some(Boolean)) {
      setError(mal.correo && f.correo.trim() ? t.errores.correo : t.errores.falta);
      setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(), 0);
      return;
    }
    setOcupado(true);
    const r = await pedir({ accion: "empezar", c: codigo, locale, ...f, hipaa, autorizado, electronico, trampa });
    setOcupado(false);
    if (!r.ok || !r.docs || !r.clave || !r.codigo) return decir(r.error);
    const s = { codigo: r.codigo, clave: r.clave };
    try {
      localStorage.setItem(guardado, JSON.stringify(s));
    } catch {}
    cambio.current = true;
    setSesion(s);
    setJudo(r.judo ?? null);
    setDocs(r.docs);
    setFirmados([]);
  };

  const firmar = async () => {
    if (!doc || !sesion) return;
    setError(null);
    if (n === 0 && !firma) return decir("firma");
    setOcupado(true);
    const r = await pedir({ accion: "firmar", ...sesion, doc: doc.id, huella: doc.huella, leido: true, ...(n === 0 ? { firma } : {}) });
    setOcupado(false);
    if (!r.ok || !r.firmados) return decir(r.error);
    cambio.current = true;
    setRetomada(false);
    setFirmados(r.firmados);
    if (r.fin) {
      setCorreoFinal(r.correo ?? "");
      setFin({ correoOk: Boolean(r.correoOk), pdf: Boolean(r.pdf), baaPendiente: Boolean(r.baaPendiente) });
      try {
        localStorage.removeItem(guardado);
      } catch {}
    }
  };

  const descargar = async () => {
    if (!sesion) return;
    // La pestaña se abre antes de pedir: Safari bloquea una que se abre después.
    const w = window.open("", "_blank");
    const r = await pedir({ accion: "descargar", ...sesion });
    if (r.url && w) w.location.href = r.url;
    else if (r.url) window.location.href = r.url;
    else {
      w?.close();
      decir(r.error);
    }
  };

  const reiniciar = () => {
    try {
      localStorage.removeItem(guardado);
    } catch {}
    cambio.current = true;
    setSesion(null);
    setDocs([]);
    setFirmados([]);
    setFirma(null);
    setRetomada(false);
    setError(null);
  };

  const Aviso = error ? (
    <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      {error}
    </p>
  ) : null;

  /* ── Terminó ── */
  if (fin) {
    const fecha = (iso: string) => new Date(iso).toLocaleString(locale === "es" ? "es-US" : "en-US", { dateStyle: "long", timeStyle: "short" });
    return (
      <div ref={arriba} tabIndex={-1} className="outline-none">
        <div role="status" className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-5 sm:p-6">
          <h1 className="text-2xl font-bold text-emerald-100 sm:text-3xl">{t.listoTitulo}</h1>
          <p className="mt-2 text-emerald-100/85">{fin.correoOk ? t.listoTexto(correoFinal) : t.listoSinCorreo}</p>
        </div>
        {fin.baaPendiente && <p className="mt-4 rounded-2xl border border-amber-300/40 bg-amber-400/10 p-4 text-amber-100 sm:p-5">{t.listoBaa}</p>}
        <h2 className="mt-8 text-lg font-bold">{t.listoResumen}</h2>
        <div className="mt-3 space-y-3">
          {docs.map((d, i) => (
            <div key={d.id} className="rounded-2xl border border-judo-lilac/20 bg-judo-surface/70 p-5">
              <h3 className="font-bold text-white">{d.titulo}</h3>
              <p className="text-sm text-judo-fog/60">
                {t.firmadoEl} {fecha(firmados[i]?.cuando ?? "")}
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-judo-fog/85">
                {d.resumen.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {fin.pdf && (
          <button type="button" onClick={() => void descargar()} className="btn-3d mt-6 w-full">
            {t.descargar}
          </button>
        )}
        {Aviso}
        <p className="mt-4 text-center text-sm text-judo-fog/60">
          {t.codigo}: {sesion?.codigo}
        </p>
      </div>
    );
  }

  /* ── Un documento ── */
  if (doc) {
    return (
      <div ref={arriba} tabIndex={-1} className="outline-none">
        {generando && (
          <div role="alert" className="fixed inset-0 z-[100] grid place-items-center bg-[#0e0e16]/95 px-6 text-center">
            <div>
              <span aria-hidden="true" className="mx-auto block h-14 w-14 animate-spin rounded-full border-4 border-judo-lilac/25 border-t-judo-lilac motion-reduce:animate-none" />
              <p className="mt-6 text-2xl font-bold text-white">{t.generandoTitulo}</p>
              <p className="mt-2 text-lg text-judo-fog/80">{t.generandoTexto}</p>
            </div>
          </div>
        )}
        {retomada && (
          <p className="mb-4 rounded-xl border border-judo-lilac/25 bg-judo-surface/70 px-4 py-3 text-sm text-judo-fog/80">
            {t.retomar}{" "}
            <button type="button" onClick={reiniciar} className="font-semibold text-judo-lilac underline underline-offset-2">
              {t.otra}
            </button>
          </p>
        )}
        <Lectura
          key={doc.id}
          t={t}
          doc={doc}
          n={n + 1}
          total={docs.length}
          firma={firma}
          onFirma={setFirma}
          primera={n === 0}
          ocupado={ocupado}
          onFirmar={() => void firmar()}
          aviso={Aviso}
          judo={judo}
          locale={locale}
        />
      </div>
    );
  }

  /* ── Sus datos ── */
  const entrada = (k: keyof typeof f, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> & { ayuda?: string; opcional?: boolean } = {}) => {
    const { ayuda, opcional, ...props } = extra;
    const falla = revisar && k in mal && mal[k as keyof typeof mal];
    return (
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-judo-fog/85">
          {etiqueta}
          {opcional && <span className="font-normal text-judo-fog/60"> · {t.opcional}</span>}
        </span>
        <input
          value={f[k]}
          onChange={(e) => {
            setF({ ...f, [k]: e.target.value });
            setError(null);
          }}
          aria-invalid={falla || undefined}
          className={`${campo} ${falla ? "border-red-400/70" : ""}`}
          {...props}
        />
        {ayuda && <span className="mt-1 block text-sm text-judo-fog/60">{ayuda}</span>}
      </label>
    );
  };
  const casilla = (marcada: boolean, poner: (v: boolean) => void, texto: string, falla: boolean) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-[15px] leading-relaxed ${falla ? "border-red-400/70" : "border-judo-lilac/20"}`}>
      <input type="checkbox" checked={marcada} onChange={(e) => poner(e.target.checked)} aria-invalid={falla || undefined} className="mt-0.5 h-5 w-5 shrink-0 accent-[#7b2dff]" />
      <span className="text-judo-fog/85">{texto}</span>
    </label>
  );

  return (
    <div ref={arriba} tabIndex={-1} className="outline-none">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{t.titulo}</h1>
      <p className="mt-3 text-lg text-judo-fog/75">{t.intro}</p>
      {preparado && (
        <p className="mt-4 rounded-xl border border-judo-lilac/25 bg-judo-surface/70 px-4 py-3 text-judo-fog/85">
          {preparado.empresa ? `${t.para} ${preparado.empresa}. ` : ""}
          <b className="text-white">
            {preparado.plan}
            {preparado.precio !== null ? ` · $${preparado.precio}/${locale === "es" ? "mes" : "mo"}` : ""}
          </b>
          {preparado.cuota ? ` + $${preparado.cuota} ${locale === "es" ? "de inicio" : "setup"}` : ""}
        </p>
      )}
      <div className="mt-6 rounded-2xl border border-judo-lilac/15 bg-judo-surface/50 p-5">
        <h2 className="font-semibold">{t.pasos}</h2>
        <p className="text-sm text-judo-fog/65">{t.pasosAyuda}</p>
        <ol className="mt-3 space-y-2">
          {[...t.pasosLista, ...(hipaa ? [t.pasoBaa] : [])].map((p, i) => (
            <li key={p}>
              <button
                type="button"
                onClick={() => setLeer(ORDEN[i])}
                className="flex w-full items-center gap-3 rounded-xl border border-judo-lilac/25 px-4 py-3 text-left font-semibold text-judo-fog transition hover:border-judo-lilac hover:bg-judo-purple/15"
              >
                <span className="font-bold text-judo-lilac">{i + 1}</span>
                <span className="flex-1">{p}</span>
                <span aria-hidden="true" className="text-xl leading-none text-judo-lilac">›</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      {leer && <VistaPrevia t={t} id={leer} locale={locale} codigo={codigo} hipaa={Boolean(hipaa)} onCerrar={() => setLeer(null)} />}

      <form
        className="mt-8 space-y-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!ocupado) void empezar();
        }}
      >
        <h2 className="text-xl font-bold">{t.datosTitulo}</h2>
        {entrada("empresa", t.empresa, { autoComplete: "organization", maxLength: 160 })}
        <div className="grid gap-5 sm:grid-cols-2">
          {entrada("nombre", t.nombre, { autoComplete: "name", maxLength: 120 })}
          {entrada("cargo", t.cargo, { autoComplete: "organization-title", placeholder: t.cargoEj, maxLength: 80 })}
          {entrada("correo", t.correo, { type: "email", autoComplete: "email", inputMode: "email", ayuda: t.correoAyuda, maxLength: 160 })}
          {entrada("telefono", t.telefono, { type: "tel", autoComplete: "tel", inputMode: "tel", opcional: true, maxLength: 40 })}
        </div>
        {entrada("website", t.website, { inputMode: "url", autoCapitalize: "none", opcional: true, maxLength: 160 })}
        <input value={trampa} onChange={(e) => setTrampa(e.target.value)} name="fax" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

        <fieldset className={`rounded-2xl border p-5 ${revisar && mal.hipaa ? "border-red-400/70" : "border-judo-lilac/20"}`}>
          <legend className="sr-only">{t.hipaaTitulo}</legend>
          <p className="text-lg font-bold" aria-hidden="true">
            {t.hipaaTitulo}
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-judo-fog/70">{t.hipaaAyuda}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([true, false] as const).map((v) => (
              <label
                key={String(v)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 font-semibold transition ${hipaa === v ? "border-judo-lilac bg-judo-purple/25 text-white" : "border-judo-lilac/25 text-judo-fog/85"}`}
              >
                <input type="radio" name="hipaa" checked={hipaa === v} onChange={() => setHipaa(v)} aria-invalid={(revisar && mal.hipaa) || undefined} className="h-5 w-5 shrink-0 accent-[#7b2dff]" />
                {v ? t.hipaaSi : t.hipaaNo}
              </label>
            ))}
          </div>
        </fieldset>

        {casilla(autorizado, setAutorizado, t.autorizado, revisar && mal.autorizado)}
        {casilla(electronico, setElectronico, t.electronico, revisar && mal.electronico)}
        {Aviso}
        <button type="submit" disabled={ocupado} className="btn-3d w-full disabled:opacity-50">
          {ocupado ? t.abriendo : t.empezar}
        </button>
      </form>
    </div>
  );
}

/** El orden de los documentos, igual que en `paquete` (src/content/firmar.ts). */
const ORDEN: DocId[] = ["politica", "contrato", "acceso", "baa"];

/** Las secciones de un documento, para leer. */
function Texto({ doc }: { doc: DocumentoFirmable }) {
  return doc.secciones.map((s) => (
    <section key={s.titulo}>
      <h2 className="text-lg font-bold text-white">{s.titulo}</h2>
      <div className="mt-2 space-y-3 text-base leading-relaxed text-judo-fog/85">
        {s.parrafos.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </section>
  ));
}

/** Leer un documento antes de poner los datos: a pantalla completa, sin firmar. */
function VistaPrevia({
  t,
  id,
  locale,
  codigo,
  hipaa,
  onCerrar,
}: {
  t: ReturnType<typeof dictFirmar>;
  id: DocId;
  locale: Idioma;
  codigo: string | null;
  hipaa: boolean;
  onCerrar: () => void;
}) {
  const caja = useRef<HTMLDialogElement>(null);
  const [doc, setDoc] = useState<DocumentoFirmable | null>(null);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    const d = caja.current;
    if (d && !d.open) d.showModal();
    // Con el documento abierto, la página de atrás no se mueve.
    const antes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = antes;
    };
  }, []);
  useEffect(() => {
    let vivo = true;
    const q = new URLSearchParams({ doc: id, locale, hipaa: hipaa ? "1" : "0", ...(codigo ? { c: codigo } : {}) });
    fetch(`/api/firmar?${q}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((r: { doc: DocumentoFirmable }) => vivo && setDoc(r.doc))
      .catch(() => vivo && setFalla(true));
    return () => {
      vivo = false;
    };
  }, [id, locale, hipaa, codigo]);

  return (
    <dialog ref={caja} onClose={onCerrar} aria-label={doc?.titulo ?? t.leyendo} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0e0e16] p-0 text-judo-fog backdrop:bg-black/70">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-judo-lilac/20 px-4 py-3 sm:px-6">
          <p className="min-w-0 text-sm text-judo-fog/75">{t.vistaNota}</p>
          <button type="button" autoFocus onClick={() => caja.current?.close()} className="shrink-0 rounded-full bg-judo-purple px-5 py-2.5 text-sm font-bold text-white">
            {t.cerrar}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-2xl">
            {doc ? (
              <>
                <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{doc.titulo}</h1>
                <p className="mt-2 text-judo-fog/70">{doc.sub}</p>
                <div className="mt-6 space-y-7">
                  <Texto doc={doc} />
                </div>
              </>
            ) : (
              <p role="status" className="py-16 text-center text-judo-fog/70">
                {falla ? t.errores.red : t.leyendo}
              </p>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

/** Un documento entero, con la firma al final. */
function Lectura({
  t,
  doc,
  n,
  total,
  firma,
  onFirma,
  primera,
  ocupado,
  onFirmar,
  aviso,
  judo,
  locale,
}: {
  t: ReturnType<typeof dictFirmar>;
  doc: Doc;
  n: number;
  total: number;
  firma: string | null;
  onFirma: (f: string | null) => void;
  primera: boolean;
  ocupado: boolean;
  onFirmar: () => void;
  aviso: React.ReactNode;
  judo: Judo | null;
  locale: Idioma;
}) {
  const [leido, setLeido] = useState(false);
  const [acepta, setAcepta] = useState(false);
  const [avance, setAvance] = useState(0);
  const [enFirma, setEnFirma] = useState(false);
  const texto = useRef<HTMLDivElement>(null);
  const zona = useRef<HTMLDivElement>(null);
  const desdeArriba = useRef(false);

  useEffect(() => {
    const mirar = () => {
      const c = texto.current?.getBoundingClientRect();
      const z = zona.current?.getBoundingClientRect();
      if (!c || !z) return;
      const visto = (window.innerHeight - c.top) / c.height;
      setAvance((a) => Math.max(a, Math.min(100, Math.max(0, Math.round(visto * 100)))));
      // Leído solo si empezó arriba y bajó: el final del texto pasó por la pantalla.
      if (c.top > 0) desdeArriba.current = true;
      else if (desdeArriba.current && c.bottom <= window.innerHeight) setLeido(true);
      setEnFirma(z.top < window.innerHeight - 160);
    };
    mirar();
    window.addEventListener("scroll", mirar, { passive: true });
    window.addEventListener("resize", mirar);
    return () => {
      window.removeEventListener("scroll", mirar);
      window.removeEventListener("resize", mirar);
    };
  }, []);

  const puede = leido && acepta && (!primera || Boolean(firma)) && !ocupado;

  return (
    <article>
      <p className="text-sm font-semibold text-judo-lilac">{t.documento(n, total)}</p>
      <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{doc.titulo}</h1>
      <p className="mt-2 text-judo-fog/70">{doc.sub}</p>

      <div ref={texto} className="mt-6 space-y-7">
        <Texto doc={doc} />
      </div>

      <div ref={zona} className="mt-10 scroll-mt-24 rounded-2xl border border-judo-lilac/30 bg-judo-surface/80 p-5 sm:p-6">
        <h2 className="text-lg font-bold">{t.resumenTitulo}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed text-judo-fog/90">
          {doc.resumen.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-judo-fog/60">{t.resumenNota}</p>

        {judo && (
          <div className="mt-5 rounded-xl border border-judo-lilac/20 px-4 py-3">
            <p className="text-sm font-semibold text-judo-lilac">{t.judoFirmo}</p>
            <p className="font-semibold text-white">{judo.nombre}</p>
            <p className="text-sm text-judo-fog/75 [overflow-wrap:anywhere]">
              {judo.cargo} · {judo.correo}
            </p>
            <p className="text-sm text-judo-fog/75">{new Date(judo.cuando).toLocaleString(locale === "es" ? "es-US" : "en-US", { dateStyle: "long", timeStyle: "short" })}</p>
          </div>
        )}

        <label className={`mt-5 flex items-start gap-3 rounded-xl border p-4 ${leido ? "cursor-pointer border-judo-lilac/40" : "border-judo-lilac/15 opacity-60"}`}>
          <input type="checkbox" checked={acepta} disabled={!leido} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#7b2dff]" />
          <span>
            <span className="font-semibold">{t.acepto(doc.titulo)}</span>
            {!leido && <span className="mt-0.5 block text-sm text-judo-fog/75">{t.aceptoBloqueado}</span>}
          </span>
        </label>

        <div className="mt-5">
          {primera ? (
            <Firma t={t} valor={firma} onValor={onFirma} />
          ) : (
            <p className="rounded-xl border border-judo-lilac/20 px-4 py-3 text-judo-fog/80">{t.mismaFirma}.</p>
          )}
        </div>
        {aviso}
        <button type="button" disabled={!puede} onClick={onFirmar} className="btn-3d mt-5 w-full disabled:opacity-40">
          {ocupado ? (n === total ? t.terminando : t.firmando) : n === total ? t.firmarFin : t.firmarSeguir}
        </button>
      </div>

      {!enFirma && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-judo-lilac/20 bg-[#0e0e16] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-2xl items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-judo-fog/90">{leido ? t.leido : t.sigue}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-judo-lilac/20" role="progressbar" aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100} aria-label={doc.titulo}>
                <div className="h-full rounded-full bg-judo-lilac" style={{ width: `${avance}%` }} />
              </div>
            </div>
            {leido && (
              <button type="button" onClick={() => zona.current?.scrollIntoView({ block: "start" })} className="shrink-0 rounded-full bg-judo-purple px-4 py-2.5 text-sm font-bold text-white">
                {t.irFirma}
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

const ANCHO = 900;
const ALTO = 300;

/** La firma: dibujada con el dedo o el ratón, o escrita. Sale en PNG transparente. */
function Firma({ t, valor, onValor }: { t: ReturnType<typeof dictFirmar>; valor: string | null; onValor: (f: string | null) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const trazo = useRef<{ x: number; y: number } | null>(null);
  const largo = useRef(0);
  const [modo, setModo] = useState<"dibujar" | "escribir">("dibujar");
  const [escrita, setEscrita] = useState("");

  const limpiar = useCallback(() => {
    lienzo.current?.getContext("2d")?.clearRect(0, 0, ANCHO, ALTO);
    largo.current = 0;
    onValor(null);
  }, [onValor]);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * ANCHO) / r.width, y: ((e.clientY - r.top) * ALTO) / r.height };
  };
  const mover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = trazo.current;
    const c = lienzo.current?.getContext("2d");
    if (!a || !c) return;
    const b = punto(e);
    c.strokeStyle = "#14121f";
    c.lineWidth = 6;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    largo.current += Math.hypot(b.x - a.x, b.y - a.y);
    trazo.current = b;
  };
  const soltar = () => {
    if (!trazo.current) return;
    trazo.current = null;
    // Un punto o una rayita no es una firma.
    if (largo.current > 120 && lienzo.current) onValor(lienzo.current.toDataURL("image/png"));
  };

  const escribir = (v: string) => {
    setEscrita(v);
    const limpia = v.trim();
    if (limpia.length < 3) return onValor(null);
    const cv = document.createElement("canvas");
    cv.width = ANCHO;
    cv.height = ALTO;
    const c = cv.getContext("2d");
    if (!c) return;
    let tam = 130;
    const letra = () => `italic ${tam}px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive`;
    c.font = letra();
    while (tam > 40 && c.measureText(limpia).width > ANCHO - 60) {
      tam -= 6;
      c.font = letra();
    }
    c.fillStyle = "#14121f";
    c.textBaseline = "middle";
    c.fillText(limpia, 30, ALTO / 2, ANCHO - 60);
    onValor(cv.toDataURL("image/png"));
  };

  const pestana = (m: typeof modo, texto: string) => (
    <button
      type="button"
      aria-pressed={modo === m}
      onClick={() => {
        if (m === modo) return;
        setModo(m);
        setEscrita("");
        largo.current = 0;
        onValor(null);
      }}
      className={`rounded-full px-4 py-2 text-sm font-semibold ${modo === m ? "bg-judo-purple text-white" : "text-judo-fog/75"}`}
    >
      {texto}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{t.tuFirma}</p>
        <div className="flex rounded-full border border-judo-lilac/25 p-1">
          {pestana("dibujar", t.dibujar)}
          {pestana("escribir", t.escribir)}
        </div>
      </div>
      {modo === "dibujar" ? (
        <div className="relative mt-3">
          <canvas
            ref={lienzo}
            width={ANCHO}
            height={ALTO}
            aria-label={t.dibuja}
            className="block aspect-[3/1] w-full touch-none rounded-xl bg-white"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              trazo.current = punto(e);
            }}
            onPointerMove={mover}
            onPointerUp={soltar}
            onPointerCancel={soltar}
          />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-[22%] border-b border-dashed border-black/25" />
          {!valor && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-sm text-black/55">
              {t.dibuja}
            </span>
          )}
          {valor && (
            <button type="button" onClick={limpiar} className="mt-2 text-sm font-semibold text-judo-lilac underline underline-offset-2">
              {t.borrar}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3">
          <input value={escrita} onChange={(e) => escribir(e.target.value)} aria-label={t.nombre} placeholder={t.nombre} autoComplete="name" maxLength={60} className={campo} />
          {valor && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={valor} alt="" className="mt-3 block aspect-[3/1] w-full rounded-xl bg-white object-contain" />
          )}
        </div>
      )}
    </div>
  );
}
