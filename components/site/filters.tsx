"use client";

import * as React from "react";
import { MagnifierIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export const chip = "flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-label text-muted-foreground hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:h-9 lg:justify-between lg:rounded-lg lg:px-3 lg:aria-pressed:bg-secondary lg:aria-pressed:font-medium lg:aria-pressed:text-foreground";
export const wallGrid = "mt-6 grid gap-x-12 gap-y-6 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)]";
export const sideColumn = "lg:sticky lg:top-6 lg:max-h-[calc(100svh-3rem)] lg:self-start lg:overflow-y-auto lg:pb-6";

/** The filters. On a phone they lie in one row that slides sideways, all the way to the edge of the screen. It slides to the `chosen` one by itself, which a link may have picked. */
export function Chips({ label, chosen, children }: { label: string; chosen?: string | null; children: React.ReactNode }) {
  const row = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const [node, on] = [row.current!, row.current!.querySelector<HTMLElement>("[aria-pressed=true]")];
    if (on) node.scrollTo({ left: on.offsetLeft - (node.clientWidth - on.offsetWidth) / 2 });
  }, [chosen]);
  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      className="relative mt-4 flex gap-1 scroll-smooth motion-reduce:scroll-auto max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:[scrollbar-width:none] max-lg:md:-mx-10 max-lg:md:px-10 lg:flex-col"
    >
      {children}
    </div>
  );
}

/** What is on the wall right now, and the way back to all of it. */
export function Found({ filtered, onClear, children }: { filtered: boolean; onClear: () => void; children: React.ReactNode }) {
  return (
    <p role="status" className={cn("text-label text-muted-foreground", filtered ? "flex flex-wrap items-center gap-x-3" : "sr-only")}>
      <span>{children}</span>
      {filtered && <button type="button" onClick={onClear} className="min-h-11 text-foreground underline underline-offset-4 lg:min-h-0">Clear all</button>}
    </p>
  );
}

export function SearchField({ query, onQuery, label }: { query: string; onQuery: (query: string | null) => void; label: string }) {
  return (
    <label className="flex h-11 items-center gap-2.5 rounded-full bg-secondary px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
      <MagnifierIcon size={17} className="shrink-0 text-muted-foreground" />
      <span className="sr-only">{label}</span>
      <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={query} onChange={(event) => onQuery(event.target.value || null)} onKeyDown={(event) => event.key === "Escape" && onQuery(null)} placeholder="Name or purpose" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground lg:text-label" />
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => onQuery(null)} className="-mr-3 grid size-11 shrink-0 place-items-center text-muted-foreground hover:text-foreground">
          <XmarkIcon size={16} />
        </button>
      )}
    </label>
  );
}
