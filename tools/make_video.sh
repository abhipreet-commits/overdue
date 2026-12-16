#!/bin/bash
# Builds walkthrough.mp4: screenshots each step of tools/frames.html with headless Chrome,
# then joins them with crossfades using ffmpeg.
# Usage (from the overdue folder): bash tools/make_video.sh
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FFMPEG="${FFMPEG:-$(command -v ffmpeg || echo ~/bin/ffmpeg)}"
OUT=$(mktemp -d)
PORT=8766
python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 & SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1

STEPS=9
for i in $(seq 0 $((STEPS - 1))); do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,800 \
    --virtual-time-budget=6000 --screenshot="$OUT/f$i.png" \
    "http://127.0.0.1:$PORT/tools/frames.html?step=$i" >/dev/null 2>&1
  echo "frame $i"
done

# Each frame shows for HOLD seconds, with a FADE-second crossfade into the next.
HOLD=4.5; FADE=0.5
inputs=(); filter=""; prev="[0:v]"
for i in $(seq 0 $((STEPS - 1))); do inputs+=(-loop 1 -t $HOLD -i "$OUT/f$i.png"); done
for i in $(seq 1 $((STEPS - 1))); do
  offset=$(python3 -c "print(round($i*($HOLD-$FADE),2))")
  filter+="${prev}[$i:v]xfade=transition=fade:duration=$FADE:offset=$offset[v$i];"
  prev="[v$i]"
done
filter+="${prev}format=yuv420p[out]"
"$FFMPEG" -y -loglevel error "${inputs[@]}" -filter_complex "$filter" -map "[out]" \
  -r 30 -c:v libx264 -preset slow -crf 26 -movflags +faststart walkthrough.mp4
cp "$OUT/f0.png" walkthrough-poster.png
echo "done: $(du -h walkthrough.mp4 | cut -f1)"
