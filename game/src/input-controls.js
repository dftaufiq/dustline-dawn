// input-controls.js — keyboard and mouse, mapped to throttle / bank / pitch / boom.
export function createInput(canvas, handlers) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0, steerX: 0, steerY: 0 };
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    handlers.onKey(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.addEventListener("pointerdown", (e) => {
    const pos = toGameCoords(canvas, e);
    mouse.down = true; mouse.x = pos.x; mouse.y = pos.y; mouse.steerX = 0; mouse.steerY = 0;
    handlers.onPointerDown(pos.x, pos.y);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!mouse.down) return;
    const pos = toGameCoords(canvas, e);
    mouse.steerX = Math.max(-1, Math.min(1, (pos.x - mouse.x) / 170));
    mouse.steerY = Math.max(-1, Math.min(1, (mouse.y - pos.y) / 170));
  });
  const release = () => { mouse.down = false; mouse.steerX = 0; mouse.steerY = 0; };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); handlers.onWheel(e.deltaY < 0 ? 1 : -1); }, { passive: false });

  function readAxes() {
    let turn = 0, pitch = 0, throttle = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) turn -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) turn += 1;
    if (keys.has("ArrowUp")) pitch += 1;
    if (keys.has("ArrowDown")) pitch -= 1;
    if (keys.has("KeyW")) throttle += 1;
    if (keys.has("KeyS")) throttle -= 1;
    if (mouse.down) { turn += mouse.steerX; pitch += mouse.steerY; }
    return {
      turn: Math.max(-1, Math.min(1, turn)),
      pitch: Math.max(-1, Math.min(1, pitch)),
      throttle,
    };
  }
  return { readAxes, keys };
}

export function toGameCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 720,
  };
}
