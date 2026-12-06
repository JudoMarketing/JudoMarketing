// Orden de las escenas, de los cortes entre ellas (segundos del video) y
// cuánto se aleja la cámara en cada una (dolly: 1 = como está escrita).
import { cantera, cuarto } from "./esc-a.js";
import { dojo, gigantes } from "./esc-b.js";
import { diagnostico } from "./esc-c.js";
import { ajedrez } from "./esc-ajedrez.js";
import { deCero, escalones, engranajesChat } from "./esc-d.js";
import { caminata } from "./esc-e.js";

const c01 = (x) => Math.min(1, Math.max(0, x));
// off: las escenas después del $99 corren 8 s (la voz del $99 dura 13 s); su
// código sigue usando sus segundos de antes (t - off).
export const ESCENAS = [
  { id: "cantera", t0: 0, t1: 5.2, build: cantera, dolly: (t) => 1.34 - 0.34 * c01((t - 4.2) / 0.9) },
  { id: "cuarto", t0: 5.2, t1: 14.8, build: cuarto, dolly: (t) => 1 + 0.3 * c01((t - 6.0) / 1.6) },
  { id: "dojo", t0: 14.8, t1: 22.7, build: dojo, dolly: 1.25 },
  { id: "gigantes", t0: 22.7, t1: 34.6, build: gigantes, dolly: 1.12 },
  { id: "ajedrez", t0: 34.6, t1: 45.0, build: ajedrez, dolly: 1.12 },
  { id: "diagnostico", t0: 45.0, t1: 58.6, build: diagnostico, dolly: 1.1 },
  { id: "deCero", off: 8, t0: 58.6, t1: 63.8, build: deCero, dolly: 1.22 },
  { id: "escalones", off: 8, t0: 63.8, t1: 71.0, build: escalones, dolly: 1.22 },
  { id: "engranajes", off: 8, t0: 71.0, t1: 77.8, build: engranajesChat, dolly: 1.08 },
  { id: "caminata", off: 8, t0: 77.8, t1: 98.0, build: caminata, dolly: 1.2 },
];
// mode: 1 fundido, 2 disolución morada, 3 cortina diagonal, 4 zoom, 5 destello
// Sin cortinas diagonales (auditor, 4 dic, 4.ª pasada: con media escena de
// cada lado parecía una falla en el teléfono): zoom o fundido corto.
export const CORTES = [
  { at: 5.2, dur: 0.3, from: 0, to: 1, mode: 5 },
  { at: 14.8, dur: 0.25, from: 1, to: 2, mode: 1 }, // auditor v11: el zoom con desenfoque dejaba borroso el final de Junior; fundido. v13: 0.25 s, la cara de Junior quedaba encima del dojo
  { at: 22.7, dur: 0.45, from: 2, to: 3, mode: 4 }, // 22.7: «does.» termina en 22.62 (auditor v6),
  { at: 34.6, dur: 0.35, from: 3, to: 4, mode: 1 },
  { at: 45.0, dur: 0.5, from: 4, to: 5, mode: 4 }, // 45.0: «For just» empieza en 45.0 (auditor v7)
  { at: 58.6, dur: 0.45, from: 5, to: 6, mode: 4 },
  { at: 63.8, dur: 0.3, from: 6, to: 7, mode: 1 },
  { at: 71.0, dur: 0.2, from: 7, to: 8, mode: 1 },
  { at: 77.8, dur: 0.25, from: 8, to: 9, mode: 1 },
];
