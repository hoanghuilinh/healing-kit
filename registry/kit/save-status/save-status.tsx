"use client";

import * as React from "react";
import { CircleCheckIcon, CircleDashedIcon, CircleWarningIcon, CloudSlashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export type SaveState = "idle" | "saving" | "saved" | "offline" | "failed";

export interface SaveStatusProps extends Omit<React.ComponentProps<"div">, "children"> {
  state: SaveState;
  /** When it was last saved. Shown as time gone by, and kept up to date. */
  savedAt?: number | null;
  /** Adds a button when saving fails. */
  onRetry?: () => void;
  /** Your own words for any state. */
  labels?: Partial<Record<SaveState | "retry", string>>;
  /** Show words next to the icon. Without them, they are still there for screen readers and on hover. */
  words?: boolean;
  locale?: string;
}

const WORDS = { idle: "Not saved yet", saving: "Saving", saved: "Saved", offline: "Offline, saving later", failed: "Could not save", retry: "Try again" };

/** Tells people their work is safe, in the corner of an editor. Quiet when all is well, clear when it is not. */
export function SaveStatus({ state, savedAt, onRetry, labels, words = true, locale = "en-US", className, ...props }: SaveStatusProps) {
  const [now, setNow] = React.useState(0);
  const text = { ...WORDS, ...labels };
  const Icon = { idle: CircleDashedIcon, saving: CircleDashedIcon, saved: CircleCheckIcon, offline: CloudSlashIcon, failed: CircleWarningIcon }[state];

  React.useEffect(() => {
    if (!savedAt || state !== "saved") return;
    const tick = () => setNow(Date.now());
    tick();
    const every = setInterval(tick, 20_000);
    return () => clearInterval(every);
  }, [savedAt, state]);

  const ago = savedAt && now ? Math.max(0, now - savedAt) / 60_000 : 0;
  const age = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const when = ago < 1 ? "" : ago < 60 ? age.format(-Math.floor(ago), "minute") : ago < 1440 ? age.format(-Math.floor(ago / 60), "hour") : age.format(-Math.floor(ago / 1440), "day");
  const line = state === "saved" && when ? `${text.saved} ${when}` : text[state];

  return (
    <div className={cn("inline-flex h-8 items-center gap-2 text-sm whitespace-nowrap", state === "failed" ? "text-foreground" : "text-muted-foreground", className)} title={words ? undefined : line} {...props}>
      <span
        key={Icon === CircleDashedIcon ? "icon" : `icon ${state}`}
        aria-hidden
        className={cn(
          "transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none starting:scale-50 starting:opacity-0",
          state === "saving" && "animate-spin [animation-duration:2.4s] motion-reduce:animate-none",
          state === "failed" && "text-destructive",
        )}
      >
        <Icon size={18} />
      </span>
      {words && (
        <span key={`words ${state}`} aria-hidden className="transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0">
          {line}
        </span>
      )}
      {/* Said out loud only when it matters. A long session would otherwise be a stream of "Saved". */}
      <span className="sr-only">{line}</span>
      <span role="status" className="sr-only">
        {state === "offline" || state === "failed" ? line : ""}
      </span>
      {state === "failed" && onRetry && (
        <button type="button" onClick={onRetry} className="relative rounded-full px-2 py-1 font-medium underline underline-offset-4 outline-none after:absolute after:-inset-x-1 after:-inset-y-2 hover:no-underline focus-visible:ring-3 focus-visible:ring-ring">
          {text.retry}
        </button>
      )}
    </div>
  );
}

export interface AutosaveOptions {
  /** Milliseconds of quiet before it saves. */
  delay?: number;
  /** Shortest time "Saving" stays up, so it never flickers. */
  hold?: number;
}

/** Saves a value a moment after it stops changing. One save at a time, always ending with the newest value. */
export function useAutosave<T>(value: T, save: (value: T) => Promise<unknown>, { delay = 800, hold = 500 }: AutosaveOptions = {}) {
  const [state, setState] = React.useState<SaveState>("idle");
  const [savedAt, setSavedAt] = React.useState<number | null>(null);
  const latest = React.useRef({ value, save });
  const kept = React.useRef(value);
  const busy = React.useRef(false);

  React.useEffect(() => {
    latest.current = { value, save };
  });

  const run = React.useCallback(async () => {
    if (busy.current || Object.is(kept.current, latest.current.value)) return;
    if (!navigator.onLine) return setState("offline");
    busy.current = true;
    setState("saving");
    try {
      while (!Object.is(kept.current, latest.current.value)) {
        const next = latest.current.value;
        await Promise.all([latest.current.save(next), new Promise((done) => setTimeout(done, hold))]);
        kept.current = next;
      }
      setSavedAt(Date.now());
      setState("saved");
    } catch {
      setState(navigator.onLine ? "failed" : "offline");
    } finally {
      busy.current = false;
    }
  }, [hold]);

  // Closing the editor early still saves the last words.
  React.useEffect(
    () => () => {
      void run();
    },
    [run],
  );

  React.useEffect(() => {
    if (Object.is(kept.current, value)) return;
    const wait = setTimeout(run, delay);
    return () => clearTimeout(wait);
  }, [value, delay, run]);

  React.useEffect(() => {
    const lost = () => setState((old) => (old === "idle" && Object.is(kept.current, latest.current.value) ? old : "offline"));
    const back = () => {
      if (Object.is(kept.current, latest.current.value)) setState((old) => (old === "offline" ? "saved" : old));
      else run();
    };
    window.addEventListener("offline", lost);
    window.addEventListener("online", back);
    return () => {
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", back);
    };
  }, [run]);

  return { state, savedAt, retry: run };
}
