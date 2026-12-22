// Graba de verdad el sitio de Johan Moreno Tailoring para las escenas 4 y 5 (v8 «Dos recibos»).
// v8 (dirección y auditoría de la v7):
// - El teléfono ocupa el 85 % del ancho (pantalla de 892 x 928 en el video), así que la vista es
//   de 390 x 406 css y se graba a 3x (1170 x 1218) para que el acercamiento no se vea borroso.
// - Empieza ARRIBA, en la PORTADA (/): «PRECISION IN EVERY STITCH», la máquina de coser y el
//   nombre en la barra, mientras la voz dice «Nosotros te hacemos tu website».
// - Baja despacio a los servicios («Two kinds of work»: Custom suits & designs, Alterations) y en
//   «servicios» la cámara se acerca 1.3x a los títulos; se aleja (v9: el acercamiento termina antes
//   del scroll) y después baja en 20 cuadros a «YOUR TAILOR, AT YOUR DOOR» y toca «Book an
//   appointment» en «reservar».
// - /appointment entra con un CORTE LIMPIO (sin fundido, sin fantasmas), cuando el anillo ya se
//   fue. El scroll al calendario empieza cuando el empuje a la escena 5 ya terminó (nunca a la
//   vez que un corte). Toca el 22 en «cliente» y 11:00 AM en «hora».
// La página queda quieta de 0.3 s antes a 0.3 s después de cada toque.
// El acercamiento se hace después, sobre los cuadros (zoom-sitio.py, sin redondear: no tiembla).
//
// El deploy de Johan está fuera de servicio, así que se sirve el mismo sitio
// desde una COPIA de su repo en el scratchpad (nunca el clon
// /home/user/johan-tailoring, que es de solo lectura, y nunca se sube nada):
//   mkdir <copia> && (cd /home/user/johan-tailoring && tar --exclude=.git --exclude=node_modules -cf - .) | (cd <copia> && tar xf -)
//   cd <copia> && npm ci --ignore-scripts && npx vite build && npx vite preview --port 8813
//
// Solo en la grabación (CSS inyectado), nunca en el sitio:
// - se esconde todo enlace a WhatsApp, el mes del calendario y la fecha larga de las horas
//   (para que el anuncio no quede viejo);
// - en la portada se esconden la cinta que corre, «We come to you», las cuatro formas de
//   contacto (traen WhatsApp), la galería y las preguntas, y la foto del segundo servicio,
//   para que los dos títulos de servicio quepan juntos en el acercamiento;
// - en /appointment se esconde el paso «where».
// Las fotos de la portada son las del sitio (de banco, por Wix): no son trabajos de Johan.
// El reloj del navegador se fija el lunes 21 de diciembre de 2026 a las 2:13 AM; /api nunca se llama.
//
//   node grabar-sitio.cjs http://127.0.0.1:8813 <carpeta-de-cuadros>
//   python3.13 zoom-sitio.py <carpeta-de-cuadros>     (acercamiento y hf/assets/video/sitio.mp4)
// Escribe sitio.json: el segundo del video en que empieza (t0), la duración, cada toque en px
// css de la vista (x, y, w, h) que video.js lleva al teléfono, y el acercamiento (zoom).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 390, VH = 412, DSF = 3;   // v11: pantalla de 822 x 868 en el video (x 74 a 896, y 452 a 1320)
const DIA = '22', HORA = '11:00 AM';
const ZOOM = 1.3;

