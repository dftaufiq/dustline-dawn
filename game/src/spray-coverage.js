// spray-coverage.js — chemical leaves the boom, drifts with the crosswind, coats cells.
export function driftOffsetMeters(windKt, altFt) {
  return windKt * 1.9 * Math.max(0.35, altFt / 160);
}

export function applySprayPass(field, plane, windKt, dt, swathMul) {
  if (!plane.spraying || plane.chemical <= 0 || plane.alt > 320 || plane.onGround) return 0;
  const drift = driftOffsetMeters(windKt, plane.alt);
  const px = plane.x + drift, py = plane.y;
  const swath = 46 * (swathMul || 1);
  // Fast passes leave holes; slow passes coat thick but risk the stall.
  const coatRate = dt * (plane.speed > 112 ? 0.22 : plane.speed > 92 ? 0.5 : 0.95);
  let coated = 0;
  for (const cell of field.cells) {
    const cx = field.x + (cell.c + 0.5) * 55, cy = field.y + (cell.r + 0.5) * 55;
    const d = Math.hypot(cx - px, cy - py);
    if (d < swath + 34) {
      const before = cell.cov;
      cell.cov = Math.min(1, cell.cov + coatRate * (1 - d / (swath + 60)));
      if (cell.cov > 0.4) cell.blight = Math.max(0, cell.blight - dt * 0.05);
      coated += cell.cov - before;
    }
  }
  plane.chemical = Math.max(0, plane.chemical - dt * 2.1 * (swathMul > 1 ? 1.15 : 1));
  return coated;
}

export function coveragePercent(field) {
  const sum = field.cells.reduce((a, c) => a + c.cov, 0);
  return Math.round(100 * sum / field.cells.length);
}

export function coverageQuality(plane) {
  if (!plane.spraying) return "BOOM OFF";
  if (plane.alt > 320) return "TOO HIGH — NO COAT";
  if (plane.speed > 112) return "TOO FAST — HOLES";
  if (plane.speed < 56) return "STALL EDGE";
  return "COATING CLEAN";
}
