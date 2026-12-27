# Documentos legales de Judo Marketing

Una sola política para todo (la Service Policy & Terms) y los contratos que
salen del portal. Las 8 pólizas viejas quedaron archivadas como referencia y
no se publican.

> Lo escribió una IA con criterio, no un abogado. Antes del primer cliente
> grande, que un abogado de Florida lo lea.

## La política de servicio

| Qué | Dónde |
| --- | --- |
| **El maestro** (inglés vigente y español informativo) | `src/content/service-policy.ts` |
| La página que la muestra | `/legal` (`src/app/[locale]/legal/page.tsx`) |
| El PDF que se descarga | `public/legal/Service_Policy_and_Terms.pdf` |

Si la política cambia:
1. Se edita `src/content/service-policy.ts`, en inglés y en español, con la
   fecha efectiva nueva.
2. Se rehace el PDF con `node scripts/legal/pdf-politica.mjs`: lee el
   texto en inglés de ese archivo y reemplaza
   `public/legal/Service_Policy_and_Terms.pdf`. (El script viejo,
   `scripts/generate_legal_pdfs.py`, se retiró el 7 de diciembre de 2026 con
   el contrato viejo; el nuevo copia su diseño con pdf-lib.) Antes de subir,
   se lee con `pdftotext` que diga lo mismo que la página.

`docs/legal/service-policy.md` es solo un aviso que apunta al maestro.

## Contratos que salen del portal

Los contratos se mandan desde el portal de admin, pestaña **Documentos**: se
elige el tipo, se ponen los datos del cliente y el PDF sale ya firmado por
Judo Marketing al correo del cliente, con un enlace de aceptación. La
aceptación queda registrada (nombre, fecha, hora, IP) y el PDF se vuelve a
emitir con ese bloque; esa es la versión definitiva.

| Contrato | Para | Texto maestro |
| --- | --- | --- |
| Websites y apps | 12 meses; al terminar: seguir igual, solo hosting ($30/mes por consumo) o llevárselo todo | `src/content/documentos.ts` → `websites()` |
| JuditoADS | suscripción mes a mes; el presupuesto de anuncios es del cliente y lo cobra Meta; Platform Data | `src/content/documentos.ts` → `juditoads()` |
| Juditos (AI Assistants) | suscripción por asistente; límites de la IA; canales de mensajería; consumo base y ajuste | `src/content/documentos.ts` → `juditos()` |

Los tres comparten: datos personales y HIPAA (nada de PHI sin BAA y
configuración compatible, con costo), límite de responsabilidad (12 meses de
cuotas), indemnidad, disponibilidad y terceros, ley de Florida y Miami-Dade,
firma electrónica (E-SIGN y ley de Florida) y acuerdo completo.

**El enlace único para firmar** (27 dic 2026): `judomarketing.net/firmar`. El
cliente pone sus datos, lee y firma la política, el contrato, el acuerdo de
acceso y protección de datos y, si maneja información de salud, el BAA. Los
textos están en `src/content/firmar.ts`; todo lo demás, en `docs/FIRMAR.md`.

**El maestro es el TypeScript:** el PDF se arma en el servidor al pulsar
«Enviar» (`src/lib/documentos-pdf.ts`, con pdf-lib), con los datos del
cliente ya puestos. No hay PDF estático que regenerar. La firma de Junior que
se estampa sale de `src/content/firma.ts` (`scripts/preparar_firma.py`).

**Los contratos firmados se guardan siempre:** la tabla `signed_contracts` y
el bucket `contracts` de Supabase tienen contratos de clientes reales. No se
borran.

## Qué resuelve la política (decisiones de Junior, 5 ago 2026)

- **Modelo de 12 meses** (§7): código, diseño, portales y dominio son de Judo
  durante el primer año; con 12 pagos completos y la cuenta al día, se
  entrega por solicitud escrita a admin@judomarketing.net.
- **Garantía de Entrega de 30 días** (§6): la única excepción al
  no-reembolso.
- **Página de suspensión** (§8): «Temporalmente desactivado» con la marca de
  Judo y enlace a www.judomarketing.net, sin publicidad, autorizada
  expresamente. Sin recargos ni multas por mora: la suspensión es la única
  consecuencia.
- **Canal de comunicación** (§14): el contacto del cliente es su
  representante de Judo Marketing; administración, por la página de
  contacto; las solicitudes formales, por escrito.
- **Sin resultados garantizados** (§9): toda garantía promocional se define
  solo por su remedio escrito (por ejemplo, «trabajamos gratis hasta
  lograrlo»), nunca como resultado asegurado.
- **Privacidad** (§12): no se venden datos, la información sensible se
  elimina a los 90 días, notificación de brechas por la ley de Florida y
  HIPAA/BAA para clientes de salud.
- **Uso aceptable** (§10): prohíbe testimonios falsos y reseñas fabricadas.
  Vale también para nosotros: las reseñas del sitio son de clientes reales y
  con permiso.

## Solicitudes de autoridades

El procedimiento está en `solicitudes-de-autoridades.md` y en la sección 20
de la política.

## Lo que falta

Pendiente desde agosto de 2026:
1. **Política de cookies y consentimiento.**
2. **Términos del chatbot** del sitio.

## Archivo histórico

`archive/pdf-originales/` tiene las 8 pólizas separadas (6 jul 2026) que nunca
se publicaron. Se conservan solo como referencia; la Service Policy & Terms
las reemplaza por completo.
