# Auditoría de presencia en línea para clientes (la rutina)

Es la auditoría que Judo Marketing le entrega a un cliente o a un prospecto:
dónde está hoy en Google, Bing, la IA, las redes y los directorios, qué le
falta y el plan para 12 meses. Se hizo así con NV Labs (nov 2026), y el 27 de
noviembre con The Notes (en español) y Delivery Rush Florida (en inglés).
Esta es la versión que sale de esas tres.

**No es** la auditoría semanal de judomarketing.net (`AUDITORIA-RUTINA.md`)
ni el diagnóstico de $99 del website (`/diagnostic`), aunque usa las mismas
herramientas.

## Lo que se entrega

Un PDF de unas 15 páginas, en el idioma del cliente:

- portada con el puntaje de hoy y la meta;
- resumen con lo que más le cuesta;
- las 9 áreas del website;
- búsquedas, capturas, velocidad, SEO técnico, IA y competencia;
- las 10 áreas de fuera del website, revisión por revisión;
- los hallazgos;
- el plan en 3 fases;
- el método.

**Solo diagnóstico y plan** (Junior, 27 nov 2026), salvo que Junior pida la
propuesta en el mismo PDF («Lo aprendido», 30 dic 2026). El precio, si lo hay, va en
la propuesta, que es otro documento. El PDF y los datos del cliente viven en
el scratchpad, nunca en el repositorio: es público. El mismo día que Junior
lo aprueba, el PDF se sube a la Biblioteca (es privada): el scratchpad se
borra cuando se reinicia el contenedor (CEREBRO §10, 9 dic 2026).

En la Biblioteca va con tipo `auditoria` y la serie es el nombre del
cliente. Junior pide cambios desde la ficha, como con los videos. Junto al
PDF se suben `datos.json` y `fuera.json`, para poder rehacerlo sin medir de
nuevo. El 10 dic 2026 se confirmó que se habían perdido todas las de
noviembre: NV Labs, Sr. de los Tacos, The Notes, Delivery Rush, God's Home y
JuditoADS. Junior decidió no rehacerlas.

**Cada auditoría mejora la rutina** (Junior, 10 dic 2026: «aprende de
ellas, siempre busca qué otra cosa podemos evaluar o hacer para mejorar poco
a poco la aparición online»). Al terminar, en «Lo aprendido» va al menos una
revisión o acción nueva para la próxima vez, con su porqué. Si se puede
medir con un script, se agrega al script.

## El puntaje

**19 áreas en dos bloques, cada una de 0 a 100:**

- **Website (9 áreas):** el promedio de sus 9 áreas.
- **Fuera del website (10 áreas):** el promedio de sus 10 áreas.
- **Puntaje total:** el promedio de los dos bloques. Así un website perfecto
  con cero reseñas no sale en 90.

**Cada área tiene su meta a 12 meses:** lo que es realista con trabajo, no
100 por defecto. La meta es un objetivo, no una garantía, y el PDF lo dice.

**Cómo se puntúa fuera del website:** cada área tiene 5 revisiones. Cada una
vale 1 (sí), ½ (a medias) o 0 (no). El área es `100 × suma / 5`, y así dos
personas que miden lo mismo sacan el mismo número. Lo que no se pudo
comprobar vale 0 y lo dice («No se pudo comprobar: …»); ½ solo con evidencia
parcial.

### Bloque 1: el website (9 áreas)

| id | Área | De dónde sale el número |
| --- | --- | --- |
| speed | Velocidad en el teléfono | Lighthouse móvil del inicio (dos corridas) y de las páginas que venden. |
| experience | Experiencia y accesibilidad | Accesibilidad de Lighthouse y `movil.mjs`: zoom, campos de 16 px, cada página arriba, contraste. |
| seo | SEO técnico | Las 16 revisiones de `SEO_CHECKS`. |
| visibility | Visibilidad en búsquedas | Las búsquedas de compra: cuántas encuentra y en qué lugar. |
| ai | Preparación para la IA | Las 8 revisiones de `IA_CHECKS` y `buscadores.mjs`. |
| conversion | Camino a la compra | Clics hasta pedir o contactar, fricción, precio visible. |
| content | Contenido y mensaje | Largo, claridad, prueba real, páginas por servicio. |
| reputation | Reputación y redes (en el sitio) | Reseñas, testimonios y redes visibles en el website. |
| security | Seguridad y confianza técnica | Encabezados de seguridad, SPF, DKIM, DMARC, `vigilar-sitios.py`. |

