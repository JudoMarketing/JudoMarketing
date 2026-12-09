# Seguridad de Judo Marketing y sus clientes

Escrito el 22 de octubre de 2026, el día de **PHP2Shell**:
- dos fallas críticas de PHP (CVE-2026-109618 y CVE-2026-109619) que dejan
  tomar un servidor sin contraseña;
- el mismo día, Next.js publicó una ejecución remota de código en su
  optimizador de imágenes (GHSA-2464-fhr4-w9xw).

Las reglas cortas están en `CEREBRO.md`, sección 9. Este archivo es el
inventario, el procedimiento de emergencia y las excepciones conocidas.

## Lo que se hizo ese día

- **PHP:** ninguno de nuestros sitios corre PHP. Todos son Next.js o
  estáticos en Vercel; The Notes corre en Railway y GeraldMarket en GitHub
  Pages. Revisado desde afuera (`scripts/seguridad/sondear-sitios.py`) y en
  los 34 repos: cero archivos PHP. El único dominio en otro servidor es
  pachypinchos.com, que muestra una página del creador de sitios de
  Hostinger. Ese servidor lo parcha Hostinger, no nosotros.
- **Next.js:** 20 repos tenían la falla crítica.
  - Los de las líneas 15 y 16 subieron a 15.5.28 y 16.4.2.
  - Cuatro seguían en Next 14, una línea sin parches: JuditoADS, RBT Corner,
    Zanoah y ABA for Happiness. Se migraron a Next 15.5.28 con React 19.
  - Cada cambio se probó primero en un preview de Vercel, comparando cada
    ruta contra producción, y solo después se subió a la rama de producción.
- **Otras dependencias:** nodemailer 10, sharp 0.35.5, postcss, nanoid y
  proxy-addr. Se cerraron sin subir de versión mayor salvo nodemailer, cuya
  API no cambió.
- **Fallas propias encontradas en la revisión:**
  - Zanoah tenía `/api/diag` abierto: cualquiera podía crear órdenes, mandar
    correos a los admins, abrir sesiones de Stripe y ver los correos de los
    admins. Ahora pide sesión de admin.
  - Zanoah tenía el optimizador de imágenes aceptando cualquier dominio
    (`hostname: "**"`). Quedó cerrado.
  - Zanoah tenía la contraseña del admin escrita en `DEPLOY-VERCEL.md`. Se
    quitó del documento; **hay que cambiarla en Vercel** (sigue en el
    historial del repo).
- **Cabeceras de base** (nosniff, Referrer-Policy, X-Frame-Options y una CSP
  que no toca scripts) en todos los sitios que no las tenían.
- **Vigilancia:** cada repo con dependencias lleva
  `.github/workflows/seguridad.yml`. Corre lunes, miércoles y viernes, y
  cuando cambian las dependencias. Si aparece una vulnerabilidad crítica o
  alta, PHP o un optimizador abierto, GitHub manda un correo. La plantilla
  JudiWEB ya lo trae, así que cada cliente nuevo nace vigilado.

## 5 de diciembre de 2026: los 23 ataques y la revisión que frena el build

Junior mandó una lista de 23 formas de hackear una app hecha con IA y pidió
que cada website las tenga cerradas de fábrica, y que la estructura no deje
violarlas ni a él ni a nadie. Las reglas y quién frena cada ataque están en
la tabla de la sección 9 del CEREBRO.

