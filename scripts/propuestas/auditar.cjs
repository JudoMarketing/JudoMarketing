// Auditoría de un PDF de propuesta hecho en HTML (páginas .pagina de 816x1056):
// choques entre bloques, aire mínimo, cosas cerca del borde, textos fuera de su tarjeta
// y palabras solas en la última línea. Uso: node scripts/propuestas/auditar.cjs <html absoluto>
// Auditoría de la propuesta: choques entre bloques, aire mínimo, textos que se salen y palabras solas.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 816, height: 1056 } });
  await p.goto('file://' + process.argv[2]); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const out = [];
    const SEL = 'header, h1, .lead, .chips, .plan, .nota, .semana, .actos > h2, .acto, .obj, .panel, .extras, .acuerdos > h2, .ac, .cta, footer';
    document.querySelectorAll('.pagina').forEach((pg, i) => {
      const n = i + 1, P = pg.getBoundingClientRect();
      const bl = [...pg.querySelectorAll(SEL)].filter(e => ![...pg.querySelectorAll(SEL)].some(o => o !== e && o.contains(e)));
      const R = bl.map(e => ({ e, r: e.getBoundingClientRect(), id: (e.className || e.tagName.toLowerCase()) + ':' + e.textContent.trim().slice(0, 18) }));
      for (let a = 0; a < R.length; a++) for (let c = a + 1; c < R.length; c++) {
        const A = R[a].r, C = R[c].r;
        const ox = Math.min(A.right, C.right) - Math.max(A.left, C.left), oy = Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top);
        if (ox > 0 && oy > 0) out.push(`p${n} CHOQUE ${R[a].id} / ${R[c].id}`);
        else if (ox > 0 && oy > -10 && !(R[a].e.classList.contains("ac") && R[c].e.classList.contains("ac"))) out.push(`p${n} poco aire (${Math.round(-oy)}px) ${R[a].id} / ${R[c].id}`);
      }
      R.filter(x => !x.e.classList.contains("ac")).forEach(({ r, id }) => { if (r.left < P.left + 40 || r.right > P.right - 40 || r.top < P.top + 20 || r.bottom > P.bottom - 20) out.push(`p${n} cerca del borde ${id}`); });
      // Todo hijo dentro de su tarjeta
      pg.querySelectorAll('.plan, .obj, .acto, .panel, .cta, .fila, .extra').forEach(card => {
        const C = card.getBoundingClientRect();
        card.querySelectorAll('*').forEach(x => { const r = x.getBoundingClientRect(); if (r.width && (r.right > C.right + .5 || r.bottom > C.bottom + .5 || r.left < C.left - .5)) out.push(`p${n} se sale de su tarjeta: ${x.textContent.trim().slice(0, 30)}`); });
      });
      // Palabras solas en la última línea
      pg.querySelectorAll("p, li, small, .ac, .acto b, .obj b, h2, .lead").forEach(el => {
        const rg = document.createRange(); rg.selectNodeContents(el);
        const tops = [...rg.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top));
        const lines = [...new Set(tops)]; if (lines.length < 2) return;
        // palabras de la última línea
        const w = el.textContent.trim().split(/\s+/); let solo = 0;
        const last = Math.max(...lines);
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t; let cnt = 0;
        while ((t = walker.nextNode())) { const re = /\S+/g; let m; while ((m = re.exec(t.data))) { const q = document.createRange(); q.setStart(t, m.index); q.setEnd(t, m.index + m[0].length); const rr = q.getClientRects()[0]; if (rr && Math.round(rr.top) >= last - 2) cnt++; } }
        if (cnt === 1) out.push(`p${n} palabra sola: «${el.textContent.trim().slice(-28)}»`);
      });
      const f = pg.querySelector('footer').getBoundingClientRect();
      const prev = Math.max(...R.filter(x => x.e.tagName !== 'FOOTER').map(x => x.r.bottom));
      out.push(`p${n} aire antes del pie: ${Math.round(f.top - prev)}px`);
    });
    return out;
  });
  console.log(r.join('\n')); await b.close();
})();