### Bloque 2: fuera del website (10 áreas, 5 revisiones cada una)

1. **Perfil de Google** (`google`):
   - existe y sale por el nombre;
   - categoría y servicios correctos;
   - ubicación o zona de servicio correcta (el punto del mapa también);
   - horario, teléfono y web iguales al sitio;
   - 10 fotos reales o más, y una publicación de los últimos 30 días.
2. **Reseñas** (`resenas`):
   - 10 o más en Google;
   - promedio de 4.5 o más;
   - una de los últimos 60 días;
   - el dueño responde;
   - reseñas en una segunda plataforma del rubro (Yelp, Facebook, G2,
     Capterra, Thumbtack, BBB).
3. **Directorios y datos iguales** (`directorios`):
   - Yelp;
   - Bing Places o Apple Maps;
   - página de Facebook con datos;
   - BBB o un directorio del rubro;
   - el mismo nombre, teléfono y zona en todos, sin datos viejos.
4. **Redes sociales** (`redes`):
   - 2 o más redes activas enlazadas desde el sitio;
   - una publicación en los últimos 14 días;
   - bio igual a la oferta de hoy, con enlace al sitio;
   - 500 seguidores o más en la principal;
   - contenido con prueba real: caras, trabajos, clientes.
5. **Qué responde la IA** (`ia_respuestas`):
   - preguntándole por el nombre, sabe qué es;
   - los datos que dice son los de hoy;
   - aparece cuando se le piden recomendaciones del rubro en la ciudad;
   - hay fuentes de terceros que puede citar;
   - ficha de empresa en LinkedIn o Crunchbase.
6. **Medición** (`medicion`):
   - analítica instalada (GA4, Tag Manager u otra);
   - Search Console verificado;
   - Bing verificado;
   - conversiones medidas (formulario, llamada, etiqueta de Ads, píxel);
   - aviso de cookies si usa píxeles de anuncios (sin píxeles, cuenta 1).
7. **Anuncios** (`anuncios`):
   - anuncios activos en Meta (Ad Library);
   - anuncios en Google (Ads Transparency Center);
   - el anuncio lleva a una página que cumple lo que promete;
   - la conversión del anuncio se mide;
   - está igual o más presente en anuncios que su competidor principal.

   Si no anuncia, es una oportunidad, y el PDF lo dice así: no es una falla del
   sitio.
8. **Autoridad y menciones** (`autoridad`):
   - 5 sitios externos o más lo nombran o enlazan;
   - una mención en prensa o en un blog del rubro;
   - un directorio o asociación del rubro (cámara de comercio, asociación
     profesional);
   - dominio de más de 1 año (RDAP);
   - un enlace de socios o clientes.
9. **Contacto y respuesta** (`contacto`):
   - teléfono para tocar en la primera pantalla del teléfono;
   - WhatsApp o texto;
   - formulario corto (5 campos o menos) o un camino directo a pedir;
   - correo con dominio propio, con MX;
   - horario o tiempo de respuesta dicho en el sitio.
10. **Confianza y cumplimiento** (`confianza`):
    - privacidad y términos;
    - consentimiento para SMS si pide el teléfono para textear (TCPA, 10DLC);
    - quién está detrás: dueño o equipo con nombre, y una zona real;
    - licencias, seguros o credenciales del rubro a la vista;
    - afirmaciones que se pueden probar (nada de «garantizado» ni
      «compliant» sin respaldo).

## Los pasos

Todo se corre desde la raíz del repo. La carpeta de trabajo va en el
scratchpad, por ejemplo `<scratchpad>/<cliente>/`.

### 1. Lo automático (5 minutos)

```bash
node scripts/auditoria/presencia/medir.mjs <dominio> <carpeta> <es|en>
node scripts/auditoria/rastrear.mjs --origen https://<dominio> --salida <carpeta>/rastreo.json
node scripts/auditoria/buscadores.mjs <dominio> > <carpeta>/buscadores.txt
node scripts/auditoria/movil.mjs <dominio> > <carpeta>/movil.txt
python3 scripts/seguridad/vigilar-sitios.py <dominio> > <carpeta>/vigilar.txt
```

- **`medir.mjs`:**
  - saca las capturas del PDF en el idioma del informe;
  - revisa la medición (GA4, Ads, píxel), la verificación de Search Console y
    de Bing, y el DNS del correo;
  - la fecha de registro del dominio;
  - el contacto (tel, WhatsApp, formularios, si se puede llamar desde la
    primera pantalla);
  - las redes enlazadas, la parte legal y el JSON-LD.
