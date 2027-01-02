# Guion v2 (aprobado) · «Can they find you?» · Judo Marketing · Estados Unidos, en inglés

**Estado: aprobado por Junior el 2 ene 2027, con los $150 («Apruebo el guion en
inglés con los $150»). En producción (`v1/`).** Versión en inglés de «¿Te consiguen?» v10 (la final en
español, `judo-te-consiguen-es/v4/` en la rama del chat de videos). Mismas
escenas, mismos muñequitos, misma canción («Latin Village Party»). Voz «Junior
English» y una voz de mujer para el mensaje. Cerca de 1 minuto · 1080 x 1920.

| # | Voz | Texto en pantalla | Lo que se ve |
| --- | --- | --- | --- |
| 1 | Hey. When people search online, do they find you… or the guy next door? | «barbershop near me»: salen otras, Tony's no | Mañana de sol. El cliente está frente a la barbería mirando el teléfono. Tony lo saluda por la vitrina. No lo ve, y se va a la de al lado. La mano baja despacito |
| 2 | Word of mouth is powerful. A solid website takes it even further. | «The best», «Loved it», «I'll be back» y cinco estrellas que se inflan | Uno le habla al oído a otra, cae una fila de dominó, toca un teléfono y se prende la página de Tony's |
| 3 | Selling through DMs is exhausting. On your own website, customers just tap and order. | «How much?», «Do you have a medium?», «You there?», «Hello?», «Hellooo?», «Nvm, found it somewhere else». Al pedir: «Order placed!» | La dueña de una tienda tapada de mensajes. Golpe: menú real de Pachy Pinchos, toca y sale el pedido; el teléfono gira y es Osadía («Sample store») |
| 4 | Take appointments? Ever been all dressed up… **[voz de mujer: «So sorry! I totally forgot my appointment today.»]** …with nowhere to go? Let clients book online and get a reminder. | El mensaje, letra por letra. «3:00 PM», «Book», «Reminder: your 3:00 appointment» | Salón de uñas, silla vacía y reloj. El teléfono viene al frente y todo se oscurece; las flores se duermen. Después: horario, precio, «Book», recordatorio, y la clienta se sienta |
| 5 | Doing it yourself runs about forty bucks a month, plus your nights. We build your landing page for a little more: sixty dollars a month, no setup fee. | «DIY: about $40 a month + your nights». Grande y quieto 2 s: «LANDING PAGE $60 a month. No setup fee. No contract». Chico: «Domain: $20 one time, if you need one» | Un dueño en el piso arma su página como un mueble y se le cae. Llega Judo con la página armada, la cuelga y se prende |
| 6 | Need something bigger? We build it. You take care of your customers. From a hundred fifty a month. | «CUSTOM WEBSITES from $150 a month». Aviso: «Your competition wasn't lucky enough to find us» | Consultorio dental lleno de luz. Citas, pagos y clientes se mueven solos. Afuera, la sala llena, cada quien con su hora |
| 7 | Paying too much for ads? Try Judito Ads, a Judo Marketing product that helps you promote your business on social media. It's free for fourteen days, no card needed. And it's how I just reached you, for less than ten cents. | «Judito Ads». «A Judo Marketing product». «14 days free. No card». «Then $40 a month, plus your ad budget, paid to Meta». «Less than $0.10 per person who sees this ad» | Un dueño entrega un fajo de billetes y su local sigue vacío. Llega Judito Ads: cada moneda saca un anuncio. Una tarjeta de crédito entra, queda tachada y se cae |
| 8 | Fill out the form and we'll send you a free draft of your website. You only pay if you like it. | «FREE WEBSITE DRAFT. No card». judomarketing.net/promo. «$150 a month: promo from this video». Dirección | El formulario real: toca, toca, listo, y aparece la página. El cliente de la escena 1 busca otra vez, ahora sale Tony's, y entra. Cierre: Florida, el punto en Miami y el logo |

## Lo que cambia del español, y por qué

- **Tony's en vez de Don Toño:** el que mira en inglés lo lee a la primera.
- **La pregunta del gancho** nombra al vecino, que es lo que se ve: el cliente se
  va a la barbería de al lado.
- **«Vestido y alborotado»** pasa a «all dressed up… with nowhere to go»: el mismo
  chiste, partido en el mismo sitio por el mensaje.
- **«No contract» en pantalla:** es cierto para el plan de $60 (sin plazo mínimo,
  `src/content/citas.ts`) y fue de las primeras dudas de la dueña escéptica.
- **«Custom websites» en vez de «complex»:** nadie quiere comprar algo complicado.
- **El aviso de la promo habla solo de los $150.** Los $60 y los 14 días de Judito
  Ads son los precios de siempre en Estados Unidos: decir «no son nuestros
  precios regulares» sería una rebaja falsa.
- **Cierre con `/promo`:** la página principal enseña otros precios.

## Lo que dijeron los revisores (2 ene 2027)

- `auditor-viral`: 7 a la v1. Cambió cinco líneas que sonaban traducidas y avisó
  de la rebaja falsa.
- `cliente-esceptico` (salón en Orlando): 5 a la v1. Se vio en los mensajes y en la
  silla vacía. Dudó del contrato, de si las citas entran en los $60 (sí entran) y
  de «less than ten cents».

## Datos que se pueden afirmar

- Landing page: $60 al mes, diseño $0, sin plazo mínimo, se paga al aprobar el
  borrador. Las citas en línea con recordatorio entran. Dominio: $20 una vez.
- El recordatorio se dice «a reminder», no «a text», hasta probar el envío.
- Judito Ads: 14 días gratis sin tarjeta; después $40 al mes, más lo que se paga
  a Meta.
- «Menos de $0.10» es el costo de mostrarle el anuncio a una persona, nunca el
  de un cliente. Guardar la captura a los primeros días en Estados Unidos.
- «About forty»: planes de negocio mes a mes de Wix, Shopify y Squarespace (dic
  2026, comprobado para el video en español).

## Cómo se rehace

- `v1/baja.py` trae de Poly Haven los muebles y texturas (CC0) a `/opt/b/ph`;
  Blender es `bpy` 5.2.6 en `/opt/b/v`. La canción («Latin Village Party», de John
  Bartmann, CC0) va en `v1/musica/` y las voces en `v1/voz/` (no se suben a git).
- **El tiempo:** las escenas siguen en el reloj del video en español. `voz.py`
  coloca la voz en inglés y escribe `calce.json`, que une los dos relojes en las
  palabras que dicen lo mismo; `ritmo.es()` y `ritmo.en()` pasan de uno al otro.
- **Voz:** ElevenLabs `eleven_v4`, «Junior English», stability 0.7, `[confident]`;
  la clienta es «Katarina» (`2si7Hctf20mekhWCefRX`), sin indicación de emoción.
- `capturas.cjs` toma las pantallas en inglés. Osadía es una tienda de muestra en
  español: se traduce en la captura y sale rotulada «Sample store».
- `tramos.sh cuadros 720 12` produce los cuadros (unos 20 s cada uno) y
  `cierra.sh cuadros can-they-find-you` los une con el sonido.
