# Cobros de suscripciones (Stripe de Judo Marketing)

Pedido de Junior, 23 de noviembre de 2026: correos automáticos al cliente
cuando su pago no pasa, y una revisión en Stripe un día después de que vence
cada suscripción; si no pagó, se le avisa con el enlace para completar el
pago. The Notes tiene su propia cuenta de Stripe y no entra aquí.

## Cómo funciona

| Cuándo | Qué pasa | Dónde |
| --- | --- | --- |
| Un cobro falla (primer intento) | Al cliente: «Tu pago no pasó», con el botón **Completar mi pago** (la factura de Stripe, donde paga con la misma tarjeta o con otra). A admin: el aviso de siempre. | `src/app/api/stripe/webhook/route.ts` |
| Un día antes de cada renovación | **Lo que no se pagó se suma al mes siguiente:** cada factura sin pagar de esa suscripción pasa como una línea «Mes pendiente» a la próxima factura y la vieja se anula. El cliente paga los dos meses juntos. A admin, en amarillo. | `acumular` en `src/lib/cobros.ts`, desde la revisión diaria |
| Un día después de cada vencimiento | Revisa la última factura de cada suscripción cuyo pago venció hace 1 a 3 días. **El pago vence el día de la renovación**, también en quien paga por factura (aunque Stripe le dé días para pagar). Si no está pagada: al cliente, «Tu pago sigue pendiente», con el mismo botón. A admin: el resumen (pagadas y sin pagar). | `src/app/api/cobros/revision/route.ts`, cron diario 14:07 UTC (9:07 a. m. en Miami) |
| Cada lunes | A admin: cada cliente con su próxima fecha de pago. **En amarillo** los que tienen algo: lo que deben y desde cuándo, cuántos meses, tarjeta rechazada, sin tarjeta guardada, días para pagar de más o una cancelación programada. | la misma ruta |

- **Cada aviso sale una sola vez por factura:** queda anotado en la metadata
  de la factura (`judo_aviso_fallo`, `judo_aviso_revision`).
- **El idioma** es el que el cliente tiene en Stripe (Customer → Language).
  Si no tiene, el correo va en español y en inglés.
- **El website de cada suscripción:** el anotado en la **suscripción** de
  Stripe (metadata `website`), el del cliente (metadata `website`), el de
  `COBROS_WEBSITES` en Vercel o el del portal por el correo del cliente, en
  ese orden. Quien paga más de un website con la misma ficha lleva el suyo en
  cada suscripción (23 dic 2026).
- **Cambiar la tarjeta:** en Stripe, la suscripción → Actions → «Share payment
  update link». El cliente pone la tarjeta en la página de Stripe; el enlace
  sirve una vez y vence a los 30 días.
- **Los textos** están en `src/lib/cobros.ts` (función `textos`).

## El último aviso y 24 horas (Junior, 10 de diciembre de 2026)

«Al segundo mes que mis clientes tengan sin pagar, dile por texto que ya este
es el último mes, que deben arreglar sus pagos antes de que sus websites se
desactiven, tienen 24 horas, y envíale link de pago, y también envíales
emails a ellos y a mí… Si no lo hacen luego de esas 24 horas, al website que
corresponda ponle un aviso que diga "temporalmente fuera de servicio" en
inglés.»

- **Cuándo:** un día después del vencimiento de la factura que ya suma los
  dos meses (el mes que no pagó pasa a la factura siguiente, `acumular`).
  Así el enlace de pago cobra los dos meses juntos.
- **Qué sale** (`ultimoAviso` en `src/lib/cobros.ts`): correo al cliente en
  su idioma con el botón de pago y la hora límite; texto por Twilio solo si
  el cliente marcó la casilla de SMS (con el enlace de pago y «Reply STOP»);
  correo y texto a Junior. Una sola vez por factura (metadata de la suscripción
  `judo_ultimo_aviso`).
- **24 horas después**, si sigue sin pagar, la revisión diaria apaga el sitio
  (`apagarSiDebe`). Sin último aviso (por ejemplo, no salió), quedan los días
  de gracia de antes.
- **La página que ven sus visitantes** (sitios con el Kit): las imágenes
  «Temporary out of service» de Junior, la horizontal en computadoras y la
  vertical en teléfonos, servidas desde
  `www.judomarketing.net/fuera-de-servicio/`. El Kit nuevo
  (`kit/app/judo-suspendido/page.tsx`) se copia a cada sitio; los que tengan
  el Kit viejo siguen mostrando «Temporalmente Desactivado» hasta que se
  actualice.
