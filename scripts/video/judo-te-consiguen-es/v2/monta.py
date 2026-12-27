"""Une los cuadros ya montados (salida/v.mp4) con cada mezcla, a -16 LUFS. python3 monta.py"""
import subprocess, json
for i, fin in ((1, ''), (2, '-cancion-B')):
    w = f'salida/mezcla-{i}.wav'; r = subprocess.run(['ffmpeg', '-i', w, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    af = f"loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']},aresample=48000"
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'salida/v.mp4', '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-t', '30', '-movflags', '+faststart', f'salida/te-consiguen-borrador-2{fin}.mp4'], check=True)
