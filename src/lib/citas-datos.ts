// Los datos del cuestionario del Plan Citas (docs/CITAS.md). Este archivo no
// importa nada del servidor: lo usan el cuestionario (navegador), la ruta que
// guarda el pedido y el portal de admin.
//
// El navegador manda lo que quiera; el servidor se queda solo con lo que
// `limpiarDatos` acepta (largos máximos, listas con tope, valores conocidos).
// El monto que se cobra NUNCA viene de aquí: lo decide el servidor con
// `tieneDominio` y pricing.json.

export const DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"] as const;
export type DiaClave = (typeof DIAS)[number];

export type Servicio = { nombre: string; duracion: string; precio: string; desde: boolean };
export type Dia = { abierto: boolean; desde: string; hasta: string };
export type Domicilio = "local" | "domicilio" | "ambos";
export type Cancelacion = "24h" | "12h" | "sin" | "otra";

export type DatosCitas = {
  negocio: string;
  tipo: string;
  ciudad: string;
  tieneDominio: "" | "si" | "no";
  dominio: string;
  registrador: string;
  nombres: [string, string, string];
  servicios: Servicio[];
  dias: Record<DiaClave, Dia>;
  aLaVez: string;
  direccion: string;
  domicilio: Domicilio;
  telefono: string;
  correo: string;
  contacto: string;
  calendario: string;
  logo: string[];
  fotos: string[];
  colores: string;
  eligenColores: boolean;
  perfilGoogle: string;
  instagram: string;
  facebook: string;
  otras: string;
  cancelacion: Cancelacion;
  cancelacionTexto: string;
  terminos: boolean;
  sms: boolean;
};

export const SERVICIO_VACIO: Servicio = { nombre: "", duracion: "60", precio: "", desde: false };

export function datosIniciales(): DatosCitas {
  const dias = {} as Record<DiaClave, Dia>;
  for (const d of DIAS) dias[d] = { abierto: d !== "dom", desde: "09:00", hasta: d === "sab" ? "15:00" : "18:00" };
  return {
    negocio: "",
    tipo: "",
    ciudad: "",
    tieneDominio: "",
    dominio: "",
    registrador: "",
    nombres: ["", "", ""],
    servicios: [{ ...SERVICIO_VACIO }],
    dias,
    aLaVez: "1",
    direccion: "",
    domicilio: "local",
    telefono: "",
    correo: "",
    contacto: "",
    calendario: "",
    logo: [],
    fotos: [],
    colores: "",
    eligenColores: false,
    perfilGoogle: "",
    instagram: "",
    facebook: "",
    otras: "",
    cancelacion: "24h",
    cancelacionTexto: "",
    terminos: false,
    sms: false,
  };
}

export const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOMINIO_RE = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)\/?$/i;
const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Lo que se sube: `<carpeta uuid>/<uuid>.<ext>` dentro del bucket. */
export const RUTA_ARCHIVO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpe?g|png|webp|heic|heif|pdf)$/i;

/** El dominio tal como se guarda: sin protocolo, sin www y en minúsculas. */
export function dominioLimpio(texto: string): string {
  const m = texto.trim().toLowerCase().match(DOMINIO_RE);
  return m ? m[1] : "";
}

function numeroDigitos(t: string): number {
  return t.replace(/\D/g, "").length;
}

/** Qué falta en cada paso (1 a 9). Vacío si se puede seguir. Lo usan el cuestionario y el servidor. */
export function faltaEnPaso(paso: number, d: DatosCitas): string[] {
  const f: string[] = [];
  const vacio = (s: string) => !s.trim();
  switch (paso) {
    case 1:
      // Nombre y teléfono van aquí desde el 21 dic 2026: así, si no termina,
      // Junior ya tiene cómo llamarle (/api/citas/contacto, aviso por correo).
      if (vacio(d.negocio)) f.push("negocio");
      if (vacio(d.tipo)) f.push("tipo");
      if (vacio(d.ciudad)) f.push("ciudad");
      if (vacio(d.contacto)) f.push("contacto");
      if (numeroDigitos(d.telefono) < 10 || numeroDigitos(d.telefono) > 15) f.push("telefono");
      break;
    case 2:
      if (!d.tieneDominio) f.push("tieneDominio");
      if (d.tieneDominio === "si" && !dominioLimpio(d.dominio)) f.push("dominio");
      if (d.tieneDominio === "no" && d.nombres.every(vacio)) f.push("nombres");
      break;
    case 3:
      if (!d.servicios.some((s) => s.nombre.trim())) f.push("servicios");
      break;
    case 4:
      if (!DIAS.some((k) => d.dias[k].abierto)) f.push("dias");
      for (const k of DIAS) {
        const x = d.dias[k];
        if (x.abierto && (!HORA_RE.test(x.desde) || !HORA_RE.test(x.hasta) || x.desde >= x.hasta)) f.push(`dia-${k}`);
      }
      break;
    case 5:
      if (vacio(d.direccion)) f.push("direccion");
      break;
    case 6:
      if (!CORREO_RE.test(d.correo.trim())) f.push("correo");
      if (d.calendario.trim() && !CORREO_RE.test(d.calendario.trim())) f.push("calendario");
      break;
    case 9:
      if (!d.terminos) f.push("terminos");
      break;
  }
  return f;
}

