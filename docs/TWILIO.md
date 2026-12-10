# Twilio de Judo Marketing

Una sola cuenta («Judo Marketing / Delivery Rush», creada el 21 oct 2026) con
un solo número local de Miami, el (786) 829-6797 (SMS, MMS y voz). Hoy manda los
textos de Delivery Rush, los avisos de órdenes de Pachy Pinchos, los avisos de
citas de otro cliente y, desde el 10 dic, los avisos de Judo a Junior y el
último aviso de cobro a los clientes (`src/lib/texto.ts`, `src/lib/cobros.ts`).

Vendito tiene una llave propia («Vendito», tipo Main) guardada en el entorno
de las sesiones como Network secret para `api.twilio.com`. El sitio usa otra
(variables `TWILIO_*` en Vercel). Para cortarle el acceso a Vendito: Twilio →
API keys → borrar «Vendito».

## Auditoría del 10 dic 2026 (116 mensajes desde el 3 nov)

| Qué | Estado |
| --- | --- |
| Cuenta | Activa, tipo Full. Una sola cuenta, sin subcuentas. |
| Saldo | $8.68, sin alertas de uso. Si llega a $0, se paran todos los textos. |
| Entregados | 95 de 111 enviados (86 %). |
| 21408 (6) | Números de Jamaica (+1 876) y República Dominicana (+1 849): Twilio no tiene permiso para mandar a esos países. Parecen números de EE. UU. porque empiezan con +1. |
| 30006 (5) | Un número de West Virginia (+1 304) que no recibe textos (fijo o fuera de servicio). Se le siguió mandando 5 veces. |
| 30003 (3) | Un teléfono apagado o sin señal (6 nov). Pasajero. |
| 21610 (1) | Alguien que respondió STOP: Twilio lo bloquea solo. Bien. |
| 30034 (1) | Número sin registro 10DLC el 3 nov (prueba «hola caracola»). Desde entonces todo sale: el registro se completó. |
| Respuestas | 5 recibidas (2 STOP y 3 de un conductor en camino a una recogida: «Ya estoy cerca», «Ya entré», «Estoy en un kia gris»). El número no tiene a dónde mandarlas: **nadie las leyó**. |
| Llamadas | El número no tiene a dónde mandar las llamadas: quien llama escucha un error. |
| Dirección de emergencia | Activa. |
| Lo que no se pudo ver | Registro 10DLC, verificación toll-free, alertas del Monitor (los «diagnósticos» de la consola), servicios de mensajería: viven en otros hosts (`messaging`, `monitor`, `trusthub.twilio.com`) que la llave del entorno todavía no cubre. |

## Lo que hay que arreglar (en orden)

1. **Recarga automática** del saldo (Console → Billing → Auto-recharge) y una
   alerta de uso: sin saldo se caen los avisos de Delivery Rush, los de Junior
   y los de cobro.
2. **Las respuestas y las llamadas** al número van a ninguna parte. Que lleguen
   a Junior (o al panel de Delivery Rush).
3. **Un número por marca.** El número está registrado (10DLC) para una sola
   marca y caso de uso; mandar textos de otras marcas desde ahí puede hacer
   que las compañías los filtren o suspendan el número. Judo Marketing (avisos
   y cobros a clientes) necesita su propio número y su campaña; cada cliente,
   su subcuenta.
4. **En la app de Delivery Rush:** aceptar solo teléfonos de EE. UU. al
   registrarse y dejar de mandar a un número después de un 30006.
5. **Ver lo que falta:** agregar `messaging.twilio.com`, `monitor.twilio.com`
   y `trusthub.twilio.com` al mismo Network secret del entorno.
