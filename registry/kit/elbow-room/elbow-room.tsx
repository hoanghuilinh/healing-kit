"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ElbowRoomPanel {
  id: string;
  title: string;
  content: React.ReactNode;
  /** Beside the title, such as a count or a button. */
  aside?: React.ReactNode;
  /** Narrower than this, in pixels, and it folds up into a spine with its title on it. */
  min?: number;
  /** How much of the room it gets to begin with, next to the others. */
  share?: number;
  /** Never folds up. For the panel everything else is there for. */
  stays?: boolean;
}

export interface ElbowRoomProps extends Omit<React.ComponentProps<"div">, "children"> {
  panels: ElbowRoomPanel[];
  /** Keeps the layout under this name in localStorage, for the next visit. */
  remember?: string;
}

/** How people left it: how much of the room each panel has or had, which ones they folded, and which they used last. */
interface Desk {
  sizes: number[];
  folded: boolean[];
  used: number[];
}
interface Room {
  widths: number[];
  shut: boolean[];
}

const SPINE = 44;
const GAP = 8;
/** Below this width there is no room side by side: panels lie on top of each other, one open at a time. */
const STACK = 576;
const least = (panel: ElbowRoomPanel) => panel.min ?? 200;
const sum = (all: number[]) => all.reduce((total, one) => total + one, 0);

/** Fits the panels into the room there is. Whatever was used least lately folds up first. */
function arrange(room: number, panels: ElbowRoomPanel[], { sizes, folded, used }: Desk): Room {
  const shut = [...folded];
  const need = () => sum(panels.map((panel, i) => (shut[i] ? SPINE : least(panel))));
  for (const i of [...used].reverse()) if (need() > room && !panels[i].stays && shut.filter((one) => !one).length > 1) shut[i] = true;
  const widths: number[] = shut.map((one) => (one ? SPINE : 0));
  let rest = room - sum(widths);
  let free = panels.map((_, i) => i).filter((i) => !shut[i]);
  while (free.length) {
    const all = sum(free.map((i) => sizes[i]));
    const tight = free.length > 1 ? free.filter((i) => (rest * sizes[i]) / all < least(panels[i])) : [];
    if (!tight.length || tight.length === free.length) {
      for (const i of free) widths[i] = Math.max(0, (rest * sizes[i]) / all);
      break;
    }
    for (const i of tight) rest -= widths[i] = least(panels[i]);
    free = free.filter((i) => !tight.includes(i));
  }
  return { widths, shut };
}

/**
 * Moves the edge after panel `at`. The panel on one side grows, and the others make room for it:
 * the closest first, then the ones behind it. With no room left to give, they fold up, one after the other.
 */
function pull(start: Room, panels: ElbowRoomPanel[], at: number, by: number): Room & { strain?: [number, number] } {
  const [grows, first, way] = by > 0 ? [at, at + 1, 1] : [at + 1, at, -1];
  const [widths, shut] = [[...start.widths], [...start.shut]];
  const opens = least(panels[grows]) - SPINE;
  let want = Math.abs(by);
  if (shut[grows]) {
    if (want < opens / 2) return start;
    want = Math.max(want, opens);
  }
  let got = 0;
  let strain: [number, number] | undefined;
  for (let i = first; panels[i]; i += way) {
    if (shut[i]) continue;
    const gives = Math.max(0, Math.min(want - got, widths[i] - least(panels[i])));
    widths[i] -= gives;
    got += gives;
  }
  for (let i = first; panels[i] && got < want; i += way) {
    if (shut[i] || panels[i].stays) continue;
    const frees = widths[i] - SPINE;
    if (want - got < frees / 2) {
      strain = [i, (want - got) / (frees / 2)];
      break;
    }
    [widths[i], shut[i]] = [SPINE, true];
    got += frees;
  }
  if (shut[grows] && got < opens) return start;
  widths[grows] += got;
  shut[grows] = false;
  return { widths, shut, strain };
}

