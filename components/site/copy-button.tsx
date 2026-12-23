"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

/** Copies text and answers in place. Falls back to selecting the text when the browser refuses. */
export function CopyButton({ text, label, done = "Copied", onCopy, iconOnly = false, icon: Icon = CopyIcon, size = 18, className, ...props }: { text: string | (() => string); label: string; done?: string; onCopy?: () => void; iconOnly?: boolean; icon?: typeof CopyIcon; size?: number } & Omit<React.ComponentProps<"button">, "onCopy">) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const said = state === "copied" ? done : state === "failed" ? "Copy was blocked, select the text instead" : label;
  return (
    <button
      type="button"
      aria-label={iconOnly ? label : undefined}
      className={cn("inline-flex items-center justify-center gap-2.5", className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(typeof text === "string" ? text : text());
          setState("copied");
          onCopy?.();
        } catch {
          setState("failed");
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), 2200);
      }}
      {...props}
    >
      {state === "copied" ? <CheckIcon size={size} /> : <Icon size={size} />}
      {!iconOnly && <span>{said}</span>}
      <span role="status" className="sr-only">
        {state === "idle" ? "" : said}
      </span>
    </button>
  );
}
