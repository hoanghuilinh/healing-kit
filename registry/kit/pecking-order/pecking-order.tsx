"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { GripDotsVerticalIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PeckingItem {
  id: string;
  title: string;
  note?: string;
  /** How much of the limit it takes, such as the hours it needs. */
  size: number;
}

export interface PeckingOrderProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** The list, if you keep it yourself. The first one matters most. */
  items?: PeckingItem[];
  defaultItems?: PeckingItem[];
  onItemsChange?: (items: PeckingItem[]) => void;
  /** How much fits. The line goes under the last thing that does. */
  limit?: number;
  /** What sizes are counted in. */
  unit?: string;
  heading?: string;
  /** The words on the line. */
  end?: string;
  /** Milliseconds for the others to make room. */
  duration?: number;
}

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/80";
const ease = "cubic-bezier(0.3, 0.9, 0.2, 1)";
const move = (items: PeckingItem[], id: string, to: number) => {
  const rest = items.filter((item) => item.id !== id);
  return [...rest.slice(0, to), items.find((item) => item.id === id)!, ...rest.slice(to)];
};
/** How many fit before the first one that does not, and how much they take together. */
const measure = (items: PeckingItem[], limit: number) => {
  let [count, sum] = [0, 0];
  for (const { size } of items) {
    if (sum + size > limit + 1e-9) break;
    [count, sum] = [count + 1, sum + size];
  }
  return [count, sum];
};

