"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";

export interface RoomPart {
  id: string;
  label: string;
  tokens: number;
  /** Any CSS color. */
  color: string;
  /** What can be done to make it smaller, such as "Shorten" or "Remove". */
  action?: string;
}

export interface RoomLeftProps extends Omit<React.ComponentProps<"button">, "children"> {
  parts: RoomPart[];
  /** How many tokens the model can hold. */
  limit: number;
  /** Runs an action of a part. Return a promise to show that it takes a while. */
  onFree?: (id: string) => void | Promise<unknown>;
  /** From this share on, the ring warns. */
  warnAt?: number;
  title?: string;
}

const short = (tokens: number) => (tokens < 1000 ? String(tokens) : `${(tokens / 1000).toFixed(tokens < 9950 ? 1 : 0).replace(/\.0$/, "")}k`);

/** How full a conversation is, what is filling it, and what to do about it. */
export function RoomLeft({ parts, limit, onFree, warnAt = 0.8, title = "What the model is holding", className, ...props }: RoomLeftProps) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const used = parts.reduce((sum, part) => sum + part.tokens, 0);
  const share = Math.min(1, used / limit);
  const percent = Math.round(share * 100);
  const tight = share >= warnAt;
  const mood = tight ? "text-amber-600 dark:text-amber-400" : "text-foreground";
  const free = async (id: string) => {
    setBusy(id);
    try {
      await onFree?.(id);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Popover.Root>
      <Popover.Trigger className={cn("inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-accent", className)} {...props}>
        <svg aria-hidden viewBox="0 0 24 24" className={cn("size-5 -rotate-90 transition-colors duration-500", mood)}>
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3.5" className="opacity-18" />
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3.5" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - share * 100} className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none" />
        </svg>
        <span>
          {percent}% <span className="sr-only">of the conversation is </span>full
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="end" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className="w-84 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) rounded-3xl border bg-popover p-5 text-sm text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="font-medium">{title}</Popover.Title>
            <Popover.Description render={<p role="status" />} className="mt-0.5 text-muted-foreground">
              {tight ? `Almost full. ${short(Math.max(0, limit - used))} of ${short(limit)} tokens left.` : `Room for ${short(limit - used)} more tokens, out of ${short(limit)}.`}
            </Popover.Description>
            <div aria-hidden className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full bg-foreground/10">
              {parts.map((part) => (
                <span key={part.id} className="h-full min-w-0.5 transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${(part.tokens / Math.max(limit, used)) * 100}%`, backgroundColor: part.color }} />
              ))}
            </div>
            <ul className="mt-3 -mb-1.5">
              {parts.map((part) => (
                <li key={part.id} className="flex min-h-10 items-center gap-2.5">
                  <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: part.color }} />
                  <span className="min-w-0 flex-1 truncate">{part.label}</span>
                  {part.action && onFree && (
                    <button type="button" disabled={busy !== null} onClick={() => free(part.id)} className="relative h-7 rounded-full border px-3 text-xs font-medium outline-none before:absolute before:-inset-2 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60">
                      {busy === part.id ? "Working" : part.action}
                      <span className="sr-only"> {part.label}</span>
                    </button>
                  )}
                  <span className="w-11 shrink-0 text-right text-muted-foreground">{short(part.tokens)}</span>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
