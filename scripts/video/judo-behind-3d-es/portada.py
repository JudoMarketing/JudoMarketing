"""Portada del video: un cuadro limpio (sin subtítulo) con un título propio.

El auditor (5 dic) marcó que la portada era un cuadro del video con el subtítulo
cortado a media frase. Ahora sale de la vista previa (Junior saluda en el segundo 14.2 de la escena,
con el logo de Judo detrás) y lleva el título en una pastilla.

Uso (con el servidor de vista previa corriendo en hf/, puerto 8791):
    python3 portada.py <salida.jpg>
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from reloj import es

AQUI = Path(__file__).resolve().parent
FUENTE = AQUI / "hf" / "assets" / "fonts" / "Poppins-Bold.ttf"
URL = "http://localhost:8791/index.html?solo=cuarto&t=%.2f" % es(14.2)
TITULO = "¿Quién está<br>detrás de la pantalla?"
# Foto con Playwright: espera a que la página ponga document.title = "listo".
FOTO = """
const { chromium } = require("playwright");
(async () => {
  const [url, out] = process.argv.slice(1);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(url, { waitUntil: "load" });
  await p.waitForFunction(() => document.title === "listo", null, { timeout: 180000 });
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
html, body {{ margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0b0a14; }}
img {{ position: absolute; inset: 0; width: 1080px; height: 1920px; }}
/* Auditor v12: la píldora llegaba a x=1018 y tocaba la franja de botones de
   la derecha. Letra de 56 px y centrada en x=490: queda entre 80 y 900. */
.t {{ position: absolute; left: 490px; top: 1270px; transform: translateX(-50%); white-space: nowrap; text-align: center; line-height: 1.18;
  font: 700 56px P; color: #fff; padding: 26px 46px; border-radius: 56px;
  background: linear-gradient(135deg, #7b2dff, #a855f7);
  box-shadow: 0 18px 50px rgba(123, 45, 255, .55), inset 0 2px 0 rgba(255, 255, 255, .35); }}
</style><img src="{base.as_uri()}"><div class="t">{TITULO}</div>
<script>Promise.all([document.fonts.ready, document.images[0].decode()]).then(() => document.title = "listo");</script>""")
        png = Path(tmp) / "portada.png"
        foto(html.as_uri(), png)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-q:v", "2", str(salida)], check=True)
    print(salida)


if __name__ == "__main__":
    main()
