"use client";

import * as React from "react";

import { InstallLine } from "./install-line";
import { useTaken, useUrl } from "./use-url";
import { Work, type TileEntry } from "./work";

/** A whole set: hung in the order of the page it makes, and installed with one command. */
export function SetBench({ title, line, items }: { title: string; line: string; items: { entry: TileEntry; note: string }[] }) {
  const [params, patch] = useUrl();
  const [, , takeAll] = useTaken();
  const without = new Set((params.get("without") ?? "").split(",").filter(Boolean));
  const chosen = items.filter(({ entry }) => !without.has(entry.slug));
  const toggle = (slug: string) => {
    const next = new Set(without);
    if (!next.delete(slug)) next.add(slug);
    patch({ without: [...next].join(",") || null });
  };
  const size = chosen.reduce((sum, { entry }) => sum + parseFloat(entry.size), 0);

  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)]">
      <div className="lg:sticky lg:top-8 lg:self-start">
        <h1 className="text-display font-medium text-balance">{title}</h1>
        <p className="mt-5 max-w-md text-lead text-pretty text-muted-foreground">{line}</p>
        <h2 className="mt-10 text-body font-medium">Install them together</h2>
        <p role="status" className="mt-1 mb-3 text-label text-muted-foreground">
          {chosen.length ? `${chosen.length} ${chosen.length === 1 ? "component" : "components"}, ${size.toFixed(1)} KB` : "Choose at least one"}
          {without.size > 0 && (
            <button type="button" onClick={() => patch({ without: null })} className="ml-3 min-h-11 text-foreground underline underline-offset-4 lg:min-h-0">
              Take all of them
            </button>
          )}
        </p>
        {chosen.length > 0 && <InstallLine slug={chosen.map(({ entry }) => entry.slug)} onCopy={() => takeAll(chosen.map(({ entry }) => entry.slug))} />}
      </div>
      <ol className="grid gap-x-10 gap-y-14 sm:grid-cols-2">
        {items.map(({ entry, note }, i) => (
          <li key={entry.slug}>
            <p className="mb-3 flex min-h-10 items-end gap-3 text-body text-balance">{note}</p>
            <Work entry={entry} describe heading="h3" eager={i < 2} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" className={without.has(entry.slug) ? "opacity-45 transition-opacity" : "transition-opacity"} />
            <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-label lg:min-h-9">
              <input type="checkbox" checked={!without.has(entry.slug)} onChange={() => toggle(entry.slug)} className="size-4.5 accent-primary" />
              <span>
                Take <span aria-hidden>it</span><span className="sr-only">{entry.title}</span> along
              </span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}
