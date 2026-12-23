// Segundos de cada palabra de la voz (window.VOZ, lo escribe voz.py) y cortes.
// W(clip, i) = cuándo empieza la palabra i; F(clip, i) = cuándo termina.
const p = window.VOZ.p;
export const W = (c, i = 0) => p[c][i < 0 ? p[c].length + i : i][1];
export const F = (c, i = -1) => p[c][i < 0 ? p[c].length + i : i][2];
export const DUR = window.VOZ.dur;
const c = (n) => Math.round((W(n) - 0.06) * 1000) / 1000;
// Inicio de cada escena.
export const S = { botado: 0, cumple: c(2), mapa: c(3), ninja: c(4), vanes: c(5), cuenta: c(6), amarre: c(7), carrera: c(8), frenazo: F(8) - 0.28, abre: W(9) - 0.12, fiesta: c(10), cierre: c(11) };
