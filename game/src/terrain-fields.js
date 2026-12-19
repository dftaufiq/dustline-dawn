// terrain-fields.js — dawn valley in pseudo-3D: checkerboard fields, blight, strip, silos.
export const STRIP = { x: -990, y: -620, name: "DUSTLINE STRIP 09" };
export const CROP_COLORS = ["#7fae3f", "#c9a83c", "#5d9448", "#b98a3e", "#8fbf4d", "#d4b84a", "#6aa84f", "#a8a13e"];

export function projectPoint(state, x, y, z) {
  const p = state.plane;
  const dx = x - p.x, dy = y - p.y;
  const sin = Math.sin(p.heading), cos = Math.cos(p.heading);
  const right = dx * cos - dy * sin;
  const fwd = dx * sin + dy * cos;
  const camH = Math.max(26, p.alt * 0.62 + 34);
  const scale = 560 / Math.max(24, fwd + 90);
  return {
    x: 640 + right * scale,
    y: state.horizon + (camH - (z || 0)) * scale * 0.62,
    scale, fwd, right,
  };
}

export function drawSkyAndHills(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, "#8fc7c9"); sky.addColorStop(0.45, "#f4d492"); sky.addColorStop(0.8, "#f2a65a"); sky.addColorStop(1, "#e8843c");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  // low sun, poster disc
  ctx.fillStyle = "#fff0bc"; ctx.beginPath(); ctx.arc(952, 196, 74, 0, 7); ctx.fill();
  ctx.fillStyle = "#f7c65c"; ctx.beginPath(); ctx.arc(952, 196, 58, 0, 7); ctx.fill();
  drawCloud(ctx, 210, 92, 1.15); drawCloud(ctx, 520, 64, 0.8); drawCloud(ctx, 1120, 84, 0.95); drawCloud(ctx, 760, 128, 0.62);
  // layered hills
  hillBand(ctx, state.horizon + 6, "#5d7d5a", 46, 0.9);
  hillBand(ctx, state.horizon + 26, "#47663f", 34, 1.7);
  ctx.fillStyle = "#6d8f3e"; ctx.fillRect(0, state.horizon + 18, 1280, 720);
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = "rgba(255,244,214,0.92)";
  for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -14, 26]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.5, r * s * 0.55, 0, 0, 7); ctx.fill();
  }
}

function hillBand(ctx, base, color, amp, phase) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, base + 60);
  for (let x = 0; x <= 1280; x += 64) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 * phase + phase)) * amp);
  ctx.lineTo(1280, base + 60); ctx.closePath(); ctx.fill();
}

