"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { CheckIcon, ChevronDownIcon, TriangleWarningIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export type FillDownValue = string | number | boolean | null | undefined;
export type FillDownRow = { [key: string]: FillDownValue };

export interface FillDownColumn {
  /** Name of the field in each row. */
  key: string;
  label: string;
  /** Dates are strings such as "2026-05-14". Default is "text". */
  type?: "text" | "number" | "date" | "choice" | "check";
  /** What can be picked, for "choice". */
  options?: string[];
  /** Intl.NumberFormat or Intl.DateTimeFormat options, by type. */
  format?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions;
  /** Least width, in pixels. Columns share what is left over. */
  width?: number;
  /** Works the value out from the rest of the row. Nobody can type here. */
  from?: (row: FillDownRow) => FillDownValue;
  /** Says what is wrong with a value, if anything is. */
  wrong?: (value: FillDownValue, row: FillDownRow) => string | undefined;
}

export interface FillDownProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The first column stays in view on a narrow screen. */
  columns: FillDownColumn[];
  rows?: FillDownRow[];
  defaultRows?: FillDownRow[];
  onRowsChange?: (rows: FillDownRow[]) => void;
  /** What the table holds, for screen readers. */
  caption: string;
  /** The rows as they were last saved. Cells that differ from it get a mark. */
  saved?: FillDownRow[];
  /** Lets people add rows at the end, by typing or pasting there. */
  growing?: boolean;
  /** Cells picked to begin with: a row and a column, and the row and column it runs to. */
  defaultPicked?: [row: number, column: number, toRow: number, toColumn: number];
  /** Height of a row, in pixels. */
  rowHeight?: number;
  /** Any BCP 47 language tag, for numbers, dates and the names of days and months. */
  locale?: string;
}

type Edit = [row: number, column: number, value: FillDownValue];
/** The cell in charge comes first, the one the block runs to comes second. */
type Block = [row: number, column: number, toRow: number, toColumn: number];
type Reach = { row: number; column: number; copy: boolean };
type Moment = { rows: FillDownRow[]; picked: Block };

const WIDTHS = { text: 176, number: 104, date: 128, choice: 128, check: 88 };
const [HEAD, SIDE] = [40, 48];
const ISO = /^(\d{4})-(\d\d)-(\d\d)$/;
const DAY = 864e5;
const between = (n: number, from: number, to: number) => Math.min(Math.max(n, from), Math.max(from, to));
const isEmpty = (value: FillDownValue) => value === null || value === undefined || value === "";
/** An unticked box and one nobody has touched are the same thing. */
const isSame = (a: FillDownValue, b: FillDownValue) => a === b || ((isEmpty(a) || a === false) && (isEmpty(b) || b === false));
const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10);
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const listOf = <T,>(from: number, to: number, make: (n: number) => T) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => make(from + i));

/** Reads a number the way people write one, and sums as well: "$1,200", "12*4", "=(3+4)/2". */
function numberFrom(text: string, locale: string) {
  const [point, comma] = (0.5).toLocaleString(locale).includes(",") ? [",", "."] : [".", ","];
  const bare = text.replace(/^=|[\s\p{Sc}]/gu, "").replaceAll(comma, "").replaceAll(point, ".").replaceAll("×", "*").replaceAll("÷", "/");
  // Accountants put a loss in brackets.
  const plain = bare.replace(/^\(([\d.]+)\)$/, "-$1");
  const parts = plain.match(/(\d+\.?\d*|\.\d+)%?|[-+*/()]/g);
  if (parts?.join("") !== plain) return;
  let at = 0;
  const one = (): number => {
    const part = parts[at++];
    if (part === "-") return -one();
    if (part === "(") {
      const inside = sum();
      return parts[at++] === ")" ? inside : NaN;
    }
    return part?.endsWith("%") ? Number(part.slice(0, -1)) / 100 : Number(part);
  };
  const product = () => {
    let n = one();
    while (parts[at] === "*" || parts[at] === "/") n = parts[at++] === "*" ? n * one() : n / one();
    return n;
  };
  const sum = () => {
    let n = product();
    while (parts[at] === "+" || parts[at] === "-") n = parts[at++] === "+" ? n + product() : n - product();
    return n;
  };
  const n = sum();
  if (at === parts.length && Number.isFinite(n)) return Number(n.toPrecision(12));
}

const namesOf = (kind: "month" | "weekday", length: "long" | "short", locale: string) =>
  listOf(0, kind === "month" ? 11 : 6, (i) => new Date(kind === "month" ? Date.UTC(2024, i) : Date.UTC(2024, 0, i + 1)).toLocaleDateString(locale, { [kind]: length, timeZone: "UTC" }));

/** "2027-04-03", "Apr 3", "3 April 2027" and "4/3" all come out as "2027-04-03". Without a year, it is this one. */
function dayFrom(text: string, locale: string) {
  const numbers = text.match(/\d+/g)?.map(Number) ?? [];
  const words = text.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  const months = namesOf("month", "long", locale).flatMap((name, i) => (words.some((word) => name.toLowerCase().startsWith(word.slice(0, 3))) ? [i + 1] : []));
  // Which number is the month depends on where you live.
  const order = ISO.test(text) ? ["year", "month", "day"] : new Intl.DateTimeFormat(locale).formatToParts().map(({ type }) => type).filter((type) => type === "month" || type === "day" || (type === "year" && numbers.length > 2));
  let [year, month, day] = ["year", "month", "day"].map((part): number | undefined => numbers[(order as string[]).indexOf(part)]);
  if (months.length === 1) [month, day, year] = [months[0], ...numbers];
  year ??= new Date().getFullYear();
  if (year < 100) year += 2000;
  const time = Date.UTC(year, (month ?? 0) - 1, day);
  if (month && new Date(time).getUTCDate() === day && new Date(time).getUTCMonth() === month - 1) return isoOf(time);
}

