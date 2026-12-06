# Aportes al cerebro

La bandeja de entrada del cerebro (`CEREBRO.md`). Cada proyecto de la casa
—Judito-Ads, los websites de clientes, los Juditos— agrega aquí lo que
aprendió, **al final del archivo, sin tocar lo de los demás**. Después, desde
el chat de Judo Marketing, se curan estos aportes y los buenos pasan al
cerebro.

> **Antes de aportar, lee la sección 0 del cerebro.** Judo Marketing es una
> empresa de **Florida, Estados Unidos** (Miami). Eso fija la ley aplicable de
> los contratos y políticas que escribas (Florida, tribunales de Miami-Dade),
> la regla de notificación de brechas (FIPA, no GDPR por defecto), la zona
> horaria de horarios y cron jobs (Eastern, `America/New_York`), la moneda
> (USD) y el mercado base de SEO local (Miami / South Florida).

## Cómo aportar (desde el chat de cualquier proyecto)

1. Conecta este repo a tu sesión: `add_repo JudoMarketing/JudoMarketing` y
   clónalo (es de la misma organización).
2. Agrega tu entrada **al final** de este archivo con el formato de abajo.
3. Commit y push a **la rama de tu proyecto**: JuditoADS a `juditoads`,
   Juditos a `juditos`, el resto a `master`. Compruébalo con
   `git ls-remote --heads origin`. Si el push choca porque otro proyecto
   aportó al mismo tiempo: `git pull --rebase` y reintenta. Los aportes que
   entran por `juditoads` y `juditos` llegan al cerebro cuando esas ramas se
   unen a `master` desde el chat de Judo Marketing.

Qué vale la pena aportar: un patrón que funcionó, un error que costó caro y
cómo se arregló, una decisión de diseño con su porqué, un texto que convirtió
mejor que otro. Qué no: pasos rutinarios, cosas específicas de un solo
cliente que no enseñan nada general.

## Formato

```
---
### AAAA-MM-DD · Proyecto · rubro
**Qué aprendimos:** una a tres líneas, directo.
**Evidencia:** qué pasó que lo demuestra (opcional pero vale doble).
```

---

### 2026-08-28 · JudoMarketing · agencia
**Qué aprendimos:** el servicio de capturas de pantalla guarda cada foto 24
horas contra la URL exacta, salga bien o en blanco. Si un sitio pesado sale
en blanco, la portada mala se queda pegada un día. La cura: esperar 8
segundos antes del disparo y tener forma de cambiar la URL (un sello de
fecha) para forzar captura nueva.
**Evidencia:** las portadas de Melanie Osorio y Art Foundation salieron en
blanco en el showcase y no había forma de rehacerlas hasta el otro día.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** Supabase NO devuelve error cuando una política RLS deja
fuera la fila: responde OK con cero filas tocadas. Mirando solo `error`, el
panel canta éxito sin haber hecho nada. Toda escritura de administración
lleva `.select()` y se comprueba que volvió al menos una fila.
**Evidencia:** en el admin de judomarketing.net, «Deshabilitar» un sitio y
«Borrar» un contrato mostraban el ✓ verde y no cambiaba nada. El fallo era
invisible para el cliente y para nosotros: parecía un botón roto, y era la
base de datos negándose en silencio.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** en Next.js App Router, un manejador de eventos
(`onError`, `onClick`) dentro de un componente de SERVIDOR revienta la página
entera en producción — y `next dev` no lo detecta. Solo lo saca `next build`
+ `next start`. Antes de publicar cualquier cosa, correr el build de
producción de verdad, no solo el servidor de desarrollo.
**Evidencia:** un `onError` puesto en la `<img>` de una tarjeta dejó el
portal con «Application error» y no abría. En desarrollo funcionaba perfecto,
así que se publicó con toda confianza.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** que un ajuste se guarde no significa que se use. Hay que
seguirlo hasta el final: pantalla → base de datos → el motor que lo aplica.
Un campo que se recoge, se guarda y hasta se enseña en el resumen puede no
llegar nunca a su destino, y nadie se entera porque la interfaz miente por
omisión: enseña la promesa, no el resultado.
**Evidencia:** los intereses del público se elegían, se guardaban y salían en
el resumen de la campaña, pero el motor nunca se los mandaba a Meta: las
campañas salían a todo el país sin afinar. Igual el interruptor «deja que
Meta amplíe el público», que viajaba hasta el motor y ahí se descartaba con
un valor fijo. Meses funcionando a medias sin un solo error en pantalla.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando un servicio externo agrupa datos por día, hay que
averiguar en QUÉ zona horaria lo hace antes de calcular «hoy». Con
`toISOString()` se calcula el día UTC, y basta con que el servicio use otro
huso para que las cifras de hoy salgan en cero o falte el primer día entero.
**Evidencia:** Meta agrupa el gasto en la zona de la cuenta publicitaria
(Pacífico, en nuestro caso). La barra «Presupuesto hoy» marcaba $0.00 todas
las tardes, y al pedir métricas en UTC se perdía la primera noche de cada
campaña: los totales del portal salían por debajo de los de Meta.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** Safari en iPhone no dispara los eventos de carga de un
`<video>` que no se está reproduciendo. Cualquier cosa que espere
`loadeddata` para sacarle un fotograma se cuelga para siempre. La cura:
`playsInline` + un `play()/pause()` de arranque, escuchar también
`loadedmetadata`, y SIEMPRE un tope de tiempo que suelte la interfaz pase lo
que pase.
**Evidencia:** subir un video desde el teléfono dejaba «Subiendo video»
pegado en 100% eternamente. El archivo sí había subido; lo que se colgaba era
la captura de la miniatura, después de la subida.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** una app de Meta en modo Desarrollo solo deja entrar a
quien tenga rol en ella. Cualquier otra persona ve «Función no disponible» y
parece un fallo de nuestro sitio. Pasar a Live y el App Review de los
permisos se empiezan con semanas de antelación, no cuando ya hay clientes
esperando. Y ojo: un portafolio de negocio con restricción publicitaria no
puede ni conectar la app, y eso se apela aparte.
**Evidencia:** los primeros probadores invitados a JuditoADS no pudieron
conectar su Meta, y al ir a arreglarlo apareció encima que el portafolio
verificado del negocio estaba restringido para anunciar.
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** la rama `master` de este repo NO existe. GitHub redirige
`master` a la rama por defecto, así que el `raw` de CEREBRO.md contesta 200 y
parece que todo está bien — pero `git push origin master` crearía una rama
nueva y divergente en vez de aportar al hilo real. Hay que empujar a la rama
por defecto (`claude/judo-marketing-redesign-ci2rj5`) o crear `master` de
verdad una sola vez y mover el default ahí.
**Evidencia:** `git ls-remote --heads origin` lista cinco ramas y ninguna es
`master`, mientras que `curl` a la URL con `/master/` devuelve 200. La
instrucción "haz push a master" que llevan los chats de todos los proyectos
apunta a un fantasma.

---
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** un honeypot cuyo campo trampa se valida en el esquema no
sirve de nada. Si el validador rechaza el campo lleno, el bot recibe un error
de validación —que lee como "reintenta"— y la rama que descarta el spam en
silencio queda muerta. El esquema debe ACEPTAR el campo trampa y la lógica de
descarte va después. Y el mensaje de éxito falso debe ser idéntico carácter
por carácter al real, o el bot compara respuestas y aprende a dejarlo vacío.
**Evidencia:** con `company: z.string().max(0)` el envío de prueba con la
trampa llena devolvió "Please check the highlighted fields" sin ningún error
visible. Al soltar la validación, el mismo envío devolvió éxito falso y el log
del servidor confirmó que no se entregó nada.

---
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** poner `.env*` en `.gitignore` (lo que genera
`create-next-app`) también ignora `.env.example`. El repo llega a GitHub sin
ningún registro de qué variables hay que configurar, y el siguiente que clone
descubre las que faltan cuando algo se cae en producción. Hace falta
`!.env.example` después del patrón. Ojo: `git check-ignore -v` engaña, lista
el patrón de negación como si el archivo siguiera ignorado; la prueba real es
`git add --dry-run`.
**Evidencia:** el starter compilaba y subía limpio, pero `.env.example` —con
las tres variables sin las cuales el formulario de contacto no entrega nada—
no habría llegado nunca al repo.

---
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** Next.js 16 rompe patrones que todavía se escriben por
inercia: `middleware.ts` pasó a `proxy.ts`; `params` y `searchParams` son
Promises (y en `opengraph-image`/`icon`, el `id` también); `images.domains`
desapareció en favor de `remotePatterns`; y `next.config` ya no acepta la
clave `eslint` porque `next lint` no existe. El más traicionero es
`images.qualities`, que ahora vale `[75]` por defecto: un `quality={90}` no
da error, se degrada en silencio. Next trae sus propios docs dentro de cada
proyecto en `node_modules/next/dist/docs/` — conviene leerlos antes de asumir.
**Evidencia:** el build del starter falló con TS2353 por la clave `eslint`,
que en Next 15 era correcta.

---
### 2026-08-28 · Juditos · asistentes de IA
**Qué aprendimos:** en un bot con cola de trabajos, las notas internas del
sistema no pueden guardarse como un mensaje más de la conversación. El motor
decide si contestar mirando "¿el último mensaje es del contacto?"; si al
fallar se guarda una nota de error como último mensaje, la respuesta a esa
pregunta pasa a ser "no" y **todos los reintentos se saltan en silencio, para
siempre**. El trabajo queda marcado como hecho y el cliente nunca recibe
respuesta. La cura: filtrar las notas internas antes de esa comprobación.
**Evidencia:** el primer intento fallaba y se reprogramaba bien, pero el
segundo terminaba como DONE con el error todavía puesto. Con el filtro, los
tres intentos se agotan como debe ser y el fallo sale a la luz.

---
### 2026-08-28 · Juditos · asistentes de IA
**Qué aprendimos:** el modelo nunca es la fuente de verdad del dinero ni de
los hechos. La herramienta que registra un pedido ignora el precio que diga
el bot y lo saca del catálogo; la que agenda una cita comprueba el solape en
la base de datos antes de aceptar. Un modelo puede regalar un descuento o
prometer un hueco ocupado con toda la seguridad del mundo, y el cliente lo
va a exigir. Que la validación viva en la herramienta y no en el prompt: al
prompt se le puede dar la vuelta hablando, a un `SELECT` no.
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** en Next.js 16 el `proxy.ts` (lo que antes era
`middleware.ts`) tiene que estar al mismo nivel que la carpeta `app`. Si el
proyecto usa `src/`, va en `src/proxy.ts`, NO en la raíz. Puesto en la raíz no
da error, no avisa en el build y no aparece en los logs: simplemente no se
ejecuta nunca.
**Evidencia:** con el archivo en la raíz, `/` devolvía 404 en vez de redirigir
al idioma del visitante. El build salía verde y el único síntoma era la página
rota. Moverlo a `src/` lo arregló sin cambiar una línea de código.

---
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** la imagen de OpenGraph que genera Next se dibuja con
Satori, que NO es un navegador: un `<div>` con más de un hijo revienta el build
salvo que lleve `display: flex` explícito. Y ojo, dos trozos de texto seguidos
cuentan como dos hijos. Lo más simple es unir el texto en una sola plantilla de
cadena.
**Evidencia:** el build falló entero en `/en/opengraph-image` y
`/es/opengraph-image` con "Expected <div> to have explicit display: flex". El
resto del sitio compilaba perfecto, así que el fallo llegó al final del proceso.

---
### 2026-08-27 · JuditoWEBS · plantilla base
**Qué aprendimos:** la forma barata de hacer cumplir "un idioma por vista,
completo" es un tipo de TypeScript. Se declara un `Dictionary` con TODAS las
claves de texto del sitio y cada idioma tiene que satisfacerlo: si falta una
traducción, el build falla. Con tuplas (`[T, T, T]`) el mismo truco hace
cumplir la regla de tres — meter un cuarto servicio deja de ser un descuido y
pasa a ser una decisión que hay que escribir.
**Evidencia:** con esto, olvidar una cadena al traducir dejó de ser algo que
descubre el cliente en producción y pasó a ser un error de compilación.

