"use client";

/**
 * El botón «Aprobar y publicar» del Plan Citas. Manda un POST a
 * /api/citas/aprobar con el pedido y la firma del enlace; el servidor crea
 * la suscripción de $60/mes con la tarjeta guardada (con candado, así dos
 * clics no cobran dos veces). El botón se queda gris mientras espera y todo
 * fetch va con try/catch: un corte de red no lo deja bloqueado.
 */

import { useState } from "react";
import { dictCitas } from "@/content/citas";

export default function CitasAprobar({ locale, p, t: firma }: { locale: "es" | "en"; p: string; t: string }) {
  const t = dictCitas(locale).aprobar;
  const [estado, setEstado] = useState<"" | "enviando" | "hecho" | "ya" | "tarjeta" | "error" | "noListo">("");

  const aprobar = async () => {
    if (estado === "enviando") return;
    setEstado("enviando");
    try {
      const r = await fetch("/api/citas/aprobar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p, t: firma }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; ya?: boolean; error?: string };
      if (d.ok) setEstado(d.ya ? "ya" : "hecho");
      else if (d.error === "tarjeta") setEstado("tarjeta");
      else if (d.error === "no_listo") setEstado("noListo");
      else setEstado("error");
    } catch {
      setEstado("error");
    }
  };

  if (estado === "hecho" || estado === "ya") {
    return (
      <p role="status" className="mt-6 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-4 text-pretty text-emerald-100">
        {estado === "hecho" ? t.hecho : t.ya}
      </p>
    );
  }
  if (estado === "tarjeta") {
    // La página se recarga con el botón para cambiar la tarjeta.
    return (
      <p role="alert" className="mt-6 text-pretty text-amber-200">
        {t.tarjeta}{" "}
        <button type="button" className="underline underline-offset-2" onClick={() => window.location.reload()}>
          {t.tarjetaBoton}
        </button>
      </p>
    );
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={aprobar} disabled={estado === "enviando"} className="svc-btn min-h-12 text-lg">
        {estado === "enviando" ? t.aprobando : `${t.boton} →`}
      </button>
      {estado === "error" && <p role="alert" className="mt-3 text-sm text-amber-300">{t.error}</p>}
      {estado === "noListo" && <p role="alert" className="mt-3 text-sm text-amber-300">{t.noListo}</p>}
    </div>
  );
}
