#!/bin/bash
set -e
for id in Horizontal;do
../node_modules/.bin/remotion render index.jsx "$id" "revisao-$id.mp4" --browser-executable="$(find "$HOME/Library/Caches/ms-playwright" -name chrome-headless-shell -type f |head -1)" --concurrency=5 --crf=16 --audio-bitrate=256k --jpeg-quality=97
done
