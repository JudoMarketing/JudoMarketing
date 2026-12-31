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

### 2026-12-31 · Marketter y Delivery Rush · avisos automáticos a un grupo de WhatsApp
**Qué aprendimos:** sí se puede publicar solo en un grupo normal de WhatsApp.
La API oficial de Meta no sirve para esto (exige cuenta oficial con insignia,
grupos creados por la API y pocos miembros). Lo que funciona es un número
aparte vinculado como «dispositivo vinculado» con la librería Baileys
(`@whiskeysockets/baileys`). Antes de decirle a Junior que no se puede, se
busca si otro proyecto de la casa ya lo hace.

**El código para copiar** (repos privados): `Marketter/lib/whatsapp.js`,
`whatsapp-proceso.js` y `whatsapp-tarjeta.js` si el servidor ya vive en
Railway; `delivery-rush-florida/whatsapp-bot/` si el sitio está en Vercel
(servicio aparte, con su README de instalación).

**Dónde corre:**
- Vercel no mantiene conexiones abiertas: WhatsApp va en Railway, con un
  volumen para guardar la sesión (sin él hay que vincular en cada deploy) y
  **una sola réplica** (dos con el mismo número se desconectan entre sí).
- Nunca dentro del proceso que mueve dinero. Marketter lo arranca aparte con
  `fork()` y lo reinicia con esperas crecientes; Delivery Rush lo tiene en
  otro servicio y le habla por HTTP con una clave. Si WhatsApp se cae, el
  negocio sigue y no se entera.

**Cómo se vincula:** con `requestPairingCode(numero)`, un código de 8 letras
que se escribe en el teléfono: WhatsApp › Dispositivos vinculados › Vincular
con el número de teléfono. Se pide UN código por cada orden de vincular,
cuando llega el evento `qr`, nunca en bucle. Vincular empieza de cero
(borrando la sesión anterior). Después: crear el grupo en el teléfono,
elegirlo de una lista (`groupFetchAllParticipating`) y mandar un mensaje de
prueba.

**Reglas para que no bloqueen el número** (es el riesgo real, y se le dice al
dueño antes de empezar):
- Un número aparte, nunca la línea del negocio ni la personal.
- Pocos mensajes, con 3 o 4 segundos entre uno y otro. Solo al grupo elegido
  (el id termina en `@g.us`), jamás a personas.
- `markOnlineOnConnect: false`, sin bajar el historial y sin leer lo que
  llega.

**Lo que hay que resolver en el código:**
- Reconectar con espera creciente (5 s hasta 5 min). `restartRequired` es
  normal al vincular: se reconecta en 1 s. `loggedOut` es otra cosa: se borra
  la sesión, se deja de intentar y se avisa al dueño.
- Anotar cada aviso como enviado solo cuando WhatsApp lo confirma, para no
  repetir ni perder. Al elegir el grupo se guarda la hora: lo anterior no se
  manda. Lo que envejeció con WhatsApp caído se descarta (6 h en Marketter,
  30 min en Delivery Rush: una orden vieja ya no sirve).
- Un solo envío a la vez. Dos bucles arrancados juntos dejaron sin marcar una
  orden que se tomó justo mientras salía.
- Un aviso que deja de valer se edita (WhatsApp deja 15 minutos) y después se
  borra para todos.
- La tarjeta del enlace no sale sola con Baileys: hay que armar `linkPreview`
  a mano. Si falla, el mensaje sale igual, sin tarjeta.
- Privacidad: al grupo no van nombres, teléfonos, direcciones ni números de
  orden.
- Mandos para el dueño: vincular, grupos, elegir grupo, prueba, pausa y
  desvincular, con el estado y el último error a la vista (en Marketter, por
  el bot de Telegram; en Delivery Rush, en el portal de admin).

**Evidencia:** Marketter publica así sus operaciones cerradas desde finales de
noviembre de 2026. En Delivery Rush está publicado y probado con WhatsApp
simulado; falta vincular el número real, así que el paso por WhatsApp de
verdad solo está demostrado en Marketter.
