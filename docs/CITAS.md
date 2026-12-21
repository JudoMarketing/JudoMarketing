# Plan Citas: website de citas con diseño $0 y hosting $60/mes

Decisión de Junior del 19 de diciembre de 2026 (`docs/vendito/decisiones.md`;
brief en `docs/vendito/briefs/2026-12-19-web-citas-60.md`). Este documento es
el paso a paso: qué poner antes de publicar, cómo se trabaja cada pedido y
cómo cada sitio nuevo queda conectado al portal para poder apagarlo.

## La oferta, en corto

- **Diseño $0.** Solo paga **$60/mes de hosting**, que empiezan cuando el
  cliente **aprueba su borrador**.
- **$20 una sola vez** solo si no tiene dominio. Cubre el registro; la
  renovación anual va incluida en los $60. El dominio queda a nombre del
  cliente.
- **Borrador por correo en menos de 1 día** y **hasta 3 cambios sin costo**.
- **Sin plazo mínimo:** activo mientras paga. Si deja de pagar, se apaga como
  los demás (pantalla «Temporarily out of service» del kit).
- **Recordatorio por texto 1 hora antes** de cada cita, hasta **300 al mes**.
- **Alcance fijo:** un website de citas. Cobros en línea, tienda, blog o más
  páginas son el Website Esencial ($250/mes + $500), que no cambia.
- En los anuncios: «diseño $0» y «solo pagas $60/mes de hosting». Nunca
  «website gratis» a secas.

Los números viven en `src/content/pricing.json` (bloque `citas`). Si cambia
un precio, se cambia ahí y la página, el cuestionario, Stripe y los correos
lo toman solos.

## Las direcciones

| Qué | Español | Inglés |
| --- | --- | --- |
| La oferta (la del video) | `judomarketing.net/citas` → `/es/citas` | `/booking-site` |
| El cuestionario | `/es/citas/pedido` | `/booking-site/order` |
| Aprobar el borrador (enlace del correo) | `/es/citas/aprobar?p=…&t=…` | `/booking-site/approve?p=…&t=…` |
| El portal | `/es/admin`, pestaña **Citas** | |

`judomarketing.net/citas` es una redirección temporal en `next.config.ts`
(como `/card`): si la campaña cambia, se cambia ahí.

## Antes de publicar (una sola vez)

1. **La base de datos.** Abre Supabase, proyecto `ajsuskyeatgatbubctzl`, SQL
   Editor, pega entero `supabase/migrations/0033_plan_citas.sql` y dale Run.
   Crea la tabla de pedidos y el bucket de fotos. Al final del archivo hay una
   consulta para comprobarlo. Sin esto, cada pedido te llega igual completo
   por correo, pero la pestaña Citas no funciona y no se puede aprobar.
2. **Variables en Vercel** (proyecto `judo-marketing`). Las dos son
   **opcionales**; sin ellas funciona:
   - `STRIPE_PRICE_CITAS`: el precio de $60/mes, si prefieres crearlo tú en
     Stripe. Si está vacía, el sistema busca un precio con la lookup key
     `citas_hosting_mensual` y, si no hay, crea solo el producto «Plan Citas:
     hosting mensual» la primera vez que se aprueba un pedido.
   - `CITAS_SECRET`: la llave de los enlaces «Aprobar y publicar». Si está
     vacía, se usa `LEADS_SECRET`, que ya está. Si un día la cambias, los
     enlaces que ya salieron dejan de servir.
   Las que ya existen y se usan: `STRIPE_SECRET_KEY`,
   `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_USER`,
   `SMTP_PASS`.
3. **El webhook de Stripe.** En Stripe, Developers, Webhooks, el de
   `https://www.judomarketing.net/api/stripe/webhook`: confirma que en la
   lista de eventos está `checkout.session.completed` (ya lo usa el
   diagnóstico de $99). Sin ese evento el pedido nunca pasa a «Listo».
   Después de publicar, manda un evento de prueba y mira que conteste 200
   (CEREBRO, sección 10, «Cobros y Stripe»).
4. **Publicar** y abrir `judomarketing.net/citas` en el teléfono.

En Stripe **no hay que crear nada más**: el cobro de $20 se arma con el monto
de `pricing.json`, y guardar la tarjeta (sin cobrar) usa el modo «setup» de
Checkout.

## Cómo llega un pedido

1. El cliente ve el video, entra a `/citas` y toca **Pide tu website de
   citas**.
2. Llena el cuestionario (9 pasos, unos 5 minutos). Su avance se guarda en su
   teléfono: si se va y vuelve, sigue donde lo dejó. **En el paso 1 pone su
   nombre y su teléfono**, y al pasar ese paso te llega un correo
   («empezó el pedido», `/api/citas/contacto`): si no termina, ya tienes a
   quién llamar (desde el 21 dic 2026).