- **`sitio-grande.py`:** para sitios de más de 100 páginas, en lugar de
  `rastrear.mjs` («Lo aprendido»).
- **`rastrear.mjs`:** avisa de títulos y descripciones repetidos entre
  páginas.

### 2. Velocidad (10 minutos)

Lighthouse 13: el inicio en el teléfono dos veces, en la computadora una vez,
y las 2 páginas que venden en el teléfono.

```bash
CHROME_PATH=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1) npx -y lighthouse https://<dominio>/ --quiet --chrome-flags="--headless=new --no-sandbox" --only-categories=performance,seo,accessibility,best-practices --output=json --output-path=<carpeta>/lh/home-movil-1.json
```

Para la computadora se agrega `--preset=desktop`.

### 3. Búsquedas y competencia (a mano, con criterio)

- **5 búsquedas de compra** como las haría el cliente del cliente, en sus dos
  idiomas si atiende en dos.
- **Una búsqueda del nombre de la marca.** Para cada búsqueda se anota si
  aparece, en qué lugar y quién sale en su lugar.
- **5 competidores**, medidos igual:
  - velocidad en el teléfono;
  - si tienen datos estructurados;
  - las páginas de su sitemap;
  - su modelo de precio;
  - sus reseñas.

### 4. Fuera del website (a mano, con la lista de arriba)

- **Perfil de Google:** abrirlo con Playwright, que muestra el mapa.
- **Ad Library de Meta:**
  `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&q=<nombre>`
- **Ads Transparency de Google:**
  `https://adstransparency.google.com/?region=US&domain=<dominio>`
- **Redes:** abrirlas y anotar seguidores, la fecha de la última publicación
  y qué dice la bio.
- **IA:** hacerle preguntas a un buscador con IA, por el nombre y por el
  rubro en la ciudad.
- **Nunca** llenar formularios, hacer pedidos, crear cuentas ni escribirle al
  negocio.

### 5. Los datos

- **`datos.json` (website):** `DIMENSIONES`, `BUSQUEDAS`, `SEO_CHECKS`,
  `IA_CHECKS`, `PAGINAS_TEXTO`, `VELOCIDAD_PAGINAS`, `COMPETENCIA`,
  `HALLAZGOS`, `PLAN`, `METODO`, `RESUMEN.fecha`.
- **`fuera.json`:** `FUERA`, `FUERA_CHECKS`, `FUERA_HALLAZGOS`, `FUERA_PLAN`,
  `METODO_FUERA`.

El formato exacto de cada fila está en la cabecera de
`scripts/auditoria/presencia/armar.py`. Los ejemplos completos más recientes
son las carpetas `tn/` y `drf/` del 27 de noviembre de 2026; si ya no están,
el esquema de la cabecera basta.

- Los hallazgos van ordenados por lo que le cuestan al cliente, no por área.
- Cada uno es una frase con el dato que lo prueba.

### 6. El PDF

```bash
python3 scripts/auditoria/presencia/armar.py <carpeta> <es|en> "<Nombre>" "<dominio>" "<Preparado para …>" <salida.pdf>
```

Dice si algo se sale de su hoja y si quedó alguna raya larga. Después se
revisa **cada página** a ojo:
`pdftoppm -r 60 -jpeg <pdf> <carpeta>/prev/p` y una hoja de contacto.

### 7. Antes de entregar

- [ ] Las capturas en el idioma del informe.
- [ ] Ninguna celda vacía con raya larga: va «s/d» o «n/a».
- [ ] Toda cifra tiene su fuente en la carpeta; lo que no se pudo comprobar
      lo dice.
- [ ] Ningún precio ni dato interno de Judo en un informe para terceros.
- [ ] La prueba del humano: leerlo como el dueño del negocio. ¿Entiende qué
      le cuesta y qué hacer primero?
- [ ] Mandarlo con SendUserFile y responder en «Te toca a ti / Listo / Ojo».

## Lo aprendido (y por qué la rutina es así)

- **El navegador decide el idioma del sitio.** Las capturas de The Notes
  salieron en inglés en un informe en español. `medir.mjs` ahora abre con el
  locale del informe.