- **El texto al cliente** (desde el 10 dic 2026, auditoría de Twilio) sale
  solo si marcó la casilla «Text me about my account» y va al teléfono que
  dio ahí, no al de su ficha en Stripe. Nunca de 9 p.m. a 8 a.m. hora de
  Florida. Sin consentimiento, el correo sale igual y el resumen a Junior
  dice «sin consentimiento de SMS: no se mandó texto». Dónde se guarda y cómo
  se le pide a los clientes que ya firmaron: `docs/SMS-CONSENTIMIENTO.md`.
- **Pendiente (10 dic):** conectar Johan Tailoring, Pachy Pinchos y HR Gutters
  para que se puedan apagar: copiar el Kit nuevo a cada repositorio (o poner
  `VERCEL_TOKEN` en el proyecto judo-marketing para pausarlos en Vercel) y
  comprobar que su sitio esté en el portal con el dominio correcto.

## El website se apaga solo si no pagan (Junior, 3 de diciembre de 2026)

«Haz la desactivación automática del website si no pagan.» En la revisión
diaria (`src/lib/sitios.ts`):

- **Se apaga** cuando la suscripción debe **2 meses o más** (el mes que se
  acumuló y el siguiente) y ya pasaron los **días de gracia del sitio**
  después del vencimiento (Portal → Websites → «Días de gracia antes de
  apagar»; 7 si no se cambió).
- **Cómo:** el sitio queda `deshabilitado` en el portal. Si tiene el Judo
  Site Kit, sus visitantes ven «Temporalmente Desactivado». Si no tiene el
  Kit (se comprueba en vivo), se pausa su proyecto en Vercel, para lo que
  hace falta la variable `VERCEL_TOKEN` en el proyecto judo-marketing; sin
  ella, a admin le llega «pausar a mano».
- **Se enciende solo** cuando ya no debe nada: al momento con el webhook de
  Stripe (evento `invoice.paid`) o, si no llega, en la revisión del día
  siguiente. Solo se deshace lo que apagó el cobro (queda anotado en la
  suscripción de Stripe, metadata `judo_sitio_apagado`).
- Al cliente le llega «Tu website está desactivado» (con el botón para pagar
  y el de WhatsApp) y después «Tu website volvió a estar en línea». A admin,
  el resumen de lo que se apagó o encendió. Cada cambio queda en la
  auditoría del portal.
- **Interruptor:** `APAGAR_SITIOS` en `src/lib/sitios.ts` (en `false`, solo
  avisa a admin lo que haría).
- **A mano**, sin esperar la regla:
  `curl -X POST -H "Authorization: Bearer $LEADS_SECRET" -H "Content-Type: application/json" -d '{"cliente":"cus_…","accion":"apagar"}' https://www.judomarketing.net/api/cobros/sitio`
  (o `"encender"`).
- **Al 3 de diciembre de 2026 ninguno de los 4 clientes de Stripe** (HR
  Gutters, Johan Moreno Tailor, RBT Corner, Paradise Ranch 22) tiene el Kit:
  sin `VERCEL_TOKEN`, el apagado queda en el portal y en el aviso a admin.

## La regla de Junior (23 de noviembre de 2026)

«Es un servicio mensual: si un mes no pagan, ese mes se acumula para el otro;
el siguiente mes deben pagar doble.» El pago vence el día de la renovación y
no se espera al mes siguiente. Ejemplo: si el mes que empieza el 16 de
noviembre no se paga, el 16 de diciembre la factura trae noviembre y
diciembre juntos.

Para que funcione, en Stripe:
- **Settings → Billing → Subscriptions and emails → Manage failed
  payments:** cuando se acaban los reintentos, la suscripción queda
  **past due** (no cancelada). Si se cancela, no hay mes siguiente donde
  sumar la deuda.
- **Quien paga por factura** (send_invoice) tiene 1 día para pagar, no 30.

## Avisos a Junior por texto (Junior, 21 de diciembre de 2026)

Primero pidió «solo cuando cierre o complete con un pago»; el mismo día lo
corrigió: «Deja los textos de las otras notificaciones». El texto al teléfono
de Junior (`avisarPorTexto`, `src/lib/texto.ts`) sale en estos casos:

