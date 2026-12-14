"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * La pista del show de websites (ShowDeWebsites.tsx): ronda sola y la persona
 * la puede apurar de lado (Junior, 14 de diciembre de 2026).
 *
 * - Teléfono: se arrastra con el dedo de lado; el gesto vertical sigue siendo
 *   el scroll de la página (touch-action: pan-y).
 * - Computadora: se arrastra con el mouse, o se mueve con la rueda o el
 *   trackpad de lado.
 * - Al soltar lleva el impulso del gesto y vuelve poco a poco a su paso de
 *   siempre: sigue rondando sola.
 * - Un arrastre no cuenta como toque: no abre la ficha que quedó debajo.
 * - Con el foco del teclado adentro se detiene; fuera de pantalla no gasta
 *   cuadros; con movimiento reducido no ronda sola, pero se puede arrastrar.
 *
 * Los hijos van dos veces seguidas (las dos copias de la fila): la vuelta es la
 * mitad del ancho, así el giro no tiene costura.
 */
export default function ShowPista({
  segundosPorVuelta,
  children,
}: {
  segundosPorVuelta: number;
  children: ReactNode;
}) {
  const cajaRef = useRef<HTMLDivElement>(null);
  const pistaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const caja = cajaRef.current;
    const pista = pistaRef.current;
    if (!caja || !pista) return;

    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let periodo = 0; // el ancho de una copia de la fila, con su hueco
    const medir = () => {
      const hueco = parseFloat(getComputedStyle(pista).columnGap) || 0;
      periodo = (pista.scrollWidth + hueco) / 2;
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(pista);

    let desplazado = 0; // px
    let velocidad = 0; // px por segundo
    let pausa = false;
    let visible = true;
    let raf = 0;
    let antes = 0;
    let anularToque = false;
    let gesto: null | {
      id: number;
      x0: number;
      desde: number;
      ultimaX: number;
      ultimaT: number;
      movido: boolean;
    } = null;

    const paso = () => (reducido || pausa ? 0 : periodo / segundosPorVuelta);

    const pintar = () => {
      if (periodo > 0) desplazado = ((desplazado % periodo) + periodo) % periodo;
      pista.style.transform = `translate3d(${-desplazado}px, 0, 0)`;
    };

    const cuadro = (t: number) => {
      raf = 0;
      const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0;
      antes = t;
      if (!gesto?.movido) {
        // El impulso del gesto se apaga solo y vuelve al paso de siempre
        const meta = paso();
        velocidad = meta + (velocidad - meta) * Math.exp(-dt * 1.6);
        desplazado += velocidad * dt;
      }
      pintar();
      if (visible) raf = requestAnimationFrame(cuadro);
    };
    const arrancar = () => {
      if (!raf && visible) {
        antes = 0;
        raf = requestAnimationFrame(cuadro);
      }
    };
    velocidad = paso();
    arrancar();

    // Fuera de pantalla no se mueve (ni gasta batería)
    const io = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      if (visible) arrancar();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(caja);

    // ── Arrastre con el dedo o con el mouse ──
    const alBajar = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      gesto = { id: e.pointerId, x0: e.clientX, desde: desplazado, ultimaX: e.clientX, ultimaT: e.timeStamp, movido: false };
    };
    const alMover = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.id) return;
      const dx = e.clientX - gesto.x0;
      if (!gesto.movido) {
        if (Math.abs(dx) < 6) return;
        gesto.movido = true;
        caja.setPointerCapture(e.pointerId);
        caja.classList.add("arrastrando");
      }
      const dt = (e.timeStamp - gesto.ultimaT) / 1000;
      if (dt > 0) {
        const v = -(e.clientX - gesto.ultimaX) / dt;
        velocidad = velocidad * 0.6 + v * 0.4;
      }
      gesto.ultimaX = e.clientX;
      gesto.ultimaT = e.timeStamp;
      desplazado = gesto.desde - dx;
      pintar();
    };
    const alSoltar = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.id) return;
      if (gesto.movido) {
        anularToque = true;
        // Si se quedó quieto antes de soltar, no hay impulso
        if (e.timeStamp - gesto.ultimaT > 120) velocidad = paso();
        velocidad = Math.max(-3000, Math.min(3000, velocidad));
        caja.classList.remove("arrastrando");
        setTimeout(() => (anularToque = false), 0);
      }
      gesto = null;
    };
    const alTocar = (e: MouseEvent) => {
      if (anularToque) {
        e.preventDefault();
        e.stopPropagation();
        anularToque = false;
      }
    };

    // ── Rueda o trackpad de lado ──
    const alRodar = (e: WheelEvent) => {
      const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!dx || Math.abs(dx) < Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      desplazado += e.deltaMode === 1 ? dx * 16 : dx;
      pintar();
    };

    // ── Teclado: con el foco adentro se detiene ──
    const alEnfocar = () => {
      pausa = true;
    };
    const alDesenfocar = (e: FocusEvent) => {
      pausa = caja.contains(e.relatedTarget as Node | null);
    };

    caja.addEventListener("pointerdown", alBajar);
    caja.addEventListener("pointermove", alMover);
    caja.addEventListener("pointerup", alSoltar);
    caja.addEventListener("pointercancel", alSoltar);
    caja.addEventListener("click", alTocar, true);
    caja.addEventListener("wheel", alRodar, { passive: false });
    caja.addEventListener("focusin", alEnfocar);
    caja.addEventListener("focusout", alDesenfocar);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      caja.removeEventListener("pointerdown", alBajar);
      caja.removeEventListener("pointermove", alMover);
      caja.removeEventListener("pointerup", alSoltar);
      caja.removeEventListener("pointercancel", alSoltar);
      caja.removeEventListener("click", alTocar, true);
      caja.removeEventListener("wheel", alRodar);
      caja.removeEventListener("focusin", alEnfocar);
      caja.removeEventListener("focusout", alDesenfocar);
    };
  }, [segundosPorVuelta]);

  return (
    <div ref={cajaRef} className="show-websites">
      <div ref={pistaRef} className="show-pista">
        {children}
      </div>
    </div>
  );
}
