#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if ! node -e "require('@napi-rs/canvas')" 2>/dev/null; then npm install --prefix "$tmp" @napi-rs/canvas@1.2.1 --no-audit --no-fund; export NODE_PATH="$tmp/node_modules"; fi
clang++ -std=c++17 -O3 loop.cpp -o "$tmp/render"
node actors.cjs | "$tmp/render" | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1672x941 -r 30 -i - -vf scale=1664:936 -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -movflags +faststart B-loop.mp4
