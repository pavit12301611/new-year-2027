/**
 * The moment: the big "2026" breaks into particles, they explode, regroup into
 * "2027", a flash goes off and fireworks fill the sky.
 */
import { addUpdater, burst, confetti, flashScreen, getSize, launchRocket, ctx } from "./fx";
import { $, rand, reducedMotion, shuffle } from "./util";

const FROM_TEXT = "2026";
const TO_TEXT = "2027";
const CANVAS_W = 1200;
const CANVAS_H = 420;
const GLYPH_WIDTH = 820; // approximate width of a 4-digit year in canvas units
const MAX_DOTS = 2400;

const GOLD_SKIN = ["#f0e8d4", "#ffc46b", "#f2903a"];
const NEW_SKIN = ["#ffc46b", "#ff8fa8", "#b9e84e", "#fff3d6", "#7fd6ff"];

type Pt = [number, number];

let running = false;
let closed = false;
let overlay: HTMLElement;
let onRevealCb: () => void = () => {};

/** Rasterise a year and return the centre-relative pixel positions that are filled. */
async function sampleText(text: string): Promise<Pt[]> {
  try {
    await document.fonts.load('800 340px "Plus Jakarta Sans"');
  } catch {
    /* fall back to whatever font is available */
  }
  const c = document.createElement("canvas");
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  const g = c.getContext("2d");
  if (!g) return [];
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '800 340px "Plus Jakarta Sans", system-ui, "Segoe UI", sans-serif';
  g.fillText(text, CANVAS_W / 2, CANVAS_H / 2);
  const data = g.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
  const pts: Pt[] = [];
  const step = 8;
  for (let y = 0; y < CANVAS_H; y += step) {
    for (let x = 0; x < CANVAS_W; x += step) {
      if ((data[(y * CANVAS_W + x) * 4 + 3] ?? 0) > 128) {
        pts.push([x - CANVAS_W / 2, y - CANVAS_H / 2]);
      }
    }
  }
  return pts;
}

const easeOutCubic = (f: number): number => 1 - Math.pow(1 - f, 3);
const easeInOutCubic = (f: number): number =>
  f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;

function showOverlay(withText: boolean): void {
  overlay.classList.add("on");
  overlay.setAttribute("aria-hidden", "false");
  if (withText) overlay.classList.add("show-text");
}

export function closeTransition(): void {
  if (!running) return;
  closed = true;
  running = false;
  overlay.classList.remove("on", "show-text");
  overlay.setAttribute("aria-hidden", "true");
}

export async function playTransition(onReveal: () => void): Promise<void> {
  if (running) return;
  overlay = $("transition");
  onRevealCb = onReveal;
  running = true;
  closed = false;

  if (reducedMotion()) {
    showOverlay(true);
    onRevealCb();
    return;
  }

  const [fromPts, toPts] = await Promise.all([sampleText(FROM_TEXT), sampleText(TO_TEXT)]);
  if (closed) return;

  const { width, height } = getSize();
  const scale = Math.min(1, (width * 0.9) / GLYPH_WIDTH);
  const cx = width / 2;
  const cy = height * 0.42;
  const n = Math.min(fromPts.length, toPts.length, MAX_DOTS);
  const from = shuffle(fromPts).slice(0, n);
  const to = shuffle(toPts).slice(0, n);

  const ax = new Float32Array(n);
  const ay = new Float32Array(n);
  const bx = new Float32Array(n);
  const by = new Float32Array(n);
  const ex = new Float32Array(n);
  const ey = new Float32Array(n);
  const colorFrom: string[] = [];
  const colorTo: string[] = [];
  const size = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const f = from[i] as Pt;
    const t = to[i] as Pt;
    ax[i] = cx + f[0] * scale;
    ay[i] = cy + f[1] * scale;
    bx[i] = cx + t[0] * scale;
    by[i] = cy + t[1] * scale;
    const angle = rand(0, Math.PI * 2);
    const dist = rand(120, 340) * Math.max(0.6, scale);
    ex[i] = (ax[i] ?? 0) + Math.cos(angle) * dist;
    ey[i] = (ay[i] ?? 0) + Math.sin(angle) * dist;
    colorFrom.push(GOLD_SKIN[i % GOLD_SKIN.length] ?? "#f0e8d4");
    colorTo.push(NEW_SKIN[i % NEW_SKIN.length] ?? "#ffc46b");
    size[i] = rand(1.4, 2.6) * Math.max(0.7, scale);
  }

  // Timeline (seconds)
  const HOLD = 0.9;
  const EXPLODE = 0.8;
  const GATHER_AT = HOLD + EXPLODE;
  const GATHER = 1.8;
  const REVEAL_AT = GATHER_AT + GATHER;
  let t = 0;
  let revealed = false;
  let fireworkTimer = 0;
  let launched = 0;

  showOverlay(false);

  addUpdater((dt) => {
    if (closed) return false;
    t += dt;
    ctx.save();

    for (let i = 0; i < n; i++) {
      let x: number;
      let y: number;
      let color: string;
      const sz = size[i] ?? 2;

      if (t < HOLD) {
        const jitter = Math.sin(t * 7 + i) * 0.5;
        x = (ax[i] ?? 0) + jitter;
        y = (ay[i] ?? 0);
        color = colorFrom[i] ?? "#f0e8d4";
      } else if (t < GATHER_AT) {
        const f = easeOutCubic((t - HOLD) / EXPLODE);
        x = (ax[i] ?? 0) + ((ex[i] ?? 0) - (ax[i] ?? 0)) * f;
        y = (ay[i] ?? 0) + ((ey[i] ?? 0) - (ay[i] ?? 0)) * f;
        color = colorFrom[i] ?? "#f0e8d4";
      } else if (t < REVEAL_AT) {
        const f = easeInOutCubic((t - GATHER_AT) / GATHER);
        const curl = Math.sin(Math.PI * f) * 70;
        const dx = (bx[i] ?? 0) - (ex[i] ?? 0);
        const dy = (by[i] ?? 0) - (ey[i] ?? 0);
        const len = Math.hypot(dx, dy) || 1;
        x = (ex[i] ?? 0) + dx * f + (-dy / len) * curl;
        y = (ey[i] ?? 0) + dy * f + (dx / len) * curl;
        color = f > 0.6 ? colorTo[i] ?? "#ffc46b" : colorFrom[i] ?? "#f0e8d4";
      } else {
        const twinkle = 0.75 + 0.25 * Math.sin(t * 4 + i * 0.37);
        x = bx[i] ?? 0;
        y = by[i] ?? 0;
        ctx.globalAlpha = twinkle;
        color = colorTo[i] ?? "#ffc46b";
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (!revealed && t >= REVEAL_AT) {
      revealed = true;
      flashScreen(1);
      burst(cx, cy, 90);
      showOverlay(true);
      onRevealCb();
    }

    // Fireworks fill the sky for the first few seconds after the reveal.
    if (t >= REVEAL_AT - 0.2 && launched < 26) {
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        launchRocket();
        launched++;
        fireworkTimer = rand(0.16, 0.38);
      }
    }
    if (t >= REVEAL_AT + 0.6 && t < REVEAL_AT + 0.7) {
      confetti(width / 2, height, 120);
    }

    return running;
  });
}
