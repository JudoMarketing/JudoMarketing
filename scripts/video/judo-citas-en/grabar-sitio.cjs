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
// v5 (auditoría de la v4): la reserva ya no se envía. «Request this
// appointment» y «Request sent» contradecían «your client books», así que la
// grabación muestra tres momentos quietos y legibles sin sonido, y corta a
// «New booking» (escena 4):
//   1. «01 What you need»: el servicio (Alterations) y el toque en «2» piezas;
//   2. el calendario: toque en el 22;
//   3. las horas que aparecen: toque en «11:00 AM», quieto hasta el corte.
// Un solo scroll suave (1 s) entre 1 y 2. Viewport de 360 css (el teléfono
// chico de la regla de 360 px), así la letra del sitio sale 2.6 veces más
// grande. El sello del precio ya no va encima de la grabación (es una franja
// aparte, «YOUR WEBSITE»). La grabación va en x 70 a 1010, y 360 a 1180.
//
// v6 (auditoría de la v5): la barra fija del sitio es translúcida y el título
// grande de la página se transparentaba debajo de «JOHAN MORENO TAILORING»: en
// la grabación la barra va blanca y opaca. La grabación sube 26 px (TOP 334).
//
// Solo en la grabación (CSS inyectado): se esconde cualquier enlace a
// WhatsApp, el mes del calendario y la fecha larga de las horas (para que el
// anuncio no quede viejo), y los bloques entre el servicio y el calendario
// («02 Where», la nota y la pista de duración), para que el scroll sea corto.
// Las horas guardan su alto antes de elegir el día (el pie negro no sube).
//
//   node grabar-sitio.cjs http://127.0.0.1:8812/appointment <carpeta-de-cuadros>
//   (después: ffmpeg -framerate 30 -i <carpeta>/f%04d.png -vf scale=940:820:flags=lanczos
//    -c:v libx264 -crf 14 -g 30 -pix_fmt yuv420p hf/assets/video/sitio.mp4)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 360, VH = 314, DSF = 3;           // 1080 x 942 px; se ve a 940 x 820
const LEFT = 70, TOP = 334, ESC = 940 / VW;   // v6: la grabación sube 26 px (y 334 a 1154)
const PIEZAS = '2', DIA = 22, HORA = '11:00 AM';

(async () => {
  const [url, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const dur = ev.c4 - ev.c3 + 0.6;            // sigue mientras empuja la escena 4
  // Toques (segundos de la escena); la página está quieta de t-0.28 a t+0.3 de cada toque.
  const T1 = 0.85, SCROLL = [1.2, 2.22], T2 = 2.55, T3 = 3.3;
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'America/New_York', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-21T22:00:00-05:00'));
  await p.route('**/api/lead', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: `
    a[href*="wa.me"], a[href*="whatsapp"] { display: none !important; }
    .cal__month, .cal__month * { color: transparent !important; }
    .book__hint, .places, .book__note, .slots__head { display: none !important; }
    .slots { min-height: 360px; }   /* antes del día, el pie negro no sube a la vista */
    html { scroll-behavior: auto !important; }
    .hdr.is-stuck { background: #fff !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }` });
  await p.evaluate(() => { for (const s of document.querySelectorAll('.step')) if (/where/i.test(s.innerText)) s.style.display = 'none'; });
  await p.waitForTimeout(1500);

  const doc = (sel, txt) => p.evaluate(([sel, txt]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim() === txt);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, top: r.top + scrollY, h: r.height };
  }, [sel, txt]);
  // La barra fija del sitio se achica al bajar (61 css arriba, unos 42 después): se mide ya bajada.
  await p.evaluate(() => window.scrollTo(0, 300)); await p.waitForTimeout(600);
  const hdr = await p.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  const d13 = await doc('.cal__day', String(DIA - 9));
  // Los bordes de la vista caen entre dos filas: ningún texto queda cortado por
  // la barra fija de arriba ni por el borde de abajo.
  const ch1 = await doc('.chip', '1');
  const YA = Math.round(ch1.top + ch1.h + 2 - VH);        // «01 What you need», el servicio y la primera fila de piezas
  const YB = Math.round(d13.top - 4 - hdr);               // desde la fila del 13 (entre dos filas); debajo, dos filas de horas
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const scrollEn = (t) => (t <= SCROLL[0] ? YA : t >= SCROLL[1] ? YB : YA + (YB - YA) * ease((t - SCROLL[0]) / (SCROLL[1] - SCROLL[0])));
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const toques = [];
  const marca = async (sel, txt, t) => {
    const at = await doc(sel, txt);
    toques.push({ t: +t.toFixed(3), x: Math.round(LEFT + at.x * ESC), y: Math.round(TOP + (at.y - scrollEn(t)) * ESC) });
  };
  const clic = (sel, txt) => p.evaluate(([sel, txt]) => [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim() === txt).click(), [sel, txt]);

  const n = Math.round(dur * FPS);
  const hecho = {};
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    if (t >= T1 && !hecho.a) { hecho.a = 1; await marca('.chip', PIEZAS, T1); await clic('.chip', PIEZAS); await raf(); }
    if (t >= T2 && !hecho.b) { hecho.b = 1; await marca('.cal__day', String(DIA), T2); await clic('.cal__day', String(DIA)); await raf(); }
    if (t >= T3 && !hecho.c) { hecho.c = 1; await marca('.slot', HORA, T3); await clic('.slot', HORA); await raf(); }
    const y = Math.round(scrollEn(t));
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await raf();
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.png`) });
  }
  const info = { sitio: 'Johan Moreno Tailoring (/appointment)', frames: n, dur, toques, toque: toques[toques.length - 1], scroll: { YA, YB, tramo: SCROLL }, vw: VW, vh: VH };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
