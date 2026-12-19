// main.js — DUSTLINE DAWN season loop: fly, spray, land, refit, logbook.
import { createAircraft, stepFlight, judgeTouchdown, clamp } from "./flight-model.js";
import { createSeasonFields, REFIT_CARDS, gradeForScore } from "./missions.js";
import { spreadBlightTick, valleyBlightPercent } from "./blight-spread.js";
import { applySprayPass, coveragePercent } from "./spray-coverage.js";
import { drawSkyAndHills, drawValleyGround, STRIP } from "./terrain-fields.js";
import { drawBiplaneHero } from "./biplane-render.js";
import { drawTopBar, drawDecisionBanner, drawFieldChecklist, drawResourcePanel, drawGaugeStrip, drawHelpOverlay, label, INK, GOLD } from "./hud-gauges.js";
import { drawCockpitFrame } from "./cockpit-view.js";
import { drawTurnaround, refitCardAt } from "./turnaround.js";
import { drawLogbook } from "./debrief-logbook.js";
import { createAudioEngine } from "./audio-engine.js";
import { createInput } from "./input-controls.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = 1280; canvas.height = 720;
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let rngState = (parseInt(params.get("seed") || "7", 10) * 2654435761) >>> 0;
function rng() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }

const audio = createAudioEngine();
const state = {};
function startSeason() {
  Object.assign(state, {
    mode: "fly", view: "chase", paused: false, help: false, t: 0,
    plane: createAircraft(), fields: createSeasonFields(rng), fieldIndex: 0,
    seasonLeft: 480, score: 0, bestScore: Number(localStorage.getItem("dustline-best") || 0),
    refitsUsed: 0, refitsTaken: [], mods: { swath: 1, topSpeed: 0, burn: 1 },
    wind: 4, banner: "", bannerUntil: 0, birds: [], recorder: [], recordTimer: 0,
    touchdownNote: "", endNote: "", horizon: 300, ringCooldown: 0, birdTimer: 14,
  });
  state.plane.x = state.fields[0].x + 220; state.plane.y = state.fields[0].y - 520;
  state.wind = state.fields[0].wind;
  setBanner("FIELD 1 — ALDER BOTTOM: SPRAY THE RED", 4);
}
function setBanner(text, seconds) { state.banner = text; state.bannerUntil = state.t + (seconds || 3); }

const input = createInput(canvas, {
  onKey(code) {
    audio.ensureStarted();
    if (code === "KeyH") state.help = !state.help;
    else if (state.help) state.help = false;
    else if (code === "KeyP" || code === "Escape") state.paused = !state.paused;
    else if (code === "KeyR") startSeason();
    else if (code === "KeyC" && state.mode === "fly") state.view = state.view === "chase" ? "cockpit" : "chase";
    else if (code === "Space" && state.mode === "fly") { state.plane.spraying = !state.plane.spraying; audio.blip(state.plane.spraying ? 880 : 440); }
    else if (state.mode === "turnaround" && ["Digit1", "Digit2", "Digit3"].includes(code)) chooseRefit(Number(code.slice(-1)) - 1);
    else if (state.mode === "turnaround" && code === "Enter") takeOff(2, "NO REFIT — STRAIGHT BACK OUT");
  },
  onPointerDown(x, y) {
    audio.ensureStarted();
    if (state.help) { state.help = false; return; }
    if (state.mode === "turnaround") { const i = refitCardAt(x, y); if (i >= 0) chooseRefit(i); }
    else if (state.mode === "logbook" && x > 928 && y > 640) startSeason();
  },
  onWheel(dir) { state.plane.throttle = clamp(state.plane.throttle + dir * 0.07, 0, 1); },
});

