# Google, Bing y los buscadores de IA

Lo que hemos hecho para que nuestros sitios aparezcan en Google, en Bing y en
las respuestas de ChatGPT, Claude, Perplexity y Copilot. También dónde está
cada sitio hoy y lo que viene de fábrica en todo website nuevo. Junior lo pidió
el 5 de noviembre de 2026; la regla corta está en CEREBRO, sección 11.

## Cómo nos encuentra cada uno

| Quién | Con qué lee el sitio | Lo que necesita de nosotros |
| --- | --- | --- |
| **Google** (resultados, AI Overviews y AI Mode) | Googlebot, que sí ejecuta JavaScript | Página indexable y con fragmento. No pide nada especial para AI Overviews. El `Google-Extended` del robots.txt solo decide si Gemini entrena con el sitio, no si salimos en Google. |
| **Bing** (y con su índice Copilot, DuckDuckGo, Yahoo y Ecosia) | Bingbot | Sitemap en Bing Webmaster Tools y aviso por IndexNow cuando algo cambia. Bing Webmaster ya enseña cuándo Copilot cita una página (informe «AI Performance»). |
| **ChatGPT** (búsqueda) | OAI-SearchBot. GPTBot es solo para entrenar. | Que robots.txt deje entrar a OAI-SearchBot y que el texto esté en el HTML. |
| **Claude** | Claude-SearchBot (búsqueda) y Claude-User (cuando alguien pide leer una página). ClaudeBot es solo para entrenar. | Lo mismo. |
| **Perplexity** | PerplexityBot | Lo mismo. |

**Lo que más pesa para la IA: los robots de IA no ejecutan JavaScript.**
GPTBot, OAI-SearchBot y ClaudeBot leen el HTML tal como llega del servidor.
Un sitio que arma su contenido en el navegador (React sin servidor, Expo web,
una portada hecha con `<canvas>`) les llega vacío. Para ellos ese negocio no
existe, aunque en Google salga bien.

**`llms.txt` es un extra, no el camino.** Google dijo que no lo usa, y ningún
buscador grande se comprometió a leerlo. Lo ponemos porque cuesta poco. Lo
que nos mete en las respuestas de la IA es el HTML del servidor, un
robots.txt que los deja entrar y datos claros del negocio.

## Lo que ya estaba hecho (antes del 5 de noviembre)

**En judomarketing.net:**
- **Datos estructurados** (`src/components/JsonLd.tsx`):
  - ProfessionalService con dirección, teléfono, precios y servicios;
  - WebSite con la marca;
  - SoftwareApplication para JuditoADS;
  - FAQPage en servicios.
- **Título, descripción, canónica y hreflang** propios en cada página
  (`src/lib/seo.ts`). Las páginas privadas llevan `noindex`.
- **Sitemap bilingüe con hreflang** y robots.txt que solo cierra lo privado.
- **IndexNow** (`src/lib/indexnow.ts`, con la clave en `public/`): el botón
  «📡 Avisar ahora» del portal y `node scripts/bing/indexar.mjs`.
  - **Ojo:** los dos avisan solo por las páginas de judomarketing.net, no por
    las de los clientes.
- **Search Console verificado**, con el sitemap enviado. El portal lee clics e
  impresiones de cada sitio conectado (`docs/google-conexion.md`).
- **Perfil de Empresa de Google**, Instagram y Facebook conectados al schema
  (`sameAs`). La estrategia de palabras clave está abajo, en «judomarketing.net:
  la marca y las palabras clave».
- **La auditoría de los lunes** mide Lighthouse, rastrea el SEO técnico y busca
  la marca en Google y Bing.

**En la plantilla JudiWEB:**
- metadatos por página e idioma;
- sitemap con hreflang;
- JSON-LD del negocio y de las preguntas frecuentes;
- imagen para compartir;
- robots.txt que cierra los previews y los sitios sin dominio puesto.

**En los clientes,** cada uno por su lado: JSON-LD de su rubro en Denali,
Zanoah, Melanie, The Notes, RBT Corner, HR Gutters y Delivery Rush, entre
otros, y `llms.txt` en Zanoah, Delivery Rush y HR Gutters.

**Lo que falta del lado de Junior** (sale cada lunes en la auditoría desde el
25 de septiembre):
- ~~**Bing Webmaster Tools para judomarketing.net.**~~ Hecho: el 7 dic 2026
  Junior bajó sus informes (datos del 12 ago al 5 dic de 2026).
  - **Búsquedas:** «judo marketing», 13 impresiones en la posición 4.5;
    «judo marketing que es», 2 en la 1.5; «juditos», 1 en la 3. Además, una
    impresión cada una para «judo pay service agreement», «judo marketing
    ideas» y «jdo marketing».
  - **Totales:** unas 20 impresiones en cuatro meses y 0 clics.
  - **Lo que dice:** Bing nos conoce y nos pone arriba cuando buscan la marca.
    Pero casi nadie la busca, y no salimos en ninguna búsqueda de lo que
    vendemos («agencia de marketing en Miami», «website para negocio
    pequeño»). Lo que mueve esto son las páginas y fichas con esas palabras
    (sección siguiente) y las reseñas.
