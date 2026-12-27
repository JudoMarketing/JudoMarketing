// El PDF de un contrato, armado en el momento de enviarlo.
//
// Se hace con pdf-lib y las fuentes estándar del PDF (Helvetica y Times),
// que no hay que embeber y aceptan todo el español (acentos, ñ, ¿¡). Nada de
// Python aquí: esto corre en el servidor de Vercel al pulsar «Enviar».
//
// Sale ya firmado por Judo Marketing. La firma es electrónica: nombre, cargo,
// fecha y el código único del documento, con el trazo del nombre en cursiva.
// Cuando el cliente acepta desde su enlace, se vuelve a generar con su bloque
// de aceptación (nombre, fecha, hora, IP) y esa es la versión definitiva.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { FIRMANTE, type Documento } from "@/content/documentos";
import { FIRMA_PNG_BASE64 } from "@/content/firma";

export type Aceptacion = {
  nombre: string;
  /** dd/mm/aaaa hh:mm, ya en Eastern. */
  cuando: string;
  ip: string;
};

// Carta (Miami), en puntos
const ANCHO = 612;
const ALTO = 792;
const MARGEN = 56;
const ANCHO_TEXTO = ANCHO - MARGEN * 2;

const MORADO = rgb(0.48, 0.18, 1);
const TINTA = rgb(0.1, 0.1, 0.14);
const GRIS = rgb(0.45, 0.45, 0.5);
const LINEA = rgb(0.85, 0.84, 0.9);

/** Parte un párrafo en líneas que quepan en el ancho, midiendo con la fuente. */
function envolver(texto: string, fuente: PDFFont, tam: number, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of texto.split("\n")) {
    let linea = "";
    for (const palabra of parrafo.split(" ")) {
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(prueba, tam) <= ancho) {
        linea = prueba;
      } else {
        if (linea) lineas.push(linea);
        linea = palabra;
      }
    }
    lineas.push(linea);
  }
  return lineas;
}

/**
 * Las fuentes estándar solo saben WinAnsi. Casi todo el español entra; lo que
 * no (flechas, palomitas, comillas raras) se cambia por algo equivalente en
 * vez de reventar el PDF entero por un carácter.
 */
function sanear(texto: string): string {
  return texto
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/→/g, "->")
    .replace(/✓|✔/g, "OK")
    .replace(/[^\x00-\xFF–—•…€]/g, "?");
}

type Lienzo = {
  doc: PDFDocument;
  pagina: PDFPage;
  y: number;
  normal: PDFFont;
  negrita: PDFFont;
  cursiva: PDFFont;
  titulo: string;
  codigo: string;
  numero: number;
};

function nuevaPagina(l: Lienzo): void {
  l.pagina = l.doc.addPage([ANCHO, ALTO]);
  l.numero += 1;
  // Cabecera fina en cada página: marca a la izquierda, código a la derecha.
  l.pagina.drawText("JUDO MARKETING", {
    x: MARGEN,
    y: ALTO - 34,
    size: 8,
    font: l.negrita,
    color: MORADO,
  });
  const derecha = sanear(`${l.titulo}  ·  ${l.codigo}`);
  l.pagina.drawText(derecha, {
    x: ANCHO - MARGEN - l.normal.widthOfTextAtSize(derecha, 8),
    y: ALTO - 34,
    size: 8,
    font: l.normal,
    color: GRIS,
  });
  l.pagina.drawLine({
    start: { x: MARGEN, y: ALTO - 42 },
    end: { x: ANCHO - MARGEN, y: ALTO - 42 },
    thickness: 0.5,
    color: LINEA,
  });
  l.y = ALTO - 66;
}

function pie(l: Lienzo, total: number): void {
  for (let i = 0; i < l.doc.getPageCount(); i++) {
    const p = l.doc.getPage(i);
    const texto = sanear(`${FIRMANTE.empresa} · ${FIRMANTE.direccion} · ${FIRMANTE.web}`);
    p.drawText(texto, { x: MARGEN, y: 30, size: 7, font: l.normal, color: GRIS });
    const num = `${i + 1} / ${total}`;
    p.drawText(num, {
      x: ANCHO - MARGEN - l.normal.widthOfTextAtSize(num, 7),
      y: 30,
      size: 7,
      font: l.normal,
      color: GRIS,
    });
  }
}

