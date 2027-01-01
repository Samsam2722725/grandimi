#!/bin/bash
# monte-reaction.sh <original.mp4> <reaction.mp4> <dossier images> <sortie.mp4> : cris de la réaction (×1,1) devant, chanson derrière jusqu'à 9,98 s
ffmpeg -v error -y -framerate 30 -i "$3/%03d.png" -i "$1" -i "$2" -filter_complex \
"[1:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:9.98,volume=-8dB,afade=t=out:st=9.2:d=0.78,apad[c];[2:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:13.86,atempo=1.1,volume=1.5dB,apad[r];[c][r]amix=inputs=2:normalize=0,alimiter=limit=0.84:level=0[a];[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 15 -preset medium -r 30 -t 12.6 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart "$4"
