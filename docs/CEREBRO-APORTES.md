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
