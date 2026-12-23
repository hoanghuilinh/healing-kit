"use client";

import * as React from "react";

import { search } from "@/lib/search";
import { groupKeys, shaderGroups, type ShaderEntry, type ShaderGroup } from "@/lib/shader-groups";
import { cn } from "@/lib/utils";

import { chip, chips, SearchField, sideColumn, wallGrid } from "./filters";
import { ShaderCard } from "./shader-card";
import { useTaken, useUrl } from "./use-url";

/** Every shader on one wall, group by group. */
export function ShaderBrowser({ entries }: { entries: ShaderEntry[] }) {
  const [params, patch] = useUrl();
  const [taken] = useTaken();
  const query = params.get("q") ?? "";
  const group = groupKeys.find((key) => key === params.get("group"));
  const mine = params.has("taken");
  const yours = entries.filter(({ id }) => taken.has(`${id}-shader`)).length;

  const all = React.useMemo(() => entries.map((entry) => ({ ...entry, tags: [...entry.tags, shaderGroups[entry.group].title] })), [entries]);
  const inScope = all.filter((entry) => (!group || entry.group === group) && (!mine || taken.has(`${entry.id}-shader`)));
  const found = search(inScope, query);
  const elsewhere = query && !found.exact ? search(all, query) : null;
  const shown = elsewhere?.exact ? elsewhere.entries : found.entries.length ? found.entries : elsewhere?.entries ?? [];
  const filtered = Boolean(query || group || mine);
  const count = (key: ShaderGroup) => entries.filter((entry) => entry.group === key).length;

  return (
    <div className={wallGrid}>
      <div className={sideColumn}>
        <SearchField query={query} onQuery={(q) => patch({ q })} label="Search shaders by name or purpose" />
        <div role="group" aria-label="Group" className={cn("mt-4", chips)}>
          <button type="button" aria-pressed={!group} onClick={() => patch({ group: null })} className={chip}>
            All <span className="opacity-70">{entries.length}</span>
          </button>
          {groupKeys.map((key) => (
            <button key={key} type="button" aria-pressed={group === key} onClick={() => patch({ group: group === key ? null : key })} className={chip}>
              {shaderGroups[key].title} <span className="opacity-70">{count(key)}</span>
            </button>
          ))}
          {yours > 0 && (
            <button type="button" aria-pressed={mine} onClick={() => patch({ taken: mine ? null : "1" })} className={cn(chip, "lg:mt-4")}>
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
              ? `Nothing for “${query}” here. Showing matches from all shaders.`
              : !found.exact
                ? `Nothing is called “${query}”. These come closest.`
                : `${shown.length} ${shown.length === 1 ? "shader" : "shaders"}${group && !query ? `. ${shaderGroups[group].line}` : ""}`}
          {filtered && (
            <button type="button" onClick={() => patch({ q: null, group: null, taken: null })} className="ml-3 min-h-11 text-foreground underline underline-offset-4 lg:min-h-0">
              Clear all
            </button>
          )}
        </p>
        {filtered ? (
          <Grid items={shown} eager heading="h2" />
        ) : (
          groupKeys.map((key, i) => (
            <section key={key} aria-labelledby={`group-${key}`} className={cn(i > 0 && "mt-16")}>
              <h2 id={`group-${key}`} className="text-lead font-medium">{shaderGroups[key].title}</h2>
              <p className="mt-1 text-body text-muted-foreground">{shaderGroups[key].line}</p>
              <Grid items={shown.filter((entry) => entry.group === key)} eager={i === 0} heading="h3" />
            </section>
          ))
        )}
      </div>
    </div>
  );
}

function Grid({ items, eager, heading }: { items: ShaderEntry[]; eager: boolean; heading: "h2" | "h3" }) {
  return (
    <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-7 xl:grid-cols-4">
      {items.map((entry, i) => (
        <ShaderCard key={entry.id} entry={entry} eager={eager && i < 4} as={heading} />
      ))}
    </div>
  );
}
