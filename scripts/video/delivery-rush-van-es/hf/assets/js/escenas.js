// Orden de las escenas de «Ahora también lo grande» y sus cortes. Los segundos
// salen de la voz (cortes.js). Cada escena usa los segundos del video en update(t).
import { DUR, S } from "./tiempo.js";
import { abre, vanes, bucle } from "./v2-muelle.js";
import { lejos, trato, cierre } from "./v2-cierre.js";
import { mapaRosa, abanico } from "./v2-mapa.js";
import { cabe, palomitas } from "./v2-patio.js";
import { nevera, buzon, calle, llegaNave, llegaRosa, llegaCamion } from "./v2-barrio.js";

export const DURACION = DUR;
const B = { muelle: abre, vanes, mapa: mapaRosa, cabe, palomitas, abanico, nevera, buzon, calle, nave: llegaNave, casa: llegaRosa, camion: llegaCamion, lejos, trato, cierre, bucle };
const ids = Object.keys(S);
export const ESCENAS = ids.map((id, i) => ({ id, t0: S[id], t1: i + 1 < ids.length ? S[ids[i + 1]] : DUR, build: B[id], dolly: 1 }));
// mode: 1 fundido, 3 cortina diagonal. Sin zoom con desenfoque ni destellos.
const M = { vanes: 3, mapa: 3, cabe: 3, palomitas: 3, abanico: 3, nevera: 3, buzon: 3, calle: 3, nave: 3, casa: 3, camion: 3, lejos: 3, trato: 3, cierre: 3, bucle: 3 };
export const CORTES = ids.slice(1).map((id, i) => ({ at: S[id], dur: M[id] === 3 ? 0.27 : 0.2, from: i, to: i + 1, mode: M[id] }));
