// turnaround.js — on the ramp between fields: refuel, repair, pick 1 of 3 refits.
import { REFIT_CARDS } from "./missions.js";
import { drawBiplaneHero, roundRect } from "./biplane-render.js";
import { panel, label, INK, GOLD, RED, TEAL, CREAM } from "./hud-gauges.js";
import { coveragePercent } from "./spray-coverage.js";

export function drawTurnaround(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, "#8fc7c9"); sky.addColorStop(0.5, "#f4d492"); sky.addColorStop(1, "#e8843c");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff0bc"; ctx.beginPath(); ctx.arc(1130, 130, 62, 0, 7); ctx.fill();
  // hangar
  ctx.fillStyle = "#7a4a32"; ctx.fillRect(60, 210, 560, 300);
  ctx.fillStyle = "#5e3826"; ctx.beginPath(); ctx.moveTo(40, 212); ctx.lineTo(340, 108); ctx.lineTo(640, 212); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2e2018"; ctx.fillRect(120, 268, 440, 242);
  ctx.strokeStyle = "rgba(255,243,214,0.25)"; ctx.lineWidth = 3;
  for (let x = 164; x < 560; x += 44) { ctx.beginPath(); ctx.moveTo(x, 268); ctx.lineTo(x, 510); ctx.stroke(); }
  label(ctx, "DUSTLINE STRIP 09", 340, 250, 27, CREAM, "center");
  // ramp
  ctx.fillStyle = "#c8a06a"; ctx.fillRect(0, 510, 1280, 210);
  ctx.fillStyle = "rgba(90,60,30,0.35)";
  for (let i = 0; i < 9; i++) ctx.fillRect(0, 534 + i * 22, 1280, 3);
  // chemical bowser + drums
  ctx.fillStyle = "#17635e"; roundRect(ctx, 880, 448, 210, 74, 16); ctx.fill();
  label(ctx, "CHEMICAL", 985, 492, 21, "#ffffff", "center");
  ctx.fillStyle = "#1d2628";
  for (const x of [920, 1050]) { ctx.beginPath(); ctx.arc(x, 528, 21, 0, 7); ctx.fill(); }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? RED : GOLD; ctx.fillRect(1120 + i * 38, 470, 32, 54);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(1120 + i * 38, 488, 32, 5);
  }
  drawBiplaneHero(ctx, { ...state, plane: { ...state.plane, spraying: false, bank: 0 } }, 430, 468, 0.92);
  // header
  ctx.fillStyle = INK; ctx.fillRect(0, 0, 1280, 76);
  label(ctx, "TURNAROUND", 24, 52, 40, GOLD);
  label(ctx, "PICK 1 OF 3 REFITS", 430, 50, 26, "#ffffff");
  const mm = Math.max(0, Math.floor(state.seasonLeft / 60)), ss = Math.max(0, Math.floor(state.seasonLeft % 60));
  label(ctx, `${mm}:${String(ss).padStart(2, "0")} SEASON LEFT`, 1256, 50, 24, "#ffb199", "right");
  // last field report
  const last = state.fields[Math.max(0, state.fieldIndex - 1)];
  panel(ctx, 700, 96, 556, 132);
  label(ctx, state.touchdownNote || "DOWN SAFE ON THE DIRT", 724, 128, 21, INK);
  if (last) {
    label(ctx, `${last.name}: cover ${coveragePercent(last)}% · grade ${last.grade || "—"}`, 724, 156, 16.5, TEAL);
    label(ctx, "Chemical + fuel refilled · damage patched", 724, 180, 16.5, TEAL);
  }
  label(ctx, `Next: ${state.fields[state.fieldIndex]?.name || "season done"} — ${state.fields[state.fieldIndex]?.goal || ""}`, 724, 208, 16.5, INK);
  // refit cards
  REFIT_CARDS.forEach((card, i) => drawRefitCard(ctx, state, card, 70 + i * 405, 556));
  // instruction pill clear of the aeroplane and the cards
  ctx.fillStyle = "rgba(18,51,50,0.92)"; roundRect(ctx, 352, 516, 576, 30, 8); ctx.fill();
  label(ctx, "PRESS 1 / 2 / 3 OR CLICK A CARD — EVERY REFIT EATS SEASON TIME", 640, 537, 15.5, CREAM, "center");
}

function drawRefitCard(ctx, state, card, x, y) {
  const used = state.refitsTaken.includes(card.id);
  panel(ctx, x, y, 375, 148, used ? "rgba(200,190,170,0.95)" : "rgba(255,243,214,0.97)");
  ctx.fillStyle = used ? "#8a7a5a" : RED; roundRect(ctx, x, y, 375, 44, 10); ctx.fill();
  ctx.fillRect(x, y + 30, 375, 14);
  label(ctx, `${["1", "2", "3"][REFIT_CARDS.indexOf(card)]} · ${card.title}`, x + 18, y + 31, 23, "#ffffff");
  label(ctx, card.cost, x + 357, y + 31, 19, GOLD, "right");
  label(ctx, card.line, x + 18, y + 76, 18, INK);
  label(ctx, used ? "ALREADY FITTED" : card.detail, x + 18, y + 106, 16.5, TEAL);
  label(ctx, used ? "—" : "FIT IT ▸", x + 357, y + 132, 18, RED, "right");
}

export function refitCardAt(x, y) {
  for (let i = 0; i < 3; i++) {
    const cx = 70 + i * 405;
    if (x >= cx && x <= cx + 375 && y >= 556 && y <= 704) return i;
  }
  return -1;
}
