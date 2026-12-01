#!/usr/bin/env bash
# Full pipeline: ElevenLabs narration -> audio mix -> frames -> MP4 -> verify
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -u scripts/narrate.py
python3 -u scripts/mix_audio.py
(cd render && node render.js)
ffmpeg -v error -y -i build/video_silent.mp4 -i build/mix.wav -c:v copy -c:a aac -b:a 192k -shortest build/free_admin_pass.mp4
python3 scripts/verify.py build/free_admin_pass.mp4
