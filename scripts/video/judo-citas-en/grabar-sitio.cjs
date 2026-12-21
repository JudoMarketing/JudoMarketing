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
// La reserva se hace en el propio sitio (/appointment, BookingCalendar.jsx), en
// inglés: servicio «Alterations» → cuántas piezas («2») → el día → la hora
// («11:00 AM») → aparece el resumen «04 You» con la cita. Se graba cuadro por
// cuadro (30 fps) en un teléfono de 390 x 623 css a 3x, con los tiempos de la
// escena sacados de eventos.json. Cada toque se hace con un click real en el
// botón, y su lugar en el video se guarda en sitio.json (video.js dibuja el dedo).
//
// Solo en la grabación (CSS inyectado): se esconde cualquier enlace a WhatsApp
// (en /appointment solo está en el pie, que no se ve) y las fechas largas
// («Wednesday, December 23») del título de las horas y del resumen, y el mes
// del calendario, para que el anuncio no quede viejo.
//
//   node grabar-sitio.cjs http://127.0.0.1:8812/appointment <carpeta-de-cuadros>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 390, VH = 623, DSF = 3;           // 1170 x 1869 px
const TOP = 196, ESC = 1080 / VW;            // dónde va el video en la composición (debajo de la barra del navegador)
const PIEZAS = '2', DIA = 23, HORA = '11:00 AM';

(async () => {
  const [url, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const dur = ev.c4 - ev.c3 + 0.2;
  const tCero = ev.cero - ev.c3;              // entra el sello (tapa el centro ~1.2 s)
  const tHora = ev.toque - ev.c3;             // «books»: el dedo toca la hora
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'en-US', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: `
    a[href*="wa.me"], a[href*="whatsapp"] { display: none !important; }
    .slots__head, .cal__month, .cal__month * { color: transparent !important; }
    .book__bar span:nth-of-type(2) { display: none !important; }
    html { scroll-behavior: auto !important; }` });
  await p.waitForTimeout(1500);

  const doc = (sel, txt) => p.evaluate(([sel, txt]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.trim() === txt);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, top: r.top + scrollY, h: r.height };
  }, [sel, txt]);
  const hdr = await p.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);

  // Lo que se toca y a qué altura queda cada cosa (css del documento).
  const chip = await doc('.chip', PIEZAS);
  const dia = await doc('.cal__day', String(DIA));
  const mes = await doc('.cal__month');
  const Y1 = Math.round(chip.y - 250);                             // servicio y piezas a la vista
  const Y2 = Math.round(Math.max(mes.top + mes.h - hdr + 8, dia.y - 260)); // días; el mes queda bajo la barra
  // Las horas existen solo después de elegir el día: se miden en vivo (más abajo).
  let Y3 = null, Y4 = null, hora = null;

  const K = [  // [t, y]: la cámara (scroll) por tramos
    [0, 0], [0.3, 0], [0.75, Y1],
    [1.2, Y1], [1.75, Y2],
  ];
  const T_CHIP = 0.95, T_DIA = 1.95;
  const T3a = T_DIA + 0.2, T3b = Math.max(T3a + 0.5, Math.min(tCero - 0.05, T3a + 0.6));   // baja a las horas antes del sello
  const T4a = tHora + 0.22, T4b = T4a + 0.38;                          // baja al resumen de la cita
  const toques = [];
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const scrollEn = (t) => {
    const ks = [...K];
    if (Y3 !== null) ks.push([T3a, Y2], [T3b, Y3]);
    if (Y4 !== null) ks.push([T4a, Y3], [T4b, Y4]);
    let y = ks[0][1];
    for (let i = 0; i < ks.length - 1; i++) {
      const [t0, y0] = ks[i], [t1, y1] = ks[i + 1];
      if (t >= t0) y = t >= t1 ? y1 : y0 + (y1 - y0) * ease((t - t0) / (t1 - t0));
    }
    return Math.round(y);
  };
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tocar = async (sel, txt, t) => {
    const at = await doc(sel, txt);
    const y = scrollEn(t);
    toques.push({ t: +t.toFixed(3), x: Math.round(at.x * ESC), y: Math.round(TOP + (at.y - y) * ESC) });
    await p.evaluate(([sel, txt]) => [...document.querySelectorAll(sel)].find((x) => x.innerText.trim() === txt).click(), [sel, txt]);
    await raf();
  };

  const n = Math.round(dur * FPS);
  const hecho = {};
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    if (t >= T_CHIP && !hecho.chip) { hecho.chip = 1; await tocar('.chip', PIEZAS, T_CHIP); }
    if (t >= T_DIA && !hecho.dia) {
      hecho.dia = 1; await tocar('.cal__day', String(DIA), T_DIA);
      hora = await doc('.slot', HORA);
      const grid = await doc('.slots__grid');
      Y3 = Math.round(grid.top - hdr - 40);
    }
    if (t >= tHora && !hecho.hora) {
      hecho.hora = 1; await tocar('.slot', HORA, tHora);
      const bar = await doc('.book__bar');
      Y4 = Math.round(bar.top - hdr - 130);
    }
    await p.evaluate((y) => window.scrollTo(0, y), scrollEn(t));
    await raf();
    await p.evaluate((y) => window.scrollTo(0, y), scrollEn(t));
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.png`) });
  }
  const ult = toques[toques.length - 1];
  const info = {
    sitio: 'Johan Moreno Tailoring (/appointment)', frames: n, dur,
    toques, toque: { x: ult.x, y: ult.y },
    scroll: { Y1, Y2, Y3, Y4 },
  };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
