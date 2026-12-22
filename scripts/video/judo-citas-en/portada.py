#!/usr/bin/env python3
"""Portada de «Judo Marketing: plan Citas» v7 «Dos recibos»: el gancho con la marca.

v7 (auditoría de la v6): el logo va sobre una placa oscura (#12111d) dentro de la
franja lila, porque el logo plateado se perdía sobre el lila.

Sale del cuadro del gancho cuando el total ya llegó a −$800/mes (titular, el
recibo largo y la cuenta), sin subtítulos, con una placa de la marca: el logo
de Judo Marketing y la oferta (diseño $0 + hosting $60/mes, nunca el $0 solo).
Todo lo importante queda en el recorte 4:5 del perfil (y 285 a 1635) y la
franja morada termina antes de y 1500 (auditoría v5).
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
  await p.goto(url, { waitUntil: "domcontentloaded" });
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(500);
  await p.evaluate(() => document.fonts.ready.then(() => 1));
  await p.evaluate((t) => { window.__timelines.main.seek(t, false); return 1; }, parseFloat(t));
  await p.addStyleTag({ content: `#caps { display: none !important; }
    #tit1 { top: 286px !important; } #cuenta { top: 1010px !important; } #tapa1 { top: 900px !important; height: 1100px !important; }
    .placa-p { position: absolute; left: 70px; width: 940px; top: 1290px; z-index: 300; display: flex; align-items: center; gap: 28px; padding: 22px 30px; border-radius: 40px;
      background: linear-gradient(135deg, #7b2dff, #a855f7); color: #fff; box-shadow: 0 24px 60px rgba(123,45,255,.45); }
    .placa-p .logo-p { flex: none; width: 150px; height: 132px; border-radius: 26px; background: #12111d; display: grid; place-items: center; box-shadow: inset 0 0 0 2px rgba(255,255,255,.12); }
    .placa-p img { width: 118px; }
    .placa-p b { display: block; font: 800 60px/1.05 "PopX"; letter-spacing: -0.03em; }
    .placa-p span { display: block; font: 700 40px "Poppins"; margin-top: 8px; }` });
  await p.evaluate(([a, c]) => { const d = document.createElement("div"); d.className = "placa-p"; d.innerHTML = `<div class="logo-p"><img src="assets/img/logo-blanco.png" alt=""></div><div><b>${a}</b><span>${c}</span></div>`; document.getElementById("root").appendChild(d); }, [p1, p2]);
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
            subprocess.run(["node", "-e", FOTO, f"http://127.0.0.1:{port}/index.html", str(png), str(ev["ochocientos"] + 0.75), *PLACA], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-q:v", "2", str(salida)], check=True)
    finally:
        srv.terminate()
    print(salida)


if __name__ == "__main__":
    main()