function chooseRefit(index) {
  const card = REFIT_CARDS[index];
  if (!card || state.refitsTaken.includes(card.id)) { audio.blip(220); return; }
  state.refitsTaken.push(card.id); state.refitsUsed++;
  if (card.id === "nozzle") state.mods.swath = 1.45;
  if (card.id === "tank") state.plane.chemical = 160;
  if (card.id === "engine") { state.mods.topSpeed = 12; state.mods.burn = 0.8; state.plane.damage = Math.max(0, state.plane.damage - 25); }
  audio.blip(660, 0.3);
  takeOff(parseInt(card.cost, 10), `${card.title} FITTED`);
}

function takeOff(minutes, note) {
  state.seasonLeft = Math.max(20, state.seasonLeft - minutes * 6);
  state.mode = "fly"; state.view = "chase";
  const p = state.plane;
  p.x = STRIP.x; p.y = STRIP.y - 260; p.alt = 55; p.heading = 0; p.speed = 74;
  p.throttle = 0.78; p.bank = 0; p.pitch = 0.18; p.onGround = false; p.landed = false;
  p.fuel = 100; if (state.mods.swath && p.chemical < 100) p.chemical = 100;
  p.damage = Math.max(0, p.damage - 30);
  const field = state.fields[state.fieldIndex];
  if (field) { state.wind = field.wind; setBanner(`${note} — ${field.name.toUpperCase()}: ${field.goal.toUpperCase()}`, 4.5); }
}

function endSeason(note) {
  state.mode = "logbook"; state.endNote = note;
  if (state.score > state.bestScore) { state.bestScore = state.score; try { localStorage.setItem("dustline-best", String(state.score)); } catch {} }
}

function update(dt) {
  state.t += dt;
  if (state.banner && state.t > state.bannerUntil) state.banner = "";
  if (state.mode !== "fly" || state.paused || state.help) return;
  const p = state.plane, field = state.fields[state.fieldIndex];
  state.seasonLeft -= dt;
  state.wind = (field ? field.wind : 4) + Math.sin(state.t * 0.35) * 2.2;
  stepFlight(p, input.readAxes(), dt, state.mods);
  // spray every field under the boom, score what coats
  if (p.spraying && p.chemical > 0) {
    let coated = 0;
    for (const f of state.fields) coated += applySprayPass(f, p, state.wind, dt, state.mods.swath);
    state.score += Math.round(coated * 900);
  }
  spreadBlightTick(state.fields, dt, rng);
  updateBirds(dt);
  checkRings(dt);
  // recorder trace
  state.recordTimer -= dt;
  if (state.recordTimer <= 0) {
    state.recordTimer = 0.5;
    state.recorder.push({ alt: clamp(p.alt / 700, 0, 1), spd: clamp(p.speed / 160, 0, 1), cov: field ? coveragePercent(field) / 100 : 0 });
    if (state.recorder.length > 240) state.recorder.shift();
  }
  // field complete?
  if (field && !field.done && coveragePercent(field) >= field.target && (field.kind !== "rings" || field.ringsHit >= field.rings)) {
    field.done = true;
    field.grade = gradeForScore(coveragePercent(field), 100);
    state.score += 700 + Math.round(p.chemical) * 2;
    audio.blip(990, 0.35);
    setBanner(`${field.name.toUpperCase()} COVERED ${coveragePercent(field)}% — LAND AT DUSTLINE 09`, 6);
  }
  // touchdown / crash
  if (p.alt <= 2 && p.vsi < 0 && !p.onGround) {
    p.alt = 0;
    const verdict = judgeTouchdown(p, STRIP);
    if (verdict.result === "landed") {
      p.onGround = true; p.landed = true; p.spraying = false;
      state.touchdownNote = verdict.reason.toUpperCase();
      state.score += verdict.greaser ? 350 : 180;
      audio.blip(523, 0.3);
      const next = state.fields.findIndex((f) => !f.done);
      if (next === -1) { endSeason("All eight fields sprayed and she came home."); return; }
      state.fieldIndex = next;
      state.mode = "turnaround";
    } else {
      p.crashed = true; p.damage = 100; p.spraying = false;
      endSeason(`${verdict.reason}. The logbook keeps the season anyway.`);
      return;
    }
  }
  if (p.damage >= 100) { p.crashed = true; endSeason("Damage took her out of the sky."); return; }
  if (valleyBlightPercent(state.fields) >= 85) { endSeason("The red reached 85% of the valley."); return; }
  if (state.seasonLeft <= 0) { endSeason("Dark fell on the valley."); return; }
  audio.update(state);
}