---
### 2026-08-28 · Juditos · asistentes de IA
**Qué aprendimos:** en el prompt cacheado no puede entrar nada que cambie
entre mensajes —la fecha, la hora, el nombre del contacto—. La caché de
Anthropic funciona por prefijo exacto: un byte distinto invalida todo lo que
viene detrás y se paga el prompt entero otra vez, en cada mensaje. Lo estable
(negocio, tono, reglas, catálogo) va en el `system`; lo variable va en el
mensaje del usuario. Se comprueba mirando `cache_read_input_tokens`: si sale
cero mensaje tras mensaje, algo variable se coló en el prefijo.

---
### 2026-08-28 · Juditos · asistentes de IA
**Qué aprendimos:** el bot de un cliente es una vía de captación si se le
dan tres reglas, y un problema si no. (1) Dice quién lo construyó **solo si
le preguntan** — meterlo en saludos y despedidas convierte el servicio del
cliente en publicidad nuestra y molesta. (2) No habla nunca del modelo ni de
su proveedor: el crédito es de la casa, no de la tecnología. (3) No finge
ser humano; si le preguntan si es un bot, lo dice. Además de ser lo honesto,
varios países ya lo exigen por ley. Y conviene un interruptor por cliente:
siempre habrá uno que quiera marca blanca.

---
### 2026-08-30 · Curación (JudoMarketing) · —
**Qué se curó:** los aportes de las ramas `claude/kit-cerebro` (se mide no se
mira; el comentario no es prueba; la tipografía equilibra; un solo color de
acción; el material real manda; la serie de espaciado) y
`claude/footer-dos-sitios-1ctrw3` (creator vs sameAs en el schema) pasaron a
CEREBRO.md como reglas 9-15, y kit/cerebro quedó referenciado como el cerebro
profundo del kit.

---
### 2026-08-30 · Curación 2 (JudoMarketing) · —
**Qué se curó:** los seis aportes de Judito-Ads y los cuatro de JuditoWEBS
pasaron a CEREBRO.md como sección 3, «Reglas de construcción», ordenados
alrededor del patrón que comparten: lo que falla en silencio. Dos entradas
nuevas al checklist de entrega. Y se corrigió la instrucción de push que
apuntaba al fantasma `master` — el hallazgo de JuditoWEBS afectaba al prompt
que llevan todos los proyectos.

---
### 2026-08-30 · Curación 3 (JudoMarketing) · —
**Qué se curó:** los cuatro aportes de Juditos entran a CEREBRO.md como
subsección «Asistentes de IA» dentro de las reglas de construcción: el modelo
no es fuente de verdad (la validación vive en la herramienta, no en el
prompt), las notas internas fuera de la conversación, nada variable en el
prefijo cacheado, y las tres reglas del bot como vía de captación.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando dos apps de la casa se hablan por HTTP, una puede
estar completa y la otra no haber implementado su mitad. Next responde 405 al
método que falta, y en pantalla eso se ve igual que un botón roto. Al montar
un puente entre apps hay que probar el viaje ENTERO, no cada lado por su
cuenta — y el lado que llama debe distinguir «me dijeron que no» de «no me
contestaron», porque son problemas distintos.
**Evidencia:** el admin de judomarketing.net llevaba tiempo con los botones
de suspender y eliminar cuentas de JuditoADS. El puente estaba bien hecho y
hasta preveía el caso; lo que faltaba era el `POST` del otro lado. Cada clic
salía 405 y parecía un fallo del portal.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** al dar de baja algo que mueve dinero, el orden es la
función: primero se corta el gasto (anuncios, cobros) y solo después se toca
el registro. Y si el gasto no se puede cortar, la baja se NIEGA y dice por
qué. Una baja a medias deja anuncios corriendo sin dueño y cobros a un
cliente que ya no existe en el sistema — y nadie se entera hasta ver la
factura. Además, baja lógica antes que borrado físico: el historial de
facturación no se puede recuperar.
**Evidencia:** al implementar «eliminar cuenta» en JuditoADS, el caso que
más valor tiene es el que se niega: si Meta no acepta pausar las campañas
(token caducado, por ejemplo), no se borra nada y se le dice a
Administración qué campaña parar a mano.

---
### 2026-08-30 · Curación 4 (JudoMarketing) · —
**Qué se curó:** los dos aportes nuevos de Judito-Ads entran a las reglas de
construcción: el puente entre apps se prueba entero (y quien llama distingue
«me dijeron que no» de «no me contestaron»), y el orden de una baja que mueve
dinero — primero cortar el gasto, y si no se puede, negar la baja. Con esto
Judito-Ads ya implementó el POST que faltaba, así que los botones de suspender
y eliminar del portal dejan de dar 405.

---
### 2026-08-28 · Juditos · infraestructura
**Qué aprendimos:** montar una app hermana bajo judomarketing.net con un
rewrite tiene dos trampas que no salen en el build. La primera: los rewrites
de Next se **hornean en el build**, no se leen al arrancar — poner la URL en
las variables y reiniciar no hace nada, hay que volver a desplegar. La
segunda, peor: el middleware de idiomas de next-intl se traga la ruta y la
redirige a `/es/loquesea`, así que la app nunca carga. Cada app montada tiene
que estar excluida **en los dos sitios**: en el rewrite de `next.config.ts` y
en el `matcher` de `src/middleware.ts`.
**Evidencia:** con `JUDITOS_URL` puesta al arrancar, `/juditos` seguía dando
el 404 del sitio principal; solo apareció en `routes-manifest.json` tras
reconstruir. Y la exclusión del middleware ya estaba escrita para
`juditoads` desde antes — alguien pagó ese precio primero.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** comprobar una web «pidiendo las páginas de verdad» solo
vale si el servidor está sirviendo la compilación que acabas de hacer.
Reconstruir por debajo de un servidor ya arrancado no lo actualiza: sigue con
los trozos viejos, el navegador recibe una mezcla y pinta «Application error»
en pantallas que están perfectas. Es peor que no comprobar nada, porque manda
a cazar un fallo que no existe. Se mata el servidor y se arranca de nuevo
DESPUÉS de compilar. Y se comprueba que murió mirando el proceso, no el
puerto: aquí la herramienta del puerto no enseñó nada mientras el servidor
seguía vivo, y el segundo arranque falló en silencio con «address already in
use» dentro de su log.
**Evidencia:** 22 comprobaciones en rojo de golpe, con errores de hidratación
de React en pantallas que ni se habían tocado. No había ningún fallo: el
proceso que respondía llevaba tres minutos vivo con la compilación anterior.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando a una cuenta se le perdona el cobro (la del dueño,
una de demostración, la de un socio), la excepción tiene que ser SOLO de
dinero. Si se cuela en el permiso de entrar, esa cuenta deja de poder
suspenderse o darse de baja para siempre, y nadie lo nota hasta el día que
hace falta cerrarla. La regla que funciona: la excepción de cobro se salta lo
que pone la facturación (prueba vencida, pago fallido, cancelada) y NO se
salta lo que puso una persona a propósito (suspendida, dada de baja).
**Evidencia:** al dejar entrar gratis la cuenta del dueño, la primera versión
devolvía «sí» antes de mirar nada más. Con eso, un «suspender» desde el panel
de Administración se habría guardado en la base sin efecto ninguno: la cuenta
habría seguido entrando como si nada.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un error que se repite casi nunca es un error nuevo: es
el mismo de siempre, que nadie pudo identificar porque por el camino se le
cayó el dato que lo identifica. Cuando se envuelve un fallo ajeno, hay que
conservar SU código —no solo el texto—, y anotarlo antes de traducirlo a la
frase amable que ve el cliente. Y hay que separar tres cosas que se mezclan
en un solo «no se pudo»: lo que se arregla solo si se reintenta (un 500, un
límite de tasa), lo que arregla el cliente (un permiso), y lo que es culpa
nuestra. Con esa separación, una parte de los errores deja de existir sin
que nadie los vea, y la otra ya se puede buscar.
**Evidencia:** el selector de publicaciones traducía CUALQUIER fallo a
«no pudimos comunicarnos con Meta», sin registrar nada. Cuando el cliente
decía «me sale un error» no había absolutamente nada que mirar. La causa
más probable resultó ser lentitud —la llamada tardaba más que el tope de 8 s
en páginas con historia— y llevaba meses saliendo como error.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** `class MiError extends Error` con el `target` de
TypeScript sin fijar (o sea ES5) rompe la cadena de prototipos: el objeto
conserva todos sus campos y aun así `e instanceof MiError` da FALSO sobre el
mismísimo objeto que se acaba de lanzar. Es de los fallos más difíciles de
ver que existen, porque el dato está ahí delante y el `if` no entra: el
error se cae a la rama genérica y el usuario recibe el mensaje equivocado.
Toda clase de error propia lleva `Object.setPrototypeOf(this, X.prototype)`
en el constructor, y las decisiones importantes se toman con un guardia
propio (una marca, `X.es(e)`), no con `instanceof`.
**Evidencia:** salió en una prueba, no en producción: el aviso «reconecta tu
Facebook» podía degradarse a «no pudimos comunicarnos con Meta» sin que
nada fallara visiblemente. Estaba en las tres clases de error del proyecto.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** para saber qué arreglar primero no sirve un registro
línea a línea —a miles de usuarios son millones de filas que nadie lee— ni
sirve el orden de las quejas. Sirve un contador agrupado por (usuario, área,
tipo de fallo) y una lista ordenada por CLIENTES AFECTADOS, no por número de
veces: uno que reintenta cuarenta veces hace mucho ruido, pero un fallo que
toca a trescientos una vez cada uno es mucho más grave. Y la clave de
agrupación nunca lleva el texto del error, que el proveedor reescribe y
partiría el mismo fallo en diez.
**Evidencia:** con eso, «veo muchos errores repetidos» pasó de ser una
sensación a una lista de la que se puede sacar el primero y arreglarlo.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un «✅ listo» encima de una pantalla vacía es peor que un
error: le confirma a la persona que todo salió bien y a la vez no le da nada
con que seguir, así que se queda esperando algo que no va a pasar. Cuando un
proceso depende de requisitos que el usuario no controla ni conoce, hay que
enseñarle la lista de requisitos con el estado de cada uno y el arreglo al
lado — y el «listo» solo aparece si de verdad puede continuar. Y cuando no
se puede saber desde el código si le falta algo, se le PREGUNTA en vez de
adivinar: él es el único que sabe si lo que no vemos existe.
**Evidencia:** quien conectaba Facebook sin cuenta publicitaria veía
«✅ cuenta conectada» y una lista vacía. Mucha gente tiene su cuenta de
negocio pero sin compartir con su perfil personal: jura que la tiene, y la
tiene, solo que el sistema no la ve. Preguntar «¿está aquí tu cuenta?»
resuelve en un clic lo que ninguna comprobación automática podía decidir.
### 2026-08-28 · Juditos · infraestructura
**Qué aprendimos:** Vercel no ejecuta procesos que corren sin parar, así que
cualquier app nuestra con una cola de trabajos se despliega rota en silencio:
recibe y no procesa. La forma que funciona son dos caminos sobre el mismo
código: el webhook responde al que llama y **sigue trabajando con
`waitUntil()`** con la función viva, y un cron cada minuto recoge lo que haya
quedado. El cron al minuto necesita plan Pro; en Hobby corre una vez al día y
deja de ser red de seguridad.
**Evidencia:** el portal encolaba los mensajes y ninguno se contestaba,
porque `npm run worker` simplemente no existe allí.

