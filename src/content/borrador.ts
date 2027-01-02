import { PLAN_CITAS, PRECIO_DIAGNOSTICO, usd } from "@/lib/pricing";

/**
 * Las listas cerradas del formulario: el servidor (/api/borrador) solo acepta
 * estos valores. Los ids de NECESIDADES_BORRADOR son los del intake de siempre.
 */
export const RUBROS_BORRADOR = ["barberia", "belleza", "comida", "tienda", "salud", "domicilio", "otro"] as const;
export const PAISES_BORRADOR = ["us", "ve", "co", "otro"] as const;
export const NECESIDADES_BORRADOR = ["citas", "tienda", "catalogo", "delivery", "cotizador"] as const;
export const PALETAS_BORRADOR = ["noche", "azul", "rosa", "verde", "calido", "morado", "logo", "libre"] as const;
/**
 * La promoción del video «¿Te consiguen?», para Venezuela, Colombia y Estados
 * Unidos (Junior, 2 ene 2027; hasta ese día era solo «ve-co»). La página no
 * dice el precio. Los enlaces viejos con ?promo=ve-co siguen sirviendo.
 */
export const PROMO_BORRADOR = "ve-co-us";
export const esPromoBorrador = (v: unknown) => v === PROMO_BORRADOR || v === "ve-co";

export type Rubro = (typeof RUBROS_BORRADOR)[number];
export type Pais = (typeof PAISES_BORRADOR)[number];
export type Necesidad = (typeof NECESIDADES_BORRADOR)[number];
export type Paleta = (typeof PALETAS_BORRADOR)[number];

/** Lo que cambia según el negocio: títulos, preguntas, frases y ejemplo. */
type TextosRubro = {
  nombre: string;
  /** «tu barbería»: entra en los títulos de los pasos 2 y 4. */
  tuyo: string;
  /** La línea bajo el nombre en la muestra. Describe, no promete. */
  linea: string;
  /** Preguntas que guían; al tocarlas, su frase se escribe en el cuadro. */
  guia: { pregunta: string; frase: string }[];
  ejemplo: string;
  /** Lo que más le suele servir a ese negocio (sale con la etiqueta «Sugerido»). */
  sugerida: Necesidad;
};

/**
 * Borrador gratis (Junior, 21 de diciembre de 2026): el camino de quien no
 * tiene website (src/content/caminos.ts). Un formulario corto, sin pago y sin
 * tarjeta; se guarda en el formulario de arranque de siempre (client_intake,
 * pestaña Formularios del portal) y a Junior le llega un correo. Sin texto al
 * teléfono: los textos son solo para pagos (docs/COBROS.md).
 *
 * Diccionario tipado (el inglés define la forma). Sin rayas largas. No se
 * promete plazo de entrega: Junior no lo fijó.
 *
 * 27 de diciembre de 2026 (Junior: «más interesante de llenar, imágenes de
 * vectores, mejor barra de progreso, adáptalo para teléfono y dale mejores
 * prompts a la gente»): cinco pasos con una muestra de la página que se arma en
 * vivo. En «Cuéntanos» no hay un cuadro vacío: preguntas según el negocio,
 * frases que se tocan y se escriben solas, y un ejemplo de buena respuesta.
 */

