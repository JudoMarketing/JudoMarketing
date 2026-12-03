// Las 11 escenas de «Así funciona Marketter». Cada una se dibuja desde el
// segundo t y sus momentos caen en las palabras de la voz (T).
(() => {
  const M = window.MK, VL = window.VELAS;
  const { ctx, W, H, V, C, clamp, lerp, E, seg, env, flash, money, T, ESC, rr, tx, tw, runs, grad, wrap, pill, gradBtn,
    check, cross, lock, shield, linkIcon, clockIcon, liveDot, miniVelas, coin, dedo, ripple, logo, marca, cristal, ceja } = M;

  const CEJA = V ? { x: 60, y: 150 } : { x: 80, y: 86 };

  // ---------- Piezas compartidas ----------
  function hub(x, y, r, a = 1, estado = 1) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    const br = 0.5 + 0.5 * Math.sin(performanceT * 1.6);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
    g.addColorStop(0, `rgba(74,222,128,${0.18 + 0.08 * br})`); g.addColorStop(1, "rgba(74,222,128,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    cristal(x - r, y - r, 2 * r, 2 * r, r, { fill: "rgba(10,16,28,0.78)", borde: estado ? "rgba(74,222,128,0.65)" : "rgba(169,180,199,0.35)", brillo: estado ? 22 : 0, lw: 2.5 });
    logo(x, y - r * 0.04, r * 1.05, 1, estado ? 0.6 : 0);
    ctx.restore();
  }
  let performanceT = 0;

  function lineaLuz(x0, y0, x1, y1, t, k, col = C.g, curva = 0.25, pulso = true) {
    if (k <= 0) return;
    const mx = (x0 + x1) / 2 + (y1 - y0) * curva, my = (y0 + y1) / 2 - (x1 - x0) * curva;
    const pt = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1];
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = col;
    ctx.globalAlpha *= 0.55;
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.beginPath();
    const n = 40;
    for (let i = 0; i <= n * k; i++) { const [px, py] = pt(i / n); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
    ctx.restore();
    if (pulso && k >= 1) {
      for (let j = 0; j < 3; j++) {
        const u = (t * 0.55 + j / 3) % 1;
        const [px, py] = pt(u);
        ctx.save();
        ctx.fillStyle = "#d9ffe6"; ctx.shadowColor = col; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
  function chip(txt, x, y, o = {}) {
    // Píldora de cristal con icono opcional. Devuelve el ancho.
    const size = o.size || (V ? 30 : 26);
    const h = size * 2.05;
    const iconW = o.icon ? size * 1.5 : 0;
    const w = tw(txt, size, "Inter", o.wt || 600) + size * 1.6 + iconW;
    const x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    cristal(x0, y, w, h, h / 2, { fill: o.fill || "rgba(12,18,30,0.72)", borde: o.borde, brillo: o.brillo, lw: 2, sombra: 30 });
    if (o.icon) o.icon(x0 + size * 0.8 + iconW * 0.3, y + h / 2, size);
    tx(txt, x0 + size * 0.8 + iconW, y + h / 2 + size * 0.36, { size, wt: o.wt || 600, color: o.color || C.tx });
    ctx.restore();
    return w;
  }
  function entra(t, t0, d = 0.5) { return seg(t, t0, t0 + d, E.out); }

  // ---------- 01 · Apertura ----------
  function s01(t, e) {
    const k = seg(t, 0.1, 1.25, E.lin);
    const brillo = seg(t, 0.8, 1.6);
    const kt = seg(t, 1.0, 1.7);
    ctx.save();
    // Halo detrás del logo
    const lx = V ? W / 2 : W / 2 - 300, ly = V ? 640 : 400, ls = V ? 250 : 200;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, ls * 1.6);
    g.addColorStop(0, `rgba(125,211,252,${0.22 * brillo})`); g.addColorStop(0.5, `rgba(167,139,250,${0.12 * brillo})`); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(lx - ls * 2, ly - ls * 2, ls * 4, ls * 4);
    ctx.restore();
    logo(lx, ly, ls, k, brillo);
    const km = seg(t, 0.6, 1.2);
    if (V) {
      marca(W / 2, 880 + (1 - km) * 20, 118, "center", km);
    } else {
      marca(W / 2 - 170 + (1 - km) * 30, 440, 132, "left", km);
    }
    // Título
    ctx.globalAlpha *= kt;
    const dy = (1 - kt) * 26;
    if (V) {
      tx("Así funciona", W / 2, 1120 + dy, { size: 96, fam: "Space Grotesk", wt: 700, align: "center" });
      runs([["Marketter", "grad", 700]], W / 2, 1225 + dy, { size: 104, fam: "Space Grotesk", align: "center" });
    } else {
      runs([["Así funciona ", C.tx, 700], ["Marketter", "grad", 700]], W / 2, 690 + dy, { size: 100, fam: "Space Grotesk", align: "center" });
    }
    ctx.restore();
  }

  // ---------- 02 · Qué es ----------
  const P2 = V
    ? { hub: [540, 560, 118], cards: [[60, 830], [560, 830], [60, 1045], [560, 1045]], cw: 460, ch: 190, slotA: 1278, slotB: 1360 }
    : { hub: [1300, 430, 118], cards: [[170, 175], [170, 340], [170, 505], [170, 670]], cw: 440, ch: 148, slotA: 712, slotB: 800 };
  function s02(t, e) {
    ceja("Qué es", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const [hx, hy, hr] = P2.hub;
    const tMk = T("02", "Marketter"), tCuenta = T("02", "propia"), tPlat = T("02", "plataforma"), tApi = T("02", "API.");
    const tSin = T("02", "todavía"), tDin = T("02", "dinero"), tNada = T("02", "necesitas");
    const kh = entra(t, tMk - 0.3, 0.6);
    // Líneas de luz (antes de las tarjetas, por detrás)
    P2.cards.forEach(([cx, cy], i) => {
      const kl = seg(t, tApi + i * 0.12, tApi + i * 0.12 + 0.6, E.io);
      const [x0, y0] = V ? [cx + P2.cw / 2, cy] : [cx + P2.cw, cy + P2.ch / 2];
      const [x1, y1] = V ? [hx + (i % 2 ? 60 : -60), hy + hr + 122] : [hx - hr, hy - 45 + i * 30];
      lineaLuz(x0, y0, x1, y1, t, kl, C.g, V ? 0.08 : [-0.1, -0.04, 0.04, 0.1][i]);
    });
    hub(hx, hy - (1 - kh) * 20, hr, kh);
    if (kh > 0) {
      tx("Marketter", hx, hy + hr + (V ? 58 : 54), { size: V ? 40 : 36, fam: "Space Grotesk", wt: 700, align: "center", alpha: kh });
      tx("Bot automático", hx, hy + hr + (V ? 98 : 90), { size: V ? 26 : 24, wt: 500, color: C.tx2, align: "center", alpha: kh });
    }
    P2.cards.forEach(([cx, cy], i) => {
      const t0 = i === 0 ? tCuenta : tPlat + (i - 1) * 0.18;
      const k = entra(t, t0 - 0.1, 0.5);
      if (k <= 0) return;
      const y = cy + (1 - k) * 30;
      const tu = i === 0;
      const ktu = tu ? seg(t, tDin, tDin + 0.5) : 0;
      ctx.save();
      ctx.globalAlpha *= k;
      cristal(cx, y, P2.cw, P2.ch, 22, { fill: "rgba(12,18,30,0.72)", borde: ktu > 0 ? `rgba(74,222,128,${0.3 + 0.5 * ktu})` : undefined, brillo: 20 * ktu, lw: 2 });
      miniVelas(cx + 26, y + 26, V ? 58 : 52);
      tx(tu ? "Tu cuenta de futuros" : "Plataforma de trading", cx + (V ? 100 : 92), y + (V ? 60 : 54), { size: V ? 27 : 24, wt: 700 });
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      rr(cx + 26, y + P2.ch - 62, P2.cw * 0.42, 12, 6); ctx.fill();
      rr(cx + 26, y + P2.ch - 38, P2.cw * 0.28, 12, 6); ctx.fill();
      const ka = seg(t, tApi + i * 0.12 - 0.2, tApi + i * 0.12 + 0.25, E.back);
      if (ka > 0) {
        const bw = V ? 120 : 112, bh = V ? 46 : 42;
        const bx = cx + P2.cw - bw - 20, by = y + P2.ch - bh - 18;
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(ka, ka); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
        pill(bx, by, bw, bh, { fill: "rgba(74,222,128,0.16)", stroke: C.g, lw: 2 });
        tx("API", bx + 18, by + bh / 2 + 8, { size: V ? 22 : 20, wt: 800, color: C.g });
        check(bx + bw - 28, by + bh / 2, V ? 22 : 20, C.g);
        ctx.restore();
      }
      if (tu && t >= tDin - 0.2) {
        const kl = seg(t, tDin - 0.2, tDin + 0.35, E.back);
        const lx = V ? cx + 64 : cx + P2.cw - 40, ly = V ? y - 6 + (1 - kl) * -40 : y - 26 + (1 - kl) * -40;
        ctx.save();
        ctx.globalAlpha *= clamp(kl);
        ctx.shadowColor = C.g; ctx.shadowBlur = 20;
        cristal(lx - 38, ly - 38, 76, 76, 38, { fill: "rgba(10,30,20,0.85)", borde: C.g, brillo: 18, lw: 2 });
        lock(lx, ly - 6, 40, C.g);
        ctx.restore();
      }
      ctx.restore();
    });
    // Píldoras y banda de abajo
    const kSin = env(t, tSin - 0.1, tNada - 0.1, 0.45, 0.35);
    if (kSin > 0) chip(V ? "¿Sin cuenta? Te damos el enlace y te acompañamos" : "¿No tienes cuenta? Te damos el enlace y te acompañamos", V ? W / 2 : hx, P2.slotA + (1 - kSin) * 16, { alpha: kSin, align: "center", size: V ? 25 : 26, icon: (x, y, s) => linkIcon(x, y, s * 0.9, C.c) });
    const kD = entra(t, tDin - 0.1, 0.5);
    if (kD > 0) chip("Tu dinero se queda en tu cuenta", V ? W / 2 : hx, P2.slotB + (1 - kD) * 16, { alpha: kD, align: "center", size: V ? 32 : 30, wt: 700, borde: "rgba(74,222,128,0.55)", brillo: 14, icon: (x, y, s) => lock(x, y - s * 0.12, s * 0.8, C.g) });
    const kN = entra(t, tNada - 0.1, 0.5);
    if (kN > 0) {
      if (V) chip("No necesitas saber de trading", W / 2, P2.slotA + (1 - kN) * 16, { alpha: kN, align: "center", size: 28, icon: (x, y, s) => check(x, y, s * 0.8, C.g) });
      else chip("No necesitas saber de trading", hx, P2.slotA + (1 - kN) * 16, { alpha: kN, align: "center", size: 26, icon: (x, y, s) => check(x, y, s * 0.8, C.g) });
    }
  }

  // ---------- 03 · La clave de API ----------
  const P3 = V
    ? { win: [60, 290, 960, 930], hub: [540, 1335, 84] }
    : { win: [250, 112, 820, 836], hub: [1470, 500, 112] };
  function s03(t, e) {
    ceja("La conexión", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const [wx, wy, ww, wh] = P3.win;
    const [hx, hy, hr] = P3.hub;
    const tCon = T("03", "conectarlo,"), tClave = T("03", "API."), tLeer = T("03", "leer"), tOp = T("03", "operar.");
    const tRet = T("03", "retirar"), tTra = T("03", "transferir."), tNadie = T("03", "Nadie"), tGuia = T("03", "guiamos");
    const tParar = T("03", "parar,"), tBorra = T("03", "borras"), tDesc = T("03", "desconecta");
    const kw = entra(t, e.t0 + 0.2, 0.6);
    // Conexión con Marketter
    const conectado = t < tDesc;
    const kc = seg(t, tClave + 0.2, tClave + 0.9, E.io);
    const [ax, ay] = V ? [wx + ww / 2, wy + wh] : [wx + ww, wy + wh * 0.42];
    const [bx, by] = V ? [hx, hy - hr] : [hx - hr, hy];
    if (kc > 0) {
      if (conectado) lineaLuz(ax, ay, bx, by, t, kc, C.g, 0.0);
      else {
        const kb = seg(t, tDesc, tDesc + 0.5);
        ctx.save();
        ctx.globalAlpha *= 1 - kb * 0.6;
        ctx.strokeStyle = "rgba(169,180,199,0.5)"; ctx.lineWidth = 3; ctx.setLineDash([8, 10]);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, 0.42 - 0.06 * kb), lerp(ay, by, 0.42 - 0.06 * kb));
        ctx.moveTo(lerp(ax, bx, 0.58 + 0.06 * kb), lerp(ay, by, 0.58 + 0.06 * kb)); ctx.lineTo(bx, by); ctx.stroke();
        ctx.restore();
        const f = flash(t, tDesc, 0.5);
        if (f > 0) { ctx.save(); ctx.globalAlpha *= f; ctx.fillStyle = C.r; ctx.beginPath(); ctx.arc(lerp(ax, bx, 0.5), lerp(ay, by, 0.5), 18 + (1 - f) * 30, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      const est = conectado ? "Conectado" : "Desconectado";
      const ec = conectado ? C.g : C.tx2;
      const mx = lerp(ax, bx, 0.5), my = lerp(ay, by, 0.5) - (V ? 0 : 46);
      ctx.save();
      ctx.globalAlpha *= kc;
      const sw = tw(est, V ? 22 : 20, "Inter", 700) + 46;
      if (V) pill(mx + 24, my - 20, sw, 40, { fill: "rgba(4,7,13,0.85)", stroke: ec, lw: 1.5 });
      else pill(mx - sw / 2, my - 20, sw, 40, { fill: "rgba(4,7,13,0.85)", stroke: ec, lw: 1.5 });
      const sx = V ? mx + 24 : mx - sw / 2;
      liveDot(sx + 18, my, 6, conectado ? t : 0, ec);
      tx(est, sx + 32, my + 7, { size: V ? 22 : 20, wt: 700, color: ec });
      ctx.restore();
    }
    hub(hx, hy, hr, entra(t, e.t0 + 0.4, 0.6), conectado ? 1 : 0);
    // Ventana genérica
    ctx.save();
    ctx.globalAlpha *= kw;
    ctx.translate(0, (1 - kw) * 24);
    cristal(wx, wy, ww, wh, 26, { fill: "rgba(10,15,26,0.8)" });
    ["#f87171", "#fbbf24", "#4ade80"].forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.arc(wx + 34 + i * 26, wy + 34, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.7; });
    tx("Tu plataforma de trading · API", wx + 120, wy + 41, { size: V ? 22 : 20, wt: 500, color: C.tx2 });
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(wx, wy + 66, ww, 1.5);
    const fs = V ? 1.12 : 1;
    tx("Crear clave de API", wx + 44, wy + 132 * fs, { size: 44 * fs, fam: "Space Grotesk", wt: 700 });
    // Nombre
    tx("Nombre de la clave", wx + 44, wy + 190 * fs, { size: 21 * fs, wt: 600, color: C.tx2 });
    pill(wx + 44, wy + 205 * fs, ww - 88, 58 * fs, { r: 12, fill: "rgba(255,255,255,0.05)", stroke: "rgba(255,255,255,0.14)", lw: 1.5 });
    const nombre = "Marketter";
    const nc = Math.floor(clamp((t - tCon) / 0.9) * nombre.length);
    tx(nombre.slice(0, nc), wx + 66, wy + 244 * fs, { size: 26 * fs, wt: 600 });
    if (nc < nombre.length && t > tCon - 0.5 && Math.floor(t * 2.2) % 2 === 0) { ctx.fillStyle = C.c; ctx.fillRect(wx + 68 + tw(nombre.slice(0, nc), 26 * fs), wy + 220 * fs, 3, 30 * fs); }
    // Permisos
    tx("Permisos", wx + 44, wy + 312 * fs, { size: 21 * fs, wt: 600, color: C.tx2 });
    const filas = [["Leer", true, tLeer], ["Operar", true, tOp], ["Retirar", false, tRet], ["Transferir", false, tTra]];
    const rh = 74 * fs;
    filas.forEach(([lab, ok, t0], i) => {
      const k = seg(t, t0 - 0.15, t0 + 0.3, E.back);
      const ry = wy + 332 * fs + i * rh;
      const col = ok ? C.g : C.r;
      const nadie = !ok ? seg(t, tNadie, tNadie + 0.4) : 0;
      ctx.save();
      pill(wx + 44, ry, ww - 88, rh - 12, { r: 14, fill: k > 0 ? (ok ? "rgba(74,222,128,0.07)" : `rgba(248,113,113,${0.07 + 0.08 * nadie})`) : "rgba(255,255,255,0.03)", stroke: k > 0 ? (ok ? "rgba(74,222,128,0.35)" : `rgba(248,113,113,${0.35 + 0.4 * nadie})`) : "rgba(255,255,255,0.08)", lw: 1.5, glow: nadie ? C.r : null, glowB: 18 * nadie });
      const bxx = wx + 70, byy = ry + (rh - 12) / 2;
      pill(bxx - 4, byy - 18, 36, 36, { r: 9, fill: k > 0 ? (ok ? C.g : "rgba(248,113,113,0.15)") : "rgba(255,255,255,0.05)", stroke: k > 0 ? col : "rgba(255,255,255,0.2)", lw: 2 });
      if (k > 0) {
        ctx.save(); ctx.translate(bxx + 14, byy); ctx.scale(clamp(k, 0, 1.3), clamp(k, 0, 1.3));
        ok ? check(0, 0, 26, "#04070d", 4.5) : cross(0, 0, 26, C.r, 4.5);
        ctx.restore();
      }
      tx(lab, wx + 128, byy + 10 * fs, { size: 28 * fs, wt: 700, color: k > 0 ? C.tx : C.tx2 });
      if (k > 0) tx(ok ? "Permitido" : "Bloqueado", wx + ww - 70, byy + 9 * fs, { size: 22 * fs, wt: 700, color: col, align: "right", alpha: clamp(k) });
      if (!ok && nadie > 0) lock(wx + ww - 70 - tw("Bloqueado", 22 * fs, "Inter", 700) - 34, byy - 12, 24, C.r);
      ctx.restore();
    });
    // Guía y botón de borrar
    const yG = wy + 332 * fs + 4 * rh + 18;
    const kg = entra(t, tGuia - 0.1, 0.5);
    if (kg > 0) {
      ctx.save(); ctx.globalAlpha *= kg;
      clockIcon(wx + 64, yG + 20, 30, C.c);
      tx("Te guiamos paso a paso · unos minutos", wx + 92, yG + 29, { size: 24 * fs, wt: 600, color: C.c });
      ctx.restore();
    }
    const kb = entra(t, tParar - 0.2, 0.5);
    if (kb > 0) {
      const bw = 250 * fs, bh = 62 * fs, bx2 = wx + ww - 44 - bw, by2 = wy + wh - bh - 34;
      const pres = seg(t, tBorra, tBorra + 0.15) * (1 - seg(t, tBorra + 0.25, tBorra + 0.5));
      ctx.save(); ctx.globalAlpha *= kb;
      pill(bx2, by2 + pres * 3, bw, bh, { r: 14, fill: t >= tBorra ? `rgba(248,113,113,${0.25 + 0.3 * pres})` : "rgba(248,113,113,0.08)", stroke: C.r, lw: 2, glow: t >= tBorra ? C.r : null, glowB: 20 });
      tx("Borrar clave", bx2 + bw / 2, by2 + bh / 2 + 9 * fs + pres * 3, { size: 25 * fs, wt: 700, color: C.r, align: "center" });
      ripple(bx2 + bw / 2, by2 + bh / 2, (t - tBorra) / 0.6, C.r);
      // Puntero que llega al botón
      const kp = seg(t, tBorra - 0.9, tBorra - 0.05, E.io) * (1 - seg(t, tBorra + 0.7, tBorra + 1.1));
      if (kp > 0) dedo(bx2 + bw / 2, by2 + bh / 2 + (1 - kp) * 240, 120 * fs, kp);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- 04 · Cuánto necesitas ----------
  function s04(t, e) {
    ceja("Cuánto necesitas", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const tMin = T("04", "mínimo");
    const k = seg(t, tMin - 0.3, tMin + 0.25, E.back);
    if (k <= 0) return;
    const y = V ? 470 : 190;
    const s = 1;
    const w = V ? 720 : 760, h = V ? 150 : 150;
    ctx.save();
    ctx.globalAlpha *= clamp(k);
    ctx.translate(W / 2, y + h / 2); ctx.scale(lerp(0.85, 1, clamp(k)), lerp(0.85, 1, clamp(k))); ctx.translate(-W / 2, -(y + h / 2));
    cristal(W / 2 - w / 2, y, w, h, h / 2, { fill: "rgba(10,20,16,0.75)", borde: "rgba(74,222,128,0.6)", brillo: 22, lw: 2.5 });
    runs([["Mínimo: ", C.tx2, 600], ["$500", C.g, 800]], W / 2, y + h / 2 + 30 * s, { size: 84 * s, align: "center" });
    ctx.restore();
    tx("en tu cuenta de futuros", W / 2, y + h + 52, { size: V ? 32 : 30, wt: 500, color: C.tx2, align: "center", alpha: seg(t, tMin + 0.4, tMin + 0.9) });
  }

  // ---------- 05 · La regla del uno por ciento ----------
  const P5 = V
    ? { block: [190, 470, 700, 250], tok: [300, 960], tokR: 118, eq: [540, 1250], back: [[520, 925, 0.82], [690, 900, 0.68], [830, 880, 0.56], [950, 865, 0.46]] }
    : { block: [150, 300, 470, 300], tok: [880, 450], tokR: 112, eq: [385, 700], back: [[1080, 422, 0.84], [1240, 400, 0.7], [1375, 383, 0.58], [1490, 370, 0.48]] };
  function ficha(x, y, r, a, k = 1, sl = 0, blur = 0) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    if (blur) ctx.filter = `blur(${blur}px)`;
    cristal(x - r, y - r, 2 * r, 2 * r, r * 0.45, { fill: "rgba(10,22,18,0.8)", borde: "rgba(74,222,128,0.7)", brillo: 18, lw: 2.5, sombra: 30 });
    tx("$10", x, y + r * 0.2, { size: r * 0.58, wt: 800, color: C.g, align: "center", glow: "rgba(74,222,128,0.5)", glowB: 12 });
    if (sl > 0) {
      ctx.save();
      const sx = x + r * 0.78, sy = y - r * 0.78;
      ctx.translate(sx, sy); ctx.scale(sl, sl); ctx.translate(-sx, -sy);
      shield(sx, sy, r * 0.62, C.r, "SL");
      ctx.restore();
    }
    ctx.restore();
  }
  function s05(t, e) {
    ceja("La regla del 1 %", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const tPrim = T("05", "primera"), tUno = T("05", "uno"), tCon = T("05", "Con"), tDiez = T("05", "diez"), tAsi = T("05", "Así"), tStop = T("05", "stop");
    // Regla arriba
    const kr = entra(t, tPrim - 0.1, 0.5);
    if (kr > 0) {
      if (V) {
        tx("Regla 1", 60, 290, { size: 30, wt: 700, color: C.g, alpha: kr });
        runs([["Nunca más del ", C.tx, 700], ["1 %", "grad", 700], [" por operación", C.tx, 700]], 60, 352 + (1 - kr) * 14, { size: 50, fam: "Space Grotesk", alpha: kr });
      } else {
        runs([["Regla 1: nunca más del ", C.tx, 700], ["1 %", "grad", 700], [" por operación", C.tx, 700]], 150, 200 + (1 - kr) * 14, { size: 52, fam: "Space Grotesk", alpha: kr });
      }
    }
    // Bloque de la cuenta
    const [bx, by, bw, bh] = P5.block;
    const kb = entra(t, e.t0 + 0.3, 0.6);
    ctx.save();
    ctx.globalAlpha *= kb;
    cristal(bx, by, bw, bh, 28, { fill: "rgba(10,16,28,0.74)", tinte: "rgba(167,139,250,0.10)" });
    tx("Tu cuenta", bx + 40, by + 70, { size: V ? 30 : 28, wt: 600, color: C.tx2 });
    tx("$1.000", bx + 40, by + (V ? 180 : 190), { size: V ? 110 : 116, wt: 800 });
    const ku = entra(t, tUno - 0.1, 0.4);
    if (ku > 0) {
      const w = tw("1 % = $10", 26, "Inter", 800) + 40;
      pill(bx + bw - w - 28, by + 34, w, 48, { fill: "rgba(74,222,128,0.14)", stroke: C.g, lw: 2, alpha: ku });
      tx("1 % = $10", bx + bw - w / 2 - 28, by + 66, { size: 26, wt: 800, color: C.g, align: "center", alpha: ku });
    }
    ctx.restore();
    // Fichas de atrás (profundidad, desenfocadas)
    P5.back.forEach(([x, y, s], i) => {
      const ka = entra(t, tAsi + i * 0.22, 0.6);
      const sl = seg(t, tStop + 0.15 + (i + 1) * 0.15, tStop + 0.45 + (i + 1) * 0.15, E.back);
      ficha(x, y + (1 - ka) * 20, P5.tokR * s, ka * (0.95 - i * 0.12), 1, sl, Math.round(i * 1.2));
    });
    // La ficha de $10 que sale de la cuenta
    const kt = seg(t, tDiez - 0.2, tDiez + 0.6, E.io);
    if (kt > 0) {
      const [tx0, ty0] = [bx + bw * 0.5, by + bh * 0.55];
      const x = lerp(tx0, P5.tok[0], kt), y = lerp(ty0, P5.tok[1], kt) - Math.sin(kt * Math.PI) * 60;
      const sl = seg(t, tStop, tStop + 0.35, E.back);
      ficha(x, y, P5.tokR * lerp(0.5, 1, kt), clamp(kt * 1.5), 1, sl);
      const kl = entra(t, tDiez + 0.4, 0.5);
      tx("1 % por operación", P5.tok[0], P5.tok[1] + P5.tokR + (V ? 64 : 58), { size: V ? 34 : 30, wt: 700, align: "center", alpha: kl });
    }
    // Ecuación
    const ke = entra(t, tCon - 0.1, 0.5);
    if (ke > 0) {
      runs([["1 % de ", C.tx2, 600], ["$1.000", C.tx, 800], [" = ", C.tx2, 600], ["$10", C.g, 800]], P5.eq[0], P5.eq[1] + (1 - ke) * 12, { size: V ? 52 : 46, align: "center", alpha: ke });
    }
    const ks = entra(t, tStop - 0.1, 0.5);
    if (ks > 0) {
      const y = V ? P5.eq[1] + 90 : P5.eq[1] + 80;
      chip("Cada operación entra con su stop loss", P5.eq[0], y - 40, { alpha: ks, align: "center", size: V ? 28 : 26, icon: (x, yy, s) => shield(x, yy, s * 0.9, C.r, "") });
    }
  }

  // ---------- 06 · Los 4 TP ----------
  function s06(t, e) {
    ceja("La estrategia de los 4 TP", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const a = entra(t, e.t0 + 0.05, 0.6);
    VL.grafico(VL.casoA, t, a, VL.L.chart, { titulo: "Ejemplo A · operación completa" });
    const R = VL.L.chart;
    const tCobra = T("06", "cobra");
    const kc = entra(t, tCobra - 0.1, 0.45);
    if (kc > 0) {
      const y = V ? R.y + 26 : R.y + 18;
      chip("Cobra por partes", R.x + R.w - (V ? 24 : 220), y, { alpha: kc * a, align: "right", size: V ? 24 : 22, borde: "rgba(74,222,128,0.55)", icon: (x, yy, s) => coin(x, yy, s * 0.42, C.g) });
    }
    const tFin = T("06", "Esta");
    resultado(t, tFin - 0.1, [["Resultado: ", C.tx, 700], ["+$14,50", C.neon, 800]], "Saldo $1.000 → $1.014,50", C.g, a);
  }
  function resultado(t, t0, partes, sub, col, a = 1, salida = 1e9) {
    const k = seg(t, t0, t0 + 0.45, E.back) * (1 - seg(t, salida, salida + 0.4));
    if (k <= 0) return;
    const R = VL.L.chart;
    const cx = V ? W / 2 - 60 : R.x + (R.w - VL.L.labelW) * 0.33, cy = V ? R.y + 200 : R.y + 178;
    const w = V ? 700 : 640, h = sub ? (V ? 156 : 146) : 104;
    ctx.save();
    ctx.globalAlpha *= clamp(k) * a;
    ctx.translate(cx, cy); ctx.scale(lerp(0.8, 1, clamp(k)), lerp(0.8, 1, clamp(k))); ctx.translate(-cx, -cy);
    cristal(cx - w / 2, cy - h / 2, w, h, 26, { fill: "rgba(8,14,22,0.88)", borde: col, brillo: 26, lw: 2.5 });
    runs(partes, cx, cy + (sub ? -6 : 18), { size: V ? 54 : 50, align: "center" });
    if (sub) tx(sub, cx, cy + (V ? 50 : 46), { size: V ? 28 : 26, wt: 600, color: C.tx2, align: "center" });
    ctx.restore();
  }

  // ---------- 07 · Si el mercado se da la vuelta ----------
  function s07(t, e) {
    ceja("Si el mercado se da la vuelta", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const B = VL.casoB, Cc = VL.casoC;
    const oC = Cc.cfg.tOpen;
    const tFrase = T("07", "estrategia");
    const oscuro = seg(t, tFrase - 0.3, tFrase + 0.4);
    const aB = entra(t, e.t0 + 0.05, 0.6) * (1 - seg(t, oC - 0.5, oC - 0.1));
    const aC = seg(t, oC - 0.35, oC + 0.05);
    if (aB > 0) VL.grafico(B, t, aB, VL.L.chart, { titulo: "Ejemplo B · gira después del TP2" });
    if (aC > 0) VL.grafico(Cc, t, aC, VL.L.chart, { titulo: "Ejemplo C · gira después del TP4" });
    // Resultado B
    const sl = B.ev.find((x) => x.tipo === "sl");
    if (sl) {
      const t0 = sl.t + 0.95;
      const k = seg(t, t0, t0 + 0.45, E.back) * (1 - seg(t, oC - 0.6, oC - 0.2));
      if (k > 0) {
        const R = VL.L.chart;
        const cx = V ? W / 2 - 60 : R.x + (R.w - VL.L.labelW) * 0.33, cy = V ? R.y + 200 : R.y + 178;
        const w = V ? 660 : 700, h = V ? 160 : 150;
        ctx.save();
        ctx.globalAlpha *= clamp(k) * aB;
        cristal(cx - w / 2, cy - h / 2, w, h, 26, { fill: "rgba(20,8,10,0.88)", borde: C.r, brillo: 24, lw: 2.5 });
        runs([["Resultado: ", C.tx, 700], [money(-35.5), C.r, 800]], cx, cy - 4, { size: V ? 54 : 50, align: "center" });
        const kn = seg(t, T("07", "vez") - 0.1, T("07", "vez") + 0.3);
        tx("Sin TP: " + money(-50, 0), cx, cy + (V ? 52 : 48), { size: V ? 32 : 30, wt: 700, color: "rgba(169,180,199,0.85)", align: "center", strike: true, alpha: kn });
        ctx.restore();
      }
    }
    // Recordatorio de B mientras corre C
    const kr = seg(t, oC + 0.1, oC + 0.6) * (1 - oscuro);
    if (kr > 0) {
      const R = VL.L.chart;
      chip(`Ejemplo B: ${money(-35.5)} (sin TP: ${money(-50, 0)})`, R.x + R.w - (V ? 24 : 220), V ? R.y + 26 : R.y + 18, { alpha: kr, align: "right", size: V ? 21 : 20, color: C.r, borde: "rgba(248,113,113,0.45)" });
    }
    // Resultado C
    resultado(t, T("07", "ganancia,") - 0.1, [["Resultado: ", C.tx, 700], ["≈ +$12,50", C.neon, 800]], "Ganancia aunque el mercado se dio la vuelta", C.g, aC * (1 - oscuro));
    // La frase
    if (oscuro > 0) {
      ctx.save();
      ctx.globalAlpha *= oscuro * 0.8;
      ctx.fillStyle = "#04070d";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      const kf = seg(t, tFrase - 0.1, tFrase + 0.6);
      const cy = V ? 760 : 470;
      ctx.save();
      ctx.globalAlpha *= kf;
      const dy = (1 - kf) * 20;
      if (V) {
        tx("La disciplina", W / 2, cy + dy, { size: 84, fam: "Space Grotesk", wt: 700, align: "center" });
        runs([["la pone ", C.tx, 700], ["el bot,", "grad", 700]], W / 2, cy + 100 + dy, { size: 84, fam: "Space Grotesk", align: "center" });
        tx("no una persona.", W / 2, cy + 200 + dy, { size: 84, fam: "Space Grotesk", wt: 700, align: "center" });
      } else {
        runs([["La disciplina la pone ", C.tx, 700], ["el bot,", "grad", 700]], W / 2, cy + dy, { size: 86, fam: "Space Grotesk", align: "center" });
        tx("no una persona.", W / 2, cy + 104 + dy, { size: 86, fam: "Space Grotesk", wt: 700, align: "center" });
      }
      ctx.restore();
      const no = [["No duda", T("07", "duda,")], ["No tiene miedo", T("07", "miedo")], ["No se emociona", T("07", "emociona.")]];
      const ys = V ? cy + 330 : cy + 200;
      if (V) no.forEach(([s, t0], i) => { const k = entra(t, t0 - 0.15, 0.4); if (k > 0) chip(s, W / 2, ys + i * 92 + (1 - k) * 10, { alpha: k, align: "center", size: 30, icon: (x, y, sz) => cross(x, y, sz * 0.7, C.r) }); });
      else {
        const ws = no.map(([s]) => tw(s, 28, "Inter", 600) + 28 * 1.6 + 28 * 1.5);
        let x = W / 2 - (ws.reduce((p, q) => p + q, 0) + 40) / 2;
        no.forEach(([s, t0], i) => { const k = entra(t, t0 - 0.15, 0.4); if (k > 0) chip(s, x, ys + (1 - k) * 10, { alpha: k, size: 28, icon: (xx, y, sz) => cross(xx, y, sz * 0.7, C.r) }); x += ws[i] + 20; });
      }
    }
  }

  // ---------- 08 · Cómo leer la web ----------
  const imgHist = new Image();
  imgHist.src = "assets/img/historial.jpg";
  const P8 = V ? { br: [40, 300, 1000, 700], col: [60, 1030, 960] } : { br: [90, 132, 1030, 760], col: [1170, 270, 690] };
  function s08(t, e) {
    ceja("Cómo leer la web", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const [bx, by, bw, bh] = P8.br;
    const kb = entra(t, e.t0 + 0.15, 0.6);
    const tGan = T("08", "ganan"), tPier = T("08", "pierden."), tCada = T("08", "Cada"), tRegla = T("08", "regla"), tWeb = T("08", "web", 1);
    const tCuen = T("08", "cuenta,", 1), tOp = T("08", "acabas"), tMas = T("08", "más", 1), tFin = e.voz + e.durVoz;
    ctx.save();
    ctx.globalAlpha *= kb;
    ctx.translate(0, (1 - kb) * 20);
    cristal(bx, by, bw, bh, 24, { fill: "rgba(6,10,18,0.9)" });
    // Barra del navegador
    ["#f87171", "#fbbf24", "#4ade80"].forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha *= 0.65; ctx.beginPath(); ctx.arc(bx + 30 + i * 24, by + 32, 7, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.65; });
    pill(bx + 120, by + 14, bw - 160, 38, { fill: "rgba(255,255,255,0.06)", stroke: "rgba(255,255,255,0.1)", lw: 1 });
    lock(bx + 144, by + 28, 16, C.tx2);
    tx("marketter.app/#historial", bx + 166, by + 40, { size: 19, wt: 500, color: C.tx2 });
    // Captura real del historial (se desplaza un poco)
    const iy0 = by + 62, ih = bh - 66;
    const sc = (bw - 4) / 1500;
    const scroll = (V ? 230 : 210) * seg(t, e.t0 + 0.6, tCada + 0.5, E.io);
    ctx.save();
    rr(bx + 2, iy0, bw - 4, ih, 20); ctx.clip();
    if (imgHist.complete && imgHist.naturalWidth) ctx.drawImage(imgHist, bx + 2, iy0 - scroll, 1500 * sc, 1242 * sc);
    // Filas resaltadas (verde: la que gana; roja: la que pierde)
    const fila = (y0, y1, col, t0) => {
      const k = env(t, t0 - 0.1, tCada + 0.6, 0.3, 0.4);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= k;
      rr(bx + 2 + 10 * sc, iy0 - scroll + y0 * sc, 1480 * sc, (y1 - y0) * sc, 14 * sc);
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.stroke();
      ctx.restore();
    };
    fila(463, 632, C.g, tGan);
    fila(648, 800, C.r, tPier);
    // Velo para que se lea lo que va encima
    const kv = seg(t, tCada - 0.2, tCada + 0.5) * 0.55;
    ctx.fillStyle = `rgba(4,7,13,${kv})`; ctx.fillRect(bx, iy0, bw, ih);
    ctx.restore();
    // Fila del ejemplo del video
    const ke = seg(t, tOp - 0.2, tOp + 0.35, E.back);
    if (ke > 0) {
      const rx = bx + 24, rw = bw - 48, rh2 = V ? 150 : 140, ry = by + bh - rh2 - 30;
      const flip = seg(t, tFin + 0.15, tFin + 0.55, E.io);
      ctx.save();
      ctx.globalAlpha *= clamp(ke);
      ctx.translate(0, (1 - clamp(ke)) * 30);
      cristal(rx, ry, rw, rh2, 18, { fill: "rgba(8,22,16,0.94)", borde: "rgba(74,222,128,0.7)", brillo: 20 + 20 * flash(t, tMas, 1.2), lw: 2 });
      ctx.fillStyle = C.g; rr(rx, ry, 8, rh2, 4); ctx.fill();
      pill(rx + 30, ry + 22, tw("EJEMPLO DEL VIDEO", 16, "Inter", 800, 1.5) + 26, 32, { fill: "rgba(56,189,248,0.12)", stroke: "rgba(56,189,248,0.55)", lw: 1.5 });
      tx("EJEMPLO DEL VIDEO", rx + 43, ry + 44, { size: 16, wt: 800, color: C.c, ls: 1.5 });
      tx("LONG 50x · entrada 100", rx + 30, ry + (V ? 98 : 94), { size: V ? 30 : 28, wt: 700 });
      tx("TP1 · TP2 · TP3 · TP4 · trailing", rx + 30, ry + (V ? 132 : 126), { size: V ? 22 : 20, wt: 500, color: C.tx2 });
      // +145 % que gira y se vuelve +$14,50
      const vx = rx + rw - 36, vy = ry + rh2 / 2 + 22;
      ctx.save();
      const sy = Math.abs(Math.cos(flip * Math.PI));
      ctx.translate(vx, vy - 20); ctx.scale(1, Math.max(0.02, sy)); ctx.translate(-vx, -(vy - 20));
      const txt = flip < 0.5 ? "+145 %" : "+$14,50";
      const col = flip < 0.5 ? C.g : C.neon;
      tx(txt, vx, vy, { size: V ? 64 : 60, wt: 800, color: col, align: "right", glow: flip >= 0.5 ? "rgba(57,255,20,0.8)" : null, glowB: 22 });
      ctx.restore();
      ctx.restore();
    }
    ctx.restore();
    // Columna de explicación
    const [cx, cy, cw] = P8.col;
    const kc = entra(t, tCada - 0.1, 0.5);
    if (kc > 0) {
      const h = V ? 104 : 170;
      ctx.save(); ctx.globalAlpha *= kc;
      cristal(cx, cy + (1 - kc) * 16, cw, h, 22, { fill: "rgba(12,18,30,0.75)" });
      if (V) {
        tx("Cada % es sobre lo que se puso:", cx + 30, cy + 46, { size: 30, wt: 600, color: C.tx2 });
        runs([["el ", C.tx2, 600], ["1 % de tu cuenta", C.tx, 800]], cx + 30, cy + 86, { size: 30 });
      } else {
        tx("Cada porcentaje es sobre", cx + 32, cy + 56, { size: 30, wt: 600, color: C.tx2 });
        tx("lo que se puso en la operación:", cx + 32, cy + 96, { size: 30, wt: 600, color: C.tx2 });
        runs([["el ", C.tx2, 600], ["1 % de tu cuenta", C.tx, 800]], cx + 32, cy + 140, { size: 32 });
      }
      ctx.restore();
    }
    const kr = entra(t, tRegla - 0.1, 0.5);
    if (kr > 0) {
      const ry = V ? cy + 128 : cy + 200, h = V ? 250 : 300;
      ctx.save(); ctx.globalAlpha *= kr;
      cristal(cx, ry + (1 - kr) * 16, cw, h, 24, { fill: "rgba(8,20,16,0.82)", borde: "rgba(74,222,128,0.6)", brillo: 18, lw: 2.5 });
      tx("LA REGLA", cx + 32, ry + (V ? 46 : 52), { size: 20, wt: 800, color: C.g, ls: 2.5 });
      const l1 = entra(t, tWeb - 0.6, 0.4), l2 = entra(t, tCuen - 0.6, 0.4), l3 = entra(t, T("08", "diez") - 0.1, 0.4);
      const fs = V ? 42 : 44, lh = V ? 58 : 70, y0 = ry + (V ? 104 : 124);
      runs([["+100 %", C.g, 800], [" en la web", C.tx, 700]], cx + 32, y0, { size: fs, alpha: l1 });
      runs([["= ", C.tx2, 700], ["+1 %", C.g, 800], [" de tu cuenta", C.tx, 700]], cx + 32, y0 + lh, { size: fs, alpha: l2 });
      runs([["= ", C.tx2, 700], ["+$10", C.neon, 800]], cx + 32, y0 + lh * 2, { size: fs, alpha: l3 });
      ctx.restore();
    }
  }

  // ---------- 09 · Tres meses de ejemplo y la membresía ----------
  const P9 = V
    ? { cards: [[60, 300], [60, 520], [60, 740]], cw: 960, ch: 196, regla: 985, rondas: 1080, aviso: 1345 }
    : { cards: [[150, 226], [700, 226], [1250, 226]], cw: 520, ch: 392, regla: 652, rondas: 742, aviso: 902 };
  function s09(t, e) {
    ceja("Tres meses de ejemplo", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const meses = [
      { pct: "+30 %", fin: 1300, queda: 1200, col: C.g, tIn: T("09", "crece") - 0.7, tVal: T("09", "trescientos.") - 0.2, paga: true },
      { pct: "+60 %", fin: 1600, queda: 1500, col: C.g, tIn: T("09", "sesenta") - 0.6, tVal: T("09", "seiscientos.") - 0.2, paga: true },
      { pct: MK_MENOS + "30 %", fin: 700, queda: 700, col: C.r, tIn: T("09", "malo,") - 0.5, tVal: T("09", "setecientos.") - 0.2, paga: false },
    ];
    const tMem = T("09", "membresía"), tCien = T("09", "cien"), tCobra = T("09", "cobramos."), tPero = T("09", "Pero");
    const tPlazas = T("09", "plazas"), tSig = T("09", "siguiente"), tVivo = T("09", "vivo");
    meses.forEach((m, i) => {
      const k = entra(t, m.tIn, 0.55);
      if (k <= 0) return;
      const [x, y0] = P9.cards[i];
      const y = y0 + (1 - k) * 30;
      const w = P9.cw, h = P9.ch;
      ctx.save();
      ctx.globalAlpha *= k;
      cristal(x, y, w, h, 26, { fill: "rgba(10,16,28,0.76)", tinte: m.col === C.g ? "rgba(74,222,128,0.10)" : "rgba(248,113,113,0.10)" });
      const pw = tw(m.pct, V ? 34 : 34, "Inter", 800) + 40;
      pill(x + 28, y + 26, pw, V ? 56 : 54, { fill: m.col === C.g ? "rgba(74,222,128,0.16)" : "rgba(248,113,113,0.16)", stroke: m.col, lw: 2 });
      tx(m.pct, x + 28 + pw / 2, y + (V ? 66 : 64), { size: 34, wt: 800, color: m.col, align: "center" });
      if (!V) tx("en un mes", x + 40 + pw, y + 63, { size: 24, wt: 500, color: C.tx2 });
      const kv = seg(t, m.tVal, m.tVal + 0.9, E.out);
      const val = Math.round(lerp(1000, m.fin, kv));
      const L1y = V ? y + 150 : y + 158;
      const lx = V ? x + 28 : x + 34;
      runs(kv > 0 ? [["$1.000", C.tx2, 700], [" → ", C.tx2, 600], [money(val, 0), m.col, 800]] : [["$1.000", C.tx2, 700]], lx, L1y, { size: V ? 44 : 46 });
      // Membresía
      const km = m.paga ? entra(t, tMem + 0.2 + i * 0.25, 0.45) : 0;
      const kq = m.paga ? entra(t, tCien - 0.1 + i * 0.3, 0.5) : entra(t, tCobra - 0.2, 0.5);
      const rx = V ? x + w - 36 : lx;
      const al = V ? "right" : "left";
      if (km > 0) runs([[MK_MENOS + "$100", C.r, 800], [" membresía", C.tx2, 600]], rx, V ? y + 66 : y + 236, { size: V ? 30 : 30, align: al, alpha: km });
      if (kq > 0) {
        runs([["Te quedan ", C.tx2, 600], [money(m.queda, 0), m.col === C.g ? C.neon : C.tx, 800]], rx, V ? y + 150 : y + 320, { size: V ? 44 : 46, align: al, alpha: kq });
      }
      if (!m.paga) {
        const ks = seg(t, tCobra - 0.35, tCobra + 0.05, E.back);
        if (ks > 0) {
          const sx = V ? x + w - 250 : x + w / 2, sy = V ? y + 64 : y + 226;
          ctx.save();
          ctx.globalAlpha *= clamp(ks);
          ctx.translate(sx, sy); ctx.rotate(-0.1); ctx.scale(lerp(1.6, 1, clamp(ks)), lerp(1.6, 1, clamp(ks)));
          const sw = tw("Este mes no pagas", 28, "Inter", 800) + 40;
          rr(-sw / 2, -30, sw, 60, 12);
          ctx.fillStyle = "rgba(74,222,128,0.14)"; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = C.g; ctx.shadowColor = C.g; ctx.shadowBlur = 18; ctx.stroke();
          ctx.shadowBlur = 0;
          tx("Este mes no pagas", 0, 10, { size: 28, wt: 800, color: C.g, align: "center" });
          ctx.restore();
        }
      }
      ctx.restore();
    });
    // Regla
    const kr = entra(t, tPero - 0.1, 0.5);
    if (kr > 0) {
      const txt1 = "¿Pérdida o menos de +10 %?", txt2 = "Ese mes no pagas membresía.";
      ctx.save(); ctx.globalAlpha *= kr;
      if (V) {
        cristal(60, P9.regla - 50, 960, 82, 41, { fill: "rgba(10,20,16,0.8)", borde: "rgba(74,222,128,0.55)", brillo: 14, lw: 2 });
        runs([[txt1 + " ", C.tx, 700], ["No pagas.", C.g, 800]], W / 2, P9.regla + 2, { size: 31, align: "center" });
      } else {
        const w = 1620;
        cristal(150, P9.regla - 46, w, 76, 38, { fill: "rgba(10,20,16,0.8)", borde: "rgba(74,222,128,0.55)", brillo: 14, lw: 2 });
        runs([[txt1 + " ", C.tx, 700], [txt2, C.g, 800]], 150 + w / 2, P9.regla + 4, { size: 32, align: "center" });
      }
      ctx.restore();
    }
    // Rondas de 100 plazas
    const kp = entra(t, tPlazas - 0.1, 0.5);
    if (kp > 0) {
      const x = V ? 60 : 150, w = V ? 960 : 1180, y = P9.rondas, h = V ? 150 : 120;
      ctx.save(); ctx.globalAlpha *= kp;
      cristal(x, y, w, h, 24, { fill: "rgba(10,16,28,0.78)" });
      runs([["Ronda 1: ", C.tx, 800], ["100 plazas al 10 %", C.tx, 600]], x + 30, y + 48, { size: V ? 30 : 28 });
      const bx = x + 30, bw = w - 60, by = y + (V ? 78 : 72), bh = V ? 34 : 28;
      pill(bx, by, bw, bh, { fill: "rgba(255,255,255,0.07)" });
      // Barra que se llena (sin cifra: lo que quede se ve en vivo en la web)
      const fillK = 0.15 + 0.5 * seg(t, tPlazas, e.t1, E.sine);
      ctx.save();
      rr(bx, by, bw * fillK, bh, bh / 2); ctx.clip();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, C.g); g.addColorStop(1, C.t);
      ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "rgba(4,7,13,0.25)"; ctx.lineWidth = 10;
      const off = (t * 60) % 40;
      ctx.beginPath(); for (let sx = bx - 60 + off; sx < bx + bw; sx += 40) { ctx.moveTo(sx, by + bh + 4); ctx.lineTo(sx + 30, by - 4); } ctx.stroke();
      ctx.restore();
      const kv = entra(t, tVivo - 0.2, 0.4);
      if (kv > 0) { liveDot(bx + bw - 150, y + 40, 7, t, C.g); tx("En vivo en la web", bx + bw, y + 48, { size: 22, wt: 700, color: C.g, align: "right", alpha: kv }); }
      ctx.restore();
      const k2 = seg(t, tSig - 0.1, tSig + 0.3, E.back);
      if (k2 > 0) {
        const x2 = V ? 60 : 1360, y2 = V ? y + h + 20 : y, w2 = V ? 960 : 410, h2 = V ? 70 : h;
        ctx.save(); ctx.globalAlpha *= clamp(k2);
        cristal(x2, y2, w2, h2, 22, { fill: "rgba(14,12,28,0.78)", borde: "rgba(167,139,250,0.55)", lw: 2 });
        if (V) runs([["Ronda 2: ", C.tx, 800], ["15 %", C.v, 800]], x2 + w2 / 2, y2 + 46, { size: 30, align: "center" });
        else { tx("Ronda 2", x2 + w2 / 2, y2 + 48, { size: 28, wt: 800, align: "center" }); tx("15 %", x2 + w2 / 2, y2 + 96, { size: 40, wt: 800, color: C.v, align: "center" }); }
        ctx.restore();
      }
    }
    tx("Ejemplos ilustrativos, no promesas de resultados.", V ? W / 2 : 150, V ? P9.aviso + (V ? 30 : 0) : P9.aviso, { size: V ? 24 : 22, wt: 500, color: C.tx2, align: V ? "center" : "left", alpha: entra(t, e.t0 + 0.4, 0.6) * 0.95 });
  }
  const MK_MENOS = M.MENOS;

  // ---------- 09b · Un mes con nuestro promedio ----------
  // 15 entradas por semana, +50 % a +150 % del margen de $10 cada una:
  // $75 a $225 por semana, × 4 = $300 a $900 al mes; menos la membresía del
  // mes ($100) quedan $200 a $800. Una semana promedio (+$150) ya la paga.
  const P9b = V
    ? { c1: [60, 340, 960, 250], c2: [60, 616, 960, 262], c3: [60, 904, 960, 482], aviso: 1432 }
    : { c1: [110, 170, 880, 270], c2: [110, 468, 880, 300], c3: [1040, 300, 800, 530], aviso: 822 };
  function velita(x, y, s, col = C.g) {
    ctx.save();
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.5, s * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, y + s * 0.5); ctx.stroke();
    rr(x - s * 0.17, y - s * 0.3, s * 0.34, s * 0.55, s * 0.06); ctx.fill();
    ctx.restore();
  }
  function s09b(t, e) {
    ceja(V ? "Un mes promedio" : "Un mes con nuestro promedio", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const tQ = T("09b", "quince"), tGan = T("09b", "ganancias"), tC50 = T("09b", "cincuenta"), tC150 = T("09b", "cincuenta", 1);
    const tMil = T("09b", "mil"), tCinco = T("09b", "cinco"), tQ2 = T("09b", "quince", 1);
    const tEn = T("09b", "En"), tSet = T("09b", "setenta"), tDos = T("09b", "doscientos");
    const tMes = T("09b", "cuatro"), tTres = T("09b", "trescientos"), tNov = T("09b", "novecientos");
    const tDesc = T("09b", "descuentas"), tQued = T("09b", "quedan"), tOcho = T("09b", "ochocientos");
    const tProm = T("09b", "promedio", 1), tPag = T("09b", "pagaste");
    // 1 · Quince entradas por semana
    const k1 = entra(t, tQ - 0.6, 0.5);
    if (k1 > 0) {
      const [x, y0, w, h] = P9b.c1;
      const y = y0 + (1 - k1) * 24;
      ctx.save(); ctx.globalAlpha *= k1;
      cristal(x, y, w, h, 26, { fill: "rgba(10,16,28,0.76)" });
      const n = Math.round(15 * seg(t, tQ - 0.1, tQ + 0.8, E.out));
      const cxn = x + (V ? 150 : 160);
      tx(String(n), cxn, y + (V ? 150 : 160), { size: V ? 128 : 140, fam: "Space Grotesk", wt: 700, align: "center", color: C.g, glow: "rgba(74,222,128,0.45)", glowB: 24 });
      tx("entradas", cxn, y + (V ? 196 : 210), { size: 26, wt: 700, color: C.tx, align: "center" });
      tx("por semana", cxn, y + (V ? 228 : 242), { size: 24, wt: 500, color: C.tx2, align: "center" });
      const gx = x + 310, gw = w - 310 - 34, gy = y + 30, gh = h - 60;
      const tw0 = (gw - 4 * 14) / 5, th0 = (gh - 2 * 14) / 3;
      for (let i = 0; i < 15; i++) {
        const kt = seg(t, tQ - 0.1 + i * 0.055, tQ + 0.25 + i * 0.055, E.back);
        if (kt <= 0) continue;
        const cx = gx + (i % 5) * (tw0 + 14) + tw0 / 2, cy = gy + Math.floor(i / 5) * (th0 + 14) + th0 / 2;
        const brilla = Math.max(flash(t, tEn + 0.2 + i * 0.05, 0.7), flash(t, tCinco + i * 0.03, 0.5));
        ctx.save();
        ctx.translate(cx, cy); ctx.scale(clamp(kt, 0, 1.2), clamp(kt, 0, 1.2)); ctx.translate(-cx, -cy);
        ctx.globalAlpha *= clamp(kt);
        pill(cx - tw0 / 2, cy - th0 / 2, tw0, th0, { r: 14, fill: `rgba(74,222,128,${0.08 + 0.16 * brilla})`, stroke: `rgba(74,222,128,${0.4 + 0.5 * brilla})`, lw: 1.5, glow: brilla > 0.05 ? C.g : null, glowB: 18 * brilla });
        velita(cx - tw0 * 0.18, cy, th0 * 0.5);
        check(cx + tw0 * 0.17, cy, th0 * 0.36, C.g);
        ctx.restore();
      }
      ctx.restore();
    }
    // 2 · Lo que deja cada entrada
    const k2 = entra(t, tGan - 0.4, 0.5);
    if (k2 > 0) {
      const [x, y0, w, h] = P9b.c2;
      const y = y0 + (1 - k2) * 24;
      ctx.save(); ctx.globalAlpha *= k2;
      cristal(x, y, w, h, 26, { fill: "rgba(10,16,28,0.76)" });
      tx("Cada entrada", x + 34, y + 54, { size: 32, fam: "Space Grotesk", wt: 700 });
      tx("Margen $10 · 1 % de $1.000", x + w - 34, y + 52, { size: V ? 23 : 22, wt: 600, color: C.tx2, align: "right", alpha: entra(t, tMil - 0.2, 0.4) });
      const bx = x + 40, bw = w - 80, by = y + (V ? 150 : 166), bh = V ? 20 : 22;
      const u50 = bx + bw * 0.25, u150 = bx + bw * 0.75;
      pill(bx, by, bw, bh, { fill: "rgba(255,255,255,0.07)" });
      tx("0 %", bx, by + bh + 30, { size: 20, wt: 600, color: C.tx2 });
      tx("+200 %", bx + bw, by + bh + 30, { size: 20, wt: 600, color: C.tx2, align: "right" });
      const kb = seg(t, tC50 - 0.1, tC150 + 0.3, E.io);
      if (kb > 0) {
        ctx.save();
        const xb = lerp(u50, u150, kb);
        rr(u50, by, Math.max(bh, xb - u50), bh, bh / 2); ctx.clip();
        const g = ctx.createLinearGradient(u50, 0, u150, 0); g.addColorStop(0, C.g); g.addColorStop(1, C.t);
        ctx.fillStyle = g; ctx.shadowColor = C.g; ctx.shadowBlur = 16; ctx.fillRect(u50, by, u150 - u50, bh);
        ctx.restore();
      }
      const marca = (ux, t0, arriba, abajo, tAbajo) => {
        const km = seg(t, t0 - 0.15, t0 + 0.25, E.back);
        if (km <= 0) return;
        ctx.save(); ctx.globalAlpha *= clamp(km);
        ctx.fillStyle = C.g; ctx.shadowColor = C.g; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(ux, by + bh / 2, bh * 0.75, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#04070d"; ctx.beginPath(); ctx.arc(ux, by + bh / 2, bh * 0.32, 0, Math.PI * 2); ctx.fill();
        tx(arriba, ux, by - 22, { size: V ? 32 : 32, wt: 800, color: C.g, align: "center" });
        ctx.restore();
        const ka = seg(t, tAbajo - 0.15, tAbajo + 0.25, E.back);
        if (ka > 0) tx(abajo, ux, by + bh + (V ? 72 : 82), { size: V ? 46 : 50, wt: 800, color: C.neon, align: "center", alpha: clamp(ka), glow: "rgba(57,255,20,0.5)", glowB: 20 });
      };
      marca(u50, tC50, "+50 %", "+$5", tCinco);
      marca(u150, tC150, "+150 %", "+$15", tQ2);
      ctx.restore();
    }
    // 3 · Un mes: la semana × 4, menos la membresía del mes
    const k3 = entra(t, tEn - 0.4, 0.5);
    if (k3 > 0) {
      const [x, y0, w, h] = P9b.c3;
      const y = y0 + (1 - k3) * 24;
      const fs = V ? { r1: 27, big: 56, r3: 27, q: 52 } : { r1: 27, big: 60, r3: 28, q: 56 };
      const Y = V ? { tit: 54, r1: 104, big: 166, r3: 212, div: 236, q: 296, lab: 342, bar: 356, bh: 40, sem: 422, sello: 462 }
        : { tit: 58, r1: 112, big: 186, r3: 238, div: 264, q: 330, lab: 378, bar: 392, bh: 42, sem: 460, sello: 500 };
      ctx.save(); ctx.globalAlpha *= k3;
      cristal(x, y, w, h, 28, { fill: "rgba(10,16,28,0.78)", tinte: "rgba(74,222,128,0.08)" });
      tx("En un mes", x + 34, y + Y.tit, { size: 32, fam: "Space Grotesk", wt: 700 });
      // Semana: $75 a $225 × 4 semanas
      const ks = seg(t, tSet - 0.15, tSet + 0.3), ks2 = seg(t, tDos - 0.15, tDos + 0.3), k4 = entra(t, tMes - 0.1, 0.4);
      let cx = x + 34;
      const parte = (s, col, wt, a) => { if (a > 0) tx(s, cx, y + Y.r1, { size: fs.r1, wt, color: col, alpha: a }); cx += tw(s, fs.r1, "Inter", wt); };
      parte("Semana: ", C.tx2, 600, entra(t, tEn, 0.4));
      parte("$75", C.g, 800, ks);
      parte(" a ", C.tx2, 600, ks2);
      parte("$225", C.g, 800, ks2);
      parte("  × 4 semanas", C.tx, 700, k4);
      // El mes
      const ka = seg(t, tTres - 0.15, tTres + 0.3, E.back), kb = seg(t, tNov - 0.15, tNov + 0.3, E.back);
      const wA = tw("+$300", fs.big, "Inter", 800), wB = tw(" a ", fs.big, "Inter", 600);
      if (ka > 0) tx("+$300", x + 34, y + Y.big, { size: fs.big, wt: 800, color: C.g, alpha: clamp(ka) });
      if (kb > 0) {
        tx(" a ", x + 34 + wA, y + Y.big, { size: fs.big, wt: 600, color: C.tx2, alpha: clamp(kb) });
        tx("+$900", x + 34 + wA + wB, y + Y.big, { size: fs.big, wt: 800, color: C.g, alpha: clamp(kb) });
      }
      const km = entra(t, tDesc - 0.1, 0.4);
      if (km > 0) runs([[MK_MENOS + "$100", C.r, 800], [" membresía del mes", C.tx2, 600]], x + 34, y + Y.r3, { size: fs.r3, alpha: km });
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x + 34, y + Y.div, (w - 68) * entra(t, tQued - 0.5, 0.4), 2);
      const kq = entra(t, tQued - 0.2, 0.4);
      if (kq > 0) {
        const kq2 = seg(t, tOcho - 0.2, tOcho + 0.3, E.back);
        runs([["Te quedan ", C.tx, 700], ["$200", C.neon, 800], [" a ", C.tx2, 600]], x + 34, y + Y.q, { size: fs.q, alpha: kq, glow: "rgba(57,255,20,0.25)", glowB: 14 });
        const wq = tw("Te quedan ", fs.q, "Inter", 700) + tw("$200", fs.q, "Inter", 800) + tw(" a ", fs.q, "Inter", 600);
        if (kq2 > 0) tx("$800", x + 34 + wq, y + Y.q, { size: fs.q, wt: 800, color: C.neon, alpha: clamp(kq2), glow: "rgba(57,255,20,0.5)", glowB: 18 });
      }
      // Un mes promedio: 4 semanas de $150. La membresía ($100) cabe en la primera.
      const kl = entra(t, tProm - 0.5, 0.4);
      if (kl > 0) {
        runs([["Un mes promedio: ", C.tx2, 600], ["4 semanas de +$150", C.g, 700]], x + 34, y + Y.lab, { size: 21, alpha: kl });
        const gap = 8, maxW = w - 68, sw = (maxW - gap * 3) / 4;
        for (let i = 0; i < 4; i++) {
          const kk = seg(t, tProm - 0.4 + i * 0.16, tProm + i * 0.16, E.out);
          if (kk <= 0) continue;
          const sx = x + 34 + i * (sw + gap), by = y + Y.bar;
          ctx.save();
          ctx.globalAlpha *= kk;
          ctx.save();
          rr(sx, by, sw * kk, Y.bh, 10); ctx.clip();
          const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, C.g); g.addColorStop(1, C.t);
          ctx.fillStyle = g; ctx.fillRect(sx, by, sw, Y.bh);
          const kp = i === 0 ? seg(t, tPag - 0.45, tPag + 0.05, E.out) : 0;
          if (kp > 0) { ctx.fillStyle = "rgba(248,113,113,0.92)"; ctx.fillRect(sx, by, sw * (2 / 3) * kp, Y.bh); }
          ctx.restore();
          if (kp > 0.6) tx("$100", sx + sw / 3, by + Y.bh / 2 + 7, { size: 19, wt: 800, color: "#2a0606", align: "center", alpha: seg(kp, 0.6, 1) });
          else tx("+$150", sx + sw / 2, by + Y.bh / 2 + 7, { size: 19, wt: 800, color: "#04140b", align: "center", alpha: seg(kk, 0.7, 1) });
          tx(`Semana ${i + 1}`, sx + sw / 2, y + Y.sem, { size: 18, wt: 600, color: C.tx2, align: "center" });
          ctx.restore();
        }
        const kp = seg(t, tPag - 0.2, tPag + 0.25, E.back);
        if (kp > 0) {
          ctx.save(); ctx.globalAlpha *= clamp(kp);
          check(x + 34 + 14, y + Y.sello - 8, 26, C.g);
          tx("La membresía del mes se paga en la primera semana", x + 34 + 36, y + Y.sello, { size: V ? 22 : 21, wt: 700, color: C.g });
          ctx.restore();
        }
      }
      ctx.restore();
    }
    const aviso = "Ejemplo con nuestro promedio. No es una promesa: hay semanas con pérdidas.";
    const ka = entra(t, tEn, 0.6) * 0.95;
    if (V) tx(aviso, W / 2, P9b.aviso, { size: 22, wt: 500, color: C.tx2, align: "center", alpha: ka });
    else wrap(aviso, 880, 22, "Inter", 500).forEach((l, i) => tx(l, 110, P9b.aviso + i * 32, { size: 22, wt: 500, color: C.tx2, alpha: ka }));
  }

  // ---------- 10 · Tu única tarea: disciplina ----------
  const P10 = V
    ? { bot: [60, 380, 960, 330], tu: [60, 740, 960, 330], ph: [290, 400, 500, 920], slot: 1360, paso: 352 }
    : { bot: [250, 290, 660, 450], tu: [1010, 290, 660, 450], ph: [330, 120, 420, 790], txt: 880, paso: [1458, 318, 404] };
  function pantallaApp(x, y, w, h, s, t, roja) {
    const tNunca = T("10", "nunca"), tCuenta = T("10", "cuenta,"), tPul = T("10", "pulsar");
    ctx.fillStyle = "#070b12"; ctx.fillRect(x, y + 56 * s, w, h);
    tx("Posiciones abiertas", x + 26 * s, y + 106 * s, { size: 26 * s, fam: "Space Grotesk", wt: 700 });
    const cy0 = y + 140 * s;
    pill(x + 18 * s, cy0, w - 36 * s, 300 * s, { r: 22 * s, fill: "rgba(255,255,255,0.04)", stroke: roja ? "rgba(248,113,113,0.55)" : "rgba(255,255,255,0.12)", lw: 1.5 });
    tx("BTC", x + 40 * s, cy0 + 52 * s, { size: 30 * s, wt: 800 });
    pill(x + 104 * s, cy0 + 26 * s, 110 * s, 32 * s, { fill: "rgba(167,139,250,0.15)", stroke: C.v, lw: 1.5 });
    tx("LONG 50x", x + 159 * s, cy0 + 48 * s, { size: 15 * s, wt: 800, color: C.v, align: "center" });
    // Mini gráfico
    const gx = x + 40 * s, gy = cy0 + 80 * s, gw = w - 80 * s, gh = 100 * s;
    ctx.save();
    ctx.strokeStyle = roja ? C.r : C.g; ctx.lineWidth = 3 * s; ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const yy = roja ? gy + gh * (0.25 + 0.6 * u + 0.08 * Math.sin(u * 17)) : gy + gh * (0.7 - 0.5 * u + 0.08 * Math.sin(u * 15));
      i ? ctx.lineTo(gx + gw * u, yy) : ctx.moveTo(gx + gw * u, yy);
    }
    ctx.stroke();
    ctx.restore();
    const cerrada = !roja && t > tPul + 0.25;
    tx(roja ? "En pérdida" : cerrada ? "Cerrada" : "Abierta", x + 40 * s, cy0 + 222 * s, { size: 21 * s, wt: 700, color: roja ? C.r : C.g });
    // Botón Cerrar
    const bw = w - 80 * s, bh = 54 * s, bx = x + 40 * s, by = cy0 + 236 * s;
    const pres = !roja ? seg(t, tPul, tPul + 0.12) * (1 - seg(t, tPul + 0.2, tPul + 0.45)) : 0;
    const verde = !roja && t > tPul;
    pill(bx, by + pres * 3, bw, bh, { r: 14 * s, fill: verde ? "rgba(74,222,128,0.2)" : "rgba(248,113,113,0.14)", stroke: verde ? C.g : C.r, lw: 2 });
    tx(cerrada ? "Operación cerrada" : "Cerrar", bx + bw / 2 - (cerrada ? 16 * s : 0), by + bh / 2 + 7 * s + pres * 3, { size: 23 * s, wt: 800, color: verde ? C.g : C.r, align: "center" });
    if (cerrada) check(bx + bw / 2 + tw("Operación cerrada", 23 * s, "Inter", 800) / 2 + 8 * s, by + bh / 2, 22 * s, C.g);
    const mano = 128 * s;
    if (!roja) {
      ripple(bx + bw / 2, by + bh / 2, (t - tPul) / 0.6, C.g);
      // Sube, pulsa y se va enseguida para que se lea «Operación cerrada».
      const kd = seg(t, tPul - 0.8, tPul - 0.02, E.io), sale = seg(t, tPul + 0.12, tPul + 0.5, E.in);
      if (kd > 0 && sale < 1) dedo(bx + bw / 2, by + bh / 2 + (1 - kd) * 320 * s + sale * 300 * s, mano, kd * (1 - sale));
    } else {
      // La mano va a cerrar y el candado la frena.
      const kd = seg(t, tNunca - 0.5, tCuenta - 0.2, E.io);
      const bloq = seg(t, tCuenta - 0.3, tCuenta + 0.05, E.back);
      const tiembla = Math.sin(t * 60) * 6 * s * flash(t, tCuenta - 0.1, 0.5);
      if (kd > 0) dedo(bx + bw / 2 + tiembla, by + bh + 34 * s + (1 - kd) * 300 * s + 14 * s * clamp(bloq), mano, kd * (1 - 0.35 * clamp(bloq)));
      if (bloq > 0) {
        ctx.save();
        const lx = bx + bw / 2, ly = by + bh / 2;
        ctx.translate(lx, ly); ctx.scale(clamp(bloq, 0, 1.3), clamp(bloq, 0, 1.3)); ctx.translate(-lx, -ly);
        ctx.fillStyle = "rgba(40,8,10,0.92)"; ctx.shadowColor = C.r; ctx.shadowBlur = 30;
        ctx.beginPath(); ctx.arc(lx, ly, 52 * s, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3; ctx.strokeStyle = C.r; ctx.stroke();
        lock(lx, ly - 8 * s, 52 * s, C.r);
        ctx.restore();
      }
    }
  }
  function pantallaChat(x, y, w, h, s, t) {
    const tWa = T("10", "WhatsApp."), tMien = T("10", "Mientras"), tAtento = T("10", "atento");
    ctx.fillStyle = "#0b141a"; ctx.fillRect(x, y + 56 * s, w, h);
    // Chat de grupo (estilo WhatsApp, sin logos)
    ctx.fillStyle = "#1f2c34"; ctx.fillRect(x, y + 56 * s, w, 74 * s);
    ctx.fillStyle = "#0e1a20"; ctx.beginPath(); ctx.arc(x + 44 * s, y + 93 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
    logo(x + 44 * s, y + 93 * s, 34 * s, 1, 0);
    tx("Marketter · Notificaciones", x + 80 * s, y + 90 * s, { size: 20 * s, wt: 700, color: "#e9edef" });
    tx("Grupo · en vivo", x + 80 * s, y + 115 * s, { size: 16 * s, wt: 500, color: "#8696a0" });
    const burbuja = (bx, by, bw, bh, col) => { ctx.fillStyle = col; rr(bx, by, bw, bh, 14 * s); ctx.fill(); };
    // Fijado arriba: la operación abierta (aparece con «Mientras haya operaciones abiertas»)
    const ka = entra(t, tMien - 0.2, 0.4);
    if (ka > 0) {
      ctx.save(); ctx.globalAlpha *= ka;
      const late = flash(t, tAtento - 0.1, 1.2);
      pill(x + 18 * s, y + 144 * s, w - 36 * s, 46 * s, { r: 12 * s, fill: `rgba(0,168,132,${0.16 + 0.2 * late})`, stroke: "#00a884", lw: 2, glow: late > 0.05 ? "#00a884" : null, glowB: 20 * late });
      liveDot(x + 44 * s, y + 167 * s, 6 * s, t, "#00a884");
      tx("Operación abierta · BTC", x + 62 * s, y + 174 * s, { size: 18 * s, wt: 700, color: "#e9edef" });
      ctx.restore();
    }
    // Mensajes anteriores (borrosos, sin datos)
    ctx.save();
    ctx.globalAlpha *= 0.55;
    burbuja(x + 18 * s, y + 214 * s, 250 * s, 70 * s, "#202c33");
    burbuja(x + 18 * s, y + 300 * s, 210 * s, 56 * s, "#202c33");
    ctx.fillStyle = "rgba(233,237,239,0.18)";
    for (const [bx, by, bw] of [[34, 236, 180], [34, 258, 120], [34, 320, 150]]) { rr(x + bx * s, y + by * s, bw * s, 10 * s, 5 * s); ctx.fill(); }
    ctx.restore();
    // El aviso del grupo: «Cierren la operación de BTC»
    const km = seg(t, tWa - 0.35, tWa + 0.1, E.back);
    if (km > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp(km);
      const by = y + 384 * s + (1 - clamp(km)) * 40;
      burbuja(x + 18 * s, by, 344 * s, 118 * s, "#202c33");
      tx("Marketter", x + 36 * s, by + 34 * s, { size: 19 * s, wt: 700, color: "#53bdeb" });
      tx("Cierren la operación de BTC", x + 36 * s, by + 74 * s, { size: 22 * s, wt: 600, color: "#e9edef" });
      tx("ahora", x + 344 * s, by + 104 * s, { size: 15 * s, wt: 500, color: "#8696a0", align: "right" });
      ctx.restore();
    }
  }
  function telefono(x, y, w, h, t) {
    const tSolo = T("10", "Solo"), tEnse = T("10", "enseñamos");
    cristal(x - 12, y - 12, w + 24, h + 24, 64, { fill: "rgba(20,24,34,0.95)", borde: "rgba(255,255,255,0.22)", lw: 2, sombra: 70 });
    ctx.save();
    rr(x, y, w, h, 52); ctx.clip();
    ctx.fillStyle = "#070b12"; ctx.fillRect(x, y, w, h);
    const s = w / 400;
    // Tres pantallas: la app en pérdida (candado), el grupo y la app (pulsar).
    const p1 = seg(t, tSolo - 0.3, tSolo + 0.2, E.io), p2 = seg(t, tEnse - 0.3, tEnse + 0.2, E.io);
    const pos = p1 + p2;
    const pantallas = [(xx) => pantallaApp(xx, y, w, h, s, t, true), (xx) => pantallaChat(xx, y, w, h, s, t), (xx) => pantallaApp(xx, y, w, h, s, t, false)];
    pantallas.forEach((f, i) => {
      const off = (i - pos) * w;
      if (Math.abs(off) >= w) return;
      ctx.save(); f(x + off); ctx.restore();
    });
    // Barra de estado
    ctx.fillStyle = "#070b12"; ctx.fillRect(x, y, w, 56 * s);
    tx("9:41", x + 34 * s, y + 40 * s, { size: 16 * s, wt: 700, color: "#e9edef" });
    ctx.fillStyle = "#000"; rr(x + w / 2 - 55 * s, y + 14 * s, 110 * s, 30 * s, 15 * s); ctx.fill();
    ctx.restore();
  }
  function s10(t, e) {
    ceja("Tu única tarea", CEJA.x, CEJA.y, entra(t, e.t0 + 0.1));
    const tAbre = T("10", "abre,"), tGest = T("10", "gestiona"), tCier = T("10", "cierra"), tTu = T("10", "parte") - 0.25, tDisc = T("10", "disciplina.");
    const tMuchas = T("10", "Muchas"), tPor = T("10", "Por"), tNunca = T("10", "nunca"), tAunque = T("10", "aunque");
    const tSolo = T("10", "Solo"), tAtento = T("10", "atento"), tEnse = T("10", "enseñamos"), tPul = T("10", "pulsar"), tQuieres = T("10", "quieres");
    // 1 · El bot hace su parte; tú, la disciplina.
    const kP1 = entra(t, tAbre - 0.7, 0.5) * (1 - seg(t, tMuchas - 0.5, tMuchas - 0.1));
    if (kP1 > 0) {
      const [bx, by, bw, bh] = P10.bot;
      ctx.save(); ctx.globalAlpha *= kP1;
      cristal(bx, by, bw, bh, 30, { fill: "rgba(10,16,28,0.78)" });
      logo(bx + 66, by + 66, 62, 1, 0.4);
      tx("El bot", bx + 112, by + 80, { size: 44, fam: "Space Grotesk", wt: 700 });
      const chips = [["Abre", tAbre], ["Gestiona", tGest], ["Cierra", tCier]];
      if (V) {
        const ws = chips.map(([c]) => tw(c, 32, "Inter", 700) + 32 * 1.6 + 32 * 1.5);
        let xx = bx + bw / 2 - (ws.reduce((p, q) => p + q, 0) + 40) / 2;
        chips.forEach(([c, t0], i) => { const k = entra(t, t0 - 0.15, 0.4); if (k > 0) chip(c, xx, by + 170 + (1 - k) * 12, { alpha: k, size: 32, wt: 700, icon: (x, y, sz) => check(x, y, sz * 0.8, C.g) }); xx += ws[i] + 20; });
        tx("las operaciones", bx + bw / 2, by + 290, { size: 28, wt: 500, color: C.tx2, align: "center", alpha: entra(t, tCier + 0.2, 0.4) });
      } else {
        chips.forEach(([c, t0], i) => { const k = entra(t, t0 - 0.15, 0.4); if (k > 0) chip(c, bx + 44 + (1 - k) * -20, by + 130 + i * 94, { alpha: k, size: 32, wt: 700, icon: (x, y, sz) => check(x, y, sz * 0.8, C.g) }); });
        tx("las operaciones", bx + 44, by + 418, { size: 28, wt: 500, color: C.tx2, alpha: entra(t, tCier + 0.2, 0.4) });
      }
      const kt = entra(t, tTu - 0.3, 0.5);
      if (kt > 0) {
        const [ux, uy0, uw, uh] = P10.tu;
        const uy = uy0 + (1 - kt) * 26;
        ctx.save(); ctx.globalAlpha *= kt;
        const brillo = seg(t, tDisc - 0.2, tDisc + 0.4);
        cristal(ux, uy, uw, uh, 30, { fill: "rgba(10,20,16,0.8)", borde: `rgba(74,222,128,${0.35 + 0.45 * brillo})`, brillo: 24 * brillo, lw: 2 });
        tx("Tú", ux + 44, uy + 80, { size: 44, fam: "Space Grotesk", wt: 700 });
        tx("tu única tarea", ux + 44 + tw("Tú", 44, "Space Grotesk", 700) + 18, uy + 78, { size: 28, wt: 500, color: C.tx2 });
        const kd = seg(t, tDisc - 0.25, tDisc + 0.3, E.back);
        if (kd > 0) {
          const cx = ux + uw / 2, cy = uy + (V ? 230 : 270);
          ctx.save();
          ctx.translate(cx, cy); ctx.scale(lerp(1.25, 1, clamp(kd)), lerp(1.25, 1, clamp(kd))); ctx.translate(-cx, -cy);
          runs([["Disciplina", "grad", 700]], cx, cy, { size: V ? 100 : 104, fam: "Space Grotesk", align: "center", alpha: clamp(kd) });
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    // 2 · Ejemplo D: va en contra, se recupera, roza el SL, sube al TP2 y vuelve.
    const kP2 = entra(t, tMuchas - 0.4, 0.6) * (1 - seg(t, tPor + 0.1, tPor + 0.6));
    if (kP2 > 0) {
      const D = VL.casoD;
      VL.grafico(D, t, kP2, D.cfg.rect, { titulo: "Ejemplo D · abierta 4 días", dias: VL.diasD, diasFin: VL.tFinD });
      const pasos = [
        ["Va en contra", T("10", "contra.") - 0.35, C.r, "baja"],
        ["No la cierres", T("10", "No") - 0.15, C.r, "lock"],
        ["Se recupera", T("10", "recuperar") - 0.1, C.g, "sube"],
        ["Cerca del SL", T("10", "acercarse") + 0.3, C.r, "baja"],
        ["Sube al TP2", T("10", "subir"), C.g, "sube"],
        ["Vuelve a bajar", T("10", "volver"), C.r, "baja"],
        ["Hasta 4 días abierta", T("10", "cuatro") - 0.25, C.c, "reloj"],
      ];
      const icono = (tipo, col) => (x, y, sz) => {
        if (tipo === "lock") return lock(x, y - sz * 0.12, sz * 0.8, col);
        if (tipo === "reloj") return clockIcon(x, y, sz * 0.95, col);
        ctx.save();
        ctx.strokeStyle = col; ctx.lineWidth = sz * 0.12; ctx.lineCap = "round"; ctx.lineJoin = "round";
        const d = tipo === "sube" ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(x - sz * 0.38, y - d * sz * 0.22); ctx.lineTo(x - sz * 0.05, y + d * sz * 0.08); ctx.lineTo(x + sz * 0.1, y - d * sz * 0.05); ctx.lineTo(x + sz * 0.38, y + d * sz * 0.26); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + sz * 0.38, y + d * sz * 0.26); ctx.lineTo(x + sz * 0.16, y + d * sz * 0.26); ctx.moveTo(x + sz * 0.38, y + d * sz * 0.26); ctx.lineTo(x + sz * 0.38, y + d * sz * 0.04); ctx.stroke();
        ctx.restore();
      };
      const borde = (col, a) => col === C.r ? `rgba(248,113,113,${a})` : col === C.g ? `rgba(74,222,128,${a})` : `rgba(125,211,252,${a})`;
      const actual = pasos.reduce((m, p, i) => (t >= p[1] ? i : m), -1);
      ctx.save(); ctx.globalAlpha *= kP2;
      if (V) {
        pasos.forEach(([txt, t0, col, tipo], i) => {
          const sig = pasos[i + 1] ? pasos[i + 1][1] : 1e9;
          const k = entra(t, t0, 0.3) * (1 - seg(t, sig - 0.05, sig + 0.2));
          if (k > 0) chip(txt, W / 2, P10.paso + (1 - k) * 12, { alpha: k, align: "center", size: 30, wt: 800, color: col, borde: borde(col, 0.6), brillo: 14, icon: icono(tipo, col) });
        });
      } else {
        const [px, py, pw] = P10.paso;
        pasos.forEach(([txt, t0, col, tipo], i) => {
          const k = entra(t, t0, 0.35);
          if (k <= 0) return;
          const viejo = i < actual ? 0.5 : 1;
          const y = py + i * 80 + (1 - k) * 14;
          ctx.save(); ctx.globalAlpha *= k * viejo;
          cristal(px, y, pw, 64, 32, { fill: "rgba(10,16,28,0.8)", borde: i === actual ? borde(col, 0.7) : undefined, brillo: i === actual ? 14 : 0, lw: 2, sombra: 24 });
          icono(tipo, col)(px + 38, y + 32, 30);
          tx(txt, px + 70, y + 42, { size: 27, wt: 800, color: i === actual ? col : C.tx });
          ctx.restore();
        });
      }
      ctx.restore();
    }
    // 3 · El teléfono: nunca por tu cuenta; solo si lo pide el grupo; es pulsar un botón.
    const fin = seg(t, tQuieres - 0.3, tQuieres + 0.4);
    const kP3 = entra(t, tPor - 0.1, 0.6) * (1 - fin);
    if (kP3 > 0) {
      const [px, py, pw, ph] = P10.ph;
      ctx.save();
      ctx.globalAlpha *= kP3;
      ctx.translate(0, (1 - entra(t, tPor - 0.1, 0.6)) * 40);
      telefono(px, py, pw, ph, t);
      ctx.restore();
      const lineas = [
        ["Solo si te lo pedimos en el grupo", tSolo - 0.1, (x, y, sz) => liveDot(x, y, sz * 0.3, t, "#00a884")],
        ["Mantente atento al grupo", tAtento - 0.25, (x, y, sz) => liveDot(x, y, sz * 0.3, t, "#00a884")],
        ["Es pulsar un botón", tPul - 0.3, (x, y, sz) => check(x, y, sz * 0.8, C.g)],
      ];
      if (V) {
        const slots = [["Nunca cierres por tu cuenta", tNunca - 0.2, (x, y, sz) => lock(x, y - sz * 0.12, sz * 0.8, C.r), C.r], ...lineas.map((l) => [...l, C.tx])];
        slots.forEach(([txt, t0, ic, col], i) => {
          const sig = slots[i + 1] ? slots[i + 1][1] : 1e9;
          const k = entra(t, t0, 0.35) * (1 - seg(t, sig - 0.05, sig + 0.2)) * (1 - fin);
          if (k > 0) chip(txt, W / 2, P10.slot + (1 - k) * 12, { alpha: k, align: "center", size: 30, wt: 800, color: col, borde: col === C.r ? "rgba(248,113,113,0.6)" : undefined, brillo: col === C.r ? 16 : 0, icon: ic });
        });
      } else {
        const lx = P10.txt;
        const kN = entra(t, tNunca - 0.2, 0.45) * (1 - fin);
        if (kN > 0) {
          ctx.save(); ctx.globalAlpha *= kN;
          tx("Nunca cierres", lx, 330, { size: 76, fam: "Space Grotesk", wt: 700, color: C.r, glow: "rgba(248,113,113,0.5)", glowB: 20 });
          tx("por tu cuenta", lx, 414, { size: 76, fam: "Space Grotesk", wt: 700, color: C.r, glow: "rgba(248,113,113,0.5)", glowB: 20 });
          tx("aunque vaya perdiendo", lx, 474, { size: 34, wt: 600, color: C.tx2, alpha: entra(t, tAunque - 0.1, 0.4) });
          ctx.restore();
        }
        lineas.forEach(([txt, t0, ic], i) => {
          const k = entra(t, t0, 0.4) * (1 - fin);
          if (k > 0) chip(txt, lx + (1 - k) * -20, 540 + i * 92, { alpha: k, size: 30, wt: 700, icon: ic });
        });
      }
    }
    // 4 · Disciplina = resultados
    if (fin > 0) {
      ctx.save();
      ctx.globalAlpha *= fin;
      const cy = V ? 860 : 520;
      if (V) {
        tx("Disciplina", W / 2, cy, { size: 104, fam: "Space Grotesk", wt: 700, align: "center" });
        runs([["= ", C.tx2, 700], ["resultados", "grad", 700]], W / 2, cy + 120, { size: 104, fam: "Space Grotesk", align: "center" });
      } else runs([["Disciplina ", C.tx, 700], ["= ", C.tx2, 700], ["resultados", "grad", 700]], W / 2, cy, { size: 112, fam: "Space Grotesk", align: "center" });
      ctx.restore();
    }
  }

  // ---------- 11 · Cierre ----------
  function s11(t, e) {
    const k = entra(t, e.t0 + 0.1, 0.7);
    const kb = seg(t, e.t0 + 0.5, e.t0 + 1.1, E.back);
    const kd = entra(t, e.t0 + 1.2, 0.6);
    const txt = "Entra a nuestro grupo de notificaciones en vivo de WhatsApp. Mira cómo opera nuestro bot, las ganancias y las pérdidas en tiempo real. No te quedes fuera.";
    ctx.save();
    ctx.globalAlpha *= k;
    if (V) {
      logo(W / 2, 410, 150, 1, 0.8);
      marca(W / 2, 580, 96, "center");
    } else {
      logo(W / 2 - 250, 210, 120, 1, 0.8);
      marca(W / 2 - 170, 236, 92, "left");
    }
    ctx.restore();
    // Botón grande
    const bx = V ? 70 : 230, by = V ? 690 : 340, bw = V ? 940 : 1460;
    const fs = V ? 44 : 46;
    const lines = wrap(txt, bw - (V ? 100 : 140), fs, "Space Grotesk", 600);
    const lh = fs * 1.28;
    const bh = lines.length * lh + (V ? 90 : 84);
    if (kb > 0) {
      const cx = bx + bw / 2, cy = by + bh / 2;
      const res = 0.5 + 0.5 * Math.sin(t * 2.4);
      ctx.save();
      ctx.globalAlpha *= clamp(kb);
      ctx.translate(cx, cy); ctx.scale(lerp(0.9, 1, clamp(kb)), lerp(0.9, 1, clamp(kb))); ctx.translate(-cx, -cy);
      ctx.save();
      ctx.shadowColor = `rgba(74,222,128,${0.45 + 0.25 * res})`; ctx.shadowBlur = 60 + 20 * res;
      rr(bx, by, bw, bh, 40);
      ctx.fillStyle = gradBtn(bx, by, bw, bh); ctx.fill();
      ctx.restore();
      // Brillo que cruza
      ctx.save();
      rr(bx, by, bw, bh, 40); ctx.clip();
      const sx = bx - 300 + ((t * 0.35) % 1.6) * (bw + 600) / 1.6;
      const g = ctx.createLinearGradient(sx, 0, sx + 260, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.28)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
      ctx.restore();
      lines.forEach((l, i) => tx(l, cx, by + (V ? 62 : 58) + fs * 0.75 + i * lh, { size: fs, fam: "Space Grotesk", wt: 600, color: "#04140b", align: "center" }));
      ctx.restore();
    }
    const ay = by + bh + (V ? 70 : 74);
    if (V) {
      const kl = entra(t, e.t0 + 1.0, 0.6);
      tx("chat.whatsapp.com/CfVkzIjLoYhCH02MUIBeul", W / 2, ay, { size: 30, wt: 700, color: C.c, align: "center", alpha: kl });
    }
    const aviso = "El trading con apalancamiento tiene riesgo y puedes perder dinero. Los resultados pasados no garantizan resultados futuros.";
    const al = wrap(aviso, V ? 900 : 1300, V ? 24 : 24, "Inter", 500);
    al.forEach((l, i) => tx(l, W / 2, ay + (V ? 64 : 0) + i * 34, { size: 24, wt: 500, color: C.tx2, align: "center", alpha: kd }));
  }

  // ---------- Subtítulos ----------
  const SUBS = V ? M.D.subsV : M.D.subsH;
  function subtitulos(t) {
    const c = SUBS.find((s) => t >= s.t0 - 0.05 && t < s.t1);
    if (!c) return;
    const a = Math.min(seg(t, c.t0 - 0.05, c.t0 + 0.1), 1 - seg(t, c.t1 - 0.12, c.t1));
    const size = V ? 46 : 40;
    const maxW = V ? 920 : 1560;
    const lines = wrap(c.txt, maxW, size, "Inter", 600);
    const lh = size * 1.3;
    const cy = V ? 1545 : 1000;
    const w = Math.max(...lines.map((l) => tw(l, size, "Inter", 600))) + size * 1.4;
    const h = lines.length * lh + size * 0.6;
    const y0 = cy - h / 2;
    ctx.save();
    ctx.globalAlpha *= a;
    rr(W / 2 - w / 2, y0, w, h, 18);
    ctx.fillStyle = "rgba(4,7,13,0.72)";
    ctx.fill();
    lines.forEach((l, i) => tx(l, W / 2, y0 + size * 0.3 + lh * i + size * 0.98, { size, wt: 600, color: C.tx, align: "center" }));
    ctx.restore();
  }

  const FN = { "01": s01, "02": s02, "03": s03, "04": s04, "05": s05, "06": s06, "07": s07, "08": s08, "09": s09, "09b": s09b, "10": s10, "11": s11 };
  function pintar(t) {
    performanceT = t;
    M.fondo(t);
    M.copiarFondo();
    for (const e of M.D.escenas) {
      if (t < e.t0 - 0.01 || t >= e.t1 + 0.01) continue;
      const final = e.n === "11";
      const a = final ? 1 : Math.min(1, 1 - seg(t, e.t1 - 0.4, e.t1, E.in));
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a;
      FN[e.n](t, e);
      ctx.restore();
    }
    VL.tarjetaCuenta(t);
    for (const caso of [VL.casoA, VL.casoB, VL.casoC, VL.casoD]) {
      const geo = geoDe(caso);
      VL.monedas(caso, t, geo);
    }
    M.delante(t);
    subtitulos(t);
  }
  // Geometría del gráfico (la misma que usa grafico) para las monedas.
  const geos = new Map();
  function geoDe(caso) {
    if (!geos.has(caso)) geos.set(caso, VL.geometria(caso));
    return geos.get(caso);
  }
  // Momentos de los efectos de sonido (los lee mezcla.py por medio de eventos.cjs).
  function sonidos() {
    const L = [];
    const add = (tipo, t) => L.push({ tipo, t: Math.round(t * 1000) / 1000 });
    add("logo", 0.25);
    M.D.escenas.forEach((e) => { if (e.n !== "01") add("paso", e.t0); });
    for (let i = 0; i < 4; i++) add("check", T("02", "API.") + i * 0.12);
    add("lock", T("02", "dinero"));
    add("check", T("03", "leer")); add("check", T("03", "operar.")); add("cross", T("03", "retirar")); add("cross", T("03", "transferir."));
    add("click", T("03", "borras")); add("corte", T("03", "desconecta"));
    add("pop", T("04", "mínimo")); add("whoosh", VL.tVuela);
    add("whoosh", T("05", "diez")); add("check", T("05", "stop"));
    add("impacto", T("07", "estrategia"));
    add("flip", ESC["08"].voz + ESC["08"].durVoz + 0.15);
    add("cuenta", T("09", "trescientos.") - 0.2); add("cuenta", T("09", "seiscientos.") - 0.2); add("cuenta", T("09", "setecientos.") - 0.2);
    add("sello", T("09", "cobramos.") - 0.2);
    add("cuenta", T("09b", "quince") - 0.1); add("whoosh", T("09b", "ganancias") - 0.4);
    add("pop", T("09b", "cincuenta") - 0.1); add("pop", T("09b", "cincuenta", 1) - 0.1);
    add("check", T("09b", "cinco")); add("check", T("09b", "quince", 1));
    add("cuenta", T("09b", "setenta") - 0.15); add("cuenta", T("09b", "trescientos") - 0.15);
    add("click", T("09b", "descuentas")); add("cuenta", T("09b", "quedan") - 0.1);
    add("whoosh", T("09b", "promedio", 1) - 0.5); add("sello", T("09b", "pagaste") - 0.2);
    add("check", T("10", "abre,") - 0.15); add("check", T("10", "gestiona") - 0.15); add("check", T("10", "cierra") - 0.15);
    add("brillo", T("10", "disciplina.") - 0.2); add("whoosh", T("10", "Muchas") - 0.4);
    add("lock", T("10", "No") - 0.15); add("whoosh", T("10", "Por") - 0.1);
    add("lock", T("10", "cuenta,") - 0.25); add("pop", T("10", "WhatsApp.") - 0.35); add("click", T("10", "pulsar"));
    add("impacto", T("10", "quieres") - 0.3);
    add("brillo", ESC["11"].t0 + 0.5);
    return L;
  }
  // Portada (póster 1920×1080): logo, título y una vela verde golpeando la línea del TP.
  function portada() {
    const t = 14;
    M.fondo(t);
    M.copiarFondo();
    logo(170, 250, 120, 1, 0.8);
    marca(250, 274, 76, "left");
    tx("Así funciona", 120, 520, { size: 124, fam: "Space Grotesk", wt: 700 });
    runs([["Marketter", "grad", 700]], 120, 660, { size: 140, fam: "Space Grotesk" });
    tx("La estrategia está clara.", 124, 760, { size: 38, wt: 600, color: C.tx2 });
    tx("La disciplina la pone el bot.", 124, 812, { size: 38, wt: 600, color: C.tx2 });
    // Panel del gráfico
    const px = 1050, py = 150, pw = 760, ph = 780;
    cristal(px, py, pw, ph, 30, { fill: "rgba(8,13,24,0.78)", sombra: 70 });
    const Y = (p) => py + 190 + (103.2 - p) * 150;
    const lin = [[100, "Entrada", C.v], [101, "TP1", C.g], [102, "TP2", C.g], [103, "TP3", C.g]];
    for (const [p, l, col] of lin) {
      const hit = p === 102, done = p < 102 && p > 100;
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = hit ? 5 : 2; ctx.globalAlpha *= hit ? 1 : 0.6;
      if (hit) { ctx.shadowColor = col; ctx.shadowBlur = 34; }
      ctx.setLineDash(l === "Entrada" || hit || done ? [] : [12, 9]);
      ctx.beginPath(); ctx.moveTo(px + 30, Y(p)); ctx.lineTo(px + pw - 236, Y(p)); ctx.stroke();
      ctx.restore();
      const lx = px + pw - 222, lw = 196, lh = 46;
      pill(lx, Y(p) - lh / 2, lw, lh, { fill: hit || done ? col : "rgba(4,7,13,0.8)", stroke: col, lw: 2, glow: hit ? col : null, glowB: 30 });
      tx(l, lx + 16, Y(p) + 9, { size: 23, wt: 800, color: hit || done ? "#04070d" : col });
      tx(hit ? "+$1,50" : done ? "+$0,50" : String(p), lx + lw - 14, Y(p) + 9, { size: 23, wt: 800, color: hit || done ? "#04070d" : col, align: "right" });
    }
    const velas = [[99.7, 99.95, 100.1, 99.55], [99.95, 100.35, 100.5, 99.85], [100.35, 100.2, 100.6, 100.05], [100.2, 100.8, 100.95, 100.1],
      [100.8, 101.2, 101.35, 100.7], [101.2, 100.95, 101.3, 100.8], [100.95, 101.45, 101.55, 100.85], [101.45, 101.3, 101.6, 101.15], [101.3, 102.25, 102.35, 101.2]];
    const cw = 54;
    velas.forEach(([o, c, h, l], i) => {
      const x = px + 56 + i * cw;
      const col = c >= o ? C.g : C.r;
      const big = i === velas.length - 1;
      ctx.save();
      if (big) { ctx.shadowColor = C.g; ctx.shadowBlur = 30; }
      ctx.strokeStyle = col; ctx.lineWidth = big ? 5 : 3;
      ctx.beginPath(); ctx.moveTo(x, Y(h)); ctx.lineTo(x, Y(l)); ctx.stroke();
      ctx.fillStyle = col;
      rr(x - (big ? 19 : 15), Y(Math.max(o, c)), big ? 38 : 30, Math.max(4, Y(Math.min(o, c)) - Y(Math.max(o, c))), 5); ctx.fill();
      ctx.restore();
    });
    const hx = px + 56 + (velas.length - 1) * cw, hy = Y(102);
    ctx.save();
    for (const [r, a] of [[34, 0.9], [64, 0.45], [96, 0.2]]) { ctx.globalAlpha = a; ctx.strokeStyle = C.g; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    coin(hx - 40, hy - 230, 34, C.g, "+$1,50");
    tx("Ejemplo · LONG a 100", px + 34, py + 62, { size: 28, wt: 700, fam: "Space Grotesk" });
    M.delante(t);
  }
  window.ESCENAS = { pintar, sonidos, portada };
})();
