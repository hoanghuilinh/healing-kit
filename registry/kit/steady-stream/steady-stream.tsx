"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SteadyStreamProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Everything received so far. Pass a longer string as more arrives. */
  text: string;
  /** True once the last piece has arrived. */
  done?: boolean;
  /** Words per second at a calm pace. It reads faster by itself when text piles up. */
  pace?: number;
  /** Milliseconds each word takes to appear. */
  soften?: number;
}

/** Splits the light markup assistants use: paragraphs, "- " lists, **bold** and `code`. */
function parse(text: string) {
  return text.split(/\n{2,}/).map((block) => {
    const list = /^- /.test(block);
    const lines = list ? block.split(/\n?- /).filter(Boolean) : [block];
    return {
      list,
      lines: lines.map((line) =>
        line.split(/(\*\*[^*]+\*\*|`[^`]+`)/).flatMap((part) => {
          const kind = part.startsWith("**") && part.length > 4 ? "bold" : part.startsWith("`") && part.length > 2 ? "code" : "plain";
          const words = (kind === "bold" ? part.slice(2, -2) : kind === "code" ? part.slice(1, -1) : part).match(/\S+\s*|\s+/g) ?? [];
          return words.map((word) => ({ word, kind }));
        }),
      ),
    };
  });
}

/** Text from a model that arrives in bursts, shown at an even reading pace. */
export function SteadyStream({ text, done = false, pace = 16, soften = 450, className, ...props }: SteadyStreamProps) {
  const blocks = React.useMemo(() => parse(text), [text]);
  const total = blocks.reduce((sum, block) => sum + block.lines.reduce((n, line) => n + line.length, 0), 0);
  const [shown, setShown] = React.useState(0);
  const goal = React.useRef(total);

  React.useEffect(() => {
    goal.current = total;
  }, [total]);

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const jump = requestAnimationFrame(() => setShown(Infinity));
      return () => cancelAnimationFrame(jump);
    }
    let frame = 0;
    let at = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const waiting = goal.current - at;
      // A bigger backlog reads faster, so the text never falls more than about two seconds behind.
      at = Math.min(goal.current, at + (Math.min(now - last, 1000) / 1000) * Math.max(pace, waiting / 2));
      last = now;
      setShown(Math.floor(at));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pace]);

  const settled = done && shown >= total;
  let index = 0;
  return (
    <div aria-busy={!settled} className={cn("space-y-4 leading-relaxed", className)} {...props}>
      <div aria-hidden={!settled} className="space-y-4">
        {blocks.map((block, b) => {
          const lines = block.lines.map((line, l) => {
            const words = line.map(({ word, kind }) => {
              const at = index++;
              if (at >= shown) return null;
              return (
                <span
                  key={at}
                  className={cn(
                    "transition-opacity ease-out starting:opacity-0 motion-reduce:transition-none",
                    kind === "bold" && "font-semibold",
                    kind === "code" && "rounded-sm bg-muted py-0.5 font-mono text-[0.9em]",
                  )}
                  style={{ transitionDuration: `${soften}ms` }}
                >
                  {word}
                </span>
              );
            });
            if (!words[0]) return null;
            return block.list ? (
              <li key={l} className="pl-1">
                {words}
              </li>
            ) : (
              <p key={l}>{words}</p>
            );
          });
          if (!lines[0]) return null;
          return block.list ? (
            <ul key={b} className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">
              {lines}
            </ul>
          ) : (
            <React.Fragment key={b}>{lines}</React.Fragment>
          );
        })}
      </div>
      <span role="status" className="sr-only">
        {settled ? "Answer ready" : ""}
      </span>
    </div>
  );
}
