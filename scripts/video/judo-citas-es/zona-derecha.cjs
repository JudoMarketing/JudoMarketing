// Zona derecha de la app: nada legible termina más allá de x 920 (v10). Con un servidor de hf/ que acepte Range (npx http-server -p 8790 -c-1).
// Recorre el video cada 0.1 s (seek del timeline), toma cada nodo de texto visible (opacidad efectiva > 0.05,
// recortado por los antepasados con overflow) y mide el borde derecho de su caja de texto. También el marco
// del teléfono (#tel) y la pantalla (#sitio). No mira los 0.5 s de cada empuje (todo pasa de lado). Uso: node zona-derecha.cjs [puerto] [limite]
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || '8790', LIM = parseFloat(process.argv[3] || '920');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(300);
  const r = await p.evaluate((LIM) => {
    const tl = window.__timelines.main, out = {};
    const opEf = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= parseFloat(cs.opacity); } return o; };
    const clip = (el, rc) => { let { left, right, top, bottom } = rc; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflow !== 'visible' || cs.overflowX !== 'visible') { const q = e.getBoundingClientRect(); left = Math.max(left, q.left); right = Math.min(right, q.right); top = Math.max(top, q.top); bottom = Math.min(bottom, q.bottom); } } return { left, right, top, bottom }; };
    const add = (k, t, x) => { if (!out[k]) out[k] = { ts: [], x }; if (out[k].ts[out[k].ts.length - 1] !== t) out[k].ts.push(t); out[k].x = Math.max(out[k].x, x); };
    for (let f = 0; f <= window.EV.dur * 10; f++) {
      const t = f / 10;
      if ((window.CORTES_X || []).some((c) => t >= c - 0.05 && t <= c + 0.5)) continue;   // durante un empuje todo pasa de lado
      tl.seek(t, false);
      const w = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement; if (opEf(el) < 0.05) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const rc of rg.getClientRects()) {
          const c = clip(el, rc);
          if (c.right - c.left < 4 || c.bottom - c.top < 4 || c.bottom < 0 || c.top > 1920 || c.left > 1080) continue;
          if (c.right > LIM) add(n.textContent.trim().slice(0, 40), t, Math.round(c.right));
        }
      }
      for (const id of ['tel', 'sitio']) { const e = document.getElementById(id); if (opEf(e) > 0.05) { const q = e.getBoundingClientRect(); if (q.right > LIM && q.left < 1080) add('#' + id, t, Math.round(q.right)); } }
    }
    return out;
  }, LIM);
  const ks = Object.keys(r);
  console.log(`más allá de x ${LIM}:`, ks.length);
  for (const k of ks) { const ts = r[k].ts; console.log(`  ${ts[0].toFixed(1)}-${ts[ts.length - 1].toFixed(1)} (${ts.length} muestras)  x ${r[k].x}  «${k}»`); }
  await b.close();
  process.exitCode = ks.length ? 1 : 0;
})();
