// Cuadros de revisión sin renderizar: abre la composición en Chromium en el
// segundo pedido y guarda la imagen.  node cuadros.cjs h|v salida/ 10 20.5 ...
// (necesita «python3 -m http.server 8765» en hf/ y 8766 en la carpeta vertical)
const { chromium } = require("playwright");
(async () => {
  const [fmt, dir, ...ts] = process.argv.slice(2);
  const file = "index.html";
  const port = fmt === "v" ? 8766 : 8765;
  const [w, h] = fmt === "v" ? [1080, 1920] : [1920, 1080];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errores = [];
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errores.push(m.text()); });
  p.on("pageerror", (e) => errores.push(String(e)));
  await p.goto(`http://localhost:${port}/${file}?t=0`, { waitUntil: "load" });
  await p.waitForFunction(() => document.title === "listo", null, { timeout: 60000 }).catch(() => errores.push("no arrancó"));
  for (const t of ts) {
    const ms = await p.evaluate((tt) => { const a = performance.now(); window.ESCENAS.pintar(parseFloat(tt)); return performance.now() - a; }, t);
    await p.screenshot({ path: `${dir}/${fmt}-${String(t).padStart(6, "0")}.png` });
    console.log(t, ms.toFixed(0) + " ms");
  }
  if (errores.length) console.log("ERRORES:\n" + [...new Set(errores)].join("\n"));
  await b.close();
})();
