"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, FileIcon, MagnifierIcon, MenuIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { CommandBar } from "@/components/ui/command-bar";
import { ReadingTrail } from "@/components/ui/reading-trail";
import { Blanks, type Blank } from "@/components/ui/your-name-here";

export interface DocsPageLink {
  title: string;
  href: string;
  /** Other words people may look for. */
  words?: string[];
}

export interface DocsPageProps extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  brand: string;
  chapters: { title: string; pages: DocsPageLink[] }[];
  /** The `href` of the page that is open. */
  here: string;
  title: string;
  lead: React.ReactNode;
  /** A part with `step` gets a number that can be ticked off. */
  parts: { id: string; title: string; step?: boolean; content: React.ReactNode }[];
  /** Gaps in the code, filled in once for the whole page. */
  blanks?: Record<string, Blank>;
  /** The package manager to start with, or whatever else the tabs are about. */
  tab?: string;
  edited?: string;
  /** Asked at the end of the page. */
  question?: string;
  onAnswer?: (useful: boolean, words?: string) => void;
}

const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

// Finished steps are kept in the browser, so the page knows where you stopped.
const steps = (key: string) => `docs:${key}`;
const recall = (key: string) => {
  try {
    return Number(localStorage.getItem(steps(key)) ?? 0);
  } catch {
    return 0;
  }
};
const listen = (tell: () => void) => {
  window.addEventListener("storage", tell);
  window.addEventListener("docs-steps", tell);
  return () => {
    window.removeEventListener("storage", tell);
    window.removeEventListener("docs-steps", tell);
  };
};

