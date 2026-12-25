#!/usr/bin/env bash
# 명령 한 번: 컴파일 → 소리 합성 → 900프레임 계산 → 인코딩 → renders/vNN.mp4 → output.mp4
#   ./make.sh          새 버전을 만들고 output.mp4 로 복사
#   ./make.sh draft    새 버전만 만든다(output.mp4 는 그대로)
# 필요한 것: C++17 컴파일러(g++ 또는 clang++), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build renders checks
CXX="${CXX:-$(command -v g++ || command -v clang++)}"
echo "[1/4] 컴파일"
"$CXX" -O3 -march=native -std=c++17 -pthread -w src/main.cpp -o build/portrait 2>/dev/null || "$CXX" -O3 -std=c++17 -pthread -w src/main.cpp -o build/portrait
n=1; while [ -e "renders/$(printf 'v%02d' $n).mp4" ]; do n=$((n+1)); done; V=$(printf 'v%02d' $n)
echo "[2/4] 소리 합성"
./build/portrait audio "build/$V.wav"
echo "[3/4] 프레임 계산과 인코딩 → renders/$V.mp4"
./build/portrait video | ffmpeg -hide_banner -loglevel error -y \
  -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 30 -i - -i "build/$V.wav" \
  -map 0:v -map 1:a -frames:v 900 \
  -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+bicubic,format=yuv420p" \
  -c:v libx264 -profile:v high -level 4.2 -preset slow -crf 15 -x264-params aq-mode=3:aq-strength=0.9:deblock=-1,-1 -maxrate 45M -bufsize 60M -g 30 -bf 2 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 320k -ar 48000 -ac 2 -t 30 -movflags +faststart "renders/$V.mp4"
echo "[4/4] 확인"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames,duration,sample_rate,channels -of compact "renders/$V.mp4"
if [ "${1:-}" != "draft" ]; then cp "renders/$V.mp4" output.mp4; echo "output.mp4 ← renders/$V.mp4"; fi