3. Al terminar, **se guarda el pedido y te llega un correo** con todo. Ahí
   todavía no pagó: si no termina, en la pestaña Citas sale en amarillo como
   «Sin tarjeta». **Llámale en la primera hora**: es cuando más cierra. El
   **texto a tu teléfono** llega solo en el paso 5, cuando Stripe confirma
   (Junior, 21 dic 2026: texto solo con pago; `docs/COBROS.md`).
4. Stripe:
   - **Sin dominio:** paga $20 y Stripe guarda su tarjeta.
   - **Con dominio:** no paga nada; solo guarda la tarjeta.
   La página de Stripe dice «Hoy pagas $20» o «Hoy no pagas nada», que el
   borrador llega en menos de 1 día y que los $60 empiezan al aprobar.
5. Cuando Stripe confirma, el pedido pasa a **«Listo para el borrador»**, al
   cliente le llega «Recibimos tu pedido» y a ti el aviso con todo, por correo
   y por texto.

## El día a día de cada pedido (pestaña Citas)

1. **Haz el borrador** con los datos del pedido (los abres en la ficha; el
   logo y las fotos con «Abrir», enlaces que duran 1 hora). Tienes menos de
   1 día: es lo que promete el anuncio.
2. **Crea su website en la pestaña Websites** (Nuevo website: nombre,
   dominio, precio 60, en desarrollo) y en la ficha del pedido elige ese
   website en «Website del portal». Si no tenía dominio, registra uno de sus 3
   nombres a nombre del cliente y escríbelo en «Dominio final».
3. **Manda el borrador:** pega el enlace (por ejemplo, el de Vercel del
   borrador) y toca **Mandar borrador**. Le llega un correo con «Ver mi
   borrador» y **«Aprobar y publicar»**.
4. **Cambios:** responde su correo con el cambio hecho y toca **+1 cambio**.
   El contador va de 0 a 3. Si pide un cuarto cambio, tú decides si lo haces
   o lo cotizas. Para mandarle el borrador nuevo, «Mandar borrador otra vez».
5. **Aprobación**, de dos maneras (las dos hacen lo mismo):
   - el cliente toca **Aprobar y publicar** en su correo, o
   - tú tocas **Aprobar e iniciar cobro** en la ficha.
   Se crea la suscripción de **$60/mes** con su tarjeta guardada y empieza
   ese día. Te llega «Plan Citas aprobado». Tiene candado: dos clics no
   cobran dos veces.
6. **Publica** el sitio con el kit de apagado instalado (abajo), cambia el
   website del portal a «activo» y avísale.

Si **la tarjeta no pasa** al aprobar, no se cobra nada: el pedido queda en
«Tarjeta rechazada», al cliente le llega «Actualizar mi tarjeta» y a ti el
aviso. Cuando la cambie, te llega «tarjeta nueva» y se aprueba otra vez.

Si **el cliente desaparece**, «Descartar». Se puede «Recuperar» después.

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

**Cómo queda dentro de los cobros:** al aprobar, el dominio se anota en el
cliente de Stripe (metadata `website`) y en la suscripción. Así la revisión
diaria (`src/lib/cobros.ts`) le manda los avisos de pago y, si se juntan dos
meses sin pagar, el apagado automático (`src/lib/sitios.ts`) lo desconecta
con el kit; cuando paga, vuelve solo (`docs/COBROS.md`). Si al aprobar no
había dominio anotado, el correo de «aprobado» te avisa: escríbelo en el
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
| Guardar el pedido y abrir Stripe | `src/app/api/citas/pedido/route.ts` |
| Subir logo y fotos | `src/app/api/citas/subir/route.ts`, bucket `citas-archivos` |
| Lo que confirma Stripe | `src/app/api/stripe/webhook/route.ts` (`citasCompletado`) |
| Aprobar (cliente) | `src/app/[locale]/booking-site/approve/page.tsx`, `src/app/api/citas/aprobar/route.ts` |
| Cambiar la tarjeta | `src/app/api/citas/tarjeta/route.ts` |
| El portal | `src/components/CitasPedidos.tsx`, `src/app/api/admin/citas/route.ts` |
| La suscripción, los enlaces firmados y los correos | `src/lib/citas.ts` |
| La tabla y el bucket | `supabase/migrations/0033_plan_citas.sql` |

## Pruebas antes de cada cambio

- `npm run build` sin errores.
- `node scripts/auditoria/movil.mjs <sitio>/es/citas` y
  `<sitio>/es/citas/pedido`.
- `node scripts/auditoria/buscadores.mjs <sitio>`.
- Recorrer el cuestionario en el teléfono (390 y 360 px), con y sin dominio.
- Con Stripe en modo prueba: un pedido sin dominio (tarjeta 4242…, paga $20),
  uno con dominio (guarda la tarjeta, $0), mandar borrador, aprobar desde el
  correo y desde el portal, y una tarjeta que se rechaza al aprobar
  (4000 0000 0000 0341 se guarda bien y falla al cobrar).
