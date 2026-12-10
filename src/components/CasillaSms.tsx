"use client";

import { useId } from "react";
import { Link } from "@/i18n/navigation";
import { partesTextoSms, telefonoParece, type IdiomaSms } from "@/lib/consentimiento-sms";

/**
 * La casilla de consentimiento de SMS de los clientes («Text me about my
 * account»), con su campo de teléfono. Va en /acepto, en el intake y en /sms.
 *
 * Lo que piden Twilio y las operadoras: aparte de cualquier otra casilla,
 * desmarcada por defecto y opcional. El texto sale de
 * src/lib/consentimiento-sms.ts, palabra por palabra (es el registrado en la
 * campaña A2P): aquí solo se dibuja. La primera oración va en negrita.
 *
 * El teléfono es opcional; si marca la casilla, es obligatorio. Los campos
 * tienen 16 px de letra para que el iPhone no haga zoom (CEREBRO, sección 2,
 * regla 16).
 */

const TEXTOS = {
  es: {
    telefono: "Teléfono móvil",
    opcional: "opcional; hace falta si marcas la casilla",
    falta: "Escribe tu teléfono móvil (10 dígitos) para recibir los mensajes de texto.",
  },
  en: {
    telefono: "Mobile phone",
    opcional: "optional; needed if you check the box",
    falta: "Enter your mobile phone (10 digits) to receive the text messages.",
  },
};

/** ¿Se puede enviar? Si marcó la casilla, con un teléfono que sirva. */
export function casillaSmsValida(marcada: boolean, telefono: string): boolean {
  if (telefono.trim() && !telefonoParece(telefono)) return false;
  return !marcada || telefonoParece(telefono);
}

export default function CasillaSms({
  locale,
  telefono,
  onTelefono,
  marcada,
  onMarcada,
  conTelefono = true,
}: {
  locale: IdiomaSms;
  telefono: string;
  onTelefono: (v: string) => void;
  marcada: boolean;
  onMarcada: (v: boolean) => void;
  /** false si el formulario ya tiene su propio campo de teléfono. */
  conTelefono?: boolean;
}) {
  const t = TEXTOS[locale];
  const id = useId();
  const { titulo, resto } = partesTextoSms(locale);
  const falta = marcada && !telefonoParece(telefono);

  return (
    <div className="flex flex-col gap-3">
      {conTelefono && (
        <label className="flex flex-col gap-1.5 text-sm text-judo-fog/70" htmlFor={`${id}-tel`}>
          <span>
            {t.telefono} <span className="text-judo-fog/45">({t.opcional})</span>
          </span>
          <input
            id={`${id}-tel`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={40}
            value={telefono}
            onChange={(e) => onTelefono(e.target.value)}
            placeholder="+1 305 555 0123"
            aria-invalid={falta || undefined}
            className="w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-3 text-base text-judo-fog placeholder:text-judo-fog/35 outline-none transition focus:border-judo-lilac focus:ring-1 focus:ring-judo-lilac"
          />
        </label>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-judo-lilac/20 bg-judo-purple/5 p-4">
        <input
          id={`${id}-sms`}
          type="checkbox"
          checked={marcada}
          onChange={(e) => onMarcada(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#7b2dff]"
        />
        <div className="min-w-0 text-sm leading-relaxed text-judo-fog/70">
          <label htmlFor={`${id}-sms`} className="block cursor-pointer text-base font-semibold text-judo-fog">
            {titulo}
          </label>
          <p className="mt-1 break-words">
            {resto.map((p, i) =>
              p.enlace ? (
                <Link
                  key={i}
                  href={p.enlace.hash ? { pathname: "/legal", hash: p.enlace.hash } : "/legal"}
                  target="_blank"
                  className="text-judo-lilac underline underline-offset-2"
                >
                  {p.texto}
                </Link>
              ) : (
                <span key={i}>{p.texto}</span>
              )
            )}
          </p>
        </div>
      </div>

      {falta && (
        <p className="text-sm text-amber-300">{t.falta}</p>
      )}
    </div>
  );
}
