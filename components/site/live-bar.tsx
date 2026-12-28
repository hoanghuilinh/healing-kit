"use client";

import * as React from "react";
import { CircleWarningIcon, LinkIcon, RedoIcon, UndoIcon } from "@healing-icons/react";

import { firstLines } from "@/lib/live";
import { cn } from "@/lib/utils";

import { CopyButton } from "./copy-button";
import { tool } from "./stage";
import type { LiveCode } from "./use-live-code";

const quiet = cn(tool, "disabled:pointer-events-none disabled:opacity-35");
const side = "relative h-9 rounded-full px-4 before:absolute before:inset-x-0 before:-inset-y-1 text-label text-muted-foreground enabled:hover:text-foreground disabled:opacity-45 max-[22.5rem]:px-2.5 aria-pressed:bg-background aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:opacity-100 aria-pressed:shadow-sm";

/** What is being worked on, the way back, and the way out. */
export function LiveBar({ live, title, children }: { live: LiveCode; title: string; children: React.ReactNode }) {
  const { edited, mine, swap, undo, redo, fits, link } = live;
  const both = edited || mine;
  return (
    <div className="flex items-center gap-1 max-lg:order-1 lg:col-span-2">
      <h1 className="truncate pr-4 text-lead font-medium max-lg:sr-only lg:mr-auto">{title}</h1>
      <button type="button" title="Undo" aria-label="Undo" disabled={!undo} onClick={() => undo?.()} className={quiet}><UndoIcon size={18} /></button>
      <button type="button" title="Redo" aria-label="Redo" disabled={!redo} onClick={() => redo?.()} className={quiet}><RedoIcon size={18} /></button>
      <div role="group" aria-label="Version" className="flex rounded-full bg-secondary p-1 max-lg:-order-1 max-lg:mr-auto lg:mx-2">
        <button type="button" aria-pressed={!edited} disabled={!both} onClick={() => edited && swap()} className={side}>Original</button>
        <button type="button" aria-pressed={edited} disabled={!both} title={both ? undefined : "Change something first"} onClick={() => mine && swap()} className={side}>Yours</button>
      </div>
      <CopyButton iconOnly icon={LinkIcon} text={link} disabled={!fits} label="Copy link to this version" title={fits ? "Copy link to this version" : "This version is too long for a link"} done="Link copied" className={cn(quiet, "lg:mr-2")} />
      {children}
    </div>
  );
}

/** Changes to start from. Each one shows which line does what. */
export function Tries({ live }: { live: LiveCode }) {
  return (
    <section aria-labelledby="tries" className="max-lg:order-2 max-lg:mt-3 lg:mt-3">
      <h2 id="tries" className="text-body font-medium">Try a change</h2>
      <p className="mt-0.5 text-label text-muted-foreground max-lg:hidden">Press one and see which line does it.</p>
      <div className="mt-2 flex gap-2 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:[scrollbar-width:none] max-lg:md:-mx-10 max-lg:md:px-10 lg:mt-3 lg:flex-wrap">
        {live.tries.map((one) => {
          const now = live.tried(one);
          return (
            <button key={one.name} type="button" aria-pressed={now === "on"} disabled={now === "gone"} title={now === "gone" ? "That line is different now" : undefined} onClick={() => live.toggle(one)} className="h-11 shrink-0 rounded-full border border-input px-4 text-label hover:bg-secondary disabled:pointer-events-none disabled:opacity-45 aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:h-9 lg:px-3.5">
              {one.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** More places than this are too many to name. */
const MANY = 4;

/** Says how the change is doing, and where to look. It takes the place of the name of the file. */
export function LiveHead({ live, still }: { live: LiveCode; /** Nothing runs in this browser. */ still: boolean }) {
  const { state, busy, trouble, ran, strayed, changes, parts, spot, look, textOf } = live;
  const first = firstLines(live.code, parts, live.edits);
  /** Goes to a line: to the end of it to go on typing, or only to see it. */
  const jump = (key: string, row: number, text: string, typing?: boolean) => {
    const rows = textOf(parts.find((part) => part.key === key)!).split("\n");
    const start = rows.slice(0, row).join("\n").length + (row ? 1 : 0);
    const end = start + rows[row].length;
    return <button type="button" onClick={() => look(key, typing ? [end, end] : [start + /^ */.exec(rows[row])![0].length, end], typing ? { focus: true } : { mark: true })} className="font-medium text-foreground underline underline-offset-4">{text}</button>;
  };
  return (
    <div className="border-b bg-card max-lg:sticky max-lg:top-[max(36svh,11rem)] max-lg:z-20">
      <div id="live-said" role="status" aria-busy={busy && !still} className="flex min-h-15 items-center gap-3 px-5 py-2 text-label text-pretty max-lg:min-h-19">
        {still ? (
          <p>Shaders cannot run in this browser, so nothing here checks your code. You can still change it and copy it.</p>
        ) : state === "broken" ? (
          <>
            <CircleWarningIcon size={18} className="shrink-0 text-destructive" />
            <p>
              {trouble?.part && trouble.line !== undefined && <>{jump(trouble.part, trouble.line, `Line ${first[trouble.part] + trouble.line}`, true)}: </>}
              {trouble?.text} {trouble?.tip && `${trouble.tip} `}
              <span className={cn("text-muted-foreground", trouble?.mend && "max-lg:hidden")}>The picture shows {ran ? "the last version that worked" : "the original"}.</span>
            </p>
            {trouble?.mend && (
              // Whoever is typing goes on typing. Whoever got here with the keyboard goes back to the code, since the button leaves.
              <button type="button" title="Fix it, or press Ctrl + ." onMouseDown={(event) => event.preventDefault()} onClick={(event) => live.mend(!event.detail || document.activeElement?.matches(".live-area"))} className="relative -mr-2 ml-auto h-9 shrink-0 rounded-full bg-primary px-4 font-medium text-primary-foreground before:absolute before:-inset-1 hover:opacity-85">
                Fix it
              </button>
            )}
          </>
        ) : (
          <p className="text-muted-foreground">
            {state === "trying" ? (
              "Trying your change…"
            ) : strayed ? (
              "That line is only here to read. The shaded ones are the shader, and yours to change."
            ) : ran ? (
              <>
                Your version is running.{" "}
                {changes.length > 0 && changes.length <= MANY ? (
                  <>
                    You changed line{" "}
                    {changes.map(({ key, row }, i) => (
                      <React.Fragment key={`${key} ${row}`}>
                        {i > 0 && (i < changes.length - 1 ? ", " : " and ")}
                        {jump(key, row, String(first[key] + row))}
                      </React.Fragment>
                    ))}
                    .
                  </>
                ) : (
                  "The lines you changed have a mark."
                )}
              </>
            ) : (
              "Change any of the shaded lines, and the picture follows. Press a number to get a slider."
            )}
          </p>
        )}
      </div>
      {parts.length > 1 && (
        <nav aria-label="Parts of the shader" className="-mt-1.5 flex overflow-x-auto px-3 pb-1.5 [scrollbar-width:none]">
          {parts.map(({ key }) => (
            <button key={key} type="button" aria-current={spot?.key === key || undefined} onClick={() => look(key, [0, 0], { start: true })} className="h-9 shrink-0 rounded-full px-2.5 font-mono text-label text-muted-foreground hover:text-foreground aria-current:text-foreground max-lg:h-11">
              {key.replaceAll(".", " ")}
            </button>
          ))}
        </nav>
      )}
      <p id="live-help" className="sr-only">Tab leaves the code. Alt with the up or down arrow changes the number the cursor is on. When a fix is offered, Control with the period key makes it.</p>
    </div>
  );
}
