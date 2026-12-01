"""ElevenLabs narration (mandatory provider) with word timestamps.
Reads ELEVENLABS_API_KEY from the environment. No fallback voice: any failure stops the build."""
import os, sys, json, base64, subprocess, requests

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "build")
os.makedirs(OUT, exist_ok=True)

story = json.load(open(os.path.join(ROOT, "story.json")))
v = story["voice"]
key = os.environ.get("ELEVENLABS_API_KEY")
if not key:
    sys.exit("ERROR: ELEVENLABS_API_KEY is not set (add it as a GitHub Actions secret).")
H = {"xi-api-key": key}

# Verify the voice is available to this account before generating.
r = requests.get(f"https://api.elevenlabs.io/v1/voices/{v['voice_id']}", headers=H, timeout=60)
if r.status_code != 200:
    sys.exit(f"ERROR: voice {v['voice_id']} not available to this account: {r.status_code} {r.text[:300]}")
print("Voice verified:", r.json().get("name"), v["voice_id"])

text = " ".join(b["narration"] for b in story["beats"])
open(os.path.join(OUT, "narration_script.txt"), "w").write(text + "\n")
r = requests.post(
    f"https://api.elevenlabs.io/v1/text-to-speech/{v['voice_id']}/with-timestamps",
    headers={**H, "Content-Type": "application/json"},
    json={"text": text, "model_id": v["model_id"], "voice_settings": v["voice_settings"]},
    timeout=300)
if r.status_code != 200:
    sys.exit(f"ERROR: ElevenLabs TTS failed: {r.status_code} {r.text[:500]}")
j = r.json()
master = os.path.join(OUT, "narration_master.mp3")   # untouched ElevenLabs output
open(master, "wb").write(base64.b64decode(j["audio_base64"]))

al = j["alignment"]
chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
words, cur, cs, ce = [], "", None, None
for c, s, e in zip(chars, st, en):
    if c.isspace():
        if cur: words.append({"w": cur, "start": cs, "end": ce}); cur = ""
        continue
    if not cur: cs = s
    cur += c; ce = e
if cur: words.append({"w": cur, "start": cs, "end": ce})

# Map words to beats by sequential word counts.
beats, i = [], 0
for b in story["beats"]:
    n = len(b["narration"].split())
    seg = words[i:i + n]; i += n
    beats.append({"id": b["id"], "start": seg[0]["start"]})
if i != len(words):
    sys.exit(f"ERROR: word count mismatch (script {i} vs aligned {len(words)})")
audio_end = words[-1]["end"]
for k in range(len(beats)):
    beats[k]["end"] = beats[k + 1]["start"] if k + 1 < len(beats) else audio_end + 3.0
beats[0]["start"] = 0.0
duration = audio_end + 3.0  # ending card holds ~3 s after the last word
if duration > 85:
    sys.exit(f"ERROR: narration is {duration:.1f}s; must be <= 85s. Trim the script in story.json.")
json.dump({"duration": duration, "estimated": False, "beats": beats, "words": words},
          open(os.path.join(OUT, "timings.json"), "w"), indent=1)

# Pitch-lifted COPY (tempo preserved). Master stays untouched.
p = v.get("pitch_lift", 1.0)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", master, "-af",
    f"asetrate=44100*{p},aresample=44100,atempo={1/p:.6f}", os.path.join(OUT, "narration_lifted.wav")], check=True, timeout=300, stdin=subprocess.DEVNULL)
print(f"OK: {len(words)} words, narration ends {audio_end:.2f}s, video {duration:.2f}s, pitch x{p}")
