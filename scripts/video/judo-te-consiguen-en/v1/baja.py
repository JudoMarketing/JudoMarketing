"""baja.py: trae de Poly Haven (CC0) las texturas, muebles y luces que usan las escenas. Se corre una vez por máquina."""
import re, glob, json, os, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
PH = '/opt/b/ph'; S = ''.join(open(f).read() for f in glob.glob(os.path.dirname(os.path.abspath(__file__)) + '/*.py') if 'baja' not in f)
T = set(re.findall(r"pbr\('(\w+)'", S)); H = set(re.findall(r"hdr\('(\w+)'", S)); M = set(re.findall(r"trae\('(\w+)'", S))
for l in re.findall(r"trae\(R\.choice\(\[([^\]]+)\]", S): M |= set(re.findall(r"'(\w+)'", l))
def get(x, modo='r'): return u.urlopen(u.Request(x, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
def baja(x, p):
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); b = get(x); open(p + '.tmp', 'wb').write(b); os.rename(p + '.tmp', p)
def uno(a):
    k, n = a
    try:
        f = json.loads(get(f'https://api.polyhaven.com/files/{n}'))
        if k == 't':
            for s, c in (('d', ('Diffuse', 'diff', 'Color', 'col1', 'diff_png')), ('r', ('Rough',)), ('n', ('nor_gl',))):
                q = next((f[x] for x in c if x in f), None) or next((f[x] for x in f if x.lower().startswith({'d': 'col', 'r': 'rough', 'n': 'nor'}[s])), None)
                baja(q['2k']['jpg']['url'], f'{PH}/t/{n}_{s}.jpg')
        if k == 'h': baja(f['hdri']['2k']['hdr']['url'], f'{PH}/h/{n}.hdr')
        if k == 'm':
            b = f['blend']['1k']['blend']; baja(b['url'], f'{PH}/m/{n}/{n}.blend'); [baja(v['url'], f'{PH}/m/{n}/{p}') for p, v in b['include'].items()]
        return f'ok {k} {n}'
    except Exception as e: return f'FALLA {k} {n} {e!r}'
with ThreadPoolExecutor(8) as ex: R = list(ex.map(uno, [('t', x) for x in T] + [('h', x) for x in H] + [('m', x) for x in M]))
print(len(R), 'piezas'); print('\n'.join(r for r in R if 'FALLA' in r))
