import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import CitasCuestionario from "@/components/CitasCuestionario";
import { dictCitas } from "@/content/citas";
import { SITE_URL } from "@/lib/seo";
import "@/components/citas.css";

/**
 * El cuestionario del Plan Citas (/es/citas/pedido y /booking-site/order),
 * en su propia página: mientras alguien llena, la única navegación es la del
 * formulario y el logo (CEREBRO, regla 41; el header se reduce al logo en
 * esta ruta). Hoy no se paga nada: al enviar, el mismo cuestionario muestra
 * «Listo» (y ?listo=1 también, para enlaces viejos). No se indexa: es un
 * paso del pedido, la página que vende es /citas.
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
  searchParams: Promise<{ listo?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { listo } = await searchParams;
  const t = dictCitas(locale).form;
  const loc = locale === "es" ? "es" : "en";

  if (listo === "1") {
    // La pantalla de «Listo» con la dirección (y borra el avance guardado).
    return (
      <div className="judo-glow">
        <section className="svc svc-websites mx-auto max-w-2xl px-4 pt-16 pb-24 sm:px-6">
          <CitasCuestionario locale={loc} terminado />
        </section>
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
        <div className="mt-8">
          <CitasCuestionario locale={loc} />
        </div>
      </section>
    </div>
  );
}
