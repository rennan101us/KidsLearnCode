#!/bin/bash
set -e
for id in Horizontal Vertical;do
src=revisao-$id.mp4
if [ "$id" = Vertical ];then src=revisao-Vertical.mp4;fi
ffmpeg -y -v error -i "$src" -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "final-$id.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of csv "final-$id.mp4"
ffmpeg -v error -xerror -i "final-$id.mp4" -f null -
mv "final-$id.mp4" "Takuna-$id.mp4"
done
