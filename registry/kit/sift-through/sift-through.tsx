"use client";

import * as React from "react";
import { FilterIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export type SiftRow = Record<string, string | number | string[]>;

export interface SiftField {
  id: string;
  label: string;
  /** A number field answers to "under 90" and "over 3". Any other field is picked from its options. */
  type?: "choice" | "number";
  options?: string[];
  /** Written around a number, such as "€{}" or "{} km". */
  unit?: string;
}

export interface SiftFilter {
  field: string;
  /** For a choice: is, or is not. For a number: at least, or at most. */
  yes: boolean;
  values: (string | number)[];
}

export interface SiftThroughProps extends Omit<React.ComponentProps<"div">, "value" | "defaultValue" | "onChange" | "children"> {
  fields: SiftField[];
  value?: SiftFilter[];
  defaultValue?: SiftFilter[];
  onValueChange?: (filters: SiftFilter[]) => void;
  /** With the rows at hand, every suggestion says how many it would leave. */
  rows?: SiftRow[];
  placeholder?: string;
  label?: string;
}

/** True when a row gets through every filter. */
export const passes = (row: SiftRow, filters: SiftFilter[]) =>
  filters.every(({ field, yes, values }) => {
    const has = row[field];
    if (typeof has === "number") return yes ? has >= Number(values[0]) : has <= Number(values[0]);
    return values.some((value) => [has].flat().includes(String(value))) === yes;
  });

const show = (field: SiftField | undefined, value: string | number) => (field?.unit ? field.unit.replace("{}", String(value)) : String(value));
const verb = (field: SiftField | undefined, yes: boolean) => (field?.type === "number" ? (yes ? "at least" : "at most") : yes ? "is" : "is not");

/** Filters you type the way you would say them: "cabin", "under 90", "not smoking". */
export function SiftThrough({ fields, value, defaultValue, onValueChange, rows, placeholder = "Filter, for example “under 90”", label = "Filters", className, ...props }: SiftThroughProps) {
  const id = React.useId();
  const input = React.useRef<HTMLInputElement>(null);
  const [own, setOwn] = React.useState<SiftFilter[]>(defaultValue ?? []);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const filters = value ?? own;
  const change = (next: SiftFilter[]) => {
    setOwn(next);
    onValueChange?.(next);
  };

  // Two answers to the same question belong together: "Kind is Cabin or Tent".
  const join = ({ field, yes, values }: SiftFilter): SiftFilter[] => {
    const number = fields.find((one) => one.id === field)?.type === "number";
    const same = filters.findIndex((one) => one.field === field && one.yes === yes);
    if (same < 0) return [...filters, { field, yes, values }];
    return filters.map((one, i) => (i === same ? { ...one, values: number ? values : [...new Set([...one.values, ...values])] } : one));
  };

  const said = query.trim().toLowerCase();
  const no = /^(not|no|without|except)\s+/.test(said);
  const words = said.replace(/^(not|no|without|except)\s+/, "");
  const number = /-?\d+(?:[.,]\d+)?/.exec(words)?.[0].replace(",", ".");
  const over = /over|above|more|from|least|>/.test(words);
  const under = /under|below|less|most|max|</.test(words);
  const about = words.replace(/[-\d.,<>€$£%]+|\b(over|above|more|than|from|at|least|under|below|less|most|max|is)\b/g, "").trim();
  const ideas = fields.flatMap((field): SiftFilter[] => {
    const named = field.label.toLowerCase().includes(about);
    if (field.type === "number") {
      if (number === undefined || !named) return [];
      return [false, true].filter((yes) => (over === under ? true : yes === over)).map((yes) => ({ field: field.id, yes, values: [Number(number)] }));
    }
    if (number !== undefined && !(field.options ?? []).some((option) => option.toLowerCase().includes(words))) return [];
    const taken = filters.find((one) => one.field === field.id && one.yes === !no)?.values ?? [];
    return (field.options ?? []).filter((option) => !taken.includes(option) && (!words || option.toLowerCase().includes(words) || (words.length > 1 && field.label.toLowerCase().startsWith(words)))).map((option) => ({ field: field.id, yes: !no, values: [option] }));
  });
  // Suggestions that would change nothing, or leave nothing, wait at the end.
  const now = rows?.filter((row) => passes(row, filters)).length;
  const scored = ideas.map((idea) => {
    const left = rows?.filter((row) => passes(row, join(idea))).length;
    return { idea, left, idle: left !== undefined && (left === 0 || left === now) };
  });
  const list = [...scored.filter((one) => !one.idle), ...scored.filter((one) => one.idle)].slice(0, 40);
  const shown = open && (list.length > 0 || said.length > 0);
  const add = (idea: SiftFilter | undefined) => {
    if (!idea) return;
    change(join(idea));
    setQuery("");
    setAt(0);
  };
  const drop = (i: number) => {
    change(filters.filter((_, other) => other !== i));
    input.current?.focus();
  };

  return (
    <div className={cn("relative w-full", className)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)} {...props}>
      <div role="group" aria-label={label} onClick={(event) => event.target === event.currentTarget && input.current?.focus()} className="flex min-h-13 cursor-text flex-wrap items-center gap-1.5 rounded-2xl border border-input bg-background p-1.5 pl-3.5 transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
        <FilterIcon size={18} className="mr-1 shrink-0 text-muted-foreground" />
        {filters.map((filter, i) => {
          const field = fields.find((one) => one.id === filter.field);
          const says = filter.values.map((one) => show(field, one)).join(" or ");
          return (
            <span key={`${filter.field}${filter.yes}`} className="flex h-10 max-w-full items-center rounded-xl bg-secondary text-sm text-secondary-foreground transition-[opacity,scale] duration-200 starting:scale-90 starting:opacity-0 motion-reduce:transition-none">
              <span className="shrink-0 pl-3 opacity-70">{field?.label}</span>
              <button type="button" aria-label={`${field?.label} ${verb(field, filter.yes)} ${says}. Turn it around`} onClick={() => change(filters.map((one, other) => (other === i ? { ...one, yes: !one.yes } : one)).filter((one, other, all) => all.findIndex((same) => same.field === one.field && same.yes === one.yes) === other))} className="mx-0.5 h-8 shrink-0 rounded-lg px-1.5 text-secondary-foreground/75 underline decoration-dotted underline-offset-4 outline-none hover:bg-background hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                {verb(field, filter.yes)}
              </button>
              <span className="truncate font-medium">{says}</span>
              <button type="button" aria-label={`Remove ${field?.label} ${says}`} onClick={() => drop(i)} className="mr-0.5 ml-0.5 grid size-9 shrink-0 place-items-center rounded-lg text-secondary-foreground/75 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                <XmarkIcon size={15} />
              </button>
            </span>
          );
        })}
        <input
          ref={input}
          role="combobox"
          aria-label={`Add to ${label.toLowerCase()}`}
          aria-expanded={shown}
          aria-controls={`${id}list`}
          aria-autocomplete="list"
          aria-activedescendant={shown && list[at] ? `${id}${at}` : undefined}
          autoComplete="off"
          value={query}
          placeholder={filters.length ? "and" : placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setAt(0);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (step) {
              setOpen(true);
              const next = shown && list.length ? (at + step + list.length) % list.length : 0;
              setAt(next);
              document.getElementById(`${id}${next}`)?.scrollIntoView({ block: "nearest" });
            } else if (event.key === "Enter" && shown) add(list[at]?.idea);
            else if (event.key === "Escape" && shown) setOpen(false);
            else if (event.key === "Backspace" && !query && filters.length) drop(filters.length - 1);
            else return;
            if (event.key !== "Backspace") event.preventDefault();
          }}
          className="h-10 min-w-24 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
        />
        {filters.length > 1 && (
          <button type="button" onClick={() => { change([]); input.current?.focus(); }} className="h-10 shrink-0 rounded-xl px-3 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            Clear all
          </button>
        )}
      </div>

      {shown && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border bg-popover text-sm text-popover-foreground shadow-xl transition-[opacity,translate] duration-150 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
          {list.length ? (
            <ul id={`${id}list`} role="listbox" aria-label="Suggestions" className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
              {list.map(({ idea, left }, i) => {
                const field = fields.find((one) => one.id === idea.field);
                return (
                  <li key={`${idea.field}${idea.yes}${idea.values}`} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerDown={(event) => event.preventDefault()} onPointerMove={() => setAt(i)} onClick={() => add(idea)} className={cn("flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3", i === at && "bg-accent text-accent-foreground", left === 0 && "text-muted-foreground")}>
                    <span className="text-muted-foreground">
                      {field?.label} {verb(field, idea.yes)}
                    </span>
                    <span className="truncate font-medium">{show(field, idea.values[0])}</span>
                    {left !== undefined && <span className="ml-auto pl-3 text-muted-foreground">{left}<span className="sr-only"> left</span></span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p role="status" className="px-4.5 py-4 text-muted-foreground">
              Nothing here answers to “{query.trim()}”.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
