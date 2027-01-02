#!/bin/bash
# Copia ligera de un video vertical para el sitio (720x1280, unos 8 MB por
# 100 s, empieza a sonar sin bajar entero). Uso: web.sh <video.mp4> <salida.mp4>
# El grano del video pesa mucho y en 720 no se ve: se suaviza antes de comprimir.
set -e
ffmpeg -y -v error -i "$1" -vf "hqdn3d=2:1.5:4:3,scale=720:1280:flags=lanczos" -c:v libx264 -preset medium \
  -crf 24 -maxrate 750k -bufsize 1500k -pix_fmt yuv420p -threads 2 -c:a aac -b:a 96k -movflags +faststart "$2"
ls -la "$2"
