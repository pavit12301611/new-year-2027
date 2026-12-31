/**
 * One requestAnimationFrame loop that only runs while there is effect work to do.
 * Keeps the page idle (no CPU) the rest of the time.
 */
import { stepFx } from "./fx";

let running = false;
let last = 0;

export function ensureLoopStarted(): void {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const busy = stepFx(dt);
  if (busy) {
    requestAnimationFrame(frame);
  } else {
    running = false;
  }
}
