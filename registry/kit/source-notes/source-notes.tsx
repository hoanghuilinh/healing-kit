"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { ExternalLinkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SourceNote {
  title: string;
  /** Where it was found, such as "City library". */
  site?: string;
  url?: string;
  /** The passage the answer leans on. */
  quote?: string;
}

export interface SourceNotesProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The answer, with marks such as [1] or [1][3] right after the words they back. */
  text: string;
  /** Mark [1] is the first one. */
  sources: SourceNote[];
  /** Underline sentences that no source backs. */
  flag?: boolean;
  /** Heading over the list. */
  heading?: string;
}

interface Piece {
  words: string;
  /** Which sources back these words. Empty when none do. */
  from: number[];
}

const SENTENCE = /(?<=[.!?…]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{N}])/u;

/** Cuts an answer into paragraphs of pieces. A mark backs the sentence, or the part of one, right before it. */
function parse(text: string, count: number): Piece[][] {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((paragraph) => {
      // "until ten [1]." reads the same as "until ten.[1]"
      const tidy = paragraph.replace(/\s*((?:\[\d+\]\s*)+)([.,;:!?]*)/g, (_, marks: string, end: string) => end + marks.replace(/\s/g, "") + " ");
      const parts = tidy.split(/((?:\[\d+\])+)/);
      const pieces: Piece[] = [];
      for (let i = 0; i < parts.length; i += 2) {
        const from = [...new Set((parts[i + 1]?.match(/\d+/g) ?? []).map((n) => Number(n) - 1))].filter((n) => n < count && n >= 0);
        const sentences = parts[i].trim().split(SENTENCE).filter(Boolean);
        sentences.forEach((words, at) => pieces.push({ words, from: at === sentences.length - 1 ? from : [] }));
      }
      return pieces;
    });
}

const names = (from: number[], sources: SourceNote[]) => `${from.length > 1 ? "Sources" : "Source"} ${from.map((n) => n + 1).join(" · ")}: ${from.map((n) => sources[n].title).join(", and ")}`;

