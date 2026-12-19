// audio-engine.js — radial engine, spray hiss and stall horn, all synthesized.
export function createAudioEngine() {
  let ctx = null, engineOsc = null, engineGain = null, sprayGain = null, hornOsc = null, hornGain = null;
  function ensureStarted() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth";
    const engineFilter = ctx.createBiquadFilter(); engineFilter.type = "lowpass"; engineFilter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf; noise.loop = true;
    const sprayFilter = ctx.createBiquadFilter(); sprayFilter.type = "bandpass"; sprayFilter.frequency.value = 3200;
    sprayGain = ctx.createGain(); sprayGain.gain.value = 0;
    noise.connect(sprayFilter).connect(sprayGain).connect(ctx.destination);
    noise.start();
    hornOsc = ctx.createOscillator(); hornOsc.type = "square"; hornOsc.frequency.value = 620;
    hornGain = ctx.createGain(); hornGain.gain.value = 0;
    hornOsc.connect(hornGain).connect(ctx.destination);
    hornOsc.start();
  }
  function update(state) {
    if (!ctx) return;
    const p = state.plane, flying = state.mode === "fly" && !state.paused;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + p.throttle * 78 + p.speed * 0.12, t, 0.08);
    engineGain.gain.setTargetAtTime(flying && !p.engineOut ? 0.028 + p.throttle * 0.05 : 0, t, 0.1);
    sprayGain.gain.setTargetAtTime(flying && p.spraying && p.chemical > 0 ? 0.045 : 0, t, 0.06);
    hornGain.gain.setTargetAtTime(flying && (p.stall || p.fuel < 12) ? 0.018 : 0, t, 0.05);
  }
  function blip(freq, dur) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.07, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (dur || 0.22));
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + (dur || 0.22));
  }
  return { ensureStarted, update, blip };
}
