// missions.js — the eight fields of one blight season, each with a different job.
export const FIELD_MISSIONS = [
  { name: "Alder Bottom", crop: "wheat", goal: "Spray 70% before the blight sets", kind: "coverage", target: 70, wind: 4, blight: 0.18 },
  { name: "Marrow Flats", crop: "beans", goal: "Kill the red hotspot: spray 65%", kind: "hotspot", target: 65, wind: -7, blight: 0.38 },
  { name: "Tern Hollow", crop: "maize", goal: "Ferry chemical in, spray 60%", kind: "ferry", target: 60, wind: 6, blight: 0.22 },
  { name: "Silo Row", crop: "oats", goal: "Thread 4 rings, then spray 55%", kind: "rings", target: 55, wind: -5, blight: 0.20, rings: 4 },
  { name: "Deadstick Acre", crop: "rye", goal: "Low fuel: spray 55% and glide home", kind: "deadstick", target: 55, wind: 3, blight: 0.26 },
  { name: "Crosswind Nine", crop: "barley", goal: "Beat a 14 kt crosswind: spray 65%", kind: "crosswind", target: 65, wind: 14, blight: 0.30 },
  { name: "Flare Field", crop: "clover", goal: "Mark the rescue flare, spray 60%", kind: "flare", target: 60, wind: -9, blight: 0.34 },
  { name: "Last Light", crop: "wheat", goal: "Storm edge: spray 75% before dark", kind: "finale", target: 75, wind: 11, blight: 0.44 },
];

export const REFIT_CARDS = [
  { id: "nozzle", title: "WIDE NOZZLES", line: "Spray swath +45%, chemical use +15%", cost: "6 MIN", detail: "Coverage races the blight" },
  { id: "tank", title: "BIG HOPPER", line: "+60 chemical, climb a little slower", cost: "8 MIN", detail: "Fewer refill diversions" },
  { id: "engine", title: "LIGHT ENGINE", line: "+12 kt, fuel burn -20%, repair 25%", cost: "10 MIN", detail: "Outrun the season clock" },
];

export function fieldOrigin(index) {
  const col = index % 4, row = Math.floor(index / 4);
  return { x: -990 + col * 660, y: 260 + row * 760 };
}

export function createSeasonFields(rng) {
  return FIELD_MISSIONS.map((mission, index) => {
    const origin = fieldOrigin(index);
    const cells = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
      const hot = Math.exp(-(((c - 5.5) ** 2) / 5 + ((r - 3) ** 2) / 4));
      cells.push({ c, r, cov: 0, blight: Math.min(1, mission.blight * hot * (0.7 + rng() * 0.7)) });
    }
    return { ...mission, index, x: origin.x, y: origin.y, w: 440, h: 330, cells, done: false, grade: null, ringsHit: 0 };
  });
}

export function gradeForScore(score, maxScore) {
  const p = maxScore ? score / maxScore : 0;
  if (p >= 0.92) return "S";
  if (p >= 0.82) return "A";
  if (p >= 0.70) return "B";
  if (p >= 0.55) return "C";
  if (p >= 0.40) return "D";
  return "F";
}

export function seasonVerdict(fieldsDone, blightPct, crashed) {
  if (crashed) return "THE VALLEY KEEPS THE PLANE";
  if (fieldsDone >= 8 && blightPct < 35) return "EVERY FIELD HOME";
  if (fieldsDone >= 8) return "SEASON SAVED, SCARRED";
  if (blightPct >= 85) return "THE BLIGHT TOOK THE VALLEY";
  return "DAWN RAN OUT";
}
