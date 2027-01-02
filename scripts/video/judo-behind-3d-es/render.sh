#!/bin/bash
# Renderiza el video por tramos de 10 s (se puede cortar y volver a lanzar:
# salta los tramos que ya están). Uso: ./render.sh <carpeta> [trabajadores]
# Al final pega los tramos en <carpeta>/completo.mp4 sin recodificar.
set -e
OUT=$(realpath -m "$1"); W=${2:-2}; mkdir -p "$OUT"; cd "$(dirname "$0")/hf"
DUR=$(cd .. && python3 -c "import reloj; print(reloj.DUR)")
: > "$OUT/lista.txt"; i=0
while python3 -c "import sys; sys.exit(0 if $i*10 < $DUR else 1)"; do
  f="$OUT/t$(printf %02d $i).mp4"
  if [ ! -s "$f" ]; then
    npx --yes hyperframes@0.10.7 render --workers $W --crf 12 --start $((i*10)) --end $(python3 -c "print(min($i*10+10, $DUR))") -o "$f.tmp.mp4" > "$OUT/t$i.log" 2>&1
    mv "$f.tmp.mp4" "$f"; echo "$(date +%H:%M:%S) $f"
  fi
  echo "file '$f'" >> "$OUT/lista.txt"; i=$((i+1))
done
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/lista.txt" -c copy "$OUT/completo.mp4"
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$OUT/completo.mp4"
