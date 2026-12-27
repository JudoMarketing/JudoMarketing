"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import MascotChat from "./MascotChat";
import { safeGet, safeSet } from "@/lib/safe";
import { PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

/**
 * La mascota de Judo Marketing: el robotsito negro brillante de ojos morados.
 * Observa el cursor/dedo con movimientos suaves, parpadea y piensa con una
 * burbujita estilo anime.
 *
 * En la primera visita ofrece el diagnóstico de $99 (antes, JuditoADS; Junior,
 * 25 nov 2026: JuditoADS queda solo en el header). Antes preguntaba el idioma, pero eso
 * era gastarle al visitante su único momento de atención en algo que ya
 * resuelven las banderas del encabezado; ahora lo usa para ofrecer algo.
 */

// El nombre de la llave se queda como estaba: los visitantes que ya
// contestaron la pregunta del idioma la tienen guardada y no merecen que la
// burbuja les vuelva a salir por un cambio de nombre.
const VISTO_KEY = "judo-lang-chosen";

/**
 * Pantallas de trabajo, sin mascota. Van sin el prefijo del idioma porque
 * usePathname de next-intl ya lo quita. /sms, /acepto e /intake: la mascota
 * tapaba el texto de la casilla de SMS (o el botón de abajo) en el teléfono,
 * y esas páginas las revisa Twilio (docs/SMS-CONSENTIMIENTO.md).
 */
// El cuestionario y la aprobación del Plan Citas, por lo mismo: la mascota
// tapaba los botones de abajo en el teléfono.
const PORTALES = ["/admin", "/sms", "/acepto", "/intake", "/booking-site/order", "/booking-site/approve", "/sign"];

/**
 * Donde sale pequeña y callada (Junior, 27 dic 2026: «déjalo pero ponlo
 * pequeño»). En el borrador gratis no abre el globo del diagnóstico de $99,
 * que tapaba la muestra de la página, y en el teléfono flota encima de la
 * barra de «Siguiente».
 */
const PEQUENA = ["/free-draft"];

/** Lo que se toca: si hay uno debajo de la mascota, ella se esconde. */
const TOCABLE = "a, button, input, textarea, select, label, summary, [role='button'], form";
/** En las pequeñas la página entera es un formulario: solo estorba sobre un campo o un botón. */
const TOCABLE_PEQUENA = TOCABLE.replace(", form", "");

export default function Mascot() {
  const t = useTranslations("mascot");
  const pathname = usePathname();
  const router = useRouter();
  const pequena = PEQUENA.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));

  const wrapRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  const [bubble, setBubble] = useState<"judito" | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [blink, setBlink] = useState(false);
  // Escondida mientras tapa un botón, un enlace o un formulario (14 dic 2026:
  // en el teléfono tapaba los botones de /diagnostic y la forma de /contact).
  const [estorba, setEstorba] = useState(false);

  // La oferta de la primera visita, a los 8 segundos: que el visitante lea el
  // hero primero, y que el globo no sea lo último que se pinta en la carga
  // (Google lo tomaba como el elemento principal). Desde el 25 nov 2026 ofrece
  // el diagnóstico de $99, el primer paso con Judo; JuditoADS quedó solo en el
  // header (Junior).
  useEffect(() => {
    if (pequena) {
      setBubble(null);
      return;
    }
    if (safeGet(VISTO_KEY)) return;
    // En el teléfono el globo tapaba el botón principal del hero (14 dic 2026);
    // ahí el diagnóstico ya está siempre visible en el header, así que no sale.
    if (window.matchMedia("(max-width: 640px)").matches) return;
    const id = setTimeout(() => setBubble("judito"), 8000);
    return () => clearTimeout(id);
  }, [pequena]);

  // ¿Hay algo que se toca debajo de la mascota? Se mira al hacer scroll, al
  // cambiar el tamaño y cada segundo y medio (las secciones entran con
  // animación). Se miran nueve puntos del robot con elementsFromPoint: la
  // lista trae todo lo que hay en ese punto, también lo que queda debajo.
  useEffect(() => {
    let raf = 0;
    const mirar = () => {
      raf = 0;
      const caja = wrapRef.current;
      if (!caja) return;
      const r = caja.getBoundingClientRect();
      if (!r.width) return;
      // Una rejilla de 3 x 3 puntos sobre el robot, a 4 px del borde: basta
      // con que el filo de un botón quede debajo para que estorbe.
      const m = 4;
      const xs = [r.left + m, r.left + r.width / 2, r.right - m];
      const ys = [r.top + m, r.top + r.height / 2, r.bottom - m];
      const puntos = xs.flatMap((x) => ys.map((y) => [x, y] as [number, number]));
      const tapa = puntos.some(([x, y]) =>
        document
          .elementsFromPoint(x, y)
          .some((el) => !caja.contains(el) && !el.closest("[data-mascota]") && el.closest(pequena ? TOCABLE_PEQUENA : TOCABLE) !== null)
      );
      setEstorba(tapa);
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(mirar);
    };
    pedir();
    const intervalo = setInterval(pedir, 1500);
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearInterval(intervalo);
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    };
  }, [pathname, pequena]);

  // Parpadeo natural
  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      setBlink(true);
      setTimeout(() => setBlink(false), 140);
      setTimeout(loop, 2800 + Math.random() * 3200);
    };
    const id = setTimeout(loop, 2000);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, []);

  // Seguir el cursor / dedo con suavidad (lerp en rAF)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // El bucle solo corre mientras la cabeza se está moviendo: cuando llega a
    // donde mira, se apaga, y el siguiente movimiento del cursor lo prende.
    // Antes corría 60 veces por segundo en todas las páginas aunque nadie
    // moviera nada. La posición de la mascota se lee dentro del cuadro, no
    // en cada evento del mouse, para no forzar un cálculo de diseño por evento.
    let raf = 0;
    let puntero: { x: number; y: number } | null = null;

    const animate = () => {
      raf = 0;
      if (puntero && wrapRef.current) {
        const r = wrapRef.current.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height * 0.35; // mirar desde la cabeza
        target.current = {
          x: Math.max(-1, Math.min(1, (puntero.x - cx) / (window.innerWidth / 2))),
          y: Math.max(-1, Math.min(1, (puntero.y - cy) / (window.innerHeight / 2))),
        };
        puntero = null;
      }
      const c = current.current;
      const tg = target.current;
      c.x += (tg.x - c.x) * 0.06;
      c.y += (tg.y - c.y) * 0.06;
      const quieto = Math.abs(tg.x - c.x) < 0.002 && Math.abs(tg.y - c.y) < 0.002;
      if (quieto) {
        c.x = tg.x;
        c.y = tg.y;
      }
      if (headRef.current) {
        headRef.current.style.transform = `translate(${c.x * 5}px, ${c.y * 3.5}px) rotate(${c.x * 4}deg)`;
      }
      if (eyesRef.current) {
        eyesRef.current.style.transform = `translate(${c.x * 4.5}px, ${c.y * 3}px)`;
      }
      if (!quieto) raf = requestAnimationFrame(animate);
    };

    const onMove = (x: number, y: number) => {
      puntero = { x, y };
      if (!raf) raf = requestAnimationFrame(animate);
    };
    const onMouse = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) onMove(touch.clientX, touch.clientY);
    };

    window.addEventListener("mousemove", onMouse, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  /**
   * Se cierra la burbuja y se anota que ya se ofreció, para no repetirle la
   * oferta a la misma persona cada vez que abra el sitio.
   */
  const cerrarOferta = useCallback(
    (irA?: "/diagnostic") => {
      safeSet(VISTO_KEY, "1");
      setBubble(null);
      // /diagnostic es una página del sitio: va con el enrutado de idiomas.
      if (irA) router.push(irA);
    },
    [router]
  );

  const onRobotClick = () => {
    if (bubble === "judito") return;
    setChatOpen((open) => !open);
  };

  const escondida = estorba && !chatOpen && bubble === null;

  // Dentro de los portales no aparece. Ahí no hay nada que venderle a nadie:
  // se está trabajando, y el robot tapa tarjetas y botones. En el teléfono
  // del vendedor, de lleno.
  if (PORTALES.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`))) {
    return null;
  }

  return (
    <>
    {chatOpen && <MascotChat onClose={() => setChatOpen(false)} />}
    {/* Con el chat o la oferta abiertos no se esconde: la persona la está usando. */}
    <div
      ref={wrapRef}
      data-mascota
      inert={escondida}
      // Solo la opacidad: si se moviera, al esconderse cambiaría lo que tiene
      // debajo y aparecería y desaparecería sin parar.
      className={`fixed right-2 z-40 select-none transition-opacity duration-300 sm:right-6 sm:bottom-6 ${
        pequena ? "bottom-[calc(88px+env(safe-area-inset-bottom))]" : "bottom-2"
      } ${
        escondida ? "pointer-events-none opacity-0" : ""
      }`}
    >
      {bubble === "judito" && (
        <div className="thought-bubble">
          <p className="text-sm">{t("greeting", { price: usd(PRECIO_DIAGNOSTICO) })}</p>
          <div className="mt-2 flex flex-col items-stretch gap-1.5">
            <button
              onClick={() => cerrarOferta("/diagnostic")}
              className="min-h-9 rounded-full bg-judo-purple px-3 py-2 text-xs font-semibold text-white transition hover:bg-judo-lilac"
            >
              {t("juditoYes")}
            </button>
            <button
              onClick={() => cerrarOferta()}
              className="min-h-9 rounded-full border border-judo-purple px-3 py-2 text-xs font-semibold text-judo-lilac transition hover:bg-judo-purple/15"
            >
              {t("juditoNo")}
            </button>
          </div>
          <span className="thought-dot thought-dot-1" />
          <span className="thought-dot thought-dot-2" />
        </div>
      )}

      <button
        onClick={onRobotClick}
        aria-label="Judo Marketing mascot"
        className="mascot-float block cursor-pointer bg-transparent"
      >
        {/* En el teléfono a tres cuartos del tamaño de escritorio (antes a la
            mitad, y Junior la veía muy pequeña, 25 nov 2026). Se achica solo
            el robot: el globo de la oferta queda a tamaño de lectura. */}
        <svg
          width="118"
          height="132"
          viewBox="0 0 140 158"
          fill="none"
          className={`drop-shadow-[0_10px_30px_rgba(123,45,255,0.35)] ${
            pequena ? "h-[54px] w-[48px] sm:h-[72px] sm:w-[64px]" : "h-[99px] w-[88px] sm:h-[132px] sm:w-[118px]"
          }`}
        >
          <defs>
            <linearGradient id="mBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2b2b38" />
              <stop offset="0.55" stopColor="#15151d" />
              <stop offset="1" stopColor="#0a0a10" />
            </linearGradient>
            <linearGradient id="mFace" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0a0a12" />
              <stop offset="1" stopColor="#05050a" />
            </linearGradient>
            <radialGradient id="mEye" cx="0.5" cy="0.4" r="0.75">
              <stop offset="0" stopColor="#f2e8ff" />
              <stop offset="0.45" stopColor="#c9a2ff" />
              <stop offset="1" stopColor="#7b2dff" />
            </radialGradient>
            <radialGradient id="mGlow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#7b2dff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#7b2dff" stopOpacity="0" />
            </radialGradient>
            <filter id="mBlur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>

          {/* Resplandor bajo el robot */}
          <ellipse cx="70" cy="150" rx="44" ry="8" fill="url(#mGlow)" />

          {/* Cuerpo (pequeño, redondeado, como el original) */}
          <g>
            {/* Brazos: hombros redondos pegados al torso */}
            <ellipse cx="34" cy="112" rx="10" ry="14" fill="url(#mBody)" stroke="#3a2a5e" strokeWidth="0.8" transform="rotate(12 34 112)" />
            <ellipse cx="106" cy="112" rx="10" ry="14" fill="url(#mBody)" stroke="#3a2a5e" strokeWidth="0.8" transform="rotate(-12 106 112)" />
            <rect x="44" y="98" width="52" height="46" rx="20" fill="url(#mBody)" stroke="#3a2a5e" strokeWidth="1" />
            {/* Brillo del pecho */}
            <ellipse cx="58" cy="106" rx="14" ry="6" fill="#ffffff" opacity="0.07" />
            <circle cx="70" cy="122" r="7" fill="#7b2dff" opacity="0.5" filter="url(#mBlur)" />
            <circle cx="70" cy="122" r="3.2" fill="#c9a2ff" opacity="0.9" />
          </g>

          {/* Cabeza (sigue el cursor): grande y redonda como el original */}
          <g ref={headRef} style={{ transformOrigin: "70px 54px" }}>
            {/* Pods circulares de las orejas */}
            <circle cx="13" cy="52" r="12" fill="url(#mBody)" stroke="#5b3aa0" strokeWidth="1" />
            <circle cx="127" cy="52" r="12" fill="url(#mBody)" stroke="#5b3aa0" strokeWidth="1" />
            <circle cx="13" cy="52" r="4.5" fill="#7b2dff" opacity="0.7" filter="url(#mBlur)" />
            <circle cx="127" cy="52" r="4.5" fill="#7b2dff" opacity="0.7" filter="url(#mBlur)" />
            {/* Cabeza: casco redondeado grande */}
            <rect x="16" y="2" width="108" height="98" rx="46" fill="url(#mBody)" stroke="#3a2a5e" strokeWidth="1.2" />
            {/* Brillos glossy */}
            <ellipse cx="50" cy="16" rx="30" ry="9" fill="#ffffff" opacity="0.1" />
            <ellipse cx="98" cy="88" rx="20" ry="6" fill="#7b2dff" opacity="0.12" />
            {/* Visor / placa de la cara */}
            <rect x="28" y="22" width="84" height="62" rx="30" fill="url(#mFace)" stroke="#2a1f45" strokeWidth="1" />
            <ellipse cx="54" cy="30" rx="22" ry="5" fill="#ffffff" opacity="0.05" />
            {/* Ojos (siguen el cursor, parpadean): óvalos verticales con núcleo brillante */}
            <g
              ref={eyesRef}
              style={{
                transformOrigin: "70px 53px",
                transform: blink ? "scaleY(0.08)" : undefined,
                transition: blink ? "transform 0.06s" : "transform 0.12s",
              }}
            >
              <ellipse cx="53" cy="53" rx="16" ry="20" fill="#7b2dff" opacity="0.3" filter="url(#mBlur)" />
              <ellipse cx="87" cy="53" rx="16" ry="20" fill="#7b2dff" opacity="0.3" filter="url(#mBlur)" />
              <ellipse cx="53" cy="53" rx="10" ry="14" fill="url(#mEye)" />
              <ellipse cx="87" cy="53" rx="10" ry="14" fill="url(#mEye)" />
              <ellipse cx="53" cy="50" rx="4" ry="6.5" fill="#ffffff" opacity="0.95" />
              <ellipse cx="87" cy="50" rx="4" ry="6.5" fill="#ffffff" opacity="0.95" />
            </g>
          </g>
        </svg>
      </button>
    </div>
    </>
  );
}
