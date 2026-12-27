"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import NavLink from "./NavLink";

/**
 * El header del sitio nuevo (Junior, 14 de diciembre de 2026: «haz el sitio
 * nuevo, manteniendo mis visuales»; docs/POSICIONAMIENTO-JUDO.md, sección 2).
 *
 * - Menú: Servicios · Portafolio · Nosotros · Contacto. El logo lleva al inicio.
 * - La acción principal del sitio es el diagnóstico de $99: es el botón morado,
 *   y en el teléfono se ve FUERA del menú de tres rayas.
 * - JuditoADS y Juditos son negocios aparte: quedan como texto chico (no botón)
 *   y llevan a la página de cada producto, no al login.
 */
const LINKS = [
  { href: "/services", key: "services" },
  { href: "/showcase", key: "showcase" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

/**
 * Las otras apps. Viven bajo el mismo dominio pero son otras apps (/juditoads,
 * /juditos): <a> normal, fuera del enrutado de idiomas, porque un <Link> les
 * pegaría el prefijo de idioma delante.
 */
const APPS = [
  { href: "/juditoads", nombre: "loginAds", que: "loginAdsWhat" },
  { href: "/juditos", nombre: "loginAi", que: "loginAiWhat" },
] as const;

export default function Header() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const [apps, setApps] = useState(false);
  const cajaApps = useRef<HTMLDivElement>(null);
  // El cuestionario del Plan Citas va sin salidas: mientras alguien llena, la
  // única puerta es el logo (CEREBRO, regla 41; docs/CITAS.md).
  const enfoque = ["/booking-site/order", "/sign"].includes(usePathname());

  // La lista de apps se cierra al pulsar fuera o con Escape.
  useEffect(() => {
    if (!apps) return;
    function fuera(e: MouseEvent) {
      if (cajaApps.current && !cajaApps.current.contains(e.target as Node)) setApps(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setApps(false);
    }
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [apps]);

  if (enfoque) {
    return (
      <header className="sticky top-0 z-50 border-b border-judo-lilac/15 bg-judo-black/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image src="/brand/logo-white-transparent.png" alt="" width={56} height={56} priority className="h-10 w-10 object-contain sm:h-14 sm:w-14" />
            <span className="sr-only">Judo Marketing</span>
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-judo-lilac/15 bg-judo-black/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          {/* El nombre lo pone el span de abajo; el alt vacío evita leerlo dos
              veces. 56 px es el tamaño real en pantalla. */}
          <Image
            src="/brand/logo-white-transparent.png"
            alt=""
            width={56}
            height={56}
            priority
            className="h-10 w-10 object-contain sm:h-14 sm:w-14"
          />
          <span className="sr-only">Judo Marketing</span>
        </Link>

        {/* Navegación de escritorio */}
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          {LINKS.map((link) => (
            <NavLink key={link.key} href={link.href}>
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {/* Las otras apps: texto chico, solo en escritorio. En el teléfono
              van dentro del menú. */}
          <div ref={cajaApps} className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setApps((v) => !v)}
              aria-expanded={apps}
              aria-haspopup="menu"
              className="flex min-h-11 items-center gap-1 px-1 text-xs font-medium text-judo-fog/55 transition hover:text-judo-fog"
            >
              {t("login")}
              <span aria-hidden className={`text-[9px] transition-transform ${apps ? "rotate-180" : ""}`}>
                ▾
              </span>
            </button>
            {apps && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+0.4rem)] w-[17rem] overflow-hidden rounded-2xl border border-judo-lilac/20 bg-judo-surface/95 shadow-2xl shadow-black/50 backdrop-blur"
              >
                <p className="border-b border-white/10 px-4 py-2.5 text-[11px] font-semibold tracking-[0.18em] text-white/40 uppercase">
                  {t("loginTitle")}
                </p>
                {APPS.map((app) => (
                  <a key={app.href} href={app.href} role="menuitem" className="block px-4 py-3 transition hover:bg-white/[0.06]">
                    <span className="block text-sm font-semibold text-white">{t(app.nombre)}</span>
                    <span className="block text-xs text-judo-fog/50">{t(app.que)}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <LanguageSwitcher />

          {/* La acción principal: visible siempre, también en el teléfono. Es la
              videollamada, no el $99 (Junior, 22 dic 2026: «el home tampoco lo
              hagas todo sobre los $99, hazlo sobre judomarketing»). */}
          <Link
            href={{ pathname: "/contact", hash: "agendar" }}
            className="btn-3d min-h-10 shrink-0 px-3 text-[13px] whitespace-nowrap sm:px-[1.35rem] sm:text-sm"
          >
            {t("bookCall")}
          </Link>

          {/* Hamburguesa (móvil) */}
          <button
            onClick={() => setOpen(!open)}
            aria-label={t("menu")}
            aria-expanded={open}
            className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-lg border border-judo-lilac/25 lg:hidden"
          >
            <span className={`h-0.5 w-4.5 rounded bg-judo-fog transition ${open ? "translate-y-[7px] rotate-45" : ""}`} />
            <span className={`h-0.5 w-4.5 rounded bg-judo-fog transition ${open ? "opacity-0" : ""}`} />
            <span className={`h-0.5 w-4.5 rounded bg-judo-fog transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {/* Menú móvil */}
      {open && (
        <nav
          className="border-t border-judo-lilac/15 bg-judo-black/95 px-6 py-4 backdrop-blur lg:hidden"
          onClick={() => setOpen(false)}
        >
          <div className="flex flex-col gap-1 text-base">
            {LINKS.map((link) => (
              <NavLink key={link.key} href={link.href} className="flex min-h-11 items-center self-start">
                {t(link.key)}
              </NavLink>
            ))}
          </div>
          {/* Las otras apps, chicas y al final */}
          <div className="mt-3 border-t border-white/10 pt-3">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-white/40 uppercase">{t("loginTitle")}</p>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {APPS.map((app) => (
                <a key={app.href} href={app.href} className="flex min-h-11 items-center text-sm text-judo-fog/60 transition hover:text-judo-fog">
                  {t(app.nombre)}
                </a>
              ))}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