| Sale texto | Cuándo |
| --- | --- |
| Diagnóstico de $99 pagado | Webhook, `checkout.session.completed`, `producto: diagnostico`, `paid` (nunca antes del pago: Junior, 20 dic) |
| Plan Citas aprobado y pagado | Webhook, `checkout.session.completed`, `plan: citas`, `tipo: aprobacion` (aprobó su borrador y pagó $60/mes + $20 si no tenía dominio; «✅ X aprobó y pagó el Plan Citas: publica su website») |
| Plan pagado desde /pay | Webhook, `checkout.session.completed`, `plan` Esencial, Complejo o Apps, `paid` |
| Pedido del Plan Citas llenado | `/api/citas/pedido` (hoy no paga: el borrador en máximo 2 días, paga al aprobar; es el momento de llamarle) |
| El chat del sitio pide una persona | `src/lib/chat-herramientas.ts`, `pedirPersona` |
| Videollamada agendada | `src/lib/agendar.ts` |
| Un cliente de WhatsApp necesita a una persona (lo pide Juditos; va a `AVISO_PERSONA_SMS_A`) | `/api/avisos/persona`; contrato en `docs/juditos-integracion.md` |
| Último aviso de cobro | `src/lib/cobros.ts` |
| Website apagado por impago | `src/lib/sitios.ts` |

Solo correo: el contacto del paso 1 del cuestionario de Citas
(`/api/citas/contacto`) y el borrador gratis (`/api/borrador`).

Si se agrega un cobro nuevo, su texto va en el webhook, después de confirmar
el pago, nunca en la ruta que abre el pago.

## Quién recibe los correos

Desde el 23 de noviembre de 2026, **el cliente** (con copia oculta a admin).
`ENVIAR_A_CLIENTES` en `src/lib/cobros.ts`; en `false`, le llegan solo a
admin con un aviso arriba de a quién le llegarían: sirve para probar textos
nuevos.

## Qué clientes pagan por Stripe

Al 23 de noviembre de 2026, según Junior:
- **Por Stripe:** HR Gutters, RBT Corner, Johan Moreno Tailor (por factura,
  con días para pagar) y Paradise Ranch 22.
- **Pachy Pinchos:** su suscripción todavía no empieza. Junior avisa cuando
  pague para sumarlo.
- **El resto de los clientes no paga mensualidad.**

El website de cada cliente de Stripe está en la variable `COBROS_WEBSITES`
de Vercel (proyecto judo-marketing, producción): un JSON
`{"cus_…": "dominio"}`. No va en el repositorio, que es público. Un cliente
nuevo se agrega ahí y se vuelve a publicar el sitio para que lo tome.

## A mano

**El aviso de pago rechazado** (Junior, 3 de diciembre de 2026, primero a
María de HR Gutters y a Johan Moreno Tailor): en español, que el pago fue
rechazado, que se suma al próximo cobro y que, si ese tampoco pasa, el
website se desactiva hasta resolverlo. Botón «Resolver mi pago» (la factura
de Stripe) y «Escríbenos por WhatsApp». Una sola vez por factura (metadata
`judo_aviso_rechazo`), con copia oculta a admin. Texto en `avisarRechazo`
(`src/lib/cobros.ts`).

```bash
# El aviso de pago rechazado a uno o más clientes (ids cus_… de Stripe):
curl -X POST -H "Authorization: Bearer $LEADS_SECRET" -H "Content-Type: application/json" \
  -d '{"clientes":["cus_…"]}' https://www.judomarketing.net/api/cobros/aviso

# El inventario de suscripciones, ya (le llega a admin):
curl -H "Authorization: Bearer $LEADS_SECRET" "https://www.judomarketing.net/api/cobros/revision?inventario=1"
```

La respuesta trae solo conteos; los datos de los clientes van por correo.

## Correos que no lleguen a spam

- **Cada correo sale con versión en texto plano** además del HTML
  (`textoDeHtml` en `src/lib/email.ts`): un correo solo en HTML suma puntos de
  spam en Gmail y Outlook.
- **El dominio está bien configurado** (revisado el 23 de noviembre de 2026):
  SPF de Google (`include:_spf.google.com`), DKIM `google._domainkey` y DMARC
  `p=quarantine`.

## En Stripe

- **Acceso de Vendito:** el conector de Stripe en claude.ai, cuenta Judo
  Marketing, solo lectura.
- **Webhook:** `https://www.judomarketing.net/api/stripe/webhook` con los
  eventos `invoice.payment_failed`, `customer.subscription.deleted` e
  `invoice.paid` (este último enciende al momento el website apagado por
  impago; hay que agregarlo en Stripe → Developers → Webhooks).
- **Correos de Stripe al cliente** (Settings → Billing → Subscriptions and
  emails → «Send emails when card payments fail»): **se quedan prendidos.**
  Junior quiere que lleguen los dos, el de Stripe y el nuestro.
- **Reintentos:** Stripe reintenta el cobro solo (Smart Retries). Nuestros
  correos no cambian eso.
