# Para el chat de Juditos: los planes nuevos (21 de diciembre de 2026)

Junior decidió el 21 de diciembre de 2026 que los agentes de IA
(«Automations and live virtual agents») **son Juditos**, con estos planes.
judomarketing.net ya los muestra (caja de /services, Plan Citas, chat de la
mascota, contrato de Juditos). La página **/juditos vive en otro repo**: este
texto es para que Junior lo pegue en el chat de Juditos y la alinee.

Los números salen de `src/content/pricing.json` (bloque `juditos`). Si cambian
allá, se cambian aquí.

## Alineado el 22 de diciembre de 2026

La página /juditos ya enseña los tres planes, cobra por conversaciones
(persona y día) y dice instalación, bloques de 250 y «menos de 3 días
hábiles». Junior decidió además que **todos los planes incluyen hasta 2
Juditos**. Quien pagaba $25 o $60 **conserva su precio** (Junior, 22 dic
2026: «Sí, conservan precio»). Ojo: en Juditos esos ids viejos apuntan hoy a
Contesta y a Pro; el chat de Juditos tiene que dejar sus suscripciones de
Stripe como están (sin cambiarles el precio) aunque en la app se vean con el
nombre nuevo.

## Lo que estaba distinto el 21 de diciembre en judomarketing.net/juditos

Leído el 21 de diciembre de 2026:

| Hoy en /juditos | Lo decidido |
| --- | --- |
| Juditos **$25/mes**, «2,000 messages a month included», hasta 3 Juditos | **Contesta $35/mes**, 300 conversaciones, 1 canal, **hasta 2 Juditos** |
| Juditos Pro **$60/mes**, sin cupo de mensajes escrito | **Pro $79/mes**, 1,000 conversaciones |
| (no existe) | **Agenda y vende $59/mes** (el recomendado), 800 conversaciones, Instagram, Facebook, WhatsApp y el chat del website, agenda citas |
| Se cobra por **mensajes** | Se cobra por **conversaciones**: una persona en un día cuenta como una conversación |
| Bloques de **1,000 mensajes** por $10 ($15 en Pro) | Bloques de **250 conversaciones** por $10 ($15 en Pro), con aviso antes de cobrar |
| Sin instalación | **Instalación $99** ($149 en Pro), gratis en Agenda y vende para quien ya tiene website con Judo |
| Sin plazo de entrega | **Pagas el plan y en menos de 3 días hábiles tu Judito está contestando** |
| (no lo dice) | El Judito se presenta como **asistente automático en su primer mensaje** (así sale en la demo de judomarketing.net; es lo honesto y lo que piden Meta y algunas leyes) |

## Texto para pegar (inglés)

> **Juditos: live virtual agents that answer and book for you on Instagram,
> Facebook, WhatsApp and your website.**
>
> **Answer, $35/mo.** 300 conversations a month · 1 channel (Instagram,
> Facebook or WhatsApp). Answers prices, hours and location with your
> information, takes name and phone, and hands you the conversation when
> needed.
>
> **Book & Sell, $59/mo. Recommended.** 800 conversations a month ·
> Instagram, Facebook, WhatsApp and your website chat. Everything in Answer,
> and it books appointments on your calendar.
>
> **Pro, $79/mo.** 1,000 conversations a month · everything in Book & Sell.
>
> One person writing to you in one day counts as one conversation.
>
> Need more? Blocks of 250 conversations for $10 ($15 on Pro), and we tell you
> before we charge. Setup $99 ($149 on Pro), free on Book & Sell if your
> website is with Judo.
>
> Every plan includes up to 2 Juditos.
>
> Pay your plan and your Judito is answering in under 3 business days.

## Texto para pegar (español)

> **Juditos: agentes virtuales en vivo que contestan y agendan por ti en
> Instagram, Facebook, WhatsApp y tu página web.**
>
> **Contesta, $35/mes.** 300 conversaciones al mes · 1 canal (Instagram,
> Facebook o WhatsApp). Contesta precios, horarios y ubicación con tu
> información, toma el nombre y el teléfono y te pasa la conversación cuando
> hace falta.
>
> **Agenda y vende, $59/mes. Recomendado.** 800 conversaciones al mes ·
> Instagram, Facebook, WhatsApp y el chat de tu página web. Todo lo de
> Contesta, y además agenda las citas en tu calendario.
>
> **Pro, $79/mes.** 1,000 conversaciones al mes · todo lo de Agenda y vende.
>
> Una persona que te escribe en un día cuenta como una conversación.
>
> ¿Necesitas más? Bloques de 250 conversaciones por $10 ($15 en Pro), y te
> avisamos antes de cobrar. Instalación $99 ($149 en Pro), gratis en Agenda y
> vende si tu página web es con Judo.
>
> Todos los planes incluyen hasta 2 Juditos.
>
> Pagas el plan y en menos de 3 días hábiles tu Judito está contestando.

## Lo que el chat de Juditos tiene que revisar además del texto

- Que **Stripe cobre esos montos** (los tres planes, los bloques y la
  instalación) y que el contador cuente **conversaciones** (persona y día),
  no mensajes.
- **Hasta 2 Juditos por cuenta, no 3** (Junior, 22 dic 2026: «si, hasta 2
  juditos no 3»).
- **Quien ya paga $25 o $60 conserva su precio** (Junior, 22 dic 2026: «Sí,
  conservan precio»). Los planes nuevos son para clientes nuevos: en Stripe,
  no se tocan las suscripciones que ya existen.
- Que el Judito se presente como asistente automático en su primer mensaje,
  como en la demo.
- El contrato de Juditos en judomarketing.net (`src/content/documentos.ts`)
  ya dice conversaciones, los bloques de 250 y la instalación.
