/** Wish card maker: draws a 1080 x 1350 card on canvas, with download and WhatsApp share. */
import { $ } from "./util";

type Style = "gold" | "pink" | "lime";

interface Theme {
  top: string;
  bottom: string;
  glow: string;
  ink: string;
  accent: string;
}

const THEMES: Record<Style, Theme> = {
  gold: { top: "#2a6b4f", bottom: "#0b2419", glow: "rgba(255, 196, 107, 0.35)", ink: "#f0e8d4", accent: "#ffc46b" },
  pink: { top: "#ff8fa8", bottom: "#c22c58", glow: "rgba(255, 243, 214, 0.45)", ink: "#fbfaf5", accent: "#fff3d6" },
  lime: { top: "#d8f58a", bottom: "#3f8f22", glow: "rgba(255, 255, 255, 0.5)", ink: "#10261c", accent: "#10261c" },
};

const W = 1080;
const H = 1350;
const DEFAULT_WISH = "May your 2027 be full of good chai, good friends and good luck.";

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, start: number, min: number, maxWidth: number, weight = 800): number {
  let size = start;
  while (size > min) {
    ctx.font = `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  }
  return size;
}

export function drawWishCard(canvas: HTMLCanvasElement, data: { to: string; from: string; wish: string; style: Style }): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const theme = THEMES[data.style];
  const rng = mulberry32(2027);

  ctx.clearRect(0, 0, W, H);

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.top);
  bg.addColorStop(1, theme.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.78, H * 0.18, 40, W * 0.78, H * 0.18, 620);
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Concentric arcs (a nod to the rings of a glass)
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 3;
  for (let i = 1; i <= 7; i++) {
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.36, 120 + i * 62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Sparkles
  ctx.fillStyle = theme.accent;
  for (let i = 0; i < 46; i++) {
    const x = rng() * W;
    const y = rng() * H * 0.92;
    const r = 4 + rng() * 14;
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    sparkle(ctx, x, y, r);
  }
  ctx.globalAlpha = 1;

  // Eyebrow
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = theme.accent;
  ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
  drawSpaced(ctx, "NEW YEAR  ·  2027", W / 2, 150, 10);

  // Big year
  ctx.fillStyle = theme.ink;
  ctx.font = '800 300px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("2027", W / 2, 520);

  // Greeting
  ctx.font = '700 66px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = theme.accent;
  ctx.fillText("Happy New Year,", W / 2, 640);

  const name = data.to.trim() || "Friend";
  ctx.fillStyle = theme.ink;
  const nameSize = fitFont(ctx, name, 150, 60, 900);
  ctx.font = `800 ${nameSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(name, W / 2, 780);

  // Wish body
  ctx.font = '500 46px "Be Vietnam Pro", system-ui, "Segoe UI", sans-serif';
  const lines = wrap(ctx, data.wish.trim() || DEFAULT_WISH, 860).slice(0, 6);
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 880 + i * 66));

  // Sign-off
  const from = data.from.trim();
  if (from) {
    ctx.font = '600 44px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = theme.accent;
    ctx.fillText(`— ${from}`, W / 2, 1200);
  }

  // Footer
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 1240);
  ctx.lineTo(W * 0.7, 1240);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.ink;
  ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("@pavitsingh1611", W / 2, 1300);
}

function drawSpaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number): void {
  // Canvas letterSpacing is not universal; draw glyph by glyph for consistency.
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let cursor = x - total / 2;
  [...text].forEach((ch, i) => {
    ctx.textAlign = "left";
    ctx.fillText(ch, cursor, y);
    cursor += (widths[i] ?? 0) + spacing;
  });
  ctx.textAlign = "center";
}

export function initWishCard(): void {
  const canvas = $<HTMLCanvasElement>("wish-canvas");
  const toInput = $<HTMLInputElement>("wish-to");
  const fromInput = $<HTMLInputElement>("wish-from");
  const wishInput = $<HTMLTextAreaElement>("wish-text");
  const download = $<HTMLButtonElement>("wish-download");
  const whatsapp = $<HTMLAnchorElement>("wish-whatsapp");
  const form = $<HTMLFormElement>("wish-form");

  const read = () => {
    const styleInput = form.querySelector<HTMLInputElement>('input[name="style"]:checked');
    const style = (styleInput?.value ?? "gold") as Style;
    return {
      to: toInput.value,
      from: fromInput.value,
      wish: wishInput.value || DEFAULT_WISH,
      style,
    };
  };

  let frame = 0;
  const render = () => {
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      const data = read();
      drawWishCard(canvas, data);
      const text = `Happy New Year 2027, ${data.to.trim() || "friend"}! ${data.wish.trim()}${
        data.from.trim() ? ` — ${data.from.trim()}` : ""
      }`;
      whatsapp.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    });
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);

  download.addEventListener("click", () => {
    const data = read();
    drawWishCard(canvas, data);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wish-2027-${(data.to.trim() || "friend").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  });

  // Redraw once fonts are ready so the canvas uses Plus Jakarta / Be Vietnam Pro.
  void document.fonts.ready.then(render);
  render();
}
