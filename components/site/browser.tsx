"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightIcon, MagnifierIcon, XmarkIcon } from "@healing-icons/react";

import { categories, ENGINES, type Category, type Engine, type Entry } from "@/lib/categories";
import { search } from "@/lib/search";
import type { Kit } from "@/lib/sets";
import { cn } from "@/lib/utils";

import { useTaken, useUrl } from "./use-url";
import { Work } from "./work";

type Item = Entry & { size: string };
const chip = "flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-label text-muted-foreground hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:h-9 lg:justify-between lg:rounded-lg lg:px-3 lg:aria-pressed:bg-secondary lg:aria-pressed:font-medium lg:aria-pressed:text-foreground";

/** The whole collection, with search and filters kept in the URL. */
export function Browser({ entries, kits }: { entries: Item[]; kits: Kit[] }) {
  const [params, patch] = useUrl();
  const [taken] = useTaken();
  const query = params.get("q") ?? "";
  const category = params.get("category") as Category | null;
  const engine = params.get("engine") as Engine | null;
  const mine = params.has("taken");
  const latest = Math.max(...entries.map((e) => e.batch));
  const fresh = params.has("new");

  const inScope = entries.filter((e) => (!category || e.category === category) && (!engine || e.engine === engine) && (!mine || taken.has(e.slug)) && (!fresh || e.batch === latest));
  const found = search(inScope, query);
  const elsewhere = query && !found.exact ? search(entries, query) : null;
  const shown = elsewhere?.exact ? elsewhere.entries : found.entries.length ? found.entries : elsewhere?.entries ?? [];
  // Gõ "shop" thì ngoài từng món còn có cả bộ cho một cửa hàng.
  const whole = query ? search(kits, query) : null;
  const groups = !query && !category && shown.length > 20 ? (Object.keys(categories) as Category[]).map((key) => [key, shown.filter((e) => e.category === key)] as const).filter(([, list]) => list.length) : null;
  const filtered = Boolean(query || category || engine || mine || fresh);
  const count = (key: Category) => entries.filter((e) => e.category === key).length;

  return (
    <div className="mt-6 grid gap-x-12 gap-y-6 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-6 lg:max-h-[calc(100svh-3rem)] lg:self-start lg:overflow-y-auto lg:pb-6">
        <label className="flex h-11 items-center gap-2.5 rounded-full bg-secondary px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          <MagnifierIcon size={17} className="shrink-0 text-muted-foreground" />
          <span className="sr-only">Search by name or purpose</span>
          <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={query} onChange={(event) => patch({ q: event.target.value })} onKeyDown={(event) => event.key === "Escape" && patch({ q: null })} placeholder="Name or purpose" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground lg:text-label" />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => patch({ q: null })} className="-mr-3 grid size-11 shrink-0 place-items-center text-muted-foreground hover:text-foreground">
              <XmarkIcon size={16} />
            </button>
          )}
        </label>
        <div role="group" aria-label="Category" className="mt-4 flex gap-1 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:[scrollbar-width:none] max-lg:md:-mx-10 max-lg:md:px-10 lg:flex-col">
          <button type="button" aria-pressed={!category && !fresh} onClick={() => patch({ category: null, new: null })} className={chip}>
            All <span className="tabular-nums opacity-70">{entries.length}</span>
          </button>
          <button type="button" aria-pressed={fresh} onClick={() => patch({ new: fresh ? null : "1", category: null })} className={chip}>
            Just added <span className="tabular-nums opacity-70">{entries.filter((e) => e.batch === latest).length}</span>
          </button>
          {(Object.keys(categories) as Category[]).filter(count).map((key) => (
            <button key={key} type="button" aria-pressed={category === key} onClick={() => patch({ category: category === key ? null : key, new: null })} className={chip}>
              {categories[key]} <span className="tabular-nums opacity-70">{count(key)}</span>
            </button>
          ))}
        </div>
        <p id="made" className="mt-6 px-3 text-label text-muted-foreground max-lg:hidden">Made with</p>
        <div role="group" aria-labelledby="made" className="mt-1 flex flex-col gap-1 max-lg:hidden">
          {(Object.keys(ENGINES) as Engine[]).filter((key) => entries.some((e) => e.engine === key)).map((key) => (
            <button key={key} type="button" aria-pressed={engine === key} onClick={() => patch({ engine: engine === key ? null : key })} className={chip}>
              {ENGINES[key]}
            </button>
          ))}
          {taken.size > 0 && (
            <button type="button" aria-pressed={mine} onClick={() => patch({ taken: mine ? null : "1" })} className={cn(chip, "mt-4")}>
              Taken by you <span className="size-2.5 rounded-full bg-dot" />
            </button>
          )}
        </div>
      </div>

      <div className="relative min-h-[60vh]">
        <p role="status" className={cn("text-label text-muted-foreground", !filtered && "sr-only")}>
          {!shown.length
            ? "Nothing matches these filters."
            : elsewhere?.exact
              ? `Nothing for “${query}” with these filters. Showing matches from the whole collection.`
              : !found.exact
                ? `Nothing is called “${query}”. These come closest.`
                : `${shown.length} ${shown.length === 1 ? "component" : "components"}`}
          {filtered && (
            <button type="button" onClick={() => patch({ q: null, category: null, engine: null, taken: null, new: null })} className="ml-3 min-h-11 text-foreground underline underline-offset-4 lg:min-h-0">
              Clear all
            </button>
          )}
        </p>
        {whole?.exact && whole.entries.slice(0, 2).map((kit) => (
          <Link key={kit.slug} href={`/sets/${kit.slug}`} className="group mt-5 flex max-w-2xl items-center gap-4 rounded-xl bg-secondary p-3 pr-5 sm:gap-6">
            <span aria-hidden className="flex shrink-0 pl-9">
              {kit.cover.map((slug, i) => (
                <img key={slug} src={`/thumbs/small/${slug}-light.webp`} alt="" width={80} height={60} style={{ zIndex: 3 - i }} className="relative -ml-9 aspect-[4/3] w-18 max-w-none rounded-[3px] object-cover shadow-work max-sm:not-first:hidden" />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-medium underline-offset-4 group-hover:underline">{kit.title}</span>
              <span className="block text-label text-pretty text-muted-foreground">{kit.kind}, installed with one command</span>
            </span>
            <ArrowRightIcon size={18} className="shrink-0" />
          </Link>
        ))}
        {groups ? (
          groups.map(([key, list], i) => (
            <section key={key} aria-labelledby={`room-${key}`} className={cn(i > 0 && "mt-16")}>
              <h2 id={`room-${key}`} className="text-lead font-medium">{categories[key]}</h2>
              <Grid items={list} eager={i === 0} heading="h3" />
            </section>
          ))
        ) : (
          <Grid items={shown} eager heading="h2" />
        )}
      </div>
    </div>
  );
}

function Grid({ items, eager, heading }: { items: Item[]; eager: boolean; heading: "h2" | "h3" }) {
  return (
    <div className="mt-5 grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((entry, i) => (
        <Work key={entry.slug} entry={entry} describe eager={eager && i < 3} heading={heading} />
      ))}
    </div>
  );
}
