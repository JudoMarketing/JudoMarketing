// Orden de las escenas de «VanVenture MIA 3D» (borrador visual, sin voz) y
// sus cortes. Los segundos salen de la tabla del guion de 40 s (guion.md).
// Cada escena usa los segundos del video en su update(t). Auditor v1 («no tan lento»):
// las tres últimas se adelantan (off: la escena ve t - off) para quitar los huecos sin voz.
// Auditor v3: «Nobody parks» termina en 33.87, así que «nadie» llega a 34.0 y el video a 39.8
// (la tarjeta entra cuando termina «before.» y queda quieta más de 2 s).
// Auditor v4: el precio de noche necesita 1.5 s en pantalla: desde «abordo» todo va 0.4 s después
// (las escenas ven el mismo segundo interno que antes) y el video dura 40.2.
// 11 dic (Junior): «three different rideshares» es más largo: desde el corte de 3.0 todo va 0.5 s después
// (off +0.5: cada escena ve el mismo segundo interno) y el video dura 40.7.
import { gancho, vanentera, grupo } from "./esc-gancho.js";
import { dia, noche, ruta } from "./esc-rutas.js";
import { precio, abordo, nadie, salida } from "./esc-precio.js";

export const DURACION = 40.7;
export const ESCENAS = [
  { id: "gancho", t0: 0, t1: 3.5, build: gancho, dolly: 1 },        // Don't split your Miami group into three different rideshares.
  { id: "vanentera", t0: 3.5, t1: 7.5, build: vanentera, dolly: 1, off: 0.5 },  // Rent one private van instead. The whole van. No strangers.
  { id: "grupo", t0: 7.5, t1: 11.5, build: grupo, dolly: 1, off: 0.5 },         // Up to ten people. A local driver. Seven hours.
  { id: "dia", t0: 11.5, t1: 15.5, build: dia, dolly: 1, off: 0.5 },            // By day: Wynwood, three beaches, or the Upper Keys.
  { id: "noche", t0: 15.5, t1: 19.5, build: noche, dolly: 1, off: 0.5 },        // By night: rooftops, Wynwood bars, or South Pointe beach.
  { id: "ruta", t0: 19.5, t1: 21.5, build: ruta, dolly: 1, off: 0.5 },          // Or build your own route.
  { id: "precio", t0: 21.5, t1: 27.9, build: precio, dolly: 1, off: 0.5 },      // $890 the whole van; ÷10 = $89 each; nights $99.
  { id: "abordo", t0: 27.9, t1: 32.4, build: abordo, dolly: 1, off: -0.1 },      // Snacks and soft drinks on board. Driver waits at every stop.
  { id: "nadie", t0: 32.4, t1: 34.9, build: nadie, dolly: 1, off: -0.6 },        // Nobody drives. Nobody parks.
  { id: "salida", t0: 34.9, t1: 40.7, build: salida, dolly: 1, off: -0.1 },      // Full refund up to 48 h before. Pick your date (la tarjeta HTML tapa desde 37.45).
];
// mode: 1 fundido, 4 zoom con desenfoque, 5 destello. Cortes cortos: el video va rápido.
export const CORTES = [
  { at: 3.5, dur: 0.15, from: 0, to: 1, mode: 4 },
  { at: 7.5, dur: 0.2, from: 1, to: 2, mode: 1 },
  { at: 11.5, dur: 0.15, from: 2, to: 3, mode: 4 },
  { at: 15.5, dur: 0.2, from: 3, to: 4, mode: 1 },
  { at: 19.5, dur: 0.2, from: 4, to: 5, mode: 1 },
  { at: 21.5, dur: 0.15, from: 5, to: 6, mode: 4 },
  { at: 27.9, dur: 0.2, from: 6, to: 7, mode: 1 },
  { at: 32.4, dur: 0.15, from: 7, to: 8, mode: 4 },
  { at: 34.9, dur: 0.2, from: 8, to: 9, mode: 1 },
];