---
### 2026-08-28 · Juditos · infraestructura
**Qué aprendimos:** un despliegue puede fallar por pedir credenciales que no
necesita. `prisma generate` solo lee el schema, pero exigía DATABASE_URL y
tumbaba el build; y el cliente de base de datos, si se construye al importar
el módulo, hace que el análisis de rutas de `next build` también las pida.
La regla: **construir no debería necesitar acceso a la base de datos**.
Cliente perezoso (se crea en el primer uso) y config que lea las variables
con `process.env` en vez de con helpers que lanzan si faltan.
**Evidencia:** cinco despliegues seguidos en Error, todos en `npm install`,
antes de que nadie mirara los logs.

---
### 2026-08-28 · Juditos · infraestructura
**Qué aprendimos:** una variable de entorno **declarada pero vacía** no es lo
mismo que ausente, y rompe distinto. Los paneles se llenan de marcadores
vacíos que alguien dejó preparados; si el código valida tipos, un `""` donde
se espera un número tumba la app entera con "Invalid input" y el motivo solo
aparece en los logs de ejecución, no en el build. Conviene tratar la cadena
vacía como ausente antes de validar, para que el valor por defecto entre.
**Evidencia:** `WORKER_POLL_MS=""` devolvía 500 en todas las rutas de la app.

---
### 2026-08-28 · Juditos · precio de un producto con IA
**Qué aprendimos:** el precio de un servicio con IA hay que **medirlo antes de
publicarlo**, y el modelo que se elige es la diferencia entre ganar y perder.
Con 3 bots y 2.000 mensajes al mes: Opus cuesta $40,70, Sonnet $16,28 y Haiku
$8,14. Sobre un plan de $20, Opus pierde el doble de lo que cobra. Bajar de
modelo no es recortar calidad **si la arquitectura no le pide al modelo que
recuerde datos**: precios, stock y huecos de agenda se validan contra la base
dentro de las herramientas, así que al modelo solo se le pide conversar bien.
**Evidencia:** el plan iba a salir a $20 con Opus por 2.000 mensajes; el
cálculo con los precios reales lo paró antes de escribirlo en la web.

---
### 2026-08-28 · Juditos · precio de un producto con IA
**Qué aprendimos:** el gasto que no se ve en un bot no son los mensajes, es
**mantener su "cerebro" caliente en la caché**. Se paga aunque no escriba
nadie, y se multiplica por cada bot. Con TTL de una hora la escritura cuesta
**2× el precio de entrada** (con 5 minutos, 1,25×), y eso hay que meterlo en
la cuenta: tres cerebros de 4.000 tokens costaban $8,64 al mes solo en
mantenerse vivos. Cada lectura renueva la vida de la caché, así que el TTL
largo sale a cuenta con tráfico seguido y sale caro con tráfico goteando.
**Evidencia:** el primer cálculo del margen se hizo con 1,25× y daba 67%; con
el multiplicador correcto bajaba a 59%, y en Opus pasaba de "justo" a
"pierdes dinero".

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** al arreglar un patrón hay que barrer TODOS los sitios
donde vive, no el primero que duele. Si el mismo trabajo está hecho dos
veces en dos archivos —un ayudante para leer y otro para escribir, una
utilidad copiada entre módulos—, arreglar uno deja el otro roto y encima da
la sensación de estar resuelto, que es lo peor de todo: nadie vuelve a
mirarlo. Después de tocar algo así, `grep` por la función, por el nombre y
por el patrón, y se arreglan todos en el mismo cambio.
**Evidencia:** se arregló que los errores de Meta conservaran su código en
las llamadas de LECTURA y se quedaron sin arreglar las de ESCRITURA, que
viven en otro archivo con su propio ayudante. O sea que justo el camino que
más se rompía —publicar y promocionar publicaciones— siguió lanzando
errores ciegos un día más, y con la sensación de estar ya resuelto.

---

### 2026-08-28 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un camino sin pruebas no se rompe una vez, se rompe
tres. Cada arreglo se hace a ciegas encima de lo que tocó el anterior, y
como no hay nada que fije lo que el proveedor acepta, el arreglo de hoy
reintroduce el fallo de la semana pasada. La regla que funciona: cuando un
mismo flujo falla por segunda vez, lo primero no es arreglarlo — es
escribirle la prueba, con el proveedor simulado y con los errores REALES
metidos dentro, con su texto y su número. Cuesta una hora y evita la
tercera.
**Evidencia:** el flujo de promocionar una publicación se rompió tres veces
en producción sin tener una sola prueba. Al escribirla por fin, encontró un
fallo nuevo en la primera ejecución — uno que ya estaba desplegado y que
nadie había notado.

---

### 2026-09-04 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un estado que depende de un tercero no se puede guardar
y dar por bueno: hay que volver a preguntarlo. Guardar «conectado» el día
que la persona autorizó y seguir enseñándolo meses después no es un caché,
es una afirmación que envejeció sin que nadie la revisara — y el tercero
revoca accesos sin avisar a nadie. La forma que funciona: preguntar de
verdad, guardar la respuesta CON su fecha, y volver a preguntar cuando esa
fecha envejece. Y ponerlo donde se ve, no solo en la pantalla del ajuste:
el fallo se lo encuentra la persona haciendo cualquier otra cosa.
**Evidencia:** un cliente fue a actualizar su publicidad, Meta le contestó
que su cuenta estaba desconectada, y la pantalla de cuentas le seguía
enseñando todas las palomitas verdes. Buscó el fallo media hora donde no
estaba. Meta había revocado el token —pasa al cambiar la contraseña, al
quitar la app, o a los 60 días— y no avisa.

---

### 2026-09-04 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** al construir un aviso, el falso positivo cuesta más que
el falso negativo. Un aviso que salta cuando no toca se deja de leer, y
entonces tampoco sirve el día que sí toca. Así que la condición tiene que
ser lo que el tercero dice EXPLÍCITAMENTE, no cualquier cosa que salga mal:
un timeout, un 500 o un límite de tasa son el proveedor teniendo un mal
rato, no el usuario con un problema. Ante la duda, callarse y dejar el
estado como estaba.
**Evidencia:** el chequeo de conexión con Meta distingue tres respuestas y
no dos: viva, caída, y «no se sabe». Solo la segunda enciende el aviso. La
prueba que lo fija tiene tantos casos de «esto NO es una desconexión» como
de «esto sí lo es».

---

### 2026-09-05 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando se arregla algo que llevaba tiempo ignorándose en
silencio, se heredan de golpe todos los conflictos que ese silencio tapaba.
Una opción que el usuario elegía y el código descartaba no estaba «sin
efecto»: estaba evitando chocar con las reglas del proveedor. Al empezar a
respetarla, el choque sale — y sale en producción, en la cara de quien la
había elegido. La regla: después de hacer que una opción por fin cuente, hay
que probarla CONTRA las reglas del tercero en sus combinaciones, sobre todo
con los valores que vienen por defecto, porque esos los tiene todo el mundo.
**Evidencia:** se arregló que el interruptor «deja que la plataforma amplíe
el público» llegara de verdad a Meta, después de meses clavado en apagado.
Como viene encendido de fábrica, a partir de ahí cualquiera que además
bajara el tope de edad recibía un rechazo del conjunto entero: Meta no
acepta un máximo de edad firme junto a ese público. Mientras la opción se
ignoraba, el conflicto no existía.

---

### 2026-09-05 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando dos ajustes del usuario se contradicen y el
proveedor solo admite uno, gana el que la persona eligió a mano, no el que
venía por defecto. Mover un deslizador hasta un número es un acto
deliberado; un interruptor encendido de fábrica casi nunca se ha mirado. Y
la decisión se le cuenta JUNTO al ajuste, no en el resumen final: enterarse
al final de que lo que dejaste puesto no se aplicó es lo que hace desconfiar
de la herramienta entera.
**Evidencia:** con un tope de edad, se apaga el público automático y se
avisa ahí mismo de por qué y de cómo recuperarlo (subir el máximo). Ninguna
de las dos opciones se traiciona en silencio.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** unas instrucciones se escriben con las palabras que la
persona TIENE DELANTE, no con las que uno traduciría. Si su herramienta está
en inglés, cada botón va citado en inglés aunque la explicación vaya en su
idioma; traducirlo es obligarle a adivinar la correspondencia, y con eso se
rinde. Y toda instrucción necesita su salida: «si esto no aparece en tu
pantalla, sáltalo». Sin esa frase, lo que falta no se interpreta como «no
aplica» sino como «no lo encuentro, no sirvo para esto» — y la persona se
queda parada en un paso que no existía.
**Evidencia:** una guía de trámite escrita con los nombres traducidos al
español para un panel en inglés terminó en «no entiendo ni papa y no veo
algunas cosas de las que me hablas». Rehecha pantalla por pantalla, con cada
control entrecomillado tal cual sale, la explicación al lado y una salida
explícita en cada paso que podía no aparecer.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** que una cosa exista en la API no significa que la
interfaz la enseñe. Son dos superficies distintas del mismo sistema y no
coinciden: la API lista estados internos, restos y registros que el panel
oculta a propósito. Mandar a alguien a pulsar algo que solo se ha visto en
una respuesta JSON es mandarlo a buscar lo que no está. Antes de convertir
un dato de la API en un paso manual, hay que confirmarlo en la pantalla —
una captura suya vale más que el listado— y, si no se puede confirmar,
decirlo así en vez de darlo por hecho.
**Evidencia:** dos permisos que la API devolvía como rechazados no aparecían
en el panel del usuario. Se le pidió borrarlos; no existían para él.
Comprobado después que estaban fuera de la solicitud
(in_current_submission: false), o sea que ni siquiera había nada que borrar:
el paso entero sobraba.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando el que evalúa publica su rúbrica, se escribe
contra la rúbrica, no contra la intuición de «suena flojo». Meta dice
literalmente las cuatro preguntas que cada descripción de permiso tiene que
contestar y qué tiene que verse en el video; un texto corto que las conteste
las cuatro vale más que uno elegante que conteste dos. Y la rúbrica también
dice qué NO hacer: prometer en el texto algo que el video no enseña es la
causa «could not reproduce». Así que cada afirmación se comprobó contra el
código antes de escribirla (qué endpoint, qué campos) y cada texto termina
señalando en qué toma del video se ve.
**Evidencia:** el usuario preguntó si sus textos eran «muy mundanos». No era
eso: el rechazo anterior fue por pedir un permiso que la app no usa, y los
siete textos nunca se habían revisado. Se rehicieron con la estructura de
las cuatro preguntas, citando endpoint y campos verificados, sin adornos.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** el riesgo más grande de un trámite suele estar en lo que
uno da por obvio de su propio producto. Meta rechaza el envío ENTERO si el
revisor «no encuentra el login con Facebook». En JuditoADS ese login está
dentro, en la pantalla de cuentas, y la entrada es con correo — una decisión
correcta de producto que para un revisor parece que la integración no
existe. Eso no se arregla en el código: se arregla en las instrucciones al
revisor, diciéndole dónde está y por qué. Antes de mandar nada a revisión,
leer la lista de errores comunes del evaluador y preguntarse cuál de ellos
parece cierto DESDE FUERA aunque no lo sea.
**Evidencia:** las instrucciones al revisor se escribieron alrededor de ese
punto: dónde está «Connect with Facebook», que la cuenta de prueba abre en
demo y cómo reproducir cada permiso desde ahí.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando la persona dice «¿por qué no lo haces tú, tienes
acceso a todo?», la respuesta útil no es explicar mejor el comando: es
quitar el comando. Y la premisa hay que corregirla sin rodeos: no se tiene
acceso a todo, y a los secretos de producción (tokens, base de datos) no se
tiene a propósito — ese mismo muro es el que protege a la persona de
cualquiera que entre en la sesión. Lo que sí se puede hacer es mover la
tarea a donde el secreto ya vive: el servidor del panel de administración
guarda el token, así que un botón ahí hace lo mismo que el curl sin que la
persona toque una terminal ni copie el token a ningún sitio. La regla:
«hazlo tú» sobre un secreto ajeno se contesta con un botón, no con un
tutorial.
**Evidencia:** la cuenta del revisor de Meta solo se podía crear con curl y
el token de administración en la mano. Se puso una tarjeta en la pestaña de
JuditoADS del panel: se escribe la contraseña, se pulsa, y la orden viaja
por el mismo puente que ya usaban suspender y eliminar.