/** Baja el cursor; si no cabe lo que viene, abre página nueva. */
function asegurar(l: Lienzo, alto: number): void {
  if (l.y - alto < MARGEN + 20) nuevaPagina(l);
}

function parrafo(
  l: Lienzo,
  texto: string,
  opciones: { fuente?: PDFFont; tam?: number; color?: ReturnType<typeof rgb>; x?: number; ancho?: number; despues?: number } = {}
): void {
  const fuente = opciones.fuente ?? l.normal;
  const tam = opciones.tam ?? 9.5;
  const interlinea = tam * 1.42;
  const x = opciones.x ?? MARGEN;
  const ancho = opciones.ancho ?? ANCHO_TEXTO;
  const lineas = envolver(sanear(texto), fuente, tam, ancho);
  for (const linea of lineas) {
    asegurar(l, interlinea);
    l.pagina.drawText(linea, { x, y: l.y, size: tam, font: fuente, color: opciones.color ?? TINTA });
    l.y -= interlinea;
  }
  l.y -= opciones.despues ?? tam * 0.6;
}

/**
 * Un párrafo cuyo arranque va en negrita hasta el primer punto: es como
 * están escritas las cláusulas ("Garantía de entrega de 30 días. Si...").
 * Si el párrafo no tiene esa forma, va normal.
 */
function clausula(l: Lienzo, texto: string): void {
  const m = texto.match(/^([^.]{3,70}\.)\s+([\s\S]+)$/);
  if (!m) return parrafo(l, texto);
  const [, cabeza, resto] = m;
  const tam = 9.5;
  const interlinea = tam * 1.42;
  // Se envuelve el texto completo, pero la primera línea se pinta en dos
  // tramos: cabeza en negrita, resto en normal.
  const anchoCabeza = l.negrita.widthOfTextAtSize(sanear(cabeza), tam);
  const lineasResto = envolver(sanear(resto), l.normal, tam, ANCHO_TEXTO - anchoCabeza - 4);
  asegurar(l, interlinea);
  l.pagina.drawText(sanear(cabeza), { x: MARGEN, y: l.y, size: tam, font: l.negrita, color: TINTA });
  l.pagina.drawText(lineasResto[0] ?? "", {
    x: MARGEN + anchoCabeza + 4,
    y: l.y,
    size: tam,
    font: l.normal,
    color: TINTA,
  });
  l.y -= interlinea;
  const cola = lineasResto.slice(1).join(" ");
  if (cola) {
    for (const linea of envolver(cola, l.normal, tam, ANCHO_TEXTO)) {
      asegurar(l, interlinea);
      l.pagina.drawText(linea, { x: MARGEN, y: l.y, size: tam, font: l.normal, color: TINTA });
      l.y -= interlinea;
    }
  }
  l.y -= tam * 0.6;
}

function tablaDatos(l: Lienzo, filas: [string, string][]): void {
  const tam = 9;
  const colEtiqueta = 130;
  for (const [etiqueta, valor] of filas) {
    const lineas = envolver(sanear(valor), l.normal, tam, ANCHO_TEXTO - colEtiqueta - 10);
    const alto = Math.max(1, lineas.length) * tam * 1.45 + 6;
    asegurar(l, alto);
    l.pagina.drawLine({
      start: { x: MARGEN, y: l.y + tam + 3 },
      end: { x: ANCHO - MARGEN, y: l.y + tam + 3 },
      thickness: 0.4,
      color: LINEA,
    });
    l.pagina.drawText(sanear(etiqueta), { x: MARGEN, y: l.y, size: tam, font: l.negrita, color: GRIS });
    let y = l.y;
    for (const linea of lineas) {
      l.pagina.drawText(linea, { x: MARGEN + colEtiqueta, y, size: tam, font: l.normal, color: TINTA });
      y -= tam * 1.45;
    }
    l.y -= alto;
  }
  l.y -= 10;
}

/** Lo que va sobre la línea de firma: el trazo real o un nombre en cursiva. */
type Rubrica =
  | { trazo: PDFImage }
  | { texto: string; color: ReturnType<typeof rgb>; tam?: number };

/** Alto total del bloque, para reservar sitio y alinear las dos columnas. */
const ALTO_FIRMA = 170;

/**
 * Un bloque de firma: etiqueta arriba, la rúbrica apoyada sobre la línea, y
 * debajo el nombre, el cargo y los datos de verificación.
 */
