"""python corre.py <escena> hoja salida.jpg t1,t2,...   |   python corre.py <escena> tramo carpeta f0 f1 [ancho] [muestras]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *; import importlib, ritmo
def ajusta(w, spp, hilos):
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; r.resolution_x = w; r.resolution_y = w * 16 // 9; r.threads_mode = 'FIXED'; r.threads = hilos; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .05; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transparent_max_bounces = 8; c.transmission_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 12
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_quality = 'BALANCED'; c.denoising_prefilter = 'FAST'; c.seed = 7; c.use_light_tree = True; r.use_simplify = True; r.simplify_subdivision_render = 1; c.texture_limit_render = os.environ.get('TX', '1024'); r.use_persistent_data = True; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'
def main():
    a = sys.argv[1:]; m = importlib.import_module('esc' + a[0]) if a[0].isdigit() else importlib.import_module(a[0]); t0 = time.time(); limpia(); f = m.arma(); print('armada en', round(time.time() - t0, 1)); hil = int(os.environ.get('H', 4)); ex = getattr(m, 'EXPO', 0); bpy.context.scene.view_settings.exposure = ex
    if a[1] == 'hoja':
        T = [float(x) for x in a[3].split(',')]; w = int(os.environ.get('W', 360)); ajusta(w, int(os.environ.get('S', 8)), hil); fs = []; from PIL import Image
        for i, t in enumerate(T): t1 = time.time(); f(ritmo.viejo(ritmo.es(t))); bpy.context.scene.render.filepath = p = f'/tmp/h_{a[0]}_{os.getpid()}_{i}.jpg'; bpy.ops.render.render(write_still=True); fs.append(p); print('t', t, round(time.time() - t1, 1), 's', flush=True)
        I = [Image.open(p) for p in fs]; co = min(len(I), int(os.environ.get('C', 5))); h = I[0].height; o = Image.new('RGB', (co * (w + 6), ((len(I) - 1) // co + 1) * (h + 6))); [o.paste(x, ((i % co) * (w + 6), i // co * (h + 6))) for i, x in enumerate(I)]; o.save(a[2], quality=92); [os.remove(p) for p in fs]
    else:
        w = int(a[5]) if len(a) > 5 else 720; ajusta(w, int(a[6]) if len(a) > 6 else 8, hil); os.makedirs(a[2], exist_ok=True)
        for n in range(int(a[3]), int(a[4]), int(os.environ.get('PASO', 1))):
            p = os.path.join(a[2], f'{n:04d}.jpg')
            if os.path.exists(p): continue
            f(ritmo.viejo(ritmo.es(n / 24))); bpy.context.scene.render.filepath = p + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.rename(p + '.tmp.jpg', p)
main()
