/**
 * The "0" glass from the brief, drawn on canvas: the drink level falls as you scroll,
 * ice cubes sit in it, and bubbles rise from the bottom.
 */
import { reducedMotion } from "./util";

interface Bubble { x: number; y: number; r: number; speed: number; }

export function initGlass(): void {
  const canvas = document.getElementById("glass") as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const still = reducedMotion();
  const bubbles: Bubble[] = [];
  let w = 0;
  let h = 0;
  let shownLevel = 0.84;

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  window.addEventListener("resize", resize);
  resize();

  // Progress through the page, 0 at the top, 1 at the bottom.
  const progress = (): number => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  };

  const drawGlass = (t: number): void => {
    const narrow = w < 760;
    const gh = h * (narrow ? 0.46 : 0.66);
    const gw = Math.min(gh * 0.62, w * (narrow ? 0.7 : 0.36));
    const cx = narrow ? w * 0.5 : w * 0.74;
    const cy = narrow ? h * 0.72 : h * 0.52;
    const top = cy - gh / 2;
    const bottom = cy + gh / 2;
    const topHalf = gw / 2;
    const botHalf = gw * 0.43;
    const radius = gw * 0.12;

    const outline = new Path2D();
    outline.moveTo(cx - topHalf, top);
    outline.lineTo(cx - botHalf, bottom - radius);
    outline.quadraticCurveTo(cx - botHalf, bottom, cx - botHalf + radius, bottom);
    outline.lineTo(cx + botHalf - radius, bottom);
    outline.quadraticCurveTo(cx + botHalf, bottom, cx + botHalf, bottom - radius);
    outline.lineTo(cx + topHalf, top);
    outline.closePath();

    const p = progress();
    const target = 0.84 - 0.74 * p;
    shownLevel += (target - shownLevel) * 0.08;
    const surfaceY = bottom - (bottom - top) * shownLevel;

    ctx.save();
    // Glass body
    ctx.fillStyle = "rgba(240, 232, 212, 0.06)";
    ctx.fill(outline);

    // Liquid, clipped to the glass
    ctx.save();
    ctx.clip(outline);
    const liquid = ctx.createLinearGradient(0, surfaceY, 0, bottom);
    liquid.addColorStop(0, "#ffc46b");
    liquid.addColorStop(0.45, "#ff9f3f");
    liquid.addColorStop(1, "#d9560c");
    ctx.fillStyle = liquid;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf - 4, surfaceY);
    for (let x = cx - topHalf - 4; x <= cx + topHalf + 4; x += 6) {
      const wave = still ? 0 : Math.sin(x * 0.04 + t * 0.002) * 4 + Math.sin(x * 0.09 - t * 0.0023) * 2;
      ctx.lineTo(x, surfaceY + wave);
    }
    ctx.lineTo(cx + topHalf + 4, bottom + 10);
    ctx.lineTo(cx - topHalf - 4, bottom + 10);
    ctx.closePath();
    ctx.fill();

    // Surface highlight
    ctx.strokeStyle = "rgba(255, 245, 220, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, surfaceY, topHalf * 0.82, 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Ice cubes sitting below the surface
    const ice = [
      { fx: -0.22, fy: 0.22, s: 0.2, r: 0.2 },
      { fx: 0.18, fy: 0.42, s: 0.18, r: -0.25 },
      { fx: -0.02, fy: 0.66, s: 0.22, r: 0.1 },
    ];
    for (const c of ice) {
      const y = surfaceY + (bottom - surfaceY) * c.fy;
      if (y < surfaceY + 16) continue;
      const x = cx + gw * c.fx;
      const s = gw * c.s;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.r + (still ? 0 : Math.sin(t * 0.001 + x) * 0.04));
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Bubbles
    if (!still && Math.random() < 0.25) {
      bubbles.push({ x: cx + (Math.random() - 0.5) * gw * 0.6, y: bottom - 10, r: 1 + Math.random() * 2.5, speed: 30 + Math.random() * 60 });
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (!b) continue;
      b.y -= b.speed / 60;
      if (b.y < surfaceY) {
        bubbles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = "rgba(255, 248, 230, 0.55)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glass outline and highlight
    ctx.strokeStyle = "rgba(240, 232, 212, 0.55)";
    ctx.lineWidth = 3;
    ctx.stroke(outline);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf * 0.78, top + gh * 0.08);
    ctx.lineTo(cx - botHalf * 0.8, bottom - gh * 0.1);
    ctx.stroke();
    ctx.restore();

    // Keep the ruler's fill in step with the drink
    const fill = document.querySelector<HTMLElement>(".ruler .fill");
    if (fill) fill.style.height = `${Math.round(shownLevel * 100)}%`;
  };

  const frame = (t: number): void => {
    ctx.clearRect(0, 0, w, h);
    drawGlass(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
