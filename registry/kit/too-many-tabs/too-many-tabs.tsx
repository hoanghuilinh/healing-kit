"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { Popover } from "@base-ui/react/popover";
import { PlusIcon, UndoIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface OpenTab {
  id: string;
  title: string;
  icon?: React.ReactNode;
  /** Any color. The tab and its page get a light tint of it, or a deep one in the dark. */
  color?: string;
  /** A few more words, for the list of what was put away. */
  note?: string;
}

export interface TooManyTabsProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue" | "children"> {
  tabs?: OpenTab[];
  defaultTabs?: OpenTab[];
  /** Gets the whole list after a tab was closed, moved or brought back. */
  onTabsChange?: (tabs: OpenTab[]) => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string | undefined) => void;
  /** Adds a button for a new tab. */
  onAdd?: () => void;
  /** Width of a tab in use, in pixels. */
  wide?: number;
  /** Names the row of tabs. */
  label?: string;
  /** Shown when every tab is closed. */
  empty?: React.ReactNode;
  /** The page behind the open tab. */
  children?: React.ReactNode | ((tab: OpenTab) => React.ReactNode);
}

/** A forgotten tab still has room for its icon. */
const THIN = 41;
/** The pile at the end. */
const PILE = 52;
const GROWTH = 1.6;

/** Widths by how lately a tab was used, the latest first. The ones that find no room are left out. */
function share(room: number, count: number, wide: number) {
  const widths = (many: number, squeeze: number) => Array.from({ length: many }, (_, rank) => Math.max(THIN, wide - squeeze * GROWTH ** rank));
  const sum = (many: number, squeeze: number) => widths(many, squeeze).reduce((all, one) => all + one, 0);
  // On a phone the open tab may give away more of its width than on a desk.
  const most = Math.min(60, Math.max(20, 90 - room / 10));
  let many = count;
  while (many > 1 && sum(many, most) > room - (many < count ? PILE : 0)) many--;
  const space = room - (many < count ? PILE : 0);
  let [low, high] = [0, most];
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (sum(many, middle) > space) low = middle;
    else high = middle;
  }
  return widths(many, high);
}

const paper = "[--paper:color-mix(in_oklab,var(--tint)_26%,#fff)] dark:[--paper:color-mix(in_oklab,var(--tint)_32%,#161514)]";
const tint = (one?: OpenTab, more?: object) => ({ "--tint": one?.color ?? "var(--muted-foreground)", ...more }) as React.CSSProperties;
const button = "grid shrink-0 place-items-center rounded-full outline-none hover:bg-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/50";