/** Where a run of values is going: what comes `n` places after its first. A run that goes nowhere repeats. */
function seriesOf(run: FillDownValue[], locale: string, copy = false): (n: number) => FillDownValue {
  const round = (n: number, size: number) => ((n % size) + size) % size;
  /** How far it is from each one to the next, if that is always the same. */
  const stepOf = (all: number[], alone: number) => {
    const step = all.length > 1 ? all[1] - all[0] : alone;
    return all.every((n, i) => Math.abs(n - all[0] - i * step) < 1e-9) ? step : 0;
  };
  const again = (n: number) => run[round(n, run.length)];
  if (copy) return again;
  if (run.every((value) => typeof value === "number")) {
    const step = stepOf(run, 0);
    return step ? (n) => Number((run[0] + n * step).toPrecision(12)) : again;
  }
  const words = run.map(String);
  const dates = words.map((word) => word.match(ISO)?.slice(1).map(Number) ?? []);
  if (dates.every((date) => date.length)) {
    const [[year, month, day]] = dates;
    // From the first of one month to the first of the next is a month, not 31 days.
    const months = run.length > 1 && dates.every((date) => date[2] === day) ? stepOf(dates.map((date) => date[0] * 12 + date[1]), 0) : 0;
    if (months)
      return (n) => {
        const last = new Date(Date.UTC(year, month + n * months, 0)).getUTCDate();
        return isoOf(Date.UTC(year, month - 1 + n * months, Math.min(day, last)));
      };
    const days = stepOf(words.map((word) => Date.parse(word) / DAY), 1);
    return days ? (n) => isoOf(Date.parse(words[0]) + n * days * DAY) : again;
  }
  for (const kind of ["weekday", "month"] as const)
    for (const length of ["long", "short"] as const) {
      const names = namesOf(kind, length, locale);
      const places = words.map((word) => names.findIndex((name) => name.toLowerCase() === word.trim().toLowerCase()));
      const steps = places.slice(1).map((place, i) => round(place - places[i], names.length));
      if (!places.includes(-1) && steps.every((step) => step && step === steps[0])) return (n) => names[round(places[0] + n * (steps[0] ?? 1), names.length)];
    }
  // "Week 1" is followed by "Week 2", and Q4 by Q1.
  const parts = words.map((word) => word.match(/^(.*?)(\d+)(\D*)$/));
  if (typeof run[0] === "string" && parts.every((part) => part && part[1] === parts[0]![1] && part[3] === parts[0]![3])) {
    const [, before, first, after] = parts[0]!;
    const step = stepOf(parts.map((part) => Number(part![2])), 1);
    const quarters = /^q(tr|uarter)?\W?$/i.test(before);
    const count = (n: number) => (quarters ? round(Number(first) - 1 + n * step, 4) + 1 : Math.abs(Number(first) + n * step));
    if (step) return (n) => before + String(count(n)).padStart(first.startsWith("0") ? first.length : 0, "0") + after;
  }
  return again;
}

/** What a spreadsheet puts on the clipboard: tabs between cells, lines between rows, quotes around a cell that holds either. */
function cellsFrom(text: string) {
  const rows = [[""]];
  const all = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  let quoted = false;
  for (let i = 0; i < all.length; i++) {
    const [letter, row] = [all[i], rows.at(-1)!];
    if (letter === '"' && (quoted || !row.at(-1))) {
      if (quoted && all[i + 1] === '"') row[row.length - 1] += all[i++];
      else quoted = !quoted;
    } else if (!quoted && letter === "\t") row.push("");
    else if (!quoted && letter === "\n") rows.push([""]);
    else row[row.length - 1] += letter;
  }
  return rows;
}

/** The line around a block of cells, drawn a piece at a time by the cells along its edge. */
function edgesOf(r: number, c: number, { top, bottom, left, right }: { top: number; bottom: number; left: number; right: number }) {
  const sides = [r === top && "0 2px", r === bottom && "0 -2px", c === left && "2px 0", c === right && "-2px 0"];
  return sides.flatMap((side) => (side ? [`inset ${side} var(--line)`] : [])).join();
}

