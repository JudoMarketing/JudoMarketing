// Prueba de los recordatorios para firmar (docs/FIRMAR.md, «Mandar y recordar»):
//   npx tsx scripts/pruebas/firmas-envio.ts
//
// Una base y un correo de mentira, y 70 días que pasan en un segundo.
// 1. Calendario: día 0, 1, 3, 5, 7 y después cada 7, una vez aunque se revise
//    tres veces al día.
// 2. Deja de escribir al firmar, al pausar y a los 60 días (avisa a Junior).
// 3. Sin abrir después de 3 correos: avisa a Junior una sola vez.
// 4. Rebote o rechazo: avisa a Junior y no vuelve a escribir.
// 5. Una falla pasajera del correo no cuenta como enviado: se reintenta.

import { createRequire } from "node:module";
import type { SupabaseClient } from "@supabase/supabase-js";

process.env.SMTP_USER = "prueba@judomarketing.net";
process.env.SMTP_PASS = "prueba";
const nodemailer = createRequire(import.meta.url)("nodemailer") as { createTransport: unknown };
const DIA = 86_400_000;
let ahora = Date.UTC(2027, 0, 4, 14, 0);
const salidos: { a: string; asunto: string; dia: number; html: string }[] = [];
let falla: { responseCode?: number; message: string } | null = null;
const inicio = ahora;
nodemailer.createTransport = () => ({
  sendMail: async (m: { to: string; subject: string; html: string }) => {
    if (falla && m.to !== "admin@judomarketing.net") throw Object.assign(new Error(falla.message), falla);
    salidos.push({ a: m.to, asunto: m.subject, dia: Math.round((ahora - inicio) / DIA), html: m.html });
  },
});
const RealDate = Date;
// @ts-expect-error reloj de mentira
globalThis.Date = class extends RealDate {
  constructor(...a: unknown[]) {
    // @ts-expect-error argumentos de Date
    super(...(a.length ? a : [ahora]));
  }
  static now() {
    return ahora;
  }
};

type Fila = Record<string, unknown> & { id: string; estado: string; terminos: Record<string, unknown> };
const tabla: Fila[] = [];
/** Lo justo de supabase-js para este módulo. */
const sb = {
  from() {
    const filtros: ((f: Fila) => boolean)[] = [];
    let cambio: Record<string, unknown> | null = null;
    const q = {
      select: () => q,
      order: () => q,
      update: (v: Record<string, unknown>) => ((cambio = v), q),
      eq: (k: string, v: unknown) => (filtros.push((f) => f[k] === v), q),
      in: (k: string, v: unknown[]) => (filtros.push((f) => v.includes(f[k])), q),
      limit: async () => ({ data: structuredClone(tabla.filter((f) => filtros.every((x) => x(f)))), error: null }),
      maybeSingle: async () => {
        const f = tabla.find((x) => filtros.every((y) => y(x)));
        if (f && cambio) Object.assign(f, structuredClone(cambio));
        return { data: f ?? null, error: null };
      },
    };
    return q;
  },
} as unknown as SupabaseClient;

let malas = 0;
const ver = (nombre: string, bien: boolean, dato?: unknown) => {
  if (!bien) malas++;
  console.log(`${bien ? "✓" : "✗"} ${nombre}${bien ? "" : ` → ${JSON.stringify(dato)}`}`);
};

async function main() {
  const { envioNuevo, revisarFirmas, rebotados } = await import("../../src/lib/firmas-envio");
  const nueva = (correo: string): Fila => {
    const f: Fila = { id: correo, codigo: "JF-ABCDEFGHJKLM", estado: "preparado", locale: "es", empresa: "Uno <b> SA", nombre: null, terminos: { plan: "Landing page", precioMensual: 60, envio: envioNuevo(correo) } };
    tabla.push(f);
    return f;
  };
  const rebote = new Set<string>();
  const correr = async (dias: number) => {
    for (let d = 0; d < dias * 3; d++) {
      await revisarFirmas(sb, async () => rebote, ahora);
      ahora += DIA / 3;
    }
  };
  const envio = (f: Fila) => f.terminos.envio as { enviados: string[]; avisos: string[]; pausado: boolean; fallo: string | null; abierto_at: string | null };
  const deCliente = (c: string) => salidos.filter((s) => s.a === c);
  const aJunior = (t: string) => salidos.filter((s) => s.a === "admin@judomarketing.net" && s.asunto.includes(t));

  const a = nueva("nunca@abre.com");
  const b = nueva("firma@bien.com");
  const c = nueva("rebota@malo.com");
  await correr(4);
  envio(b).abierto_at = new Date().toISOString();
  rebote.add("rebota@malo.com");
  await correr(2);
  b.estado = "completo";
  await correr(66);
  ver("calendario 0, 1, 3, 5, 7 y cada 7", JSON.stringify(deCliente("nunca@abre.com").map((s) => s.dia).slice(0, 7)) === "[0,1,3,5,7,14,21]", deCliente("nunca@abre.com").map((s) => s.dia));
  ver("el primero y los siguientes llevan asunto distinto", deCliente("nunca@abre.com")[0].asunto !== deCliente("nunca@abre.com")[1].asunto);
  ver("se detiene a los 60 días y avisa", envio(a).pausado && aJunior("Sin firmar después de 60 días").length === 1 && Math.max(...deCliente("nunca@abre.com").map((s) => s.dia)) <= 60);
  ver("sin abrir: un solo aviso a Junior", aJunior("nunca@abre.com no ha abierto").length === 1, aJunior("no ha abierto").length);
  ver("al que abrió no se le avisa a Junior", aJunior("firma@bien.com").length === 0);
  ver("al firmar no se le escribe más", Math.max(...deCliente("firma@bien.com").map((s) => s.dia)) <= 5, deCliente("firma@bien.com").map((s) => s.dia));
  ver("rebote: un aviso y ni un correo más", aJunior("no le llega a rebota@malo.com").length === 1 && Math.max(...deCliente("rebota@malo.com").map((s) => s.dia)) <= 3 && Boolean(envio(c).fallo));
  ver("el plan y el precio siguen iguales", a.terminos.precioMensual === 60 && a.terminos.plan === "Landing page");
  ver("el nombre de la empresa va escapado", !deCliente("nunca@abre.com")[0].html.includes("<b> SA"));

  const d = nueva("rechaza@ya.com");
  falla = { responseCode: 550, message: "550 5.1.1 no existe" };
  await correr(3);
  ver("rechazo al mandar: avisa y para", aJunior("rechaza@ya.com").length === 1 && !envio(d).enviados.length, aJunior("rechaza@ya.com").length);
  const e = nueva("tarde@ok.com");
  falla = { responseCode: 421, message: "421 intenta luego" };
  await correr(1);
  ver("falla pasajera: no cuenta como enviado", !envio(e).enviados.length && !envio(e).fallo);
  falla = null;
  await correr(1);
  ver("y se reintenta", envio(e).enviados.length === 1, envio(e).enviados.length);
  envio(e).pausado = true;
  const antes = salidos.length;
  await correr(10);
  ver("en pausa no escribe", salidos.length === antes);
  ver("sin correos que mirar no entra al buzón", (await rebotados([]))?.size === 0);
  console.log(malas ? `${malas} fallas` : "Todo bien");
  process.exit(malas ? 1 : 0);
}
void main();
