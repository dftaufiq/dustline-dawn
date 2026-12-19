// hud-gauges.js — poster HUD: checklist, decision banner, lit gauge row, big numbers.
import { roundRect } from "./biplane-render.js";
import { coveragePercent, coverageQuality } from "./spray-coverage.js";
import { fieldBlightPercent, valleyBlightPercent } from "./blight-spread.js";
import { headingDegrees, slipPercent, stallMarginKt, turnQuality, distanceNm } from "./flight-model.js";

export const INK = "#123332", CREAM = "#fff3d6", RED = "#c0391f", GOLD = "#ffd23e", TEAL = "#17635e";

export function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || "rgba(255,243,214,0.94)";
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
}

export function label(ctx, text, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK; ctx.font = `${weight || 900} ${size}px Arial`;
  ctx.textAlign = align || "left"; ctx.fillText(text, x, y);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, 1280, 54);
  label(ctx, "DUSTLINE DAWN", 18, 37, 27, GOLD);
  label(ctx, "CROP-DUSTER SEASON", 252, 36, 14, CREAM);
  const mm = Math.max(0, Math.floor(state.seasonLeft / 60)), ss = Math.max(0, Math.floor(state.seasonLeft % 60));
  label(ctx, `${mm}:${String(ss).padStart(2, "0")}`, 640, 42, 38, state.seasonLeft < 75 ? "#ff7a5c" : "#ffffff", "center");
  label(ctx, "SEASON LEFT", 640, 15, 11, "#9fd8cf", "center");
  label(ctx, `SCORE ${state.score.toLocaleString("en-US")}`, 1262, 24, 19, "#ffffff", "right");
  label(ctx, `FIELD ${Math.min(8, state.fieldIndex + 1)}/8 · REFITS ${state.refitsUsed}/3`, 1262, 45, 13, "#9fd8cf", "right");
  // heading tape: clean integer degrees, cardinal letters at 0/90/180/270
  ctx.fillStyle = "rgba(255,243,214,0.94)"; roundRect(ctx, 440, 60, 400, 30, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; roundRect(ctx, 440, 60, 400, 30, 7); ctx.stroke();
  const hdg = Math.round(headingDegrees(state.plane.heading) / 10) * 10;
  ctx.font = "900 16px Arial"; ctx.textAlign = "center";
  for (let d = -40; d <= 40; d += 10) {
    const v = ((hdg + d) % 360 + 360) % 360;
    ctx.fillStyle = d === 0 ? RED : INK;
    ctx.fillText(v % 90 === 0 ? "NESW"[v / 90] : String(v), 640 + d * 4.4, 82);
  }
  ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(640, 90); ctx.lineTo(632, 100); ctx.lineTo(648, 100); ctx.closePath(); ctx.fill();
}

