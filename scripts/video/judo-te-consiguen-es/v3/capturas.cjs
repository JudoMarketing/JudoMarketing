// Pantallas nítidas (390 x 816, x3) de las dos webs reales. Sin compras: solo se mira y se abre un producto.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const S = 'img/';
  const nueva = async () => (await b.newContext({ viewport: { width: 390, height: 816 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-VE' })).newPage();
  const sinWa = (p) => p.addStyleTag({ content: 'a[href*="wa.me"],a[href*="whatsapp"]{visibility:hidden!important}' });
  const ir = async (p, u) => { await p.goto(u, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {}); await p.waitForTimeout(3000); await sinWa(p); };
  const donde = async (p, re) => p.evaluate((r) => [...document.querySelectorAll('a,button')].filter((e) => new RegExp(r, 'i').test(e.innerText)).map((e) => { const q = e.getBoundingClientRect(); return [e.innerText.trim().slice(0, 24), Math.round(q.x + q.width / 2), Math.round(q.y + q.height / 2)]; }).filter((e) => e[2] > 0 && e[2] < 816), re);
  await Promise.all([(async () => {
    const p = await nueva(); await ir(p, 'https://pachypinchos.com/'); await ir(p, 'https://pachypinchos.com/menu'); await p.waitForFunction(() => [...document.images].slice(0, 6).every((i) => i.complete && i.naturalWidth), null, { timeout: 8000 }).catch(() => console.log('falta una foto')); await p.screenshot({ path: S + 'pachy-menu.png' }); console.log('menu', await donde(p, 'añadir'));
    await p.getByText('Escoger y añadir').first().click(); await p.waitForTimeout(2000); await p.screenshot({ path: S + 'pachy-pincho.png' }); console.log('pincho', await donde(p, 'añadir'));
  })(), (async () => {
    const o = await nueva(); await ir(o, 'https://osadia-judomarketing.vercel.app/'); await o.evaluate(() => { const c = [...document.querySelectorAll('a')].find((a) => /Bolso tote/.test(a.innerText)); let n = c.parentElement; while (n && n.scrollWidth <= n.clientWidth) n = n.parentElement; console.log(n && n.className); }); await o.screenshot({ path: S + 'osadia-inicio.png' }); console.log('inicio', await donde(o, 'bolso'));
    await ir(o, 'https://osadia-judomarketing.vercel.app/p/bolso-tote-de-cuero-sintetico'); await o.screenshot({ path: S + 'osadia-bolso.png' }); console.log('bolso', await donde(o, 'comprar|agregar'));
  })()]);
  await b.close();
})();
