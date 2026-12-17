// Orden de las escenas de «Delivery Rush: conductores» (anuncio de ~35 s,
// 17 dic 2026) y sus cortes (segundos del video, a mitad del silencio entre
// dos clips de voz; tiempos.json). Cada escena usa los segundos del video en su
// update(t). Las escenas de Delivery Rush 3D (el video de clientes) quedaron
// en ../../../viejo-drf/ como referencia de piezas: se copian, no se importan.
import { gancho, mision, oferta } from "./esc-r1.js";
import { bucle, ganancia } from "./esc-r2.js";
import { otraapp, eliges, cierre } from "./esc-r3.js";

export const DURACION = 35.46;
export const ESCENAS = [
  { id: "gancho", t0: 0, t1: 2.86, build: gancho, dolly: 1 },        // clip 01 La app no pone tu precio. Lo negocias tú.
  { id: "mision", t0: 2.86, t1: 7.13, build: mision, dolly: 1 },     // clip 02 Delivery Rush, en Miami-Dade. No solo paquetes: misiones.
  { id: "oferta", t0: 7.13, t1: 12.31, build: oferta, dolly: 1 },    // clip 03 El cliente pone su oferta. La aceptas, o contraoferta, y el cliente elige.
  { id: "bucle", t0: 12.31, t1: 13.7, build: bucle, dolly: 1 },      // clip 04 ¿Y cuánto te queda?
  { id: "ganancia", t0: 13.7, t1: 18.1, build: ganancia, dolly: 1 }, // clip 05 85 % de la tarifa y todas tus propinas
  { id: "otraapp", t0: 18.1, t1: 21.8, build: otraapp, dolly: 1 },   // clip 06 ¿Y lo mejor? No necesitas dejar tu trabajo de delivery actual.
  { id: "eliges", t0: 21.8, t1: 28.14, build: eliges, dolly: 1 },    // clip 07 basada en ofertas: tomas las que te sirvan, cerca o con buen pago
  { id: "cierre", t0: 28.14, t1: 35.46, build: cierre, dolly: 1 },   // clip 08 Aplica hoy, activo mañana. (la tarjeta HTML tapa desde 30.7)
];
// mode: 1 fundido, 4 zoom con desenfoque, 5 destello. Cortes cortos: el video va rápido.
export const CORTES = [
  { at: 2.86, dur: 0.2, from: 0, to: 1, mode: 4 },
  { at: 7.13, dur: 0.2, from: 1, to: 2, mode: 1 },
  { at: 12.31, dur: 0.15, from: 2, to: 3, mode: 4 },
  { at: 13.7, dur: 0.2, from: 3, to: 4, mode: 1 },
  { at: 18.1, dur: 0.2, from: 4, to: 5, mode: 4 },
  { at: 21.8, dur: 0.2, from: 5, to: 6, mode: 1 },
  { at: 28.14, dur: 0.2, from: 6, to: 7, mode: 1 },
];
