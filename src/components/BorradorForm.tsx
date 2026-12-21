"use client";

import { useId, useState } from "react";
import { dictBorrador } from "@/content/borrador";

/**
 * El formulario del borrador gratis (src/content/borrador.ts). Corto a
 * propósito: negocio, tipo, nombre y correo obligatorios; lo demás opcional.
 * Manda a /api/borrador, que lo guarda en el formulario de arranque y avisa
 * a Junior por correo. Campos de 16 px (citas.css): el iPhone no hace zoom.
 * Sin autoFocus (abre el teclado y baja la página en el teléfono).
 */

const WHATSAPP = "https://wa.me/13059349981";
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Campo({
  etiqueta,
  valor,
  onChange,
  requerido,
  opcional,
  ayuda,
  tipo = "text",
  autoComplete,
  inputMode,
  invalido,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  requerido?: boolean;
  opcional?: string;
  ayuda?: string;
  tipo?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel";
  invalido?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-judo-fog/90">
        {etiqueta}
        {requerido && <span className="text-amber-300"> *</span>}
        {opcional && <span className="font-normal text-judo-fog/45"> ({opcional})</span>}
      </label>
      {ayuda && <p className="mt-1 text-sm text-pretty text-judo-fog/55">{ayuda}</p>}
      <input
        id={id}
        type={tipo}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="citas-campo mt-2"
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={invalido || undefined}
        maxLength={160}
      />
    </div>
  );
}

export default function BorradorForm({ locale }: { locale: string }) {
  const t = dictBorrador(locale).form;
  const [d, setD] = useState({ negocio: "", tipo: "", ciudad: "", nombre: "", correo: "", telefono: "", notas: "" });
  const [necesidades, setNecesidades] = useState<string[]>([]);
  const [trampa, setTrampa] = useState("");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  const idNotas = useId();

  const set = (k: keyof typeof d) => (v: string) => setD((p) => ({ ...p, [k]: v }));
  const falta = {
    negocio: d.negocio.trim().length < 2,
    tipo: !d.tipo.trim(),
    nombre: d.nombre.trim().length < 2,
    correo: !CORREO_RE.test(d.correo.trim()),
  };
  const valido = !Object.values(falta).some(Boolean);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntento(true);
    if (!valido || enviando) return;
    setEnviando(true);
    setError(false);
    try {
      const r = await fetch("/api/borrador", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, datos: { ...d, necesidades }, trampa }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setListo(d.correo.trim());
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch {
      setError(true);
    } finally {
      setEnviando(false);
    }
  };

  if (listo) {
    return (
      <div className="py-8 text-center" role="status">
        <h2 className="text-2xl font-bold">{t.listoTitulo}</h2>
        <p className="mx-auto mt-3 max-w-md text-pretty text-judo-fog/75">{t.listoTexto(listo)}</p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      {/* La trampa para robots: una persona no la ve */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
        </label>
      </div>

      <Campo etiqueta={t.negocio} valor={d.negocio} onChange={set("negocio")} requerido autoComplete="organization" invalido={intento && falta.negocio} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta={t.tipo} ayuda={t.tipoAyuda} valor={d.tipo} onChange={set("tipo")} requerido invalido={intento && falta.tipo} />
        <Campo etiqueta={t.ciudad} opcional={t.opcional} valor={d.ciudad} onChange={set("ciudad")} autoComplete="address-level2" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta={t.nombre} valor={d.nombre} onChange={set("nombre")} requerido autoComplete="name" invalido={intento && falta.nombre} />
        <Campo etiqueta={t.telefono} opcional={t.opcional} valor={d.telefono} onChange={set("telefono")} tipo="tel" inputMode="tel" autoComplete="tel" />
      </div>
      <Campo
        etiqueta={t.correo}
        ayuda={t.correoAyuda}
        valor={d.correo}
        onChange={set("correo")}
        requerido
        tipo="email"
        inputMode="email"
        autoComplete="email"
        invalido={intento && falta.correo}
      />

      <fieldset>
        <legend className="text-sm font-semibold text-judo-fog/90">
          {t.quiere} <span className="font-normal text-judo-fog/45">({t.opcional})</span>
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {t.necesidades.map((n) => (
            <label key={n.id} className="citas-opcion">
              <input
                type="checkbox"
                checked={necesidades.includes(n.id)}
                onChange={(e) => setNecesidades((p) => (e.target.checked ? [...p, n.id] : p.filter((x) => x !== n.id)))}
              />
              <span className="text-base">{n.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={idNotas} className="block text-sm font-semibold text-judo-fog/90">
          {t.notas} <span className="font-normal text-judo-fog/45">({t.opcional})</span>
        </label>
        <p className="mt-1 text-sm text-pretty text-judo-fog/55">{t.notasAyuda}</p>
        <textarea id={idNotas} rows={3} value={d.notas} onChange={(e) => set("notas")(e.target.value)} className="citas-campo mt-2 resize-none" maxLength={1500} />
      </div>

      {intento && !valido && <p className="text-sm text-amber-300">{t.falta}</p>}
      {error && (
        <p className="text-sm text-amber-300">
          {t.error}{" "}
          <a href={WHATSAPP} className="font-semibold underline underline-offset-4" target="_blank" rel="noopener noreferrer">
            {t.whatsapp}
          </a>
        </p>
      )}

      <button type="submit" disabled={enviando} className="svc-btn min-h-12 text-lg disabled:opacity-60">
        {enviando ? t.enviando : `${t.enviar} →`}
      </button>
      <p className="text-center text-sm text-pretty text-judo-fog/55">{t.privacidad}</p>
    </form>
  );
}
