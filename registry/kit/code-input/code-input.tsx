"use client";

import * as React from "react";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CodeInputProps extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size"> {
  /** Number of characters in the code. */
  length?: number;
  /** Leaves a wider gap after this many boxes. 0 keeps them even. */
  group?: number;
  /** Set it from your check: the boxes wait, shake, or join into one. */
  status?: "idle" | "checking" | "error" | "success";
  /** Shows dots in place of characters. */
  mask?: boolean;
  /** Text shown once the code is accepted. */
  successLabel?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Runs when the last box is filled. */
  onComplete?: (value: string) => void;
}

const CELL = 48;
const GAP = 8;

/** One-time code field. It is a single real input, so paste, autofill and screen readers just work. */
export function CodeInput({
  length = 6,
  group = 3,
  status = "idle",
  mask = false,
  successLabel = "Verified",
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  className,
  disabled,
  "aria-label": label = "Verification code",
  ref,
  ...props
}: CodeInputProps) {
  const [inner, setInner] = React.useState(defaultValue.slice(0, length));
  const code = (value ?? inner).slice(0, length);
  const [at, setAt] = React.useState(code.length);
  const [focused, setFocused] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => field.current!);
  const row = React.useRef<HTMLDivElement>(null);
  const deleting = React.useRef(false);
  const [seen, setSeen] = React.useState(status);
  if (seen !== status) {
    setSeen(status);
    // After a wrong code, typing starts over from the first box.
    if (status === "error") setAt(0);
  }
  const locked = disabled || status === "checking" || status === "success";

  // The selection sits on one box at a time, so typing replaces what is there.
  React.useLayoutEffect(() => {
    if (!focused) return;
    field.current?.setSelectionRange(at, deleting.current ? at : Math.min(at + 1, code.length));
  }, [at, code, focused]);

  React.useEffect(() => {
    if (status !== "error" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    row.current?.animate({ transform: [0, -7, 6, -4, 3, 0].map((x) => `translateX(${x}px)`) }, { duration: 380, easing: "ease-out" });
  }, [status]);

  const write = (raw: string, caret: number) => {
    const next = raw.replace(/[^\p{L}\p{N}]/gu, "").slice(0, length);
    deleting.current = next.length < code.length;
    setAt(Math.min(caret, next.length));
    setInner(next);
    if (next !== code) onValueChange?.(next);
    if (next.length === length && next !== code) onComplete?.(next);
  };
  const go = (index: number) => {
    deleting.current = false;
    setAt(Math.max(0, Math.min(code.length, index)));
  };

  const joined = status === "success";
  const left = (i: number) => i * (CELL + GAP) + (group > 0 ? Math.floor(i / group) * GAP * 1.5 : 0);
  const open = left(length - 1) + CELL;
  const spot = Math.max(0, Math.min(at, length - 1));

  return (
    <div className={cn("@container w-full", className)} style={{ maxWidth: open }}>
      <div ref={row} data-status={status} className="group relative h-14 w-full">
        <div aria-hidden className="absolute top-0 left-0 h-14 origin-top-left" style={{ width: open, scale: `min(1, 100cqw / ${open}px)` }}>
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              className={cn(
                "absolute top-0 grid h-14 place-items-center border bg-background text-2xl font-medium tabular-nums",
                "transition-[transform,width,border-radius,border-color,background-color] duration-500 ease-[cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none",
                status === "error" && "border-destructive",
                joined ? "border-transparent bg-primary" : "rounded-xl",
                joined && i === 0 && "rounded-l-xl",
                joined && i === length - 1 && "rounded-r-xl",
              )}
              style={{ width: joined ? open / length + 1 : CELL, transform: `translateX(${joined ? (i * open) / length : left(i)}px)` }}
            >
              {code[i] && (
                <span
                  key={code[i]}
                  className={cn(
                    "transition-[opacity,translate] duration-200 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0",
                    joined && "opacity-0",
                    status === "checking" && "animate-pulse motion-reduce:animate-none",
                  )}
                  style={{ animationDelay: `${i * 90}ms`, animationDuration: "1s" }}
                >
                  {mask ? <span className="block size-2.5 rounded-full bg-current" /> : code[i]}
                </span>
              )}
            </span>
          ))}
          <span
            className={cn(
              "absolute top-0 left-0 grid h-14 place-items-center rounded-xl ring-2 ring-ring transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none",
              (!focused || locked) && "opacity-0",
            )}
            style={{ width: CELL, transform: `translateX(${left(spot)}px)` }}
          >
            {!code[spot] && <span className="h-6 w-0.5 animate-pulse rounded-full bg-foreground motion-reduce:animate-none" />}
          </span>
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center gap-2 font-medium text-primary-foreground transition-opacity delay-200 duration-300 motion-reduce:transition-none",
              !joined && "opacity-0 delay-0 duration-0",
            )}
          >
            <CheckIcon size={20} />
            {successLabel}
          </span>
        </div>
        <input
          ref={field}
          type={mask ? "password" : "text"}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={label}
          aria-invalid={status === "error" || undefined}
          disabled={disabled}
          readOnly={locked}
          value={code}
          maxLength={length}
          onChange={(event) => write(event.target.value, event.target.selectionStart ?? length)}
          onBeforeInput={(event) => {
            // Typing the character that is already there fires no change event, so single keys are written here.
            const key = (event as unknown as { data?: string }).data;
            if (locked || key?.length !== 1) return;
            event.preventDefault();
            if (/[\p{L}\p{N}]/u.test(key)) // After a wrong code the first key clears the old one.
            write(status === "error" ? key : code.slice(0, at) + key + code.slice(at + 1), status === "error" ? 1 : at + 1);
          }}
          onFocus={() => {
            setFocused(true);
            go(code.length);
          }}
          onBlur={() => setFocused(false)}
          onPointerUp={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - box.left) / box.width) * open;
            go(Array.from({ length }, (_, i) => i).findLast((i) => x >= left(i)) ?? 0);
          }}
          onKeyDown={(event) => {
            const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: code.length }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            go(next);
          }}
          className="absolute inset-0 w-full cursor-text rounded-xl bg-transparent text-center text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
          {...props}
        />
        <span role="status" className="sr-only">
          {joined ? successLabel : ""}
        </span>
      </div>
    </div>
  );
}
