/**
 * Shared full-screen effects canvas: fireworks, confetti and any
 * custom "updater" (used by the 2026 -> 2027 transition).
 */
import { ensureLoopStarted } from "./loop";
import { rand, pick } from "./util";

export const PALETTE = ["#ffc46b", "#f2903a", "#ff8fa8", "#b9e84e", "#f0e8d4", "#ffffff", "#7fd6ff"] as const;

interface Particle {
  kind: "spark" | "confetti";
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  drag: number;
  life: number;
  age: number;
  color: string;
  size: number;
  rot: number;
  vr: number;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  color: string;
}

/** Called every frame; return false to remove it. */
export type Updater = (dt: number) => boolean;

const canvas = document.getElementById("fx") as HTMLCanvasElement;
const context = canvas.getContext("2d");
if (!context) throw new Error("2D canvas not supported");
export const ctx: CanvasRenderingContext2D = context;

let width = 0;
let height = 0;

const particles: Particle[] = [];
const rockets: Rocket[] = [];
const updaters: Updater[] = [];
let flash = 0;

export function resizeFx(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeFx();
window.addEventListener("resize", resizeFx);

export function getSize(): { width: number; height: number } {
  return { width, height };
}

/** Internal: advance everything by dt seconds. Returns true while there is work left. */
export function stepFx(dt: number): boolean {
  ctx.clearRect(0, 0, width, height);

  for (let i = updaters.length - 1; i >= 0; i--) {
    const keep = (updaters[i] as Updater)(dt);
    if (!keep) updaters.splice(i, 1);
  }

  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i] as Rocket;
    r.vy += 520 * dt;
    r.y += r.vy * dt;
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (r.vy >= 0) {
      rockets.splice(i, 1);
      burst(r.x, r.y, 70, [r.color, pick(PALETTE)]);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i] as Particle;
    p.age += dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
      continue;
    }
    const k = Math.pow(p.drag, dt * 60);
    p.vx *= k;
    p.vy = p.vy * k + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    const life = 1 - p.age / p.life;
    ctx.globalAlpha = Math.min(1, life * 1.4);
    ctx.fillStyle = p.color;
    if (p.kind === "spark") {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * life), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 248, 230, ${flash.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    flash = Math.max(0, flash - dt * 1.5);
  }

  return updaters.length > 0 || particles.length > 0 || rockets.length > 0 || flash > 0;
}

export function burst(x: number, y: number, count = 70, colors: readonly string[] = PALETTE): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
    const speed = rand(120, 320);
    particles.push({
      kind: "spark",
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      g: 160,
      drag: 0.985,
      life: rand(1, 1.8),
      age: 0,
      color: pick(colors),
      size: rand(1.6, 2.8),
      rot: 0,
      vr: 0,
    });
  }
  ensureLoopStarted();
}

export function launchRocket(): void {
  const { width: w, height: h } = getSize();
  const apexHeight = rand(h * 0.25, h * 0.6);
  rockets.push({
    x: rand(w * 0.15, w * 0.85),
    y: h,
    vy: -Math.sqrt(2 * 520 * apexHeight),
    color: pick(PALETTE),
  });
  ensureLoopStarted();
}

/** Confetti that shoots up from (x, y) and falls back down. */
export function confetti(x: number, y: number, count = 140): void {
  for (let i = 0; i < count; i++) {
    particles.push({
      kind: "confetti",
      x,
      y,
      vx: rand(-420, 420),
      vy: rand(-900, -350),
      g: 520,
      drag: 0.982,
      life: rand(2.6, 4),
      age: 0,
      color: pick(PALETTE),
      size: rand(4, 7),
      rot: rand(0, Math.PI),
      vr: rand(-8, 8),
    });
  }
  ensureLoopStarted();
}

export function flashScreen(strength: number): void {
  flash = Math.max(flash, strength);
  ensureLoopStarted();
}

export function addUpdater(fn: Updater): void {
  updaters.push(fn);
  ensureLoopStarted();
}
