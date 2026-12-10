/**
 * Full Diagnostic: los datos del negocio que la persona llena antes de pagar
 * (Junior, 10 de diciembre de 2026). Los usan /api/checkout, que los valida y
 * los manda a Stripe, y el webhook de Stripe, que avisa cuando se paga.
 */

import { escaparHtml } from "@/lib/email";

/** Los datos del negocio que la persona llena antes de pagar el diagnóstico. */
export type DatosDiagnostico = {
  negocio: string;
  website: string;
  sinWeb: boolean;
  email: string;
  telefono: string;
  preferencia: "email" | "whatsapp" | "llamada";
  trampa: boolean;
};

const PREFERENCIAS = ["email", "whatsapp", "llamada"] as const;
const NOMBRE_PREFERENCIA = { email: "Correo", whatsapp: "WhatsApp", llamada: "Llamada" } as const;

/** Valida lo que llega del formulario. Devuelve null si falta algo o no sirve. */
export function datosDiagnostico(x: unknown): DatosDiagnostico | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const texto = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const negocio = texto(o.negocio, 120);
  const sinWeb = o.sinWeb === true;
  const website = sinWeb ? "" : texto(o.website, 200);
  const email = texto(o.email, 120).toLowerCase();
  const telefono = texto(o.telefono, 30);
  const preferencia = PREFERENCIAS.includes(o.preferencia as (typeof PREFERENCIAS)[number])
    ? (o.preferencia as DatosDiagnostico["preferencia"])
    : "email";
  if (negocio.length < 2) return null;
  if (!sinWeb && !/^(https?:\/\/)?[^\s/]+\.[^\s]{2,}/i.test(website)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  if ((telefono.match(/\d/g) ?? []).length < 7) return null;
  return { negocio, website, sinWeb, email, telefono, preferencia, trampa: texto(o.web2, 200) !== "" };
}

/** Las líneas del aviso a Administración, con todo escapado. */
export function lineasDiagnostico(d: {
  negocio?: string;
  website?: string;
  sinWeb?: boolean | string;
  email?: string;
  telefono?: string;
  preferencia?: string;
}): string[] {
  const sinWeb = d.sinWeb === true || d.sinWeb === "si";
  const pref = NOMBRE_PREFERENCIA[d.preferencia as keyof typeof NOMBRE_PREFERENCIA] ?? d.preferencia ?? "Correo";
  return [
    `<b>Negocio:</b> ${escaparHtml(d.negocio ?? "")}`,
    sinWeb
      ? "<b>Website:</b> no tiene. Quiere una estrategia desde cero."
      : `<b>Website:</b> ${escaparHtml(d.website ?? "")}`,
    `<b>Correo:</b> ${escaparHtml(d.email ?? "")}`,
    `<b>Teléfono:</b> ${escaparHtml(d.telefono ?? "")}`,
    `<b>Prefiere que lo contactemos por:</b> ${escaparHtml(pref)}`,
  ];
}