function updateBirds(dt) {
  const p = state.plane;
  state.birdTimer -= dt;
  if (state.birdTimer <= 0 && state.birds.length === 0) {
    state.birdTimer = 16 + rng() * 14;
    const bx = p.x + Math.sin(p.heading) * 700 + (rng() - 0.5) * 300;
    const by = p.y + Math.cos(p.heading) * 700 + (rng() - 0.5) * 300;
    state.birds = Array.from({ length: 7 }, (_, i) => ({ x: bx + (i % 3) * 26, y: by + Math.floor(i / 3) * 30, z: p.alt + (rng() - 0.5) * 30, phase: rng() * 6 }));
  }
  for (const b of state.birds) { b.x += dt * 14; b.y -= dt * 6; }
  const hit = state.birds.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 42 && Math.abs(b.z - p.alt) < 34);
  if (hit) {
    p.damage = Math.min(100, p.damage + 14); state.birds = [];
    setBanner("BIRD STRIKE — DAMAGE +14%", 3.5); audio.blip(196, 0.4);
  }
  state.birds = state.birds.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) < 1600);
}

function checkRings(dt) {
  const field = state.fields[state.fieldIndex];
  state.ringCooldown -= dt;
  if (!field || field.kind !== "rings" || state.ringCooldown > 0) return;
  const p = state.plane;
  if (Math.hypot(p.x - (field.x + 220), p.y - (field.y + 165)) < 90 && p.alt > 40 && p.alt < 220) {
    field.ringsHit = Math.min(field.rings, field.ringsHit + 1);
    state.ringCooldown = 4; state.score += 220; audio.blip(1175, 0.25);
    setBanner(`RING ${field.ringsHit}/${field.rings} CLEAN +220`, 3);
  }
}

function render() {
  ctx.clearRect(0, 0, 1280, 720);
  if (state.mode === "turnaround") { drawTurnaround(ctx, state); return; }
  if (state.mode === "logbook") { drawLogbook(ctx, state); return; }
  state.horizon = state.view === "cockpit" ? 330 : 292 + state.plane.pitch * -46;
  drawSkyAndHills(ctx, state);
  drawValleyGround(ctx, state);
  if (state.view === "cockpit") {
    drawCockpitFrame(ctx, state);
    drawTopBar(ctx, state);
  } else {
    const p = state.plane;
    const cx = 640 - p.bank * 60, cy = 436 - p.pitch * 70;
    drawBiplaneHero(ctx, state, cx, cy, 1.08);
    drawTopBar(ctx, state);
    drawDecisionBanner(ctx, state);
    drawFieldChecklist(ctx, state);
    drawResourcePanel(ctx, state);
    drawGaugeStrip(ctx, state);
  }
  if (state.paused) {
    ctx.fillStyle = "rgba(13,34,38,0.72)"; ctx.fillRect(0, 0, 1280, 720);
    label(ctx, "PAUSED", 640, 350, 64, GOLD, "center");
    label(ctx, "P to fly · H for help · R to restart the season", 640, 396, 21, "#ffffff", "center");
  }
  if (state.help) drawHelpOverlay(ctx, state);
  const status = document.getElementById("status");
  if (status) status.textContent = `${state.mode} field ${state.fieldIndex + 1} speed ${Math.round(state.plane.speed)} altitude ${Math.round(state.plane.alt)}`;
}

