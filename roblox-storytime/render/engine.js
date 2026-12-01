// Original Roblox-style blocky avatar scenes, drawn on 2D canvas. draw(t) is a pure function of time.
const W = 1080, H = 1920, cv = document.getElementById("c"), ctx = cv.getContext("2d");
let TM = null, ST = null;
const FONT = '"Montserrat","Poppins","DejaVu Sans",sans-serif';
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
function shade(c, a) { // lighten/darken hex
  const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, v + a));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const SKIN = { me: "#f1d6a8", kid: "#bfe3f5", fr1: "#c98b5a", fr2: "#e8b98a" };

function face(cx, cy, s, expr, t) {
  const ex = s * .2, ey = cy - s * .04, er = s * .075;
  ctx.fillStyle = "#1b1b1b"; ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = s * .018; ctx.lineCap = "round";
  const eye = (x, big) => {
    if (expr === "happy") { ctx.beginPath(); ctx.arc(x, ey + er, er * 1.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return; }
    if (expr === "sad") { ctx.beginPath(); ctx.arc(x, ey, er * .8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - er * 1.6, ey - er * 1.8); ctx.lineTo(x + er * 1.4, ey - er * 2.6); ctx.stroke(); return; }
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x, ey, er * (big ? 1.6 : 1.2), er * (big ? 1.8 : 1.3), 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1b1b1b"; ctx.beginPath(); ctx.arc(x + (expr === "look" ? er * .6 : 0), ey, er * (big ? .55 : .7), 0, 7); ctx.fill();
  };
  eye(cx - ex, expr === "shock"); eye(cx + ex, expr === "shock");
  ctx.fillStyle = "#1b1b1b";
  const my = cy + s * .2;
  if (expr === "shock") { ctx.beginPath(); ctx.ellipse(cx, my, s * .06, s * .09, 0, 0, 7); ctx.fill(); }
  else if (expr === "happy") { ctx.beginPath(); ctx.arc(cx, my - s * .04, s * .13, .1, Math.PI - .1); ctx.stroke(); }
  else if (expr === "sad") { ctx.beginPath(); ctx.arc(cx, my + s * .1, s * .1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else if (expr === "glitch") {
    const g = Math.sin(t * 40) > .3; ctx.beginPath(); ctx.arc(cx + (g ? s * .05 : 0), my - s * .03, s * .12, .1, Math.PI - .1); ctx.stroke();
    if (g) { ctx.fillStyle = "rgba(0,255,255,.5)"; ctx.fillRect(cx - s * .4, my - s * .05, s * .8, s * .05); ctx.fillStyle = "rgba(255,0,100,.4)"; ctx.fillRect(cx - s * .3, my + s * .02, s * .6, s * .03); }
  } else { ctx.beginPath(); ctx.arc(cx, my - s * .02, s * .1, .2, Math.PI - .2); ctx.stroke(); }
}
function head(cx, cy, s, o, t) { // cx,cy = head center, s = head width
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.tilt || 0); ctx.translate(-cx, -cy);
  const g = ctx.createLinearGradient(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2);
  g.addColorStop(0, shade(o.skin, 12)); g.addColorStop(1, shade(o.skin, -28));
  ctx.fillStyle = g; rr(cx - s / 2, cy - s * .52, s, s * 1.04, s * .14); ctx.fill();
  if (o.hair) { ctx.fillStyle = o.hair; rr(cx - s * .54, cy - s * .62, s * 1.08, s * .34, s * .12); ctx.fill(); }
  if (o.cap) { ctx.fillStyle = o.cap; rr(cx - s * .55, cy - s * .66, s * 1.1, s * .3, s * .1); ctx.fill(); ctx.fillStyle = shade(o.cap, -35); rr(cx - s * .6, cy - s * .4, s * 1.2, s * .08, 8); ctx.fill(); }
  face(cx, cy, s, o.expr || "neutral", t);
  if (o.sign) { // floating "Welcome!" sign
    const bob = Math.sin(t * 3) * s * .02; ctx.fillStyle = "#2b6fe0"; rr(cx - s * .45, cy - s * .98 + bob, s * .9, s * .24, s * .04); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `800 ${s * .15}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Welcome!", cx, cy - s * .86 + bob);
  }
  ctx.restore();
}
function avatar(x, by, h, o, t, pose = {}) { // full body, x center, by = feet y, h = height
  const hs = h * .3, ty = by - h * .52, sw = Math.sin((pose.walk || 0) * 8) * h * .05;
  ctx.fillStyle = shade(o.pants || "#33405a", 0); rr(x - h * .14, by - h * .3, h * .12, h * .3 + sw, 4); ctx.fill(); rr(x + h * .02, by - h * .3, h * .12, h * .3 - sw, 4); ctx.fill();
  ctx.fillStyle = o.shirt || "#2f9e44"; rr(x - h * .2, ty, h * .4, h * .26, 6); ctx.fill();
  ctx.fillStyle = o.skin; rr(x - h * .3, ty + (pose.wave ? -h * .12 : 0), h * .1, h * .24, 4); ctx.fill(); rr(x + h * .2, ty, h * .1, h * .24, 4); ctx.fill();
  head(x, ty - hs * .55, hs, o, t);
}
// ---------- backgrounds ----------
function floor(y0, c1, c2, vp = W / 2) {
  const g = ctx.createLinearGradient(0, y0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, y0, W, H - y0);
  ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 3;
  for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(vp + i * 40, y0); ctx.lineTo(vp + i * 260, H); ctx.stroke(); }
  for (let k = 1; k < 8; k++) { const y = y0 + (H - y0) * Math.pow(k / 8, 1.8); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function lobbyBG(tint = 0, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H * .6); g.addColorStop(0, tint ? "#44505e" : "#7fb4ff"); g.addColorStop(1, tint ? "#2b333d" : "#d6ecff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = tint ? "#39414c" : "#9aa7c0"; for (let i = 0; i < 5; i++) { rr(i * 230 - 40, 360, 170, 760, 10); ctx.fill(); }
  floor(1000, tint ? "#3b4350" : "#c9c1b0", tint ? "#222831" : "#8d8672");
}
function door(x, y, w, h, t, open = 0) {
  const gl = .5 + .5 * Math.sin(t * 4), r = ctx.createRadialGradient(x, y - h / 2, 20, x, y - h / 2, w * 1.5);
  r.addColorStop(0, `rgba(90,255,200,${.5 + .3 * gl})`); r.addColorStop(1, "rgba(90,255,200,0)"); ctx.fillStyle = r; ctx.fillRect(x - w * 2, y - h * 1.6, w * 4, h * 1.9);
  ctx.fillStyle = "#1b2a36"; rr(x - w / 2 - 14, y - h - 14, w + 28, h + 14, 10); ctx.fill();
  ctx.fillStyle = open ? "#000" : "#2fe3b0"; rr(x - w / 2, y - h, w, h, 6); ctx.fill();
  ctx.fillStyle = "#0a2a22"; ctx.font = `800 ${w * .16}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#12d6ff"; rr(x - w * .5, y - h - w * .3, w, w * .22, 8); ctx.fill(); ctx.fillStyle = "#04202a"; ctx.fillText("FREE ADMIN", x, y - h - w * .19);
}
function glowText(txt, x, y, size, col) { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = col; ctx.fillText(txt, x, y); }
const ME = { skin: SKIN.me, hair: "#e8731c", cap: "#2f7d32", shirt: "#2f9e44", pants: "#33405a" };
const KID = { skin: SKIN.kid, shirt: "#8ec8e8", pants: "#5a7da0", sign: true };

// ---------- beat scenes: (lt = seconds into beat, p = 0..1 progress, t = global time) ----------
const SCENES = {
  lobby_me(lt, p, t) { lobbyBG(0, t); door(W / 2, 1010, 230, 420, t); const z = 1 + .0; head(W / 2, 1380 - 80 * ease(p), 560 + 140 * ease(p), { ...ME, expr: "shock" }, t); },
  door(lt, p, t) { lobbyBG(0, t); ctx.save(); ctx.translate(W / 2, 1000); const z = 1.4 + .9 * ease(p); ctx.scale(z, z); ctx.translate(-W / 2, -1000); door(W / 2, 1010, 230, 420, t); ctx.restore(); },
  friends_walk(lt, p, t) { lobbyBG(0, t); door(W / 2, 1010, 230, 420, t);
    avatar(120 + 700 * ease(Math.min(1, p * 1.4)), 1500, 560, { skin: SKIN.fr1, shirt: "#c0392b", pants: "#222", hair: "#222" }, t, { walk: t });
    avatar(-100 + 700 * ease(Math.min(1, p * 1.2)), 1600, 600, { skin: SKIN.fr2, shirt: "#8e44ad", pants: "#222", hair: "#6b3b12" }, t, { walk: t });
    avatar(880, 1750, 700, { ...ME, expr: "shock" }, t); },
  handle(lt, p, t) { ctx.fillStyle = "#16212b"; ctx.fillRect(0, 0, W, H); const g = ctx.createRadialGradient(W / 2, 900, 40, W / 2, 900, 900); g.addColorStop(0, "rgba(90,255,200,.7)"); g.addColorStop(1, "rgba(90,255,200,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#2fe3b0"; rr(120, 300, 840, 1320, 20); ctx.fill(); ctx.fillStyle = "#e9edf0"; ctx.beginPath(); ctx.arc(780 - 220 * ease(Math.min(1, lt / 1.5)) * 0, 960, 70, 0, 7); ctx.fill();
    ctx.fillStyle = ME.skin; const hx = 1000 - 220 * ease(Math.min(1, lt / 1)); rr(hx - 80, 900, 360, 120, 40); ctx.fill();
    if (lt > 1.2) { ctx.fillStyle = "#000"; ctx.globalAlpha = Math.min(1, (lt - 1.2) / .6); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } },
  room(lt, p, t) { ctx.fillStyle = "#1a1016"; ctx.fillRect(0, 0, W, H); floor(1100, "#2a1c24", "#120a0e");
    ctx.fillStyle = "#3a2b35"; rr(240, 1050, 600, 380, 12); ctx.fill();
    const z = 1 + .12 * ease(p); ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(z, z); ctx.translate(-W / 2, -1000);
    ctx.fillStyle = "#555"; rr(340, 900, 400, 160, 20); ctx.fill(); ctx.fillStyle = "#d92b2b"; rr(380, 780, 320, 160, 70); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.35)"; rr(410, 795, 260, 40, 30); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#e8d9a8"; rr(190, 220, 700, 330, 18); ctx.fill(); ctx.fillStyle = "#3b2a10"; ctx.font = `900 64px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("PRESS ONCE.", W / 2, 360); ctx.fillText("EVERYTHING STOPS.", W / 2, 450); },
  button(lt, p, t) { ctx.fillStyle = "#1a1016"; ctx.fillRect(0, 0, W, H); const pr = lt > .5 ? 1 : 0;
    ctx.fillStyle = "#555"; rr(60, 1100, 960, 500, 40); ctx.fill(); ctx.fillStyle = "#d92b2b"; rr(140, 800 + pr * 120, 800, 320 - pr * 120, 150); ctx.fill();
    ctx.fillStyle = ME.skin; rr(380, 400 + pr * 340, 340, 360, 60); ctx.fill();
    if (lt > .6 && lt < .9) { ctx.fillStyle = `rgba(255,255,255,${1 - (lt - .6) / .3})`; ctx.fillRect(0, 0, W, H); } },
  frozen(lt, p, t) { lobbyBG(1, t);
    const fr = [[160, 1250, 520, SKIN.fr1, "#c0392b"], [520, 1180, 470, SKIN.fr2, "#8e44ad"], [860, 1300, 560, "#d9a77c", "#16a085"]];
    fr.forEach(a => avatar(a[0], a[1], a[2], { skin: a[3], shirt: a[4], pants: "#222", hair: "#222", expr: "shock" }, 0));
    ctx.fillStyle = "#e0b020"; rr(300, 780 - 40 * Math.sin(1), 420, 150, 30); ctx.fill(); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(380, 940, 40, 0, 7); ctx.arc(640, 940, 40, 0, 7); ctx.fill();
    ["hey where", "lol wait", "omg"].forEach((s, i) => { ctx.fillStyle = "rgba(255,255,255,.85)"; rr(100 + i * 300, 560 + i * 40, 280, 90, 22); ctx.fill(); ctx.fillStyle = "#222"; ctx.font = `700 34px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(s, 240 + i * 300, 615 + i * 40); });
    avatar(W / 2 + Math.sin(p * 6) * 60, 1850, 620 - 60 * p, { ...ME, expr: "look" }, t, { walk: t }); },
  turn(lt, p, t) { ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, W, H); floor(1000, "#18233a", "#0a101c");
    head(W / 2 - 300 * (1 - ease(p)), 1000, 760, { ...ME, expr: "look", tilt: -.2 * ease(p) }, t); },
  newkid(lt, p, t) { lobbyBG(1, t); const z = .8 + .5 * ease(Math.min(1, lt / 1.2)); head(W / 2, 1050, 520 * z, { ...KID, sign: false, expr: "happy" }, t);
    if (lt > 2.6) { ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(0, 0, W, H); } },
  glitchface(lt, p, t) { ctx.fillStyle = "#0e1a26"; ctx.fillRect(0, 0, W, H); const j = Math.sin(t * 30) > .85 ? 14 : 0; head(W / 2 + j, 1020, 900 + 120 * p, { ...KID, expr: "glitch" }, t); },
  sadkid(lt, p, t) { ctx.fillStyle = "#101c2a"; ctx.fillRect(0, 0, W, H); floor(1250, "#1c2d44", "#0b121c");
    head(W / 2 + 180, 900, 700, { ...KID, expr: "sad", tilt: .08 }, t); avatar(220, 1680, 760, { ...ME, expr: "look" }, t); },
  tutorial(lt, p, t) { ctx.fillStyle = "#6a7a8a"; ctx.fillRect(0, 0, W, H); floor(900, "#98a4b0", "#5a6470");
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 6; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(100 + i * 120, 100); ctx.lineTo(180 + i * 120, 320 + 30 * (i % 2)); ctx.stroke(); }
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#3a3f46"; rr(300, 700, 480, 200, 16); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = `800 60px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("TUTORIAL", W / 2, 820);
    avatar(W / 2, 1560 + 40 * Math.sin(t * 2), 760 - 80 * p, { ...KID, expr: "sad" }, t); },
  montage(lt, p, t) { const k = Math.min(3, Math.floor(lt / 1.8)), l = lt - k * 1.8; ctx.fillStyle = ["#8fd0ff", "#a6e3a1", "#ffd98f", "#d6b3ff"][k]; ctx.fillRect(0, 0, W, H); floor(1250, "#7fbf6a", "#3f7a33");
    const x = 200 + 640 * Math.min(1, l / 1.6); let y = 1650;
    if (k === 1) y -= 260 * Math.sin(Math.min(1, l / 1.4) * Math.PI);
    if (k === 2) { ctx.fillStyle = "#8a5a2b"; rr(700, 1000, 120, 650, 6); ctx.fill(); y -= 200 * Math.min(1, l / 1.6); }
    avatar(k === 0 ? x : k === 1 ? 300 + 400 * Math.min(1, l / 1.4) : k === 2 ? 760 : 540, y, 700, { ...ME, expr: "happy" }, t, { walk: t, wave: k === 3 && Math.sin(t * 12) > 0 });
    avatar(900 - (k === 3 ? 380 : 0), 1700 - Math.abs(Math.sin(t * 6)) * 90, 600, { ...KID, expr: "happy" }, t); },
  unfreeze(lt, p, t) { lobbyBG(0, t);
    [[160, 1350, 520, SKIN.fr1, "#c0392b"], [520, 1250, 470, SKIN.fr2, "#8e44ad"], [860, 1400, 560, "#d9a77c", "#16a085"]].forEach((a, i) => avatar(a[0] + 80 * Math.sin(t * 2 + i), a[1], a[2], { skin: a[3], shirt: a[4], pants: "#222", hair: "#222", expr: "happy" }, t, { walk: t }));
    ctx.fillStyle = "#e0b020"; rr((t * 300) % 1400 - 300, 780, 420, 150, 30); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, .8 - lt)})`; ctx.fillRect(0, 0, W, H); },
  badge(lt, p, t) { ctx.fillStyle = "#cfd8e3"; ctx.fillRect(0, 0, W, H);
    if (lt < 3.2) { ctx.fillStyle = "#c2ccd8"; rr(340, 700, 400, 560, 10); ctx.fill(); ctx.fillStyle = "#b5c0cd"; ctx.fillRect(0, 1300, W, 620); }
    else { const s = Math.min(1, (lt - 3.2) / .5), b = 1 + .12 * Math.sin(Math.max(0, lt - 3.8) * 6) ; ctx.save(); ctx.translate(W / 2, 960); ctx.scale(s * b, s * b);
      ctx.fillStyle = "#fff"; rr(-420, -280, 840, 560, 40); ctx.fill(); ctx.fillStyle = "#ffcf33"; ctx.beginPath(); ctx.arc(-240, 0, 110, 0, 7); ctx.fill();
      ctx.fillStyle = "#222"; ctx.font = `900 56px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("Best friend", -90, -20); ctx.fillText("unlocked", -90, 50); ctx.restore(); }
    head(930, 1700, 340, { ...KID, sign: false, expr: "happy" }, t); }
};
// ---------- captions: one big word at a time, colored, thick outline (reference style) ----------
const COLS = ["#ffe600", "#ff3b30", "#c77dff", "#ffffff", "#2ee6a6"];
function caption(t) {
  const ws = TM.words; let i = -1; for (let k = 0; k < ws.length; k++) { if (ws[k].start <= t + .02) i = k; else break; }
  if (i < 0 || t > ws[i].end + .45) return;
  const w = ws[i].w.replace(/[^\w'?!.:-]/g, "").toUpperCase(), a = Math.min(1, (t - ws[i].start) / .08 + .3), sc = 1 + .12 * (1 - Math.min(1, (t - ws[i].start) / .12));
  ctx.save(); ctx.translate(W / 2, 1420); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.font = `900 ${w.length > 8 ? 120 : 150}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10; ctx.lineWidth = 30; ctx.strokeStyle = "#000"; ctx.strokeText(w, 0, 0);
  ctx.shadowColor = "transparent"; ctx.fillStyle = COLS[i % COLS.length]; ctx.fillText(w, 0, 0); ctx.restore();
}
function beatAt(t) { const b = TM.beats; for (let k = b.length - 1; k >= 0; k--) if (t >= b[k].start) return k; return 0; }
window.setup = (story, timings) => { ST = story; TM = timings; };
window.draw = t => {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowColor = "transparent"; ctx.clearRect(0, 0, W, H);
  const k = beatAt(t), b = TM.beats[k], lt = t - b.start, p = Math.min(1, lt / Math.max(.1, b.end - b.start));
  const sh = Math.sin(t * 9) * 3; // light handheld motion
  ctx.save(); ctx.translate(sh, Math.cos(t * 7) * 3); SCENES[ST.beats[k].scene](lt, p, t); ctx.restore();
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.45)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  caption(t);
};
