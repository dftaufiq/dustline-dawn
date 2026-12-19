// biplane-render.js — the yellow duster herself: two wings, struts, boom and plume.
export function drawSprayPlume(ctx, state, cx, cy, scale) {
  const p = state.plane;
  if (!p.spraying || p.chemical <= 0) return;
  const drift = state.wind * 3.2;
  // broad white fan behind the boom, pushed sideways by the crosswind —
  // wide and opaque enough to read as spray at thumbnail size
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    const x = cx + drift * t * 1.9 + Math.sin(i * 12.9) * 34 * t * scale;
    const y = cy + (40 + t * 138) * scale;
    const r = (30 + t * 150) * scale;
    ctx.fillStyle = `rgba(255,252,240,${0.52 - t * 0.3})`;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.52, drift * 0.004, 0, 7); ctx.fill();
  }
  // bright core sheet right off the nozzles
  ctx.fillStyle = "rgba(255,255,255,0.34)";
  ctx.beginPath();
  ctx.moveTo(cx - 165 * scale, cy + 56 * scale);
  ctx.lineTo(cx + 165 * scale, cy + 56 * scale);
  ctx.lineTo(cx + (232 + drift * 1.4) * scale, cy + 162 * scale);
  ctx.lineTo(cx + (-232 + drift * 1.4) * scale, cy + 162 * scale);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 110; i++) {
    const t = ((i * 37) % 100) / 100;
    const x = cx + (Math.sin(i * 91.7) * 235 * t + drift * t * 1.9) * scale;
    const y = cy + (44 + t * 150 + Math.cos(i * 47.3) * 18) * scale;
    ctx.beginPath(); ctx.arc(x, y, (2.2 + t * 4.6) * scale, 0, 7); ctx.fill();
  }
}

export function drawBiplaneHero(ctx, state, cx, cy, scale) {
  const p = state.plane;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-p.bank * 0.55); ctx.scale(scale, scale);
  // ground shadow far below
  ctx.fillStyle = "rgba(30,50,20,0.30)";
  ctx.beginPath(); ctx.ellipse(10, 128, 190, 26, 0, 0, 7); ctx.fill();
  drawSprayPlume(ctx, state, 0, 0, 1);
  // tail feathers
  ctx.fillStyle = "#c93a26";
  wingShape(ctx, -118, 34, 118, 34, 26, 12);
  ctx.beginPath(); ctx.moveTo(-14, 30); ctx.lineTo(0, -44); ctx.lineTo(16, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.font = "900 17px Arial"; ctx.textAlign = "center"; ctx.fillText("09", 1, 8);
  // lower wing (behind fuselage)
  ctx.fillStyle = "#e8a81c"; wingShape(ctx, -196, 30, 196, 30, 44, 16);
  ctx.fillStyle = "#c93a26"; wingShape(ctx, -196, 30, -150, 30, 44, 16); wingShape(ctx, 150, 30, 196, 30, 44, 16);
  // fuselage, tapered toward the nose (away from viewer, up-screen)
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, "#d98f14"); body.addColorStop(0.5, "#ffd23e"); body.addColorStop(1, "#c97e10");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, 58); ctx.quadraticCurveTo(-38, -30, -17, -96);
  ctx.quadraticCurveTo(0, -118, 17, -96); ctx.quadraticCurveTo(38, -30, 30, 58);
  ctx.quadraticCurveTo(0, 76, -30, 58); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a4a08"; ctx.lineWidth = 3; ctx.stroke();
  // red cheatline + hopper
  ctx.fillStyle = "#c93a26"; ctx.fillRect(-31, 18, 62, 13);
  ctx.fillStyle = "#f4e3bb"; roundRect(ctx, -24, -34, 48, 44, 9); ctx.fill();
  ctx.strokeStyle = "#7a4a08"; ctx.lineWidth = 2.5; roundRect(ctx, -24, -34, 48, 44, 9); ctx.stroke();
  ctx.fillStyle = "#123332"; ctx.font = "900 13px Arial"; ctx.fillText("CHEM", 0, -6);
  // cockpit + pilot
  ctx.fillStyle = "#20343c"; ctx.beginPath(); ctx.ellipse(0, -62, 19, 25, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#f2c184"; ctx.beginPath(); ctx.arc(0, -66, 11, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a4a21"; ctx.beginPath(); ctx.arc(0, -71, 11.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-12, -73, 24, 5);
  ctx.strokeStyle = "rgba(190,230,240,0.85)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -86, 17, 12, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  // upper wing on cabane struts
  ctx.strokeStyle = "#5e3c0c"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const [x1, y1, x2, y2] of [[-16, -78, -58, -112], [16, -78, 58, -112], [-150, 22, -158, -104], [150, 22, 158, -104], [-92, 24, -96, -106], [92, 24, 96, -106]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(94,60,12,0.55)"; ctx.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [[-150, 22, -96, -106], [-92, 24, -158, -104], [150, 22, 96, -106], [92, 24, 158, -104]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.fillStyle = "#f7b81e"; wingShape(ctx, -228, -118, 228, -118, 50, 18);
  ctx.fillStyle = "#c93a26"; wingShape(ctx, -228, -118, -176, -118, 50, 18); wingShape(ctx, 176, -118, 228, -118, 50, 18);
  ctx.fillStyle = "#123332"; ctx.font = "900 21px Arial"; ctx.fillText("DUSTLINE", 0, -100);
  // spray boom + nozzles
  ctx.strokeStyle = "#33413f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-168, 52); ctx.lineTo(168, 52); ctx.stroke();
  ctx.fillStyle = "#ffd23e";
  for (let x = -160; x <= 160; x += 32) { ctx.beginPath(); ctx.arc(x, 58, 5, 0, 7); ctx.fill(); }
  // fixed gear
  ctx.strokeStyle = "#33413f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-24, 44); ctx.lineTo(-62, 92); ctx.moveTo(24, 44); ctx.lineTo(62, 92); ctx.stroke();
  for (const sx of [-68, 68]) {
    ctx.fillStyle = "#1d2628"; ctx.beginPath(); ctx.ellipse(sx, 100, 17, 23, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f4e3bb"; ctx.beginPath(); ctx.arc(sx, 100, 7, 0, 7); ctx.fill();
  }
  // prop blur at the nose
  ctx.fillStyle = "rgba(240,240,230,0.35)";
  ctx.beginPath(); ctx.ellipse(0, -112, 62, 13, Math.sin(state.t * 40) * 0.16, 0, 7); ctx.fill();
  if (p.damage > 45) drawDamageSmoke(ctx, state);
  ctx.restore();
}

function drawDamageSmoke(ctx, state) {
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    ctx.fillStyle = `rgba(60,58,54,${0.4 - t * 0.3})`;
    ctx.beginPath(); ctx.arc(Math.sin(i * 7.3 + state.t * 3) * 22 * t, -70 + t * 130, 10 + t * 30, 0, 7); ctx.fill();
  }
}

export function wingShape(ctx, x1, y, x2, y2, depth, tip) {
  ctx.beginPath();
  ctx.moveTo(x1, y); ctx.lineTo(x2, y2); ctx.lineTo(x2 - Math.sign(x2 - x1) * tip, y2 + depth);
  ctx.lineTo(x1 + Math.sign(x2 - x1) * tip, y + depth); ctx.closePath(); ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
