"""Original, synthesized music + SFX (no third-party assets), ducked under narration."""
import os, sys, json, wave, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "build")
SR = 44100
story = json.load(open(os.path.join(ROOT, "story.json")))
T = json.load(open(os.path.join(B, "timings.json")))
dur = T["duration"]
N = int(SR * dur)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def env(n, a=0.01, r=0.2):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def tone(f, d, vol=0.3, a=0.01, r=0.2):
    t = np.arange(int(SR * d)) / SR
    return np.sin(2 * np.pi * f * t) * env(len(t), a, r) * vol
def noise(d, vol=0.3, a=0.01, r=0.2, lp=None):
    x = rng.standard_normal(int(SR * d))
    if lp:  # one-pole lowpass
        k = np.exp(-2 * np.pi * lp / SR); y = np.zeros_like(x); s = 0
        for i in range(len(x)): s = (1 - k) * x[i] + k * s; y[i] = s
        x = y / (np.abs(y).max() + 1e-9)
    return x * env(len(x), a, r) * vol
def sweep(f0, f1, d, vol=0.3):
    t = np.arange(int(SR * d)) / SR
    f = np.linspace(f0, f1, len(t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.02, d * 0.5) * vol

def _sum(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

def sfx(name):
    if name == "hum": return _sum(tone(110, 3.0, .10, .5, 1.5), tone(165, 3.0, .05, .5, 1.5))
    if name == "shimmer": return sum(tone(f, 1.6, .06, .05, 1.2) for f in (1320, 1760, 2349, 2637))
    if name == "steps":
        out = np.zeros(int(SR * 2.4))
        for k in range(4):
            s = noise(.12, .5, .002, .1, lp=500); i = int(k * .5 * SR); out[i:i + len(s)] += s
        return out
    if name == "blip": return sweep(500, 900, .18, .25)
    if name == "creak": return sweep(180, 320, .9, .18) * (1 + .5 * np.sin(2 * np.pi * 14 * np.arange(int(SR * .9)) / SR))
    if name == "whoosh": return noise(.9, .45, .25, .5, lp=2500)
    if name == "click": return _sum(noise(.04, .7, .001, .03, lp=6000), tone(900, .04, .2, .001, .03))
    if name == "thud": return _sum(tone(55, .7, .9, .002, .6), noise(.25, .5, .001, .2, lp=200))
    if name == "tick": return tone(1800, .03, .25, .001, .02)
    if name == "sting": return _sum(tone(220, 1.4, .25, .02, 1.2), tone(233, 1.4, .25, .02, 1.2), tone(110, 1.4, .3, .02, 1.2))
    if name == "glitch":
        x = noise(.35, .35, .002, .05); x[::7] *= -1; return x * (rng.random(len(x)) > .3)
    if name == "piano": return tone(392, 1.6, .25, .005, 1.4) + tone(784, 1.6, .06, .005, 1.4)
    if name == "chime": return tone(1046, 1.2, .2, .005, 1.0) + tone(1568, 1.2, .1, .005, 1.0)
    if name == "boing": return sweep(250, 600, .3, .35)
    if name == "pop": return sweep(800, 300, .08, .5)
    if name == "ding": return tone(1568, 1.4, .3, .002, 1.3) + tone(2093, 1.4, .15, .002, 1.3)
    raise SystemExit("unknown sfx " + name)

fx = np.zeros(N)
for beat, tb in zip(story["beats"], T["beats"]):
    for off, name in beat.get("sfx", []):
        s = sfx(name); i = int((tb["start"] + off) * SR)
        if i < N: fx[i:i + len(s)] += s[:N - i]

# Music: soft A-minor pad + slow arpeggio, original.
pad = np.zeros(N)
for f in (110, 164.81, 220, 261.63):
    pad += np.sin(2 * np.pi * f * t_all + 0.4 * np.sin(2 * np.pi * 0.2 * t_all)) * 0.05
pad *= (0.7 + 0.3 * np.sin(2 * np.pi * t_all / 8))
arp = np.zeros(N); notes = [220, 261.63, 329.63, 392, 329.63, 261.63]
step = 0.5
for k in range(int(dur / step)):
    s = tone(notes[k % len(notes)], .45, .05, .005, .35); i = int(k * step * SR)
    if i + len(s) <= N: arp[i:i + len(s)] += s
music = (pad + arp)
bed = music * 0.55 + fx * 0.9
bed /= max(1.0, np.abs(bed).max() / 0.9)
def wr(p, x):
    with wave.open(p, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
wr(os.path.join(B, "bed.wav"), bed)

nar = os.path.join(B, "narration_lifted.wav")
if not os.path.exists(nar): sys.exit("ERROR: narration_lifted.wav missing (run narrate.py first)")
out = os.path.join(B, "mix.wav")
flt = (f"[1:a]apad=whole_dur={dur:.3f},asplit=2[n1][n2];[0:a][n1]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=350[duck];"
       f"[duck][n2]amix=inputs=2:duration=first:normalize=0,atrim=0:{dur:.3f},alimiter=limit=0.95[o]")
print("mixing...", flush=True)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", os.path.join(B, "bed.wav"), "-i", nar,
                "-filter_complex", flt, "-map", "[o]", "-t", f"{dur:.3f}", out], check=True, timeout=300, stdin=subprocess.DEVNULL)
print("mix ok", out)
