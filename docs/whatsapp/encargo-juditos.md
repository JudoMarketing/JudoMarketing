# Encargo para el chat de Juditos: el asistente en el WhatsApp de Junior

Pedido por Junior el 23 de diciembre de 2026 («Sí, hazle el encargo a
Juditos»). El trabajo es en el repo `AI-Assistants`, en una rama propia.

**Lo que quiere, en sus palabras:** «No quiero perder control de mi whatsapp,
solo quiero conectarle un asistente.» El número es el 305-934-9981 y está en
**WhatsApp Business**. Atiende a Judo Marketing y a Delivery Rush.

## 1. Conexión sin sacar el número del teléfono

- La única vía que sirve es la **coexistencia** de Meta (app WhatsApp Business
  y Cloud API en el mismo número). **Nunca** registrar o migrar el número a la
  Cloud API sola: Junior lo perdería en el teléfono.
- Meta la da por Embedded Signup y pide que la empresa sea Tech Provider. Las
  versiones v2 y v3 quedaron obsoletas el 15 de octubre de 2026: usar la v4 o
  posterior, con `whatsapp_business_app_onboarding`.
  Guía: <https://developers.facebook.com/docs/whatsapp/embedded-signup/custom-flows/onboarding-business-app-users>
- Webhooks: `messages`, `smb_message_echoes`, `smb_app_state_sync`, `history` y
  `account_update`. Hay 24 horas para sincronizar contactos e historial.
- El repo privado JudiCRM ya tiene escrita la coexistencia (sin probar contra
  Meta). Mirarlo antes de empezar de cero.
- Primero se comprueba el estado de la app en `/juditos/api/health`
  (`checks.credencialesMeta`). Si está en `false`, nada de esto funciona.

## 2. Junior manda siempre

- Cuando Junior escribe en un chat desde el teléfono (`smb_message_echoes`), el
  asistente se calla en ese chat y se cancela la respuesta que esperaba. Hoy
  `normalize.ts` ignora ese aviso y le hablaría encima.
- Propuesta: vuelve a contestar tras 24 horas sin que Junior escriba ahí, o
  cuando él lo reactive.
- Un botón para apagar el asistente entero al instante.
- El asistente **solo responde**; nunca escribe primero.
- Opción de no contestar a los contactos guardados en el teléfono (falta que
  Junior diga si la quiere encendida).

## 3. Esperar a que la persona termine

«La gente tiende a escribir muchos mensajes, así como, por separado, nunca
envían todo completo.» El asistente espera **unos 50 segundos desde el último
mensaje** y contesta todo junto, en una sola respuesta.

- `debounceSeconds` ya reinicia la espera con cada mensaje y el panel admite
  hasta 60: se pone en 50.
- Con 50 falla el camino rápido: el webhook solo vigila la cola 45 segundos
  (`drenarCola({ budgetMs: 45_000 })`) y la función muere a los 60. Todo queda en
  manos del cron, y si la función muere mientras piensa, la respuesta tarda más
  de 5 minutos (`releaseStaleJobs`). Subir `budgetMs` y `maxDuration` juntos.
- Si llega un mensaje mientras el modelo piensa, se crea otro trabajo y salen dos
  respuestas. Antes de enviar, comprobar si entró algo nuevo; si entró, descartar
  y volver a esperar.
- Prueba: cinco mensajes separados por 20 segundos dan **una** respuesta que los
  contesta todos.

## 4. Primero, qué servicio

Lo primero es saber si buscan **Judo Marketing** o **Delivery Rush**. No se da
ningún precio antes de tenerlo claro.

- Si no se sabe: «¡Hola! Soy el asistente automático de Judo Marketing y
  Delivery Rush. ¿En qué te ayudo: marketing y páginas web, o una entrega con
  Delivery Rush?» En inglés si escriben en inglés.
- Si el mensaje ya lo dice («necesito mandar una caja a Orlando»), no se vuelve a
  preguntar: se nombra el servicio y se sigue.
- Se recuerda en la conversación. Si cambia de tema, se confirma. Nunca se
  mezclan precios de los dos negocios.

## 5. Qué sabe

- **Delivery Rush:** `docs/whatsapp/delivery-rush.md`. El estimado sale de
  `POST https://www.deliveryrushflorida.com/api/quote` y se dice como aproximado:
  el conductor puede contraofertar.
- **Judo Marketing:** `src/content/chatbot.ts` y `src/content/pricing.json`.

## 6. Pasar el caso a una persona, de verdad

Hoy `escalar_a_humano` le dice al cliente «ya avisé a una persona del equipo» y
**no avisa a nadie**. Tiene que mandar un aviso con el nombre, el teléfono, el
negocio y un resumen, y decirle al cliente que se avisó **solo si salió**. El
aviso va **por texto (SMS) al 305-934-9981** (Junior, 23 dic 2026).

- judomarketing.net ya manda textos por Twilio (`src/lib/texto.ts`), pero en el
  historial de Twilio no hay ninguno al 305 (visto el 23 dic 2026): los avisos
  de `avisarPorTexto` van a otro teléfono. Junior confirmó ese día que un texto de
  prueba le llegó al 305. Propuesta: una ruta allí, protegida con `JUDITOS_ADMIN_TOKEN`, que mande
  el aviso con `mandarTexto` al 305, puesto en su propia variable. Así las llaves de Twilio
  siguen en un solo lugar. Esa ruta la pide Junior en el chat principal.
- El texto cabe en 300 caracteres y no lleva enlaces ni lo que el cliente
  escribió tal cual. Ejemplo: «WhatsApp · Delivery Rush: Ana, 786-555-0101, quiere
  un reembolso. Orden ORD-123.»
- Un solo aviso por caso, aunque el cliente siga escribiendo.
- Si el texto falla, se le da al cliente el teléfono para llamar.

## Límites

- No se prende con clientes reales sin el sí de Junior. Primero, en pruebas.
- No se tocan la configuración de Meta, los permisos ni los pagos sin él.
- Ningún token se imprime ni se guarda en el repo.
- Meta cobra las respuestas a partir de 1,000 al mes por número (desde el 1 de
  octubre de 2026): <https://developers.facebook.com/docs/whatsapp/pricing>
