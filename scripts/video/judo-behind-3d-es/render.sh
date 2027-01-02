#!/bin/bash
# Renderiza el video por tramos de 5 s (si se corta, se vuelve a lanzar igual y
# salta los tramos que ya están). Uso: ./render.sh <carpeta> [trabajadores]
# Al final pega los tramos en <carpeta>/completo.mp4 sin recodificar.
set -e
OUT=$(realpath -m "$1"); W=${2:-2}; mkdir -p "$OUT"; cd "$(dirname "$0")/hf"
DUR=$(cd .. && python3 -c "import reloj; print(reloj.DUR)")
: > "$OUT/lista.txt"; s=0
while python3 -c "import sys; sys.exit(0 if $s < $DUR - 0.01 else 1)"; do
  f="$OUT/s$(printf %03d $s).mp4"; g="$OUT/t$(printf %02d $((s/10))).mp4"
  # Un tramo viejo de 10 s (tNN.mp4) también vale.
  if [ $((s%10)) = 0 ] && [ -s "$g" ]; then echo "file '$g'" >> "$OUT/lista.txt"; s=$((s+10)); continue; fi
  if [ ! -s "$f" ]; then
    npx --yes hyperframes@0.10.7 render --workers $W --crf 12 --start $s --end $(python3 -c "print(min($s+5, $DUR))") -o "$f.tmp.mp4" > "$OUT/s$s.log" 2>&1
    mv "$f.tmp.mp4" "$f"; echo "$(date +%H:%M:%S) $f"
  fi
  echo "file '$f'" >> "$OUT/lista.txt"; s=$((s+5))
done
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/lista.txt" -c copy "$OUT/completo.mp4"
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$OUT/completo.mp4"
