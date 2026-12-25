#!/usr/bin/env bash
# 완성된 mp4에서 연속 프레임을 뽑아 견본표로: strip.sh renders/v02.mp4 out.png 시작 끝 간격 [열 수] [폭]
set -e; D=$(mktemp -d); ffmpeg -v error -i "$1" -vf "select='between(n,$3,$4)*not(mod(n-$3,$5))',scale=640:360" -fps_mode passthrough -frame_pts 1 "$D/%04d.png"
python3 "$(dirname "$0")/sheet.py" "$2" "${6:-6}" "${7:-400}" "$D"/*.png; rm -r "$D"
