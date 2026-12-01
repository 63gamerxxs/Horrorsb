import json, subprocess, sys
f = sys.argv[1]
p = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", f]))
v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = [s for s in p["streams"] if s["codec_type"] == "audio"]
d = float(p["format"]["duration"]); errs = []
if (v["width"], v["height"]) != (1080, 1920): errs.append("size")
if v["codec_name"] != "h264": errs.append("video codec")
if not a or a[0]["codec_name"] != "aac": errs.append("audio codec")
if not 60 <= d <= 85: errs.append(f"duration {d:.1f}s outside 60-85")
bl = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-vf", "blackdetect=d=0.5:pix_th=0.05", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
if "black_start" in bl: errs.append("black frames: " + [l for l in bl.splitlines() if "black_start" in l][0])
vol = subprocess.run(["ffmpeg", "-i", f, "-af", "volumedetect", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
print(f"{v['width']}x{v['height']} {v['codec_name']} / {a[0]['codec_name'] if a else None}, {d:.2f}s, {v['r_frame_rate']} fps")
print([l.split("]")[1].strip() for l in vol.splitlines() if "mean_volume" in l or "max_volume" in l])
if errs: sys.exit("VERIFY FAILED: " + "; ".join(errs))
print("VERIFY OK")