/** Tabs for work that piles up. The ones in use stay readable, the forgotten ones sink. */
export function TooManyTabs({ tabs, defaultTabs = [], onTabsChange, value, defaultValue, onValueChange, onAdd, wide = 184, label = "Open tabs", empty = "Nothing is open.", children, className, ...props }: TooManyTabsProps) {
  const id = React.useId();
  const strip = React.useRef<HTMLDivElement>(null);
  const [ownTabs, setOwnTabs] = React.useState(defaultTabs);
  const list = tabs ?? ownTabs;
  const [own, setOwn] = React.useState(defaultValue);
  const open = list.find((one) => one.id === (value ?? own)) ?? list[0];

  // The latest one first. To begin with, whatever is next to the open tab counts as lately used.
  const [recent, setRecent] = React.useState(() => {
    const at = list.findIndex((one) => one === open);
    return list.map((one, i) => ({ id: one.id, far: Math.abs(i - at) })).sort((a, b) => a.far - b.far).map((one) => one.id);
  });
  if (open && recent[0] !== open.id) setRecent([open.id, ...recent.filter((one) => one !== open.id)]);
  const order = [...recent.filter((one) => list.some((tab) => tab.id === one)), ...list.map((one) => one.id).filter((one) => !recent.includes(one))];

  const [room, setRoom] = React.useState<number>();
  /** While the pointer is on the tabs and closing them, the widths stay as they are. */
  const [held, setHeld] = React.useState<Map<string, number>>();
  /** Tabs on their way out, and the tab each of them stood in front of. */
  const [gone, setGone] = React.useState<{ tab: OpenTab; before?: string; width: number }[]>([]);
  const [closed, setClosed] = React.useState<{ tab: OpenTab; at: number }[][]>([]);
  const [said, setSaid] = React.useState("");
  const [drag, setDrag] = React.useState<{ from: number; to: number; width: number }>();
  const press = React.useRef<{ x: number; at: number; boxes: DOMRect[]; to: number; live?: boolean }>(undefined);

  const shares = room === undefined ? undefined : share(room, list.length, wide);
  const widthOf = (one: string) => (shares ? (held?.get(one) ?? (held ? 0 : (shares[order.indexOf(one)] ?? 0))) : undefined);
  const away = shares ? list.filter((one) => !widthOf(one.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : [];

  React.useEffect(() => {
    const node = strip.current;
    if (!node) return;
    let last = -Infinity;
    const watch = new ResizeObserver(([entry]) => {
      const inside = entry.contentRect.width;
      if (!inside) return;
      // The first time, and while a window is being dragged, there is nothing to animate.
      node.toggleAttribute("data-still", last < 0 || performance.now() - last < 150);
      last = performance.now();
      setRoom(inside);
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  React.useEffect(() => {
    if (!gone.length) return;
    const swept = setTimeout(() => setGone([]), 260);
    return () => clearTimeout(swept);
  }, [gone]);

  const change = (next: OpenTab[]) => {
    strip.current?.removeAttribute("data-still");
    setOwnTabs(next);
    onTabsChange?.(next);
  };
  const pick = (next?: string, focus?: boolean) => {
    strip.current?.removeAttribute("data-still");
    setOwn(next);
    if (next !== open?.id) onValueChange?.(next);
    if (focus) requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus());
  };

  /** With `hold`, the next tab takes the place of the closed one, so its cross is already under the pointer. */
  const close = (ids: string[], { hold, focus }: { hold?: boolean; focus?: boolean } = {}) => {
    const leaving = list.map((tab, at) => ({ tab, at })).filter(({ tab }) => ids.includes(tab.id));
    if (!leaving.length) return;
    const next = list.filter((one) => !ids.includes(one.id));
    if (hold) {
      const now = new Map(list.map((one) => [one.id, widthOf(one.id) ?? 0]));
      const seen = list.filter((one) => now.get(one.id));
      const at = seen.findIndex((one) => one.id === ids[0]);
      const [heir, width] = [seen[at + 1], now.get(ids[0]) ?? 0];
      if (heir) now.set(heir.id, width);
      else if (seen[at - 1]) now.set(seen[at - 1].id, (now.get(seen[at - 1].id) ?? 0) + width);
      setHeld(now);
    }
    setGone([...gone, ...leaving.map(({ tab, at }) => ({ tab, width: widthOf(tab.id) ?? 0, before: list.slice(at + 1).find((one) => !ids.includes(one.id))?.id }))]);
    setClosed([...closed, leaving]);
    setSaid(leaving.length > 1 ? `Closed ${leaving.length} tabs` : `Closed ${leaving[0].tab.title}`);
    change(next);
    if (open && ids.includes(open.id)) pick(order.find((one) => !ids.includes(one)), focus);
    else if (focus) pick(open?.id, true);
  };

  const last = closed.at(-1);
  const reopen = () => {
    if (!last) return;
    setClosed(closed.slice(0, -1));
    setHeld(undefined);
    const back = last.filter(({ tab }) => !list.some((one) => one.id === tab.id));
    change(back.reduce((all, { tab, at }) => all.toSpliced(at, 0, tab), list));
    if (back.length) pick(back[0].tab.id);
  };

  /** Lets go of a tab over its new place. The page only learns of it when it has landed there. */
  const drop = (from: number, to: number) => {
    const node = strip.current?.querySelector<HTMLElement>("[data-held]");
    const land = () =>
      flushSync(() => {
        setDrag(undefined);
        if (from === to) return;
        change(list.toSpliced(from, 1).toSpliced(to, 0, list[from]));
        setSaid(`${list[from].title}, ${to + 1} of ${list.length}`);
      });
    const sizes = list.map((one) => widthOf(one.id) ?? 0);
    const add = (some: number[]) => some.reduce((sum, one) => sum + one, 0);
    const goal = to > from ? add(sizes.slice(from + 1, to + 1)) : -add(sizes.slice(to, from));
    const flight = node?.animate({ translate: `${goal}px` }, { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160, easing: "ease-out", fill: "forwards" });
    if (!node || !flight) return land();
    flight.finished.then(() => {
      land();
      node.style.translate = "";
      flight.cancel();
    }, land);
  };

  const keys = (event: React.KeyboardEvent<HTMLElement>, at: number) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const seen = list.filter((one) => widthOf(one.id) !== 0);
    const here = seen.indexOf(list[at]);
    const way = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[event.key];
    const goal = way ? seen[(here + way + seen.length) % seen.length] : event.key === "Home" ? seen[0] : event.key === "End" ? seen.at(-1) : undefined;
    if (way && event.shiftKey) {
      const to = list.indexOf(seen[here + way]);
      if (to >= 0) change(list.toSpliced(at, 1).toSpliced(to, 0, list[at]));
      if (to >= 0) setSaid(`${list[at].title}, ${to + 1} of ${list.length}`);
      requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus());
    } else if (goal) pick(goal.id, true);
    else if (event.key === "Delete" || event.key === "Backspace") close([list[at].id], { focus: true });
    else if (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)) reopen();
    else return;
    event.preventDefault();
  };

  const move = (event: React.PointerEvent<HTMLElement>) => {
    const grab = press.current;
    if (!grab) return;
    const node = event.currentTarget;
    let by = event.clientX - grab.x;
    if (!grab.live) {
      if (Math.abs(by) < 6 || list.length < 2) return;
      grab.live = true;
      node.setPointerCapture(event.pointerId);
    }
    const box = grab.boxes[grab.at];
    const seen = grab.boxes.filter((one) => one.width);
    by = Math.min(Math.max(by, seen[0].left - box.left), seen[seen.length - 1].right - box.right);
    node.style.translate = `${by}px`;
    // It takes the place of every tab whose middle it has passed.
    const middle = (one: DOMRect) => one.left + one.width / 2;
    let to = grab.at;
    grab.boxes.forEach((one, i) => {
      if (!one.width) return;
      if (i > grab.at && box.right + by > middle(one)) to = Math.max(to, i);
      if (i < grab.at && box.left + by < middle(one)) to = Math.min(to, i);
    });
    grab.to = to;
    if (drag?.to !== to) setDrag({ from: grab.at, to, width: box.width });
  };

  const renderTab = (one: OpenTab, at: number) => {
    const mine = one === open;
    const rank = order.indexOf(one.id);
    const size = widthOf(one.id);
    const low = Math.min(rank, 7);
    const aside = drag && at !== drag.from ? (at > drag.from && at <= drag.to ? -drag.width : at < drag.from && at >= drag.to ? drag.width : 0) : undefined;
    return (
      <div
        key={one.id}
        role="presentation"
        data-open={mine || undefined}
        data-held={(drag && at === drag.from) || undefined}
        onPointerEnter={(event) => {
          // How wide it has to be to show its whole name, and how far to the side if the row ends before that.
          const node = event.currentTarget;
          const text = node.querySelector<HTMLElement>("[data-name]");
          const end = (strip.current?.getBoundingClientRect().right ?? 0) - 12;
          const full = Math.max(node.offsetWidth - 3, (text?.scrollWidth ?? 0) + 54);
          node.style.setProperty("--full", `${full}px`);
          node.style.setProperty("--shift", `${Math.min(0, end - node.getBoundingClientRect().left - full)}px`);
        }}
        onPointerDown={(event) => {
          if (event.button || (event.target as Element).closest("[data-close]")) return;
          const boxes = [...(event.currentTarget.parentElement?.querySelectorAll("[data-tab]") ?? [])].map((other) => other.getBoundingClientRect());
          press.current = { x: event.clientX, at, boxes, to: at };
        }}
        onPointerMove={move}
        onPointerUp={() => {
          const grab = press.current;
          if (grab?.live) drop(grab.at, grab.to);
          else press.current = undefined;
        }}
        onPointerCancel={() => {
          if (press.current?.live) drop(press.current.at, press.current.at);
          press.current = undefined;
        }}
        onClickCapture={(event) => {
          // What ends a drag is not a click.
          if (press.current?.live) event.stopPropagation();
          press.current = undefined;
        }}
        onMouseDown={(event) => event.button === 1 && event.preventDefault()}
        onAuxClick={(event) => event.button === 1 && close([one.id], { hold: true })}
        data-tab
        className={cn(
          "group/tab @container relative h-full touch-pan-y transition-[width,visibility] duration-250 ease-out in-data-still:transition-none hover:z-6 data-held:z-7 data-open:z-20 motion-reduce:transition-none starting:w-0",
          paper,
          drag && "data-held:transition-none not-data-held:transition-[width,translate]",
        )}
        style={{
          ...tint(one, { "--low": low }),
          ...(size === undefined ? { width: wide, minWidth: THIN, flexShrink: Math.round(GROWTH ** rank * 100) / 100 } : { width: size, flexShrink: 0, visibility: size ? undefined : "hidden" }),
          ...(aside !== undefined && { translate: `${aside}px` }),
        }}
      >
        <button
          type="button"
          role="tab"
          id={`${id}-${one.id}`}
          aria-selected={mine}
          aria-controls={mine ? `${id}-page` : undefined}
          aria-keyshortcuts="Delete Shift+ArrowLeft Shift+ArrowRight"
          title={size && size > 88 ? one.title : undefined}
          tabIndex={mine ? 0 : -1}
          onClick={() => {
            setHeld(undefined);
            pick(one.id);
          }}
          onKeyDown={(event) => keys(event, at)}
          className="absolute inset-0 cursor-default text-left outline-none"
        >
          <span
            className={cn(
              "pointer-events-none absolute top-0 left-0 flex h-full w-[calc(100%-3px)] translate-y-[calc(var(--low)*1.7px)] items-center gap-2 rounded-t-xl bg-[color-mix(in_oklab,var(--paper),#000_calc(var(--low)*1.1%))] pr-2 pb-1 pl-3 text-sm font-medium shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_-1px_4px_rgb(0_0_0/0.05)] transition-[width,translate,background-color] duration-250 ease-out",
              "in-focus-visible:ring-2 in-focus-visible:ring-ring in-focus-visible:ring-inset motion-reduce:transition-none",
              // A narrow one shows its whole name over its neighbors. Nothing moves for it, so the next one is still where it was.
              "[@media(hover:hover)]:group-hover/tab:translate-y-0 [@media(hover:hover)]:group-hover/tab:delay-60 [@media(hover:hover)]:@max-[5.5rem]:group-hover/tab:w-(--full) [@media(hover:hover)]:@max-[5.5rem]:group-hover/tab:translate-x-(--shift)",
              // Two hollow corners, where the open tab grows out of its page.
              "group-data-open/tab:shadow-none group-data-open/tab:before:absolute group-data-open/tab:before:bottom-0 group-data-open/tab:before:-left-2.5 group-data-open/tab:before:size-2.5 group-data-open/tab:before:bg-[radial-gradient(circle_at_0_0,transparent_9.5px,var(--paper)_10px)] group-data-open/tab:after:absolute group-data-open/tab:after:-right-2.5 group-data-open/tab:after:bottom-0 group-data-open/tab:after:size-2.5 group-data-open/tab:after:bg-[radial-gradient(circle_at_100%_0,transparent_9.5px,var(--paper)_10px)]",
            )}
          >
            <span aria-hidden className="grid size-4.5 shrink-0 place-items-center text-[color-mix(in_oklab,var(--tint)_70%,#000)] dark:text-[color-mix(in_oklab,var(--tint)_60%,#fff)] *:size-4.5">
              {one.icon}
            </span>
            <span data-name className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,#000_calc(100%-0.75rem),transparent)] whitespace-nowrap transition-opacity duration-150 @max-[4rem]:opacity-0 [@media(hover:hover)]:group-hover/tab:opacity-100">
              {one.title}
            </span>
          </span>
        </button>
        <span
          aria-hidden
          data-close
          onClick={() => close([one.id], { hold: true })}
          className="absolute top-0 right-0 hidden h-10 w-9 place-items-center @min-[5.5rem]:group-data-open/tab:grid [@media(hover:hover)]:@min-[5.5rem]:group-hover/tab:grid"
        >
          <span className="grid size-6 place-items-center rounded-full bg-(--paper) hover:bg-[color-mix(in_oklab,var(--paper),var(--foreground)_14%)]">
            <XmarkIcon className="size-3.5" />
          </span>
        </span>
      </div>
    );
  };

  /** A closed tab drops into the folder while the others close the gap. */
  const ghosts = (before?: string) =>
    gone
      .filter((one) => one.before === before)
      .map(({ tab, width }) => (
        <div key={`gone-${tab.id}`} aria-hidden style={tint(tab, { "--was": `${width}px` })} className={cn("relative w-0 shrink-0 transition-[width] duration-250 ease-out motion-reduce:hidden starting:w-(--was)", paper)}>
          <span className="absolute top-0 left-0 flex h-full w-[calc(var(--was)-3px)] translate-y-full items-center overflow-clip rounded-t-xl bg-(--paper) px-3 text-sm font-medium whitespace-nowrap transition-[translate] duration-250 ease-in starting:translate-y-0">{tab.title}</span>
        </div>
      ));

  return (
    <div className={cn("isolate flex flex-col", className)} {...props}>
      <div className="flex h-12 items-end px-5 sm:px-7">
        <div ref={strip} onPointerLeave={() => setHeld(undefined)} className="-mx-3 flex h-11 min-w-0 flex-1 overflow-x-clip px-3">
          <div role="tablist" aria-label={label} className="flex min-w-0 shrink">
            {list.map((one, at) => (
              <React.Fragment key={one.id}>
                {ghosts(one.id)}
                {renderTab(one, at)}
              </React.Fragment>
            ))}
            {ghosts()}
          </div>
          {away.length > 0 && <Pile tabs={away} onPick={(one) => pick(one)} onClose={(ids) => close(ids)} />}
        </div>
        {last && (
          <button type="button" onClick={reopen} aria-label={last.length > 1 ? `Bring back ${last.length} tabs` : `Bring back ${last[0].tab.title}`} title={last.length > 1 ? `Bring back ${last.length} tabs` : `Bring back ${last[0].tab.title}`} className={cn(button, "ml-1 mb-1 size-9")}>
            <UndoIcon aria-hidden className="size-4.5" />
          </button>
        )}
        {onAdd && (
          <button type="button" onClick={onAdd} aria-label="New tab" className={cn(button, "ml-1 mb-1 size-9")}>
            <PlusIcon aria-hidden className="size-4.5" />
          </button>
        )}
      </div>
      {/* For screen readers on a phone, which have no Delete key. */}
      {open && (
        <button type="button" tabIndex={-1} onClick={() => close([open.id])} className="sr-only">
          Close {open.title}
        </button>
      )}
      <div
        role={open ? "tabpanel" : undefined}
        id={`${id}-page`}
        aria-labelledby={open && `${id}-${open.id}`}
        tabIndex={open ? 0 : undefined}
        style={tint(open)}
        className={cn("relative z-10 min-h-0 flex-1 rounded-2xl bg-(--paper) shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_-3px_10px_-2px_rgb(0_0_0/0.12)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:rounded-[1.25rem]", paper)}
      >
        {open ? typeof children === "function" ? children(open) : children : <p className="grid h-full min-h-40 place-items-center text-foreground/70">{empty}</p>}
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

/** What found no room: a pile of folders, and a list of what is in it. */
function Pile({ tabs, onPick, onClose }: { tabs: OpenTab[]; onPick: (id: string) => void; onClose: (ids: string[]) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={`${tabs.length} more tabs`} className="group/pile relative h-full w-13 shrink-0 outline-none">
        {[2, 1, 0].map((deep) => (
          <span
            key={deep}
            style={{ ...tint(tabs[deep]), left: deep * 4, top: 12 - deep * 3 }}
            className={cn("absolute bottom-0 grid w-10 place-items-center rounded-t-xl bg-[color-mix(in_oklab,var(--paper),#000_7%)] text-sm font-medium shadow-[0_0_0_1px_rgb(0_0_0/0.06)] transition-[translate] duration-200 group-hover/pile:-translate-y-0.5 group-data-popup-open/pile:-translate-y-0.5 motion-reduce:transition-none", paper, deep > 0 && !tabs[deep] && "hidden", deep === 0 && "group-focus-visible/pile:ring-2 group-focus-visible/pile:ring-ring group-focus-visible/pile:ring-inset")}
          >
            {deep === 0 && `+${tabs.length}`}
          </span>
        ))}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className="flex max-h-[min(24rem,var(--available-height))] w-80 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) flex-col rounded-3xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="sr-only">Put away</Popover.Title>
            <ul className="-m-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
              {tabs.map((one) => (
                <li key={one.id} style={tint(one)} className={cn("relative flex items-center", paper)}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onPick(one.id);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-[1.125rem] p-2 pr-12 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[0.625rem] bg-(--paper) text-[color-mix(in_oklab,var(--tint)_70%,#000)] dark:text-[color-mix(in_oklab,var(--tint)_60%,#fff)] *:size-4.5">
                      {one.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{one.title}</span>
                      {one.note && <span className="block truncate text-sm text-muted-foreground">{one.note}</span>}
                    </span>
                  </button>
                  <button type="button" aria-label={`Close ${one.title}`} onClick={() => onClose([one.id])} className={cn(button, "absolute right-2 size-9")}>
                    <XmarkIcon aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            {tabs.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onClose(tabs.map((one) => one.id));
                }}
                className="mt-3 h-11 shrink-0 rounded-[1.125rem] bg-muted text-sm font-medium outline-none hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Close all {tabs.length}
              </button>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
