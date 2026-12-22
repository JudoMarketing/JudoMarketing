import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import CitasAprobar from "@/components/CitasAprobar";
import { dictCitas, WHATSAPP_CITAS } from "@/content/citas";
import {
  ESTADOS_POR_APROBAR,
  cobroAlAprobar,
  firmaValida,
  leerPedido,
  marcarPagado,
  stripeCitas,
  supaCitas,
  type PedidoCitas,
} from "@/lib/citas";
import { PLAN_CITAS, usd } from "@/lib/pricing";
import "@/components/citas.css";

/**
 * «Aprobar y pagar» del Plan Citas (/es/citas/aprobar y
 * /booking-site/approve). Llega desde el correo del borrador con el enlace
 * firmado (?p=pedido&t=firma). Muestra el resumen y lo que paga; el pago de
 * Stripe se abre solo con el botón (un POST), porque los filtros de correo
 * abren los enlaces solos. Al volver de Stripe (?pagado=1&s=sesión) confirma
 * el pago con Stripe y, si el aviso del webhook no ha llegado, deja el pedido
 * aprobado (marcarPagado, una sola vez). No se indexa.
 */

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: `${dictCitas(locale).aprobar.titulo} | Judo Marketing`, robots: { index: false, follow: false } };
}

/** Si vuelve de Stripe con la sesión, se confirma el pago ahí mismo (sin esperar el webhook). */
async function confirmarVuelta(pedido: PedidoCitas, sesion: string | undefined): Promise<boolean> {
  if (!sesion || !/^cs_[A-Za-z0-9_]+$/.test(sesion)) return false;
  const st = stripeCitas();
  if (!st) return false;
  try {
    const s = await st.checkout.sessions.retrieve(sesion);
    if (s.metadata?.plan !== "citas" || s.metadata?.tipo !== "aprobacion" || s.metadata?.pedido !== pedido.id) return false;
    const r = await marcarPagado(st, supaCitas(), s, "pagina");
    return r !== "sin_pagar";
  } catch (e) {
    console.error("citas/aprobar: no se pudo confirmar la vuelta de Stripe", e instanceof Error ? e.message : e);
    return false;
  }
}

export default async function AprobarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ p?: string; t?: string; pagado?: string; s?: string; volver?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { p, t: firma, pagado, s: sesion, volver } = await searchParams;
  const loc = locale === "es" ? "es" : "en";
  const t = dictCitas(locale).aprobar;

  const valido = firmaValida("aprobar", p, firma);
  const sb = valido ? supaCitas() : null;
  const pedido = sb && p ? await leerPedido(sb, p) : null;
  const pagoConfirmado = pedido && pedido.estado !== "aprobado" && pagado === "1" ? await confirmarVuelta(pedido, sesion) : false;

  const aviso = (texto: string) => (
    <p role="status" className="rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-4 text-lg text-pretty text-emerald-100">
      {texto}
    </p>
  );

  let cuerpo: React.ReactNode;
  if (!valido) {
    cuerpo = <p className="text-lg text-pretty">{t.invalido}</p>;
  } else if (!pedido) {
    cuerpo = <p className="text-lg text-pretty">{t.error}</p>;
  } else if (pedido.estado === "aprobado" || pagoConfirmado) {
    cuerpo = aviso(pagado === "1" ? t.pagado : t.ya);
  } else if (!ESTADOS_POR_APROBAR.includes(pedido.estado) || !pedido.borrador_url) {
    cuerpo = <p className="text-lg text-pretty">{t.noListo}</p>;
  } else {
    const cobro = cobroAlAprobar(pedido);
    const d = pedido.datos;
    const servicios = (d?.servicios ?? []).map((x) => x.nombre).filter(Boolean).join(", ");
    const dominio = pedido.tiene_dominio
      ? t.dominioPropio(pedido.dominio ?? d?.dominio ?? "")
      : t.dominioNuevo(pedido.dominio || (d?.nombres ?? []).filter(Boolean).join(", "));
    cuerpo = (
      <>
        {volver === "1" && (
          <p role="status" className="mb-6 rounded-2xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm text-pretty text-amber-100">
            {t.volvio}
          </p>
        )}
        <a href={pedido.borrador_url} target="_blank" rel="noopener noreferrer" className="citas-btn-sec">
          {t.ver} ↗
        </a>
        <p className="mt-4 text-sm text-judo-fog/70">{t.cambios(pedido.cambios_usados)}</p>
        <p className="mt-1 text-sm text-pretty text-judo-fog/70">{t.pedirCambio}</p>

        <div className="mt-8 text-left">
          <h2 className="text-base font-bold">{t.resumen}</h2>
          <ul className="mt-2 space-y-1 text-sm text-judo-fog/75">
            <li className="break-words">
              <b className="text-judo-fog/90">{pedido.business_name}</b>
              {d?.tipo ? ` · ${d.tipo}` : ""}
              {d?.ciudad ? ` · ${d.ciudad}` : ""}
            </li>
            <li className="break-words">{dominio}</li>
            {servicios && <li className="break-words">{servicios}</li>}
          </ul>
        </div>

        <div className="mt-6 rounded-2xl border border-[#b98cff]/40 bg-[#7b2dff]/10 p-5 text-left">
          <h2 className="text-base font-bold">{t.precioTitulo}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-judo-fog/80">{t.filaMensual}</dt>
              <dd className="font-semibold whitespace-nowrap">{usd(PLAN_CITAS.mensual)}</dd>
            </div>
            {cobro.dominio > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-judo-fog/80">{t.filaDominio}</dt>
                <dd className="font-semibold whitespace-nowrap">{usd(cobro.dominio / 100)}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 border-t border-white/10 pt-3 text-lg font-bold">{t.hoy(cobro.total / 100)}</p>
        </div>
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
