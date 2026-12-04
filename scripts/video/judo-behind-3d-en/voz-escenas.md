# Voz por escenas: Behind the screen 3D (v2)

Voz «Junior English» de ElevenLabs, modelo eleven_v4. Un clip por escena, cada
uno con su emoción (las etiquetas entre corchetes no se leen en voz alta), dos
tomas por clip. Se eligió la toma que Whisper confirma palabra por palabra y
que cabe en su escena.

| # | Entra | Escena | Lo que dice (con su emoción) | Toma | Dura |
| --- | --- | --- | --- | --- | --- |
| 1 | 0:00.3 | La cantera: el obrero encuentra oro | [proud] Everyone knows Latinos work hard, [determined] and we always go for the best result. | b | 5.0 s |
| 2 | 0:05.5 | El cuarto: Junior en su escritorio | [thoughtful] But few people talk about the Latinos [warmly] who work in tech. | b | 3.8 s |
| 3 | 0:09.6 | Junior saluda | [warmly] My name is Junior. [proud] I'm from Venezuela, and I'm the director of Judo Marketing. | b | 5.0 s |
| 4 | 0:14.9 | El dojo: el pequeño proyecta al grande | [curious] Why Judo? [confident] In judo, the biggest fighter doesn't win. [knowingly] The one who turns the opponent's momentum to their advantage does. | b | 7.7 s |
| 5 | 0:22.9 | Las tiendas, el gigante y los engranajes | [inspired] Judo Marketing was born from that philosophy: [determined] we help small and medium businesses compete against giants, using technology, artificial intelligence, and strategy as leverage. | b | 10.8 s |
| 6 | 0:34.9 | El ajedrez: el peón no choca con el rey | [calm] [confident] We don't try to stop the big players head-on. | b | 2.4 s |
| 7 | 0:38.1 | El peón se corona reina | [excited] We build strategies so your business has less friction, more agility, and can scale its online presence. | b | 6.0 s |
| 8 | 0:45.0 | El diagnóstico de $99 | [excited] For just $99, [sincere] I'll evaluate your business and its online presence. | b | 5.1 s |
| 9 | 0:50.9 | Las manos arman el negocio desde cero | [reassuring] If you don't have anything yet, [warmly] we build it from scratch, based on what you need. | a | 4.5 s |
| 10 | 0:56.1 | La escalera que crece, el plan y las monedas | [optimistic] We can create a strategy to position your business where it really belongs, [sincere] with a clear plan and an honest budget. | a | 6.6 s |
| 11 | 1:03.3 | El chat y los engranajes nuevos | [friendly] Just tell me what your business needs, [confident] and I'll propose simple, practical solutions focused on growth. | b | 5.6 s |
| 12 | 1:10.1 | La entrega, la suscripción y las insignias | [sincere] Our services run on a monthly subscription, so we don't disappear after we deliver the project. [reassuring] Security, maintenance, updates, and fixes are on us. | b | 9.6 s |
| 13 | 1:21.7 | Caminan juntos hacia el atardecer | [heartfelt] [warmly] We want to grow with you, because your prosperity is ours too. | b | 4.2 s |

Lo que se ve va con su palabra: las fichas «Less friction», «More agility» y
«Scale»; los engranajes TECH, AI y STRATEGY; las palomitas del plan
(Strategy, Position, Budget) y la lluvia de monedas en «honest budget»; y las
insignias de seguridad, mantenimiento, actualizaciones y arreglos.

Para cambiar una frase: se genera solo ese clip otra vez (con su emoción), se
pone en `voz-v4.py` y se corre `python3 voz-v4.py && python3 subtitulos.py
--transcribir && python3 mezcla.py`.
