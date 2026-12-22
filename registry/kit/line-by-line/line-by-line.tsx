"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LineNote {
  /** First and last line it is about, counted from 1. */
  lines: [number, number];
  title: string;
  text: string;
}

export interface LineByLineProps extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  code: string;
  notes: LineNote[];
  /** Name of the file, above the code. */
  file?: string;
  /** Note that is open at first. -1 for none. */
  start?: number;
}

const KEYWORDS = "async|await|break|case|class|const|continue|def|default|do|else|export|extends|finally|fn|for|from|function|if|import|in|interface|let|new|null|of|return|static|switch|this|throw|true|false|try|type|undefined|var|while|yield";
const PARTS = new RegExp(`(\\/\\/.*$|(?:^|\\s)#\\s.*$|\\/\\*.*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${KEYWORDS})\\b|\\b(\\d[\\d_.]*)\\b|([A-Za-z_$][\\w$]*)(?=\\()`, "g");
const INK = ["text-muted-foreground italic", "text-[#0a6e4f] dark:text-[#7fd6b0]", "text-[#8a3ab9] dark:text-[#cf9df2]", "text-[#a3470d] dark:text-[#f0a873]", "text-[#1d5fb8] dark:text-[#8fbdf7]"];

/** Small on purpose: comments, strings, keywords, numbers and calls. Enough to read by, in most languages. */
function paint(line: string) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(PARTS)) {
    const at = match.index;
    if (at > last) out.push(line.slice(last, at));
    out.push(
      <span key={at} className={INK[match.slice(1).findIndex((part) => part !== undefined)]}>
        {match[0]}
      </span>,
    );
    last = at + match[0].length;
  }
  out.push(line.slice(last));
  return out;
}

/** Code that explains itself. Pick a note and its lines light up, or pick a line and find its note. */
export function LineByLine({ code, notes, file, start = 0, className, ...props }: LineByLineProps) {
  const [open, setOpen] = React.useState(start);
  const [copied, setCopied] = React.useState(false);
  const scroller = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = React.useId();
  const lines = code.replace(/\n$/, "").split("\n");
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (next: number, bring: boolean) => {
    setOpen(next);
    if (!bring) return;
    const box = scroller.current!;
    const row = box.querySelector<HTMLElement>(`[data-line="${notes[next].lines[0]}"]`)!;
    // Only the code moves, never the page.
    if (row.offsetTop < box.scrollTop || row.offsetTop > box.scrollTop + box.clientHeight - 80) box.scrollTo({ top: row.offsetTop - 40, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <div className={cn("grid w-full overflow-hidden rounded-2xl border bg-card text-card-foreground md:grid-cols-[minmax(0,1.6fr)_minmax(15rem,1fr)]", className)} {...props}>
      <div className="flex min-w-0 flex-col max-md:border-b md:border-r">
        <div className="relative flex h-12 shrink-0 items-center justify-between border-b pr-1 pl-5 text-sm">
          <span className="truncate font-mono text-xs">{file}</span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 1600);
            }}
            className="flex h-10 items-center gap-2 rounded-lg px-3 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
            {copied ? "Copied" : "Copy"}
          </button>
          <span role="status" className="sr-only">
            {copied && "Copied"}
          </span>
        </div>
        <div ref={scroller} tabIndex={0} role="region" aria-label={file ? `Code of ${file}` : "Code"} className="relative max-h-[28rem] flex-1 overflow-auto py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
          <pre className="w-max min-w-full font-mono text-[13px] leading-6">
            <code>
              {lines.map((line, i) => {
                const mine = notes.findIndex((note) => i + 1 >= note.lines[0] && i + 1 <= note.lines[1]);
                const lit = mine === open && open >= 0;
                return (
                  <span
                    key={i}
                    data-line={i + 1}
                    data-lit={lit || undefined}
                    onClick={() => mine >= 0 && !window.getSelection()?.toString() && pick(mine, false)}
                    className={cn("relative block pr-6 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary before:opacity-0 before:transition-opacity before:duration-200", "transition-colors duration-200 motion-reduce:transition-none data-lit:bg-accent data-lit:before:opacity-100", mine >= 0 && "cursor-pointer")}
                  >
                    <span aria-hidden className={cn("mr-4 inline-block w-12 text-right text-muted-foreground select-none", lit && "text-foreground")}>
                      {i + 1}
                    </span>
                    {paint(line)}
                    {"\n"}
                  </span>
                );
              })}
            </code>
          </pre>
        </div>
      </div>
      <ol className="p-2">
        {notes.map((note, i) => (
          <li key={note.title}>
            <button type="button" aria-expanded={open === i} aria-controls={`${id}${i}`} onClick={() => pick(i, true)} className="group/note flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="min-w-0 flex-1 font-medium">{note.title}</span>
              <span className="shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                <span className="sr-only">Lines </span>
                {note.lines[0] === note.lines[1] ? note.lines[0] : `${note.lines[0]}\u2013${note.lines[1]}`}
              </span>
            </button>
            <div id={`${id}${i}`} inert={open !== i} className={cn("grid transition-[grid-template-rows,opacity] duration-250 ease-out motion-reduce:transition-none", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
              <p className="min-h-0 overflow-hidden px-3 text-sm leading-relaxed text-pretty text-muted-foreground">
                {note.text}
                <span aria-hidden className="block h-3" />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
