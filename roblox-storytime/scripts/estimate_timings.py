"""TEST ONLY: fake timings from the storyboard (no ElevenLabs). Real builds use narrate.py."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
story = json.load(open(os.path.join(ROOT, "story.json")))
os.makedirs(os.path.join(ROOT, "build"), exist_ok=True)
S = story["est_starts"]; beats, words = [], []
for k, b in enumerate(story["beats"]):
    beats.append({"id": b["id"], "start": S[k], "end": S[k + 1]})
    ws = b["narration"].split(); span = (S[k + 1] - S[k]) - 0.4
    for n, w in enumerate(ws):
        words.append({"w": w, "start": S[k] + span * n / len(ws), "end": S[k] + span * (n + 1) / len(ws)})
json.dump({"duration": S[-1], "estimated": True, "beats": beats, "words": words},
          open(os.path.join(ROOT, "build", "timings.json"), "w"), indent=1)
print("estimated timings written (TEST ONLY)")
