# JuditoADS · video 2 «Cinco centavos» · guion de tu voz

Versión 4 (22 de diciembre de 2026): es la voz que quedó en el video, con tu
voz clonada en ElevenLabs. El video dura 1:01,2. Cambios de esta versión:

- **El precio sube a $40 al mes** (`src/content/pricing.json`).
- **La hamburguesa salió.** En su lugar: «Mucho menos de lo que le pagarías a
  una compañía que maneja tus anuncios. Aquí lo haces tú.» En pantalla dice
  «Mucho menos de lo que le pagarías a una compañía de ads management.» y
  «Aquí lo haces tú.»
- **Salió «sin tarjeta»:** no está comprobado. Queda «Catorce días» (la prueba
  gratis de 14 días sí es real).
- **La voz pareja** (tu pedido del 22 de diciembre): la misma etiqueta
  `[confident]` en todos los bloques, estabilidad 0,7, la toma de tono más
  parejo de cada bloque, un solo ritmo en todo el video (no se aceleró nada),
  cada toma al mismo volumen y la misma pausa entre frases (0,45 s).
- **«Judito» se dice «Yudito»** (tu pedido del 22 de diciembre: «Dice judito y
  es Yudito»). Los bloques 2 y 6 se regrabaron con «Yudito» escrito así en el
  texto que va a ElevenLabs. En pantalla y en los subtítulos sigue «Judito» y
  «JuditoADS».
- **El dibujo se acomodó a la voz:** cada escena dura lo que dura su frase.
  La del precio pasó de 4 a 7,8 segundos.

| Escena | Tu voz entra | Lo que se ve | Tu voz |
| --- | --- | --- | --- |
| 0:00,0 – 0:02,4 | 0:00,1 | La moneda de 5¢ | **Te llegué por menos de cinco centavos.** |
| 0:02,4 – 0:05,4 | 0:02,8 | El genio sale de la lámpara y cae el sello NO | **Quédate, te enseño a hacerlo sin gurús,** |
| 0:05,4 – 0:07,8 | 0:05,5 | La torre de cursos: $6,823 y 134 horas | **y sin comerte diez cursos carísimos.** |
| 0:07,8 – 0:12,0 | 0:08,2 | El vuelo de la Tierra a la oficina | **Lo logré en Miami, una de las ciudades más competitivas.** |
| 0:12,0 – 0:15,0 | 0:12,2 | «Y creé…» y el logo de JuditoADS | **Yudito Ads, cinco años de experiencia.** |
| 0:15,0 – 0:18,0 | 0:15,3 | La mira encuentra a una persona | **Yudito encuentra a quien sí te compra.** |
| 0:18,0 – 0:19,8 | 0:18,2 | «Pero eso no es lo más loco…» | **Y no es lo más loco.** |
| 0:19,8 – 0:22,2 | 0:19,9 | «Lo lanzas tú solo. En 4 pasos:» | **Tú solo, en cuatro pasos.** |
| 0:22,2 – 0:24,0 | 0:22,3 | Paso 1: la pantalla de entrada | **Uno, entras a la app.** |
| 0:24,0 – 0:26,4 | 0:24,4 | Paso 2: «Conectas tu Facebook» | **Dos, conectas tu Facebook.** |
| 0:26,4 – 0:30,0 | 0:26,7 | Paso 3: el marco salta de una opción a la otra | **Tres, algo nuevo, o un post que ya tienes.** |
| 0:30,0 – 0:33,6 | 0:30,2 | Paso 4: el presupuesto y el sello «Tú decides» | **Cuatro, tu presupuesto, y tú decides cuánto.** |
| 0:33,6 – 0:36,6 | 0:33,8 | «¡Listo! Tu anuncio ya está en Meta.» | **Listo. Tu anuncio ya está en Meta.** |
| 0:36,6 – 0:38,4 | 0:36,6 | «Y lo que sigue, casi nadie te lo dice…» | **Y casi nadie te lo dice.** |
| 0:38,4 – 0:44,1 | 0:38,8 | «Judito sí te lo dice:» y el primer consejo | **Yudito sí te lo dice.** |
| | 0:40,7 | El segundo y el tercer consejo | **Consejos que funcionan, y vigila tus anuncios por ti.** |
| 0:44,1 – 0:51,9 | 0:44,4 | $40 al mes y el sello «14 días GRATIS» | **Cuarenta dólares al mes.** |
| | 0:46,2 | «Mucho menos de lo que le pagarías a una compañía de ads management.» | **Mucho menos de lo que le pagarías a una compañía que maneja tus anuncios.** |
| | 0:50,4 | «Aquí lo haces tú.» en la franja amarilla | **Aquí lo haces tú.** |
| 0:51,9 – 1:01,2 | 0:52,2 | «Si llegaste hasta aquí, pruébalo gratis»; el dedo toca el botón | **Si llegaste aquí, pruébalo gratis.** |
| | 0:54,6 | El botón «Empieza con 14 días de prueba» | **Catorce días.** |
| | 0:56,0 | Tu @ y tu WhatsApp | **¿Necesitas ayuda? Escríbeme.** |

Los tiempos salen de `salida/tiempos.json` (`python3 calzar-voz.py voz.json`).

## El tono

- **De dueño a dueño, no de locutor.** Seguro y cercano, con una sonrisa que
  se escucha. Nada de voz de radio ni de vendedor que grita.
- **Un solo registro de principio a fin** (decisión del 22 de diciembre): ni
  súper emocionado en el gancho ni demasiado relajado en el cierre. Los
  bucles se sienten por la pausa y la música, no por bajar la voz.
- **Las palabras que se marcan:** cinco centavos, sin gurús, cinco años,
  cuatro pasos, tú decides, cuarenta dólares, aquí lo haces tú, gratis.

## Con tu voz clonada (ElevenLabs)

Los 7 bloques y los ajustes: `guion-elevenlabs.md`.

## Si la grabas tú

1. En un cuarto chico con ropa o cortinas, que no haga eco. Un clóset
   funciona muy bien.
2. El teléfono a un palmo de la boca, un poco de lado, para que la "p" y la
   "t" no golpeen el micrófono.
3. De pie, si puedes.
4. Graba el guion entero **tres veces seguidas**, sin parar si te equivocas.