- **`scripts/seguridad/revisar.mjs`**, sin dependencias. Va en el
  `prebuild` y el `postbuild` de cada sitio: si encuentra un error, el
  build falla y Vercel no publica. Revisa:
  - claves escritas (Stripe, Resend, Anthropic, OpenAI, GitHub, AWS,
    Slack, SendGrid, Supabase, llaves privadas, URLs de base con
    contraseña y el JWT de `service_role`), `.env` en el repo y variables
    `NEXT_PUBLIC_` con nombre de secreto;
  - con `--bundle`, que el valor de ninguna variable secreta del build
    aparezca en el JavaScript publicado ni en las páginas armadas;
  - archivos de datos en `public/`, cabeceras, `ignoreBuildErrors`, source
    maps y el optimizador abierto;
  - admin sin guardia en el servidor (rutas, server actions y páginas que
    leen datos), rutas de diagnóstico abiertas, crons sin `CRON_SECRET` y
    webhooks sin firma;
  - en lo público que escribe, manda correos o llama a la IA: límite por
    IP, trampa y captcha; y si el asistente tiene herramientas, un aviso;
  - el monto del cobro tomado del navegador, errores internos en la
    respuesta y claves en los logs;
  - puertas traseras, contraseñas fijas, `eval`, SQL y filtros de Supabase
    con `${}`, tokens en `localStorage`, cookies de sesión sin HttpOnly y
    HTML de usuarios sin limpiar;
  - tablas sin RLS, `SECURITY DEFINER` sin `search_path`, buckets públicos
    y `service_role` en un componente del navegador;
  - versiones sueltas (`latest`, `*`, `git:`), falta de lockfile, registros
    que no son npm, `curl … | sh` y acciones de terceros sin fijar.
  - Con `--ci` exige además los ganchos y que la copia del repo sea igual a
    la oficial; con `--historia` busca claves en todo el historial.
  - Nunca imprime un secreto: solo el archivo, la línea y el tipo de clave.
- **Probado** con un repo armado con todos los errores a propósito (34
  reglas de error y 4 de aviso): los encontró todos y el valor de la clave
  no apareció en la salida. La
  plantilla de clientes (copia `judito-starter`), con `next build` real y
  `--bundle`: 0 errores y un aviso (`poweredByHeader`).
- **`seguridad.yml.plantilla`** ahora corre en cada push y baja la copia
  oficial de este repo, no la del cliente: si alguien cambia la copia local
  o quita los ganchos, falla y llega el correo. Los lunes, miércoles y
  viernes busca también en el historial. Se acepta un riesgo: si `master`
  de JudoMarketing se comprometiera, ese código correría en el flujo de
  cada repo, pero solo con permiso de lectura y sin secretos.
- **Cómo se adopta en un repo que ya existe:**
  1. Copiar `scripts/seguridad/revisar.mjs` y correrlo.
  2. Arreglar los errores. Una excepción solo si Junior la aprueba, en
     `seguridad.json` con `regla`, `ruta` y `motivo`, y anotada aquí.
  3. Agregar los ganchos `prebuild` y `postbuild` a `package.json`.
  4. Actualizar `.github/workflows/seguridad.yml` desde la plantilla.
  5. Preview: build verde en Vercel, rutas comparadas con `comparar.sh`, y
     después producción.
- **judomarketing.net, primera corrida:** 2 errores y 8 avisos (el 7 de
  diciembre quedó arreglado; ver abajo):
  - `/api/leads/baja` escribe sin límite por IP;
  - el bucket `avatars` es público (`0002_portal.sql`): son fotos de
    perfil; si se queda así, va como excepción con su motivo;
  - avisos: HSTS propio, `poweredByHeader`, `/admin` es solo la pantalla de
    entrada (los datos van por `/api/admin` con guardia), mensajes de error
    internos en `/api/admin/diagnostico`, `/api/admin/documentos` y el
    webhook de Stripe, el asistente del chat con herramientas (confirmar
    que ninguna escribe ni cobra) y un `dangerouslySetInnerHTML` en
    `kit/components/JudoFooter.tsx`.
