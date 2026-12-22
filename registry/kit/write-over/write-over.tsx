"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WriteOverProps extends Omit<React.ComponentProps<"span">, "children" | "defaultValue"> {
  value?: string;
  defaultValue?: string;
  /** Called with the new text. Return a promise to wait for it. Throw to put the old text back within reach. */
  onSave?: (value: string) => void | Promise<void>;
  /** What the text is, for screen readers: "Name of the trip". */
  label: string;
  /** Enter makes a new line, and Ctrl Enter saves. */
  multiline?: boolean;
  placeholder?: string;
  /** Seconds the way back stays open after saving. */
  undoFor?: number;
}

type State = "rest" | "busy" | "saved" | "failed";

/** Text you change where it stands. It keeps its size, its line breaks and its place, and saving can be undone. */
export function WriteOver({ value, defaultValue = "", onSave, label, multiline = false, placeholder = "Write something", undoFor = 6, className, ...props }: WriteOverProps) {
  const [kept, setKept] = React.useState(value ?? defaultValue);
  const [draft, setDraft] = React.useState(kept);
  const [before, setBefore] = React.useState<string | null>(null);
  const [state, setState] = React.useState<State>("rest");
  const [seen, setSeen] = React.useState(value);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const turn = React.useRef(0);
  // What is known to be saved. `kept` runs ahead of it while a save is under way.
  const safe = React.useRef(kept);
  const id = React.useId();
  // A new value from outside wins, but never over words that are being typed.
  if (value !== undefined && value !== seen) {
    setSeen(value);
    setKept(value);
    if (draft === kept) setDraft(value);
  }
  React.useEffect(() => {
    if (value !== undefined) safe.current = value;
  }, [value]);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const save = async (next: string, back: string | null) => {
    const mine = ++turn.current;
    clearTimeout(timer.current);
    setDraft(next);
    setKept(next);
    setState("busy");
    try {
      await onSave?.(next);
      safe.current = next;
      if (mine !== turn.current) return;
      setBefore(back);
      setState(back === null ? "rest" : "saved");
      timer.current = setTimeout(() => setState("rest"), undoFor * 1000);
    } catch {
      if (mine !== turn.current) return;
      setKept(safe.current);
      setState("failed");
    }
  };
  const done = () => {
    const next = multiline ? draft.trim() : draft.replace(/\s+/g, " ").trim();
    if (!next || next === kept) {
      setDraft(kept);
      if (state === "failed") setState("rest");
    } else void save(next, kept);
  };

  const link = "min-h-6 rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  // Always a text field, dressed as text. The mirror behind it gives it the size of its words.
  const same = "col-start-1 row-start-1 m-0 border-0 p-0 [font:inherit] tracking-[inherit] text-inherit whitespace-pre-wrap wrap-anywhere";

  return (
    <span className={cn("relative block", className)} {...props}>
      <span className={cn("group/words relative -mx-2 grid rounded-lg px-2 transition-shadow duration-150 focus-within:bg-background focus-within:shadow-[0_0_0_2px_var(--ring)] hover:not-focus-within:shadow-[0_0_0_1px_var(--border)]", state === "failed" && "shadow-[0_0_0_2px_var(--destructive)] focus-within:shadow-[0_0_0_2px_var(--destructive)]")}>
        <span aria-hidden className={cn(same, "text-transparent underline decoration-muted-foreground/60 decoration-dotted decoration-[1.5px] underline-offset-[0.22em] select-none group-focus-within/words:decoration-transparent")}>
          {draft || placeholder}
          {draft.endsWith("\n") && " "}
        </span>
        <textarea
          ref={field}
          rows={1}
          aria-label={label}
          aria-describedby={`${id}said`}
          aria-invalid={state === "failed" || undefined}
          placeholder={placeholder}
          value={draft}
          onChange={(event) => setDraft(multiline ? event.target.value : event.target.value.replace(/\n/g, " "))}
          onBlur={done}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              if (state === "failed") void save(draft.trim() || kept, kept);
              else event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              event.stopPropagation();
              setDraft(kept);
              if (state === "failed") setState("rest");
            }
          }}
          className={cn(same, "size-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground")}
        />
      </span>
      <span className="pointer-events-none absolute top-full left-0 z-10 mt-1.5 flex text-sm leading-6 font-normal tracking-normal whitespace-nowrap">
        <span id={`${id}said`} role="status" className={cn("text-muted-foreground", state === "failed" && "text-destructive")}>
          {state === "busy" ? "Saving" : state === "saved" ? "Saved" : state === "failed" ? "Not saved" : ""}
        </span>
        {(state === "saved" || state === "failed") && (
          <button
            type="button"
            // Keeps the field from closing before the press counts.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              if (state === "saved") void save(before!, null);
              else void save(draft.trim() || kept, kept);
              field.current?.focus();
            }}
            className={cn(link, "pointer-events-auto ml-3")}
          >
            {state === "saved" ? "Undo" : "Try again"}
          </button>
        )}
      </span>
    </span>
  );
}
