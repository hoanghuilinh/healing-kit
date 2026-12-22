"use client";

import * as React from "react";
import { ArrowDownIcon, CheckIcon } from "@healing-icons/react";

import { NumberRoll } from "@/components/ui/number-roll";
import { cn } from "@/lib/utils";

export type LedgerRow = { id: string; [key: string]: string | number | boolean | null | undefined };

export interface LedgerColumn {
  /** Name of the field in each row. */
  key: string;
  label: string;
  /** Dates are strings such as "2026-05-14". Default is "text". */
  type?: "text" | "number" | "date";
  /** Intl.NumberFormat or Intl.DateTimeFormat options, by type. */
  format?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions;
  /** Adds the column up at the bottom. */
  total?: "sum" | "average";
  /** Draws a thin line under each number, as long as its share of the biggest one. */
  bar?: boolean;
  /** Draws the cell your way. Sorting still uses the value. */
  render?: (row: LedgerRow) => React.ReactNode;
}

export interface LedgerSort {
  key: string;
  down: boolean;
}

export interface LedgerTableProps extends Omit<React.ComponentProps<"div">, "children" | "onSelect"> {
  /** The first column names the row. The last one stays beside it on a phone. */
  columns: LedgerColumn[];
  rows: LedgerRow[];
  /** What the table lists, for screen readers. */
  caption: string;
  defaultSort?: LedgerSort;
  /** Let people pick rows. The totals then count only those. */
  selectable?: boolean;
  onSelect?: (ids: string[]) => void;
  /** Milliseconds for rows to travel to their new place. */
  duration?: number;
  /** Any BCP 47 language tag, for numbers, dates and sorting. */
  locale?: string;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
}

