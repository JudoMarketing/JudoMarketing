// Textos de pantalla de «Judo Marketing: plan Citas» v5 «Dos recibos», en un solo lugar.
// El idioma lo pone eventos.js (window.LANG, de idioma.txt). Para la versión en
// inglés se cambia idioma.txt y la voz; la composición es la misma.
// Los subtítulos de la voz están en subtitulos.py.
// *palabra* = resaltada. Sin raya larga en nada visible.
// Recibos: cada renglón es [tipo, texto izquierdo, texto derecho, clase].
//   tipos: "cab" (centrado, fuerte) · "txt" (a la izquierda) · "par" (izquierda y derecha) · "sep" (línea de puntos)
//   clases: "rojo" (pérdida) · "morado" (reserva) · "chico" (letra de 40 px)
window.TEXTOS = {
  es: {
    // 1. Gancho: lo que cuesta contestar tarde
    gancho1: "Lo que te cuesta", gancho2: "*contestar tarde*",
    recLargoCab: "CONTESTAR TARDE",
    perdidas: [
      ["LUN 10:14 PM", "\"¿Abren mañana?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 9:41 PM", "\"¿Espacio el jueves?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MIÉ 11:05 PM", "\"¿Cuánto cuesta?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["SÁB 11:52 PM", "\"¿Cortes para niños?\"", "RESERVÓ EN OTRO LADO", "−$25"],
      ["DOM 7:03 AM", "\"¿Precio de un ruedo?\"", "SE FUE CON OTRO", "−$30"],
      ["LUN 6:48 AM", "\"¿Hacen trajes?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 10:30 PM", "\"¿Tienes cita hoy?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["MIÉ 9:12 PM", "\"¿Atienden sábado?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["JUE 11:47 PM", "\"¿A qué hora abren?\"", "SE FUE CON OTRO", "−$40"],
      ["VIE 10:05 PM", "\"¿Mañana a las 10?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["SÁB 8:20 AM", "\"¿Hay espacio hoy?\"", "RESERVÓ EN OTRO LADO", "−$40"],
    ],
    totalRot: "SE VAN AL MES", totalSuf: "/mes", ejemplo: "Ejemplo: 5 por semana × $40 × 4",
    // 2. El chiste
    sigue: "Sigue imprimiendo…",
    // 3. Las apps
    apps1: "Una plantilla", apps2: "*+ tu fin de semana*",
    paso: "Paso 1 de 37", vistaPrevia: "Vista previa", publicar: "Publicar",
    arrastra: "Arrastra tu primer bloque aquí",
    // 4. La prueba
    realRot: "SITIO REAL QUE HICIMOS", realNombre: "Johan Moreno Tailoring",
    selloRot: "TU WEBSITE", sello1: "DISEÑO", sello2: "$0", sello3: "+ hosting", sello4: "$60/mes",
    // 5. La reserva de noche
    reloj: "2:13 AM", reservado: "Reservado.",
    recReserva: [
      ["cab", "NUEVA RESERVA"],
      ["par", "Arreglos", "mar 11:00 AM"],
      ["sep"],
      ["par", "2:13 AM · RESERVADO", "+$40", "morado"],
    ],
    cal1: "Tu calendario", cal2: "El de tu cliente", calCita: "mar 11:00 AM",
    // 6. El texto 1 hora antes (se puede quitar con opciones.json)
    smsRot: "RECORDATORIO POR TEXTO", smsHora: "10:00 AM",
    sms: "Recordatorio: tu cita es hoy a las 11:00 AM.",
    smsChico: "1 hora antes · clientes que aceptan · hasta 300 al mes",
    // 7. Los dos recibos
    precioTit: "¿El precio?",
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "PLAN CITAS", "", "chico"],
      ["sep"],
      ["par", "Diseño", "$0"],
      ["par", "Hosting", "$60/mes"],
      ["par", "¿Sin dominio?", "$20 una vez", "chico"],
      ["txt", "3 cambios incluidos", "", "chico"],
      ["txt", "SIN PLAZO MÍNIMO"],
    ],
    aprobado: "APROBADO",
    empiezan: "Los *$60* empiezan cuando *apruebas tu borrador*",
    // 8. Por qué hoy
    hoy1: "Tu borrador en", hoy2: "*máximo 2 días*",
    dia1: "DÍA 1", dia2: "DÍA 2", formulario: "Llenas un formulario corto",
    listo: "Tu borrador está listo", listoSub: "Lo revisas y pides hasta 3 cambios",
    mini: { negocio: "Tu negocio", servicio: "Tus servicios", boton: "Reservar", horas: ["10:00", "11:30", "2:00"] },
    // 9. Cierre
    url: "judomarketing.net/citas", cta: "Pide tu borrador",
    chico: "Website: diseño $0 · hosting $60/mes · Sin plazo mínimo",
  },
  en: {
    gancho1: "What slow replies", gancho2: "*cost you*",
    recLargoCab: "SLOW REPLIES",
    perdidas: [
      ["MON 10:14 PM", "\"Open tomorrow?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 9:41 PM", "\"Room on Thursday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["WED 11:05 PM", "\"How much is it?\"", "NEVER WROTE BACK", "−$40"],
      ["SAT 11:52 PM", "\"Kids' cuts?\"", "BOOKED ELSEWHERE", "−$25"],
      ["SUN 7:03 AM", "\"Price for a hem?\"", "WENT SOMEWHERE ELSE", "−$30"],
      ["MON 6:48 AM", "\"Do you make suits?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 10:30 PM", "\"Free today?\"", "NEVER WROTE BACK", "−$40"],
      ["WED 9:12 PM", "\"Open Saturday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["THU 11:47 PM", "\"What time do you open?\"", "WENT SOMEWHERE ELSE", "−$40"],
      ["FRI 10:05 PM", "\"Tomorrow at 10?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SAT 8:20 AM", "\"Anything today?\"", "BOOKED ELSEWHERE", "−$40"],
    ],
    totalRot: "GONE EVERY MONTH", totalSuf: "/mo", ejemplo: "Example: 5 a week × $40 × 4",
    sigue: "Still printing…",
    apps1: "A template", apps2: "*+ your weekend*",
    paso: "Step 1 of 37", vistaPrevia: "Preview", publicar: "Publish",
    arrastra: "Drag your first block here",
    realRot: "REAL SITE WE BUILT", realNombre: "Johan Moreno Tailoring",
    selloRot: "YOUR WEBSITE", sello1: "DESIGN", sello2: "$0", sello3: "+ hosting", sello4: "$60/mo",
    reloj: "2:13 AM", reservado: "Booked.",
    recReserva: [
      ["cab", "NEW BOOKING"],
      ["par", "Alterations", "Tue 11:00 AM"],
      ["sep"],
      ["par", "2:13 AM · BOOKED", "+$40", "morado"],
    ],
    cal1: "Your calendar", cal2: "Your client's", calCita: "Tue 11:00 AM",
    smsRot: "TEXT REMINDER", smsHora: "10:00 AM",
    sms: "Reminder: your appointment is today at 11:00 AM.",
    smsChico: "1 hour before · clients who opt in · up to 300/mo",
    precioTit: "The price?",
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "BOOKING PLAN", "", "chico"],
      ["sep"],
      ["par", "Design", "$0"],
      ["par", "Hosting", "$60/mo"],
      ["par", "No domain?", "$20 once", "chico"],
      ["txt", "3 changes included", "", "chico"],
      ["txt", "NO MINIMUM TERM"],
    ],
    aprobado: "APPROVED",
    empiezan: "*$60/mo* starts when you *approve your draft*",
    hoy1: "Your draft in", hoy2: "*2 days, max*",
    dia1: "DAY 1", dia2: "DAY 2", formulario: "Fill out a short form",
    listo: "Your draft is ready", listoSub: "Review it and ask for up to 3 changes",
    mini: { negocio: "Your business", servicio: "Your services", boton: "Book", horas: ["10:00", "11:30", "2:00"] },
    url: "judomarketing.net/booking-site", cta: "Get your draft",
    chico: "Website: design $0 · hosting $60/mo · No minimum term",
  },
};
window.TX = window.TEXTOS[window.LANG || "es"];
