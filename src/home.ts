import "./styles.css";
import { TARGET_TIME } from "./config";
import { initGlass } from "./glass";
import { initSky } from "./sky";
import { $ } from "./util";

const pad = (n: number): string => String(n).padStart(2, "0");

function initTimer(): void {
  const out = $("last-sip");
  const tick = (): boolean => {
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      out.textContent = "It is 2027";
      return false;
    }
    const total = Math.floor(diff / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    out.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
    return true;
  };
  if (tick()) {
    const timer = window.setInterval(() => {
      if (!tick()) {
        window.clearInterval(timer);
        // Midnight arrives: turn the page.
        window.location.href = "/turning/";
      }
    }, 1000);
  }
}

function initRuler(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".ruler button[data-target]"));
  const sections = buttons
    .map((b) => document.getElementById(b.dataset.target ?? ""))
    .filter((el): el is HTMLElement => el !== null);

  buttons.forEach((b) => {
    b.addEventListener("click", () => {
      document.getElementById(b.dataset.target ?? "")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  const update = (): void => {
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.5) current = i;
    });
    buttons.forEach((b, i) => b.setAttribute("aria-current", i === current ? "true" : "false"));
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

function boot(): void {
  initSky();
  initGlass();
  initTimer();
  initRuler();
  $("first-sip").addEventListener("click", () => {
    document.getElementById("sip-1")?.scrollIntoView({ behavior: "smooth" });
  });
}

boot();