export function drawDecisionBanner(ctx, state) {
  const field = state.fields[state.fieldIndex];
  const blight = field ? fieldBlightPercent(field) : 0;
  const cov = field ? coveragePercent(field) : 0;
  let text = state.banner;
  if (!text && field) text = cov >= field.target ? "COVERED — LAND AT DUSTLINE 09" : `BLIGHT ${blight}% — SPRAY OR SAVE?`;
  ctx.fillStyle = RED; roundRect(ctx, 390, 104, 500, 46, 9); ctx.fill();
  ctx.strokeStyle = CREAM; ctx.lineWidth = 3; roundRect(ctx, 390, 104, 500, 46, 9); ctx.stroke();
  label(ctx, text, 640, 137, text.length > 34 ? 23 : 28, "#ffffff", "center");
  if (field) {
    // one clean field line on its own backing pill — never over terrain text
    const ringNm = distanceNm(state.plane, field.x + 220, field.y + 165).toFixed(1);
    const sub = `${field.name.toUpperCase()} · COVER ${cov}%/${field.target}% · RING ${ringNm} NM`;
    ctx.font = "900 15px Arial";
    const w = ctx.measureText(sub).width + 28;
    ctx.fillStyle = "rgba(255,243,214,0.94)"; roundRect(ctx, 640 - w / 2, 154, w, 26, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; roundRect(ctx, 640 - w / 2, 154, w, 26, 7); ctx.stroke();
    label(ctx, sub, 640, 172, 15, INK, "center");
  }
  drawDisciplineStrip(ctx, state);
}

// bank / slip / stall margin / turn quality: throttle-and-turn discipline, live
export function drawDisciplineStrip(ctx, state) {
  const p = state.plane;
  const txt = `${turnQuality(p, state.wind)} · BANK ${Math.round(Math.abs(p.bank) * 57)}° · SLIP ${slipPercent(p, state.wind)}% · STALL +${stallMarginKt(p)} KT`;
  ctx.font = "900 14.5px Arial";
  const w = ctx.measureText(txt).width + 30;
  ctx.fillStyle = "rgba(18,51,50,0.92)"; roundRect(ctx, 640 - w / 2, 576, w, 27, 8); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; roundRect(ctx, 640 - w / 2, 576, w, 27, 8); ctx.stroke();
  label(ctx, txt, 640, 595, 14.5, "#ffffff", "center");
}

export function drawFieldChecklist(ctx, state) {
  panel(ctx, 14, 104, 238, 330);
  label(ctx, "SEASON FIELDS", 28, 132, 17, INK);
  label(ctx, "8 FIELDS · 1 BLIGHT", 28, 152, 12, TEAL);
  state.fields.forEach((f, i) => {
    const y = 182 + i * 31;
    const cov = coveragePercent(f), bl = fieldBlightPercent(f);
    ctx.fillStyle = i === state.fieldIndex ? GOLD : f.done ? "#bfe3b0" : "rgba(18,51,50,0.08)";
    roundRect(ctx, 24, y - 18, 218, 27, 6); ctx.fill();
    label(ctx, f.done ? "✓" : i === state.fieldIndex ? "▶" : "○", 34, y + 2, 15, f.done ? "#2e7d32" : INK);
    label(ctx, `${i + 1} ${f.name}`, 56, y + 2, 14.5, INK);
    label(ctx, f.done ? f.grade : `${cov}%`, 232, y + 2, 14.5, bl > 34 && !f.done ? RED : INK, "right");
    ctx.fillStyle = "rgba(18,51,50,0.16)"; ctx.fillRect(56, y + 5, 118, 4);
    ctx.fillStyle = "#4c9a3f"; ctx.fillRect(56, y + 5, 118 * cov / 100, 4);
    ctx.fillStyle = RED; ctx.fillRect(182, y + 5, 50 * bl / 100, 4);
  });
}

export function drawResourcePanel(ctx, state) {
  const p = state.plane;
  panel(ctx, 1028, 104, 238, 262);
  label(ctx, "AIRCRAFT", 1042, 132, 17, INK);
  barRow(ctx, "CHEMICAL", p.chemical, "#7ac74f", 1042, 146);
  barRow(ctx, "FUEL", p.fuel, "#f2a65a", 1042, 196);
  barRow(ctx, "DAMAGE", p.damage, RED, 1042, 246);
  const s = p.surfaces || { wing: 100, gear: 100, engine: 100 };
  label(ctx, `WING ${s.wing}% · GEAR ${s.gear}% · ENG ${s.engine}%`, 1042, 302, 13.5,
    Math.min(s.wing, s.gear, s.engine) < 70 ? RED : TEAL);
  const windTxt = `${Math.abs(state.wind)} KT ${state.wind >= 0 ? "→ DRIFT E" : "← DRIFT W"}`;
  label(ctx, `CROSSWIND ${windTxt}`, 1042, 326, 15, Math.abs(state.wind) >= 11 ? RED : INK);
  label(ctx, coverageQuality(p), 1042, 350, 15, p.spraying ? "#2e7d32" : TEAL);
  // mini valley map
  panel(ctx, 1028, 376, 238, 150, "rgba(18,51,50,0.92)");
  label(ctx, "VALLEY MAP", 1042, 400, 13, GOLD);
  state.fields.forEach((f, i) => {
    const x = 1046 + (i % 4) * 54, y = 410 + Math.floor(i / 4) * 48;
    const bl = fieldBlightPercent(f);
    ctx.fillStyle = f.done ? "#7ac74f" : bl > 30 ? RED : "#c9a83c";
    ctx.fillRect(x, y, 46, 40);
    ctx.strokeStyle = i === state.fieldIndex ? "#ffffff" : "rgba(255,255,255,0.35)"; ctx.lineWidth = i === state.fieldIndex ? 3 : 1;
    ctx.strokeRect(x, y, 46, 40);
    label(ctx, String(i + 1), x + 23, y + 26, 16, "#ffffff", "center");
  });
  label(ctx, `VALLEY BLIGHT ${valleyBlightPercent(state.fields)}%`, 1042, 516, 13, "#ffb199");
}

function barRow(ctx, name, value, color, x, y) {
  label(ctx, name, x, y + 14, 13, INK);
  label(ctx, `${Math.round(value)}%`, x + 210, y + 14, 17, value < 22 && name !== "DAMAGE" ? RED : INK, "right");
  ctx.fillStyle = "rgba(18,51,50,0.16)"; roundRect(ctx, x, y + 20, 210, 15, 5); ctx.fill();
  ctx.fillStyle = color; if (value > 1) { roundRect(ctx, x, y + 20, 210 * Math.min(100, value) / 100, 15, 5); ctx.fill(); }
}

export function drawGauge(ctx, cx, cy, r, frac, text, value, color, labelBelow) {
  ctx.fillStyle = "#0d2226"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, 7); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i > 7 ? "#ff7a5c" : "#f4e3bb"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color || GOLD; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); ctx.stroke();
  ctx.fillStyle = "#f4e3bb"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
  // label sits clear of the rim: below the dial on the big panel, inside on the strip
  if (labelBelow) label(ctx, text, cx, cy + r + 20, 13, "#f4e3bb", "center");
  else label(ctx, text, cx, cy + r - 7, 10.5, "#9fd8cf", "center");
  label(ctx, value, cx, cy + (labelBelow ? 26 : 17), labelBelow ? 17 : 15, "#ffffff", "center");
}

