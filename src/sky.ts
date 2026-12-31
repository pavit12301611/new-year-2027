/** Slow twinkling starfield with occasional shooting stars and mouse parallax. */
import { rand, reducedMotion } from "./util";

interface Star {
  x: number;
  y: number;
  r: number;
  depth: number;
  phase: number;
  speed: number;
}

interface Shooter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export function initSky(): void {
  const canvas = document.getElementById("sky") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const still = reducedMotion();
  let width = 0;
  let height = 0;
  let stars: Star[] = [];
  const shooters: Shooter[] = [];
  let mx = 0;
  let my = 0;
  let nextShooter = rand(3, 6);
  let last = performance.now();

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((width * height) / 5200);
    stars = Array.from({ length: count }, () => ({
      x: rand(0, width),
      y: rand(0, height),
      r: rand(0.3, 1.5),
      depth: rand(0.2, 1),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.6, 2.2),
    }));
  };

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mx = e.clientX / width - 0.5;
    my = e.clientY / height - 0.5;
  });
  resize();

  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      const t = still ? 0 : now / 1000;
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const px = s.x + mx * 18 * s.depth;
      const py = s.y + my * 12 * s.depth;
      ctx.globalAlpha = alpha * s.depth;
      ctx.fillStyle = s.r > 1.1 ? "#ffe9b8" : "#f0e8d4";
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!still) {
      nextShooter -= dt;
      if (nextShooter <= 0) {
        nextShooter = rand(5, 9);
        shooters.push({
          x: rand(width * 0.3, width),
          y: rand(0, height * 0.4),
          vx: -rand(500, 800),
          vy: rand(220, 360),
          life: 1,
        });
      }
      for (let i = shooters.length - 1; i >= 0; i--) {
        const sh = shooters[i];
        if (!sh) continue;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.life -= dt * 1.1;
        if (sh.life <= 0) {
          shooters.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 0.22, sh.y - sh.vy * 0.22);
        grad.addColorStop(0, `rgba(255, 236, 190, ${sh.life})`);
        grad.addColorStop(1, "rgba(255, 236, 190, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 0.22, sh.y - sh.vy * 0.22);
        ctx.stroke();
      }
    }

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
