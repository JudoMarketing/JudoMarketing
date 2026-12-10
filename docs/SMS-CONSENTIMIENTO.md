# Consentimiento de SMS de los clientes

Auditoría de Twilio, 10 de diciembre de 2026. El último aviso de cobro por
texto le salía a clientes que nunca marcaron una casilla de consentimiento.
Twilio y las operadoras exigen una casilla aparte, desmarcada y opcional, y
poder demostrar quién la marcó. Junior registra la campaña A2P «Judo
Marketing, avisos a clientes» con el texto de esa casilla.

## La casilla

- **Texto exacto** (inglés y español): `src/lib/consentimiento-sms.ts`
  (`TEXTO_SMS`). Es el registrado en Twilio: no se cambia ni una palabra. Si
  algún día cambia, se registra el nuevo en Twilio y se sube `VERSION_TEXTO`
  (hoy `2026-12-10`), que se guarda con cada consentimiento.
- **El componente**: `src/components/CasillaSms.tsx` (teléfono + casilla).
  Desmarcada por defecto, opcional, aparte de cualquier otra casilla; el
  teléfono es obligatorio solo si la marca. Campos de 16 px.
- **Dónde está**:
  - `/acepto/[code]`: debajo de la aceptación del contrato. El contrato se
    acepta igual sin marcarla.
  - El intake (`/intake`), debajo de los datos de contacto. Para cobros
    vale con condiciones (abajo).
  - **`/sms`** (y `/es/sms`): para los clientes que ya firmaron. Es la página
    pública que se le da a Twilio: la casilla se ve sin código; el código del
    contrato (`JM-…`) se pide al guardar. Con `?code=JM-…` llega lleno. No se
    indexa (`noindex`).
  - En `/sms`, `/acepto` e `/intake` no aparece la mascota del chat: en el
    teléfono tapaba el texto de la casilla, y esas páginas las revisa Twilio.

URL para Twilio (opt-in de la campaña): `https://www.judomarketing.net/sms`.

## Dónde se guarda y por qué

1. **La prueba: la tabla `sms_consents` de Supabase** (migración
   `0032_consentimiento_sms_clientes.sql`). Una fila por cada vez que alguien
   guarda la casilla, marcada o no: sí/no, fecha y hora, teléfono, correo,
   nombre, cliente de Stripe, código del contrato, de dónde vino (`acepto`,
   `intake` o `confirmar`), versión del texto, idioma, IP y navegador.
   Append-only: un trigger impide editar o borrar, también con la llave de
   servicio. Solo la llave de servicio la lee y escribe (RLS sin políticas).
   **Por qué:** si Twilio o una operadora preguntan, hay que mostrar qué
   texto vio cada cliente, cuándo y desde dónde, aunque después cambie de
   opinión. Un historial que no se puede editar es la prueba.
2. **El estado actual: la metadata del cliente en Stripe**
   (`sms_consent` si/no, `sms_consent_at`, `sms_consent_phone`,
   `sms_consent_version`, `sms_consent_source`). Se encuentra al cliente por
   correo (el del contrato o el del intake). **Por qué:** `cobros.ts` ya
   tiene el cliente de Stripe en la mano al mandar el aviso, y Junior lo ve
   en el panel de Stripe. Si el cliente todavía no existe en Stripe, queda
   solo en la tabla.

**Las dos reglas de Junior (10 dic 2026):**

1. **Si la tabla y la ficha de Stripe no coinciden, gana el «no»: no se
   manda texto.** Se compara el registro más nuevo que vale de cada lado:
   si uno dice «sí» y el otro «no», o los dos dicen «sí» con teléfonos
   distintos, no se manda. Si la tabla no contesta, tampoco (no se puede
   comparar).
2. **El consentimiento vale para el teléfono que se marcó.** Si el teléfono
   de la ficha de Stripe (Customer → phone) es otro, o la ficha no tiene
   teléfono, no se manda texto y el resumen a Junior lo dice con los dos
   números.

Dentro de la tabla, la última vez que el cliente guarda la casilla es la que
vale: si la deja sin marcar, queda en «no». Sin ningún registro, no hay
consentimiento.

### El intake no basta para cobros (salvo el mismo teléfono)

El intake es público: cualquiera puede llenarlo con el correo de un cliente
y su propio teléfono. Y el texto de cobro lleva el enlace de pago y el
monto: esa persona recibiría la factura de otro. Por eso:

| De dónde vino | «sí» | «no» |
| --- | --- | --- |
| `acepto` o `confirmar` (con código de contrato) | vale para cobros, al teléfono de la casilla | apaga |
| `intake` | se guarda en la tabla, pero **no** se copia a Stripe ni se usa para cobros, salvo que el teléfono sea el mismo que el cliente ya tiene en Stripe (Customer → phone, comparado en E.164) | apaga, y sí se copia a Stripe |

