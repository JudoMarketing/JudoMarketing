#!/usr/bin/env python3
"""Portada de «Judo Marketing: plan Citas»: un cuadro limpio (sin subtítulos) con el gancho.

Sale del chat de la escena 1 (las tres burbujas en «Visto»), con el gancho
«10 PM. Persiguiendo clientes.» bajado al recorte 4:5 del perfil (y 285 a 1635)
y una placa con la oferta (diseño $0 + hosting $60/mes, nunca el $0 solo).
Levanta su propio servidor de hf/ y busca el segundo en eventos.json.

    python3 portada.py <salida.jpg>
"""
import json, socket, subprocess, sys, tempfile, time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
LANG = (AQUI / "idioma.txt").read_text().strip()
PLACA = {"es": ("Website de citas", "Diseño $0 · hosting $60/mes"),
         "en": ("Booking website", "Design $0 · hosting $60/mo")}[LANG]
FOTO = """
const { chromium } = require("playwright");
(async () => {
  const [url, out, t, p1, p2] = process.argv.slice(1);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => console.log("LOG", m.text()));
  await p.goto(url, { waitUntil: "load" });
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(500);
  await p.evaluate(() => document.fonts.ready.then(() => 1));
  await p.evaluate((t) => { window.__timelines.main.seek(t, false); }, parseFloat(t));
  await p.addStyleTag({ content: `#caps { display: none !important; }
    .gancho { top: 330px !important; } .burbujas { top: 700px !important; }
    .placa-p { position: absolute; left: 80px; right: 80px; top: 1290px; z-index: 300; text-align: center; padding: 30px 40px; border-radius: 44px;
      background: linear-gradient(135deg, #7b2dff, #a855f7); color: #fff; box-shadow: 0 24px 60px rgba(123,45,255,.45); }
    .placa-p b { display: block; font: 700 64px/1.1 "Poppins"; letter-spacing: -1px; }
    .placa-p span { display: block; font: 700 44px "Inter"; margin-top: 8px; }` });
  await p.evaluate(([a, c]) => { const d = document.createElement("div"); d.className = "placa-p"; d.innerHTML = `<b>${a}</b><span>${c}</span>`; document.getElementById("root").appendChild(d); }, [p1, p2]);
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.screenshot({ path: out });
  await b.close();
})();
"""


def main():
    salida = Path(sys.argv[1])
    ev = json.load(open(AQUI / "eventos.json"))
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=AQUI / "hf", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        with tempfile.TemporaryDirectory() as tmp:
            png = Path(tmp) / "portada.png"
            subprocess.run(["node", "-e", FOTO, f"http://127.0.0.1:{port}/index.html", str(png), str(ev["c2"] - 0.05), *PLACA], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-q:v", "2", str(salida)], check=True)
    finally:
        srv.terminate()
    print(salida)


if __name__ == "__main__":
    main()