- **Solicitar la indexación de las 36 páginas** en Search Console.
  https://search.google.com/search-console
- **Área de servicio y reseñas** en el Perfil de Google.

## judomarketing.net: la marca y las palabras clave

Lo que antes estaba en `SEO.md` (se unió aquí el 7 de diciembre de 2026). Dos
metas de Junior: salir primero cuando alguien busca «judo marketing», por
encima de los artículos sobre la metáfora del judo en el marketing, y atraer
negocios que buscan websites y apps en español y en inglés.

**La búsqueda «judo marketing».** Los artículos que la dominan hablan del
concepto; nosotros somos un negocio real, y Google prefiere a la entidad real
cuando ve señales que un artículo no puede tener:
- JSON-LD ProfessionalService y WebSite con el nombre «Judo Marketing»;
- la marca en los títulos y una página Nosotros que recoge «estrategia judo
  marketing»;
- el dominio exacto, verificado en Search Console;
- el Perfil de Empresa de Google (activo desde agosto de 2026), Instagram y
  Facebook con el nombre exacto, conectados al schema (`sameAs`);
- **falta:** reseñas de clientes en Google, a medida que lleguen.

«judo» a secas es del deporte y no vale la pena; «judo marketing» sí se gana,
y es lo que busca quien ya oyó de nosotros.

### Palabras clave

**Marca (lo primero):** judo marketing, judo marketing miami, judo marketing
agencia / agency, judomarketing.

**Español** (inicio y servicios):
- diseño de páginas web miami;
- páginas web para negocios pequeños;
- página web económica por suscripción / página web mensual;
- crear tienda online económica;
- página web con sistema de citas;
- diseño de páginas web en español estados unidos;
- cuánto cuesta una página web (la FAQ lo contesta tal cual);
- hacer una página web para mi negocio;
- app para mi negocio precio;
- agencia de marketing digital miami;
- páginas web para barberías / restaurantes / tiendas.

**Inglés** (inicio y servicios):
- affordable website design miami;
- small business website monthly subscription;
- website design for small business (con el precio de
  `src/content/pricing.json`);
- booking website for barbershop / salon;
- online store design miami;
- bilingual marketing agency miami;
- app development for small business.

**Nicho de salud mental** (`/es/salud-mental` y `/mental-health`, desde
octubre de 2026): clínicas de salud mental, terapia ABA, consejería,
psicología, psiquiatría ambulatoria, centros de autismo, terapia del habla y
ocupacional y centros de tratamiento de adicciones. Las referencias de la
página son Denali CRT, RBT Corner y The Notes. La lista completa, en español
y en inglés, vive en `src/lib/seo.ts` (`KEYWORDS_SALUD_MENTAL`).

**Para un blog futuro:** cómo vender por internet en estados unidos; qué
necesita mi negocio para aparecer en google; tienda online vs redes sociales
para vender; the judo strategy in marketing (para ganarles su propia búsqueda
a los artículos).

### Reglas del código de judomarketing.net

- **Cada página declara su canónica; el layout no pone ninguna** (sept.
  2026). Cuando la ponía, toda página sin la suya (pagar, admin) decía «soy
  la portada» y Search Console las marcó como duplicadas. Las públicas usan
  `pageMetadata()` (la portada, `homeAlternates()`); las que no deben salir
  en Google, `privateMetadata()`: `noindex` y su propia canónica.
- **Los PDF no llevan `<link rel="canonical">`:** se dice por cabecera en
  `next.config.ts`. El PDF de la política apunta a `/legal`, que tiene el
  mismo texto.
- **Material interno no va en `public/`:** Google indexa lo que encuentra
  aunque nadie lo enlace.

### La red de sitios (enlaces hacia judomarketing.net)

Cada sitio que construimos es un enlace real desde otro dominio con
contenido de verdad. Por eso todo sitio de Judo lleva la firma al fondo
(CEREBRO, sección 2, regla 17; el pie listo para pegar es
`kit/components/JudoFooter.tsx`). Los sitios del mismo dueño se enlazan
además entre sí bajo «También del mismo dueño» (`kit/lib/judo-red.ts`): son
negocios hermanos y el enlace cruzado es legítimo. Los sitios de clientes
ajenos no entran en esa lista; solo llevan el enlace a Judo.

