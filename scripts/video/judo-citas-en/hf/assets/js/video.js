// «Judo Marketing: plan Citas» (inglés, v2): arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados
// a las palabras de la voz por escenas.py) y los toques del sitio de sitio.js
// (grabar-sitio.cjs). Todo movimiento dura 0.2 s (6 cuadros) o más; nada aparece
// ni desaparece de golpe, salvo el cambio de un subtítulo a otro dentro de una frase.
(function () {
  const E = window.EV, X = window.TX, S = window.SITIO;
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  const $ = (q) => document.querySelector(q);
  const hl = (s) => s.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // ---------- iconos (dibujados aquí, sin marcas) ----------
  const I = {
    señal: (c) => `<svg class="ico" width="40" height="26" viewBox="0 0 40 26"><g fill="${c}"><rect x="0" y="18" width="7" height="8" rx="2"/><rect x="11" y="12" width="7" height="14" rx="2"/><rect x="22" y="6" width="7" height="20" rx="2"/><rect x="33" y="0" width="7" height="26" rx="2"/></g></svg>`,
    bat: (c) => `<svg class="ico" width="56" height="28" viewBox="0 0 56 28"><rect x="1.5" y="1.5" width="46" height="25" rx="7" fill="none" stroke="${c}" stroke-width="3" opacity=".5"/><rect x="5" y="5" width="34" height="18" rx="4" fill="${c}"/><rect x="50" y="9" width="4" height="10" rx="2" fill="${c}" opacity=".5"/></svg>`,
    atras: (c) => `<svg class="ico" width="30" height="50" viewBox="0 0 30 50"><path d="M24 4 L6 25 L24 46" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    check: (c, w = 34) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><path d="M6 18 L14 26 L28 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    candado: (c, w = 34) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><rect x="6" y="15" width="22" height="16" rx="4" fill="${c}"/><path d="M11 15 V10 a6 6 0 0 1 12 0 V15" fill="none" stroke="${c}" stroke-width="4"/></svg>`,
    enviar: `<svg class="ico" width="44" height="44" viewBox="0 0 44 44"><path d="M8 22 H34 M24 12 L34 22 L24 32" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    flecha: (c, w = 54) => `<svg class="ico" width="${w}" height="${Math.round(w * 40 / 54)}" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    sms: `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><path d="M6 8 h28 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-16 l-8 7 v-7 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4z" fill="#fff"/></svg>`,
    reloj: (c = "#fff") => `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="${c}" stroke-width="4"/><path d="M20 11 V21 L27 25" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`,
  };
  const sb = (h, claro) => {
    const c = claro ? "#16131f" : "#fff";
    return `<div class="sb${claro ? " claro" : ""}"><span>${h}</span><span class="der">${I.señal(c)}${I.bat(c)}</span></div>`;
  };
  const esc = (id, html) => { const d = document.createElement("div"); d.className = "esc"; d.id = id; d.innerHTML = html; $("#escenas").appendChild(d); return d; };

  // ---------- 1. Chat: tres mensajes en dos horas y nadie contesta ----------
  const bur = (t, i) => `<div class="hsep" id="h${i}">${X.horas1[i - 1]}</div><div class="bur" id="b${i}">${t}</div><div class="visto" id="v${i}">${I.check("#8f89a6", 28)} ${X.visto}</div>`;
  esc("s1", `${sb(X.hora1)}
    <div class="chat-cab">${I.atras("#fff")}<div class="av">${X.chatNombre[0]}</div><div><b>${X.chatNombre}</b><small>${X.chatSub}</small></div></div>
    <div class="gancho"><div class="g1">${X.gancho1}</div><div class="g2">${hl(X.gancho2)}</div></div>
    <div class="burbujas">${bur(X.b1, 1)}${bur(X.b2, 2)}${bur(X.b3, 3)}</div>
    <div class="entrada"><div class="campo">${X.mensaje}</div><div class="enviar">${I.enviar}</div></div>`);
  // 2. Pantalla de bloqueo (de noche): otros negocios ya reciben citas
  const notif = (id, ini, color, app, msg, top) => `<div class="notif" id="${id}" style="top:${top}px"><div class="ic" style="background:${color}">${ini}</div><div class="cuerpo"><div class="app"><span>${app}</span><span>${X.ahora}</span></div><div class="msg">${msg}</div></div></div>`;
  esc("s2", `${sb(X.hora2)}<div class="reloj" style="top:200px">${X.hora2}</div><div class="fecha" style="top:372px">${X.fecha2}</div>
    <div class="miami"><div class="m1">${X.miami1}</div><div class="m2">${hl(X.miami2)}</div></div>
    ${notif("n1", "B", "#db2777", X.n1app, X.n1, 660)}${notif("n2", "L", "#0d9488", X.n2app, X.n2, 836)}${notif("n3", "C", "#ea580c", X.n3app, X.n3, 1012)}`);
  // 3. Navegador (la grabación del sitio va en <video id="sitio">)
  esc("s3", `${sb(X.hora3, true)}<div class="barra-nav">${I.candado("#7b2dff")} ${X.titulo3}</div>`);
  const toques = (S.toques || [S.toque]).map((q, i) => `<div class="onda" id="onda${i}" style="left:${q.x}px;top:${q.y}px"></div><div class="toque" id="toque${i}" style="left:${q.x}px;top:${q.y}px"></div>`).join("");
  $("#encima").innerHTML = `<div class="chip-real" id="real">${I.check("#4ade80")} ${X.real}</div>
    <div class="sello" id="sello"><div class="s0">${X.sello0}</div><div class="s1">${X.sello1}</div><div class="s2">${X.sello2}</div></div>${toques}`;
  // 4. Bloqueo de día: llueven las citas y el calendario se llena (en orden de hora)
  const citas = X.citas.map((c, i) => `<div class="cita" id="ci${i}"><div class="ic">${I.cal("#fff", 44)}</div><div><div class="t">${c[0]}</div><div class="n">${c[1]}</div></div><div class="app">${X.app4}</div></div>`).join("");
  const mins = (s) => { const m = s.match(/(\d+):(\d+) (AM|PM)/); return (+m[1] % 12 + (m[3] === "PM" ? 12 : 0)) * 60 + +m[2]; };
  const orden = X.citas.map((c, i) => i).sort((a, b) => mins(X.citas[a][0]) - mins(X.citas[b][0]));
  const slots = orden.map((i) => `<div class="slot" id="sl${i}"><div class="lleno"></div><div class="h">${X.citas[i][0].split("·")[1].trim()}</div><div class="q">${X.citas[i][1]}</div></div>`).join("");
  esc("s4", `${sb(X.hora4)}<div class="reloj">${X.hora4}</div><div class="fecha">${X.fecha4}</div>${citas}
    <div class="cal"><h3>${I.cal("#4c1d95", 40)} ${X.cal}</h3><div class="rej">${slots}</div></div>
    <div class="chip-cli" id="cli">${I.check("#4ade80")} ${X.calCliente}</div>`);
  // 5. El teléfono del cliente: el recordatorio (app de mensajes genérica)
  esc("s5", `${sb(X.hora5, true)}
    <div class="chat-cab">${I.atras("#16131f")}<div class="av">${X.sms5Nombre[0]}</div><div><b>${X.sms5Nombre}</b><small>${X.sms5Sub}</small></div></div>
    <div class="t5"><div class="a">${X.texto1}</div><div class="b">${hl(X.texto2)}</div></div>
    <div class="sms" id="sms">${X.sms}</div>
    <div class="linea5" id="linea5"><div class="hc"><small>${X.ahora5}</small><b>${X.ahora5h}</b></div>${I.flecha("#7b2dff", 64)}<div class="hc fin"><small>${X.cita5}</small><b>${X.cita5h}</b></div></div>
    <div class="tope" id="tope">${I.sms} ${X.tope}</div>`);
  // 6–8. Negro, la pregunta y el recibo que se imprime mientras se pregunta
  const filas = X.lineas.map((l, i) => `<div class="fila" id="fi${i}"><span>${l[0]}</span><span class="pts"></span><b>${l[1]}</b></div>`).join("");
  const pasos = X.pasos.map((p, i) => `<div class="paso${i === 3 ? " ok" : ""}${i === 4 ? " fin" : ""}" id="pa${i}">${i ? '<span class="ln"></span>' : ""}<span class="p"></span><span class="lab">${p}</span></div>`).join("");
  esc("s6", `<div class="pregunta" id="preg">${X.pregunta}</div><div class="ranura"></div>
    <div class="papel" id="papel"><div class="in"><div class="r1">${X.recibo1}</div><div class="r2">${X.recibo2}</div><div class="sep"></div>${filas}</div></div>
    <div class="hoy" id="hoy">${hl(X.hoy)}</div><div class="pasos">${pasos}</div>`);
  // 9. El correo: el borrador llega (app de correo genérica); la vista previa es un borrador de ejemplo
  const viejo = (t, i) => `<div class="fila-m viejo" id="vj${i}" style="top:${630 + i * 160}px"><div class="av">${t[0][0]}</div><div class="cu"><div class="de">${t[0]}</div><div class="pv">${t[1]}</div></div></div>`;
  const B = X.borrador;
  const maqueta = `<div class="maq"><div class="mq-top">${B.nombre}</div><div class="mq-h">${B.h}</div><div class="mq-sel">${B.servicio}<span>▾</span></div>
    <div class="mq-horas">${B.horas.map((h, i) => `<span${i === 2 ? ' class="on"' : ""}>${h}</span>`).join("")}</div><div class="mq-btn">${B.boton}</div></div>`;
  esc("s9", `${sb(X.hora9, true)}<div class="buzon">${X.buzon}</div><div class="pidelo">${hl(X.pidelo)}</div><div class="manana" id="manana">${X.manana}</div>
    <div class="chip-menos" id="menos">${I.reloj()} ${X.menos}</div>
    ${X.viejos.map(viejo).join("")}
    <div class="fila-m nuevo" id="nuevo"><div class="av">JM</div><div class="cu"><div class="de">${X.de}<span>9:12 AM</span></div><div class="as">${X.asunto}</div><div class="pv">${X.vista}</div></div></div>
    <div class="abierto" id="abierto"><div class="as">${X.asunto}</div><div class="vp">${X.vistaPrevia}</div><div class="marco">${maqueta}</div></div>`);
  // 10. Cierre: la marca, la barra escribe la dirección y «Get your draft»
  const letras = [...X.url].map((ch, i) => `<span class="le" id="le${i}" style="display:none">${ch}</span>`).join("");
  esc("s10", `<img class="logo" id="logo" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div class="marca" id="marca">${X.marca}</div>
    <div class="url" id="url">${I.candado("#7b2dff", 40)}<span class="tx">${letras}<span class="car" id="car"></span></span></div>
    <div class="cta" id="cta">${X.cta} ${I.flecha("#fff")}</div><div class="linea" id="linea">${X.linea}</div>`);

  // ================= Línea de tiempo =================
  const sale = "power3.out", entra = "power2.in";
  const muestra = (q, t, d = 0.25) => tl.fromTo(q, { opacity: 0 }, { opacity: 1, duration: d, ease: "sine.inOut" }, t);
  const llega = (q, t, dy = 40) => tl.fromTo(q, { opacity: 0, y: dy, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, t);

  // 1. El gancho ya está en el cuadro 0 y se mueve desde el primer cuadro; los
  //    tres mensajes, el temblor de «Hello?» y el «Read» pasan antes de 1.5 s.
  tl.fromTo(".g1", { scale: 1.12, transformOrigin: "0% 50%" }, { scale: 1, duration: 0.6, ease: sale }, 0);
  tl.fromTo(".g2", { x: -40, opacity: 0.75 }, { x: 0, opacity: 1, duration: 0.5, ease: sale }, 0);
  tl.fromTo(["#h1", "#b1", "#v1"], { y: 30 }, { y: 0, duration: 0.3, ease: sale }, 0);
  tl.set(["#h2", "#b2", "#v2", "#h3", "#b3", "#v3"], { opacity: 0 }, 0);
  tl.set(["#v1"], { opacity: 1 }, 0);
  const B2 = 0.3, B3 = 0.7, TIEMBLA = 1.0;
  llega(["#h2", "#b2"], B2, 50); muestra("#v2", B2 + 0.3, 0.2);
  llega(["#h3", "#b3"], B3, 50);
  tl.fromTo("#b3", { x: 0 }, { keyframes: { x: [0, -22, 22, -16, 16, -8, 0] }, duration: 0.42, ease: "none" }, TIEMBLA);
  muestra("#v3", TIEMBLA + 0.3, 0.2);
  window.HOOK = { B2, B3, TIEMBLA };

  // 2. El chat se va hacia abajo y queda la pantalla de bloqueo con los avisos de otros negocios.
  tl.set("#s2", { opacity: 1 }, E.c2 - 0.01);
  tl.to("#s1 .sb", { opacity: 0, duration: 0.2 }, E.c2);
  tl.to("#s1", { y: 1600, rotation: 7, scale: 0.8, borderRadius: 60, duration: 0.5, ease: "power2.inOut" }, E.c2);
  tl.set("#s1", { opacity: 0 }, E.c2 + 0.52);
  tl.fromTo("#s2 .reloj, #s2 .fecha", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c2 + 0.1);
  tl.fromTo(".miami .m1", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c2 + 0.3);
  tl.fromTo(".miami .m2", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c2 + 0.5);
  llega("#n1", E.miami, -40); llega("#n2", E.aqui, -40); llega("#n3", E.hunde - 0.1, -40);

  // 3. Se abre el navegador con el sitio real: la reserva de verdad en el sitio de Johan.
  muestra("#s3", E.c3, 0.25);
  muestra("#sitio", E.c3, 0.25);
  tl.to("#s2", { opacity: 0, duration: 0.25 }, E.c3);
  tl.fromTo("#real", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.3, ease: sale }, E.c3 + 0.35);
  // Sello «WEBSITE: DESIGN $0 + hosting $60/mo» en «zero dollars»
  tl.fromTo("#sello", { opacity: 0, scale: 1.9, rotation: -14 }, { opacity: 1, scale: 1, rotation: -6, duration: 0.24, ease: "power4.in" }, E.cero - 0.06);
  tl.fromTo("#sello", { y: 0 }, { keyframes: { y: [0, 10, -4, 0] }, duration: 0.24, ease: "none" }, E.cero + 0.18);
  tl.to("#sello", { opacity: 0, scale: 0.85, duration: 0.25, ease: entra }, E.toque - 0.62);
  // El dedo (un círculo) en cada toque de la grabación
  (S.toques || [{ t: E.toque - E.c3 }]).forEach((q, i) => {
    const t = E.c3 + q.t;
    tl.fromTo("#toque" + i, { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.22, ease: sale }, t - 0.28);
    tl.to("#toque" + i, { scale: 0.82, duration: 0.2, ease: "power1.inOut", yoyo: true, repeat: 1 }, t - 0.1);
    tl.fromTo("#onda" + i, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.6, duration: 0.45, ease: "power2.out", immediateRender: false }, t);
    tl.to("#toque" + i, { opacity: 0, duration: 0.22 }, t + 0.34);
  });
  tl.to("#real", { opacity: 0, duration: 0.22 }, E.c4 - 0.2);

  // 4. Bloqueo de día: una cita nueva cada 0.3 s y el calendario se llena.
  tl.fromTo("#s4", { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale }, E.c4);
  tl.to("#sitio", { opacity: 0, duration: 0.25 }, E.c4 + 0.05);
  tl.set(["#s3"], { opacity: 0 }, E.c4 + 0.35);
  tl.fromTo("#s4 .reloj, #s4 .fecha", { y: -20 }, { y: 0, duration: 0.4, ease: sale }, E.c4);
  const T4 = X.citas.map((_, i) => E.c4 + 0.15 + i * 0.3);
  window.T4 = T4;
  T4.forEach((t, i) => {
    tl.fromTo("#ci" + i, { opacity: 0, y: -50, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, t);
    for (let j = 0; j < i; j++) tl.to("#ci" + j, { y: (i - j) * 130, duration: 0.3, ease: sale }, t);
    tl.fromTo(`#sl${i} .lleno, #sl${i} .q`, { opacity: 0 }, { opacity: 1, duration: 0.25 }, t + 0.15);
    tl.to(`#sl${i}`, { borderColor: "rgba(0,0,0,0)", duration: 0.25 }, t + 0.15);
    tl.to(`#sl${i} .h`, { color: "#4c1d95", duration: 0.25 }, t + 0.15);
  });
  tl.fromTo("#cli", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, Math.min(E.dos - 0.1, E.c5 - 1.2));

  // 5. El teléfono del cliente entra desde la derecha; el texto llega enseguida.
  tl.fromTo("#s5", { opacity: 1, x: 1080 }, { opacity: 1, x: 0, duration: 0.34, ease: "power3.inOut" }, E.c5);
  tl.to("#s4", { x: -300, duration: 0.34, ease: "power3.inOut" }, E.c5);
  tl.set("#s4", { opacity: 0 }, E.c5 + 0.36);
  const T_SMS = E.c5 + 0.36;
  window.T_SMS = T_SMS;
  tl.fromTo("#sms", { opacity: 0, y: 40, scale: 0.94, transformOrigin: "0% 100%" }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, T_SMS);
  tl.fromTo("#linea5", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, T_SMS + 0.35);
  tl.fromTo(".t5 .a", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c5 + 0.3);
  tl.fromTo(".t5 .b", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c5 + 0.6);
  tl.fromTo("#tope", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.3, ease: sale }, E.texto);

  // 6. Negro corto: la pregunta, y el recibo empieza a imprimirse mientras se pregunta.
  tl.fromTo("#s6", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "sine.inOut" }, E.c6);
  tl.set("#s5", { opacity: 0 }, E.c6 + 0.3);
  tl.fromTo("#preg", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c6 + 0.05);
  // Alturas del papel (medidas en el navegador): encabezado, + Design $0, + Hosting, + No domain?
  const ALTO = [200, 290, 372, 484];
  const IMP = [E.c6 + 0.35, E.c6 + 0.95, Math.max(E.c7 + 0.3, E.sesenta - 0.5), E.mes + 0.2];
  window.IMP = IMP;
  tl.fromTo("#papel", { height: 0 }, { height: ALTO[0], duration: 0.45, ease: "power1.out" }, IMP[0]);
  [1, 2, 3].forEach((k) => tl.to("#papel", { height: ALTO[k], duration: 0.3, ease: "power1.out" }, IMP[k]));
  // 7. La pregunta se va cuando la voz contesta y el recibo baja al centro mientras se imprime;
  //    vuelve arriba justo antes de la línea de tiempo.
  tl.to("#preg", { opacity: 0, y: 40, duration: 0.3, ease: entra }, E.c7 - 0.05);
  tl.to([".ranura", "#papel"], { y: 230, duration: 0.45, ease: "power2.inOut" }, E.c7 - 0.05);
  tl.to([".ranura", "#papel"], { y: 0, duration: 0.4, ease: "power2.inOut" }, E.c8 - 0.42);
  // 8. «Hoy no pagas hosting» y la línea de tiempo hasta el aprobado
  tl.fromTo("#hoy", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c8);
  const P = [E.c8 + 0.2, E.c8 + 0.4, Math.min(E.c8 + 0.6, E.aprueba - 0.24), E.aprueba, E.borrador];
  P.forEach((t, i) => {
    if (i === 3) tl.fromTo("#pa3", { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: "power4.in" }, t - 0.06);
    else tl.fromTo("#pa" + i, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.25, ease: sale }, t);
  });

  // 9. El correo sube (por encima del recibo) y llega el mensaje del borrador
  tl.fromTo("#s9", { opacity: 1, y: 1920 }, { opacity: 1, y: 0, duration: 0.36, ease: "power3.inOut" }, E.c9);
  tl.to("#s6", { opacity: 0, duration: 0.3 }, E.c9 + 0.06);
  tl.fromTo(".pidelo", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c9 + 0.3);
  const tCorreo = E.c9 + 0.42;
  window.T_CORREO = tCorreo;
  [0, 1, 2].forEach((i) => tl.fromTo("#vj" + i, { y: -220 }, { y: 0, duration: 0.3, ease: sale }, tCorreo));
  tl.fromTo("#nuevo", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.32, ease: sale }, tCorreo);
  muestra("#manana", tCorreo + 0.1, 0.25);
  tl.fromTo("#menos", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(1.6)" }, E.menos);
  // El borrador se abre enseguida (se ve casi 2 s); «Under 1 day» queda arriba, junto a la hora.
  tl.fromTo("#abierto", { opacity: 0, scale: 0.9, y: 60 }, { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: sale }, tCorreo + 0.85);

  // 10. Cierre: logo, la barra escribe la dirección y «Get your draft»
  tl.fromTo("#s10", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.32, ease: sale }, E.c10);
  tl.set("#s9", { opacity: 0 }, E.c10 + 0.35);
  tl.fromTo("#logo", { opacity: 0, y: 30, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: sale }, E.c10 + 0.1);
  tl.fromTo("#marca", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c10 + 0.3);
  tl.fromTo("#url", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c10 + 0.05);
  // Las letras salen mientras la voz dice la dirección (tres tramos: nombre, .net, /booking-site)
  const u = X.url, p1 = u.indexOf("."), p2 = u.indexOf("/");
  const tramo = (a, b, t0, t1) => { for (let i = a; i < b; i++) tl.set("#le" + i, { display: "inline" }, t0 + (t1 - t0) * (i - a) / Math.max(1, b - a)); };
  tramo(0, p1, E.u0, E.u1 - 0.05);
  tramo(p1, p2, E.u1, E.u2 - 0.03);
  tramo(p2, u.length, E.u2, Math.max(E.u3 + 0.2, E.fin_u - 0.15));
  for (let t = E.c10 + 0.3; t < E.dur - 0.5; t += 0.7) {
    if (t > E.u0 - 0.3 && t < E.fin_u) continue;     // mientras escribe, el cursor no parpadea
    tl.to("#car", { opacity: 0, duration: 0.2 }, t);
    tl.to("#car", { opacity: 1, duration: 0.2 }, t + 0.35);
  }
  tl.fromTo("#cta", { opacity: 0, y: 30, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "back.out(1.5)" }, E.fin_u - 0.15);
  tl.fromTo("#linea", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.fin_u + 0.05);

  // ---------- Subtítulos (franja 1336–1490) ----------
  const CORTES = [E.c2, E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9, E.c10];
  window.CORTES_X = CORTES;
  const T = (window.SUBS || []).map((s, i, all) => {
    const next = all[i + 1];
    let end = !next ? s.t1 + 0.3 : next.clip === s.clip ? next.t0 : Math.min(s.t1 + 0.5, next.t0);
    return { s, t0: s.t0, end: Math.min(end, E.c10 - 0.05) };
  });
  const pegado = (i) => i + 1 < T.length && Math.abs(T[i + 1].t0 - T[i].end) < 0.06 && T[i + 1].s.clip === T[i].s.clip;
  T.forEach(({ s, t0, end }, i) => {
    const el = document.createElement("div");
    el.className = "cap";
    el.innerHTML = `<span class="pl">${s.txt.replace(/\*([^*]+)\*/g, "<b>$1</b>")}</span>`;
    $("#caps").appendChild(el);
    if (i > 0 && pegado(i - 1)) tl.set(el, { opacity: 1 }, t0);
    else tl.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, t0);
    if (pegado(i)) tl.set(el, { opacity: 0 }, T[i + 1].t0);
    else tl.to(el, { opacity: 0, duration: 0.2, ease: "power1.in" }, Math.max(t0 + 0.3, end - 0.2));
  });
  tl.set({}, {}, E.dur);

  // Ningún texto se sale: la dirección se achica si no cabe (después de cargar las letras).
  document.fonts.ready.then(() => {
    const tx = $(".url .tx");
    [...tx.querySelectorAll(".le")].forEach((e) => (e.style.display = "inline"));
    const max = 960 - 88 - 58;
    const w = tx.scrollWidth;
    if (w > max) tx.style.fontSize = Math.floor(50 * max / w) + "px";
    [...tx.querySelectorAll(".le")].forEach((e) => (e.style.display = "none"));
    window.__timelines["main"] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
  });
})();
