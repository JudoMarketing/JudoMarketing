"""Una mesa de madera en un café de noche: las figuras y las fichas se ven como una foto de cerca."""
from plato import *
def cafe(ancho=1.):
    t = pbr('black_walnut_veneer_02', 7, '#b98a63', brillo=.62, coat=.35, rot=(0, 0, 90)); caja(26, 22, .5, t, .12, loc=(0, 4, -.25)); mu = pbr('dark_brick_wall', 9, '#b9a59c', brillo=.8); caja(60, .5, 30, mu, 0, loc=(0, 25, 8)); piso(pbr('laminate_floor_02', 9, '#6d4b38'), 90, -9)
    R = random.Random(5)
    for k, z in enumerate((1.5, 6.4, 11.3)): # estantes con botellas y libros
        caja(26, 3, .35, pbr('wood_cabinet_worn_long', 6, '#a5795a', brillo=.8), .04, loc=(0, 22.8, z)); x = -12
        while x < 12:
            if R.random() < .16: trae(R.choice(['potted_plant_04', 'ceramic_vase_01']), None, (x + .6, 22.6, z + .17), alto=3.0); x += 2.2; continue
            h = 1.9 + R.random() * 1.5; c = R.choice(['#5a2a12', '#123f34', '#b8862f', '#7a1f28', '#dcd2bf', '#1d2a55', '#31461f']); torno([(.30, 0), (.33, .05), (.33, h * .62), (.12, h * .78), (.12, h), (.0, h)], M(c, .1, coat=.8), 20, loc=(x, 22.5 + R.random() * .6, z + .17)); x += .82 + R.random() * .25
    for x, y, z in ((-7.5, 15, 13.5), (.2, 17, 15.5), (7.8, 14, 14.2), (-3.4, 20, 11.2), (4.8, 20.4, 10.4)): tubo([(x, y, 30), (x, y, z + .9)], [.05] * 2, M('#111', .5)); torno([(.2, 1.0), (.4, .9), (1.5, -.3), (1.55, -.4), (.3, .8), (0, .8)], M('#2a2228', .3, .6, coat=.5), loc=(x, y, z)); bola(.48, M('#ffcf8a', .3, emit=22), 24, loc=(x, y, z - .25)); luz((x, y, z - 1.0), (x, y + 4, 0), 900, .8, '#ffb870', 'POINT')
