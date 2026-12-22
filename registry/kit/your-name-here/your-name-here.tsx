"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Blank {
  /** What belongs here. Screen readers hear it, and it stands in the gap while it is empty. */
  label: string;
  value?: string;
  /** Tidies up what is typed, such as turning spaces into dashes. */
  tidy?: (text: string) => string;
}

export interface YourNameHereProps extends Omit<React.ComponentProps<"div">, "children" | "onCopy"> {
  /** One piece of code, or several behind tabs: { npm: "npm create {{name}}", pnpm: "…" }. A gap is written as {{name}}. */
  code: string | Record<string, string>;
  /** The gaps, by name. Leave out inside of `Blanks`. */
  blanks?: Record<string, Blank>;
  /** Tabs that carry the same names change together, all over the page. */
  tab?: string;
  onCopy?: (code: string) => void;
}

interface Shared {
  blanks: Record<string, Blank>;
  values: Record<string, string>;
  fill: (name: string, text: string, by: string) => void;
  /** The last gap that changed, and which copy of it somebody typed in. */
  last: { name: string; by: string; turn: number };
  tab?: string;
  setTab: (tab: string) => void;
}
const Sheet = React.createContext<Shared | null>(null);

function useSheet(blanks: Record<string, Blank>, start?: string): Shared {
  const [typed, setTyped] = React.useState<Record<string, string>>({});
  const [last, setLast] = React.useState({ name: "", by: "", turn: 0 });
  const [tab, setTab] = React.useState(start);
  return {
    blanks,
    values: { ...Object.fromEntries(Object.entries(blanks).map(([name, one]) => [name, one.value ?? ""])), ...typed },
    fill: (name, text, by) => {
      setTyped((was) => ({ ...was, [name]: blanks[name]?.tidy?.(text) ?? text }));
      setLast((was) => ({ name, by, turn: was.turn + 1 }));
    },
    last,
    tab,
    setTab,
  };
}

/** Put this around a page of instructions. What is filled in once is filled in everywhere. */
export function Blanks({ blanks, tab, children }: { blanks: Record<string, Blank>; tab?: string; children: React.ReactNode }) {
  return <Sheet value={useSheet(blanks, tab)}>{children}</Sheet>;
}

const words = "async|await|const|default|else|export|for|from|function|if|import|let|new|null|return|true|false|type";
const inked = new RegExp(`((?:^|\\s)(?:#|\\/\\/)\\s.*$)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|\\b(${words})\\b`, "g");
const inks = ["", "text-muted-foreground", "text-[#0a6e4f] dark:text-[#7fd6b0]", "text-[#8a3ab9] dark:text-[#cf9df2]"];

function Gap({ name, sheet, id, missed }: { name: string; sheet: Shared; id: string; missed: boolean }) {
  const blank = sheet.blanks[name] ?? { label: name };
  const value = sheet.values[name] ?? "";
  const { last } = sheet;
  // The other copies light up for a moment, so you can see where your words went.
  const echo = last.name === name && last.by !== id && last.turn > 0;
  return (
    <span className="relative inline-block">
      {echo && <span key={last.turn} aria-hidden className="absolute -inset-1 rounded-lg bg-[#ffc928] opacity-0 transition-opacity duration-900 ease-out motion-reduce:transition-none starting:opacity-80" />}
      <input
        data-gap={value ? "" : "empty"}
        aria-label={blank.label}
        value={value}
        placeholder={blank.label}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(event) => sheet.fill(name, event.target.value, id)}
        onFocus={(event) => event.target.select()}
        style={{ width: `${Math.max(2, Array.from(value || blank.label).length)}ch` }}
        className={cn(
          "relative box-content h-6 rounded-[5px] border px-1 leading-6 font-semibold outline-none transition-[background-color,border-color,box-shadow] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:h-7",
          // Filled in, it looks like a marker went over it. Empty, it is a gap in the line.
          value ? "border-transparent bg-[#ffe795] text-[#3a2d00] hover:bg-[#ffdf70] dark:bg-[#57450f] dark:text-[#ffeeb8] dark:hover:bg-[#6a5513]" : "border-dashed border-foreground/40 bg-transparent placeholder:font-normal placeholder:text-muted-foreground hover:border-foreground",
          !value && missed && "border-destructive hover:border-destructive",
        )}
      />
    </span>
  );
}

/** A gap in the middle of a sentence, inside of `Blanks`. */
export function Fill({ name }: { name: string }) {
  const sheet = React.use(Sheet);
  const id = React.useId();
  return sheet && <span className="font-mono text-[0.9em] whitespace-nowrap"><Gap name={name} sheet={sheet} id={id} missed={false} /></span>;
}