- **judomarketing.net, 7 de diciembre: arreglado y con los ganchos.**
  - **Límite compartido** (`src/lib/limite.ts`): cuenta en la tabla
    `limites` con la función `limite_golpe` (migración `0029_seguridad.sql`)
    y, si la base no contesta o la migración no está aplicada, cae al
    conteo en memoria. Lo usan el chat, las citas (agenda y tope de 3 por
    IP), el aviso de intake, la aceptación de contratos y la baja.
  - **La baja** solo limita los enlaces con firma mala (20 cada 10 minutos
    por IP). Una baja de verdad nunca se frena: Gmail manda las de un clic
    desde IPs compartidas.
  - **`avatars` privado** (misma migración): guardaba las selfies del
    programa de vendedores, retirado en agosto; ningún código las lee. Las
    fotos no se borraron ese día; el retiro de las tablas de vendedores
    (abajo) dice cómo borrarlas.
  - **Retiro de las tablas de vendedores** (`0030_retira_vendedores.sql`,
    escrita el 7 de diciembre; la aplica Junior en el SQL Editor):
    - borra `sellers`, `commissions`, `visits`, `referral_bonuses` y
      `terms_acceptances`, con sus políticas, y los triggers y funciones de
      comisiones y bonos;
    - `handle_new_user` ya no crea vendedores: una cuenta nueva nace
      `cliente` y solo `admin@judomarketing.net` nace admin;
    - se quitan las políticas con las que un vendedor leía sus sitios, sus
      pagos y sus contratos, y la que le dejaba crear contratos (sin la
      llave hacia `sellers`, cualquier cuenta habría podido escribir ahí);
    - `signed_contracts` y el bucket `contracts` se quedan con todos sus
      datos y políticas de Administración: son contratos firmados por
      clientes reales. Las columnas `seller_id` se quedan como historia,
      sin llave;
    - el bucket `avatars` pierde sus políticas. Se vacía y se borra a mano
      en Storage («Empty bucket» y «Delete bucket»): borrar filas de
      `storage.objects` con SQL deja los archivos guardados.
  - **Cuentas de los exvendedores** (`0031_borra_cuentas_vendedores.sql`,
    después de la 0030; también la aplica Junior): borra de Authentication
    las cuentas con perfil `vendedor`, y su perfil con ellas. Nunca la del
    admin, ni una `admin` o `cliente`, ni una ligada a un cliente. Los
    contratos firmados y los pagos se quedan enteros: quién anotó un pago o
    el autor de un registro de auditoría queda en NULL si era una de esas
    cuentas. Si cambia el número de contratos, pagos o cuentas admin y
    cliente, se detiene sin cambiar nada.
  - **Correos con HTML del visitante.** Al agendar una cita, el nombre, el
    correo, el teléfono y la nota entraban sin escapar al HTML del correo
    interno y de la confirmación, que sale a la dirección que escribe el
    visitante. Cualquiera (o un prompt injection al chat, que agenda) podía
    mandar correos con la marca de Judo y enlaces falsos. Ahora todo pasa
    por `escaparHtml` y un nombre con enlaces se rechaza. El aviso de
    intake tenía lo mismo.
  - El webhook de Stripe ya no devuelve el mensaje interno del error, y
    `poweredByHeader: false`.
  - Quedan 5 avisos, a propósito: HSTS (Vercel ya lo manda; agregar
    `includeSubDomains` o `preload` no se deshace fácil), `/admin` es solo
    la pantalla de entrada, los mensajes de error de dos rutas de admin
    (solo los ve Junior y le sirven para diagnosticar) y el chat con
    herramientas (solo ver horarios y agendar, con el tope de 3 citas).
  - **`0029_seguridad.sql` aplicada** por Junior el mismo día, en el SQL
    Editor. Comprobado desde afuera: `avatars` contesta «Bucket not found»
    en la dirección pública, igual que `payment-proofs`; con la llave anon,
    `limite_golpe` y la tabla `limites` dan «permission denied» (existen y
    están cerradas). El sitio ya cuenta en la base: el único error del
    límite en los logs es de antes de la migración, cuando cayó al conteo
    en memoria sin fallar.
  - `seguridad.yml` del sitio al día con la plantilla: corre la copia
    oficial con `--ci` en cada push; la primera corrida salió en verde.
- **JudiWEB, 9 de diciembre: la plantilla trae el candado.** Cada cliente
  nuevo nace con la copia de `revisar.mjs`, los ganchos `prebuild` y
  `postbuild`, el `seguridad.yml` nuevo y un límite compartido por Upstash
  (`src/lib/limite.ts`, con caída al conteo en memoria). Turnstile va con
  sus dos llaves o con ninguna: con una sola, el servidor lo avisa en el
  log en vez de perder leads. Probado en el preview: 9 rutas iguales a
  producción y el formulario igual en sus tres caminos y dos idiomas.
- **`revisar.mjs` mira también las server actions.** Una acción exportada
  es un endpoint público: si escribe o manda correos, necesita límite y
  trampa o captcha. Antes solo se revisaban los `route.ts`.
- **Next.js 16 ya no construye con avisos conocidos.** `next build` de la
  plantilla (16.4.2) se detuvo con «SecurityFatalError» por 7 avisos
  moderados que se cierran en 16.4.5. Se subió a 16.4.6. Como el flujo solo
  avisaba de críticos y altos, un sitio podía quedarse sin poder publicar
  sin que nadie se enterara: la plantilla de `seguridad.yml` ahora falla si
  `next` tiene cualquier aviso. **Todo sitio en Next 16.0 a 16.4.4 tiene
  que subir al último parche de su línea antes de su próximo cambio.**

