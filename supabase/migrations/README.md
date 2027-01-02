# Migraciones de la base de judomarketing.net

Proyecto de Supabase: `ajsuskyeatgatbubctzl`. Cada archivo se aplica a mano,
en orden, pegándolo entero en el SQL Editor de ese proyecto. Las nuevas se
escriben para poder correrse más de una vez sin romper nada (`if exists`,
`if not exists`) y empiezan comprobando que se está en el proyecto correcto.

## Hay dos `0027`

Están las dos aplicadas en producción:

- `0027_consentimiento_sms.sql`: la casilla de SMS en las citas.
- `0027_leads.sql`: las tablas de la prospección por correo.

Salieron el mismo día desde dos sesiones distintas y quedaron con el mismo
número. **No se renombran:** ya están aplicadas, no dependen una de la otra,
y cambiarles el nombre solo confundiría al comparar el repo con lo que la base
ya tiene. Se aplican en orden alfabético (primero la de SMS) y la siguiente
es la `0028`. Desde aquí, cada migración nueva toma el número siguiente al
último que exista en esta carpeta.

## `0030_retira_vendedores.sql`

**Aplicada por Junior el 7 de diciembre de 2026** en el SQL Editor.

Borra lo que quedaba del programa de vendedores (tablas `sellers`,
`commissions`, `visits`, `referral_bonuses` y `terms_acceptances`, y sus
triggers de comisiones y bonos). No toca `signed_contracts` ni el bucket
`contracts`: son contratos firmados por clientes reales. Las selfies del
bucket `avatars` se borran a mano desde Storage; la cabecera del archivo dice
cómo y cómo comprobarlo.

## `0031_borra_cuentas_vendedores.sql`

**Aplicada por Junior el 7 de diciembre de 2026**, después de la 0030.

Va después de la 0030 (si no está aplicada, se detiene). Borra de
Authentication las cuentas con perfil `vendedor`, y su perfil con ellas.
Nunca toca `admin@judomarketing.net`, ninguna cuenta `admin` o `cliente`, ni
una cuenta `vendedor` ligada a un cliente (`clients.profile_id`). Los
contratos firmados, los pagos, los documentos y todo lo que se queda siguen
enteros: donde una fila apuntaba a una cuenta borrada (quién anotó un pago,
el autor de un registro), esa referencia queda en NULL. Si encuentra una
llave que no conoce con filas de esas cuentas, o si cambia el número de
contratos, pagos o cuentas admin y cliente, se detiene sin cambiar nada.

## `0032_consentimiento_sms_clientes.sql`

**Pendiente de aplicar.** Crea `sms_consents`, la prueba del consentimiento
de SMS de los clientes (la casilla «Text me about my account» de /acepto, el
intake y /sms). Append-only: un trigger impide editar o borrar filas, también
con la llave de servicio. Sin ella, la casilla dice «No se pudo guardar» y
`cobros.ts` no manda textos a nadie. Detalle: `docs/SMS-CONSENTIMIENTO.md`.

## `0035_firmas_borrar_y_vistas.sql`

**Aplicada por Junior el 27 de diciembre de 2026.** Deja borrar un expediente firmado, solo con la sesión
de admin del portal, y agrega `visto_at` (qué firmas son nuevas). Sin ella, lo
firmado no se borra y toda firma cuenta como nueva. Detalle: `docs/FIRMAR.md`.

## `0034_firmas_clientes.sql`

**Aplicada por Junior el 27 de diciembre de 2026.** Crea `firmas_clientes` (los expedientes que el
cliente firma desde `/firmar`: sus datos, la copia de lo que firmó con su
huella, su firma y las horas) y el permiso del admin sobre la carpeta
`clientes` del bucket `contracts`. Un trigger impide cambiar o borrar lo
firmado. Sin ella, `/firmar` dice que la firma en línea no está disponible.
Detalle: `docs/FIRMAR.md`.

## `0033_plan_citas.sql`

**Pendiente de aplicar.** Crea `citas_pedidos` (los pedidos del Plan Citas:
el cuestionario en `datos`, el estado del pago, el borrador, los cambios y la
aprobación) y el bucket privado `citas-archivos` (logo y fotos, 10 MB, solo
imágenes y PDF). Solo admin lee; el servidor escribe con la llave de
servicio. Sin ella, los pedidos llegan igual por correo a Junior, pero la
pestaña Citas avisa que falta y no se puede mandar el borrador ni aprobar
desde el portal. Detalle: `docs/CITAS.md`.

## `manual/`

Cambios de datos sueltos (no de estructura) que se corrieron una vez a mano.