/** Code with gaps in it. Fill one in and every command that needs it is ready to copy. */
export function YourNameHere({ ref, code, blanks, tab, onCopy, className, ...props }: YourNameHereProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const own = useSheet(blanks ?? {}, tab);
  const page = React.use(Sheet);
  const sheet = blanks || !page ? own : page;
  const id = React.useId();
  const [said, setSaid] = React.useState("");
  const [missed, setMissed] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const tabs = typeof code === "string" ? [] : Object.keys(code);
  const at = tabs.includes(sheet.tab ?? "") ? sheet.tab! : tabs[0];
  const text = (typeof code === "string" ? code : code[at]).replace(/\n$/, "");

  const say = (what: string) => {
    setSaid(what);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(""), 2200);
  };
  const copy = async () => {
    // A command with a hole in it helps nobody, so go to the hole instead.
    const hole = root.current!.querySelector<HTMLInputElement>('[data-gap="empty"]');
    setMissed(Boolean(hole));
    if (hole) {
      hole.focus();
      return say(`Fill in: ${hole.placeholder}`);
    }
    const done = text.replace(/\{\{(\w+)\}\}/g, (_, name) => sheet.values[name] ?? "");
    try {
      await navigator.clipboard.writeText(done);
      say("Copied");
      onCopy?.(done);
    } catch {
      say("Select it to copy");
    }
  };
  const step = (event: React.KeyboardEvent) => {
    const go = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!go) return;
    event.preventDefault();
    const next = (tabs.indexOf(at) + go + tabs.length) % tabs.length;
    sheet.setTab(tabs[next]);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  };

  const paint = (line: string, row: number) => {
    const tones: number[] = Array(line.length).fill(0);
    for (const found of line.matchAll(inked)) tones.fill(found.slice(1).findIndex(Boolean) + 1, found.index, found.index + found[0].length);
    const out: React.ReactNode[] = [];
    for (let from = 0, to = 0; from < line.length; from = to) {
      const key = `${row}.${from}`;
      const gap = /^\{\{(\w+)\}\}/.exec(line.slice(from));
      if (gap) {
        to = from + gap[0].length;
        out.push(<Gap key={key} name={gap[1]} sheet={sheet} id={`${id}${key}`} missed={missed} />);
        continue;
      }
      for (to = from + 1; to < line.length && tones[to] === tones[from] && !line.startsWith("{{", to); ) to++;
      out.push(tones[from] ? <span key={key} className={inks[tones[from]]}>{line.slice(from, to)}</span> : line.slice(from, to));
    }
    return out;
  };

  const button = (
    <button type="button" onClick={copy} className={cn("flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50", !tabs.length && "absolute top-1.5 right-1.5 bg-card")}>
      {said === "Copied" ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
      <span className={cn(!tabs.length && !said && "sr-only")}>{said || "Copy"}</span>
    </button>
  );
  return (
    <div ref={root} className={cn("w-full overflow-hidden rounded-2xl border bg-card text-card-foreground", className)} {...props}>
      {tabs.length > 0 && (
        <div className="flex h-13 items-center justify-between border-b pr-1.5 pl-2">
          <div role="tablist" aria-label="Version" onKeyDown={step} className="flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">
            {tabs.map((one) => (
              <button key={one} type="button" role="tab" id={`${id}${one}`} aria-controls={`${id}code`} aria-selected={one === at} tabIndex={one === at ? 0 : -1} onClick={() => sheet.setTab(one)} className="h-9 rounded-lg px-3 font-mono text-[13px] whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-selected:bg-secondary aria-selected:text-secondary-foreground">
                {one}
              </button>
            ))}
          </div>
          {button}
        </div>
      )}
      <div className="relative">
        <div id={`${id}code`} role={tabs.length ? "tabpanel" : "group"} aria-labelledby={tabs.length ? `${id}${at}` : undefined} aria-label={tabs.length ? undefined : "Code"} className="overflow-x-auto px-5 py-4 font-mono text-[13px] leading-7 whitespace-pre pointer-coarse:text-base pointer-coarse:leading-9">
          {text.split("\n").map((line, row) => (
            <div key={row} className={cn("w-max min-w-full", !tabs.length && "pr-10")}>
              {paint(line, row)}
              {!line && "\u200b"}
            </div>
          ))}
        </div>
        {!tabs.length && button}
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
