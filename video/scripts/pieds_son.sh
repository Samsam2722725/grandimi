# voix devant, musique basse, peu de bruitages (un seul whoosh)
X=/home/user/grandimi/video/public/sfx; V=${1:-VIDEO-7-pieds.mp4}
E="pop:1.2:.2 pop:2.84:.2 pop:4.42:.18 slam:4.5:.11 pop:7.22:.2 pop:9.82:.22 pop:10.7:.24 tick:11.75:.18 tick:13.1:.24 sparkle:14.05:.28 pop:16:.16 pop:18.32:.22 tick:19.75:.18 whoosh:22.8:.2 ding:23.3:.14"
I="";F="[1:a]aresample=48000,highpass=f=90,acompressor=threshold=0.12:ratio=3:attack=5:release=80:makeup=1.4,volume=1.25[v];[2:a]aresample=48000,volume=.17,afade=t=out:st=26.8:d=0.6[m];";M="[v][m]";n=3
for e in $E; do IFS=: read s t g <<<"$e"; I="$I -i $X/$s.wav"; d=$(python3 -c "print(int($t*1000))"); F="$F[$n:a]aresample=48000,volume=$g,adelay=$d:all=1[a$n];"; M="$M[a$n]"; n=$((n+1)); done
ffmpeg -v error -y -framerate 30 -i f_pf/%04d.jpg -i pi/lucas.wav -i $X/music.wav $I -filter_complex "$F${M}amix=inputs=$((n-1)):duration=longest:normalize=0,volume=1.75,alimiter=limit=0.84:level=false[a]" -map 0:v -map "[a]" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 17 -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t 27.4 -movflags +faststart $V
