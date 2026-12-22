"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { MoonIcon, SunIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ThemeWipeProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  /** Whether it is dark now. Leave out to read and write the `dark` class on the page. */
  dark?: boolean;
  /** Runs while the page changes. With next-themes, call `setTheme` here. */
  onChange?: (dark: boolean) => void;
  /** How the new theme comes in. */
  wipe?: "circle" | "blind" | "corner";
  /** Milliseconds for the new theme to cover the page. */
  duration?: number;
}

const watch = (tell: () => void) => {
  const observer = new MutationObserver(tell);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

const paths = {
  circle: (x: number, y: number) => {
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    return [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`];
  },
  blind: () => ["inset(0 0 100% 0)", "inset(0 0 0% 0)"],
  corner: () => ["polygon(100% 0, 100% 0, 100% 0)", "polygon(100% 0, -110% 0, 100% 210%)"],
};

/** Dark mode button. The new theme spreads over the page from the button itself. */
export function ThemeWipe({ ref, dark: controlled, onChange, wipe = "circle", duration = 600, className, onClick, ...props }: ThemeWipeProps) {
  const button = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => button.current!);
  const onPage = React.useSyncExternalStore(watch, isDark, () => false);
  const dark = controlled ?? onPage;

  const change = () => {
    if (controlled === undefined) document.documentElement.classList.toggle("dark", !dark);
    onChange?.(!dark);
  };
  const press = () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Without the View Transitions API the theme simply changes.
    if (calm || !document.startViewTransition) return change();
    const { left, top, width, height } = button.current!.getBoundingClientRect();
    const still = document.createElement("style");
    still.textContent = "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}::view-transition-new(root){z-index:1}*,*::before,*::after{transition:none!important}";
    document.head.append(still);
    let cover: Animation | undefined;
    const sweep = document.startViewTransition(() => flushSync(change));
    sweep.ready
      .then(() => {
        const [from, to] = paths[wipe](left + width / 2, top + height / 2);
        cover = document.documentElement.animate({ clipPath: [from, to] }, { duration, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" });
      })
      .catch(() => {});
    sweep.finished.finally(() => {
      cover?.cancel();
      still.remove();
    });
  };

  return (
    <button
      ref={button}
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
      className={cn("relative grid size-11 place-items-center overflow-hidden rounded-full border bg-background text-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      {...props}
    >
      {/* Both follow the class on the page, so the right one shows before React wakes up. */}
      <SunIcon size={20} className={cn("absolute transition-[rotate,scale,opacity] duration-500 motion-reduce:transition-none", controlled === undefined ? "dark:scale-50 dark:-rotate-90 dark:opacity-0" : dark && "scale-50 -rotate-90 opacity-0")} />
      <MoonIcon size={20} className={cn("absolute transition-[rotate,scale,opacity] duration-500 motion-reduce:transition-none", controlled === undefined ? "scale-50 rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100" : !dark && "scale-50 rotate-90 opacity-0")} />
    </button>
  );
}
