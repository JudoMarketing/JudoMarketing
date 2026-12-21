// Recorre el video cuadro por cuadro (30 fps) y cuenta subtítulos dobles y cuadros
// vacíos en los cambios de una misma frase. Los dos tienen que dar 0.
// Copiado de delivery-rush-clientes-es. Uso: con un servidor de hf/ en <puerto>,
//   node revisar-subs.cjs [puerto]   (8790 por defecto)
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || '8790';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const tl = window.__timelines.main; const caps = [...document.querySelectorAll('#caps .cap')];
    const out = { vacios: [], dobles: [], vacio_texto: [] };
    for (let f = 0; f <= window.EV.dur * 30; f++) {
      const t = f / 30; tl.seek(t, false);
      const vis = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.02);
      const llenos = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.98);
      if (vis.length > 1) out.dobles.push(t.toFixed(2));
      if (vis.some(c => !c.textContent.trim())) out.vacio_texto.push(t.toFixed(2));
      const habla = (window.SUBS || []).some((s, i, a) => a[i + 1] && a[i + 1].clip === s.clip && Math.abs(t - a[i + 1].t0) < 0.12 && !window.CORTES_X.some(c => Math.abs(c - t) < 0.4));
      if (habla && llenos.length === 0) out.vacios.push(t.toFixed(2));
    }
    return out;
  });
  console.log('dobles', r.dobles.length, r.dobles.slice(0, 20).join(' '));
  console.log('vacios', r.vacios.length, r.vacios.join(' '));
  console.log('sin texto', r.vacio_texto.length);
  await b.close();
})();
