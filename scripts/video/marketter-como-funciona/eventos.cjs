// Saca los momentos de los efectos de sonido desde el mismo código que dibuja
// (toques de TP, SL, trailing, monedas, clics…) y los guarda en eventos.json.
// node eventos.cjs   (con «python3 -m http.server 8765» corriendo en hf/)
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("http://localhost:8765/index.html?t=0", { waitUntil: "load" });
  await p.waitForFunction(() => document.title === "listo", null, { timeout: 60000 });
  const ev = await p.evaluate(() => ({ graf: window.VELAS.EVENTOS, ui: window.ESCENAS.sonidos(), total: window.DATOS.total,
    voz: window.DATOS.escenas.filter((e) => e.durVoz > 0).map((e) => ({ n: e.n, t: e.voz })) }));
  fs.writeFileSync(__dirname + "/eventos.json", JSON.stringify(ev, null, 1));
  console.log(ev.graf.length, "del gráfico,", ev.ui.length, "de las escenas");
  await b.close();
})();
