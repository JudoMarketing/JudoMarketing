# Así funciona Marketter (español, horizontal y vertical)

Video explicativo de unos 4 minutos para marketter.app, para la sección
«Cómo funciona». El encargo llegó desde la sesión «Marketter BOT!» y Junior lo
confirmó el 2 dic 2026: «sí, hazlo con la voz Junior v2. Haz todo como te
llegó el prompt, no cuestiones». Las cifras, el guion y las reglas son las del
encargo, sin cambios.

| Archivo | Qué es |
| --- | --- |
| `voz-escenas.json` | El guion de cada escena: lo que se ve en subtítulos (`sub`) y lo que lee ElevenLabs (`tts`, con «TP uno» en vez de «TP1») |
| `voz-revisar.py` | Revisa cada toma con Whisper en español y mide sus silencios |
| `tiempos.py` | Elige la toma de cada escena, alarga pausas (nunca acelera la voz), saca el tiempo de cada palabra, arma la línea de tiempo y escribe `hf/assets/js/datos.js` y `salida/marketter-como-funciona.vtt` |
| `composiciones.py` | Escribe `hf/index.html` (1920×1080) y, con una carpeta, la vertical (1080×1920) |
| `hf/assets/js/base.js` | Lienzo, colores, textos, iconos, logo, fondo con profundidad y tarjetas de cristal |
| `hf/assets/js/velas.js` | El gráfico de velas, los casos A, B y C y la tarjeta «Tu cuenta» |
| `hf/assets/js/escenas.js` | Las 11 escenas, los subtítulos y los momentos de los sonidos |
| `cuadros.cjs` | Cuadros de revisión sin renderizar (`node cuadros.cjs h|v carpeta 10 20.5 …`) |
| `eventos.cjs` | Saca los momentos de los efectos a `eventos.json` |
| `mezcla.py` | Voz por escenas, música propia y efectos, a −16 LUFS |
| `armar.py` | Une render y mezcla, comprime a 50 MB como máximo y saca la portada |

La voz es «Junior v2» de ElevenLabs (eleven_multilingual_v2, español,
estabilidad 0,8, estilo 0, velocidad 0,95), un clip por escena, dos tomas. La
voz no va al repositorio (`hf/assets/audio/` está en `.gitignore`): las tomas
quedan en el flujo de ElevenLabs y el video en la Biblioteca.

El gráfico tiene el eje cortado entre 88,5 y 98,6 (donde solo está el SL)
para que las velas se vean grandes; el corte se ve con una doble raya.

Pasos:

```bash
python3.13 tiempos.py
python3.13 composiciones.py /ruta/a/hf-vertical
(cd hf && python3 -m http.server 8765 &)          # para cuadros.cjs y eventos.cjs
node eventos.cjs && python3.13 mezcla.py
(cd hf && npx --yes hyperframes@0.10.7 render --workers 4 -o h.mp4)
(cd /ruta/a/hf-vertical && npx --yes hyperframes@0.10.7 render --workers 4 -o v.mp4)
python3.13 armar.py h.mp4 v.mp4 salida/
```
