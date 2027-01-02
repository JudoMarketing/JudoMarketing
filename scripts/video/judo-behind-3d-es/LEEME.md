# Detrás de la pantalla 3D (español, vertical)

La versión en español de «Behind the screen 3D» (`../judo-behind-3d-en`, aprobada
en inglés). Junior la pidió el 2 ene 2027 para el home en español de Judo. Mismas
escenas, mismo orden; cambian la voz (Junior v2), los subtítulos y los textos
dibujados dentro de las escenas.

**Cómo está hecho:** las escenas 3D siguen escritas en los segundos del video en
inglés. `reloj.py` dice en qué segundo del español cae cada palabra y qué segundo
de la escena le toca; `main.js` pinta con ese reloj, y los efectos, las fichas y
el cierre pasan por `es()`. Así no se tocó ni una animación.

| Archivo | Qué es |
| --- | --- |
| `guion.md` | El texto por escena |
| `voz.py` | Elige la toma de cada frase, acorta pausas, -24 LUFS; escribe `voz-NN.mp3` y `voz-palabras.json` |
| `reloj.py` | Los dos relojes (OFFSETS, HUECO, ANCLAS); escribe `hf/assets/js/reloj.js` |
| `subtitulos.py` | Subtítulos por palabra → `hf/assets/js/subs.js` |
| `mezcla.py` | Voz, música y efectos a -16 LUFS |
| `fotos.cjs` | Cuadros sueltos para revisar sin renderizar |
| `render.sh` | El render por tramos de 10 s: si se corta, sigue donde iba |
| `armar.py` | Final, copia de la Biblioteca y portada |

Si cambia la voz: `voz.py` → `reloj.py` (y su duración en `data-duration` de
`hf/index.html`) → `subtitulos.py` → `mezcla.py` → `render.sh` → `armar.py`.
Las tomas de voz no van a git: están en la Biblioteca.
