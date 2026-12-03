// El gráfico de velas, los cuatro casos (A, B, C y D) y la tarjeta «Tu cuenta».
// Cada caso es un camino de precio determinista que pasa por puntos de paso
// puestos en las palabras de la voz; las velas salen de ese camino y los
// toques (TP, SL, trailing) se calculan del mismo camino.
(() => {
  const { ctx, W, H, V, C, clamp, lerp, E, seg, flash, rng, money, NF2, T, ESC, rr, tx, tw, runs, pill, check, cross, coin, cristal, liveDot } = window.MK;
  const FPS = 60;

  // Diseño: dónde va el gráfico y la tarjeta de la cuenta en cada formato.
  const L = V
    ? { chart: { x: 40, y: 340, w: 1000, h: 980 }, card: { x: 560, y: 92, w: 470, h: 164 }, labelW: 210, font: 24 }
    : { chart: { x: 70, y: 128, w: 1340, h: 780 }, card: { x: 1458, y: 48, w: 404, h: 156 }, labelW: 200, font: 22 };

  function interp(wps, t) {
    if (t <= wps[0][0]) return wps[0][1];
    for (let i = 0; i < wps.length - 1; i++) {
      const [t0, p0] = wps[i], [t1, p1] = wps[i + 1];
      if (t <= t1) return lerp(p0, p1, E.sine((t - t0) / (t1 - t0)));
    }
    return wps[wps.length - 1][1];
  }

  function crearCaso(cfg) {
    const r = rng(cfg.seed);
    const tS = cfg.tOpen - cfg.hist * cfg.dt;
    const N = Math.ceil((cfg.tEnd - tS) * FPS) + 2;
    const fases = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    let walk = 0;
    const P = new Float64Array(N);
    const spikes = [];
    for (let k = 0; k < Math.ceil((cfg.tEnd - tS) / cfg.dt); k++) {
      if (r() < (cfg.spikeP ?? 0.16)) spikes.push({ t: tS + (k + 0.25 + r() * 0.5) * cfg.dt, a: (0.25 + r() * 0.45) * (cfg.spikeAmp ?? 1), d: 0.05 + r() * 0.05 });
    }
    for (let i = 0; i < N; i++) {
      const t = tS + i / FPS;
      walk = walk * 0.97 + (r() - 0.5) * 0.05;
      let n = walk + Math.sin(t * 3.1 + fases[0]) * 0.09 + Math.sin(t * 7.3 + fases[1]) * 0.06 + Math.sin(t * 13.7 + fases[2]) * 0.035;
      let amp = cfg.amp ?? 1;
      for (const q of cfg.quietos || []) amp *= 1 - Math.exp(-Math.pow((t - q) / 0.35, 2));
      let p = interp(cfg.wps, t) + n * amp;
      for (const s of spikes) {
        if (cfg.sinSpikes && cfg.sinSpikes(s.t)) continue;
        const d = Math.abs(t - s.t);
        if (d < s.d) p += (cfg.spikeDir ?? -1) * s.a * (1 - d / s.d);
      }
      if (cfg.cap) p = Math.min(p, cfg.cap(t));
      if (cfg.piso) p = Math.max(p, cfg.piso(t));
      P[i] = p;
    }
    const at = (t) => {
      const f = (t - tS) * FPS;
      const i = Math.max(0, Math.min(N - 2, Math.floor(f)));
      return lerp(P[i], P[i + 1], clamp(f - i));
    };
    // Velas
    const nC = Math.ceil((cfg.tEnd - tS) / cfg.dt);
    const velas = [];
    for (let k = 0; k < nC; k++) {
      const a = tS + k * cfg.dt, b = a + cfg.dt;
      const i0 = Math.round((a - tS) * FPS), i1 = Math.min(N - 1, Math.round((b - tS) * FPS));
      let h = -1e9, l = 1e9;
      for (let i = i0; i <= i1; i++) { h = Math.max(h, P[i]); l = Math.min(l, P[i]); }
      velas.push({ t0: a, t1: b, o: P[i0], c: P[i1], h, l, i0, i1 });
    }
    // Toques
    const ev = [];
    const iOpen = Math.round((cfg.tOpen - tS) * FPS);
    let pos = 100, abierta = true;
    let hechos = 0;
    let maxP = -1e9, trailOn = false, tAct = null;
    const trail = [];
    for (let i = iOpen; i < N && abierta; i++) {
      const t = tS + i / FPS, p = P[i];
      if (hechos < cfg.tps.length && p >= cfg.tps[hechos].nivel && (!cfg.tpsHasta || hechos < cfg.tpsHasta)) {
        const tp = cfg.tps[hechos];
        pos -= tp.pct;
        ev.push({ tipo: "tp", n: hechos + 1, t, nivel: tp.nivel, monto: tp.monto, pos });
        hechos++;
        if (cfg.trailing && hechos === 4) { trailOn = true; tAct = t; maxP = p; }
        continue;
      }
      if (trailOn) {
        maxP = Math.max(maxP, p);
        const nivel = maxP * (1 - cfg.trailing.pct);
        trail.push([t, nivel]);
        if (p <= nivel) {
          ev.push({ tipo: "trail", t, nivel, monto: cfg.trailing.monto, pos: 0, salida: cfg.trailing.salida });
          abierta = false;
        }
        continue;
      }
      if (p <= cfg.sl) {
        ev.push({ tipo: "sl", t, nivel: cfg.sl, monto: cfg.slMonto, pos: 0 });
        abierta = false;
      }
    }
    const tFin = abierta ? cfg.tEnd : ev[ev.length - 1].t;
    return { cfg, tS, at, velas, ev, trail, tAct, tFin, P, N };
  }

  // ----- Los tres casos, puestos en las palabras de la voz -----
  const TPS = [
    { nivel: 101, pct: 10, monto: 0.5 },
    { nivel: 102, pct: 15, monto: 1.5 },
    { nivel: 103, pct: 30, monto: 4.5 },
    { nivel: 104, pct: 25, monto: 5.0 },
  ];
  const e6 = ESC["06"], e7 = ESC["07"];

  // Caso A: operación completa (escena 6).
  const hA = [T("06", "TP1") + 0.12, T("06", "TP2") + 0.12, T("06", "TP3") + 0.12, T("06", "TP4") + 0.12];
  const tPeakA = T("06", "ganando,") + 0.25;
  const tCloseA = T("06", "solo.", 1) + 0.05;
  const oA = e6.t0 + 0.9;
  const casoA = crearCaso({
    seed: 11, dt: 0.42, hist: 16, tOpen: oA, tEnd: e6.t1 + 0.2, sl: 90, slMonto: -37.5, tps: TPS,
    trailing: { pct: 0.03, monto: 3.0, salida: 103.0 },
    quietos: [tPeakA],
    sinSpikes: (t) => t > tPeakA - 0.3 && t < tCloseA + 0.4,
    cap: (t) => (t < tCloseA ? 106.19 : 1e9),
    wps: [
      [oA - 16 * 0.42, 98.3], [oA - 9 * 0.42, 99.15], [oA - 4 * 0.42, 98.95], [oA, 100.0],
      [oA + 1.6, 100.5], [oA + 2.9, 99.85], [oA + 4.3, 100.45], [hA[0] - 2.2, 100.15], [hA[0] - 0.9, 100.62], [hA[0], 101.14],
      [hA[0] + 0.8, 100.7], [hA[1] - 0.9, 101.5], [hA[1], 102.14],
      [hA[1] + 0.8, 101.68], [hA[2] - 0.8, 102.5], [hA[2], 103.14],
      [hA[2] + 0.9, 102.62], [hA[3] - 0.8, 103.5], [hA[3], 104.14],
      [hA[3] + 1.0, 104.95], [hA[3] + 2.0, 104.6], [tPeakA - 1.4, 105.6], [tPeakA - 0.7, 105.3], [tPeakA, 106.19],
      [tPeakA + 0.6, 105.4], [tPeakA + 1.1, 105.6], [tPeakA + 1.8, 104.7], [tCloseA - 0.55, 103.55], [tCloseA, 102.94],
      [tCloseA + 1.2, 102.35], [tCloseA + 2.6, 102.85], [e6.t1, 102.55],
    ],
  });

  // Caso B: gira después del TP2 y cae al SL (escena 7).
  const oB = e7.t0 + 0.8;
  const hB1 = T("07", "TP1") + 0.12, hB2 = T("07", "TP2") + 0.12, giro = T("07", "giró"), tSL = T("07", "stop") + 0.2;
  const tFinB = T("07", "quita.", 0, true) + 0.45;
  const casoB = crearCaso({
    seed: 23, dt: 0.42, hist: 14, tOpen: oB, tEnd: tFinB + 0.4, sl: 90, slMonto: -37.5, tps: TPS, tpsHasta: 2,
    sinSpikes: (t) => t > hB2 - 0.2,
    wps: [
      [oB - 14 * 0.42, 98.9], [oB - 7 * 0.42, 99.5], [oB, 100.0], [oB + 1.3, 100.45], [oB + 2.4, 100.05], [hB1 - 2.4, 100.6],
      [hB1 - 1.1, 100.35], [hB1, 101.14], [hB1 + 0.55, 100.85], [hB2, 102.14], [hB2 + 0.4, 102.35],
      [giro, 101.3], [giro + 0.45, 99.4], [giro + 0.75, 99.9], [tSL - 0.35, 94.0], [tSL, 89.85],
      [tSL + 0.9, 89.35], [tSL + 2.3, 90.25], [tSL + 3.8, 89.6], [tFinB, 89.9],
    ],
  });
  // Caso C: gira después del TP4; el trailing cierra en ganancia.
  const oC = tFinB + 0.25;
  const tTP4C = T("07", "TP4") + 0.05;
  const hC = [oC + 0.55, oC + 1.15, oC + 1.7, tTP4C];
  const tPeakC = tTP4C + 0.45;
  const tCloseC = T("07", "resto") + 0.05;
  const tFinC = T("07", "estrategia") - 0.2;
  const casoC = crearCaso({
    seed: 37, dt: 0.26, hist: 12, tOpen: oC, tEnd: tFinC + 1.2, sl: 90, slMonto: -37.5, tps: TPS,
    trailing: { pct: 0.03, monto: 0.98, salida: 100.98 },
    amp: 0.7, quietos: [tPeakC],
    sinSpikes: (t) => t > tPeakC - 0.3,
    cap: (t) => (t < tCloseC + 0.5 ? 104.1 : 1e9),
    wps: [
      [oC - 12 * 0.26, 99.2], [oC, 100.0], [hC[0], 101.14], [hC[0] + 0.25, 100.9], [hC[1], 102.14], [hC[1] + 0.25, 101.85],
      [hC[2], 103.14], [hC[2] + 0.3, 102.8], [hC[3], 104.02], [tPeakC, 104.1], [tPeakC + 0.35, 103.4],
      [tCloseC - 0.4, 101.7], [tCloseC, 100.92], [tCloseC + 1.0, 100.45], [tCloseC + 2.2, 100.95], [tFinC + 1.2, 100.6],
    ],
  });

  // Caso D: la disciplina (escena 10). Apenas entra, va en contra; se
  // recupera; baja cerca del SL, sube al TP2 y vuelve a bajar cerca del SL.
  // Cuatro días en pocos segundos: el eje de abajo los marca. Nunca toca el SL.
  const e10 = ESC["10"];
  const oD = T("10", "entramos,") + 0.1;
  const tContraD = T("10", "contra."), tNoD = T("10", "No"), tRecD = T("10", "recuperar"), tCamD = T("10", "camino.");
  const tAcD = T("10", "acercarse"), tSl1D = T("10", "stop", 0, true), tSubD = T("10", "subir"), tTp2D = T("10", "TP2,");
  const tVolD = T("10", "volver"), tSl2D = T("10", "stop", 1, true), tCuaD = T("10", "cuatro"), tDiasD = T("10", "días.", 0, true);
  const tFinD = T("10", "Por") + 0.6;
  const dtD = 0.34;
  const rectD = V ? { x: 40, y: 440, w: 1000, h: 880 } : L.chart;
  const casoD = crearCaso({
    seed: 53, dt: dtD, hist: 10, tOpen: oD, tEnd: tFinD, sl: 90, slMonto: -37.5, tps: TPS, tpsHasta: 2,
    amp: 0.8, spikeAmp: 0.6, yr: [89.2, 104.6], padB: V ? 66 : 58, rect: rectD,
    sinSpikes: (t) => (t > tAcD - 0.3 && t < tSubD + 0.2) || (t > tVolD && t < tFinD) || (t > tCamD - 0.6 && t < tAcD),
    piso: () => 90.45,
    cap: (t) => (t < tSubD ? 100.55 : 1e9),
    wps: [
      [oD - 10 * dtD, 98.7], [oD - 6 * dtD, 99.35], [oD - 3 * dtD, 99.05], [oD, 100.0],
      [oD + 0.35, 99.4], [tContraD - 0.2, 95.6], [tContraD + 0.25, 94.6], [tNoD, 95.3], [tNoD + 0.6, 94.4],
      [tRecD, 96.2], [tCamD, 98.8], [tCamD + 0.5, 99.75], [tAcD - 0.1, 99.2],
      [tAcD + 0.5, 95.0], [tSl1D - 0.45, 91.4], [tSl1D - 0.15, 90.85], [tSubD - 0.2, 93.2], [tSubD + 0.2, 97.6],
      [tTp2D - 0.15, 101.25], [tTp2D + 0.2, 102.2], [tTp2D + 0.55, 102.45], [tVolD + 0.25, 101.6],
      [tSl2D - 0.6, 93.2], [tSl2D, 90.95], [tSl2D + 0.4, 91.3], [tCuaD, 92.1], [tDiasD, 91.6], [tFinD, 92.6],
    ],
  });
  // Los cuatro días: el tiempo de la operación partido en cuatro tramos iguales.
  const diasD = [0, 1, 2, 3].map((i) => oD + ((tDiasD - oD) * i) / 4);

  // ----- La tarjeta «Tu cuenta» -----
  // Tramos: cada caso arranca en $1.000 y suma sus montos al llegar la moneda.
  const VUELO = 0.85, CUENTA = 0.6;
  const TRAMOS = [
    { desde: -1, hasta: e6.t0 + 0.3, etiqueta: "", caso: null },
    { desde: e6.t0 + 0.3, hasta: e7.t0 + 0.4, etiqueta: "Ejemplo A", caso: casoA },
    { desde: e7.t0 + 0.4, hasta: oC - 0.05, etiqueta: "Ejemplo B", caso: casoB },
    { desde: oC - 0.05, hasta: ESC["08"].t0 + 0.4, etiqueta: "Ejemplo C", caso: casoC },
    { desde: ESC["08"].t0 + 0.4, hasta: oD - 1.2, etiqueta: "", caso: null },
    { desde: oD - 1.2, hasta: tFinD + 0.4, etiqueta: "Ejemplo D", caso: casoD },
    { desde: tFinD + 0.4, hasta: 1e9, etiqueta: "", caso: null },
  ];
  function tramo(t) { return TRAMOS.find((s) => t >= s.desde && t < s.hasta) || TRAMOS[0]; }
  function cuenta(t) {
    const s = tramo(t);
    let saldo = 1000, sube = 0, baja = 0, pos = 100;
    if (s.caso) {
      for (const e of s.caso.ev) {
        const llega = e.t + VUELO;
        const k = seg(t, llega, llega + CUENTA, E.out);
        saldo += e.monto * k;
        if (t >= llega) {
          if (e.monto > 0) sube = Math.max(sube, flash(t, llega, 1.6));
          else baja = Math.max(baja, flash(t, llega, 2.2));
        }
        if (t >= e.t) pos = lerp(pos, e.pos, 1);
      }
      // La barra baja suave en cada toque.
      pos = 100;
      for (const e of s.caso.ev) pos = lerp(pos, e.pos, seg(t, e.t + 0.1, e.t + 0.6, E.out));
    }
    const enGrafico = s.caso && t >= s.caso.cfg.tOpen - 0.2;
    return { saldo, sube, baja, pos, etiqueta: s.etiqueta, verPos: enGrafico ? 1 : 0, reinicio: flash(t, s.desde, 0.7) };
  }
  // Dónde está la tarjeta: aparece grande en la escena 4 y vuela a la esquina.
  const e4 = ESC["04"];
  const tCuentaGrande = T("04", "ejemplo");
  const tVuela = e4.voz + e4.durVoz + 0.1;
  const tFinCuenta = ESC["11"].t0 + 0.2;
  function cardRect(t) {
    const c = L.card;
    const big = V ? { x: 120, y: 800, w: 840, h: 300 } : { x: 560, y: 470, w: 800, h: 300 };
    const k = seg(t, tVuela, tVuela + 0.95, E.io);
    return { x: lerp(big.x, c.x, k), y: lerp(big.y, c.y, k), w: lerp(big.w, c.w, k), h: lerp(big.h, c.h, k), s: lerp(big.w / c.w, 1, k) };
  }
  function tarjetaCuenta(t) {
    if (t < tCuentaGrande - 0.05 || t > tFinCuenta + 0.6) return null;
    const a = seg(t, tCuentaGrande, tCuentaGrande + 0.45) * (1 - seg(t, tFinCuenta, tFinCuenta + 0.6));
    const r = cardRect(t);
    const st = cuenta(t);
    const s = r.s;
    const extra = 70 * st.verPos * (V ? 1.05 : 1) * seg(t, 0, 1);
    const hPos = 72 * s * clamp(st.verPos);
    const yb = r.y;
    ctx.save();
    ctx.globalAlpha *= a;
    const glowCol = st.baja > 0 ? `rgba(248,113,113,${0.7 * st.baja})` : `rgba(57,255,20,${0.65 * st.sube})`;
    cristal(r.x, yb, r.w, r.h + hPos, 22 * s, {
      fill: "rgba(10,16,28,0.74)", tinte: "rgba(74,222,128,0.10)",
      borde: st.sube > 0 || st.baja > 0 ? glowCol : undefined, brillo: 26 * Math.max(st.sube, st.baja), lw: 2,
    });
    const px = r.x + 28 * s;
    tx("Tu cuenta", px, yb + 42 * s, { size: 23 * s, wt: 600, color: C.tx2 });
    if (st.etiqueta) {
      const w = tw(st.etiqueta, 18 * s, "Inter", 700) + 24 * s;
      pill(r.x + r.w - w - 22 * s, yb + 20 * s, w, 30 * s, { fill: "rgba(167,139,250,0.14)", stroke: "rgba(167,139,250,0.5)", lw: 1.5 });
      tx(st.etiqueta, r.x + r.w - w / 2 - 22 * s, yb + 41 * s, { size: 18 * s, wt: 700, color: C.v, align: "center" });
    }
    const col = st.saldo < 999.995 ? C.r : st.saldo > 1000.005 ? C.neon : C.tx;
    const glow = st.baja > 0.05 ? "rgba(248,113,113,0.8)" : st.sube > 0.05 ? "rgba(57,255,20,0.9)" : null;
    tx(money(st.saldo), px, yb + 112 * s, { size: 60 * s, wt: 800, color: col, glow, glowB: 26 * s });
    if (hPos > 1) {
      ctx.save();
      ctx.globalAlpha *= clamp(st.verPos);
      const y0 = yb + r.h + 8 * s;
      tx(`Posición abierta: ${Math.round(st.pos)} %`, px, y0 + 4 * s, { size: 20 * s, wt: 600, color: C.tx2 });
      const bw = r.w - 56 * s, bh = 12 * s;
      pill(px, y0 + 20 * s, bw, bh, { fill: "rgba(255,255,255,0.08)" });
      if (st.pos > 0.5) {
        ctx.save();
        rr(px, y0 + 20 * s, bw * st.pos / 100, bh, bh / 2);
        const g = ctx.createLinearGradient(px, 0, px + bw, 0);
        g.addColorStop(0, C.v); g.addColorStop(1, C.c);
        ctx.fillStyle = g; ctx.shadowColor = C.v; ctx.shadowBlur = 12; ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    return { x: px, y: yb + 92 * s };
  }
  const destinoSaldo = () => ({ x: L.card.x + 120, y: L.card.y + 90 });

  // ----- Dibujo del gráfico -----
  // Eje con un corte: de 88,5 a 98,6 (donde solo está el SL) ocupa la franja
  // de abajo; de 98,6 hacia arriba, el resto. Así las velas se ven grandes y
  // el SL sigue abajo, lejos, con el corte a la vista.
  // El caso D va en un eje sin corte: pasa casi todo el tiempo cerca del SL.
  function yRango(caso) { return caso.cfg.yr ? [caso.cfg.yr[0], null, caso.cfg.yr[1]] : caso === casoA ? [88.5, 98.6, 107.2] : [88.3, 98.6, 105.2]; }
  const CORTE = 0.2;
  function geometria(caso, rect = caso.cfg.rect || L.chart) {
    const { x, y, w, h } = rect;
    const padL = 26, padR = L.labelW, padT = V ? 96 : 84, padB = caso.cfg.padB || 30;
    const cx0 = x + padL, cx1 = x + w - padR, cy0 = y + padT, cy1 = y + h - padB;
    const [y0, yb, y1] = yRango(caso);
    const hb = yb === null ? 0 : (cy1 - cy0) * CORTE;
    const Y = yb === null ? (p) => cy1 - ((p - y0) / (y1 - y0)) * (cy1 - cy0)
      : (p) => (p <= yb ? cy1 - ((p - y0) / (yb - y0)) * hb : cy1 - hb - ((p - yb) / (y1 - yb)) * (cy1 - cy0 - hb));
    const nTot = caso.velas.length;
    const cw = (cx1 - cx0) / nTot;
    const X = (k) => cx0 + (k + 0.5) * cw;
    return { X, Y, cx0, cx1, cy0, cy1, cw, yCorte: yb === null ? null : cy1 - hb, padR };
  }
  function grafico(caso, t, alpha = 1, rect = L.chart, opt = {}) {
    if (alpha <= 0) return;
    const cfg = caso.cfg;
    const { x, y, w, h } = rect;
    const { X, Y, cx0, cx1, cy0, cy1, cw, yCorte, padR } = geometria(caso, rect);
    const [y0, , y1] = yRango(caso);
    const tAp = cfg.tOpen - 0.7;
    ctx.save();
    ctx.globalAlpha *= alpha;
    cristal(x, y, w, h, 26, { fill: "rgba(8,13,24,0.72)", sombra: 60 });
    // Encabezado
    const hy = y + (V ? 50 : 46);
    tx(opt.titulo || "", x + 30, hy, { size: V ? 26 : 24, wt: 700, color: C.tx, fam: "Space Grotesk" });
    tx(V ? "LONG a 100 · margen $10 (1 %) · 50x = $500" : "LONG a 100 · margen $10 (1 % de la cuenta) · 50x · posición $500", x + 30, hy + (V ? 34 : 30), { size: V ? 21 : 19, wt: 500, color: C.tx2 });
    // Rejilla
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let p = yCorte === null ? Math.ceil(y0) : 99; p <= y1; p++) { ctx.moveTo(cx0, Y(p)); ctx.lineTo(cx1, Y(p)); }
    ctx.stroke();
    // Corte del eje: franja tenue y doble raya a la izquierda.
    if (yCorte !== null) {
    const bandG = ctx.createLinearGradient(0, yCorte - 14, 0, yCorte + 14);
    bandG.addColorStop(0, "rgba(255,255,255,0)"); bandG.addColorStop(0.5, "rgba(255,255,255,0.05)"); bandG.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = bandG; ctx.fillRect(cx0, yCorte - 14, cx1 - cx0, 28);
    ctx.strokeStyle = "rgba(169,180,199,0.55)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (const dx of [0, 9]) { ctx.moveTo(cx0 - 10 + dx, yCorte + 9); ctx.lineTo(cx0 + dx, yCorte - 9); }
    ctx.stroke();
    }
    ctx.restore();
    // Días (caso D): rayas verticales y «Día 1… Día 4» abajo, a medida que pasan.
    if (opt.dias) {
      const xs = opt.dias.map((td) => X((td - caso.tS) / cfg.dt - 0.5));
      const xEnd = X((opt.diasFin - caso.tS) / cfg.dt - 0.5);
      opt.dias.forEach((td, i) => {
        const kd = seg(t, td - 0.1, td + 0.4, E.out);
        if (kd <= 0) return;
        const xa = xs[i], xb = i < 3 ? xs[i + 1] : xEnd;
        ctx.save();
        ctx.globalAlpha *= kd;
        if (i > 0) {
          ctx.strokeStyle = "rgba(125,211,252,0.35)"; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(xa, cy0 - 6); ctx.lineTo(xa, cy1 + 8); ctx.stroke();
          ctx.setLineDash([]);
        }
        const actual = t >= td && (i === 3 || t < opt.dias[i + 1]);
        const fs = V ? 22 : 20, lab = `Día ${i + 1}`;
        const ww = tw(lab, fs, "Inter", 800) + 26, xm = Math.min((xa + xb) / 2, cx1 - ww / 2 - 4);
        pill(xm - ww / 2, cy1 + 12, ww, fs + 16, { fill: actual ? "rgba(125,211,252,0.2)" : "rgba(4,7,13,0.7)", stroke: actual ? C.c : "rgba(125,211,252,0.4)", lw: 1.5 });
        tx(lab, xm, cy1 + 12 + fs + 2, { size: fs, wt: 800, color: actual ? C.c : C.tx2, align: "center" });
        ctx.restore();
      });
    }
    // Niveles (aparecen al abrir la operación)
    const niveles = [
      { p: 100, txt: "Entrada", col: C.v, k: 0 },
      ...TPS.map((tp, i) => ({ p: tp.nivel, txt: `TP${i + 1}`, col: C.g, k: 1 + i, tp: i + 1 })),
      { p: 90, txt: "SL", col: C.r, k: 5, sl: true },
    ];
    for (const n of niveles) {
      if (n.p < y0 || n.p > y1) continue;
      const ka = seg(t, cfg.tOpen + n.k * 0.12, cfg.tOpen + n.k * 0.12 + 0.45);
      if (ka <= 0) continue;
      const evTp = n.tp ? caso.ev.find((e) => e.tipo === "tp" && e.n === n.tp) : null;
      const evSl = n.sl ? caso.ev.find((e) => e.tipo === "sl") : null;
      const toc = evTp && t >= evTp.t ? evTp : evSl && t >= evSl.t ? evSl : null;
      const fl = toc ? flash(t, toc.t, 1.0) : 0;
      const yy = Y(n.p);
      ctx.save();
      ctx.globalAlpha *= ka;
      ctx.strokeStyle = n.col;
      ctx.lineWidth = 2 + fl * 3;
      ctx.globalAlpha *= toc ? 0.95 : 0.6;
      if (fl > 0) { ctx.shadowColor = n.col; ctx.shadowBlur = 30 * fl; }
      if (!n.tp && !n.sl) ctx.setLineDash([]);
      else ctx.setLineDash(toc ? [] : [10, 8]);
      ctx.beginPath(); ctx.moveTo(cx0, yy); ctx.lineTo(lerp(cx0, cx1, ka), yy); ctx.stroke();
      ctx.restore();
      // Etiqueta a la derecha
      const lx = cx1 + 14, lw = padR - 28, lh = V ? 40 : 36;
      ctx.save();
      ctx.globalAlpha *= ka;
      const lleno = toc ? n.col : "rgba(4,7,13,0.78)";
      pill(lx, yy - lh / 2, lw, lh, { fill: lleno, stroke: n.col, lw: 2, glow: fl > 0 ? n.col : null, glowB: 30 * fl });
      const fc = toc ? "#04070d" : n.col;
      const fs = V ? 21 : 19;
      tx(n.txt, lx + 14, yy + fs * 0.36, { size: fs, wt: 800, color: fc });
      if (toc && toc.monto !== undefined) {
        tx(money(toc.monto, 2, true), lx + lw - 12, yy + fs * 0.36, { size: fs, wt: 800, color: fc, align: "right" });
      } else {
        tx(NF2.format(n.p).replace(",00", ""), lx + lw - 14, yy + fs * 0.36, { size: fs, wt: 600, color: fc, align: "right" });
      }
      ctx.restore();
    }
    // Línea del trailing stop (punteada, persigue al precio a un 3 %)
    if (caso.tAct && t >= caso.tAct) {
      const kk = caso.trail.filter((p) => p[0] <= t);
      if (kk.length) {
        const nivel = kk[kk.length - 1][1];
        const evT = caso.ev.find((e) => e.tipo === "trail");
        const cerrado = evT && t >= evT.t;
        const fl = cerrado ? flash(t, evT.t, 1.0) : 0;
        const xa = X(Math.floor((caso.tAct - caso.tS) / cfg.dt));
        const yy = Y(cerrado ? evT.nivel : nivel);
        ctx.save();
        ctx.globalAlpha *= seg(t, caso.tAct, caso.tAct + 0.4) * (cerrado ? 1 - 0.6 * seg(t, evT.t + 1.2, evT.t + 2) : 1);
        ctx.strokeStyle = C.c; ctx.lineWidth = 3 + 3 * fl; ctx.setLineDash([4, 9]); ctx.lineCap = "round";
        if (fl) { ctx.shadowColor = C.c; ctx.shadowBlur = 26 * fl; }
        ctx.beginPath(); ctx.moveTo(xa, yy); ctx.lineTo(cx1, yy); ctx.stroke();
        ctx.setLineDash([]);
        const tl = V ? "Trailing 3 %" : "Trailing stop 3 %";
        const fs = V ? 20 : 18;
        const ww = tw(tl, fs, "Inter", 700) + 22;
        pill(xa, yy + 10, ww, fs + 16, { fill: "rgba(4,7,13,0.8)", stroke: C.c, lw: 1.5 });
        tx(tl, xa + ww / 2, yy + 10 + fs + 2, { size: fs, wt: 700, color: C.c, align: "center" });
        ctx.restore();
      }
    }
    // Velas
    const visibles = caso.velas.filter((v) => v.t0 <= t && (t >= tAp || v.t1 <= tAp + 0.01));
    const bw = Math.max(3, cw * 0.62);
    for (let k = 0; k < visibles.length; k++) {
      const v = visibles[k];
      const formando = t < v.t1;
      let o = v.o, c = v.c, hi = v.h, lo = v.l;
      if (formando) {
        c = caso.at(t);
        hi = o; lo = o;
        const i1 = Math.round((t - caso.tS) * FPS);
        for (let i = v.i0; i <= i1; i++) { hi = Math.max(hi, caso.P[i]); lo = Math.min(lo, caso.P[i]); }
      }
      const up = c >= o;
      const col = up ? C.g : C.r;
      const xx = X(caso.velas.indexOf(v));
      ctx.save();
      ctx.globalAlpha *= t < tAp ? 0 : seg(t, tAp, tAp + 0.5) * (v.t1 <= cfg.tOpen ? 0.55 : 1);
      if (formando) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, bw * 0.14);
      ctx.beginPath(); ctx.moveTo(xx, Y(hi)); ctx.lineTo(xx, Y(lo)); ctx.stroke();
      const top = Y(Math.max(o, c)), bot = Y(Math.min(o, c));
      ctx.fillStyle = col;
      rr(xx - bw / 2, top, bw, Math.max(2, bot - top), Math.min(3, bw / 3));
      ctx.fill();
      ctx.restore();
    }
    // Precio actual a la derecha
    const enCurso = t >= tAp && t <= cfg.tEnd;
    if (enCurso) {
      const p = caso.at(Math.min(t, cfg.tEnd));
      const yy = Y(p);
      const last = visibles[visibles.length - 1];
      const col = last && caso.at(t) >= last.o ? C.g : C.r;
      ctx.save();
      ctx.globalAlpha *= seg(t, tAp, tAp + 0.5);
      ctx.strokeStyle = col; ctx.globalAlpha *= 0.55; ctx.setLineDash([2, 6]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(last ? X(caso.velas.indexOf(last)) + bw : cx0, yy); ctx.lineTo(cx1, yy); ctx.stroke();
      ctx.restore();
    }
    // Marca de la entrada
    if (t >= cfg.tOpen) {
      const k = seg(t, cfg.tOpen, cfg.tOpen + 0.5, E.back);
      const kx = X(Math.floor((cfg.tOpen - caso.tS) / cfg.dt));
      const yy = Y(100) + (V ? 66 : 58);
      ctx.save();
      ctx.globalAlpha *= clamp(k);
      const lab = "LONG";
      const fs = V ? 20 : 18;
      const ww = tw(lab, fs, "Inter", 800) + 24;
      pill(kx - ww / 2, yy - fs - 8, ww, fs + 16, { fill: "rgba(167,139,250,0.2)", stroke: C.v, lw: 1.5 });
      tx(lab, kx, yy + 2, { size: fs, wt: 800, color: C.v, align: "center" });
      ctx.fillStyle = C.v;
      ctx.beginPath(); ctx.moveTo(kx, yy - fs - 16); ctx.lineTo(kx - 8, yy - fs - 6); ctx.lineTo(kx + 8, yy - fs - 6); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return { X, Y, cx0, cx1, cy0, cy1, cw };
  }
  // Monedas que vuelan del toque a la tarjeta.
  function monedas(caso, t, geo) {
    for (const e of caso.ev) {
      const k = (t - e.t) / VUELO;
      if (k < 0 || k > 1.05) continue;
      const kk = E.io(clamp(k));
      const k0 = Math.floor((e.t - caso.tS) / caso.cfg.dt);
      const x0 = geo.X(k0), y0 = geo.Y(e.nivel);
      const d = destinoSaldo();
      const cxm = lerp(x0, d.x, 0.5), cym = Math.min(y0, d.y) - (V ? 160 : 220);
      const x = (1 - kk) * (1 - kk) * x0 + 2 * (1 - kk) * kk * cxm + kk * kk * d.x;
      const y = (1 - kk) * (1 - kk) * y0 + 2 * (1 - kk) * kk * cym + kk * kk * d.y;
      const col = e.monto >= 0 ? C.g : C.r;
      ctx.save();
      ctx.globalAlpha *= 1 - seg(k, 0.88, 1.05, E.lin);
      // Estela
      for (let j = 1; j <= 5; j++) {
        const kj = E.io(clamp(k - j * 0.035));
        const xj = (1 - kj) * (1 - kj) * x0 + 2 * (1 - kj) * kj * cxm + kj * kj * d.x;
        const yj = (1 - kj) * (1 - kj) * y0 + 2 * (1 - kj) * kj * cym + kj * kj * d.y;
        ctx.globalAlpha *= 0.8;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(xj, yj, (V ? 14 : 12) * (1 - j * 0.12), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= 1 - seg(k, 0.9, 1.05, E.lin);
      coin(x, y, V ? 24 : 21, col, money(e.monto, 2, true));
      ctx.restore();
      // Destello en el punto del toque
      const f = flash(t, e.t, 0.6);
      if (f > 0) {
        ctx.save();
        ctx.globalAlpha *= f;
        ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x0, y0, 12 + (1 - f) * 50, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Sonidos: momentos para la mezcla (los lee mezcla.py).
  const EVENTOS = [];
  for (const [nombre, caso] of [["A", casoA], ["B", casoB], ["C", casoC], ["D", casoD]]) {
    EVENTOS.push({ tipo: "abre", caso: nombre, t: caso.cfg.tOpen });
    for (const e of caso.ev) {
      EVENTOS.push({ tipo: e.tipo, caso: nombre, t: e.t, monto: e.monto });
      EVENTOS.push({ tipo: e.monto >= 0 ? "llega" : "llega-roja", caso: nombre, t: e.t + VUELO });
    }
  }

  window.VELAS = { L, casoA, casoB, casoC, casoD, diasD, tFinD, grafico, geometria, monedas, tarjetaCuenta, cuenta, cardRect, EVENTOS, TPS, tVuela, tCuentaGrande };
})();
