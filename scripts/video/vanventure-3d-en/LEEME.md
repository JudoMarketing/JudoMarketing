# VanVenture MIA 3D (inglés, vertical)

Video 3D para vanventuremia.com, pedido por Junior el 10 dic 2026. Primero un
**borrador visual** (solo imagen, titulares y subtítulos, sin voz ni sonido);
después se mejoran las imágenes y se agregan voz y sonido. 1080 × 1920, 40 s.
Motor copiado de Delivery Rush 3D (que viene de Behind the Screen 3D).

| Archivo | Qué es |
| --- | --- |
| `guion.md` | El guion de Junior por escenas, los datos comprobados, ganchos y pie |
| `revisar-subs.cjs` | Subtítulos dobles o vacíos cuadro por cuadro (los dos en 0) |
| `hf/index.html` | Titulares (calcomanías), subtítulos y tarjeta final en HTML |
| `hf/assets/js/vvm-kit.js` | La van a escala, `sentar`, auto genérico, los diez amigos, el chofer, palmeras; tabla de escala arriba |
| `hf/assets/js/esc-*.js` | Escenas: `esc-gancho` (gancho, van entera, grupo), `esc-rutas` (día, noche, ruta), `esc-precio` (precio, a bordo, nadie maneja, salida) |
| `hf/assets/js/escenas.js` | Orden, segundos y cortes |
| `hf/assets/js/subs.js` | Subtítulos del borrador (a mano, sin voz) |

```bash
cd hf && python3 -m http.server 8791        # vista previa: index.html?solo=<escena>&t=<s>
HYPERFRAMES_RENDER_DETACHED=1 PRODUCER_HEADLESS_SHELL_PATH=/opt/pw-browsers/chromium_headless_shell npx --yes hyperframes@0.10.7 render --workers 3 -o renders/borrador.mp4
```

El logo (`hf/assets/img/logo-vvm.png`) es el del sitio del cliente. La fuente
Fredoka (titulares) es de Google Fonts, licencia OFL.
