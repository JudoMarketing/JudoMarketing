// Textos de pantalla de «Judo Marketing: plan Citas» v6 «Dos recibos», en un solo lugar.
// El idioma lo pone eventos.js (window.LANG, de idioma.txt). Para la versión en
// inglés se cambia idioma.txt y la voz; la composición es la misma.
// Los subtítulos de la voz están en subtitulos.py.
// *palabra* = resaltada. Sin raya larga en nada visible.
// Recibos: cada renglón es [tipo, texto izquierdo, texto derecho, clase].
//   tipos: "cab" (centrado, fuerte) · "txt" (a la izquierda) · "par" (izquierda y derecha) · "sep" (línea de puntos)
//   tipos también: "hueco" (papel en blanco donde cae el sello)
//   clases: "rojo" (pérdida) · "morado" (reserva) · "chico" (letra de 40 px) · "chico36" (36 px, el mínimo)
window.TEXTOS = {
  es: {
    // 1. Gancho: lo que cuesta contestar tarde (todos los renglones a −$40: la cuenta cuadra)
    gancho1: "Lo que te cuesta", gancho2: "*contestar tarde*",
    recLargoCab: "CONTESTAR TARDE",
    perdidas: [
      ["LUN 10:14 PM", "\"¿Abren mañana?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 9:41 PM", "\"¿Espacio el jueves?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MIÉ 11:05 PM", "\"¿Cuánto cuesta?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["SÁB 11:52 PM", "\"¿Arreglan vestidos?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["DOM 7:03 AM", "\"¿Precio de un ruedo?\"", "SE FUE CON OTRO", "−$40"],
      ["LUN 6:48 AM", "\"¿Hacen trajes?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 10:30 PM", "\"¿Tienen espacio hoy?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["MIÉ 9:12 PM", "\"¿Atienden el sábado?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["JUE 11:47 PM", "\"¿A qué hora abren?\"", "SE FUE CON OTRO", "−$40"],
      ["VIE 10:05 PM", "\"¿Mañana a las 10?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["SÁB 8:20 AM", "\"¿Me ajustan un saco?\"", "RESERVÓ EN OTRO LADO", "−$40"],
    ],
    totalRot: "SE VAN AL MES", totalSuf: "/mes", ejemplo: "Ejemplo: 5 por semana × $40 × 4",
    // 3. Las apps
    apps1: "Una plantilla", apps2: "*+ tu fin de semana*",
    paso: "Paso 1 de 37", vistaPrevia: "Vista previa", publicar: "Publicar",
    arrastra: "Arrastra tu primer bloque aquí",
    // 4. La prueba: primero el precio de TU website (su propia tarjeta), después el sitio de Johan
    selloRot: "TU WEBSITE", sello1: "DISEÑO", sello2: "$0", sello3: "+ hosting $60/mes",
    realRot: "SITIO REAL QUE HICIMOS", realNombre: "Johan Moreno Tailoring",
    // 5. La reserva de noche: el recibo largo vuelve e imprime la reserva
    reloj: "2:13 AM", reservado: "Reservado.",
    reserva: [["txt", "2:13 AM", "", "morado"], ["par", "RESERVÓ CONTIGO", "+$40", "morado"]],
    cal1: "Tu calendario", cal2: "El de tu cliente", calCita: "mar 11:00 AM",
    // 6. El texto 1 hora antes (se puede quitar con opciones.json): una tarjeta de papel, sin ícono ni hora
    smsRot: "RECORDATORIO POR TEXTO",
    smsNegocio: ["Johan Moreno", "Tailoring:"], sms: ["tu cita es hoy", "a las 11:00 AM."],
    smsChico: ["1 hora antes", "clientes que aceptan", "hasta 300 al mes"],
    // 7. Los dos recibos
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "PLAN CITAS", "", "chico"],
      ["sep"],
      ["par", "Diseño", "$0"],
      ["par", "Hosting", "$60/mes"],
      ["par", "¿Sin dominio?", "$20 una vez", "chico36"],
      ["txt", "3 cambios incluidos", "", "chico"],
      ["txt", "SIN PLAZO MÍNIMO"],
      ["hueco"],
    ],
    grande: "$60", grandeSuf: "/mes",
    aprobado: "APROBADO",
    empiezan: ["Los *$60* empiezan cuando", "*apruebas tu borrador*"],
    // 8. Por qué hoy
    hoy1: "Tu borrador en", hoy2: "*máximo 2 días*", hoyCero: "Hoy $0, sin tarjeta",
    dia1: "DÍA 1", dia2: "DÍA 2", formulario: "Formulario corto", listoCorto: "Borrador listo",
    haciendo: ["Hacemos tu", "borrador…"], listo: ["Tu borrador", "está listo"], listoSub: ["Lo revisas y pides", "hasta 3 cambios"],
    // 9. Cierre
    url: "judomarketing.net/citas", cta: "Pide tu borrador",
    chico: ["Website: diseño $0 · hosting $60/mes", "Sin plazo mínimo"],
  },
  en: {
    gancho1: "What slow replies", gancho2: "*cost you*",
    recLargoCab: "SLOW REPLIES",
    perdidas: [
      ["MON 10:14 PM", "\"Open tomorrow?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 9:41 PM", "\"Room on Thursday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["WED 11:05 PM", "\"How much is it?\"", "NEVER WROTE BACK", "−$40"],
      ["SAT 11:52 PM", "\"Do you fix dresses?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SUN 7:03 AM", "\"Price for a hem?\"", "WENT SOMEWHERE ELSE", "−$40"],
      ["MON 6:48 AM", "\"Do you make suits?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 10:30 PM", "\"Any openings today?\"", "NEVER WROTE BACK", "−$40"],
      ["WED 9:12 PM", "\"Open Saturday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["THU 11:47 PM", "\"What time do you open?\"", "WENT SOMEWHERE ELSE", "−$40"],
      ["FRI 10:05 PM", "\"Tomorrow at 10?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SAT 8:20 AM", "\"Can you take in a jacket?\"", "BOOKED ELSEWHERE", "−$40"],
    ],
    totalRot: "GONE EVERY MONTH", totalSuf: "/mo", ejemplo: "Example: 5 a week × $40 × 4",
    apps1: "A template", apps2: "*+ your weekend*",
    paso: "Step 1 of 37", vistaPrevia: "Preview", publicar: "Publish",
    arrastra: "Drag your first block here",
    selloRot: "YOUR WEBSITE", sello1: "DESIGN", sello2: "$0", sello3: "+ hosting $60/mo",
    realRot: "REAL SITE WE BUILT", realNombre: "Johan Moreno Tailoring",
    reloj: "2:13 AM", reservado: "Booked.",
    reserva: [["txt", "2:13 AM", "", "morado"], ["par", "BOOKED WITH YOU", "+$40", "morado"]],
    cal1: "Your calendar", cal2: "Your client's", calCita: "Tue 11:00 AM",
    smsRot: "TEXT REMINDER",
    smsNegocio: ["Johan Moreno", "Tailoring:"], sms: ["your appointment", "is today at 11:00 AM."],
    smsChico: ["1 hour before", "clients who opt in", "up to 300/mo"],
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "BOOKING PLAN", "", "chico"],
      ["sep"],
      ["par", "Design", "$0"],
      ["par", "Hosting", "$60/mo"],
      ["par", "No domain?", "$20 once", "chico36"],
      ["txt", "3 changes included", "", "chico"],
      ["txt", "NO MINIMUM TERM"],
      ["hueco"],
    ],
    grande: "$60", grandeSuf: "/mo",
    aprobado: "APPROVED",
    empiezan: ["*$60/mo* starts when you", "*approve your draft*"],
    hoy1: "Your draft in", hoy2: "*2 days, max*", hoyCero: "Today $0, no card",
    dia1: "DAY 1", dia2: "DAY 2", formulario: "Short form", listoCorto: "Draft ready",
    haciendo: ["We're building", "your draft…"], listo: ["Your draft", "is ready"], listoSub: ["Review it and ask", "for up to 3 changes"],
    url: "judomarketing.net/booking-site", cta: "Get your draft",
    chico: ["Website: design $0 · hosting $60/mo", "No minimum term"],
  },
};
window.TX = window.TEXTOS[window.LANG || "es"];
