# Dirección de arte para video 3D (estilo juguete)

La guía que Vendito se da a sí mismo antes de hacer un video 3D, armada con lo
que usan los estudios y la gente que hace este estilo (Blender Studio, Aardman,
Pixar RenderMan, las guías de prompts de video con IA y los ejemplos de
three.js). Se aplicó en «Behind the screen 3D» el 2 dic 2026, después de que
Junior pidió la cámara más lejos, menos brillo y ambientes más llenos.

## La instrucción (el «prompt» que me doy)

> Stylized 3D, toy diorama, tabletop miniature. Chibi characters (head about a
> third of the body), matte soft clay with a warm velvet sheen, rounded
> bevelled edges, handmade feel. Soft global light: one warm key that casts
> soft shadows, a cool sky fill and a cool rim only to separate the
> character. Brand purple as the accent on hero objects, warm neutrals
> around it. High-angle miniature view, 35 to 50 mm, tilt-shift feel.
> Every set dressed for the lens: props in clusters, practical lights,
> background silhouettes in the fog colour. Slow motivated moves: push-in on
> a reveal, crane on a rise, follow on a throw. Anticipation, overshoot and
> settle, loose parts lag. No harsh bloom, no lens flare, no blown
> highlights, no glossy CGI plastic, no photoreal skin.

## Cómo se traduce en el código

| Qué | Valor que se usa | Dónde |
| --- | --- | --- |
| Tono | `NeutralToneMapping`, exposición 0.86: el morado #7B2DFF sale igual y el naranja no se vuelve amarillo (ACES lo hacía) | `hf/assets/js/main.js` |
| Brillo (bloom) | Umbral 1.25, fuerza 0.3 × la de cada escena: solo brilla lo que emite luz (pantallas, sol, logo, $99) | `main.js` |
| Luz | Una luz principal cálida con sombra suave; relleno de cielo frío; contraluz frío. 2:1 en escenas alegres, 4:1 en el cuarto de noche | `stage()` en `kit.js` |
| Piel | Arcilla mate (rugosidad 0.62) con brillo aterciopelado cálido (`sheen` 0.4) | `toy()` en `kit.js` |
| Plástico y metal | Arcilla 0.6 a 0.85; juguete 0.3 a 0.45; brillo solo en lo importante (monedas, $99, oro) | `mat()` |
| Cámara | En vertical el FOV de three.js es vertical: el horizontal es solo el 58%. Planos abiertos con 50 a 55°; el personaje ocupa del 25 al 40% del alto. Se aleja con el `dolly` de cada escena | `escenas.js` |
| Miniatura | Desenfoque suave arriba y abajo (`HorizontalTiltShiftShader` y `VerticalTiltShiftShader`), nítido en el centro | `main.js` |
| Ambiente | Utilería en grupos de 3 a 5 donde mira la cámara, luces prácticas (faroles, lámparas, guirnaldas), fondo en el color de la niebla | `ambientes.js` |
| Movimiento | Siempre con curva; anticipación antes de golpear, lanzar o cargar; al aparecer pasa de 0 a 1.1 y vuelve a 1; parpadeo cada 3 a 5 s; nunca los dos brazos iguales | escenas |
| Ritmo | Cada 2 a 4 s pasa algo nuevo en cuadro; cortes con acción o por forma (el brillo del oro pasa a la tecla dorada) | `CORTES` en `escenas.js` |
| Textos | Subtítulos en la banda de 1096 a 1248 px, dentro de la zona segura | `index.html` |

## Lo que no se hace

- Brillo en caras, ropa o paredes: si brilla algo que no emite luz, se baja
  la luz, no se sube el bloom.
- Un ambiente vacío detrás del personaje.
- La cámara pegada al personaje salvo en un remate (uno de cada cinco planos
  como mucho).
- Pantallas de producto inclinadas en 3D sin necesidad.

## Fuentes

- Blender Studio, *Wing It!*: studio.blender.org/blog/wing-it-from-concept-to-render
- Proporciones de luz: studiobinder.com/blog/lighting-ratios
- Bloom solo en emisivos: donmccurdy.com/2024/04/27/emission-and-bloom
- Tonos en three.js: discourse.threejs.org/t/tone-mapping-overview/75204
- Estilo plastilina: lumalabs.ai/news/3d-claymation-ai-prompts
- Miniatura y tilt-shift: en.wikipedia.org/wiki/Miniature_faking
- Pausas con vida: animationmentor.com/blog/why-all-animators-need-to-master-the-moving-hold
- Ritmo en anuncios cortos: ads.tiktok.com/help/article/creative-best-practices

Los números de rugosidad y de cuánto ocupa el personaje en el cuadro son
convenciones de la práctica, no salen de un estudio: se comprueban mirando los
cuadros.
