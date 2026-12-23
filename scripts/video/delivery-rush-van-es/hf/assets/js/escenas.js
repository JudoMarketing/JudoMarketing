// Orden de las escenas de «El camión se fue» y sus cortes. Los segundos salen
// de la voz (tiempo.js). Cada escena usa los segundos del video en update(t).
import { DUR, S } from "./tiempo.js";
import { botado, cumple, cierre } from "./esc-1.js";
import { mapaRosa, cuenta, carrera } from "./esc-2.js";
import { ninja, vanes, amarre } from "./esc-3.js";
import { frenazo, abre, fiesta } from "./esc-4.js";

export const DURACION = DUR;
const B = { botado, cumple, mapa: mapaRosa, ninja, vanes, cuenta, amarre, carrera, frenazo, abre, fiesta, cierre };
const ids = Object.keys(S);
export const ESCENAS = ids.map((id, i) => ({ id, t0: S[id], t1: i + 1 < ids.length ? S[ids[i + 1]] : DUR, build: B[id], dolly: 1 }));
// mode: 1 fundido, 3 cortina diagonal. Sin zoom con desenfoque ni destellos.
const M = { cumple: 1, mapa: 1, ninja: 3, vanes: 3, cuenta: 3, amarre: 3, carrera: 3, frenazo: 1, abre: 1, fiesta: 3, cierre: 3 };
export const CORTES = ids.slice(1).map((id, i) => ({ at: S[id], dur: M[id] === 3 ? 0.27 : 0.2, from: i, to: i + 1, mode: M[id] }));
