#!/bin/bash
set -e
cd "$(dirname "$0")"
for id in Vertical; do
npx remotion render index.jsx "$id" "updated-$id.mp4" --browser-executable="$(find "$HOME/Library/Caches/ms-playwright" -name chrome-headless-shell -type f |head -1)" --muted --concurrency=5 --crf=16 --audio-bitrate=256k --jpeg-quality=97
done