const en = {
  meta: {
    title: "Free Website Draft for Your Business | Judo Marketing",
    description: `No website yet? Tell us about your business and we'll email you a free draft of your website. No payment and no card. In English and Spanish.`,
  },
  pagina: {
    kicker: "Free draft",
    titulo: "Your website draft, free",
    intro: "For businesses that don't have a website yet. Tell us about your business in 2 minutes and we'll prepare a draft of your website and email it to you.",
    confianza: ["No payment", "No card", "No commitment"],
    comoTitulo: "What happens next",
    pasos: [
      "You answer five short steps.",
      "We prepare a draft of your website with what you tell us.",
      "We email it to you, and you decide if you want to go ahead.",
    ],
    otros: "Already have a website?",
    otrosDiag: `Get the ${usd(PRECIO_DIAGNOSTICO)} diagnostic`,
    otrosCitas: `Only need bookings? Booking page for ${usd(PLAN_CITAS.mensual)}/month`,
  },
  form: {
    pasos: ["Type", "Business", "Website", "Details", "Contact"],
    avance: "Your progress",
    pasoDe: (n: number, total: number) => `Step ${n} of ${total}`,
    falta: { mucho: "About 2 minutes left", medio: "About 1 minute left", poco: "Less than 1 minute left", nada: "Ready to send" },
    irAlPaso: (nombre: string) => `Go to ${nombre}`,
    atras: "Back",
    siguiente: ["Next: your business", "Next: your website", "Next: the details", "Next: your contact"],
    volverRepaso: "Save and go back to the review",
    opcional: "optional",
    promo: "You came from the video: promotion for the United States, Venezuela and Colombia",
    pago: "Payment methods in your country:",
    pagoEnlace: "contact us on WhatsApp",
    pagoMensaje: "Hi, I come from the Judo Marketing video. What payment methods do you take in my country?",
    promoFuera: "The promotion from the video is for the United States, Venezuela and Colombia. You can still ask for your free draft.",

    rubroTitulo: "What kind of business do you have?",
    rubroAyuda: "Tap the closest one. The sample of your website changes with your answers.",
    otroTipo: "What kind of business is it?",
    otroTipoEjemplo: "For example: photography, dance school",
    rubros: {
      barberia: {
        nombre: "Barbershop",
        tuyo: "your barbershop",
        linea: "Haircuts and beards",
        guia: [
          { pregunta: "What do people ask you for the most?", frase: "What people ask me for the most is " },
          { pregunta: "Which days and hours do you work?", frase: "I work these days and hours: " },
          { pregunta: "Why do your clients come back?", frase: "My clients come back because " },
          { pregunta: "How much is a haircut?", frase: "A haircut with me costs " },
        ],
        ejemplo: "I do fades, beards and kids' cuts. I work by appointment, Tuesday to Saturday, 10 to 7. My clients come back because they don't wait and I always cut their hair myself. Haircut and beard, $35.",
        sugerida: "citas",
      },
      belleza: {
        nombre: "Nails and beauty",
        tuyo: "your business",
        linea: "Nails and beauty",
        guia: [
          { pregunta: "Which services do you offer?", frase: "My services are " },
          { pregunta: "What style do your clients like?", frase: "The style my clients like the most is " },
          { pregunta: "Where do you see your clients?", frase: "I see my clients at " },
          { pregunta: "Why do they choose you?", frase: "My clients choose me because " },
        ],
        ejemplo: "I do acrylics, gel polish and pedicures. What people ask me for the most is hand-painted designs. I work in my own salon, by appointment, Monday to Saturday. I use new files with every client and they notice.",
        sugerida: "citas",
      },
      comida: {
        nombre: "Food",
        tuyo: "your food business",
        linea: "Made to order",
        guia: [
          { pregunta: "Which dish are you known for?", frase: "The dish I'm known for is " },
          { pregunta: "Which days and hours do you open?", frase: "We open these days and hours: " },
          { pregunta: "How do people order today?", frase: "To order, people " },
          { pregunta: "Do you deliver? Where?", frase: "We deliver to " },
        ],
        ejemplo: "We sell beef and chicken skewers with homemade sauces. The best seller is the mixed one. We open Thursday to Sunday, 6 to 11 at night. People order on WhatsApp and pick up, and we deliver nearby.",
        sugerida: "delivery",
      },
      tienda: {
        nombre: "Store",
        tuyo: "your store",
        linea: "Shop with us",
        guia: [
          { pregunta: "What do you sell?", frase: "I sell " },
          { pregunta: "What sells the most?", frase: "What sells the most is " },
          { pregunta: "How do people buy from you today?", frase: "Today people buy from me through " },
          { pregunta: "Do you ship? Where?", frase: "I ship to " },
        ],
        ejemplo: "I sell women's clothes, sizes S to 2XL. Dresses sell the most. Today people write to me on Instagram and I send photos one by one. I have a small shop and I ship. I get new pieces every two weeks.",
        sugerida: "tienda",
      },
      salud: {
        nombre: "Health or dental",
        tuyo: "your practice",
        linea: "Care by appointment",
        guia: [
          { pregunta: "Which treatments do you offer?", frase: "The treatments I offer are " },
          { pregunta: "Who do you see: children, adults, families?", frase: "I see " },
          { pregunta: "What are your hours?", frase: "Our hours are " },
          { pregunta: "Why do your patients trust you?", frase: "My patients trust me because " },
        ],
        ejemplo: "We are a family dental office. We do cleanings, fillings, braces and implants, for children and adults. Monday to Friday, 9 to 6. We explain each treatment and its price before we start. We speak Spanish and English.",
        sugerida: "citas",
      },
      domicilio: {
        nombre: "Home services",
        tuyo: "your business",
        linea: "We come to you",
        guia: [
          { pregunta: "What work do you do?", frase: "The work I do is " },
          { pregunta: "Which areas do you cover?", frase: "I cover these areas: " },
          { pregunta: "How long have you been doing it?", frase: "I've been doing this for " },
          { pregunta: "Why do people hire you?", frase: "People hire me because " },
        ],
        ejemplo: "I repair and install air conditioners in homes and small shops. I cover the whole city and nearby towns. I've been doing this for 12 years. I send the price in writing before I start and I leave the place clean.",
        sugerida: "cotizador",
      },
      otro: {
        nombre: "Another business",
        tuyo: "your business",
        linea: "Here to help you",
        guia: [
          { pregunta: "What do you offer?", frase: "We offer " },
          { pregunta: "Who are your clients?", frase: "Our clients are " },
          { pregunta: "How do people hire you or buy from you today?", frase: "Today people find us through " },
          { pregunta: "What makes you different?", frase: "What makes us different is " },
        ],
        ejemplo: "I take photos at weddings and birthdays. My clients are families who want natural photos, not poses. Today they find me through friends. I deliver an online album and I always bring a second camera.",
        sugerida: "catalogo",
      },
    } as Record<Rubro, TextosRubro>,

    negocioTitulo: (tuyo: string) => `What is ${tuyo} called?`,
    negocioAyuda: "Write it the way you want your clients to read it.",
    negocio: "Business name",
    negocioEjemplo: "The name on your sign or your Instagram",
    pais: "Country",
    paises: { us: "United States", ve: "Venezuela", co: "Colombia", otro: "Another" } as Record<Pais, string>,
    otroPais: "Which country?",
    ciudad: "City",
    ciudadEjemplo: { us: "Miami, Florida", ve: "Maracaibo, Zulia", co: "Medellín, Antioquia", otro: "Your city" } as Record<Pais, string>,

    quiereTitulo: "What should your website do?",
    quiereAyuda: "Choose everything that helps you. Not sure? Keep going and we'll help you decide.",
    sugerido: "Suggested",
    necesidades: [
      { id: "citas", texto: "Take bookings", nota: "People pick a day and time on their own." },
      { id: "tienda", texto: "Sell products", nota: "Photos, prices and a cart to pay." },
      { id: "catalogo", texto: "Show my services", nota: "What you do, with photos and prices." },
      { id: "delivery", texto: "Take orders", nota: "For pickup or delivery." },
      { id: "cotizador", texto: "Get quote requests", nota: "They tell you what they need and you send the price." },
    ] as { id: Necesidad; texto: string; nota: string }[],

    cuentaTitulo: (tuyo: string) => `Tell us about ${tuyo}`,
    cuentaAyuda: "Two or three sentences are enough. Write the way you'd talk to a client.",
    cuentaCampo: "Your story, in your words",
    frasesAyuda: "Tap a question and finish the sentence:",
    ejemploTitulo: "See an example of a good answer",
    ejemploNota: "It's only an example. Tell us yours.",
    largo: { nada: "Even one sentence helps us.", poco: "Good start. One more sentence and we have something to work with.", bien: "That's good material for your draft." },
    saludNota: "Please don't write any patient information here.",
    redes: "Your Instagram or Facebook",
    redesEjemplo: "@yourbusiness or the link",
    redesAyuda: "That's where we look at your photos.",
    estilo: "Which colors feel like you?",
    estiloAyuda: "The sample changes when you tap one.",
    paletas: {
      noche: "Black and gold",
      azul: "Blue and white",
      rosa: "Soft pink",
      verde: "Natural green",
      calido: "Red and cream",
      morado: "Purple",
      logo: "The ones in my logo",
      libre: "You choose for me",
    } as Record<Paleta, string>,

    contactoTitulo: "Where do we send your draft?",
    contactoAyuda: "No payment and no card. Only what we need to send it to you.",
    nombre: "Your name",
    correo: "Your email",
    correoAyuda: "Your draft arrives here.",
    telefono: "Phone or WhatsApp",
    repaso: "What you told us",
    cambiar: "Change",
    cambiarQue: (que: string) => `Change ${que}`,
    repasoVacio: "Not yet",
    repasoFilas: { negocio: "Business", hace: "It should", cuenta: "Your story", estilo: "Colors" },

    errores: {
      rubro: "Choose one card to continue.",
      otroTipo: "Write what kind of business it is.",
      negocio: "Write the name of your business.",
      nombre: "Write your name.",
      correoVacio: "Write your email: your draft arrives there.",
      correoMal: "Check your email: something is missing, like the @ or .com.",
    },
    enviar: "Get my free draft",
    enviando: "Sending…",
    error: "We couldn't send it right now. Your answers are still here. Try again in a minute, or message us on WhatsApp.",
    errorTope: "We got several requests from your connection. Your answers are still here. Try again in 10 minutes, or message us on WhatsApp.",
    whatsapp: "Message us on WhatsApp",
    listoTitulo: "Got it!",
    listoTexto: (correo: string) => `We'll prepare your draft and email it to ${correo}. If you don't see it, check spam.`,
    listoMuestra: "This was the sample. Your draft is made by us, with what you told us.",
    privacidad: "We only use your details to prepare your draft and write to you about it.",
  },
  vista: {
    titulo: "This is how your website is coming together",
    etiqueta: "Sample",
    nota: "It's a sample, not your final draft.",
    completa: "See it all",
    menos: "See less",
    negocio: "Your business",
    de: (negocio: string) => `Sample website for ${negocio}`,
    accion: { citas: "Book now", tienda: "Shop now", catalogo: "See services", delivery: "Order now", cotizador: "Get a quote", nada: "Contact us" },
    menu: { citas: "Bookings", tienda: "Shop", catalogo: "Services", delivery: "Orders", cotizador: "Quotes" },
    seccion: { citas: "Pick your day and time", tienda: "Our products", catalogo: "Our services", delivery: "Your order, step by step", cotizador: "Tell us what you need" },
    dias: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    pedido: ["Received", "On the way", "Delivered"],
    sobre: "About us",
    vacio: "Your sections go here",
  },
};