- **«No (búsqueda normal)» no es «encontrado».** Una celda que empezaba con
  «no (…)» se contó como aparición. El armador cuenta como no encontrado todo
  lo que empieza con «no»; el detalle va en la nota de la búsqueda, no en el
  estado.
- **Bing desde la nube devuelve resultados sin relación** (pierde la
  ubicación de EE. UU.). No se usa para posiciones: se dice en el método y
  se confirma con Bing Webmaster cuando hay acceso.
- **rdap.org responde 403 a los robots.** La edad del dominio sale del
  servidor del registro que lista IANA (`medir.mjs` ya lo hace).
- **Un sitio que se arma en el navegador le da el mismo HTML a todas sus
  páginas** (Delivery Rush: 4 páginas, 1 título, canónica al inicio). Google
  ve una sola página. `rastrear.mjs` ahora lo avisa.
- **Los datos estructurados y el teléfono dicen quién es el negocio.** En
  Delivery Rush, el `legalName` y el teléfono eran los de Judo Marketing, y
  Google y la IA mezclaban los dos negocios. Se revisa siempre en los sitios
  que construimos.
- **La IA repite lo viejo.** Precio y ciudad cambiados en el sitio siguen
  viviendo en Facebook, en los directorios y en los resúmenes. Por eso
  «datos iguales en todas partes» es un área propia.
- **Un sitio con una semana de vida no sale en búsquedas por tiempo, no por
  falla.** Se dice, y se propone medir de nuevo en 60 a 90 días.
- **Un servicio humano que compite con IA más barata tiene que explicar la
  diferencia** (The Notes). La auditoría mira el mensaje, no solo la técnica.
- **Un área puede no aplicar.** The Notes trabaja en remoto y Google no le da
  Perfil de Negocio: esa área va con hoy y meta en `null`, sale «No aplica»
  y no entra en el promedio. Sus reseñas se buscan en Trustpilot, Capterra o
  Facebook.
- **El «no» de un script se comprueba a mano antes de ir al PDF.** La
  primera versión de `medir.mjs` dijo que Delivery Rush no tenía GA4 (venía
  dentro de la etiqueta de Google Ads), ni privacidad ni términos (eran
  botones del pie), ni consentimiento de SMS (estaba en /register y /apply).
  Ya busca el id G- en el código, lee los botones y visita las páginas de
  datos del sitemap, pero un «no» sigue siendo una pregunta, no un hallazgo.
- **Las etiquetas de una página no son las de otra.** `medir.mjs` le contó
  a JuditoADS el GA4 y el Ads del /contact de judomarketing.net, porque
  seguía escuchando mientras visitaba esas páginas (28 nov 2026). Ahora
  cuenta solo lo que cargó la página medida.
- **Muchas etiquetas esperan a que la persona se mueva.** En Delivery Rush,
  GA4 y Ads cargan solo después de mover el ratón o bajar la página.
  `medir.mjs` ahora se mueve antes de contar.
- **Next.js 15.2 o más nuevo manda el título y la descripción dentro del
  body** a Googlebot y a los robots de IA que no estén en `htmlLimitedBots`
  (JuditoADS y Behavior for Happiness). Bing los recibe bien. Lighthouse lo
  marca como «sin meta description», y `buscadores.mjs` ahora lo avisa.
- **Una página dentro de un dominio también se audita** (JuditoADS en
  /juditoads/es): `medir.mjs` acepta la URL completa. Si la competencia trae
  precios largos, va en su propia hoja.
- **No todo negocio compite en búsquedas.** God's Home son mensajes de Dios
  para que la gente se sienta mejor: Junior pidió auditar eso, sin palabras
  clave (28 nov 2026). Se auditan la experiencia (llegar rápido al mensaje,
  compartir, saber si ayuda) y lo que lo hace llegar a más personas.
  `datos.json` puede traer `BUSQUEDAS`, `SEO_CHECKS`, `IA_CHECKS` y
  `COMPETENCIA` vacíos (esas hojas no salen), y sus propios textos:
  `PORTADA_LEAD`, `PORTADA_NOTA`, `RESUMEN_TEXTO` (con `{META}`), `CIFRAS`,
  `BLOQUE_WEB`, `BLOQUE_FUERA`, `TITULO_AREAS`, `TITULO_FUERA` y `MEDIMOS`.
  Antes de medir, se pregunta qué quiere lograr el negocio.
- **Dos idiomas son dos carpetas** (`<cliente>/es` y `<cliente>/en`), cada
  una con su `datos.json`, su `fuera.json` y sus capturas en ese idioma. La
  traducción la puede hacer un agente con la regla de mantener la estructura,
  los ids y los números.
