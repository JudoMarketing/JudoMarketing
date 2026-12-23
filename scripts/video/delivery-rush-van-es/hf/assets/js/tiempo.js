// Segundos de cada palabra de la voz (window.VOZ, lo escribe voz.py) y cortes.
// W(clip, i) = cuándo empieza la palabra i; F(clip, i) = cuándo termina.
// index.html usa la misma S (window.S_VIDEO).
const p = window.VOZ.p;
export const W = (c, i = 0) => p[c][i < 0 ? p[c].length + i : i][1];
export const F = (c, i = -1) => p[c][i < 0 ? p[c].length + i : i][2];
export const DUR = window.VOZ.dur;
export const S = window.S_VIDEO;
