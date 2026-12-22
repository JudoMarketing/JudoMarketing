// «Judo Marketing: plan Citas» v5 «Dos recibos»: arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados a
// las palabras de la voz por escenas.py) y los toques de la grabación real de
// sitio.js (SITIO). Todo movimiento dura 0.2 s (6 cuadros) o más; nada aparece
// ni desaparece de golpe. Los cortes son empujes (las dos escenas opacas).
// El recibo es una sola pieza (Recibo) que usan las escenas 1, 2, 5 y 7.
// EV.recordatorio = false (opciones.json) deja fuera la escena 6.
(function () {
  const E = window.EV, X = window.TX, S = window.SITIO;
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  const $ = (q) => document.querySelector(q);
  const hl = (s) => s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const REC = E.recordatorio !== false && E.c6 !== undefined;

  // ---------- iconos (dibujados aquí, sin marcas) ----------
  const I = {
    check: (c, w = 30) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><path d="M6 18 L14 26 L28 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    bur: `<svg class="ico" width="38" height="38" viewBox="0 0 40 40"><path d="M6 8 h28 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-16 l-8 7 v-7 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4z" fill="#fff"/></svg>`,
    flecha: (c) => `<svg class="ico" width="54" height="40" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cursor: `<svg width="64" height="80" viewBox="0 0 64 80"><path d="M6 4 L6 64 L22 50 L33 74 L44 69 L33 46 L54 46 Z" fill="#16101f" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
  };
  const esc = (id, clase, html, padre = "#escenas") => { const d = document.createElement("div"); d.className = "esc " + clase; d.id = id; d.innerHTML = html; $(padre).appendChild(d); return d; };
  const lineas = (arr) => arr.map((t) => `<span class="m"><span>${hl(t)}</span></span>`).join("");

  // ================= El recibo: una sola pieza =================
  // Renglones: [tipo, izquierda, derecha, clase] (textos.js). Bloques: grupos de
  // renglones que se imprimen juntos. «abajo»: la ranura arriba y el papel baja
  // (lo nuevo queda junto a la ranura); «arriba»: la ranura abajo y el papel sube.
  // El largo impreso L avanza siempre a velocidad constante (imprime()).
  const ALTO = { cab: 66, txt: 58, par: 58, sep: 30, chico: 52 };
  const PAD = 26;
  const altoFila = (f) => (f[0] === "sep" ? ALTO.sep : f[3] === "chico" ? ALTO.chico : f[0] === "cab" ? ALTO.cab : ALTO.txt);
  const htmlFila = (f) => {
    const [tipo, a = "", b = "", cls = ""] = f;
    if (tipo === "sep") return `<div class="rf sep" style="height:${ALTO.sep}px"><i></i></div>`;
    return `<div class="rf ${tipo} ${cls}" style="height:${altoFila(f)}px"><span>${a}</span>${tipo === "par" ? `<b>${b}</b>` : ""}</div>`;
  };
  function Recibo({ id, padre, x, ranuraY, ancho = 740, bloques, sentido = "abajo", ventana = 1600, ranura = true }) {
    const filas = bloques.flat();
    const H = PAD * 2 + filas.reduce((s, f) => s + altoFila(f), 0);
    const hasta = []; let acc = PAD;
    filas.forEach((f) => { acc += altoFila(f); hasta.push(acc); });
    const orden = sentido === "abajo" ? [...bloques].reverse() : bloques;
    const el = document.createElement("div");
    el.className = `recibo ${sentido}`; el.id = id;
    el.style.cssText = `left:${x}px;top:${ranuraY}px;width:${ancho}px;`;
    el.innerHTML = `${ranura ? '<div class="ranura"></div>' : ""}<div class="ventana" style="height:${ventana}px"><div class="papel corte-${sentido}" style="height:${H}px;padding:${PAD}px 0">${orden.map((b) => b.map(htmlFila).join("")).join("")}</div></div>`;
    (typeof padre === "string" ? $(padre) : padre).appendChild(el);
    const papel = el.querySelector(".papel");
    const y = (L) => (sentido === "abajo" ? L - H : ventana - L);
    return { el, papel, H, hasta, y, ventana };
  }
  // Imprime de L0 a L1 a velocidad constante desde t0; devuelve cuándo termina.
  function imprime(r, t0, L0, L1, v) {
    const d = Math.abs(L1 - L0) / v;
    tl.fromTo(r.papel, { y: r.y(L0) }, { y: r.y(L1), duration: d, ease: "none", immediateRender: false }, t0);
    return t0 + d;
  }
  const bloquePerdida = (p) => [["txt", p[0]], ["txt", p[1], "", "chico"], ["par", p[2], p[3], "rojo"], ["sep"]];

  // ================= Escenas =================
  // 1 y 2. Negro: el recibo de lo que se va, que no para.
  const perd = [];
  for (let k = 0; k < 14; k++) perd.push(X.perdidas[k % X.perdidas.length]);
  esc("s12", "f-negro", `<div id="mundo1"><div id="piso"></div><div id="rollo"></div></div><div id="cabeza1"></div><div id="tapa1"></div>
    <div class="tit" id="tit1">${lineas([X.gancho1, X.gancho2])}</div>
    <div class="tit" id="tit2">${lineas([X.sigue])}</div>
    <div id="cuenta"><div class="rot">${X.totalRot}</div><div class="tot">−$<span id="totnum">40</span><small>${X.totalSuf}</small></div><div class="ej">${X.ejemplo}</div></div>`);
  const V1 = 230, L0 = 380, RANURA1 = 520, ANCHO1 = 740, X1 = 135;
  const PISO = 2014;
  const largo = Recibo({ id: "rec1", padre: "#mundo1", x: X1, ranuraY: RANURA1, ancho: ANCHO1, ventana: PISO - RANURA1,
    bloques: [[["cab", X.recLargoCab]], [["sep"]], ...perd.map(bloquePerdida)] });
  $("#piso").style.top = PISO + "px";
  const rollo = $("#rollo");
  rollo.style.cssText = `left:${X1 - 10}px;width:${ANCHO1 + 20}px;top:${PISO}px;height:0px;z-index:2;`;
  largo.el.style.zIndex = 1;

  // 3. Papel: la plantilla de las apps
  const blqs = [0, 1, 2, 3, 4, 5].map((i) => `<div class="blq">${[0, 1].map((j) => `<i style="top:${22 + j * 22}px;${j ? "right:44px" : ""}"></i>`).join("")}</div>`).join("");
  esc("s3", "f-papel", `<div class="tit tinta" id="tit3">${lineas([X.apps1, X.apps2])}</div>
    <div class="editor"><div class="barra"><span class="paso">${X.paso}</span><span class="bts"><span class="bt">${X.vistaPrevia}</span><span class="bt">${X.publicar}</span></span></div>
      <div class="lado">${blqs}</div>
      <div class="lienzo"><div class="suelta"><span class="mas">+</span>${X.arrastra}</div>
        <div class="vacio" style="top:340px;width:70%"></div><div class="vacio" style="top:388px;width:52%"></div><div class="vacio" style="top:452px;width:84%"></div><div class="vacio" style="top:500px;width:40%"></div></div></div>
    <div id="cursor">${I.cursor}</div>
    <svg id="plumon" viewBox="0 0 1080 1920"><path id="trazo" d="M150 1200 C 380 1010, 620 800, 925 585" fill="none" stroke="#7b2dff" stroke-width="40" stroke-linecap="round" opacity=".92"/></svg>`);

  // 4. Morado: el sitio real de Johan (la grabación va en <video id="sitio"> dentro del teléfono #tel)
  esc("s4", "f-morado", `<div class="real" id="real"><div class="rot">${X.realRot}</div><b>${X.realNombre}</b></div>
    <div id="sello"><div class="rot">${X.selloRot}</div><div class="a">${X.sello1}</div><div class="b">${X.sello2}</div><div class="c">${X.sello3}</div><div class="d">${X.sello4}</div></div>`);
  // 5. Negro: la reserva de las 2:13 AM y los dos calendarios
  esc("s5", "f-negro", `<div id="reloj5"><span class="m"><span>${X.reloj}</span></span></div><div id="reservado" class="m"><span>${X.reservado}</span></div>
    <div class="cals"><div class="calc" id="cal1"><div class="r">${I.cal("#b98cff", 44)} ${X.cal1}</div><div class="h"><span class="ok">${I.check("#fff", 26)}</span>${X.calCita}</div></div>
      <div class="calc" id="cal2"><div class="r">${I.cal("#b98cff", 44)} ${X.cal2}</div><div class="h"><span class="ok">${I.check("#fff", 26)}</span>${X.calCita}</div></div></div>`);
  const RANURA5 = 950;
  const rec5 = Recibo({ id: "rec5", padre: "#s5", x: 135, ranuraY: RANURA5, ancho: 740, sentido: "arriba", ventana: 420, bloques: X.recReserva.map((f) => [f]) });
  // 6. Papel: el texto 1 hora antes (se puede quitar)
  if (REC) esc("s6", "f-papel", `<div class="rot">${X.smsRot}</div>
    <div class="sms" id="sms"><div class="cab"><span class="bur">${I.bur}</span>${X.smsHora}</div><p>${X.sms}</p></div>
    <div class="sms-chico" id="smschico">${X.smsChico}</div>`);
  // 7. Morado y después papel: los dos recibos
  esc("s7", "f-morado", `<div id="largo7"><div class="trozo" id="trozoA"></div><div class="trozo" id="trozoB"></div></div>
    <svg id="tijeras" viewBox="0 0 420 240">
      <defs><linearGradient id="hoja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f5"/><stop offset="1" stop-color="#9aa0b1"/></linearGradient></defs>
      <g id="hojaA" style="transform-origin:250px 120px"><path d="M250 112 L18 98 Q8 104 18 112 L250 128 Z" fill="url(#hoja)" stroke="#5d6274" stroke-width="2"/><ellipse cx="330" cy="72" rx="62" ry="40" fill="none" stroke="#16101f" stroke-width="18"/><path d="M250 120 L292 92" stroke="#16101f" stroke-width="18" stroke-linecap="round"/></g>
      <g id="hojaB" style="transform-origin:250px 120px"><path d="M250 112 L18 128 Q8 136 18 142 L250 128 Z" fill="url(#hoja)" stroke="#5d6274" stroke-width="2"/><ellipse cx="330" cy="168" rx="62" ry="40" fill="none" stroke="#16101f" stroke-width="18"/><path d="M250 120 L292 148" stroke="#16101f" stroke-width="18" stroke-linecap="round"/></g>
      <circle cx="250" cy="120" r="10" fill="#5d6274"/></svg>
    <div id="papel7" class="f-papel"></div>
    <div class="tit tinta" id="tit7">${lineas([X.precioTit])}</div>
    <div id="empiezan">${hl(X.empiezan)}</div>
    <div id="aprobado">${X.aprobado}</div>`);
  const CORTE7 = 980;   // la línea del corte, en px del recibo largo
  const bl7 = [[["cab", X.recLargoCab]], [["sep"]], ...perd.slice(0, 11).map(bloquePerdida)];
  const trozoA = Recibo({ id: "rec7a", padre: "#trozoA", x: 0, ranuraY: 0, ancho: 720, ventana: 2400, ranura: false, bloques: bl7 });
  const trozoB = Recibo({ id: "rec7b", padre: "#trozoB", x: 0, ranuraY: 0, ancho: 720, ventana: 2400, ranura: false, bloques: bl7 });
  $("#trozoA").style.clipPath = `inset(0 0 ${2400 - CORTE7}px 0)`;
  $("#trozoB").style.clipPath = `inset(${CORTE7}px 0 0 0)`;
  const RANURA7 = 1050;
  const rec7 = Recibo({ id: "rec7", padre: "#s7", x: 135, ranuraY: RANURA7, ancho: 740, sentido: "arriba", ventana: 620, bloques: X.recPlan.map((f) => [f]) });
  rec7.el.style.zIndex = 4;
  rec7.el.style.transformOrigin = "50% 0%";
  // 8. Negro: el borrador en máximo 2 días
  const m = X.mini;
  esc("s8", "f-negro", `<div class="tit" id="tit8">${lineas([X.hoy1, X.hoy2])}</div>
    <div class="dias"><div class="dia" id="dia1"><div class="rot">${X.dia1}</div><div class="q" id="q1"><span class="ok">${I.check("#fff", 24)}</span>${X.formulario}</div></div>
      <div class="dia" id="dia2"><div class="rot">${X.dia2}</div><div class="q" id="q2"><span class="ok">${I.check("#fff", 24)}</span>${X.listo}</div></div></div>
    <div id="hilo8"></div><div id="punto8"></div>
    <div class="listo" id="listo"><div class="mini"><div class="h">${m.negocio}</div><div class="hero">${m.servicio}</div><div class="hs">${m.horas.map((h) => `<span>${h}</span>`).join("")}</div><div class="bt">${m.boton}</div></div>
      <div><h3>${X.listo}</h3><p>${X.listoSub}</p></div></div>`);
  // 9. Cierre: logo, dirección ya escrita, botón y letra chica; la ranura del gancho
  esc("s9", "f-mezcla", `<img id="logo9" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div id="ranura9"></div>
    <div id="url9">${X.url}<i id="raya9"></i></div><div id="cta9">${X.cta} ${I.flecha("#fff")}</div><div id="chico9">${X.chico}</div>`);

  // Encima: el teléfono neutro y los anillos de toque
  const tel = document.createElement("div"); tel.id = "tel"; tel.innerHTML = '<div class="pantalla"></div>'; $("#root").insertBefore(tel, $("#sitio"));
  const toques = (S && S.toques) || [];
  $("#encima").innerHTML = toques.map((q, i) => `<div class="onda" id="onda${i}"></div><div class="anillo" id="anillo${i}"></div>`).join("");

  // ================= Línea de tiempo =================
  const sale = "power2.out", entra = "power2.in", empuje = "power2.inOut";
  const mascara = (sel, t, paso = 0.12) => document.querySelectorAll(sel + " .m > span").forEach((s, i) =>
    tl.fromTo(s, { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: true }, t + i * paso));
  const llega = (q, t, dy = 50) => tl.fromTo(q, { opacity: 0, y: dy }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, t);
  const escenas = ["#s12", "#s3", "#s4", "#s5", "#s6", "#s7", "#s8", "#s9"].filter((s) => $(s));
  escenas.forEach((s, i) => { if (i) { $(s).style.opacity = 0; tl.set(s, { opacity: 0 }, 0); } });
  $("#tel").style.opacity = 0; $("#sitio").style.opacity = 0;
  // Empuje: la escena nueva entra (desde abajo o la derecha) y la vieja se corre; las dos opacas.
  const empuja = (vieja, nueva, t, dir) => {
    const ini = dir === "abajo" ? { y: 1920, x: 0 } : { x: 1080, y: 0 };
    const fin = dir === "abajo" ? { y: -520 } : { x: -420 };
    tl.set(nueva, { opacity: 1, ...ini }, t - 0.02);   // aparece ya fuera de cuadro: nunca un cuadro en su lugar antes del empuje
    tl.fromTo(nueva, ini, { x: 0, y: 0, duration: 0.44, ease: empuje, immediateRender: false }, t);
    tl.to(vieja, { ...fin, duration: 0.44, ease: empuje }, t);
    tl.set(vieja, { opacity: 0 }, t + 0.46);
  };
  // Anillo de toque (2D) sobre la grabación: entra, aprieta, onda y se va.
  const POS_TEL = { x: 82, y: 362, kx: 556 / (S ? S.vw : 390), ky: 956 / (S ? S.vh : 670) };
  const anillo = (i, t, dx) => {
    const q = toques[i]; if (!q) return;
    const x = POS_TEL.x + dx + q.x * POS_TEL.kx, y = POS_TEL.y + q.y * POS_TEL.ky;
    tl.set([`#anillo${i}`, `#onda${i}`], { left: x, top: y }, 0);
    tl.fromTo(`#anillo${i}`, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.22, ease: sale }, t - 0.32);
    tl.to(`#anillo${i}`, { scale: 0.84, duration: 0.12, ease: "sine.inOut", yoyo: true, repeat: 1 }, t - 0.05);
    tl.fromTo(`#onda${i}`, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.5, duration: 0.45, ease: sale, immediateRender: false }, t);
    tl.to(`#anillo${i}`, { opacity: 0, duration: 0.22, ease: "sine.inOut" }, t + 0.32);
  };

  // ---- 1. Gancho: ya imprime en el cuadro 0; el total sube de $40 a $800 ----
  tl.fromTo("#tit1 .m > span", { y: 16 }, { y: 0, duration: 0.5, ease: sale }, 0);
  tl.set("#tit2 .m > span", { yPercent: 110 }, 0);
  tl.set(largo.papel, { y: largo.y(L0) }, 0);
  const T3 = E.c3 + 0.45;
  imprime(largo, 0, L0, L0 + V1 * T3, V1);
  const T800 = E.ochocientos + 0.3;
  tl.fromTo("#totnum", { innerText: 40 }, { innerText: 800, snap: { innerText: 40 }, duration: T800 - 0.05, ease: "none" }, 0.05);
  tl.fromTo("#cuenta .tot", { scale: 1 }, { scale: 1.06, duration: 0.2, ease: sale, yoyo: true, repeat: 1, transformOrigin: "0% 60%" }, T800);
  // ---- 2. «Sigue imprimiendo…»: el titular cambia, la cuenta baja y la cámara sigue al papel ----
  tl.to("#tit1 .m > span", { yPercent: -110, duration: 0.36, ease: entra, stagger: 0.06 }, E.c2);
  mascara("#tit2", E.c2 + 0.28);
  tl.to(["#cuenta", "#tapa1"], { y: 900, duration: 0.5, ease: entra }, E.c2 + 0.05);
  tl.fromTo("#cabeza1", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "sine.inOut" }, E.c2 + 0.1);
  const CAM0 = E.c2 + 0.15, VCAM = V1 * 0.9;
  tl.fromTo("#mundo1", { y: 0 }, { y: -VCAM * 0.25, duration: 0.5, ease: "power1.in", immediateRender: false }, CAM0);
  tl.to("#mundo1", { y: -VCAM * (0.25 + (T3 - CAM0 - 0.5)), duration: T3 - CAM0 - 0.5, ease: "none" }, CAM0 + 0.5);
  // El papel llega al piso y se enrolla (el rollo crece con lo que sigue saliendo).
  const tPiso = (PISO - RANURA1 - L0) / V1;
  tl.fromTo(rollo, { height: 0, top: PISO }, { height: 180, top: PISO - 180, duration: T3 - tPiso, ease: "none", immediateRender: false }, tPiso);

  // ---- 3. Las apps: el editor sin marca, el cursor perdido y el plumón ----
  empuja("#s12", "#s3", E.c3, "abajo");
  mascara("#tit3", E.c3 + 0.3);
  tl.fromTo(".editor", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: sale }, E.c3 + 0.42);
  const ruta = [[700, 1180], [560, 840], [400, 720], [770, 760], [620, 930], [330, 1000], [540, 1110], [800, 900], [470, 800]];
  tl.set("#cursor", { x: ruta[0][0], y: ruta[0][1], opacity: 0 }, 0);
  tl.to("#cursor", { opacity: 1, duration: 0.25 }, E.c3 + 0.6);
  const tR0 = E.c3 + 0.75, tR1 = E.toca - 0.1, dR = (tR1 - tR0) / (ruta.length - 1);
  ruta.slice(1).forEach((p, i) => tl.to("#cursor", { x: p[0], y: p[1], duration: dR, ease: "sine.inOut" }, tR0 + i * dR));
  const trazo = $("#trazo");
  const largoTrazo = 1150;
  tl.set(trazo, { attr: { "stroke-dasharray": largoTrazo, "stroke-dashoffset": largoTrazo } }, 0);
  tl.to(trazo, { attr: { "stroke-dashoffset": 0 }, duration: 0.36, ease: "power1.inOut" }, E.toca - 0.05);

  // ---- 4. El sitio real: el teléfono entra con la escena; sello en su propia columna ----
  empuja("#s3", "#s4", E.c4, "derecha");
  tl.set(["#tel", "#sitio"], { opacity: 1, x: 1080 }, E.c4 - 0.02);
  tl.fromTo(["#tel", "#sitio"], { x: 1080 }, { x: 0, duration: 0.44, ease: empuje, immediateRender: false }, E.c4);
  tl.set(["#tel", "#sitio"], { opacity: 0 }, 0);
  tl.fromTo("#real", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, E.c4 + 0.4);
  const tSello = E.hacemos + 0.25;
  tl.fromTo("#sello", { opacity: 0, scale: 1.5, rotation: -14 }, { opacity: 1, scale: 1, rotation: -6, duration: 0.24, ease: entra }, tSello);
  tl.to("#sello", { keyframes: { y: [0, 8, -3, 0] }, duration: 0.24, ease: "none" }, tSello + 0.24);
  if (S) anillo(0, S.t0 + toques[0].t, 0);

  // ---- 5. Negro: el teléfono se centra, elige 22 y 11:00 AM; reloj 2:13 AM, recibo y dos calendarios ----
  tl.to(["#sello", "#real"], { opacity: 0, y: -40, duration: 0.3, ease: entra }, E.c5 - 0.55);
  empuja("#s4", "#s5", E.c5, "abajo");
  const DX5 = 145;
  tl.to(["#tel", "#sitio"], { x: DX5, duration: 0.44, ease: empuje }, E.c5 - 0.25);
  if (S) { anillo(1, S.t0 + toques[1].t, DX5); anillo(2, S.t0 + toques[2].t, DX5); }
  tl.to(["#tel", "#sitio"], { y: 1500, duration: 0.42, ease: entra }, E.reloj);
  tl.set(["#tel", "#sitio"], { opacity: 0 }, E.reloj + 0.44);
  mascara("#reloj5", E.reloj + 0.12);
  tl.fromTo("#reservado > span", { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: true }, E.reloj + 0.32);
  tl.set(rec5.papel, { y: rec5.y(0) }, 0);
  tl.fromTo(rec5.el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35, ease: sale }, E.reloj + 0.3);
  const tImp5 = imprime(rec5, E.reloj + 0.6, 0, rec5.H, 300);
  tl.fromTo("#cal1", { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, Math.max(tImp5 + 0.1, E.calendario - 0.2));
  tl.fromTo("#cal2", { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, Math.max(tImp5 + 0.25, E.calendario - 0.05));
  tl.to("#cal2", { borderColor: "rgba(185, 140, 255, 1)", duration: 0.3, ease: "sine.inOut" }, E.suyo - 0.05);

  // ---- 6. El texto 1 hora antes (si está) ----
  let antes7 = "#s5";
  if (REC) {
    empuja("#s5", "#s6", E.c6, "abajo");
    tl.fromTo("#s6 .rot", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.36, ease: sale }, E.c6 + 0.3);
    tl.fromTo("#sms", { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c6 + 0.4);
    tl.fromTo("#smschico", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.36, ease: sale }, E.c6 + 0.62);
    antes7 = "#s6";
  }

  // ---- 7. Los dos recibos: tijeras, el largo se va, el corto se imprime y el sello ----
  empuja(antes7, "#s7", E.c7, "derecha");
  [trozoA, trozoB].forEach((r) => tl.set(r.papel, { y: r.y(r.H) }, 0));
  tl.set("#largo7", { y: 0 }, 0);
  const tCorte = E.corte;
  // Las tijeras: entran por la derecha con las hojas abiertas, cortan y se van.
  const TJ = { x: 390, y: 660 };
  tl.set("#tijeras", { x: 1100, y: TJ.y, rotation: -4, scale: 1.5, transformOrigin: "250px 120px", opacity: 1 }, 0);
  tl.set("#hojaA", { rotation: -13 }, 0); tl.set("#hojaB", { rotation: 13 }, 0);
  tl.to("#tijeras", { x: TJ.x, duration: 0.38, ease: sale }, tCorte - 0.46);
  tl.to("#hojaA", { rotation: 0, duration: 0.2, ease: "power2.in" }, tCorte - 0.18);
  tl.to("#hojaB", { rotation: 0, duration: 0.2, ease: "power2.in" }, tCorte - 0.18);
  tl.to("#tijeras", { x: 1500, duration: 0.4, ease: entra }, tCorte + 0.12);
  tl.set("#tijeras", { opacity: 0 }, tCorte + 0.55);
  tl.to("#trozoA", { y: -1400, duration: 0.55, ease: entra }, tCorte + 0.1);
  tl.to("#trozoB", { y: 1700, rotation: 7, duration: 0.6, ease: entra }, tCorte + 0.1);
  tl.fromTo("#papel7", { y: 1920 }, { y: 0, duration: 0.44, ease: empuje }, tCorte + 0.18);
  mascara("#tit7", tCorte + 0.5);
  tl.set(rec7.papel, { y: rec7.y(0) }, 0);
  tl.fromTo(rec7.el, { opacity: 0, y: 50, scale: 1.16 }, { opacity: 1, y: 0, scale: 1.16, duration: 0.36, ease: sale }, tCorte + 0.55);
  // Imprime a velocidad constante (300 px/s) y frena: cada renglón sale en su palabra (escenas.py, EV.imp7).
  E.imp7.forEach(([t0, La, Lb]) => imprime(rec7, t0, La, Lb, 240));
  tl.fromTo("#empiezan", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, E.empiezan - 0.15);
  tl.fromTo("#aprobado", { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.24, ease: entra }, E.apruebas - 0.1);

  // ---- 8. Por qué hoy: día 1, día 2 y el borrador listo ----
  empuja("#s7", "#s8", E.c8, "abajo");
  mascara("#tit8", E.c8 + 0.3);
  tl.fromTo("#dia1", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, E.c8 + 0.5);
  tl.fromTo("#dia2", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, E.c8 + 0.62);
  tl.fromTo("#q1", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale }, E.formulario - 0.05);
  tl.set("#q2", { opacity: 0 }, 0);
  tl.fromTo(["#hilo8", "#punto8"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.inOut" }, E.c8 + 0.7);
  tl.fromTo("#punto8", { x: 0 }, { x: 68, duration: Math.max(0.6, E.dias - E.formulario - 0.4), ease: "none" }, E.formulario + 0.3);
  tl.to("#dia2", { borderColor: "rgba(185, 140, 255, .9)", duration: 0.3, ease: "sine.inOut" }, E.dias);
  tl.fromTo("#q2", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale, immediateRender: false }, E.dias + 0.05);
  tl.fromTo("#listo", { opacity: 0, y: 120 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.dias + 0.12);

  // ---- 9. Cierre: todo entra escrito, queda quieto ----
  empuja("#s8", "#s9", E.c9, "derecha");
  tl.fromTo("#logo9", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c9 + 0.3);
  tl.fromTo("#url9", { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c9 + 0.42);
  tl.fromTo("#cta9", { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.4, ease: sale }, E.c9 + 0.6);
  tl.fromTo("#chico9", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale }, E.c9 + 0.78);
  tl.fromTo("#ranura9", { opacity: 0, scaleX: 0.8 }, { opacity: 1, scaleX: 1, duration: 0.4, ease: sale }, E.c9 + 0.9);

  // ---------- Deriva: la cámara se acerca despacio en las escenas que quedan quietas ----------
  const deriva = (sel, t0, t1, a = 1.025) => tl.fromTo(sel, { scale: 1 }, { scale: a, duration: t1 - t0, ease: "none", transformOrigin: "47% 45%", immediateRender: false }, t0);
  deriva("#s5", E.reloj + 0.2, (REC ? E.c6 : E.c7) + 0.44, 1.035);
  if (REC) deriva("#s6", E.c6 + 0.44, E.c7 + 0.44, 1.035);
  deriva("#s7", E.corte + 0.6, E.c8 + 0.44, 1.04);
  deriva("#s8", E.c8 + 0.44, E.c9 + 0.44, 1.035);
  deriva("#s9", E.c9 + 0.44, E.fin_u + 0.3, 1.025);
  tl.fromTo("#raya9", { scaleX: 0 }, { scaleX: 1, duration: Math.max(0.6, E.fin_u - E.u0), ease: "none", transformOrigin: "0% 50%" }, E.u0);
  tl.to("#cta9", { scale: 1.06, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 1 }, E.fin_u);

  // ---------- Grano: se mueve 15 veces por segundo ----------
  for (let t = 0, k = 0; t < E.dur; t += 1 / 15, k++) tl.set("#grano", { backgroundPosition: `${(k * 137) % 400}px ${(k * 251) % 400}px` }, t);

  // ---------- Subtítulos (franja 1336–1490) ----------
  const CORTES = [E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9].filter((c) => c !== undefined);
  window.CORTES_X = CORTES;
  const T = (window.SUBS || []).map((s, i, all) => {
    const next = all[i + 1];
    const end = !next ? s.t1 + 0.3 : next.clip === s.clip ? next.t0 : Math.min(s.t1 + 0.5, next.t0);
    return { s, t0: s.t0, end: Math.min(end, E.c9 - 0.05) };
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

  // Nada se sale: la dirección se achica si no cabe (después de cargar las letras).
  document.fonts.ready.then(() => {
    // Cada línea de titular cabe en una sola línea (si no, la letra baja).
    document.querySelectorAll(".tit").forEach((t) => {
      const spans = [...t.querySelectorAll(".m > span")];
      let fs = parseFloat(getComputedStyle(t).fontSize);
      while (spans.some((s) => s.scrollWidth > t.clientWidth + 1) && fs > 60) { fs -= 2; t.style.fontSize = fs + "px"; }
    });
    const u = $("#url9");
    const max = 870;
    if (u.scrollWidth > max) u.style.fontSize = Math.floor(76 * max / u.scrollWidth) + "px";
    window.__timelines["main"] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
  });
})();
