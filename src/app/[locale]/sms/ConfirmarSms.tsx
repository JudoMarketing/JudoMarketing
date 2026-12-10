"use client";

import { useEffect, useRef, useState } from "react";
import CasillaSms, { casillaSmsValida } from "@/components/CasillaSms";
import { CODIGO_CONTRATO, type IdiomaSms } from "@/lib/consentimiento-sms";

const TEXTOS = {
  es: {
    codigo: "Código de tu contrato",
    codigoAyuda: "Está en tu contrato y en el correo donde te llegó. Empieza con JM-.",
    codigoMal: "El código tiene la forma JM- y 12 letras o números.",
    guardar: "Guardar mi preferencia",
    guardando: "Guardando…",
    si: (tel: string) => `Listo. Te mandaremos mensajes de texto sobre tu cuenta al ${tel}. Para dejar de recibirlos, responde STOP a cualquier mensaje.`,
    no: "Listo. Quedó guardado que no quieres mensajes de texto sobre tu cuenta. Te seguiremos avisando por correo.",
    fallo: "No se pudo guardar. Inténtalo de nuevo o escríbenos por WhatsApp.",
  },
  en: {
    codigo: "Your contract code",
    codigoAyuda: "It's on your contract and in the email it came with. It starts with JM-.",
    codigoMal: "The code looks like JM- followed by 12 letters or numbers.",
    guardar: "Save my preference",
    guardando: "Saving…",
    si: (tel: string) => `Done. We'll send text messages about your account to ${tel}. To stop them, reply STOP to any message.`,
    no: "Done. We saved that you don't want text messages about your account. We'll keep emailing you.",
    fallo: "It could not be saved. Try again or message us on WhatsApp.",
  },
};

export default function ConfirmarSms({ locale, codigoInicial }: { locale: IdiomaSms; codigoInicial: string }) {
  const t = TEXTOS[locale];
  const [codigo, setCodigo] = useState(codigoInicial);
  const [telefono, setTelefono] = useState("");
  const [sms, setSms] = useState(false);
  const [estado, setEstado] = useState<"quieto" | "enviando">("quieto");
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<string | null>(null);

  const codigoLimpio = codigo.trim().toUpperCase();
  const codigoBien = CODIGO_CONTRATO.test(codigoLimpio);
  const puede = codigoBien && casillaSmsValida(sms, telefono) && estado === "quieto";

  const guardar = async () => {
    setEstado("enviando");
    setError(null);
    try {
      const res = await fetch("/api/consentimiento-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "confirmar", code: codigoLimpio, phone: telefono, consent: sms, locale }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) {
        setError(body.error ?? t.fallo);
        setEstado("quieto");
        return;
      }
      setListo(sms ? t.si(telefono.trim()) : t.no);
    } catch {
      setError(t.fallo);
      setEstado("quieto");
    }
  };

  // En el teléfono el formulario es largo: al guardar, la confirmación ocupa
  // menos y quedaría fuera de la pantalla. Se lleva a la vista.
  const confirmacion = useRef<HTMLDivElement>(null);
  const hecho = Boolean(listo);
  useEffect(() => {
    if (hecho) confirmacion.current?.scrollIntoView({ block: "center" });
  }, [hecho]);

  if (listo) {
    return (
      <div ref={confirmacion} role="status" className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
        <p className="font-semibold">✓ {listo}</p>
      </div>
    );
  }

  return (
    <form
      className="mt-6 flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (puede) void guardar();
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm text-judo-fog/70">
        {t.codigo}
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="JM-XXXXXXXXXXXX"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          className="w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-3 font-mono text-base uppercase tracking-wider text-judo-fog placeholder:text-judo-fog/35 outline-none transition focus:border-judo-lilac focus:ring-1 focus:ring-judo-lilac"
        />
        <span className={`text-xs ${codigo.trim() && !codigoBien ? "text-amber-300" : "text-judo-fog/45"}`}>
          {codigo.trim() && !codigoBien ? t.codigoMal : t.codigoAyuda}
        </span>
      </label>

      <CasillaSms locale={locale} telefono={telefono} onTelefono={setTelefono} marcada={sms} onMarcada={setSms} />

      {error && (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</p>
      )}

      <button type="submit" disabled={!puede} className="btn-3d w-full text-sm disabled:opacity-50">
        {estado === "enviando" ? t.guardando : t.guardar}
      </button>
    </form>
  );
}