function bloqueFirma(
  l: Lienzo,
  x: number,
  ancho: number,
  titulo: string,
  rubrica: Rubrica,
  lineas: { texto: string; fuente?: PDFFont; tam?: number; color?: ReturnType<typeof rgb> }[]
): void {
  const y0 = l.y;
  const yLinea = y0 - 78;
  l.pagina.drawText(sanear(titulo), { x, y: y0, size: 8, font: l.negrita, color: MORADO });

  if ("trazo" in rubrica) {
    // El trazo real, con su base un poco por debajo de la línea, como una
    // firma de bolígrafo que la cruza.
    const altoTrazo = 62;
    const anchoTrazo = Math.min(ancho, (rubrica.trazo.width * altoTrazo) / rubrica.trazo.height);
    l.pagina.drawImage(rubrica.trazo, { x, y: yLinea - 8, width: anchoTrazo, height: altoTrazo });
  } else {
    l.pagina.drawText(sanear(rubrica.texto), {
      x,
      y: yLinea + 8,
      size: rubrica.tam ?? 20,
      font: l.cursiva,
      color: rubrica.color,
    });
  }

  l.pagina.drawLine({
    start: { x, y: yLinea },
    end: { x: x + ancho, y: yLinea },
    thickness: 0.6,
    color: LINEA,
  });

  let y = yLinea - 16;
  for (const ln of lineas) {
    const fuente = ln.fuente ?? l.normal;
    const tam = ln.tam ?? 9;
    l.pagina.drawText(sanear(ln.texto), { x, y, size: tam, font: fuente, color: ln.color ?? TINTA });
    y -= tam * 1.5;
  }
}

