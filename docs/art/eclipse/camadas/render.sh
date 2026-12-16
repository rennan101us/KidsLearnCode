#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if ! node -e "require('@napi-rs/canvas')" 2>/dev/null; then npm install --prefix "$tmp" @napi-rs/canvas@1.2.1 --no-audit --no-fund; export NODE_PATH="$tmp/node_modules"; fi
clang++ -std=c++17 -O3 water.cpp -o "$tmp/render"
node scene.cjs | "$tmp/render" | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1672x941 -r 30 -i - -vf scale=1664:936 -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -movflags +faststart B-final.mp4

# Publish the loop and matching first frame to the homepage.
assets=../../../../assets
hero_filter='scale=2560:1440:flags=lanczos,unsharp=5:5:0.25:5:5:0'
ffmpeg -loglevel error -y -i B-final.mp4 -vf "$hero_filter" -frames:v 1 -q:v 2 "$assets/homepage/hero-poster.jpg"
ffmpeg -loglevel error -y -i B-final.mp4 -vf "$hero_filter" -an -c:v libx264 -threads 8 -preset medium -crf 19 -pix_fmt yuv420p -movflags +faststart "$assets/videos/ilha-lua-hero-1440p.mp4"
ffmpeg -loglevel error -y -i B-final.mp4 -vf "$hero_filter" -an -c:v libvpx-vp9 -b:v 0 -crf 27 -row-mt 1 -threads 6 -speed 4 "$assets/videos/ilha-lua-hero-1440p.webm"
ffmpeg -loglevel error -y -i B-final.mp4 -an -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -movflags +faststart "$assets/videos/ilha-lua-hero.mp4"
ffmpeg -loglevel error -y -i B-final.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 31 -row-mt 1 -threads 6 -speed 4 "$assets/videos/ilha-lua-hero.webm"
