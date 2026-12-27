# Firmar documentos desde un solo enlace

Junior, 27 de diciembre de 2026. Un enlace para mandar a cualquier cliente: ahí
pone su empresa y su nombre, lee, acepta y firma todo, y queda guardado en el
portal.

## Los enlaces

| Para | Enlace |
| --- | --- |
| Cualquiera (elige el idioma del navegador) | `judomarketing.net/firmar` |
| En español | `judomarketing.net/es/firmar` |
| En inglés | `judomarketing.net/sign` |
| Un cliente, con su plan y precio escritos en el contrato | Portal, pestaña **Documentos**, «Crear un enlace con plan y precio» |

Con el enlace general, el contrato dice que el plan y el precio son los que el
cliente ya aprobó por escrito (propuesta, factura o enlace de pago). Si se
quiere el precio dentro del contrato, se manda uno con plan y precio.

## Lo que hace el cliente

1. Pone sus datos y dice si su website recibirá información de salud.
2. Lee cada documento. «He leído y acepto» y la firma se activan solo al llegar
   al final. Antes de firmar ve un resumen en corto.
3. Firma con el dedo, o escribe su nombre. La misma firma va en todos.
4. Ve el resumen de lo que firmó, baja su PDF y le llega por correo.

Si cierra la página a la mitad, sigue donde iba en ese mismo navegador.

| Orden | Documento | Cuándo |
| --- | --- | --- |
| 1 | Política de Servicio (`src/content/service-policy.ts`) | Siempre |
| 2 | Contrato de servicio | Siempre |
| 3 | Acceso como administradores y protección de la base de datos | Siempre |
| 4 | BAA de HIPAA | Solo si marca que recibe información de salud |

Antes de empezar puede tocar cada documento de la lista para leerlo.

## Mandar y recordar

Se manda **después de que el cliente aprueba su borrador**. En el portal,
**Documentos → Mandar a firmar a un cliente**, con su correo, plan y precio. El
sitio hace el resto:

- le escribe ese día, y otra vez a los días 1, 3, 5 y 7; después, cada 7 días,
  hasta que firme;
- si el correo rebota o el servidor lo rechaza, deja de escribir a esa
  dirección y le avisa a Junior: «Verifica el correo»;
- si después de 3 correos nadie abrió el enlace, también le avisa;
- a los 60 días sin firma se detiene y le avisa.

Junior puede recordar ya, pausar, reanudar o corregir el correo desde la lista.

La revisión corre tres veces al día (`vercel.json`, `/api/firmar/recordar`). Para
saber si un correo rebotó, pregunta al buzón de la cuenta que manda (IMAP, solo
lectura) cuántos avisos de «mailer-daemon» nombran esa dirección: no abre ni
guarda ningún correo. Si el buzón no deja entrar, queda la señal de que nadie
abrió el enlace. Prueba: `npx tsx scripts/pruebas/firmas-envio.ts`.

**Desde un chat.** Junior da el correo y Claude lo manda. Antes de mandarlo se
confirma con él lo que no haya dicho: correo, idioma, plan, precio, cuota de
inicio y plazo.

```bash
curl -s https://www.judomarketing.net/api/admin/firmas \
  -H "Authorization: Bearer $LEADS_SECRET" -H "Content-Type: application/json" \
  -d '{"accion":"crear","locale":"es","correo":"…","empresa":"…","plan":"Landing page","precio":60,"cuota":0,"plazo":"libre"}'
```

`plazo` es `libre` o `12`. Con la misma clave: `GET` para ver la lista, y
`{"accion":"mandar"|"pausar"|"reanudar","id":"…"}`. Activar HIPAA, bajar el PDF y
borrar se hacen solo desde el portal.

## Lo que ve Junior

- Un correo cuando alguien termina, con el PDF.
- El portal, pestaña **Documentos**, «Firmas de clientes»: quién firmó, quién
  va a medias, a quién no le llega, el PDF, reenviar la copia.
- El número en ámbar de la pestaña **Documentos** y el «Por hacer» del Resumen:
  firmas nuevas, clientes que esperan que se active HIPAA y correos que no
  llegan. Se actualiza solo cada minuto. Una firma deja de ser nueva al abrir la
  pestaña.
- Lo firmado no se puede cambiar (lo impide la base). **Borrar** sí, solo desde el
  portal y escribiendo el nombre de la empresa: se va con su PDF y no se
  recupera. Si es un cliente de verdad, primero se descarga el PDF: es la prueba
  del contrato. Un chat no puede borrar lo firmado.

## Las firmas

La firma de Junior va siempre puesta, con su correo y la fecha en que se
emitieron los documentos. La del cliente lleva su nombre, cargo, empresa, correo
y la fecha en que firmó cada uno.

## HIPAA

El BAA sale firmado por los dos, pero **no entra en vigor hasta que Junior
activa HIPAA** en el portal. No es un trámite: al activarlo, Judo Marketing se
compromete a que cada proveedor que toque información de pacientes también tenga
un BAA firmado. Antes de activarlo, para ese cliente:

1. **Base de datos:** Supabase pide el plan Team o superior, su BAA firmado y
   el complemento de HIPAA activado en el proyecto.
   https://supabase.com/docs/guides/platform/hipaa-projects
2. **Alojamiento:** Vercel ofrece el BAA como complemento del plan Pro.
   https://vercel.com/docs/plans/pro-plan
3. **Correo, textos, chat y analítica:** nada de información de pacientes por
   ahí, o un proveedor con BAA. Sin píxeles en esas páginas (CEREBRO).
4. Que el precio del cliente cubra ese costo: se acuerda por escrito antes.

Hasta entonces, el contrato y el BAA dicen que el sitio no recibe información
de salud.

## Por dentro

- Textos: `src/content/firmar.ts` (documentos) y `src/content/firmar-textos.ts`
  (la página). Si cambia un documento, cambia `VERSION_PAQUETE`. Lo ya firmado
  no cambia: cada expediente guarda la copia exacta de su texto y su huella.
- Página: `src/app/[locale]/sign/` y `src/components/FirmarDocumentos.tsx`.
- Servidor: `/api/firmar` (cliente) y `/api/admin/firmas` (portal);
  `src/lib/firmar.ts` y `generarPaquete` en `src/lib/documentos-pdf.ts`.
- Base: migraciones `0034_firmas_clientes.sql` y `0035_firmas_borrar_y_vistas.sql`. PDF en el bucket privado
  `contracts`, carpeta `clientes`.
- Quien firma tiene una llave de sesión en su navegador; en la base solo está
  su resumen. Con el código a secas nadie ve los datos de otro.

> Los textos los escribió una IA con criterio, no un abogado. Que un abogado de
> Florida los lea, empezando por el BAA.
