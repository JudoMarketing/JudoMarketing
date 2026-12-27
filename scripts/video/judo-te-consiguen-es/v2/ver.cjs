// Cuadros del borrador. node ver.cjs hoja salida.jpg cols t1,t2,...   |   node ver.cjs tramo carpeta desde hasta (cuadros a 30 por segundo)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.ttf': 'font/ttf' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1'); await new Promise((k) => srv.on('listening', k));
  const [, , modo, sal, a, b2] = process.argv, esc = modo === 'hoja' ? (process.env.AN || 300) / 900 : +(process.env.ESC || 2 / 3);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: esc });
  p.on('pageerror', (e) => console.log('[error]', e.message, (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') console.log('[pagina]', m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/v2/index.html${process.env.ESTILO ? '?estilo=' + process.env.ESTILO : ''}`); await p.waitForFunction(() => window.listo, null, { timeout: 60000 });
  const dir = modo === 'hoja' ? fs.mkdtempSync('/tmp/hoja-') : sal; fs.mkdirSync(dir, { recursive: true }); const T = modo === 'hoja' ? b2.split(',').map(Number) : Array.from({ length: +b2 - +a }, (_, i) => (+a + i) / 30);
  for (let i = 0; i < T.length; i++) { await p.evaluate((t) => window.pinta(t), T[i]); await p.screenshot({ path: path.join(dir, String(modo === 'hoja' ? i : +a + i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 }); }
  await b.close(); srv.close();
  if (modo === 'hoja') { execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, '%04d.jpg'), '-vf', `scale=${process.env.AN || 300}:-1,tile=${a}x${Math.ceil(T.length / a)}:padding=5`, '-frames:v', '1', '-q:v', '3', sal]); fs.rmSync(dir, { recursive: true }); }
})().catch((e) => { console.log(e.message); process.exit(1); });
