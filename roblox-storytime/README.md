# Roblox storytime video: "The Free Admin Pass"
Original vertical (1080x1920, <=85 s) Roblox-style storytime. Narration is ElevenLabs only
(Adam, `pNInz6obpgDQGcFmaJgB` (premade, works on the free API plan), eleven_multilingual_v2, stability 0.3, similarity 0.75, style 0.35,
speaker boost on, speed 1.2) plus a 1.25x pitch lift applied to a COPY (`narration_lifted.wav`);
`narration_master.mp3` is the untouched ElevenLabs output.

Run: GitHub -> Actions -> "Roblox Storytime Video" -> Run workflow (needs secret `ELEVENLABS_API_KEY`).
Download the `free-admin-pass` artifact.

- `story.json` story, beats, SFX cues, voice settings
- `scripts/narrate.py` verifies voice, generates narration + word timestamps (no fallback voice)
- `scripts/mix_audio.py` synthesized original music + SFX, ducked under narration
- `render/` canvas scene engine + headless-Chromium frame capture
- `scripts/verify.py` size/codec/duration/black-frame/audio checks
`scripts/estimate_timings.py` is test-only (fake timings, no ElevenLabs).
