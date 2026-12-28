#!/bin/bash
# cierra.sh <cuadros>  arma los dos MP4 (canción A y B) a -16 LUFS
cd "$(dirname "$0")"; python3 monta.py $1 salida/v.mp4 && python3 - <<'P'
import subprocess, json
for i, fin in ((1, ''), (2, '-cancion-B')):
    w = f'salida/mezcla-{i}.wav'; mide = lambda af: json.loads((lambda r: r[r.rindex('{'):r.rindex('}') + 1])(subprocess.run(['ffmpeg', '-i', w, '-af', af + 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr)); g = 0.
    for _ in range(4): af = f'volume={g:.2f}dB,aresample=192000,alimiter=limit=.80:attack=4:release=60:level=disabled,aresample=48000'; j = mide(af + ','); g += -16 - float(j['input_i'])  # ganancia fija y limitador: el volumen no baila
    print('ganancia', round(g, 2), 'volumen', j['input_i'], 'pico', j['input_tp'])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'salida/v.mp4', '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-t', '57', '-movflags', '+faststart', f'salida/te-consiguen-borrador-4{fin}.mp4'], check=True)
P
