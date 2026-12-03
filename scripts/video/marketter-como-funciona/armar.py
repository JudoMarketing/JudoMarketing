#!/usr/bin/env python3.13
"""Une el render con la mezcla y saca los MP4 de entrega.

    python3.13 armar.py h-render.mp4 v-render.mp4 salida/
    python3.13 armar.py --hd h-render.mp4 v-render.mp4 salida/   # alta definición

- marketter-como-funciona.mp4           1920×1080, H.264 + AAC, 50 MB como máximo
- marketter-como-funciona-vertical.mp4  1080×1920, H.264 + AAC, 50 MB como máximo
- marketter-como-funciona-biblioteca.mp4  1280×720 liviano (menos de 20 MB) para la Biblioteca

Con --hd, para publicar en la web (Junior, 3 dic 2026): el horizontal para
desktop y el vertical para teléfono, 1080p a unos 2,2 Mb/s y audio a 192 kb/s,
85 MiB cada uno (bajo el límite de 100 MB de GitHub):
- marketter-como-funciona-hd-desktop.mp4    1920×1080
- marketter-como-funciona-hd-telefono.mp4   1080×1920

Se comprime en dos pasadas con el bitrate justo para no pasar de 47 MB
(un margen bajo los 50 MB del encargo). `-tune animation` y `aq-mode=3`
cuidan los degradados oscuros del fondo.
"""
import subprocess, sys, tempfile
from pathlib import Path

AQUI = Path(__file__).parent
MEZCLA = AQUI / "hf" / "assets" / "audio" / "mezcla.wav"


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                capture_output=True, text=True).stdout)


def dos_pasadas(src, dst, mb, audio_k, escala=None):
    d = dur(src)
    v_k = int(mb * 8 * 1024 / d - audio_k)
    vf = ["-vf", f"scale={escala}:flags=lanczos"] if escala else []
    comun = ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-b:v", f"{v_k}k", "-maxrate", f"{int(v_k * 2.2)}k",
             "-bufsize", f"{int(v_k * 4)}k", "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", "60", "-x264-params", "aq-mode=3"]
    with tempfile.TemporaryDirectory() as tmp:
        log = str(Path(tmp) / "pasada")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), *vf, *comun, "-pass", "1", "-passlogfile", log, "-an", "-f", "mp4", "/dev/null"], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-i", str(MEZCLA), *vf, *comun, "-pass", "2", "-passlogfile", log,
                        "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", f"{audio_k}k", "-ar", "48000",
                        "-shortest", "-movflags", "+faststart", str(dst)], check=True)
    print(f"{dst.name}: {dst.stat().st_size / 1e6:.1f} MB  ({v_k} kb/s de video)")


def main():
    hd = "--hd" in sys.argv
    args = [a for a in sys.argv[1:] if a != "--hd"]
    h, v, out = Path(args[0]), Path(args[1]) if len(args) > 2 else None, Path(args[-1])
    out.mkdir(parents=True, exist_ok=True)
    if hd:
        dos_pasadas(h, out / "marketter-como-funciona-hd-desktop.mp4", 85, 192)
        if v:
            dos_pasadas(v, out / "marketter-como-funciona-hd-telefono.mp4", 85, 192)
        return
    dos_pasadas(h, out / "marketter-como-funciona.mp4", 46.5, 160)
    if v:
        dos_pasadas(v, out / "marketter-como-funciona-vertical.mp4", 46.5, 160)
    dos_pasadas(h, out / "marketter-como-funciona-biblioteca.mp4", 18.5, 112, "1280:720")


if __name__ == "__main__":
    main()
