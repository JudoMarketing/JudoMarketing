#!/bin/bash
# tramos.sh <carpeta> <ancho> <muestras> [paso]  produce todo el video en 2 procesos; si se corta, sigue donde iba
cd "$(dirname "$0")"; export BLENDER_USER_RESOURCES=/opt/b/user PASO=${4:-1} H=2; F=(0 0 129 243 371 621 842 984 1305 1381 1448 1520); p() { for e in $*; do /opt/b/v/bin/python corre.py $e tramo $D ${F[e]} ${F[e+1]} $A $Q 2>&1 | grep -E "Error|line [0-9]" | grep -v CUEW; done; }
D=$1; A=$2; Q=$3; p ${LA:-1 4 6 9 8} & p ${LB:-10 2 3 5 7} & wait; ls $D | wc -l
