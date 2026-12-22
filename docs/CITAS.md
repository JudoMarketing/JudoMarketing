# Plan Citas: website de citas con diseño $0 y hosting $60/mes

Decisión de Junior del 19 de diciembre de 2026 (`docs/vendito/decisiones.md`;
brief en `docs/vendito/briefs/2026-12-19-web-citas-60.md`). Este documento es
el paso a paso: qué poner antes de publicar, cómo se trabaja cada pedido y
cómo cada sitio nuevo queda conectado al portal para poder apagarlo.

## La oferta, en corto

- **Trabajamos primero, cobramos luego** (Junior, 22 dic 2026: «Debería
  dejarme hacer el website y cuando mande el borrador ahí mandaré el link de
  pago»). Al pedir, **hoy $0 y sin tarjeta**. Paga cuando **aprueba su
  borrador**, en Stripe.
- **Diseño $0.** Solo paga **$60/mes de hosting**, desde el día que aprueba.
- **$20 una sola vez** solo si no tiene dominio, junto con el primer mes al
  aprobar. Cubre el registro; la renovación anual va incluida en los $60. El
  dominio queda a nombre del cliente.
- **Borrador por correo en máximo 2 días** y **hasta 3 cambios sin costo**.
- **Sin plazo mínimo:** activo mientras paga. Si deja de pagar, se apaga como
  los demás (pantalla «Temporarily out of service» del kit).
- **Recordatorio por texto 1 hora antes** de cada cita, hasta **300 al mes**.
- **Alcance fijo:** un website de citas. Cobros en línea, tienda, blog o más
  páginas son el Website Esencial ($250/mes + $500), que no cambia.
- En los anuncios: «diseño $0», «hoy $0, pagas cuando apruebas» y «solo pagas
  $60/mes de hosting». Nunca «website gratis» a secas.

Los números viven en `src/content/pricing.json` (bloque `citas`). Si cambia
un precio, se cambia ahí y la página, el cuestionario, Stripe y los correos
lo toman solos.

## Las direcciones

| Qué | Español | Inglés |
| --- | --- | --- |
| La oferta (la del video) | `judomarketing.net/citas` → `/es/citas` | `judomarketing.net/citas` → `/booking-site` |
| El cuestionario | `/es/citas/pedido` | `/booking-site/order` |
| Aprobar el borrador (enlace del correo) | `/es/citas/aprobar?p=…&t=…` | `/booking-site/approve?p=…&t=…` |
| El portal | `/es/admin`, pestaña **Citas** | |

`judomarketing.net/citas` es una redirección temporal en `next.config.ts`
(como `/card`): si el navegador está en español (cabecera `Accept-Language`
que empieza con `es`) lleva a `/es/citas`; si no, a `/booking-site`. Igual
`/citas/pedido` y `/citas/aprobar`. Si la campaña cambia, se cambia ahí. Los
botones de cada página llevan al cuestionario de su idioma.

## Antes de publicar (una sola vez)

1. **La base de datos: ya está.** La migración
   `supabase/migrations/0033_plan_citas.sql` ya se aplicó en producción
   (tabla de pedidos y bucket de fotos). El flujo nuevo usa los mismos
   estados y columnas: no hace falta otra migración.
2. **Variables en Vercel** (proyecto `judo-marketing`). Las dos son
   **opcionales**; sin ellas funciona:
   - `STRIPE_PRICE_CITAS`: el precio de $60/mes, si prefieres crearlo tú en
     Stripe. Si está vacía, el sistema busca un precio con la lookup key
     `citas_hosting_mensual` y, si no hay, crea solo el producto «Plan Citas:
     hosting mensual» la primera vez que un cliente toca «Aprobar y pagar».
   - `CITAS_SECRET`: la llave de los enlaces «Aprobar y pagar». Si está
     vacía, se usa `LEADS_SECRET`, que ya está. Si un día la cambias, los
     enlaces que ya salieron dejan de servir.
   Las que ya existen y se usan: `STRIPE_SECRET_KEY`,
   `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_USER`,
   `SMTP_PASS`.
3. **El webhook de Stripe: ya está.** El de
   `https://www.judomarketing.net/api/stripe/webhook` ya escucha
   `checkout.session.completed` (lo usan el diagnóstico de $99 y los planes de
   /pay). Con ese evento el pedido pasa a «Aprobado y pagado». Si algún día
   se cambia el webhook, manda un evento de prueba y mira que conteste 200
   (CEREBRO, sección 10, «Cobros y Stripe»).
4. **Publicar** y abrir `judomarketing.net/citas` en el teléfono.

En Stripe **no hay que crear nada**: el Checkout de «Aprobar y pagar» va en
modo suscripción con Managed Payments apagado (como `/api/checkout`; con él
encendido Stripe rechaza la sesión, que fue el error del 22 dic), con el
precio mensual y, si no tiene dominio, una línea de $20 de una sola vez
armada con el monto de `pricing.json`.

