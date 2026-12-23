#!/usr/bin/env python3
"""Arma el MP4 final de «Delivery Rush: ahora también lo grande» (copiado de Delivery Rush: clientes).

Empalma el render completo con los tramos que se volvieron a renderizar
(cada tramo reemplaza sus cuadros exactos), le pone la mezcla de audio y
saca dos archivos: el final y uno de 20 MB o menos para la Biblioteca.

    python3 armar.py completo.mp4 salida/ [tramo.mp4:inicio ...]

    ejemplo: python3 armar.py render.mp4 salida/ tramo-pago.mp4:26.11
"""
import subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
FPS = 30
DUR = 47.31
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
    final = salida / "delivery-rush-lo-grande.mp4"
    ff([*inputs, "-filter_complex", ";".join(filt), "-map", "[v]", "-map", f"{a}:a", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-tune", "grain",
        "-c:a", "aac", "-b:a", "256k", "-t", str(DUR), "-movflags", "+faststart", str(final)])
    # Versión para la Biblioteca: dos pasadas a la tasa que deja el archivo bajo 20 MB.
    # (Auditor v12: bloques en los fondos morados lisos. «animation» y aq-mode 3
    # le dan más bits a los degradados planos; la tasa no puede subir por el tope de 20 MB.)
    bib = salida / "delivery-rush-lo-grande-biblioteca.mp4"
    # El audio se copia tal cual del final (auditor, 4.ª pasada: al recodificarlo
    # quedaba en -17.2 LUFS, distinto del original); 256k de audio, el resto video.
    kbps = int((18.2 * 8 * 1024) / DUR) - 256
    log = salida / "x264pass"
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-tune", "animation", "-x264-params", "aq-mode=3", "-pass", "1", "-passlogfile", str(log), "-an", "-f", "mp4", "/dev/null"])
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-tune", "animation", "-x264-params", "aq-mode=3", "-pass", "2", "-passlogfile", str(log), "-c:a", "copy", "-movflags", "+faststart", str(bib)])
    for p in salida.glob("x264pass*"):
        p.unlink()
    # Portada propia (auditor, 5.ª pasada: un cuadro del video traía el subtítulo
    # cortado a media frase): portada.py la arma desde la vista previa, sin
    # subtítulo y con título. Si el servidor de vista previa no está, queda un
    # cuadro del video como respaldo.
    try:
        subprocess.run([sys.executable, str(Path(__file__).with_name("portada.py")), str(salida / "portada.jpg")], check=True, timeout=300)
    except Exception:
        print("aviso: sin servidor de vista previa en 8790; la portada es un cuadro del video")
        ff(["-ss", "31.6", "-i", str(final), "-frames:v", "1", "-q:v", "2", str(salida / "portada.jpg")])
    for f in (final, bib):
        print(f, round(f.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
