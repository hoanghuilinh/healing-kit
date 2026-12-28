"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { createPortal } from "react-dom";

import { firstLines, newRows, numberAt, numbersIn, partText, type LivePart } from "@/lib/live";
import { inkStyle, shaderRows, type Bit } from "@/lib/paint-shader";

import { stepOf } from "./keys";
import { PutBack, Slider } from "./knob-parts";
import type { LiveCode, Spot } from "./use-live-code";

/** How many letters a finger may miss a number by. */
const REACH = 2;

interface LiveTextProps {
  live: LiveCode;
  /** What the lines of the file are in. */
  view: React.RefObject<HTMLDivElement | null>;
}

/** The parts of a file that can change, each in the place of the lines it had. */
export function LiveText({ live, view }: LiveTextProps) {
  const { parts, held } = live;
  const [slots] = React.useState(() => parts.map(() => document.createElement("div")));

  React.useLayoutEffect(() => {
    const lines = parts.map(({ key }) => [...view.current!.querySelectorAll<HTMLElement>(`[data-live="${key}"]`)]);
    lines.forEach((own, i) => {
      own[0].before(slots[i]);
      own.forEach((line) => (line.hidden = true));
    });
    return () =>
      lines.forEach((own, i) => {
        slots[i].remove();
        own.forEach((line) => (line.hidden = false));
      });
  }, [parts, slots, view]);

  return (
    <>
      {parts.map((part, i) => createPortal(<Part part={part} live={live} view={view} />, slots[i], part.key))}
      <Popover.Root
        open={Boolean(held)}
        onOpenChange={(open, { reason, event }) => {
          // A press in the code is about the code: the part it lands in knows what to do.
          if (open || (reason === "outside-press" && slots.some((slot) => slot.contains(event.target as Node)))) return;
          live.letGo();
          if (reason === "escape-key" && held) live.look(held.key, [held.at, held.at + held.word.length], { focus: true });
        }}
      >
        <Popover.Portal>
          <Popover.Positioner anchor={() => view.current?.querySelector("[data-held]") ?? null} align="start" sideOffset={8} alignOffset={-16} collisionPadding={12} className="z-50 data-anchor-hidden:invisible">
            <Popover.Popup initialFocus={false} finalFocus={false} aria-label="Change this number" className="w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border bg-popover px-4 pt-3 pb-1.5 text-popover-foreground shadow-work transition-[opacity,translate] duration-150 data-ending-style:opacity-0 data-starting-style:-translate-y-1 data-starting-style:opacity-0 motion-reduce:transition-none">
              {held && (
                <Slider
                  name={`Line ${firstLines(live.code, parts, live.edits)[held.key] + live.textOf(parts.find(({ key }) => key === held.key)!).slice(0, held.at).split("\n").length - 1}`}
                  {...held.ruler}
                  value={Number.parseFloat(held.word)}
                  home={held.ruler.value}
                  shown={held.word}
                  back={held.word !== held.home && <PutBack name="the number" onClick={() => live.pull(held.ruler.value)} />}
                  onChange={live.pull}
                />
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}

/** Row and column of a place in the text. */
const placeIn = (text: string, at: number) => {
  const rows = text.slice(0, at).split("\n");
  return [rows.length - 1, rows.at(-1)!.length] as const;
};
/** How wide a letter is, and how tall a line. They all are the same. */
const measure = (drawn: HTMLElement) => ({ letter: drawn.querySelector("[data-ruler]")!.getBoundingClientRect().width / 100, tall: drawn.querySelector(".line")!.getBoundingClientRect().height });
/** Where each piece of a row starts. */
const starts = (row: Bit[]) => row.reduce<number[]>((all, [word]) => [...all, all.at(-1)! + word.length], [0]);

function Part({ part, live, view }: { part: LivePart } & LiveTextProps) {
  const { editing, held, spot, state, trouble } = live;
  const text = live.textOf(part);
  const was = partText(live.code, part);
  const rows = React.useMemo(() => shaderRows(text), [text]);
  const fresh = React.useMemo(() => newRows(was.split("\n"), text.split("\n")), [was, text]);
  const area = React.useRef<HTMLTextAreaElement>(null);
  const lines = React.useRef<HTMLDivElement>(null);
  const [over, setOver] = React.useState<number>();
  /** Whether a finger is doing the pressing. */
  const finger = React.useRef(false);

  const first = firstLines(live.code, live.parts, live.edits)[part.key];
  const bad = state === "broken" && trouble?.part === part.key ? trouble.line : undefined;
  const grabbed = held?.key === part.key ? placeIn(text, held.at) : undefined;
  const hovered = over === undefined ? undefined : placeIn(text, over);
  const marked = spot?.mark && spot.key === part.key ? [placeIn(text, spot.at[0])[0], placeIn(text, spot.at[1])[0]] : undefined;

  /** The number under a finger or a pointer. */
  const numberUnder = (event: { clientX: number; clientY: number }, reach = 0) => {
    const box = area.current!.getBoundingClientRect();
    const { letter, tall } = measure(lines.current!);
    const row = Math.floor((event.clientY - box.top) / tall);
    const col = (event.clientX - box.left) / letter;
    const all = text.split("\n");
    if (all[row] === undefined) return null;
    const start = all.slice(0, row).join("\n").length + (row ? 1 : 0);
    const far = ({ at, word }: { at: number; word: string }) => Math.max(0, at - col, col - at - word.length);
    const [near] = numbersIn(all[row]).sort((a, b) => far(a) - far(b));
    return near && far(near) <= reach ? { at: start + near.at, word: near.word } : null;
  };

  const go = React.useEffectEvent((to: Spot, drawn: HTMLElement, node: HTMLTextAreaElement | null) => {
    const [row, col] = placeIn(text, to.at[0]);
    reveal(view.current!, drawn, row, to);
    if (!node) return;
    if (to.focus) {
      node.focus({ preventScroll: true });
      node.setSelectionRange(...to.at);
    }
    uncover(view.current!, node, col * measure(drawn).letter, true);
  });
  // Only once the lines around it have made room for this part.
  React.useEffect(() => {
    if (spot?.key === part.key) go(spot, lines.current!, area.current);
  }, [spot, part.key]);

  // React has no word for these, and they are the same on every keyboard, the ones on a screen too.
  const before = React.useEffectEvent((event: InputEvent) => {
    if (!event.cancelable) return;
    const { selectionStart: from, selectionEnd: to } = event.currentTarget as HTMLTextAreaElement;
    const put = (word: string, start = from) => {
      event.preventDefault();
      live.write(part.key, text.slice(0, start) + word + text.slice(to), "", [start + word.length, start + word.length]);
    };
    const line = text.slice(text.lastIndexOf("\n", from - 1) + 1, from);
    if (event.inputType === "historyUndo" || event.inputType === "historyRedo") {
      event.preventDefault();
      live[event.inputType === "historyUndo" ? "undo" : "redo"]?.(true);
    }
    // A new line starts where the last one did, or further in after a brace. The brace that closes goes back out.
    if (event.inputType === "insertLineBreak") put(`\n${/^ */.exec(line)![0]}${/\{\s*$/.test(line) ? "  " : ""}`);
    if (event.inputType === "insertText" && event.data === "}" && /^ {2,}$/.test(line)) put("}", from - 2);
  });
  React.useEffect(() => {
    const node = area.current;
    node?.addEventListener("beforeinput", before);
    return () => node?.removeEventListener("beforeinput", before);
  }, [editing]);

  return (
    <div className="live relative" data-editing={editing || undefined}>
      <div ref={lines} aria-hidden={editing || undefined}>
        {rows.map((row, i) => (
          <span key={i} className="line" data-new={fresh.has(i) || undefined} data-bad={bad === i || undefined}>
            {row.map(([word, inks], j) => {
              const at = starts(row)[j];
              const [on, under] = [grabbed, hovered].map((place) => place?.[0] === i && place[1] === at);
              return <span key={j} style={inks && styled(inks)} data-held={on || undefined} data-tuned={on ? "" : undefined} data-over={under || undefined}>{word}</span>;
            })}
          </span>
        ))}
        <span data-ruler className="invisible absolute top-0 left-0 w-[100ch]" />
        {marked && <span key={spot!.run} className="live-mark" style={{ top: `${marked[0]}lh`, height: `${marked[1] - marked[0] + 1}lh` }} />}
      </div>
      {editing && (
        <textarea
          ref={area}
          value={text}
          aria-label={`Shader code, ${part.key.replaceAll(".", " ")}, from line ${first}`}
          aria-describedby="live-help"
          aria-invalid={bad !== undefined || undefined}
          aria-errormessage={bad === undefined ? undefined : "live-said"}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          translate="no"
          data-gramm="false"
          className="live-area"
          style={{ cursor: over === undefined ? undefined : "pointer" }}
          onChange={(event) => {
            const { inputType = "" } = event.nativeEvent as InputEvent;
            live.write(part.key, event.target.value, /^insertText|^insertComposition/.test(inputType) ? "type" : /^delete/.test(inputType) ? "delete" : "");
          }}
          onKeyDown={(event) => {
            const back = stepOf(event);
            if (back) {
              event.preventDefault();
              return live[back]?.(true);
            }
            if (event.key === "." && (event.ctrlKey || event.metaKey) && trouble?.mend) {
              event.preventDefault();
              return live.mend(true);
            }
            const way = event.altKey && { ArrowUp: 1, ArrowDown: -1 }[event.key];
            const found = way && numberAt(text, event.currentTarget.selectionStart);
            if (!found) return;
            event.preventDefault();
            live.nudge(part.key, found.at, found.word, way * (event.shiftKey ? 10 : 1));
          }}
          onSelect={(event) => {
            const { selectionStart, selectionEnd, selectionDirection } = event.currentTarget;
            uncover(view.current!, event.currentTarget, placeIn(text, selectionDirection === "backward" ? selectionStart : selectionEnd)[1] * measure(lines.current!).letter);
          }}
          onPointerDown={(event) => (finger.current = event.pointerType === "touch")}
          onPointerMove={(event) => event.pointerType === "mouse" && !event.buttons && setOver(numberUnder(event)?.at)}
          onPointerLeave={() => setOver(undefined)}
          onMouseDown={(event) => {
            // The first tap on a number is for its slider, and a keyboard would only be in the way. The second one is for typing.
            const found = finger.current && numberUnder(event, REACH);
            if (!found || (held?.key === part.key && held.at === found.at)) return;
            event.preventDefault();
            live.hold(part.key, found.at, found.word);
          }}
          onClick={(event) => {
            const { selectionStart: from, selectionEnd: to } = event.currentTarget;
            if (finger.current) return numberUnder(event, REACH) ? undefined : live.letGo();
            if (from !== to) return;
            const found = numberAt(text, from);
            if (!found) live.letGo();
            else if (held?.key !== part.key || held.at !== found.at) live.hold(part.key, found.at, found.word);
          }}
        />
      )}
    </div>
  );
}

const styled = (inks: [string, string]) => Object.fromEntries(inkStyle(inks).split(";").map((pair) => pair.split(":"))) as React.CSSProperties;

/** Brings a row into sight, clear of what lies over the edges of the screen. A row that can be seen already stays where it is, unless it is where the reading starts. */
function reveal(view: HTMLElement, drawn: HTMLElement, row: number, { start, focus }: Spot) {
  const own = view.scrollHeight > view.clientHeight + 1;
  const [box, frame] = [drawn.querySelectorAll(".line")[row].getBoundingClientRect(), view.getBoundingClientRect()];
  const head = view.previousElementSibling as HTMLElement;
  const top = own ? frame.top : Number.parseFloat(getComputedStyle(head).top) + head.offsetHeight;
  const bottom = own ? frame.bottom : innerHeight - 6 * box.height;
  if (!start && box.top >= top + box.height && box.bottom <= bottom - box.height) return;
  // Somebody who types is already in the next line by the time a slow move would arrive.
  const behavior = (focus && !start) || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  (own ? view : window).scrollBy({ top: box.top - top - (bottom - top) * (start ? 0.2 : 0.4), behavior });
}

/** Scrolls sideways to a place in a line. The numbers lie over the left edge, and the browser does not know that a cursor under them cannot be seen. */
function uncover(view: HTMLElement, area: HTMLElement, left: number, both?: boolean) {
  const numbers = area.getBoundingClientRect().left - view.getBoundingClientRect().left + view.scrollLeft;
  const room = view.clientWidth - numbers;
  if (left < view.scrollLeft || (both && left > view.scrollLeft + room * 0.9)) view.scrollLeft = Math.max(0, left - room * 0.4);
}