- **Cuando el dueño pregunta por palabras clave** (VanVenture, 30 nov 2026),
  el agente devuelve también `KEYWORDS` en `busquedas-comp.json`: 12 a 15
  búsquedas ordenadas por lo pronto que traen clientes (nicho y compra
  primero), con quién gana hoy y qué página hace falta. El armador les da
  su propia hoja. Sin volúmenes de búsqueda inventados.
- **Lo interno de Judo no va en el PDF del cliente.** La medición de Delivery
  Rush encontró el correo personal de Junior en el código público del sitio.
  Eso se le dice a Junior y se arregla; no se publica en el informe.
- **Las revisiones de fuera van 4 áreas por hoja** y el plan pasa a dos hojas
  con más de 16 acciones; el armador ya lo hace.
- **Las tablas de 9 filas con texto largo no caben:** letra de 10.4 px en la
  tabla de áreas y gráfico más bajo. El armador ya viene así.

- **El PDF de ejemplo del diagnóstico de $99** (Junior, 21 dic 2026). En
  /diagnostic se descarga, antes de pagar, el informe de «Your Business»:
  un negocio ficticio (limpieza de casas en Florida, competidores «A, B y
  C», teléfonos 305-555-01xx) con las 19 áreas, marcado SAMPLE en cada hoja.
  Los datos inventados están en `scripts/auditoria/presencia/muestra/en` y
  `/es`, y se rehace con `bash scripts/auditoria/presencia/muestra/armar.sh`
  (escribe `public/muestras/`). `datos.json` acepta `MUESTRA` (marca de agua
  y aviso en la portada), `PORTADA_KICKER` y `CINTA`. Si cambia lo que
  medimos o el formato, se rehace el ejemplo el mismo día.
- **Poppins se perdió con la limpieza del 21 dic 2026.** El armador la
  buscaba en `docs/tarjetas/fuentes`, que se borró, y los títulos salían
  con la letra de respaldo sin aviso. Ahora vive en
  `scripts/auditoria/presencia/fuentes/`, junto a Inter. Antes de entregar,
  `pdffonts` tiene que mostrar Poppins.

- **Un sitio grande esconde páginas de prueba** (una clínica, 30 dic
  2026). Con 650 direcciones en el sitemap, `rastrear.mjs` se quedó sin
  tiempo, y el hallazgo más fuerte estaba adentro: una plantilla de ventanas
  en inglés, un «testimonios-prueba» y texto de relleno escondido en la
  página de precios. Ahora hay un script que sigue donde quedó:
  `python3 scripts/auditoria/presencia/sitio-grande.py https://<dominio> <carpeta>`.
  Marca «REVISAR»; se abre cada una antes de afirmar algo.
- **No se mide la velocidad mientras se recorre el sitio.** Con el recorrido
  corriendo, el servidor tardaba 9 s en contestar; a solas, 2 s. Lighthouse
  va antes o después, nunca a la vez, y si coincidió se repite.
- **El celular se mira como un iPhone de verdad.** Hay sitios de WordPress
  que mandan otra plantilla según el teléfono. Con una ventana angosta se
  veía una portada; con el iPhone, otra muy distinta, y los campos de la cita
  sí tenían 16 px. Se usa `devices['iPhone 13']` de Playwright.
- **La auditoría puede llevar la propuesta** cuando Junior lo pide (30 dic
  2026): borrador del website, oferta y trabajos hechos en el mismo PDF.
  `datos.json` acepta `PLAN_CORTE` (plan mes por mes en dos hojas),
  `PAGINAS_ANTES_PLAN`, `PAGINAS_EXTRA`, `CSS_EXTRA` y `REEMPLAZOS` (tratar
  de usted). Sin eso, sale igual que siempre. El precio vive solo en el PDF.
- **El borrador se arma con lo que el cliente ya publicó:** logo, colores,
  fotos del equipo, precios y horarios. Lleva una cinta de «Borrador», no
  envía ni guarda nada, y va con `noindex`. En una clínica, la cita pide solo
  nombre, celular y correo: nada de salud.

## Volver a medir

La misma carpeta, el mismo `datos.json` como base y las mismas búsquedas,
cada 3 meses o 60 a 90 días después de un sitio nuevo. El informe nuevo dice
cuánto subió cada área desde la medición anterior.
