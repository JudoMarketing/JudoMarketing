// Recorre el video cuadro por cuadro (30 fps) y cuenta subtítulos dobles y cuadros
// vacíos en los cambios de una misma frase. Los dos tienen que dar 0.
// Uso: con el servidor de hf/ en 8790, node revisar-subs.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://localhost:8790/index.html?solo=none'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    window.CORTES_X=[5.2,14.8,22.7,34.6,45.0,58.6,63.8,71.0,77.8]; const tl = window.__timelines.main; const caps = [...document.querySelectorAll('#caps .cap')];
    const out = { vacios: [], dobles: [] };
    for (let f = 0; f <= 98 * 30; f++) {
      const t = f / 30; tl.seek(t, false);
      const vis = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.02);
      const llenos = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.98);
      if (vis.length > 1) out.dobles.push(t.toFixed(2));
      const habla = (window.SUBS || []).some((s, i, a) => a[i + 1] && a[i + 1].clip === s.clip && Math.abs(t - a[i + 1].t0) < 0.12 && !window.CORTES_X.some(c => Math.abs(c - t) < 0.4));
      if (habla && llenos.length === 0) out.vacios.push(t.toFixed(2));
    }
    return out;
  });
  console.log('dobles', r.dobles.length, r.dobles.slice(0, 20).join(' '));
  console.log('vacios', r.vacios.length, r.vacios.join(' '));
  await b.close();
})();
