// Cuadros sueltos del video sin renderizarlo: node fotos.cjs <carpeta> 1.2 5 20.4 ...
// (con «python3 -m http.server 8791» corriendo en hf/)
const { chromium } = require("playwright");
(async () => {
  const [dir, ...ts] = process.argv.slice(2);
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  await p.goto("http://localhost:8791/index.html?t=0", { waitUntil: "load" });
  await p.waitForFunction(() => document.title === "listo", null, { timeout: 600000 });
  for (const t of ts.map(Number)) {
    await p.evaluate((t) => { window.__timelines.main.time(t); window.dispatchEvent(new CustomEvent("hf-seek", { detail: { time: t } })); }, t);
    await p.screenshot({ path: `${dir}/t${String(t.toFixed(2)).padStart(6, "0")}.jpg`, type: "jpeg", quality: 85 });
    console.log(t);
  }
  await b.close();
})();
