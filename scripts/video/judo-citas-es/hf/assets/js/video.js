// «Judo Marketing: plan Citas» v6 «Dos recibos»: arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados a
// las palabras de la voz por escenas.py) y los toques de la grabación real de
// sitio.js (SITIO). Todo movimiento dura 0.2 s (6 cuadros) o más; nada aparece
// ni desaparece de golpe. Los cortes son empujes (las dos escenas opacas).
// v6: el recibo largo es UN objeto que vive todo el video: imprime en el gancho,
// acelera (2x y 4x) y cae al piso en una pila que crece (el contador se queda
// fijo en −$800/mes), vuelve desde la pila para imprimir la reserva de las 2:13 AM
// y lo cortan unas tijeras planas en el precio, con el recibo corto al lado.
// Lo que depende del tiempo de forma continua (la impresión, la pila, el
// acercamiento al calendario) se calcula con una sola función del segundo t
// (pinta), que corre en cada cuadro: nada se lee del cuadro anterior.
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
  // la ranura); «arriba»: la ranura abajo y el papel sube. L = largo impreso.
  const ALTO = { cab: 66, txt: 58, par: 58, sep: 30, chico: 52, chico36: 50, hueco: 120 };
  const PAD = 26;
  const altoFila = (f) => (f[0] === "sep" ? ALTO.sep : f[0] === "hueco" ? ALTO.hueco : f[3] === "chico" ? ALTO.chico : f[3] === "chico36" ? ALTO.chico36 : f[0] === "cab" ? ALTO.cab : ALTO.txt);
  const htmlFila = (f) => {
    const [tipo, a = "", b = "", cls = ""] = f;
    if (tipo === "sep") return `<div class="rf sep" style="height:${ALTO.sep}px"><i></i></div>`;
    if (tipo === "hueco") return `<div class="rf hueco" style="height:${ALTO.hueco}px"></div>`;
    return `<div class="rf ${tipo} ${cls}" style="height:${altoFila(f)}px"><span>${a}</span>${tipo === "par" ? `<b>${b}</b>` : ""}</div>`;
  };
  function Recibo({ id, padre, x, ranuraY, ancho = 760, bloques, sentido = "abajo", ventana = 1600, ranura = true, clase = "" }) {
    const filas = bloques.flat();
    const H = PAD * 2 + filas.reduce((s, f) => s + altoFila(f), 0);
    const orden = sentido === "abajo" ? [...bloques].reverse() : bloques;
    const el = document.createElement("div");
    el.className = `recibo ${sentido} ${clase}`; el.id = id;
    el.style.cssText = `left:${x}px;top:${ranuraY}px;width:${ancho}px;`;
    el.innerHTML = `${ranura ? '<div class="ranura"></div>' : ""}<div class="ventana" style="height:${ventana}px"><div class="papel corte-${sentido}" style="height:${H}px;padding:${PAD}px 0">${orden.map((b) => b.map(htmlFila).join("")).join("")}</div></div>`;
    (typeof padre === "string" ? $(padre) : padre).appendChild(el);
    const papel = el.querySelector(".papel"), ven = el.querySelector(".ventana");
    const y = (L) => (sentido === "abajo" ? L - H : ventana - L);
    return { el, papel, ven, H, y, ventana };
  }
  const bloquePerdida = (p) => [["txt", p[0]], ["txt", p[1], "", "chico"], ["par", p[2], p[3], "rojo"], ["sep"]];
  const perdidas = (n, desde = 0) => Array.from({ length: n }, (_, k) => X.perdidas[(k + desde) % X.perdidas.length]);
  const ALTO_PERD = ALTO.txt + ALTO.chico + ALTO.txt + ALTO.sep;   // 198 px por pérdida

  // ================= Escenas =================
  // 1 y 2. Negro: el recibo de lo que se va; acelera y cae al piso en una pila.
  esc("s12", "f-negro", `<div id="mundo1"><div class="piso" id="piso1"></div><div class="pila" id="pila1"></div></div><div id="tapa1"></div>
    <div class="tit" id="tit1">${lineas([X.gancho1, X.gancho2])}</div>
    <div id="cuenta"><div class="rot">${X.totalRot}</div><div class="tot">−$<span id="totnum">40</span><small>${X.totalSuf}</small></div><div class="ej">${X.ejemplo}</div></div>`);
  const V1 = 230, L0 = 380, RAN1 = 520, ANCHO1 = 760, X1 = 160, PISO = 2350, PISO_PANT = 1300;
  const largo = Recibo({ id: "rec1", padre: "#mundo1", x: X1, ranuraY: RAN1, ancho: ANCHO1, ventana: PISO - RAN1,
    bloques: [[["cab", X.recLargoCab]], [["sep"]], ...perdidas(30).map(bloquePerdida)] });
  largo.el.style.zIndex = 1;
  $("#piso1").style.top = PISO + "px";
  // Velocidad de la impresora: normal en el gancho, 2x al empezar el chiste y 4x después (rampas de 0.3 s).
  const tA = E.c2 + 0.15, tB = tA + 0.3, tC = E.c2 + 1.45, tD = tC + 0.3;
  const L1 = (t) => {
    let L = L0 + V1 * Math.min(t, tA);
    if (t > tA) { const u = Math.min(t, tB) - tA; L += V1 * u + (V1 / 0.3) * u * u / 2; }
    if (t > tB) L += 2 * V1 * (Math.min(t, tC) - tB);
    if (t > tC) { const u = Math.min(t, tD) - tC; L += 2 * V1 * u + (2 * V1 / 0.3) * u * u / 2; }
    if (t > tD) L += 4 * V1 * (t - tD);
    return Math.min(L, largo.H);
  };
  const PLEGADO = 0.12;  // alto de la pila por px de papel que cae
  // La pila: pliegues de 22 px que se apilan; cada uno aparece cuando la pila llega a su altura.
  const FH = 22;
  const Pila = (sel, n, semilla) => {
    const el = $(sel); let s = semilla;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const pl = [];
    for (let i = 0; i < n; i++) {
      const w = 770 + rnd() * 70 - Math.max(0, i - 12) * 6, dx = (rnd() - 0.5) * (40 + Math.min(i, 14) * 4), r = (rnd() - 0.5) * 3.2;
      const d = document.createElement("i"); d.className = "pl" + (rnd() > 0.35 ? " r" : "");
      d.style.cssText = `left:${540 - w / 2 + dx}px;width:${w}px;bottom:${i * FH}px`;
      el.appendChild(d); pl.push({ d, r });
    }
    return (P) => pl.forEach(({ d, r }, i) => { const f = clamp((P - i * FH) / FH, 0, 1); d.style.opacity = f > 0 ? 1 : 0; d.style.transform = `rotate(${r}deg) scaleY(${f.toFixed(3)})`; });
  };
  const pila1 = Pila("#pila1", 24, 7);

  // 3. Papel: la plantilla de las apps
  const blqs = [0, 1, 2, 3, 4, 5].map((i) => `<div class="blq">${[0, 1].map((j) => `<i style="top:${24 + j * 24}px;${j ? "right:44px" : ""}"></i>`).join("")}</div>`).join("");
  esc("s3", "f-papel", `<div class="tit tinta" id="tit3">${lineas([X.apps1, X.apps2])}</div>
    <div class="editor"><div class="barra"><span class="paso">${X.paso}</span><span class="bts"><span class="bt">${X.vistaPrevia}</span><span class="bt">${X.publicar}</span></span></div>
      <div class="lado">${blqs}</div>
      <div class="lienzo"><div class="suelta"><span class="mas">+</span>${X.arrastra}</div>
        <div class="vacio" style="top:380px;width:70%"></div><div class="vacio" style="top:436px;width:52%"></div><div class="vacio" style="top:512px;width:84%"></div><div class="vacio" style="top:568px;width:40%"></div></div></div>
    <div id="cursor">${I.cursor}</div>
    <svg id="plumon" viewBox="0 0 1080 1920"><path id="trazo" d="M140 1230 C 380 1030, 640 820, 945 585" fill="none" stroke="#7b2dff" stroke-width="42" stroke-linecap="round" opacity=".92"/></svg>`);

  // 4. Morado: primero la tarjeta de TU website (el precio, en su propia tarjeta), después el sitio real de Johan
  esc("s4", "f-morado", `<div id="sello4"><div class="rot">${X.selloRot}</div><div class="a">${X.sello1}</div><div class="b">${X.sello2}</div><div class="c">${X.sello3}</div></div>
    <div class="real" id="real"><div class="rot">${X.realRot}</div><b>${X.realNombre}</b></div>`);

  // 5. Negro: el teléfono se acerca al calendario; después 2:13 AM, el recibo largo vuelve y los dos calendarios
  esc("s5", "f-negro", `<div id="mundo5"><div class="piso" id="piso5"></div><div class="pila" id="pila5"></div></div>
    <div id="reloj5"><span class="m"><span>${X.reloj}</span></span></div><div id="reservado" class="m"><span>${X.reservado}</span></div>
    <div class="cals"><div class="calc" id="cal1"><div class="r">${I.cal("#b98cff", 44)} ${X.cal1}</div><div class="h"><span class="ok">${I.check("#fff", 28)}</span>${X.calCita}</div></div>
      <div class="calc" id="cal2"><div class="r">${I.cal("#b98cff", 44)} ${X.cal2}</div><div class="h"><span class="ok">${I.check("#fff", 28)}</span>${X.calCita}</div></div></div>`);
  const RAN5 = 618, PISO5 = 1300, PILA5 = 230;
  $("#piso5").style.top = PISO5 + "px";
  const pila5 = Pila("#pila5", 12, 7);
  const rec5 = Recibo({ id: "rec5", padre: "#mundo5", x: X1, ranuraY: RAN5, ancho: ANCHO1, ventana: PISO5 - PILA5 - RAN5,
    bloques: [...perdidas(6, 3).map(bloquePerdida), [...X.reserva.map((f) => f), ["sep"]]] });
  const H_RES = X.reserva.reduce((s, f) => s + altoFila(f), 0) + ALTO.sep;
  // 6. Papel: el texto 1 hora antes (se puede quitar): una tarjeta de papel con el nombre del negocio
  if (REC) esc("s6", "f-papel", `<div class="aviso6" id="aviso6"><div class="rot">${X.smsRot}</div><div class="sep"></div>
    <p>${X.smsNegocio.map((l) => `<em>${l}</em>`).join("")}${X.sms.map((l) => `<span>${l}</span>`).join("")}</p><div class="sep"></div><div class="chico">${X.smsChico.map((l) => `<span>${l}</span>`).join("")}</div></div>`);

  // 7. Morado: los dos recibos en un cuadro. El largo (cortado) a la izquierda, el corto a la derecha.
  const CORTE_Y = 1000, PZ_ARRIBA = 2400;
  esc("s7", "f-morado", `<div class="pieza" id="pz7a"></div><div class="pieza" id="pz7b"></div>
    <svg id="tijeras" viewBox="0 0 420 240">
      <defs><linearGradient id="plata" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f9"/><stop offset=".55" stop-color="#d5d9e2"/><stop offset="1" stop-color="#aeb4c2"/></linearGradient></defs>
      <g id="hojaA" style="transform-origin:250px 120px"><path d="M252 104 L26 110 Q14 114 26 120 L252 126 Z" fill="url(#plata)"/><path d="M252 104 L26 110 L40 112 L252 112 Z" fill="#ffffff" opacity=".7"/>
        <path d="M250 118 L300 82" stroke="#c4c9d4" stroke-width="20" stroke-linecap="round"/><ellipse cx="334" cy="66" rx="54" ry="36" fill="none" stroke="#d5d9e2" stroke-width="20"/><circle cx="292" cy="88" r="9" fill="#7b2dff"/></g>
      <g id="hojaB" style="transform-origin:250px 120px"><path d="M252 114 L26 120 Q14 126 26 130 L252 136 Z" fill="url(#plata)"/>
        <path d="M250 122 L300 158" stroke="#b9bfcb" stroke-width="20" stroke-linecap="round"/><ellipse cx="334" cy="174" rx="54" ry="36" fill="none" stroke="#c9ced9" stroke-width="20"/><circle cx="292" cy="152" r="9" fill="#7b2dff"/></g>
      <circle cx="250" cy="120" r="15" fill="#7b2dff"/><circle cx="250" cy="120" r="6" fill="#d9c4ff"/></svg>
    <div id="grande7"><span class="m"><span>${X.grande}<small>${X.grandeSuf}</small></span></span></div>
    <div id="empiezan">${lineas(X.empiezan)}</div>
    <div id="aprobado">${X.aprobado}</div>`);
  const bl7 = perdidas(19, 2).map(bloquePerdida);
  const H7L = PAD * 2 + bl7.length * ALTO_PERD;
  ["#pz7a", "#pz7b"].forEach((q) => { const r = Recibo({ id: q.slice(1) + "r", padre: q, x: 0, ranuraY: 0, ancho: ANCHO1, ventana: H7L, ranura: false, bloques: bl7 }); r.papel.style.transform = "translateY(0px)"; $(q).style.height = H7L + "px"; });
  $("#pz7a").style.clipPath = `inset(0 0 ${H7L - PZ_ARRIBA}px 0)`;
  $("#pz7b").style.clipPath = `inset(${PZ_ARRIBA}px 0 0 0)`;
  const RAN7 = 880, X7 = 340, ANCHO7 = 640;
  const rec7 = Recibo({ id: "rec7", padre: "#s7", x: X7, ranuraY: RAN7, ancho: ANCHO7, sentido: "arriba", ventana: 700, bloques: X.recPlan.map((f) => [f]), clase: "corto" });
  rec7.el.style.zIndex = 5;

  // 8. Negro: el borrador en máximo 2 días (hoy $0, sin tarjeta)
  const mini = [
    [0, 0, 290, 66, "#16101f"], [18, 22, 120, 22, "#fff"],
    [0, 66, 290, 128, "#7b2dff"], [18, 92, 190, 28, "#fff"], [18, 132, 130, 20, "#d9c4ff"],
    [16, 214, 78, 44, "#efe9dd"], [106, 214, 78, 44, "#efe9dd"], [196, 214, 78, 44, "#efe9dd"],
    [16, 276, 258, 20, "#e4ddd0"], [16, 306, 190, 20, "#e4ddd0"],
    [16, 330, 258, 40, "#7b2dff"],
  ];
  esc("s8", "f-negro", `<div class="tit" id="tit8">${lineas([X.hoy1, X.hoy2])}</div>
    <div id="cero8"><span class="ok">${I.check("#fff", 28)}</span>${X.hoyCero}</div>
    <div class="dias"><div class="dia" id="dia1"><div class="rot"><span class="ok" id="ok1">${I.check("#fff", 26)}</span>${X.dia1}</div><div class="q" id="q1">${X.formulario}</div></div>
      <div class="dia" id="dia2"><div class="rot"><span class="ok" id="ok2">${I.check("#fff", 26)}</span>${X.dia2}</div><div class="q" id="q2">${X.listoCorto}</div></div></div>
    <div id="hilo8"></div><div id="punto8"></div>
    <div class="listo" id="listo"><div class="mini">${mini.map(([x, y, w, h, c], i) => `<i class="mi" id="mi${i}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c}"></i>`).join("")}<span class="ok8" id="ok8">${I.check("#fff", 36)}</span></div>
      <div class="txt"><div class="lin" id="haciendo"><h3>${lineas(X.haciendo)}</h3></div><div class="lin" id="hecho"><h3>${lineas(X.listo)}</h3><p>${lineas(X.listoSub)}</p></div></div></div>`);

  // 9. Cierre: logo, la ranura de la impresora (empalma con el gancho), el ticket con la dirección, botón y letra chica
  esc("s9", "f-mezcla", `<img id="logo9" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div id="ranura9"></div>
    <div id="ticket9"><div class="papel corte-abajo"><div id="url9">${X.url}<i id="raya9"></i></div></div></div>
    <div id="cta9">${X.cta} ${I.flecha("#fff")}</div><div id="chico9">${X.chico.map((c) => `<span>${c}</span>`).join("")}</div>`);

  // Encima: el teléfono neutro y los anillos de toque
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
  // Empuje: la escena nueva entra (desde abajo o la derecha) y la vieja se corre; las dos opacas.
  const empuja = (vieja, nueva, t, dir) => {
    const ini = dir === "abajo" ? { y: 1920, x: 0 } : { x: 1080, y: 0 };
    const fin = dir === "abajo" ? { y: -520 } : { x: -420 };
    tl.set(nueva, { opacity: 1, ...ini }, t - 0.02);   // aparece ya fuera de cuadro: nunca un cuadro en su lugar antes del empuje
    tl.fromTo(nueva, ini, { x: 0, y: 0, duration: 0.44, ease: empuje, immediateRender: false }, t);
    tl.to(vieja, { ...fin, duration: 0.44, ease: empuje }, t);
    tl.set(vieja, { opacity: 0 }, t + 0.46);
  };

  // ---- Teléfono: dónde cae en pantalla un punto de la grabación (con el acercamiento) ----
  const PANT = { x: 112, y: 384, w: 856, h: 908 };
  const K = PANT.w / (S ? S.vw : 390);
  const Z0 = E.nav + 0.2, Z1 = E.nav + 0.68, ZMAX = 1.28;   // acercamiento al calendario (dentro de la pantalla)
  const zoom = (t) => 1 + (ZMAX - 1) * io(clamp((t - Z0) / (Z1 - Z0), 0, 1));
  const enPantalla = (q, z) => ({ x: PANT.x + PANT.w / 2 + (q.x * K - PANT.w / 2) * z, y: PANT.y + PANT.h / 2 + (q.y * K - PANT.h / 2) * z });
  // Anillo de toque: rodea el botón (no lo tapa), aprieta, onda y se va.
  const anillo = (i, t) => {
    const q = toques[i]; if (!q) return;
    const z = zoom(t), p = enPantalla(q, z);
    const w = q.w * K * z + 30, h = q.h * K * z + 30;
    tl.set([`#anillo${i}`, `#onda${i}`], { left: p.x - w / 2, top: p.y - h / 2, width: w, height: h }, 0);
    tl.fromTo(`#anillo${i}`, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.24, ease: sale }, t - 0.34);
    tl.to(`#anillo${i}`, { scale: 0.93, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, t - 0.12);
    tl.fromTo(`#onda${i}`, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.45, duration: 0.45, ease: sale, immediateRender: false }, t);
    tl.to(`#anillo${i}`, { opacity: 0, duration: 0.2, ease: "sine.inOut" }, t + 0.12);
  };

  // ---- La función del segundo t: impresión, pila y acercamiento ----
  const sitio = $("#sitio");
  const T5S = E.t5s, T5E = T5S + 0.7, V5 = 900, FRENA = V5 * 0.7 / 2;   // el recibo vuelve rápido y frena
  const L5stop = rec5.H - H_RES;
  const T5P = E.t5p, V5P = 300;
  const L5 = (t) => {
    if (t <= T5S) return L5stop - FRENA;
    if (t <= T5E) { const u = t - T5S; return L5stop - FRENA + V5 * u - (V5 / 0.7) * u * u / 2; }
    if (t <= T5P) return L5stop;
    return Math.min(rec5.H, L5stop + V5P * (t - T5P));
  };
  const V7 = 660;
  const T7P = E.t7p;
  const L7 = (t) => clamp((t - T7P) * V7, 0, rec7.H);
  const pinta = (t) => {
    // 1 y 2: el recibo largo y la pila
    const L = L1(t);
    largo.papel.style.transform = `translateY(${largo.y(L)}px)`;
    const P = clamp((L - (PISO - RAN1)) * PLEGADO, 0, 460);
    largo.ven.style.height = (PISO - RAN1 - P) + "px";
    pila1(P);
    // 5: el recibo largo vuelve, frena e imprime la reserva
    rec5.papel.style.transform = `translateY(${rec5.y(L5(t))}px)`;
    // 7: el recibo corto se imprime rápido (0.9 s)
    rec7.papel.style.transform = `translateY(${rec7.y(L7(t))}px)`;
    // 4 y 5: acercamiento dentro de la pantalla del teléfono (el recorte se queda en la pantalla)
    const z = zoom(t), m = (1 - 1 / z) / 2;
    sitio.style.scale = z;
    sitio.style.clipPath = `inset(${PANT.h * m}px ${PANT.w * m}px ${PANT.h * m}px ${PANT.w * m}px round ${58 / z}px)`;
  };
  const drv = { t: 0 };
  tl.fromTo(drv, { t: 0 }, { t: E.dur, duration: E.dur, ease: "none", immediateRender: true, onUpdate: () => pinta(drv.t) }, 0);
  $("#pila1").style.top = PISO + "px"; $("#pila5").style.top = PISO5 + "px";
  pila5(PILA5 + 4);

  // ---- 1. Gancho: ya imprime en el cuadro 0; el total sube de $40 a $800 ----
  tl.fromTo("#tit1 .m > span", { y: 16 }, { y: 0, duration: 0.5, ease: sale }, 0);
  const T800 = E.ochocientos + 0.3;
  tl.fromTo("#totnum", { innerText: 40 }, { innerText: 800, snap: { innerText: 40 }, duration: T800 - 0.05, ease: "none" }, 0.05);
  tl.fromTo("#cuenta .tot", { scale: 1 }, { scale: 1.06, duration: 0.2, ease: sale, yoyo: true, repeat: 1, transformOrigin: "0% 60%" }, T800);
  // ---- 2. El chiste: sin titular; el contador sube y se queda fijo; la cámara baja con el papel hasta la pila ----
  tl.to("#tit1 .m > span", { yPercent: -110, duration: 0.36, ease: entra, stagger: 0.06 }, E.c2);
  tl.to("#cuenta", { y: 240 - 1050, duration: 0.6, ease: empuje }, E.c2 + 0.08);
  tl.to("#tapa1", { opacity: 0, duration: 0.4, ease: "sine.inOut" }, E.c2 + 0.1);
  tl.fromTo("#mundo1", { y: 0 }, { y: PISO_PANT - PISO, duration: 1.6, ease: empuje, immediateRender: false }, E.c2 + 0.12);
  tl.to("#mundo1", { y: PISO_PANT - PISO - 60, duration: E.c3 - E.c2 - 1.6, ease: "none" }, E.c2 + 1.72);

  // ---- 3. Las apps: el editor sin marca, el cursor perdido y el plumón ----
  empuja("#s12", "#s3", E.c3, "abajo");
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

  // ---- 4. La tarjeta de TU website: el $0 se estampa en «hacemos»; después entra el sitio de Johan ----
  empuja("#s3", "#s4", E.c4, "derecha");
  tl.set("#sello4 .b", { opacity: 0 }, 0);
  tl.fromTo("#sello4 .b", { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.24, ease: entra, immediateRender: false }, E.hacemos);
  tl.to("#sello4", { keyframes: { y: [0, 10, -4, 0] }, duration: 0.26, ease: "none" }, E.hacemos + 0.22);
  tl.fromTo("#sello4 .rot", { backgroundColor: "rgba(123,45,255,0)", color: "#7b2dff" }, { backgroundColor: "rgba(123,45,255,1)", color: "#ffffff", duration: 0.3, ease: "sine.inOut" }, E.website - 0.05);
  // La tarjeta sube y sale mientras el teléfono sube desde abajo: se mueven juntos (nunca se tocan).
  const T4 = E.tel4;
  tl.to("#sello4", { y: -1500, duration: 0.5, ease: empuje }, T4);
  tl.set(["#tel", "#sitio"], { opacity: 1, y: 1500 }, T4 - 0.02);
  tl.fromTo(["#tel", "#sitio"], { y: 1500 }, { y: 0, duration: 0.5, ease: empuje, immediateRender: false }, T4);
  tl.set(["#tel", "#sitio"], { opacity: 0 }, 0);
  tl.set("#real", { opacity: 0 }, 0);
  tl.fromTo("#real", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, T4 + 0.3);
  if (S) anillo(0, S.t0 + toques[0].t);

  // ---- 5. Negro: acercamiento al calendario, toques en 22 y 11:00 AM; 2:13 AM, el recibo vuelve, dos calendarios ----
  empuja("#s4", "#s5", E.c5, "abajo");
  if (S) { anillo(1, S.t0 + toques[1].t); anillo(2, S.t0 + toques[2].t); }
  tl.to(["#tel", "#sitio"], { y: 1500, duration: 0.42, ease: entra }, E.reloj);
  tl.set(["#tel", "#sitio"], { opacity: 0 }, E.reloj + 0.44);
  tl.set(["#reloj5 .m > span", "#reservado > span"], { yPercent: 110 }, 0);
  mascara("#reloj5", E.reloj + 0.12);
  tl.fromTo("#reservado > span", { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: false }, E.reloj + 0.32);
  tl.set("#mundo5", { opacity: 0 }, 0);
  tl.fromTo("#mundo5", { opacity: 0, y: 260 }, { opacity: 1, y: 0, duration: 0.42, ease: sale, immediateRender: false }, E.reloj + 0.06);
  tl.set(["#cal1", "#cal2"], { opacity: 0 }, 0);
  tl.fromTo("#cal1", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.calendario - 0.2);
  tl.fromTo("#cal2", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, Math.max(E.calendario + 0.1, E.suyo - 0.3));
  tl.to("#cal2", { borderColor: "rgba(185, 140, 255, 1)", duration: 0.3, ease: "sine.inOut" }, E.suyo - 0.05);

  // ---- 6. El texto 1 hora antes (si está): la tarjeta de papel ya viene en el empuje ----
  let antes7 = "#s5";
  if (REC) {
    empuja("#s5", "#s6", E.c6, "abajo");
    tl.fromTo("#aviso6", { y: 60, rotation: -1.2 }, { y: 0, rotation: 0, duration: 0.9, ease: sale, immediateRender: false }, E.c6 + 0.1);
    antes7 = "#s6";
  }

  // ---- 7. Los dos recibos: el largo entero; tijeras; cae la parte de abajo; el de arriba se va a la izquierda; el corto imprime ----
  empuja(antes7, "#s7", E.c7, "derecha");
  const tCorte = E.corte;
  tl.set("#tijeras", { x: 1120, y: CORTE_Y - 120, rotation: 0, scale: 1.25, transformOrigin: "250px 120px", opacity: 1 }, 0);
  tl.set("#hojaA", { rotation: -14 }, 0); tl.set("#hojaB", { rotation: 14 }, 0);
  // Entran, cruzan el papel de derecha a izquierda cortando (dos tijeretazos de 6 cuadros) y se van.
  // Entran, cruzan el papel de derecha a izquierda cortando: cierran, abren y cierran (cada golpe de 6 cuadros).
  tl.to("#tijeras", { x: 780, duration: 0.28, ease: sale }, tCorte - 0.88);
  tl.to("#tijeras", { x: -40, duration: 0.6, ease: "power1.inOut" }, tCorte - 0.6);
  [["#hojaA", -14], ["#hojaB", 14]].forEach(([h, r]) => {
    tl.to(h, { rotation: 0, duration: 0.2, ease: "power2.in" }, tCorte - 0.6);
    tl.to(h, { rotation: r, duration: 0.2, ease: sale }, tCorte - 0.4);
    tl.to(h, { rotation: 0, duration: 0.2, ease: "power2.in" }, tCorte - 0.2);
  });
  tl.to("#tijeras", { x: -520, duration: 0.36, ease: entra }, tCorte + 0.02);
  tl.set("#tijeras", { opacity: 0 }, tCorte + 0.4);
  // El papel se corta detrás de las tijeras: la parte de abajo cae fuera del cuadro.
  tl.to("#pz7b", { y: 1300, rotation: 9, duration: 0.62, ease: entra, transformOrigin: "50% 2400px" }, tCorte + 0.02);
  tl.to("#pz7a", { x: 16 - 160, y: 900 - CORTE_Y, scale: 0.44, duration: 0.42, ease: empuje, transformOrigin: `0px ${PZ_ARRIBA}px` }, tCorte + 0.06);
  tl.set("#rec7", { opacity: 0 }, 0);
  tl.fromTo("#rec7", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25, ease: sale, immediateRender: false }, Math.max(T7P - 0.27, tCorte + 0.4));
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
  tl.fromTo("#aprobado", { opacity: 0, scale: 1.7, rotation: -12 }, { opacity: 1, scale: 1, rotation: -7, duration: 0.22, ease: entra, immediateRender: false }, E.apruebas - 0.08);
  tl.to("#aprobado", { keyframes: { y: [0, 6, -2, 0] }, duration: 0.24, ease: "none" }, E.apruebas + 0.14);

  // ---- 8. Por qué hoy: día 1, día 2 y el borrador que se arma y queda listo ----
  empuja("#s7", "#s8", E.c8, "abajo");
  mascara("#tit8", E.c8 + 0.06);
  tl.set(["#ok1", "#ok2", "#cero8", "#q1", "#q2", "#hilo8", "#punto8", "#ok8", "#hecho .m > span"], { opacity: 0 }, 0);
  tl.fromTo("#cero8", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c8 + 0.4);
  tl.fromTo("#q1", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale, immediateRender: false }, E.formulario - 0.05);
  tl.fromTo("#ok1", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.formulario + 0.1);
  tl.fromTo("#ok2", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.dias + 0.1);
  tl.fromTo(["#hilo8", "#punto8"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.inOut", immediateRender: false }, E.formulario + 0.1);
  tl.fromTo("#punto8", { x: 0 }, { x: 48, duration: Math.max(0.6, E.dias - E.formulario - 0.5), ease: "none" }, E.formulario + 0.3);
  tl.to("#dia2", { borderColor: "rgba(185, 140, 255, .95)", duration: 0.3, ease: "sine.inOut" }, E.dias - 0.1);
  tl.fromTo("#q2", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.35, ease: sale, immediateRender: false }, E.dias);
  // El borrador está en pantalla desde el empuje y se arma bloque por bloque hasta «días».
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
  tl.to("#cta9", { scale: 1.06, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: 1 }, E.fin_u);

  // ---------- Deriva: la cámara se acerca despacio en las escenas que quedan quietas ----------
  const deriva = (sel, t0, t1, a = 1.025) => tl.fromTo(sel, { scale: 1 }, { scale: a, duration: t1 - t0, ease: "none", transformOrigin: "50% 45%", immediateRender: false }, t0);
  deriva("#s3", E.c3 + 0.44, E.c4 + 0.44, 1.06);
  deriva("#s7", E.t7p + 0.9, E.c8 + 0.44, 1.045);
  if (REC) deriva("#s6", E.c6 + 0.44, E.c7 + 0.44, 1.04);
  deriva("#s8", E.c8 + 0.44, E.c9 + 0.44, 1.03);
  deriva("#s9", E.c9 + 0.44, E.fin_u, 1.07);

  // ---------- Grano: se mueve 15 veces por segundo ----------
  for (let t = 0, k = 0; t < E.dur; t += 1 / 15, k++) tl.set("#grano", { backgroundPosition: `${(k * 137) % 400}px ${(k * 251) % 400}px` }, t);

  // ---------- Subtítulos (franja 1336–1490) ----------
  const CORTES = [E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9].filter((c) => c !== undefined);
  window.CORTES_X = CORTES;
  const SUBS = (window.SUBS || []).filter((s) => !s.oculto);
  const T = SUBS.map((s, i, all) => {
    const next = all[i + 1];
    const end = !next ? s.t1 + 0.3 : next.clip === s.clip ? Math.min(next.t0, s.t1 + 0.6) : Math.min(s.t1 + 0.5, next.t0);
    return { s, t0: s.t0, end: Math.min(end, E.c9 - 0.05) };
  });
  const pegado = (i) => i + 1 < T.length && Math.abs(T[i + 1].t0 - T[i].end) < 0.06 && T[i + 1].s.clip === T[i].s.clip;
  T.forEach(({ s, t0, end }, i) => {
    const el = document.createElement("div");
    el.className = "cap";
    el.innerHTML = `<span class="pl">${s.txt.replace(/\*([^*]+)\*/g, "<b>$1</b>").replace("|", "<br>")}</span>`;
    $("#caps").appendChild(el);
    if (i > 0 && pegado(i - 1)) tl.set(el, { opacity: 1 }, t0);
    else tl.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, t0);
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