### Lo que sigue

- **Reseñas en Google:** a cada cliente contento se le manda el enlace de
  reseñas de abajo. Es lo que más pesa en lo local.
- **Directorios gratis:** Yelp, Bing Places, cámaras de comercio hispanas de
  Miami.
- **Search Console una vez al mes:** con qué búsquedas salimos, y que las
  páginas estén indexadas.
- **Más adelante:** un blog bilingüe (un artículo bueno al mes, incluido «La
  estrategia judo en el marketing») y páginas por nicho («Páginas web para
  barberías», «para restaurantes»).

### Enlaces oficiales del negocio

- Perfil de Empresa de Google: https://share.google/L4AqIiUXUBUE9Oav6
- Enlace para pedir reseñas: https://g.page/r/CQ6htnynSX33EBM/review
- Instagram: https://www.instagram.com/judo.marketing/
- Facebook: https://www.facebook.com/Judomarketi/

En el sitio están en el `sameAs` del schema (`JsonLd.tsx`), en los botones
«Ver en Google» (inicio y contacto) y en «Reseñarnos en Google» (reseñas del
inicio).

## Lo que viene de fábrica desde el 5 de noviembre

En la plantilla JudiWEB (`README.md`, «Search engines and AI») y en
`PROMPT-WEBSITE-NUEVO.md`:

1. **HTML del servidor** (Next App Router): el texto del negocio está en la
   página aunque no corra JavaScript.
2. **robots.txt que deja entrar a todos los buscadores:** Google, Bing,
   ChatGPT, Claude y Perplexity.
   - No dejar entrenar a la IA es una opción aparte
     (`site.search.blockAiTraining`), que no saca al sitio de sus búsquedas.
   - Previews y sitios sin dominio siguen cerrados.
3. **Sitemap con hreflang,** con todas las páginas en todos los idiomas.
4. **Título, descripción, canónica, hreflang e imagen para compartir** en cada
   página y cada idioma.
5. **JSON-LD del negocio, WebSite** (el nombre que Google enseña arriba del
   resultado) **y FAQPage.**