export function drawValleyGround(ctx, state) {
  const quads = [];
  const p = state.plane;
  // background checkerboard parcels
  for (let gx = -16; gx <= 16; gx++) for (let gy = -8; gy <= 22; gy++) {
    const wx = Math.round(p.x / 165) * 165 + gx * 165, wy = Math.round(p.y / 165) * 165 + gy * 165;
    const c = projectPoint(state, wx, wy, 0);
    if (c.fwd < -160 || c.fwd > 2400 || c.x < -420 || c.x > 1700) continue;
    const h = Math.abs(Math.sin(wx * 12.9898 + wy * 78.233) * 43758.5453) % 1;
    quads.push({ d: c.fwd, pts: corners(state, wx, wy, 165), stroke: "rgba(38,66,26,0.55)",
      color: ["#5d9c34", "#d9b23a", "#3f7d33", "#b57f2e", "#7cb843", "#e0c04e", "#4c8a3e"][Math.floor(h * 7)] });
  }
  // mission field cells: crop, sprayed sheen, blight rot — drawn AFTER the
  // background parcels, or nearer parcels paint over the blight patch
  const fieldQuads = [];
  for (const field of state.fields) {
    for (const cell of field.cells) {
      const wx = field.x + cell.c * 55, wy = field.y + cell.r * 55;
      const c = projectPoint(state, wx + 27, wy + 27, 0);
      if (c.fwd < -140 || c.fwd > 2300 || c.x < -360 || c.x > 1640) continue;
      let color = CROP_COLORS[field.index];
      if ((cell.c + cell.r) % 2) color = shade(color, -26);
      if (cell.cov > 0.3) color = mix(color, "#e8f3d8", cell.cov * 0.5);
      // blight rot wins over spray sheen: a big brick-red patch must read at 300px
      if (cell.blight > 0.22) color = mix(color, cell.blight > 0.6 ? "#c93a1a" : "#d95a2a", Math.min(0.94, cell.blight + 0.2));
      fieldQuads.push({ d: c.fwd, pts: corners(state, wx, wy, 55), color, stroke: "rgba(38,54,22,0.5)" });
    }
  }
  for (const pass of [quads, fieldQuads]) {
    pass.sort((a, b) => b.d - a.d);
    for (const q of pass) {
      ctx.beginPath(); q.pts.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)); ctx.closePath();
      ctx.fillStyle = q.color; ctx.fill();
      if (q.stroke) { ctx.strokeStyle = q.stroke; ctx.lineWidth = 1; ctx.stroke(); }
    }
  }
  drawRoadsAndRiver(ctx, state);
  drawBlightSpots(ctx, state);
  drawDirtStrip(ctx, state);
  drawSilosAndBarns(ctx, state);
  drawHayBalesAndPoles(ctx, state);
  drawTargetRing(ctx, state);
  drawBirdFlock(ctx, state);
}

// dark rot spots on blighted cells so the hotspot reads as one big patch
function drawBlightSpots(ctx, state) {
  for (const field of state.fields) {
    for (const cell of field.cells) {
      if (cell.blight < 0.45) continue;
      const p = projectPoint(state, field.x + (cell.c + 0.5) * 55, field.y + (cell.r + 0.5) * 55, 0);
      if (p.fwd < -60 || p.fwd > 2000 || p.x < -80 || p.x > 1360) continue;
      const r = Math.max(3, p.scale * 30);
      ctx.fillStyle = "rgba(90,20,8,0.35)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.5, r * 0.55, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,130,70,0.4)";
      ctx.beginPath(); ctx.ellipse(p.x - r * 0.3, p.y - r * 0.15, r * 0.7, r * 0.28, 0.2, 0, 7); ctx.fill();
    }
  }
}

// hay bales in the parcels + power poles marching along the east road
function drawHayBalesAndPoles(ctx, state) {
  for (let i = 0; i < 34; i++) {
    const wx = -1450 + (i * 271) % 3000, wy = -500 + (i * 457) % 2800;
    const p = projectPoint(state, wx, wy, 0);
    if (p.fwd < 20 || p.fwd > 1700 || p.x < -40 || p.x > 1320) continue;
    const r = Math.max(2.5, p.scale * 13);
    ctx.fillStyle = "#e3c568"; ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.6, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "#a8842e"; ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.6, r * 0.55, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = "#4a3520"; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const p = projectPoint(state, 420, -600 + i * 340, 0);
    if (p.fwd < 20 || p.fwd > 1900 || p.x < -60 || p.x > 1340) continue;
    const h = Math.max(8, p.scale * 95), w = Math.max(5, p.scale * 34);
    ctx.lineWidth = Math.max(1.5, p.scale * 5);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - h);
    ctx.moveTo(p.x - w, p.y - h * 0.92); ctx.lineTo(p.x + w, p.y - h * 0.92); ctx.stroke();
  }
}

function corners(state, x, y, size) {
  return [projectPoint(state, x, y, 0), projectPoint(state, x + size, y, 0),
          projectPoint(state, x + size, y + size, 0), projectPoint(state, x, y + size, 0)];
}

