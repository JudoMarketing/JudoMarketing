// Graba la reserva real en el sitio de un cliente (Johan Moreno Tailoring) para la escena 3.
//
// v2 (21 dic): Junior pidió Johan Tailoring en vez de Athena Beauty. El deploy
// de Johan responde 503 (está fuera de servicio con su middleware de Vercel),
// así que se sirve el mismo sitio en local desde una COPIA de su repo (nunca
// el clon /home/user/johan-tailoring, que es de solo lectura):
//   cp -r /home/user/johan-tailoring <copia> && rm -rf <copia>/.git
//   cd <copia> && npm ci --ignore-scripts && npx vite build && npx vite preview --port 8812
// El middleware solo corre en Vercel; vite preview sirve el sitio tal cual.
//
// v3 (auditoría del 21 dic): la reserva se completa. En /appointment
// (BookingCalendar.jsx), en inglés: piezas «2» → el día 22 (martes, igual que
// la escena 4; el reloj del navegador se fija el lunes 21 de diciembre de 2026
// a las 10 PM) → la hora «11:00 AM» → nombre y teléfono ficticios →
// «Request this appointment» en «books» → «Request sent» con el resumen de
// Johan. La llamada a /api/lead se contesta aquí (nunca sale nada del
// navegador). La página queda quieta en cada toque (de 0.28 s antes a 0.3 s
// después), así el círculo del dedo no se despega.
//
// v4 (auditoría de la v3):
// - Sin «DEMO»: dirección creíble y ficticia (1200 Brickell Ave, Miami) y un
//   teléfono con central 0xx, que no existe en Estados Unidos. El teléfono se
//   escribe debajo del sello (no se lee).
// - El formulario va rápido: «books» llega 1.75 s después de «zero» (antes
//   había 2.24 s sin voz).
// - La grabación se ve más chica (940 px de ancho, x 70 a 1010, y 360 a 1392):
//   el texto del sitio queda entre x 99 y 981. El sello tapa y 712 a 992 (css 146 a 262):
//   nunca el encabezado «JOHAN MORENO TAILORING» (css 0 a 61) ni la tarjeta del
//   servicio elegido (sale de la vista antes de que el sello caiga encima).
//   El día 22 y el nombre quedan arriba del sello; la hora y el botón, abajo.
//
// Solo en la grabación (CSS inyectado): se esconde cualquier enlace a WhatsApp,
// las fechas largas y el mes (para que el anuncio no quede viejo), y en la
// página de enviado el título «Johan will text you» y su párrafo: el plan
// avisa por texto solo, y eso lo contradice.
//
//   node grabar-sitio.cjs http://127.0.0.1:8812/appointment <carpeta-de-cuadros>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 390, VH = 428, DSF = 3;           // 1170 x 1284 px
const LEFT = 70, TOP = 360, ESC = 940 / VW;  // dónde va el video en la composición (x 70 a 1010, y 360 a 1392; el texto, de x 99 a 981)
const PIEZAS = '2', DIA = 22, HORA = '11:00 AM';
const DATOS = { 'b-name': 'Carlos Rivera', 'b-phone': '(305) 019-4827', 'b-email': 'carlos@example.com', 'b-address': '1200 Brickell Ave, Miami' };

