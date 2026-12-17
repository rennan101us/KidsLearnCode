#!/bin/bash
set -e
cd "$(dirname "$0")"
for orientation in Horizontal Vertical; do
  npx remotion render index.jsx "$orientation" "Takuna-$orientation.mp4" --concurrency=4 --crf=18 --audio-bitrate=256k
done