export function drawGaugeStrip(ctx, state) {
  const p = state.plane;
  ctx.fillStyle = "rgba(13,34,38,0.96)"; ctx.fillRect(0, 612, 1280, 108);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 612, 1280, 4);
  // big poster numbers flanking the gauges
  label(ctx, String(Math.round(p.speed)), 118, 682, 62, "#ffffff", "center");
  label(ctx, "KT SPEED", 118, 706, 14, GOLD, "center");
  label(ctx, String(Math.round(p.alt)), 1162, 682, 62, "#ffffff", "center");
  label(ctx, "FT ALTITUDE", 1162, 706, 14, GOLD, "center");
  const gauges = [
    ["RPM", p.throttle, `${Math.round(p.throttle * 24)}`, GOLD],
    ["CHEM", p.chemical / 100, `${Math.round(p.chemical)}`, "#7ac74f"],
    ["FUEL", p.fuel / 100, `${Math.round(p.fuel)}`, "#f2a65a"],
    ["VSI", 0.5 + p.vsi / 2400, `${p.vsi >= 0 ? "+" : ""}${Math.round(p.vsi / 100)}`, "#9fd8cf"],
    ["BANK", 0.5 + p.bank / 1.7, `${Math.round(p.bank * 57)}°`, "#f4e3bb"],
    ["DMG", p.damage / 100, `${Math.round(p.damage)}`, "#ff7a5c"],
    ["HDG", headingDegrees(p.heading) / 360, `${headingDegrees(p.heading)}°`, "#ffffff"],
  ];
  gauges.forEach((g, i) => drawGauge(ctx, 300 + i * 114, 666, 46, g[1], g[0], g[2], g[3]));
  if (p.stall) { label(ctx, "STALL!", 640, 600, 30, RED, "center"); }
  if (p.engineOut) label(ctx, "ENGINE OUT — GLIDE TO THE STRIP", 640, 600, 24, RED, "center");
  else if (p.fuel < 20) label(ctx, "LOW FUEL — DIVERT TO DUSTLINE 09", 640, 600, 22, RED, "center");
  else if (p.chemical < 14 && p.spraying) label(ctx, "HOPPER NEARLY EMPTY", 640, 600, 22, RED, "center");
}

export function drawHelpOverlay(ctx, state) {
  ctx.fillStyle = "rgba(13,34,38,0.88)"; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 90, 700, 540);
  label(ctx, "DUSTLINE DAWN — HOW TO FLY", 640, 148, 32, INK, "center");
  const lines = [
    "W / S or mouse wheel — throttle        A / D or ← → — bank & turn",
    "↑ / ↓ — climb & dive (slow + nose-up = stall)",
    "SPACE — spray boom on/off   C — cockpit / chase   P — pause",
    "Drag mouse — steer.  Click cards at turnaround.  R — restart season.",
    "",
    "Spray low (under 320 ft) and steady (60–110 kt): fast passes leave",
    "holes, slow passes stall. The crosswind pushes your plume sideways —",
    "aim upwind of the red blight. Chemical and fuel are finite: land on",
    "Dustline Strip 09 (south-west) to refill, repair and pick 1 of 3 refits.",
    "Cover each field to its target, land, take the next. Eight fields,",
    "three refits, one blight season. If the valley blight hits 85%, or",
    "you bend the aeroplane, the season ends in the logbook.",
  ];
  lines.forEach((l, i) => label(ctx, l, 640, 196 + i * 34, 19, INK, "center", 700));
  label(ctx, "PRESS H OR CLICK TO FLY", 640, 600, 20, RED, "center");
}
