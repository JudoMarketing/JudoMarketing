// Dibuja las placas de los subtítulos (salida/subs.json, de subtitulos.py) con
// la letra real, Poppins Bold 50 px, y mide cada línea: ninguna pasa de 860 px
// (con el relleno de la placa). Cada placa es una imagen de 1080 x 160 con
// fondo transparente que montar.py pone en y 1340.
// Uso: node placas-subs.mjs   (lo llama subtitulos.py)
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CHROME } from "./navegador.mjs";
const D = dirname(fileURLToPath(import.meta.url));
const P = `${D}/salida`;
const datos = JSON.parse(readFileSync(`${P}/subs.json`, "utf8"));
const PAGINA = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@700&display=block">
<style>
html, body { margin: 0; background: transparent; }
body { width: 1080px; height: 160px; position: relative; overflow: hidden; }
.cap { position: absolute; left: 60px; width: 860px; top: 16px; height: 128px; display: flex; align-items: center; justify-content: center; }
.pl { display: flex; align-items: center; justify-content: center; height: 128px; width: max-content; min-width: 360px; max-width: 860px; padding: 0 32px; box-sizing: border-box; border-radius: 14px; text-align: center;
  background: rgba(18, 17, 29, .86); box-shadow: 0 0 0 2px rgba(185, 140, 255, .5), 0 12px 30px rgba(0, 0, 0, .25);
  color: #fff; font: 700 50px/62px "Poppins"; letter-spacing: -0.5px; }
.pl b { color: #ffc533; font-weight: 700; }
.ln { display: block; white-space: nowrap; }
</style></head><body><div class="cap"><span class="pl"><span id="t"></span></span></div></body></html>`;
rmSync(`${P}/subs`, { recursive: true, force: true }); mkdirSync(`${P}/subs`, { recursive: true });
const b = await chromium.launch({ executablePath: CHROME, args: ["--ignore-certificate-errors"] });
const p = await b.newPage({ viewport: { width: 1080, height: 160 }, ignoreHTTPSErrors: true });
await p.setContent(PAGINA, { waitUntil: "networkidle" });
await p.evaluate(async () => { await document.fonts.load("700 50px Poppins"); await document.fonts.ready; });
if (!(await p.evaluate(() => document.fonts.check("700 50px Poppins")))) { console.error("Poppins no cargó: sin la letra real los anchos no sirven"); process.exit(1); }
const malos = [];
for (const [i, s] of datos.subs.entries()) {
  const html = s.txt.split("|").map((l) => `<span class="ln">${l.replace(/\*([^*]+)\*/g, "<b>$1</b>")}</span>`).join("");
  const ancho = await p.evaluate((h) => { const t = document.getElementById("t"); t.innerHTML = h;
    return Math.max(...[...t.querySelectorAll(".ln")].map((l) => l.getBoundingClientRect().width)) + 64; }, html);
  if (ancho > 860) malos.push(`${s.txt} (${Math.round(ancho)} px)`);
  s.png = `subs/${String(i).padStart(2, "0")}.png`; s.ancho = Math.round(ancho);
  await p.screenshot({ path: `${P}/${s.png}`, omitBackground: true });
}
await b.close();
writeFileSync(`${P}/subs.json`, JSON.stringify(datos, null, 1));
if (malos.length) { console.error("Líneas de más de 860 px: " + malos.join("; ")); process.exit(1); }
