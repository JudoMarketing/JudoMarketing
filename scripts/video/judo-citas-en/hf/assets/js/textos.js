// Textos de pantalla de «Judo Marketing: plan Citas» v7 «Dos recibos», en un solo lugar.
// El idioma lo pone eventos.js (window.LANG, de idioma.txt). Para la versión en
// inglés se cambia idioma.txt y la voz; la composición es la misma.
// Los subtítulos de la voz están en subtitulos.py.
// *palabra* = resaltada. Sin raya larga en nada visible.
// Recibos: cada renglón es [tipo, texto izquierdo, texto derecho, clase].
//   tipos: "cab" (centrado, fuerte) · "txt" (a la izquierda) · "par" (izquierda y derecha) · "sep" (línea de puntos)
//          "hueco" (papel en blanco donde cae el sello) · "marca" (la línea de la marca, mono 28 px, lila apagado)
//   clases: "rojo" (pérdida) · "morado" (reserva) · "chico" (letra de 40 px) · "chico36" (36 px, el mínimo)
// v7: las pérdidas son de varios negocios de citas (salón, barbería, uñas, spa,
// sastre, consultorio), todas a −$40 (la cuenta cuadra), y ninguna se repite.
// v8: sin «SE VAN AL MES» (repetía «/mes»); chip del puente en la escena 5; la escena 8
// en papel con la tira de dos días y la miniatura de un sitio de ejemplo; en el cierre,
// «Hoy $0 · sin tarjeta · pagas al aprobar» debajo del botón.
window.TEXTOS = {
  es: {
    // 1 y 2. Lo que cuesta contestar tarde. El recibo largo las imprime en orden y no repite.
    gancho1: "Lo que te cuesta", gancho2: "*contestar tarde*",
    sigue: "Sigue imprimiendo…",
    recLargoCab: "CONTESTAR TARDE",
    marca: "Ejemplo · Judo Marketing · Miami",
    perdidas: [
      ["LUN 10:14 PM", "\"¿Abren mañana?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 9:41 PM", "\"¿Tienen espacio hoy?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["MIÉ 11:05 PM", "\"¿Corte para mi hijo?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["JUE 10:30 PM", "\"¿Uñas en gel el sábado?\"", "SE FUE CON OTRO", "−$40"],
      ["VIE 11:52 PM", "\"¿Corte para mañana?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["SÁB 7:03 AM", "\"¿Me arreglan un pantalón?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["DOM 9:12 PM", "\"¿Consulta el lunes?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["LUN 6:48 AM", "\"¿Puedo ir a las 6?\"", "SE FUE CON OTRO", "−$40"],
      ["MAR 10:05 PM", "\"¿Atienden el sábado?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MIÉ 11:47 PM", "\"¿Cuánto cuesta?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["JUE 8:20 AM", "\"¿Tinte y corte?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["VIE 9:30 PM", "\"¿Barba y cejas?\"", "SE FUE CON OTRO", "−$40"],
      ["SÁB 10:40 PM", "\"¿Pedicure mañana?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["DOM 7:25 AM", "\"¿Facial a las 10?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["LUN 11:10 PM", "\"¿Me ajustan un vestido?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MAR 6:55 AM", "\"¿Hay cita esta semana?\"", "SE FUE CON OTRO", "−$40"],
      ["MIÉ 10:22 PM", "\"¿Peinado para una boda?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["JUE 11:58 PM", "\"¿Corte a domicilio?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["VIE 7:40 AM", "\"¿Manicure hoy?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["SÁB 9:05 PM", "\"¿Masaje el domingo?\"", "SE FUE CON OTRO", "−$40"],
      ["DOM 10:50 PM", "\"¿Me cosen un ruedo?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["LUN 7:15 AM", "\"¿Revisión rápida?\"", "NO VOLVIÓ A ESCRIBIR", "−$40"],
      ["MAR 11:33 PM", "\"¿Cejas y pestañas?\"", "RESERVÓ EN OTRO LADO", "−$40"],
      ["MIÉ 9:48 PM", "\"¿Corte y barba hoy?\"", "SE FUE CON OTRO", "−$40"],
    ],
    totalSuf: "/mes", ejemplo: "Ejemplo: 5 por semana × $40 × 4 semanas",
    rollo: ["RESERVÓ EN OTRO LADO", "NO VOLVIÓ A ESCRIBIR", "SE FUE CON OTRO"],
    // 3. Las apps
    apps1: "Una plantilla", apps2: "*+ tu fin de semana*",
    paso: "Paso 1 de 37", vistaPrevia: "Vista previa", publicar: "Publicar",
    arrastra: "Arrastra un bloque aquí",
    // 4. La prueba: el sitio real de Johan en un teléfono alto (sin precio encima)
    realRot: "SITIO REAL QUE HICIMOS", realNombre: "Johan Moreno Tailoring",
    rotulos4: ["TU NOMBRE", "TUS SERVICIOS", "LISTO PARA RESERVAR"],
    // 5. La reserva de noche: el recibo largo vuelve e imprime la reserva
    reloj: "2:13 AM", reservado: "Reservado.",
    reserva: [["txt", "2:13 AM", "", "morado"], ["par", "RESERVÓ CONTIGO", "+$40", "morado"]],
    cal1: "Tu calendario", cal2: "El de tu cliente", calCita: "mar 11:00 AM", calDia: "mar 22",
    puente: "Desde tu link, sin esperar tu respuesta",
    // 6. El texto 1 hora antes (se puede quitar con opciones.json): una tarjeta de papel, sin ícono ni hora
    smsRot: "RECORDATORIO POR TEXTO",
    smsNegocio: ["Johan Moreno", "Tailoring:"], sms: ["tu cita es hoy", "a las 11:00 AM."],
    smsChico: ["1 hora antes", "si tu cliente acepta textos"],
    // 7. Los dos recibos: el corto, chico, con 5 renglones
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "PLAN CITAS", "", "chico"],
      ["sep"],
      ["par", "Diseño", "$0"],
      ["par", "Hosting", "$60/mes"],
      ["txt", "¿Sin dominio?", "", "chico36"], ["par", "", "$20 una vez", "chico36"],
      ["txt", "3 cambios incluidos", "", "chico"],
      ["txt", "SIN PLAZO MÍNIMO"],
      ["hueco"],
    ],
    // v11: el recibo corto, angosto (450 px) y con letra de 40 px; sin cola en blanco de más
    // v12: toda la letra del recibo corto en mono de 40 px (clase c40); «incl.» como en un recibo de verdad (cabe en x ≤ 920)
    recCorto: [["cab", "JUDO MARKETING"], ["cab", "PLAN CITAS", "", "chico"], ["sep"], ["par", "Diseño", "$0", "c40"], ["par", "Hosting", "$60/mes", "c40"],
      ["txt", "¿Sin dominio?", "", "c40"], ["par", "", "$20 una vez", "c40"], ["txt", "3 cambios incl.", "", "c40"], ["txt", "SIN PLAZO MÍNIMO", "", "c40"], ["hueco", 56]],
    precio: "¿El precio?",
    grande: "$60", grandeSuf: "/mes",
    aprobado: "APROBADO",
    empiezan: ["Los *$60* empiezan cuando", "*apruebas* tu borrador"],
    // v9: el cuadro de los dos recibos lleva los dos totales en la misma línea
    total800: "−$800", lado1: "CONTESTAR TARDE", ej7: "EJEMPLO", lado2: "TU WEBSITE DE CITAS",
    // 8. Por qué hoy
    hoy1: "Tu borrador en", hoy2: "*máximo 2 días*", hoyCero: "Hoy $0, sin tarjeta",
    dia1: "Día 1:", dia1b: "llenas el formulario", dia2: "Día 2:", dia2b: "tu borrador",
    // El formulario (día 1) y la miniatura del borrador (día 2): un negocio de ejemplo, marcado «Ejemplo».
    form: [["Tu negocio", "Estudio Luna · Miami"], ["Servicios", "Corte, color, peinado"], ["Horario", "Mar a sáb, 10 a 7"]],
    ejemploTag: "Ejemplo",
    // v9: la miniatura con menos texto, al ancho útil, para que se lea en el teléfono
    mini: { marca: "ESTUDIO LUNA", titulo: ["Cortes y color", "en Miami"], boton: "Reservar cita", horas: ["10:00 AM", "11:00 AM", "12:00 PM"] },
    // 9. Cierre
    url: "judomarketing.net/citas", cta: "Pide tu borrador",
    hoy9: ["Hoy $0 · sin tarjeta", "pagas al aprobar"],
    chico: ["Website: diseño $0 · hosting $60/mes", "Sin plazo mínimo"],
  },
  en: {
    gancho1: "What answering late", gancho2: "*costs you*",
    sigue: "Still printing…",
    recLargoCab: "ANSWERING LATE",
    marca: "Example · Judo Marketing · Miami",
    perdidas: [
      ["MON 10:14 PM", "\"Open tomorrow?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 9:41 PM", "\"Any room today?\"", "NEVER WROTE BACK", "−$40"],
      ["WED 11:05 PM", "\"Kids' haircut?\"", "BOOKED ELSEWHERE", "−$40"],
      ["THU 10:30 PM", "\"Gel nails Saturday?\"", "WENT ELSEWHERE", "−$40"],
      ["FRI 11:52 PM", "\"Haircut tomorrow?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SAT 7:03 AM", "\"Can you hem pants?\"", "NEVER WROTE BACK", "−$40"],
      ["SUN 9:12 PM", "\"Visit on Monday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["MON 6:48 AM", "\"Can I come at 6?\"", "WENT ELSEWHERE", "−$40"],
      ["TUE 10:05 PM", "\"Open Saturday?\"", "BOOKED ELSEWHERE", "−$40"],
      ["WED 11:47 PM", "\"How much is it?\"", "NEVER WROTE BACK", "−$40"],
      ["THU 8:20 AM", "\"Color and cut?\"", "BOOKED ELSEWHERE", "−$40"],
      ["FRI 9:30 PM", "\"Beard and brows?\"", "WENT ELSEWHERE", "−$40"],
      ["SAT 10:40 PM", "\"Pedicure tomorrow?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SUN 7:25 AM", "\"Facial at 10?\"", "NEVER WROTE BACK", "−$40"],
      ["MON 11:10 PM", "\"Take in a dress?\"", "BOOKED ELSEWHERE", "−$40"],
      ["TUE 6:55 AM", "\"Anything this week?\"", "WENT ELSEWHERE", "−$40"],
      ["WED 10:22 PM", "\"Wedding updo?\"", "BOOKED ELSEWHERE", "−$40"],
      ["THU 11:58 PM", "\"House-call cut?\"", "NEVER WROTE BACK", "−$40"],
      ["FRI 7:40 AM", "\"Manicure today?\"", "BOOKED ELSEWHERE", "−$40"],
      ["SAT 9:05 PM", "\"Massage Sunday?\"", "WENT ELSEWHERE", "−$40"],
      ["SUN 10:50 PM", "\"Sew a hem?\"", "BOOKED ELSEWHERE", "−$40"],
      ["MON 7:15 AM", "\"Quick checkup?\"", "NEVER WROTE BACK", "−$40"],
      ["TUE 11:33 PM", "\"Brows and lashes?\"", "BOOKED ELSEWHERE", "−$40"],
      ["WED 9:48 PM", "\"Cut and beard today?\"", "WENT ELSEWHERE", "−$40"],
    ],
    totalSuf: "/mo", ejemplo: "Example: 5 a week × $40 × 4 weeks",
    rollo: ["BOOKED ELSEWHERE", "NEVER WROTE BACK", "WENT ELSEWHERE"],
    apps1: "A template", apps2: "*+ your weekend*",
    paso: "Step 1 of 37", vistaPrevia: "Preview", publicar: "Publish",
    arrastra: "Drag a block here",
    realRot: "REAL SITE WE BUILT", realNombre: "Johan Moreno Tailoring",
    rotulos4: ["YOUR NAME", "YOUR SERVICES", "READY TO BOOK"],
    reloj: "2:13 AM", reservado: "Booked.",
    reserva: [["txt", "2:13 AM", "", "morado"], ["par", "BOOKED WITH YOU", "+$40", "morado"]],
    cal1: "Your calendar", cal2: "Their calendar", calCita: "Tue 11:00 AM", calDia: "Tue 22",
    puente: "From your link, no waiting on your reply",
    smsRot: "TEXT REMINDER",
    smsNegocio: ["Johan Moreno", "Tailoring:"], sms: ["see you today", "at 11:00 AM."],
    smsChico: ["1 hour before", "if your client opts in"],
    recPlan: [
      ["cab", "JUDO MARKETING"],
      ["cab", "BOOKING PLAN", "", "chico"],
      ["sep"],
      ["par", "Design", "$0"],
      ["par", "Hosting", "$60/mo"],
      ["txt", "No domain?", "", "chico36"], ["par", "", "$20 once", "chico36"],
      ["txt", "3 changes included", "", "chico"],
      ["txt", "NO MINIMUM TERM"],
      ["hueco"],
    ],
    // EN: sin la segunda cabecera: el recibo de $60 queda bien corto al lado del largo (ese contraste es el chiste)
    recCorto: [["cab", "JUDO MARKETING"], ["par", "Design", "$0", "c40"], ["par", "Hosting", "$60/mo", "c40"],
      ["txt", "No domain?", "", "c40"], ["par", "", "$20 once", "c40"], ["txt", "3 changes incl.", "", "c40"], ["txt", "NO MINIMUM TERM", "", "c40"], ["hueco", 56]],
    precio: "The price:",
    grande: "$60", grandeSuf: "/mo",
    aprobado: "APPROVED",
    empiezan: ["*$60/mo* starts when you", "*approve* your draft"],
    total800: "−$800", lado1: "ANSWERING LATE", ej7: "EXAMPLE", lado2: "YOUR BOOKING SITE",
    hoy1: "Your draft in", hoy2: "*2 days, max*", hoyCero: "Today $0, no card",
    dia1: "Day 1:", dia1b: "fill out the form", dia2: "Day 2:", dia2b: "your draft",
    form: [["Your business", "Luna Studio · Miami"], ["Services", "Cut, color, styling"], ["Hours", "Tue to Sat, 10 to 7"]],
    ejemploTag: "EXAMPLE",
    mini: { marca: "LUNA STUDIO", titulo: ["Cuts and color", "in Miami"], boton: "Book now", horas: ["10:00 AM", "11:00 AM", "12:00 PM"] },
    url: "judomarketing.net/booking-site", cta: "Get your draft",
    hoy9: ["Today $0 · no card", "pay when you approve"],
    chico: ["Website: design $0 · hosting $60/mo", "No minimum term"],
  },
};
window.TX = window.TEXTOS[window.LANG || "es"];
