# voix devant, musique basse, peu de bruitages (un seul whoosh)
X=/home/user/grandimi/video/public/sfx; V=${1:-VIDEO-7-pieds.mp4}
E="pop:1.45:.22 pop:3.05:.22 pop:4.55:.2 slam:4.62:.12 pop:7.5:.22 pop:9.5:.24 pop:10.46:.26 tick:11.5:.2 tick:12.68:.25 sparkle:13.55:.3 pop:15.4:.18 pop:17.24:.24 tick:18.85:.2 whoosh:21.84:.22 ding:22.35:.16"
I="";F="[1:a]aresample=48000,highpass=f=90,acompressor=threshold=0.12:ratio=3:attack=5:release=80:makeup=2,volume=1.5[v];[2:a]aresample=48000,volume=.17,afade=t=out:st=26.2:d=0.6[m];";M="[v][m]";n=3
for e in $E; do IFS=: read s t g <<<"$e"; I="$I -i $X/$s.wav"; d=$(python3 -c "print(int($t*1000))"); F="$F[$n:a]aresample=48000,volume=$g,adelay=$d:all=1[a$n];"; M="$M[a$n]"; n=$((n+1)); done
ffmpeg -v error -y -framerate 30 -i f_pf/%04d.jpg -i pi/voix.wav -i $X/music.wav $I -filter_complex "$F${M}amix=inputs=$((n-1)):duration=longest:normalize=0,volume=0.9,alimiter=limit=0.84:level=false[a]" -map 0:v -map "[a]" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 17 -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t 26.8 -movflags +faststart $V
