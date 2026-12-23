"use client";

import * as React from "react";
import { CopyIcon, CheckIcon, PenWritingIcon, TrashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface MarginMark {
  id: string;
  /** Where the marked words begin and end, counted in letters from the start of the text. Easy to save. */
  start: number;
  end: number;
  /** Which of `colors`. */
  color: number;
  note?: string;
}

export interface MarginNoteProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** The marks. Leave it out to let the component keep them. */
  marks?: MarginMark[];
  defaultMarks?: MarginMark[];
  onMarksChange?: (marks: MarginMark[]) => void;
  /** Ink of the markers, as hex colors. */
  colors?: string[];
  /** Names of the inks, for screen readers. */
  colorNames?: string[];
  /** Shows notes next to the text when there is room for them. */
  margin?: boolean;
  /** Text that people can mark. */
  children: React.ReactNode;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const COLORS = ["#ffc94d", "#7fd6b4", "#ff9f8a"];
const NAMES = ["Yellow", "Green", "Coral"];

/** The place in the text that is `offset` letters from the start. */
function locate(root: HTMLElement, offset: number): [Text, number] | null {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let last: Text | null = null;
  while (walk.nextNode()) {
    last = walk.currentNode as Text;
    if (offset <= last.length) return [last, offset];
    offset -= last.length;
  }
  return last && [last, last.length];
}
function rangeOf(root: HTMLElement, start: number, end: number) {
  const [from, to] = [locate(root, start), locate(root, end)];
  if (!from || !to) return null;
  const range = document.createRange();
  range.setStart(...from);
  range.setEnd(...to);
  return range;
}
/** One box per line, however many pieces the line is made of. */
function lines(range: Range, home: DOMRect): Box[] {
  const rows: Box[] = [];
  for (const one of Array.from(range.getClientRects())) {
    if (one.width < 1) continue;
    const box = { x: one.left - home.left, y: one.top - home.top, width: one.width, height: one.height };
    const row = rows.find((other) => Math.abs(other.y + other.height / 2 - box.y - box.height / 2) < box.height / 2);
    if (!row) rows.push(box);
    else {
      const right = Math.max(row.x + row.width, box.x + box.width);
      row.x = Math.min(row.x, box.x);
      row.width = right - row.x;
    }
  }
  return rows;
}

/** Text people can mark with a pen and write next to. Select some words and the tools come to them. */
export function MarginNote({ ref, marks: controlled, defaultMarks = [], onMarksChange, colors = COLORS, colorNames = NAMES, margin = true, className, children, ...props }: MarginNoteProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const text = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState(defaultMarks);
  const marks = controlled ?? inner;
  const [boxes, setBoxes] = React.useState<Record<string, Box[]>>({});
  const [said, setSaid] = React.useState<Record<string, string>>({});
  /** The words under the tools: fresh ones, or a mark that is there already. */
  const [held, setHeld] = React.useState<{ start: number; end: number; id?: string; at: Box[]; under: boolean } | null>(null);
  const [writing, setWriting] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [fresh, setFresh] = React.useState<string | null>(null);
  const [width, setWidth] = React.useState(0);

  const change = (next: MarginMark[]) => {
    setInner(next);
    onMarksChange?.(next);
  };

  const measure = React.useEffectEvent((host: HTMLElement) => {
    const home = host.getBoundingClientRect();
    setWidth(home.width);
    const found = marks.map((mark) => [mark.id, rangeOf(host, mark.start, mark.end)] as const);
    setBoxes(Object.fromEntries(found.map(([id, range]) => [id, range ? lines(range, home) : []])));
    setSaid(Object.fromEntries(found.map(([id, range]) => [id, range?.toString() ?? ""])));
  });
  React.useLayoutEffect(() => {
    // The first measure happens when the observer starts, and again each time the lines may break elsewhere.
    const host = text.current!;
    const watch = new ResizeObserver(() => measure(host));
    watch.observe(host);
    return () => watch.disconnect();
  }, [marks]);

  const close = () => {
    setHeld(null);
    setWriting(null);
    setCopied(false);
  };

  /** A finger has the phone's own menu above it, and near the top of the screen there is no room there. */
  const below = (host: HTMLElement, at: Box[]) => window.matchMedia("(pointer: coarse)").matches || host.getBoundingClientRect().top + (at[0]?.y ?? 0) < 72;

  // Reads the selection once the hand is off the mouse, so the tools never run after it.
  const read = React.useEffectEvent((host: HTMLElement) => {
    const picked = window.getSelection();
    if (!picked || picked.isCollapsed || !picked.rangeCount) return;
    const range = picked.getRangeAt(0);
    if (!host.contains(range.commonAncestorContainer) || !picked.toString().trim()) return;
    const before = document.createRange();
    before.selectNodeContents(host);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length;
    setWriting(null);
    setCopied(false);
    const at = lines(range, host.getBoundingClientRect());
    setHeld({ start, end: start + range.toString().length, at, under: below(host, at) });
  });
  React.useEffect(() => {
    const [node, host] = [root.current!, text.current!];
    let down = false;
    let wait: ReturnType<typeof setTimeout>;
    const later = (time: number) => {
      clearTimeout(wait);
      wait = setTimeout(() => !down && read(host), time);
    };
    const press = (event: PointerEvent) => {
      down = true;
      if (!node.contains(event.target as Node)) close();
    };
    const lift = () => {
      down = false;
      later(0);
    };
    // Phones and keyboards change the selection without a press.
    const turn = () => later(250);
    document.addEventListener("pointerdown", press);
    document.addEventListener("pointerup", lift);
    document.addEventListener("pointercancel", lift);
    document.addEventListener("selectionchange", turn);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", lift);
      document.removeEventListener("pointercancel", lift);
      document.removeEventListener("selectionchange", turn);
    };
  }, []);

  const mark = held?.id ? marks.find((one) => one.id === held.id) : undefined;
  /** Draws the held words, or changes the mark that is there. New ink over old ink becomes one mark. */
  const draw = (color: number, note?: string) => {
    if (!held) return;
    if (mark) change(marks.map((one) => (one === mark ? { ...one, color, note: note === undefined ? one.note : note || undefined } : one)));
    else {
      const met = marks.filter((one) => one.start < held.end && one.end > held.start);
      const id = `${held.start}-${held.end}`;
      const notes = [...met.map((one) => one.note), note].filter(Boolean).join(" ");
      setFresh(id);
      change([
        ...marks.filter((one) => !met.includes(one)),
        { id, color, note: notes || undefined, start: Math.min(held.start, ...met.map((one) => one.start)), end: Math.max(held.end, ...met.map((one) => one.end)) },
      ].sort((a, b) => a.start - b.start));
    }
    window.getSelection()?.removeAllRanges();
    close();
  };
  const pick = (one: MarginMark) => {
    window.getSelection()?.removeAllRanges();
    setWriting(null);
    setCopied(false);
    const at = boxes[one.id] ?? [];
    setHeld({ start: one.start, end: one.end, id: one.id, at, under: below(text.current!, at) });
  };

  // The tools sit over the first line, and move sideways before they leave the text.
  const first = held?.at[0];
  const lastLine = held?.at.at(-1);
  const place = first && lastLine && { left: `clamp(0px, ${first.x + first.width / 2}px - 7.5rem, max(0px, ${width}px - 15rem))`, top: held.under ? lastLine.y + lastLine.height + 10 : first.y - 8 };

  // Notes keep to the height of their words, and step down when two want the same place.
  const noted = marks.filter((one) => one.note && boxes[one.id]?.length);

  return (
    <div
      ref={root}
      className={cn("@container relative", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && held) {
          window.getSelection()?.removeAllRanges();
          close();
        }
      }}
      {...props}
    >
      <div className={cn(margin && "@3xl:grid @3xl:grid-cols-[minmax(0,1fr)_13rem] @3xl:gap-10")}>
        <div className="relative isolate">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {marks.map((one) =>
              boxes[one.id]?.map((box, i, all) => (
                <span
                  key={`${one.id}${i}`}
                  className={cn("absolute rounded-[0.35em_0.2em_0.4em_0.15em] opacity-60 dark:opacity-40", held?.id === one.id && "opacity-90 dark:opacity-60")}
                  style={{
                    left: box.x - 3,
                    top: box.y,
                    width: box.width + 6,
                    height: box.height,
                    background: colors[one.color % colors.length],
                    transform: `rotate(${(((one.start + i * 7) % 5) - 2) * 0.12}deg)`,
                    animation: fresh === one.id ? `margin-note-ink ${220 / Math.sqrt(all.length)}ms ease-out ${(i * 220) / Math.sqrt(all.length)}ms backwards` : undefined,
                  }}
                />
              )),
            )}
            {/* While you write a note the words stay marked, though the selection is gone. */}
            {writing !== null && !mark && held?.at.map((box, i) => <span key={i} className="absolute rounded-sm bg-foreground/15" style={{ left: box.x, top: box.y, width: box.width, height: box.height }} />)}
          </div>
          <div
            ref={text}
            onClick={(event) => {
              if (!window.getSelection()?.isCollapsed) return;
              const home = event.currentTarget.getBoundingClientRect();
              const [x, y] = [event.clientX - home.left, event.clientY - home.top];
              const hit = marks.find((one) => boxes[one.id]?.some((box) => x >= box.x - 3 && x <= box.x + box.width + 3 && y >= box.y && y <= box.y + box.height));
              if (hit) pick(hit);
              else close();
            }}
          >
            {children}
          </div>
          {/* The same marks for the keyboard. */}
          {marks.map((one) => {
            const box = boxes[one.id]?.[0];
            return box && <button key={one.id} type="button" aria-label={`Marked: ${said[one.id]?.replace(/[\s.]+$/, "")}${one.note ? `. Note: ${one.note}` : ""}`} onClick={() => pick(one)} className="pointer-events-none absolute rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring" style={{ left: box.x - 3, top: box.y, width: box.width + 6, height: box.height }} />;
          })}
          {held && place && (
            <div
              role="toolbar"
              aria-label="Marked words"
              className={cn("absolute z-20 w-60", !held.under && "-translate-y-full")}
              style={place}
              // Keeps the selection while the tools are used.
              onPointerDown={(event) => (event.target as HTMLElement).tagName !== "TEXTAREA" && event.preventDefault()}
            >
              <div className="rounded-2xl border bg-popover p-1 text-popover-foreground shadow-xl transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.25,1.3,0.45,1)] starting:scale-90 starting:opacity-0 motion-reduce:transition-none">
                {writing === null ? (
                  <>
                    <div className="flex items-center">
                      {colors.map((ink, i) => (
                        <button key={ink} type="button" aria-label={`${colorNames[i] ?? `Ink ${i + 1}`} marker`} aria-pressed={mark?.color === i} onClick={() => draw(i)} className="grid size-10 place-items-center rounded-xl outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                          <span className={cn("size-5 rounded-full transition-[scale] duration-150", mark?.color === i && "ring-2 ring-foreground ring-offset-2 ring-offset-popover")} style={{ background: ink }} />
                        </button>
                      ))}
                      <span aria-hidden className="mx-1 h-6 w-px bg-border" />
                      <button type="button" aria-label={mark?.note ? "Change the note" : "Write a note"} onClick={() => setWriting(mark?.note ?? "")} className="grid h-10 flex-1 place-items-center rounded-xl outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                        <PenWritingIcon size={20} />
                      </button>
                      {mark ? (
                        <button
                          type="button"
                          aria-label="Rub it out"
                          onClick={() => {
                            change(marks.filter((one) => one !== mark));
                            close();
                          }}
                          className="grid h-10 flex-1 place-items-center rounded-xl outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          <TrashIcon size={20} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={copied ? "Copied" : "Copy"}
                          onClick={async () => {
                            await navigator.clipboard?.writeText(rangeOf(text.current!, held.start, held.end)?.toString() ?? "").catch(() => {});
                            setCopied(true);
                          }}
                          className="grid h-10 flex-1 place-items-center rounded-xl outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {copied ? <CheckIcon size={20} /> : <CopyIcon size={20} />}
                        </button>
                      )}
                    </div>
                    {mark?.note && <p className={cn("border-t px-3 py-2 text-sm leading-5.5", margin && "@3xl:hidden")}>{mark.note}</p>}
                  </>
                ) : (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      draw(mark?.color ?? 0, writing.trim());
                    }}
                  >
                    <textarea
                      autoFocus
                      aria-label="Note"
                      rows={3}
                      value={writing}
                      onChange={(event) => setWriting(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                          event.preventDefault();
                          event.currentTarget.form!.requestSubmit();
                        }
                      }}
                      placeholder="What about it?"
                      className="block w-full resize-none rounded-xl bg-transparent px-3 py-2 text-base leading-6 outline-none placeholder:text-muted-foreground md:text-sm md:leading-5.5"
                    />
                    <div className="flex justify-end gap-1 p-1">
                      <button type="button" onClick={() => setWriting(null)} className="h-9 rounded-full px-3.5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                        Back
                      </button>
                      <button type="submit" className="h-9 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                        Keep it
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
        {margin && <Notes noted={noted} boxes={boxes} colors={colors} open={held?.id} onPick={pick} />}
      </div>
      <style href="margin-note" precedence="medium">{`@keyframes margin-note-ink{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@media(prefers-reduced-motion:reduce){[style*="margin-note-ink"]{animation:none!important}}`}</style>
    </div>
  );
}

