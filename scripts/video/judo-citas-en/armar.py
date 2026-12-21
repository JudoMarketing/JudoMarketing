#!/usr/bin/env python3
"""Arma el MP4 final de «Judo Marketing: plan Citas» (copiado de delivery-rush-clientes-es/armar.py).

Empalma el render completo con los tramos que se volvieron a renderizar
(cada tramo reemplaza sus cuadros exactos), le pone la mezcla de audio y saca:
el final, uno de 20 MB o menos para la Biblioteca y la portada (portada.py).

    python3 armar.py hf/renders/completo.mp4 salida/ [tramo.mp4:inicio ...]

Nombres: judo-citas(.mp4|-biblioteca.mp4) en español, judo-citas-en(...) en inglés.
"""
import json, shutil, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
FPS = 30
DUR = json.load(open(AQUI / "tiempos.json"))["duracion"]
LANG = (AQUI / "idioma.txt").read_text().strip()
NOMBRE = "judo-citas" if LANG == "es" else "judo-citas-en"
MEZCLA = AQUI / "hf" / "assets" / "audio" / "mezcla.wav"


def frames(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout
    return int(out.strip())


def ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def main():
    completo, salida = Path(sys.argv[1]), Path(sys.argv[2])
    salida.mkdir(parents=True, exist_ok=True)
    tramos = []
    for arg in sys.argv[3:]:
        f, ini = arg.rsplit(":", 1)
        tramos.append((Path(f), round(float(ini) * FPS)))
    tramos.sort(key=lambda x: x[1])
    total = frames(completo)
    inputs, filt, partes, pos = ["-i", str(completo)], [], [], 0
    for k, (f, ini) in enumerate(tramos):
        n = frames(f)
        if ini > pos:
            filt.append(f"[0:v]trim=start_frame={pos}:end_frame={ini},setpts=PTS-STARTPTS[p{len(partes)}]"); partes.append(f"[p{len(partes)}]")
        inputs += ["-i", str(f)]
        filt.append(f"[{k + 1}:v]setpts=PTS-STARTPTS[p{len(partes)}]"); partes.append(f"[p{len(partes)}]")
        pos = ini + n
        print(f"tramo {f.name}: cuadros {ini} a {pos - 1}")
    if pos < total:
        filt.append(f"[0:v]trim=start_frame={pos},setpts=PTS-STARTPTS[p{len(partes)}]"); partes.append(f"[p{len(partes)}]")
    filt.append("".join(partes) + f"concat=n={len(partes)}:v=1:a=0,fps={FPS},format=yuv420p[v]")
    inputs += ["-i", str(MEZCLA)]
    a = len(tramos) + 1
    final = salida / f"{NOMBRE}.mp4"
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[v]", "-map", f"{a}:a", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
        "-c:a", "aac", "-b:a", "256k", "-t", str(DUR), "-movflags", "+faststart", str(final)])
    # Biblioteca: dos pasadas a la tasa que deja el archivo bajo 20 MB; el audio se copia tal cual.
    bib = salida / f"{NOMBRE}-biblioteca.mp4"
    if final.stat().st_size < 19.5e6:
        # El final ya pesa menos de 20 MB: la Biblioteca lleva el mismo archivo.
        shutil.copyfile(final, bib)
    else:
        biblioteca(final, bib, salida)
    try:
        subprocess.run([sys.executable, str(AQUI / "portada.py"), str(salida / "portada.jpg")], check=True, timeout=300)
    except Exception as e:
        print("aviso: la portada no salió de portada.py:", e)
    for f in (final, bib):
        print(f, round(f.stat().st_size / 1e6, 1), "MB")


def biblioteca(final, bib, salida):
    kbps = min(int((18.2 * 8 * 1024) / DUR) - 256, 8000)
    log = salida / "x264pass"
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-tune", "animation", "-x264-params", "aq-mode=3", "-pass", "1", "-passlogfile", str(log), "-an", "-f", "mp4", "/dev/null"])
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-tune", "animation", "-x264-params", "aq-mode=3", "-pass", "2", "-passlogfile", str(log), "-c:a", "copy", "-movflags", "+faststart", str(bib)])
    for p in salida.glob("x264pass*"):
        p.unlink()


if __name__ == "__main__":
    main()
