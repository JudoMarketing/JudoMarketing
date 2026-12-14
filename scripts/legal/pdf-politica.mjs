#!/usr/bin/env node
// Rehace public/legal/Service_Policy_and_Terms.pdf (el PDF que se descarga
// en /legal) desde el maestro, src/content/service-policy.ts, en inglés (la
// versión vigente). Se corre cada vez que cambia la política:
//
//   node scripts/legal/pdf-politica.mjs
//
// Antes lo hacía scripts/generate_legal_pdfs.py (ReportLab, desde un
// markdown); se retiró el 7 dic 2026 y quedó sin script. Este copia su diseño
// (Letter, línea morada arriba, títulos morados, pie con la dirección) con
// pdf-lib, que ya está en el proyecto. Usa Node 22 o más nuevo: importa el
// archivo .ts directo.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { policyContent } = await import(pathToFileURL(path.join(RAIZ, "src/content/service-policy.ts")).href);
const SALIDA = path.join(RAIZ, "public/legal/Service_Policy_and_Terms.pdf");

const TITULO = "JUDO MARKETING · SERVICE POLICY & TERMS";
const SUBTITULO =
  "One unified policy for services, subscriptions, websites, apps, digital products, virtual assistants, marketing packages, privacy, and communications.";
const PIE = "Judo Marketing · 66 W Flagler St Suite 900 PMB 11674, Miami, FL 33130 · www.judomarketing.net · admin@judomarketing.net · 305-934-9981";

const MORADO = rgb(0x7b / 255, 0x2d / 255, 0xff / 255);
const OSCURO = rgb(0x11 / 255, 0x11 / 255, 0x1a / 255);
const GRIS = rgb(0x55 / 255, 0x55 / 255, 0x55 / 255);

const PULG = 72;
const [ANCHO, ALTO] = [8.5 * PULG, 11 * PULG];
const IZQ = 0.9 * PULG;
const DER = ANCHO - 0.9 * PULG;
const ARRIBA = ALTO - 0.85 * PULG;
const ABAJO = 0.8 * PULG;
const UTIL = DER - IZQ;

const doc = await PDFDocument.create();
doc.setTitle("Judo Marketing · Service Policy & Terms");
doc.setAuthor("Judo Marketing");
doc.setSubject(policyContent.en.effective);
doc.setProducer("scripts/legal/pdf-politica.mjs (pdf-lib)");
doc.setCreationDate(new Date());
doc.setModificationDate(new Date());
const normal = await doc.embedFont(StandardFonts.Helvetica);
const negrita = await doc.embedFont(StandardFonts.HelveticaBold);

// Las fuentes estándar solo tienen WinAnsi: lo conocido se cambia por su
// equivalente (los menús de Meta: «Settings → …» queda «Settings > …»); lo
// que no cabe se avisa y no se pierde en silencio.
const EQUIVALENTES = { "→": ">" };
const raros = new Set();
function sanear(t) {
  return [...t]
    .map((c) => EQUIVALENTES[c] ?? c)
    .map((c) => {
      try {
        normal.encodeText(c);
        return c;
      } catch {
        raros.add(c);
        return "?";
      }
    })
    .join("");
}

function envolver(texto, fuente, tam, ancho) {
  const lineas = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (fuente.widthOfTextAtSize(prueba, tam) <= ancho || !actual) actual = prueba;
    else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

let pagina;
let y;
function nuevaPagina() {
  pagina = doc.addPage([ANCHO, ALTO]);
  pagina.drawLine({ start: { x: IZQ, y: ALTO - 0.55 * PULG }, end: { x: DER, y: ALTO - 0.55 * PULG }, thickness: 2, color: MORADO });
  const w = normal.widthOfTextAtSize(PIE, 7.5);
  pagina.drawText(PIE, { x: (ANCHO - w) / 2, y: 0.45 * PULG, size: 7.5, font: normal, color: GRIS });
  y = ARRIBA;
}

function bloque(texto, { fuente = normal, tam = 9, interlinea = 12.5, color = OSCURO, centrado = false, antes = 0, despues = 4, conSiguiente = 0 } = {}) {
  const lineas = envolver(sanear(texto), fuente, tam, UTIL);
  // Un título no se queda solo al pie de la página: necesita sitio para la primera línea de lo que sigue.
  if (conSiguiente && y - antes - lineas.length * interlinea - conSiguiente < ABAJO) nuevaPagina();
  else y -= antes;
  for (const l of lineas) {
    if (y - interlinea < ABAJO) nuevaPagina();
    y -= interlinea;
    const x = centrado ? (ANCHO - fuente.widthOfTextAtSize(l, tam)) / 2 : IZQ;
    pagina.drawText(l, { x, y: y + (interlinea - tam) * 0.6, size: tam, font: fuente, color });
  }
  y -= despues;
}

nuevaPagina();
bloque(TITULO, { fuente: negrita, tam: 16, interlinea: 20, centrado: true, despues: 4 });
bloque(SUBTITULO, { tam: 9, interlinea: 12, color: GRIS, centrado: true, despues: 6 });
bloque(policyContent.en.effective, { tam: 9, interlinea: 12, color: GRIS, centrado: true, despues: 10 });
for (const s of policyContent.en.sections) {
  bloque(s.title, { fuente: negrita, tam: 11, interlinea: 14, color: MORADO, antes: 8, despues: 3, conSiguiente: 26 });
  for (const p of s.body) bloque(p);
}

fs.writeFileSync(SALIDA, await doc.save());
console.log(`PDF rehecho: ${path.relative(RAIZ, SALIDA)} (${doc.getPageCount()} páginas, ${policyContent.en.effective})`);
if (raros.size) {
  console.error(`Ojo: caracteres que la fuente no tiene, salieron como «?»: ${[...raros].join(" ")}`);
  process.exitCode = 1;
}
