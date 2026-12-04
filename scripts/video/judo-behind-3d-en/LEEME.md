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
| `hf/assets/audio/voz-inf/` | Las tomas informativas de eleven_v4 (4 dic): dos por escena, sin emociones (solo en local y en la Biblioteca: la voz no va a git) |
| `voz-v4.py` | Elige la toma de cada escena, recorta silencios y empareja el volumen a medias; escribe `voz-01.mp3` a `voz-13.mp3` |
| `subtitulos.py` | Subtítulos cortados por palabra (`--transcribir` saca los tiempos con Whisper a `voz-palabras.json`) |
| `fuente3d.py` | Pasa Poppins Bold a texto 3D |
| `mezcla.py` | Voz, música y efectos en su segundo, a -16 LUFS (`--sin-voz`: la cama a -20) |
| `armar.py` | Empalma el render con tramos rehechos, le pone la mezcla y saca la versión de la Biblioteca y la portada |

Comandos (desde `hf/`, con `hyperframes@0.10.7`):

```bash
npx --yes hyperframes@0.10.7 snapshot --at 1,20,40   # cuadros para revisar
npx --yes hyperframes@0.10.7 lint
npx --yes hyperframes@0.10.7 render --workers 3 -o salida.mp4
npx --yes hyperframes@0.10.7 render --start 34.6 --end 45.4 -o tramo.mp4  # solo un tramo
```

Cuando cambia la voz: `python3 voz-v4.py && python3 subtitulos.py --transcribir && python3 mezcla.py`,
y después se corren a su palabra los momentos que van con la voz (las fichas de `index.html`,
los engranajes de `esc-b.js`, el plan y las monedas de `esc-d.js`, las insignias de `esc-e.js`).
La regla de la voz (por escenas y con emociones) está en la skill `judo-video-vertical`, `references/voz.md`.

El render tarda: con GPU por software va a unos 2 a 4 s por cuadro (98 s son
2,940 cuadros). Se deja corriendo en segundo plano.
