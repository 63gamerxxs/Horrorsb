// Frame-by-frame capture from headless Chromium piped into ffmpeg (silent video).
const { chromium } = require("playwright"); const { spawn } = require("child_process"); const fs = require("fs"); const path = require("path");
const root = path.resolve(__dirname, ".."); const B = path.join(root, "build");
const story = JSON.parse(fs.readFileSync(path.join(root, "story.json"))); const tm = JSON.parse(fs.readFileSync(path.join(B, "timings.json")));
const FPS = 30, only = process.env.FRAMES ? process.env.FRAMES.split(",").map(Number) : null; // FRAMES=t1,t2 -> stills in build/stills
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto("file://" + path.join(__dirname, "scene.html")); await pg.evaluate(([s, t]) => setup(s, t), [story, tm]);
  await pg.evaluate(() => document.fonts.ready);
  if (only) { fs.mkdirSync(path.join(B, "stills"), { recursive: true });
    for (const t of only) { await pg.evaluate(t => draw(t), t); fs.writeFileSync(path.join(B, "stills", `t${t}.png`), await pg.screenshot()); } await br.close(); return; }
  const out = path.join(B, "video_silent.mp4");
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS), out], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((process.env.MAXSEC ? +process.env.MAXSEC : tm.duration) * FPS);
  for (let f = 0; f < n; f++) { await pg.evaluate(t => draw(t), f / FPS); const buf = await pg.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); if (f % 150 === 0) console.log("frame", f, "/", n); }
  ff.stdin.end(); await new Promise(r => ff.on("close", r)); await br.close(); console.log("silent video done");
})();
