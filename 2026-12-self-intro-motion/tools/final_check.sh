#!/usr/bin/env bash
# 완성본 규격·소리·깜빡임 검사: final_check.sh output.mp4 결과폴더
set -e; IN="$1"; D="$2"; mkdir -p "$D"; T="$(dirname "$0")"
( ffprobe -v error -count_frames -show_entries format=duration,size,bit_rate:stream=codec_name,profile,level,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration,sample_rate,channels,color_space,color_range,field_order -of default=nw=1 "$IN" > "$D/probe.txt" ) &
( ffmpeg -hide_banner -nostats -i "$IN" -vn -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -A20 Summary > "$D/ebur128.txt" ) &
( python3 "$T/sound_check.py" "$IN" > "$D/sound_check.txt" ) &
( python3 "$T/sound_view.py" "$IN" "$D/sound.png" ) &
( python3 "$T/flash_check.py" "$IN" > "$D/flash.txt" ) &
( ffmpeg -v error -i "$IN" -f null - 2> "$D/decode_errors.txt" ) &
wait; cat "$D/probe.txt" "$D/ebur128.txt" "$D/flash.txt"; echo "decode errors: $(wc -l < "$D/decode_errors.txt")"; head -1 "$D/sound_check.txt"
