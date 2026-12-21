// Textos de pantalla de «Judo Marketing: plan Citas», en un solo lugar.
// El idioma lo pone eventos.js (window.LANG, de idioma.txt). Para traducir,
// se cambia solo este archivo. Los subtítulos de la voz están en subtitulos.py.
// *palabra* = resaltada en el color de la marca.
window.TEXTOS = {
  es: {
    // 1. Chat: el dueño persigue al cliente
    hora1: "9:58", chatNombre: "Carlos", chatSub: "últ. vez hoy 9:57 PM",
    gancho1: "10 PM.", gancho2: "Persiguiendo clientes.",
    b1: "¿Vienes mañana a las 10?", b2: "¿Me confirmas?", b3: "¿Hola?",
    visto: "Visto", mensaje: "Mensaje",
    // 2. Pantalla de bloqueo: la competencia confirma citas
    hora2: "10:01", fecha2: "lunes, 21 de diciembre",
    miami1: "Miami:", miami2: "el lento se *hunde.*",
    n1app: "SALÓN X", n1: "Cita confirmada para mañana", ahora: "ahora",
    n2app: "SPA Z", n2: "Nueva cita: mañana, 9:30 AM",
    // 3. El sitio real
    hora3: "10:02", titulo3: "Athena Beauty Salón", real: "Sitio real de un cliente",
    sello1: "DISEÑO $0", sello2: "+ hosting $60/mes",
    // 4. Llueven las citas
    hora4: "8:47", fecha4: "martes, 22 de diciembre", app4: "TUS CITAS",
    citas: [
      ["Nueva cita · 10:00 AM", "Carlos · Corte"],
      ["Nueva cita · 11:30 AM", "Ana · Color"],
      ["Nueva cita · 2:00 PM", "Luis · Barba"],
      ["Nueva cita · 3:00 PM", "Sofía · Uñas"],
    ],
    cal: "Hoy · tu calendario", calCliente: "También en el calendario de tu cliente",
    // 5. El teléfono del cliente
    hora5: "2:00", sms5Nombre: "Tu salón", sms5Sub: "Recordatorios",
    texto1: "1 hora antes:", texto2: "le llega *un texto.*",
    sms: "Recordatorio: tu cita es hoy a las 3:00 PM. Responde C para confirmar.",
    tope: "Hasta 300 textos al mes incluidos",
    // 6–8. El recibo
    pregunta: "¿Y cuánto pagas?",
    recibo1: "JUDO MARKETING", recibo2: "Plan Citas",
    lineas: [["Diseño", "$0"], ["Hosting", "$60/mes"], ["¿Sin dominio?", "$20 una vez"]],
    hoy: "Hoy no pagas *hosting*",
    pasos: ["Pides", "Borrador", "Hasta 3 cambios", "APROBADO", "Empiezan los $60/mes"],
    // 9. El correo
    hora9: "9:12", buzon: "Recibidos", pidelo: "Pídelo *hoy.*", manana: "MAÑANA · 9:12 AM",
    de: "Judo Marketing", asunto: "Tu borrador está listo", vista: "Mira tu website de citas y pide hasta 3 cambios sin costo.",
    menos: "Menos de 1 día", viejo1: "Proveedor de toallas", viejo2: "Factura de la luz", viejo3: "Recordatorio del banco",
    vistaPrevia: "Vista previa de tu website",
    // 10. Cierre
    url: "judomarketing.net/citas", cta: "Pide tu borrador", linea: "Diseño $0 · hosting $60/mes",
  },
  en: {
    // 1. Chat: nadie contesta (app genérica: sin «last seen» ni doble palomita)
    hora1: "9:58", chatNombre: "Carlos", chatSub: "Client",
    gancho1: "10 PM.", gancho2: "Still no *reply.*",
    b1: "Coming tomorrow at 10?", b2: "Can you confirm?", b3: "Hello?",
    horas1: ["8:14 PM", "9:02 PM", "9:57 PM"],
    visto: "Read", mensaje: "Text message",
    // 2. Bloqueo de noche: otros negocios ya reservan (solo el día, sin fecha)
    hora2: "10:01", fecha2: "Monday",
    miami1: "Other businesses", miami2: "book *while you wait.*",
    n1app: "BELLA NAILS", n1: "Booking confirmed for tomorrow", ahora: "now",
    n2app: "LUNA SPA", n2: "New booking: tomorrow, 9:30 AM",
    n3app: "CORAL BARBERS", n3: "New booking: tomorrow, 11:00 AM",
    // 3. El sitio real (Johan Moreno Tailoring, /appointment)
    hora3: "10:02", titulo3: "johanmorenotailor.com", real: "A real client's website",
    sello0: "WEBSITE:", sello1: "DESIGN $0", sello2: "+ hosting $60/mo",
    // 4. Llueven las citas (servicios reales de Johan; la primera es la que se reservó)
    hora4: "8:47", fecha4: "Tuesday", app4: "YOUR BOOKINGS",
    citas: [
      ["New booking · 11:00 AM", "Carlos · Alterations"],
      ["New booking · 9:00 AM", "Ana · Custom tailoring"],
      ["New booking · 1:00 PM", "Luis · Made to measure"],
      ["New booking · 3:00 PM", "Sofia · Uniforms"],
    ],
    cal: "Your calendar", calCliente: "Also on your client's calendar",
    // 5. El teléfono del cliente
    hora5: "2:00", sms5Nombre: "Your business", sms5Sub: "Text message",
    texto1: "Automatic.", texto2: "You don't send *a thing.*",
    sms: "Reminder: your appointment is at 3:00 PM.",
    ahora5: "Now", ahora5h: "2:00 PM", cita5: "Appointment", cita5h: "3:00 PM",
    tope: "Up to 300 texts a month included",
    // 6–8. El recibo
    pregunta: "So, what do you pay?",
    recibo1: "JUDO MARKETING", recibo2: "Booking Plan",
    lineas: [["Design", "$0"], ["Hosting", "$60/mo"], ["No domain?", "$20 once"]],
    hoy: "No *hosting* fee today",
    pasos: ["You order", "Draft", "Up to 3 changes", "APPROVED", "Your $60/mo starts"],
    // 9. El correo (app genérica)
    hora9: "9:12", buzon: "Inbox", pidelo: "Check your *inbox.*", manana: "TOMORROW · 9:12 AM",
    de: "Judo Marketing", asunto: "Your draft is ready", vista: "Check out your booking website and ask for up to 3 free changes.",
    menos: "Under 1 day",
    viejos: [["Towel supplier", "Your invoice is attached"], ["Electric bill", "Your statement is ready"], ["Bank", "Payment reminder"]],
    vistaPrevia: "Preview of your website",
    borrador: { nombre: "Your Business", h: "Book your appointment", servicio: "Service", horas: ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM"], boton: "Book now" },
    // 10. Cierre
    marca: "Judo Marketing · Miami",
    url: "judomarketing.net/booking-site", cta: "Get your draft", linea: "Website: design $0 · hosting $60/mo",
  },
};
window.TX = window.TEXTOS[window.LANG || "es"];
