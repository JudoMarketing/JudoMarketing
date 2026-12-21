#!/usr/bin/env python3
"""Portada de «Judo Marketing: plan Citas»: un cuadro limpio (sin subtítulos) con el gancho.

Sale del chat de la escena 1 (las tres burbujas en «Visto»), con el gancho
«10 PM. Persiguiendo clientes.» bajado al recorte 4:5 del perfil (y 285 a 1635)
una placa con la oferta (diseño $0 + hosting $60/mes, nunca el $0 solo) y,
debajo, la marca (logo, «Judo Marketing» y la dirección; v2, auditoría).
v4 (auditoría de la v3): todo el bloque de la marca queda arriba de y=1500 y
el logo va grande sobre el mismo brillo morado del cierre (chico se leía como
otro logo, rayado en blanco y negro).
Levanta su propio servidor de hf/ y busca el segundo en eventos.json.

    python3 portada.py <salida.jpg>
"""
import json, socket, subprocess, sys, tempfile, time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
LANG = (AQUI / "idioma.txt").read_text().strip()
PLACA = {"es": ("Website de citas", "Diseño $0 · hosting $60/mes", "Judo Marketing", "judomarketing.net/citas"),
         "en": ("Booking website", "Design $0 · hosting $60/mo", "Judo Marketing", "judomarketing.net/booking-site")}[LANG]
FOTO = """
const { chromium } = require("playwright");
(async () => {
  const [url, out, t, p1, p2, p3, p4] = process.argv.slice(1);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => console.log("LOG", m.text()));
  await p.goto(url, { waitUntil: "load" });
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(500);
  await p.evaluate(() => document.fonts.ready.then(() => 1));
  await p.evaluate((t) => { window.__timelines.main.seek(t, false); }, parseFloat(t));
  await p.addStyleTag({ content: `#caps { display: none !important; }
    .chat-cab, .hsep { display: none !important; }
    .gancho { top: 310px !important; } .burbujas { top: 590px !important; }
    .placa-p { position: absolute; left: 80px; right: 80px; top: 1040px; z-index: 300; text-align: center; padding: 30px 40px; border-radius: 44px;
      background: linear-gradient(135deg, #7b2dff, #a855f7); color: #fff; box-shadow: 0 24px 60px rgba(123,45,255,.45); }
    .placa-p b { display: block; font: 700 64px/1.1 "Poppins"; letter-spacing: -1px; }
    .placa-p span { display: block; font: 700 44px "Inter"; margin-top: 8px; }
    .marca-p { position: absolute; left: 80px; right: 80px; top: 1250px; height: 230px; z-index: 300; display: flex; align-items: center; justify-content: center; gap: 24px; }
    .marca-p .lg { flex: none; width: 260px; height: 230px; display: grid; place-items: center; border-radius: 36px;
      background: radial-gradient(ellipse 70% 70% at 50% 45%, rgba(123,45,255,.65), rgba(123,45,255,0) 75%); }
    .marca-p img { width: 240px; height: auto; }
    .marca-p div { font: 700 44px/1.15 "Poppins"; color: #fff; }
    .marca-p small { display: block; font: 600 34px "Inter"; color: #d8b4fe; }` });
  await p.evaluate(([a, c, m, u]) => { const r = document.getElementById("root");
    const d = document.createElement("div"); d.className = "placa-p"; d.innerHTML = `<b>${a}</b><span>${c}</span>`; r.appendChild(d);
    const k = document.createElement("div"); k.className = "marca-p"; k.innerHTML = `<div class="lg"><img src="assets/img/logo-blanco.png" alt=""></div><div>${m}<small>${u}</small></div>`; r.appendChild(k); }, [p1, p2, p3, p4]);
  await p.waitForTimeout(400);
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
