"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface NothingYetProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** True while the list has nothing in it. */
  empty: boolean;
  /** One made-up entry, drawn with the same markup as a real one. Mark its texts and pictures with `data-part`. */
  example: React.ReactNode;
  title?: React.ReactNode;
  text?: React.ReactNode;
  /** The button that adds the first entry. Point at it and the example fills in. */
  action: React.ReactNode;
  /** How many outlines wait in the list. */
  rows?: number;
  /** The list itself, shown as soon as there is something in it. */
  children?: React.ReactNode;
}

/** An empty list that shows what will be in it. Reach for the button and the first outline fills in. */
export function NothingYet({ empty, example, title = "Nothing here yet", text, action, rows = 3, className, children, ...props }: NothingYetProps) {
  const [near, setNear] = React.useState(false);

  return (
    <div className={cn("w-full", className)} {...props}>
      {!empty && children}
      <div inert={!empty} className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-out motion-reduce:transition-none", empty ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 overflow-hidden">
          <div aria-hidden inert className="[mask-image:linear-gradient(#000_20%,transparent)]">
            {Array.from({ length: rows }, (_, i) => (
              <div
                key={i}
                data-near={(near && i === 0) || undefined}
                className={cn(
                  "transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none",
                  // While it waits, every marked part is a plain bar in the shape of what will be there.
                  "[&_[data-part]]:rounded-md [&_[data-part]]:transition-[color,background-color,opacity] [&_[data-part]]:duration-300 motion-reduce:[&_[data-part]]:transition-none",
                  "not-data-near:[&_[data-part]]:bg-muted-foreground/15 not-data-near:[&_[data-part]]:text-transparent not-data-near:[&_img[data-part]]:opacity-0",
                  near && i > 0 && "translate-y-1 opacity-60",
                )}
              >
                {example}
              </div>
            ))}
          </div>
          <div className="relative px-6 pt-5 pb-2 text-center">
            <h3 className="text-lg font-semibold tracking-tight text-balance">{title}</h3>
            {text && <p className="mx-auto mt-1.5 max-w-[36ch] text-sm text-pretty text-muted-foreground">{text}</p>}
            <div className="mt-5 inline-block" onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)} onFocus={() => setNear(true)} onBlur={() => setNear(false)}>
              {action}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
