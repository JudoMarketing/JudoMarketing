"use client";

/**
 * El botón que compra el Full Diagnostic.
 *
 * Junior, 10 de diciembre de 2026: antes de pagar, la persona llena los datos
 * de su negocio (nombre, website o «no tengo website», correo, teléfono y cómo
 * prefiere que la contactemos). Van antes del pago, no después, para que el
 * dato quede aunque no termine de pagar. /api/checkout los valida, avisa a
 * Administración y abre el pago de Stripe con el monto de pricing.json y el
 * correo ya puesto. Si Stripe no contesta, ofrece WhatsApp para no perder al
 * cliente.
 */

import { useId, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";

const WHATSAPP = "https://wa.me/13059349981";

type Preferencia = "email" | "whatsapp" | "llamada";

export default function BotonDiagnostico({ precio, className = "" }: { precio: string; className?: string }) {
  const t = useTranslations("diagnostic");
  const locale = useLocale();
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloId = useId(); // la página tiene dos botones: cada forma con su id
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [sinWeb, setSinWeb] = useState(false);

  const abrir = () => {
    setFallo(false);
    dialogo.current?.showModal();
  };

  const cerrar = () => {
    if (!cargando) dialogo.current?.close();
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const datos = {
      negocio: String(f.get("negocio") ?? "").trim(),
      website: sinWeb ? "" : String(f.get("website") ?? "").trim(),
      sinWeb,
      email: String(f.get("email") ?? "").trim(),
      telefono: String(f.get("telefono") ?? "").trim(),
      preferencia: (String(f.get("preferencia") ?? "email") as Preferencia),
      web2: String(f.get("web2") ?? ""), // trampa para robots: una persona no la ve
    };
    setCargando(true);
    setFallo(false);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ producto: "diagnostico", locale, datos }),
      });
      const data = (await res.json()) as { url?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error();
    } catch {
      setFallo(true);
      setCargando(false);
    }
  };

  // 16 px de letra en cada campo: con menos, el teléfono hace zoom al tocarlo.
  const campo =
    "mt-1.5 w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-3 text-base text-judo-fog placeholder:text-judo-fog/35 outline-none transition focus:border-judo-lilac focus:ring-1 focus:ring-judo-lilac disabled:opacity-50";
  const etiqueta = "block text-left text-sm font-semibold text-judo-fog/85";

  return (
    <div className={className}>
      <button type="button" onClick={abrir} className="svc-btn">
        {`${t("buy", { price: precio })} →`}
      </button>

      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        onClick={(e) => {
          // Un toque fuera de la tarjeta la cierra
          if (e.target === dialogo.current) cerrar();
        }}
        className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-judo-surface p-0 text-judo-fog backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={enviar} className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            {/* <p> y no <h2>: la página trae dos botones y la forma va dentro
                de cada uno, así que el título salía dos veces entre los
                encabezados que leen Google y la IA. El diálogo se nombra con
                aria-labelledby. */}
            <p id={tituloId} className="text-left text-2xl font-bold leading-tight">
              {t("formTitle")}
            </p>
            <button
              type="button"
              onClick={cerrar}
              aria-label={t("formClose")}
              className="-mr-2 -mt-1 flex h-10 w-10 flex-none items-center justify-center rounded-full text-2xl text-judo-fog/60 hover:bg-white/5 hover:text-judo-fog"
            >
              ×
            </button>
          </div>
          <p className="mt-2 text-left text-sm text-judo-fog/65">{t("formIntro")}</p>

          <div className="mt-6 space-y-4">
            <label className={etiqueta}>
              {t("formBusiness")}
              <input name="negocio" required maxLength={120} autoComplete="organization" className={campo} disabled={cargando} />
            </label>

            <div>
              <label className={etiqueta}>
                {t("formWebsite")}
                <input
                  name="website"
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  spellCheck={false}
                  required={!sinWeb}
                  disabled={sinWeb || cargando}
                  maxLength={200}
                  placeholder={sinWeb ? "" : t("formWebsitePlaceholder")}
                  autoComplete="url"
                  className={campo}
                />
              </label>
              <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left text-sm">
                <input
                  type="checkbox"
                  checked={sinWeb}
                  onChange={(e) => setSinWeb(e.target.checked)}
                  disabled={cargando}
                  className="mt-0.5 h-5 w-5 flex-none accent-judo-lilac"
                />
                <span>
                  <span className="font-semibold">{t("formNoSite")}</span>
                  <span className="block text-judo-fog/60">{t("formNoSiteNote")}</span>
                </span>
              </label>
            </div>

            <label className={etiqueta}>
              {t("formEmail")}
              <input name="email" type="email" required maxLength={120} autoComplete="email" autoCapitalize="none" className={campo} disabled={cargando} />
            </label>

            <label className={etiqueta}>
              {t("formPhone")}
              <input name="telefono" type="tel" required maxLength={30} autoComplete="tel" className={campo} disabled={cargando} />
            </label>

            <fieldset>
              <legend className={etiqueta}>{t("formContact")}</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(["email", "whatsapp", "llamada"] as Preferencia[]).map((p, i) => (
                  <label
                    key={p}
                    className="flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-2 py-3 text-center text-sm font-semibold has-[:checked]:border-judo-lilac has-[:checked]:bg-judo-lilac/15"
                  >
                    <input type="radio" name="preferencia" value={p} defaultChecked={i === 0} className="sr-only" disabled={cargando} />
                    {t(`formContact_${p}`)}
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Trampa para robots: fuera de la vista y del teclado */}
            <input name="web2" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
          </div>

          <button type="submit" disabled={cargando} className="svc-btn mt-7 w-full disabled:opacity-70">
            {cargando ? t("opening") : `${t("formPay", { price: precio })} →`}
          </button>
          <p className="mt-3 text-center text-xs text-judo-fog/50">{t("secure")}</p>

          {fallo && (
            <p role="alert" className="mt-3 text-center text-sm text-red-300">
              {t("error")}{" "}
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                {t("whatsapp")}
              </a>
            </p>
          )}
        </form>
      </dialog>
    </div>
  );
}
