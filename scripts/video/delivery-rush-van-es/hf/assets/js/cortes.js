// Inicio de cada escena (segundos), a partir de la voz. Lo leen index.html y tiempo.js.
(() => {
  const p = window.VOZ.p, W = (c, i = 0) => p[c][i][1], F = (c) => p[c].at(-1)[2], c = (n) => W(n) - 0.08;
  window.S_VIDEO = { muelle: 0, vanes: W(3, 2) - 0.08, mapa: c(4), cabe: c(5), palomitas: c(7), abanico: W(7, 5) - 0.08, nevera: c(8), buzon: c(9), calle: c(10), nave: F(10) + 0.12, casa: F(11) - 0.28, camion: W(12) - 0.12, lejos: c(13), trato: W(14) - 0.12, cierre: W(15) - 0.1, bucle: window.VOZ.dur - 0.65 };
  for (const k in window.S_VIDEO) window.S_VIDEO[k] = Math.round(window.S_VIDEO[k] * 1000) / 1000;
})();
