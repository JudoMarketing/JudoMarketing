"use client";

import Image from "next/image";
import { useRef, useState } from "react";

/**
 * El video «Behind the screen» del home (Junior, 2 ene 2027), uno por idioma.
 *
 * No baja nada hasta que lo tocan: al cargar la página solo viaja la portada.
 * Al tocar, suena desde el principio con los controles del teléfono. Los
 * subtítulos ya van dibujados dentro del video.
 */
export default function VideoJudo({
  src,
  poster,
  portada,
  reproducir,
}: {
  src: string;
  poster: string;
  /** Texto alternativo de la portada. */
  portada: string;
  /** Lo que lee un lector de pantalla en el botón. */
  reproducir: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [abierto, setAbierto] = useState(false);

  function empezar() {
    setAbierto(true);
    // Dentro del toque: así el teléfono deja que suene.
    video.current?.play().catch(() => {});
    video.current?.focus();
  }

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[21rem] overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_30px_90px_-20px_rgba(123,45,255,0.55)]">
      <video
        ref={video}
        src={src}
        controls={abierto}
        playsInline
        preload="none"
        tabIndex={abierto ? 0 : -1}
        aria-hidden={!abierto}
        aria-label={portada}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {!abierto && (
        <button
          type="button"
          onClick={empezar}
          aria-label={reproducir}
          className="group absolute inset-0 cursor-pointer focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-judo-lilac"
        >
          <Image
            src={poster}
            alt={portada}
            fill
            sizes="(max-width: 400px) 88vw, 336px"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <span
            aria-hidden
            className="absolute left-1/2 top-[57%] grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-judo-purple text-white shadow-[0_10px_40px_rgba(123,45,255,0.7)] ring-4 ring-white/25 transition group-hover:scale-110"
          >
            <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" className="ml-1">
              <path d="M7 4.5v15a1 1 0 0 0 1.53.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5Z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