function drawRoadsAndRiver(ctx, state) {
  ctx.lineCap = "round";
  for (const [pts, color, w] of [
    [[[-1500, -80], [-500, 40], [400, -40], [1500, 120]], "#d9c49a", 15],
    [[[-320, -1100], [-260, 200], [-380, 1400], [-300, 2400]], "#e2cf9f", 12],
    [[[1180, -1100], [980, 500], [1250, 1500], [1050, 2500]], "#4f8f96", 30],
  ]) {
    ctx.strokeStyle = color;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = projectPoint(state, pts[i][0], pts[i][1], 0), b = projectPoint(state, pts[i + 1][0], pts[i + 1][1], 0);
      if (a.fwd < -200 && b.fwd < -200) continue;
      ctx.lineWidth = Math.max(2, w * Math.min(a.scale, b.scale) * 0.55);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
}

export function drawDirtStrip(ctx, state) {
  const s = STRIP;
  const pts = [projectPoint(state, s.x - 34, s.y - 330, 0), projectPoint(state, s.x + 34, s.y - 330, 0),
               projectPoint(state, s.x + 34, s.y + 330, 0), projectPoint(state, s.x - 34, s.y + 330, 0)];
  if (pts.every((p) => p.fwd < -260)) return;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  ctx.fillStyle = "#c8a06a"; ctx.fill(); ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(255,243,214,0.9)"; ctx.setLineDash([18, 14]); ctx.lineWidth = 4;
  const a = projectPoint(state, s.x, s.y - 310, 0), b = projectPoint(state, s.x, s.y + 310, 0);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    const l = projectPoint(state, s.x + side * 44, s.y - 300 + i * 100, 4);
    if (l.fwd < -80) continue;
    ctx.fillStyle = i % 2 ? "#ffd23e" : "#ff5a3c";
    ctx.beginPath(); ctx.arc(l.x, l.y, Math.max(2.5, l.scale * 4), 0, 7); ctx.fill();
  }
  const label = projectPoint(state, s.x, s.y + 380, 0);
  if (state.view !== "cockpit" && label.fwd > 0 && label.fwd < 1800) {
    ctx.fillStyle = "#123332"; ctx.font = `900 ${Math.max(13, label.scale * 26)}px Arial`; ctx.textAlign = "center";
    ctx.fillText("DUSTLINE 09", label.x, label.y);
  }
}

