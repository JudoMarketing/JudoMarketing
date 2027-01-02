"""La calle de Don Toño de día, y el reloj de cada escena (warp: segundo nuevo -> segundo viejo)."""
from barberia import *
def warp(*ps): # [(nuevo, viejo), ...] lineal por tramos
    def w(t):
        for (a, u), (b, v) in zip(ps, ps[1:]):
            if t <= b: return u + (v - u) * (t - a) / (b - a)
        (a, u), (b, v) = ps[-2:]; return u + (v - u) * (t - a) / (b - a)
    return w
def sol(k=1.): # cielo claro, sol de mañana y relleno
    cielo('#cfe6fb', 1.0 * k, '#2f86e0'); return [luz((-7, -10, 9), (0, 0, 1), 6.4 * k, 1.6, '#ffe9c4', 'SUN', refl=False), luz((4, -7, 5), (0, 0, 1), 420 * k, 4, '#eaf2ff', refl=False)]
def dentro_claro(): return [luz((-.4, 1.7, 2.9), (-.5, 2.8, .9), 190, 1.6, '#fff0da', refl=False), luz((-.4, -.2, 1.9), (-.7, .7, 1.2), 46, .6, '#fff3e2', refl=False)]
def adornos(): trae('planter_box_01', None, (-1.98, -.42, 0), alto=.45); trae('potted_plant_04', None, (2.05, -.42, 0), alto=.85)
def tono(loc, manos=('abierta', 'suelta'), **k): return Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', manos=manos, loc=loc, **k)
def cliente(loc, giro=0): return Muneco('trigo', 'corto', '#3a2015', '#2f8f83', tipo='polo', pant='#c9b594', manos=('agarra', 'suelta'), loc=loc, giro=giro)
def mira_tel(C, te): C.brazo('d', (-.20, -.36, .82), (.8, .2, -.8), dedos=(.1, -.8, .5), palma=(0, -.2, 1)); C.brazo('i', (.27, -.05, .47)); te.g.location = (-.20, -.42, .93); te.g.rotation_euler = (rad(-62), 0, 0)
