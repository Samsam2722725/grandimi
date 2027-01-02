# V47 : D=dossier de hnp.html + photo.jpg ; son = celui de la référence, coupé avant l'écran de fin TikTok
# plans fixes : une seule image calculée par plan, recopiée ensuite
rm -rf f_hnp; for L in 0,24,54,81,105,106 107,108,109,112,113,114 115,116,139,166 195,224,251,280; do D=$PWD/w NB=308 node ../k7/meme_cta_images.js hnp $(python3 -c "print(','.join(f'{int(n)/30:.4f}' for n in '$L'.split(',')))") </dev/null & done; wait
python3 - <<'P'
import os,shutil
for n in range(1,309):
    f=f'f_hnp/{n:04d}.jpg'
    if os.path.exists(f):d=f
    else:shutil.copy(d,f)
P
ffmpeg -v error -y -framerate 30 -i f_hnp/%04d.jpg -i ref.mp4 -filter_complex "[0:v]crop=1080:1080:0:0,format=gbrp,scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p[v];[1:a]aresample=48000,atrim=0:10.2,alimiter=limit=.98:level=false,afade=t=out:st=10.12:d=0.08,apad,atrim=0:10.2667[a]" -map '[v]' -map '[a]' -c:v libx264 -crf 13 -preset medium -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -t 10.2667 -movflags +faststart ../V47-moi-aussi.mp4 </dev/null
