import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import FirmarDocumentos from "@/components/FirmarDocumentos";
import { dictFirmar } from "@/content/firmar-textos";
import { clienteDeServicio } from "@/lib/documentos";
import { envioDe, esPreparado } from "@/lib/firmas-envio";
import { TABLA, esCodigo, limpiarTerminos } from "@/lib/firmar";

/**
 * El cliente lee y firma sus documentos (/es/firmar y /sign; docs/FIRMAR.md).
 * Sin ?c= es el enlace de siempre, el mismo para todos. Con ?c=JF-… es uno que
 * Junior preparó en el portal, con el plan y el precio puestos.
 */

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = dictFirmar((await params).locale);
  return { title: t.meta, description: t.metaDesc, robots: { index: false, follow: false } };
}

export default async function FirmarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ c?: string | string[] }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale === "es" ? "es" : "en";
  const t = dictFirmar(loc);
  const { c } = await searchParams;
  const codigo = typeof c === "string" ? c.trim().toUpperCase() : "";

  let estado: "libre" | "preparado" | "firmado" | "invalido" | "cerrado" = "libre";
  let preparado: { empresa: string; correo: string; plan: string; precio: number | null; cuota: number | null } | null = null;
  // Si la base no está lista, se dice antes de que llene nada.
  const base = clienteDeServicio();
  const lista = base ? !(await base.from(TABLA).select("id").limit(1)).error : false;
  if (!lista) estado = "cerrado";
  else if (codigo) {
    const sb = esCodigo(codigo) ? base : null;
    const { data } = sb ? await sb.from(TABLA).select("estado, empresa, terminos, created_by").eq("codigo", codigo).maybeSingle() : { data: null };
    if (!data || !esPreparado(data)) estado = "invalido";
    else if (data.estado === "firmado" || data.estado === "completo") estado = "firmado";
    else {
      estado = "preparado";
      const x = limpiarTerminos(data.terminos);
      preparado = { empresa: data.empresa ?? "", correo: envioDe(data)?.correo ?? "", plan: x.plan ?? "", precio: x.precioMensual, cuota: x.cuotaInicio };
    }
  }

  return (
    <div className="min-h-[80vh] bg-[#0e0e16]">
      <section className="mx-auto max-w-2xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12">
        {estado === "cerrado" ? (
          <div className="py-16 text-center">
            <h1 className="text-2xl font-bold sm:text-3xl">{t.titulo}</h1>
            <p className="mx-auto mt-3 max-w-md text-judo-fog/70">{t.errores.noDisponible}</p>
          </div>
        ) : estado === "invalido" || estado === "firmado" ? (
          <div className="py-16 text-center">
            <h1 className="text-2xl font-bold sm:text-3xl">{estado === "firmado" ? t.yaTitulo : t.invalidoTitulo}</h1>
            <p className="mx-auto mt-3 max-w-md text-judo-fog/70">{estado === "firmado" ? t.yaTexto : t.invalidoTexto}</p>
          </div>
        ) : (
          <FirmarDocumentos locale={loc} codigo={codigo || null} preparado={preparado} />
        )}
      </section>
    </div>
  );
}
