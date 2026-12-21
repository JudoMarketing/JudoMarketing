// «Judo Marketing: plan Citas» (inglés, v3): arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados
// a las palabras de la voz por escenas.py) y los toques del sitio de sitio.js
// (grabar-sitio.cjs).
// v3 (auditoría del 21 dic):
// - Todo movimiento dura 0.3 s (9 cuadros) o más con curvas suaves (power2 o
//   sine), salvo el parpadeo del cursor (0.2 s) y el cambio de un subtítulo a
//   otro dentro de una frase (en el mismo instante, regla de CEREBRO).
// - Los cortes son empujes: la escena que sale y la que entra se mueven juntas,
//   opacas; nunca un texto encima de otro.
// - Nada imita iOS: sin barra de estado, sin pantalla de bloqueo, sin «Read».
// v4 (auditoría de la v3): zonas de la app (nada arriba de y=260 ni a la
// derecha de x=1000), cabecera del chat sin flecha y con avatar de la marca,
// sello sobre la parte vacía del sitio, recibo en tres tiempos (pregunta,
// precio, aprobado), calendario del cliente en letra grande y «For clients
// who opt in» bajo los 300 textos.
// v5 (auditoría de la v4): el sitio de Johan es «A booking site we built» y el
// precio va en su propia franja debajo de la grabación (nunca encima); la
// grabación termina en la hora tocada y corta a «New booking»; el teléfono del
// cliente en modo oscuro, con el título de la voz; la pregunta y el precio se
// empujan (sin cuadros vacíos); el recibo se acerca despacio y el precio da un
// golpe en «sixty»; «Up to 3 changes» en ficha; la bandeja baja las filas
// viejas cuando llega el correo; un solo estilo de subtítulo.
// v6 (auditoría de la v5): el gancho sigue la voz (2.º mensaje en «night»,
// «Hello?» en «chasing», tiembla en «clients»); el toque es solo un aro (y en la
// hora va debajo del texto); la escena 4 es «Your calendar»; el recibo sobre el
// fondo de la marca, el precio antes y los empujes del centro en 0.6 s con
// curva pareja; «Your $60/mo starts when / your draft is APPROVED», el sello
// crece hacia la derecha (nunca encima de «is»).
(function () {
  const E = window.EV, X = window.TX, S = window.SITIO;
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  const $ = (q) => document.querySelector(q);
  const hl = (s) => s.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // ---------- iconos (dibujados aquí, sin marcas) ----------
  const I = {
    atras: (c) => `<svg class="ico" width="30" height="50" viewBox="0 0 30 50"><path d="M24 4 L6 25 L24 46" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    check: (c, w = 34) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><path d="M6 18 L14 26 L28 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    enviar: `<svg class="ico" width="44" height="44" viewBox="0 0 44 44"><path d="M8 22 H34 M24 12 L34 22 L24 32" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    flecha: (c, w = 54) => `<svg class="ico" width="${w}" height="${Math.round(w * 40 / 54)}" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    sms: `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><path d="M6 8 h28 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-16 l-8 7 v-7 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4z" fill="#fff"/></svg>`,
    reloj: (c = "#fff") => `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="${c}" stroke-width="4"/><path d="M20 11 V21 L27 25" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`,
    globo: (c, w = 44) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 22 H39 M22 5 C14 14 14 30 22 39 M22 5 C30 14 30 30 22 39" fill="none" stroke="${c}" stroke-width="3.5"/></svg>`,
  };
  const esc = (id, html) => { const d = document.createElement("div"); d.className = "esc"; d.id = id; d.innerHTML = html; $("#escenas").appendChild(d); return d; };
  const kicker = (t) => `<div class="kicker">${t}</div>`;

  // ---------- 1. Chat: tres mensajes en dos horas y nadie contesta ----------
  const bur = (t, i) => `<div class="hsep" id="h${i}">${X.horas1[i - 1]}</div><div class="bur" id="b${i}">${t}</div>`;
  esc("s1", `<div class="chat-cab"><div class="av">${X.chatNombre[0]}</div><div><b>${X.chatNombre}</b><small>${X.chatSub}</small></div></div>
    <div class="gancho"><div class="g1">${X.gancho1}</div><div class="g2">${hl(X.gancho2)}</div></div>
    <div class="burbujas">${bur(X.b1, 1)}${bur(X.b2, 2)}${bur(X.b3, 3)}</div>`);
  // 2. Otros negocios reservan mientras esperas (nombres genéricos)
  esc("s2", `<div class="miami"><div class="m1">${X.miami1}</div><div class="m2">${hl(X.miami2)}</div></div>${kicker(X.kicker2)}
    ${X.avisos2.map((a, i) => `<div class="aviso" id="n${i + 1}" style="top:${590 + i * 176}px"><div class="ic">${I.cal("#d8b4fe", 48)}</div><div><div class="tipo">${a[0]}</div><div class="msg">${a[1]}</div></div></div>`).join("")}`);
  // 3. El sitio real: etiqueta fija arriba, la grabación debajo (y 300 a 1392)
  esc("s3", `<div class="chip-real">${I.check("#4ade80")} ${X.real}</div><div class="dominio">${X.dominio3}</div>
    <div class="banda" id="banda"><div class="b0">${X.sello0}</div><div class="b1">${X.sello1}<span>${X.sello2}</span></div></div>`);
  const toques = S.toques.map((q, i) => `<div class="onda" id="onda${i}" style="left:${q.x}px;top:${q.y}px"></div><div class="toque" id="toque${i}" style="left:${q.x}px;top:${q.y}px"></div>`).join("");
  $("#encima").innerHTML = toques;
  // 4. Tus citas: llegan una debajo de otra; tu calendario y el del cliente
  const citas = X.citas.map((c, i) => `<div class="cita" id="ci${i}" style="top:${446 + i * 116}px"><div class="ic">${I.cal("#fff", 42)}</div><div><div class="t">${c[0]}</div><div class="n">${c[1]}</div></div>${i === 0 ? `<div class="rec">${X.recien}</div>` : ""}</div>`).join("");
  const mins = (s) => { const m = s.match(/(\d+):(\d+) (AM|PM)/); return (+m[1] % 12 + (m[3] === "PM" ? 12 : 0)) * 60 + +m[2]; };
  const orden = X.citas.map((c, i) => i).sort((a, b) => mins(X.citas[a][0]) - mins(X.citas[b][0]));
  const slots = orden.map((i) => `<div class="slot" id="sl${i}"><div class="lleno"></div><div class="h">${X.citas[i][0]}</div><div class="q">${X.citas[i][1]}</div></div>`).join("");
  esc("s4", `<div class="brillo" id="brillo4"></div>${kicker(X.kicker4)}<div class="titulo4">${X.titulo4}</div>${citas}
    <div class="cal"><h3>${I.cal("#4c1d95", 36)} ${X.cal}</h3><div class="rej">${slots}</div></div>
    <div class="calc"><h3>${X.calCli}</h3><div class="dia">${X.calCliDia}</div><div class="ev" id="evcli">${X.calCliEv}<small>11:00 AM</small></div></div>`);
  // 5. El teléfono del cliente: el recordatorio de su cita
  esc("s5", `<div class="brillo" id="brillo5"></div>${kicker(X.kicker5)}
    <div class="chat-cab"><div class="av">${X.sms5Nombre[0]}</div><div><b>${X.sms5Nombre}</b><small>${X.sms5Sub}</small></div></div>
    <div class="t5"><div class="a">${X.texto1}</div><div class="b">${hl(X.texto2)}</div></div>
    <div class="sms" id="sms">${X.sms}</div>
    <div class="linea5" id="linea5"><div class="hc"><small>${X.ahora5}</small><b>${X.ahora5h}</b></div>${I.flecha("#7b2dff", 64)}<div class="hc fin"><small>${X.cita5}</small><b>${X.cita5h}</b></div></div>
    <div class="tope" id="tope">${I.sms} ${X.tope}</div><div class="optin" id="optin">${I.check("#d8b4fe", 32)} ${X.optin}</div>`);
  // 6–8. Negro, la pregunta y el recibo que se imprime mientras se pregunta
  const filas = X.lineas.map((l, i) => `<div class="fila" id="fi${i}"><span>${l[0]}</span><span class="pts"></span><b>${l[1]}</b></div>`).join("");
  esc("s6", `<div class="brillo" id="brillo"></div><div class="pregunta" id="preg">${X.pregunta}</div><div class="ranura"></div>
    <div class="papel" id="papel"><div class="in"><div class="r1">${X.recibo1}</div><div class="r2">${X.recibo2}</div><div class="sep" id="sep0"></div>${filas}<div class="plazo" id="plazo">${X.sinPlazo.toUpperCase()}</div></div></div>
    <div class="precio" id="precio"><small>${X.precioEt}</small><b>${X.precio}</b></div>
    <div class="empieza" id="empieza">${X.empieza}</div>
    <div class="aprob"><div class="bo" id="bo">${X.borradorEt}</div><span class="es" id="es">${X.es}</span><div class="ok" id="okA">${X.aprobado}</div></div>`);
  // 9. «Order today.» y el correo (app genérica en modo oscuro)
  const viejo = (t, i) => `<div class="fila-m viejo" style="top:${80 + i * 160}px"><div class="av">${t[0][0]}</div><div class="cu"><div class="de">${t[0]}</div><div class="pv">${t[1]}</div></div></div>`;
  const B = X.borrador;
  const maqueta = `<div class="maq"><div class="mq-top">${B.nombre}</div><div class="mq-h">${B.h}</div><div class="mq-sel">${B.servicio}<span>▾</span></div>
    <div class="mq-horas">${B.horas.map((h, i) => `<span${i === 2 ? ' class="on"' : ""}>${h}</span>`).join("")}</div><div class="mq-btn">${B.boton}</div></div>`;
  esc("s9", `<div class="pidelo">${hl(X.pidelo)}</div><div class="chips9"><div class="chip-menos" id="menos">${I.reloj()} ${X.menos}</div><div class="chip-menos dos" id="cambios">${I.check("#fff", 30)} ${X.cambios}</div></div>
    <div class="app9"><div class="lista" id="lista"><div class="buzon">${X.buzon}</div>${X.viejos.map(viejo).join("")}
      <div class="fila-m nuevo" id="nuevo"><div class="av">JM</div><div class="cu"><div class="de">${X.de}<span>${X.cuando}</span></div><div class="as">${X.asunto}</div><div class="pv">${X.vista}</div></div></div></div>
      <div class="abierto" id="abierto"><div class="de2">${X.de} · ${X.cuando}</div><div class="as">${X.asunto}</div><div class="vp">${X.vista}</div><div class="marco">${maqueta}</div></div></div>`);
  // 10. Cierre: la marca, la barra escribe la dirección y «Get your draft»
  const letras = [...X.url].map((ch, i) => `<span class="le" id="le${i}" style="display:none">${ch}</span>`).join("");
  esc("s10", `<img class="logo" id="logo" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div class="marca" id="marca">${X.marca}</div>
    <div class="url" id="url"><span class="tx">${letras}<span class="car" id="car"></span></span></div>
    <div class="cta" id="cta">${X.cta} ${I.flecha("#fff")}</div><div class="linea" id="linea">${X.linea}</div><div class="linea dos" id="linea2">${X.linea2}</div>`);

  // ================= Línea de tiempo =================
  const suave = "power2.out", EMP = 0.45;
  // Entrada: aparece y sube un poco en 0.4 s (12 cuadros)
  // (x y scale solo si se piden: .cta lleva translateX(-50%) en el CSS y GSAP no lo debe pisar)
  const entra = (q, t, o = {}) => {
    const a = { opacity: 0 }, b = { opacity: 1, duration: o.d || 0.4, ease: suave };
    if (o.x) { a.x = o.x; b.x = 0; }
    const y = o.y === undefined ? 30 : o.y;
    if (y) { a.y = y; b.y = 0; }
    if (o.s) { a.scale = o.s; b.scale = 1; }
    return tl.fromTo(q, a, b, t);
  };
  // Empuje entre escenas: las dos se mueven juntas, opacas (dir: "x" o "y")
  const empuja = (sale, llega, t, dir = "x") => {
    const v = dir === "x" ? 1080 : 1920;
    tl.set(llega, { opacity: 1 }, t - 0.01);
    tl.fromTo(llega, { [dir]: v }, { [dir]: 0, duration: EMP, ease: "power2.inOut" }, t);
    tl.fromTo(sale, { [dir]: 0 }, { [dir]: -v, duration: EMP, ease: "power2.inOut", immediateRender: false }, t);
    tl.set(sale, { opacity: 0 }, t + EMP + 0.01);
  };

  // 1. El gancho está en el cuadro 0 y se mueve desde el primer cuadro.
  tl.fromTo(".g1", { scale: 1.1, transformOrigin: "0% 50%" }, { scale: 1, duration: 0.6, ease: suave }, 0);
  tl.fromTo(".g2", { x: -40, opacity: 0.7 }, { x: 0, opacity: 1, duration: 0.5, ease: suave }, 0);
  tl.fromTo(["#h1", "#b1"], { y: 30 }, { y: 0, duration: 0.4, ease: suave }, 0);
  tl.set(["#h2", "#b2", "#h3", "#b3"], { opacity: 0 }, 0);
  // v6 (auditoría de la v5): los mensajes salen con la voz («night», «chasing»)
  // y «Hello?» tiembla en «clients»: el gancho nunca queda quieto más de 0.6 s.
  const B2 = E.b2, B3 = E.b3, TIEMBLA = E.tiembla;
  entra(["#h2", "#b2"], B2, { y: 50 });
  entra(["#h3", "#b3"], B3, { y: 50 });
  // «Hello?» se mece (cada tramo 0.2 s = 6 cuadros)
  tl.fromTo("#b3", { x: 0 }, { keyframes: { x: [0, -16, 14, 0] }, duration: 0.6, ease: "none" }, TIEMBLA);
  window.HOOK = { B2, B3, TIEMBLA };

  // 2. Empuje al panel de los otros negocios; sus avisos llegan uno debajo de otro.
  empuja("#s1", "#s2", E.c2);
  entra(".miami .m1", E.c2 + 0.2);
  entra(".miami .m2", E.c2 + 0.4);
  entra("#s2 .kicker", E.miami - 0.3, { y: 0, x: -30 });
  const T2 = [E.miami, E.aqui, E.hunde - 0.1];
  window.T2 = T2;
  T2.forEach((t, i) => entra("#n" + (i + 1), t, { y: 40 }));

  // 3. Empuje al sitio real: la reserva de verdad en el sitio de Johan.
  empuja("#s2", ["#s3", "#sitio"], E.c3);
  // v5: la franja del precio «YOUR WEBSITE: DESIGN $0 + hosting $60/mo» entra en
  // «Design» debajo de la grabación (nunca encima) y se va con la escena.
  const T_SELLO = E.sello[0];
  window.SELLO = [T_SELLO, E.c4];
  tl.fromTo("#banda", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "sine.out" }, T_SELLO);
  tl.fromTo("#banda", { scale: 1.12 }, { scale: 1, duration: 0.35, ease: "power2.out" }, T_SELLO);
  // El dedo en cada toque de la grabación: la página está quieta de t-0.28 a t+0.3
  S.toques.forEach((q, i) => {
    const t = E.c3 + q.t;
    if (i === S.toques.length - 1) {
      // v6: en «11:00 AM» el aro va debajo del texto (en la parte baja del botón), más chico
      tl.set(["#toque" + i, "#onda" + i], { y: 46, width: 64, height: 64, marginLeft: -32, marginTop: -32 }, 0);
    }
    tl.fromTo("#toque" + i, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 0.25, ease: suave }, t - 0.28);
    tl.to("#toque" + i, { scale: 0.86, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, t - 0.1);
    tl.fromTo("#onda" + i, { opacity: 0.8, scale: 1 }, { opacity: 0, scale: i === S.toques.length - 1 ? 1.5 : 2.2, duration: 0.3, ease: "sine.out", immediateRender: false }, t);
    tl.to("#toque" + i, { opacity: 0, duration: 0.2, ease: "sine.inOut" }, t + 0.1);
  });

  // 4. Empuje a tus citas: la reservada llega primero y cae en los dos calendarios.
  empuja(["#s3", "#sitio"], "#s4", E.c4);
  const T4 = X.citas.map((_, i) => E.c4 + 0.3 + i * 0.3);
  window.T4 = T4;
  const T_DOS = Math.max(E.cita - 0.1, T4[0] + 0.25);   // v5: en «appointment», quieto 1.5 s antes del corte
  window.T_DOS = T_DOS;
  T4.forEach((t, i) => {
    entra("#ci" + i, t, { y: 24 });
    const tf = i === 0 ? T_DOS : t + 0.15;
    tl.fromTo(`#sl${i} .lleno, #sl${i} .q`, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.inOut" }, tf);
    tl.to(`#sl${i}`, { borderColor: "rgba(0,0,0,0)", duration: 0.3 }, tf);
    tl.to(`#sl${i} .h`, { color: "#4c1d95", duration: 0.3 }, tf);
  });
  entra("#evcli", T_DOS, { y: 0, s: 0.85 });
  // v6: un brillo cruza despacio detrás de los calendarios (la escena no queda congelada mientras se lee)
  tl.fromTo("#brillo4", { x: 0 }, { x: 900, duration: E.c5 - E.c4 + EMP, ease: "none" }, E.c4);
  // v6: en «both calendars» los dos calendarios laten juntos una vez (0.6 s)
  tl.fromTo([".cal", ".calc"], { scale: 1 }, { keyframes: { scale: [1, 1.04, 1] }, duration: 0.6, ease: "sine.inOut" }, E.dos);

  // 5. Empuje al teléfono del cliente: el texto llega solo.
  empuja("#s4", "#s5", E.c5);
  // v5: el título, los 300 textos y el opt-in llegan con el empuje (quietos 2.5 s).
  const T_SMS = E.c5 + 0.5;
  window.T_SMS = T_SMS;
  entra("#sms", T_SMS, { y: 40, s: 0.95 });
  entra("#linea5", E.c5 + 0.9);
  tl.fromTo("#brillo5", { x: 0 }, { x: 900, duration: E.c6 - E.c5 + EMP, ease: "none" }, E.c5);

  // 6. Empuje hacia arriba al negro: la pregunta y el recibo que se imprime.
  empuja("#s5", "#s6", E.c6, "y");
  // v5: la pregunta llega con el empuje; el recibo se acerca despacio todo el tramo.
  // v6: un brillo lila cruza despacio el fondo de la marca todo el tramo (nunca un tramo muerto)
  tl.fromTo("#brillo", { x: -150, y: 0 }, { x: 650, y: -250, duration: E.c9 - E.c6 + EMP, ease: "sine.inOut" }, E.c6);
  tl.fromTo([".ranura", "#papel"], { scale: 1 }, { scale: 1.035, duration: E.c9 - E.c6, ease: "none", transformOrigin: "50% 0%" }, E.c6);
  const papel = $("#papel"), base = papel.getBoundingClientRect().top;
  const bajo = (q) => Math.round($(q).getBoundingClientRect().bottom - base);
  // Alturas medidas: encabezado, + Design, + Hosting, + No domain?, + No minimum term
  const ALTO = [bajo("#sep0") + 10, bajo("#fi0") + 6, bajo("#fi1") + 6, bajo("#fi2") + 6, bajo("#plazo")];
  window.ALTO = ALTO;
  const IMP = E.imp;   // escenas.py: encabezado, Design, Hosting (en «hosting»), $20 (en «sixty»), plazo (en «month»)
  window.IMP = IMP;
  tl.fromTo("#papel", { height: 0 }, { height: ALTO[0], duration: 0.45, ease: "power1.out" }, IMP[0]);
  [1, 2, 3, 4].forEach((k) => tl.to("#papel", { height: ALTO[k], duration: 0.35, ease: "power1.out" }, IMP[k]));
  // 7. v5: la pregunta y el precio se empujan de lado (los dos opacos, a la vez):
  // ni un cuadro vacío ni un texto encima de otro. El precio da un golpe en «sixty».
  // v6 (auditoría de la v5): 0.6 s con curva pareja (sine): el precio ya no cruza la pantalla en 4 cuadros.
  const CEN = 0.6;
  const centro = (sale, llega, t) => {
    tl.set(llega, { opacity: 1 }, t - 0.01);
    tl.fromTo(llega, { x: 1080 }, { x: 0, duration: CEN, ease: "sine.inOut" }, t);
    tl.fromTo(sale, { x: 0 }, { x: -1080, duration: CEN, ease: "sine.inOut", immediateRender: false }, t);
    tl.set(sale, { opacity: 0 }, t + CEN + 0.01);
  };
  centro("#preg", "#precio", E.precio);
  tl.fromTo("#precio b", { scale: 1 }, { keyframes: { scale: [1, 1.12, 1] }, duration: 0.5, ease: "sine.inOut" }, E.sesenta - 0.05);
  // 8. «Your $60/mo starts» empuja al precio antes de «starts»; el borrador y APPROVED en «when you approve».
  // v6: «Your $60/mo starts when» y debajo «your draft is APPROVED» (escenas.py: bo y ok).
  const T_EMP = E.precio_fuera, T_BO = E.bo, T_OK = E.ok;
  centro("#precio", "#empieza", T_EMP);
  window.P8 = [T_EMP, T_BO, T_OK];
  entra("#bo", T_BO, { y: 0, x: -30, d: 0.35 });
  entra("#es", T_BO + 0.1, { y: 0, x: -30, d: 0.35 });
  // El sello crece desde su borde izquierdo: nunca pasa por encima de «is».
  tl.fromTo("#okA", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, T_OK);
  tl.fromTo("#okA", { scale: 1.15, transformOrigin: "0% 50%" }, { scale: 1, duration: 0.3, ease: "power2.in" }, T_OK);

  // 9. Empuje hacia arriba: «Order today.»; llega el correo y se abre el borrador.
  empuja("#s6", "#s9", E.c9);   // de lado: nada pasa por la franja de los subtítulos
  tl.set("#nuevo", { opacity: 0 }, 0);
  const T_CORREO = E.tu9 - 0.35;   // v5: las filas bajan y el correo aparece en «Your»
  window.T_CORREO = T_CORREO;
  // v5: las filas viejas bajan cuando llega el correo (antes quedaba un hueco vacío)
  tl.to("#s9 .viejo", { y: 230, duration: 0.35, ease: "power2.inOut" }, T_CORREO);
  tl.fromTo("#nuevo", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, T_CORREO + 0.3);   // cuando las filas ya bajaron: nunca encima de ellas
  const T_ABRE = E.llega9 + 0.15;
  window.T_ABRE = T_ABRE;
  tl.set("#abierto", { x: 1080 }, 0);
  tl.to("#abierto", { x: 0, duration: EMP, ease: "power2.inOut" }, T_ABRE);
  tl.to("#lista", { x: -1080, duration: EMP, ease: "power2.inOut" }, T_ABRE);
  entra("#menos", E.menos_chip, { y: 0, x: -30 });   // v4: antes del correo, así queda quieto 2 s o más
  entra("#cambios", E.cambios_chip, { y: 0, x: -30 }); // v5: «Up to 3 changes», quieto 2 s o más

  // 10. Empuje al cierre: logo, la barra escribe la dirección y «Get your draft».
  empuja("#s9", "#s10", E.c10);
  entra("#logo", E.c10 + 0.15, { y: 30, s: 0.92, d: 0.45 });
  entra("#marca", E.c10 + 0.3, { y: 20 });
  tl.set("#url", { opacity: 1 }, 0);   // la barra llega con la escena (empuje), antes de que se escriba
  // Las letras salen mientras la voz dice la dirección (tres tramos: nombre, .net, /booking-site)
  const u = X.url, p1 = u.indexOf("."), p2 = u.indexOf("/");
  const tramo = (a, b, t0, t1) => { for (let i = a; i < b; i++) tl.set("#le" + i, { display: "inline" }, t0 + (t1 - t0) * (i - a) / Math.max(1, b - a)); };
  tramo(0, p1, Math.max(E.u0, E.c10 + EMP), E.u1 - 0.05);   // empieza cuando la escena ya llegó
  tramo(p1, p2, E.u1, E.u2 - 0.03);
  tramo(p2, u.length, E.u2, Math.max(E.u3 + 0.2, E.fin_u - 0.15));
  // El cursor parpadea solo antes de escribir; cuando termina, se va (no queda parpadeando en el cierre quieto).
  for (let t = E.c10 + 0.5; t < E.u0 - 0.5; t += 0.7) {
    tl.to("#car", { opacity: 0, duration: 0.2 }, t);
    tl.to("#car", { opacity: 1, duration: 0.2 }, t + 0.35);
  }
  tl.to("#car", { opacity: 0, duration: 0.3, ease: "sine.inOut" }, E.fin_u + 0.05);
  entra("#cta", E.fin_u - 0.15, { y: 30, s: 0.92 });
  entra("#linea", E.fin_u + 0.1, { y: 20 });
  entra("#linea2", E.fin_u + 0.3, { y: 20 });

  // ---------- Subtítulos (franja 1410–1490, libre en todas las escenas) ----------
  // Cada uno se va antes del corte siguiente y antes de que suene el clip siguiente.
  const CORTES = [E.c2, E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9, E.c10];
  window.CORTES_X = CORTES;
  const iniClip = Object.entries(E.ini).map(([c, t]) => [+c, t]);
  const T = (window.SUBS || []).map((s, i, all) => {
    const next = all[i + 1];
    let end = !next ? s.t1 + 0.3 : next.clip === s.clip ? next.t0 : Math.min(s.t1 + 0.5, next.t0);
    if (!next || next.clip !== s.clip) {
      const corte = CORTES.find((c) => c > s.t0 + 0.3);
      const otro = iniClip.filter(([c, t]) => c > s.clip).map(([, t]) => t).sort((a, b) => a - b)[0];
      end = Math.min(end, corte !== undefined ? corte : end, otro !== undefined ? otro - 0.05 : end);
    }
    return { s, t0: s.t0, end: Math.min(end, E.c10 - 0.05) };
  });
  const pegado = (i) => i + 1 < T.length && Math.abs(T[i + 1].t0 - T[i].end) < 0.06 && T[i + 1].s.clip === T[i].s.clip;
  window.CAPS = T.map((x) => [x.t0, x.end, x.s.txt]);
  T.forEach(({ s, t0, end }, i) => {
    const el = document.createElement("div");
    el.className = "cap";
    el.innerHTML = `<span class="pl">${s.txt.replace(/\*([^*]+)\*/g, "<b>$1</b>")}</span>`;
    $("#caps").appendChild(el);
    if (i > 0 && pegado(i - 1)) tl.set(el, { opacity: 1 }, t0);
    else tl.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25, ease: "sine.out" }, t0);
    if (pegado(i)) tl.set(el, { opacity: 0 }, T[i + 1].t0);
    else tl.to(el, { opacity: 0, duration: 0.25, ease: "sine.in" }, Math.max(t0 + 0.3, end - 0.25));
  });
  tl.set({}, {}, E.dur);

  // Ningún texto se sale: la dirección se achica si no cabe (después de cargar las letras).
  document.fonts.ready.then(() => {
    const tx = $(".url .tx");
    [...tx.querySelectorAll(".le")].forEach((e) => (e.style.display = "inline"));
    const max = 900 - 88 - 12;
    const w = tx.scrollWidth;
    if (w > max) tx.style.fontSize = Math.floor(50 * max / w) + "px";
    [...tx.querySelectorAll(".le")].forEach((e) => (e.style.display = "none"));
    window.__timelines["main"] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
  });
})();
