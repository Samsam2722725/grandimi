#!/bin/bash
# Mastering du mix final (voix + bruitages) : -14 LUFS, pic sous -3,5 dBTP, en 2 passes.
# Usage : scripts/perso_master.sh rendu/brut.mp4 rendu/final.mp4
set -e
J=$(ffmpeg -i "$1" -af loudnorm=I=-14:TP=-3.5:LRA=7:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i "$1" -c:v copy -af "loudnorm=I=-14:TP=-3.5:LRA=7:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k "$2"
ffmpeg -i "$2" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input (Integrated|True)"
