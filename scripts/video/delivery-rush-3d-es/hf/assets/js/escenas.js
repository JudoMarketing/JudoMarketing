// Orden de las escenas de «Delivery Rush Florida 3D», sus cortes (segundos del
// video, sacados de tiempos.json: a mitad del silencio entre dos clips de voz)
// y cuánto se aleja la cámara en cada una (dolly: 1 = como está escrita).
// Cada escena usa los segundos del video en su update(t).
import { calle, vehiculos } from "./esc-calle.js";
import { oferta, evaluan, motivado } from "./esc-oferta.js";
import { pago, chat, local } from "./esc-confianza.js";
import { ganancia, eliges, caminos } from "./esc-conductor.js";
import { llamado } from "./esc-cierre.js";

export const DURACION = 86.74;
export const ESCENAS = [
  { id: "calle", t0: 0, t1: 3.31, build: calle, dolly: 1 },           // clip 01  ¿Necesitas enviar algo hoy en Miami?
  { id: "vehiculos", t0: 3.31, t1: 8.89, build: vehiculos, dolly: 1 }, // clip 02  Delivery Rush Florida. Moto, auto y van.
  { id: "oferta", t0: 8.89, t1: 12.45, build: oferta, dolly: 1 },      // clip 03  Así funciona. Tú pones tu oferta.
  { id: "evaluan", t0: 12.45, t1: 21.05, build: evaluan, dolly: 1 },   // clip 04  evalúan tráfico, tiempo, distancia; aceptan o contraoferta
  { id: "motivado", t0: 21.05, t1: 26.11, build: motivado, dolly: 1 }, // clip 05  conductor motivado, listo para la misión
  { id: "pago", t0: 26.11, t1: 35.56, build: pago, dolly: 1 },         // clip 06  efectivo al recoger o tarjeta al acordar
  { id: "chat", t0: 35.56, t1: 39.86, build: chat, dolly: 1 },         // clip 07  directo con tu conductor, sin intermediarios
  { id: "local", t0: 39.86, t1: 48.46, build: local, dolly: 1 },       // clip 08  negocio local, el dinero se queda en la comunidad
  { id: "ganancia", t0: 48.46, t1: 57.13, build: ganancia, dolly: 1 }, // clip 09  85 % de la tarifa y 100 % de las propinas
  { id: "eliges", t0: 57.13, t1: 61.72, build: eliges, dolly: 1 },     // clip 10  eliges tus entregas, tu tiempo te pertenece
  { id: "caminos", t0: 61.72, t1: 71.6, build: caminos, dolly: 1 },    // clip 11  ¿nueva forma de entregar? ¿o de ganar dinero?
  { id: "llamado", t0: 71.6, t1: 86.74, build: llamado, dolly: 1 },    // clip 12 y 13  regístrate o aplica; cierre (la tarjeta HTML tapa desde 78.5)
];
// mode: 1 fundido, 4 zoom con desenfoque, 5 destello. Sin cortinas diagonales.
export const CORTES = [
  { at: 3.31, dur: 0.3, from: 0, to: 1, mode: 4 },
  { at: 8.89, dur: 0.3, from: 1, to: 2, mode: 1 },
  { at: 12.45, dur: 0.3, from: 2, to: 3, mode: 1 },
  { at: 21.05, dur: 0.35, from: 3, to: 4, mode: 4 },
  { at: 26.11, dur: 0.3, from: 4, to: 5, mode: 1 },
  { at: 35.56, dur: 0.3, from: 5, to: 6, mode: 1 },
  { at: 39.86, dur: 0.35, from: 6, to: 7, mode: 4 },
  { at: 48.46, dur: 0.3, from: 7, to: 8, mode: 1 },
  { at: 57.13, dur: 0.3, from: 8, to: 9, mode: 1 },
  { at: 61.72, dur: 0.35, from: 9, to: 10, mode: 4 },
  { at: 71.6, dur: 0.3, from: 10, to: 11, mode: 1 },
];
