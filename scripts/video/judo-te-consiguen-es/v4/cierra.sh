#!/bin/bash
# cierra.sh <cuadros> [nombre]  arma el MP4 final con la canción «fiesta» (la que aprobó Junior el 31 dic) a -16 LUFS
cd "$(dirname "$0")"; python3 monta.py $1 salida/v.mp4 && python3 - "${2:-te-consiguen}" <<'P'
import subprocess, json, sys; sys.path.insert(0, '.'); import ritmo
for i in ("fiesta",):
    w = f'salida/mezcla-{i}.wav'; mide = lambda af: json.loads((lambda r: r[r.rindex('{'):r.rindex('}') + 1])(subprocess.run(['ffmpeg', '-i', w, '-af', af + 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr)); g = 0.
    for _ in range(4): af = f'volume={g:.2f}dB,aresample=192000,alimiter=limit=.80:attack=4:release=60:level=disabled,aresample=48000'; j = mide(af + ','); g += -16 - float(j['input_i'])  # ganancia fija y limitador: el volumen no baila
    print('ganancia', round(g, 2), 'volumen', j['input_i'], 'pico', j['input_tp'])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'salida/v.mp4', '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-t', f'{ritmo.DUR:.4f}', '-movflags', '+faststart', f'salida/{sys.argv[1]}.mp4'], check=True)
P
