import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import CitasAprobar from "@/components/CitasAprobar";
import { dictCitas, WHATSAPP_CITAS } from "@/content/citas";
import { enlaceTarjeta, firmaValida, leerPedido, supaCitas } from "@/lib/citas";
import "@/components/citas.css";

/**
 * «Aprobar y publicar» del Plan Citas (/es/citas/aprobar y
 * /booking-site/approve). Llega desde el correo del borrador con el enlace
 * firmado (?p=pedido&t=firma). Abrir la página no cobra nada: el cobro sale
 * solo del botón (un POST), porque los filtros de correo abren los enlaces
 * solos. No se indexa.
 */

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: `${dictCitas(locale).aprobar.titulo} | Judo Marketing`, robots: { index: false, follow: false } };
}

export default async function AprobarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ p?: string; t?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { p, t: firma } = await searchParams;
  const loc = locale === "es" ? "es" : "en";
  const t = dictCitas(locale).aprobar;

  const valido = firmaValida("aprobar", p, firma);
  const sb = valido ? supaCitas() : null;
  const pedido = sb && p ? await leerPedido(sb, p) : null;

  let cuerpo: React.ReactNode;
  if (!valido) {
    cuerpo = <p className="text-lg text-pretty">{t.invalido}</p>;
  } else if (!pedido) {
    cuerpo = <p className="text-lg text-pretty">{t.error}</p>;
  } else if (pedido.estado === "aprobado") {
    cuerpo = <p className="text-lg text-pretty">{t.ya}</p>;
  } else if (pedido.estado === "tarjeta_rechazada") {
    const enlace = enlaceTarjeta(pedido.id, loc);
    cuerpo = (
      <>
        <p className="text-lg text-pretty">{t.tarjeta}</p>
        {enlace && (
          <a href={enlace} className="svc-btn mt-6 min-h-12">
            {t.tarjetaBoton}
          </a>
        )}
        <CitasAprobar locale={loc} p={pedido.id} t={firma!} />
      </>
    );
  } else if (!["listo", "borrador_enviado", "aprobando"].includes(pedido.estado)) {
    cuerpo = <p className="text-lg text-pretty">{t.noListo}</p>;
  } else {
    cuerpo = (
      <>
        {pedido.borrador_url && (
          <a href={pedido.borrador_url} target="_blank" rel="noopener noreferrer" className="citas-btn-sec">
            {t.ver} ↗
          </a>
        )}
        <p className="mt-6 text-sm text-judo-fog/70">{t.cambios(pedido.cambios_usados)}</p>
        <p className="mt-2 text-sm text-pretty text-judo-fog/70">{t.pedirCambio}</p>
        <p className="mt-6 text-pretty text-judo-fog/85">{t.cobro}</p>
        <CitasAprobar locale={loc} p={pedido.id} t={firma!} />
      </>
    );
  }

  return (
    <div className="judo-glow">
      <section className="svc svc-websites mx-auto max-w-xl px-4 pt-14 pb-24 text-center sm:px-6">
        <div className="svc-card p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-balance">{pedido ? t.hola(pedido.business_name) : t.titulo}</h1>
          <div className="mt-6">{cuerpo}</div>
          <a href={WHATSAPP_CITAS} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-11 items-center text-sm text-judo-fog/60 underline underline-offset-4">
            WhatsApp
          </a>
        </div>
      </section>
    </div>
  );
}
