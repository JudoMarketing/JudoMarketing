// Graba el scroll del sitio de citas real (Athena Beauty) para la escena 3.
//
// El deploy de athena-beauty.vercel.app está en pausa (503, DEPLOYMENT_PAUSED),
// así que se sirve el mismo sitio desde su repo (JudoMarketing/Athena-Beauty,
// HTML estático) en local:  (cd /home/user/athena-beauty && python3 -m http.server 8811)
//
// Graba cuadro por cuadro (30 fps) en un teléfono de 390 x 623 css a 3x, con el
// tiempo de la escena sacado de eventos.json: arriba quieto, baja hasta la
// primera tarjeta de servicio y deja su botón «Reservar» donde lo toca el dedo.
// Escribe los cuadros en <carpeta> y sitio.json (dónde cae el botón en el video).
//
//   node grabar-sitio.cjs http://127.0.0.1:8811/ <carpeta-de-cuadros>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const VW = 390, VH = 623, DSF = 3;           // 1170 x 1869 px
const TOP = 196, ESC = 1080 / VW;            // dónde va el video en la composición (debajo de la barra del navegador)
const BOTON_Y = 330;                          // el botón «Reservar» queda a esta altura (css) cuando lo tocan

(async () => {
  const [url, dir] = process.argv.slice(2);
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, 'eventos.json'), 'utf8'));
  const dur = ev.c4 - ev.c3 + 0.2;
  const tBaja0 = 0.55;                              // se queda arriba (nombre, titular, botón)
  const tBaja1 = Math.max(tBaja0 + 1.6, ev.cero - ev.c3 - 0.15);   // llega a los servicios justo antes del sello
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, isMobile: true, hasTouch: true, locale: 'es-US', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  await p.waitForTimeout(1500);
  // Primer botón «Reservar» de una tarjeta de servicio
  const boton = await p.evaluate(() => {
    const els = [...document.querySelectorAll('#servicios a, #servicios button')].filter((e) => /reserv/i.test(e.innerText) && e.getBoundingClientRect().width > 0);
    const e = els[0]; const r = e.getBoundingClientRect();
    return { texto: e.innerText.trim(), x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height };
  });
  const yFin = Math.round(boton.y - BOTON_Y);
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const n = Math.round(dur * FPS);
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    const u = Math.min(1, Math.max(0, (t - tBaja0) / (tBaja1 - tBaja0)));
    const y = Math.round(ease(u) * yFin);
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, '0')}.png`) });
  }
  const info = {
    boton: boton.texto, frames: n, dur,
    toque: { x: Math.round(boton.x * ESC), y: Math.round(TOP + BOTON_Y * ESC), w: Math.round(boton.w * ESC), h: Math.round(boton.h * ESC) },
    tBaja0, tBaja1,
  };
  fs.writeFileSync(path.join(__dirname, 'sitio.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
  await b.close();
})();
