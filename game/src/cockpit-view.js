// cockpit-view.js — final approach from the seat: lit panel, strip ahead, windsock.
import { drawGauge, label, panel, INK, GOLD, RED, CREAM } from "./hud-gauges.js";
import { roundRect } from "./biplane-render.js";
import { headingDegrees, slipPercent, distanceNm } from "./flight-model.js";
import { STRIP } from "./terrain-fields.js";

export function drawCockpitFrame(ctx, state) {
  const p = state.plane;
  // slim windshield pillars + top wing edge: the view stays wide
  ctx.fillStyle = "#2a1f14";
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(64, 54); ctx.lineTo(168, 462); ctx.lineTo(0, 462); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 54); ctx.lineTo(1216, 54); ctx.lineTo(1112, 462); ctx.lineTo(1280, 462); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f7b81e"; ctx.fillRect(64, 54, 1152, 30);
  ctx.fillStyle = RED; ctx.fillRect(64, 54, 80, 30); ctx.fillRect(1136, 54, 80, 30);
  label(ctx, "DUSTLINE", 262, 77, 21, INK, "center");
  label(ctx, "09", 1022, 77, 21, INK, "center");
  // gunsight-style approach reticle
  ctx.strokeStyle = "rgba(255,210,62,0.95)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 330, 58, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 252); ctx.lineTo(640, 292); ctx.moveTo(640, 368); ctx.lineTo(640, 408);
  ctx.moveTo(562, 330); ctx.lineTo(602, 330); ctx.moveTo(678, 330); ctx.lineTo(718, 330); ctx.stroke();
  const sink = p.vsi < -520 ? "SINKING FAST" : p.speed > 104 ? "TOO FAST FOR THE STRIP" : "ON GLIDE — HOLD HER THERE";
  panel(ctx, 430, 112, 420, 44, sink.startsWith("ON") ? "rgba(46,125,50,0.95)" : "rgba(192,57,31,0.95)");
  label(ctx, sink, 640, 142, 24, "#ffffff", "center");
  drawCommitCall(ctx, state);
  drawSlipBall(ctx, state);
  drawWindsock(ctx, state);
  drawInstrumentPanel(ctx, state);
}

// commit or go around: distance to the strip weighed against fuel in the tanks
function drawCommitCall(ctx, state) {
  const p = state.plane;
  const nm = distanceNm(p, STRIP.x, STRIP.y).toFixed(1);
  const commit = p.fuel > 18;
  const txt = `DUSTLINE 09 · ${nm} NM · ${commit ? "COMMIT" : "GO AROUND"} — FUEL ${Math.round(p.fuel)}%`;
  ctx.font = "900 15px Arial";
  const w = ctx.measureText(txt).width + 30;
  ctx.fillStyle = "rgba(18,51,50,0.92)"; roundRect(ctx, 640 - w / 2, 164, w, 28, 8); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; roundRect(ctx, 640 - w / 2, 164, w, 28, 8); ctx.stroke();
  label(ctx, txt, 640, 184, 15, "#ffffff", "center");
}

// slip ball under the reticle: centred ball, clean turn
function drawSlipBall(ctx, state) {
  const slip = slipPercent(state.plane, state.wind);
  const cx = 640, cy = 402;
  ctx.strokeStyle = "rgba(255,243,214,0.9)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 30, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  for (const dx of [-14, 14]) {
    ctx.beginPath(); ctx.moveTo(cx + dx, cy + 16); ctx.lineTo(cx + dx, cy + 30); ctx.stroke();
  }
  const bx = cx + Math.max(-26, Math.min(26, (state.plane.bank * 60 + state.wind * 1.2)));
  ctx.fillStyle = slip > 26 ? RED : GOLD;
  ctx.beginPath(); ctx.arc(bx, cy + 24, 8, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,243,214,0.92)"; roundRect(ctx, cx - 42, cy + 36, 84, 22, 6); ctx.fill();
  label(ctx, `SLIP ${slip}%`, cx, cy + 52, 13, INK, "center");
}

