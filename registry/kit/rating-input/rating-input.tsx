"use client";

import * as React from "react";
import { StarIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface RatingInputProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Number of stars. */
  count?: number;
  /** Lets people pick half a star. */
  half?: boolean;
  /** Size of a star, in pixels. */
  size?: number;
  /** One word per star, from worst to best. */
  words?: string[];
  /** Name of the form field. */
  name?: string;
  disabled?: boolean;
}

/** Star rating that says what each star means, so a four is a choice and not a guess. */
export function RatingInput({
  value,
  defaultValue = 0,
  onValueChange,
  count = 5,
  half = true,
  size = 40,
  words = ["Not for me", "Needs work", "It was fine", "Really good", "Loved it"],
  name,
  disabled,
  className,
  "aria-label": label = "Rating",
  ...props
}: RatingInputProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const [hint, setHint] = React.useState<number | null>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const picked = value ?? inner;
  const shown = hint ?? picked;
  const step = half ? 0.5 : 1;
  const word = shown > 0 ? words[Math.min(words.length - 1, Math.ceil((shown / count) * words.length) - 1)] : "";

  const read = (event: React.PointerEvent) => {
    const box = row.current!.getBoundingClientRect();
    const raw = ((event.clientX - box.left) / box.width) * count;
    return Math.min(count, Math.max(step, Math.ceil(raw / step) * step));
  };
  const commit = (next: number) => {
    setInner(next);
    onValueChange?.(next);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    row.current?.querySelectorAll("[data-star]").forEach((star, i) => {
      if (i < next) star.animate({ transform: ["none", "translateY(-18%) scale(1.12)", "none"] }, { duration: 360, delay: i * 45, easing: "cubic-bezier(0.3, 1.5, 0.5, 1)" });
    });
  };

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-x-4 gap-y-1", disabled && "opacity-50", className)} {...props}>
      <div
        ref={row}
        className={cn("relative flex touch-pan-y rounded-lg has-focus-visible:ring-3 has-focus-visible:ring-ring/60", !disabled && "cursor-pointer")}
        onPointerMove={(event) => !disabled && setHint(read(event))}
        onPointerLeave={() => setHint(null)}
        onPointerUp={(event) => {
          if (disabled) return;
          commit(read(event));
          if (event.pointerType !== "mouse") setHint(null);
        }}
        onPointerCancel={() => setHint(null)}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} data-star aria-hidden className="relative block" style={{ padding: size * 0.08 }}>
            <StarIcon size={size} className="text-foreground/15" />
            <StarIcon
              size={size}
              className="absolute top-[8%] left-[8%] text-amber-500 transition-[clip-path] duration-150 ease-out motion-reduce:transition-none"
              style={{ top: size * 0.08, left: size * 0.08, clipPath: `inset(0 ${100 - Math.min(1, Math.max(0, shown - i)) * 100}% 0 0)`, transitionDelay: hint === null ? `${i * 25}ms` : "0ms" }}
            />
          </span>
        ))}
        <input
          type="range"
          name={name}
          min={0}
          max={count}
          step={step}
          value={picked}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={picked ? `${picked} of ${count}, ${words[Math.min(words.length - 1, Math.ceil((picked / count) * words.length) - 1)]}` : "Not rated"}
          onChange={(event) => commit(Number(event.target.value))}
          className="pointer-events-none absolute inset-0 w-full opacity-0"
        />
      </div>
      <span aria-hidden className="min-w-32 text-lg font-medium">
        <span key={word} className="inline-block transition-[opacity,translate,filter] duration-200 motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0 starting:blur-xs">
          {word || <span className="font-normal text-muted-foreground">Tap to rate</span>}
        </span>
      </span>
    </div>
  );
}