---

### 2026-09-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un botón que dice X y hace X′ es peor que un botón que
no existe. «Eliminar» marcaba la cuenta como dada de baja y la dejaba en la
lista; «Suspender» suspendía, pero el listado no lo decía, así que la fila
seguía ofreciendo «Suspender». Todo funcionaba por dentro y para la persona
nada funcionaba, porque lo único que ve es la lista después de pulsar. La
regla: una acción de administración se comprueba MIRANDO LA LISTA después,
no leyendo el 200 de la API. Y cuando el resultado cambia el estado, la
lista tiene que traer ese estado; si no, el botón contrario nunca aparece.
**Evidencia:** la pestaña de JuditoADS tenía los tres botones desde hacía
semanas y la persona pidió «permíteme borrar cuentas». Se hizo borrado
real (con las guardas de gasto y cobro por delante), el listado manda
`suspendida`/`dadaDeBaja`, la columna de acciones va fija para que no se
pierda fuera del borde, y el mensaje enseña el detalle en vez de un ✓.
### 2026-08-28 · Juditos · cuentas compartidas entre productos
**Qué aprendimos:** cuando dos productos de la casa tienen que compartir
cuenta, la respuesta NO es copiar la tabla de usuarios en las dos bases. Dos
copias de una contraseña son dos sitios que se pueden filtrar y dos
registros que se desincronizan el día que alguien cambia su correo. Lo que
funciona: uno de los dos es el dueño de la identidad (el que cobra y donde
la gente se registra) y el otro le pregunta. Si comparten dominio, la cookie
de sesión llega sola de un lado al otro, así que basta un endpoint que
devuelva "de quién es esta cookie" a quien la traiga. Sin secreto compartido:
la cookie ES la credencial, y ese endpoint solo devuelve los datos de quien
la trae.
**Evidencia:** Juditos tenía su propia tabla de usuarios y su propio login.
El dueño intentaba entrar con su cuenta de Judito Ads y le decía que no
existía. No era un fallo de contraseña, eran dos registros distintos y solo
uno tenía usuarios de verdad.

---

### 2026-08-28 · Juditos · multi-zona con basePath
**Qué aprendimos:** en un sitio partido en zonas (`/`, `/juditoads`,
`/juditos`), un `redirect("/otra-zona")` desde dentro de una zona sale con
el prefijo de esa zona pegado delante: desde Juditos, `/juditoads/login` se
convierte en `/juditos/juditoads/login`. Todo salto entre zonas tiene que ir
con dirección completa, y el host hay que sacarlo de `x-forwarded-host`: la
petición llega reenviada al despliegue de Vercel, y el host que se ve desde
dentro no es el que ve la persona.
**Evidencia:** el middleware de Judito Ads guardaba el destino sin el
prefijo, así que quien entraba a `/juditoads/app` sin sesión acababa después
del login en `judomarketing.net/app`, que no existe.

---

### 2026-08-28 · Juditos · middleware de Next
**Qué aprendimos:** `NextResponse` construye una URL con lo que haya en la
cabecera `Location`, y una ruta relativa no es una URL válida. No falla la
redirección: falla el middleware entero, con
`MIDDLEWARE_INVOCATION_FAILED` y un 500 antes de llegar a ninguna página. Si
hace falta redirigir, siempre dirección completa.
**Evidencia:** se cambió a Location relativo justamente para no sacar a
nadie del dominio, y el portal entero devolvió 500 a todo el que entrara sin
sesión. El error solo aparece en los logs de ejecución, con un
`TypeError: Invalid URL` sin ninguna pista de dónde.

---

### 2026-08-28 · Juditos · dos portales que se rebotan
**Qué aprendimos:** cuando el portal A manda al acceso de B y B devuelve a
A, si A no reconoce la sesión el navegador se queda rebotando entre los dos
para siempre, con la pantalla en blanco. Hace falta un sitio donde parar: una
ruta que reparta (mira quién eres y te manda a tu portal) con una marca de
"ya vengo de vuelta". Si al volver sigue sin reconocerte, no redirige otra
vez: lo dice y ofrece reintentar. Cuesta veinte líneas y convierte una caída
del otro servicio en un mensaje en vez de un cuelgue.
**Evidencia:** lo mismo hace falta para quien tiene cuenta pero no ha
contratado el producto: si la página protegida le echa al login y el login le
devuelve a la página protegida, el bucle es el mismo. Ahí el reparto le lleva
a "todavía no tienes esto, actívalo", que es la respuesta correcta.

---

### 2026-08-30 · AC-Customs · la voz del titular
**Qué aprendimos:** «promesa dicha por una persona» no significa coloquial.
La persona que habla en el H1 es un profesional que cotiza, no un amigo que
exagera. La prueba: si el titular podría decirse en broma, está mal escrito.
El registro de la casa es «Moderniza el interior de tu auto», nunca «Te
lleno el techo de estrellas».
**Evidencia:** el primer hero de AC Customs decía «Te lleno el techo de
estrellas» y la reacción del dueño fue literal: «me dio fue risa jajaja,
debe ser algo más profesional». El titular que sí pasó fue «Moderniza el
interior de tu auto».

---

### 2026-08-30 · AC-Customs · el efecto que el cliente describe
**Qué aprendimos:** cuando el cliente describe un efecto con precisión —
«luces que salgan del fondo de tu pantalla y vayan subiendo poco a poco
desvaneciéndose lentamente, solo a los orillos» — eso es una especificación,
no una inspiración. Se construye ESE movimiento, con ese origen, esa
dirección y ese desvanecimiento. Interpretarlo (resplandores fijos en las
esquinas) se recibe como no haberlo hecho.
**Evidencia:** la primera entrega llevaba brillos de esquina y la respuesta
fue «con respecto a lo que te pedí, no lo hiciste». La segunda llevaba
cometas naciendo abajo y subiendo por los orillos, y esa quedó.

---

### 2026-08-30 · AC-Customs · neón que se deja leer
**Qué aprendimos:** el neón en pantalla es luz DETRÁS de la letra, nunca
letra rellena de color o degradado: letra blanca con `text-shadow` contenido
(6px al 50 %, 22px al 32 %, 55px al 22 % del color de familia). El brillo
tiene presupuesto: si un texto cuesta leerse, sobra brillo. Y toda luz
animada se difumina — blur, degradado suave en AMBOS extremos, sin cabeza
blanca, opacidad con tope (.55) — o deja de parecer luz.
**Evidencia:** dos rondas de corrección del dueño, con sus frases: «mejor
estaría la letra con luz de neón atrás» sobre los titulares rellenos de
degradado, y «parece un palo de color, debe difuminarse mejor» sobre los
cometas nítidos de 2 px con cabeza brillante. Los valores finales están en
`docs/DISENO.md` del repo accustoms-miami.

---

### 2026-08-30 · AC-Customs · profundidad en fondo oscuro
**Qué aprendimos:** sobre fondo oscuro, la profundidad se hace con luz: las
tarjetas iluminan con el color de su familia (borde y resplandor que suben
al pasar el cursor), las secciones encienden al entrar en pantalla. Tarjetas
planas sobre fondo oscuro leen como maqueta sin terminar. Y cuando aún no
hay fotos reales, no se ponen marcadores grises: se dibujan escenas
vectoriales de referencia en el lenguaje del sitio, se dejan si se ven bien
y se reemplazan por las fotos del cliente cuando lleguen.
**Evidencia:** el veredicto de la versión con tarjetas planas fue «siento
que el diseño estuvo muy pobre... los cuadros con texto deberían iluminar,
así le das profundidad». Las escenas vectoriales (arco estrellado, puerta
con barrido ambiental, pantalla CarPlay) pasaron su prueba de «si quedan
bien las dejas, si no las quitas».

---

### 2026-08-30 · AC-Customs · página de citas
**Qué aprendimos:** una cita de servicios se pide con selección MÚLTIPLE y
estimado sumado — la gente contrata techo y ambiente en el mismo carro — y
si el negocio cobra directo, la página lo dice visible: «aquí no se cobra
nada; el pago es directo con el taller el día del servicio». Quita el miedo
de sacar la tarjeta y refleja cómo cobra el negocio de verdad.
**Evidencia:** correcciones directas del dueño a la primera versión: «que
puedan contratar más de un servicio, no solo uno» y «se cobra al cliente,
no por la página».

---

### 2026-08-30 · JudiMental · la marca de un app
**Qué aprendimos:** el nombre se verifica ANTES de encariñarse: tiendas (la
API de búsqueda de iTunes y Google Play), marcas registradas (USPTO, EUIPO)
y dominio (RDAP). Un nombre que suena libre puede chocar con una marca
registrada de un rubro vecino. Y el logo nunca es texto con una fuente
instalada: el wordmark se traza a caminos SVG (con fontTools: contornos,
kerning y todo), para que se vea idéntico en cualquier máquina y tienda.
**Evidencia:** «JuniAPP» chocaba con JUNI, marca ya registrada por Juni
Technology AB en software. La verificación salió a tiempo: el mismo día se
pivotó a JudiMental, se verificó limpio y el dueño compró judimental.com.
El wordmark trazado está en `assets/marca/` del repo juniapp.

---

### 2026-08-30 · Mil-Colores · el nombre vuelto función
**Qué aprendimos:** el mejor nombre de marca es el que se puede volver
función. Mil Colores dejó de ser solo un nombre cuando la pregunta central
de la app pasó a ser «¿De qué color estás hoy?»: el registro emocional del
día se hace eligiendo un color, y el historial es una malla de colores que
enseña el proceso sin una sola cifra. Antes de inventar mecánicas para una
app, mirar si el nombre ya trae una.
**Evidencia:** la pantalla «Tu proceso» del lienzo de Mil Colores: «los
primeros días casi todo era gris; los últimos ya no» dicho con puntos de
color, sin números ni gráficas.

---

### 2026-08-30 · Mil-Colores · el portal del profesional
**Qué aprendimos:** en una app de acompañamiento, el lado del profesional
solo pide las decisiones que únicamente esa persona puede tomar (qué sube,
audio o video, portada, a qué serie va) y nada más. Su panel muestra
TOTALES, nunca personas: puede ver que la calma subió, no quién está mal —
esa línea es lo que hace la app segura de usar y de recomendar. Y el
teléfono de crisis jamás se inventa ni se deja bonito de relleno: va como
hueco marcado hasta tener el real del país.
**Evidencia:** el portal de Hulda quedó en tres pantallas (subir, panel,
sillas de cordialidad) porque todo lo demás no era decisión de ella. El
panel agregado quedó anotado en el lienzo como decisión a confirmar con
ella.

---

### 2026-08-30 · Mil-Colores · revisión sin login
**Qué aprendimos:** para que el cliente final (o su cliente) revise un
diseño sin cuenta, el formato es una página-galería con las imágenes
embebidas, publicada como artifact: esa sí puede hacerse pública con el
interruptor de compartir. El lienzo de diseño con capacidad de exportar NO
sirve para eso — solo se comparte dentro de la organización.
**Evidencia:** Hulda necesitaba ver Mil Colores sin log in; el lienzo no
podía hacerse público y la galería de imágenes sí.

---

### 2026-08-30 · La casa · a qué rama van los aportes
**Qué aprendimos:** la advertencia del 27 envejeció: `master` ya existe, es
la default y carga los aportes más nuevos; la rama
`claude/judo-marketing-redesign-ci2rj5` se quedó atrás. La regla que no
envejece: antes de empujar, `git ls-remote --symref origin HEAD` y mirar en
qué rama está la última entrada de ESTE archivo; se empuja a la que va
adelante.
**Evidencia:** hoy este archivo tenía 545 líneas en `master` y 486 en la
rama del rediseño. Seguir la instrucción del 27 al pie de la letra habría
mandado los aportes nuevos a la rama vieja.

