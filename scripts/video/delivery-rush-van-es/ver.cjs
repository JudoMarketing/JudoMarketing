// Hojas de cuadros para revisar escenas sin renderizar.
// Uso (con hf/ servido en 8790): node ver.cjs <salida.jpg> <cols> <t1,t2,...|a:b:paso> [escena|all] [esc]
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [, , out, cols, ts, solo = 'all', esc = '0.4'] = process.argv;
  let T = ts.includes(':') ? (() => { const [a, b, p] = ts.split(':').map(Number), r = []; for (let t = a; t <= b + 1e-6; t += p) r.push(t); return r; })() : ts.split(',').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|swiftshader|parallel_shader|multisampled/i.test(m.text())) console.log('[pagina]', m.text().slice(0, 400)); }); p.on('pageerror', (e) => console.log('[error]', e.message, (e.stack || '').split('\n')[1]));
  await p.goto(`http://localhost:8790/index.html?esc=${esc}${solo === 'all' ? '' : '&solo=' + solo}`);
  await p.waitForFunction(() => window.__hf && window.__hf.buildReady && window.__timelines && !!window.__timelines.main, null, { timeout: 60000, polling: 200 });
  await p.evaluate(() => window.__hf.buildReady.escenas3d);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ver-')); let i = 0;
  for (const t of T) {
    await p.evaluate((t) => { window.__timelines.main.seek(t, false); window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: t } })); }, t);
    await p.screenshot({ path: path.join(dir, String(i++).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 85 });
  }
  await b.close();
  const w = +(process.env.ANCHO || 360), h = Math.round(w * 16 / 9);
  const f = T.length === 1 ? `scale=${w}:-1` : `scale=${w}:${h},tile=${cols}x${Math.ceil(T.length / cols)}:padding=6`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%03d.jpg'), '-vf', f, '-frames:v', '1', '-q:v', '3', out]); fs.rmSync(dir, { recursive: true });
  console.log(out, T.map((t) => t.toFixed(2)).join(' '));
})();
