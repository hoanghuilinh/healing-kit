"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ImageAccordionItem {
  src: string;
  alt: string;
  title: string;
  text?: React.ReactNode;
}

export interface ImageAccordionProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  items: ImageAccordionItem[];
  /** Which strip starts open. */
  defaultIndex?: number;
  /** Width of the open strip compared with a closed one. */
  grow?: number;
  /** Space between strips, in pixels. */
  gap?: number;
  /** Open a strip as the pointer passes over it. */
  hover?: boolean;
  onIndexChange?: (index: number) => void;
}

/** A row of pictures folded into strips. One is always open, and the pictures never squash. */
export function ImageAccordion({ items, defaultIndex = 0, grow = 7, gap = 8, hover = true, onIndexChange, className, style, ...props }: ImageAccordionProps) {
  const [open, setOpen] = React.useState(defaultIndex);
  const id = React.useId();
  const show = (index: number) => {
    setOpen(index);
    if (index !== open) onIndexChange?.(index);
  };
  const ease = "duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

  return (
    <div className={cn("@container h-[32rem] w-full", className)} style={style} {...props}>
      <div
        className="flex size-full flex-col @xl:flex-row"
        style={{ gap }}
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          const next = (open + step + items.length) % items.length;
          show(next);
          event.currentTarget.querySelectorAll("button")[next]?.focus();
        }}
      >
        {items.map((item, i) => {
          const on = i === open;
          return (
            <button
              key={item.src + i}
              type="button"
              aria-expanded={on}
              aria-describedby={on && item.text ? `${id}${i}` : undefined}
              onClick={() => show(i)}
              onPointerEnter={(event) => hover && event.pointerType === "mouse" && show(i)}
              className={cn("group relative min-h-12 min-w-12 basis-0 overflow-hidden rounded-2xl text-left text-white outline-none transition-[flex-grow] focus-visible:ring-4 focus-visible:ring-ring", ease)}
              style={{ flexGrow: on ? grow : 1 }}
            >
              {/* The picture keeps the size of an open strip, so opening uncovers it and never stretches it. */}
              <img
                src={item.src}
                alt={item.alt}
                draggable={false}
                className={cn("absolute top-1/2 left-1/2 h-80 w-full max-w-none -translate-1/2 object-cover transition-[scale,filter] @xl:h-full @xl:w-[70cqw]", ease, on ? "scale-100" : "scale-108 brightness-75 group-hover:brightness-90")}
              />
              <span aria-hidden className={cn("absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent transition-opacity", ease, !on && "opacity-60")} />
              <span
                className={cn(
                  "absolute bottom-3 left-5 text-base font-medium whitespace-nowrap transition-opacity duration-300 motion-reduce:transition-none",
                  "@xl:bottom-5 @xl:left-1/2 @xl:-translate-x-1/2 @xl:rotate-180 @xl:[writing-mode:vertical-rl]",
                  on ? "opacity-0" : "delay-150",
                )}
                aria-hidden
              >
                {item.title}
              </span>
              <span className={cn("absolute bottom-5 left-5 w-[min(24rem,calc(100cqw-2.5rem))] transition-[opacity,translate] duration-400 motion-reduce:transition-none @xl:bottom-6 @xl:left-6", on ? "delay-150" : "translate-y-2 opacity-0")}>
                <span className="block text-2xl font-semibold tracking-tight">{item.title}</span>
                {item.text && (
                  <span id={`${id}${i}`} className="mt-1 block text-base text-pretty">
                    {item.text}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
