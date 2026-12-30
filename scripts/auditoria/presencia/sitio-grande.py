#!/usr/bin/env python3
"""Recorre el sitemap de un sitio grande (WordPress con cientos de páginas) y
busca lo que rastrear.mjs no alcanza a ver: páginas de prueba publicadas, texto
de relleno, descripciones y H1. Nació con una clínica (30 dic 2026): 650 direcciones,
y entre ellas una plantilla de ventanas y un «testimonios-prueba».

  python3 scripts/auditoria/presencia/sitio-grande.py https://dominio.com <carpeta> [segundos]

Guarda cada página en <carpeta>/pag. Si se acaba el tiempo (55 s por defecto),
se corre otra vez y sigue donde quedó. No lo corras a la vez que Lighthouse:
carga el servidor del cliente y la velocidad sale peor de lo que es.
"""
import collections, hashlib, html, json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ORIGEN, CARPETA = sys.argv[1].rstrip("/"), sys.argv[2]
LIMITE = time.time() + float(sys.argv[3] if len(sys.argv) > 3 else 55)
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36"
DIR = os.path.join(CARPETA, "pag"); os.makedirs(DIR, exist_ok=True)

def baja(u):
    try: return subprocess.run(["curl", "-sL", "-m", "25", "-A", UA, "--", u], capture_output=True).stdout.decode("utf8", "ignore")
    except Exception: return ""

def locs(u, nivel=0):
    v = [html.unescape(x) for x in re.findall(r"<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>", baja(u))]
    out = []
    for x in v:
        out += locs(x, nivel + 1) if re.search(r"\.xml(\?|$)", x) and nivel < 2 else [x]
    return out

lista = os.path.join(CARPETA, "sitemap-urls.json")
if os.path.exists(lista): urls = json.load(open(lista))
else:
    urls = [u for u in dict.fromkeys(locs(ORIGEN + "/sitemap.xml")) if u.startswith("http") and not re.search(r"\.(jpe?g|png|webp|gif|pdf)$", u)]
    json.dump(urls, open(lista, "w"))
archivo = lambda u: os.path.join(DIR, hashlib.sha1(u.encode()).hexdigest()[:16] + ".html")

def una(u):
    if os.path.exists(archivo(u)) or time.time() > LIMITE: return
    b = baja(u)
    if b: open(archivo(u), "w").write(b)

with ThreadPoolExecutor(4) as ex: list(ex.map(una, urls))

SOSPECHA = re.compile(r"/(about|portfolio|faqs?|sample-page|hello-world|elements|pricing|services|home-\d|[^/]*(prueba|test-page|demo|copia|borrador|plantilla|elementor-hf)[^/]*)(/|$)", re.I)
RELLENO = re.compile(r"lorem (ipsum|fistrum)|click edit button to change this text|nam nec tellus a odio", re.I)
filas = []
for u in urls:
    if not os.path.exists(archivo(u)): continue
    b = open(archivo(u), errors="ignore").read()
    t = re.search(r"<title[^>]*>(.*?)</title>", b, re.S)
    imgs = re.findall(r"<img[^>]+>", b)
    filas.append({"url": u, "titulo": html.unescape(t[1].strip()) if t else "", "descripcion": bool(re.search(r"<meta[^>]+name=.description", b)),
                  "h1": len(re.findall(r"<h1", b)), "relleno": bool(RELLENO.search(b)), "sospechosa": bool(SOSPECHA.search(u)),
                  "canonica": 'rel="canonical"' in b, "jsonld": "ld+json" in b, "imagenes": len(imgs), "sin_alt": sum(1 for i in imgs if not re.search(r'alt="[^"]+"', i))})
json.dump(filas, open(os.path.join(CARPETA, "sitio-grande.json"), "w"), ensure_ascii=False, indent=1)
n = len(filas); s = lambda k: sum(1 for f in filas if f[k])
print(f"{n} de {len(urls)} páginas bajadas" + ("" if n == len(urls) else " · córrelo otra vez para seguir"))
print(f"con descripción {s('descripcion')} · con JSON-LD {s('jsonld')} · con canónica {s('canonica')} · sin un H1 exacto {sum(1 for f in filas if f['h1'] != 1)}")
print(f"imágenes sin texto alternativo {sum(f['sin_alt'] for f in filas)} de {sum(f['imagenes'] for f in filas)}")
rep = [(t, c) for t, c in collections.Counter(f["titulo"] for f in filas).most_common() if c > 1]
print(f"títulos repetidos {len(rep)}")
for f in filas:
    if f["relleno"] or f["sospechosa"]: print("  REVISAR", f["url"], "(texto de relleno)" if f["relleno"] else "(nombre de prueba)")
