"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WordRevealProps extends Omit<React.ComponentProps<"p">, "children"> {
  /** The sentence to reveal. */
  children: string;
  /** Element to render, for example "h1". */
  as?: "p" | "h1" | "h2" | "h3" | "blockquote" | "span";
  /** Reading pace in words per second. */
  pace?: number;
  /** Extra beats to wait after a comma. A full stop waits twice as long. */
  pause?: number;
  /** How far each word rises, in em. */
  rise?: number;
  /** Opacity of words that have not been read yet, so the text is never blank. */
  ghost?: number;
  /** Reveal again each time the text enters the screen. */
  repeat?: boolean;
}

/** Text that inks in word by word at a reading pace, and breathes at punctuation. */
export function WordReveal({
  children,
  as = "p",
  pace = 7,
  pause = 1.5,
  rise = 0.35,
  ghost = 0.14,
  repeat = false,
  className,
  ref,
  ...props
}: WordRevealProps) {
  const inner = React.useRef<HTMLElement>(null);
  const [shown, setShown] = React.useState(false);
  React.useImperativeHandle(ref, () => inner.current as HTMLParagraphElement);

  React.useEffect(() => {
    if (!inner.current) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true);
        else if (repeat) setShown(false);
      },
      { threshold: 0.3 },
    );
    seen.observe(inner.current);
    return () => seen.disconnect();
  }, [repeat]);

  const words = children.split(/\s+/).filter(Boolean);
  const beats = words.reduce<number[]>((list, word, i) => {
    const before = words[i - 1] ?? "";
    const wait = /[.!?…]["”’)]?$/.test(before) ? pause * 2 : /[,;:]["”’)]?$/.test(before) ? pause : 0;
    return [...list, i === 0 ? 0 : list[i - 1] + 1 + wait];
  }, []);

  const Tag = as as "p";
  return (
    <Tag ref={inner as React.Ref<HTMLParagraphElement>} className={cn("text-balance", className)} {...props}>
      <span className="sr-only">{children}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <React.Fragment key={i}>
            <span
              className="inline-block transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.2,0.7,0.1,1)] motion-reduce:!translate-y-0 motion-reduce:!opacity-100 motion-reduce:!blur-none motion-reduce:transition-none"
              style={{
                opacity: shown ? 1 : ghost,
                translate: shown ? "0 0" : `0 ${rise}em`,
                filter: shown ? "blur(0)" : "blur(0.04em)",
                transitionDelay: shown ? `${Math.round((beats[i] / pace) * 1000)}ms` : "0ms",
              }}
            >
              {word}
            </span>{" "}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
}