export async function generarPdf(
  documento: Documento,
  codigo: string,
  fecha: string,
  aceptacion: Aceptacion | null
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${documento.titulo} · ${codigo}`);
  doc.setAuthor(FIRMANTE.empresa);
  doc.setSubject(documento.subtitulo);
  doc.setCreator("judomarketing.net");

  const l: Lienzo = {
    doc,
    pagina: null as unknown as PDFPage,
    y: 0,
    normal: await doc.embedFont(StandardFonts.Helvetica),
    negrita: await doc.embedFont(StandardFonts.HelveticaBold),
    cursiva: await doc.embedFont(StandardFonts.TimesRomanItalic),
    titulo: documento.titulo.replace(/^Acuerdo de servicio · /, ""),
    codigo,
    numero: 0,
  };
  nuevaPagina(l);

  // Portada del documento: título, subtítulo, estado
  parrafo(l, documento.titulo, { fuente: l.negrita, tam: 18, despues: 2 });
  parrafo(l, documento.subtitulo, { tam: 10, color: GRIS, despues: 6 });
  parrafo(
    l,
    aceptacion
      ? `Firmado por Judo Marketing el ${fecha} y aceptado por el cliente el ${aceptacion.cuando}.`
      : `Firmado por Judo Marketing el ${fecha}. Pendiente de aceptación del cliente.`,
    { fuente: l.negrita, tam: 9, color: aceptacion ? rgb(0.05, 0.5, 0.35) : MORADO, despues: 14 }
  );

  tablaDatos(l, documento.datos);

  for (const s of documento.secciones) {
    asegurar(l, 40);
    parrafo(l, s.titulo, { fuente: l.negrita, tam: 11.5, color: MORADO, despues: 3 });
    for (const p of s.parrafos) clausula(l, p);
    l.y -= 4;
  }

  // Firmas: siempre juntas, en una página con sitio
  asegurar(l, ALTO_FIRMA + 40);
  l.y -= 6;
  parrafo(l, "Firmas", { fuente: l.negrita, tam: 11.5, color: MORADO, despues: 8 });
  const yFirmas = l.y;
  const anchoCol = (ANCHO_TEXTO - 24) / 2;
  const VERDE = rgb(0.05, 0.5, 0.35);

  const trazo = await doc.embedPng(Buffer.from(FIRMA_PNG_BASE64, "base64"));
  bloqueFirma(l, MARGEN, anchoCol, "JUDO MARKETING", { trazo }, [
    { texto: FIRMANTE.nombre, fuente: l.negrita },
    { texto: FIRMANTE.cargo },
    { texto: `Firmado electrónicamente el ${fecha}`, color: GRIS },
    { texto: `Código de verificación: ${codigo}`, color: GRIS },
  ]);

  l.y = yFirmas;
  bloqueFirma(
    l,
    MARGEN + anchoCol + 24,
    anchoCol,
    "EL CLIENTE",
    aceptacion
      ? { texto: aceptacion.nombre, color: VERDE }
      : { texto: "Pendiente de aceptación", color: GRIS, tam: 12 },
    aceptacion
      ? [
          { texto: aceptacion.nombre, fuente: l.negrita },
          { texto: `Aceptado electrónicamente el ${aceptacion.cuando} (hora del Este)`, color: GRIS },
          { texto: `Desde la dirección IP ${aceptacion.ip}`, color: GRIS },
          { texto: `Código de verificación: ${codigo}`, color: GRIS },
        ]
      : [
          { texto: "El cliente acepta desde el enlace que recibió por correo.", color: GRIS },
          { texto: "Al aceptar, este documento se vuelve a emitir con su nombre,", color: GRIS },
          { texto: "fecha, hora y dirección IP en este espacio.", color: GRIS },
        ]
  );
  l.y = yFirmas - ALTO_FIRMA;

  pie(l, doc.getPageCount());
  return doc.save();
}

/* ── El paquete firmado desde /firmar (docs/FIRMAR.md) ─────────────── */

export type PaqueteFirmado = {
  idioma: "es" | "en";
  codigo: string;
  /** Pares etiqueta/valor de la portada. */
  datos: [string, string][];
  documentos: {
    id: string;
    titulo: string;
    sub: string;
    secciones: { titulo: string; parrafos: string[] }[];
    huella: string;
    /** Fechas ya formateadas, en hora del Este. */
    abierto: string;
    firmado: string;
  }[];
  firmaPng: Uint8Array;
  nombre: string;
  cargo: string;
  empresa: string;
  /** Datos del registro (IP, navegador, consentimiento). */
  registro: [string, string][];
  correo: string;
  /** Cuándo firmó Judo Marketing: al emitir los documentos. */
  judoCuando: string;
  judoCorreo: string;
  /** Cuándo activó Junior HIPAA para este sitio; null si está pendiente. */
  hipaaActivo: string | null;
};

const TEXTOS_PAQUETE = {
  es: {
    titulo: "Expediente firmado",
    sub: "Documentos entre el Cliente y Judo Marketing",
    lista: "Documentos de este expediente",
    firmas: "Firmas",
    cliente: "EL CLIENTE",
    firmado: "Firmado electrónicamente el",
    hora: "(hora del Este)",
    activo: "En vigor desde el",
    pendiente: "Pendiente de activación. Este BAA entra en vigor cuando Judo Marketing confirme por escrito que el sitio está en su configuración para HIPAA. Hasta entonces, el sitio no debe recibir información de salud.",
    registro: "Registro de la firma electrónica",
    registroNota:
      "Cada documento se mostró completo y el Cliente tuvo que llegar al final antes de poder aceptarlo y firmarlo. La huella SHA-256 identifica el texto exacto de cada documento.",
    abierto: "Abierto",
    huella: "Huella",
  },
  en: {
    titulo: "Signed file",
    sub: "Documents between the Client and Judo Marketing",
    lista: "Documents in this file",
    firmas: "Signatures",
    cliente: "THE CLIENT",
    firmado: "Signed electronically on",
    hora: "(Eastern Time)",
    activo: "In effect since",
    pendiente: "Pending activation. This BAA takes effect when Judo Marketing confirms in writing that the site is in its HIPAA configuration. Until then, the site must not receive health information.",
    registro: "Electronic signature record",
    registroNota:
      "Each document was shown in full and the Client had to reach the end before being able to accept and sign it. The SHA-256 fingerprint identifies the exact text of each document.",
    abierto: "Opened",
    huella: "Fingerprint",
  },
};

/** Parte una huella larga para que quepa en la tabla. */
const partida = (h: string) => `${h.slice(0, 32)} ${h.slice(32)}`;

export async function generarPaquete(p: PaqueteFirmado): Promise<Uint8Array> {
  const t = TEXTOS_PAQUETE[p.idioma];
  const doc = await PDFDocument.create();
  doc.setTitle(`${t.titulo} · ${p.empresa} · ${p.codigo}`);
  doc.setAuthor(FIRMANTE.empresa);
  doc.setSubject(t.sub);
  doc.setCreator("judomarketing.net");
  doc.setLanguage(p.idioma);

  const l: Lienzo = {
    doc,
    pagina: null as unknown as PDFPage,
    y: 0,
    normal: await doc.embedFont(StandardFonts.Helvetica),
    negrita: await doc.embedFont(StandardFonts.HelveticaBold),
    cursiva: await doc.embedFont(StandardFonts.TimesRomanItalic),
    titulo: t.titulo,
    codigo: p.codigo,
    numero: 0,
  };
  const trazoJudo = await doc.embedPng(Buffer.from(FIRMA_PNG_BASE64, "base64"));
  const trazoCliente = await doc.embedPng(p.firmaPng);

  // Portada
  nuevaPagina(l);
  parrafo(l, t.titulo, { fuente: l.negrita, tam: 20, despues: 2 });
  parrafo(l, t.sub, { tam: 10.5, color: GRIS, despues: 14 });
  tablaDatos(l, p.datos);
  parrafo(l, t.lista, { fuente: l.negrita, tam: 11.5, color: MORADO, despues: 4 });
  tablaDatos(l, p.documentos.map((d, i) => [`${i + 1}`, `${d.titulo}. ${t.firmado} ${d.firmado} ${t.hora}`] as [string, string]));

  const anchoCol = (ANCHO_TEXTO - 24) / 2;
  for (const d of p.documentos) {
    l.titulo = d.titulo;
    nuevaPagina(l);
    parrafo(l, d.titulo, { fuente: l.negrita, tam: 17, despues: 2 });
    parrafo(l, d.sub, { tam: 10, color: GRIS, despues: 12 });
    for (const s of d.secciones) {
      asegurar(l, 44);
      parrafo(l, s.titulo, { fuente: l.negrita, tam: 11.5, color: MORADO, despues: 3 });
      for (const texto of s.parrafos) clausula(l, texto);
      l.y -= 4;
    }

    if (d.id === "baa") {
      const color = p.hipaaActivo ? rgb(0.05, 0.5, 0.35) : GRIS;
      parrafo(l, p.hipaaActivo ? `${t.activo} ${p.hipaaActivo} ${t.hora}.` : t.pendiente, { fuente: l.negrita, tam: 9.5, color, despues: 8 });
    }
    asegurar(l, ALTO_FIRMA + 70);
    l.y -= 6;
    parrafo(l, t.firmas, { fuente: l.negrita, tam: 11.5, color: MORADO, despues: 8 });
    const y = l.y;
    bloqueFirma(l, MARGEN, anchoCol, "JUDO MARKETING", { trazo: trazoJudo }, [
      { texto: FIRMANTE.nombre, fuente: l.negrita },
      { texto: FIRMANTE.cargo },
      { texto: p.judoCorreo },
      { texto: `${t.firmado} ${p.judoCuando}`, color: GRIS, tam: 8 },
    ]);
    l.y = y;
    const nombreLineas = envolver(sanear(p.nombre), l.negrita, 9, anchoCol).slice(0, 2);
    const cargoLineas = envolver(sanear(`${p.cargo} · ${p.empresa}`), l.normal, 9, anchoCol).slice(0, 3);
    bloqueFirma(l, MARGEN + anchoCol + 24, anchoCol, t.cliente, { trazo: trazoCliente }, [
      ...nombreLineas.map((texto) => ({ texto, fuente: l.negrita })),
      ...cargoLineas.map((texto) => ({ texto })),
      ...envolver(sanear(p.correo), l.normal, 9, anchoCol).slice(0, 2).map((texto) => ({ texto })),
      { texto: `${t.firmado} ${d.firmado}`, color: GRIS, tam: 8 },
    ]);
    l.y = y - ALTO_FIRMA - 20;
  }

  // Registro de la firma
  l.titulo = t.registro;
  nuevaPagina(l);
  parrafo(l, t.registro, { fuente: l.negrita, tam: 15, despues: 6 });
  parrafo(l, t.registroNota, { tam: 9.5, color: GRIS, despues: 12 });
  tablaDatos(l, p.registro);
  for (const d of p.documentos) {
    parrafo(l, d.titulo, { fuente: l.negrita, tam: 10.5, color: MORADO, despues: 6 });
    tablaDatos(l, [
      [t.abierto, `${d.abierto} ${t.hora}`],
      [t.firmado.split(" ")[0], `${d.firmado} ${t.hora}`],
      [t.huella, partida(d.huella)],
    ]);
  }

  pie(l, doc.getPageCount());
  return doc.save();
}