## Cómo llega un pedido

1. El cliente ve el video, entra a `/citas` y toca **Pide tu website de
   citas** (o **Get my booking website** en inglés).
2. Llena el cuestionario (9 pasos, unos 5 minutos), en español o en inglés
   según la página. Su avance se guarda en su teléfono: si se va y vuelve,
   sigue donde lo dejó. **En el paso 1 pone su nombre y su teléfono**, y al
   pasar ese paso te llega un correo («empezó el pedido»,
   `/api/citas/contacto`): si no termina, ya tienes a quién llamar.
3. Al enviar, **hoy no paga nada ni da tarjeta**. Se guarda el pedido, a ti
   te llega el correo con todo y un texto, y al cliente le llega «Recibimos
   tu pedido» en su idioma: el borrador llega en máximo 2 días, hasta 3
   cambios sin costo y paga al aprobar. En pantalla ve «¡Listo!» con lo mismo.
   En la pestaña Citas sale como **«Nuevo · hacer borrador»**.

## El día a día de cada pedido (pestaña Citas)

Los estados: **Nuevo** → **Borrador enviado** → **Aprobado y pagado** →
**Publicado**. «Publicado» no es un estado de la tabla: sale solo cuando el
pedido está aprobado y su website del portal (vinculado en la ficha) está
«activo».

1. **Haz el borrador** con los datos del pedido (los abres en la ficha; el
   logo y las fotos con «Abrir», enlaces que duran 1 hora). Tienes máximo
   2 días: es lo que promete la página.
2. **Crea su website en la pestaña Websites** (Nuevo website: nombre,
   dominio, precio 60, en desarrollo) y en la ficha del pedido elige ese
   website en «Website del portal». Si no tenía dominio, escribe en «Dominio
   final» el que vas a registrar de sus 3 nombres.
3. **Manda el borrador:** pega el enlace (por ejemplo, el de Vercel del
   borrador) y toca **Mandar borrador**. Le llega un correo, en su idioma,
   con «Ver mi borrador» y la nota de que, si le gusta, responda «aprobado»
   y le mandas el enlace de pago. **El correo no lleva botón de pago:** el
   enlace lo mandas tú (Junior, 22 dic 2026: «Yo les envío el link de
   pago»). Si algún día quieres usar el de Stripe del sistema, **Copiar
   enlace de pago** te lo da.
4. **Cambios:** responde su correo con el cambio hecho y toca **+1 cambio**.
   El contador va de 0 a 3. Si pide un cuarto cambio, tú decides si lo haces
   o lo cotizas. Para mandarle el borrador nuevo, «Mandar borrador otra vez».
5. **Aprobación y pago:** tú le mandas tu enlace de pago. Si usas el del
   sistema (Copiar enlace de pago), el cliente llega a **Aprobar y pagar**. La página le
   muestra el resumen y lo que paga hoy ($60, o $80 si no tenía dominio, y
   después $60/mes), y el botón lo lleva al Checkout de Stripe (tarjeta, en
   su idioma). Dos clics no abren dos suscripciones: se reusa la sesión
   abierta del pedido. Si la tarjeta no pasa, Stripe se lo dice ahí mismo y
   no se crea nada.
6. Cuando paga, el pedido pasa a **«Aprobado y pagado»** (lo marca el webhook
   o, si llega antes, la página al volver de Stripe; los avisos salen una sola
   vez). Al cliente le llega «Pago recibido» y a ti «✅ X aprobó y pagó el
   Plan Citas: publica su website», por correo y por texto.
7. **Publica** el sitio con el kit de apagado instalado (abajo), registra el
   dominio si no tenía, cambia su website del portal a «activo» y avísale. La
   ficha pasa a **«Publicado»**.

Si **el cliente desaparece**, «Descartar». Se puede «Recuperar» después
(vuelve a «Nuevo» o a «Borrador enviado»).

Pedidos del flujo anterior (antes del 22 dic, con tarjeta guardada): se ven
como «Nuevo» o «Borrador enviado» y pagan igual, con «Aprobar y pagar». Si
llega una sesión vieja de Stripe, el webhook te avisa por correo y no cambia
nada más. El enlace viejo «Actualizar mi tarjeta» lleva a la página de
aprobar y pagar.

## Cada sitio de citas queda conectado para apagarlo

Todo sitio del Plan Citas sale con el **Judo Site Kit** (`kit/README.md`).
Es lo que deja ponerle «Temporarily out of service» desde el portal.

1. Portal, pestaña **Websites**: el website que creaste en el paso 2 de
   arriba. Ábrelo y copia su **clave del kit**.
2. En el repo del sitio del cliente copia del kit: `middleware.ts` (o
   fusiónalo con el que tenga; en Next 16 es `src/proxy.ts`),
   `app/judo-suspendido/page.tsx`, `lib/judo-kit.ts`,
   `components/JudoFooter.tsx` y `lib/judo-red.ts`.
