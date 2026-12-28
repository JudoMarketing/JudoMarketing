# Prueba de luz de día para el guion v7: la barbería por la mañana (no es una escena final)
from barberia import *
EXPO = .72
def arma():
    b = Barberia(); calle(pbr('concrete_pavement', 2.2, brillo=1.25)); vecinos(); b.luces(.9); cielo('#cfe6fb', 1.0, '#2f86e0')
    luz((-7, -10, 9), (0, 0, 1), 6.4, 1.6, '#ffe9c4', 'SUN', refl=False); luz((4, -7, 5), (0, 0, 1), 420, 4, '#eaf2ff', refl=False); luz((-.4, 1.7, 2.9), (-.5, 2.8, .9), 190, 1.6, '#fff0da', refl=False); luz((-.4, -.2, 1.9), (-.7, .7, 1.2), 46, .6, '#fff3e2', refl=False)
    trae('planter_box_01', None, (-1.98, -.42, 0), alto=.45); trae('potted_plant_04', None, (2.05, -.42, 0), alto=.85)
    T = Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', manos=('abierta', 'suelta'), loc=(-.75, .55, .06))
    C = Muneco('trigo', 'corto', '#3a2015', '#2f8f83', tipo='polo', pant='#c9b594', manos=('agarra', 'suelta'), loc=(.42, -1.25, 0), giro=-28); te = Telefono(C.r, (-.20, -.42, .93), (-62, 0, 0), esc=.15)
    c = Camara(43, 5.6)
    def f(t):
        T.brazo('d', (-.38, -.14, .98), (.7, .2, -1), dedos=(.1, -.05, 1), palma=(0, -1, 0)); T.brazo('i', (.27, -.10, .47)); T.cara('abierta', .9); T.cabeza(12, 2, 5)
        C.brazo('d', (-.20, -.36, .82), (.8, .2, -.8), dedos=(.1, -.8, .5), palma=(0, -.2, 1)); C.brazo('i', (.27, -.05, .47)); C.cara('seria', -.7); C.cabeza(-10, 14, -4)
        c((-.35, -6.1, 1.42), (-.18, 0, 1.28), 40, foco=(0, -.6, 1.2))
    return f
