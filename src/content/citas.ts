import { PLAN_CITAS, usd } from "@/lib/pricing";

/**
 * Plan Citas (Junior, 19 de diciembre de 2026; docs/CITAS.md y
 * docs/vendito/briefs/2026-12-19-web-citas-60.md): los textos de la página,
 * del cuestionario, de la aprobación y de los correos, en inglés y en español.
 *
 * Diccionario tipado (CEREBRO, sección 3): el inglés define la forma y el
 * español es `const es: Dict`, así que si falta una clave no compila. Los
 * precios salen de pricing.json (PLAN_CITAS), nunca escritos a mano.
 *
 * Reglas de la oferta que estos textos cuidan:
 * - se dice «diseño $0» y «solo pagas $60/mes de hosting», nunca «website
 *   gratis» a secas;
 * - solo se promete lo que se cumple: borrador en menos de 1 día, 3 cambios,
 *   la mensualidad al aprobar, sin plazo mínimo, 300 textos al mes;
 * - sin rayas largas.
 */

const M = usd(PLAN_CITAS.mensual);
const D = usd(PLAN_CITAS.dominio);
const C = PLAN_CITAS.cambios;
const T = PLAN_CITAS.textosMes;

export type Pregunta = { q: string; a: string };
export type Paso = { icono: "buscar" | "calendario" | "navegador" | "mensaje"; titulo: string; texto: string };