export const TOTAL_PASOS = 9;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const bool = (v: unknown) => v === true;

/**
 * Lo que el servidor acepta del navegador. Devuelve null si falta algo
 * obligatorio (los mismos requisitos que los pasos del cuestionario).
 */
export function limpiarDatos(entrada: unknown): DatosCitas | null {
  if (!entrada || typeof entrada !== "object") return null;
  const e = entrada as Record<string, unknown>;
  const base = datosIniciales();

  const nombres = Array.isArray(e.nombres) ? e.nombres : [];
  const servicios = (Array.isArray(e.servicios) ? e.servicios : [])
    .slice(0, 30)
    .map((s) => {
      const x = (s ?? {}) as Record<string, unknown>;
      return { nombre: txt(x.nombre, 80), duracion: txt(x.duracion, 20), precio: txt(x.precio, 30), desde: bool(x.desde) };
    })
    .filter((s) => s.nombre);
  const diasEntrada = (e.dias ?? {}) as Record<string, unknown>;
  const dias = {} as Record<DiaClave, Dia>;
  for (const k of DIAS) {
    const x = (diasEntrada[k] ?? {}) as Record<string, unknown>;
    dias[k] = { abierto: bool(x.abierto), desde: txt(x.desde, 5), hasta: txt(x.hasta, 5) };
  }
  const archivos = (v: unknown, max: number) =>
    (Array.isArray(v) ? v : []).filter((p): p is string => typeof p === "string" && RUTA_ARCHIVO.test(p)).slice(0, max);
  const tiene = e.tieneDominio === "si" || e.tieneDominio === "no" ? e.tieneDominio : "";
  const domicilio = e.domicilio === "domicilio" || e.domicilio === "ambos" ? e.domicilio : "local";
  const cancelacion = (["24h", "12h", "sin", "otra"] as const).find((c) => c === e.cancelacion) ?? "24h";
  const aLaVez = Math.min(50, Math.max(1, parseInt(txt(e.aLaVez, 3), 10) || 1));

  const d: DatosCitas = {
    ...base,
    negocio: txt(e.negocio, 120),
    tipo: txt(e.tipo, 80),
    ciudad: txt(e.ciudad, 80),
    tieneDominio: tiene,
    dominio: tiene === "si" ? dominioLimpio(txt(e.dominio, 120)) : "",
    registrador: tiene === "si" ? txt(e.registrador, 60) : "",
    nombres: tiene === "no" ? [txt(nombres[0], 80), txt(nombres[1], 80), txt(nombres[2], 80)] : ["", "", ""],
    servicios,
    dias,
    aLaVez: String(aLaVez),
    direccion: txt(e.direccion, 200),
    domicilio,
    telefono: txt(e.telefono, 40),
    correo: txt(e.correo, 160).toLowerCase(),
    contacto: txt(e.contacto, 80),
    calendario: txt(e.calendario, 160).toLowerCase(),
    logo: archivos(e.logo, 2),
    fotos: archivos(e.fotos, 6),
    colores: txt(e.colores, 120),
    eligenColores: bool(e.eligenColores),
    perfilGoogle: txt(e.perfilGoogle, 300),
    instagram: txt(e.instagram, 200),
    facebook: txt(e.facebook, 200),
    otras: txt(e.otras, 400),
    cancelacion,
    cancelacionTexto: txt(e.cancelacionTexto, 600),
    terminos: bool(e.terminos),
    sms: bool(e.sms),
  };
  for (let p = 1; p <= TOTAL_PASOS; p++) if (faltaEnPaso(p, d).length) return null;
  return d;
}
