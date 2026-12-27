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

## Lo que ve Junior

- Un correo cuando alguien termina, con el PDF.
- El portal, pestaña **Documentos**, «Firmas de clientes»: quién firmó, quién
  va a medias, el PDF, reenviar la copia.
- Lo firmado no se puede cambiar ni borrar (lo impide la base).

## HIPAA

El BAA **no vale hasta que Junior lo contrafirma** en el portal. No es un
trámite: al firmarlo, Judo Marketing se compromete a que cada proveedor que
toque información de pacientes también tenga un BAA firmado. Antes de
contrafirmar, para ese cliente:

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
- Base: migración `0034_firmas_clientes.sql`. PDF en el bucket privado
  `contracts`, carpeta `clientes`.
- Quien firma tiene una llave de sesión en su navegador; en la base solo está
  su resumen. Con el código a secas nadie ve los datos de otro.

> Los textos los escribió una IA con criterio, no un abogado. Que un abogado de
> Florida los lea, empezando por el BAA.
