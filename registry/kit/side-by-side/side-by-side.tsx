"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon, MinusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SideBySidePlan {
  name: string;
  /** Price, or anything short that helps to choose. */
  note?: string;
  href: string;
  action: string;
}

export interface SideBySideRow {
  label: string;
  /** One line for people who do not know the word yet. */
  hint?: string;
  /** One per plan: true, false or a few words. */
  values: (boolean | string)[];
}

export interface SideBySideProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: string;
  plans: SideBySidePlan[];
  groups: { title: string; rows: SideBySideRow[] }[];
  /** Which plan stands out, counted from 0. -1 for none. */
  featured?: number;
  /** Starts with only the rows where the plans are not the same. */
  onlyDifferences?: boolean;
  /** Pixels between the top of the page and the plan names while they stick, for a page with its own header. */
  offset?: number;
}

/** A comparison table that can hide everything the plans have in common. On a phone you pick which two to compare. */
export function SideBySide({ title, plans, groups, featured = 1, onlyDifferences = false, offset = 0, className, ...props }: SideBySideProps) {
  const id = React.useId();
  const [less, setLess] = React.useState(onlyDifferences);
  const [pair, setPair] = React.useState<[number, number]>([Math.max(0, featured - 1), Math.max(1, featured)]);
  const [near, setNear] = React.useState(-1);
  const same = (row: SideBySideRow) => row.values.every((value) => value === row.values[0]);
  const hidden = groups.flatMap((group) => group.rows).filter(same).length;

  // On a phone only the two picked plans have a column.
  const column = (i: number) => (pair.includes(i) ? "" : "hidden @3xl:table-cell");
  const tint = (i: number) => cn(i === featured && "bg-muted", near === i && i !== featured && "bg-muted/50");
  const choose = (from: number, to: number) => setPair((now) => {
    const spot = now.indexOf(from);
    // Picking the plan that is already on the other side swaps the two.
    if (now.includes(to)) return [now[1], now[0]];
    return spot === 0 ? [to, now[1]] : [now[0], to];
  });
  const order = (i: number) => pair.indexOf(i);

  return (
    <section aria-labelledby={`${id}title`} className={cn("@container w-full", className)} {...props}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id={`${id}title`} className="text-3xl font-semibold tracking-tight text-balance @3xl:text-4xl">
          {title}
        </h2>
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium select-none">
          Only what differs
          <button
            type="button"
            role="switch"
            aria-checked={less}
            aria-label={`Only what differs, hides ${hidden} rows`}
            onClick={() => setLess(!less)}
            className="flex h-7 w-12 items-center rounded-full bg-foreground/25 p-0.5 transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:bg-primary"
          >
            <span className={cn("size-6 rounded-full bg-background shadow-sm transition-[translate] duration-250 ease-[cubic-bezier(0.25,1.3,0.4,1)] motion-reduce:transition-none", less && "translate-x-5")} />
          </button>
        </label>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-0 text-left" onPointerLeave={() => setNear(-1)}>
        <colgroup>
          <col className="w-[36%] @3xl:w-[30%]" />
        </colgroup>
        <thead>
          <tr>
            <td className="sticky z-10 border-b bg-background" style={{ top: offset }} />
            {plans.map((plan, i) => (
              <th key={plan.name} scope="col" className={cn("sticky z-10 border-b bg-background p-0 align-top font-normal", column(i))} style={{ top: offset }}>
                <div className={cn("flex h-full flex-col gap-3 rounded-t-2xl px-3 py-4 @3xl:px-5", tint(i))}>
                  <div>
                    <span className="relative inline-flex max-w-full items-center gap-1 font-semibold @3xl:text-lg">
                      <span className="truncate">{plan.name}</span>
                      <ChevronDownIcon size={16} className="shrink-0 @3xl:hidden" aria-hidden />
                      {/* The name itself is the picker on a phone. */}
                      <select
                        aria-label={`Compare ${plan.name}, or pick another`}
                        value={i}
                        onChange={(event) => choose(i, Number(event.target.value))}
                        className="absolute -inset-2 cursor-pointer appearance-none rounded-lg opacity-0 focus-visible:opacity-100 focus-visible:outline-3 focus-visible:outline-ring/50 @3xl:hidden"
                      >
                        {plans.map((one, n) => (
                          <option key={one.name} value={n}>
                            {one.name}
                          </option>
                        ))}
                      </select>
                    </span>
                    {plan.note && <span className="mt-0.5 block text-sm leading-5 text-foreground/75">{plan.note}</span>}
                  </div>
                  <a
                    href={plan.href}
                    aria-label={`${plan.action}, ${plan.name}`}
                    className={cn("hidden h-10 items-center justify-center rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @3xl:inline-flex", i === featured ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border bg-background hover:bg-accent")}
                  >
                    {plan.action}
                  </a>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => {
          const gone = less && group.rows.every(same);
          return (
            <tbody key={group.title}>
              <tr aria-hidden={gone || undefined}>
                <th scope="rowgroup" className="p-0 font-semibold">
                  <Fold gone={gone}>
                    <div className="pt-9 pb-3 pr-3">{group.title}</div>
                  </Fold>
                </th>
                {plans.map((plan, i) => (
                  <td key={plan.name} className={cn(tint(i), column(i))} />
                ))}
              </tr>
              {group.rows.map((row) => {
                const out = less && same(row);
                return (
                  <tr key={row.label} aria-hidden={out || undefined}>
                    <th scope="row" className="p-0 align-top font-normal">
                      <Fold gone={out}>
                        <div className="border-t py-3.5 pr-3 text-sm leading-5.5 @3xl:text-base">
                          {row.label}
                          {row.hint && <span className="mt-0.5 block text-sm leading-5 text-pretty text-muted-foreground">{row.hint}</span>}
                        </div>
                      </Fold>
                    </th>
                    {row.values.map((value, i) => (
                      <td key={plans[i].name} onPointerEnter={() => setNear(i)} className={cn("h-px p-0 align-top text-sm leading-5.5 transition-colors duration-150 @3xl:text-base", tint(i), column(i))}>
                        <Fold gone={out}>
                          <div className={cn("h-full border-t px-3 py-3.5 @3xl:px-5", value === false && "text-foreground/60")}>
                            {typeof value === "string" ? value : value ? <CheckIcon size={20} aria-label="Yes" role="img" /> : <MinusIcon size={20} aria-label="No" role="img" />}
                          </div>
                        </Fold>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          );
        })}
        <tfoot className="@3xl:hidden">
          <tr>
            <td />
            {plans.map((plan, i) => (
              <td key={plan.name} className={cn("rounded-b-2xl p-2 pt-5 align-bottom", tint(i), column(i))}>
                <a
                  href={plan.href}
                  aria-label={`${plan.action}, ${plan.name}`}
                  className={cn("flex min-h-11 items-center justify-center rounded-3xl px-2 py-2 text-center text-sm leading-4.5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", order(i) >= 0 && i === featured ? "bg-primary text-primary-foreground" : "border bg-background")}
                >
                  {plan.action}
                </a>
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      <p role="status" className="sr-only">
        {less ? `${hidden} rows that are the same everywhere are hidden` : ""}
      </p>
    </section>
  );
}

/** Closes a table cell to nothing, which a row cannot do by itself. */
function Fold({ gone, children }: { gone: boolean; children: React.ReactNode }) {
  return (
    <div inert={gone} className={cn("grid h-full transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none", gone ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
