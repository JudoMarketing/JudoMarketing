// «Judo Marketing: plan Citas»: arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados
// a las palabras de la voz por escenas.py) y el botón del sitio de sitio.js.
// Todo movimiento dura 0.2 s o más; nada aparece ni desaparece de golpe.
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
    visto: (c) => `<svg class="ico" width="46" height="30" viewBox="0 0 46 30"><path d="M3 16 L11 24 L25 6 M19 22 L21 24 L35 6" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    candado: (c, w = 34) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><rect x="6" y="15" width="22" height="16" rx="4" fill="${c}"/><path d="M11 15 V10 a6 6 0 0 1 12 0 V15" fill="none" stroke="${c}" stroke-width="4"/></svg>`,
    enviar: `<svg class="ico" width="44" height="44" viewBox="0 0 44 44"><path d="M6 22 L38 8 L28 38 L21 25 Z" fill="#fff"/></svg>`,
    flecha: (c) => `<svg class="ico" width="54" height="40" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    sms: `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><path d="M6 8 h28 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-16 l-8 7 v-7 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4z" fill="#fff"/></svg>`,
    reloj: `<svg class="ico" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="#fff" stroke-width="4"/><path d="M20 11 V21 L27 25" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  };
  const sb = (h, claro) => {
    const c = claro ? "#16131f" : "#fff";
    return `<div class="sb${claro ? " claro" : ""}"><span>${h}</span><span class="der">${I.señal(c)}${I.bat(c)}</span></div>`;
  };
  const esc = (id, html) => { const d = document.createElement("div"); d.className = "esc"; d.id = id; d.innerHTML = html; $("#escenas").appendChild(d); return d; };

  // ---------- 1. Chat: «¿Hola?» y nadie contesta ----------
  const bur = (t, i) => `<div class="bur" id="b${i}">${t}</div><div class="visto" id="v${i}">${I.visto("#8f89a6")} ${X.visto}</div>`;
  esc("s1", `${sb(X.hora1)}
    <div class="chat-cab">${I.atras("#fff")}<div class="av">${X.chatNombre[0]}</div><div><b>${X.chatNombre}</b><small>${X.chatSub}</small></div></div>
    <div class="gancho"><div class="g1">${X.gancho1}</div><div class="g2">${X.gancho2}</div></div>
    <div class="burbujas">${bur(X.b1, 1)}${bur(X.b2, 2)}${bur(X.b3, 3)}</div>
    <div class="entrada"><div class="campo">${X.mensaje}</div><div class="enviar">${I.enviar}</div></div>`);
  // 2. Pantalla de bloqueo (de noche) con los avisos de la competencia
  const notif = (id, ic, app, msg, top) => `<div class="notif" id="${id}" style="top:${top}px"><div class="ic">${ic}</div><div class="cuerpo"><div class="app"><span>${app}</span><span>${X.ahora}</span></div><div class="msg">${msg} ${I.check("#4ade80")}</div></div></div>`;
  esc("s2", `${sb(X.hora2)}<div class="reloj" style="top:214px">${X.hora2}</div><div class="fecha" style="top:396px">${X.fecha2}</div>
    <div class="miami"><div class="m1">${X.miami1}</div><div class="m2">${hl(X.miami2)}</div></div>
    ${notif("n1", "X", X.n1app, X.n1, 650)}${notif("n2", "Z", X.n2app, X.n2, 818)}`);
  // 3. Navegador (la grabación del sitio va en <video id="sitio">)
  esc("s3", `${sb(X.hora3, true)}<div class="barra-nav">${I.candado("#7b2dff")} ${X.titulo3}</div>`);
  $("#encima").innerHTML = `<div class="chip-real" id="real">${I.check("#4ade80")} ${X.real}</div>
    <div class="sello" id="sello"><div class="s1">${X.sello1}</div><div class="s2">${X.sello2}</div></div>
    <div class="onda" id="onda" style="left:${S.toque.x}px;top:${S.toque.y}px"></div>
    <div class="toque" id="toque" style="left:${S.toque.x}px;top:${S.toque.y}px"></div>`;
  // 4. Bloqueo de día: llueven las citas y el calendario se llena
  const citas = X.citas.map((c, i) => `<div class="cita" id="ci${i}"><div class="ic">${I.cal("#fff", 44)}</div><div><div class="t">${c[0]}</div><div class="n">${c[1]}</div></div><div class="app">${X.app4}</div></div>`).join("");
  const slots = X.citas.map((c, i) => `<div class="slot" id="sl${i}"><div class="lleno"></div><div class="h">${c[0].split("·")[1].trim()}</div><div class="q">${c[1]}</div></div>`).join("");
  esc("s4", `${sb(X.hora4)}<div class="reloj">${X.hora4}</div><div class="fecha">${X.fecha4}</div>${citas}
    <div class="cal"><h3>${I.cal("#4c1d95", 40)} ${X.cal}</h3><div class="rej">${slots}</div></div>
    <div class="chip-cli" id="cli">${I.check("#4ade80")} ${X.calCliente}</div>`);
  // 5. El teléfono del cliente: el recordatorio
  esc("s5", `${sb(X.hora5, true)}
    <div class="chat-cab">${I.atras("#16131f")}<div class="av">${X.sms5Nombre[0]}</div><div><b>${X.sms5Nombre}</b><small>${X.sms5Sub}</small></div></div>
    <div class="t5"><div class="a">${X.texto1}</div><div class="b">${hl(X.texto2)}</div></div>
    <div class="sms" id="sms">${X.sms}</div>
    <div class="tope" id="tope">${I.sms} ${X.tope}</div>`);
  // 6–8. Negro, la pregunta y el recibo que se imprime
  const filas = X.lineas.map((l, i) => `<div class="fila" id="fi${i}"><span>${l[0]}</span><span class="pts"></span><b>${l[1]}</b></div>`).join("");
  const pasos = X.pasos.map((p, i) => `<div class="paso${i === 3 ? " ok" : ""}${i === 4 ? " fin" : ""}" id="pa${i}">${i ? '<span class="ln"></span>' : ""}<span class="p"></span><span class="lab">${p}</span></div>`).join("");
  esc("s6", `<div class="pregunta" id="preg">${X.pregunta}</div><div class="ranura"></div>
    <div class="papel" id="papel"><div class="in"><div class="r1">${X.recibo1}</div><div class="r2">${X.recibo2}</div><div class="sep"></div>${filas}</div></div>
    <div class="cursor" id="cursor"></div>
    <div class="hoy" id="hoy">${hl(X.hoy)}</div><div class="pasos">${pasos}</div>`);
  // 9. El correo: el borrador llega al día siguiente
  const viejo = (t, i) => `<div class="fila-m viejo" id="vj${i}" style="top:${410 + i * 160}px"><div class="av">${t[0]}</div><div class="cu"><div class="de">${t}</div><div class="pv">· · ·</div></div></div>`;
  esc("s9", `${sb(X.hora9, true)}<div class="buzon">${X.buzon}</div><div class="pidelo">${hl(X.pidelo)}</div><div class="manana" id="manana">${X.manana}</div>
    ${[X.viejo1, X.viejo2, X.viejo3].map(viejo).join("")}
    <div class="fila-m nuevo" id="nuevo"><div class="av">JM</div><div class="cu"><div class="de">${X.de}<span>9:12 AM</span></div><div class="as">${X.asunto}</div><div class="pv">${X.vista}</div></div></div>
    <div class="chip-menos" id="menos">${I.reloj} ${X.menos}</div>
    <div class="abierto" id="abierto"><div class="as">${X.asunto}</div><div class="vp">${X.vistaPrevia}</div><div class="marco"><img src="assets/img/sitio-portada.png" alt=""></div></div>`);
  // 10. Cierre: la barra escribe la dirección
  const letras = [...X.url].map((ch, i) => `<span class="le" id="le${i}" style="display:none">${ch}</span>`).join("");
  esc("s10", `<img class="logo" id="logo" src="assets/img/logo-blanco.png" alt="Judo Marketing">
    <div class="url" id="url">${I.candado("#7b2dff", 40)}<span class="tx">${letras}<span class="car" id="car"></span></span></div>
    <div class="cta" id="cta">${X.cta} ${I.flecha("#fff")}</div><div class="linea" id="linea">${X.linea}</div>`);

  // ================= Línea de tiempo =================
  const sale = "power3.out", entra = "power2.in";
  const muestra = (q, t, d = 0.25) => tl.fromTo(q, { opacity: 0 }, { opacity: 1, duration: d, ease: "sine.inOut" }, t);
  const oculta = (q, t, d = 0.25) => tl.to(q, { opacity: 0, duration: d, ease: "sine.inOut" }, t);
  const llega = (q, t, dy = 40) => tl.fromTo(q, { opacity: 0, y: dy, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, t);

  // 1. El gancho ya está en el cuadro 0; se mueve desde el primer cuadro.
  tl.fromTo(".g1", { scale: 1.08, transformOrigin: "0% 50%" }, { scale: 1, duration: 0.6, ease: sale }, 0);
  tl.fromTo(".g2", { x: -30 }, { x: 0, duration: 0.6, ease: sale }, 0);
  tl.set(["#b2", "#v2", "#b3", "#v3"], { opacity: 0 }, 0);
  tl.set(["#v1"], { opacity: 1 }, 0);
  llega(["#b2"], E.b2, 50); muestra("#v2", E.b2 + 0.45, 0.25);
  llega(["#b3"], E.b3, 50);
  // «¿Hola?» tiembla (12 cuadros) y queda en «Visto»
  tl.fromTo("#b3", { x: 0 }, { keyframes: { x: [0, -16, 16, -12, 12, -6, 0] }, duration: 0.42, ease: "none" }, E.tiembla);
  muestra("#v3", E.tiembla + 0.3, 0.25);

  // 2. El chat se encoge en una tarjeta y aparece la pantalla de bloqueo; se hunde en «se hunde».
  tl.set("#s2", { opacity: 1 }, E.c2 - 0.01);
  tl.to("#s1", { scale: 0.44, y: 470, borderRadius: 60, boxShadow: "0 40px 90px rgba(0,0,0,.6)", duration: 0.45, ease: "power3.inOut" }, E.c2);
  tl.fromTo("#s2 .reloj, #s2 .fecha", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c2 + 0.05);
  tl.fromTo(".miami .m1", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.miami - 0.05);
  tl.fromTo(".miami .m2", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.lento - 0.05);
  llega("#n1", E.miami, -40); llega("#n2", E.aqui, -40);
  tl.to("#s1", { y: 1750, rotation: 9, duration: 0.6, ease: entra }, E.hunde);
  tl.set("#s1", { opacity: 0 }, E.hunde + 0.62);

  // 3. Se abre el navegador con el sitio real.
  muestra("#s3", E.c3, 0.25);
  muestra("#sitio", E.c3, 0.25);
  tl.to("#s2", { opacity: 0, duration: 0.25 }, E.c3);
  tl.fromTo("#real", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.3, ease: sale }, E.c3 + 0.5);
  // Sello «DISEÑO $0 + hosting $60/mes» en «cero dólares»
  tl.fromTo("#sello", { opacity: 0, scale: 1.9, rotation: -14 }, { opacity: 1, scale: 1, rotation: -7, duration: 0.24, ease: "power4.in" }, E.cero - 0.06);
  tl.fromTo("#sello", { y: 0 }, { keyframes: { y: [0, 10, -4, 0] }, duration: 0.24, ease: "none" }, E.cero + 0.18);
  tl.to("#sello", { opacity: 0, scale: 0.85, duration: 0.25, ease: entra }, E.toque - 0.62);
  // El dedo (un círculo de toque) toca «Reservar»
  tl.fromTo("#toque", { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.22, ease: sale }, E.toque - 0.3);
  tl.to("#toque", { scale: 0.82, duration: 0.12, ease: "power1.inOut", yoyo: true, repeat: 1 }, E.toque - 0.04);
  tl.fromTo("#onda", { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.6, duration: 0.45, ease: "power2.out", immediateRender: false }, E.toque);
  tl.to(["#toque", "#real"], { opacity: 0, duration: 0.22 }, E.c4 - 0.2);

  // 4. Bloqueo de día: una cita nueva cada 0.42 s y el calendario se llena.
  tl.fromTo("#s4", { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale }, E.c4);
  tl.to("#sitio", { opacity: 0, duration: 0.25 }, E.c4 + 0.05);
  tl.set(["#s3"], { opacity: 0 }, E.c4 + 0.35);
  tl.fromTo("#s4 .reloj, #s4 .fecha", { y: -20 }, { y: 0, duration: 0.4, ease: sale }, E.c4);
  const T4 = X.citas.map((_, i) => E.c4 + 0.18 + i * 0.42);
  T4.forEach((t, i) => {
    tl.fromTo("#ci" + i, { opacity: 0, y: -50, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, t);
    for (let j = 0; j < i; j++) tl.to("#ci" + j, { y: (i - j) * 130, duration: 0.3, ease: sale }, t);
    tl.fromTo(`#sl${i} .lleno, #sl${i} .q`, { opacity: 0 }, { opacity: 1, duration: 0.25 }, t + 0.15);
    tl.to(`#sl${i}`, { borderColor: "rgba(0,0,0,0)", duration: 0.25 }, t + 0.15);
    tl.to(`#sl${i} .h`, { color: "#4c1d95", duration: 0.25 }, t + 0.15);
  });
  tl.fromTo("#cli", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, Math.max(E.dos, T4[3] + 0.2));

  // 5. El teléfono del cliente entra desde la derecha.
  tl.fromTo("#s5", { opacity: 1, x: 1080 }, { opacity: 1, x: 0, duration: 0.34, ease: "power3.inOut" }, E.c5);
  tl.to("#s4", { x: -300, duration: 0.34, ease: "power3.inOut" }, E.c5);
  tl.set("#s4", { opacity: 0 }, E.c5 + 0.36);
  tl.fromTo(".t5 .a", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c5 + 0.25);
  tl.fromTo(".t5 .b", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.llega - 0.1);
  tl.fromTo("#sms", { opacity: 0, y: 40, scale: 0.94, transformOrigin: "0% 100%" }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: sale }, E.llega);
  tl.fromTo("#tope", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.3, ease: sale }, E.texto);

  // 6. Negro: «¿Y cuánto pagas?» y el cursor en el recibo vacío
  tl.fromTo("#s6", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "sine.inOut" }, E.c6);
  tl.set("#s5", { opacity: 0 }, E.c6 + 0.3);
  tl.fromTo("#preg", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35, ease: sale }, E.c6 + 0.2);
  tl.fromTo("#papel", { height: 0 }, { height: 96, duration: 0.3, ease: sale }, E.c6 + 0.35);
  tl.fromTo("#papel .in", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "sine.inOut" }, E.c7 - 0.05);
  tl.set("#cursor", { opacity: 0 }, 0);
  for (let t = E.c6 + 0.6; t < E.c7 - 0.1; t += 0.5) {
    tl.to("#cursor", { opacity: 1, duration: 0.08 }, t);
    tl.to("#cursor", { opacity: 0, duration: 0.08 }, t + 0.27);
  }
  tl.to("#cursor", { opacity: 0, duration: 0.1 }, E.c7 - 0.12);
  // 7. El recibo se imprime línea por línea
  tl.to("#preg", { opacity: 0, y: -40, duration: 0.3, ease: entra }, E.c7);
  const H0 = 196, HF = 78;
  const L = [E.c7 + 0.05, Math.max(E.c7 + 0.45, E.sesenta - 0.1), E.mes + 0.2];
  tl.to("#papel", { height: H0, duration: 0.3, ease: "power1.out" }, E.c7 - 0.05);
  L.forEach((t, i) => tl.to("#papel", { height: H0 + HF * (i + 1) + (i === 2 ? 34 : 0), duration: 0.28, ease: "power1.out" }, t));
  // 8. «Hoy no pagas hosting» y la línea de tiempo hasta el aprobado
  tl.fromTo("#hoy", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c8);
  const P = [E.c8 + 0.2, E.c8 + 0.4, Math.min(E.c8 + 0.6, E.aprueba - 0.24), E.aprueba, E.borrador];
  P.forEach((t, i) => {
    if (i === 3) tl.fromTo("#pa3", { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: "power4.in" }, t - 0.06);
    else tl.fromTo("#pa" + i, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.25, ease: sale }, t);
  });

  // 9. El correo sube; llega el mensaje del borrador
  tl.fromTo("#s9", { opacity: 1, y: 1920 }, { opacity: 1, y: 0, duration: 0.36, ease: "power3.inOut" }, E.c9);
  tl.set("#s6", { opacity: 0 }, E.c9 + 0.38);
  tl.fromTo(".pidelo", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.hoy - 0.1);
  const tCorreo = E.c9 + 0.42;
  [0, 1, 2].forEach((i) => tl.to("#vj" + i, { y: 220, duration: 0.3, ease: sale }, tCorreo));
  tl.fromTo("#nuevo", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.32, ease: sale }, tCorreo);
  muestra("#manana", tCorreo + 0.1, 0.25);
  tl.fromTo("#menos", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(1.6)" }, E.menos);
  tl.fromTo("#abierto", { opacity: 0, scale: 0.9, y: 60 }, { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: sale }, E.menos + 0.5);
  tl.to("#menos", { opacity: 0, duration: 0.2 }, E.menos + 0.5);

  // 10. Cierre: logo, la barra escribe la dirección y «Pide tu borrador»
  tl.fromTo("#s10", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.32, ease: sale }, E.c10);
  tl.set("#s9", { opacity: 0 }, E.c10 + 0.35);
  tl.fromTo("#logo", { opacity: 0, y: 30, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: sale }, E.c10 + 0.1);
  tl.fromTo("#url", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: sale }, E.c10 + 0.05);
  // Las letras salen mientras la voz dice la dirección (tres tramos: nombre, .net, /citas)
  const u = X.url, p1 = u.indexOf("."), p2 = u.indexOf("/");
  const tramo = (a, b, t0, t1) => { for (let i = a; i < b; i++) tl.set("#le" + i, { display: "inline" }, t0 + (t1 - t0) * (i - a) / Math.max(1, b - a)); };
  tramo(0, p1, E.u0, E.u1 - 0.05);
  tramo(p1, p2, E.u1, E.u2 - 0.03);
  tramo(p2, u.length, E.u2, Math.max(E.u3 + 0.2, E.fin_u - 0.15));
  for (let t = E.c10 + 0.3; t < E.dur; t += 0.6) {
    if (t > E.u0 - 0.1 && t < E.fin_u) continue;     // mientras escribe, el cursor no parpadea
    tl.to("#car", { opacity: 0, duration: 0.1 }, t);
    tl.to("#car", { opacity: 1, duration: 0.1 }, t + 0.3);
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