(async () => {
  const [url, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const dur = ev.c4 - ev.c3 + 0.6;            // sigue mientras empuja la escena 4
  const tBooks = ev.toque - ev.c3;            // «books»: el dedo toca «Request this appointment»
  // Toques (segundos de la escena) y tramos de scroll; nada se mueve de t-0.28 a t+0.3 de un toque.
  const T1 = 0.5, T2 = 1.4, T3 = 2.32;
  const NOMBRE = [3.02, 3.36], TEL = [3.38, 3.68], S5 = [3.72, tBooks - 0.28];
  const ENVIA = tBooks + 0.3;                 // el click de verdad (la página cambia con un fundido a blanco)
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'America/New_York', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-21T22:00:00-05:00'));
  await p.route('**/api/lead', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: `
    a[href*="wa.me"], a[href*="whatsapp"] { display: none !important; }
    .slots__head, .cal__month, .cal__month * { color: transparent !important; }
    .book__bar span:nth-of-type(2) { display: none !important; }
    .book__done h2, .book__done > p.lede, .book__done .recap > div:nth-child(4) { display: none !important; }
    input, textarea { caret-color: transparent !important; }
    html { scroll-behavior: auto !important; }
    #fx-fade { position: fixed; left: 0; right: 0; top: 61px; bottom: 0; background: #fff; opacity: 0; z-index: 99999; pointer-events: none; }` });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'fx-fade'; document.body.appendChild(d); });
  await p.waitForTimeout(1500);

  const doc = (sel, txt) => p.evaluate(([sel, txt]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim() === txt);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, top: r.top + scrollY, h: r.height };
  }, [sel, txt]);
  const hdr = await p.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);

  const cal = await doc('.cal');
  const Y0 = 80;                                   // «Choose your hour», el servicio y las piezas
  const Y2 = Math.round(cal.top - hdr + 20);       // el calendario entero
  let Y3 = null, Y4 = null, Y5 = null, Y6 = 60, footer = null;
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const tramos = () => {
    const k = [[0, Y0], [0.8, Y0], [1.1, Y2], [1.72, Y2]];
    if (Y3 !== null) k.push([2.02, Y3], [2.65, Y3]);
    if (Y4 !== null) k.push([2.98, Y4], [S5[0], Y4]);
    if (Y5 !== null) k.push([S5[1], Y5]);
    return k;
  };
  let enviado = false;
  const scrollEn = (t) => {
    if (enviado) return Y6;
    const ks = tramos();
    let y = ks[0][1];
    for (let i = 0; i < ks.length - 1; i++) {
      const [t0, y0] = ks[i], [t1, y1] = ks[i + 1];
      if (t >= t0) y = t >= t1 ? y1 : y0 + (y1 - y0) * ease((t - t0) / (t1 - t0));
    }
    return Math.round(y);
  };
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const toques = [];
  const marca = async (sel, txt, t) => {
    const at = await doc(sel, txt);
    toques.push({ t: +t.toFixed(3), x: Math.round(LEFT + at.x * ESC), y: Math.round(TOP + (at.y - scrollEn(t)) * ESC) });
  };
  const clic = (sel, txt) => p.evaluate(([sel, txt]) => [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim() === txt).click(), [sel, txt]);
  const escribe = (id, n) => p.evaluate(([id, v, n]) => { const e = document.getElementById(id); if (document.activeElement !== e) e.focus({ preventScroll: true }); e.value = v.slice(0, n); }, [id, DATOS[id], n]);

  const n = Math.round(dur * FPS);
  const hecho = {};
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    if (t >= T1 && !hecho.a) { hecho.a = 1; await marca('.chip', PIEZAS, T1); await clic('.chip', PIEZAS); await raf(); }
    if (t >= T2 && !hecho.b) {
      hecho.b = 1; await marca('.cal__day', String(DIA), T2); await clic('.cal__day', String(DIA)); await raf();
      const h = await doc('.slot', HORA);
      Y3 = Math.round(h.top - 278);                // la hora a 278 css de arriba (bajo el sello); el día 22, arriba
    }
    if (t >= T3 && !hecho.c) {
      hecho.c = 1; await marca('.slot', HORA, T3); await clic('.slot', HORA); await raf();
      const nm = await doc('#b-name');
      Y4 = Math.round(nm.top - 64);                // el nombre justo bajo el encabezado (arriba del sello), el teléfono debajo del sello
      const btn = await doc('button[type=submit]');
      footer = await doc('footer');
      Y5 = Math.min(Math.round(btn.y + 70 - VH), Math.round(footer.top - VH - 2));   // el botón, sin el pie negro
    }
    if (t >= NOMBRE[0] && t <= NOMBRE[1] + 0.04) {
      const u = Math.min(1, (t - NOMBRE[0]) / (NOMBRE[1] - NOMBRE[0]));
      await escribe('b-name', Math.round(u * DATOS['b-name'].length));
    }
    if (t >= TEL[0] && t <= TEL[1] + 0.04) {
      const u = Math.min(1, (t - TEL[0]) / (TEL[1] - TEL[0]));
      await escribe('b-phone', Math.round(u * DATOS['b-phone'].length));
    }
    if (t >= S5[0] - 0.02 && !hecho.e) {           // correo y dirección, llenos antes de que pasen por la pantalla
      hecho.e = 1;
      await p.evaluate((v) => { document.getElementById('b-email').value = v[0]; document.getElementById('b-address').value = v[1]; document.activeElement.blur(); }, [DATOS['b-email'], DATOS['b-address']]);
    }
    if (t >= tBooks && !hecho.f) { hecho.f = 1; await marca('button[type=submit]', null, tBooks); }
    if (t >= ENVIA && !hecho.g) {
      hecho.g = 1; await clic('button[type=submit]');
      await p.waitForSelector('.book__done'); enviado = true; await raf();
    }
    // Fundido a blanco de la página que cambia (0.2 s sube, 0.3 s baja: 6 y 9 cuadros)
    const fa = t < ENVIA - 0.2 ? 0 : t < ENVIA ? (t - ENVIA + 0.2) / 0.2 : Math.max(0, 1 - (t - ENVIA) / 0.3);
    await p.evaluate((o) => { document.getElementById('fx-fade').style.opacity = String(o); }, fa);
    await p.evaluate((y) => window.scrollTo(0, y), scrollEn(t));
    await raf();
    await p.evaluate((y) => window.scrollTo(0, y), scrollEn(t));
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.png`) });
  }
  const pie = await p.evaluate(() => { const r = document.querySelector('footer').getBoundingClientRect(); return Math.round(r.top + scrollY); });
  const info = {
    sitio: 'Johan Moreno Tailoring (/appointment)', frames: n, dur,
    toques, toque: toques[toques.length - 1],
    scroll: { Y0, Y2, Y3, Y4, Y5, Y6 }, pie: [footer && footer.top, pie], vh: VH,
  };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
