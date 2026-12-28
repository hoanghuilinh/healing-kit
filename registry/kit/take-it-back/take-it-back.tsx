"use client";

import * as React from "react";
import { CheckIcon, PaperPlaneIcon, UndoIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TakeItBackProps extends Omit<React.ComponentProps<"button">, "onClick" | "type"> {
  /**
   * Does the thing. It runs when the time is up, not before. Return a promise and the button waits for it.
   * If the page is closed while the time is running, it runs on the way out: use `fetch` with `keepalive` so the request survives that.
   */
  onSend?: () => unknown;
  /** Runs when it was taken back in time. */
  onTakeBack?: () => void;
  /** How long there is to change your mind, in seconds. */
  seconds?: number;
  undoLabel?: React.ReactNode;
  sendingLabel?: React.ReactNode;
  doneLabel?: React.ReactNode;
  /** Shown when `onSend` throws or its promise is rejected. A press then tries again right away. */
  failedLabel?: React.ReactNode;
  /** Stands next to the label, and flies off at the moment it is sent. */
  icon?: React.ReactNode;
  tone?: "default" | "destructive";
  /** What a screen reader hears after the press. */
  hint?: (seconds: number) => string;
}

type State = "idle" | "waiting" | "sending" | "done" | "failed";

const TONES = {
  default: ["bg-primary text-primary-foreground", "bg-secondary text-secondary-foreground"],
  destructive: ["bg-destructive text-white", "bg-destructive/12 text-foreground"],
};

const CSS = `
@keyframes take-back-drain { from { clip-path: inset(0 0 0 0) } to { clip-path: inset(0 100% 0 0) } }
@keyframes take-back-fly { from { left: -1.5em; translate: 0 30% } 40% { translate: 0 -8% } to { left: calc(100% + 0.5em); translate: 0 -45% } }
@keyframes take-back-in { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 -10% 0 0) } }
@keyframes take-back-out { from { clip-path: inset(0 0 0 0) } to { clip-path: inset(0 0 0 100%) } }`;

/** Nobody means a second press this soon. It is a double click, and it must not undo the first one. */
const DOUBLE = 500;

/** A send button that can be undone where it was pressed. The thing itself only happens when the time is up. */
export function TakeItBack({
  onSend,
  onTakeBack,
  seconds = 5,
  undoLabel = "Undo",
  sendingLabel = "Sending",
  doneLabel = "Sent",
  failedLabel = "Try again",
  icon = <PaperPlaneIcon />,
  tone = "default",
  hint = (left) => `Goes out in ${left} seconds. Press again to undo.`,
  className,
  children = "Send",
  onKeyDown,
  ...props
}: TakeItBackProps) {
  const [state, setState] = React.useState<State>("idle");
  const [left, setLeft] = React.useState(seconds);
  const pressed = React.useRef(0);
  /** Pressed, but not out yet. */
  const due = React.useRef(false);
  const latest = React.useRef({ onSend, onTakeBack });
  React.useEffect(() => {
    latest.current = { onSend, onTakeBack };
  });

  const send = React.useCallback(async () => {
    due.current = false;
    try {
      const answer = latest.current.onSend?.();
      if (answer instanceof Promise) {
        setState("sending");
        await answer;
      }
      setState("done");
    } catch {
      setState("failed");
    }
  }, []);
  const takeBack = React.useCallback(() => {
    due.current = false;
    setState("idle");
    latest.current.onTakeBack?.();
  }, []);

  const waiting = state === "waiting";
  React.useEffect(() => {
    if (!waiting) return;
    const end = performance.now() + seconds * 1000;
    const timer = setInterval(() => {
      const rest = end - performance.now();
      if (rest > 0) return setLeft(Math.ceil(rest / 1000));
      clearInterval(timer);
      if (due.current) send();
    }, 100);
    // The hand is on Ctrl + Z before the head is. Inside a text field those keys belong to the text.
    const undo = (event: KeyboardEvent) => {
      const keys = event.key === "Escape" || (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey) && !event.shiftKey);
      if (!keys || event.defaultPrevented || (event.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      event.preventDefault();
      takeBack();
    };
    document.addEventListener("keydown", undo);
    return () => {
      clearInterval(timer);
      document.removeEventListener("keydown", undo);
    };
  }, [waiting, seconds, send, takeBack]);

  // Whoever closes the page has already pressed send, so it goes out on the way.
  React.useEffect(() => {
    const leave = () => {
      if (due.current) send();
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [send]);

  const press = () => {
    if (state === "idle") {
      pressed.current = performance.now();
      due.current = true;
      setLeft(Math.ceil(seconds));
      setState("waiting");
    } else if (waiting) {
      if (performance.now() - pressed.current > DOUBLE) takeBack();
    } else if (state === "failed") send();
  };

  const labels: [State, React.ReactNode, React.ReactNode][] = [
    ["idle", icon, children],
    ["waiting", <UndoIcon key="undo" />, undoLabel],
    ["sending", null, sendingLabel],
    ["done", <CheckIcon key="done" />, doneLabel],
    ["failed", <UndoIcon key="again" className="-scale-x-100" />, failedLabel],
  ];
  const now = labels.findIndex(([name]) => name === state);
  const face = (solid: boolean) => (
    <span
      aria-hidden={solid || undefined}
      className={cn("col-start-1 row-start-1 grid h-full place-items-center px-6", TONES[tone][solid ? 0 : 1])}
      style={waiting && solid ? { animation: `take-back-drain ${seconds}s linear forwards` } : undefined}
    >
      {labels.map(([name, mark, label], i) => {
        const on = i === now;
        return (
          <span
            key={name}
            aria-hidden={!on || undefined}
            // Every label is always here, so the button is as wide as the longest one and never changes its size.
            className={cn(
              "col-start-1 row-start-1 inline-flex items-center gap-2 whitespace-nowrap [&_svg]:size-[1.15em] [&_svg]:shrink-0",
              state === "done" ? !on && i !== now - 1 && "invisible" : "motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.3,1.3,.5,1)]",
              !on && state !== "done" && ["opacity-0", i < now ? "-translate-y-6" : "translate-y-6"],
              state === "done" && (on ? "motion-safe:animate-[take-back-in_.6s_.12s_ease-in-out_backwards]" : "motion-safe:animate-[take-back-out_.6s_.12s_ease-in-out_both] motion-reduce:invisible"),
            )}
          >
            {mark}
            <span>{label}</span>
            {name === "waiting" && (
              <span aria-hidden className="min-w-[1ch] text-right tabular-nums opacity-70">
                {left}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );

  return (
    <>
      <style href="take-it-back" precedence="component">
        {CSS}
      </style>
      <button
        type="button"
        data-state={state}
        aria-disabled={state === "sending" || state === "done" || undefined}
        onClick={press}
        onKeyDown={(event) => {
          // A key held down keeps on clicking.
          if (event.key === "Enter" && event.repeat) event.preventDefault();
          onKeyDown?.(event);
        }}
        className={cn(
          "relative inline-grid h-11 shrink-0 cursor-pointer overflow-hidden rounded-full font-medium outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default motion-safe:transition-[scale] motion-safe:duration-150 active:not-aria-disabled:scale-[.97]",
          className,
        )}
        {...props}
      >
        {face(false)}
        {(state === "idle" || waiting || state === "failed") && face(true)}
        {state === "done" && icon && (
          <span aria-hidden className="absolute top-1/2 -left-[1.5em] -mt-[0.6em] motion-safe:animate-[take-back-fly_.75s_cubic-bezier(.45,.05,.4,1)] motion-reduce:hidden [&_svg]:size-[1.2em]">
            {icon}
          </span>
        )}
      </button>
      <span role="status" className="sr-only">
        {waiting ? hint(Math.ceil(seconds)) : state === "done" ? doneLabel : state === "failed" ? failedLabel : ""}
      </span>
    </>
  );
}