## 20 de noviembre de 2026: effect (GHSA-7589-6fvf-x4pw) y la revisión diaria

Junior recibió seis correos «Run failed: Seguridad» de golpe. Su decisión
(`docs/vendito/decisiones.md`): la revisión se queda, tiene que dejar de dar
errores y **todos los clientes entran en el programa**.

- **Qué falló:** effect 3.22.0 o anterior (expresión regular lenta, falla
  alta), que llega con Prisma (`@prisma/config` lo fija; Prisma 7 también
  trae uno viejo). El mismo código había pasado el miércoles: el aviso salió
  entre medio. No se puede explotar en el sitio (solo corre al leer la
  configuración de Prisma en el build), pero había parche sin salto mayor.
- **Arreglo en 6 repos:** AI-Assistants, Judito-Ads, May Baykery, Pachy
  Pinchos, RBT Corner y Zanoah. Un override `"effect": "^3.22.5"` con
  `subir-paquete.sh`; en May, Pachy y Zanoah `npm audit fix` subió además
  Next al último parche de su línea (16.4.6 y 15.5.29). Cada uno pasó por su
  preview (rutas iguales a producción), se publicó por avance rápido y la
  revisión volvió a verde.
- **Por qué llegan juntos y de tarde:** el horario dice 12:23 UTC, pero
  GitHub atrasa los flujos programados; estos corren cerca de las 20:30 UTC
  (3:30 p. m. en Miami), todos a la vez.
- **El horario corre en la rama principal del repo.** Donde la de
  producción es otra (ABA, May Baykery, Zanoah), el flujo de la principal
  revisa la de producción con `ref:` en el checkout. Se arregla la rama de
  producción.
- **JudiMental entra al programa:** sus 15 avisos altos son de las
  herramientas de Expo que arman el sitio; lo publicado es estático
  (`expo export`). Van en su `PERMITIDOS`, y cualquier aviso nuevo avisa.
- **Revisión diaria de sitios** (`.github/workflows/sitios.yml`, en este
  repo, «Seguridad · sitios»): `scripts/seguridad/vigilar-sitios.py` revisa
  cada sitio de `sitios.txt` todos los días. Falla y manda correo solo si un
  sitio no contesta (3 intentos), no tiene su seña (la firma «Judo
  Marketing» o el nombre del negocio, en `vigilancia.txt`), redirige a otro
  dominio, el certificado vence en menos de 10 días, algo contesta como PHP
  o WordPress, quedó expuesto un archivo (`.env`, `.git`…), o aparece spam
  inyectado o un iframe escondido. Las cabeceras que faltan y la lentitud
  van en el resumen sin fallar. Los repos sin dependencias (sitios
  estáticos) quedan cubiertos por esta revisión.
- **Cambios en la lista:** MR Naples Hauling fue reemplazado por Sr de los
  Tacos Doral (mismo proyecto de Vercel). accustomsmiami.com (el dominio no
  está conectado) y Athena Beauty (proyecto en pausa) quedan en
  `vigilancia.txt` con `pausa`: se ven en el resumen sin mandar correo.

## 2 de noviembre de 2026: zod (GHSA-mrhx-c7xc-m3w5)

El flujo de seguridad falló en casi todos los repos: zod antes de 4.6.6 puede
agotar la memoria al validar listas grandes con límite (falla alta, sin parche
en zod 3).

- **Se subió zod a ^4.6.7 en 12 repos**, en su rama de producción:
  - JuditoADS, AI-Assistants, ABA, Accustoms, DameUnaMano, HR-Gutters,
    Jesucristoeltodopoderoso (godshome), JudiCRM, JudiWEB, milcoloresapp,
    Pachy Pinchos y RBTCorner;
  - May Baykery ya lo tenía.
- **Copias anidadas:** JuditoADS, AI-Assistants y DameUnaMano traían otra
  copia, la 4.1.11, fija dentro de `@vercel/cli-config`. Un override
  (`"zod": "$zod"`) la iguala sin subir de versión mayor a `@vercel/blob`.
- **Pachy Pinchos pasó de zod 3 a zod 4.** Su único esquema, el de la orden,
  se probó con los dos: las mismas respuestas y los mismos mensajes. Solo
  cambian los mensajes en inglés de errores que el formulario no deja
  provocar.
