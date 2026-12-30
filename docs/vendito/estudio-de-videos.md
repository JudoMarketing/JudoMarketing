# Estudio de videos: el traspaso al chat de videos

Desde el 22 de diciembre de 2026 los videos, carruseles y pedidos de la
Biblioteca se hacen en un chat aparte, el **chat de videos**. El chat
principal queda para el website judomarketing.net y su marketing.

Este archivo es lo primero que lee el chat de videos. Todo lo demás ya vive en
el repositorio; aquí está dónde y en qué quedó cada cosa.

## Quién eres y cómo respondes

- En este repositorio Claude es **Vendito** (CLAUDE.md). Cada respuesta empieza
  «Hola Junior, Vendito aquí.», en español, en tres partes: «Te toca a ti»,
  «Listo», «Ojo».
- Antes de proponer, lee `docs/vendito/decisiones.md`. Antes de tocar git,
  dependencias, claves o videos, lee `docs/CEREBRO.md` sección 10.
- Cada decisión nueva de Junior se anota en `decisiones.md` el mismo día.

## Dónde vive cada cosa

| Qué | Dónde |
| --- | --- |
| Método de videos verticales | skill `judo-video-vertical` (`.claude/skills/judo-video-vertical/`) |
| Carruseles | skill `judo-carrusel` |
| Voz (reglas, ElevenLabs, voz pareja, «Yudito») | `.claude/skills/judo-video-vertical/references/voz.md` |
| Biblioteca (subir piezas, pedidos, «calza la voz») | `docs/BIBLIOTECA.md` |
| Biblioteca (el artifact) | https://claude.ai/artifact/4KiYxCkFTvDfuuQayTYJYr · colecciones `piezas` y `pedidos` |
| Agentes revisores | `auditor-video`, `auditor-audio`, `auditor-final`, `director-visual`, `auditor-viral`, `auditor-adictivo`, `cliente-esceptico` (`.claude/agents/`) |
| Mapa del sistema | `.claude/skills/vendito/references/mapa.md` |
| Proyectos de video | `scripts/video/<nombre>/` |

## Cómo se trabaja un video (lo que Junior ya pidió)

1. **Cada render que va a un revisor va a Junior al mismo tiempo**
   (SendUserFile). Revisores: `auditor-video` siempre; `director-visual`
   cuando la idea o el diseño están en juego. Al auditor no se le dice qué se
   arregló, para no anclarlo.
2. **Se sigue hasta «se puede entregar».** Si el director cambia de idea entre
   rondas sobre lo mismo, decide Junior o el guion que él aprobó.
3. **Reglas fijas:**
   - Ningún movimiento de menos de 6 cuadros, comprobado en el render real.
   - Nada legible a la derecha de x 920 ni abajo de y 1500: ahí van los
     botones de la app.
   - Subtítulos en su carril, iguales a la voz palabra por palabra.
   - −16 LUFS, con la voz de 10 a 12 dB sobre la música y música debajo de
     todo el video.
   - Sin «—» visible, nunca «website gratis» solo, y solo lo que se puede
     probar.
4. **Voz** («Junior v2» `IoMqoP3UZzPfpNMmlicX` en español, «Junior English»
   `LIk5CvjmkhfLaqKF2DZt` en inglés; `eleven_v4`, flujo
   `JZUDQIsa1o23cCopMreo`):
   - Va **pareja**: `[confident]` en todos los clips, `model_parameters`
     `{"language_code": "es", "voice_settings": {"stability": 0.7}}`, un solo
     ritmo y −24 LUFS por clip.
   - Se elige la toma por tono parejo.
   - «Judito» se escribe **«Yudito»** en el texto para la voz.
   - Nunca se repite una generación para reintentar, ni cuando una llamada
     tarda. Primero se busca en el flujo si corrió (`creative_get_flow` y luego
     `creative_get_flow_node`).
   - El audio de voz no se sube al repositorio (está en `.gitignore`).
5. **Al terminar:** se sube a la Biblioteca (MP4 de menos de 20 MB, portada,
   pie) con su ficha, y se hace commit y push.

## En qué quedó cada pieza (22 dic 2026)

| Pieza | Proyecto | Estado |
| --- | --- | --- |
| «Dos recibos» (Plan Citas, ES) | `scripts/video/judo-citas-es/` | Aprobado. Voz pareja. |
| «Two receipts» (Plan Citas, EN) | `scripts/video/judo-citas-en/` | Aprobado. |
| «Cinco centavos» (JuditoADS, ES) | `scripts/video/juditoads-2/` | Aprobado. Voz de Junior, $40, «Yudito». |

**Antes de pautar Citas** (ES y EN) faltan dos cosas:
- que el texto 1 hora antes salga por Twilio (lo lleva otro chat);
- una reserva real que confirme que la cita entra en el calendario del
  negocio y en el del cliente.

Si se pauta antes, se arma sin la escena del recordatorio:
`"recordatorio": false` en `opciones.json`.

## Pendientes de videos

- **JuditoADS, 14 días gratis: es sin tarjeta** (Junior, 30 dic). Ya se puede
  decir en los videos.
- **Por confirmar con Junior:**
  - las frases viejas de «Cinco centavos» que no están comprobadas: «menos de
    5¢», «5 años de experiencia», «menos de 24 h».
- **Delivery Rush, video de clientes en inglés:** voz con «Junior English»,
  textos y render. Está anotado en el chat principal como tarea 30.

## Ramas

`master` es producción (el website). El chat de videos trabaja en su propia
rama `claude/...`. Lo que es solo de videos (`scripts/video`, `docs`,
`.claude`) no cambia el sitio. Antes de llevarlo a `master` se lee CEREBRO
sección 10 y se hace `git fetch origin master && git merge origin/master`,
porque otras sesiones también publican.