/** A list you put in order, with a line where the time runs out. Move something up, and see what has to wait. */
export function PeckingOrder({ ref, items: controlled, defaultItems = [], onItemsChange, limit = 8, unit = "h", heading = "In this order", end = "Time runs out here", duration = 280, className, onKeyDown, ...props }: PeckingOrderProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLOListElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [name, help] = [React.useId(), React.useId()];

  const [inner, setInner] = React.useState(defaultItems);
  const kept = controlled ?? inner;
  const [draft, setDraft] = React.useState<PeckingItem[] | null>(null);
  const [held, setHeld] = React.useState<string | null>(null);
  const [past, setPast] = React.useState<PeckingItem[][]>([]);
  const [waits, setWaits] = React.useState<string[]>([]);
  const [said, setSaid] = React.useState("");
  const [menu, setMenu] = React.useState<{ id: string; from: HTMLElement } | null>(null);
  const items = draft ?? kept;
  const [fits, used] = measure(items, limit);

  const spots = React.useRef(new Map<string, number>());
  const refocus = React.useRef<string | null>(null);
  const carry = React.useRef<{ place: () => void; stop: () => void } | null>(null);
  React.useEffect(() => () => carry.current?.stop(), []);

  // Whatever changed place glides there from where it was, the line too.
  React.useLayoutEffect(() => {
    const rows = Array.from(list.current!.children) as HTMLElement[];
    const before = spots.current;
    spots.current = new Map(rows.map((row) => [row.dataset.row!, row.offsetTop]));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const row of rows) {
      const from = before.get(row.dataset.row!);
      if (from === undefined || from === row.offsetTop || still || row.dataset.held) continue;
      const now = new DOMMatrix(getComputedStyle(row).transform).f;
      row.animate([{ transform: `translateY(${from - row.offsetTop + now}px)` }, { transform: "none" }], { duration, easing: ease });
    }
    carry.current?.place();
    if (refocus.current) list.current!.querySelector<HTMLElement>(`[data-row="${CSS.escape(refocus.current)}"] [data-grip]`)?.focus();
    refocus.current = null;
  }, [items, fits, held, duration]);

  /** What had a place before, and lost it to the one that moved. */
  const pushed = (next: PeckingItem[], id: string) => {
    const out = next.slice(measure(next, limit)[0]);
    return kept.slice(0, measure(kept, limit)[0]).filter((item) => item.id !== id && out.includes(item)).map((item) => item.title);
  };
  const save = (next: PeckingItem[], id: string, back = false) => {
    const at = next.findIndex((item) => item.id === id);
    const out = back ? [] : pushed(next, id);
    setPast(back ? past.slice(0, -1) : [...past.slice(-19), kept]);
    setInner(next);
    onItemsChange?.(next);
    setWaits(out);
    setSaid(`${next[at].title}, ${at + 1} of ${next.length}, ${at < measure(next, limit)[0] ? "fits" : "has to wait"}.${out.length ? ` Now waiting: ${out.join(", ")}.` : ""}`);
  };
  const send = (id: string, to: number) => {
    const from = kept.findIndex((item) => item.id === id);
    if (to === from || to < 0 || to >= kept.length) return;
    refocus.current = id;
    save(move(kept, id, to), id);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    const id = (last.find((item, i) => item.id !== kept[i]?.id && kept.some((other) => other.id === item.id)) ?? last[0]).id;
    // The button is gone after the last step, so the focus goes to what just moved.
    if (past.length === 1 || !(document.activeElement as HTMLElement | null)?.dataset.undo) refocus.current = id;
    save(last, id, true);
  };

  const grab = (event: React.PointerEvent<HTMLElement>, item: PeckingItem) => {
    // A finger on the row scrolls the page. On the grip it carries the row.
    const onGrip = Boolean((event.target as Element).closest("[data-grip]"));
    if (event.button !== 0 || held || (event.pointerType === "touch" && !onGrip)) return;
    const [row, box, pointer, from] = [event.currentTarget, list.current!, event.pointerId, { x: event.clientX, y: event.clientY }];
    const grip = event.clientY - row.getBoundingClientRect().top;
    let [y, going, frame, next] = [event.clientY, false, 0, kept];

    const top = () => {
      const at = y - grip - box.getBoundingClientRect().top;
      const most = box.offsetHeight - row.offsetHeight;
      // Past either end it only gives a little.
      return at < 0 ? at / 5 : at > most ? most + (at - most) / 5 : at;
    };
    const place = () => void (row.style.transform = `translateY(${top() - row.offsetTop}px)`);
    const aim = () => {
      const rows = next.map((one) => box.querySelector<HTMLElement>(`[data-row="${CSS.escape(one.id)}"]`)!);
      const own = rows.indexOf(row);
      const at = top();
      // A neighbor gives way once the row you hold covers its middle.
      const to = rows.filter((other, i) => other !== row && (i > own ? at + row.offsetHeight : at) > other.offsetTop + other.offsetHeight / 2).length;
      if (to === own) return;
      next = move(next, item.id, to);
      setDraft(next);
      setWaits(pushed(next, item.id));
    };
    const run = () => {
      // Near the top or the bottom of the window, the page comes along.
      const pull = y < 56 ? y - 56 : window.innerHeight - y < 56 ? y - window.innerHeight + 56 : 0;
      if (pull) window.scrollBy(0, pull / 5);
      aim();
      place();
      frame = requestAnimationFrame(run);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onEscape, true);
      carry.current = null;
    };
    const finish = (drop: boolean) => {
      stop();
      if (!going) return;
      // The click that ends a drag should not open the menu.
      const swallow = (click: MouseEvent) => click.stopPropagation();
      window.addEventListener("click", swallow, true);
      setTimeout(() => window.removeEventListener("click", swallow, true), 0);
      const left = row.getBoundingClientRect().top;
      row.style.transform = "";
      setHeld(null);
      setDraft(null);
      if (drop && next !== kept) save(next, item.id);
      else setWaits([]);
      requestAnimationFrame(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        row.animate([{ transform: `translateY(${left - row.getBoundingClientRect().top}px)`, zIndex: 2 }, { transform: "none", zIndex: 2 }], { duration: 220, easing: ease });
      });
    };
    const onMove = (moved: PointerEvent) => {
      if (moved.pointerId !== pointer) return;
      y = moved.clientY;
      if (!going) {
        if (Math.hypot(moved.clientX - from.x, y - from.y) < 5) return;
        going = true;
        setHeld(item.id);
        setDraft(next);
        frame = requestAnimationFrame(run);
      }
      moved.preventDefault();
    };
    const onUp = (up: PointerEvent) => up.pointerId === pointer && finish(up.type === "pointerup");
    const onEscape = (key: KeyboardEvent) => {
      if (key.key !== "Escape" || !going) return;
      key.stopPropagation();
      finish(false);
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onEscape, true);
    carry.current = { place: () => going && place(), stop };
  };

  const much = (size: number) => `${Number(size.toFixed(2))} ${unit}`;
  const line = (
    <li key="line" data-row="line" className="relative py-3 select-none">
      {/* The line is a gauge: a stretch for each thing that fits, and dots for what is free. */}
      <div aria-hidden className="flex h-1 items-center">
        {items.slice(0, fits).map((item) => (
          <span
            key={item.id}
            className={cn("h-full border-r-2 border-background bg-foreground bg-clip-padding transition-[flex-grow,opacity] duration-300 first:rounded-l-full motion-reduce:transition-none motion-safe:starting:grow-0", held && held !== item.id && "opacity-30")}
            style={{ flex: `${item.size} 1 0` }}
          />
        ))}
        <span className="min-w-0 border-t-2 border-dotted border-foreground/40 transition-[flex-grow] duration-300 motion-reduce:transition-none" style={{ flex: `${Math.max(0, limit - used)} 1 0` }} />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4 text-sm">
        <p className="min-w-0 truncate font-medium">{waits.length ? `Now waiting: ${waits[0]}${waits.length > 1 ? ` and ${waits.length - 1} more` : ""}` : fits === items.length ? "Everything fits" : end}</p>
        <p className="shrink-0 text-muted-foreground tabular-nums">
          {Number(used.toFixed(2))} of {much(limit)}
        </p>
      </div>
    </li>
  );
  const asked = menu ? kept.findIndex((item) => item.id === menu.id) : -1;

  return (
    <div
      ref={root}
      role="group"
      aria-labelledby={name}
      className={cn("w-full text-foreground", held && "cursor-grabbing select-none", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z" && past.length) {
          event.preventDefault();
          undo();
        }
      }}
      {...props}
    >
      <div className="flex h-11 items-center justify-between gap-4 pb-2">
        <h2 id={name} className="text-lg font-semibold tracking-tight">
          {heading}
        </h2>
        {past.length > 0 && !held && (
          <button type="button" data-undo onClick={undo} className={cn("h-9 rounded-full px-3 text-sm font-medium transition-[background-color,opacity] hover:bg-muted motion-safe:starting:opacity-0", focus)}>
            Undo
          </button>
        )}
      </div>
      <p id={help} className="sr-only">
        Arrow keys move it up or down. Enter opens a menu.
      </p>
      <p aria-live="assertive" className="sr-only">
        {said}
      </p>
      <ol ref={list} className="relative">
        {fits === 0 && line}
        {items.map((item, i) => (
          <React.Fragment key={item.id}>
            <li
              data-row={item.id}
              data-held={held === item.id || undefined}
              onPointerDown={(event) => grab(event, item)}
              onDragStart={(event) => event.preventDefault()}
              className="group relative py-0.75 text-sm select-none data-held:z-10"
            >
              <div
                className={cn(
                  "flex items-center gap-3 rounded-xl border bg-card pl-3.5 text-card-foreground transition-[box-shadow,scale,background-color] duration-200 group-data-held:scale-[1.02] group-data-held:shadow-xl motion-reduce:transition-none",
                  !held && "cursor-grab",
                  i >= fits && "border-dashed bg-transparent group-data-held:border-solid group-data-held:bg-card",
                )}
              >
                <span aria-hidden className={cn("w-4 shrink-0 text-center tabular-nums", i < fits ? "font-medium" : "text-muted-foreground")}>
                  {i + 1}
                </span>
                <div className={cn("min-w-0 flex-1 py-2.5 transition-colors motion-reduce:transition-none", i >= fits && "text-muted-foreground")}>
                  <p className="truncate font-medium">{item.title}</p>
                  {item.note && <p className="truncate text-muted-foreground">{item.note}</p>}
                </div>
                <span className={cn("shrink-0 tabular-nums", i >= fits && "text-muted-foreground")}>{much(item.size)}</span>
                <button
                  type="button"
                  data-grip
                  aria-label={`Move ${item.title}`}
                  aria-describedby={help}
                  aria-haspopup="menu"
                  aria-expanded={menu?.id === item.id}
                  onClick={(event) => setMenu({ id: item.id, from: event.currentTarget })}
                  onKeyDown={(event) => {
                    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }[event.key];
                    if (to === undefined) return;
                    event.preventDefault();
                    send(item.id, to);
                  }}
                  className={cn("grid min-h-11 w-11 shrink-0 cursor-[inherit] touch-none place-items-center self-stretch rounded-r-xl text-muted-foreground hover:text-foreground focus-visible:ring-inset", focus)}
                >
                  <GripDotsVerticalIcon size={18} />
                </button>
              </div>
            </li>
            {i + 1 === fits && line}
          </React.Fragment>
        ))}
      </ol>

      <Menu.Root open={Boolean(menu)} onOpenChange={(open) => !open && setMenu(null)}>
        <Menu.Portal>
          <Menu.Positioner anchor={menu?.from} align="end" sideOffset={4} collisionPadding={12} className="z-50">
            <Menu.Popup
              finalFocus={() => menu?.from ?? true}
              className="w-48 origin-(--transform-origin) rounded-2xl border bg-popover p-1.5 text-sm text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-96 data-ending-style:opacity-0 data-starting-style:scale-96 data-starting-style:opacity-0 motion-reduce:transition-none"
            >
              {(
                [
                  ["To the top", 0],
                  ["Up one", asked - 1],
                  ["Down one", asked + 1],
                  ["To the bottom", kept.length - 1],
                ] as const
              ).map(([words, to]) => (
                <Menu.Item
                  key={words}
                  disabled={to === asked || to < 0 || to >= kept.length}
                  onClick={() => menu && send(menu.id, to)}
                  className="flex min-h-10 cursor-default items-center rounded-xl px-3 outline-none data-disabled:opacity-40 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  {words}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
