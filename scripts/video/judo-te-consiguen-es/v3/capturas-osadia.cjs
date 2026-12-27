// Osadía: espera a que el bolso quede a la vista y el buscador se pinte.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 816 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-VE' });
  await Promise.all([['https://osadia-judomarketing.vercel.app/', 'osadia-inicio'], ['https://osadia-judomarketing.vercel.app/p/bolso-tote-de-cuero-sintetico', 'osadia-bolso']].map(async ([u, n]) => {
    const o = await c.newPage(); await o.goto(u, { waitUntil: 'load', timeout: 30000 }).catch(() => {}); await o.waitForTimeout(3000); await o.addStyleTag({ content: 'a[href*="wa.me"],a[href*="whatsapp"]{visibility:hidden!important}' });
    for (let i = 0; i < 40; i++) {
      const x = await o.evaluate(() => { const e = [...document.querySelectorAll('a')].map((a) => [a.innerText, a.getBoundingClientRect()]).filter(([t, q]) => /Bolso tote/.test(t) && q.x > -200 && q.x < 420).map(([, q]) => q.x + q.width / 2)[0]; const h = [...document.querySelectorAll('header form, form')][0]; return [e, h && h.innerText, !!document.querySelector('input[placeholder*="Buscar"]')]; });
      if (n === 'osadia-bolso' || (x[0] > 270 && x[0] < 325)) { await o.screenshot({ path: `img/${n}.png` }); const s = await o.evaluate(() => { const q = document.querySelector('form button'); return q && getComputedStyle(q).opacity; }); console.log(n, x, s); break; }
      await o.waitForTimeout(400);
    }
  })); await b.close();
})();
