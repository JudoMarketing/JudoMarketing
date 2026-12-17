const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://localhost:8790/index.html?solo=none'); await p.waitForTimeout(2500);
  for (const t of [3.5, 11.9, 27.2, 29.5, 2.9, 18.15]) {
    const r = await p.evaluate((t) => {
      window.__timelines.main.seek(t, false);
      const vis = (sel) => [...document.querySelectorAll(sel)].filter(e => parseFloat(getComputedStyle(e).opacity) > 0.05);
      const hl = vis('.hl').map(e => Math.round(e.getBoundingClientRect().bottom));
      const cap = vis('.cap').map(e => { const r = e.querySelector('.pl').getClientRects(); return [e.textContent, [...r].map(x => Math.round(x.top) + '-' + Math.round(x.bottom)).join(',')]; });
      return { t, hl, cap };
    }, t);
    console.log(JSON.stringify(r));
  }
  await p.evaluate(() => window.__timelines.main.seek(29.5, false));
  await p.screenshot({ path: process.argv[2], clip: { x: 0, y: 1300, width: 1080, height: 300 } });
  await b.close();
})();
