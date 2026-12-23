X=/home/user/grandimi/video/public/sfx; V=${1:-v_adix.mp4}
# un seul whoosh, comme demandé ; musique maison discrète
E="pop:0:.2 tick:.35:.2 pop:2.167:.25 pop:3.733:.25 pop:5.567:.25 tick:5.72:.15 tick:5.83:.15 tick:5.94:.15 tick:6.05:.15 tick:6.16:.15 roulement:7:.13 roulement:7.84:.13 roulement:8.68:.13 roulement:9.4:.15 roulement:9.95:.17 whoosh:10.35:.25 slam:10.57:.22 ding:10.75:.16 pop:12.8:.25"
I="";F="[1:a]aresample=48000,volume=.42,afade=t=out:st=14.3:d=0.5[m];";M="[m]";n=2
for e in $E; do IFS=: read s t g <<<"$e"; I="$I -i $X/$s.wav"; d=$(python3 -c "print(int($t*1000))"); F="$F[$n:a]aresample=48000,volume=$g,adelay=$d:all=1[a$n];"; M="$M[a$n]"; n=$((n+1)); done
ffmpeg -v error -y -framerate 30 -i f_ad/%04d.jpg -i $X/music.wav $I -filter_complex "$F${M}amix=inputs=$((n-1)):duration=first:normalize=0,volume=1.8,alimiter=limit=.95[a]" -map 0:v -map "[a]" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 16 -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t 14.8 -movflags +faststart $V