/** A table to fill in the way a spreadsheet is: type over a cell, drag the corner to carry a series on, paste from Excel. */
export function FillDown({
  columns,
  rows: given,
  defaultRows,
  onRowsChange,
  caption,
  saved,
  growing = true,
  defaultPicked = [0, 0, 0, 0],
  rowHeight = 40,
  locale = "en-US",
  className,
  ref,
  ...props
}: FillDownProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const pane = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLInputElement | HTMLButtonElement>(null);
  const id = React.useId();
  const [own, setOwn] = React.useState(defaultRows ?? []);
  const rows = given ?? own;
  const [picked, setPicked] = React.useState<Block>(defaultPicked);
  /** What is being typed, or null while nobody types. */
  const [draft, setDraft] = React.useState<string | null>(null);
  const [option, setOption] = React.useState(-1);
  /** Where the corner has been dragged to. */
  const [reach, setReach] = React.useState<Reach | null>(null);
  /** What is doing the dragging: a mouse, a pen or a finger. */
  const [held, setHeld] = React.useState("");
  const [view, setView] = React.useState({ first: 0, many: 14 });
  const [said, setSaid] = React.useState("");
  const past = React.useRef<Moment[]>([]);
  const future = React.useRef<Moment[]>([]);
  /** What the next picture has to bring along: the focus alone, or the scroll as well. */
  const chase = React.useRef<"" | "focus" | "view">("");
  const leaving = React.useRef(false);
  /** The column Tab set out from. Enter goes back there, one row down. */
  const began = React.useRef<number | null>(null);
  /** Typing started with a tap, so the keyboard on the screen stays up from cell to cell. */
  const thumbs = React.useRef(false);
  const swapping = React.useRef(false);
  const drag = React.useRef({ kind: "cells" as "cells" | "rows" | "columns" | "corner", x: 0, y: 0, copy: false, moved: false });

  const count = rows.length + (growing ? 1 : 0);
  const last = columns.length - 1;
  const [row, column, toRow, toColumn] = picked.map((n, i) => between(n, 0, i % 2 ? last : count - 1));
  const area = { top: Math.min(row, toRow), bottom: Math.max(row, toRow), left: Math.min(column, toColumn), right: Math.max(column, toColumn) };
  const here = columns[column];

  const prints = React.useMemo(
    () =>
      columns.map(({ type, format }) => {
        const number = type === "number" && new Intl.NumberFormat(locale, format);
        const date = type === "date" && new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...(format ?? { month: "short", day: "numeric", year: "numeric" }) });
        return (value: FillDownValue) => {
          if (isEmpty(value)) return "";
          if (number && typeof value === "number") return number.format(value);
          if (date && ISO.test(String(value))) return date.format(Date.parse(String(value)));
          return typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
        };
      }),
    [columns, locale],
  );
  /** Everything that is wrong, by cell. Nothing is thrown away for being wrong: it stays as it was typed, with a mark. */
  const troubles = React.useMemo(() => {
    const all = new Map<string, string>();
    rows.forEach((one, r) =>
      columns.forEach(({ key, label, type, options, from, wrong }, c) => {
        const value = from ? from(one) : one[key];
        const said =
          (!isEmpty(value) &&
            ((type === "number" && typeof value !== "number" && `${label} needs a number.`) ||
              (type === "date" && !ISO.test(String(value)) && `${label} needs a date, such as ${prints[c]("2027-04-03")}.`) ||
              (type === "choice" && !options?.includes(String(value)) && `${label} is one of these: ${options?.join(", ")}.`))) ||
          wrong?.(value, one);
        if (said) all.set(`${r},${c}`, said);
      }),
    );
    return all;
  }, [rows, columns, prints]);

  const valueAt = (r: number, c: number, from = rows) => (columns[c].from ? from[r] && columns[c].from(from[r]) : from[r]?.[columns[c].key]);
  const isMoved = (r: number, c: number) => !!saved && r < rows.length && !columns[c].from && !isSame(valueAt(r, c, saved), valueAt(r, c));
  /** What somebody typed or pasted, as a value of the column. What makes no sense stays the way it was typed. */
  const parse = (text: string, c: number): FillDownValue => {
    const { type, options } = columns[c];
    const plain = text.trim();
    if (type === "check") return /^(true|yes|y|x|1)$/i.test(plain);
    if (!plain) return null;
    if (type === "number") return numberFrom(plain, locale) ?? plain;
    if (type === "date") return dayFrom(plain, locale) ?? plain;
    if (type === "choice") return options?.find((one) => one.toLowerCase() === plain.toLowerCase()) ?? plain;
    return text;
  };
  /** A value the way it is typed, not the way it is shown. */
  const raw = (value: FillDownValue) => {
    if (typeof value === "number") return value.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 12 });
    return isEmpty(value) ? "" : typeof value === "boolean" ? String(value).toUpperCase() : String(value);
  };
  const cells = ({ top, bottom, left, right }: typeof area) => listOf(top, bottom, (r) => listOf(left, right, (c) => [r, c] as const)).flat();

  const go = (next: Block, follow = true) => {
    chase.current = follow ? "view" : "focus";
    leaving.current = false;
    began.current = null;
    setPicked(next.map((n) => Math.max(0, n)) as Block);
    setSaid("");
  };
  const goTo = (r: number, c: number) => go([r, c, r, c]);
  const change = (next: FillDownRow[]) => {
    past.current = [...past.current.slice(-99), { rows, picked }];
    future.current = [];
    if (!given) setOwn(next);
    onRowsChange?.(next);
  };
  /** Whatever changes a cell comes through here, so whatever changes a cell can be undone. */
  const write = (edits: Edit[]) => {
    const next = rows.slice();
    let changed = 0;
    for (const [r, c, value] of edits) {
      if (!columns[c] || columns[c].from || (r >= next.length && (!growing || isEmpty(value) || value === false))) continue;
      while (next.length <= r) next.push({});
      const { key } = columns[c];
      if (isSame(next[r][key], value)) continue;
      next[r] = { ...next[r], [key]: value };
      changed++;
    }
    if (changed) change(next);
    return changed;
  };
  const travel = (again: boolean) => {
    const [from, to] = again ? [future, past] : [past, future];
    const moment = from.current.at(-1);
    if (!moment) return setSaid(`Nothing to ${again ? "redo" : "undo"}.`);
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, { rows, picked }];
    if (!given) setOwn(moment.rows);
    onRowsChange?.(moment.rows);
    go(moment.picked);
    setSaid(again ? "Done again." : "Undone.");
  };
  const clear = () => write(cells(area).map(([r, c]): Edit => [r, c, columns[c].type === "check" ? false : null]));

  const choices = here.type === "choice" && draft !== null ? (here.options ?? []).filter((one) => draft === raw(valueAt(row, column)) || one.toLowerCase().includes(draft.trim().toLowerCase())) : [];
  const settle = (value = choices[option] ?? draft) => {
    if (value === null || draft === null) return 0;
    setDraft(null);
    return write([[row, column, parse(value, column)]]);
  };
  const type = (r: number, c: number) => {
    const now = raw(valueAt(r, c));
    setOption(columns[c].options?.indexOf(now) ?? -1);
    setDraft(now);
  };
  const edit = () => {
    if (here.from) return setSaid(`${here.label} is worked out from the rest of the row.`);
    chase.current = "focus";
    if (here.type === "check") return void write(cells(area).flatMap(([r, c]): Edit[] => (columns[c].type === "check" ? [[r, c, !valueAt(row, column)]] : [])));
    setPicked([row, column, row, column]);
    type(row, column);
  };

  /** What the cells would hold if the corner were let go here. */
  const carry = (to: Reach) => {
    const edits: Edit[] = [];
    const down = to.row > area.bottom || to.row < area.top;
    const [from, until, end] = down ? [area.top, area.bottom, to.row] : [area.left, area.right, to.column];
    for (let line = down ? area.left : area.top; line <= (down ? area.right : area.bottom); line++) {
      const at = (n: number): [number, number] => (down ? [n, line] : [line, n]);
      const next = seriesOf(listOf(from, until, (n) => valueAt(...at(n))), locale, to.copy);
      for (let n = Math.min(end, until + 1); n <= Math.max(end, from - 1); n++) {
        const [r, c] = at(n);
        if ((n >= from && n <= until) || columns[c].from) continue;
        edits.push([r, c, columns[c].type === columns[down ? c : from].type ? next(n - from) : parse(raw(next(n - from)), c)]);
      }
    }
    return edits;
  };
  const drop = (to: Reach) => {
    const filled = write(carry(to));
    go([Math.min(area.top, to.row), Math.min(area.left, to.column), Math.max(area.bottom, to.row), Math.max(area.right, to.column)]);
    if (filled) setSaid(`Filled ${many(filled, "cell")}.`);
  };
  /** The same without a mouse. The filled cells at the top of what is picked carry on into the rest of it. */
  const fillDown = () => {
    const start = area.top === area.bottom ? Math.max(0, area.top - 1) : area.top;
    const edits = listOf(area.left, area.right, (c) => {
      let run = 1;
      while (start + run <= area.bottom && !isEmpty(valueAt(start + run, c))) run++;
      if (start + run > area.bottom) run = 1;
      const next = seriesOf(listOf(start, start + run - 1, (r) => valueAt(r, c)), locale, run === 1);
      return listOf(start + run, area.bottom, (r): Edit => [r, c, next(r - start)]);
    });
    setSaid(`Filled ${many(write(edits.flat()), "cell")}.`);
  };
  const ghosts = new Map(reach ? carry(reach).map(([r, c, value]) => [`${r},${c}`, value]) : []);
  const frame = reach ? { top: Math.min(area.top, reach.row), bottom: Math.max(area.bottom, reach.row), left: Math.min(area.left, reach.column), right: Math.max(area.right, reach.column) } : area;

  // The cell in charge has the focus, with all of its text selected, so whatever is typed next takes its place.
  // That goes for keyboards that need several keys for one letter, too.
  React.useLayoutEffect(() => {
    const [node, box, why] = [field.current, pane.current!, chase.current];
    chase.current = "";
    if (why) node?.focus({ preventScroll: true });
    if (node instanceof HTMLInputElement && document.activeElement === node) {
      if (draft === null || (why && thumbs.current)) node.select();
      else if (why) node.setSelectionRange(draft.length, draft.length);
    }
    if (why !== "view") return;
    const top = toRow * rowHeight;
    const cell = box.querySelector<HTMLElement>(`[data-cell="-1,${toColumn}"]`)!;
    const side = SIDE + box.querySelector<HTMLElement>(`[data-cell="-1,0"]`)!.offsetWidth;
    box.scrollTop = between(box.scrollTop, top + rowHeight + HEAD - box.clientHeight, top);
    box.scrollLeft = toColumn ? between(box.scrollLeft, cell.offsetLeft + cell.offsetWidth - box.clientWidth, cell.offsetLeft - side) : 0;
  });

  // Only the rows in sight are drawn, and a few on either side.
  React.useEffect(() => {
    const box = pane.current!;
    const look = () =>
      setView((was) => {
        const now = { first: Math.floor(box.scrollTop / rowHeight), many: Math.ceil(box.clientHeight / rowHeight) };
        return now.first === was.first && now.many === was.many ? was : now;
      });
    const watch = new ResizeObserver(look);
    watch.observe(box);
    box.addEventListener("scroll", look, { passive: true });
    return () => {
      watch.disconnect();
      box.removeEventListener("scroll", look);
    };
  }, [rowHeight]);

  const take = React.useEffectEvent((event: ClipboardEvent, cut: boolean) => {
    if (draft !== null || !event.clipboardData) return;
    event.preventDefault();
    const quote = (text: string) => (/["\t\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
    event.clipboardData.setData("text/plain", listOf(area.top, area.bottom, (r) => listOf(area.left, area.right, (c) => quote(raw(valueAt(r, c)))).join("\t")).join("\n"));
    if (cut) clear();
    setSaid(`${cut ? "Cut" : "Copied"} ${many(cells(area).length, "cell")}.`);
  });
  const paste = React.useEffectEvent((event: ClipboardEvent) => {
    if (draft !== null || !event.clipboardData) return;
    event.preventDefault();
    const lines = cellsFrom(event.clipboardData.getData("text/plain"));
    const wide = Math.max(...lines.map((line) => line.length));
    // Something small goes into a bigger block as many times as it fits.
    const down = Math.max(1, Math.floor((area.bottom - area.top + 1) / lines.length)) * lines.length;
    const across = Math.max(1, Math.floor((area.right - area.left + 1) / wide)) * wide;
    const block = { ...area, bottom: area.top + down - 1, right: Math.min(last, area.left + across - 1) };
    const changed = write(cells(block).map(([r, c]): Edit => [r, c, parse(lines[(r - area.top) % lines.length][(c - area.left) % wide] ?? "", c)]));
    go([block.top, block.left, block.bottom, block.right], false);
    setSaid(`Pasted ${many(changed, "cell")}.`);
  });
  React.useEffect(() => {
    const node = root.current!;
    // Without any text selected these events go to the page, not to the cell.
    const listen = (event: ClipboardEvent) => {
      if (!node.contains(document.activeElement)) return;
      if (event.type === "paste") paste(event);
      else take(event, event.type === "cut");
    };
    const names = ["copy", "cut", "paste"] as const;
    names.forEach((name) => document.addEventListener(name, listen));
    return () => names.forEach((name) => document.removeEventListener(name, listen));
  }, []);

  /** Looks where the hand is. Says how far it reaches when it holds the corner. */
  const follow = React.useEffectEvent((box: HTMLElement): Reach | null => {
    const { kind, x, y, copy, moved } = drag.current;
    if (!moved) return null;
    const { left, top, right, bottom } = box.getBoundingClientRect();
    // Past the edge, the table comes along.
    const pull = (at: number, from: number, to: number) => (at < from ? at - from : at > to ? at - to : 0) * 0.25;
    box.scrollBy(kind === "rows" ? 0 : pull(x, left + SIDE, right - 12), kind === "columns" ? 0 : pull(y, top + HEAD, bottom - 12));
    const hit = document.elementFromPoint(between(x, left + 2, left + box.clientWidth - 2), between(y, top + HEAD + 2, top + box.clientHeight - 2));
    const at = hit?.closest<HTMLElement>("[data-cell]")?.dataset.cell!.split(",");
    if (!at) return reach;
    const [r, c] = at.map((n) => Math.max(0, Number(n)));
    if (kind === "corner") {
      const down = r > area.bottom ? r - area.bottom : Math.min(0, r - area.top);
      const across = c > area.right ? c - area.right : Math.min(0, c - area.left);
      // One way at a time: the way it has gone further.
      const next = !down && !across ? null : Math.abs(down) >= Math.abs(across) ? { row: r, column: area.right, copy } : { row: area.bottom, column: c, copy };
      setReach((was) => (was?.row === next?.row && was?.column === next?.column && was?.copy === next?.copy ? was : next));
      return next;
    }
    setPicked((was) => {
      const next: Block = kind === "rows" ? [was[0], 0, r, last] : kind === "columns" ? [0, was[1], rows.length - 1, c] : [was[0], was[1], r, c];
      return next.every((n, i) => n === was[i]) ? was : next;
    });
    return null;
  });
  const release = React.useEffectEvent((box: HTMLElement, keep: boolean) => {
    // A quick hand lets go before the next frame, so it looks once more.
    const to = keep && follow(box);
    setHeld("");
    setReach(null);
    if (to) drop(to);
  });
  React.useEffect(() => {
    if (!held) return;
    const box = pane.current!;
    let frame = requestAnimationFrame(function tick() {
      follow(box);
      frame = requestAnimationFrame(tick);
    });
    const move = (event: PointerEvent) => {
      const { x, y, moved } = drag.current;
      Object.assign(drag.current, { x: event.clientX, y: event.clientY, copy: event.altKey, moved: moved || Math.hypot(event.clientX - x, event.clientY - y) > 3 });
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Alt") event.preventDefault();
      if (event.key === "Alt") drag.current.copy = event.type === "keydown";
      if (event.key === "Escape") release(box, false);
    };
    const up = (event: PointerEvent) => {
      move(event);
      release(box, true);
    };
    const cancel = () => release(box, false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [held]);

  const cellOf = (target: EventTarget) => (target as Element).closest<HTMLElement>("[data-cell]")?.dataset.cell!.split(",").map(Number);
  /** A whole column, a whole row, or everything, by what was pressed along the edge. */
  const pickEdge = (r: number, c: number, more: boolean) => {
    if (r < 0) go(c < 0 ? [0, 0, rows.length - 1, last] : [0, more ? column : c, rows.length - 1, c], false);
    else go([more ? row : r, 0, r, last], false);
  };
  const onPointerDown = (event: React.PointerEvent) => {
    const at = cellOf(event.target);
    const target = event.target as Element;
    const corner = target.closest("[data-corner]");
    if (event.button || !at || target.closest("[data-option]") || (draft !== null && target === field.current)) return;
    // A finger scrolls. What it taps is picked once it lets go.
    if (event.pointerType === "touch" && !corner) return;
    const [r, c] = at;
    drag.current = { kind: corner ? "corner" : r < 0 ? "columns" : c < 0 ? "rows" : "cells", x: event.clientX, y: event.clientY, copy: event.altKey, moved: false };
    setHeld(event.pointerType);
    if (corner) return;
    thumbs.current = false;
    settle();
    if (r < 0 || c < 0) pickEdge(r, c, event.shiftKey);
    else go(event.shiftKey ? [row, column, r, c] : [r, c, r, c]);
  };
  const onClick = (event: React.MouseEvent) => {
    const at = cellOf(event.target);
    const target = event.target as Element;
    const name = target.closest<HTMLElement>("[data-option]")?.dataset.option;
    if (name) {
      chase.current = "focus";
      return void settle(name);
    }
    if (!at || target.closest("[data-corner]")) return;
    const [r, c] = at;
    const mine = r === row && c === column;
    if ((event.nativeEvent as PointerEvent).pointerType !== "touch") {
      if (mine && draft === null && target.closest("[data-press]")) edit();
      return;
    }
    if (!mine) {
      settle();
      return r < 0 || c < 0 ? pickEdge(r, c, false) : goTo(r, c);
    }
    if (draft !== null) return;
    // The second tap types. A phone only looks at which keyboard to bring up when the focus comes in.
    thumbs.current = true;
    flushSync(edit);
    const node = field.current;
    if (here.from || !(node instanceof HTMLInputElement)) return;
    swapping.current = true;
    node.blur();
    node.focus();
    node.select();
    swapping.current = false;
  };

  /** Ctrl and an arrow: on to the end of the filled cells, or over the empty ones to the next that is filled. */
  const jump = (r: number, c: number, down: number, right: number): [number, number] => {
    const inside = (a: number, b: number) => a >= 0 && a < rows.length && b >= 0 && b <= last;
    const has = (a: number, b: number) => inside(a, b) && !isEmpty(valueAt(a, b));
    const full = has(r, c) && has(r + down, c + right);
    if (!inside(r + down, c + right)) return [r + down, c + right];
    do [r, c] = [r + down, c + right];
    while (inside(r + down, c + right) && (full ? has(r + down, c + right) : !has(r, c)));
    return [r, c];
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    // The Enter that accepts a Japanese word is not meant for the table.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const { key, shiftKey, altKey } = event;
    const command = event.ctrlKey || event.metaKey;
    const start = began.current ?? column;
    const tab = (grown: number) => {
      const next = row * columns.length + column + (shiftKey ? -1 : 1);
      // At either end, or after Escape, Tab goes on to whatever comes after the table.
      if (leaving.current || next < 0 || next >= (count + grown) * columns.length) return;
      event.preventDefault();
      goTo(Math.floor(next / columns.length), next % columns.length);
      began.current = start;
    };
    if (draft !== null) {
      if (choices.length && (key === "ArrowDown" || key === "ArrowUp")) {
        event.preventDefault();
        setOption(((key === "ArrowDown" ? option : Math.max(option, 0) - 2) + 1 + choices.length) % choices.length);
      } else if (key === "Escape") {
        event.preventDefault();
        chase.current = "focus";
        thumbs.current = false;
        setDraft(null);
      } else if (key === "Tab") tab(settle() && row >= rows.length ? 1 : 0);
      else if (key === "Enter") {
        event.preventDefault();
        settle();
        const next = Math.max(0, row + (shiftKey ? -1 : 1));
        goTo(next, start);
        if (thumbs.current) type(next, start);
      }
      return;
    }
    const arrows: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const [r, c] = shiftKey ? [toRow, toColumn] : [row, column];
    const to = (a: number, b: number) => go(shiftKey ? [row, column, a, b] : [a, b, a, b]);
    const page = Math.max(1, view.many - 3) * (key === "PageUp" ? -1 : 1);
    const letter = command ? key.toLowerCase() : "";
    if (key === "Tab") return tab(0);
    if (key === "Enter" || key === "F2" || (key === "ArrowDown" && altKey)) edit();
    else if (key === " " && (shiftKey || command)) pickEdge(shiftKey ? row : -1, shiftKey ? -1 : column, false);
    else if (key === " " && here.type === "check") edit();
    else if (key in arrows) to(...(command ? jump(r, c, ...arrows[key]) : ([r + arrows[key][0], c + arrows[key][1]] as const)));
    else if (key === "Home") to(command ? 0 : r, 0);
    else if (key === "End") to(command ? rows.length - 1 : r, last);
    else if (key === "PageDown" || key === "PageUp") to(between(r + page, 0, count - 1), c);
    else if (key === "Escape") {
      go([row, column, row, column], false);
      leaving.current = true;
      setSaid("Press Tab to leave the table.");
    } else if (key === "Delete" || key === "Backspace") {
      const whole = area.left === 0 && area.right === last && area.top < rows.length;
      if (clear()) setSaid(whole ? "Emptied. Delete again takes the row out." : "");
      else if (whole && growing) {
        change(rows.filter((_, i) => i < area.top || i > area.bottom));
        goTo(area.top, column);
        setSaid(`Took out ${many(Math.min(area.bottom, rows.length - 1) - area.top + 1, "row")}.`);
      }
    } else if (letter === "a") go([0, 0, rows.length - 1, last], false);
    else if (letter === "z" || letter === "y") travel(letter === "y" || shiftKey);
    else if (letter === "d") fillDown();
    else if (here.from && key.length === 1 && !command) edit();
    else return;
    event.preventDefault();
  };

  const numbers = area.top === area.bottom && area.left === area.right ? [] : cells(area).map(([r, c]) => valueAt(r, c)).filter((value) => typeof value === "number");
  const total = numbers.reduce((sum, n) => sum + n, 0);
  const amount = area.left === area.right && here.type === "number" ? prints[column] : (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const trouble = troubles.get(`${row},${column}`);
  const note = trouble ?? (reach && held === "mouse" ? "Hold Alt to copy instead of carrying on." : said || (isMoved(row, column) ? `Was ${prints[column](valueAt(row, column, saved)) || "empty"}.` : ""));
  /** On to the next cell that needs a look, and round again after the last. */
  const mend = () => {
    const all = [...troubles.keys()].map((key) => key.split(",").map(Number));
    const [r, c] = all.find(([r, c]) => r > row || (r === row && c > column)) ?? all[0];
    settle();
    goTo(r, c);
  };

  const template = `${SIDE}px ${columns.map(({ type = "text", width = WIDTHS[type] }) => `minmax(${width}px, ${width}fr)`).join(" ")}`;
  const least = SIDE + columns.reduce((sum, { type = "text", width = WIDTHS[type] }) => sum + width, 0);
  const shown = listOf(Math.max(0, view.first - 6), Math.min(count - 1, view.first + view.many + 6), (r) => r);
  if (count && !shown.includes(row)) shown.push(row);

  return (
    <div
      ref={root}
      className={cn("flex max-h-[34rem] flex-col overflow-hidden rounded-xl border bg-background text-sm text-foreground pointer-coarse:text-base [--line:color-mix(in_oklab,var(--primary)_45%,var(--background))] [--shade:color-mix(in_oklab,var(--muted)_50%,var(--background))] focus-within:[--line:var(--primary)]", className)}
      {...props}
    >
      <div
        ref={pane}
        role="grid"
        aria-label={caption}
        aria-describedby={`${id}-how`}
        aria-rowcount={count + 1}
        aria-colcount={columns.length + 1}
        aria-multiselectable
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onMouseDown={(event) => (draft === null || event.target !== field.current) && event.preventDefault()}
        onClick={onClick}
        onDoubleClick={(event) => {
          const at = cellOf(event.target);
          if ((event.target as Element).closest("[data-corner]")) drop({ row: Math.max(area.bottom, rows.length - 1), column: area.right, copy: false });
          else if (draft === null && here.type !== "check" && at && at[0] >= 0 && at[1] >= 0) edit();
        }}
        className="relative min-h-0 w-0 min-w-full flex-1 overflow-auto overscroll-contain select-none"
      >
        <div style={{ minWidth: least }}>
          <div role="row" aria-rowindex={1} className="sticky top-0 z-20 grid border-b bg-(--shade) text-xs font-medium text-muted-foreground pointer-coarse:text-sm" style={{ height: HEAD, gridTemplateColumns: template }}>
            <div role="columnheader" aria-colindex={1} data-cell="-1,-1" className="sticky left-0 z-3 border-r bg-(--shade)">
              <span className="sr-only">Row</span>
            </div>
            {columns.map(({ key, label, type }, c) => (
              <div
                key={key}
                role="columnheader"
                aria-colindex={c + 2}
                data-cell={`-1,${c}`}
                className={cn("flex min-w-0 items-center border-r bg-(--shade) px-3 last:border-r-0", c === 0 && "sticky z-2", type === "number" && "justify-end", type === "check" && "justify-center", c >= frame.left && c <= frame.right && "text-foreground")}
                style={c ? undefined : { left: SIDE }}
              >
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>
          <div role="rowgroup" className={cn("relative", !choices.length && "overflow-clip")} style={{ height: count * rowHeight }}>
            {shown.map((r) => (
              <div
                key={r}
                role="row"
                aria-rowindex={r + 2}
                className="absolute inset-x-0 grid"
                style={{ top: r * rowHeight, height: rowHeight, gridTemplateColumns: template, zIndex: r === row && choices.length ? 10 : r === frame.bottom ? 3 : undefined }}
              >
                <div
                  role="rowheader"
                  aria-colindex={1}
                  aria-label={r < rows.length ? undefined : "New row"}
                  data-cell={`${r},-1`}
                  className={cn("sticky left-0 z-3 grid place-items-center border-r border-b bg-(--shade) pt-px text-xs text-muted-foreground tabular-nums", r >= frame.top && r <= frame.bottom && "font-medium text-foreground")}
                >
                  {r < rows.length ? r + 1 : "+"}
                </div>
                {columns.map((one, c) => {
                  const key = `${r},${c}`;
                  const inside = r >= area.top && r <= area.bottom && c >= area.left && c <= area.right;
                  const active = r === row && c === column;
                  const typing = active && draft !== null;
                  const coming = ghosts.has(key);
                  const value = coming ? ghosts.get(key) : valueAt(r, c);
                  const words = prints[c](value);
                  const wrong = !coming && troubles.has(key);
                  const moved = !coming && isMoved(r, c);
                  const look = cn(
                    "w-full min-w-0 truncate bg-transparent px-3 leading-7",
                    one.type === "number" && "text-right tabular-nums",
                    coming ? "text-muted-foreground" : one.from && "text-foreground/65",
                    wrong && !typing && "text-destructive underline decoration-wavy decoration-1 underline-offset-2",
                  );
                  return (
                    <div
                      key={one.key}
                      role="gridcell"
                      aria-colindex={c + 2}
                      aria-selected={inside}
                      aria-readonly={!!one.from || undefined}
                      data-cell={key}
                      title={moved ? `Was ${prints[c](valueAt(r, c, saved)) || "empty"}` : words.length * 8 > (one.width ?? WIDTHS[one.type ?? "text"]) ? words : undefined}
                      className={cn("relative flex min-w-0 cursor-cell items-center border-r border-b bg-background pt-px last:border-r-0", c === 0 && "sticky z-2", inside && !active && "bg-[color-mix(in_oklab,var(--primary)_7%,var(--background))]")}
                      style={c ? undefined : { left: SIDE }}
                    >
                      {one.type === "check" ? (
                        (r < rows.length || active) && (
                          <span data-press="" className={cn("mx-auto grid size-5 place-items-center rounded-md border transition-colors", value ? "border-primary bg-primary text-primary-foreground" : "border-input", coming && "opacity-50")}>
                            {value && <CheckIcon size={14} aria-hidden />}
                            {!active && <span className="sr-only">{words}</span>}
                          </span>
                        )
                      ) : (
                        !active && <span className={look}>{words}</span>
                      )}
                      {active && one.type === "check" && (
                        <button ref={field as React.Ref<HTMLButtonElement>} type="button" role="checkbox" aria-checked={!!value} aria-label={`${one.label}, row ${r + 1}`} className="pointer-events-none absolute inset-0 outline-none" />
                      )}
                      {active && one.type !== "check" && (
                        <input
                          ref={field as React.Ref<HTMLInputElement>}
                          aria-label={`${one.label}, row ${r + 1}`}
                          aria-invalid={wrong || undefined}
                          aria-describedby={wrong ? `${id}-said` : undefined}
                          {...(typing && one.type === "choice" && { role: "combobox", "aria-expanded": choices.length > 0, "aria-controls": `${id}-list`, "aria-activedescendant": choices[option] && `${id}-${option}` })}
                          readOnly={!!one.from}
                          inputMode={!typing ? "none" : one.type === "number" ? "decimal" : "text"}
                          enterKeyHint="next"
                          autoComplete="off"
                          spellCheck={false}
                          value={typing ? draft : words}
                          onChange={(event) => {
                            setPicked([row, column, row, column]);
                            setOption(event.target.value ? 0 : -1);
                            setDraft(event.target.value);
                          }}
                          onBlur={() => !swapping.current && settle()}
                          className={cn(look, "h-full outline-none select-text", !typing && "pointer-events-none caret-transparent selection:bg-transparent selection:text-inherit", one.type === "choice" && "pr-8")}
                        />
                      )}
                      {active && one.type === "choice" && (
                        <span data-press="" className="absolute inset-y-0 right-0 grid w-8 cursor-default place-items-center text-muted-foreground">
                          <ChevronDownIcon size={16} aria-hidden />
                        </span>
                      )}
                      {typing && choices.length > 0 && (
                        <ul
                          id={`${id}-list`}
                          role="listbox"
                          aria-label={one.label}
                          className={cn("absolute left-0 z-30 max-h-60 w-max min-w-full cursor-default overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg", r - view.first > view.many / 2 - 1 ? "bottom-full mb-1" : "top-full mt-1")}
                        >
                          {choices.map((name, i) => (
                            <li
                              key={name}
                              id={`${id}-${i}`}
                              role="option"
                              aria-selected={i === option}
                              data-option={name}
                              onPointerMove={() => setOption(i)}
                              className={cn("flex h-9 items-center rounded-sm px-3 pointer-coarse:h-11", i === option && "bg-accent text-accent-foreground")}
                            >
                              {name}
                            </li>
                          ))}
                        </ul>
                      )}
                      {moved && <span aria-hidden className="absolute top-0 left-0 border-5 border-transparent border-t-chart-2 border-l-chart-2" />}
                      {(inside || coming) && (
                        <span aria-hidden className={cn("pointer-events-none absolute -inset-px", r === 0 && "top-0", c === 0 && "left-0", c === last && "right-0")} style={{ boxShadow: edgesOf(r, c, frame) }} />
                      )}
                      {active && area.top + area.left !== area.bottom + area.right && !reach && <span aria-hidden className="pointer-events-none absolute inset-0.5 rounded-xs border border-(--line)" />}
                      {r === area.bottom && c === area.right && draft === null && !one.from && (
                        <span
                          data-corner=""
                          title="Drag to carry on. Double click to go all the way down."
                          className={cn("absolute z-1 size-2.5 cursor-crosshair touch-none rounded-xs border-2 border-background bg-primary before:absolute before:-inset-2 pointer-coarse:size-4 pointer-coarse:rounded-full pointer-coarse:before:-inset-3.5", c === last ? "right-0" : "-right-1.5", r === count - 1 ? "bottom-0" : "-bottom-1.5")}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="relative -mt-px flex min-h-11 flex-wrap items-center gap-x-4 border-t bg-(--shade) px-3 text-xs text-muted-foreground">
        {troubles.size > 0 && (
          <button type="button" onClick={mend} className="-ml-3 flex h-11 items-center gap-1.5 rounded-md px-3 font-medium text-destructive outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset">
            <TriangleWarningIcon size={16} aria-hidden />
            {troubles.size} to fix
          </button>
        )}
        <p id={`${id}-said`} role="status" className="min-w-0 flex-1 py-2">
          {note}
        </p>
        {numbers.length > 1 && (
          <p className="flex flex-wrap gap-x-4 py-2 tabular-nums">
            {[["Sum", amount(total)], ["Average", amount(total / numbers.length)], ["Count", numbers.length]].map(([name, n]) => (
              <span key={name}>
                {name} <b className="font-semibold text-foreground">{n}</b>
              </span>
            ))}
          </p>
        )}
        <span id={`${id}-how`} hidden>
          Type to replace a cell, or press Enter to edit it. Control D fills down. Escape, then Tab, leaves the table.
        </span>
      </div>
    </div>
  );
}