function Notes({ noted, boxes, colors, open, onPick }: { noted: MarginMark[]; boxes: Record<string, Box[]>; colors: string[]; open?: string; onPick: (mark: MarginMark) => void }) {
  const list = React.useRef<HTMLUListElement>(null);
  React.useLayoutEffect(() => {
    let free = 0;
    for (const item of Array.from(list.current!.children) as HTMLElement[]) {
      const top = Math.max(free, Number(item.dataset.top));
      item.style.translate = `0 ${top}px`;
      free = top + item.offsetHeight + 12;
    }
  }, [noted, boxes]);
  return (
    <ul ref={list} aria-label="Notes" className="relative hidden @3xl:block">
      {noted.map((one) => (
        <li key={one.id} data-top={boxes[one.id][0].y} className="absolute inset-x-0 top-0 transition-[translate] duration-300 ease-out motion-reduce:transition-none">
          <button type="button" onClick={() => onPick(one)} className={cn("relative block w-full rounded-lg py-0.5 pr-2 pl-3.5 text-left text-sm leading-5.5 text-foreground/80 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", open === one.id && "text-foreground")}>
            <span aria-hidden className="absolute inset-y-0 left-0 w-0.75 rounded-full" style={{ background: colors[one.color % colors.length] }} />
            {one.note}
          </button>
        </li>
      ))}
    </ul>
  );
}
