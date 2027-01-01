#!/bin/bash
# monte.sh <original.mp4> <dossier des 60 images> <sortie.mp4> : 1080×1920 (page-blanc) ou 1080×2242 (page), 10 s (le jingle TikTok de l'original commence à 10,0 s)
ffmpeg -v error -y -stream_loop 4 -framerate 30 -i "$2/%02d.png" -i "$1" -map 0:v -map 1:a -af "atrim=0:9.98,afade=t=out:st=9.93:d=0.05,apad" \
 -vf "crop=1080:trunc(ih/2)*2:0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 14 -preset medium -r 30 -t 10 \
 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart "$3"