const en = {
  meta: {
    title: `Booking Website: $0 Design, ${M}/mo Hosting | Judo Marketing`,
    description: `A booking website with $0 design: you only pay ${M} a month for hosting. Draft in your inbox in under 1 day, ${C} free changes, text reminders 1 hour before.`,
  },
  landing: {
    kicker: "Booking Plan",
    titulo: "Your booking website, $0 design",
    precio: `You only pay ${M}/month for hosting`,
    intro:
      "Your clients book on your site and the appointment lands on your calendar and theirs. One hour before, they get a text. No more chasing clients.",
    cta: "Get my booking website",
    ctaNota: `No domain yet? ${D} one time. You start paying ${M}/month only when you approve your draft.`,
    confianza: ["Draft in under 1 day", `Up to ${C} free changes`, "Pay monthly only after you approve"],
    porqueKicker: "Why $0",
    porqueTitulo: "Miami taught us to work fast",
    porqueTexto:
      "We're a marketing agency in Miami, one of the most competitive markets in the US. Surviving here made our process so fast that today the design of a booking website costs you $0. You only pay for hosting.",
    comoKicker: "How it works",
    comoTitulo: "From Google to a confirmed appointment",
    pasos: [
      { icono: "buscar", titulo: "Built for Google to read", texto: "Your site is built so Google can read it: your services, hours and area in real text." },
      { icono: "navegador", titulo: "They book on your site", texto: "They pick the service, the day and a free time. No back-and-forth calls or messages." },
      { icono: "calendario", titulo: "It lands on both calendars", texto: "Yours and your client's, with the time and the address." },
      { icono: "mensaje", titulo: "A text 1 hour before", texto: "Your client gets a text reminder. No more chasing clients." },
    ] as Paso[],
    incluyeKicker: "What's included",
    incluyeTitulo: "Everything a booking website needs",
    incluye: [
      {
        titulo: "Your website",
        items: [
          "Modern design with your logo, photos and colors",
          "Your services with length and price",
          "Looks great on phones",
          "Ready for Google, Bing and AI search",
          "Hosting and security certificate (https)",
        ],
      },
      {
        titulo: "Your appointments",
        items: [
          "Online booking with your hours and how many clients at once",
          "Each appointment lands on your calendar and your client's",
          `Text reminder 1 hour before, up to ${T} a month`,
          "Your cancellation policy, in plain sight",
        ],
      },
      {
        titulo: "The service",
        items: [
          "Draft in your inbox in under 1 day",
          `Up to ${C} free changes before it goes live`,
          "Domain in your name, yearly renewal included",
          `No minimum term: live as long as you pay ${M}/month`,
        ],
      },
    ],
    noIncluye: "Online payments, a store, a blog or more pages are not part of this plan. For that there is the Essential Website.",
    noIncluyeEnlace: "See the Essential Website",
    precioKicker: "The price",
    precioTitulo: "Pay for hosting. The design is on us.",
    filas: [
      { que: "Design", cuanto: "$0", nota: `Draft in under 1 day and up to ${C} changes` },
      { que: "Hosting", cuanto: `${M}/mo`, nota: "Starts when you approve your draft" },
      { que: "Domain", cuanto: `${D} once`, nota: "Only if you don't have one. Renewal included" },
    ],
    hoy: `Today you pay ${D} if you need a domain, or $0 if you already have one. You only save your card.`,
    ejemplosKicker: "Live",
    ejemplosTitulo: "Booking websites we already built",
    ejemplosSub: "Open them: they're live, and their clients book there.",
    faqTitulo: "Questions",
    faq: [
      {
        q: "What if I don't have a domain?",
        a: `Give us 3 names you like. We register the one that's available, in your name. You pay ${D} one time, and the yearly renewal is included in the ${M}.`,
      },
      {
        q: "What if I already have a domain?",
        a: "Tell us which one and where it's registered (GoDaddy, Namecheap or another). Today you pay nothing: you only save your card. We help you connect it when you approve your draft.",
      },
      {
        q: `When do I start paying the ${M}?`,
        a: `When you approve your draft. Today you only save your card (and pay ${D} if you need a domain). If you don't approve the draft, the monthly fee is never charged.`,
      },
      {
        q: `How do the ${C} free changes work?`,
        a: `We email you the draft in under 1 day. You reply with what you want changed and we adjust it. You can ask for up to ${C} changes at no cost before you approve.`,
      },
      {
        q: "Is there a contract or a minimum term?",
        a: `No. Your website stays live as long as you pay the ${M} a month for hosting.`,
      },
      {
        q: "What happens if I stop paying?",
        a: "If a payment fails, we email you a link to pay. If two months go unpaid, your website goes offline and shows «Temporarily out of service» until you catch up. Once you pay, it comes back on its own.",
      },
      {
        q: `What if I go over ${T} texts a month?`,
        a: `The first ${T} reminders each month are included. If your business goes over that, bookings keep working the same and we'll talk with you first about how many more texts you need.`,
      },
      {
        q: "Do my clients pay on the site?",
        a: "No. The site takes the booking; your client pays you directly on the day of the service. If you need online payments, that's the Essential Website.",
      },
    ] as Pregunta[],
    cierreTitulo: "Your draft, in your inbox tomorrow",
    cierreTexto: `Fill in your business details in about 5 minutes. You only start paying ${M}/month when you approve your draft.`,
  },
  form: {
    titulo: "Your booking website",
    sub: "Fill this in once. With this we build your draft and email it to you in under 1 day.",
    paso: (n: number, de: number) => `Step ${n} of ${de}`,
    guardado: "Your progress is saved on this device.",
    atras: "Back",
    siguiente: "Next",
    opcional: "optional",
    falta: "Fill in the fields marked with *.",
    pasos: [
      "You and your business",
      "Your domain",
      "Your services",
      "Your hours",
      "Where you work",
      "Where you get bookings",
      "Your brand",
      "Cancellations",
      "Review and save your card",
    ],
    negocio: "Business name",
    tipo: "Type of business",
    tipoAyuda: "For example: barbershop, salon, spa, tailor, therapist",
    tipos: ["Barbershop", "Hair salon", "Nail salon", "Spa", "Med spa", "Tailor", "Therapist", "Personal trainer", "Mechanic", "Clinic"],
    ciudad: "City",
    tieneDominio: "Do you already have a domain (yourbusiness.com)?",
    si: "Yes",
    no: "No",
    dominio: "Your domain",
    registrador: "Where is it registered?",
    registradores: ["GoDaddy", "Namecheap", "Squarespace (Google Domains)", "Wix", "Other", "I don't know"],
    nombres: "3 names you like",
    nombresAyuda: "We register the first one that's available, in your name.",
    avisoDominio: `Without a domain you pay ${D} one time today. It covers the registration, and the yearly renewal is included in the ${M}/month.`,
    servicios: "Your services",
    serviciosAyuda: "One row per service. You can change them later.",
    servicio: "Service",
    duracion: "Length",
    precio: "Price",
    desde: "It's a starting price («from»)",
    otroServicio: "Add another service",
    quitar: "Remove",
    minutos: (n: number) => (n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : `${n / 60} h`),
    horario: "Hours for each day",
    dias: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    abierto: "Open",
    cerrado: "Closed",
    de: "From",
    a: "To",
    aLaVez: "How many clients can you see at the same time?",
    direccion: "Address or area you serve",
    direccionAyuda: "Your address if clients come to you, or the area you cover.",
    domicilio: "Where do you see clients?",
    domicilios: { local: "At my place", domicilio: "I go to them", ambos: "Both" },
    telefono: "Your phone",
    telefonoAyuda: "The one where you get bookings. If you stop halfway, we can call you to help.",
    correo: "Email where you get bookings",
    correoAyuda: "Your draft and your receipts arrive here too.",
    contacto: "Your name",
    calendario: "Google Calendar email to connect",
    calendarioAyuda: "If it's different from the email above.",
    logo: "Your logo",
    fotos: "3 to 6 photos of your business",
    fotosAyuda: "Real photos of your work or your place. They sell more than stock photos.",
    subir: "Upload files",
    subiendo: "Uploading…",
    subido: (n: number) => (n === 1 ? "1 file uploaded" : `${n} files uploaded`),
    noSubio: "That file could not be uploaded. You can send it later by replying to our email.",
    tipoArchivo: "Photos (JPG, PNG, WEBP, HEIC) or PDF, up to 10 MB each.",
    colores: "Your colors",
    coloresAyuda: "For example: black and gold, or the colors of your logo.",
    eligen: "You choose them for me",
    perfil: "Link to your Google Business Profile",
    instagram: "Instagram",
    facebook: "Facebook",
    otras: "Other links (TikTok, Yelp, a current website)",
    cancelacion: "Your cancellation policy",
    cancelaciones: {
      "24h": "Cancel or reschedule at least 24 hours before",
      "12h": "Cancel or reschedule at least 12 hours before",
      sin: "No cancellation policy",
      otra: "Another one (write it below)",
    },
    cancelacionTexto: "Your policy, in your words",
    resumen: "Your order",
    hoyPagas: (monto: number) => (monto > 0 ? `Today you pay ${usd(monto)}` : "Today you pay nothing"),
    hoyNota: (monto: number) =>
      monto > 0
        ? `One time, for your domain. Stripe also saves your card for the ${M}/month, which starts when you approve your draft.`
        : `You only save your card. The ${M}/month starts when you approve your draft.`,
    condicionesTitulo: "The Booking Plan, in short",
    condiciones: [
      `Design $0. Hosting ${M}/month, which starts when you approve your draft.`,
      `${D} one time only if you don't have a domain. The domain is in your name and its renewal is included.`,
      `Draft by email in under 1 day and up to ${C} free changes.`,
      `No minimum term: your site is live while you pay. If two months go unpaid, it goes offline until you catch up.`,
      `Text reminders to your clients 1 hour before, up to ${T} a month, only to those who accept them when they book.`,
      "Fixed scope: one booking website. Online payments, a store or more pages are the Essential Website.",
    ],
    terminos: "I accept the Booking Plan terms above and the",
    terminosEnlace: "Service Policy",
    enviarPago: (monto: number) => `Pay ${usd(monto)} and send`,
    enviarTarjeta: "Save my card and send",
    enviando: "Opening the secure payment…",
    stripeNota: "The payment and your card go through Stripe. We never see your card number.",
    errorEnvio: "We couldn't open the payment. Your details are still here on this device: try again, or",
    sinPago:
      "We got your details, but online payment isn't available right now. We'll write to you today to finish. You don't need to do anything else.",
    whatsapp: "Message us on WhatsApp",
    escribenos: "message us on WhatsApp",
    volvio: "The payment wasn't completed. Your details are still here: you can try again.",
    listoTitulo: "Got it! Your draft is on its way",
    listoHoy: (monto: number) => (monto > 0 ? `Today you paid ${usd(monto)} for your domain.` : "Today you paid nothing: your card is saved."),
    listoTexto: [
      "We'll email you your draft in under 1 day.",
      `You can ask for up to ${C} free changes.`,
      `The ${M}/month starts when you approve your draft.`,
    ],
    listoCorreo: "You'll also get a confirmation email. If you don't see it, check spam.",
  },
  aprobar: {
    titulo: "Approve your website",
    hola: (negocio: string) => `Your draft for ${negocio}`,
    ver: "See my draft",
    cambios: (usados: number) => `Changes used: ${usados} of ${C}.`,
    pedirCambio: "Want a change first? Reply to the draft email with what you'd like changed.",
    cobro: `When you approve, we publish your website and the ${M}/month starts today with the card you saved. No minimum term.`,
    boton: "Approve and publish",
    aprobando: "Approving…",
    hecho: "Approved! We're publishing your website and we'll email you when it's live.",
    ya: "This website is already approved.",
    noListo: "This draft isn't ready to approve yet. If you think it's a mistake, message us on WhatsApp.",
    invalido: "This link isn't valid. Use the button in the email we sent you, or message us on WhatsApp.",
    tarjeta: "Your card didn't go through. Update it and approve again.",
    tarjetaBoton: "Update my card",
    error: "It could not be approved right now. Try again in a minute, or message us on WhatsApp.",
  },
};

