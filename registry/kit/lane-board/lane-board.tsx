"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Menu } from "@base-ui/react/menu";
import { GripDotsVerticalIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Lane {
  id: string;
  title: string;
  /** The most cards it takes. A full lane refuses more. */
  limit?: number;
}

export interface LaneCard {
  id: string;
  /** Id of the lane it is in. */
  lane: string;
  title: string;
  note?: string;
}

export interface LaneBoardProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  lanes: Lane[];
  /** The cards, if you keep them yourself. Cards in one lane show in the order they come here. */
  cards?: LaneCard[];
  defaultCards?: LaneCard[];
  onCardsChange?: (cards: LaneCard[]) => void;
  /** Draws the inside of a card your way. */
  renderCard?: (card: LaneCard) => React.ReactNode;
  /** How far a card leans while you swing it, in degrees. */
  lean?: number;
  /** Milliseconds for the other cards to make room. */
  duration?: number;
  "aria-label"?: string;
}

/** Puts a card at a place in a lane, counted without the card itself. */
function put(cards: LaneCard[], id: string, lane: string, index: number) {
  const card = cards.find((item) => item.id === id);
  if (!card) return cards;
  const rest = cards.filter((item) => item.id !== id);
  const next = rest.filter((item) => item.lane === lane)[index];
  const at = next ? rest.indexOf(next) : rest.findLastIndex((item) => item.lane === lane) + 1 || rest.length;
  return [...rest.slice(0, at), { ...card, lane }, ...rest.slice(at)];
}