export type DictBorrador = typeof en;

const es: DictBorrador = {
  meta: {
    title: "Borrador Gratis de tu Página Web | Judo Marketing",
    description: "¿No tienes página web? Cuéntanos de tu negocio y te mandamos por correo un borrador gratis de tu página. Sin pago y sin tarjeta, en español o en inglés.",
  },
  pagina: {
    kicker: "Borrador gratis",
    titulo: "El borrador de tu página web, gratis",
    intro: "Para negocios que todavía no tienen página web. Cuéntanos de tu negocio en 2 minutos y te preparamos un borrador de tu página web y te lo mandamos por correo.",
    confianza: ["Sin pago", "Sin tarjeta", "Sin compromiso"],
    comoTitulo: "Qué pasa después",
    pasos: [
      "Respondes cinco pasos cortos.",
      "Preparamos un borrador de tu página web con lo que nos cuentes.",
      "Te lo mandamos por correo y tú decides si seguimos.",
    ],
    otros: "¿Ya tienes página web?",
    otrosDiag: `Pide el diagnóstico de ${usd(PRECIO_DIAGNOSTICO)}`,
    otrosCitas: `¿Solo necesitas citas? Página de citas por ${usd(PLAN_CITAS.mensual)}/mes`,
  },
  form: {
    pasos: ["Rubro", "Negocio", "Página", "Detalles", "Contacto"],
    avance: "Tu avance",
    pasoDe: (n, total) => `Paso ${n} de ${total}`,
    falta: { mucho: "Faltan unos 2 minutos", medio: "Falta cerca de 1 minuto", poco: "Falta menos de 1 minuto", nada: "Listo para enviar" },
    irAlPaso: (nombre) => `Ir a ${nombre}`,
    atras: "Atrás",
    siguiente: ["Siguiente: tu negocio", "Siguiente: tu página", "Siguiente: los detalles", "Siguiente: tu contacto"],
    volverRepaso: "Guardar y volver al repaso",
    opcional: "opcional",
    promo: "Vienes del video: promoción para Venezuela, Colombia y Estados Unidos",
    pago: "Métodos de pago en tu país:",
    pagoEnlace: "contáctanos por WhatsApp",
    pagoMensaje: "Hola, vengo del video de Judo Marketing. ¿Qué métodos de pago tienen para mi país?",
    promoFuera: "La promoción del video es para Venezuela, Colombia y Estados Unidos. Igual puedes pedir tu borrador gratis.",

    rubroTitulo: "¿Qué tipo de negocio tienes?",
    rubroAyuda: "Toca el que más se parezca. La muestra de tu página cambia con lo que respondes.",
    otroTipo: "¿Qué tipo de negocio es?",
    otroTipoEjemplo: "Por ejemplo: fotografía, academia de baile",
    rubros: {
      barberia: {
        nombre: "Barbería",
        tuyo: "tu barbería",
        linea: "Cortes y barba",
        guia: [
          { pregunta: "¿Qué es lo que más te piden?", frase: "Lo que más me piden es " },
          { pregunta: "¿Qué días y a qué hora atiendes?", frase: "Atiendo estos días y horas: " },
          { pregunta: "¿Por qué vuelven tus clientes?", frase: "Mis clientes vuelven porque " },
          { pregunta: "¿Cuánto cuesta un corte?", frase: "El corte conmigo cuesta " },
        ],
        ejemplo: "Hago degradados, barba y cortes de niño. Atiendo con cita, de martes a sábado, de 10 a 7. Mis clientes vuelven porque no esperan y siempre los atiendo yo. Corte con barba, 15 dólares.",
        sugerida: "citas",
      },
      belleza: {
        nombre: "Uñas y belleza",
        tuyo: "tu negocio",
        linea: "Uñas y belleza",
        guia: [
          { pregunta: "¿Qué servicios ofreces?", frase: "Mis servicios son " },
          { pregunta: "¿Qué estilo les gusta a tus clientas?", frase: "El estilo que más me piden es " },
          { pregunta: "¿Dónde atiendes?", frase: "Atiendo en " },
          { pregunta: "¿Por qué te escogen?", frase: "Mis clientas me escogen porque " },
        ],
        ejemplo: "Hago acrílicas, semipermanente y pedicura. Lo que más me piden son los diseños pintados a mano. Atiendo con cita en mi propio local, de lunes a sábado. Uso limas nuevas con cada clienta y eso lo notan.",
        sugerida: "citas",
      },
      comida: {
        nombre: "Comida",
        tuyo: "tu negocio de comida",
        linea: "Preparado al momento",
        guia: [
          { pregunta: "¿Por cuál plato te conocen?", frase: "El plato por el que me conocen es " },
          { pregunta: "¿Qué días y a qué hora abres?", frase: "Abrimos estos días y horas: " },
          { pregunta: "¿Cómo te piden hoy?", frase: "Para pedir, la gente " },
          { pregunta: "¿Haces entregas? ¿Hasta dónde?", frase: "Entregamos en " },
        ],
        ejemplo: "Vendemos pinchos de carne y de pollo con salsas hechas en casa. El que más sale es el mixto. Abrimos de jueves a domingo, de 6 a 11 de la noche. Nos piden por WhatsApp, pasan a buscar y también entregamos cerca.",
        sugerida: "delivery",
      },
      tienda: {
        nombre: "Tienda",
        tuyo: "tu tienda",
        linea: "Compra con nosotros",
        guia: [
          { pregunta: "¿Qué vendes?", frase: "Vendo " },
          { pregunta: "¿Qué es lo que más sale?", frase: "Lo que más sale es " },
          { pregunta: "¿Cómo te compran hoy?", frase: "Hoy me compran por " },
          { pregunta: "¿Haces envíos? ¿A dónde?", frase: "Hago envíos a " },
        ],
        ejemplo: "Vendo ropa de mujer, de la talla S a la 2XL. Lo que más sale son los vestidos. Hoy me escriben por Instagram y mando las fotos una por una. Tengo un local pequeño y hago envíos. Me llega ropa nueva cada dos semanas.",
        sugerida: "tienda",
      },
      salud: {
        nombre: "Salud o dental",
        tuyo: "tu consultorio",
        linea: "Atención con cita",
        guia: [
          { pregunta: "¿Qué tratamientos ofreces?", frase: "Los tratamientos que ofrezco son " },
          { pregunta: "¿A quién atiendes: niños, adultos, familias?", frase: "Atiendo a " },
          { pregunta: "¿Cuál es tu horario?", frase: "Nuestro horario es " },
          { pregunta: "¿Por qué confían en ti tus pacientes?", frase: "Mis pacientes confían en mí porque " },
        ],
        ejemplo: "Somos un consultorio dental familiar. Hacemos limpiezas, resinas, ortodoncia e implantes, para niños y adultos. De lunes a viernes, de 9 a 6. Explicamos cada tratamiento y su precio antes de empezar.",
        sugerida: "citas",
      },
      domicilio: {
        nombre: "Servicios a domicilio",
        tuyo: "tu negocio",
        linea: "Vamos a donde estés",
        guia: [
          { pregunta: "¿Qué trabajos haces?", frase: "Los trabajos que hago son " },
          { pregunta: "¿Qué zonas cubres?", frase: "Cubro estas zonas: " },
          { pregunta: "¿Cuánto tiempo llevas en esto?", frase: "Llevo en esto " },
          { pregunta: "¿Por qué te contratan?", frase: "Me contratan porque " },
        ],
        ejemplo: "Reparo e instalo aires acondicionados en casas y locales pequeños. Cubro toda la ciudad y los alrededores. Llevo 12 años en esto. Mando el precio por escrito antes de empezar y dejo todo limpio.",
        sugerida: "cotizador",
      },
      otro: {
        nombre: "Otro negocio",
        tuyo: "tu negocio",
        linea: "Estamos para ayudarte",
        guia: [
          { pregunta: "¿Qué ofreces?", frase: "Ofrecemos " },
          { pregunta: "¿Quiénes son tus clientes?", frase: "Nuestros clientes son " },
          { pregunta: "¿Cómo te encuentran hoy?", frase: "Hoy nos encuentran por " },
          { pregunta: "¿Qué te hace diferente?", frase: "Lo que nos hace diferentes es " },
        ],
        ejemplo: "Hago fotos de bodas y cumpleaños. Mis clientes son familias que quieren fotos naturales, sin poses. Hoy me encuentran por recomendación. Entrego un álbum en línea y siempre llevo una segunda cámara.",
        sugerida: "catalogo",
      },
    },

    negocioTitulo: (tuyo) => `¿Cómo se llama ${tuyo}?`,
    negocioAyuda: "Escríbelo como quieres que lo lean tus clientes.",
    negocio: "Nombre del negocio",
    negocioEjemplo: "El de tu letrero o tu Instagram",
    pais: "País",
    paises: { us: "Estados Unidos", ve: "Venezuela", co: "Colombia", otro: "Otro" },
    otroPais: "¿Cuál país?",
    ciudad: "Ciudad",
    ciudadEjemplo: { us: "Miami, Florida", ve: "Maracaibo, Zulia", co: "Medellín, Antioquia", otro: "Tu ciudad" },

    quiereTitulo: "¿Qué quieres que haga tu página?",
    quiereAyuda: "Elige todo lo que te sirva. ¿No sabes? Sigue y te ayudamos a decidir.",
    sugerido: "Sugerido",
    necesidades: [
      { id: "citas", texto: "Recibir citas", nota: "La gente elige el día y la hora por su cuenta." },
      { id: "tienda", texto: "Vender productos", nota: "Fotos, precios y un carrito para pagar." },
      { id: "catalogo", texto: "Mostrar mis servicios", nota: "Lo que haces, con fotos y precios." },
      { id: "delivery", texto: "Recibir pedidos", nota: "Para recoger o para entregar." },
      { id: "cotizador", texto: "Cotizar trabajos", nota: "Te cuentan qué necesitan y tú mandas el precio." },
    ],

    cuentaTitulo: (tuyo) => `Cuéntanos de ${tuyo}`,
    cuentaAyuda: "Dos o tres frases bastan. Escribe como le hablarías a un cliente.",
    cuentaCampo: "Tu negocio, en tus palabras",
    frasesAyuda: "Toca una pregunta y completa la frase:",
    ejemploTitulo: "Mira un ejemplo de buena respuesta",
    ejemploNota: "Es solo un ejemplo. Cuéntanos lo tuyo.",
    largo: { nada: "Una sola frase ya nos ayuda.", poco: "Buen comienzo. Con una frase más ya podemos trabajar.", bien: "Con esto ya hay buen material para tu borrador." },
    saludNota: "No escribas aquí datos de tus pacientes.",
    redes: "Tu Instagram o Facebook",
    redesEjemplo: "@tunegocio o el enlace",
    redesAyuda: "Ahí vemos tus fotos.",
    estilo: "¿Qué colores van contigo?",
    estiloAyuda: "La muestra cambia cuando tocas uno.",
    paletas: {
      noche: "Negro y dorado",
      azul: "Azul y blanco",
      rosa: "Rosa suave",
      verde: "Verde natural",
      calido: "Rojo y crema",
      morado: "Morado",
      logo: "Los de mi logo",
      libre: "Elijan ustedes",
    },

    contactoTitulo: "¿A dónde te mandamos el borrador?",
    contactoAyuda: "Sin pago y sin tarjeta. Solo lo que hace falta para mandártelo.",
    nombre: "Tu nombre",
    correo: "Tu correo",
    correoAyuda: "Aquí te llega el borrador.",
    telefono: "Teléfono o WhatsApp",
    repaso: "Lo que nos contaste",
    cambiar: "Cambiar",
    cambiarQue: (que) => `Cambiar ${que}`,
    repasoVacio: "Todavía no",
    repasoFilas: { negocio: "Negocio", hace: "Tu página", cuenta: "Tu historia", estilo: "Colores" },

    errores: {
      rubro: "Elige una tarjeta para seguir.",
      otroTipo: "Escribe qué tipo de negocio es.",
      negocio: "Escribe el nombre de tu negocio.",
      nombre: "Escribe tu nombre.",
      correoVacio: "Escribe tu correo: ahí te llega el borrador.",
      correoMal: "Revisa tu correo: le falta algo, como la @ o el .com.",
    },
    enviar: "Pedir mi borrador gratis",
    enviando: "Enviando…",
    error: "No se pudo enviar ahora. Tus respuestas siguen aquí. Prueba otra vez en un minuto o escríbenos por WhatsApp.",
    errorTope: "Nos llegaron varios pedidos desde tu conexión. Tus respuestas siguen aquí. Prueba otra vez en 10 minutos o escríbenos por WhatsApp.",
    whatsapp: "Escríbenos por WhatsApp",
    listoTitulo: "¡Listo!",
    listoTexto: (correo) => `Te preparamos el borrador y te lo mandamos a ${correo}. Si no lo ves, revisa el correo no deseado.`,
    listoMuestra: "Esta fue la muestra. Tu borrador lo hacemos nosotros, con lo que nos contaste.",
    privacidad: "Usamos tus datos solo para preparar tu borrador y escribirte sobre él.",
  },
  vista: {
    titulo: "Así va quedando tu página",
    etiqueta: "Muestra",
    nota: "Es una muestra, no tu borrador final.",
    completa: "Ver completa",
    menos: "Ver menos",
    negocio: "Tu negocio",
    de: (negocio) => `Muestra de la página de ${negocio}`,
    accion: { citas: "Reservar cita", tienda: "Ver la tienda", catalogo: "Ver servicios", delivery: "Hacer un pedido", cotizador: "Pedir precio", nada: "Escríbenos" },
    menu: { citas: "Citas", tienda: "Tienda", catalogo: "Servicios", delivery: "Pedidos", cotizador: "Precios" },
    seccion: { citas: "Elige tu día y tu hora", tienda: "Nuestros productos", catalogo: "Nuestros servicios", delivery: "Tu pedido, paso a paso", cotizador: "Cuéntanos qué necesitas" },
    dias: ["Lun", "Mar", "Mié", "Jue", "Vie"],
    pedido: ["Recibido", "En camino", "Entregado"],
    sobre: "Sobre nosotros",
    vacio: "Aquí van tus secciones",
  },
};

export function dictBorrador(locale: string): DictBorrador {
  return locale === "es" ? es : en;
}

