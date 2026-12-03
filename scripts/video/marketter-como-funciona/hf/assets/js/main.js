// Arranque: espera las fuentes y la captura del historial, pinta el primer
// cuadro y después pinta el instante que pide HyperFrames («hf-seek»).
(() => {
  const listo = (async () => {
    const fuentes = [
      '600 40px "Space Grotesk"', '700 40px "Space Grotesk"',
      '400 40px "Inter"', '500 40px "Inter"', '600 40px "Inter"', '700 40px "Inter"', '800 40px "Inter"',
    ];
    await Promise.all(fuentes.map((f) => document.fonts.load(f)));
    const img = new Image();
    img.src = "assets/img/historial.jpg";
    await img.decode().catch(() => {});
    const mano = new Image();
    mano.src = "assets/img/mano.webp";
    await mano.decode().catch(() => {});
    // La escena 8 tiene su propia copia de la imagen: se espera también.
    await new Promise((r) => setTimeout(r, 50));
    window.ESCENAS.pintar(0);
  })();
  window.__hf = window.__hf || {};
  window.__hf.buildReady = window.__hf.buildReady || {};
  window.__hf.buildReady.lienzo = listo;
  window.addEventListener("hf-seek", (e) => window.ESCENAS.pintar(e.detail.time));
  // Vista previa sin HyperFrames: ?t=segundos
  const q = new URLSearchParams(location.search).get("t");
  if (q !== null) listo.then(() => { window.ESCENAS.pintar(parseFloat(q)); document.title = "listo"; });
  if (new URLSearchParams(location.search).get("portada") !== null) listo.then(() => { window.ESCENAS.portada(); document.title = "listo"; });
  window.__listo = listo;
})();
