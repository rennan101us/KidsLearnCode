#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
src=docs/takuna/prologo-cartoon/prologo-takuna-animado-v19.mp4
mkdir -p 'downloaded tools/tmp' assets/videos
work=$(mktemp -d 'downloaded tools/tmp/prologue.XXXXXX')
trap 'rm -rf "$work"' EXIT
encode() {
  local height=$1 rate=$2 pass
  for pass in 1 2; do
    set -- -vf "scale=-2:$height:flags=lanczos" -c:v libx264 -preset medium -threads 6 -pix_fmt yuv420p -b:v "${rate}k" -maxrate "$((rate*2))k" -bufsize "$((rate*3))k" -g 48 -pass "$pass" -passlogfile "$work/$height"
    if [ "$pass" = 1 ]; then
      ffmpeg -nostdin -v error -y -i "$src" "$@" -an -f null /dev/null
    else
      ffmpeg -nostdin -v error -y -i "$src" "$@" -af volume=3dB -c:a aac -b:a 160k -movflags +faststart "$work/$height.mp4"
      mv "$work/$height.mp4" "assets/videos/takuna-v19-$height.mp4"
    fi
  done
}
encode 1080 4050 &
pid=$!
encode 720 1840
wait "$pid"
