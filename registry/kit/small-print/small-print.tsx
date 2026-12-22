"use client";

import * as React from "react";
import { ChevronDownIcon, CookieIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SmallPrintKind {
  id: string;
  title: string;
  /** What it is for, in one sentence. */
  text: string;
  /** What is stored, and for how long. */
  keeps: { name: string; time: string }[];
  /** The site does not work without it, so there is no switch. */
  needed?: boolean;
}

export interface SmallPrintProps extends Omit<React.ComponentProps<"section">, "children"> {
  kinds: SmallPrintKind[];
  title?: string;
  text?: React.ReactNode;
  /** Called with the ids that are allowed. */
  onChoose?: (allowed: string[]) => void;
  /** Remembers the answer under this name in localStorage. */
  storageKey?: string;
}

const listeners = new Set<() => void>();
const watch = (run: () => void) => {
  listeners.add(run);
  return () => void listeners.delete(run);
};
const read = (key?: string) => {
  try {
    return key ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

/** Cookie banner that plays fair. Yes and no are the same size, every cookie is listed, and the answer can be changed later. */
export function SmallPrint({ kinds, title = "What this site keeps", text = "You can say no. Everything still works.", onChoose, storageKey, className, ...props }: SmallPrintProps) {
  const id = React.useId();
  // "wait" on the server, so a returning visitor never sees the banner flash.
  const stored = React.useSyncExternalStore(watch, () => read(storageKey), () => "wait");
  const [answer, setAnswer] = React.useState<string[] | null>(null);
  const [again, setAgain] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [draft, setDraft] = React.useState<string[] | null>(null);
  const needed = kinds.filter((kind) => kind.needed).map((kind) => kind.id);
  const saved = answer ?? (stored && stored !== "wait" ? stored.split(",") : null);
  const picked = draft ?? saved ?? needed;
  const open = again || (!saved && stored !== "wait");
  const door = React.useRef<HTMLButtonElement>(null);
  const first = React.useRef<HTMLHeadingElement>(null);
  const kept = kinds.filter((kind) => picked.includes(kind.id)).reduce((sum, kind) => sum + kind.keeps.length, 0);

  const choose = (ids: string[]) => {
    setAnswer(ids);
    setDraft(null);
    setAgain(false);
    setMore(false);
    try {
      if (storageKey) window.localStorage.setItem(storageKey, ids.join(","));
    } catch {
      // Private windows may refuse. The answer still counts for this visit.
    }
    listeners.forEach((run) => run());
    onChoose?.(ids);
    requestAnimationFrame(() => door.current?.focus({ preventScroll: true }));
  };
  const button = "h-12 flex-1 rounded-xl border border-foreground/25 bg-background px-4 font-medium whitespace-nowrap outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50";

  if (!open)
    return (
      <button
        ref={door}
        type="button"
        onClick={() => {
          setAgain(true);
          requestAnimationFrame(() => first.current?.focus({ preventScroll: true }));
        }}
        className={cn("inline-flex h-11 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-[opacity,scale] duration-200 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none starting:scale-90 starting:opacity-0", stored === "wait" && !answer && "invisible")}
      >
        <CookieIcon size={18} />
        Cookies
      </button>
    );

  return (
    <section aria-labelledby={`${id}title`} className={cn("w-full max-w-md rounded-3xl border bg-popover p-2 text-sm text-popover-foreground shadow-xl transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:translate-y-4 starting:opacity-0", className)} {...props}>
      <div className="px-4 pt-4">
        <h2 ref={first} id={`${id}title`} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
          {title}
        </h2>
        <p className="mt-1 leading-relaxed text-muted-foreground">{text}</p>
        <button type="button" aria-expanded={more} aria-controls={`${id}list`} onClick={() => setMore(!more)} className="-ml-2 mt-2 inline-flex h-11 items-center gap-1.5 rounded-lg px-2 font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50">
          See all of it
          <ChevronDownIcon size={16} className={cn("transition-transform duration-250 motion-reduce:transition-none", more && "rotate-180")} />
        </button>
      </div>
      <div id={`${id}list`} inert={!more} className={cn("grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none", more ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden">
          <ul className="max-h-[min(22rem,45svh)] overflow-y-auto overscroll-contain px-2 pb-2" tabIndex={more ? 0 : -1} aria-label="Kinds">
            {kinds.map((kind) => {
              const on = picked.includes(kind.id);
              return (
                <li key={kind.id} className="border-t px-2 py-3.5">
                  <div className="flex items-center gap-4">
                    <h3 id={id + kind.id} className="flex-1 font-medium">
                      {kind.title}
                    </h3>
                    {kind.needed ? (
                      <span className="text-muted-foreground">Always on</span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-labelledby={id + kind.id}
                        onClick={() => setDraft(on ? picked.filter((one) => one !== kind.id) : [...picked, kind.id])}
                        className="group/switch relative h-7 w-12 shrink-0 rounded-full bg-foreground/45 transition-colors duration-200 outline-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:bg-primary motion-reduce:transition-none"
                      >
                        <span className="absolute top-1 left-1 size-5 rounded-full bg-background transition-transform duration-200 ease-out group-aria-checked/switch:translate-x-5 motion-reduce:transition-none" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 max-w-[42ch] leading-relaxed text-muted-foreground">{kind.text}</p>
                  <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
                    {kind.keeps.map((one) => (
                      <React.Fragment key={one.name}>
                        <dt className="font-mono">{one.name}</dt>
                        <dd className="text-right text-muted-foreground">{one.time}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="flex gap-2 p-2">
        {more ? (
          <button type="button" onClick={() => choose(picked)} className={cn(button, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")}>
            Keep {kept} {kept === 1 ? "cookie" : "cookies"}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => choose(needed)} className={button}>
              Only what it needs
            </button>
            <button type="button" onClick={() => choose(kinds.map((kind) => kind.id))} className={button}>
              All of it
            </button>
          </>
        )}
      </div>
    </section>
  );
}