Un «sí» del intake que no vale se ignora, como si no existiera: si antes
había un «sí» de `acepto` o `confirmar`, sigue mandando ese. Equivocarse
hacia no mandar es lo seguro. La regla está en `vale()`
(`src/lib/consentimiento-sms-servidor.ts`) y la usan las dos cosas: la copia
a Stripe y la lectura de `cobros.ts`. Para que un cliente del intake reciba
textos de cobro con otro teléfono, que confirme en `/sms` con su código.

Quién escribe: `/api/acepto` (al aceptar el contrato) y
`/api/consentimiento-sms` (intake y `/sms`). En `/sms` el correo sale del
contrato, nunca del navegador, y el contrato tiene que estar aceptado. En el
intake tiene que existir un formulario guardado con ese correo y ese
teléfono en la última hora.

## Qué cambia en los cobros

`ultimoAviso` (`src/lib/cobros.ts`) manda el texto solo si el cliente dijo
que sí, la tabla y Stripe coinciden, y el teléfono de la casilla es el mismo
de la ficha de Stripe (reglas 1 y 2). Nunca de
9 p.m. a 8 a.m. hora de Florida (la revisión corre a las 9:07 o 10:07 a.m.,
así que en la práctica siempre está en horario). Sin consentimiento, el
correo sale igual y el resumen a Junior dice «sin consentimiento de SMS: no
se mandó texto», con el motivo cuando es por la regla 1 («no coinciden») o la
regla 2 («el teléfono de Stripe (…) no es el que dio el consentimiento (…)»).

El SMS de confirmación al marcar la casilla está escrito y **apagado**
(`MANDAR_CONFIRMACION_SMS = false` en `src/lib/consentimiento-sms.ts`):
falta el número nuevo de Twilio.

## Lo que Junior manda a los clientes que ya firmaron

Cada cliente tiene su enlace con el código de su contrato (portal, pestaña
Documentos): `https://www.judomarketing.net/sms?code=JM-XXXXXXXXXXXX` (en
español, `https://www.judomarketing.net/es/sms?code=JM-XXXXXXXXXXXX`).

### WhatsApp, en español

> Hola [nombre], soy Junior de Judo Marketing. Ahora podemos avisarte por
> mensaje de texto de lo importante de tu cuenta: pedidos, citas o
> contactos nuevos de tu sitio, avisos del servicio y recordatorios de pago.
> Es opcional: si no quieres, no hagas nada y todo sigue igual por correo.
> Si quieres recibirlos, marca la casilla aquí (toma 30 segundos):
> https://www.judomarketing.net/es/sms?code=JM-XXXXXXXXXXXX

### WhatsApp, en inglés

> Hi [name], it's Junior from Judo Marketing. We can now text you about the
> important things on your account: new orders, bookings or leads from your
> website, service notices and billing reminders. It's optional: if you'd
> rather not, do nothing and everything stays the same by email. If you'd
> like them, check the box here (takes 30 seconds):
> https://www.judomarketing.net/sms?code=JM-XXXXXXXXXXXX

### Correo, en español

**Asunto:** ¿Quieres avisos de tu cuenta por mensaje de texto? (opcional)

> Hola [nombre]:
>
> Ahora podemos avisarte por mensaje de texto (SMS) de lo importante de tu
> cuenta con Judo Marketing: pedidos, citas o contactos nuevos de tu sitio,
> avisos del estado del servicio y recordatorios de facturación.
>
> Es completamente opcional. Si no quieres textos, no tienes que hacer
> nada: tu servicio y tu contrato siguen exactamente igual y te seguimos
> avisando por correo.
>
> Si quieres recibirlos, entra aquí, escribe tu teléfono móvil y marca la
> casilla. Tu código de contrato ya viene puesto:
> https://www.judomarketing.net/es/sms?code=JM-XXXXXXXXXXXX
>
> Puedes dejar de recibirlos cuando quieras respondiendo STOP a cualquier
> mensaje.
>
> Gracias,
> Junior · Judo Marketing · +1 305 934 9981

### Correo, en inglés

**Subject:** Would you like account updates by text? (optional)

> Hi [name],
>
> We can now send you text messages (SMS) about the important things on your
> Judo Marketing account: new orders, bookings or leads from your website,
> service status notices and billing reminders.
>
> It's completely optional. If you don't want texts, you don't need to do
> anything: your service and your contract stay exactly the same, and we'll
> keep emailing you.
>
> If you'd like them, open this page, enter your mobile number and check the
> box. Your contract code is already filled in:
> https://www.judomarketing.net/sms?code=JM-XXXXXXXXXXXX
>
> You can stop them anytime by replying STOP to any message.
>
> Thanks,
> Junior · Judo Marketing · +1 305 934 9981

## Pendiente

- Aplicar `supabase/migrations/0032_consentimiento_sms_clientes.sql` en el
  SQL Editor (proyecto `ajsuskyeatgatbubctzl`). Sin ella, la casilla dice
  «No se pudo guardar» y nadie recibe textos de cobro.
- Registrar la campaña A2P con el texto exacto de `TEXTO_SMS` y la URL de
  `/sms`.
- Cuando exista el número nuevo, prender `MANDAR_CONFIRMACION_SMS`.
