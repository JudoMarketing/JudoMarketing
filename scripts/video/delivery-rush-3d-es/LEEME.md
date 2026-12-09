# Delivery Rush Florida 3D (español, vertical)

Video 3D para deliveryrushflorida.com, pedido por Junior el 9 dic 2026: su
texto, con su voz «Junior v2» de ElevenLabs y el método de «Behind the Screen
3D» (`.claude/skills/judo-video-vertical/references/video-3d.md`), con el
auditor hasta «se puede entregar». 1080 × 1920, 86.7 s.

| Archivo | Qué es |
| --- | --- |
| `guion.md` | El guion por escenas, los ganchos y lo que se cambió del texto |
| `voz-escenas.md` | La voz por escena (toma, segundo en que entra) |
| `voz-palabras-eleven.json` | Toma elegida y tiempos por palabra de ElevenLabs |
| `voz-elevenlabs.json`, `sfx-elevenlabs.json` | Flujo y sesiones de ElevenLabs para volver a bajar voz, música y efectos |
| `voz.py` | Recorta y nivela las tomas, las pone en su segundo y escribe `tiempos.json` |
| `subtitulos.py` | Subtítulos por palabra a `hf/assets/js/subs.js` |
| `mezcla.py` | Voz, música y efectos en su segundo (`--sin-voz`: la cama) |
| `armar.py` | MP4 final, versión de la Biblioteca (menos de 20 MB) y portada |
| `portada.py` | Portada desde la vista previa, con título |
| `revisar-subs.cjs` | Subtítulos dobles o vacíos cuadro por cuadro (los dos en 0) |
| `hf/index.html` | La composición: lienzo 3D, subtítulos y tarjeta de cierre |
| `hf/assets/js/` | `drf-kit.js` (utilería de Delivery Rush), `esc-*.js` (escenas), `escenas.js` (orden y cortes), `kit.js`, `main.js` |

La voz, las tomas y la mezcla con voz no van a git (repo público): se guardan
en la Biblioteca. La música y los efectos son nuevos (ElevenLabs, 9 dic), no
los de Behind.

```bash
python3 voz.py && python3 subtitulos.py && python3 mezcla.py && python3 mezcla.py --sin-voz
cd hf && python3 -m http.server 8790          # vista previa: index.html?solo=<escena>&t=<s>
npx --yes hyperframes@0.10.7 render --workers 3 -o renders/v1.mp4   # ~90 min, sin el servidor
cd .. && python3 armar.py hf/renders/v1.mp4 salida/
```