---

### 2026-08-30 · Todos · la vara del dueño
**Qué aprendimos:** hoy hubo tres proyectos y la distancia entre la primera
entrega y la aprobada fue siempre la misma: (1) lo que el cliente describe
se construye literal antes de interpretarlo; (2) la voz es profesional
aunque la regla diga «promesa dicha por una persona» — persona seria, no
colega bromeando; (3) los efectos existen para dar profundidad, no para
verse: luz detrás de la letra, brillo con tope, todo difuminado, y si algo
cuesta leerse, sobra efecto. Una entrega que ignora cualquiera de las tres
se recibe como «ni cerca», aunque técnicamente esté bien hecha.
**Evidencia:** el mismo dueño, el mismo día: «el diseño estuvo muy pobre»
sobre la v1 de AC Customs y «excelente» sobre la v3, separadas solo por
esas tres correcciones. Y su cierre: «mira la diferencia del website que tú
me entregaste a este; no están ni cerca uno del otro».

---

### 2026-08-28 · Juditos · formularios largos
**Qué aprendimos:** un formulario que la gente tarda veinte minutos en
rellenar no se sirve dentro del cascarón de la página de ventas. Esa
cabecera está hecha para captar (entrar, comprar, ver precios) y todos sus
botones son salidas: uno manda a identificarse cuando no hace falta
identificarse para nada, y el botón de comprar empieza una solicitud nueva
encima de la que ya estaba a medias. Mientras alguien está rellenando, la
única navegación que debe existir es la del propio formulario, con los pasos
a la vista y el logo como única puerta.
**Evidencia:** "cuando estoy creando un judito me pide entrar, y quiero mi
judito, no debería salir si ya lo estoy creando". El formulario no pedía
nada: era la cabecera heredada de la landing.

---

### 2026-08-28 · Juditos · enlaces con estado dentro
**Qué aprendimos:** si el paso 2 de un proceso vive en una URL con un id
dentro, quien cierra la pestaña sin apuntarla se queda sin forma de volver, y
lo que escribió sigue guardado en la base sin que nadie pueda alcanzarlo. El
autoguardado no sirve de nada si se pierde la llave. Una cookie con el id de
lo que dejó a medias cuesta diez líneas y convierte "empiezo otra vez desde
cero" en "sigue donde lo dejaste".
**Evidencia:** el cuestionario guardaba con cada tecla y aun así una pestaña
cerrada dejaba la solicitud inalcanzable.

---

### 2026-08-28 · Juditos · multi-zona y etiquetas <a>
**Qué aprendimos:** en una app servida bajo un prefijo (`/juditos`), Next se
lo pone solo a lo que pasa por `<Link>` y por el router. Una etiqueta `<a>`
con ruta absoluta se va tal cual, así que `href="/clientes/x"` acaba en el
dominio raíz, que es OTRA aplicación. Y en local, sin prefijo, funciona
perfecto: es un fallo que solo existe en producción y solo al pulsar ese
botón concreto, así que no se encuentra mirando el código, se encuentra
cuando un cliente lo reporta. La regla: dentro de una `<a>`, o va envuelto en
un ayudante que pone el prefijo, o es una dirección de otra zona a propósito.
Y encima se pone un script que recorre el código y para el build si aparece
otra.
**Evidencia:** seis de golpe, incluido el botón de conectar la cuenta de Meta
—el paso sin el cual no funciona nada del producto—.

---

### 2026-08-28 · Juditos · cerrar sesión con cuenta compartida
**Qué aprendimos:** cuando dos productos comparten cuenta, "cerrar sesión"
tiene que significar lo mismo en los dos. Borrar solo la cookie propia deja a
la persona dentro del otro, y si el otro es el dueño de la identidad, al
recargar vuelve a estar dentro del primero: el botón parece roto porque hace
justo lo que dice, pero no lo que hace falta. Compartiendo dominio, cada
portal puede borrar las dos cookies, y eso es más fiable que mandar al
navegador de uno a otro para que cada uno borre la suya (menos saltos, y no
se queda a medias si el otro no responde). Y después de salir hay que ir a
una página pública: quedarse en la protegida hace que el guardia mande otra
vez al acceso, y salir acaba pareciendo un intento de entrar.
**Evidencia:** "No veo botón de log off cuando estoy en mi cuenta". El botón
estaba; lo que no hacía era sacar a nadie.

---

### 2026-08-28 · Juditos · lo que decide quién es dueño de qué
**Qué aprendimos:** el identificador de la cuenta a la que se engancha algo
que se crea NUNCA puede venir de un campo del formulario, ni siquiera oculto.
Un campo oculto lo cambia cualquiera desde la consola del navegador. Sale de
la sesión, en el servidor, siempre.
**Evidencia:** la contratación guardaba el id de la cuenta desde un `<input
type="hidden">`. Con el id de otra persona, la solicitud habría aparecido en
el portal de esa persona, con el nombre de su negocio, su plan y su consumo.

---

### 2026-09-09 · Juditos · SaaS de asistentes
**Qué aprendimos:** traducir un producto entero se hace en un solo cambio
y con un diccionario tipado, no página a página. El truco que evita que se
escape una frase: el diccionario en inglés define la FORMA (`Dict = typeof
en`) y el español se declara como `const es: Dict`. Así el compilador señala
cada clave que falta o sobra, y una página que usa una clave inexistente no
compila. Los textos que llevan números o nombres van como funciones
(`pending(n)`, `juditoOf(name)`) en vez de concatenar, porque el orden de
las palabras cambia de un idioma a otro. Y el idioma no se resuelve una vez
por componente: una sola función de servidor lee las cookies en orden de
prioridad (la propia, la del producto hermano, la del sitio padre) y un
proveedor de cliente reparte el resultado. Los correos y los datos que se
crean solos (el cliente de ejemplo, el saludo por defecto) reciben el idioma
como parámetro explícito; nunca lo adivinan.
**Evidencia:** Juditos pasó de solo español a inglés por defecto con cambio
por bandera en una tarde. Lo que rompió el compilador fueron exactamente los
dos sitios que se habrían olvidado: una ruta de prueba de correo que llamaba
a la plantilla sin idioma, y la factura que leía el idioma del Judito sin
haberlo pedido en la consulta. Sin el tipo, los dos habrían salido en
producción en el idioma equivocado sin que nadie lo viera.

---

### 2026-09-16 · La casa · ramas del repo
**Qué aprendimos:** las advertencias del 27 y del 30 de agosto quedan
cerradas. `master` contiene todo lo del rediseño y es la rama de producción
(Vercel → Settings → Git → Production Branch = `master`). Quedan cuatro ramas
de trabajo: `master` (Judo Marketing), `juditoads`, `juditos` y
`ads-and-sell-strategies`. Las ramas viejas se archivaron como ramas
`archivo/...` (sin trabajo nuevo encima); no se perdió nada. Lo que se empuja a `juditoads` o `juditos`
no sale a producción hasta que se une a `master`.
**Evidencia:** durante dos semanas Vercel desplegó desde
`claude/judo-marketing-redesign-ci2rj5` mientras GitHub decía que la default
era `master`. Los aportes que fueron a `master` no se desplegaban y los
cambios del rediseño no estaban en la default. Una sola rama de producción,
y que sea la default, corta ese doble camino.

---

### 2026-09-21 · Juditos · App Review de Meta
**Qué aprendimos:** «el revisor no encuentra el login» no se arregla con
instrucciones cuando el login de verdad no existe desde fuera. Juditos no
tenía puerta propia: /login mandaba al acceso con correo de JuditoADS, y el
diálogo de Facebook de la app JUDITOS solo se abría desde el back office,
para el equipo. Con una cuenta sin rol, sin contraseña y sin que nadie le
prepare nada, el revisor no llegaba a ningún diálogo de esta app: eso es
7.a aunque el código del OAuth esté perfecto. La regla: si una app tiene
su propia app de Meta, tiene su propia puerta con «Continuar con Facebook»
en la primera pantalla, aunque las cuentas vivan en otro portal. Y las
cuentas compartidas no son excusa: el otro portal expone un puente que
recibe el token de Facebook, pregunta a Meta de qué app es (/app) y de
quién es (/me), y devuelve la sesión de la casa. Sin secreto compartido:
el token es la credencial, igual que la cookie lo era en el puente de ida.
**Evidencia:** la app JUDITOS llevaba 0 llamadas a la API en 30 días
(`call_volume`), porque nadie había podido completar nunca el OAuth. Y no
era solo la puerta: cada salida del callback se construía con `new
URL(ruta, request.url)`, que dentro de una función de Vercel lleva el host
interno del despliegue. En producción, sin sesión, el arranque del OAuth
mandaba a `ai-assistants-ashy.vercel.app/login`, que es la pantalla de
acceso de Vercel. Un revisor habría visto un login de Vercel y habría
cerrado el caso. Ahora todas las salidas van con `x-forwarded-host` y el
prefijo, y hay un recorrido de 59 comprobaciones contra `next start`
(`pruebas/puerta.e2e.mjs`) que lo fija.

---

### 2026-09-21 · Juditos · App Review de Meta
**Qué aprendimos:** los ids de Facebook son por app. La misma persona tiene
un id distinto en la app de anuncios y en la de mensajes, así que «ya
entró con Facebook en JuditoADS» no sirve para reconocerla en Juditos:
hacen falta dos columnas (`facebookUserId`, `facebookJuditosId`) y dos
comprobantes de alta distintos, con una marca de origen dentro para que el
de una puerta no valga en la otra. Enlazar por correo tampoco: cualquiera
con un Facebook se quedaría con la cuenta de otro. La única identidad que
cruza apps es el correo que la persona escribe, y ese solo se acepta si
está libre.
**Evidencia:** la prueba del puente que más costó escribir fue la que
comprueba que un token de la app de JuditoADS NO entra por el puente de
Juditos, y que el comprobante de alta de una puerta no vale en la otra.
Las dos habrían pasado sin querer con una sola columna.

---

### 2026-09-21 · Juditos · App Review de Meta
**Qué aprendimos:** un permiso que la app no puede enseñar en video no se
pide, aunque el código lo use. Meta exige por permiso un screencast y una
llamada real en 30 días; los de WhatsApp necesitan una cuenta de WhatsApp
Business conectada, que la app todavía no monta. Pedirlos «por si acaso»
es un «could not reproduce» seguro que arrastra al resto del envío. La
lista de permisos se parte en tandas revisables (`SCOPES_MENSAJES`,
`SCOPES_WHATSAPP`) y una variable decide cuál se pide hoy; la pantalla del
cliente solo echa en falta lo que se pidió. Y al revés: dos permisos que el
código sí usaba (`pages_read_user_content`, `pages_manage_engagement`) no
estaban en el envío. La lista del envío se saca del código, en las dos
direcciones, nunca de memoria.
**Evidencia:** el envío en borrador de JUDITOS tenía los tres de WhatsApp
y le faltaban los dos de comentarios. `public_profile` estaba en
`access_level: none`: sin «Get advanced access», el botón de entrar con
Facebook no habría funcionado para el propio revisor.

---

### 2026-09-21 · Juditos · Next.js
**Qué aprendimos:** la primera vez que alguien del equipo entra, el layout
y la página preguntan «¿quién es?» a la vez, y un buscar-y-crear en
paralelo choca contra el índice único del correo con un 500 en la primera
pantalla. Quien lo prueba desde dentro nunca lo ve: la segunda vez el
usuario ya existe. Todo «buscar o crear» de una petición va con upsert, y
la función que responde «¿quién es?» va en `cache()` de React para que
dentro de la misma petición se conteste una sola vez.
**Evidencia:** lo encontró el recorrido con sesión del dueño en una base
recién sembrada: `Unique constraint failed on User_email_key` en
/clientes. En producción no había pasado porque el dueño ya estaba creado.

---

