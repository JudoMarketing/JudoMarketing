# El mapa del sistema de Judo Marketing

Para encontrar algo sin leer todo el repositorio. Se abre solo la fila que
hace falta. Si algo se mueve o nace, se actualiza aquí el mismo día.

## Lo que manda (leer antes de decidir)

| Qué | Dónde |
| --- | --- |
| Las decisiones de Junior (precios, tono, qué no se dice) | `docs/vendito/decisiones.md` |
| Los briefs de cada pieza, con su feedback y versión | `docs/vendito/briefs/` |
| Las ideas semanales para promover Judo (las manda la tarea de los martes) | `docs/vendito/ideas-semanales.md` |
| Los precios (única fuente) | `src/content/pricing.json` |
| Las reglas de la casa y los errores que no se repiten | `docs/CEREBRO.md` (sección 10 antes de tocar git, Vercel, claves o videos) |
| Lo que aportan otros proyectos al cerebro (bandeja; se cura en CEREBRO) | `docs/CEREBRO-APORTES.md` |
| La estrategia y la meta de $10,000 al mes | `docs/ESTRATEGIA.md` |
| La marca de Judo (colores, letra) | `docs/BRAND.md`; los logos originales, solo en `assets/brand/` |
| A quién se le pide cada cambio (qué chat, qué repo) | `docs/QUIEN-HACE-QUE.md` |

## El contenido de marketing

| Qué | Dónde |
| --- | --- |
| La Biblioteca Judo (todo lo terminado, los pedidos de Junior) | Artifact `https://claude.ai/artifact/4KiYxCkFTvDfuuQayTYJYr`; cómo se sube, `docs/BIBLIOTECA.md` |
| El chat de videos (desde el 22 dic 2026 los videos y pedidos de la Biblioteca van en un chat aparte) | `docs/vendito/estudio-de-videos.md` |
| Los videos (cada uno en su carpeta, con `armar.py`) | `scripts/video/` (`judo-phone-off-en` es «Count your yeses») |
| Los carruseles | `scripts/carrusel/` |
| La fábrica de videos | skill `judo-video-vertical` (`.claude/skills/`) |
| La fábrica de carruseles | skill `judo-carrusel` |
| Lo compartido entre las dos skills (reglas, nichos, marcas) | `scripts/skills/compartido/`; se copia con `python3 scripts/skills/empacar.py` |

## El sitio judomarketing.net (producción: rama `master`, Vercel)

| Qué | Dónde |
| --- | --- |
| Qué es el repo, las ramas y cómo se publica | `README.md` («Ramas del repositorio» y «Deploy») |
| Textos en español e inglés | `messages/es.json`, `messages/en.json` |
| Páginas | `src/app/[locale]/` (servicios, diagnóstico, pago, salud mental, showcase) |
| El cobro con Stripe | `src/app/api/checkout/route.ts` |
| Un enlace para que el cliente lea y firme todo (política, contrato, acceso y datos, BAA): `judomarketing.net/firmar` y el portal, pestaña Documentos | `docs/FIRMAR.md`; textos en `src/content/firmar.ts` |
| El Plan Citas (diseño $0, $60/mes): página `/es/citas`, cuestionario, Stripe, aprobación, pestaña Citas del portal | `docs/CITAS.md`; textos en `src/content/citas.ts` |
| Los contratos que salen del portal | `src/content/documentos.ts` |
| La política de servicio | `src/content/service-policy.ts` (maestro); el PDF, `public/legal/Service_Policy_and_Terms.pdf`; cómo se cambia, `docs/legal/README.md` |
| El consentimiento de SMS de los clientes (casilla, /sms, dónde se guarda) | `docs/SMS-CONSENTIMIENTO.md`; el texto exacto, `src/lib/consentimiento-sms.ts` |
| El chatbot del sitio | `src/content/chatbot.ts` |
| SEO, sitemap, JSON-LD | `src/lib/seo.ts`, `src/app/sitemap.ts`, `src/components/JsonLd.tsx`; las palabras clave y el estado de cada sitio, `docs/BUSCADORES.md` |
| La prospección por correo | `docs/LEADS.md`, `src/lib/leads.ts`, `scripts/leads/` |
| El plan para salir en Google y Bing (tareas de Vendito y de Junior, textos de fichas y reseñas) | `docs/PLAN-BUSCADORES.md` |
| Las auditorías semanales del sitio | `docs/AUDITORIA-RUTINA.md`, `docs/auditorias/` |
| La auditoría de presencia para un cliente (PDF: website y fuera del website) | skill `judo-auditoria`, método en `docs/AUDITORIA-CLIENTES.md`, scripts en `scripts/auditoria/presencia/` |
| El PDF de ejemplo del diagnóstico de $99 («Your Business», marcado SAMPLE) | `public/muestras/`, se arma con `bash scripts/auditoria/presencia/muestra/armar.sh` (datos inventados en `muestra/en` y `muestra/es`) |
| Revisores de piezas (agentes) | `.claude/agents/`: `auditor-video` (cuadros, zonas, páginas reales, movimiento), `auditor-audio` (volumen, voz tapada, pausas, cada clic en su cuadro y en el golpe), `auditor-final` (el último filtro: publicar o no publicar), `auditor-viral` (guion antes de producir), `auditor-adictivo` (si engancha a quien no es el cliente, y el plan de movimiento), `cliente-esceptico` (la prueba del humano), `director-visual` (la idea, el look y la venta; cuando una pieza «no está bien») |

## Pruebas que se corren antes de entregar

| Prueba | Comando |
| --- | --- |
| Teléfono (390 y 360 px, zoom, desborde) | `node scripts/auditoria/movil.mjs <sitio>` |
| Buscadores e IA | `node scripts/auditoria/buscadores.mjs <sitio>` |
| Firma «Site built by Judo Marketing» | `node scripts/auditoria/firma.mjs` |
| Textos de un video o carrusel | `node revisar.mjs` en su carpeta |
| La voz de un video contra sus escenas | `python3 calzar-voz.py voz.json --guion` y `python3 ../borrador-voz.py voz.json` |
| Un video con escenas de Junior a cámara (guía para grabar y cómo se montan) | `scripts/video/judo-detras-pantalla-en/guion-camara.md` y `docs/BIBLIOTECA.md`, «Las tomas de Junior a cámara» |
| El guion de ElevenLabs por clips (tabla con segundo, largo y archivo) | `python3 guion-clips.py voz.json` (en `scripts/video/judo-phone-off-en/`; se copia a la carpeta del video nuevo) |

## Herramientas que no están en el repo

- **Vercel:** proyecto `judo-marketing` (equipo `judomarketing`). El build
  restaura su caché: si una página nueva sale sin estilos, se cambia la
  «Versión del caché de build» de `next.config.ts`.
- **Stripe:** cobra el sitio (planes, pago anual, diagnóstico).
- **ElevenLabs:** la voz clonada de Junior. Se genera desde su cuenta; Vendito
  le da el guion por clips.
- **Meta (Facebook e Instagram):** donde corren los anuncios de los clientes.
