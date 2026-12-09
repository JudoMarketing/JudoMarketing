# Voz por escenas: Delivery Rush Florida 3D (9 dic 2026)

Voz «Junior v2» de ElevenLabs (eleven_v4, español, `[calm]`), un clip por escena, dos tomas; se eligió la que dice bien el texto (revisado con Whisper). Sin dos puntos en lo que lee la voz y los números en letras. Todos a -24 LUFS antes de la mezcla (`voz.py`).

| # | Entra | Escena | Lo que dice | Toma |
| --- | --- | --- | --- | --- |
| 1 | 0:00.3 | Calle de Miami: la clienta sale con la caja y el reloj | ¿Necesitas enviar algo hoy en Miami? | a |
| 2 | 0:03.6 | Ocean Drive: moto, auto y van | Delivery Rush Florida. Mensajería urgente en moto, auto y van. | a |
| 3 | 0:09.2 | La clienta clava «Tu oferta» | Así funciona. Tú pones tu oferta. | b |
| 4 | 0:12.8 | Mapa: tráfico, tiempo, distancia; acepta o contraoferta | Nuestros conductores evalúan el tráfico, el tiempo y la distancia, y aceptan tu precio o te hacen una contraoferta. | a |
| 5 | 0:21.3 | El conductor baja el visor y arranca | Así tienes un conductor motivado, listo para cumplir la misión. | a |
| 6 | 0:26.4 | Efectivo al recoger; tarjeta y candado | Trabajamos con confianza. Pagas en efectivo al momento de la recogida, o con tarjeta solo cuando ya acordaste el precio con tu conductor. | b |
| 7 | 0:35.9 | Chat directo, el muro baja | Hablas directo con tu conductor, sin intermediarios. | b |
| 8 | 0:40.2 | Barrio local y la torre que cierra | Y lo mejor, somos un negocio local. Tu dinero se queda en nuestra comunidad, no en los bolsillos de grandes corporaciones. | b |
| 9 | 0:48.9 | 85 % y frasco de propinas | ¿Eres conductor? Te quedas con el ochenta y cinco por ciento de la tarifa de cada viaje, y el cien por ciento de tus propinas. | a |
| 10 | 0:57.5 | Elige su entrega; el reloj es suyo | Tú eliges tus entregas, y tu tiempo te pertenece. | b |
| 11 | 1:02.1 | Dos caminos: enviar o ganar | ¿Buscas una nueva forma de entregar tus paquetes? ¿O una nueva forma de ganar dinero, donde tu tiempo se paga, y no se explota? | b |
| 12 | 1:12.0 | Local de Delivery Rush: botones y web | Regístrate como cliente, o aplica como conductor, en delivery rush florida punto com. | b |
| 13 | 1:19.0 | Cierre: logo y lema | Delivery Rush Florida. Tú ofreces, ellos deciden. | a |

Para cambiar una frase: se genera solo ese clip con la misma indicación, se pone en `voz-palabras-eleven.json` (toma y tiempos por palabra) y se corre `python3 voz.py && python3 subtitulos.py && python3 mezcla.py`; después se corren a su palabra los momentos de las escenas.
