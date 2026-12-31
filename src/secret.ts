/** Anonymous secret message: inserted into Supabase, insert-only for visitors. */
import { SECRET_COOLDOWN_MS, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { burst } from "./fx";
import { $ } from "./util";

const COOLDOWN_KEY = "ny2027-last-secret";
const MAX_LENGTH = 500;

function setStatus(text: string, kind: "ok" | "err" | ""): void {
  const el = $("secret-status");
  el.textContent = text;
  el.className = `status ${kind}`;
}

export function initSecret(): void {
  const form = $<HTMLFormElement>("secret-form");
  const textarea = $<HTMLTextAreaElement>("secret-text");
  const counter = $("secret-count");
  const button = $<HTMLButtonElement>("secret-send");
  const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]');

  textarea.addEventListener("input", () => {
    counter.textContent = `${textarea.value.length} / ${MAX_LENGTH}`;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Bots fill hidden fields; pretend it worked and drop it.
    if (honeypot && honeypot.value) {
      textarea.value = "";
      setStatus("Sent anonymously. Shh.", "ok");
      return;
    }

    const message = textarea.value.trim();
    if (!message) {
      setStatus("Write something first.", "err");
      return;
    }
    if (message.length > MAX_LENGTH) {
      setStatus(`Keep it under ${MAX_LENGTH} characters.`, "err");
      return;
    }

    const last = Number(localStorage.getItem(COOLDOWN_KEY) ?? 0);
    const wait = SECRET_COOLDOWN_MS - (Date.now() - last);
    if (wait > 0) {
      setStatus(`One secret per minute, to keep them special. Try again in ${Math.ceil(wait / 1000)}s.`, "err");
      return;
    }

    button.disabled = true;
    setStatus("Sending...", "");
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/secret_messages`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
          // "minimal" means no read-back, which keeps the table insert-only.
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      textarea.value = "";
      counter.textContent = `0 / ${MAX_LENGTH}`;
      setStatus("Sent anonymously. Shh.", "ok");
      const r = button.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 50);
    } catch (error) {
      console.error(error);
      setStatus("Could not send right now. Please try again in a moment.", "err");
    } finally {
      button.disabled = false;
    }
  });
}
