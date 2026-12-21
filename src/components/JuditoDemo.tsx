"use client";

import { useEffect, useRef, useState } from "react";
import { dictJuditos, type MensajeDemo } from "@/content/juditos";
import "./judito-demo.css";

/**
 * Demo de un Judito en un negocio de citas (Junior, 21 de diciembre de 2026):
 * un teléfono con una app de mensajes GENÉRICA (sin logos ni el diseño de
 * WhatsApp, Instagram o Messenger; colores de Judo), animada en bucle. Un
 * cliente pregunta precio y horario, el Judito se presenta como asistente
 * automático en su primer mensaje (lo honesto, y lo que piden Meta y algunas
 * leyes), ofrece horas libres, el cliente elige, se confirma la cita y llega
 * el recordatorio de 1 hora antes. Rotulada «Ejemplo» / «Example».
 *
 * - Con prefers-reduced-motion se ve la conversación entera, quieta.
 * - El bucle solo corre mientras se ve (IntersectionObserver y la pestaña
 *   visible): nada de temporizadores gastando batería fuera de la pantalla.
 * - Los mensajes se apilan desde abajo dentro de su caja: no hay scroll ni
 *   scrollIntoView que mueva la página (CEREBRO, «En el teléfono…»).
 * - La conversación entera va también como lista para lectores de pantalla
 *   (y queda en el HTML del servidor); el dibujo animado va aria-hidden.
 *
 * Reutilizable: /services (junto a la caja de Juditos) y el Plan Citas.
 */

/** Cuánto espera antes de mostrar cada mensaje (ms). Al Judito le precede «escribiendo». */
function espera(m: MensajeDemo): number {
  if (m.de === "cliente") return 1500;
  if (m.de === "judito") return 1300;
  return 900;
}
const ESCRIBIENDO_MS = 1100;
const PAUSA_FINAL_MS = 4200;

export default function JuditoDemo({ locale, className = "" }: { locale: string; className?: string }) {
  const t = dictJuditos(locale).demo;
  const total = t.mensajes.length;
  const [visibles, setVisibles] = useState(1);
  const [escribiendo, setEscribiendo] = useState(false);
  const [quieta, setQuieta] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let enVista = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let paso = 1;

    const parar = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };

    const siguiente = () => {
      parar();
      if (mq.matches || !enVista || document.hidden) return;
      if (paso >= total) {
        timer = setTimeout(() => {
          paso = 1;
          setEscribiendo(false);
          setVisibles(1);
          siguiente();
        }, PAUSA_FINAL_MS);
        return;
      }
      const m = t.mensajes[paso];
      timer = setTimeout(() => {
        if (m.de === "judito") {
          setEscribiendo(true);
          timer = setTimeout(() => {
            setEscribiendo(false);
            paso += 1;
            setVisibles(paso);
            siguiente();
          }, ESCRIBIENDO_MS);
        } else {
          paso += 1;
          setVisibles(paso);
          siguiente();
        }
      }, espera(m));
    };

    const aplicarMovimiento = () => {
      parar();
      if (mq.matches) {
        setQuieta(true);
        setEscribiendo(false);
        setVisibles(total);
      } else {
        setQuieta(false);
        siguiente();
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        enVista = e.isIntersecting;
        if (enVista) siguiente();
        else parar();
      },
      { threshold: 0.25 }
    );
    if (caja.current) io.observe(caja.current);
    const alCambiarPestana = () => (document.hidden ? parar() : siguiente());
    document.addEventListener("visibilitychange", alCambiarPestana);
    mq.addEventListener("change", aplicarMovimiento);
    aplicarMovimiento();

    return () => {
      parar();
      io.disconnect();
      document.removeEventListener("visibilitychange", alCambiarPestana);
      mq.removeEventListener("change", aplicarMovimiento);
    };
  }, [t, total]);

  const mostrados = t.mensajes.slice(0, visibles);

  return (
    <figure className={`jd ${className}`} ref={caja}>
      <figcaption className="jd-oculto">{t.resumen}</figcaption>
      {/* Para lectores de pantalla y buscadores: la conversación completa */}
      <ol className="jd-oculto">
        {t.mensajes.map((m, i) => (
          <li key={i}>{textoPlano(m, t.negocio, t.cliente)}</li>
        ))}
      </ol>

      <div className="jd-tel" aria-hidden>
        <div className="jd-pantalla">
          <div className="jd-isla" />
          <header className="jd-cabeza">
            <span className="jd-avatar">SN</span>
            <span className="min-w-0">
              <span className="jd-nombre">{t.negocio}</span>
              <span className="jd-estado">{t.estado}</span>
            </span>
            <span className="jd-rotulo">{t.ejemplo}</span>
          </header>
          <div className={`jd-chat ${quieta ? "jd-quieta" : ""}`}>
            {mostrados.map((m, i) => (
              <Burbuja key={i} m={m} elegida={visibles > i + 1} />
            ))}
            {escribiendo && (
              <div className="jd-fila jd-izq">
                <span className="jd-burbuja jd-bot jd-escribe" aria-label={t.escribiendo}>
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
          </div>
          <div className="jd-barra">
            <span>{t.escribe}</span>
            <span className="jd-enviar" />
          </div>
        </div>
      </div>
    </figure>
  );
}

function textoPlano(m: MensajeDemo, negocio: string, cliente: string): string {
  if (m.de === "cliente") return `${cliente}: ${m.texto}`;
  if (m.de === "judito") return `${negocio}: ${m.texto}${m.horas ? ` ${m.horas.join(", ")}` : ""}`;
  return `${m.titulo}: ${"detalle" in m ? m.detalle : m.texto}`;
}

function Burbuja({ m, elegida }: { m: MensajeDemo; elegida: boolean }) {
  if (m.de === "cliente") {
    return (
      <div className="jd-fila jd-der">
        <span className="jd-burbuja jd-cliente">{m.texto}</span>
      </div>
    );
  }
  if (m.de === "judito") {
    return (
      <div className="jd-fila jd-izq">
        <span className="jd-burbuja jd-bot">
          {m.texto}
          {m.horas && (
            <span className="jd-horas">
              {m.horas.map((h) => (
                <span key={h} className={elegida && h === m.elegida ? "jd-hora jd-hora-si" : "jd-hora"}>
                  {h}
                </span>
              ))}
            </span>
          )}
        </span>
      </div>
    );
  }
  if (m.de === "cita") {
    return (
      <div className="jd-fila jd-centro">
        <span className="jd-cita">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <span>
            <b>{m.titulo}</b>
            {m.detalle}
          </span>
        </span>
      </div>
    );
  }
  return (
    <div className="jd-fila jd-centro">
      <span className="jd-aviso">
        <b>{m.titulo}</b>
        {m.texto}
      </span>
    </div>
  );
}
