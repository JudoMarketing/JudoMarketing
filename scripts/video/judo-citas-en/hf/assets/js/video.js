// «Judo Marketing: plan Citas» v8 «Dos recibos»: arma las escenas y la línea de tiempo.
// Los textos salen de textos.js (TX), los momentos de eventos.js (EV, anclados a
// las palabras de la voz por escenas.py) y los toques de la grabación real de
// sitio.js (SITIO). Todo movimiento dura 0.2 s (6 cuadros) o más; nada aparece
// ni desaparece de golpe. Los cortes son empujes (las dos escenas opacas).
// v8 (dirección y auditoría de la v7):
// - El recibo es UN objeto físico: ranura, papel que cuelga hasta el piso y un montón de
//   rollos en el piso con los −$40 en rojo. En «mañana» la cámara se abre hasta verlo
//   entero (lo más abierto en «otro lado»), y el mismo plano vuelve en la escena 7: las
//   tijeras cortan en la ranura y el recibo entero cae al montón.
// - En el precio, en el mismo cuadro: el montón a la izquierda (atenuado) y a la derecha
//   el recibo corto de Judo, más grande, con «$60/mes» debajo y APROBADO en «apruebas».
// - El sitio de Johan empieza en su portada, en un teléfono del 85 % del ancho (la
//   grabación trae el acercamiento y el corte limpio de página).
// - Todo el contenido vive entre y=240 y y=1320. Los subtítulos van en un carril fijo
//   (1354 a 1486) y nada entra ahí mientras hay uno.
// Lo que depende del tiempo de forma continua (la impresión, los rollos, la cámara del
// recibo, las tijeras) se calcula con una sola función del segundo t (pinta), que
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
  const p2in = gsap.parseEase("power2.in");
  const p2out = gsap.parseEase("power2.out");
  const lerp = (a, b, u) => a + (b - a) * u;

  // ---------- iconos (dibujados aquí, sin marcas) ----------
  const I = {
    check: (c, w = 30) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 34 34"><path d="M6 18 L14 26 L28 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cal: (c, w = 46) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 46 46"><rect x="5" y="9" width="36" height="32" rx="7" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 19 H41 M15 4 V13 M31 4 V13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><rect x="13" y="25" width="8" height="8" rx="2" fill="${c}"/></svg>`,
    flecha: (c) => `<svg class="ico" width="58" height="42" viewBox="0 0 54 40"><path d="M4 20 H46 M32 6 L48 20 L32 34" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cursor: `<svg width="64" height="80" viewBox="0 0 64 80"><path d="M6 4 L6 64 L22 50 L33 74 L44 69 L33 46 L54 46 Z" fill="#16101f" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
    enlace: (c, w = 40) => `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 40 40"><path d="M17 23 L23 17 M15 13 L19 9 A7 7 0 0 1 31 19 L27 23 M25 27 L21 31 A7 7 0 0 1 9 21 L13 17" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/></svg>`,
  };
  const esc = (id, clase, html, padre = "#escenas") => { const d = document.createElement("div"); d.className = "esc " + clase; d.id = id; d.innerHTML = html; $(padre).appendChild(d); return d; };
  const lineas = (arr) => arr.map((t) => `<span class="m"><span>${hl(t)}</span></span>`).join("");

  // ================= El recibo: una sola pieza =================
  // Renglones: [tipo, izquierda, derecha, clase] (textos.js). Bloques: grupos de
  // renglones. «abajo»: la ranura arriba y el papel baja (lo nuevo queda junto a
  // la ranura); «arriba»: la ranura abajo y el papel sube. L = largo impreso (px
  // del recibo sin escalar). «escala» agranda el recibo entero (letra incluida).
  const ALTO = { cab: 66, txt: 58, par: 58, sep: 30, chico: 52, chico36: 50, c40: 50, hueco: 140, marca: 56 };
  const PAD = 26;
  const altoFila = (f) => (f[0] === "sep" ? ALTO.sep : f[0] === "hueco" ? (f[1] || ALTO.hueco) : f[0] === "marca" ? ALTO.marca : f[3] === "chico" ? ALTO.chico : f[3] === "chico36" ? ALTO.chico36 : f[3] === "c40" ? ALTO.c40 : f[0] === "cab" ? ALTO.cab : ALTO.txt);
  const htmlFila = (f) => {
    const [tipo, a = "", b = "", cls = ""] = f;
    if (tipo === "sep") return `<div class="rf sep" style="height:${ALTO.sep}px"><i></i></div>`;
    if (tipo === "hueco") return `<div class="rf hueco" style="height:${a || ALTO.hueco}px"></div>`;
    return `<div class="rf ${tipo} ${cls}" style="height:${altoFila(f)}px"><span>${a}</span>${tipo === "par" ? `<b>${b}</b>` : ""}</div>`;
  };
  function Recibo({ id, padre, x, ranuraY, ancho = 760, escala = 1, bloques, sentido = "abajo", ventana = 1600, ranura = true, clase = "", corte = true }) {
    const filas = bloques.flat();
    const H = PAD * 2 + filas.reduce((s, f) => s + altoFila(f), 0);
    const orden = sentido === "abajo" ? [...bloques].reverse() : bloques;
    const el = document.createElement("div");
    el.className = `recibo ${sentido} ${clase}`; el.id = id;
    el.style.cssText = `left:${x}px;top:${ranuraY}px;width:${ancho}px;transform:scale(${escala});transform-origin:0 0;`;
    el.innerHTML = `${ranura ? '<div class="ranura"></div>' : ""}<div class="ventana" style="height:${ventana}px"><div class="papel ${corte ? "corte-" + sentido : ""}" style="height:${H}px;padding:${PAD}px 0">${orden.map((b) => b.map(htmlFila).join("")).join("")}</div></div>`;
    (typeof padre === "string" ? $(padre) : padre).appendChild(el);
    const papel = el.querySelector(".papel"), ven = el.querySelector(".ventana");
    const y = (L) => (sentido === "abajo" ? L - H : ventana - L);
    return { el, papel, ven, H, y, ventana };
  }
  const bloquePerdida = (p) => [["txt", p[0]], ["txt", p[1], "", "chico"], ["par", p[2], p[3], "rojo"], ["sep"]];
  const perdidas = (n, desde = 0) => Array.from({ length: n }, (_, k) => X.perdidas[(k + desde) % X.perdidas.length]);

  // ================= El plano abierto: el piso y el montón de rollos =================
  // Coordenadas del «mundo» del recibo (sin escalar): la ranura en y=520 (el recibo de 760 px
  // escalado a 864, x de 108 a 972) y el piso en y=1800. El papel cuelga recto de la ranura al
  // piso y se enrolla en el piso: cada rollo es un cilindro de papel con su renglón y su −$40.
  const S1 = 836 / 760, X1 = 112, RAN1 = 520, F = 1664;   // v11: el papel que cuelga, 96 px más corto: abierto cabe con letra de 36 px   // v10: 836 px (x 112 a 948): los −$40 terminan antes de x 920            // v9: el piso 40 px más arriba (el rollo no toca el subtítulo)
  const VEN = (F - RAN1) / S1;                                 // papel que cuelga (px del recibo)
  const Y_OPEN = 380, S_OPEN = (1318 - Y_OPEN) / (F - RAN1);   // v11: lo más abierto: ranura en y=380, piso en y=1318 (la letra mono queda en 36 px)
  // Los rollos: [ancho, alto, corrimiento x, giro, base sobre el piso, lado del rizo]
  // v10: el rizo siempre a la derecha (deja aire después del −$40) y nada se corre a la derecha: los −$40 terminan antes de x 920.
  const ROLLOS = [[940, 100, 0, -1.4, 0, 1], [912, 96, -20, 1.9, -52, 1], [893, 92, -60, -2.4, -102, 1], [874, 90, 20, 1.4, -150, 1],
    [855, 88, -45, 2.4, -196, 1], [837, 86, 30, -1.7, -240, 1], [822, 84, -35, 1.8, -282, 1], [808, 82, 25, -1.1, -322, 1], [800, 80, -14, 1.5, -360, 1], [790, 78, 15, -1.2, -396, 1]];
  const CAP = 215, CRECE = 170;                                 // papel (px del mundo) por rollo y lo que tarda en formarse
  const Rollos = (padre, n, desde, FF = F, k0 = 1) => {   // FF: el piso de ese mundo; k0: escala de los anchos
    const caja = document.createElement("div"); caja.className = "rollos";
    caja.innerHTML = `<div class="sombra-rollos bg" style="top:${FF - 40}px"></div>` + ROLLOS.slice(0, n).map(([w0, h, dx, r, yb, lado], k, _, w = w0 * k0) =>
      `<div class="rollo" style="left:${540 + dx * k0 - w / 2}px;width:${w}px;height:${h}px;top:${FF + yb - h}px;z-index:${40 - k};--r:${(r * 0.5).toFixed(2)}deg;padding-${lado > 0 ? "right" : "left"}:${Math.round(h * 1.05)}px;padding-${lado > 0 ? "left" : "right"}:${Math.round(h * 0.95)}px">` +   // v12: medio giro y el texto lejos de los extremos (nada partido)
      `<span>${X.rollo[(k + desde) % X.rollo.length]}</span><b>−$40</b><i class="rizo" style="${lado > 0 ? "right" : "left"}:${h * 0.12}px"></i></div>`).join("");
    padre.appendChild(caja);
    const els = [...caja.querySelectorAll(".rollo")];
    // P: papel que ya llegó al piso (px del mundo). Cada rollo crece desde su base cuando le llega papel.
    const pinta = (P) => els.forEach((d, k) => {
      const f = clamp((P - k * CAP) / CRECE, 0, 1), e = p2out(f);
      d.style.opacity = Math.min(1, f * 2.5).toFixed(3);
      d.style.transform = `rotate(var(--r)) scaleY(${(0.18 + 0.82 * e).toFixed(4)})`;
    });
    return { caja, els, pinta };
  };
  const piso = (padre, FF = F) => { const d = document.createElement("div"); d.className = "piso bg"; d.style.top = FF + "px"; padre.appendChild(d); return d; };

  // ================= Escenas =================
  // 1 y 2. Negro: el recibo de lo que se va (80 % del ancho). En el 2 el fondo cambia
  // (luz morada desde abajo), «Sigue imprimiendo…», la cámara baja con el papel y en «mañana» se abre.
  esc("s12", "f-negro", `<div id="luz2" class="bg"></div><div id="mundo1" class="mundo"></div>
    <div id="tapa1" class="bg"></div><div id="banda2" class="bg"></div>
    <div class="tit" id="tit1">${lineas([X.gancho1, X.gancho2])}</div>
    <div class="tit" id="tit2" style="opacity:0">${lineas([X.sigue])}</div>
    <div id="cuenta"><div class="tot">−$<span id="totnum">40</span><small id="suf1" style="opacity:0">${X.totalSuf}</small></div><div class="ej">${X.ejemplo}</div></div>`);
  const L0 = PAD + ALTO.marca + ALTO.cab + ALTO.sep + (ALTO.txt * 2 + ALTO.chico + ALTO.sep) + 24;   // cuadro 0: un renglón completo ya impreso
  const V1 = 85;
  const mundo1 = $("#mundo1");
  const piso1 = piso(mundo1);
  const largo = Recibo({ id: "rec1", padre: mundo1, x: X1, ranuraY: RAN1, ancho: 760, escala: S1, ventana: VEN,
    bloques: [[["marca", X.marca]], [["cab", X.recLargoCab]], [["sep"]], ...perdidas(24, 0).map(bloquePerdida)] });
  const rollos1 = Rollos(mundo1, 8, 0);
  // Velocidad de la impresora: constante en el gancho; 2x al empezar el chiste, 4x después y 8x cuando la cámara se abre (rampas de 0.3 s).
  const tA = E.c2 + 0.15, tC = E.c2 + 1.45, tE = E.abre0;
  const VEL = [[0, V1], [tA, V1], [tA + 0.3, 2 * V1], [tC, 2 * V1], [tC + 0.3, 4 * V1], [tE, 4 * V1], [tE + 0.3, 8 * V1]];
  const L1 = (t) => {
    let L = L0;
    for (let i = 0; i < VEL.length; i++) {
      const [ta, va] = VEL[i], nx = VEL[i + 1];
      if (t <= ta) break;
      if (!nx) { L += va * (t - ta); break; }
      const [tb, vb] = nx, te = Math.min(t, tb), u = (te - ta) / (tb - ta || 1);
      L += (te - ta) * (va + (va + (vb - va) * u)) / 2;
    }
    return Math.min(L, largo.H);
  };
  // La cámara: baja con el papel (como en la v7) y en «mañana» se abre hasta ver la ranura, el papel y el montón.
  const CAM = 364;   // v11: con el piso en 1664 el montón queda en y=1300 antes de abrir, como antes
  const cam1 = (t) => {
    const ty0 = -CAM * io(clamp((t - E.c2 - 0.1) / 1.6, 0, 1));
    const u = io(clamp((t - E.abre0) / (E.abre1 - E.abre0), 0, 1));
    const s = lerp(1, S_OPEN, u);
    return { s, tx: 540 * (1 - s), ty: lerp(ty0, Y_OPEN - S_OPEN * RAN1, u) };
  };

  // 3. Papel: la plantilla de las apps
  const blqs = [0, 1, 2, 3, 4, 5].map((i) => `<div class="blq">${[0, 1].map((j) => `<i style="top:${24 + j * 24}px;${j ? "right:44px" : ""}"></i>`).join("")}</div>`).join("");
  esc("s3", "f-papel", `<div class="tit tinta" id="tit3">${lineas([X.apps1, X.apps2])}</div>
    <div class="editor"><div class="barra"><span class="paso">${X.paso}</span><span class="bts"><span class="bt">${X.vistaPrevia}</span><span class="bt">${X.publicar}</span></span></div>
      <div class="lado">${blqs}</div>
      <div class="lienzo"><div class="suelta"><span class="mas">+</span>${X.arrastra}</div>
        <div class="vacio" style="top:380px;width:70%"></div><div class="vacio" style="top:436px;width:52%"></div><div class="vacio" style="top:512px;width:84%"></div><div class="vacio" style="top:568px;width:40%"></div></div></div>
    <div id="cursor">${I.cursor}</div>
    <svg id="plumon" viewBox="0 0 1080 1920"><path id="trazo" d="M140 1230 C 380 1030, 620 820, 890 590" fill="none" stroke="#7b2dff" stroke-width="42" stroke-linecap="round" opacity=".92"/></svg>`);

  // 4. Morado: el sitio real de Johan en un teléfono del 85 % del ancho; arriba, quién es (sin precio)
  esc("s4", "f-morado", `<div class="real" id="real"><div class="rot">${X.realRot}</div><b>${X.realNombre}</b></div>`);
  // Rótulos con la voz, entre la etiqueta y el teléfono (en el cuadro raíz: siguen al teléfono en la escena 5)
  const r4 = document.createElement("div"); r4.className = "rot4"; r4.innerHTML = X.rotulos4.map((r, i) => `<span id="r4-${i}" style="position:absolute;opacity:0">${r}</span>`).join(""); $("#root").insertBefore(r4, $("#sitio"));

  // v12: las fichas de los calendarios más grandes: la hora en grande y el día debajo
  const [DIA0, ...HH5] = X.calCita.split(" "), HORA5 = HH5.join(" "), DIA5 = X.calDia || DIA0;   // v13: «mar 22» (Johan reserva el 22)
  // 5. Negro: el mismo teléfono (calendario) con el puente; después 2:13 AM, el recibo largo vuelve y los dos calendarios
  esc("s5", "f-negro", `<div id="puente5">${I.enlace("#b98cff", 40)}<span>${X.puente}</span></div><div id="mundo5"></div>
    <div id="reloj5"><span class="m"><span>${X.reloj}</span></span></div><div id="reservado" class="m"><span>${X.reservado}</span></div>
    <div class="cals">${[X.cal1, X.cal2].map((c, i) => `<div class="calc" id="cal${i + 1}"><div class="r">${I.cal("#b98cff", 44)} ${c}</div><div class="hora">${HORA5}</div><div class="h"><span class="ok">${I.check("#fff", 28)}</span>${DIA5}</div></div>`).join("")}</div>`);
  // v10: el recibo largo vuelve con dos renglones rojos ya impresos, colgando de su ranura (arriba, como en
  // todo el video), y la impresora agrega el renglón morado junto a la ranura; la cámara se acerca a él.
  // v12: un solo renglón rojo y el morado: el recibo se ve entero y termina en su borde dentado (nunca a media línea).
  // EN: el recibo imprime hacia arriba: la ranura abajo (y 1000), el renglón rojo arriba y el morado +$40, el más nuevo,
  // junto a la ranura: ningún −$40 queda debajo ni encima del +$40.
  const S5 = 1.0, X5 = 160, RAN5 = 1000;
  const B5 = [...perdidas(1, 14).map(bloquePerdida), [...X.reserva.map((f) => f), ["sep"]]];
  const VEN5 = PAD * 2 + B5.flat().reduce((a, f) => a + altoFila(f), 0) + 24;
  const rec5 = Recibo({ id: "rec5", padre: "#mundo5", x: X5, ranuraY: RAN5, ancho: 760, escala: S5, ventana: VEN5, bloques: B5, sentido: "arriba" });
  const H_RES = X.reserva.reduce((s, f) => s + altoFila(f), 0) + ALTO.sep;
  // 6. Papel: el texto 1 hora antes (se puede quitar): una tarjeta de papel con el nombre del negocio
  if (REC) esc("s6", "f-papel", `<div class="aviso6" id="aviso6"><div class="rot">${X.smsRot}</div><div class="sep"></div>
    <p>${X.smsNegocio.map((l) => `<em>${l}</em>`).join("")}${X.sms.map((l) => `<span>${l}</span>`).join("")}</p><div class="sep"></div><div class="chico">${X.smsChico.map((l) => `<span>${l}</span>`).join("")}</div></div>`);

  // 7. Morado (v11): los dos recibos en el mismo cuadro. A la izquierda, el recibo largo cuelga de su ranura hasta su
  // montón de rollos; las tijeras grandes lo cortan en la ranura, cae sobre el montón y se queda, con «−$800/mes» al pie
  // en una placa oscura. A la derecha, otra ranura saca el recibo corto de $60 en dos golpes (en «diseño» y en «sesenta»)
  // y termina mucho más corto, con «$60/mes» al pie. Arriba, una sola frase: «¿El precio?» y, en «empiezan», «Los $60
  // empiezan cuando apruebas tu borrador».
  const TIJ_SVG = `<svg id="tijeras" viewBox="0 0 400 240">
      <g id="hojaB" style="transform-origin:250px 120px"><path d="M256 110 L16 120 Q2 126 16 132 L256 146 Z" fill="#2a2140" stroke="#5a4a80" stroke-width="3"/>
        <path d="M248 126 L300 162" stroke="#16101f" stroke-width="22" stroke-linecap="round"/><ellipse cx="336" cy="180" rx="56" ry="38" fill="none" stroke="#16101f" stroke-width="22"/></g>
      <g id="hojaA" style="transform-origin:250px 120px"><path d="M256 94 L16 108 Q2 114 16 120 L256 130 Z" fill="#16101f" stroke="#5a4a80" stroke-width="3"/>
        <path d="M26 112 L250 100" stroke="#8a76b8" stroke-width="3" stroke-linecap="round"/>
        <path d="M248 114 L300 78" stroke="#16101f" stroke-width="22" stroke-linecap="round"/><ellipse cx="336" cy="60" rx="56" ry="38" fill="none" stroke="#16101f" stroke-width="22"/></g>
      <circle cx="250" cy="120" r="16" fill="#7b2dff" stroke="#16101f" stroke-width="4"/><circle cx="250" cy="120" r="6" fill="#d9c4ff"/></svg>`;

  esc("s7", "f-morado", `<div id="mundo7" class="mundo"></div><div id="rendija"></div>${TIJ_SVG}
    <div class="tit" id="tit7">${lineas([X.precio])}</div>
    <div class="tit" id="tit7b">${lineas(X.empiezan)}</div>
    <div class="placa7" id="tot800"><div class="ej7">${X.ej7}</div><div class="m"><span>${X.total800}<small>${X.totalSuf}</small></span></div><div class="rot7">${X.lado1}</div></div>
    <div class="placa7" id="grande7"><div class="m"><span>${X.grande}<small>${X.grandeSuf}</small></span></div><div class="rot7">${X.lado2}</div></div>
    <div id="aprobado">${X.aprobado}</div>`);
  // El mundo del recibo largo a 0.455x: el papel va de x 60 a 440, la ranura en y=410 y el piso en y=1120 (v12: la placa lleva «EJEMPLO»).
  const mundo7 = $("#mundo7");
  const S7 = 0.455, TX7 = 60 - S7 * X1, TY7 = 410 - S7 * RAN1, F7 = (1120 - TY7) / S7, VEN7 = (F7 - 410 - RAN1) / S1;   // v12: el papel entra en el montón (termina detrás del rollo de arriba: nada asoma entre los rollos)
  mundo7.style.transform = `translate(${TX7}px, ${TY7}px) scale(${S7})`;
  piso(mundo7, F7);
  const rec7L = Recibo({ id: "rec7L", padre: mundo7, x: X1, ranuraY: RAN1, ancho: 760, escala: S1, ventana: VEN7, corte: false, bloques: perdidas(6, 0).map(bloquePerdida) });   // v13: los mismos renglones del gancho, en el mismo orden
  const rollos7 = Rollos(mundo7, 10, 1, F7, 0.85);
  // v12: el corte se ve: el pedazo que cae tiene el borde de arriba dentado y en la ranura queda un cabo dentado.
  rec7L.papel.classList.add("corte-arriba");
  const cabo7 = document.createElement("div"); cabo7.className = "papel corte-abajo cabo7"; cabo7.style.cssText = "height:70px;opacity:0;z-index:2"; rec7L.el.appendChild(cabo7);
  // Corre (la impresora sigue) hasta el «snip»; entonces cae 220 px del recibo sobre el montón (9 cuadros), rebota
  // (9 cuadros) y se queda; al caer se forma un rollo más. La ranura vacía se va hacia arriba.
  const CAE7 = 220;
  const L7 = (t) => {
    if (t <= E.corte) return rec7L.H - 300 * (E.corte - t);
    const u1 = clamp((t - E.corte - 0.02) / 0.3, 0, 1), u2 = clamp((t - E.corte - 0.32) / 0.3, 0, 1);
    return rec7L.H + CAE7 * p2in(u1) - 26 * Math.sin(Math.PI * u2) * (1 - u2);
  };
  // Tijeras (1.25x), enteras dentro del cuadro: esperan abiertas a la derecha del papel, cierran una vez barriendo el
  // corte a la altura de la ranura (el eje va de x 640 a 400) y v12: se van hacia arriba, opacas, en 8 cuadros (nunca un fantasma).
  const TJS = 1.25, Y_CORTE = 410 + 30, TJ1 = E.corte - 0.3;
  const sIn = gsap.parseEase("sine.in"), uTij = (t) => sIn(clamp((t - E.corte - 0.05) / 0.27, 0, 1));
  const tijX = (t) => (t < TJ1 ? 640 : t <= E.corte ? lerp(640, 400, p1io((t - TJ1) / (E.corte - TJ1))) : lerp(400, 560, uTij(t)));
  const tijY = (t) => (t <= E.corte ? Y_CORTE : lerp(Y_CORTE, -260, uTij(t)));
  // El recibo corto: x 470 a 920, ranura en y=540; la cola en blanco es solo el aire del sello. Dos golpes de impresora: la cabecera y
  // «Diseño $0» en «diseño»; el resto en «sesenta». El papel crece hacia abajo con la letra quieta.
  const X7 = 470, RAN7 = 620, ANCHO7 = 450, S7C = 1;   // EN: ranura más abajo y una cabecera menos: mucho más corto que el largo   // v12: x 470 a 920, letra mono de 40 px; empieza más abajo y termina antes: es el corto
  const rec7 = Recibo({ id: "rec7", padre: "#s7", x: X7, ranuraY: RAN7, ancho: ANCHO7, escala: S7C, ventana: 700, corte: true, bloques: X.recCorto.map((f) => [f]).reverse(), clase: "corto estrecho" });
  rec7.el.style.zIndex = 4;
  const altos7 = X.recCorto.map(altoFila);
  const hasta7 = (n) => PAD + altos7.slice(0, n).reduce((a, b) => a + b, 0);
  const I_DIS7 = X.recCorto.findIndex((f) => f[2] === "$0") + 1;
  const GOLPES7 = [[E.diseno - 0.45, 0.55, hasta7(I_DIS7)], [E.sesenta - 0.12, 0.45, rec7.H]];   // v11: la primera ráfaga arranca justo después de «¿El precio?» (el lado derecho no queda vacío)
  const L7c = (t) => { let L = 0; for (const [t0, d, v] of GOLPES7) { if (t < t0) break; L = t >= t0 + d ? v : L + (v - L) * p1io((t - t0) / d); } return L; };

  // 8. Papel: el borrador en máximo 2 días. La tira de dos días y, abajo, el formulario (día 1) y la miniatura del borrador (día 2).
  const M = X.mini;
  esc("s8", "f-papel", `<div class="tit tinta" id="tit8">${lineas([X.hoy1, X.hoy2])}</div>
    <div id="cero8"><span class="ok">${I.check("#7b2dff", 34)}</span>${X.hoyCero}</div>
    <div class="tira8"><div class="hilo8" id="hilo8"></div>
      <div class="dia8" id="dia1"><span class="bola" id="bola1"><i id="ok1">${I.check("#fff", 34)}</i></span><span class="m"><span><b>${X.dia1}</b> ${X.dia1b}</span></span></div>
      <div class="dia8" id="dia2"><span class="bola" id="bola2"><i id="ok2">${I.check("#fff", 34)}</i></span><span class="m"><span><b>${X.dia2}</b> ${X.dia2b}</span></span></div></div>
    <div id="caja8"><div class="form8" id="form8">${X.form.map(([k, v], i) => `<div class="campo"><div class="k">${k}</div><div class="v"><span id="v8-${i}">${v}</span></div></div>`).join("")}<div class="enviar8">${I.check("#fff", 30)}</div></div>
      <div class="mini8" id="mini8"><div class="mh"><b>${M.marca}</b></div>
        <div class="mhero"><div class="mt">${M.titulo.map((l) => `<span>${l}</span>`).join("")}</div><div class="mb">${M.boton}</div></div>
        <div class="mhoras">${M.horas.map((h, i) => `<span class="${i === 1 ? "sel" : ""}">${h}</span>`).join("")}</div></div></div>
    <div id="tag8">${X.ejemploTag}</div>`);

  // 9. Cierre: logo, la ranura de la impresora (empalma con el gancho), el ticket con la dirección, botón y letra chica
  esc("s9", "f-mezcla", `<img id="logo9" src="assets/img/logo-blanco.png" alt="Judo Marketing"><div id="ranura9"></div>
    <div id="ticket9"><div class="papel corte-abajo"><div id="url9">${X.url}<i id="raya9"></i></div></div></div>
    <div id="cta9">${X.cta} ${I.flecha("#fff")}</div><div id="hoy9">${X.hoy9.map((l) => `<span>${l}</span>`).join("")}</div><div id="chico9">${X.chico.map((c) => `<span>${c}</span>`).join("")}</div>`);

  // Encima: el teléfono neutro (85 % del ancho) y los anillos de toque, recortados por su pantalla
  const tel = document.createElement("div"); tel.id = "tel"; $("#root").insertBefore(tel, $("#sitio"));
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
  // v9: un empuje de verdad (las dos se mueven lo mismo): al final solo queda el margen vacío de la vieja, nunca tiras de texto.
  const DIRS = { abajo: [{ y: 1920, x: 0 }, { y: -1920 }], derecha: [{ x: 1080, y: 0 }, { x: -1080 }], izquierda: [{ x: -1080, y: 0 }, { x: 1080 }] };
  const empuja = (vieja, nueva, t, dir) => {
    const [ini, fin] = DIRS[dir];
    tl.set(nueva, { opacity: 1, ...ini }, t - 0.02);   // aparece ya fuera de cuadro: nunca un cuadro en su lugar antes del empuje
    tl.fromTo(nueva, ini, { x: 0, y: 0, duration: 0.5, ease: "power1.inOut", immediateRender: false }, t);   // v11: 15 cuadros, curva suave (más de 8 visibles)
    tl.to(vieja, { ...fin, duration: 0.5, ease: "power1.inOut" }, t);
    tl.set(vieja, { opacity: 0 }, t + 0.52);
  };

  // ---- Teléfono: un punto de la grabación (px css de la vista de 390) en la pantalla ----
  const PANT = { x: 74, y: 452, w: 822, h: 868 };   // v11: el teléfono va de x 60 a 910 y su pantalla empieza en y 452 (encima, los rótulos)
  const K = PANT.w / (S ? S.vw : 390);
  // Anillo de toque: rodea el botón (no lo tapa), aprieta, onda y se va; recortado por la pantalla.
  const anillo = (i, t) => {
    const q = toques[i]; if (!q) return;
    const w = q.w * K + 26, h = q.h * K + 26, x = q.x * K, y = q.y * K;
    tl.set([`#anillo${i}`, `#onda${i}`], { left: x - w / 2, top: y - h / 2, width: w, height: h }, 0);
    tl.fromTo(`#anillo${i}`, { opacity: 0, scale: 1.2 }, { opacity: 1, scale: 1, duration: 0.26, ease: sale }, t - 0.36);
    tl.to(`#anillo${i}`, { scale: 0.93, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, t - 0.12);
    tl.fromTo(`#onda${i}`, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.35, duration: 0.4, ease: sale, immediateRender: false }, t);
    tl.to(`#anillo${i}`, { opacity: 0, duration: 0.24, ease: "sine.inOut" }, t + 0.12);
  };

  // ---- La función del segundo t ----
  const L5stop = rec5.H - H_RES, T5P = E.t5p;
  const L5 = (t) => L5stop + H_RES * p1io(clamp((t - T5P) / 0.5, 0, 1));    // imprime el renglón morado (0.5 s) y se detiene
  const tij = $("#tijeras"), rend = $("#rendija");
  const pinta = (t) => {
    // 1 y 2: la cámara, el recibo largo y los rollos en el piso
    const c = cam1(t);
    mundo1.style.transform = `translate(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px) scale(${c.s.toFixed(5)})`;
    const L = L1(t);
    largo.papel.style.transform = `translateY(${largo.y(L).toFixed(2)}px)`;
    // Mientras la cámara no ha bajado, el papel sale del cuadro en y=1310 (nunca pasa por el carril de subtítulos).
    largo.ven.style.height = Math.max(0, Math.min(VEN, ((1310 - c.ty) / c.s - RAN1) / S1)).toFixed(2) + "px";
    rollos1.pinta(Math.max(0, L - VEN) * S1);
    piso1.style.opacity = clamp((1352 - (c.ty + F * c.s)) / 30, 0, 1).toFixed(3);   // v11: la línea del piso solo se ve por encima del carril de subtítulos
    // 5: el recibo largo imprime el renglón morado debajo de los rojos y se detiene
    rec5.papel.style.transform = `translateY(${rec5.y(L5(t)).toFixed(2)}px)`;
    // 7: el recibo largo corre, se corta, cae sobre su montón y se queda; las tijeras y la rendija del corte
    rec7L.papel.style.transform = `translateY(${rec7L.y(L7(t)).toFixed(2)}px)`;
    rollos7.pinta(t < E.corte + 0.3 ? 9 * CAP - 5 : 9 * CAP - 5 + 700 * (t - E.corte - 0.3));
    // v12: la ranura se queda; el pedazo cae inclinándose a la izquierda sobre su montón; el cabo dentado queda en la ranura
    rec7L.ven.style.transform = `rotate(${(-3 * p2in(clamp((t - E.corte - 0.02) / 0.3, 0, 1))).toFixed(3)}deg)`;
    cabo7.style.opacity = t >= E.corte ? "1" : "0";
    const x = tijX(t);
    tij.style.transform = `translate(${(x - 275).toFixed(2)}px, ${(tijY(t) - 132).toFixed(2)}px) scale(${TJS})`;
    const der = 440, r0 = clamp(t <= E.corte ? x : 60, 60, der), opR = t < TJ1 ? 0 : t <= E.corte ? 1 : clamp(1 - (t - E.corte) / 0.2, 0, 1);
    rend.style.cssText = `left:${r0.toFixed(1)}px;top:${(Y_CORTE - 3).toFixed(1)}px;width:${(der - r0).toFixed(1)}px;opacity:${opR.toFixed(3)}`;
    // 7: el corto sale a golpes, el papel crece hacia abajo
    rec7.papel.style.transform = "translateY(0px)";
    rec7.ven.style.height = L7c(t).toFixed(2) + "px";
  };
  const drv = { t: 0 };
  tl.fromTo(drv, { t: 0 }, { t: E.dur, duration: E.dur, ease: "none", immediateRender: true, onUpdate: () => pinta(drv.t) }, 0);

  // ---- 1. Gancho: tres renglones ya impresos en el cuadro 0; el total (abajo del papel, nunca encima) sube de $40 a $800 ----
  tl.fromTo("#tit1 .m > span", { y: 16 }, { y: 0, duration: 0.5, ease: sale }, 0);
  const T800 = E.ochocientos + 0.3;
  tl.fromTo("#totnum", { innerText: 40 }, { innerText: 800, snap: { innerText: 40 }, duration: T800 - 0.05, ease: "none" }, 0.05);
  tl.set("#suf1", { opacity: 0 }, 0);
  tl.fromTo("#suf1", { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.3, ease: sale, immediateRender: false }, T800 - 0.05);   // «/mes» solo cuando llega a −$800
  tl.fromTo("#cuenta .tot", { scale: 1 }, { scale: 1.05, duration: 0.2, ease: sale, yoyo: true, repeat: 1, transformOrigin: "0% 60%" }, T800);
  // ---- 2. «Sigue imprimiendo…»: el titular y el total salen en 0.42 s (13 cuadros); la tapa baja (sin velo gris) ----
  // v10: el titular se apaga en 6 cuadros y el nuevo se enciende en 7 (nada de letras partidas ni encimadas)
  tl.to("#tit1", { opacity: 0, duration: 0.2, ease: "sine.in" }, E.c2);
  tl.set("#tit2", { opacity: 0 }, 0);
  tl.to("#tit2", { opacity: 1, duration: 0.22, ease: "sine.out" }, E.c2 + 0.2);
  tl.to("#cuenta", { opacity: 0, y: 40, duration: 0.42, ease: "power1.inOut" }, E.c2);
  tl.set(["#banda2", "#luz2"], { opacity: 0 }, 0);
  tl.to("#banda2", { opacity: 1, duration: 0.4, ease: "sine.inOut" }, E.c2);
  tl.to("#luz2", { opacity: 1, duration: 0.7, ease: "sine.inOut" }, E.c2 + 0.05);
  // La banda oscura detrás del título se queda quieta (antes subía y dejaba el papel bajo el título): la ranura sale de debajo de ella al abrirse.
  // El pie del recibo (marca y cabecera) ya pasó bajo la tapa: se apaga ahí para que no vuelva a salir con renglones debajo.
  tl.to(largo.papel.querySelectorAll(".rf.marca, .rf.cab"), { opacity: 0, duration: 0.25, ease: "sine.inOut" }, E.c2 + 0.02);
  tl.fromTo("#tapa1", { y: 0 }, { y: 940, duration: 0.7, ease: "power1.in", immediateRender: false }, E.c2 + 0.36);   // el borde corto baja: el papel queda limpio

  // ---- 3. Las apps: el editor sin marca, el cursor perdido y el plumón ----
  empuja("#s12", "#s3", E.c3, "derecha");
  mascara("#tit3", E.c3 + 0.06);
  const ruta = [[700, 1180], [300, 1060], [760, 1010], [120, 900], [420, 1100], [780, 1080]];   // v12: se pierde por las zonas vacías (nunca se queda sobre «Arrastra… aquí»)
  tl.set("#cursor", { x: ruta[0][0], y: ruta[0][1], opacity: 0, scale: 1.5, transformOrigin: "0% 0%" }, 0);
  tl.to("#cursor", { opacity: 1, duration: 0.25 }, E.c3 + 0.5);
  const tR0 = E.c3 + 0.65, tR1 = E.armarla - 0.1, dR = (tR1 - tR0) / (ruta.length - 1);
  ruta.slice(1).forEach((p, i) => tl.to("#cursor", { x: p[0], y: p[1], duration: dR, ease: "sine.inOut" }, tR0 + i * dR));
  const trazo = $("#trazo");
  const largoTrazo = 1180;
  tl.set(trazo, { attr: { "stroke-dasharray": largoTrazo, "stroke-dashoffset": largoTrazo } }, 0);
  tl.to(trazo, { attr: { "stroke-dashoffset": 0 }, duration: 0.36, ease: "power1.inOut" }, E.armarla - 0.05);   // v12: el tachón cae en «armarla»

  // ---- 4. El sitio real: el teléfono entra con el empuje y la grabación corre de un tirón ----
  empuja("#s3", "#s4", E.c4, "derecha");
  const telefono = ["#tel", "#sitio", "#encima"];
  tl.set(telefono, { opacity: 0 }, 0);
  tl.set(telefono, { opacity: 1, x: 1080 }, E.c4 - 0.02);
  tl.fromTo(telefono, { x: 1080 }, { x: 0, duration: 0.5, ease: "power1.inOut", immediateRender: false }, E.c4);
  tl.set("#real", { opacity: 0 }, 0);
  tl.fromTo("#real", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c4 + 0.4);
  if (S) anillo(0, S.t0 + toques[0].t);
  // v11: «TU NOMBRE», «TUS SERVICIOS», «LISTO PARA RESERVAR» con la voz; cada uno reemplaza al anterior (8 cuadros)
  const T4 = [E.nombre, E.servicios, E.reservar];
  T4.forEach((t, i) => {
    tl.fromTo(`#r4-${i}`, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.27, ease: sale, immediateRender: false }, t - 0.08);
    const fin = i + 1 < T4.length ? T4[i + 1] - 0.1 : E.c5 + 0.05;   // v13: «LISTO PARA RESERVAR» se queda hasta el corte y se apaga en 8 cuadros
    tl.to(`#r4-${i}`, { opacity: 0, duration: 0.25, ease: "sine.inOut" }, fin - 0.15);
  });

  // ---- 5. Negro: el mismo teléfono (toques en 22 y 11:00 AM) con el puente; 2:13 AM, el recibo vuelve, dos calendarios ----
  empuja("#s4", "#s5", E.c5, "derecha");        // v11: todos los barridos de derecha a izquierda (el teléfono se queda)
  tl.set("#puente5", { opacity: 0 }, 0);
  tl.fromTo("#puente5", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.36, ease: sale, immediateRender: false }, Math.max(E.c5 + 0.46, E.cliente + 0.05));
  tl.to("#puente5", { opacity: 0, y: -16, duration: 0.28, ease: "power1.in" }, E.reloj - 0.34);
  if (S) { anillo(1, S.t0 + toques[1].t); anillo(2, S.t0 + toques[2].t); }
  // v9: corte directo, en el golpe, del calendario a «2:13 AM. Reservado.» con el recibo largo (sin cuadros casi negros).
  tl.set(telefono, { opacity: 0 }, E.reloj);
  tl.set(["#reloj5 .m > span", "#reservado > span"], { yPercent: 110 }, 0);
  tl.set(["#reloj5 .m > span", "#reservado > span"], { yPercent: 0 }, E.reloj);
  tl.set("#mundo5", { opacity: 0 }, 0);
  tl.set("#mundo5", { opacity: 1 }, E.reloj);
  // v10: el pago del gancho: la cámara se acerca 1.2x al renglón morado (ding) y vuelve antes de las tarjetas.
  tl.fromTo("#mundo5", { scale: 1 }, { scale: 1.15, duration: 0.4, ease: "power2.out", transformOrigin: "740px 900px", immediateRender: false }, E.zin5);   // v12: 1.15x, la ranura queda dentro del cuadro
  tl.to("#mundo5", { scale: 1, duration: 0.4, ease: "power2.inOut", transformOrigin: "740px 900px" }, E.zout5);
  tl.set(["#cal1", "#cal2"], { opacity: 0 }, 0);
  // v12: las dos fichas entran en 8 cuadros cada una, juntas en «calendario», y quedan quietas 1.2 s; la del cliente se marca en «suyo».
  const tCal = Math.max(E.calendario - 0.2, E.zout5 + 0.3);
  tl.fromTo("#cal1", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.27, ease: sale, immediateRender: false }, tCal);
  tl.fromTo("#cal2", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.27, ease: sale, immediateRender: false }, tCal + 0.16);
  tl.to("#cal2", { borderColor: "rgba(185, 140, 255, 1)", duration: 0.3, ease: "sine.inOut" }, E.suyo - 0.05);

  // ---- 6. El texto 1 hora antes (si está): la tarjeta de papel ya viene en el empuje ----
  let antes7 = "#s5";
  if (REC) {
    empuja("#s5", "#s6", E.c6, "derecha");
    tl.fromTo("#aviso6", { y: 40, rotation: -1.2 }, { y: 0, rotation: 0, duration: 0.9, ease: sale, immediateRender: false }, E.c6 + 0.1);
    document.querySelectorAll("#aviso6 .chico span").forEach((sp, i) => {
      const mk = document.createElement("i"); mk.className = "barre6"; sp.appendChild(mk);
      tl.set(mk, { scaleX: 0 }, 0);
      tl.to(mk, { scaleX: 1, duration: 0.4, ease: "power1.inOut" }, E.c6 + 0.6 + i * 0.45);
    });
    antes7 = "#s6";
  }

  // ---- 7. Los dos recibos ----
  empuja(antes7, "#s7", E.c7, "derecha");
  tl.set("#hojaA", { rotation: -26, svgOrigin: "250 120" }, 0); tl.set("#hojaB", { rotation: 26, svgOrigin: "250 120" }, 0);
  ["#hojaA", "#hojaB"].forEach((h) => tl.to(h, { rotation: 0, duration: E.corte - TJ1, ease: "power2.in" }, TJ1));   // un solo «snip», en la ranura
  // Al caer el recibo, el montón se asienta (golpe sordo, 11 cuadros).
  tl.fromTo(rollos7.caja, { scaleY: 1 }, { keyframes: { scaleY: [1, 0.965, 1.01, 1] }, duration: 0.36, ease: "none", transformOrigin: `50% ${F7}px`, immediateRender: false }, E.corte + 0.32);
  // Arriba, una sola frase: «¿El precio?» y, en «empiezan», la frase del riesgo.
  tl.set(["#tit7 .m > span", "#tit7b .m > span"], { yPercent: 115 }, 0);
  mascara("#tit7", E.precio + 0.05);
  tl.to("#tit7", { opacity: 0, duration: 0.27, ease: "sine.inOut" }, E.empiezan - 0.3);
  mascara("#tit7b", E.empiezan - 0.05, 0.14);
  // v12: la ranura del corto aparece cuando las tijeras ya se fueron (nada se encima)
  const ran7 = rec7.el.querySelector(".ranura");
  tl.set(ran7, { opacity: 0 }, 0);
  tl.to(ran7, { opacity: 1, duration: 0.3, ease: "sine.inOut" }, E.corte + 0.3);
  // Las placas al pie de cada recibo
  tl.set(["#tot800", "#grande7"], { opacity: 0 }, 0);
  tl.fromTo("#tot800", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.36, ease: sale, immediateRender: false }, E.corte + 0.5);
  tl.fromTo("#grande7", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.36, ease: sale, immediateRender: false }, E.sesenta + 0.4);
  // «$0» da un golpe de escala en «cero»; «Hosting $60/mes» se resalta en «sesenta».
  const filas7 = [...rec7.papel.querySelectorAll(".rf.par")];
  const fila0 = filas7.find((r) => r.textContent.includes("$0")), filaHosting = filas7.find((r) => r.textContent.includes("60"));
  if (fila0) tl.fromTo(fila0.querySelector("b"), { scale: 1 }, { keyframes: { scale: [1, 1.2, 1] }, duration: 0.36, ease: "sine.inOut", transformOrigin: "100% 60%", immediateRender: false }, E.cero - 0.05);
  if (filaHosting) {
    const mk = document.createElement("i"); mk.className = "marcador"; filaHosting.appendChild(mk);
    tl.set(mk, { scaleX: 0 }, 0);
    tl.to(mk, { scaleX: 1, duration: 0.4, ease: "power1.inOut" }, E.sesenta + 0.3);
  }
  tl.set("#aprobado", { opacity: 0, rotation: -7 }, 0);
  tl.fromTo("#aprobado", { opacity: 0, scale: 1.3, rotation: -12 }, { opacity: 1, scale: 1, rotation: -7, duration: 0.27, ease: "power1.in", immediateRender: false }, E.apruebas - 0.1);   // 8 cuadros
  tl.to("#aprobado", { keyframes: { scale: [1, 0.96, 1.015, 1] }, duration: 0.42, ease: "none" }, E.apruebas + 0.17);

  // ---- 8. Papel: la tira de dos días; el formulario se llena (día 1) y llega la miniatura del borrador (día 2) ----
  empuja("#s7", "#s8", E.c8, "derecha");
  mascara("#tit8", E.c8 + 0.06);
  tl.set(["#cero8", "#hilo8", "#ok1", "#ok2", "#tag8"], { opacity: 0 }, 0);
  tl.fromTo("#cero8", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c8 + 0.32);
  tl.set("#dia1 .m > span", { yPercent: 140 }, 0);
  // v12: «Día 2» está desde el principio como «lo que sigue»: gris oscuro (≥ 4.5:1 sobre el papel) y el círculo punteado; se marca en «días».
  tl.set("#dia2", { opacity: 1 }, 0);
  tl.set(["#dia2 .m > span", "#dia2 b"], { color: "#5f5866" }, 0);
  tl.set("#bola2", { borderColor: "#8a8290", borderStyle: "dashed" }, 0);
  // v9: «Día 1» entra con la escena (la voz ya dice «formulario»); el formulario se llena y se marca.
  tl.fromTo("#dia1 .m > span", { yPercent: 140 }, { yPercent: 0, duration: 0.4, ease: sale, immediateRender: false }, E.c8 + 0.12);
  const nF = X.form.length, tF0 = E.c8 + 0.35, dF = 0.32;
  for (let i = 0; i < nF; i++) tl.fromTo(`#v8-${i}`, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.3, ease: "none", immediateRender: true }, tF0 + i * dF);
  const tOk1 = tF0 + nF * dF + 0.05;
  tl.to("#bola1", { backgroundColor: "#7b2dff", borderColor: "#7b2dff", duration: 0.3, ease: "sine.inOut" }, tOk1);
  tl.fromTo("#ok1", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, tOk1 + 0.05);
  tl.fromTo("#hilo8", { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: 0.4, ease: "power1.inOut", transformOrigin: "50% 0%", immediateRender: false }, tOk1 + 0.25);
  tl.to("#dia2 .m > span", { color: "#16101f", duration: 0.3, ease: "sine.inOut" }, E.dias - 0.1);
  tl.to("#dia2 b", { color: "#7b2dff", duration: 0.3, ease: "sine.inOut" }, E.dias - 0.1);
  tl.set("#bola2", { borderStyle: "solid" }, E.dias + 0.15);
  tl.fromTo("#ok2", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: sale, immediateRender: false }, E.dias + 0.2);
  tl.to("#bola2", { backgroundColor: "#7b2dff", borderColor: "#7b2dff", duration: 0.3, ease: "sine.inOut" }, E.dias + 0.15);
  // Día 2: el formulario se va a la izquierda y entra la miniatura del borrador (las dos opacas), con «Ejemplo».
  tl.set("#mini8", { x: 960 }, 0);
  tl.to("#form8", { x: -960, duration: 0.44, ease: empuje }, E.dias + 0.1);
  tl.fromTo("#mini8", { x: 960 }, { x: 0, duration: 0.44, ease: empuje, immediateRender: false }, E.dias + 0.1);
  tl.fromTo("#tag8", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.27, ease: sale, immediateRender: false }, E.dias + 0.28);   // EN: entra con su tarjeta

  // ---- 9. Cierre: el ticket con la dirección sale de la ranura; todo queda quieto 2 s o más al final ----
  empuja("#s8", "#s9", E.c9, "derecha");
  tl.set("#ticket9 .papel", { y: -240 }, 0);
  tl.fromTo("#ticket9 .papel", { y: -240 }, { y: 0, duration: 0.5, ease: sale, immediateRender: false }, E.c9 + 0.3);
  tl.set(["#cta9", "#hoy9", "#chico9"], { opacity: 0 }, 0);
  tl.fromTo("#cta9", { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.4, ease: sale, immediateRender: false }, E.c9 + 0.55);
  tl.fromTo("#hoy9", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c9 + 0.7);
  tl.fromTo("#chico9", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.38, ease: sale, immediateRender: false }, E.c9 + 0.85);
  // v9: un subrayado limpio que se dibuja una vez (0.4 s); desde ahí el cierre queda quieto.
  tl.fromTo("#raya9", { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: "power2.out", transformOrigin: "0% 50%" }, E.c9 + 0.85);

  // ---------- Deriva: la cámara se acerca despacio en las escenas que quedan quietas (sin llegar al carril) ----------
  const deriva = (sel, t0, t1, a = 1.025) => tl.fromTo(sel, { scale: 1 }, { scale: a, duration: t1 - t0, ease: "none", transformOrigin: "920px 45%", immediateRender: false }, t0);   // v10: el borde x 920 queda fijo (nada entra en la zona de la app)
  deriva("#s3", E.c3 + 0.44, E.c4 + 0.44, 1.03);
  deriva("#s5", E.reloj + 0.6, E.c6 + 0.44, 1.03);
  if (REC) deriva("#s6", E.c6 + 0.44, E.c7 + 0.44, 1.06);
  deriva("#s8", E.c8 + 0.44, E.c9 + 0.44, 1.02);

  // ---------- Grano: se mueve 15 veces por segundo ----------
  for (let t = 0, k = 0; t < E.dur; t += 1 / 15, k++) tl.set("#grano", { backgroundPosition: `${(k * 137) % 400}px ${(k * 251) % 400}px` }, t);

  // ---------- Subtítulos: carril fijo, una placa por frase ----------
  const CORTES = [E.c3, E.c4, E.c5, E.c6, E.c7, E.c8, E.c9].filter((c) => c !== undefined);
  window.CORTES_X = CORTES;
  const SUBS = (window.SUBS || []).filter((s) => !s.oculto);
  const T = SUBS.map((s, i, all) => {
    const next = all[i + 1];
    let end = !next ? s.t1 + 0.3 : next.clip === s.clip ? Math.min(next.t0, s.t1 + 0.6) : Math.min(s.t1 + 0.5, next.t0);
    // v12: la última frase de una escena se va con su escena (no se queda sobre la siguiente)
    const corteFin = next && next.clip !== s.clip ? CORTES.find((c) => c > s.t0 + 0.3 && c < end) : undefined;
    if (corteFin !== undefined) end = Math.min(end, corteFin + 0.2);
    // v11: un subtítulo que empieza durante un barrido espera a que la escena nueva cubra el cuadro
    const enBarrido = CORTES.find((c) => s.t0 > c - 0.05 && s.t0 < c + 0.42);
    // v12: el de la primera frase de una escena entra con la voz (0.05 s después a lo sumo; legible antes de 0.15 s), aunque el empuje siga
    const corteIni = CORTES.find((c) => c > s.t0 && c < s.t0 + 0.3 && i > 0 && all[i - 1].clip !== s.clip);   // EN: la primera frase de una escena no entra antes de su corte
    if (corteIni !== undefined) return { s, t0: corteIni + 0.05, end: Math.min(end, E.c9 + 0.32) };
    return { s, t0: enBarrido !== undefined ? Math.max(s.t0, Math.min(enBarrido + 0.42, s.t0 + 0.05)) : s.t0, end: Math.min(end, E.c9 + 0.32) };
  });
  const pegado = (i) => i + 1 < T.length && Math.abs(T[i + 1].t0 - T[i].end) < 0.06 && T[i + 1].s.clip === T[i].s.clip;
  T.forEach(({ s, t0, end }, i) => {
    const el = document.createElement("div");
    // v10: sobre papel, el subtítulo va claro (caja lila clara, letra tinta); sobre negro y morado, la placa oscura.
    const papel = [[E.c3, E.c4], [E.c6, E.c7], [E.c8, E.c9]].some(([a, b]) => a !== undefined && s.t0 + 0.1 >= a && s.t0 + 0.1 < b);
    el.className = "cap" + (papel ? " claro" : "");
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
