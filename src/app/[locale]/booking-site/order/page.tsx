import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import CitasCuestionario from "@/components/CitasCuestionario";
import Icono from "@/components/Icono";
import { dictCitas, WHATSAPP_CITAS } from "@/content/citas";
import { SITE_URL } from "@/lib/seo";
import { PLAN_CITAS } from "@/lib/pricing";
import "@/components/citas.css";

/**
 * El cuestionario del Plan Citas (/es/citas/pedido y /booking-site/order),
 * en su propia página: mientras alguien llena, la única navegación es la del
 * formulario y el logo (CEREBRO, regla 41; el header se reduce al logo en
 * esta ruta). Al volver de Stripe con ?listo=1 muestra la confirmación, con
 * lo que pagó hoy (?hoy=20 o ?hoy=0). No se indexa: es un paso del pedido,
 * la página que vende es /citas.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = dictCitas(locale).form;
  const ruta = locale === "es" ? "/es/citas/pedido" : "/booking-site/order";
  return {
    title: `${t.titulo} | Judo Marketing`,
    description: t.sub,
    robots: { index: false, follow: true },
    alternates: { canonical: `${SITE_URL}${ruta}` },
  };
}

export default async function PedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ listo?: string; hoy?: string; volver?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { listo, hoy, volver } = await searchParams;
  const t = dictCitas(locale).form;

  if (listo === "1") {
    // El monto sale de pricing.json, no de la URL: ?hoy solo dice si pagó o no.
    const monto = Number(hoy) > 0 ? PLAN_CITAS.dominio : 0;
    return (
      <div className="judo-glow">
        <section className="svc svc-websites mx-auto max-w-2xl px-4 pt-16 pb-24 text-center sm:px-6">
          <div role="status" className="svc-card p-6 sm:p-10">
            <Icono nombre="check" tamano={44} className="mx-auto text-[#b98cff]" />
            <h1 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{t.listoTitulo}</h1>
            <p className="mt-4 text-lg font-semibold" style={{ color: "var(--svc-luz)" }}>
              {t.listoHoy(monto)}
            </p>
            <ul className="mx-auto mt-6 max-w-md space-y-3 text-left">
              {t.listoTexto.map((x) => (
                <li key={x} className="svc-check text-judo-fog/85">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-pretty text-judo-fog/60">{t.listoCorreo}</p>
            <a
              href={WHATSAPP_CITAS}
              target="_blank"
              rel="noopener noreferrer"
              className="citas-btn-sec mt-6"
            >
              {t.whatsapp}
            </a>
          </div>
        </section>
        {/* Solo borra el avance guardado en este dispositivo: el pedido ya llegó. */}
        <CitasCuestionario locale={locale === "es" ? "es" : "en"} terminado />
      </div>
    );
  }

  return (
    <div className="judo-glow">
      <section className="svc svc-websites mx-auto max-w-2xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-balance sm:text-4xl">{t.titulo}</h1>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-judo-fog/70">{t.sub}</p>
        </div>
        {volver === "1" && (
          <p role="status" className="mt-6 rounded-2xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-center text-sm text-amber-100">
            {t.volvio}
          </p>
        )}
        <div className="mt-8">
          <CitasCuestionario locale={locale === "es" ? "es" : "en"} />
        </div>
      </section>
    </div>
  );
}
