# Aportes al cerebro

La bandeja de entrada del cerebro (`CEREBRO.md`). Cada proyecto de la casa
(JuditoADS, los websites de clientes, los Juditos) agrega aquí lo que
aprendió, **al final del archivo, sin tocar lo de los demás**. Después, desde
el chat de Judo Marketing, se curan estos aportes: los buenos pasan al
cerebro, cada uno en su sección, y la bandeja vuelve a quedar vacía.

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
3. Commit y push a **`master`**, desde cualquier proyecto. Compruébalo con
   `git ls-remote --heads origin`. Si el push choca porque otro proyecto
   aportó al mismo tiempo: `git pull --rebase` y reintenta.

Qué vale la pena aportar: un patrón que funcionó, un error que costó caro y
cómo se arregló, una decisión de diseño con su porqué, un texto que convirtió
mejor que otro. Qué no: pasos rutinarios, cosas específicas de un solo
cliente que no enseñan nada general.

Lo que ya se curó no se vuelve a aportar: antes de escribir, busca en
`CEREBRO.md` si ya está.

## Formato

```
---
### AAAA-MM-DD · Proyecto · rubro
**Qué aprendimos:** una a tres líneas, directo.
**Evidencia:** qué pasó que lo demuestra (opcional pero vale doble).
```

---

*(Vacía desde el 7 de diciembre de 2026: todo lo anterior pasó a `CEREBRO.md`.
Los aportes nuevos van debajo de esta línea.)*

---

### 2026-12-22 · Juditos · cambio de modelo de cobro
**Qué aprendimos:** cambiar de cobrar por mensajes a cobrar por
conversaciones no es cambiar un texto: es cambiar la UNIDAD, y la unidad
vive en cuatro sitios que tienen que moverse juntos o la portada promete
una cosa y el motor corta por otra. (1) El contador: una conversación es
una persona en un día, así que se cuenta al entrar el primer mensaje del
día de esa persona, mirando sus otras conversaciones del mismo negocio, no
al crear la fila. (2) El tope: `monthlyMessageLimit` pasa a guardar
conversaciones; el nombre de la columna se queda y el comentario dice qué
guarda, porque renombrar una columna en producción por estética es riesgo
sin beneficio. (3) Lo que ve el cliente, los avisos y las facturas leen el
mismo contador. (4) Los textos, en los dos idiomas, con las funciones del
diccionario recibiendo la cifra. Y los números salen de UN archivo
(`planes.ts`) que espeja el `pricing.json` del sitio de la agencia: si un
precio cambia en uno, se cambia en el otro el mismo día.
**Evidencia:** judomarketing.net ya vendía los planes nuevos desde el 21 de
diciembre y dejó escrito en `docs/vendito/para-juditos.md` lo que había que
alinear en /juditos. Juditos seguía diciendo «$25, 2,000 mensajes, hasta 3
Juditos». Con el diccionario tipado, el compilador señaló cada pantalla,
correo y factura que todavía hablaba de mensajes: trece archivos.

---

### 2026-12-22 · Juditos · nombres de plan y datos viejos
**Qué aprendimos:** un plan que se vende con nombre propio («Contesta»,
«Agenda y vende») se traduce como marca, no como palabra: el nombre va en
una tabla por idioma (`nombrePlan`) y el id del plan es estable y en
español (`contesta`, `agenda`, `pro`), igual que en el sitio de la agencia,
para que los dos repos hablen de lo mismo. Y los ids anteriores no se
borran: quedan como alias (`juditos` → `contesta`, `juditos_pro` → `pro`)
porque hay solicitudes en la base con el id viejo, y una solicitud que de
pronto no encuentra su plan es una pantalla rota para un cliente que no
hizo nada.
**Evidencia:** `planPorId` devolvía el plan base ante cualquier id
desconocido; con los ids nuevos, toda solicitud vieja habría pasado a
«Agenda y vende» sin que nadie lo decidiera.

---

### 2026-12-23 · Juditos · un asistente en el WhatsApp del dueño
**Qué aprendimos:** cuando el asistente comparte número con una persona, la
regla número uno no es contestar bien: es saber cuándo callarse. La señal
existe y Meta la manda (el eco del mensaje que el dueño escribe desde su
teléfono), pero el código la tiraba porque «eco» sonaba a «lo que mandamos
nosotros». Son dos ecos distintos y se separan por el id de la app: el
nuestro trae el nuestro; el del dueño, otro o ninguno. El silencio tiene que
ser por chat y con caducidad (24 horas): por chat, porque la persona atiende
a uno y el asistente sigue con los demás; con caducidad, porque un chat
callado para siempre es un chat que nadie atiende el día que la persona se
olvida. Y callarse incluye CANCELAR la respuesta que ya estaba en cola: si
no, el asistente contesta encima de la persona diez segundos después.
**Evidencia:** la prueba que lo fija manda el mensaje de la clienta, deja la
respuesta en cola, mete el eco del dueño y comprueba que la cola queda vacía,
que el mensaje del dueño entra al historial como persona del equipo y que la
clienta puede seguir escribiendo sin que la máquina se meta.

---

