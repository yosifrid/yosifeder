#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
OUT_DIR="/opt/cursor/artifacts"
mkdir -p "$OUT_DIR"
VIDEO_RAW="$OUT_DIR/pinui-binui-raw.webm"
VIDEO_MP4="$OUT_DIR/pinui-binui-simulation.mp4"
PORT=3001

# Start server if not running
if ! curl -s -o /dev/null "http://localhost:$PORT/video.html" 2>/dev/null; then
  SESSION_NAME="serve-video"
  tmux -f /exec-daemon/tmux.portal.conf has-session -t "=$SESSION_NAME" 2>/dev/null || \
    tmux -f /exec-daemon/tmux.portal.conf new-session -d -s "$SESSION_NAME" -c "$(pwd)" -- "${SHELL:-zsh}" -l
  tmux -f /exec-daemon/tmux.portal.conf send-keys -t "$SESSION_NAME:0.0" "npx --yes serve . -p $PORT" C-m
  sleep 4
fi

# Use headless Chrome via puppeteer to record canvas
node scripts/record-cinematic.js

if [ -f "$VIDEO_RAW" ]; then
  ffmpeg -y -i "$VIDEO_RAW" \
    -c:v libx264 -preset fast -crf 20 \
    -pix_fmt yuv420p -movflags +faststart \
    "$VIDEO_MP4" 2>/dev/null
  echo "Video saved: $VIDEO_MP4"
  ls -lh "$VIDEO_MP4"
fi
