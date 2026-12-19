// Orden de las escenas de «Delivery Rush: clientes» (anuncio animado y
// chistoso, guion v5 de Junior, 18 dic 2026) y sus cortes (segundos del video,
// en el silencio entre dos clips de voz; tiempos.json). Cada escena usa los
// segundos del video en su update(t). Las escenas de Delivery Rush 3D y del
// video de conductores están en ../../viejo/ como referencia de piezas: se
// copian, no se importan.
import { flores, perdido, ninja } from "./esc-c1.js";
import { abandonada, motivado, foto } from "./esc-c2.js";
import { contacto, oferta, contra, decides } from "./esc-c3.js";
import { local, siguenos } from "./esc-c4.js";

export const DURACION = 55.36;
export const ESCENAS = [
  { id: "flores", t0: 0, t1: 1.95, build: flores, dolly: 1 },         // 01 ¿Flores para esa persona especial?
  { id: "perdido", t0: 1.95, t1: 4.6, build: perdido, dolly: 1 },     // 02 ¿O recuperar ese paquete perdido?
  { id: "ninja", t0: 4.6, t1: 8.72, build: ninja, dolly: 1 },         // 03 En Delivery Rush no solo entregamos: cumplimos la misión.
  { id: "abandonada", t0: 8.72, t1: 13.15, build: abandonada, dolly: 1 }, // 04 No dejamos tu paquete en cualquier lugar: intentamos localizar a quien lo recibe.
  { id: "motivado", t0: 13.15, t1: 17.85, build: motivado, dolly: 1 }, // 05 Tu conductor se queda con el 85 % de la tarifa: está motivado.
  { id: "foto", t0: 17.85, t1: 20.82, build: foto, dolly: 1 },        // 06 Foto de evidencia al recoger y al entregar.
  { id: "contacto", t0: 20.82, t1: 25.45, build: contacto, dolly: 1 }, // 07-08 Y siempre estás en contacto directo con él… …o ella.
  { id: "oferta", t0: 25.45, t1: 28.2, build: oferta, dolly: 1 },     // 09 Inicia tu oferta desde dos dólares la milla.
  { id: "contra", t0: 28.2, t1: 33.7, build: contra, dolly: 1 },      // 10 Los conductores ven tu oferta y… la aceptan o te dan una contraoferta.
  { id: "decides", t0: 33.7, t1: 38.98, build: decides, dolly: 1 },   // 11 Tú la aceptas o la niegas. Y si puedes esperar… dentro de tu presupuesto.
  { id: "local", t0: 38.98, t1: 45.55, build: local, dolly: 1 },      // 12 Pide tu entrega hoy… apoya la economía local, no la de las grandes corporaciones.
  { id: "siguenos", t0: 45.55, t1: 55.36, build: siguenos, dolly: 1 }, // 13 ¿No necesitas una entrega? Síguenos… (la tarjeta HTML tapa desde 51.5)
];
// mode: 1 fundido, 4 zoom con desenfoque, 5 destello. Cortes cortos: el video va rápido.
export const CORTES = [
  { at: 1.95, dur: 0.2, from: 0, to: 1, mode: 4 },
  { at: 4.6, dur: 0.2, from: 1, to: 2, mode: 5 },
  { at: 8.72, dur: 0.2, from: 2, to: 3, mode: 4 },
  { at: 13.15, dur: 0.2, from: 3, to: 4, mode: 1 },
  { at: 17.85, dur: 0.2, from: 4, to: 5, mode: 5 },
  { at: 20.82, dur: 0.2, from: 5, to: 6, mode: 1 },
  { at: 25.45, dur: 0.2, from: 6, to: 7, mode: 4 },
  { at: 28.2, dur: 0.2, from: 7, to: 8, mode: 1 },
  { at: 33.7, dur: 0.2, from: 8, to: 9, mode: 5 }, // auditor v4: era el único fundido (fantasma de la clienta)
  { at: 38.98, dur: 0.2, from: 9, to: 10, mode: 4 },
  { at: 45.55, dur: 0.2, from: 10, to: 11, mode: 1 },
];