/** A table that adds itself up. Rows travel when you sort, and totals follow the rows you pick. */
export function LedgerTable({
  columns,
  rows,
  caption,
  defaultSort,
  selectable = true,
  onSelect,
  duration = 420,
  locale = "en-US",
  empty = "Nothing here yet.",
  className,
  ...props
}: LedgerTableProps) {
  const [sort, setSort] = React.useState(defaultSort);
  const [chosen, setChosen] = React.useState<ReadonlySet<string>>(new Set());
  const body = React.useRef<HTMLTableSectionElement>(null);
  const tops = React.useRef(new Map<string, number>());
  const paint = React.useRef<{ from: number; on: boolean; base: ReadonlySet<string>; moved: boolean } | null>(null);
  const anchor = React.useRef<number | null>(null);

  const sorted = React.useMemo(() => {
    const type = columns.find((column) => column.key === sort?.key)?.type;
    if (!sort) return rows;
    const words = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const blank = (row: LedgerRow) => row[sort.key] === null || row[sort.key] === undefined || row[sort.key] === "";
    return [...rows].sort((a, b) => {
      // Rows with nothing in this column stay last either way.
      if (blank(a) || blank(b)) return Number(blank(a)) - Number(blank(b));
      const order = type === "number" ? Number(a[sort.key]) - Number(b[sort.key]) : words.compare(String(a[sort.key]), String(b[sort.key]));
      return sort.down ? -order : order;
    });
  }, [rows, columns, sort, locale]);

  // Picked rows can leave the list. They stop counting when they do.
  const picked = sorted.filter((row) => chosen.has(row.id));
  const counted = picked.length ? picked : sorted;
  const adds = columns.some((column) => column.total);

  const lines = () => Array.from(body.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []);
  const sortBy = (column: LedgerColumn) => {
    tops.current = new Map(lines().map((line) => [line.dataset.row!, line.offsetTop]));
    // Numbers and dates start with the biggest and the latest, words with A.
    const first = (column.type ?? "text") !== "text";
    setSort(sort?.key === column.key ? { key: column.key, down: !sort.down } : { key: column.key, down: first });
  };
  React.useLayoutEffect(() => {
    const before = tops.current;
    tops.current = new Map();
    if (!before.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lines().forEach((line, i) => {
      const from = before.get(line.dataset.row!);
      if (from === undefined || from === line.offsetTop) return;
      // Rows on their way fade a little, so crossing lines of text never fight.
      line.animate(
        [{ transform: `translateY(${from - line.offsetTop}px)`, opacity: 1 }, { opacity: 0.35, offset: 0.35 }, { transform: "none", opacity: 1 }],
        { duration, delay: Math.min(i, 12) * 12, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)", fill: "backwards" },
      );
    });
  }, [sort, duration]);

  const choose = (next: ReadonlySet<string>) => {
    setChosen(next);
    onSelect?.(sorted.filter((row) => next.has(row.id)).map((row) => row.id));
  };
  /** Turns every row between two places on or off, on top of what was picked before. */
  const span = (from: number, to: number, on: boolean, base: ReadonlySet<string>) => {
    const next = new Set(base);
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      if (on) next.add(sorted[i].id);
      else next.delete(sorted[i].id);
    }
    choose(next);
  };
  React.useEffect(() => {
    const stop = () => (paint.current = null);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const show = (column: LedgerColumn, row: LedgerRow) => {
    if (column.render) return column.render(row);
    const value = row[column.key];
    if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">None</span>;
    if (column.type === "number") return new Intl.NumberFormat(locale, column.format).format(Number(value));
    if (column.type === "date") return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC", ...column.format }).format(new Date(String(value)));
    return String(value);
  };
  const biggest = (key: string) => Math.max(1e-9, ...rows.map((row) => Math.abs(Number(row[key]) || 0)));
  const last = columns.length - 1;
  // On a phone a row is two lines: name and last column on top, the rest under them.
  const place = (i: number) => cn("@max-xl/ledger:block @max-xl/ledger:p-0", i === 0 ? "@max-xl/ledger:min-w-0 @max-xl/ledger:flex-1" : i === last ? "@max-xl/ledger:order-1" : "@max-xl/ledger:order-3");

  return (
    <div className={cn("@container/ledger w-full", className)} {...props}>
      <table role="table" className="w-full border-collapse text-sm @max-xl/ledger:block">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="@max-xl/ledger:block">
          <tr role="row" className="border-b @max-xl/ledger:flex @max-xl/ledger:flex-wrap @max-xl/ledger:items-center @max-xl/ledger:gap-1 @max-xl/ledger:pb-2">
            {selectable && (
              <th role="columnheader" scope="col" className="w-11 p-0 @max-xl/ledger:-ml-3">
                <Tick
                  label="Pick every row"
                  checked={sorted.length > 0 && picked.length === sorted.length}
                  some={picked.length > 0}
                  onChange={() => choose(new Set(picked.length === sorted.length ? [] : sorted.map((row) => row.id)))}
                />
              </th>
            )}
            {columns.map((column, i) => {
              const on = sort?.key === column.key;
              const right = column.type === "number";
              return (
                <th key={column.key} role="columnheader" scope="col" aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined} className={cn("p-0 font-medium", right ? "text-right" : "text-left", i === 0 && selectable && "@xl/ledger:pl-1")}>
                  <button
                    type="button"
                    onClick={() => sortBy(column)}
                    className={cn(
                      "group/head inline-flex h-11 items-center gap-1 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @xl/ledger:px-3",
                      right && "@xl/ledger:flex-row-reverse",
                      "@max-xl/ledger:h-9 @max-xl/ledger:rounded-full @max-xl/ledger:border @max-xl/ledger:px-2.5 @max-xl/ledger:text-[0.8125rem]",
                      on ? "text-foreground @max-xl/ledger:border-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {column.label}
                    <ArrowDownIcon
                      size={15}
                      className={cn(
                        "transition-[rotate,opacity] duration-200 motion-reduce:transition-none",
                        on ? !sort.down && "rotate-180" : "opacity-0 group-hover/head:opacity-50 group-focus-visible/head:opacity-50 @max-xl/ledger:hidden",
                      )}
                    />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody ref={body} role="rowgroup" className="@max-xl/ledger:block">
          {sorted.length === 0 && (
            <tr role="row">
              <td role="cell" colSpan={columns.length + (selectable ? 1 : 0)} className="py-10 text-center text-muted-foreground">
                {empty}
              </td>
            </tr>
          )}
          {sorted.map((row, at) => {
            const on = chosen.has(row.id);
            return (
              <tr
                key={row.id}
                data-row={row.id}
                role="row"
                aria-selected={selectable ? on : undefined}
                onPointerEnter={() => {
                  const stroke = paint.current;
                  if (!stroke) return;
                  stroke.moved = true;
                  span(stroke.from, at, stroke.on, stroke.base);
                }}
                className={cn(
                  "border-b transition-colors duration-150 hover:bg-muted/50 aria-selected:bg-muted motion-reduce:transition-none",
                  "@max-xl/ledger:relative @max-xl/ledger:flex @max-xl/ledger:flex-wrap @max-xl/ledger:gap-x-4 @max-xl/ledger:gap-y-1 @max-xl/ledger:py-3 @max-xl/ledger:pr-2",
                  selectable && "@max-xl/ledger:pl-9",
                )}
              >
                {selectable && (
                  <td
                    role="cell"
                    className="w-11 p-0 @max-xl/ledger:absolute @max-xl/ledger:top-0.5 @max-xl/ledger:-left-3"
                    onPointerDown={(event) => {
                      if (event.pointerType !== "touch" && event.button === 0 && !event.shiftKey) paint.current = { from: at, on: !on, base: chosen, moved: false };
                    }}
                  >
                    <Tick
                      label={`Pick ${String(row[columns[0].key])}`}
                      checked={on}
                      onChange={(shift) => {
                        const from = shift && anchor.current !== null && anchor.current < sorted.length ? anchor.current : at;
                        anchor.current = at;
                        span(from, at, !on, chosen);
                      }}
                    />
                  </td>
                )}
                {columns.map((column, i) => (
                  <td key={column.key} role="cell" className={cn("h-13 px-3 py-2", column.type === "number" ? "text-right tabular-nums" : "text-left", i === 0 && "font-medium", i === 0 && selectable && "@xl/ledger:pl-4", place(i), i > 0 && i < last && "@max-xl/ledger:text-muted-foreground", "@max-xl/ledger:h-auto")}>
                    {column.type === "number" && i > 0 && i < last && <span className="hidden @max-xl/ledger:inline">{column.label} </span>}
                    {show(column, row)}
                    {column.bar && (
                      <span aria-hidden className="mt-1 ml-auto block h-0.5 rounded-full bg-foreground/70 @max-xl/ledger:hidden" style={{ width: `${(Math.abs(Number(row[column.key]) || 0) / biggest(column.key)) * 100}%` }} />
                    )}
                  </td>
                ))}
                {/* Pushes the smaller cells to a second line on a phone. */}
                <td role="presentation" aria-hidden className="hidden h-0 basis-full p-0 @max-xl/ledger:order-2 @max-xl/ledger:block" />
              </tr>
            );
          })}
        </tbody>
        {adds && sorted.length > 0 && (
          <tfoot role="rowgroup" className="@max-xl/ledger:block">
            <tr role="row" className="@max-xl/ledger:flex @max-xl/ledger:flex-wrap @max-xl/ledger:items-baseline @max-xl/ledger:gap-x-4 @max-xl/ledger:pt-4 @max-xl/ledger:pr-2">
              {selectable && <td role="cell" className="p-0 @max-xl/ledger:hidden" />}
              {columns.map((column, i) => {
                const values = counted.map((row) => Number(row[column.key]) || 0);
                const sum = values.reduce((a, b) => a + b, 0);
                if (i === 0)
                  return (
                    <th key={column.key} role="rowheader" scope="row" className={cn("px-3 pt-4 pb-1 text-left font-medium", selectable && "@xl/ledger:pl-4", place(i))}>
                      <span aria-live="polite">{picked.length ? `${picked.length} picked` : `All ${sorted.length}`}</span>
                    </th>
                  );
                return (
                  <td key={column.key} role="cell" className={cn("px-3 pt-4 pb-1 text-right font-semibold", place(i), i < last && "@max-xl/ledger:order-none", !column.total && "@max-xl/ledger:hidden")}>
                    {column.total && (
                      <>
                        {i < last && <span className="mr-1 font-normal text-muted-foreground @xl/ledger:hidden">{column.label}</span>}
                        <NumberRoll value={column.total === "sum" ? sum : sum / counted.length} locale={locale} format={column.format} duration={700} />
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function Tick({ label, checked, some = false, onChange }: { label: string; checked: boolean; some?: boolean; onChange: (shift: boolean) => void }) {
  const shift = React.useRef(false);
  const mixed = some && !checked;
  return (
    <label className="relative grid size-11 cursor-pointer place-items-center select-none">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        ref={(node) => {
          if (node) node.indeterminate = mixed;
        }}
        onClick={(event) => (shift.current = event.shiftKey)}
        onChange={() => onChange(shift.current)}
        className="peer size-5 cursor-pointer appearance-none rounded-[5px] border border-foreground/35 outline-none transition-colors duration-150 checked:border-primary checked:bg-primary indeterminate:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
      />
      <CheckIcon size={14} className="pointer-events-none absolute scale-50 text-primary-foreground opacity-0 transition-[scale,opacity] duration-150 peer-checked:scale-100 peer-checked:opacity-100 motion-reduce:transition-none" />
      <span className="pointer-events-none absolute h-0.5 w-2.5 scale-x-0 rounded-full bg-foreground transition-[scale] duration-150 peer-indeterminate:scale-x-100 motion-reduce:transition-none" />
    </label>
  );
}
