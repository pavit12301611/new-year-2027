import { TARGET_TIME } from "./config";
import { $ } from "./util";

const pad = (n: number): string => String(n).padStart(2, "0");

/** Updates the countdown boxes; calls onZero exactly once when midnight arrives. */
export function startCountdown(onZero: () => void): void {
  const boxes = {
    days: $("countdown").querySelector<HTMLElement>('[data-unit="days"]'),
    hours: $("countdown").querySelector<HTMLElement>('[data-unit="hours"]'),
    minutes: $("countdown").querySelector<HTMLElement>('[data-unit="minutes"]'),
    seconds: $("countdown").querySelector<HTMLElement>('[data-unit="seconds"]'),
  };

  const timer = window.setInterval(() => {
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      window.clearInterval(timer);
      onZero();
      return;
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (boxes.days) boxes.days.textContent = pad(days);
    if (boxes.hours) boxes.hours.textContent = pad(hours);
    if (boxes.minutes) boxes.minutes.textContent = pad(minutes);
    if (boxes.seconds) boxes.seconds.textContent = pad(seconds);
  }, 250);
}
