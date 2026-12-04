# Voz por escenas: Behind the screen 3D (informativa, 4 dic 2026)

Voz «Junior English» de ElevenLabs, modelo eleven_v4. Desde el 4 dic la voz es
informativa (Junior: «quita tanta emoción»): todos los clips llevan la misma
indicación, `[calm, clear, informative tone]`, y ninguna etiqueta de emoción. Un
clip por escena, dos tomas; se eligió la que cabe en su escena. Todos van a la
misma sonoridad (-24.5 LUFS antes de la mezcla).

| # | Entra | Escena | Lo que dice | Toma | Dura |
| --- | --- | --- | --- | --- | --- |
| 1 | 0:00.3 | La cantera: el obrero encuentra oro | Everyone knows Latinos work hard, and we always go for the best result. | b | 5.0 s |
| 2 | 0:05.5 | El cuarto: Junior en su escritorio | But few people talk about the Latinos who work in tech. | b | 3.5 s |
| 3 | 0:09.6 | Junior saluda | My name is Junior. I'm from Venezuela, and I'm the director of Judo Marketing. | a | 5.0 s |
| 4 | 0:14.9 | El dojo: el pequeño proyecta al grande | Why Judo? In judo, the biggest fighter doesn't win. The one who turns the opponent's momentum to their advantage does. | b | 7.7 s |
| 5 | 0:22.9 | Las tiendas, el gigante y los engranajes | Judo Marketing was born from that philosophy: we help small and medium businesses compete against giants, using technology, artificial intelligence, and strategy as leverage. | a | 10.5 s |
| 6 | 0:34.9 | El ajedrez: el peón no choca con el rey | We don't try to stop the big players head-on. | b | 2.7 s |
| 7 | 0:38.1 | El peón se corona reina | We build strategies so your business has less friction, more agility, and can scale its online presence. | b | 6.3 s |
| 8 | 0:45.0 | El diagnóstico de $99: hoy, meta, estrategia, plan mensual | For just $99, I'll evaluate where your business is today, and where it should be. That's your strategy. And inside that strategy is our monthly plan, with or without a paid ads budget, to help your business scale. | a | 13.1 s |
| 9 | 0:58.9 | El cliente recibe las piezas y arma su negocio | If you don't have anything yet, we build it from scratch, based on what you need. | b | 4.6 s |
| 10 | 1:04.1 | Los escalones, el plan y las monedas | We can create a strategy to position your business where it really belongs, with a clear plan and an honest budget. | b | 6.6 s |
| 11 | 1:11.3 | Engranajes dañados que reparan los nuevos | Just tell me what your business needs, and I'll propose simple, practical solutions focused on growth. | b | 5.6 s |
| 12 | 1:18.1 | La entrega, la suscripción y las insignias | Our services run on a monthly subscription, so we don't disappear after we deliver the project. Security, maintenance, updates, and fixes are on us. | a | 9.4 s |
| 13 | 1:29.7 | Caminan juntos hacia el atardecer | We want to grow with you, because your prosperity is ours too. | b | 4.3 s |

Para cambiar una frase: se genera solo ese clip otra vez con la misma
indicación, se pone en `voz-v4.py` (carpeta `voz-inf/`) y se corre
`python3 voz-v4.py && python3 subtitulos.py --transcribir && python3 mezcla.py`.
