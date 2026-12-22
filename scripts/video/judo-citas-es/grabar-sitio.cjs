// Graba de verdad el sitio de Johan Moreno Tailoring para las escenas 4 y 5 (v7 «Dos recibos»).
// v7 (dirección y auditoría de la v6): un teléfono ALTO (pantalla de 622 x 925 en el
// video, vista de 390 x 580 css: la grabación llena el ancho de la pantalla y el
// calendario se ve entero, sin acercamiento) y UN solo recorrido hacia abajo:
//   /services arriba («WHAT WE DO», con el nombre en la barra) en «Nosotros te hacemos
//   tu website» (ya bajando despacio desde que el teléfono se asienta) → los servicios en «servicios» → baja a «YOUR TAILOR, AT YOUR
//   DOOR» y toca «Book an appointment» en «reservar» → /appointment («CHOOSE YOUR
//   HOUR»; el cambio de página es un fundido de 8 cuadros, en ffmpeg) → baja al
//   calendario → toca el 22 en «cliente» y 11:00 AM en «hora».
// La página queda quieta de 0.3 s antes a 0.3 s después de cada toque.
//
// El deploy de Johan está fuera de servicio, así que se sirve el mismo sitio
// desde una COPIA de su repo en el scratchpad (nunca el clon
// /home/user/johan-tailoring, que es de solo lectura, y nunca se sube nada):
//   cp -r /home/user/johan-tailoring <copia> && rm -rf <copia>/.git
//   cd <copia> && npm ci --ignore-scripts && npx vite build && npx vite preview --port 8812
//
// Solo en la grabación (CSS inyectado): se esconde todo enlace a WhatsApp, el mes
// del calendario y la fecha larga de las horas (para que el anuncio no quede
// viejo), el bloque «We come to you» entre los servicios y el botón, y los
// bloques entre el servicio y el calendario. El reloj del navegador se fija el
// lunes 21 de diciembre de 2026 a las 2:13 AM; /api nunca se llama de verdad.
//
//   node grabar-sitio.cjs http://127.0.0.1:8812 <carpeta-de-cuadros>
//   (después, con el fundido del cambio de página en el cuadro «navF» de sitio.json:
//    ffmpeg -framerate 30 -i <carpeta>/f%04d.png -filter_complex "[0]split[a][b];
//      [a]trim=end_frame=N,tpad=stop=8:stop_mode=clone,setpts=PTS-STARTPTS[a1];
//      [b]trim=start_frame=N,setpts=PTS-STARTPTS[b1];[a1][b1]xfade=duration=0.26667:offset=N/30"
//      -c:v libx264 -crf 14 -g 30 -pix_fmt yuv420p hf/assets/video/sitio.mp4)
// Escribe sitio.json: el segundo del video en que empieza (t0), la duración y
// cada toque en px css de la vista (x, y, w, h), que video.js lleva al teléfono.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 390, VH = 580, DSF = 2;
const DIA = '22', HORA = '11:00 AM';