/** Cards you carry between lanes with a mouse, a finger, the arrow keys or a menu. A full lane says no. */
export function LaneBoard({
  ref,
  lanes,
  cards: controlled,
  defaultCards = [],
  onCardsChange,
  renderCard,
  lean = 4,
  duration = 260,
  className,
  "aria-label": label = "Board",
  ...props
}: LaneBoardProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const help = React.useId();
  const [inner, setInner] = React.useState(defaultCards);
  const kept = controlled ?? inner;
  const [draft, setDraft] = React.useState<LaneCard[] | null>(null);
  const [held, setHeld] = React.useState<{ card: LaneCard; width: number; height: number } | null>(null);
  const [refused, setRefused] = React.useState<string | null>(null);
  const [said, setSaid] = React.useState("");
  const [menu, setMenu] = React.useState<{ id: string; from: HTMLElement } | null>(null);
  const ghost = React.useRef<HTMLDivElement>(null);
  const spots = React.useRef(new Map<string, { x: number; y: number }>());
  const refocus = React.useRef<string | null>(null);
  const stop = React.useRef<() => void>(() => {});
  const cards = draft ?? kept;
  const live = React.useRef({ cards: kept, lanes });

  React.useEffect(() => {
    live.current = { cards: kept, lanes };
  }, [kept, lanes]);
  React.useEffect(() => () => stop.current(), []);

  const save = (next: LaneCard[]) => {
    setInner(next);
    onCardsChange?.(next);
  };
  const isFull = (lane: Lane, id: string, all = cards) => lane.limit !== undefined && all.filter((card) => card.lane === lane.id && card.id !== id).length >= lane.limit;

  // Cards that changed place glide there from where they were.
  React.useLayoutEffect(() => {
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-card]") ?? []);
    const before = spots.current;
    spots.current = new Map(nodes.map((node) => [node.dataset.card!, { x: node.offsetLeft, y: node.offsetTop }]));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const node of nodes) {
      const id = node.dataset.card!;
      const [from, to] = [before.get(id), spots.current.get(id)!];
      if (!from || still || held?.card.id === id || (from.x === to.x && from.y === to.y)) continue;
      const now = new DOMMatrix(getComputedStyle(node).transform);
      node.animate([{ transform: `translate(${from.x - to.x + now.e}px, ${from.y - to.y + now.f}px)` }, { transform: "none" }], { duration, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
    }
    if (refocus.current) root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(refocus.current)}"] [data-grip]`)?.focus();
    refocus.current = null;
  }, [cards, held, duration]);

  const tell = (all: LaneCard[], id: string) => {
    const card = all.find((item) => item.id === id)!;
    const mates = all.filter((item) => item.lane === card.lane);
    setSaid(`${card.title}, ${lanes.find((lane) => lane.id === card.lane)?.title}, ${mates.indexOf(card) + 1} of ${mates.length}`);
  };
  const refuse = (lane: Lane) => {
    setSaid(`${lane.title} is full`);
    setRefused(lane.id);
    setTimeout(() => setRefused((now) => (now === lane.id ? null : now)), 900);
  };
  /** Moves a card without dragging it. */
  const send = (id: string, lane: Lane, index: number) => {
    if (isFull(lane, id)) return refuse(lane);
    const next = put(kept, id, lane.id, index);
    refocus.current = id;
    save(next);
    tell(next, id);
  };
  const onKey = (event: React.KeyboardEvent, card: LaneCard) => {
    const at = lanes.findIndex((lane) => lane.id === card.lane);
    const index = kept.filter((item) => item.lane === card.lane).findIndex((item) => item.id === card.id);
    if (event.key === "ArrowUp" && index > 0) send(card.id, lanes[at], index - 1);
    else if (event.key === "ArrowDown") send(card.id, lanes[at], index + 1);
    else if (event.key === "ArrowLeft" && at > 0) send(card.id, lanes[at - 1], index);
    else if (event.key === "ArrowRight" && at < lanes.length - 1) send(card.id, lanes[at + 1], index);
    else if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
  };

  const grab = (event: React.PointerEvent<HTMLElement>, card: LaneCard) => {
    const onGrip = Boolean((event.target as Element).closest("[data-grip]"));
    // A finger on the card scrolls the page. On the grip it carries the card.
    if (event.button !== 0 || held || (event.pointerType === "touch" && !onGrip)) return;
    if (!onGrip && (event.target as Element).closest("a, button, input, textarea, select")) return;
    const node = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY };
    const box = node.getBoundingClientRect();
    const pointer = event.pointerId;
    let at = start;
    let going = false;
    let next = kept;
    let frame = 0;
    let tilt = 0;
    let lastX = start.x;

    const aim = () => {
      const board = root.current;
      if (!board) return;
      const columns = Array.from(board.querySelectorAll<HTMLElement>("[data-lane]"));
      const middle = at.x - start.x + box.left + box.width / 2;
      const over = columns.reduce((best, column) => {
        const away = (side: HTMLElement) => Math.abs(side.getBoundingClientRect().left + side.offsetWidth / 2 - middle);
        return away(column) < away(best) ? column : best;
      }, columns[0]);
      const lane = live.current.lanes.find((item) => item.id === over.dataset.lane)!;
      if (isFull(lane, card.id, next)) {
        setRefused(lane.id);
        return;
      }
      setRefused(null);
      const top = at.y - start.y + box.top;
      const mates = next.filter((item) => item.lane === lane.id);
      const own = mates.findIndex((item) => item.id === card.id);
      const origin = board.querySelector<HTMLElement>("[data-field]")!.getBoundingClientRect().top;
      // A neighbor gives way once the card you hold covers its middle.
      const index = mates.filter((mate, i) => {
        if (mate.id === card.id) return false;
        const slot = over.querySelector<HTMLElement>(`[data-card="${CSS.escape(mate.id)}"]`);
        if (!slot) return false;
        const half = origin + slot.offsetTop + slot.offsetHeight / 2;
        return own >= 0 && i > own ? top + box.height > half : top > half;
      }).length;
      const now = next.find((item) => item.id === card.id)!;
      if (now.lane === lane.id && own === index) return;
      next = put(next, card.id, lane.id, index);
      setDraft(next);
    };
    const run = () => {
      const board = root.current;
      if (ghost.current && board) {
        tilt += (Math.max(-1, Math.min(1, (at.x - lastX) / 14)) * lean - tilt) * 0.16;
        lastX = at.x;
        ghost.current.style.transform = `translate(${at.x - start.x + box.left}px, ${at.y - start.y + box.top}px) rotate(${tilt.toFixed(2)}deg)`;
        // Near an edge, the board or the page comes along.
        const side = board.getBoundingClientRect();
        const pull = (low: number, high: number) => (low < 48 ? low - 48 : high < 48 ? 48 - high : 0) / 5;
        const x = pull(at.x - Math.max(0, side.left), Math.min(window.innerWidth, side.right) - at.x);
        const y = pull(at.y, window.innerHeight - at.y);
        if (x) board.scrollLeft += x;
        if (y) window.scrollBy(0, y);
        if (x || y) aim();
      }
      frame = requestAnimationFrame(run);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      at = { x: event.clientX, y: event.clientY };
      if (!going) {
        if (Math.hypot(at.x - start.x, at.y - start.y) < 5) return;
        going = true;
        setHeld({ card, width: box.width, height: box.height });
        setDraft(next);
        frame = requestAnimationFrame(run);
      }
      event.preventDefault();
      aim();
    };
    const end = async (drop: boolean) => {
      stop.current();
      if (!going) return;
      // The click that ends a drag should not press anything.
      const swallow = (event: MouseEvent) => event.stopPropagation();
      window.addEventListener("click", swallow, true);
      setTimeout(() => window.removeEventListener("click", swallow, true), 0);
      setRefused(null);
      if (!drop) setDraft((next = live.current.cards));
      await new Promise(requestAnimationFrame);
      const slot = root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`)?.getBoundingClientRect();
      if (slot && ghost.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        await ghost.current.animate([{}, { transform: `translate(${slot.left}px, ${slot.top}px)` }], { duration: 200, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)", fill: "forwards" }).finished;
      setHeld(null);
      setDraft(null);
      if (next !== live.current.cards) {
        save(next);
        tell(next, card.id);
      }
    };
    const up = (event: PointerEvent) => event.pointerId === pointer && void end(event.type === "pointerup");
    const escape = (event: KeyboardEvent) => event.key === "Escape" && void end(false);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", escape);
    stop.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", escape);
    };
  };

  const face = (card: LaneCard) =>
    renderCard?.(card) ?? (
      <>
        <p className="font-medium">{card.title}</p>
        {card.note && <p className="mt-0.5 text-muted-foreground">{card.note}</p>}
      </>
    );
  const asked = menu && kept.find((card) => card.id === menu.id);

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("w-full overflow-x-auto overscroll-x-contain [scrollbar-width:thin]", held ? "cursor-grabbing select-none" : "snap-x snap-proximity scroll-px-1", className)}
      {...props}
    >
      <p id={help} className="sr-only">
        Arrow keys move the card. Enter opens a list of lanes.
      </p>
      <p aria-live="assertive" className="sr-only">
        {said}
      </p>
      <div data-field className="relative flex min-w-full items-start gap-3 p-1">
        {lanes.map((lane) => {
          const mates = cards.filter((card) => card.lane === lane.id);
          const full = lane.limit !== undefined && mates.length >= lane.limit;
          return (
            <section
              key={lane.id}
              data-lane={lane.id}
              data-refused={refused === lane.id || undefined}
              aria-label={lane.title}
              className="min-w-[min(17rem,82%)] flex-1 snap-start rounded-2xl bg-muted/70 p-2 transition-[background-color,box-shadow] duration-200 data-refused:shadow-[inset_0_0_0_2px_var(--destructive)] motion-reduce:transition-none"
            >
              <header className="flex h-9 items-center justify-between gap-2 px-2 text-sm">
                <h3 className="truncate font-semibold">{lane.title}</h3>
                <span className={cn("shrink-0 tabular-nums", full ? "font-medium text-foreground" : "text-foreground/70")}>
                  {full && "Full, "}
                  {mates.length}
                  {lane.limit !== undefined && ` of ${lane.limit}`}
                </span>
              </header>
              <ul className="flex min-h-24 flex-col gap-2">
                {mates.map((card) => {
                  const away = held?.card.id === card.id;
                  return (
                    <li
                      key={card.id}
                      data-card={card.id}
                      onPointerDown={(event) => grab(event, card)}
                      onDragStart={(event) => event.preventDefault()}
                      className={cn("flex shrink-0 rounded-xl border text-sm select-none", away ? "border-dashed border-foreground/30" : "cursor-grab bg-card text-card-foreground shadow-xs")}
                      style={away ? { height: held.height } : undefined}
                    >
                      <div className={cn("min-w-0 flex-1 py-3 pl-3.5", away && "invisible")}>{face(card)}</div>
                      <button
                        type="button"
                        data-grip
                        aria-label={`Move ${card.title}`}
                        aria-describedby={help}
                        aria-haspopup="menu"
                        aria-expanded={menu?.id === card.id}
                        onKeyDown={(event) => onKey(event, card)}
                        onClick={(event) => setMenu({ id: card.id, from: event.currentTarget })}
                        className={cn(
                          "grid min-h-11 w-11 shrink-0 cursor-grab touch-none place-items-center self-stretch rounded-r-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                          away && "invisible",
                        )}
                      >
                        <GripDotsVerticalIcon size={18} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <Menu.Root open={Boolean(menu)} onOpenChange={(open) => !open && setMenu(null)}>
        <Menu.Portal>
          <Menu.Positioner anchor={menu?.from} align="end" sideOffset={4} collisionPadding={12} className="z-50">
            <Menu.Popup finalFocus={() => root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(menu?.id ?? asked?.id ?? "")}"] [data-grip]`) ?? true} className="w-56 origin-(--transform-origin) rounded-2xl border bg-popover p-1.5 text-sm text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-96 data-ending-style:opacity-0 data-starting-style:scale-96 data-starting-style:opacity-0 motion-reduce:transition-none">
              <Menu.Group>
                <Menu.GroupLabel className="px-3 py-2 text-muted-foreground">Move to</Menu.GroupLabel>
                {lanes.map((lane) => {
                  const here = asked?.lane === lane.id;
                  const full = Boolean(menu) && isFull(lane, menu!.id);
                  return (
                    <Menu.Item
                      key={lane.id}
                      disabled={here || full}
                      onClick={() => menu && send(menu.id, lane, 0)}
                      className="flex min-h-11 cursor-default items-center justify-between gap-3 rounded-xl px-3 outline-none data-disabled:text-muted-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                    >
                      {lane.title}
                      {(here || full) && <span>{here ? "Here now" : "Full"}</span>}
                    </Menu.Item>
                  );
                })}
              </Menu.Group>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      {held &&
        createPortal(
          <div ref={ghost} aria-hidden className="pointer-events-none fixed top-0 left-0 z-50 flex cursor-grabbing rounded-xl border bg-card text-sm text-card-foreground shadow-2xl" style={{ width: held.width, height: held.height, transform: "translate(-200vw, 0)" }}>
            <div className="min-w-0 flex-1 py-3 pl-3.5">{face(held.card)}</div>
            <span className="grid w-11 place-items-center text-muted-foreground">
              <GripDotsVerticalIcon size={18} />
            </span>
          </div>,
          document.body,
        )}
    </div>
  );
}