function drawWindsock(ctx, state) {
  const x = 1010, y = 428;
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 118); ctx.stroke();
  const dir = state.wind >= 0 ? 1 : -1, lift = Math.min(1, Math.abs(state.wind) / 14);
  ctx.fillStyle = "#f26a2e";
  ctx.beginPath(); ctx.moveTo(x, y - 118);
  ctx.lineTo(x + dir * (58 + lift * 40), y - 108 + (1 - lift) * 34);
  ctx.lineTo(x + dir * (58 + lift * 40), y - 88 + (1 - lift) * 34);
  ctx.lineTo(x, y - 94); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CREAM; ctx.fillRect(Math.min(x, x + dir * 34), y - 114, 16, 22);
  ctx.fillStyle = "rgba(255,243,214,0.92)"; roundRect(ctx, x - 38, y + 6, 76, 24, 6); ctx.fill();
  label(ctx, `${Math.abs(state.wind)} KT`, x, y + 24, 16, INK, "center");
}

export function drawInstrumentPanel(ctx, state) {
  const p = state.plane;
  const grad = ctx.createLinearGradient(0, 462, 0, 720);
  grad.addColorStop(0, "#3a2c1c"); grad.addColorStop(0.12, "#241a10"); grad.addColorStop(1, "#171008");
  ctx.fillStyle = grad; ctx.fillRect(0, 462, 1280, 258);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 462, 1280, 5);
  // rivets
  ctx.fillStyle = "#8a7a5a";
  for (let x = 24; x < 1280; x += 48) { ctx.beginPath(); ctx.arc(x, 478, 3.5, 0, 7); ctx.fill(); }
  // six big dials, labels BELOW each dial so nothing is clipped by the rim
  drawGauge(ctx, 185, 568, 68, p.speed / 160, "AIRSPEED KT", String(Math.round(p.speed)), GOLD, true);
  drawAttitude(ctx, 368, 568, 68, p.bank, p.pitch);
  label(ctx, "ATTITUDE", 368, 656, 13, "#f4e3bb", "center");
  drawGauge(ctx, 551, 568, 68, p.alt / 900, "ALTITUDE FT", String(Math.round(p.alt)), "#9fd8cf", true);
  drawGauge(ctx, 734, 568, 68, headingDegrees(p.heading) / 360, "HEADING", `${headingDegrees(p.heading)}°`, "#ffffff", true);
  drawGauge(ctx, 917, 568, 68, 0.5 + p.vsi / 2400, "VSI ×100", `${p.vsi >= 0 ? "+" : ""}${Math.round(p.vsi / 100)}`, "#7ac74f", true);
  drawGauge(ctx, 1082, 568, 62, p.throttle, "THROTTLE", `${Math.round(p.throttle * 100)}%`, "#f2a65a", true);
  // throttle quadrant + spray lever, both fully inside the frame
  ctx.fillStyle = "#0d2226"; roundRect(ctx, 1176, 500, 70, 150, 10); ctx.fill();
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 2; roundRect(ctx, 1176, 500, 70, 150, 10); ctx.stroke();
  const leverY = 632 - p.throttle * 112;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(1211, 634); ctx.lineTo(1211, leverY); ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(1211, leverY, 14, 0, 7); ctx.fill();
  label(ctx, "THR", 1211, 674, 13, GOLD, "center");
  ctx.fillStyle = p.spraying ? "#7ac74f" : "#3a4a4c"; roundRect(ctx, 24, 500, 96, 44, 8); ctx.fill();
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 2; roundRect(ctx, 24, 500, 96, 44, 8); ctx.stroke();
  label(ctx, p.spraying ? "SPRAY ON" : "SPRAY OFF", 72, 528, 14, "#ffffff", "center");
  label(ctx, `CHEM ${Math.round(p.chemical)}% · FUEL ${Math.round(p.fuel)}% · DMG ${Math.round(p.damage)}%`, 640, 706, 17, CREAM, "center");
}

function drawAttitude(ctx, cx, cy, r, bank, pitch) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(bank);
  ctx.fillStyle = "#7ec3d8"; ctx.fillRect(-r, -r + pitch * 60, r * 2, r);
  ctx.fillStyle = "#8a6a3a"; ctx.fillRect(-r, pitch * 60, r * 2, r);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(-r, pitch * 60 - 2, r * 2, 4);
  ctx.restore();
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, 7); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx - 44, cy); ctx.lineTo(cx - 14, cy); ctx.lineTo(cx, cy + 10); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx + 44, cy); ctx.stroke();
}