- **De paso, `npm audit fix`** cerró las fallas de undici en DameUnaMano y
  RBTCorner.
- **Cada repo pasó por su preview**, comparado ruta por ruta con producción:
  mismo código y mismo título.
  - DameUnaMano da 404 en los eventos del preview a propósito: el preview usa
    su propia carpeta de datos (`preview/v1/`).
  - JuditoADS y AI-Assistants se comparan contra
    `judomarketing.net/juditoads` y `/juditos`, que es donde se ven.
- **El flujo `seguridad.yml` de los 22 repos** pasó a `actions/checkout@v5`
  y `setup-node@v5`. Las v4 corren con Node 20, que GitHub retiró; ese era el
  aviso amarillo.
- **Quedan las ramas `seguridad/zod`** de ABA y May Baykery, hechas sobre una
  base vieja. Desde esta sesión no se pueden borrar. No se publican; se pueden
  borrar desde GitHub.

## Inventario (dónde vive cada cosa)

La rama de producción es la que Vercel publica. **No siempre es la
principal del repo:** antes de parchar, hay que confirmarla en Vercel (en la
lista de despliegues de producción, el campo `githubCommitRef`).

| Sitio | Repo (JudoMarketing/…) | Rama de producción | Dónde corre |
| --- | --- | --- | --- |
| judomarketing.net | JudoMarketing | master | Vercel |
| judomarketing.net/juditoads | Judito-Ads | claude/meta-ads-portal-5je6kf | Vercel (rewrite) |
| judomarketing.net/juditos | AI-Assistants | claude/meta-virtual-assistants-portal-j9nemm | Vercel (rewrite) |
| abaforhappiness.com | ABA-For-Happiness | claude/aba-happiness-v2-ezkofa (se promueve a mano; ver abajo) | Vercel |
| accustomsmiami.com | Accustoms-miami | claude/diseno-visual | Vercel (el dominio no está conectado: da 404) |
| dameunamano.org | DameUnaMano | claude/dameunamano-landing-design-23zs94 | Vercel |
| denalibehaviorcrt.com | Denali-CRT | main | Vercel (estático) |
| deliveryrushflorida.com | delivery-rush-florida | main | Vercel |
| godshome.app | Jesucristoeltodopoderoso | claude/eager-wright-yoj8bu | Vercel |
| judimental.com | JudiMental | claude/reminders-daily-organization-app-88z4eb | Vercel (Expo web) |
| johanmorenotailor.com | JOhan-Tailoring | claude/vercel-preview-page-4aii4b | Vercel |
| juniorosorio.com | MathGames | claude/math-game-airplanes-cards-2rbijj | Vercel (estático) |
| melanieosorio.com | Melanie-Osorio | claude/mel-training-platform-121qpc | Vercel |
| pachy-pinchos.vercel.app | Pachy-Pinchos | claude/pachy-pinchos-redesign-v1h9a9 | Vercel (el dominio está en Hostinger) |
| paradiseranch22.com | Paradise-Ranch | claude/land-clearance-website-c1bkzb | Cloudflare |
| rbtcorner.com | RBTCorner | claude/rebuild-online-courses-platform-g0gvph | Vercel |
| thenotes.net | DailyNotesAssistant | claude/clinical-notes-platform-as4unu | Railway (Docker) |
| vanventuremia.com | VAN-Venture-MIA | claude/vanventure-mia-website-b0rsqw | Vercel |
| zanoah.shop | ZANOAH | main (la principal es otra) | Vercel |
| sr-de-los-tacos-doral.vercel.app | SR-de-los-tacos-doral (antes MR-Naples-Hauling-LLC) | claude/SrdelostacosDoral | Vercel (estático) |
| maybayker.vercel.app | May-Baykery- | claude/may-bakery-website (la principal es main) | Vercel |
| milcoloresapp.vercel.app | milcoloresapp | claude/milcoloreslife-app-i5zzhk | Vercel |
| JudiCRM, SPX-Trading, MentalMarketing | — | principal | sin despliegue público |
| GeraldMarket | GeraldMarket | gerald-market-site | GitHub Pages (no admite cabeceras) |
| Plantilla de clientes | JudiWEB | main | Vercel (judito-starter) |

