#!/usr/bin/env python3
"""Arma el MP4 final de «VanVenture MIA 3D».

Une las dos mitades del render (0-21 s y 21-40 s, renders/correr.sh), les pone
la mezcla y saca tres archivos: el final, uno de menos de 20 MB para la
Biblioteca y la portada (el gancho a 1.4 s, ya con los dos titulares).

    python3 armar.py salida/
"""
import subprocess, sys
from pathlib import Path

AQUI = Path(__file__).parent
R = AQUI / "hf" / "renders"
MEZCLA = AQUI / "hf" / "assets" / "audio" / "mezcla.wav"
DUR = 40.2


def ff(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args], check=True)


def main():
    salida = Path(sys.argv[1] if len(sys.argv) > 1 else AQUI / "salida")
    salida.mkdir(parents=True, exist_ok=True)
    lista = R / "lista-final.txt"
    lista.write_text(f"file '{R / 'final-a.mp4'}'\nfile '{R / 'final-b.mp4'}'\n")
    unido = R / "final-unido.mp4"
    ff(["-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", str(unido)])
    final = salida / "vanventure-mia-3d.mp4"
    ff(["-i", str(unido), "-i", str(MEZCLA), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-t", str(DUR), "-movflags", "+faststart", str(final)])
    bib = salida / "vanventure-mia-3d-biblioteca.mp4"
    kbps = int((18.5 * 8 * 1024) / DUR) - 200
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-pass", "1", "-an", "-f", "mp4", "-passlogfile", str(R / "pase"), "/dev/null"])
    ff(["-i", str(final), "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-pass", "2", "-passlogfile", str(R / "pase"), "-c:a", "copy", "-movflags", "+faststart", str(bib)])
    ff(["-ss", "1.4", "-i", str(final), "-frames:v", "1", "-q:v", "2", str(salida / "portada.jpg")])
    for f in (final, bib):
        print(f.name, round(f.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