### 2026-12-23 · Juditos · esperar a que la persona termine
**Qué aprendimos:** «espera 50 segundos» no es un número en una columna:
hay que mirar cuánto puede vivir la función que espera. El webhook vigilaba
la cola 45 s y moría a los 60, así que una espera de 50 dejaba TODA respuesta
en manos del cron del minuto siguiente. Y el fallo más feo no era la
tardanza: la cola tomaba un trabajo a falta de 3 s de vida, la función moría
pensando, el trabajo quedaba RUNNING y nadie lo rescataba en cinco minutos.
Tres cosas juntas: el tope de la función acorde con la espera (300 s en el
plan Pro), una reserva para no empezar lo que no se puede terminar, y una
comprobación justo antes de enviar de si entró otro mensaje mientras se
pensaba, porque la persona que escribe en cinco mensajes también escribe el
sexto cuando el modelo ya va por la mitad.
**Evidencia:** con el plan de Vercel confirmado por la API (pro, tope 300),
la prueba mete cinco mensajes separados 20 s y comprueba un solo trabajo en
cola programado desde el último; toma el trabajo, mete el sexto y comprueba
que el motor descarta y queda una sola respuesta pendiente.

---

### 2026-12-23 · Juditos · «ya avisé» sin avisar
**Qué aprendimos:** una herramienta que le dice al modelo «listo, ya avisé a
una persona» sin avisar a nadie es la peor clase de fallo: el cliente oye
una promesa, se va tranquilo, y nadie llega. El resultado de la herramienta
tiene que ser la verdad de lo que pasó, y el texto que se le da al modelo
tiene que cambiar con ese resultado: si el aviso salió, «di que avisaste»;
si no salió, «NO digas que avisaste, pide nombre y teléfono». El modelo
dice lo que la herramienta le deja decir.
**Evidencia:** `escalar_a_humano` en Juditos devolvía «ya avisé» en todos
los casos y solo marcaba la conversación como escalada. Ahora manda el
correo con el resumen y devuelve una frase u otra según salió o no.

---

### 2026-12-23 · Behavior for Happiness · salud (ABA)
**Qué aprendimos:** un formulario sin correo configurado tiene que salir
cerrado y con el teléfono a la vista. El nuestro decía «recibido» sin la
clave del proveedor: la familia se iba tranquila y no llegaba nada. Tres
piezas: en producción, sin credenciales, el envío es un error; la página
desactiva el botón y enseña el teléfono; y las claves se ponen al final,
porque ponerlas es lo que abre el formulario (en salud, después de los BAA de
Google Workspace y del alojamiento).
**Evidencia:** el sitio salió con `RESEND_API_KEY` vacía y contestaba
«recibido». Ahora se prueba en las dos situaciones, con y sin claves.

---

### 2026-12-23 · Behavior for Happiness · salud (ABA)
**Qué aprendimos:** los testimonios de relleno no se publican nunca, y en ABA
ni siquiera se pueden pedir a familias actuales para publicidad (código de
ética de la BACB, 5.07). El sitio nace sin esa sección, y se añade cuando
haya reseñas reales con permiso escrito.
**Evidencia:** los de muestra llegaron a producción y hubo que quitarlos.

---

### 2026-12-23 · Behavior for Happiness · pruebas
**Qué aprendimos:** medir `scrollWidth` no detecta un corte lateral si el
`body` lleva `overflow-x: clip`: la página «no desborda» y las tarjetas
salen cortadas. Hay que medir el borde derecho de cada elemento contra el
ancho de la pantalla, y mirar la captura. La causa típica es una cadena larga
(un email) en una columna `1fr`: se arregla con `minmax(0, 1fr)` y
`min-width: 0`.
**Evidencia:** la prueba daba cero desbordes a 390 px y en la captura las
fichas de contacto estaban cortadas por la derecha.

---

### 2026-12-27 · Behavior for Happiness · formularios
**Qué aprendimos:** que las variables existan no quiere decir que funcionen.
Con todas puestas en Vercel, Google rechazó la clave (`EAUTH 535`) y el
formulario salió abierto sin llegar a nadie. La página ahora prueba el acceso
al correo (como mucho cada diez minutos) y se cierra sola si lo rechazan. Pasa
también más adelante: Google anula la contraseña de aplicación cuando la cuenta
cambia de contraseña. Un corte de red no cierra. Y siempre se termina con un
envío real: la prueba con correo falso daba todo bien.
**Evidencia:** tres envíos de prueba en producción, los tres con error 535.

---

### 2026-12-27 · Behavior for Happiness · salud, páginas legales
**Qué aprendimos:** una agencia de salud que cobra Medicaid necesita en el
sitio más que una política de privacidad:
- Aviso HIPAA (45 CFR 164.520), visible en el sitio, con fecha de vigencia y
  con lo nuevo de 2026 sobre expedientes de consumo de sustancias.
- No discriminación y ayuda con idiomas (45 CFR 92.10 y 92.11): inglés y los 15
  idiomas del estado, con la traducción modelo de HHS, sin traducir a mano.
- Derecho a un estimado de costos (45 CFR 149.610), con el modelo de CMS.
- Privacidad del sitio y términos.
Se leen las normas en su fuente antes de redactar, porque cambian: un tribunal
anuló en 2025 parte de la regla de no discriminación. Los textos los revisa la
agencia o su abogado: prometen cosas (intérpretes, encargado de privacidad)
que tiene que cumplir.
**Evidencia:** `lib/legal.ts` del repo ABA-For-Happiness sirve de base.