### 2026-09-21 · Juditos · pruebas con navegador
**Qué aprendimos:** Playwright no intercepta el destino de una redirección:
`page.route` solo ve la primera petición, y el 307 hacia facebook.com se
sigue de verdad, sin red, hasta el timeout. Para comprobar «un clic lleva
al diálogo de Facebook» se intercepta la ruta de arranque, se hace el fetch
con `maxRedirects: 0`, y se entrega una página con el `Location` dentro.
Se comprueba el destino sin salir a internet.
**Evidencia:** treinta segundos de `waitForURL` colgado, y detrás un
`next start` huérfano con el stdout en pipe que dejó la prueba sin
terminar de escribir su salida.

---

### 2026-09-21 · Juditos · despliegue en Vercel
**Qué aprendimos:** una variable de entorno que existe en el panel no es
una variable que tenga valor. Al crear el proyecto se dejaron declaradas
todas las del `.env.example`, y dos secretos (`SESSION_SECRET`,
`ENCRYPTION_KEY`) se quedaron vacíos desde entonces: el panel los enseña
como puestos, la app los lee como ausentes, y nadie lo nota hasta que una
ruta los necesita. Para saberlo sin abrir el panel: comparar `createdAt`
con `updatedAt` en la API de Vercel (un secreto nunca actualizado desde la
creación es un marcador vacío), y que la comprobación de salud diga por
separado si cada secreto está puesto. Y que el código no dependa de uno
solo cuando hay otro equivalente: la firma del OAuth cae a
`ENCRYPTION_KEY` si falta `SESSION_SECRET`.
**Evidencia:** el arranque de «Continuar con Facebook» daba 500 vacío en
producción por `SESSION_SECRET` vacía, y conectar una página habría fallado
al cifrar el token por `ENCRYPTION_KEY` vacía. Las dos se rellenaron desde
la API el mismo día; la salud ahora enseña `secretos` y `sessionSecret`.
### 2026-09-20 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** cuando el que audita dice «no funciona», lo primero es
reconstruir SU camino, no el nuestro. El revisor de Meta entra por la
portada, sin credenciales, sin saber dónde está nada, y con una cuenta sin
rol en la app. Recorrido así, el portal fallaba tres veces antes de llegar a
nada: el login con Facebook estaba escondido detrás de nuestra contraseña,
el botón pedía permisos que a esa cuenta no se le conceden, y una sesión de
una cuenta borrada dejaba la app en bucle. Ninguna de las tres se veía
desde dentro, con la cuenta del dueño, que tiene rol y contraseña. Regla:
antes de mandar algo a un tercero que lo va a probar, probarlo como él —
navegador limpio, sin cuenta, sin rol— y aceptar cada «no lo encuentro»
como un fallo real, no como torpeza del revisor.
**Evidencia:** la violación 7.a «Facebook Login is broken or app is not
accessible». Se puso «Continuar con Facebook» en la puerta pidiendo solo lo
aprobado, se separó la petición de permisos de anuncios y se hizo tolerante
a lo que Meta no conceda, y se cerró el bucle de la sesión fantasma. El
recorrido del revisor quedó como prueba automática (47 comprobaciones).

---

### 2026-09-20 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** «pedir todo de una vez» es cómodo para el código y caro
para la persona. Un diálogo que pide siete permisos sirve solo a quien puede
concederlos todos; a los demás les rompe la entrada entera, y la app ni se
entera de cuáles faltaron. Lo robusto es pedir en dos tandas —lo mínimo para
entrar, y el resto cuando de verdad hace falta— y, al volver, PREGUNTAR qué
se concedió en vez de darlo por hecho. Con eso, un permiso que falta se
convierte en una frase con nombre («Meta no concedió: ads_read») en lugar
de en un error crudo, y el mismo código sirve al revisor sin rol, al cliente
que desmarcó una casilla, y al dueño que tiene todo.
**Evidencia:** el callback de Meta preguntaba /me/adaccounts sin saber si
tenía ads_read; ahora lee /me/permissions, guarda la lista en la conexión y
solo llama a lo que puede. Catorce casos contra la base, incluido «Meta
lento: no se supo qué concedió → se intenta todo, como antes».

---

### 2026-09-20 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un identificador que viaja por la URL y vuelve no es un
`state`: es una invitación. El state del OAuth era el id del usuario a
secas; quien lo conociera podía armar un enlace de vuelta con su propio
código y dejarle enganchado un Facebook ajeno a la cuenta de otro. Un state
de verdad prueba dos cosas: que lo escribimos nosotros (firma) y que lo
escribimos en ESE navegador (nonce en cookie). Y cuando el mismo callback
sirve a dos viajes (entrar y conectar), el propósito va dentro del state,
firmado, no en la URL donde cualquiera lo cambia.
**Evidencia:** src/lib/oauth-estado.ts, con sus dieciséis formas de fallar
probadas: sin firma, con otro secreto, caducado, sin nonce, con nonce
ajeno, sin propósito.

---

### 2026-09-21 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** una violación de Meta («Platform Term 7.a — Facebook
Login is broken or app is not accessible») no se contesta: se resuelve y
DESPUÉS se contesta. Congela el App Review (`can_submit: false`), da 30 días
y solo admite respuesta desde Compliance Center → «Resolve violation», con
el correo de contacto de la app verificado. Contestar con la puerta rota es
un segundo rechazo; contestar con un video viejo que enseña la puerta rota
es peor, porque te contradice. El orden que funcionó: reproducir el fallo
como el revisor (sin credenciales, sin rol), arreglarlo en código con
pruebas, verificarlo en producción con `curl` y el user-agent
`facebookexternalhit`, y solo entonces rellenar los cinco campos del
formulario con la URL exacta de la puerta, pasos pantalla a pantalla,
credenciales secundarias de una cuenta de prueba y un video nuevo. Después
de enviar, comprobar que la acción pasa a `in_progress`: si sigue en
`pending`, no se envió.
**Evidencia:** `devtools_compliance status` de la app 3110235295833588 pasó
de «Resolve violation: pending» a «in_progress» el 21 de septiembre, con 25
días de plazo. El prompt reutilizable para preparar otra app está en la
conversación de JuditoADS (prompt-juditos-app-review.txt).
**Y un matiz que cuesta un rechazo:** «a ese correo me llega todo» no es
«correo verificado». Meta manda avisos al Contact Email sin verificarlo;
la bandera `contact_email_verified` es otra cosa, se enciende con un enlace
de confirmación desde el panel, y solo se ve por la API. Antes de decir
«está hecho», leerla.

---

### 2026-09-24 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** «el caso de uso está permitido, pero el video no enseña
el recorrido completo» es el rechazo más común del App Review, y se evita
con un guion, no con más texto. Meta mira tres cosas en el video: el login
completo, el diálogo donde la persona CONCEDE ese permiso, y la app usándolo
de punta a punta, todo en inglés y con subtítulos que explican cada botón.
Dos trampas que lo arruinan sin que se note al grabar: si la app ya está
autorizada en ese Facebook, el diálogo no vuelve a enseñar los permisos
(hay que quitarla antes en Settings → Business integrations); y cualquier
texto que se quedó escrito a mano en el otro idioma sale en todas las
tomas. Un solo video con rótulos «PART 1…4» subido en todos los permisos,
y cada texto diciendo qué parte mirar, le ahorra al revisor buscar.
**Evidencia:** ads_management, ads_read e instagram_basic rechazados el
24-sep con «Screencast Not Aligned with Use Case Details»; los cuatro de
página, aprobados en el mismo envío. El revisor de instagram_basic pidió
literalmente la cuenta con su @, sus campos de perfil leídos en vivo y su
lista de publicaciones rotulada: la app hacía solo lo último, a medias.

---

### 2026-09-24 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** antes de proponer «quita ese permiso», buscar en el
código TODAS las llamadas que protege. Recomendé quitar instagram_basic
creyendo que solo servía para mostrar el @ en el anuncio; también leía la
lista de publicaciones de Instagram para promocionarlas, y quitarlo habría
matado esa función. Y al revés: pedir campos que dependen de un permiso no
aprobado puede hacer que Meta rechace la llamada entera (el cliente se
queda sin páginas). El arreglo es volver a pedir sin esos campos, pero solo
si el fallo es de permiso: un Meta lento no es motivo para guardar datos
incompletos.
**Evidencia:** Judito-Ads 2cc1dcc — fetchUserPages con respaldo sin campos
de Instagram y pruebas/instagram.test.mts (25 comprobaciones, incluidos los
casos en que NO debe reintentar); barrido de las nueve pantallas en inglés
con un detector de español que primero se probó contra el portal en español.

---

### 2026-09-24 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** si el sistema ya sabe que una combinación va a fallar,
un aviso que deja seguir no sirve: es el mismo error que Meta dará después,
solo que antes. La regla de «qué objetivo sale con qué anuncio» vivía en
tres sitios (asistente, servidor, publicación) y cada uno tenía su propia
versión. El asistente avisaba de Instagram + Tráfico en amarillo pero dejaba
continuar; el servidor lo guardaba; Meta lo rechazaba al activar con su texto
en crudo. Arreglo: un solo módulo que responde ok / falta un dato / bloqueado
+ alternativas, y los tres lo consultan. Bloquear o pedir el dato que falta
en el paso donde se elige, nunca al final. Y dos trampas pequeñas: una
función que valida «¿es una URL válida?» puede decir que sí a una cadena
vacía (hay que exigir primero que exista); y los importes en Meta van en la
unidad mínima de cada moneda: COP, CLP, JPY y parecidas no llevan centavos,
así que multiplicar siempre por 100 envía 100 veces el presupuesto.
**Evidencia:** Judito-Ads 6f51a93. src/lib/compatibilidad.ts;
pruebas/compatibilidad.test.mts, 76 comprobaciones, incluida una que exige
que el guard haga cero llamadas a Meta; una mutación de la regla la hizo
fallar. Recorrido en navegador, 21/21: el botón Siguiente avanzaba con la web
vacía hasta que se exigió que existiera. Error original: subcode 1815676,
«Non-Website ads are not allowed in Ad Set with Website Destination Type».

---

### 2026-09-25 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un botón que tarda (publicar en una API externa) no
necesita solo una pantalla de carga: necesita un candado en el servidor. Con
el botón gris y nada más, la gente recarga, abre otra pestaña o vuelve y lo
pulsa de nuevo. Mientras tanto la campaña seguía en «borrador», así que cada
clic la publicaba otra vez en la cuenta del cliente. Arreglo en tres
piezas. (1) Una marca «publicando desde» que se reclama con UN UPDATE
condicionado (donde sigue en borrador y nadie la marcó, o la marca caducó),
para que de dos peticiones a la vez solo pase una. Se suelta si falla, y
caduca sola por si la función muere a mitad. (2) La página que se abre a
mitad ve la marca y enseña la misma espera en vez del botón. (3) La pantalla
de carga no se cierra al llegar la respuesta, sino cuando la página ya
muestra el estado nuevo. Si se cerraba antes, reaparecía un instante el
botón viejo, listo para otro clic. De paso: todo fetch de un botón necesita
try/catch. Un corte de red dejaba el botón gris para siempre. Y lo que se
guarda DESPUÉS de publicar va fuera del try de publicar: si fallaba,
contestaba «no se pudo publicar» con la campaña ya creada.
**Evidencia:** Judito-Ads 780702b. pruebas/activar-una-vez.test.mts: dos
reclamos a la vez → solo uno; al quitar la condición, la prueba falla.
Recorrido en navegador, 34/34: segundo Activar contra la ruta real → 409
sin tocar Meta; tras el éxito el botón viejo no reaparece; al volver a
mitad se ve la espera y se actualiza sola.

---