const place = (name: string) => `elbow-room:${name}`;
const read = (name?: string) => {
  try {
    return name ? localStorage.getItem(place(name)) : null;
  } catch {
    return null;
  }
};
/** Turns what was kept back into a layout, unless the panels are not the same any more. */
function recall(kept: string | null, panels: ElbowRoomPanel[]): Desk | null {
  if (!kept) return null;
  try {
    const all = JSON.parse(kept) as [string, number, boolean][];
    const own = panels.map((panel) => all.findIndex(([id]) => id === panel.id));
    if (all.length !== panels.length || own.includes(-1) || !all.every(([, size]) => size > 0)) return null;
    return { sizes: own.map((i) => all[i][1]), folded: own.map((i, k) => !!all[i][2] && !panels[k].stays), used: all.map(([id]) => panels.findIndex((panel) => panel.id === id)) };
  } catch {
    return null;
  }
}

const Hands = React.createContext<{ open: (id: string) => void; fold: (id: string) => void }>({ open: () => {}, fold: () => {} });
/** For what is inside a panel: opens another one, or folds one up. */
export const useElbowRoom = () => React.useContext(Hands);

/** Panels side by side that push each other around. Too narrow, and one folds up into a spine you can read. */
export function ElbowRoom({ ref, panels, remember, className, ...props }: ElbowRoomProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const id = React.useId();
  const kept = React.useSyncExternalStore(
    () => () => {},
    () => read(remember),
    () => null,
  );
  const [own, setOwn] = React.useState<Desk>();
  const [box, setBox] = React.useState<[number, number]>();
  const [glide, setGlide] = React.useState(false);
  const [strain, setStrain] = React.useState<[number, number]>();
  const hold = React.useRef<{ x: number; start: Room; at: number; changed: number; desk: Desk } | null>(null);

  const desk = React.useMemo<Desk>(() => {
    const shares = panels.map((panel) => panel.share ?? 1);
    return own?.sizes.length === panels.length ? own : (recall(kept, panels) ?? { sizes: shares.map((one) => one / sum(shares)), folded: panels.map(() => false), used: panels.map((_, i) => i).sort((a, b) => shares[b] - shares[a]) });
  }, [own, kept, panels]);
  const stacked = !!box && box[0] < STACK;
  const room = box ? box[0] - GAP * (panels.length - 1) : 0;
  const now = stacked ? { widths: panels.map(() => box[0]), shut: panels.map((_, i) => i !== desk.used[0]) } : arrange(room, panels, desk);

  React.useEffect(() => {
    const node = root.current!;
    const fit = new ResizeObserver(() => {
      if (!node.clientWidth) return;
      setGlide(false);
      setBox([node.clientWidth, node.clientHeight]);
    });
    fit.observe(node);
    return () => fit.disconnect();
  }, []);

  const keep = (next: Desk) => {
    setOwn(next);
    if (!remember) return;
    try {
      localStorage.setItem(place(remember), JSON.stringify(next.used.map((i) => [panels[i].id, Math.round(next.sizes[i] * 1e4) / 1e4, next.folded[i]])));
    } catch {}
  };
  /** How wide it was, before it folded up. */
  const before = (i: number) => Math.max(least(panels[i]), Math.min(room / 2, desk.sizes[i] * room));
  const lately = (i: number, used = desk.used) => [i, ...used.filter((one) => one !== i)];
  /** What is folded keeps the width it had, to come back to it. */
  const settle = (next: Room, from: Desk, i: number): Desk => ({ sizes: next.widths.map((wide, k) => (next.shut[k] ? from.sizes[k] : wide / room)), folded: next.shut, used: lately(i, from.used) });

  const unfold = (i: number) => {
    if (!now.shut[i]) return;
    setGlide(true);
    if (stacked) return keep({ ...desk, used: lately(i) });
    const [widths, shut] = [[...now.widths], [...now.shut]];
    widths[i] = before(i);
    shut[i] = false;
    // The widest one makes room for it.
    let lack = sum(widths) - room;
    for (const k of widths.map((_, k) => k).sort((a, b) => widths[b] - widths[a])) {
      if (shut[k] || k === i || lack <= 0) continue;
      const gives = Math.max(0, Math.min(lack, widths[k] - least(panels[k])));
      widths[k] -= gives;
      lack -= gives;
    }
    keep(settle({ widths, shut }, desk, i));
  };
  const last = now.shut.filter((one) => !one).length < 2;
  const fold = (i: number) => {
    if (now.shut[i] || panels[i].stays || last || stacked) return;
    setGlide(true);
    const [widths, shut] = [[...now.widths], [...now.shut]];
    shut[i] = true;
    const widest = widths.reduce((best, wide, k) => (!shut[k] && (best < 0 || wide > widths[best]) ? k : best), -1);
    widths[widest] += widths[i] - SPINE;
    widths[i] = SPINE;
    keep(settle({ widths, shut }, { ...desk, sizes: desk.sizes.map((size, k) => (k === i ? now.widths[i] / room : size)) }, widest));
  };
  const even = () => {
    setGlide(true);
    const shares = panels.map((panel) => panel.share ?? 1);
    keep({ ...desk, sizes: shares.map((one) => one / sum(shares)) });
  };
  const find = (name: string) => panels.findIndex((panel) => panel.id === name);
  const hands = { open: (name: string) => unfold(find(name)), fold: (name: string) => fold(find(name)) };

  const keys = (event: React.KeyboardEvent, at: number) => {
    const way = { ArrowLeft: -1, ArrowRight: 1, Home: -1, End: 1 }[event.key];
    if (event.key === "Enter") {
      const i = panels[at].stays ? at + 1 : at;
      if (now.shut[i]) unfold(i);
      else fold(i);
    } else if (way) {
      const all = event.key === "Home" || event.key === "End";
      const step = all ? sum(now.widths.map((wide, i) => (now.shut[i] || (way < 0 ? i > at : i <= at) ? 0 : Math.max(0, wide - least(panels[i]))))) : event.shiftKey ? 80 : 16;
      let next = pull(now, panels, at, way * step);
      // At the end of the room a key does not get stuck: it goes on until something folds, or opens.
      for (let far = step; !all && far < 900 && next.widths[at] === now.widths[at]; far += 16) next = pull(now, panels, at, way * far);
      setGlide(true);
      keep(settle(next, desk, way > 0 ? at : at + 1));
    } else return;
    event.preventDefault();
  };

  return (
    <Hands.Provider value={hands}>
      <div ref={root} data-glide={glide || undefined} className={cn("@container relative h-full min-h-80 w-full overflow-hidden", className)} {...props}>
        <div className="flex size-full flex-col gap-2 @xl:flex-row @xl:gap-0">
          {panels.map((panel, i) => {
            const shut = box ? now.shut[i] : desk.folded[i];
            const front = desk.used[0] === i;
            const fixed = panel.stays && !stacked;
            const inside = box && (stacked ? { height: box[1] - (panels.length - 1) * (SPINE + GAP) } : { width: shut ? before(i) : now.widths[i] });
            const size: React.CSSProperties = !box ? { ["--share" as string]: panel.share ?? 1, ["--min" as string]: `${least(panel)}px` } : stacked ? { height: shut ? SPINE : inside!.height } : { width: now.widths[i] };
            return (
              <React.Fragment key={panel.id}>
                {i > 0 && (
                  <div
                    role="separator"
                    tabIndex={stacked ? -1 : 0}
                    aria-orientation="vertical"
                    aria-label={`Between ${panels[i - 1].title} and ${panel.title}`}
                    aria-controls={`${id}${panels[i - 1].id}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={box ? Math.round((now.widths[i - 1] / Math.max(1, room)) * 100) : 0}
                    onKeyDown={(event) => keys(event, i - 1)}
                    onDoubleClick={even}
                    onPointerDown={(event) => {
                      if (event.button) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      hold.current = { x: event.clientX, start: now, at: i - 1, changed: -1e3, desk };
                    }}
                    onPointerMove={(event) => {
                      const held = hold.current;
                      if (!held) return;
                      const by = event.clientX - held.x;
                      if (!own && !by) return;
                      const next = pull(held.start, panels, held.at, by);
                      if (next.shut.some((one, k) => one !== now.shut[k])) held.changed = event.timeStamp;
                      // A panel that folds or opens glides there. The rest stays under the finger.
                      setGlide(event.timeStamp - held.changed < 260);
                      setStrain(next.strain);
                      setOwn(settle(next, held.desk, by > 0 ? held.at : held.at + 1));
                    }}
                    onLostPointerCapture={() => {
                      if (hold.current && own) keep(own);
                      hold.current = null;
                      setGlide(true);
                      setStrain(undefined);
                    }}
                    className="group/edge relative z-10 hidden w-2 shrink-0 cursor-col-resize touch-none outline-none select-none after:absolute after:-inset-x-1.5 after:inset-y-0 @xl:block"
                  >
                    <span className="absolute top-1/2 left-1/2 h-9 w-1 -translate-1/2 rounded-full bg-foreground/0 transition-[background-color,height] duration-200 group-hover/edge:bg-foreground/25 group-focus-visible/edge:h-16 group-focus-visible/edge:bg-ring group-active/edge:h-16 group-active/edge:bg-foreground/45 pointer-coarse:bg-foreground/20" />
                  </div>
                )}
                <div
                  data-panel={panel.id}
                  data-front={front || undefined}
                  data-shut={shut || undefined}
                  onPointerDownCapture={() => front || shut || setOwn({ ...desk, used: lately(i) })}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border bg-card text-card-foreground motion-safe:in-data-glide:transition-[width,height] motion-safe:in-data-glide:duration-300 motion-safe:in-data-glide:ease-[cubic-bezier(0.3,0.9,0.3,1)]",
                    box ? "flex-none" : "h-11 flex-none data-front:h-auto data-front:flex-1 @xl:h-auto @xl:min-w-(--min) @xl:flex-[var(--share)_1_0%]",
                  )}
                  style={size}
                >
                  <h2 id={`${id}${panel.id}-title`} className="absolute inset-x-0 top-0 z-1 h-11 text-sm font-medium has-[button]:in-data-shut:h-full">
                    {React.createElement(
                      fixed ? "span" : "button",
                      {
                        className: "group/title block size-full cursor-default text-left outline-none [button&]:cursor-pointer",
                        ...(fixed ? {} : { type: "button", "aria-expanded": !shut, "aria-controls": `${id}${panel.id}`, "aria-disabled": (!shut && (last || stacked)) || undefined, onClick: () => (shut ? unfold(i) : fold(i)) }),
                      },
                      <span
                        className={cn(
                          "absolute top-[21px] origin-left -translate-y-1/2 rounded-md px-1.5 py-1 leading-none whitespace-nowrap transition-[rotate,left,background-color] duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)] group-focus-visible/title:ring-3 group-focus-visible/title:ring-ring/50 motion-reduce:transition-none [button:not([aria-disabled])_&]:group-hover/title:bg-foreground/7",
                          shut && !stacked ? "left-[21px] rotate-90" : "left-2.5",
                        )}
                      >
                        {panel.title}
                      </span>,
                    )}
                  </h2>
                  <div
                    id={`${id}${panel.id}`}
                    inert={shut}
                    className="absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none"
                    style={{ ...inside, right: box ? "auto" : 0, bottom: stacked ? "auto" : 0, minWidth: stacked || !box ? "100%" : undefined, opacity: shut ? 0 : strain?.[0] === i ? 1 - strain[1] * 0.6 : 1 }}
                  >
                    {panel.aside && <div className="pointer-events-none absolute top-0 right-3.5 z-2 flex h-11 items-center text-sm text-muted-foreground *:pointer-events-auto">{panel.aside}</div>}
                    <div role="region" aria-labelledby={`${id}${panel.id}-title`} tabIndex={0} className="absolute inset-x-0 top-11 bottom-0 overflow-auto rounded-b-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
                      {panel.content}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Hands.Provider>
  );
}
