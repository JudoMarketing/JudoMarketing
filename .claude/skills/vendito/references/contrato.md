# El contrato con los clientes, y cómo usarlo

Junior, 27 de diciembre de 2026: «Apréndete este contrato, ya que debes
ajustarlo a medida que vayamos progresando en nuestra agencia, y si te pido
algo sobre un cliente sugiéreme cosas de acuerdo al contrato».

El texto que vale está en `src/content/firmar.ts` (contrato, acceso y datos,
BAA) y `src/content/service-policy.ts` (política). Esto es el resumen para
trabajar. **Si chocan, manda el texto.** Lo que un cliente firmó es la copia
guardada en su expediente, no el texto de hoy.

## Lo que dice

| Tema | Regla |
| --- | --- |
| Precio | El que aprobó por escrito, o el que lleva su enlace. Mensual, por adelantado, con cobro automático |
| Atraso | Sin recargos: factura, recordatorio, aviso de corte, 7 días de gracia y suspensión. Reactivar no cuesta. A los 60 días suspendido se puede terminar |
| Subir el precio | Aviso escrito 30 días antes; nunca dentro de un plazo de 12 meses |
| Plazo | Una sola página: sin plazo mínimo. Los demás: 12 meses y después mes a mes, salvo que su propuesta diga otra cosa |
| Cancelar | Cuando quiera, por escrito, sin multa. Se desactiva y lo pagado no se devuelve |
| Garantía | Si no se entrega en 30 días desde que dio todo, puede pedir su primer pago. El reloj se para cuando falta algo del cliente |
| Incluye | Hosting, https, copias, seguridad, soporte y cambios menores (textos, precios, fotos, enlaces) |
| No incluye | Rediseños, páginas o funciones nuevas, integraciones, campañas, presupuesto de anuncios, contenido desde cero: se cotiza y se aprueba antes |
| Aprobación | Se le muestra antes de publicar. Publicarlo o pagarlo después de verlo cuenta como aprobado |
| Propiedad | Su marca, contenido y datos, siempre suyos. El código, a los 12 meses pagados y al día; se entrega en 30 días. El dominio, desde el primer día en los planes de una página |
| Después de 12 meses | Puede quedarse solo con el hosting (precio en `pricing.json`, `extras.hosting`) |
| Portafolio | Se puede mostrar su sitio, salvo que pida por escrito que no. Crédito al pie |
| Acceso | Judo entra como administrador para arreglos, mantenimiento, chequeos, soporte y urgencias. No se miran más datos de los necesarios ni se contacta a sus clientes |
| Filtración de datos | Se le avisa sin demora, máximo 10 días |
| Salud (HIPAA) | Si marcó «no», nada de datos de pacientes. Si marcó «sí», solo después de activar HIPAA (`docs/FIRMAR.md`) |
| Responsabilidad | Hasta lo que pagó en los últimos 12 meses. Sin resultados garantizados |
| Al terminar | 30 días para exportar sus datos; después se borran |
| Avisos formales | Por escrito, al correo de cada parte |

## Cuando Junior pide algo de un cliente

Antes de responder, se mira la tabla y se sugiere, en una o dos líneas, lo que
toque. Sin sermón: qué conviene y por qué.

- **Un cambio.** ¿Es menor? Se hace. ¿Es página, función o rediseño? «Esto va
  aparte según el contrato: ¿lo cotizo?». Si Junior lo regala, es su decisión.
- **Publicar algo.** Que quede la aprobación del cliente por escrito.
- **No paga.** El orden de siempre, con fechas, antes de suspender.
- **Quiere cancelar o irse.** Por escrito; avisar de los 30 días para exportar.
  Pide el código: ¿tiene 12 meses pagados y está al día?
- **Un formulario, chat o base con datos de salud.** Parar y mirar si marcó
  HIPAA y si está activado.
- **Usar su sitio en publicidad.** El contrato permite el portafolio. Un anuncio
  con su marca es otra cosa: se le pide permiso.
- **Entrar a su base de datos.** Solo para la tarea pedida.
- **Subirle el precio.** 30 días de aviso, y no dentro de sus 12 meses.
- **Cliente nuevo.** Después de que apruebe su borrador, se manda a firmar.
- **No está firmado.** Decirlo: sin firma no hay contrato que aplicar.

## Cuándo cambiar el contrato

Se propone el cambio (nunca se hace sin el sí de Junior) cuando:

- hay un servicio, precio o plazo nuevo que el texto no cubre;
- el mismo problema con clientes pasa dos veces;
- Junior decide algo que contradice una regla;
- cambia un proveedor o cómo se guardan los datos.

Al cambiarlo: español e inglés, `VERSION_PAQUETE` nueva, esta tabla, y la
decisión en `docs/vendito/decisiones.md`. Lo ya firmado no cambia: si hace
falta que aplique a un cliente, vuelve a firmar.

## Todavía sin definir

- Plazo mínimo del website de Venezuela.
- Un tope de cambios menores al mes.
- Qué hace el sistema de contabilidad.
- Que un abogado de Florida lea los textos, sobre todo el BAA.