export type DictCitas = typeof en;

const es: DictCitas = {
  meta: {
    title: `Website de Citas con Diseño $0 y Hosting ${M} | Judo Marketing`,
    description: `Website de citas con diseño $0: solo pagas ${M} al mes de hosting. Borrador en tu correo en menos de 1 día, ${C} cambios sin costo y textos 1 hora antes.`,
  },
  landing: {
    kicker: "Plan Citas",
    titulo: "Tu website de citas, diseño $0",
    precio: `Solo pagas ${M}/mes de hosting`,
    intro:
      "Tus clientes reservan en tu sitio y la cita entra en tu calendario y en el suyo. Una hora antes le llega un texto. Así no persigues clientes.",
    cta: "Pide tu website de citas",
    ctaNota: `¿No tienes dominio? ${D} una sola vez. Los ${M}/mes empiezan solo cuando apruebas tu borrador.`,
    confianza: ["Borrador en menos de 1 día", `Hasta ${C} cambios sin costo`, "Pagas la mensualidad al aprobar"],
    porqueKicker: "Por qué $0",
    porqueTitulo: "Miami nos enseñó a trabajar rápido",
    porqueTexto:
      "Somos una agencia de marketing en Miami, uno de los mercados más agresivos de Estados Unidos. Sobrevivir aquí nos hizo agilizar tanto el proceso que hoy el diseño de un website de citas te cuesta $0. Solo pagas el hosting.",
    comoKicker: "Cómo funciona",
    comoTitulo: "De Google a la cita confirmada",
    pasos: [
      { icono: "buscar", titulo: "Listo para que Google lo lea", texto: "Tu sitio nace listo para que Google lo lea: tus servicios, horarios y zona en texto real." },
      { icono: "navegador", titulo: "Reservan en tu sitio", texto: "Eligen el servicio, el día y una hora libre. Sin llamadas ni mensajes de ida y vuelta." },
      { icono: "calendario", titulo: "La cita entra en los dos calendarios", texto: "En el tuyo y en el de tu cliente, con la hora y la dirección." },
      { icono: "mensaje", titulo: "Un texto 1 hora antes", texto: "A tu cliente le llega un recordatorio por texto. Así no persigues clientes." },
    ],
    incluyeKicker: "Qué incluye",
    incluyeTitulo: "Todo lo que necesita un website de citas",
    incluye: [
      {
        titulo: "Tu website",
        items: [
          "Diseño moderno con tu logo, tus fotos y tus colores",
          "Tus servicios con duración y precio",
          "Se ve bien en el teléfono",
          "Listo para Google, Bing y la IA",
          "Hosting y certificado de seguridad (https)",
        ],
      },
      {
        titulo: "Tus citas",
        items: [
          "Reservas en línea con tus horarios y cuántas citas a la vez",
          "Cada cita entra en tu calendario y en el de tu cliente",
          `Recordatorio por texto 1 hora antes, hasta ${T} al mes`,
          "Tu política de cancelación, a la vista",
        ],
      },
      {
        titulo: "El servicio",
        items: [
          "Borrador en tu correo en menos de 1 día",
          `Hasta ${C} cambios sin costo antes de publicar`,
          "Dominio a tu nombre, con la renovación anual incluida",
          `Sin plazo mínimo: activo mientras pagues ${M}/mes`,
        ],
      },
    ],
    noIncluye: "Cobros en línea, tienda, blog o más páginas no van en este plan. Para eso está el Website Esencial.",
    noIncluyeEnlace: "Ver el Website Esencial",
    precioKicker: "El precio",
    precioTitulo: "Pagas el hosting. El diseño va por nuestra cuenta.",
    filas: [
      { que: "Diseño", cuanto: "$0", nota: `Borrador en menos de 1 día y hasta ${C} cambios` },
      { que: "Hosting", cuanto: `${M}/mes`, nota: "Empieza cuando apruebas tu borrador" },
      { que: "Dominio", cuanto: `${D} una vez`, nota: "Solo si no tienes. Renovación incluida" },
    ],
    hoy: `Hoy pagas ${D} si necesitas dominio, o $0 si ya tienes uno. Solo guardas tu tarjeta.`,
    ejemplosKicker: "En vivo",
    ejemplosTitulo: "Websites de citas que ya hicimos",
    ejemplosSub: "Entra: están en línea y sus clientes reservan ahí.",
    faqTitulo: "Preguntas",
    faq: [
      {
        q: "¿Qué pasa si no tengo dominio?",
        a: `Nos das 3 nombres que te gusten y registramos el que esté libre, a tu nombre. Pagas ${D} una sola vez, y la renovación de cada año va incluida en los ${M}.`,
      },
      {
        q: "¿Y si ya tengo dominio?",
        a: "Nos dices cuál es y dónde está registrado (GoDaddy, Namecheap u otro). Hoy no pagas nada: solo guardas tu tarjeta. Te ayudamos a conectarlo cuando apruebes tu borrador.",
      },
      {
        q: `¿Cuándo empiezo a pagar los ${M}?`,
        a: `Cuando apruebes tu borrador. Hoy solo guardas tu tarjeta (y pagas ${D} si necesitas dominio). Si no apruebas el borrador, la mensualidad no se cobra nunca.`,
      },
      {
        q: `¿Cómo funcionan los ${C} cambios sin costo?`,
        a: `Te mandamos el borrador por correo en menos de 1 día. Respondes con lo que quieres cambiar y lo ajustamos. Puedes pedir hasta ${C} cambios sin costo antes de aprobarlo.`,
      },
      {
        q: "¿Hay contrato o plazo mínimo?",
        a: `No. Tu website está activo mientras pagues los ${M} al mes de hosting.`,
      },
      {
        q: "¿Qué pasa si dejo de pagar?",
        a: "Si un cobro no pasa, te mandamos por correo un enlace para pagar. Si se juntan dos meses sin pagar, tu website se desconecta y muestra el aviso «Temporarily out of service» (temporalmente fuera de servicio) hasta que te pongas al día. Cuando pagas, vuelve solo.",
      },
      {
        q: `¿Y si paso de ${T} textos al mes?`,
        a: `Los primeros ${T} recordatorios de cada mes van incluidos. Si tu negocio pasa de ahí, las reservas siguen funcionando igual y antes hablamos contigo de cuántos textos más necesitas.`,
      },
      {
        q: "¿Mis clientes pagan la cita en el sitio?",
        a: "No. El sitio toma la reserva y tu cliente te paga directo a ti el día del servicio. Si necesitas cobros en línea, eso es el Website Esencial.",
      },
    ],
    cierreTitulo: "Tu borrador, mañana en tu correo",
    cierreTexto: `Llena los datos de tu negocio en unos 5 minutos. Los ${M}/mes empiezan solo cuando apruebas tu borrador.`,
  },
  form: {
    titulo: "Tu website de citas",
    sub: "Llénalo una sola vez. Con esto hacemos tu borrador y te lo mandamos por correo en menos de 1 día.",
    paso: (n: number, de: number) => `Paso ${n} de ${de}`,
    guardado: "Tu avance se guarda en este dispositivo.",
    atras: "Atrás",
    siguiente: "Siguiente",
    opcional: "opcional",
    falta: "Llena los campos marcados con *.",
    pasos: [
      "Tú y tu negocio",
      "Tu dominio",
      "Tus servicios",
      "Tus horarios",
      "Dónde trabajas",
      "Dónde recibes las citas",
      "Tu marca",
      "Cancelaciones",
      "Revisa y guarda tu tarjeta",
    ],
    negocio: "Nombre del negocio",
    tipo: "Tipo de negocio",
    tipoAyuda: "Por ejemplo: barbería, salón, spa, sastre, terapeuta",
    tipos: ["Barbería", "Salón de belleza", "Salón de uñas", "Spa", "Clínica estética", "Sastre", "Terapeuta", "Entrenador personal", "Mecánico", "Clínica"],
    ciudad: "Ciudad",
    tieneDominio: "¿Ya tienes dominio (tunegocio.com)?",
    si: "Sí",
    no: "No",
    dominio: "Tu dominio",
    registrador: "¿Dónde está registrado?",
    registradores: ["GoDaddy", "Namecheap", "Squarespace (Google Domains)", "Wix", "Otro", "No sé"],
    nombres: "3 nombres que te gusten",
    nombresAyuda: "Registramos el primero que esté libre, a tu nombre.",
    avisoDominio: `Sin dominio pagas ${D} una sola vez hoy. Cubre el registro, y la renovación de cada año va incluida en los ${M}/mes.`,
    servicios: "Tus servicios",
    serviciosAyuda: "Una fila por servicio. Los puedes cambiar después.",
    servicio: "Servicio",
    duracion: "Duración",
    precio: "Precio",
    desde: "Es un precio «desde»",
    otroServicio: "Agregar otro servicio",
    quitar: "Quitar",
    minutos: (n: number) => (n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : `${n / 60} h`),
    horario: "Horario de cada día",
    dias: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"],
    abierto: "Abierto",
    cerrado: "Cerrado",
    de: "Desde",
    a: "Hasta",
    aLaVez: "¿Cuántos clientes puedes atender a la vez?",
    direccion: "Dirección o zona que cubres",
    direccionAyuda: "Tu dirección si los clientes van a ti, o la zona que cubres.",
    domicilio: "¿Dónde atiendes?",
    domicilios: { local: "En mi local", domicilio: "Voy a domicilio", ambos: "Las dos" },
    telefono: "Tu teléfono",
    telefonoAyuda: "El que usas para las citas. Si te quedas a medias, te podemos llamar para ayudarte.",
    correo: "Correo donde recibes las citas",
    correoAyuda: "Ahí también te llegan el borrador y los recibos.",
    contacto: "Tu nombre",
    calendario: "Correo de Google Calendar para conectar",
    calendarioAyuda: "Si es distinto del correo de arriba.",
    logo: "Tu logo",
    fotos: "De 3 a 6 fotos de tu negocio",
    fotosAyuda: "Fotos reales de tu trabajo o tu local. Venden más que las de internet.",
    subir: "Subir archivos",
    subiendo: "Subiendo…",
    subido: (n: number) => (n === 1 ? "1 archivo subido" : `${n} archivos subidos`),
    noSubio: "Ese archivo no se pudo subir. Puedes mandarlo después respondiendo nuestro correo.",
    tipoArchivo: "Fotos (JPG, PNG, WEBP, HEIC) o PDF, hasta 10 MB cada uno.",
    colores: "Tus colores",
    coloresAyuda: "Por ejemplo: negro y dorado, o los de tu logo.",
    eligen: "Que los elijan ustedes",
    perfil: "Enlace a tu Perfil de Google",
    instagram: "Instagram",
    facebook: "Facebook",
    otras: "Otros enlaces (TikTok, Yelp, tu website actual)",
    cancelacion: "Tu política de cancelación",
    cancelaciones: {
      "24h": "Cancelar o cambiar con 24 horas de anticipación",
      "12h": "Cancelar o cambiar con 12 horas de anticipación",
      sin: "Sin política de cancelación",
      otra: "Otra (escríbela abajo)",
    },
    cancelacionTexto: "Tu política, en tus palabras",
    resumen: "Tu pedido",
    hoyPagas: (monto: number) => (monto > 0 ? `Hoy pagas ${usd(monto)}` : "Hoy no pagas nada"),
    hoyNota: (monto: number) =>
      monto > 0
        ? `Una sola vez, por tu dominio. Stripe también guarda tu tarjeta para los ${M}/mes, que empiezan cuando apruebes tu borrador.`
        : `Solo guardas tu tarjeta. Los ${M}/mes empiezan cuando apruebes tu borrador.`,
    condicionesTitulo: "El Plan Citas, en corto",
    condiciones: [
      `Diseño $0. Hosting ${M}/mes, que empieza cuando apruebas tu borrador.`,
      `${D} una sola vez solo si no tienes dominio. El dominio queda a tu nombre y su renovación va incluida.`,
      `Borrador por correo en menos de 1 día y hasta ${C} cambios sin costo.`,
      "Sin plazo mínimo: tu sitio está activo mientras pagas. Si se juntan dos meses sin pagar, se desconecta hasta que te pongas al día.",
      `Recordatorios por texto a tus clientes 1 hora antes, hasta ${T} al mes, solo a quien los acepta al reservar.`,
      "Alcance fijo: un website de citas. Cobros en línea, tienda o más páginas son el Website Esencial.",
    ],
    terminos: "Acepto las condiciones del Plan Citas de arriba y la",
    terminosEnlace: "Política de servicio",
    enviarPago: (monto: number) => `Pagar ${usd(monto)} y enviar`,
    enviarTarjeta: "Guardar mi tarjeta y enviar",
    enviando: "Abriendo el pago seguro…",
    stripeNota: "El pago y tu tarjeta van por Stripe. Nosotros nunca vemos el número de tu tarjeta.",
    errorEnvio: "No pudimos abrir el pago. Tus datos siguen aquí en este dispositivo: inténtalo otra vez o",
    sinPago:
      "Recibimos tus datos, pero el pago en línea no está disponible ahora mismo. Te escribimos hoy para terminar. No tienes que hacer nada más.",
    whatsapp: "Escríbenos por WhatsApp",
    escribenos: "escríbenos por WhatsApp",
    volvio: "El pago no se completó. Tus datos siguen aquí: puedes intentarlo otra vez.",
    listoTitulo: "¡Listo! Tu borrador ya está en camino",
    listoHoy: (monto: number) => (monto > 0 ? `Hoy pagaste ${usd(monto)} por tu dominio.` : "Hoy no pagaste nada: tu tarjeta quedó guardada."),
    listoTexto: [
      "Te mandamos el borrador por correo en menos de 1 día.",
      `Puedes pedir hasta ${C} cambios sin costo.`,
      `La mensualidad de ${M} empieza cuando apruebes tu borrador.`,
    ],
    listoCorreo: "También te llega un correo de confirmación. Si no lo ves, revisa el spam.",
  },
  aprobar: {
    titulo: "Aprueba tu website",
    hola: (negocio: string) => `Tu borrador de ${negocio}`,
    ver: "Ver mi borrador",
    cambios: (usados: number) => `Cambios usados: ${usados} de ${C}.`,
    pedirCambio: "¿Quieres un cambio antes? Responde el correo del borrador con lo que quieres cambiar.",
    cobro: `Al aprobar, publicamos tu website y la mensualidad de ${M} empieza hoy con la tarjeta que guardaste. Sin plazo mínimo.`,
    boton: "Aprobar y publicar",
    aprobando: "Aprobando…",
    hecho: "¡Aprobado! Estamos publicando tu website y te escribimos cuando esté en línea.",
    ya: "Este website ya está aprobado.",
    noListo: "Este borrador todavía no se puede aprobar. Si crees que es un error, escríbenos por WhatsApp.",
    invalido: "Este enlace no es válido. Usa el botón del correo que te mandamos o escríbenos por WhatsApp.",
    tarjeta: "Tu tarjeta no pasó. Actualízala y vuelve a aprobar.",
    tarjetaBoton: "Actualizar mi tarjeta",
    error: "No se pudo aprobar ahora mismo. Inténtalo en un minuto o escríbenos por WhatsApp.",
  },
};

export function dictCitas(locale: string): DictCitas {
  return locale === "es" ? es : en;
}

export const WHATSAPP_CITAS = "https://wa.me/13059349981";

/** Las duraciones que se ofrecen en el cuestionario, en minutos. */
export const DURACIONES = [15, 30, 45, 60, 90, 120, 180];

/** Tipos de archivo que se aceptan en la subida (logo y fotos). */
export const TIPOS_ARCHIVO = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
export const MAX_ARCHIVO = 10 * 1024 * 1024;
export const MAX_FOTOS = 6;
export const BUCKET_CITAS = "citas-archivos";