(async () => {
  const [base, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const t0 = ev.tel4;                                                   // entra el teléfono
  const R = (t) => +(t - t0).toFixed(3);
  const dur = R(ev.reloj) + 0.6;
  const S1 = [R(ev.s1a), R(ev.s1b)];                                    // de la portada a los servicios
  const Z1 = [R(ev.zin), R(ev.zin) + 0.35];                             // se acerca 1.3x
  const Z2 = [R(ev.zout), R(ev.zout) + 0.35];                           // se aleja (v9: antes de bajar)
  const S2 = [R(ev.s2a), R(ev.s2b)];                                    // baja al botón (20 cuadros)
  const TB = R(ev.tb);                                                  // toque en «Book an appointment»
  const NAV = R(ev.nav);                                                // corte limpio a /appointment
  const S3 = [R(ev.s3a), R(ev.s3b)];                                    // baja al calendario
  const T22 = R(ev.t22);
  const THORA = R(ev.thora);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^f\d+\.png$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'America/New_York', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-21T02:13:00-05:00'));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  const CSS = `
    a[href*="wa.me"], a[href*="whatsapp"] { display: none !important; }
    .ribbon, .sec--panel, #contact, section.sec:has(.gal) { display: none !important; }
    .lane:nth-child(2) .lane__shot { display: none !important; }
    .cal__month, .cal__month * { color: transparent !important; }
    .book__hint, .places, .book__note, .slots__head { display: none !important; }
    .slots { min-height: 300px; }
    html { scroll-behavior: auto !important; }
    .hdr.is-stuck { background: #fff !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
    img { content-visibility: visible !important; }
    .cal__day:not(:disabled) { box-shadow: inset 0 0 0 2px rgba(10, 10, 10, .5) !important; font-weight: 600 !important; }
    .cal__day:disabled { color: rgba(10, 10, 10, .42) !important; }
    .slot { box-shadow: inset 0 0 0 2px rgba(10, 10, 10, .45) !important; font-weight: 600 !important; }
    html { filter: contrast(1.08); }`;
  const prepara = async () => {
    await p.addStyleTag({ content: CSS });
    await p.evaluate(() => {
      for (const s of document.querySelectorAll('.step')) if (/where/i.test(s.innerText)) s.style.display = 'none';
      for (const i of document.querySelectorAll('img[loading="lazy"]')) i.loading = 'eager';
    });
  };
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await prepara();
  await p.waitForTimeout(3000);

  const caja = (sel, txt) => p.evaluate(([sel, txt]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim().toLowerCase() === txt.toLowerCase());
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, top: r.top + scrollY, h: r.height, left: r.left, right: r.right, w: r.width };
  }, [sel, txt]);
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // Las fotos de la portada tienen que estar cargadas antes del primer cuadro.
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; })))));
  await p.evaluate(() => window.scrollTo(0, 400)); await p.waitForTimeout(500);
  const hdr = await p.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
  const t1 = await caja('.lane h3', 'Custom suits & designs');
  const t2 = await caja('.lane h3', 'Alterations');
  const boton = await caja('a.btn', 'Book an appointment');
  const maxY = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  // Los dos títulos de servicio, centrados en lo que queda bajo la barra; el acercamiento se centra en ellos.
  const medio = (t1.top + t2.top + t2.h) / 2;
  const Y1 = Math.round(medio - (hdr + (VH - hdr) / 2));
  const Y2 = Math.round(Math.min(maxY, boton.y - VH * 0.58 - 40));   // v13: 40 px css (unos 84 px en el video) menos: el pie «JOHAN MORENO TAILORING» queda fuera del teléfono, no cortado
  const zoom = { s: ZOOM, ox: 90,   // EN: el origen a 90 px css: el margen blanco de la tarjeta sale del cuadro con el 1.3x y los títulos caben
    ox_v: Math.round(Math.min(t1.left, t2.left) * 0.6),   // fijo cerca del borde izquierdo de los títulos: nada se corta
    oy: Math.round(medio - Y1), Z1, Z2, hdr: Math.ceil(hdr) };
  let YC = 0;                                      // en /appointment, se mide al llegar
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const tramo = (t, a, b, y0, y1) => (t <= a ? y0 : t >= b ? y1 : y0 + (y1 - y0) * ease((t - a) / (b - a)));
  const scrollEn = (t) => {
    if (t < NAV) return t < S2[0] ? tramo(t, S1[0], S1[1], 0, Y1) : tramo(t, S2[0], S2[1], Y1, Y2);
    return tramo(t, S3[0], S3[1], 0, YC);
  };
  const toques = [];
  const marca = async (sel, txt, t, nombre) => {
    const at = await caja(sel, txt);
    toques.push({ n: nombre, t: +t.toFixed(3), x: Math.round(at.x), y: Math.round(at.y - scrollEn(t)), w: Math.round(at.w), h: Math.round(at.h) });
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
      await p.waitForTimeout(500);
      // El 22 queda a 200 px de arriba: se ven las semanas y, al tocarlo, las horas debajo.
      const d22 = await caja('.cal__day', DIA);
      YC = Math.round(d22.y - 200);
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
  const info = { sitio: 'Johan Moreno Tailoring (/ → /appointment)', t0, frames: n, dur: +(n / FPS).toFixed(3), vw: VW, vh: VH, dsf: DSF, navF: Math.ceil(NAV * FPS), toques, zoom, scroll: { Y1, Y2, YC, S1, S2, S3, NAV } };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
