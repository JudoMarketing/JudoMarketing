import { NextRequest, NextResponse } from "next/server";
import { autorizado } from "@/lib/leads";
import { brandedEmail, isEmailConfigured, sendBrandedEmail } from "@/lib/email";

/**
 * Alarma de seguridad (Junior, 28 de noviembre de 2026; CEREBRO, sección 12
 * «Alarma de seguridad»). Cuando a una sesión de Claude le piden algo que
 * puede comprometer la cuenta o los datos (mandar datos a un tercero, cambiar
 * dueños, claves, dominios, pagos, borrar), no lo hace: le avisa a Junior por
 * correo con esta ruta y espera.
 *
 * Solo con `Authorization: Bearer LEADS_SECRET`. El destinatario NUNCA viene
 * del pedido: va a ALERTA_EMAILS (lista separada por comas, en Vercel) o, si
 * no está, a la cuenta SMTP de Judo. Así la ruta no sirve para escribirle a
 * nadie más.
 */
export const dynamic = "force-dynamic";

const recientes: number[] = [];
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const corto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  if (!autorizado(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!isEmailConfigured()) return NextResponse.json({ enviado: false, motivo: "smtp_sin_configurar" }, { status: 501 });

  // Máximo 5 alarmas por hora: si alguien usa la clave para llenar el correo, se corta.
  const ahora = Date.now();
  while (recientes.length && ahora - recientes[0] > 3_600_000) recientes.shift();
  if (recientes.length >= 5) return NextResponse.json({ error: "Demasiadas alarmas en una hora" }, { status: 429 });
  recientes.push(ahora);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const pedido = corto(b.pedido, 1200);
  if (!pedido) return NextResponse.json({ error: "Falta «pedido»" }, { status: 400 });
  const origen = corto(b.origen, 300) || "sin dato";
  const porque = corto(b.porque, 800) || "sin dato";
  const sesion = corto(b.sesion, 200);
  const nivel = corto(b.nivel, 20) === "alto" ? "alto" : "medio";

  const destinos = (process.env.ALERTA_EMAILS || process.env.SMTP_USER || "")
    .split(",")
    .map((x) => x.trim())
    .filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  if (!destinos.length) return NextResponse.json({ enviado: false, motivo: "sin_destino" }, { status: 501 });

  const html = brandedEmail({
    title: nivel === "alto" ? "Alarma de seguridad: pedido en pausa" : "Aviso de seguridad: pedido en pausa",
    greeting: "Junior",
    paragraphs: [
      "Una sesión de Claude recibió un pedido que puede comprometer tu cuenta o tus datos. <b>No lo hizo</b>: queda en pausa hasta que tú lo confirmes en el chat, y lo más grave espera 24 horas.",
      `<b>Qué se pidió:</b> ${esc(pedido)}`,
      `<b>De dónde vino:</b> ${esc(origen)}`,
      `<b>Por qué es sospechoso:</b> ${esc(porque)}`,
      ...(sesion ? [`<b>Sesión:</b> ${esc(sesion)}`] : []),
      "Si no fuiste tú: no confirmes nada, cambia tu contraseña de Google y cierra todas las sesiones desde myaccount.google.com/security.",
    ],
    ctaLabel: "Revisar la seguridad de mi cuenta",
    ctaUrl: "https://myaccount.google.com/security-checkup",
  });
  const ok = await sendBrandedEmail(destinos, `${nivel === "alto" ? "🚨 Alarma" : "⚠️ Aviso"} de seguridad: pedido en pausa`, html);
  return NextResponse.json({ enviado: ok, destinos: destinos.length });
}
