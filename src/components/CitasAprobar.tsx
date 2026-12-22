"use client";

/**
 * El botón «Aprobar y pagar» del Plan Citas. Manda un POST a
 * /api/citas/aprobar con el pedido y la firma del enlace; el servidor abre el
 * Checkout de Stripe en modo suscripción (o devuelve el que ya estaba
 * abierto, así dos clics no abren dos suscripciones) y aquí se va a esa
 * página. El botón se queda gris mientras espera y todo fetch va con
 * try/catch: un corte de red no lo deja bloqueado.
 */

import { useEffect, useState } from "react";
import { dictCitas } from "@/content/citas";

export default function CitasAprobar({ locale, p, t: firma }: { locale: "es" | "en"; p: string; t: string }) {
  const t = dictCitas(locale).aprobar;
  const [estado, setEstado] = useState<"" | "enviando" | "ya" | "error" | "noListo">("");

  // Si vuelve con «atrás» desde Stripe, la página puede salir de la caché del
  // navegador con el botón gris: se suelta.
  useEffect(() => {
    const soltar = (e: PageTransitionEvent) => {
      if (e.persisted) setEstado("");
    };
    window.addEventListener("pageshow", soltar);
    return () => window.removeEventListener("pageshow", soltar);
  }, []);

  const aprobar = async () => {
    if (estado === "enviando") return;
    setEstado("enviando");
    try {
      const r = await fetch("/api/citas/aprobar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p, t: firma }),
      });
      const d = (await r.json().catch(() => ({}))) as { url?: string; ok?: boolean; ya?: boolean; error?: string };
      if (d.url) {
        window.location.href = d.url;
        return;
      }
      if (d.ok && d.ya) setEstado("ya");
      else if (d.error === "no_listo") setEstado("noListo");
      else setEstado("error");
    } catch {
      setEstado("error");
    }
  };

  if (estado === "ya") {
    return (
      <p role="status" className="mt-6 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-4 text-pretty text-emerald-100">
        {t.ya}
      </p>
    );
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={aprobar} disabled={estado === "enviando"} className="svc-btn min-h-12 text-lg">
        {estado === "enviando" ? t.aprobando : `${t.boton} →`}
      </button>
      <p className="mt-3 text-xs text-pretty text-judo-fog/50">{t.stripeNota}</p>
      {estado === "error" && <p role="alert" className="mt-3 text-sm text-amber-300">{t.error}</p>}
      {estado === "noListo" && <p role="alert" className="mt-3 text-sm text-amber-300">{t.noListo}</p>}
    </div>
  );
}
