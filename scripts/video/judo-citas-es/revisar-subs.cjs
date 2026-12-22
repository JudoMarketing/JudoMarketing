// Recorre el video cuadro por cuadro (30 fps) y revisa los subtítulos. Todo tiene que dar 0:
// - dobles: dos subtítulos a la vez;
// - vacios: un cuadro sin subtítulo dentro de una misma frase;
// - sin texto: una placa vacía;
// - fuera del carril: una placa fuera de y 1346 a 1494 (carril fijo 1354 a 1486, v8);
// - ENCIMA (v7): un subtítulo sobre contenido. En cada cuadro con una placa visible se
//   toman puntos de la placa cada 24 px y se busca lo primero que se pinta debajo
//   (document.elementsFromPoint, que respeta el orden, los recortes y clip-path). Si es
//   contenido (texto, imagen, video, svg o algo con fondo o borde propio) y no es fondo
//   (.esc, .bg, .piso, #root), es una falla. Lo transparente se salta; la opacidad
//   efectiva se multiplica por los padres.
// Copiado de delivery-rush-clientes-es y ampliado. Uso: con un servidor de hf/ en <puerto>,
//   node revisar-subs.cjs [puerto] [paso]   (8790 por defecto; paso en cuadros, 1 por defecto)
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || '8790';
  const paso = parseInt(process.argv[3] || '1', 10);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!(window.__timelines && window.__timelines.main))); i++) await p.waitForTimeout(500);
  await p.addStyleTag({ content: '* { pointer-events: auto !important; }' });
  const r = await p.evaluate((paso) => {
    const tl = window.__timelines.main; const caps = [...document.querySelectorAll('#caps .cap')];
    const out = { vacios: [], dobles: [], vacio_texto: [], fuera: [], encima: [] };
    const opEf = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= parseFloat(cs.opacity); } return o; };
    const esFondo = (el) => el.id === 'root' || el.id === 'escenas' || el.classList.contains('esc') || el.classList.contains('bg') || el.classList.contains('piso') || !!el.closest('.bg');
    const pinta = (el) => {
      if (el.tagName === 'svg') return false;
      if (['IMG', 'VIDEO', 'path', 'ellipse', 'circle', 'rect', 'g', 'CANVAS'].includes(el.tagName)) return true;
      const cs = getComputedStyle(el);
      const alfa = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const v = m[1].split(',').map(parseFloat); return v.length > 3 ? v[3] : 1; };
      if (alfa(cs.backgroundColor) > 0.05 || cs.backgroundImage !== 'none') return true;
      if (['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0 && alfa(cs['border' + s + 'Color']) > 0.05)) return true;
      return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    };
    const nombre = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && el.className.baseVal === undefined ? '.' + String(el.className).split(' ')[0] : '')) + (el.closest('[id]') && el.closest('[id]') !== el ? ' en #' + el.closest('[id]').id : '');
    for (let f = 0; f <= window.EV.dur * 30; f += paso) {
      const t = f / 30; tl.seek(t, false);
      const vis = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.02);
      const llenos = caps.filter(c => parseFloat(getComputedStyle(c).opacity) > 0.98);
      if (vis.length > 1) out.dobles.push(t.toFixed(2));
      if (vis.some(c => !c.textContent.trim())) out.vacio_texto.push(t.toFixed(2));
      const habla = (window.SUBS || []).filter((s) => !s.oculto).some((s, i, a) => a[i + 1] && a[i + 1].clip === s.clip && Math.abs(t - a[i + 1].t0) < 0.12 && !window.CORTES_X.some(c => Math.abs(c - t) < 0.4));
      if (habla && llenos.length === 0) out.vacios.push(t.toFixed(2));
      for (const c of vis) {
        const pl = c.querySelector('.pl').getBoundingClientRect();
        if (pl.top < 1346 || pl.bottom > 1494) out.fuera.push(t.toFixed(2));
        const malos = new Set();
        for (let y = pl.top + 4; y < pl.bottom; y += 24) for (let x = pl.left + 4; x < pl.right; x += 24) {
          for (const el of document.elementsFromPoint(x, y)) {
            if (el.closest('#caps') || el.id === 'grano' || el.tagName === 'HTML' || el.tagName === 'BODY') continue;
            if (opEf(el) < 0.05) continue;
            if (esFondo(el)) break;
            if (!pinta(el)) continue;
            malos.add(nombre(el)); break;
          }
        }
        if (malos.size) out.encima.push(t.toFixed(2) + ' ' + [...malos].slice(0, 4).join(', '));
      }
    }
    return out;
  }, paso);
  console.log('dobles', r.dobles.length, r.dobles.slice(0, 20).join(' '));
  console.log('vacios', r.vacios.length, r.vacios.join(' '));
  console.log('sin texto', r.vacio_texto.length);
  console.log('fuera del carril', r.fuera.length, r.fuera.slice(0, 10).join(' '));
  console.log('ENCIMA (subtítulo sobre contenido)', r.encima.length);
  for (const e of r.encima.slice(0, 40)) console.log('  ', e);
  await b.close();
  process.exitCode = r.dobles.length || r.vacios.length || r.vacio_texto.length || r.fuera.length || r.encima.length ? 1 : 0;
})();