/** An answer that shows its working: press a mark to read the passage, or a source to see every line it backs. */
export function SourceNotes({ text, sources, flag = true, heading = "Sources", className, ...props }: SourceNotesProps) {
  const paragraphs = React.useMemo(() => parse(text, sources.length), [text, sources.length]);
  const [handle] = React.useState(() => Popover.createHandle<number[]>());
  const id = React.useId();
  const [open, setOpen] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<number | null>(null);
  const [near, setNear] = React.useState<number | null>(null);
  const lit = near ?? pinned;
  const pieces = paragraphs.flat();
  const bare = pieces.filter((piece) => !piece.from.length).length;

  return (
    <div className={cn("w-full", className)} {...props}>
      <div className="space-y-4 text-[1.0625rem] leading-8">
        {paragraphs.map((paragraph, p) => (
          <p key={p}>
            {paragraph.map((piece, i) => {
              const key = `${id}-${p}-${i}`;
              const on = lit !== null ? piece.from.includes(lit) : open === key;
              const cut = piece.words.lastIndexOf(" ") + 1;
              const ink = cn(
                "rounded-[3px] bg-[linear-gradient(color-mix(in_oklab,currentColor_13%,transparent),color-mix(in_oklab,currentColor_13%,transparent))] bg-no-repeat py-[0.2em] transition-[background-size,color] duration-300 ease-out motion-reduce:transition-none",
                on ? "bg-size-[100%_100%]" : "bg-size-[0%_100%]",
                lit !== null && !on && "text-muted-foreground",
                flag && !piece.from.length && "underline decoration-muted-foreground decoration-dotted decoration-1 underline-offset-[0.35em]",
              );
              if (!piece.from.length)
                return (
                  <React.Fragment key={key}>
                    <span className={ink}>{piece.words}</span>{" "}
                  </React.Fragment>
                );
              return (
                <React.Fragment key={key}>
                  <span className={ink}>{piece.words.slice(0, cut)}</span>
                  {/* The last word and its mark stay on one line. */}
                  <span className="whitespace-nowrap">
                    <span className={ink}>{piece.words.slice(cut)}</span>
                    <Popover.Trigger
                      handle={handle}
                      id={key}
                      payload={piece.from}
                      openOnHover
                      delay={120}
                      closeDelay={120}
                      aria-label={names(piece.from, sources)}
                      className="relative ml-1 inline-flex h-[1.65em] min-w-[1.65em] items-center justify-center rounded-full bg-secondary px-[0.5em] align-[0.22em] text-[0.6875rem] leading-none font-semibold text-secondary-foreground tabular-nums outline-none transition-colors duration-150 after:absolute after:-inset-2 hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-foreground data-popup-open:text-background motion-reduce:transition-none"
                    >
                      {piece.from.map((n) => n + 1).join(" · ")}
                    </Popover.Trigger>
                  </span>{" "}
                </React.Fragment>
              );
            })}
          </p>
        ))}
      </div>

      <Popover.Root
        handle={handle}
        onOpenChange={(next, details) => {
          setOpen(next ? (details.trigger?.id ?? null) : null);
          if (next) setPinned(null);
        }}
      >
        {({ payload }) => (
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} collisionPadding={16} className="z-50">
              <Popover.Popup className="w-80 max-w-[calc(100vw-2rem)] origin-(--transform-origin) divide-y rounded-2xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
                {(payload ?? []).map((n) => (
                  <div key={n} className="p-4">
                    {sources[n].quote && <blockquote className="mb-3 text-[0.9375rem] leading-6">“{sources[n].quote}”</blockquote>}
                    <SourceLine source={sources[n]} n={n} />
                  </div>
                ))}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        )}
      </Popover.Root>

      <section aria-label={heading} className="@container/notes mt-8">
        <h3 className="mb-1 text-sm font-semibold">{heading}</h3>
        <ol>
          {sources.map((source, n) => {
            const backs = pieces.filter((piece) => piece.from.includes(n)).length;
            const use = backs === 0 ? "Not used" : `Backs ${backs} ${backs === 1 ? "line" : "lines"}`;
            return (
              <li key={n} className="relative flex items-center gap-1 border-b last:border-b-0">
                <button
                  type="button"
                  aria-pressed={pinned === n}
                  onClick={() => {
                    setNear(null);
                    setPinned(pinned === n ? null : n);
                  }}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setNear(n)}
                  onPointerLeave={() => setNear(null)}
                  className="group/source flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-lg py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground tabular-nums transition-colors duration-150 group-hover/source:bg-foreground group-hover/source:text-background group-aria-pressed/source:bg-foreground group-aria-pressed/source:text-background motion-reduce:transition-none">
                    {n + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{source.title}</span>
                    <span className="block truncate text-muted-foreground">
                      {source.site}
                      <span className="@md/notes:hidden">{source.site && ". "}{use}</span>
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-muted-foreground @md/notes:block">{use}</span>
                </button>
                {source.url && <OpenLink source={source} />}
              </li>
            );
          })}
        </ol>
        {flag && bare > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            <span className="underline decoration-dotted decoration-1 underline-offset-4">Dotted lines</span> have no source. Check {bare === 1 ? "it" : "them"} yourself.
          </p>
        )}
      </section>
    </div>
  );
}

function SourceLine({ source, n }: { source: SourceNote; n: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground tabular-nums">{n + 1}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{source.title}</span>
        {source.site && <span className="block truncate text-muted-foreground">{source.site}</span>}
      </span>
      {source.url && <OpenLink source={source} />}
    </div>
  );
}

function OpenLink({ source }: { source: SourceNote }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open ${source.title} in a new tab`}
      className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ExternalLinkIcon size={18} />
    </a>
  );
}
