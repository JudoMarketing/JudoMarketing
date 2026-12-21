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
    // v3 (auditoría del 21 dic): nada de iOS. Sin barra de estado, sin
    // pantalla de bloqueo, sin «Read», sin «Text message», sin barra de Safari.
    // Cada teléfono dice de quién es (kicker).
    // 1. Chat: nadie contesta
    chatNombre: "Carlos", chatSub: "Client",
    gancho1: "10 PM.", gancho2: "Still no *reply.*",
    b1: "Coming tomorrow at 10?", b2: "Can you confirm?", b3: "Hello?",
    horas1: ["8:14 PM", "9:02 PM", "9:57 PM"],
    // 2. Otros negocios reservan (nombres genéricos, nunca un negocio real)
    // v5 (auditoría de la v4): el título dice lo mismo que la voz.
    // v6 (auditoría de la v5): el título ya no repite el subtítulo («where slow
    // businesses sink»): dice lo que se ve (otros reservan mientras esperas).
    miami1: "Faster businesses", miami2: "book *while you wait.*",
    kicker2: "Tonight · 10:01 PM",
    avisos2: [["Nail salon", "New booking: tomorrow, 9:30 AM"], ["Day spa", "New booking: tomorrow, 11:00 AM"], ["Barbershop", "New booking: tomorrow, 2:00 PM"]],
    // 3. El sitio real (Johan Moreno Tailoring, /appointment)
    // v5: el sitio es un ejemplo de nuestro trabajo; el precio va en su propia
    // franja («YOUR WEBSITE»), nunca encima del sitio de Johan.
    real: "A booking site we built", dominio3: "johanmorenotailor.com",
    sello0: "YOUR WEBSITE", sello1: "DESIGN $0", sello2: "+ hosting $60/mo",
    // 4. Tus citas (servicios reales de Johan; la primera es la que se reservó: martes 22, 11:00 AM)
    // v6 (auditoría de la v5): es el calendario del dueño, no un aviso del
    // teléfono ni «más reservas»: «Your calendar», «Booked online».
    kicker4: "Your calendar · Tuesday", titulo4: "Booked online", recien: "Just booked",
    citas: [
      ["11:00 AM", "Carlos · Alterations"],
      ["9:00 AM", "Ana · Custom tailoring"],
      ["1:00 PM", "Luis · Made to measure"],
      ["3:00 PM", "Sofia · Uniforms"],
    ],
    cal: "Your calendar", calCli: "Carlos's calendar", calCliDia: "Tuesday", calCliEv: "Alterations", calCliHoras: ["10 AM", "11 AM", "12 PM"],
    // 5. El teléfono del cliente (el recordatorio de la cita de las 11:00)
    kicker5: "Your client's phone", sms5Nombre: "Your business", sms5Sub: "Automatic reminder",
    texto1: "1 hour before,", texto2: "they get *a text.*",
    sms: "Reminder: your appointment is today at 11:00 AM.",
    ahora5: "Now", ahora5h: "10:00 AM", cita5: "Appointment", cita5h: "11:00 AM",
    tope: "Up to 300 texts a month included",
    optin: "For clients who opt in when they book",
    // 6–8. El recibo
    pregunta: "So, what do you pay?",
    recibo1: "JUDO MARKETING", recibo2: "Booking Plan",
    lineas: [["Design", "$0"], ["Hosting", "$60/mo"], ["No domain?", "$20 once"]],
    sinPlazo: "No minimum term",
    // v4: el centro en tres tiempos (la pregunta, el precio, el aprobado), sin lista de pasos
    precioEt: "Hosting", precio: "$60/mo",
    // v6: se lee entero sin sonido: «Your $60/mo starts when / your draft is APPROVED».
    empieza: "Your $60/mo starts when", borradorEt: "your draft", es: "is", aprobado: "APPROVED",
    // 9. El correo (app genérica, modo oscuro)
    pidelo: "Order *today.*", menos: "Draft in under 1 day", buzon: "Inbox",
    cambios: "Up to 3 changes",
    de: "Judo Marketing", cuando: "9:12 AM", asunto: "Your draft is ready", vista: "Ask for up to 3 free changes.",
    viejos: [["Towel supplier", "Your invoice is attached"], ["Electric bill", "Your statement is ready"], ["Bank", "Payment reminder"]],
    vistaPrevia: "Preview of your website",
    borrador: { nombre: "Your Business", h: "Book your appointment", servicio: "Service", horas: ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM"], boton: "Book now" },
    // 10. Cierre
    marca: "Judo Marketing · Miami",
    url: "judomarketing.net/booking-site", cta: "Get your draft", linea: "Website: design $0 · hosting $60/mo", linea2: "No minimum term",
  },
};
window.TX = window.TEXTOS[window.LANG || "es"];
