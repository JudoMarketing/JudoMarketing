// Base del dibujo: lienzo, colores, tiempos de la voz, utilidades, textos,
// iconos, logo, fondo con profundidad y tarjetas de cristal.
// Todo se dibuja en un solo lienzo 2D desde el segundo t (determinista):
// HyperFrames pide el cuadro con «hf-seek» y se pinta ese instante.
(() => {
  const D = window.DATOS;
  const ESC = {};
  D.escenas.forEach((e) => (ESC[e.n] = e));
  const cv = document.getElementById("gl");
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, V = H > W;

  const C = {
    bg: "#04070d", g: "#4ade80", t: "#22d3a6", r: "#f87171", c: "#38bdf8", v: "#a78bfa",
    tx: "#eaf0f8", tx2: "#a9b4c7", neon: "#39ff14", brain0: "#7dd3fc", brain1: "#a78bfa",
  };

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    lin: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    sine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  };
  const seg = (t, a, b, e = E.out) => e(clamp((t - a) / (b - a)));
  // Sube y baja: 0 antes de a, 1 entre a+fi y b-fo, 0 después de b.
  const env = (t, a, b, fi = 0.4, fo = 0.4) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b, E.in));
  const flash = (t, a, d = 0.7) => (t < a ? 0 : Math.max(0, 1 - (t - a) / d));

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s += 0x6d2b79f5;
      let x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const NF2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const NF0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
  const MENOS = "−";
  function money(v, dec = 2, sign = false) {
    const s = v < -1e-9 ? MENOS : sign ? "+" : "";
    return s + "$" + (dec ? NF2.format(Math.abs(v)) : NF0.format(Math.abs(v)));
  }

  // Tiempo absoluto de una palabra del guion de la escena n.
  const nrm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  function T(n, w, occ = 0, fin = false) {
    const q = nrm(w);
    let k = 0;
    for (const p of ESC[n].palabras) {
      if (nrm(p[0]) === q) {
        if (k === occ) return fin ? p[2] : p[1];
        k++;
      }
    }
    console.warn("palabra no encontrada", n, w, occ);
    return ESC[n].voz;
  }

  // ---------- Formas y textos ----------
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  const font = (size, fam = "Inter", wt = 600) => `${wt} ${size}px "${fam}"`;
  function tw(s, size, fam = "Inter", wt = 600, ls = 0) {
    ctx.font = font(size, fam, wt);
    ctx.letterSpacing = ls + "px";
    const w = ctx.measureText(s).width;
    ctx.letterSpacing = "0px";
    return w;
  }
  function tx(s, x, y, o = {}) {
    ctx.save();
    ctx.font = font(o.size || 36, o.fam || "Inter", o.wt || 600);
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.base || "alphabetic";
    ctx.letterSpacing = (o.ls || 0) + "px";
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.fillStyle = o.color || C.tx;
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowB || 18; }
    ctx.fillText(s, x, y);
    if (o.strike) {
      const w = ctx.measureText(s).width;
      const x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
      ctx.shadowBlur = 0;
      ctx.fillRect(x0 - 4, y - (o.size || 36) * 0.32, w + 8, Math.max(2, (o.size || 36) * 0.07));
    }
    ctx.restore();
  }
  // Varias piezas de texto en una línea, cada una con su color: [[texto, color, wt?], ...]
  function runs(parts, x, y, o = {}) {
    const size = o.size || 36, fam = o.fam || "Inter";
    const ws = parts.map((p) => tw(p[0], size, fam, p[2] || o.wt || 600, o.ls || 0));
    const total = ws.reduce((a, b) => a + b, 0);
    let cx = o.align === "center" ? x - total / 2 : o.align === "right" ? x - total : x;
    parts.forEach((p, i) => {
      const color = p[1] === "grad" ? grad(cx, cx + ws[i]) : p[1];
      tx(p[0], cx, y, { ...o, align: "left", color, wt: p[2] || o.wt || 600 });
      cx += ws[i];
    });
    return total;
  }
  function grad(x0, x1) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, C.g);
    g.addColorStop(0.45, C.t);
    g.addColorStop(0.75, C.c);
    g.addColorStop(1, C.v);
    return g;
  }
  function wrap(s, maxW, size, fam = "Inter", wt = 600) {
    const words = s.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (tw(test, size, fam, wt) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    // Sin palabra sola en la última línea.
    if (lines.length > 1 && !lines[lines.length - 1].includes(" ")) {
      const prev = lines[lines.length - 2].split(" ");
      if (prev.length > 2) { lines[lines.length - 1] = prev.pop() + " " + lines[lines.length - 1]; lines[lines.length - 2] = prev.join(" "); }
    }
    return lines;
  }
  function pill(x, y, w, h, o = {}) {
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    rr(x, y, w, h, o.r ?? h / 2);
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowB || 24; }
    ctx.fillStyle = o.fill || "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.shadowBlur = 0;
    if (o.stroke) { ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.stroke; ctx.stroke(); }
    ctx.restore();
  }
  function gradBtn(x, y, w, h, r) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, C.g);
    g.addColorStop(1, C.t);
    return g;
  }

  // ---------- Iconos ----------
  function check(x, y, s, color = C.g, lw) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw || s * 0.16; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x - s * 0.36, y + s * 0.02); ctx.lineTo(x - s * 0.1, y + s * 0.28); ctx.lineTo(x + s * 0.4, y - s * 0.28); ctx.stroke();
    ctx.restore();
  }
  function cross(x, y, s, color = C.r, lw) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw || s * 0.16; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.3); ctx.lineTo(x + s * 0.3, y + s * 0.3);
    ctx.moveTo(x + s * 0.3, y - s * 0.3); ctx.lineTo(x - s * 0.3, y + s * 0.3); ctx.stroke();
    ctx.restore();
  }
  function lock(x, y, s, color = C.g, abierto = 0) {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.11; ctx.lineCap = "round";
    ctx.beginPath();
    const lift = abierto * s * 0.22;
    ctx.arc(x, y - s * 0.12 - lift, s * 0.26, Math.PI, 0);
    ctx.lineTo(x + s * 0.26, y + s * 0.02 - lift * (1 - abierto));
    ctx.moveTo(x - s * 0.26, y - s * 0.12 - lift);
    ctx.lineTo(x - s * 0.26, y + s * 0.02);
    ctx.stroke();
    rr(x - s * 0.4, y, s * 0.8, s * 0.6, s * 0.12);
    ctx.fill();
    ctx.fillStyle = "rgba(4,7,13,0.85)";
    ctx.beginPath(); ctx.arc(x, y + s * 0.26, s * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - s * 0.03, y + s * 0.28, s * 0.06, s * 0.16);
    ctx.restore();
  }
  function shield(x, y, s, color = C.r, label = "") {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.5);
    ctx.bezierCurveTo(x + s * 0.25, y - s * 0.38, x + s * 0.42, y - s * 0.38, x + s * 0.45, y - s * 0.36);
    ctx.bezierCurveTo(x + s * 0.47, y + s * 0.1, x + s * 0.3, y + s * 0.38, x, y + s * 0.52);
    ctx.bezierCurveTo(x - s * 0.3, y + s * 0.38, x - s * 0.47, y + s * 0.1, x - s * 0.45, y - s * 0.36);
    ctx.bezierCurveTo(x - s * 0.42, y - s * 0.38, x - s * 0.25, y - s * 0.38, x, y - s * 0.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(248,113,113,0.16)";
    ctx.fill();
    ctx.lineWidth = s * 0.07; ctx.strokeStyle = color; ctx.stroke();
    if (label) tx(label, x, y + s * 0.13, { size: s * 0.34, wt: 800, color, align: "center" });
    ctx.restore();
  }
  function linkIcon(x, y, s, color = C.c) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = s * 0.12; ctx.lineCap = "round";
    ctx.translate(x, y); ctx.rotate(-Math.PI / 4);
    rr(-s * 0.55, -s * 0.18, s * 0.6, s * 0.36, s * 0.18); ctx.stroke();
    rr(-s * 0.05, -s * 0.18, s * 0.6, s * 0.36, s * 0.18); ctx.stroke();
    ctx.restore();
  }
  function clockIcon(x, y, s, color = C.c) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = s * 0.1; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.25); ctx.lineTo(x, y); ctx.lineTo(x + s * 0.18, y + s * 0.12); ctx.stroke();
    ctx.restore();
  }
  function liveDot(x, y, s, t, color = C.g) {
    const k = (Math.sin(t * 4) + 1) / 2;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha *= 0.25 + 0.25 * k;
    ctx.beginPath(); ctx.arc(x, y, s * (0.9 + 0.5 * k), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha /= 0.25 + 0.25 * k;
    ctx.shadowColor = color; ctx.shadowBlur = s * 1.5;
    ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function miniVelas(x, y, s, alpha = 1) {
    // Icono genérico de plataforma: tres velas.
    ctx.save();
    ctx.globalAlpha *= alpha;
    const dat = [[0.18, 0.62, 0.3, 0.52, C.r], [0.5, 0.2, 0.06, 0.62, C.g], [0.82, 0.05, -0.05, 0.4, C.g]];
    for (const [px, top, wt, h, col] of dat) {
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.moveTo(x + px * s, y + (top - 0.08) * s); ctx.lineTo(x + px * s, y + (top + h + 0.1) * s); ctx.stroke();
      rr(x + (px - 0.1) * s, y + top * s, s * 0.2, h * s, s * 0.05); ctx.fill();
    }
    ctx.restore();
  }
  function coin(x, y, r, color, label) {
    ctx.save();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    if (color === C.r) { g.addColorStop(0, "#ffb4b4"); g.addColorStop(1, "#d14a4a"); }
    else { g.addColorStop(0, "#c8ffd9"); g.addColorStop(0.6, C.g); g.addColorStop(1, "#16a36c"); }
    ctx.shadowColor = color; ctx.shadowBlur = r * 1.4;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = r * 0.12; ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    tx("$", x, y + r * 0.36, { size: r * 1.05, wt: 800, color: "rgba(4,7,13,0.8)", align: "center" });
    ctx.restore();
    if (label) {
      const s = r * 0.95, w = tw(label, s, "Inter", 800) + s * 0.9;
      pill(x + r * 1.2, y - s * 0.75, w, s * 1.5, { fill: "rgba(4,7,13,0.82)", stroke: color, lw: 2 });
      tx(label, x + r * 1.2 + w / 2, y + s * 0.36, { size: s, wt: 800, color, align: "center" });
    }
  }
  // Dedo que pulsa (estilizado): una cápsula con uña, entrando desde abajo.
  function dedo(x, y, s, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(-0.18);
    const g = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0);
    g.addColorStop(0, "#c98b64"); g.addColorStop(0.5, "#f0c19d"); g.addColorStop(1, "#c98b64");
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = s * 0.5; ctx.shadowOffsetY = s * 0.15;
    ctx.fillStyle = g;
    rr(-s * 0.3, 0, s * 0.6, s * 3.2, s * 0.3); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = "rgba(255,235,220,0.75)";
    rr(-s * 0.2, s * 0.1, s * 0.4, s * 0.48, s * 0.18); ctx.fill();
    ctx.restore();
  }
  function ripple(x, y, k, color = C.g) {
    if (k <= 0 || k >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - k;
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 14 + k * 70, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ---------- Logo (trazos del SVG oficial) ----------
  const LOGO_CEREBRO = [
    "M32 9.6C29 7.3 24.6 7 21.6 9 18 7.6 13.6 9.4 12.4 13.2 8.8 14.4 7 18.4 8.2 22 5.6 24.6 5.4 29 7.8 31.8 6.2 35.4 7.6 39.8 11 41.6 11.4 45.4 15 48.4 18.8 47.8 21 51 25.4 52.2 28.8 50.4 30 51.4 31 51.8 32 51.8Z",
    "M21.6 9c1.1 2.8.1 5.4-2.3 6.8", "M12.4 13.2c2.4.4 4.4 2 5.2 4.4", "M8.2 22c2.4 1 5 .6 6.8-1", "M32 19.6c-3.6-.2-6.4 1.6-7.4 4.6",
    "M7.8 31.8c2.8-1.2 6-.8 8.2 1.2", "M32 30.6c-3.4 0-6.2 2.2-7 5.4", "M11 41.6c2.4-1.6 5.4-1.8 7.8-.4", "M18.8 47.8c.6-2.4 2.4-4.2 4.8-4.8",
  ].map((d) => new Path2D(d));
  const LOGO_VELAS = [
    [38.5, 33, 52, 35.6, 36.5, 10.5, C.r],
    [47, 21, 44, 44.1, 25, 14, C.g],
    [55.5, 9, 34, 52.6, 12.5, 15.5, C.g],
  ];
  function logo(cx, cy, size, k = 1, glow = 0) {
    const s = size / 64;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(s, s);
    const g = ctx.createLinearGradient(6, 8, 32, 54);
    g.addColorStop(0, C.brain0); g.addColorStop(1, C.brain1);
    ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (glow) { ctx.shadowColor = "rgba(125,211,252," + 0.8 * glow + ")"; ctx.shadowBlur = 14 * glow; }
    const kc = clamp(k / 0.7);
    ctx.setLineDash([140 * kc, 400]);
    LOGO_CEREBRO.forEach((p, i) => { if (i === 0 || kc > 0.35 + i * 0.07) ctx.stroke(p); });
    ctx.setLineDash([]);
    LOGO_VELAS.forEach(([lx, ly0, ly1, bx, by, bh, col], i) => {
      const kv = E.back(clamp((k - 0.35 - i * 0.12) / 0.35));
      if (kv <= 0) return;
      const base = by + bh;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.8;
      if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 10 * glow; }
      ctx.beginPath(); ctx.moveTo(lx, lerp(base, ly0, kv)); ctx.lineTo(lx, lerp(base, ly1, Math.min(1, kv))); ctx.stroke();
      rr(bx, lerp(base, by, kv), 5.8, Math.max(0.1, bh * kv), 1.4); ctx.fill();
    });
    ctx.restore();
  }
  // «Marketter» con «ter» en verde y el lema debajo.
  function marca(x, y, size, align = "left", alpha = 1, lema = true) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    runs([["Market", C.tx, 600], ["ter", C.g, 600]], x, y, { size, fam: "Space Grotesk", align });
    if (lema) tx("Market Better", align === "left" ? x + 3 : x, y + size * 0.62, { size: size * 0.3, wt: 500, color: C.tx2, align, ls: size * 0.06 });
    ctx.restore();
  }

  // ---------- Fondo con profundidad ----------
  function sprite(size, painter) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    painter(c.getContext("2d"), size);
    return c;
  }
  const glowSpr = {};
  for (const [k, col] of Object.entries({ g: [74, 222, 128], v: [167, 139, 250], c: [56, 189, 248], t: [34, 211, 166] })) {
    glowSpr[k] = sprite(256, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.35, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    });
  }
  const bokehSpr = {};
  for (const [k, col] of Object.entries({ g: [74, 222, 128], v: [167, 139, 250], c: [125, 211, 252] })) {
    bokehSpr[k] = sprite(96, (g, s) => {
      g.filter = "blur(7px)";
      g.fillStyle = `rgba(${col},0.9)`;
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.28, 0, Math.PI * 2); g.fill();
    });
  }
  // Paneles de cristal lejanos, desenfocados (profundidad).
  const panelSpr = sprite(420, (g, s) => {
    g.filter = "blur(5px)";
    g.fillStyle = "rgba(120,160,220,0.06)";
    g.strokeStyle = "rgba(180,210,255,0.16)";
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(40, 90, s - 80, s - 180, 28); g.fill(); g.stroke();
    g.fillStyle = "rgba(180,210,255,0.10)";
    g.fillRect(80, 140, 160, 14); g.fillRect(80, 172, 240, 10);
    g.fillStyle = "rgba(74,222,128,0.20)";
    g.fillRect(80, 220, 260, 60);
  });
  const ruido = sprite(256, (g, s) => {
    const im = g.createImageData(s, s);
    const r = rng(7);
    for (let i = 0; i < s * s; i++) { const v = r() * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  });

  const R = rng(42);
  const NODOS = [];
  const nN = V ? 70 : 90;
  for (let i = 0; i < nN; i++) {
    const z = 0.35 + R() * 0.65;
    NODOS.push({ x: (R() * 1.3 - 0.15) * W, y: (R() * 0.85 - 0.08) * H, z, ph: R() * 6.28, sp: 0.15 + R() * 0.3 });
  }
  const ARISTAS = [];
  const lim = (V ? 0.24 : 0.16) * Math.max(W, H);
  NODOS.forEach((a, i) => {
    const cerca = NODOS.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)]).filter(([j, d]) => j > i && d < lim).sort((p, q) => p[1] - q[1]).slice(0, 3);
    cerca.forEach(([j]) => ARISTAS.push([i, j, R()]));
  });
  const BOKEH = [];
  for (let i = 0; i < 22; i++) BOKEH.push({ x: R() * W, y: R() * H, s: 30 + R() * 90, k: ["g", "v", "c"][i % 3], sp: 6 + R() * 14, ph: R() * 6.28, a: 0.08 + R() * 0.16, z: 1.2 + R() * 0.8 });
  const PANELES = [];
  for (let i = 0; i < 5; i++) PANELES.push({ x: R(), y: R(), s: 0.6 + R() * 0.7, z: 0.3 + R() * 0.5, ph: R() * 6.28, rot: (R() - 0.5) * 0.25 });

  function camara(t) {
    return { x: Math.sin(t * 0.07) * 40 + Math.sin(t * 0.023) * 30, y: Math.cos(t * 0.05) * 18 };
  }
  function nodoPos(n, t, cam) {
    return [n.x + Math.sin(t * n.sp * 0.4 + n.ph) * 14 - cam.x * n.z * 0.5, n.y + Math.cos(t * n.sp * 0.3 + n.ph) * 10 - cam.y * n.z * 0.5];
  }

  function fondo(t) {
    const cam = camara(t);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    // Brillos volumétricos que respiran.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glows = [
      ["g", 0.78, 0.30, 1.05, 0.10, 0.0],
      ["v", 0.18, 0.62, 1.1, 0.11, 2.1],
      ["c", 0.5, 0.95, 0.9, 0.06, 4.2],
      ["t", 0.9, 0.85, 0.7, 0.05, 1.3],
    ];
    for (const [k, gx, gy, gs, ga, ph] of glows) {
      const br = 0.75 + 0.25 * Math.sin(t * 0.35 + ph);
      const s = gs * Math.max(W, H);
      ctx.globalAlpha = ga * br;
      ctx.drawImage(glowSpr[k], gx * W - s / 2 - cam.x * 0.2, gy * H - s / 2 - cam.y * 0.2, s, s);
    }
    ctx.restore();
    // Red neuronal lejana (puntos y líneas), con señales que viajan.
    ctx.save();
    ctx.lineWidth = 1;
    for (const [i, j, r] of ARISTAS) {
      const a = NODOS[i], b = NODOS[j];
      const [ax, ay] = nodoPos(a, t, cam), [bx, by] = nodoPos(b, t, cam);
      const z = (a.z + b.z) / 2;
      ctx.strokeStyle = r < 0.5 ? `rgba(125,211,252,${0.07 + 0.1 * z})` : `rgba(167,139,250,${0.06 + 0.09 * z})`;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (r > 0.82) {
        const k = (t * (0.18 + r * 0.2) + r * 7) % 1;
        ctx.fillStyle = `rgba(190,235,255,${0.55 * z})`;
        ctx.beginPath(); ctx.arc(lerp(ax, bx, k), lerp(ay, by, k), 1.8 + z, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const n of NODOS) {
      const [x, y] = nodoPos(n, t, cam);
      const b = 0.5 + 0.5 * Math.sin(t * 1.3 + n.ph);
      ctx.fillStyle = `rgba(200,230,255,${(0.25 + 0.4 * b) * n.z})`;
      ctx.beginPath(); ctx.arc(x, y, 1.2 + 2.2 * n.z, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Paneles de cristal lejanos.
    ctx.save();
    for (const p of PANELES) {
      const s = p.s * (V ? 380 : 420);
      const x = p.x * W - s / 2 - cam.x * p.z * 0.8 + Math.sin(t * 0.15 + p.ph) * 20;
      const y = p.y * H - s / 2 - cam.y * p.z * 0.8 + Math.cos(t * 0.12 + p.ph) * 16;
      ctx.globalAlpha = 0.5 * p.z;
      ctx.setTransform(1, 0, 0, 1, x + s / 2, y + s / 2);
      ctx.rotate(p.rot);
      ctx.drawImage(panelSpr, -s / 2, -s / 2, s, s);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    // Suelo de cuadrícula en perspectiva que se pierde en el horizonte.
    const hy = V ? H * 0.7 : H * 0.64;
    const vx = W / 2 - cam.x * 0.3;
    ctx.save();
    const fade = ctx.createLinearGradient(0, hy, 0, H);
    fade.addColorStop(0, "rgba(34,211,166,0)");
    fade.addColorStop(0.2, "rgba(34,211,166,0.16)");
    fade.addColorStop(1, "rgba(56,189,248,0.34)");
    ctx.strokeStyle = fade;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const nV = 26;
    for (let i = -nV; i <= nV; i++) {
      const bx = vx + i * (W / 9);
      ctx.moveTo(vx + i * 6, hy);
      ctx.lineTo(bx + (bx - vx) * 1.6, H + 40);
    }
    const off = (t * 0.35) % 1;
    for (let k = 0; k < 26; k++) {
      const z = 26 - k - off;
      if (z <= 0.2) continue;
      const y = hy + (H - hy) * (1.4 / z);
      if (y > H + 10) continue;
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();
    // Niebla en el horizonte y luz verde sobre el suelo.
    const fog = ctx.createLinearGradient(0, hy - 120, 0, hy + 160);
    fog.addColorStop(0, "rgba(4,7,13,0)"); fog.addColorStop(0.45, "rgba(4,7,13,0.85)"); fog.addColorStop(1, "rgba(4,7,13,0)");
    ctx.fillStyle = fog; ctx.fillRect(0, hy - 120, W, 280);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.05;
    const s = W * 0.9;
    ctx.drawImage(glowSpr.t, vx - s / 2, H - s * 0.35, s, s * 0.7);
    ctx.restore();
  }
  // Partículas desenfocadas delante (se pintan encima de todo).
  function delante(t) {
    const cam = camara(t);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of BOKEH) {
      const y = ((b.y - t * b.sp) % (H + 200) + H + 200) % (H + 200) - 100;
      const x = b.x + Math.sin(t * 0.3 + b.ph) * 30 - cam.x * b.z;
      ctx.globalAlpha = b.a * (0.6 + 0.4 * Math.sin(t * 0.5 + b.ph));
      ctx.drawImage(bokehSpr[b.k], x - b.s / 2, y - b.s / 2, b.s, b.s);
    }
    ctx.restore();
    // Viñeta y grano muy suave.
    ctx.save();
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // ---------- Cristal ----------
  // Copia pequeña del fondo para el desenfoque detrás de cada tarjeta.
  const chico = document.createElement("canvas");
  chico.width = Math.round(W / 10);
  chico.height = Math.round(H / 10);
  const cctx = chico.getContext("2d");
  function copiarFondo() {
    cctx.imageSmoothingQuality = "low";
    cctx.drawImage(cv, 0, 0, chico.width, chico.height);
  }
  function cristal(x, y, w, h, r = 24, o = {}) {
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    // Sombra
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = o.sombra ?? 50;
    ctx.shadowOffsetY = (o.sombra ?? 50) * 0.4;
    rr(x, y, w, h, r);
    ctx.fillStyle = "rgba(4,7,13,0.9)";
    ctx.fill();
    ctx.restore();
    // Fondo desenfocado + tinte oscuro
    ctx.save();
    rr(x, y, w, h, r);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(chico, 0, 0, chico.width, chico.height, 0, 0, W, H);
    ctx.fillStyle = o.fill || "rgba(13,19,32,0.66)";
    ctx.fillRect(x, y, w, h);
    const sh = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
    sh.addColorStop(0, "rgba(255,255,255,0.08)"); sh.addColorStop(0.45, "rgba(255,255,255,0.015)"); sh.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sh; ctx.fillRect(x, y, w, h);
    if (o.tinte) {
      const tg = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.9);
      tg.addColorStop(0, o.tinte); tg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = tg; ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    // Borde
    rr(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
    ctx.lineWidth = o.lw || 1.5;
    if (o.borde) {
      ctx.strokeStyle = o.borde;
      if (o.brillo) { ctx.shadowColor = o.borde; ctx.shadowBlur = o.brillo; }
    } else {
      const bg = ctx.createLinearGradient(x, y, x + w, y + h);
      bg.addColorStop(0, "rgba(255,255,255,0.22)"); bg.addColorStop(0.5, "rgba(255,255,255,0.07)"); bg.addColorStop(1, "rgba(255,255,255,0.14)");
      ctx.strokeStyle = bg;
    }
    ctx.stroke();
    ctx.restore();
  }
  // Etiqueta superior de cada escena: punto verde y mayúsculas, como en la web.
  function ceja(s, x, y, alpha = 1) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    liveDot(x + 8, y - 9, 7, 0, C.g);
    // En la vertical la etiqueta no puede llegar a la tarjeta «Tu cuenta» (x 560).
    const max = V ? 560 - 30 - (x + 26) : 1300;
    let size = V ? 26 : 24;
    while (size > 16 && tw(s.toUpperCase(), size, "Inter", 700, 2.5) > max) size -= 1;
    tx(s.toUpperCase(), x + 26, y, { size, wt: 700, color: C.g, ls: 2.5 });
    ctx.restore();
  }

  window.MK = {
    D, ESC, cv, ctx, W, H, V, C, clamp, lerp, E, seg, env, flash, rng, money, MENOS, NF2, T,
    rr, font, tw, tx, runs, grad, wrap, pill, gradBtn, check, cross, lock, shield, linkIcon, clockIcon, liveDot,
    miniVelas, coin, dedo, ripple, logo, marca, fondo, delante, copiarFondo, cristal, ceja, camara,
  };
})();
