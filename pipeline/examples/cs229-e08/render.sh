#!/usr/bin/env bash
# From this checkout only; never write to the approved E08-motion master.
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in
  preview) frames=1200 ;;
  full) frames=9108 ;;
  *) echo "usage: $0 preview|full" >&2; exit 2 ;;
esac
out="../../../local/renders/cs229-e08-reference"
mkdir -p "$out"
file="$out/$1.mp4"
node render.cjs "$1" | ffmpeg -nostdin -y -loglevel error \
  -f rawvideo -framerate 60 -pix_fmt rgba -s 1920x1080 -i - \
  -filter_threads 1 -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
  -c:v libx264 -threads 2 -preset veryfast -crf 15 -colorspace bt709 \
  -color_trc bt709 -color_primaries bt709 -an "$file"
actual=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$file")
[[ "$actual" == "$frames" ]] || { echo "Expected $frames frames; got $actual" >&2; exit 1; }
echo "$(realpath "$file") ($actual frames)"
