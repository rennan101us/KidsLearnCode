#!/bin/bash
set -e
for id in Vertical Horizontal;do
ffmpeg -y -loglevel error -i silent-$id.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart Takuna-$id.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of csv Takuna-$id.mp4
done
