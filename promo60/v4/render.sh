#!/bin/bash
set -e
cd "$(dirname "$0")"
for id in Vertical Horizontal; do
npx remotion render index.jsx "$id" "Takuna-$id.mp4" --concurrency=4 --crf=16 --audio-bitrate=256k --jpeg-quality=97
done
