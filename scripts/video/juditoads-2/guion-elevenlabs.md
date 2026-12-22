# «Cinco centavos» · guion para ElevenLabs (versión 4)

Es la voz que quedó en el video 2 de JuditoADS (22 de diciembre de 2026). Ya
está generada: este archivo dice con qué se hizo, para repetir un bloque si
hace falta.

## Qué cambió desde la versión 3

- **Precio: $40 al mes** (antes $20). La hamburguesa salió: ahora es «Mucho
  menos de lo que le pagarías a una compañía que maneja tus anuncios. Aquí lo
  haces tú.»
- **Salió «sin tarjeta»** (no está comprobado). Queda «Catorce días».
- **Sin dos puntos ni «...» en lo que lee la voz:** cortaban la frase y la voz
  sonaba robotizada. Las pausas las pone el modelo y después la mezcla deja la
  misma pausa entre frases.
- **«Yudito», con Y, en el texto que va a ElevenLabs** (Junior, 22 dic: «Dice
  judito y es Yudito»). Escrito «Judito», el modelo lo dice con la jota
  española. «JuditoADS» se escribe «Yudito Ads». Solo cambia lo que lee la
  voz: en pantalla y en los subtítulos va «Judito» / «JuditoADS».
- **La voz pareja:** la misma etiqueta en todos los bloques y estabilidad 0,7
  (Junior, 22 dic: «sube y baja mucho… necesito un punto medio»).

## Ajustes

- **Modelo:** eleven_v4. **Voz:** «Junior v2». **Idioma:** es.
- **Etiqueta:** `[confident]` al principio de cada bloque, la misma en los 7.
- **Estabilidad:** 0,7. **Velocidad:** 1,0.
- **Dos tomas por bloque** en la misma llamada. Se quedó la de tono más parejo:
  1 a, 2 ya, 3 b, 4 a, 5 a, 6 ya y 7 b. Los bloques 2 y 6 se regrabaron con
  «Yudito» («2 ya» y «6 ya», ids en `voz/elevenlabs-v2.json` → `yudito_22dic`;
  los demás ids también están ahí;
  los MP3 y sus tiempos por palabra están en `voz/`, que no se sube al
  repositorio).

## Cómo se pone en el video

`python3 calzar-voz.py voz.json --escribir` lee los tiempos de cada palabra
(`voz/bloque-N-x.palabras.json`), corta cada toma solo en los silencios entre
frases, deja 0,45 s entre una frase y la siguiente, lleva cada toma a −20 LUFS
y ajusta la duración de cada escena a su frase (con el corte en el golpe de la
música). No acelera ni corta nada dentro de una frase.

## Bloque 1

```
[confident] Te llegué por menos de cinco centavos. Quédate, te enseño a hacerlo sin gurús, y sin comerte diez cursos carísimos.
```

## Bloque 2

```
[confident] Lo logré en Miami, una de las ciudades más competitivas. Yudito Ads, cinco años de experiencia. Yudito encuentra a quien sí te compra.
```

## Bloque 3

```
[confident] Y no es lo más loco. Tú solo, en cuatro pasos.
```

## Bloque 4

```
[confident] Uno, entras a la app. Dos, conectas tu Facebook. Tres, algo nuevo, o un post que ya tienes.
```

## Bloque 5

```
[confident] Cuatro, tu presupuesto, y tú decides cuánto. Listo. Tu anuncio ya está en Meta.
```

## Bloque 6

```
[confident] Y casi nadie te lo dice. Yudito sí te lo dice. Consejos que funcionan, y vigila tus anuncios por ti.
```

## Bloque 7

```
[confident] Cuarenta dólares al mes. Mucho menos de lo que le pagarías a una compañía que maneja tus anuncios. Aquí lo haces tú. Si llegaste aquí, pruébalo gratis. Catorce días. ¿Necesitas ayuda? Escríbeme.
```

## Dónde quedó cada frase

| Escena | La voz entra | Frase |
| --- | --- | --- |
| 0:00,0 – 0:02,4 | 0:00,1 | Te llegué por menos de cinco centavos. |
| 0:02,4 – 0:05,4 | 0:02,8 | Quédate, te enseño a hacerlo sin gurús, |
| 0:05,4 – 0:07,8 | 0:05,5 | y sin comerte diez cursos carísimos. |
| 0:07,8 – 0:12,0 | 0:08,2 | Lo logré en Miami, una de las ciudades más competitivas. |
| 0:12,0 – 0:15,0 | 0:12,2 | Yudito Ads, cinco años de experiencia. |
| 0:15,0 – 0:18,0 | 0:15,3 | Yudito encuentra a quien sí te compra. |
| 0:18,0 – 0:19,8 | 0:18,2 | Y no es lo más loco. |
| 0:19,8 – 0:22,2 | 0:19,9 | Tú solo, en cuatro pasos. |
| 0:22,2 – 0:24,0 | 0:22,3 | Uno, entras a la app. |
| 0:24,0 – 0:26,4 | 0:24,4 | Dos, conectas tu Facebook. |
| 0:26,4 – 0:30,0 | 0:26,7 | Tres, algo nuevo, o un post que ya tienes. |
| 0:30,0 – 0:33,6 | 0:30,2 | Cuatro, tu presupuesto, y tú decides cuánto. |
| 0:33,6 – 0:36,6 | 0:33,8 | Listo. Tu anuncio ya está en Meta. |
| 0:36,6 – 0:38,4 | 0:36,6 | Y casi nadie te lo dice. |
| 0:38,4 – 0:44,1 | 0:38,8 | Yudito sí te lo dice. |
| | 0:40,7 | Consejos que funcionan, y vigila tus anuncios por ti. |
| 0:44,1 – 0:51,9 | 0:44,4 | Cuarenta dólares al mes. |
| | 0:46,2 | Mucho menos de lo que le pagarías a una compañía que maneja tus anuncios. |
| | 0:50,4 | Aquí lo haces tú. |
| 0:51,9 – 1:01,2 | 0:52,2 | Si llegaste aquí, pruébalo gratis. |
| | 0:54,6 | Catorce días. |
| | 0:56,0 | ¿Necesitas ayuda? Escríbeme. |
