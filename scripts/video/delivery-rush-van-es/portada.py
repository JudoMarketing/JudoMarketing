"""Portada del video: un cuadro limpio (sin subtítulo) con un título propio.

El auditor (5 dic) marcó que la portada era un cuadro del video con el subtítulo
cortado a media frase. Sale de la vista previa (las tres vanes con el paquete de Rosa, sin titulares) y lleva el título en una pastilla.

Uso (con el servidor de vista previa corriendo en hf/, puerto 8790):
    python3 portada.py <salida.jpg>
"""
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
FUENTE = AQUI / "hf" / "assets" / "fonts" / "Poppins-Bold.ttf"
URL = "http://localhost:8790/index.html?solo=vanes&t=7.35"  # dentro de la escena «vanes» (cortes.js): fuera de ella sale negro
TITULO = "¿Paquete grande? Va en van."
BAJADA = "Desde $6 la milla · Miami"
LOGO = AQUI / "hf" / "assets" / "img" / "logo-drf-alfa.png"
# Acercamiento sobre el ninja (auditor DRC v1: piso vacío abajo).
ZOOM = 1.0
ORIGEN = "0px 900px"
# Foto con Playwright: espera a que la página ponga document.title = "listo".
FOTO = """
const { chromium } = require("playwright");
(async () => {
  const [url, out] = process.argv.slice(1);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(url, { waitUntil: "load" });
  // Portada con un solo mensaje: sin los titulares ni subtítulos del video.
  await p.addStyleTag({ content: ".hl, #caps { display: none !important; }" });
  for (let i = 0; i < 180 && (await p.title()) !== "listo"; i++) await p.waitForTimeout(1000);
  await p.screenshot({ path: out });
  await b.close();
})();
"""


def foto(url, out):
    subprocess.run(["node", "-e", FOTO, url, str(out)], check=True)


def main():
    salida = Path(sys.argv[1])
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp) / "base.png"
        foto(URL, base)
        # Pastilla con el estilo del llamado del cierre, a la altura de las
        # rodillas (y≈1290–1430): fuera de la zona de la app y dentro del
        # recorte 4:5 de la cuadrícula del perfil.
        html = Path(tmp) / "portada.html"
        html.write_text(f"""<!doctype html><meta charset="utf-8"><style>
@font-face {{ font-family: P; src: url("{FUENTE.as_uri()}"); }}
html, body {{ margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0b0b0c; }}
img.base {{ position: absolute; inset: 0; width: 1080px; height: 1920px; }}
/* Auditor v12: la píldora no puede pasar de x=960 (botones de la derecha).
   Auditor DRF v2: centrada en x=540 (queda entre ~170 y ~910), letra casi
   negra sobre el naranja (el blanco no llegaba a 4.5:1) y una línea que dice
   qué hace la marca. */
/* Auditor DRC v1: la píldora tapaba la cara del ninja, no había logo y el
   40 % de abajo era piso vacío. Ahora: el cuadro acercado sobre el ninja, el
   logo arriba y el título debajo de la moto (dentro del recorte 4:5 del
   perfil, y 285 a 1635, y arriba de y 1500). */
img.base {{ transform: scale({ZOOM}); transform-origin: {ORIGEN}; }}
.placa {{ position: absolute; left: 50%; top: 290px; transform: translateX(-50%); padding: 12px 32px 6px; border-radius: 36px;
  background: #111114; box-shadow: 0 18px 50px rgba(0, 0, 0, .45); border: 3px solid rgba(255, 122, 61, .7); }}
.placa img {{ display: block; width: 340px; height: auto; }}
.t {{ position: absolute; left: 540px; top: 500px; transform: translateX(-50%); white-space: nowrap; text-align: center; line-height: 1.15;
  font: 700 50px P; color: #0b0b0c; padding: 24px 46px; border-radius: 999px;
  background: linear-gradient(135deg, #ff7a3d, #e4571f);
  box-shadow: 0 18px 50px rgba(228, 87, 31, .5), inset 0 2px 0 rgba(255, 255, 255, .35); }}
.s {{ position: absolute; left: 540px; top: 1372px; transform: translateX(-50%); white-space: nowrap;
  font: 600 44px P; color: #fff; padding: 14px 32px; border-radius: 999px; background: rgba(11, 11, 12, .82); }}
</style><img class="base" src="{base.as_uri()}"><div class="placa"><img src="{LOGO.as_uri()}"></div><div class="t">{TITULO}</div><div class="s">{BAJADA}</div>
<script>Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]).then(() => document.title = "listo");</script>""")
        png = Path(tmp) / "portada.png"
        foto(html.as_uri(), png)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-q:v", "2", str(salida)], check=True)
    print(salida)


if __name__ == "__main__":
    main()
