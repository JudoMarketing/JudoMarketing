// «Judo Marketing: plan Citas» v7 «Dos recibos»: arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados a
// las palabras de la voz por escenas.py) y los toques de la grabación real de
// sitio.js (SITIO). Todo movimiento dura 0.2 s (6 cuadros) o más; nada aparece
// ni desaparece de golpe. Los cortes son empujes (las dos escenas opacas).
// v7 (dirección y auditoría de la v6):
// - La escala es el chiste: el recibo de lo que se va siempre es enorme (80 % del
//   ancho en el gancho y en la reserva, de punta a punta en el precio) y el de Judo
//   siempre es chico (620 px, cinco renglones).
// - Todo el contenido vive entre y=240 y y=1340. Los subtítulos van en un carril
//   fijo (1384 a 1516) y nada entra ahí mientras hay uno; por eso los empujes con
//   contenido van de lado (un empuje desde abajo pasaría por el carril).
// - El recibo de las pérdidas imprime renglones de varios negocios de citas, todos
//   distintos, y llega al piso (y=1340), donde se amontona.
// - El sitio de Johan va en un teléfono alto, en un solo recorrido, sin precio encima.
// - En el precio, unas tijeras oscuras y grandes cortan el recibo por la línea de
//   puntos; la mitad de abajo cae; medio segundo de silencio; el recibo chico imprime.
// Lo que depende del tiempo de forma continua (la impresión, la pila, la cámara del
// gancho, las tijeras) se calcula con una sola función del segundo t (pinta), que
// corre en cada cuadro: nada se lee del cuadro anterior.
// EV.recordatorio = false (opciones.json) deja fuera la escena 6.
(function () {
  const E = window.EV, X = window.TX, S = window.SITIO;
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  const $ = (q) => document.querySelector(q);
  const hl = (s) => s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const REC = E.recordatorio !== false && E.c6 !== undefined;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const io = gsap.parseEase("power2.inOut");
  const p1io = gsap.parseEase("power1.inOut");

  // ---------- iconos (dibujados aquí, sin marcas) ----------
  const I = {
    check: (c, w = 30) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><path d="M6 18 L14 26 L28 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    flecha: (c) => `<svg class="ico" width="58" height="42" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cursor: `<svg width="64" height="80" viewBox="0 0 64 80"><path d="M6 4 L6 64 L22 50 L33 74 L44 69 L33 46 L54 46 Z" fill="#16101f" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
  };
  const esc = (id, clase, html, padre = "#escenas") => { const d = document.createElement("div"); d.className = "esc " + clase; d.id = id; d.innerHTML = html; $(padre).appendChild(d); return d; };
  const lineas = (arr) => arr.map((t) => `<span class="m"><span>${hl(t)}</span></span>`).join("");

  // ================= El recibo: una sola pieza =================
  // Renglones: [tipo, izquierda, derecha, clase] (textos.js). Bloques: grupos de
  // renglones. «abajo»: la ranura arriba y el papel baja (lo nuevo queda junto a
  // la ranura); «arriba»: la ranura abajo y el papel sube. L = largo impreso (px
  // del recibo sin escalar). «escala» agranda el recibo entero (letra incluida).
  const ALTO = { cab: 66, txt: 58, par: 58, sep: 30, chico: 52, chico36: 50, hueco: 140, marca: 50 };
  const PAD = 26;
  const altoFila = (f) => (f[0] === "sep" ? ALTO.sep : f[0] === "hueco" ? ALTO.hueco : f[0] === "marca" ? ALTO.marca : f[3] === "chico" ? ALTO.chico : f[3] === "chico36" ? ALTO.chico36 : f[0] === "cab" ? ALTO.cab : ALTO.txt);
  const htmlFila = (f) => {
    const [tipo, a = "", b = "", cls = ""] = f;
    if (tipo === "sep") return `<div class="rf sep" style="height:${ALTO.sep}px"><i></i></div>`;
    if (tipo === "hueco") return `<div class="rf hueco" style="height:${ALTO.hueco}px"></div>`;
    return `<div class="rf ${tipo} ${cls}" style="height:${altoFila(f)}px"><span>${a}</span>${tipo === "par" ? `<b>${b}</b>` : ""}</div>`;
  };
  function Recibo({ id, padre, x, ranuraY, ancho = 760, escala = 1, bloques, sentido = "abajo", ventana = 1600, ranura = true, clase = "" }) {
    const filas = bloques.flat();
    const H = PAD * 2 + filas.reduce((s, f) => s + altoFila(f), 0);
    const orden = sentido === "abajo" ? [...bloques].reverse() : bloques;
    const el = document.createElement("div");
    el.className = `recibo ${sentido} ${clase}`; el.id = id;
    el.style.cssText = `left:${x}px;top:${ranuraY}px;width:${ancho}px;transform:scale(${escala});transform-origin:0 0;`;
    el.innerHTML = `${ranura ? '<div class="ranura"></div>' : ""}<div class="ventana" style="height:${ventana}px"><div class="papel corte-${sentido}" style="height:${H}px;padding:${PAD}px 0">${orden.map((b) => b.map(htmlFila).join("")).join("")}</div></div>`;
    (typeof padre === "string" ? $(padre) : padre).appendChild(el);
    const papel = el.querySelector(".papel"), ven = el.querySelector(".ventana");
    const y = (L) => (sentido === "abajo" ? L - H : ventana - L);
    return { el, papel, ven, H, y, ventana };
  }
  const bloquePerdida = (p) => [["txt", p[0]], ["txt", p[1], "", "chico"], ["par", p[2], p[3], "rojo"], ["sep"]];
  const perdidas = (n, desde = 0) => Array.from({ length: n }, (_, k) => X.perdidas[(k + desde) % X.perdidas.length]);
  const ALTO_PERD = ALTO.txt + ALTO.chico + ALTO.txt + ALTO.sep;   // 198 px por pérdida

  // La pila: pliegues de 22 px que se apilan sobre su línea; cada uno aparece cuando la pila llega a su altura.
  const FH = 22;
  const Pila = (sel, n, semilla, ancho = 800) => {
    const el = $(sel); let s = semilla;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const pl = [];
    for (let i = 0; i < n; i++) {
      const w = ancho - 30 + rnd() * 70 - Math.max(0, i - 10) * 8, dx = (rnd() - 0.5) * (40 + Math.min(i, 12) * 5), r = (rnd() - 0.5) * 3.4;
      const d = document.createElement("i"); d.className = "pl" + (rnd() > 0.35 ? " r" : "");
      d.style.cssText = `left:${540 - w / 2 + dx}px;width:${w}px;bottom:${i * FH}px`;
      el.appendChild(d); pl.push({ d, r });
    }
    return (P) => pl.forEach(({ d, r }, i) => { const f = clamp((P - i * FH) / FH, 0, 1); d.style.opacity = f > 0 ? 1 : 0; d.style.transform = `rotate(${r}deg) scaleY(${f.toFixed(3)})`; });
  };

  // ================= Escenas =================
  // 1 y 2. Negro: el recibo de lo que se va (80 % del ancho). En el 2 el fondo cambia
  // (luz morada desde abajo), «Sigue imprimiendo…», la cámara baja y el papel se amontona en el piso.
  esc("s12", "f-negro", `<div id="luz2" class="bg"></div><div id="mundo1"></div>
    <div class="piso bg" id="piso1"></div><div class="pila" id="pila1"></div><div id="tapa1" class="bg"></div><div id="banda2" class="bg"></div>
    <div class="tit" id="tit1">${lineas([X.gancho1, X.gancho2])}</div>
    <div class="tit" id="tit2">${lineas([X.sigue])}</div>
    <div id="cuenta"><div class="rot">${X.totalRot}</div><div class="tot">−$<span id="totnum">40</span><small>${X.totalSuf}</small></div><div class="ej">${X.ejemplo}</div></div>`);
  const S1 = 864 / 760, X1 = 108, RAN1 = 520, PISO = 1340, CAM = 460, L0 = 270, V1 = 85, PLEG = 0.33, PMAX1 = 14 * FH;
  const largo = Recibo({ id: "rec1", padre: "#mundo1", x: X1, ranuraY: RAN1, ancho: 760, escala: S1, ventana: 2000,
    bloques: [[["marca", X.marca]], [["cab", X.recLargoCab]], [["sep"]], ...perdidas(14, 0).map(bloquePerdida)] });
  $("#piso1").style.top = PISO + "px";
  $("#pila1").style.top = PISO + "px";
  const pila1 = Pila("#pila1", 14, 7, 840);
  // Velocidad de la impresora: constante en el gancho, 2x al empezar el chiste y 4x después (rampas de 0.3 s).
  const tA = E.c2 + 0.15, tB = tA + 0.3, tC = E.c2 + 1.45, tD = tC + 0.3;
  const L1 = (t) => {
    let L = L0 + V1 * Math.min(t, tA);
    if (t > tA) { const u = Math.min(t, tB) - tA; L += V1 * u + (V1 / 0.3) * u * u / 2; }
    if (t > tB) L += 2 * V1 * (Math.min(t, tC) - tB);
    if (t > tC) { const u = Math.min(t, tD) - tC; L += 2 * V1 * u + (2 * V1 / 0.3) * u * u / 2; }
    if (t > tD) L += 4 * V1 * (t - tD);
    return Math.min(L, largo.H);
  };
  const cam1 = (t) => CAM * io(clamp((t - E.c2 - 0.1) / 1.6, 0, 1));

  // 3. Papel: la plantilla de las apps
  const blqs = [0, 1, 2, 3, 4, 5].map((i) => `<div class="blq">${[0, 1].map((j) => `<i style="top:${24 + j * 24}px;${j ? "right:44px" : ""}"></i>`).join("")}</div>`).join("");
  esc("s3", "f-papel", `<div class="tit tinta" id="tit3">${lineas([X.apps1, X.apps2])}</div>
    <div class="editor"><div class="barra"><span class="paso">${X.paso}</span><span class="bts"><span class="bt">${X.vistaPrevia}</span><span class="bt">${X.publicar}</span></span></div>
      <div class="lado">${blqs}</div>
      <div class="lienzo"><div class="suelta"><span class="mas">+</span>${X.arrastra}</div>
        <div class="vacio" style="top:380px;width:70%"></div><div class="vacio" style="top:436px;width:52%"></div><div class="vacio" style="top:512px;width:84%"></div><div class="vacio" style="top:568px;width:40%"></div></div></div>
    <div id="cursor">${I.cursor}</div>
    <svg id="plumon" viewBox="0 0 1080 1920"><path id="trazo" d="M140 1230 C 380 1030, 640 820, 945 585" fill="none" stroke="#7b2dff" stroke-width="42" stroke-linecap="round" opacity=".92"/></svg>`);

  // 4. Morado: el sitio real de Johan en un teléfono alto; arriba, quién es (sin precio)
  esc("s4", "f-morado", `<div class="real" id="real"><div class="rot">${X.realRot}</div><b>${X.realNombre}</b></div>`);

  // 5. Negro: el mismo teléfono (calendario); después 2:13 AM, el recibo largo vuelve y los dos calendarios
  esc("s5", "f-negro", `<div id="mundo5"></div><div id="tapa5" class="bg"></div>
    <div id="reloj5"><span class="m"><span>${X.reloj}</span></span></div><div id="reservado" class="m"><span>${X.reservado}</span></div>
    <div class="cals"><div class="calc" id="cal1"><div class="r">${I.cal("#b98cff", 44)} ${X.cal1}</div><div class="h"><span class="ok">${I.check("#fff", 28)}</span>${X.calCita}</div></div>
      <div class="calc" id="cal2"><div class="r">${I.cal("#b98cff", 44)} ${X.cal2}</div><div class="h"><span class="ok">${I.check("#fff", 28)}</span>${X.calCita}</div></div></div>`);
  const RAN5 = 600, VEN5 = (1080 - RAN5) / S1;
  const rec5 = Recibo({ id: "rec5", padre: "#mundo5", x: X1, ranuraY: RAN5, ancho: 760, escala: S1, ventana: VEN5,
    bloques: [...perdidas(3, 14).map(bloquePerdida), [...X.reserva.map((f) => f), ["sep"]]] });
  const H_RES = X.reserva.reduce((s, f) => s + altoFila(f), 0) + ALTO.sep;
  // 6. Papel: el texto 1 hora antes (se puede quitar): una tarjeta de papel con el nombre del negocio
  if (REC) esc("s6", "f-papel", `<div class="aviso6" id="aviso6"><div class="rot">${X.smsRot}</div><div class="sep"></div>
    <p>${X.smsNegocio.map((l) => `<em>${l}</em>`).join("")}${X.sms.map((l) => `<span>${l}</span>`).join("")}</p><div class="sep"></div><div class="chico">${X.smsChico.map((l) => `<span>${l}</span>`).join("")}</div></div>`);

  // 7. Morado: el recibo largo de punta a punta (dos copias: arriba y abajo de la línea de corte),
  // las tijeras oscuras, la pila de lo que cae y, en el centro, el recibo chico de Judo.
  const CUT = 780, S7 = 1040 / 760, X7L = 20, SLOT7 = -60;
  esc("s7", "f-morado", `<div class="pieza" id="pz7a"><div class="sombra7" id="sombra7"></div></div><div class="pieza" id="pz7b"></div>
    <div class="pila" id="pila7"></div><div id="rendija"></div>
    <svg id="tijeras" viewBox="0 0 400 240">
      <g id="hojaB" style="transform-origin:250px 120px"><path d="M256 110 L16 120 Q2 126 16 132 L256 146 Z" fill="#2a2140" stroke="#5a4a80" stroke-width="3"/>
        <path d="M248 126 L300 162" stroke="#16101f" stroke-width="22" stroke-linecap="round"/><ellipse cx="336" cy="180" rx="56" ry="38" fill="none" stroke="#16101f" stroke-width="22"/></g>
      <g id="hojaA" style="transform-origin:250px 120px"><path d="M256 94 L16 108 Q2 114 16 120 L256 130 Z" fill="#16101f" stroke="#5a4a80" stroke-width="3"/>
        <path d="M26 112 L250 100" stroke="#8a76b8" stroke-width="3" stroke-linecap="round"/>
        <path d="M248 114 L300 78" stroke="#16101f" stroke-width="22" stroke-linecap="round"/><ellipse cx="336" cy="60" rx="56" ry="38" fill="none" stroke="#16101f" stroke-width="22"/></g>
      <circle cx="250" cy="120" r="16" fill="#7b2dff" stroke="#16101f" stroke-width="4"/><circle cx="250" cy="120" r="6" fill="#d9c4ff"/></svg>
    <div id="grande7"><span class="m"><span>${X.grande}<small>${X.grandeSuf}</small></span></span></div>
    <div id="empiezan">${lineas(X.empiezan)}</div>
    <div id="aprobado">${X.aprobado}</div>`);
  const bl7 = perdidas(9, 15).map(bloquePerdida);
  const VEN7 = (1920 - SLOT7 + 40) / S7;
  const pz = ["#pz7a", "#pz7b"].map((q) => Recibo({ id: q.slice(1) + "r", padre: q, x: X7L, ranuraY: SLOT7, ancho: 760, escala: S7, ventana: VEN7, ranura: false, bloques: bl7 }));
  $("#sombra7").style.zIndex = 2; $("#pz7a .recibo").style.zIndex = 1;
  $("#pz7a").style.clipPath = `inset(0 0 ${1920 - CUT}px 0)`;
  $("#pz7b").style.clipPath = `inset(${CUT}px 0 0 0)`;
  $("#pila7").style.top = "1920px";
  const pila7 = Pila("#pila7", 10, 3, 960);
  // La línea de puntos de la cuarta pérdida (desde arriba) queda en CUT cuando el papel para (en el «snip»).
  const rSep = PAD + 4 * ALTO_PERD - ALTO.sep / 2;
  const L7snip = (CUT - SLOT7) / S7 - rSep + pz[0].H;
  const T7a = E.c7, T7b = E.corte, V7a = 440;                     // el papel llega rápido y frena hasta parar en el «snip»
  const L7big = (t) => { const r = clamp(T7b - t, 0, 99); return L7snip - V7a * r * r / (2 * (T7b - T7a)); };
  // Tijeras: entran con el empuje, cruzan de derecha a izquierda por la línea (dos golpes) y se van.
  const TJ0 = E.c7 + 0.25, TJX0 = 760, TJX1 = -60;
  const tijX = (t) => (t < TJ0 ? TJX0 : t < E.corte ? TJX0 + (TJX1 - TJX0) * p1io((t - TJ0) / (E.corte - TJ0)) : TJX1 - 470 * gsap.parseEase("power2.in")(clamp((t - E.corte - 0.02) / 0.34, 0, 1)));
  const RAN7 = 900, X7 = 230, ANCHO7 = 620;
  const rec7 = Recibo({ id: "rec7", padre: "#s7", x: X7, ranuraY: RAN7, ancho: ANCHO7, sentido: "arriba", ventana: 610, bloques: X.recPlan.map((f) => [f]), clase: "corto" });
  rec7.el.style.zIndex = 5;

  // 8. Negro: el borrador en máximo 2 días (hoy $0, sin tarjeta, grande y quieto toda la escena)
  const mini = [
    [0, 0, 260, 60, "#16101f"], [16, 20, 110, 20, "#fff"],
    [0, 60, 260, 116, "#7b2dff"], [16, 84, 170, 26, "#fff"], [16, 120, 116, 18, "#d9c4ff"],
    [14, 194, 70, 40, "#efe9dd"], [95, 194, 70, 40, "#efe9dd"], [176, 194, 70, 40, "#efe9dd"],
    [14, 250, 232, 18, "#e4ddd0"], [14, 276, 170, 18, "#e4ddd0"],
    [14, 300, 232, 30, "#7b2dff"],
  ];
  esc("s8", "f-negro", `<div class="tit" id="tit8">${lineas([X.hoy1, X.hoy2])}</div>
    <div id="cero8"><span class="ok">${I.check("#fff", 38)}</span>${X.hoyCero}</div>
    <div class="dias"><div class="dia" id="dia1"><div class="rot"><span class="ok" id="ok1">${I.check("#fff", 26)}</span>${X.dia1}</div><div class="q" id="q1">${X.formulario}</div></div>
      <div class="dia" id="dia2"><div class="rot"><span class="ok" id="ok2">${I.check("#fff", 26)}</span>${X.dia2}</div><div class="q" id="q2">${X.listoCorto}</div></div></div>
    <div id="hilo8"></div><div id="punto8"></div>
    <div class="listo" id="listo"><div class="mini">${mini.map(([x, y, w, h, c], i) => `<i class="mi" id="mi${i}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c}"></i>`).join("")}<span class="ok8" id="ok8">${I.check("#fff", 36)}</span></div>
      <div class="txt"><div class="lin" id="haciendo"><h3>${lineas(X.haciendo)}</h3></div><div class="lin" id="hecho"><h3>${lineas(X.listo)}</h3><p>${lineas(X.listoSub)}</p></div></div></div>`);

  // 9. Cierre: logo, la ranura de la impresora (empalma con el gancho), el ticket con la dirección, botón y letra chica
  esc("s9", "f-mezcla", `<img id="logo9" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div id="ranura9"></div>
    <div id="ticket9"><div class="papel corte-abajo"><div id="url9"><i id="marca9"></i>${X.url}<i id="raya9"></i></div></div></div>
    <div id="cta9">${X.cta} ${I.flecha("#fff")}</div><div id="chico9">${X.chico.map((c) => `<span>${c}</span>`).join("")}</div>`);

  // Encima: el teléfono neutro (alto) y los anillos de toque, recortados por su pantalla
  const tel = document.createElement("div"); tel.id = "tel"; tel.innerHTML = '<div class="pantalla"></div>'; $("#root").insertBefore(tel, $("#sitio"));
  const toques = (S && S.toques) || [];
  $("#encima").innerHTML = toques.map((q, i) => `<div class="onda" id="onda${i}"></div><div class="anillo" id="anillo${i}"></div>`).join("");

  // ================= Línea de tiempo =================
  const sale = "power2.out", entra = "power2.in", empuje = "power2.inOut";
  const mascara = (sel, t, paso = 0.12) => document.querySelectorAll(sel + " .m > span").forEach((s, i) =>
    tl.fromTo(s, { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: true }, t + i * paso));
  const escenas = ["#s12", "#s3", "#s4", "#s5", "#s6", "#s7", "#s8", "#s9"].filter((s) => $(s));
  escenas.forEach((s, i) => { if (i) { $(s).style.opacity = 0; tl.set(s, { opacity: 0 }, 0); } });
  $("#tel").style.opacity = 0; $("#sitio").style.opacity = 0;
  // Empuje: la escena nueva entra (desde abajo, la derecha o la izquierda) y la vieja se corre; las dos opacas.
  const DIRS = { abajo: [{ y: 1920, x: 0 }, { y: -520 }], derecha: [{ x: 1080, y: 0 }, { x: -420 }], izquierda: [{ x: -1080, y: 0 }, { x: 420 }] };
  const empuja = (vieja, nueva, t, dir) => {
    const [ini, fin] = DIRS[dir];
    tl.set(nueva, { opacity: 1, ...ini }, t - 0.02);   // aparece ya fuera de cuadro: nunca un cuadro en su lugar antes del empuje
    tl.fromTo(nueva, ini, { x: 0, y: 0, duration: 0.44, ease: empuje, immediateRender: false }, t);
    tl.to(vieja, { ...fin, duration: 0.44, ease: empuje }, t);
    tl.set(vieja, { opacity: 0 }, t + 0.46);
  };

  // ---- Teléfono: un punto de la grabación (px css de la vista de 390) en la pantalla ----
  const PANT = { x: 229, y: 406, w: 622, h: 918 };
  const K = PANT.w / (S ? S.vw : 390);
  // Anillo de toque: rodea el botón (no lo tapa), aprieta, onda y se va; recortado por la pantalla.
  const anillo = (i, t) => {
    const q = toques[i]; if (!q) return;
    const w = q.w * K + 26, h = q.h * K + 26, x = q.x * K, y = q.y * K;
    tl.set([`#anillo${i}`, `#onda${i}`], { left: x - w / 2, top: y - h / 2, width: w, height: h }, 0);
    tl.fromTo(`#anillo${i}`, { opacity: 0, scale: 1.2 }, { opacity: 1, scale: 1, duration: 0.26, ease: sale }, t - 0.36);
    tl.to(`#anillo${i}`, { scale: 0.93, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, t - 0.12);
    tl.fromTo(`#onda${i}`, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.35, duration: 0.45, ease: sale, immediateRender: false }, t);
    tl.to(`#anillo${i}`, { opacity: 0, duration: 0.24, ease: "sine.inOut" }, t + 0.12);
  };

  // ---- La función del segundo t ----
  const T5S = E.t5s, T5E = T5S + 0.7, V5 = 900, FRENA = V5 * 0.7 / 2;   // el recibo vuelve rápido y frena
  const L5stop = rec5.H - H_RES;
  const T5P = E.t5p, V5P = 300;
  const L5 = (t) => {
    if (t <= T5S) return L5stop - FRENA;
    if (t <= T5E) { const u = t - T5S; return L5stop - FRENA + V5 * u - (V5 / 0.7) * u * u / 2; }
    if (t <= T5P) return L5stop;
    return Math.min(rec5.H, L5stop + V5P * (t - T5P));
  };
  const V7 = 660, T7P = E.t7p;
  const L7 = (t) => clamp((t - T7P) * V7, 0, rec7.H);
  const mundo1 = $("#mundo1"), tij = $("#tijeras"), rend = $("#rendija");
  const pinta = (t) => {
    // 1 y 2: la cámara, el recibo largo y la pila en el piso (y=1340)
    const c = cam1(t);
    mundo1.style.transform = `translateY(${-c}px)`;
    const L = L1(t);
    largo.papel.style.transform = `translateY(${largo.y(L)}px)`;
    const VEN = (PISO + c - RAN1) / S1;                       // largo hasta el piso, en px del recibo
    const P = clamp((L - VEN) * S1 * PLEG, 0, PMAX1);
    largo.ven.style.height = Math.max(0, VEN - P / S1) + "px";
    pila1(P);
    // 5: el recibo largo vuelve, frena e imprime la reserva
    rec5.papel.style.transform = `translateY(${rec5.y(L5(t))}px)`;
    // 7: el recibo enorme frena hasta parar en el «snip»; las tijeras y la rendija del corte
    const L7b = L7big(t);
    pz.forEach((r) => (r.papel.style.transform = `translateY(${r.y(L7b)}px)`));
    const x = tijX(t);
    const yS = Math.min(CUT, SLOT7 + (rSep + L7b - pz[0].H) * S7);   // la línea de puntos (baja con el papel hasta parar en CUT)
    tij.style.transform = `translate(${x}px, ${yS - 132}px)`;
    const r0 = x + 275;   // la rendija nace en el eje de las tijeras
    rend.style.cssText = `left:${clamp(r0, 20, 1060)}px;top:${yS - 3}px;width:${clamp(1060 - r0, 0, 1040)}px;opacity:${t >= TJ0 && t < E.corte + 0.02 ? 1 : 0}`;
    // 7: el recibo corto se imprime rápido (0.9 s)
    rec7.papel.style.transform = `translateY(${rec7.y(L7(t))}px)`;
  };
  const drv = { t: 0 };
  tl.fromTo(drv, { t: 0 }, { t: E.dur, duration: E.dur, ease: "none", immediateRender: true, onUpdate: () => pinta(drv.t) }, 0);

  // ---- 1. Gancho: ya imprime en el cuadro 0; el total (abajo del papel, nunca encima) sube de $40 a $800 ----
  tl.fromTo("#tit1 .m > span", { y: 16 }, { y: 0, duration: 0.5, ease: sale }, 0);
  const T800 = E.ochocientos + 0.3;
  tl.fromTo("#totnum", { innerText: 40 }, { innerText: 800, snap: { innerText: 40 }, duration: T800 - 0.05, ease: "none" }, 0.05);
  tl.fromTo("#cuenta .tot", { scale: 1 }, { scale: 1.05, duration: 0.2, ease: sale, yoyo: true, repeat: 1, transformOrigin: "0% 60%" }, T800);
  // ---- 2. «Sigue imprimiendo…»: otro fondo (luz morada desde abajo); el total se va; la cámara baja; el papel se amontona ----
  tl.to("#tit1 .m > span", { yPercent: -110, duration: 0.36, ease: entra, stagger: 0.06 }, E.c2);
  tl.set("#tit2 .m > span", { yPercent: 110 }, 0);
  mascara("#tit2", E.c2 + 0.3);
  tl.to("#cuenta", { opacity: 0, y: 30, duration: 0.36, ease: entra }, E.c2);
  tl.set(["#banda2", "#luz2"], { opacity: 0 }, 0);
  tl.to("#banda2", { opacity: 1, duration: 0.4, ease: "sine.inOut" }, E.c2);
  tl.to("#luz2", { opacity: 1, duration: 0.7, ease: "sine.inOut" }, E.c2 + 0.05);
  tl.to("#tapa1", { opacity: 0, duration: 0.45, ease: "sine.inOut" }, E.c2 + 0.38);   // cuando el total ya se fue: el papel nunca pasa encima de él

  // ---- 3. Las apps: el editor sin marca, el cursor perdido y el plumón ----
  empuja("#s12", "#s3", E.c3, "izquierda");
  mascara("#tit3", E.c3 + 0.06);
  const ruta = [[700, 1200], [560, 860], [420, 740], [780, 780], [620, 950], [340, 1020], [560, 1130], [820, 920], [480, 820]];
  tl.set("#cursor", { x: ruta[0][0], y: ruta[0][1], opacity: 0, scale: 1.5, transformOrigin: "0% 0%" }, 0);
  tl.to("#cursor", { opacity: 1, duration: 0.25 }, E.c3 + 0.5);
  const tR0 = E.c3 + 0.65, tR1 = E.toca - 0.1, dR = (tR1 - tR0) / (ruta.length - 1);
  ruta.slice(1).forEach((p, i) => tl.to("#cursor", { x: p[0], y: p[1], duration: dR, ease: "sine.inOut" }, tR0 + i * dR));
  const trazo = $("#trazo");
  const largoTrazo = 1180;
  tl.set(trazo, { attr: { "stroke-dasharray": largoTrazo, "stroke-dashoffset": largoTrazo } }, 0);
  tl.to(trazo, { attr: { "stroke-dashoffset": 0 }, duration: 0.36, ease: "power1.inOut" }, E.toca - 0.05);

  // ---- 4. El sitio real: el teléfono alto entra con el empuje y la grabación corre de un tirón ----
  empuja("#s3", "#s4", E.c4, "derecha");
  const telefono = ["#tel", "#sitio", "#encima"];
  tl.set(telefono, { opacity: 0 }, 0);
  tl.set(telefono, { opacity: 1, x: 1080 }, E.c4 - 0.02);
  tl.fromTo(telefono, { x: 1080 }, { x: 0, duration: 0.44, ease: empuje, immediateRender: false }, E.c4);
  tl.set("#real", { opacity: 0 }, 0);
  tl.fromTo("#real", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c4 + 0.4);
  if (S) anillo(0, S.t0 + toques[0].t);

  // ---- 5. Negro: el mismo teléfono (toques en 22 y 11:00 AM); 2:13 AM, el recibo vuelve, dos calendarios ----
  empuja("#s4", "#s5", E.c5, "abajo");          // solo se mueve el fondo y el rótulo (hacia arriba): nada pasa por el carril
  if (S) { anillo(1, S.t0 + toques[1].t); anillo(2, S.t0 + toques[2].t); }
  tl.to(telefono, { opacity: 0, duration: 0.3, ease: "sine.inOut" }, E.reloj);
  tl.set(telefono, { opacity: 0 }, E.reloj + 0.32);
  tl.set(["#reloj5 .m > span", "#reservado > span"], { yPercent: 110 }, 0);
  mascara("#reloj5", E.reloj + 0.3);          // el teléfono ya se fue (nada se ve a través de él)
  tl.fromTo("#reservado > span", { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: false }, E.reloj + 0.5);
  tl.set("#mundo5", { opacity: 0 }, 0);
  tl.fromTo("#mundo5", { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 0.42, ease: sale, immediateRender: false }, E.reloj + 0.32);
  tl.set(["#cal1", "#cal2"], { opacity: 0 }, 0);
  tl.fromTo("#cal1", { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.calendario - 0.2);
  tl.fromTo("#cal2", { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, Math.max(E.calendario + 0.1, E.suyo - 0.3));
  tl.to("#cal2", { borderColor: "rgba(185, 140, 255, 1)", duration: 0.3, ease: "sine.inOut" }, E.suyo - 0.05);

  // ---- 6. El texto 1 hora antes (si está): la tarjeta de papel ya viene en el empuje ----
  let antes7 = "#s5";
  if (REC) {
    empuja("#s5", "#s6", E.c6, "izquierda");
    tl.fromTo("#aviso6", { y: 40, rotation: -1.2 }, { y: 0, rotation: 0, duration: 0.9, ease: sale, immediateRender: false }, E.c6 + 0.1);
    document.querySelectorAll("#aviso6 .chico span").forEach((sp, i) => {
      const mk = document.createElement("i"); mk.className = "barre6"; sp.appendChild(mk);
      tl.set(mk, { scaleX: 0 }, 0);
      tl.to(mk, { scaleX: 1, duration: 0.4, ease: "power1.inOut" }, E.c6 + 0.6 + i * 0.45);
    });
    antes7 = "#s6";
  }

  // ---- 7. Los dos recibos: el largo enorme; tijeras; cae la mitad de abajo; silencio; el corto imprime en el centro ----
  empuja(antes7, "#s7", E.c7, "derecha");
  tl.set("#hojaA", { rotation: -15, svgOrigin: "250 120" }, 0); tl.set("#hojaB", { rotation: 15, svgOrigin: "250 120" }, 0);
  [["#hojaA", -15], ["#hojaB", 15]].forEach(([h, r]) => {
    tl.to(h, { rotation: 0, duration: 0.2, ease: entra }, TJ0);                // cierra (snip 1)
    tl.to(h, { rotation: r, duration: 0.2, ease: sale }, TJ0 + 0.2);           // abre
    tl.to(h, { rotation: 0, duration: 0.2, ease: entra }, E.corte - 0.2);      // cierra (snip 2: el papel se separa)
  });
  tl.set("#tijeras", { opacity: 1 }, 0);
  tl.set("#tijeras", { opacity: 0 }, E.corte + 0.4);
  // La mitad de abajo cae (gravedad) y se amontona abajo; la de arriba queda colgando, en sombra.
  tl.to("#pz7b", { y: 1240, rotation: 7, duration: 0.4, ease: "power2.in", transformOrigin: `50% ${CUT}px` }, E.corte + 0.02);
  tl.set("#pz7b", { opacity: 0 }, E.corte + 0.44);
  tl.set("#pila7", { opacity: 0 }, 0);
  tl.set("#pila7", { opacity: 1 }, E.corte + 0.3);
  const pilaP = { p: 0 };
  tl.fromTo(pilaP, { p: 0 }, { p: 10 * FH, duration: 0.3, ease: "sine.out", immediateRender: false, onUpdate: () => pila7(pilaP.p) }, E.corte + 0.3);
  tl.to("#pila7", { keyframes: { y: [0, 6, -2, 0] }, duration: 0.42, ease: "none" }, E.corte + 0.6);
  tl.set("#sombra7", { opacity: 0 }, 0);
  tl.to("#sombra7", { opacity: 1, duration: 0.45, ease: "sine.inOut" }, E.corte + 0.2);
  tl.set("#pz7ar", { filter: "blur(0px)" }, 0);
  tl.to("#pz7ar", { filter: "blur(2.5px)", duration: 0.45, ease: "sine.inOut" }, E.corte + 0.2);   // queda de fondo: en sombra y desenfocada
  // El recibo chico: su ranura aparece con «¿El precio?»; imprime y «Diseño $0» sale con «diseño».
  tl.set("#rec7", { opacity: 0 }, 0);
  tl.fromTo("#rec7", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.3, ease: sale, immediateRender: false }, E.corte + 0.42);
  pila7(0);
  tl.set(["#grande7 .m > span", "#empiezan .m > span"], { yPercent: 135 }, 0);
  tl.fromTo("#grande7 .m > span", { yPercent: 135 }, { yPercent: 0, duration: 0.38, ease: sale, immediateRender: false }, E.sesenta - 0.06);
  document.querySelectorAll("#empiezan .m > span").forEach((s, i) => tl.fromTo(s, { yPercent: 135 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: false }, E.empiezan - 0.15 + i * 0.14));
  const filaHosting = [...rec7.papel.querySelectorAll(".rf.par")].find((r) => r.textContent.includes("60"));
  if (filaHosting) {
    const mk = document.createElement("i"); mk.className = "marcador"; filaHosting.appendChild(mk);
    tl.set(mk, { scaleX: 0 }, 0);
    tl.to(mk, { scaleX: 1, duration: 0.4, ease: "power1.inOut" }, E.sesenta + 0.05);
  }
  tl.set("#aprobado", { opacity: 0, rotation: -7 }, 0);
  tl.fromTo("#aprobado", { opacity: 0, scale: 1.6, rotation: -12 }, { opacity: 1, scale: 1, rotation: -7, duration: 0.3, ease: "power1.in", immediateRender: false }, E.apruebas - 0.12);
  tl.to("#aprobado", { keyframes: { scale: [1, 0.96, 1.015, 1] }, duration: 0.45, ease: "none" }, E.apruebas + 0.18);

  // ---- 8. Por qué hoy: «Hoy $0, sin tarjeta» grande desde el principio; día 1, día 2 y el borrador ----
  empuja("#s7", "#s8", E.c8, "izquierda");
  mascara("#tit8", E.c8 + 0.06);
  tl.set(["#ok1", "#ok2", "#cero8", "#q1", "#q2", "#hilo8", "#punto8", "#ok8", "#hecho .m > span"], { opacity: 0 }, 0);
  tl.fromTo("#cero8", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c8 + 0.32);
  tl.to("#cero8", { scale: 1.04, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 1, transformOrigin: "0% 50%" }, E.c8 + 0.8);
  tl.fromTo("#q1", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale, immediateRender: false }, E.formulario - 0.05);
  tl.fromTo("#ok1", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.formulario + 0.1);
  tl.fromTo("#ok2", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.dias + 0.1);
  tl.fromTo(["#hilo8", "#punto8"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.inOut", immediateRender: false }, E.formulario + 0.1);
  tl.fromTo("#punto8", { x: 0 }, { x: 48, duration: Math.max(0.6, E.dias - E.formulario - 0.5), ease: "none" }, E.formulario + 0.3);
  tl.to("#dia2", { borderColor: "rgba(185, 140, 255, .95)", duration: 0.3, ease: "sine.inOut" }, E.dias - 0.1);
  tl.fromTo("#q2", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale, immediateRender: false }, E.dias);
  const nMi = mini.length, tM0 = E.c8 + 0.5, dM = (E.dias - 0.2 - tM0) / nMi;
  tl.set(".mi", { opacity: 0 }, 0);
  for (let i = 0; i < nMi; i++) tl.fromTo(`#mi${i}`, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, ease: sale, immediateRender: false }, tM0 + i * dM);
  mascara("#haciendo", E.c8 + 0.3);
  tl.to("#haciendo .m > span", { yPercent: -110, duration: 0.3, ease: entra, stagger: 0.05 }, E.dias - 0.05);
  tl.fromTo("#hecho .m > span", { opacity: 1, yPercent: 110 }, { opacity: 1, yPercent: 0, duration: 0.4, ease: sale, stagger: 0.1, immediateRender: false }, E.dias + 0.25);
  tl.fromTo("#ok8", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.dias + 0.1);

  // ---- 9. Cierre: el ticket con la dirección sale de la ranura; todo queda quieto ----
  empuja("#s8", "#s9", E.c9, "derecha");
  tl.set("#ticket9 .papel", { y: -240 }, 0);
  tl.fromTo("#ticket9 .papel", { y: -240 }, { y: 0, duration: 0.5, ease: sale, immediateRender: false }, E.c9 + 0.3);
  tl.set(["#cta9", "#chico9"], { opacity: 0 }, 0);
  tl.fromTo("#cta9", { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.4, ease: sale, immediateRender: false }, E.c9 + 0.55);
  tl.fromTo("#chico9", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c9 + 0.72);
  tl.fromTo("#raya9", { scaleX: 0 }, { scaleX: 1, duration: Math.max(0.6, E.fin_u - E.u0), ease: "none", transformOrigin: "0% 50%" }, E.u0);
  // Mientras la voz lee la dirección, un resaltado lila la recorre al mismo paso; después, todo quieto.
  tl.fromTo("#marca9", { scaleX: 0 }, { scaleX: 1, duration: Math.max(0.6, E.fin_u - E.u0), ease: "none", transformOrigin: "0% 50%" }, E.u0);
  tl.to("#cta9", { scale: 1.06, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 1 }, E.fin_u);

  // ---------- Deriva: la cámara se acerca despacio en las escenas que quedan quietas (sin llegar al carril) ----------
  const deriva = (sel, t0, t1, a = 1.025) => tl.fromTo(sel, { scale: 1 }, { scale: a, duration: t1 - t0, ease: "none", transformOrigin: "50% 45%", immediateRender: false }, t0);
  deriva("#s3", E.c3 + 0.44, E.c4 + 0.44, 1.05);
  deriva("#s5", E.reloj + 0.6, E.c6 + 0.44, 1.03);
  if (REC) deriva("#s6", E.c6 + 0.44, E.c7 + 0.44, 1.06);
  deriva("#s7", E.t7p + 0.9, E.c8 + 0.44, 1.025);
  deriva("#s8", E.c8 + 0.44, E.c9 + 0.44, 1.045);
  deriva("#s9", E.c9 + 0.44, E.fin_u, 1.08);

  // ---------- Grano: se mueve 15 veces por segundo ----------
  for (let t = 0, k = 0; t < E.dur; t += 1 / 15, k++) tl.set("#grano", { backgroundPosition: `${(k * 137) % 400}px ${(k * 251) % 400}px` }, t);

  // ---------- Subtítulos: carril fijo, una placa por frase ----------
  const CORTES = [E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9].filter((c) => c !== undefined);
  window.CORTES_X = CORTES;
  const SUBS = (window.SUBS || []).filter((s) => !s.oculto);
  const T = SUBS.map((s, i, all) => {
    const next = all[i + 1];
    let end = !next ? s.t1 + 0.3 : next.clip === s.clip ? Math.min(next.t0, s.t1 + 0.6) : Math.min(s.t1 + 0.5, next.t0);
    if (s.t0 < E.c7 && end > E.c7 + 0.1) end = E.c7 + 0.1;   // el recibo enorme de la escena 7 llena el carril: el subtítulo ya se fue
    return { s, t0: s.t0, end: Math.min(end, E.c9 - 0.05) };
  });
  const pegado = (i) => i + 1 < T.length && Math.abs(T[i + 1].t0 - T[i].end) < 0.06 && T[i + 1].s.clip === T[i].s.clip;
  T.forEach(({ s, t0, end }, i) => {
    const el = document.createElement("div");
    el.className = "cap";
    el.innerHTML = `<span class="pl"><span>${s.txt.replace(/\*([^*]+)\*/g, "<b>$1</b>").replace("|", "<br>")}</span></span>`;
    $("#caps").appendChild(el);
    if (i > 0 && pegado(i - 1)) tl.set(el, { opacity: 1 }, t0);
    else tl.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, t0);
    if (pegado(i)) tl.set(el, { opacity: 0 }, T[i + 1].t0);
    else tl.to(el, { opacity: 0, duration: 0.2, ease: "power1.in" }, Math.max(t0 + 0.3, end - 0.2));
  });
  tl.set({}, {}, E.dur);

  // Nada se sale: los titulares y la dirección se achican si no caben (después de cargar las letras).
  document.fonts.ready.then(() => {
    document.querySelectorAll(".tit").forEach((t) => {
      const spans = [...t.querySelectorAll(".m > span")];
      let fs = parseFloat(getComputedStyle(t).fontSize);
      while (spans.some((s) => s.scrollWidth > t.clientWidth + 1) && fs > 60) { fs -= 2; t.style.fontSize = fs + "px"; }
    });
    const u = $("#url9");
    const max = 740;
    if (u.scrollWidth > max) u.style.fontSize = Math.floor(70 * max / u.scrollWidth) + "px";
    pinta(0);
    window.__timelines["main"] = tl;
    if (window.__hfForceTimelineRebind) window.__hfForceTimelineRebind();
  });
})();