### 2026-09-25 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** si el idioma de una página pública depende solo de una
cookie, para Google esa versión no existe. Google entra sin cookies y ve
siempre el idioma por defecto. Arreglo: cada idioma de las páginas públicas
en su propia dirección (/juditoads y /juditoads/es, como el sitio padre con
/es), con canonical, hreflang (en, es, x-default) y el sitemap que las
nombra. A las personas se les puede redirigir por su cookie; a Google
nunca. Tres trampas que solo aparecieron al probar en el navegador:
(1) El selector de idioma no puede ser un <Link> de Next entre dos páginas
que comparten layout: el layout no se vuelve a pintar, y el <html lang> y
los textos de los componentes cliente se quedan en el idioma anterior.
Tiene que ser un <a> normal, que además es un enlace que Google sigue.
(2) Quien entra por /es tiene que quedar con el español guardado. Si no, al
pulsar «Iniciar sesión» la página sale en inglés por la cookie vieja,
mezclada con componentes en español.
(3) Las canonical, absolutas y con www, sin barra final: la versión sin www y
la barra final redirigen, y una canonical que redirige confunde a Google.
Lo que el SEO promete (precio, días gratis) tiene que salir de las mismas
cifras que cobra el sistema, con una prueba que lo exija.
**Evidencia:** Judito-Ads 57d08fe. pruebas/seo.test.mts (41 comprobaciones).
Producción revisada como Googlebot, 31/31: /juditoads/es con <html lang=es> y
contenido en español sin cookie; sitemap con hreflang; login noindex. El
robots.txt de judomarketing.net todavía no nombra /juditoads/sitemap.xml:
Google solo lee el robots de la raíz del dominio.

---

### 2026-10-04 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** «publiqué y no sale donde elegí» y «la gente comenta y
no veo los comentarios» casi nunca son un fallo del código que publica. Son
dos reglas de Meta que el portal tiene que ENSEÑAR, no esconder:
(1) Elegir ubicaciones le permite a Meta usarlas, no la obliga. Reparte el
presupuesto donde le sale más barato y puede dejar una red entera en cero.
Solo lo dicen los insights con desglose publisher_platform y
platform_position.
(2) Una publicación de una red mostrada en la otra es otro objeto. Una de
Instagram en Facebook sale como un anuncio de la página
(effective_object_story_id), y sus comentarios viven ahí, no en Instagram.
Antes de tocar el código, compararlo con el ejemplo de la guía oficial de
Meta. El creativo era el mismo, así que no había nada que «arreglar» en la
publicación: lo que faltaba era la vista. Y antes de prometer «verás los
comentarios», mirar el permiso: los de Facebook se leen con el token de la
página (pages_read_engagement), los de Instagram exigen
instagram_manage_comments, que no está pedido. De esos solo se da el enlace.
**Evidencia:** Judito-Ads 563fb3f. Sección «Dónde se está mostrando tu
anuncio», ruta /api/campaigns/[id]/entrega, pruebas/entrega.test.mts
(20 comprobaciones con un Meta de mentira) y recorrido en navegador, 15/15.
Guía de Meta: developers.facebook.com/documentation/ads-commerce/instagram/
ads-api/guides/use-posts-as-ads (el ejemplo con call_to_action LEARN_MORE es
el mismo que manda JuditoADS).

---

### 2026-10-09 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** un anuncio que «no funciona» casi nunca falla en Meta:
falla en lo que el portal decide SOLO, sin enseñárselo al cliente. En el de
The RBT Corner fueron cinco cosas, todas comprobadas con datos de su cuenta:
(1) Sin idioma, un anuncio en español sale en EE. UU. a cualquiera. El idioma
va en targeting.locales con la clave que da /search?type=adlocale (pedir
«Spanish (All)», con locale=en_US), y es de lo poco que Meta respeta como
límite firme con Advantage+. Si no se puede confirmar, NO se publica: salir
«para todos» es justo el error.
(2) Nunca «el primer resultado» de un buscador de Meta. El catálogo de
intereses está en inglés: «Educación en línea» devolvía «Green tea» y
«Professional wrestling». El cliente elige el interés real (id, ruta,
tamaño) y eso es lo que se manda; el texto viejo solo si coincide exacto.
(3) Lo que se guarda por cuenta publicitaria tiene que ser de la cuenta. Una
cuenta puede anunciar varias páginas: la audiencia «ya interactuaron contigo»
guardada una sola vez hizo que RBT usara la de JuDo Marketing. Va por página,
y se comprueba por su nombre antes de reutilizarla.
(4) Una publicación se anuncia tal cual: si dice «Síguenos», eso pide el
anuncio aunque se pague por visitas. Avisar antes (sin acción, sin precio,
pide seguir) y ofrecer un anuncio nuevo con el texto ya puesto.
(5) Sin píxel que reciba visitas, Meta no sabe quién compra. Meta da
last_fired_time = 1970-01-01 para «nunca»: no es «hace mucho».
**Evidencia:** Judito-Ads 247d0fc. Pruebas con un Meta de mentira:
intereses (26), idioma (31), revisar-texto (17), pixel (14),
publico-por-pagina (11); cada una falla si se deshace su arreglo. Banco
SQLite 102/102 y recorrido en navegador 34/34. Datos reales (conector de
Facebook, solo lectura): campañas 120251993789540389 y 120252060370320389
sin locales, una con Green tea y Professional wrestling, una con la
audiencia de JuDo; el píxel de RBT (cuenta 4630048677226499) nunca disparó.

---

### 2026-10-10 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** (1) Un código que nunca corrió en producción no está
probado, aunque «funcione»: la audiencia de JuDo que parecía creada por
JuditoADS la había creado otra cosa; la creación del portal falló la primera
vez que de verdad corrió (al separar las audiencias por página). Meta no deja
mezclar página e Instagram en una audiencia («Too Many Event Source Types»,
subcode 1870028) y con subtype=ENGAGEMENT espera la regla del formato viejo
(«Invalid Event Name», 2654). Se arregla copiando el ejemplo exacto de la
documentación (sin subtype, prefill=1, una fuente por audiencia, eventos
documentados) y probando contra un Meta falso que rechaza lo mismo que el
real. (2) «Que me escriban» es otro objetivo, no un botón: campaña
OUTCOME_ENGAGEMENT, conjunto con destination_type WHATSAPP / MESSENGER /
INSTAGRAM_DIRECT optimizado a CONVERSATIONS con promoted_object {page_id},
y el botón con app_destination. Un enlace wa.me en Tráfico optimiza a clics.
(3) Las descripciones de los objetivos también son promesas: «Tráfico: tu web
o WhatsApp» y «Interacción: mensajes» hacían creer que eso existía.
**Evidencia:** Judito-Ads 6d25611. Logs de Vercel del 2026-10-09 19:07 UTC
(los dos rechazos), conjunto 120252161517430389 sin excluded_custom_audiences
por ese fallo y con locales [7, 23] (el idioma sí llegó). Pruebas:
mensajes.test.mts, publico-por-pagina.test.mts (falla con el error exacto de
producción si se vuelve a mandar subtype), banco 108/108, navegador 18/18.

---

### 2026-10-10 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** (1) «Lo marqué en todas partes y salió en Facebook» no
siempre es un error. Antes de tocar código, mirar el desglose por plataforma
y el creativo. Aquí el anuncio estaba bien armado (con el reel de
Instagram), y Meta puso el dinero donde el clic salía más barato: el feed de
Facebook, con CPM de unos $9.5 frente a $12–14 en Instagram. Instagram se
quedó en un 1%. El Administrador de anuncios hace lo mismo. Lo que faltaba
en el portal era dejar elegir como allí: Advantage+ (sin
publisher_platforms) o manual, con atajos «Solo Instagram» y «Solo
Facebook». También faltaba avisar antes de publicar que marcar las dos no
reparte mitad y mitad. Un aviso que solo salta con cero no cubre el caso
real: hay que avisar también por debajo de un umbral (5%).
(2) «Igual que Facebook» en Mensajes quiere decir dos cosas.
  - Varias apps a la vez: el conjunto lleva destination_type
    MESSAGING_INSTAGRAM_DIRECT_MESSENGER_WHATSAPP o una de sus parejas. El
    creativo lleva asset_feed_spec {optimization_type:
    DOF_MESSAGING_DESTINATION, call_to_actions: un botón por app, con su
    enlace}.
  - Una plantilla de bienvenida: page_welcome_message VISUAL_EDITOR v2, con
    ice_breakers {title, response}. La respuesta automática solo existe en
    Messenger e Instagram. Con WhatsApp solo, va el título o un
    autofill_message.

  Cada guía de Meta tiene su propio ejemplo y hay que copiar el de cada caso
  campo por campo. Sus límites: 300/80/300.
(3) Cuando un adorno puede tumbar la publicación entera, hay que reintentar
sin él y avisar con lo que dijo Meta. Así está hecho con las mejoras de
Advantage+, y ahora también con el saludo.
(4) El buscador de documentación del MCP de Meta (devtools_discovery
search_docs) trae el JSON literal de los ejemplos. WebFetch lo resume y no
copia bloques largos.
**Evidencia:** Judito-Ads 8593010. Datos reales (conector de Facebook, solo
lectura): campañas 120252143402700389 y 120252161516980389, Facebook feed con
1.291 y 1.002 impresiones, Instagram con 14 y 12. Creativos 1850674305940601
y 1111573417931980 con effective_instagram_media_id 17902469568598261.
Pruebas con Meta simulado: mensajes.test.mts 121 comprobaciones, con las
cuatro combinaciones de apps, el saludo de cada app y su rechazo. También
ubicaciones.test.mts, entrega.test.mts (el caso del 1%), el banco 116/116 y
un recorrido en el navegador de 41/41.

---