3. En Vercel, en el proyecto del cliente: `JUDO_KIT_KEY` (la clave copiada),
   `NEXT_PUBLIC_JUDO_STATUS_URL` y `JUDO_ANON_KEY` (los valores están en
   `kit/README.md`).
4. Publica y **prueba**: en el portal toca «Deshabilitar», recarga el sitio
   del cliente (en menos de un minuto sale la pantalla), y «Reactivar».
5. Comprueba que el **dominio del portal** sea el mismo que el del sitio en
   vivo: con ese dominio lo encuentra el apagado automático.

**Cómo queda dentro de los cobros:** al abrir el pago y al confirmarlo, el
dominio se anota en el cliente de Stripe (metadata `website`) y en la
suscripción. Así la revisión
diaria (`src/lib/cobros.ts`) le manda los avisos de pago y, si se juntan dos
meses sin pagar, el apagado automático (`src/lib/sitios.ts`) lo desconecta
con el kit; cuando paga, vuelve solo (`docs/COBROS.md`). Si al aprobar no
había dominio anotado, el correo de «aprobó y pagó» te avisa: escríbelo en el
pedido o en Stripe (cliente, metadata `website`).

A mano, sin esperar la regla: el botón del portal, o
`/api/cobros/sitio` como dice `docs/COBROS.md`.

## Los recordatorios por texto (punto de conexión)

Twilio lo maneja otro chat. Este repo solo deja dicho lo que el plan promete,
para que ese lado lo cumpla:

- **Qué se manda:** un texto al cliente final 1 hora antes de su cita, con la
  hora y el negocio.
- **A quién:** solo a quien marcó la casilla de textos al reservar en el sitio
  del negocio (casilla aparte, desmarcada, opcional; las mismas reglas de
  `docs/SMS-CONSENTIMIENTO.md`).
- **Tope:** `PLAN_CITAS.textosMes` (300) por sitio y por mes, de
  `pricing.json`. Pasado el tope, las reservas siguen funcionando y a Junior
  le llega un aviso para hablar con el cliente (la página promete eso y nada
  más).
- **De dónde sale la cita:** del sitio del cliente (su sistema de reservas y
  su calendario). Lo que falta construir del lado de Twilio: el sitio avisa cada reserva (hora, teléfono, consentimiento) y un
  cron manda el texto 1 hora antes, contando por sitio y por mes.

## Qué guarda cada parte

| Qué | Dónde |
| --- | --- |
| La página y los textos (ES y EN) | `src/app/[locale]/booking-site/page.tsx`, `src/content/citas.ts` |
| El cuestionario | `src/components/CitasCuestionario.tsx`, `src/lib/citas-datos.ts` |
| Guardar el pedido y confirmar al cliente (sin Stripe) | `src/app/api/citas/pedido/route.ts` |
| Subir logo y fotos | `src/app/api/citas/subir/route.ts`, bucket `citas-archivos` |
| Lo que confirma Stripe | `src/app/api/stripe/webhook/route.ts` (`citasCompletado`) y `marcarPagado` en `src/lib/citas.ts` |
| Aprobar y pagar (cliente) | `src/app/[locale]/booking-site/approve/page.tsx`, `src/components/CitasAprobar.tsx`, `src/app/api/citas/aprobar/route.ts` |
| Enlace viejo «Actualizar mi tarjeta» | `src/app/api/citas/tarjeta/route.ts` (lleva a aprobar y pagar) |
| El portal | `src/components/CitasPedidos.tsx`, `src/app/api/admin/citas/route.ts` |
| El Checkout de aprobar, los enlaces firmados y los correos | `src/lib/citas.ts` (`sesionAprobacion`, `marcarPagado`) |
| La tabla y el bucket | `supabase/migrations/0033_plan_citas.sql` |

## Pruebas antes de cada cambio

- `npm run build` sin errores.
- `node scripts/auditoria/movil.mjs <sitio>/es/citas` y
  `<sitio>/es/citas/pedido`.
- `node scripts/auditoria/buscadores.mjs <sitio>`.
- Recorrer el cuestionario en el teléfono (390 y 360 px), en español y en
  inglés, con y sin dominio: termina en «¡Listo!», sin Stripe.
- `curl -sI -H 'Accept-Language: es-ES' <sitio>/citas` lleva a `/es/citas` y
  con `en-US` a `/booking-site`.
- Con Stripe en modo prueba: mandar borrador, «Aprobar y pagar» desde el
  correo con dominio ($60) y sin dominio ($80), tocar dos veces (una sola
  sesión), volver atrás desde Stripe (aviso «no se completó») y una tarjeta
  que se rechaza (4000 0000 0000 0002: Stripe lo dice y no se crea nada).