(async () => {
  const [base, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const t0 = ev.tel4;                                                   // entra el teléfono
  const R = (t) => +(t - t0).toFixed(3);
  const dur = R(ev.reloj) + 0.6;
  // Momentos (segundos desde el inicio de la grabación); los toques salen de escenas.py.
  const S1 = [0.55, R(ev.servicios) - 0.05];                          // a los servicios, despacio desde que el teléfono se asienta
  const TB = R(ev.tb);                                                  // toque en «Book an appointment»
  const S2 = [S1[1] + 0.45, TB - 0.3];                                  // al botón, bajo «YOUR TAILOR, AT YOUR DOOR»
  const NAV = R(ev.nav);                                                // se abre /appointment
  const T22 = R(ev.t22);                                                // toque en el 22
  const S3 = [NAV + 0.3, T22 - 0.35];                                   // baja al calendario
  const THORA = R(ev.thora);                                            // toque en 11:00 AM (sin bajar más)
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'America/New_York', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-21T02:13:00-05:00'));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  const CSS = `
    a[href*="wa.me"], a[href*="whatsapp"] { display: none !important; }
    .cal__month, .cal__month * { color: transparent !important; }
    .book__hint, .places, .book__note, .slots__head { display: none !important; }
    .slots { min-height: 300px; }
    .sec--panel { display: none !important; }
    html { scroll-behavior: auto !important; }
    .hdr.is-stuck { background: #fff !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
    img { content-visibility: visible !important; }
    .cal__day:not(:disabled) { box-shadow: inset 0 0 0 2px rgba(10, 10, 10, .5) !important; font-weight: 600 !important; }
    .cal__day:disabled { color: rgba(10, 10, 10, .42) !important; }
    .slot { box-shadow: inset 0 0 0 2px rgba(10, 10, 10, .45) !important; font-weight: 600 !important; }
    html { filter: contrast(1.12); }`;
  const prepara = async () => {
    await p.addStyleTag({ content: CSS });
    await p.evaluate(() => {
      for (const s of document.querySelectorAll('.step')) if (/where/i.test(s.innerText)) s.style.display = 'none';
      for (const i of document.querySelectorAll('img[loading="lazy"]')) i.loading = 'eager';
    });
  };
  await p.goto(base + '/services', { waitUntil: 'networkidle' });
  await prepara();
  await p.waitForTimeout(2000);

  const caja = (sel, txt) => p.evaluate(([sel, txt]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim().toLowerCase() === txt.toLowerCase());
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, top: r.top + scrollY, h: r.height };
  }, [sel, txt]);
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // La barra fija mide menos al bajar: se mide ya bajada.
  await p.evaluate(() => window.scrollTo(0, 400)); await p.waitForTimeout(500);
  const hdr = await p.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  const lista = await p.evaluate(() => { const s = [...document.querySelectorAll('section.sec')][0]; return s.getBoundingClientRect().top + scrollY; });
  const boton = await caja('a.btn', 'Book an appointment');
  const maxY = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const Y1 = Math.round(lista + 18 - hdr);                 // los servicios bajo la barra
  const Y2 = Math.round(Math.min(maxY, boton.y - VH * 0.6)); // «YOUR TAILOR, AT YOUR DOOR» y el botón
  let YC = 0;                                      // en /appointment, se miden al llegar y al tocar el 22
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const tramo = (t, a, b, y0, y1) => (t <= a ? y0 : t >= b ? y1 : y0 + (y1 - y0) * ease((t - a) / (b - a)));
  const scrollEn = (t) => {
    if (t < NAV) return t < S2[0] ? tramo(t, S1[0], S1[1], 0, Y1) : tramo(t, S2[0], S2[1], Y1, Y2);
    return tramo(t, S3[0], S3[1], 0, YC);
  };
  const toques = [];
  const marca = async (sel, txt, t, nombre) => {
    const at = await caja(sel, txt);
    const w = await p.evaluate(([sel, txt]) => { const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim().toLowerCase() === txt.toLowerCase()); const r = e.getBoundingClientRect(); return [r.width, r.height]; }, [sel, txt]);
    toques.push({ n: nombre, t: +t.toFixed(3), x: Math.round(at.x), y: Math.round(at.y - scrollEn(t)), w: Math.round(w[0]), h: Math.round(w[1]) });
  };
  const clic = (sel, txt) => p.evaluate(([sel, txt]) => [...document.querySelectorAll(sel)].find((x) => x.innerText.trim().toLowerCase() === txt.toLowerCase()).click(), [sel, txt]);

  const n = Math.round(dur * FPS);
  const hecho = {};
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    if (t >= TB && !hecho.b) { hecho.b = 1; await marca('a.btn', 'Book an appointment', TB, 'reservar'); }
    if (t >= NAV && !hecho.nav) {
      hecho.nav = 1;
      await clic('a.btn', 'Book an appointment');
      await p.waitForSelector('.cal__day');
      await prepara();
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      const cal = await caja('.cal', '');
      YC = Math.round(cal.top - hdr - 8);
    }
    if (t >= T22 && !hecho.d) {
      hecho.d = 1; await marca('.cal__day', DIA, T22, 'dia'); await clic('.cal__day', DIA); await raf(); await p.waitForTimeout(250);
    }
    if (t >= THORA && !hecho.h) { hecho.h = 1; await marca('.slot', HORA, THORA, 'hora'); await clic('.slot', HORA); await raf(); }
    const y = Math.round(scrollEn(t));
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await raf();
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.png`) });
  }
  const info = { sitio: 'Johan Moreno Tailoring (/services → /appointment)', t0, frames: n, dur: +(n / FPS).toFixed(3), vw: VW, vh: VH, navF: Math.ceil(NAV * FPS), toques, scroll: { Y1, Y2, YC, S1, S2, S3, NAV } };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