### 2026-10-12 · Judito-Ads · SaaS de anuncios
**Qué aprendimos:** (1) Meta busca exactamente lo que se le pide. «Ventas» y
«Clientes potenciales» se publicaban con optimization_goal LINK_CLICKS, así
que Meta traía a quien toca barato: 12–17 clics por cada 100 vistas a $0.10,
el 60% del dinero en mayores de 55 y ninguna compra. El nombre del objetivo
no cambia nada: manda la optimización del conjunto. Ventas en la web es
OFFSITE_CONVERSIONS con promoted_object {pixel_id, custom_event_type:
PURCHASE} («If you use pixel_id, you must provide custom_event_type»).
(2) Antes de pedir compras hay que saber si algo las mide. Se consulta
/{pixel}/stats con aggregation=event_total_counts (qué eventos llegan, 7 días
como mucho) y aggregation=host (en qué webs está el píxel). Un píxel activo
en OTRA web no mide nada de la que se anuncia. Sin medición no se publica
«Ventas»: se dice por qué y se ofrece Mensajes (la venta en el chat, sin web)
o Tráfico. Pagar clics bajo el nombre «Ventas» es peor que no publicar.
(3) Tráfico con píxel en la web va a LANDING_PAGE_VIEWS, no a clics. Si Meta
la rechaza, se baja a clics; Ventas nunca baja a clics.
(4) Contar resultados sin duplicar: purchase, omni_purchase y
offsite_conversion.fb_pixel_purchase son la misma compra a distintas escalas
(se toma la mayor, no la suma). Igual con lead y lead_grouped. En Mensajes el
resultado es onsite_conversion.messaging_conversation_started_7d.
(5) Un CTR altísimo sin compras no es una buena noticia, son curiosos. El
coach felicitaba un 14%. Ahora lo dice como alerta y solo felicita clientes.
(6) Meta pone el dinero donde el resultado sale más barato: mezclar EE. UU. y
Colombia es gastar en Colombia (100% en el caso real). Hay que avisarlo antes
de publicar y enseñar después el reparto por edad y país con lo que trajo
cada grupo.
(7) Leer localStorage en el primer render rompe la hidratación (React
#418/#422). Hay que retomarlo después de montar, en un layout effect, y no
guardar antes de haberlo retomado.
**Evidencia:** Judito-Ads 89fdfb1. Datos reales de RBT (conector de Facebook,
solo lectura): desglose por edad, país y plataforma, CTR 12–17% a $0.10.
Pruebas con Meta simulado: optimizacion.test.mts 76 comprobaciones (Ventas con
y sin píxel, otra web, sin eventos, Meta sin responder, el rechazo de LPV),
resultados.test.mts 32, publico-real.test.mts 20, costo-paises.test.mts 9.
npm test 751, banco 116 y un recorrido en el navegador de 34, sin errores de
hidratación.

---

### 2026-10-12 · Judito-Ads · SaaS de anuncios (formularios instantáneos)
**Qué aprendimos:** (1) A un negocio sin web con píxel, «Clientes potenciales»
solo le sirve con un formulario instantáneo de Meta: la persona deja sus
datos sin salir de Facebook o Instagram. Para Meta es otro camino:
  - el formulario se crea con POST /{page}/leadgen_forms y el token de la
    PÁGINA;
  - el conjunto va con LEAD_GENERATION + ON_AD + promoted_object {page_id};
  - el anuncio lleva el enlace https://fb.me/ y un botón con
    lead_gen_form_id, y solo admite APPLY_NOW, DOWNLOAD, GET_QUOTE,
    LEARN_MORE, SIGN_UP o SUBSCRIBE.
Hay que crearlo ANTES que la campaña, porque no se puede borrar ni editar
(solo archivar). Sale en el feed y las historias; en Instagram, solo en el
móvil.
(2) Antes de pedir nada, mirar la página: leadgen_tos_accepted dice si un
admin aceptó las condiciones de Lead Ads. Avisarlo en el asistente ahorra el
fallo al activar. La URL de aceptación no está en la documentación de Meta.
(3) Meta exige una política de privacidad en cada formulario, y quien no tiene
web casi nunca tiene una. Se resolvió con una página básica y pública con el
nombre del negocio y el contacto que él mismo escribe para que borren los
datos. No se rellena con el correo de la cuenta: publicarlo es decisión suya.
(4) Leer los contactos por API exige leads_retrieval, App Review y la
verificación del negocio. Sin eso, la única salida honesta es enlazar al
Centro de clientes potenciales y a la descarga CSV del formulario
(/ads/lead_gen/export_csv/?id={form}&type=form).
(5) Hay que revisar la app con devtools_app_review privileges antes de
diseñar: así se supo qué permisos tiene de verdad, y no cuáles se suponían.
(6) Los ejemplos de la guía de Meta tienen erratas (http y https en fb.me,
promoted_object como texto suelto, archivar con GET). Hay que seguir el texto
de la referencia, no copiar el ejemplo a ciegas.
**Evidencia:** Judito-Ads 90abebb. Permisos de la app 3110235295833588
(pages_manage_ads con acceso avanzado; sin leads_retrieval). Pruebas con un
Meta simulado en formulario.test.mts (63): el token de la página, el orden de
creación, ON_AD/LEAD_GENERATION, fb.me y el botón, video y carrusel, las
condiciones sin aceptar y la falta del token de la página. Banco 123 y un
recorrido en el navegador de 27.

---

### 2026-10-12 · Judito-Ads · SaaS de anuncios (editar sin relanzar y presupuesto para aprender)
**Qué aprendimos:** (1) Casi todo se edita en la MISMA campaña con POST /{id}:
nombre y presupuesto en la campaña (CBO), público y fechas en el conjunto, y
el anuncio cambiando su creativo (los creativos no se editan: se crea uno
nuevo y se le pone al anuncio). Relanzarla como nueva tira su historial y lo
aprendido. Solo hace falta una nueva para lo que Meta no deja cambiar en un
conjunto que ya entregó: objetivo, tipo de presupuesto, página, cuenta,
origen del anuncio, destino (apps del chat) y lo que busca (optimización y
promoted_object).
(2) Lo que dice el centro de ayuda de Meta:
  - cambiar el público, el anuncio o el evento, añadir un anuncio o pausar
    7 días o más reinicia el aprendizaje;
  - un cambio de presupuesto lo reinicia según su tamaño, y Meta no da un
    número (el 20 % es la regla de la industria);
  - el público y el anuncio vuelven a revisión; el presupuesto, el nombre y
    las fechas no;
  - el presupuesto solo se puede cambiar 4 veces por hora (613/1487632).
(3) Si un paso falla a mitad, hay que deshacer lo que ya se cambió, del
último al primero. Así la campaña guardada sigue siendo la que corre en Meta.
(4) Con imágenes sueltas, cada imagen es un anuncio. Cambiar o añadir una
imagen toca solo su anuncio; quitarla solo pausa el suyo (eso no es un cambio
importante). Los demás siguen entregando sin volver a revisión.
(5) end_time=0 deja un conjunto diario sin fin. El inicio de uno que ya
empezó no se toca.
(6) El aprendizaje termina con unos 50 resultados en 7 días, así que el
presupuesto diario para salir es 50 × costo del resultado ÷ 7. Meta aconseja
10 veces el costo al día. El costo hay que sacarlo del propio cliente:
results y cost_per_result de sus campañas, y solo de las que buscaban lo que
su objetivo pide (en una de Ventas que buscaba clics, el «resultado» es un
clic).
(7) daily_outcomes_curve (la curva de resultados estimados) desaparece el
27/10/2026 sin reemplazo. learning_stage_info del conjunto sí sirve: LEARNING,
SUCCESS o FAIL, con los resultados desde el último cambio importante. Solo se
da en conjuntos activos y no en todas las cuentas.
**Evidencia:** Judito-Ads 146f9ca y 3285908.
  - edicion.test.mts (71), con Meta simulado: qué se manda en cada cambio,
    deshacer si falla, campaña borrada en el Administrador de anuncios.
  - editar-campana.test.mts (24) y aprendizaje-banco.test.mts (5), contra la
    base.
  - aprendizaje.test.mts (48).
  - Recorrido en el navegador: 31 comprobaciones.

---

### 2026-11-06 · NV-Labs · suplementos B2B
**Qué aprendimos:** cuando el cliente no tiene fotos que sirvan (las de
nvlabs.net eran de banco e iconos de 50 px), las imágenes de producto se
pueden hacer nosotros mismos con renders 3D en el navegador: three.js con
materiales físicos (cápsulas con brillo, softgel translúcido, frasco con
etiqueta dibujada en canvas), un mismo estudio de luz y fondo transparente.
18 imágenes salen en minutos, pesan 30 KB cada una y se ven como una sola
sesión de fotos. La etiqueta del frasco se cambia en el código y se vuelve a
renderizar. El generador queda en el repo del cliente (`render.html`).
**Evidencia:** las 6 formas de dosis, los 5 empaques, los 6 productos de la
tienda y el hero de NV Labs salieron así, con 541 KB en total.

---

### 2026-11-06 · NV-Labs · cómo se ve un suplemento
**Qué aprendimos:** en un sitio de suplementos, la forma de dosis tiene que
parecer suplemento, no dulce ni comida. Las gomitas van como gomita de
vitamina (domo con azúcar), no como ositos; el polvo va dentro de su pote,
claro y con su medidor, no como un montón suelto, que de color oscuro se lee
como tierra. Si un render puede confundirse con otra cosa, se rehace.
**Evidencia:** Junior rechazó los ositos («no me gusta cómo se ven los
gummies») y el montón de proteína de chocolate («el powder tampoco, parece
barro»). Pasaron las gomitas en domo y el pote abierto con medidor azul.

---

### 2026-11-06 · NV-Labs · capturas con efecto vidrio
**Qué aprendimos:** la captura de página completa de Playwright
(`fullPage: true`) no pinta el contenido de los elementos con
`backdrop-filter` que quedan fuera de la primera pantalla: las tarjetas de
vidrio salen vacías y parece que las imágenes no cargan. La captura fiel se
hace bajando pantalla por pantalla y uniendo los tramos, con el header fijo
pasado a `position:relative` para que no se repita.
**Evidencia:** las tarjetas de dosis salieron en blanco en la captura
completa mientras el DOM decía que las imágenes cargaron (560 px, opacidad
1). En la captura por tramos se veían bien. La herramienta quedó en
`diseno/fuente/stitch.js` del repo de NV Labs.

---

### 2026-11-06 · NV-Labs · el auditor de botones
**Qué aprendimos:** antes de entregar un borrador interactivo vale correr un
auditor que entre como usuario: toca cada botón y marca los que no hacen
nada, recorre los flujos completos (tienda → carrito → pago, cotización,
contacto), y mide desborde lateral, objetivos de toque de menos de 44 px,
campos de menos de 16 px, contraste, imágenes rotas y texto igual en EN y
ES, en 4 anchos y 2 idiomas. Más un crítico independiente (un agente que no
vio cómo se construyó) que juzga las capturas contra el brief.
**Evidencia:** `diseno/fuente/auditor.js` en el repo de NV Labs. Las
primeras corridas encontraron fallos que la vista no veía: el header del
teléfono se salía 33 px a 360 de ancho, y una clase compartida convertía
las etiquetas «(opcional)» en botones con borde.

---

### 2026-12-03 · Seguridad · los 10 huecos antes de lanzar
**Qué aprendimos:** antes de publicar un sitio que recibe formularios,
órdenes, pagos o tiene un asistente con IA, se revisan 10 huecos (carrusel
«Guárdalo antes de lanzar» que mandó Junior): límite de peticiones, llaves
expuestas, base de datos abierta, archivos públicos, entradas sin filtrar,
rutas sin proteger, pagos sin verificar, prompt injection, errores que
revelan todo y falta de logs. La sección 9 ya cubría las llaves (solo en
Vercel) y validar entradas, y a medias el límite, las rutas, los pagos y la
prompt injection. Lo que faltaba escrito, aterrizado a nuestro stack:
1. **Límite también donde cuesta dinero.** Las rutas que llaman a la IA, a
   SMS o a mapas llevan límite por IP y un tope diario de gasto, no solo las
   que escriben o mandan correo.
2. **Nada secreto con `NEXT_PUBLIC_`.** Esas variables viajan al navegador.
   Antes de lanzar, buscar en `.next/static` el inicio de cada clave
   (`sk_`, `re_`, el JWT de `service_role`).
3. **Base y archivos cerrados por defecto.** RLS en cada tabla y probado
   desde afuera con la llave anon (tiene que devolver cero filas o error);
   `service_role` solo en el servidor. Lo que suben los clientes (fórmulas,
   fotos, PDFs) va en un bucket privado con enlaces firmados que vencen;
   nada de clientes en `public/`.
4. **Rutas protegidas en el servidor, no en la pantalla.** Cada ruta y
   server action de admin comprueba la sesión por sí misma; esconder el
   botón o filtrar en `proxy.ts` no basta. Cada lectura por id comprueba
   que el registro es de quien lo pide (si no, se ve una orden ajena
   cambiando el número de la URL).
5. **El pago lo confirma el webhook, no el navegador.** El total se
   recalcula en el servidor con los precios de la base, nunca con el que
   manda el carrito. La orden pasa a «pagada» solo cuando llega el webhook
   de Stripe con la firma verificada (`constructEvent` con el cuerpo
   crudo), y el webhook aguanta llegar dos veces.
6. **Prompt injection en los asistentes de los clientes.** El asistente del
   sitio no tiene herramientas que escriban, cobren o manden correos;
   contesta solo con el contexto del negocio; no promete descuentos ni
   precios (el precio sale del menú, no de su texto); dice que es
   automático; lleva límite por IP.
7. **Errores que no cuentan nada.** Al usuario, un mensaje genérico con un
   número de referencia; el detalle (stack, mensaje de Supabase o Stripe)
   solo en los logs. Nunca `return error.message` desde una ruta. El texto
   que escribe el cliente va escapado en los correos HTML.
8. **Logs que sirven.** Cada lead, orden, pago y fallo de webhook queda
   registrado con su id, sin claves ni datos de tarjeta, y lo que falla
   avisa por correo (como el formulario de JudiWEB que truena en producción
   si faltan sus variables).
**Evidencia:** el prototipo de Sr de los Tacos calcula el total en el
navegador y su asistente es por reglas: la versión real necesita los puntos
1, 5 y 6. La cotización de NV Labs recibe fórmulas adjuntas: punto 3.
Propuesta para el cerebro: estos puntos como una línea más del checklist de
seguridad de la sección 7.
