"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * Formulario de contacto. Por ahora abre el correo del visitante con el
 * mensaje listo para admin@judomarketing.net; en la fase de comunicaciones
 * se conecta al envío directo por servidor.
 */
export default function ContactForm() {
  const t = useTranslations("contact.form");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  // Consentimiento de SMS: casilla opcional y desmarcada (antes era implícito:
  // «By providing a telephone number…», que las operadoras no aceptan).
  const [sms, setSms] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Nuevo proyecto de ${name}`);
    const body = encodeURIComponent(`${message}\n\nDe: ${name}\n${contact}\n${sms ? t("smsYes") : t("smsNo")}`);
    window.location.href = `mailto:admin@judomarketing.net?subject=${subject}&body=${body}`;
  };

  const inputClass =
    "w-full rounded-xl border border-judo-lilac/25 bg-judo-black/60 px-4 py-3 text-sm text-judo-fog placeholder:text-judo-fog/35 outline-none transition focus:border-judo-lilac focus:ring-1 focus:ring-judo-lilac";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("name")}
        className={inputClass}
      />
      <input
        required
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder={t("email")}
        className={inputClass}
      />
      <textarea
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={t("message")}
        rows={5}
        className={inputClass}
      />
      {/* Consentimiento de SMS (10DLC): casilla aparte, sin marcar por
          defecto y opcional. Va en el correo si aceptó o no. */}
      <label className="flex items-start gap-3 text-xs leading-relaxed text-judo-fog/60">
        <input
          type="checkbox"
          checked={sms}
          onChange={(e) => setSms(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#7b2dff]"
        />
        <span>
          {t("smsConsent")}{" "}
          <Link
            href={{ pathname: "/legal", hash: "seccion-13" }}
            className="text-judo-lilac underline"
            target="_blank"
          >
            {t("smsPolicy")}
          </Link>
          .
        </span>
      </label>
      <button type="submit" className="btn-primary w-full">
        {t("send")} →
      </button>
      <p className="text-center text-xs text-judo-fog/40">{t("hint")}</p>
    </form>
  );
}
