"use client";

import { MoonIcon, SunIcon } from "@healing-icons/react";

export function ThemeToggle() {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      className="grid size-11 place-items-center rounded-full hover:bg-secondary"
      onClick={() => {
        const dark = document.documentElement.classList.toggle("dark");
        try {
          localStorage.setItem("theme", dark ? "dark" : "light");
        } catch {}
      }}
    >
      <MoonIcon size={19} className="dark:hidden" />
      <SunIcon size={19} className="not-dark:hidden" />
    </button>
  );
}
