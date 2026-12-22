# Une las escenas con transiciones, pone los subtítulos y el sonido.
# El sonido es salida/mezcla.wav (voz + música + efectos, de mezcla.py); si no
# existe, los efectos solos (salida/sonido.wav, como el video sin voz).
# Los subtítulos salen de salida/subs.json (subtitulos.py): cada placa entra con
# un fundido de 0.2 s al empezar una frase y cambia sin fundido dentro de ella.
# Uso: python3 montar.py [--biblioteca]
#   → salida/JuditoADS-video2-es.mp4
#   --biblioteca además saca salida/JuditoADS-video2-es-biblioteca.mp4 (menos de 20 MB, -crf 21)
import json, os, subprocess, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "salida")
FF = subprocess.run(["python3", "-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"], capture_output=True, text=True).stdout.strip()
escenas = json.load(open(f"{P}/escenas.json"))
X = 0.25
# La transición de entrada de cada escena, según su plantilla
transiciones = {"f02": "smoothleft", "f03": "fade", "f04": "circleopen", "f05": "zoomin", "f06": "smoothup",
                "f17": "zoomin", "f07": "smoothup", "f08": "slideup", "f09": "smoothleft", "f10": "smoothleft",
                "f11": "smoothleft", "f12": "zoomin", "f18": "zoomin", "f13": "smoothup", "f14": "fadeblack", "f16": "smoothup"}
# f14 (el precio) entra por negro: con zoomin se agrandaba la tarjeta clara del consejo y salían 4 cuadros grises
entradas = []
for e in escenas: entradas += ["-i", f"{P}/clips/{e['id']}.mp4"]
sonido = f"{P}/mezcla.wav" if os.path.exists(f"{P}/mezcla.wav") else f"{P}/sonido.wav"
entradas += ["-i", sonido]
n_audio = len(escenas)
filtros = []; prev = "[0:v]"; t = 0.0
for i, e in enumerate(escenas[1:], start=1):
    t += escenas[i - 1]["dur"]
    out = f"[v{i}]"
    filtros.append(f"{prev}[{i}:v]xfade=transition={transiciones.get(e['f'], 'fade')}:duration={X}:offset={t:.3f}{out}")
    prev = out
if os.path.exists(f"{P}/subs.json"):
    subs = json.load(open(f"{P}/subs.json", encoding="utf-8"))
    y = subs["y"]
    for k, s in enumerate(subs["subs"]):
        # Al cuadro exacto (60 por segundo): así un subtítulo termina en el mismo cuadro en que entra el siguiente
        c0, c1 = round(s["t0"] * 60), round(s["t1"] * 60)
        dur = (c1 - c0) / 60
        entradas += ["-loop", "1", "-framerate", "60", "-t", f"{dur + 0.05:.4f}", "-i", f"{P}/{s['png']}"]
        idx = n_audio + 1 + k
        fx = ""
        if s["entra"]: fx += f",fade=t=in:st=0:d={s['entra']}:alpha=1"
        if s["sale"]: fx += f",fade=t=out:st={max(0, dur - s['sale']):.3f}:d={s['sale']}:alpha=1"
        filtros.append(f"[{idx}:v]trim=end_frame={c1 - c0},format=rgba{fx},setpts=PTS-STARTPTS+{c0}/(60*TB)[s{k}]")
        filtros.append(f"{prev}[s{k}]overlay=0:{y}:eof_action=pass:format=auto[o{k}]")
        prev = f"[o{k}]"
filtros.append(f"{prev}format=yuv420p[vf]")
salida = f"{P}/JuditoADS-video2-es.mp4"
cmd = [FF, "-y", "-loglevel", "error", *entradas, "-filter_complex", ";".join(filtros), "-map", "[vf]", "-map", f"{n_audio}:a",
       "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-r", "60", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", salida]
subprocess.run(cmd, check=True)
print("listo:", salida, f"{os.path.getsize(salida) / 1e6:.1f} MB")
if "--biblioteca" in sys.argv:
    bib = f"{P}/JuditoADS-video2-es-biblioteca.mp4"
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", salida, "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-profile:v", "high",
                    "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", bib], check=True)
    print("biblioteca:", bib, f"{os.path.getsize(bib) / 1e6:.1f} MB")
