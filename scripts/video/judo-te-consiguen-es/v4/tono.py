from barberia import *
EXPO = .1
def arma():
    b = Barberia(); calle(); b.luces(1); cielo('#f2d9b8', .9, '#8fb4e8'); luz((-3, -6, 5), (0, 0, 1), 500, 2, '#fff1de', refl=False)
    T = Muneco('miel', 'barbero', '#2b1a14', '#ece5d9', tipo='camisa', bigote=1, delantal='#2b2433', zap='#5a3420', loc=(-.45, -.75, 0), esc=1.12); T.brazo('d', (-.10, -.24, .74), (1, .2, -.6)); T.brazo('i', (.10, -.25, .70), (1, .2, -.6)); T.cara('abierta', .7); T.cabeza(6, 0, 3); c = Camara(50, 4)
    return lambda t: c((-.1, -4.2, 1.45), (-.30, 0, 1.45), 50, foco=(-.45, -.9, 1.3))
