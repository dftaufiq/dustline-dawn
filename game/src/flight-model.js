// flight-model.js — throttle, bank, stall and landing discipline for the duster.
export function createAircraft() {
  return {
    x: -990, y: -260, alt: 130, heading: 0, speed: 82, throttle: 0.62,
    bank: 0, pitch: 0, vsi: 0, fuel: 78, chemical: 72, damage: 12,
    spraying: false, onGround: false, crashed: false, landed: false,
    stall: false, engineOut: false, distanceFlown: 0,
    // per-surface condition: a bent wing rolls her, a bent gear bounces her
    surfaces: { wing: 94, gear: 88, engine: 92 },
  };
}

// live energy discipline the pilot flies by: slip, stall margin, turn quality
export function slipPercent(plane, windKt) {
  return Math.round(Math.abs(Math.sin(plane.bank) * 38 + (windKt || 0) * 0.7));
}
export function stallMarginKt(plane) { return Math.round(plane.speed - 52); }
export function turnQuality(plane, windKt) {
  const slip = slipPercent(plane, windKt);
  if (plane.stall) return "STALLING";
  if (slip > 26) return "SKIDDING";
  if (Math.abs(plane.bank) > 0.55) return "STEEP TURN";
  return slip < 12 ? "CLEAN TURN" : "TURN OK";
}
export function distanceNm(plane, x, y) {
  return Math.hypot(x - plane.x, y - plane.y) / 1852;
}

export function headingDegrees(heading) {
  return ((Math.round(heading * 180 / Math.PI) % 360) + 360) % 360;
}

export function stepFlight(plane, input, dt, mods) {
  const m = mods || { topSpeed: 0, burn: 1 };
  if (plane.crashed) return plane;
  plane.throttle = clamp(plane.throttle + (input.throttle || 0) * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) { plane.engineOut = true; plane.throttle = 0; }
  const targetBank = (input.turn || 0) * 0.85;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 3.2);
  const turnRate = Math.tan(plane.bank) * 9.81 / Math.max(28, plane.speed * 0.514) * 0.62;
  plane.heading += turnRate * dt * (plane.onGround ? 0.25 : 1);
  const targetPitch = (input.pitch || 0) * 0.5;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 2.6);
  const cruise = 34 + plane.throttle * (96 + m.topSpeed);
  plane.speed += (cruise - plane.speed) * Math.min(1, dt * 0.45);
  plane.speed -= plane.pitch * 26 * dt;
  plane.speed -= Math.abs(plane.bank) * 7 * dt;
  plane.speed = clamp(plane.speed, 0, 165);
  plane.stall = !plane.onGround && plane.speed < 52;
  let climb = plane.pitch * plane.speed * 0.42 + (plane.throttle - 0.42) * 14;
  if (plane.stall) climb -= 26;
  if (plane.engineOut) climb -= 9;
  plane.vsi = climb * 9.6; // feet per minute, poster scale
  if (!plane.onGround || plane.speed > 58) {
    plane.alt += climb * dt;
    if (plane.alt > 0) plane.onGround = false;
  }
  const ms = plane.speed * 0.514 * (plane.onGround ? 0.55 : 1);
  plane.x += Math.sin(plane.heading) * ms * dt;
  plane.y += Math.cos(plane.heading) * ms * dt;
  plane.distanceFlown += ms * dt;
  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - plane.throttle * dt * 0.34 * m.burn);
  plane.alt = Math.min(plane.alt, 900);
  return plane;
}

export function judgeTouchdown(plane, strip) {
  const dx = plane.x - strip.x, dy = plane.y - strip.y;
  const along = dy, across = dx;
  const onStrip = Math.abs(across) < 46 && along > -330 && along < 330;
  const aligned = Math.abs(Math.sin(plane.heading)) < 0.45;
  if (!onStrip) return { result: "crash", reason: "Put her down in the crops" };
  if (!aligned) return { result: "crash", reason: "Crossed the strip sideways" };
  if (plane.speed > 104) return { result: "crash", reason: "Too fast: ran through the fence" };
  if (plane.vsi < -620) return { result: "crash", reason: "Dropped her in: gear folded" };
  const greaser = plane.speed < 78 && plane.vsi > -260 && Math.abs(across) < 16;
  return { result: "landed", reason: greaser ? "Greaser on the centreline" : "Firm, but she is down", greaser };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
