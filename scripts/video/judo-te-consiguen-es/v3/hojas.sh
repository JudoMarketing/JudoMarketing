#!/bin/bash
# hojas.sh <escena> <salida> t1,t2,t3,t4...  reparte los segundos en 4 procesos y junta
SC=/tmp/claude-0/s/218599840273/scratchpad; MU=${MU:-12}; export BLENDER_USER_RESOURCES=/opt/b/user; cd "$(dirname "$0")"; IFS=, read -ra T <<< "$3"; N=${#T[@]}; NP=${NP:-2}; for ((k=0;k<NP;k++)); do L=""; for ((i=k;i<N;i+=NP)); do L+="${T[i]},"; done; [ -n "$L" ] && (H=$((4/NP)) C=99 S=$MU /opt/b/v/bin/python corre.py $1 hoja $SC/q_$k.jpg ${L%,} 2>&1 | grep -E "Error|line [0-9]|^t " | grep -v CUEW ) & done; wait
python3 -I - $N ${C:-5} $SC $2 $NP <<'P'
import sys; from PIL import Image
N,C,S,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; K=int(sys.argv[5]); I=[Image.open(f'{S}/q_{k}.jpg') for k in range(min(K,N))]; w=I[0].width//len(range(0,N,K)); h=I[0].height; C=min(C,N); O=Image.new('RGB',(C*w,((N-1)//C+1)*h))
for i in range(N): O.paste(I[i%K].crop((i//K*w,0,i//K*w+w,h)),(i%C*w,i//C*h))
O.save(o,quality=92); print(O.size)
P