function Shelf({ chapters, here, onPick }: Pick<DocsPageProps, "chapters" | "here"> & { onPick?: () => void }) {
  const id = React.useId();
  return chapters.map((chapter, i) => (
    <div key={chapter.title} className="mb-6">
      <p id={`${id}${i}`} className="mb-1.5 px-3 text-sm font-semibold">
        {chapter.title}
      </p>
      <ul aria-labelledby={`${id}${i}`}>
        {chapter.pages.map((page) => (
          <li key={page.href}>
            <a href={page.href} onClick={onPick} aria-current={page.href === here ? "page" : undefined} className={cn("block rounded-lg px-3 py-1.5 text-[15px] leading-6 text-muted-foreground hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground max-lg:py-2.5", ring)}>
              {page.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ));
}

/** Instructions you can follow with one hand on the keyboard: names are filled in once, finished steps are ticked off, and the page remembers where you stopped. */
export function DocsPage({ brand, chapters, here, title, lead, parts, blanks = {}, tab, edited, question = "Did this get you there?", onAnswer, className, ...props }: DocsPageProps) {
  const sheet = React.useRef<HTMLDialogElement>(null);
  const [open, setOpen] = React.useState<"" | "search" | "menu">("");
  const [answer, setAnswer] = React.useState<"" | "no" | "sent">("");
  const [words, setWords] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const id = React.useId();
  const done = React.useSyncExternalStore(listen, () => recall(here), () => 0);

  const pages = chapters.flatMap((chapter) => chapter.pages.map((page) => ({ ...page, chapter: chapter.title })));
  const at = pages.findIndex((page) => page.href === here);
  const [before, after] = [pages[at - 1], pages[at + 1]];
  const numbered = parts.filter((part) => part.step);
  const next = numbered[done];

  React.useEffect(() => {
    const box = sheet.current!;
    if (open) box.showModal();
    else box.close();
  }, [open]);
  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = (event.target as Element).closest?.("input, textarea, select, [contenteditable]");
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setOpen("search");
      }
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const finish = (count: number) => {
    setTouched(true);
    try {
      localStorage.setItem(steps(here), String(count));
    } catch {}
    window.dispatchEvent(new Event("docs-steps"));
  };

  const find = (
    <button type="button" onClick={() => setOpen("search")} aria-keyshortcuts="Meta+K Control+K /" className={cn("flex h-11 items-center gap-2.5 rounded-xl text-sm text-muted-foreground hover:text-foreground lg:h-10 lg:w-full lg:border lg:px-3 max-lg:w-11 max-lg:justify-center", ring)}>
      <MagnifierIcon size={18} className="shrink-0" />
      <span className="max-lg:sr-only">Search</span>
      <kbd aria-hidden className="ml-auto font-sans text-xs max-lg:hidden">⌘K</kbd>
    </button>
  );
  const name = (
    <a href="#top" className={cn("rounded-md text-lg font-semibold tracking-tight", ring)}>
      {brand}
    </a>
  );

  return (
    <Blanks blanks={blanks} tab={tab}>
      <div className={cn("bg-background text-foreground lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]", className)} {...props}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b bg-background px-2 lg:hidden">
          <button type="button" aria-label="All pages" onClick={() => setOpen("menu")} className={cn("grid size-11 place-items-center rounded-xl", ring)}>
            <MenuIcon size={20} />
          </button>
          {name}
          <span className="ml-auto">{find}</span>
        </header>
        <aside className="sticky top-0 flex h-svh flex-col border-r max-lg:hidden">
          <div className="grid gap-5 p-4 pt-6">
            <span className="px-3">{name}</span>
            {find}
          </div>
          <nav aria-label="All pages" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-8">
            <Shelf chapters={chapters} here={here} />
          </nav>
        </aside>

        <main id="top" className="mx-auto grid w-full max-w-[66rem] grid-cols-[minmax(0,1fr)] px-5 pt-10 pb-20 md:px-14 lg:pt-16 xl:grid-cols-[minmax(0,42rem)_12rem] xl:justify-between xl:gap-16 xl:pr-8 xl:pl-20">
          <article className="mx-auto w-full max-w-2xl text-[1.0625rem] leading-7.5">
            {at >= 0 && <p className="mb-3 text-sm text-muted-foreground">{pages[at].chapter}</p>}
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.025em] text-balance sm:text-5xl">{title}</h1>
            <div className="mt-5 text-xl leading-8 text-pretty text-muted-foreground">{lead}</div>
            {done > 0 && next && !touched && (
              <a href={`#${next.id}`} className={cn("mt-6 flex w-fit items-center gap-3 rounded-full bg-secondary py-2.5 pr-5 pl-4 text-[15px] leading-6 text-secondary-foreground", ring)}>
                <span className="size-2.5 rounded-full bg-[#2f8f5b]" />
                <span>
                  Step {done} is done. <span className="font-medium underline underline-offset-4">Go on with step {done + 1}</span>
                </span>
              </a>
            )}

            {parts.map((part) => {
              const step = numbered.indexOf(part) + 1;
              const ticked = step > 0 && step <= done;
              return (
                <section key={part.id} aria-labelledby={part.id} className="group/part relative pt-14">
                  {step > 0 && step < numbered.length && (
                    <span aria-hidden className="absolute top-25 -bottom-12 -left-[2.4375rem] w-0.5 overflow-hidden rounded-full bg-border max-md:hidden">
                      <span className={cn("block size-full origin-top bg-[#2f8f5b] transition-[scale] duration-500 ease-out motion-reduce:transition-none", !ticked && "scale-y-0")} />
                    </span>
                  )}
                  <div className="mb-3 flex items-start gap-3.5">
                    {step > 0 && (
                      <button
                        type="button"
                        aria-pressed={ticked}
                        aria-label={`Step ${step} is done`}
                        onClick={() => finish(ticked ? step - 1 : step)}
                        className={cn("relative grid size-9 shrink-0 place-items-center rounded-full border-2 text-[15px] leading-none font-semibold transition-colors duration-200 after:absolute after:-inset-1.5 md:absolute md:-left-14", ticked ? "border-[#2f8f5b] bg-[#2f8f5b] text-white" : "bg-background hover:border-foreground", ring)}
                      >
                        <span className={cn("col-start-1 row-start-1 transition-[scale,opacity] duration-200 motion-reduce:transition-none", ticked && "scale-50 opacity-0")}>{step}</span>
                        <CheckIcon size={18} className={cn("col-start-1 row-start-1 transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-reduce:transition-none", !ticked && "scale-50 opacity-0")} />
                      </button>
                    )}
                    <h2 id={part.id} tabIndex={-1} className="scroll-mt-20 text-2xl leading-9 font-semibold tracking-tight text-balance outline-none">
                      {part.title}
                    </h2>
                  </div>
                  <div className="[&>*+*]:mt-5 [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:whitespace-nowrap [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground">{part.content}</div>
                </section>
              );
            })}

            <div className="mt-16 rounded-3xl bg-muted p-6">
              {answer === "sent" ? (
                <p role="status" className="font-medium">
                  Thank you, that helps the next person.
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    onAnswer?.(false, words.trim());
                    setAnswer("sent");
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <p id={`${id}ask`} className="font-medium">
                      {answer === "no" ? "What was missing?" : question}
                    </p>
                    {!answer && (
                      <div role="group" aria-labelledby={`${id}ask`} className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onAnswer?.(true);
                            setAnswer("sent");
                          }}
                          className={cn("h-11 rounded-full border bg-background px-5 text-[15px] font-medium hover:border-foreground/40", ring)}
                        >
                          Yes
                        </button>
                        <button type="button" onClick={() => setAnswer("no")} className={cn("h-11 rounded-full border bg-background px-5 text-[15px] font-medium hover:border-foreground/40", ring)}>
                          Not quite
                        </button>
                      </div>
                    )}
                  </div>
                  {answer === "no" && (
                    <div className="mt-3 flex items-end gap-2">
                      <textarea autoFocus aria-labelledby={`${id}ask`} rows={2} value={words} onChange={(event) => setWords(event.target.value)} className={cn("min-h-18 min-w-0 flex-1 resize-none rounded-2xl border bg-background px-4 py-3 text-base leading-6", ring)} />
                      <button type="submit" disabled={!words.trim()} className={cn("h-11 rounded-full bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-opacity disabled:opacity-40", ring)}>
                        Send
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>

            <nav aria-label="Next to this page" className="mt-6 grid gap-3 sm:grid-cols-2">
              {before ? (
                <a href={before.href} className={cn("group rounded-3xl border p-5 leading-6 transition-colors hover:border-foreground/30", ring)}>
                  <ArrowLeftIcon size={18} className="mb-3 text-muted-foreground transition-[translate] group-hover:-translate-x-1 motion-reduce:transition-none" />
                  <span className="block text-sm text-muted-foreground">Before this</span>
                  <span className="font-medium">{before.title}</span>
                </a>
              ) : (
                <span className="max-sm:hidden" />
              )}
              {after && (
                <a href={after.href} className={cn("group rounded-3xl border p-5 text-right leading-6 transition-colors hover:border-foreground/30", ring)}>
                  <ArrowRightIcon size={18} className="mb-3 ml-auto text-muted-foreground transition-[translate] group-hover:translate-x-1 motion-reduce:transition-none" />
                  <span className="block text-sm text-muted-foreground">After this</span>
                  <span className="font-medium">{after.title}</span>
                </a>
              )}
            </nav>
            {edited && <p className="mt-8 text-sm text-muted-foreground">{edited}</p>}
          </article>

          <div className="max-xl:hidden">
            <div className="sticky top-16">
              <p className="mb-3 text-sm font-semibold">On this page</p>
              <ReadingTrail items={parts.map((part) => ({ id: part.id, title: part.title }))} />
            </div>
          </div>
        </main>

        <dialog
          ref={sheet}
          aria-label={open === "menu" ? "All pages" : "Search"}
          onClose={() => setOpen("")}
          onClick={(event) => event.target === event.currentTarget && setOpen("")}
          className={cn(
            "overscroll-contain bg-transparent text-foreground outline-none transition-[opacity,translate] duration-200 ease-out backdrop:bg-black/40 motion-reduce:transition-none starting:opacity-0",
            open === "menu" ? "fixed inset-y-0 right-auto left-0 h-full max-h-none w-[min(20rem,86vw)] starting:-translate-x-8" : "mx-auto mt-[12svh] mb-auto w-[min(36rem,calc(100vw-2rem))] max-w-none overflow-visible starting:-translate-y-3",
          )}
        >
          {open === "search" && (
            <CommandBar
              autoFocus
              aria-label="Search the docs"
              placeholder="Search the docs"
              items={[...pages.map((page) => ({ id: page.href, label: page.title, hint: page.chapter, keywords: page.words, group: page.chapter, icon: <FileIcon size={18} /> })), ...parts.map((part) => ({ id: `#${part.id}`, label: part.title, hint: "On this page", group: "On this page", icon: <FileIcon size={18} /> }))]}
              onSelect={(item) => {
                setOpen("");
                location.assign(item.id);
              }}
            />
          )}
          {open === "menu" && (
            <div className="flex h-full flex-col overflow-y-auto border-r bg-background p-2 pb-10">
              <button type="button" aria-label="Close" onClick={() => setOpen("")} className={cn("mb-3 grid size-11 shrink-0 place-items-center rounded-xl", ring)}>
                <XmarkIcon size={20} />
              </button>
              <nav aria-label="All pages" className="px-1">
                <Shelf chapters={chapters} here={here} onPick={() => setOpen("")} />
              </nav>
            </div>
          )}
        </dialog>
      </div>
    </Blanks>
  );
}