Hay más sitios en Vercel: art-foundation, hr-gutters, sr-de-los-tacos-doral (antes mr-naples-hauling-llc),
sofla-contractors, the-equipment-source y athena-beauty, que está en pausa.
La lista para la revisión externa vive en `scripts/seguridad/sitios.txt`;
las señas y pausas de la revisión diaria, en `scripts/seguridad/vigilancia.txt`.

## Cuando sale una vulnerabilidad grande (el procedimiento)

1. **Entender qué afecta.** Versiones, si aplica en Vercel o solo en
   servidores propios, y si hay parche por línea. Fuentes: el aviso de
   GitHub (`github.com/advisories/GHSA-…`), el del proyecto y Sansec, Wiz o
   Rapid7.
2. **judomarketing primero**, después los clientes.
3. **Revisar todos los repos.** Por cada repo con dependencias:

   ```bash
   bash scripts/seguridad/auditar.sh /ruta/del/repo
   ```

   Da las versiones de Next y React y las vulnerabilidades críticas y altas
   de producción, solo con el lockfile y sin instalar nada.
   - **Se audita la rama de producción como está en GitHub**, no la del clon:
     `git fetch origin +refs/heads/<rama>:refs/remotes/origin/<rama>`, y
     `git ls-remote origin refs/heads/<rama>` tiene que dar el mismo commit.
4. **Parchar** con `bash scripts/seguridad/parchar.sh /ruta/del/repo` si es
   Next. Si la falla es de otro paquete (zod, undici…):
   `bash scripts/seguridad/subir-paquete.sh /ruta/del/repo <rama> <paquete> <versión>`.
   Ese script parte de GitHub y, si otro paquete trae su propia copia vieja,
   la iguala con un override en vez de subir de versión mayor al que la trae.
   - Sube Next a la última versión de su línea.
   - Aplica `npm audit fix` sin saltos de versión mayor y con
     `--ignore-scripts`.
   - Si el repo fijaba versiones exactas, se mantienen exactas.
5. **Probar antes de producción.**
   - Se sube a una rama `seguridad/…`; Vercel arma el preview.
   - Se comparan las rutas (las del sitemap y las fijas) entre el preview y
     el dominio real con `bash scripts/seguridad/comparar.sh`. Los previews
     piden acceso de Vercel: el enlace compartido sale de la herramienta
     `get_access_to_vercel_url`.
   - Mismo código y mismo título en cada ruta, o se explica la diferencia.
6. **Subir a producción** solo si la rama no se movió mientras tanto (avance
   rápido, nunca a la fuerza). Después, confirmar que el despliegue de
   producción quedó READY y que el dominio contesta.
   - ABA se publica creando un despliegue de producción a mano, con sus
     variables. Su dominio no está en la lista de dominios del proyecto: es
     un alias. Después del despliegue hay que apuntar `www.abaforhappiness.com`
     y `abaforhappiness.com` (este con redirección 308 a www) al despliegue
     nuevo con `assign_alias`. Si no, el dominio sigue en el anterior.
   - Si la rama de producción no es la principal, el push no basta: hay que
     revisar en Vercel que salió como producción.
7. **Línea sin parches** (como Next 14): se migra a la línea con soporte en
   una rama aparte, con build, tipos, pruebas de rutas y del navegador
   contra la versión anterior. Con React 19, si un formulario pierde lo
   escrito tras un error del servidor, se arregla. RBT Corner tiene un
   `ActionForm` que lo resuelve para todos sus formularios.

## Excepciones conocidas

- **GHSA-ggr8-5vv4-36mx**: deepmerge-ts dentro del CLI de Prisma 6. Afecta a
  JuditoADS, RBT Corner, Zanoah y Pachy Pinchos. Solo corre en el build al
  leer la configuración, sin datos de afuera. Está permitido en su
  `seguridad.yml` y se quita al pasar a Prisma 7.
- **JudiMental** (Expo / React Native): las alertas son de herramientas de
  compilación (metro, expo-cli, node-forge y otras). No llegan al sitio web,
  que es estático. Desde el 20 de noviembre lleva el flujo con esos 15 avisos
  en `PERMITIDOS`; se quitan al actualizar Expo.
- **GeraldMarket** está en GitHub Pages, que no deja poner cabeceras.
- **Previews con datos reales:** en Zanoah y RBT Corner, el preview usa la
  misma base de datos, Stripe en vivo y correo real. Una compra de prueba en
  el preview es una compra real.
