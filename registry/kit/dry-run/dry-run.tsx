"use client";

import * as React from "react";
import { ArrowRotateAnticlockwiseIcon, CheckIcon, CopyIcon, TerminalIcon, TriangleWarningIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface DryRunLine {
  text: string;
  tone?: "plain" | "soft" | "good" | "warn";
  /** Fills a bar for this long before the line is there. */
  seconds?: number;
}

export interface DryRunTurn {
  /** What gets typed. */
  run: string;
  /** What comes back, line by line. */
  out?: (string | DryRunLine)[];
}

export interface DryRunProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  turns: DryRunTurn[];
  /** Goes in the bar, such as the folder it runs in. */
  title?: string;
  /** How fast it types. 1 is someone who has done this before. */
  pace?: number;
}

type Spot = { turn: number; typed: number; ran: boolean; lines: number };
const START: Spot = { turn: 0, typed: 0, ran: false, lines: 0 };

const query = "(prefers-reduced-motion: reduce)";
const onCalm = (tell: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", tell);
  return () => media.removeEventListener("change", tell);
};

/** A terminal that shows how it goes. Watch it, or take the keyboard: whatever you press, the right command comes out. */
export function DryRun({ ref, turns, title = "~", pace = 1, "aria-label": label = "Example run", className, ...props }: DryRunProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [at, setAt] = React.useState(START);
  const [seen, setSeen] = React.useState(false);
  // Somebody has the keyboard. It waits for them now.
  const [mine, setMine] = React.useState(false);
  const [copied, setCopied] = React.useState<"" | "done" | "failed">("");
  const calm = React.useSyncExternalStore(onCalm, () => window.matchMedia(query).matches, () => false);

  const spot = calm ? { ...START, turn: turns.length } : at;
  const now = turns[spot.turn];
  const out = (now?.out ?? []).map((one) => (typeof one === "string" ? { text: one } : one));
  const typing = Boolean(now) && !spot.ran;
  const over = !now;

  const next = (from: Spot): Spot => {
    if (!now) return from;
    if (from.typed < now.run.length) return { ...from, typed: from.typed + 1 };
    if (!from.ran) return { ...from, ran: true };
    if (from.lines < out.length) return { ...from, lines: from.lines + 1 };
    return { ...START, turn: from.turn + 1 };
  };
  const beat = React.useEffectEvent(() => {
    if (!now) return 0;
    const speed = Math.max(0.1, pace);
    // Fingers are not a metronome: a space takes longer, and so does a key in the far corner.
    if (at.typed < now.run.length) return (now.run[at.typed] === " " ? 110 : 34 + (now.run.charCodeAt(at.typed) % 7) * 9 + (at.typed ? 0 : 500)) / speed;
    if (!at.ran) return 420 / speed;
    if (at.lines < out.length) return (out[at.lines].seconds ?? 0.12) * 1000;
    return 300;
  });
  const go = React.useEffectEvent(() => setAt(next(at)));

  React.useEffect(() => {
    if (!seen || calm || over || (mine && typing)) return;
    const timer = setTimeout(() => go(), beat());
    return () => clearTimeout(timer);
  }, [at, seen, calm, over, mine, typing]);
  React.useEffect(() => {
    if (!mine) return;
    // Nobody typing for a while: it carries on by itself.
    const timer = setTimeout(() => setMine(false), 7000);
    return () => clearTimeout(timer);
  }, [mine, at]);
  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  React.useEffect(() => {
    let near = false;
    const look = () => setSeen(near && !document.hidden);
    const watch = new IntersectionObserver(([entry]) => ((near = entry.isIntersecting), look()), { threshold: 0.4 });
    watch.observe(root.current!);
    document.addEventListener("visibilitychange", look);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  const strike = (keys: number) => {
    if (calm) return;
    setMine(true);
    if (over) return setAt(START);
    if (typing) setAt({ ...at, typed: Math.max(0, Math.min(now.run.length, at.typed + keys)) });
  };
  const enter = () => {
    if (calm) return;
    setMine(true);
    if (over) setAt(START);
    else if (typing) setAt(at.typed < now.run.length ? { ...at, typed: now.run.length } : { ...at, ran: true });
  };

  const line = ({ text, tone = "plain" }: DryRunLine) => (
    <span className={cn("flex gap-2", tone === "soft" && "text-neutral-400", tone === "good" && "text-emerald-300", tone === "warn" && "text-amber-300")}>
      {tone === "good" && <CheckIcon size={16} className="mt-[.35em] shrink-0" />}
      {tone === "warn" && <TriangleWarningIcon size={16} className="mt-[.35em] shrink-0" />}
      <span className="min-w-0 wrap-anywhere">{text}</span>
    </span>
  );
  const prompt = <span className="mr-[1ch] text-amber-300 select-none">$</span>;
  const button = "grid size-11 shrink-0 place-items-center rounded-full text-neutral-300 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/70";

  return (
    <section ref={root} aria-label={label} className={cn("w-full overflow-clip rounded-3xl bg-neutral-950 text-neutral-100 dark:bg-neutral-900", className)} {...props}>
      <div className="flex items-center gap-2 py-1.5 pr-2 pl-5 text-sm text-neutral-400">
        <TerminalIcon size={18} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">{copied === "failed" ? "Copying is blocked here, so select it by hand" : title}</span>
        <button
          type="button"
          aria-label="Copy the commands"
          onClick={() =>
            navigator.clipboard.writeText(turns.map((one) => one.run).join("\n")).then(
              () => setCopied("done"),
              () => setCopied("failed"),
            )
          }
          className={button}
        >
          {copied === "done" ? <CheckIcon size={19} className="text-emerald-300" /> : <CopyIcon size={19} />}
        </button>
        <button type="button" aria-label="Run it again" onClick={() => (setMine(false), setAt(START))} className={cn(button, "motion-reduce:hidden")}>
          <ArrowRotateAnticlockwiseIcon size={19} />
        </button>
        <span role="status" className="sr-only">
          {copied === "done" ? "Copied" : copied === "failed" ? "Copying is blocked here, so select it by hand" : ""}
        </span>
      </div>
      <div
        role="group"
        aria-label="Type along: any key will do"
        tabIndex={0}
        onBlur={() => setMine(false)}
        onPointerUp={(event) => {
          // No keyboard under a finger, so each tap is a few keys, and the last one is Enter.
          if (event.pointerType === "touch") (typing && at.typed === now.run.length ? enter : () => strike(5))();
        }}
        onKeyDown={(event) => {
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          if (event.key !== "Enter" && event.key !== "Backspace" && event.key.length > 1) return;
          event.preventDefault();
          if (event.key === "Enter") enter();
          else strike(event.key === "Backspace" ? -1 : now && now.run.length > 26 ? 2 : 1);
        }}
        className="mx-1.5 grid cursor-text rounded-2xl px-3.5 pt-1 pb-5 font-mono text-[.9375rem] leading-7 outline-none focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:ring-inset sm:text-base sm:leading-7.5"
      >
        {/* The whole run, there from the start: it keeps the height, and it is what a screen reader gets. */}
        <div className="pointer-events-none col-start-1 row-start-1 opacity-0 select-none">
          {turns.map(({ run, out = [] }, i) => (
            <div key={i} className="mb-3">
              <p className="wrap-anywhere">$ {run}</p>
              {out.map((one, k) => (
                <div key={k}>{line(typeof one === "string" ? { text: one } : one)}</div>
              ))}
            </div>
          ))}
          <p aria-hidden>$</p>
        </div>
        <div aria-hidden className="col-start-1 row-start-1">
          {turns.slice(0, spot.turn + 1).map(({ run, out = [] }, i) => {
            const here = i === spot.turn;
            const lines = out.map((one) => (typeof one === "string" ? { text: one } : one));
            return (
              <div key={i} className="mb-3">
                <p className="wrap-anywhere">
                  {prompt}
                  {here ? run.slice(0, spot.typed) : run}
                  {here && !spot.ran && <span className={cn("ml-px inline-block h-[1.15em] w-[.55em] translate-y-[.2em] rounded-[2px]", mine ? "bg-amber-300" : "bg-neutral-100", (mine || !spot.typed) && "animate-pulse")} />}
                  {here && mine && !spot.ran && spot.typed === run.length && <span className="ml-3 text-neutral-400">Enter</span>}
                </p>
                {(here ? lines.slice(0, spot.lines) : lines).map((one, k) => (
                  <div key={k}>{line(one)}</div>
                ))}
                {here && spot.ran && lines[spot.lines]?.seconds && (
                  <span key={spot.lines} className="flex h-[1.875rem] items-center">
                    <Bar seconds={lines[spot.lines].seconds!} running={seen} />
                  </span>
                )}
              </div>
            );
          })}
          {over && (
            <p>
              {prompt}
              <span className="inline-block h-[1.15em] w-[.55em] translate-y-[.2em] rounded-[2px] bg-neutral-100" />
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Twenty-four cells that fill one after the other, the way terminals have always done it. */
function Bar({ seconds, running }: { seconds: number; running: boolean }) {
  const cells = React.useRef<HTMLSpanElement>(null);
  const fill = React.useRef<Animation>(null);
  React.useEffect(() => {
    fill.current = cells.current!.animate({ clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] }, { duration: seconds * 1000, easing: "steps(24)", fill: "both" });
    return () => fill.current?.cancel();
  }, [seconds]);
  React.useEffect(() => {
    if (running) fill.current?.play();
    else fill.current?.pause();
  }, [running]);
  const row = "flex h-3.5 w-full max-w-72 gap-[3px] [&>i]:flex-1 [&>i]:rounded-[2px]";
  return (
    <span className="relative block w-full max-w-72">
      <span className={cn(row, "[&>i]:bg-neutral-700")}>{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</span>
      <span ref={cells} className={cn(row, "absolute inset-0 [&>i]:bg-amber-300")}>{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</span>
    </span>
  );
}
