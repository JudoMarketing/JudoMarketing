# Behind the screen 3D (inglés, vertical)

Video 3D hecho con HyperFrames (local) y Three.js. Junior lo pidió el 2 dic
2026: rehacer «Behind the screen» en 3D, en inglés, solo vertical, con su voz
«Junior English» de ElevenLabs y sin teléfono en el cierre.

| Archivo | Qué es |
| --- | --- |
| `guion.md` | El guion en inglés por escenas y lo que se cambió |
| `direccion-de-arte.md` | La guía de calidad 3D (luz, cámara, materiales, ritmo) |
| `hf/index.html` | La composición: lienzo 3D, subtítulos, fichas y cierre |
| `hf/assets/js/` | `kit.js` (muñecos y utilería), `esc-*.js` (escenas), `ambientes.js`, `escenas.js` (orden y cortes), `main.js` (motor y efectos) |
| `subtitulos.py` | Calcula los tiempos de los subtítulos con las pausas de la voz |
| `fuente3d.py` | Pasa Poppins Bold a texto 3D |
| `mezcla.py` | Voz, música y efectos en su segundo, a -14 LUFS |

Comandos (desde `hf/`, con `hyperframes@0.10.7`):

```bash
npx --yes hyperframes@0.10.7 snapshot --at 1,20,40   # cuadros para revisar
npx --yes hyperframes@0.10.7 lint
npx --yes hyperframes@0.10.7 render --workers 3 -o salida.mp4
npx --yes hyperframes@0.10.7 render --start 34.6 --end 45.4 -o tramo.mp4  # solo un tramo
```

El render tarda: con GPU por software va a unos 2 a 4 s por cuadro (88 s son
2,649 cuadros). Se deja corriendo en segundo plano.
