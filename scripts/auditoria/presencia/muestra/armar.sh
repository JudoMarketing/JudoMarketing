#!/usr/bin/env bash
# El PDF de ejemplo del diagnóstico de $99 (Junior, 21 dic 2026): «Your
# Business», un negocio ficticio con todo lo que medimos, marcado SAMPLE. Se
# descarga desde /diagnostic antes de pagar.
#
#   bash scripts/auditoria/presencia/muestra/armar.sh     (desde la raíz del repo)
#
# Todo es inventado: no se mide ningún sitio real. Los datos están en en/ y es/
# (datos.json y fuera.json, el formato de la cabecera de armar.py); las
# capturas salen de sitio.html. Escribe public/muestras/diagnostico-ejemplo-en.pdf
# y public/muestras/diagnostico-ejemplo-es.pdf.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
AQUI=scripts/auditoria/presencia/muestra
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p public/muestras

for L in ${IDIOMAS:-en es}; do
  cp -r "$AQUI/$L" "$TMP/$L"
  node --input-type=module -e '
    import { createRequire } from "node:module";
    const { chromium } = createRequire(process.cwd() + "/")("playwright");
    const [sitio, carpeta, lang] = process.argv.slice(1);
    const url = "file://" + sitio + (lang === "es" ? "?lang=es" : "");
    const b = await chromium.launch();
    const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await d.goto(url); await d.screenshot({ path: carpeta + "/home-desk.jpg", type: "jpeg", quality: 72 });
    const t = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
    await t.goto(url); await t.screenshot({ path: carpeta + "/home-tel.jpg", type: "jpeg", quality: 72 });
    await b.close();
  ' "$PWD/$AQUI/sitio.html" "$TMP/$L" "$L"
  if [ "$L" = en ]; then PARA="Prepared for Your Business (a fictitious example)"; else PARA="Preparado para Your Business (un ejemplo ficticio)"; fi
  python3 scripts/auditoria/presencia/armar.py "$TMP/$L" "$L" "Your Business" "yourbusiness.example" "$PARA" "public/muestras/diagnostico-ejemplo-$L.pdf"
done
ls -la public/muestras
