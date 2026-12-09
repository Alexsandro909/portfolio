"use client";

import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage blocked — theme still applies for this visit */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={`Switch to ${next} theme`}
      className="type-label transition-colors duration-150 hover:text-text"
    >
      <span aria-hidden>{theme === "dark" ? "◐ " : "◑ "}</span>
      {theme}
      <span className="sr-only"> theme, switch to {next}</span>
    </button>
  );
}
