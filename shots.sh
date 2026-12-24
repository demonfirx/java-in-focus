#!/bin/sh
# quick look: sh shots.sh monas "hero cup" 640x400 16
N=$1; mkdir -p build/look/$N; A=""; for c in $2; do A="$A --cam $c"; done
build/wonders.exe build/scenes/$N build/look/$N $A --res ${3:-640x400} --spp ${4:-16}
F=""; for c in $2; do F="$F $c"; done
.venv/Scripts/python -c "
import sys;from PIL import Image
n=sys.argv[1];I=[Image.open(f'build/look/{n}/{c}.ppm') for c in sys.argv[2:]];w,h=I[0].size;k=min(len(I),3);S=Image.new('RGB',(w*k,h*-(-len(I)//k)))
[S.paste(im,(w*(i%k),h*(i//k))) for i,im in enumerate(I)];S.save(f'build/look/{n}.png')" $N $F