// ---- deterministic screenshot states (?shot=cover|cockpit|turnaround|logbook) ----
function applyShotPreset(name) {
  startSeason();
  const p = state.plane;
  if (name === "cover") {
    state.fields[0].done = true; state.fields[0].grade = "A";
    state.fields[0].cells.forEach((c) => { c.cov = 0.85; c.blight *= 0.2; });
    state.fieldIndex = 1;
    const f = state.fields[1];
    // cover moment: west rows sprayed clean, east hotspot brick-red at 38% blight
    f.cells.forEach((c) => {
      c.cov = c.c < 3 ? 0.82 : 0.05;
      const hot = c.c >= 4 && c.r >= 1 && c.r <= 5 && !(c.c === 7 && c.r === 5) && !(c.c === 4 && c.r === 1);
      c.blight = hot ? 0.95 : 0.04;
    });
    // west of the field, so the red hotspot + ring sit clear of the aeroplane
    p.x = f.x + 30; p.y = f.y - 165; p.alt = 148; p.speed = 88; p.throttle = 0.66;
    p.heading = 0.06; p.bank = 0.22; p.spraying = true; p.chemical = 58; p.fuel = 64; p.damage = 18;
    p.surfaces = { wing: 92, gear: 81, engine: 88 };
    state.wind = -7; state.seasonLeft = 402; state.score = 12450; state.refitsUsed = 1; state.refitsTaken = ["nozzle"];
    state.banner = ""; state.t = 3.2;
    state.birds = Array.from({ length: 6 }, (_, i) => ({ x: p.x + 240 + i * 30, y: p.y + 620 + (i % 2) * 36, z: 190, phase: i }));
  } else if (name === "cockpit") {
    state.view = "cockpit"; state.fieldIndex = 1;
    state.fields[0].done = true; state.fields[0].grade = "A";
    p.x = STRIP.x + 14; p.y = STRIP.y - 640; p.alt = 96; p.speed = 76; p.throttle = 0.38;
    p.heading = 0.02; p.bank = -0.05; p.pitch = -0.12; p.vsi = -310; p.chemical = 24; p.fuel = 41; p.damage = 18;
    state.wind = -9; state.seasonLeft = 356; state.score = 13980; state.refitsUsed = 1; state.t = 5.1;
  } else if (name === "turnaround") {
    state.fields[0].done = true; state.fields[0].grade = "A";
    state.fields[0].cells.forEach((c) => { c.cov = 0.84; });
    state.fields[1].done = true; state.fields[1].grade = "B";
    state.fields[1].cells.forEach((c) => { c.cov = 0.68; });
    state.fieldIndex = 2; state.mode = "turnaround";
    state.touchdownNote = "GREASER ON THE CENTRELINE";
    p.chemical = 100; p.fuel = 100; p.damage = 9;
    state.seasonLeft = 318; state.score = 18240; state.refitsUsed = 1; state.refitsTaken = ["nozzle"]; state.t = 2.4;
  } else if (name === "logbook") {
    const covs = [0.88, 0.71, 0.66, 0.62, 0.58, 0.7, 0.64, 0.79];
    state.fields.forEach((f, i) => {
      f.done = true; f.grade = gradeForScore(covs[i] * 100, 100);
      f.cells.forEach((c, j) => { c.cov = (j * 37 % 100) / 100 < covs[i] ? 0.85 : 0.1; c.blight *= 0.35; });
    });
    state.fieldIndex = 7; state.mode = "logbook"; state.score = 9640; state.bestScore = 8120;
    state.refitsUsed = 3; p.damage = 23; p.chemical = 17; p.distanceFlown = 28400;
    state.endNote = "All eight fields sprayed and she came home before dark.";
    state.recorder = Array.from({ length: 60 }, (_, i) => ({
      alt: 0.22 + 0.6 * Math.abs(Math.sin(i / 9)), spd: 0.42 + 0.32 * Math.sin(i / 5), cov: i / 59 * 0.92,
    }));
    state.t = 1.8;
  }
}

startSeason();
if (shot) applyShotPreset(shot);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// exposed for local playtest scripts (no effect on play)
window.__dustline = { state, startSeason, update, chooseRefit, applyShotPreset };