6. **Verificación de Search Console y Bing** por etiqueta, si no se hizo por
   DNS: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` y
   `NEXT_PUBLIC_BING_SITE_VERIFICATION`.
7. **IndexNow propio de cada sitio:**
   - `npm run buscadores:clave` una vez (deja `public/<clave>.txt`);
   - `npm run buscadores:avisar` después de publicar algo que cambió.
8. **`/llms.txt`,** generado del mismo config y diccionario que la página.
9. **Lo del teléfono:** campos a 16 px y cada página empieza arriba (CEREBRO,
   sección 3).

**Al lanzar, a mano** (una vez por sitio):
- Search Console con propiedad de dominio y el sitemap enviado.
- Bing Webmaster con «Importar desde Search Console».
- `npm run buscadores:avisar`.
- Perfil de Empresa de Google si el negocio atiende en un lugar, con el mismo
  nombre, teléfono y dirección del sitio.

**La prueba:** `node scripts/auditoria/buscadores.mjs <dominio>`. Mide desde
afuera, como un buscador:
- la portada sin JavaScript;
- el robots.txt para cada robot;
- el sitemap;
- si los robots de IA reciben la página (un 403 suele ser el cortafuegos);
- www contra sin www;
- `llms.txt`.

La auditoría de los lunes la corre en todos los sitios.

## Dónde está cada sitio (medido el 5 de noviembre de 2026)

«Palabras sin JS» es lo que lee un robot de IA en la portada. Menos de 120 es
casi nada. Los tres robots de IA (OAI-SearchBot, Claude-SearchBot y
PerplexityBot) recibieron la página en todos los sitios que responden:
ningún cortafuegos los bloquea.

**Con dominio propio:**

| Sitio | Palabras sin JS | Datos estructurados | Sitemap | Lo que falta |
| --- | --- | --- | --- | --- |
| judomarketing.net | 638 | Negocio, WebSite, App | 36, con hreflang (sitio nuevo del 15 al 20 de dic: siete páginas de servicio más en los dos idiomas) | La indexación en Search Console (Junior). Medido el 21 de dic; tiene `llms.txt`. |
| abaforhappiness.com | 1.048 | **ninguno** | 14, sin hreflang | El JSON-LD del negocio y el hreflang en el sitemap. |
| accustomsmiami.com | — | — | — | El dominio da 404: no está conectado. |
| dameunamano.org | 755 | Organización, WebSite | 20, con hreflang | Nada. |
| denalibehaviorcrt.com | 1.190 | Clínica, WebSite | 52, con hreflang | Nada. |
| deliveryrushflorida.com | 435 | Negocio, FAQ | 4 | Nada (no deja entrenar a la IA: decisión del dueño). |
| godshome.app | **21** | WebSite | 6, con hreflang | La portada es una animación en `<canvas>`: la IA no sabe de qué trata. |
| judimental.com | **21** | App | 2 | Es Expo web: todo sale con JavaScript. Necesita una portada en HTML. |
| johanmorenotailor.com | **26** | Sastrería | 7 | **La IA ve una página vacía** (`<div id="root">`, React sin servidor) y no hay h1. |
| juniorosorio.com | 155 | ninguno | **no** | Canónica, imagen para compartir, robots.txt y sitemap. |
| melanieosorio.com | 1.449 | Salón, FAQ | 25 | Canónica e imagen para compartir en la portada. |
| pachypinchos.com | 1.008 | Restaurante, WebSite | 4, con hreflang | Desde el 30 de nov ya es código nuestro en Vercel. **www.pachypinchos.com no redirige** a pachypinchos.com: Google ve dos sitios. |
| paradiseranch22.com | **42** | **ninguno** | 1 | Casi sin texto en el HTML, sin h1 ni JSON-LD, y **paradiseranch22.com (sin www) no redirige**: Google ve dos sitios. |
| rbtcorner.com | 1.115 | Escuela, WebSite | 24, sin hreflang | El hreflang en el sitemap. |
| thenotes.net | 2.145 | Organización, WebSite, servicio, FAQ | 7 | Nada. |
| vanventuremia.com | 770 | Agencia de viajes, lista, FAQ | 24 | Nada (medido el 7 de dic: la portada ya trae texto y hay `llms.txt`). |
| zanoah.shop | 608 | Panadería, WebSite, FAQ, catálogo | 7 | **www.zanoah.shop no redirige** a zanoah.shop: Google ve dos sitios. |

**Sin dominio propio** (en `vercel.app` o en GitHub Pages). Un `noindex` aquí
puede ser a propósito, si el sitio todavía no se lanza:

| Sitio | Lo que encontró la prueba |
| --- | --- |
| maybayker.vercel.app | **noindex y robots.txt que cierra todo:** no sale en ningún buscador. |
| the-equipment-source.vercel.app | **noindex y robots.txt que cierra todo.** Sin descripción, canónica ni JSON-LD. |
| sofla-contractors.vercel.app | **noindex.** Sin robots.txt, sitemap, canónica ni JSON-LD. |
| milcoloresapp.vercel.app | **noindex.** 53 palabras sin JS, sin robots.txt ni sitemap. |
| art-foundation.vercel.app | robots.txt y sitemap dan **error 500**. Sin JSON-LD ni imagen para compartir. |
| mr-naples-hauling-llc.vercel.app | Sin robots.txt, sitemap, canónica ni JSON-LD. |
| hr-gutters.vercel.app | Falta la imagen para compartir. Lo demás, completo (con `llms.txt`). |
| pachy-pinchos.vercel.app | Sin JSON-LD. |
| math-games.vercel.app | Casi todo: descripción, canónica, JSON-LD, robots.txt. 78 palabras sin JS. |
| GeraldMarket (GitHub Pages) | Sin JSON-LD ni sitemap. Está fuera del showcase. |
| athena-beauty.vercel.app | Da 503: está en pausa. |

Nadie lleva la etiqueta de verificación de Bing en el HTML. Desde afuera no se
puede saber si están verificados por DNS o importados de Search Console. Eso
se ve en Bing Webmaster.

## Cómo se vuelve a medir

```bash
node scripts/auditoria/buscadores.mjs                        # todos los de scripts/seguridad/sitios.txt
node scripts/auditoria/buscadores.mjs www.judomarketing.net  # uno
```

## De dónde sale cada dato (5 de noviembre de 2026)

- Robots de OpenAI y para qué sirve cada uno:
  https://developers.openai.com/api/docs/bots
- Robots de Anthropic: https://support.claude.com/en/articles/8896518-anthropic-crawlers
- Robots de Perplexity: https://docs.perplexity.ai/docs/resources/perplexity-crawlers.md
- Google y las funciones de IA: https://developers.google.com/search/docs/appearance/ai-features
- Los robots de IA no ejecutan JavaScript (análisis de Vercel y MERJ):
  https://vercel.com/blog/the-rise-of-the-ai-crawler
- Google y `llms.txt`: https://seroundtable.com/google-llms-txt-files-hurt-help-41512.html
- El informe de IA de Bing Webmaster Tools:
  https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview
- El bloqueo de robots de IA en Vercel viene apagado:
  https://vercel.com/docs/security/vercel-waf/managed-rulesets
