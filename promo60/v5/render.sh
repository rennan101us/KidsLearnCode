#!/bin/bash
set -e
cd "$(dirname "$0")"
for id in Horizontal Vertical; do
  npx remotion render index.jsx "$id" "Takuna-$id.mp4" --concurrency=4 --crf=18 --audio-bitrate=256k
done
