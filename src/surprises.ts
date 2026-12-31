/** Fortune cookie, confetti cannon, the 2027 key combo, and the seven-tap secret. */
import { burst, confetti, flashScreen, launchRocket } from "./fx";
import { $, pick, toast } from "./util";

const FORTUNES = [
  "Your 2027 starts with a laugh you did not plan for.",
  "A plan you dropped in 2026 is about to come back, better.",
  "Someone far away will think of you at midnight.",
  "Say yes to the small adventure. It becomes the story of the year.",
  "Your best idea of 2027 is still on its way.",
  "Rest is productive. Take one afternoon off just for you.",
  "The people who stayed are the luckiest part of your year.",
  "Start the thing you keep postponing. Then keep going.",
  "Two good surprises arrive before March.",
  "Warm chai, loud friends, and that is exactly the right amount.",
  "Good things grow slowly. Water them on Tuesdays.",
  "This year, the secret is being a little braver.",
];

const COMBO = "2027";

let typeTimer = 0;
let lastFortune = "";

function typewriter(el: HTMLElement, text: string): void {
  window.clearInterval(typeTimer);
  el.textContent = "";
  let i = 0;
  typeTimer = window.setInterval(() => {
    i++;
    el.textContent = text.slice(0, i);
    if (i >= text.length) window.clearInterval(typeTimer);
  }, 28);
}

function centerOf(el: HTMLElement): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function setUnlock(message: string): void {
  $("unlock").textContent = message;
}

export function initSurprises(): void {
  // Fortune cookie
  const fortuneBtn = $("fortune-btn");
  const fortuneOut = $("fortune-out");
  fortuneBtn.addEventListener("click", () => {
    let next = pick(FORTUNES);
    if (FORTUNES.length > 1) {
      while (next === lastFortune) next = pick(FORTUNES);
    }
    lastFortune = next;
    typewriter(fortuneOut, next);
    const { x, y } = centerOf(fortuneBtn);
    burst(x, y, 40);
  });

  // Confetti cannon
  const cannon = $("confetti-btn");
  cannon.addEventListener("click", () => {
    const { x, y } = centerOf(cannon);
    confetti(x, y, 160);
  });

  // Key combo: type 2027 anywhere (ignored while typing in a field)
  let buffer = "";
  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
    if (e.key.length !== 1) return;
    buffer = (buffer + e.key).slice(-COMBO.length);
    if (buffer === COMBO) {
      buffer = "";
      flashScreen(0.35);
      for (let i = 0; i < 6; i++) setTimeout(launchRocket, i * 180);
      setUnlock("Combo unlocked: you summoned the fireworks.");
    }
  });

  // Seven taps on the big year
  const year = $("hero-year");
  let taps = 0;
  let tapTimer = 0;
  year.addEventListener("click", () => {
    taps++;
    window.clearTimeout(tapTimer);
    tapTimer = window.setTimeout(() => (taps = 0), 2000);
    year.classList.remove("shake");
    void year.offsetWidth;
    year.classList.add("shake");
    if (taps === 7) {
      taps = 0;
      toast("Secret unlocked");
      setUnlock("Secret unlocked. Now go leave one anonymously below.");
      flashScreen(0.25);
    }
  });
}
