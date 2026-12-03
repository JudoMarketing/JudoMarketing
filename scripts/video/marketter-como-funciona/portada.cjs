// Portada 1920×1080 en JPG.  node portada.cjs salida/marketter-como-funciona-portada.jpg
// (con «python3 -m http.server 8765» corriendo en hf/)
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("http://localhost:8765/index.html?portada=1", { waitUntil: "load" });
  await p.waitForFunction(() => document.title === "listo", null, { timeout: 60000 });
  await p.screenshot({ path: process.argv[2], type: "jpeg", quality: 92 });
  await b.close();
})();
