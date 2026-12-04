// Orden de las escenas, de los cortes entre ellas (segundos del video) y
// cuánto se aleja la cámara en cada una (dolly: 1 = como está escrita).
// off: desde el 4 dic la voz de los $99 dura 9 s más; las escenas de después
// se corren 9 s y su código sigue usando los segundos de antes (t - off).
import { cantera, cuarto } from "./esc-a.js";
import { dojo, gigantes } from "./esc-b.js";
import { diagnostico } from "./esc-c.js";
import { ajedrez } from "./esc-ajedrez.js";
import { deCero, escalones, engranajesChat } from "./esc-d.js";
import { caminata } from "./esc-e.js";

const c01 = (x) => Math.min(1, Math.max(0, x));
export const ESCENAS = [
  { id: "cantera", t0: 0, t1: 5.2, build: cantera, dolly: (t) => 1.34 - 0.34 * c01((t - 4.2) / 0.9) },
  { id: "cuarto", t0: 5.2, t1: 14.8, build: cuarto, dolly: (t) => 1 + 0.3 * c01((t - 6.0) / 1.6) },
  { id: "dojo", t0: 14.8, t1: 22.4, build: dojo, dolly: 1.25 },
  { id: "gigantes", t0: 22.4, t1: 34.6, build: gigantes, dolly: 1.12 },
  { id: "ajedrez", t0: 34.6, t1: 45.4, build: ajedrez, dolly: 1.12 },
  { id: "diagnostico", t0: 45.4, t1: 59.6, build: diagnostico, dolly: 1.1 },
  { id: "deCero", t0: 59.6, t1: 64.8, off: 9, build: deCero, dolly: 1.22 },
  { id: "escalones", t0: 64.8, t1: 72.0, off: 9, build: escalones, dolly: 1.22 },
  { id: "engranajes", t0: 72.0, t1: 78.8, off: 9, build: engranajesChat, dolly: 1.08 },
  { id: "caminata", t0: 78.8, t1: 97.3, off: 9, build: caminata, dolly: 1.2 },
];
// mode: 1 fundido, 2 disolución morada, 3 cortina diagonal, 4 zoom, 5 destello
export const CORTES = [
  { at: 5.2, dur: 0.36, from: 0, to: 1, mode: 5 },
  { at: 14.8, dur: 0.5, from: 1, to: 2, mode: 4 },
  { at: 22.4, dur: 0.6, from: 2, to: 3, mode: 2 },
  { at: 34.6, dur: 0.6, from: 3, to: 4, mode: 3 },
  { at: 45.4, dur: 0.5, from: 4, to: 5, mode: 4 },
  { at: 59.6, dur: 0.6, from: 5, to: 6, mode: 2 },
  { at: 64.8, dur: 0.6, from: 6, to: 7, mode: 3 },
  { at: 72.0, dur: 0.5, from: 7, to: 8, mode: 1 },
  { at: 78.8, dur: 0.6, from: 8, to: 9, mode: 2 },
];
