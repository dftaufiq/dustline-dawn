// blight-spread.js — the red rot creeps cell to cell while you decide where to spray.
export function spreadBlightTick(fields, dt, rng) {
  for (const field of fields) {
    const next = field.cells.map((cell) => cell.blight);
    for (const cell of field.cells) {
      if (cell.cov > 0.55) { next[cell.r * 8 + cell.c] = Math.max(0, cell.blight - dt * 0.012); continue; }
      let pressure = 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = cell.c + dc, r = cell.r + dr;
        if (c < 0 || r < 0 || c > 7 || r > 5) continue;
        pressure = Math.max(pressure, field.cells[r * 8 + c].blight);
      }
      if (pressure > 0.32 && rng() < dt * 0.05) {
        next[cell.r * 8 + cell.c] = Math.min(1, cell.blight + dt * 0.045 * pressure);
      }
    }
    field.cells.forEach((cell, i) => { cell.blight = next[i]; });
  }
}

export function fieldBlightPercent(field) {
  const sum = field.cells.reduce((a, c) => a + c.blight, 0);
  return Math.round(100 * sum / field.cells.length);
}

export function valleyBlightPercent(fields) {
  const sum = fields.reduce((a, f) => a + fieldBlightPercent(f), 0);
  return Math.round(sum / fields.length);
}

export function hottestField(fields) {
  return fields.filter((f) => !f.done).sort((a, b) => fieldBlightPercent(b) - fieldBlightPercent(a))[0] || fields[0];
}
