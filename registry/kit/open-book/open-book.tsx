"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, Copy2Icon, MagnifierIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

type Key = string | number;
type Path = Key[];

export interface OpenBookProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Anything that could have come out of JSON.parse. */
  data: unknown;
  /** What the whole of it is called. Paths start from here. */
  name?: string;
  /** How many levels are open to begin with. */
  depth?: number;
  /** Lists of things that look alike start out as a table. */
  tables?: boolean;
  /** Called with whatever gets pointed at. */
  onPick?: (path: Path, value: unknown) => void;
}

/** Longer lists come in stretches of this many. */
const STRETCH = 100;
/** The height of one line, which is also how far apart the open branches stack up at the top. */
const LINE = 28;

type Branch = Record<string, unknown> | unknown[];
const isBranch = (value: unknown): value is Branch => typeof value === "object" && value !== null;
const inside = (value: Branch): [Key, unknown][] => (Array.isArray(value) ? value.map((one, i) => [i, one]) : Object.entries(value));
const idOf = (path: Path) => JSON.stringify(path);
/** One step of a path, the way you would type it. */
const step = (key: Key) => (typeof key === "number" ? `[${key}]` : /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`);
const count = (many: number, what: string) => `${many.toLocaleString("en")} ${what}${many === 1 ? "" : "s"}`;
const at = (data: unknown, path: Path) => path.reduce<unknown>((value, key) => (isBranch(value) ? (value as Record<Key, unknown>)[key] : undefined), data);
const plain = (value: unknown) => (typeof value === "string" ? value : value === undefined ? "undefined" : JSON.stringify(value));

/** The columns of a list, if everything in it has about the same shape. */
function columnsOf(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length < 2 || !value.every((one) => isBranch(one) && !Array.isArray(one))) return null;
  const often = new Map<string, number>();
  for (const one of value) for (const key of Object.keys(one)) often.set(key, (often.get(key) ?? 0) + 1);
  const shared = [...often.values()].filter((many) => many > value.length / 2).length;
  return often.size && shared >= often.size * 0.6 ? [...often.keys()] : null;
}

/** Says in one line what is in a closed branch. */
function gist(value: unknown, room = 80): string {
  if (!isBranch(value)) return typeof value === "string" ? JSON.stringify(value.length > 28 ? `${value.slice(0, 27)}…` : value) : plain(value);
  const columns = columnsOf(value);
  if (columns) return `${(value as unknown[]).length} × { ${columns.join(", ")} }`;
  const [from, to] = Array.isArray(value) ? "[]" : "{}";
  let line = "";
  for (const [key, one] of inside(value)) {
    const next = (Array.isArray(value) ? "" : `${key}: `) + (isBranch(one) ? (Array.isArray(one) ? `[${one.length}]` : "{…}") : gist(one));
    if (line.length + next.length > room) return `${from} ${line}${line && ", "}… ${to}`;
    line += (line && ", ") + next;
  }
  return line ? `${from} ${line} ${to}` : from + to;
}

/** What something is, for whoever points at it. */
function meaning(value: unknown): string {
  if (Array.isArray(value)) return `List, ${count(value.length, "item")}`;
  if (isBranch(value)) return `Object, ${count(Object.keys(value).length, "key")}`;
  if (typeof value === "string") {
    const [, day, time] = /^(\d{4}-\d\d-\d\d)([T ]\d\d:\d\d.*)?$/.exec(value) ?? [];
    if (!day || Number.isNaN(Date.parse(value))) return `Text, ${count(value.length, "character")}`;
    const date = new Date(value).toLocaleString("en", { weekday: "short", month: "short", day: "numeric", year: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : { timeZone: "UTC" }) });
    return `Date, ${date}${time ? " where you are" : ""}`;
  }
  return value === null ? "Null, nothing here on purpose" : value === undefined ? "Not there" : typeof value === "number" ? "Number" : "True or false";
}

/** Everything that some words are in, from top to bottom. */
function search(data: unknown, words: string) {
  const found: Path[] = [];
  const look = (value: unknown, path: Path) => {
    if (found.length >= 999) return;
    const key = path.at(-1);
    if ((typeof key === "string" && key.toLowerCase().includes(words)) || (!isBranch(value) && plain(value).toLowerCase().includes(words))) found.push(path);
    if (isBranch(value)) for (const [next, one] of inside(value)) look(one, [...path, next]);
  };
  if (words) look(data, []);
  return found;
}

const alphabet = new Intl.Collator("en", { numeric: true });
/** The things of a list in another order: numbers by size, the rest by the alphabet, and what is missing at the end either way. */
function sorted(list: Record<string, unknown>[], order: Order) {
  const lines = list.map((one, i) => ({ one, i }));
  if (!order) return lines;
  const { column, down } = order;
  const missing = (one: Record<string, unknown>) => Number(one[column] === null || one[column] === undefined);
  return lines.sort(({ one: a }, { one: b }) => {
    const [x, y] = [a[column], b[column]];
    const by = typeof x === "number" && typeof y === "number" ? x - y : alphabet.compare(plain(x), plain(y));
    return missing(a) - missing(b) || (down ? -by : by);
  });
}

/** Marks the part of a text that was searched for. */
function Marked({ text, words }: { text: string; words: string }) {
  const from = words ? text.toLowerCase().indexOf(words) : -1;
  if (from < 0) return text;
  return (
    <>
      {text.slice(0, from)}
      <mark className="rounded-[3px] bg-yellow-200 text-black dark:bg-yellow-300">{text.slice(from, from + words.length)}</mark>
      {text.slice(from + words.length)}
    </>
  );
}

const COLORS: Record<string, string> = {
  string: "text-emerald-700 dark:text-emerald-400",
  number: "text-sky-700 dark:text-sky-400",
  boolean: "text-amber-700 dark:text-amber-400",
};

function Leaf({ value, words, quotes }: { value: unknown; words: string; quotes?: boolean }) {
  const text = typeof value === "string";
  const quote = quotes && text ? <span className="opacity-50">&quot;</span> : null;
  return (
    <span className={COLORS[typeof value] ?? "text-muted-foreground"}>
      {text && /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) && <span aria-hidden className="mr-1.5 inline-block size-3 translate-y-px rounded-[3px] ring-1 ring-foreground/15 ring-inset" style={{ background: value }} />}
      {quote}
      <Marked text={plain(value)} words={words} />
      {quote}
    </span>
  );
}

interface Row {
  id: string;
  path: Path;
  label: Key;
  value: unknown;
  level: number;
  nth: number;
  of: number;
  /** A stretch of a long list, not a thing of its own. */
  stretch?: boolean;
  branch: boolean;
  open: boolean;
  columns: string[] | null;
  table: boolean;
  rows: Row[];
}
type Order = { column: string; down: boolean } | undefined;

interface Shared {
  words: string;
  /** The one that Tab goes to. */
  current: string;
  picked: string;
  /** How many matches there are in each branch. */
  hits: Map<string, number>;
  orders: Record<string, Order>;
  pick: (path: Path, row: string) => void;
  turn: (id: string, open: boolean) => void;
  lay: (id: string, table: boolean) => void;
  sort: (id: string, order: Order) => void;
}

const small = "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap text-foreground/75 transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-40";

function Table({ row, book }: { row: Row; book: Shared }) {
  const { id, path, columns } = row;
  const value = row.value as Record<string, unknown>[];
  const order = book.orders[id];
  const lines = React.useMemo(() => sorted(value, order), [value, order]);

  const keys = (event: React.KeyboardEvent<HTMLTableElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>("td, th");
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
    if (!cell || (!x && !y && event.key !== "Escape")) return;
    event.preventDefault();
    event.stopPropagation();
    const line = (cell.parentElement as HTMLTableRowElement).rowIndex + y;
    const to = event.currentTarget.rows[line]?.cells[cell.cellIndex + x];
    if (event.key === "Escape" || line < 0 || cell.cellIndex + x < 1) return event.currentTarget.closest<HTMLElement>("[role=treeitem]")?.focus();
    const node = to?.querySelector("button") ?? to;
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div className="my-1 max-w-[calc(100%-var(--in)-0.75rem)] overflow-x-auto overscroll-x-contain rounded-lg border" style={{ marginLeft: "var(--in)", width: "fit-content" }}>
      <table role="grid" aria-label={String(row.label)} className="border-separate border-spacing-0 text-left leading-7" onKeyDown={keys}>
        <thead className="bg-muted">
          <tr>
            <th className="sticky left-0 z-1 bg-muted px-3 font-normal text-foreground/70">#</th>
            {columns!.map((column) => {
              const mine = order?.column === column ? order : undefined;
              return (
                <th key={column} aria-sort={mine && (mine.down ? "descending" : "ascending")} className="p-0 font-medium">
                  <button
                    type="button"
                    tabIndex={book.current === id ? 0 : -1}
                    className={cn("flex w-full cursor-pointer items-center gap-1 px-3 whitespace-nowrap outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", typeof value[0][column] === "number" && "flex-row-reverse")}
                    onClick={() => book.sort(id, !mine ? { column, down: false } : mine.down ? undefined : { column, down: true })}
                  >
                    <span>
                      <Marked text={column} words={book.words} />
                    </span>
                    <ChevronUpIcon aria-hidden className={cn("size-3 shrink-0 transition-[opacity,rotate] motion-reduce:transition-none", !mine && "opacity-0", mine?.down && "rotate-180")} />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {lines.slice(0, STRETCH).map(({ one, i }) => (
            <tr key={i} className="group/line">
              <td className="sticky left-0 z-1 border-t bg-card px-3 text-muted-foreground tabular-nums">{i}</td>
              {columns!.map((column) => {
                const spot = idOf([...path, i, column]);
                const picked = book.picked.startsWith(spot.slice(0, -1));
                return (
                  <td
                    key={column}
                    data-id={spot}
                    tabIndex={-1}
                    aria-selected={picked}
                    className={cn("max-w-80 cursor-pointer scroll-mx-14 truncate border-t px-3 transition-colors duration-100 outline-none group-hover/line:bg-accent/50", picked && "bg-accent inset-ring-2 inset-ring-ring", typeof one[column] === "number" && "text-right tabular-nums")}
                    onFocus={() => book.pick([...path, i, column], id)}
                  >
                    {!(column in one) ? <span className="sr-only">Not there</span> : isBranch(one[column]) ? <span className="text-muted-foreground">{gist(one[column], 24)}</span> : <Leaf value={one[column]} words={book.words} />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {value.length > STRETCH && <p className="sticky left-0 w-fit border-t px-3 font-sans text-xs leading-7 text-muted-foreground">{`The first ${STRETCH} of ${count(value.length, "item")}. Show it as a list for the rest.`}</p>}
    </div>
  );
}

function Line({ row, book }: { row: Row; book: Shared }) {
  const { id, path, label, value, level, branch, open, columns, table, stretch } = row;
  const here = book.current === id;
  const hits = branch && !open ? book.hits.get(id) : undefined;
  const link = typeof value === "string" && /^https?:\/\/\S+$/.test(value);
  const leaf = <Leaf value={value} words={book.words} quotes />;
  return (
    <div
      data-id={id}
      role="treeitem"
      aria-level={level}
      aria-posinset={row.nth}
      aria-setsize={row.of}
      aria-expanded={branch ? open : undefined}
      aria-selected={here}
      tabIndex={here ? 0 : -1}
      style={{ scrollMarginTop: Math.min(level - 1, 4) * LINE + 8 }}
      className="scroll-mb-3 outline-none focus-visible:*:data-line:*:bg-accent focus-visible:*:data-line:*:inset-ring-2 focus-visible:*:data-line:*:inset-ring-ring"
    >
      {/* An open branch stays in sight at the top for as long as you are reading in it. */}
      <div
        data-line=""
        className={cn("bg-card", open && level < 5 && "sticky [container-type:scroll-state]")}
        style={open && level < 5 ? { top: (level - 1) * LINE, zIndex: 9 - level } : undefined}
      >
        <div
          className={cn(
            "relative flex min-h-7 items-start pr-3 transition-colors duration-100 hover:bg-accent/60",
            "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b after:border-border after:opacity-0 after:transition-opacity [@container_scroll-state(stuck:top)]:after:opacity-100",
            branch && "cursor-pointer",
            book.picked === id && !stretch && "bg-accent hover:bg-accent",
          )}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("button, a")) return;
            book.pick(path, id);
            if (branch && getSelection()?.isCollapsed !== false) book.turn(id, !open);
          }}
        >
          {Array.from({ length: level - 1 }, (_, i) => (
            <span key={i} aria-hidden className="ml-[13px] w-[7px] shrink-0 self-stretch border-l @md:ml-3.5 @md:w-2.5" />
          ))}
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center">
            {branch && <ChevronRightIcon className={cn("size-3.5 text-foreground/60 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-90")} />}
          </span>
          <span className={cn("shrink-0 py-1 whitespace-pre", typeof label === "number" && "text-muted-foreground")}>
            {stretch ? `${label} to ${(label as number) + (value as unknown[]).length - 1}` : <Marked text={String(label)} words={typeof label === "string" ? book.words : ""} />}
            <span className="text-muted-foreground">: </span>
          </span>
          {isBranch(value) ? (
            <span className={cn("truncate py-1 whitespace-pre text-muted-foreground", !open && "min-w-24 flex-1")}>{open ? Array.isArray(value) && count(value.length, "item") : gist(value)}</span>
          ) : (
            <span className={cn("min-w-32 flex-1 py-1 [overflow-wrap:anywhere] whitespace-pre-wrap", book.picked !== id && "line-clamp-3")}>
              {link ? (
                <a href={value} target="_blank" rel="noreferrer" tabIndex={here ? 0 : -1} className="rounded-xs underline decoration-emerald-700/40 underline-offset-4 outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-ring dark:decoration-emerald-400/40">
                  {leaf}
                </a>
              ) : (
                leaf
              )}
            </span>
          )}
          {hits && <span className="my-1 ml-2 shrink-0 rounded-full bg-yellow-200 px-2 font-sans text-xs leading-5 text-black dark:bg-yellow-300">{`${hits} in here`}</span>}
          {columns && open && (
            <button type="button" tabIndex={here ? 0 : -1} className={cn(small, "my-0.5 ml-2 h-6 bg-muted font-sans hover:bg-foreground hover:text-background")} onClick={() => book.lay(id, !table)}>
              {table ? "Show as a list" : "Show as a table"}
            </button>
          )}
        </div>
      </div>
      {open && table && (
        <div className="[--in:calc(var(--deep)*20px+0.5rem)] @md:[--in:calc(var(--deep)*24px+0.25rem)]" style={{ "--deep": level } as React.CSSProperties}>
          <Table row={row} book={book} />
        </div>
      )}
      {row.rows.length > 0 && (
        <div role="group">
          {row.rows.map((one) => (
            <Line key={one.id} row={one} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}

/** JSON as something to read: a tree that keeps its place, with tables where a table says more. */
export function OpenBook({ data, name = "data", depth = 2, tables = true, onPick, className, ...props }: OpenBookProps) {
  const [turned, setTurned] = React.useState<Record<string, boolean>>({});
  const [laid, setLaid] = React.useState<Record<string, boolean>>({});
  const [orders, setOrders] = React.useState<Record<string, Order>>({});
  const [current, setCurrent] = React.useState("[]");
  const [picked, setPicked] = React.useState<Path>([]);
  const [field, setField] = React.useState("");
  const [copied, setCopied] = React.useState<"path" | "value" | null>(null);
  const page = React.useRef<HTMLDivElement>(null);
  const go = React.useRef<{ id: string; focus?: boolean } | null>(null);
  const words = React.useDeferredValue(field.trim().toLowerCase());

  const rows = React.useMemo(() => {
    const all: Row[] = [];
    const grow = (spot: Omit<Row, "branch" | "open" | "columns" | "table" | "rows">): Row => {
      const { value, id, path, level, stretch } = spot;
      const branch = isBranch(value) && inside(value).length > 0;
      const columns = stretch ? null : columnsOf(value);
      const row: Row = { ...spot, branch, columns, open: branch && (turned[id] ?? (level <= depth && !stretch)), table: Boolean(columns && (laid[id] ?? tables)), rows: [] };
      all.push(row);
      if (!row.open || row.table) return row;
      if (Array.isArray(value) && !stretch && value.length > STRETCH) {
        const many = Math.ceil(value.length / STRETCH);
        row.rows = Array.from({ length: many }, (_, i) => grow({ id: `${id}/${i}`, path, label: i * STRETCH, value: value.slice(i * STRETCH, (i + 1) * STRETCH), level: level + 1, nth: i + 1, of: many, stretch: true }));
      } else {
        const list = inside(value as Branch);
        const from = stretch ? (spot.label as number) : 0;
        row.rows = list.map(([key, one], i) => {
          const label = typeof key === "number" ? key + from : key;
          return grow({ id: idOf([...path, label]), path: [...path, label], label, value: one, level: level + 1, nth: i + 1, of: list.length });
        });
      }
      return row;
    };
    grow({ id: "[]", path: [], label: name, value: data, level: 1, nth: 1, of: 1 });
    return all;
  }, [data, name, depth, tables, turned, laid]);

  const found = React.useMemo(() => search(data, words), [data, words]);
  const hits = React.useMemo(() => {
    const many = new Map<string, number>();
    for (const path of found)
      for (let i = 0; i < path.length; i++) {
        const id = idOf(path.slice(0, i));
        for (const one of typeof path[i] === "number" ? [id, `${id}/${Math.floor(+path[i] / STRETCH)}`] : [id]) many.set(one, (many.get(one) ?? 0) + 1);
      }
    return many;
  }, [found]);
  const pickedId = idOf(picked);
  const nth = found.findIndex((path) => idOf(path) === pickedId);
  const here = at(data, picked);
  const typed = name + picked.map(step).join("");

  const pick = (path: Path, row: string) => {
    if (idOf(path) !== pickedId) onPick?.(path, at(data, path));
    setPicked(path);
    setCurrent(row);
    setCopied(null);
  };
  /** Opens everything on the way to something, and goes there. */
  const visit = (path: Path) => {
    const open: Record<string, boolean> = {};
    let [row, to] = ["[]", idOf(path)];
    for (let i = 0; i < path.length; i++) {
      const id = idOf(path.slice(0, i));
      const value = at(data, path.slice(0, i));
      open[id] = true;
      if (Array.isArray(value) && value.length > STRETCH) open[`${id}/${Math.floor(+path[i] / STRETCH)}`] = true;
      if (columnsOf(value) && (laid[id] ?? tables)) {
        if (+path[i] < STRETCH && (!orders[id] || (value as unknown[]).length <= STRETCH)) {
          [row, to] = [id, idOf(path.slice(0, i + 2))];
          break;
        }
        // The table only has the first of them, so this one is easier to find in the list.
        setLaid((now) => ({ ...now, [id]: false }));
      }
      row = idOf(path.slice(0, i + 1));
    }
    setTurned((now) => ({ ...now, ...open }));
    pick(path, row);
    go.current = { id: to };
  };
  const next = (by: number) => {
    const now = field.trim().toLowerCase();
    const list = now === words ? found : search(data, now);
    const from = list.findIndex((path) => idOf(path) === pickedId);
    if (list.length) visit(list[from < 0 ? (by > 0 ? 0 : list.length - 1) : (from + by + list.length) % list.length]);
  };
  React.useLayoutEffect(() => {
    if (!go.current || !page.current) return;
    const { id, focus } = go.current;
    go.current = null;
    const node = page.current.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    if (focus) node?.focus({ preventScroll: true });
    // A whole branch may be taller than the page: its first line is what has to be in sight.
    (node?.querySelector("[role=group], table") ? node.querySelector("[data-line]") : node)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  const all = (open: boolean) => {
    const next: Record<string, boolean> = {};
    let many = 0;
    const turn = (value: unknown, path: Path) => {
      // Opening everything in a very large file would only make it slow to look at.
      if (!isBranch(value) || many > 1500) return;
      const id = idOf(path);
      next[id] = open || !path.length;
      if (columnsOf(value) && (laid[id] ?? tables)) return;
      many += inside(value).length;
      for (const [key, one] of inside(value)) turn(one, [...path, key]);
    };
    turn(data, []);
    setTurned(next);
    setCurrent("[]");
    setPicked([]);
    page.current?.scrollTo({ top: 0, left: 0 });
  };

  const keys = (event: React.KeyboardEvent) => {
    const i = rows.findIndex((row) => row.id === current);
    const row = rows[i];
    if (!row || (event.target as HTMLElement).role !== "treeitem" || event.metaKey || event.ctrlKey || event.altKey) return;
    const to = (one: Row | undefined) => {
      if (!one) return;
      go.current = { id: one.id, focus: true };
      pick(one.path, one.id);
    };
    const turn = (open: boolean) => setTurned((now) => ({ ...now, [row.id]: open }));
    if (event.key === "ArrowDown") to(rows[i + 1]);
    else if (event.key === "ArrowUp") to(rows[i - 1]);
    else if (event.key === "Home") to(rows[0]);
    else if (event.key === "End") to(rows.at(-1));
    else if (event.key === "ArrowRight" && row.branch) {
      if (!row.open) turn(true);
      else if (row.table) (event.target as HTMLElement).querySelector<HTMLElement>("td[data-id]")?.focus();
      else to(row.rows[0]);
    } else if (event.key === "ArrowLeft") {
      if (row.open) turn(false);
      else to(rows.slice(0, i).findLast((one) => one.level < row.level));
    } else if ((event.key === "Enter" || event.key === " ") && row.branch) turn(!row.open);
    else if (/^\S$/.test(event.key)) to([...rows.slice(i + 1), ...rows.slice(0, i)].find((one) => String(one.label).toLowerCase().startsWith(event.key.toLowerCase())));
    else return;
    event.preventDefault();
  };

  const copy = async (what: "path" | "value") => {
    await navigator.clipboard.writeText(what === "path" ? typed : isBranch(here) ? JSON.stringify(here, null, 2) : plain(here));
    setCopied(what);
  };
  React.useEffect(() => {
    if (!copied) return;
    const wait = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(wait);
  }, [copied]);

  const book: Shared = {
    words,
    current,
    picked: pickedId,
    hits,
    orders,
    pick,
    turn: (id, open) => setTurned((now) => ({ ...now, [id]: open })),
    lay: (id, table) => setLaid((now) => ({ ...now, [id]: table })),
    sort: (id, order) => setOrders((now) => ({ ...now, [id]: order })),
  };
  return (
    <div className={cn("@container flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)} {...props}>
      <div className="flex items-center gap-1 border-b p-2">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md bg-muted px-2.5 focus-within:ring-[3px] focus-within:ring-ring/50">
          <MagnifierIcon aria-hidden className="size-4 shrink-0 text-foreground/60" />
          <input
            value={field}
            aria-label={`Search ${name}`}
            placeholder="Search"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-foreground/70 sm:text-sm"
            onChange={(event) => setField(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") next(event.shiftKey ? -1 : 1);
              else if (event.key === "Escape" && field) setField("");
              else return;
              event.preventDefault();
            }}
          />
          <span role="status" className="text-xs whitespace-nowrap text-foreground/70 tabular-nums">
            {words && (found.length ? (nth < 0 ? `${found.length} found` : `${nth + 1} of ${found.length}`) : "Not in here")}
          </span>
        </label>
        {words && (
          <>
            <button type="button" aria-label="Previous match" aria-disabled={!found.length} className={cn(small, "w-8 justify-center px-0")} onClick={() => next(-1)}>
              <ChevronUpIcon aria-hidden className="size-4" />
            </button>
            <button type="button" aria-label="Next match" aria-disabled={!found.length} className={cn(small, "w-8 justify-center px-0")} onClick={() => next(1)}>
              <ChevronDownIcon aria-hidden className="size-4" />
            </button>
          </>
        )}
        <button type="button" className={cn(small, words && "@max-md:hidden")} onClick={() => all(true)}>
          Open all
        </button>
        <button type="button" className={cn(small, words && "@max-md:hidden")} onClick={() => all(false)}>
          Close all
        </button>
      </div>

      <div ref={page} role="tree" aria-label={name} onKeyDown={keys} className="isolate min-h-0 flex-1 overflow-auto overscroll-contain pb-2 font-mono text-[13px] leading-5">
        <Line row={rows[0]} book={book} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t bg-muted/40 py-1.5 pr-2 pl-3.5 @md:py-2">
        {/* The end of a path says the most, so that is the part in sight when there is no room for all of it. */}
        <p
          className="col-span-2 overflow-x-auto py-0.5 text-left font-mono text-[13px] leading-5 whitespace-nowrap [direction:rtl] [scrollbar-width:none] @md:col-span-1 @md:py-0"
          style={{ maskImage: `linear-gradient(to right, transparent, #000 clamp(0px, calc((${typed.length}ch - 100%) * 9), 1.5rem))` }}
        >
          <bdi dir="ltr">
            {[name, ...picked.map(step)].map((text, i) =>
              i === picked.length ? (
                <span key={i}>{text}</span>
              ) : (
                <button key={i} type="button" aria-label={`Go to ${name}${picked.slice(0, i).map(step).join("")}`} className="cursor-pointer rounded-xs text-foreground/70 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={() => visit(picked.slice(0, i))}>
                  {text}
                </button>
              ),
            )}
          </bdi>
        </p>
        <p suppressHydrationWarning className="truncate text-xs text-foreground/70 @md:row-start-2">
          {meaning(here)}
        </p>
        <div className="flex items-center gap-1 @md:row-span-2 @md:row-start-1">
          {(["path", "value"] as const).map((what) => (
            <button key={what} type="button" className={small} onClick={() => copy(what)}>
              {copied === what ? <CheckIcon aria-hidden className="size-3.5" /> : <Copy2Icon aria-hidden className="size-3.5" />}
              {copied === what ? "Copied" : `Copy ${what}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
