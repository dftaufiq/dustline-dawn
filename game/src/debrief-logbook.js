// debrief-logbook.js — season logbook: grade, coverage map, recorder chart, verdict.
import { panel, label, INK, GOLD, RED, TEAL, CREAM } from "./hud-gauges.js";
import { roundRect, drawBiplaneHero } from "./biplane-render.js";
import { coveragePercent } from "./spray-coverage.js";
import { fieldBlightPercent, valleyBlightPercent } from "./blight-spread.js";
import { gradeForScore, seasonVerdict } from "./missions.js";

export function drawLogbook(ctx, state) {
  ctx.fillStyle = "#123332"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#f4d492"; ctx.fillRect(0, 0, 1280, 104);
  const done = state.fields.filter((f) => f.done).length;
  const grade = gradeForScore(state.score, 8 * 1400);
  label(ctx, "LOGBOOK · BLIGHT SEASON 1", 28, 62, 42, INK);
  label(ctx, seasonVerdict(done, valleyBlightPercent(state.fields), state.plane.crashed), 28, 92, 19, RED);
  label(ctx, `${done}/8 FIELDS`, 1252, 48, 24, INK, "right");
  label(ctx, `VALLEY BLIGHT ${valleyBlightPercent(state.fields)}%`, 1252, 80, 19, RED, "right");
  // grade stamp
  panel(ctx, 28, 124, 300, 300);
  label(ctx, "SEASON GRADE", 178, 162, 17, TEAL, "center");
  label(ctx, grade, 178, 318, 170, RED, "center");
  label(ctx, `SCORE ${state.score.toLocaleString("en-US")}`, 178, 372, 26, INK, "center");
  label(ctx, state.score >= state.bestScore && state.score > 0 ? "NEW PERSONAL BEST" : `BEST ${Math.max(state.bestScore, state.score).toLocaleString("en-US")}`, 178, 404, 16, TEAL, "center");
  ctx.save(); ctx.translate(262, 196); ctx.rotate(0.18);
  ctx.strokeStyle = RED; ctx.lineWidth = 3; roundRect(ctx, -52, -20, 104, 40, 6); ctx.stroke();
  label(ctx, done >= 8 ? "SAVED" : "SEASON END", 0, 7, 16, RED, "center"); ctx.restore();
  // coverage map
  panel(ctx, 348, 124, 560, 300);
  label(ctx, "COVERAGE MAP — GREEN SPRAYED · RED BLIGHT", 372, 156, 16, INK);
  state.fields.forEach((f, i) => {
    const ox = 372 + (i % 4) * 132, oy = 172 + Math.floor(i / 4) * 118;
    f.cells.forEach((cell) => {
      ctx.fillStyle = cell.blight > 0.4 ? "#a8321f" : cell.cov > 0.45 ? "#5d9448" : cell.cov > 0.15 ? "#a8c46a" : "#c9a83c";
      ctx.fillRect(ox + cell.c * 14, oy + cell.r * 14, 13, 13);
    });
    label(ctx, `${i + 1} ${f.name}`, ox, oy + 102, 13, INK);
  });
  // flight recorder chart
  panel(ctx, 928, 124, 324, 300);
  label(ctx, "FLIGHT RECORDER", 952, 156, 16, INK);
  drawRecorderChart(ctx, state, 952, 176, 276, 150);
  const stats = [
    ["FIELDS DONE", `${done}/8`], ["REFITS USED", `${state.refitsUsed}/3`],
    ["DISTANCE", `${(state.plane.distanceFlown / 1000).toFixed(1)} KM`],
    ["DAMAGE TAKEN", `${Math.round(state.plane.damage)}%`],
    ["CHEMICAL LEFT", `${Math.round(state.plane.chemical)}%`],
  ];
  stats.forEach(([k, v], i) => {
    label(ctx, k, 952, 356 + i * 15, 12.5, TEAL);
    label(ctx, v, 1228, 356 + i * 15, 13.5, INK, "right");
  });
  // per-field rows
  panel(ctx, 28, 442, 880, 196);
  label(ctx, "FIELD BY FIELD", 52, 472, 17, INK);
  state.fields.forEach((f, i) => {
    const x = 52 + (i % 4) * 216, y = 502 + Math.floor(i / 4) * 68;
    label(ctx, `${i + 1}. ${f.name}`, x, y, 16, INK);
    label(ctx, `cover ${coveragePercent(f)}% · blight ${fieldBlightPercent(f)}% · ${f.grade || "—"}`, x, y + 24, 13.5, f.done ? TEAL : RED);
    ctx.fillStyle = "rgba(18,51,50,0.15)"; ctx.fillRect(x, y + 32, 190, 7);
    ctx.fillStyle = "#4c9a3f"; ctx.fillRect(x, y + 32, 190 * coveragePercent(f) / 100, 7);
  });
  // plane + restart
  drawBiplaneHero(ctx, { ...state, plane: { ...state.plane, spraying: false, bank: 0, damage: Math.min(30, state.plane.damage) } }, 1080, 520, 0.52);
  ctx.fillStyle = GOLD; roundRect(ctx, 928, 640, 324, 54, 10); ctx.fill();
  label(ctx, "FLY THE SEASON AGAIN  (R)", 1090, 675, 21, INK, "center");
  label(ctx, state.endNote || "", 28, 682, 18, CREAM);
}

function drawRecorderChart(ctx, state, x, y, w, h) {
  ctx.fillStyle = "#fdf6e0"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(18,51,50,0.25)"; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y + h * i / 4); ctx.lineTo(x + w, y + h * i / 4); ctx.stroke(); }
  const trace = state.recorder.length > 4 ? state.recorder : demoTrace();
  for (const [key, color] of [["alt", "#17635e"], ["spd", RED], ["cov", "#4c9a3f"]]) {
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath();
    trace.forEach((pt, i) => {
      const px = x + w * i / (trace.length - 1), py = y + h - pt[key] * h;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.stroke();
  }
  label(ctx, "ALT", x + 6, y + 18, 12, "#17635e");
  label(ctx, "SPD", x + 44, y + 18, 12, RED);
  label(ctx, "COVER", x + 82, y + 18, 12, "#4c9a3f");
}

function demoTrace() {
  return Array.from({ length: 40 }, (_, i) => ({
    alt: 0.25 + 0.55 * Math.sin(i / 39 * Math.PI),
    spd: 0.45 + 0.3 * Math.sin(i / 6),
    cov: i / 39 * 0.9,
  }));
}
