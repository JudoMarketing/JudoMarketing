# Así funciona Marketter (español, horizontal y vertical)

Video explicativo de unos 5 minutos para marketter.app, para la sección
«Cómo funciona». El encargo llegó desde la sesión «Marketter BOT!» y Junior lo
confirmó el 2 dic 2026: «sí, hazlo con la voz Junior v2. Haz todo como te
llegó el prompt, no cuestiones». Las cifras, el guion y las reglas son las del
encargo, sin cambios.

**Versión 2 (3 dic 2026), pedida por Junior:** empieza en la presentación de
Marketter (sin voz; se quitó «Si llegaste hasta aquí»), la voz se rehízo con
eleven_v4 para que no suene robotizada, la escena 09b muestra un mes con el
promedio (15 entradas por semana, +50 % a +150 % del margen: $75 a $225 por
semana, × 4 = $300 a $900 al mes, menos $100 de membresía) y que una semana
promedio ya paga la membresía del mes, y la
escena 10 explica la disciplina con el «Ejemplo D»: va en contra al entrar,
se recupera, roza el SL, sube al TP2 y vuelve, en hasta 4 días. En el grupo
de WhatsApp el mensaje lo firma «Marketter». La mano que pulsa es el emoji
«dedo índice» de Microsoft Fluent Emoji (licencia MIT, `hf/assets/img/mano.webp`).

| Archivo | Qué es |
| --- | --- |
| `voz-escenas.json` | El guion de cada escena: lo que se ve en subtítulos (`sub`) y lo que lee ElevenLabs (`tts`, con «TP uno» en vez de «TP1») |
| `voz-elevenlabs.json` | El flujo y las sesiones de ElevenLabs de la versión 2, para volver a bajar las tomas |
| `voz-revisar.py` | Revisa cada toma con Whisper en español y mide sus silencios |
| `tiempos.py` | Elige la toma de cada escena, toma el tiempo de cada palabra de ElevenLabs (`tomas/NN-x.palabras.json`), arma la línea de tiempo y escribe `hf/assets/js/datos.js`, `salida/marketter-como-funciona.vtt` y el guion con sus tiempos |
| `composiciones.py` | Escribe `hf/index.html` (1920×1080) y, con una carpeta, la vertical (1080×1920) |
| `hf/assets/js/base.js` | Lienzo, colores, textos, iconos, logo, fondo con profundidad y tarjetas de cristal |
| `hf/assets/js/velas.js` | El gráfico de velas, los casos A, B, C y D y la tarjeta «Tu cuenta» |
| `hf/assets/js/escenas.js` | Las 12 escenas (01 a 11 y 09b), los subtítulos y los momentos de los sonidos |
| `cuadros.cjs` | Cuadros de revisión sin renderizar (`node cuadros.cjs h|v carpeta 10 20.5 …`) |
| `eventos.cjs` | Saca los momentos de los efectos a `eventos.json` |
| `mezcla.py` | Voz por escenas, música propia y efectos, a −16 LUFS |
| `armar.py` | Une render y mezcla, comprime a 50 MB como máximo y saca la portada |

La voz es «Junior v2» de ElevenLabs (eleven_v4, español, con la etiqueta
[calm] y sin dos puntos, que cortaban la frase), un clip por escena, dos
tomas. Las pausas son las de la voz: no se corta ni se alarga nada. La
voz no va al repositorio (`hf/assets/audio/` está en `.gitignore`): las tomas
quedan en el flujo de ElevenLabs y el video en la Biblioteca.

El gráfico tiene el eje cortado entre 88,5 y 98,6 (donde solo está el SL)
para que las velas se vean grandes; el corte se ve con una doble raya. El
caso D va sin corte (pasa casi todo el tiempo cerca del SL) y marca los días
abajo.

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
