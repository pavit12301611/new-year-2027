/** "What ends" and "What begins" lists, saved in this browser's local storage. */
import { $ } from "./util";

export type ListName = "ends" | "begins";

export function initList(name: ListName): void {
  const key = `ny2027-${name}`;
  const form = $<HTMLFormElement>(`${name}-form`);
  const input = $<HTMLInputElement>(`${name}-input`);
  const list = $<HTMLUListElement>(`${name}-list`);

  let items: string[] = [];
  try {
    items = JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
  } catch {
    items = [];
  }

  const save = (): void => localStorage.setItem(key, JSON.stringify(items));

  const render = (): void => {
    list.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.className = "list-empty";
      empty.textContent = name === "ends" ? "Nothing yet. Write what you are leaving behind." : "Nothing yet. Write what you are starting.";
      list.appendChild(empty);
      return;
    }
    items.forEach((text, index) => {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = text;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove "${text}"`);
      remove.addEventListener("click", () => {
        items.splice(index, 1);
        save();
        render();
      });
      li.append(span, remove);
      list.appendChild(li);
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    items = [...items, text.slice(0, 140)];
    input.value = "";
    save();
    render();
  });

  render();
}
