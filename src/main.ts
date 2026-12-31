import "./styles.css";
import { TARGET_TIME } from "./config";
import { startCountdown } from "./countdown";
import { initSecret } from "./secret";
import { initSky } from "./sky";
import { initSurprises } from "./surprises";
import { closeTransition, playTransition } from "./transition";
import { initWishCard } from "./wishcard";
import { $ } from "./util";

function setPostMidnight(): void {
  document.body.classList.remove("pre");
  document.body.classList.add("post");
  $("hero-year").textContent = "2027";
  $("countdown").classList.add("hidden");
  $("hero-sub").textContent = "It's 2027. Happy New Year, friends.";
}

function boot(): void {
  initSky();
  initSurprises();
  initWishCard();
  initSecret();

  const preview = $<HTMLButtonElement>("preview-btn");
  preview.addEventListener("click", () => {
    void playTransition(setPostMidnight);
  });
  $("transition-close").addEventListener("click", closeTransition);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeTransition();
  });

  if (Date.now() >= TARGET_TIME) {
    setPostMidnight();
  } else {
    startCountdown(() => {
      void playTransition(setPostMidnight);
    });
  }
}

boot();