function drawSilosAndBarns(ctx, state) {
  const spots = [[-760, 180], [-700, 240], [180, 980], [1120, 240], [-1180, 1080], [760, 1780], [-180, 1900], [1240, 1080],
    [-420, 620], [560, 420], [980, 820], [-80, 1420], [1420, 520], [-1420, 420], [300, 2050], [1080, 1620]];
  const drawn = spots.map(([x, y]) => ({ x, y, p: projectPoint(state, x, y, 0) }))
    .filter((s) => s.p.fwd > -60 && s.p.fwd < 2100 && s.p.x > -160 && s.p.x < 1440)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const s of drawn) {
    const w = Math.max(8, s.p.scale * 34), h = Math.max(20, s.p.scale * 120);
    ctx.fillStyle = "#d8d2c4"; ctx.fillRect(s.p.x - w / 2, s.p.y - h, w, h);
    ctx.fillStyle = "#b03a2a"; ctx.beginPath(); ctx.moveTo(s.p.x - w * 0.62, s.p.y - h);
    ctx.lineTo(s.p.x, s.p.y - h - w * 0.55); ctx.lineTo(s.p.x + w * 0.62, s.p.y - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(18,51,50,0.25)"; ctx.fillRect(s.p.x + w * 0.12, s.p.y - h, w * 0.2, h);
    // barn beside silo
    ctx.fillStyle = "#9c3a26"; ctx.fillRect(s.p.x + w * 0.7, s.p.y - h * 0.34, w * 1.25, h * 0.34);
    ctx.fillStyle = "#5e2a1c"; ctx.beginPath(); ctx.moveTo(s.p.x + w * 0.6, s.p.y - h * 0.34);
    ctx.lineTo(s.p.x + w * 1.32, s.p.y - h * 0.52); ctx.lineTo(s.p.x + w * 2.05, s.p.y - h * 0.34); ctx.closePath(); ctx.fill();
  }
  // tree lines + hedgerow clumps
  for (let i = 0; i < 110; i++) {
    const wx = -1550 + (i * 173) % 3200, wy = -750 + (i * 389) % 3100;
    const p = projectPoint(state, wx, wy, 0);
    if (p.fwd < 130 || p.fwd > 1900 || p.x < -60 || p.x > 1340) continue;
    const r = Math.min(30, Math.max(3, p.scale * 24));
    ctx.fillStyle = "#2f5d33"; ctx.beginPath(); ctx.arc(p.x, p.y - r, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#3f7a3a"; ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 1.25, r * 0.66, 0, 7); ctx.fill();
  }
}

function drawTargetRing(ctx, state) {
  const field = state.fields[state.fieldIndex];
  if (!field || state.mode !== "fly") return;
  const cx = field.x + 220, cy = field.y + 165;
  const p = projectPoint(state, cx, cy, 95);
  if (p.fwd < 30 || p.fwd > 2200) return;
  const r = Math.max(18, p.scale * 112);
  ctx.strokeStyle = "rgba(18,51,50,0.55)"; ctx.lineWidth = Math.max(5, p.scale * 15);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = Math.max(4, p.scale * 11);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,90,60,0.95)"; ctx.lineWidth = Math.max(2.5, p.scale * 5);
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.8, 0, 7); ctx.stroke();
  // chevron gates at the ring's cardinal points
  ctx.fillStyle = "#c0391f";
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const gx = p.x + Math.cos(a) * r, gy = p.y + Math.sin(a) * r, s = Math.max(5, p.scale * 13);
    ctx.beginPath(); ctx.moveTo(gx, gy - s); ctx.lineTo(gx + s, gy); ctx.lineTo(gx, gy + s); ctx.lineTo(gx - s, gy);
    ctx.closePath(); ctx.fill();
  }
  // field name only from the seat — the chase banner already names it (no double text)
  if (state.view === "cockpit") {
    ctx.font = `900 ${Math.max(13, p.scale * 26)}px Arial`; ctx.textAlign = "center";
    const tw = ctx.measureText(field.name.toUpperCase()).width + 22;
    ctx.fillStyle = "rgba(255,243,214,0.92)";
    ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y - r - 34, tw, 26, 7); ctx.fill();
    ctx.fillStyle = "#123332"; ctx.fillText(field.name.toUpperCase(), p.x, p.y - r - 15);
  }
}

function drawBirdFlock(ctx, state) {
  if (!state.birds) return;
  ctx.strokeStyle = "#22303a"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (const b of state.birds) {
    const p = projectPoint(state, b.x, b.y, b.z);
    if (p.fwd < 20 || p.fwd > 900) continue;
    const s = Math.max(5, p.scale * 16), flap = Math.sin(state.t * 9 + b.phase) * s * 0.45;
    ctx.beginPath(); ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x, p.y + s * 0.3, p.x + s, p.y - flap); ctx.stroke();
  }
}

// colours flow through shade()->mix(), so both accept "#rrggbb" and "rgb(r,g,b)"
function parseColor(color) {
  if (color.startsWith("#")) {
    const n = parseInt(color.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  return color.match(/\d+/g).slice(0, 3).map(Number);
}
export function shade(color, amt) {
  const [r, g, b] = parseColor(color).map((v) => Math.max(0, Math.min(255, v + amt)));
  return `rgb(${r},${g},${b})`;
}
export function mix(colorA, colorB, t) {
  const a = parseColor(colorA), b = parseColor(colorB);
  const [r, g, bl] = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${r},${g},${bl})`;
}
