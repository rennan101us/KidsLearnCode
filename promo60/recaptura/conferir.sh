#!/bin/bash
set -e
for id in Vertical Horizontal;do
file="Takuna-$id.mp4"
until grep -q "^+ .*Takuna-$id.mp4" /tmp/new60;do sleep 2;done
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of csv "$file"
size=126:224
if [ "$id" = Horizontal ];then size=240:135;fi
ffmpeg -y -v error -xerror -i "$file" -vf "fps=1/2,scale=$size,tile=6x5" /tmp/$id.jpg
ffmpeg -hide_banner -xerror -i "$file" -af ebur128=peak=true -vn -f null - 2>&1 |tail -15
done
