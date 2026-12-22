"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { ArchiveIcon, BellIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface NewsTrayItem {
  id: string;
  /** Who or what it is from. Comes first, in bold. */
  from: string;
  text: string;
  /** Written out, such as "5 min ago". */
  time: string;
  /** A photo, or an icon. */
  picture?: React.ReactNode;
  unread?: boolean;
  href?: string;
}

export interface NewsTrayProps extends Omit<React.ComponentProps<typeof Popover.Root>, "children"> {
  items: NewsTrayItem[];
  /** Gets the list after something was read, put away or brought back. */
  onItemsChange: (items: NewsTrayItem[]) => void;
  onOpenItem?: (item: NewsTrayItem) => void;
  title?: string;
  /** What it says when there is nothing. */
  empty?: string;
  align?: "start" | "center" | "end";
  container?: React.ComponentProps<typeof Popover.Portal>["container"];
  className?: string;
}

/** A bell with a tray of news. New things ring it, and a swipe or one button puts them away. */
export function NewsTray({ items, onItemsChange, onOpenItem, title = "News", empty = "Nothing new. Enjoy the quiet.", align = "end", container, className, ...props }: NewsTrayProps) {
  const bell = React.useRef<HTMLSpanElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const tray = React.useRef<HTMLDivElement>(null);
  const [only, setOnly] = React.useState(false);
  const [gone, setGone] = React.useState<{ item: NewsTrayItem; at: number } | null>(null);
  const unread = items.filter((item) => item.unread).length;
  const before = React.useRef(unread);
  const shown = only ? items.filter((item) => item.unread) : items;

  // The bell swings when something arrives, never on its own.
  React.useEffect(() => {
    const more = unread > before.current;
    before.current = unread;
    if (!more || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    bell.current?.animate([0, 16, -13, 9, -6, 3, 0].map((turn) => ({ rotate: `${turn}deg` })), { duration: 700, easing: "ease-out" });
  }, [unread]);

  const read = (id: string) => onItemsChange(items.map((item) => (item.id === id ? { ...item, unread: false } : item)));
  const away = (item: NewsTrayItem) => {
    const at = items.indexOf(item);
    const place = shown.indexOf(item);
    setGone({ item, at });
    onItemsChange(items.filter((one) => one !== item));
    // Focus goes to the one that takes its place.
    requestAnimationFrame(() => {
      const rows = list.current?.querySelectorAll<HTMLElement>("[data-news]");
      rows?.[Math.min(place, rows.length - 1)]?.focus();
    });
  };
  const back = () => {
    if (!gone) return;
    onItemsChange(items.toSpliced(gone.at, 0, gone.item));
    setGone(null);
  };

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <Popover.Root
      {...props}
      onOpenChange={(open, details) => {
        if (!open) setGone(null);
        props.onOpenChange?.(open, details);
      }}
    >
      <Popover.Trigger aria-label={unread ? `${title}, ${unread} new` : title} className={cn("relative grid size-11 place-items-center rounded-full hover:bg-accent data-popup-open:bg-accent", ring)}>
        <span ref={bell} className="origin-[50%_15%]">
          <BellIcon size={22} />
        </span>
        <span
          key={unread}
          aria-hidden
          className={cn("absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground tabular-nums ring-2 ring-background transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-reduce:transition-none starting:scale-50", !unread && "scale-0")}
        >
          {unread > 99 ? "99" : unread || ""}
        </span>
      </Popover.Trigger>
      <Popover.Portal container={container}>
        <Popover.Positioner align={align} sideOffset={8} collisionPadding={12} collisionAvoidance={{ fallbackAxisSide: "none" }} className="z-50">
          <Popover.Popup
            ref={tray}
            // The tray itself takes focus, so no button looks picked before you do anything.
            initialFocus={tray}
            className={cn(
              "flex max-h-[min(34rem,var(--available-height))] w-96 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none",
              className,
            )}
          >
            <div className="flex items-center justify-between gap-2 py-2 pr-2 pl-4">
              <Popover.Title className="font-semibold">{title}</Popover.Title>
              <button type="button" disabled={!unread} onClick={() => onItemsChange(items.map((item) => ({ ...item, unread: false })))} className={cn("h-11 rounded-full px-4 text-sm font-medium hover:bg-accent disabled:invisible", ring)}>
                Mark all read
              </button>
            </div>
            <div role="group" aria-label="Show" className="flex gap-1 border-b px-3 pb-2">
              {[false, true].map((one) => (
                <button key={String(one)} type="button" aria-pressed={only === one} onClick={() => setOnly(one)} className={cn("h-9 rounded-full px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-secondary-foreground pointer-coarse:h-11", ring)}>
                  {one ? `New${unread ? ` ${unread}` : ""}` : "All"}
                </button>
              ))}
            </div>
            <ul ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {shown.map((item) => (
                <Row
                  key={item.id}
                  item={item}
                  onAway={() => away(item)}
                  onOpen={() => {
                    if (item.unread) read(item.id);
                    onOpenItem?.(item);
                  }}
                />
              ))}
              {!shown.length && <li className="px-6 py-14 text-center text-muted-foreground">{empty}</li>}
            </ul>
            <div role="status" className={cn("flex items-center justify-between border-t pl-4 text-sm", !gone && "hidden")}>
              {gone && (
                <>
                  <span className="truncate">Put away: {gone.item.from}</span>
                  <button type="button" onClick={back} className={cn("m-1 h-11 shrink-0 rounded-full px-4 font-medium underline underline-offset-4 hover:bg-accent", ring)}>
                    Bring back
                  </button>
                </>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Row({ item, onOpen, onAway }: { item: NewsTrayItem; onOpen: () => void; onAway: () => void }) {
  const row = React.useRef<HTMLDivElement>(null);
  const swipe = React.useRef({ x: 0, y: 0, by: 0, on: false, moved: false });
  const Tag = item.href ? "a" : "button";

  const pull = (by: number, ease = false) => {
    const node = row.current!;
    node.style.transition = ease && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "transform 220ms ease-out" : "none";
    node.style.transform = by ? `translateX(${by}px)` : "";
    (node.previousElementSibling as HTMLElement).style.opacity = by ? "1" : "0";
  };
  const end = () => {
    const s = swipe.current;
    if (!s.on) return;
    s.on = false;
    if (s.by > -90) return pull(0, true);
    pull(-row.current!.offsetWidth, true);
    setTimeout(onAway, 160);
  };

  return (
    <li className="group/row relative overflow-clip border-b last:border-b-0">
      <span aria-hidden className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-end bg-primary pr-6 text-primary-foreground opacity-0">
        <ArchiveIcon size={20} />
      </span>
      <div
        ref={row}
        className="relative touch-pan-y bg-popover"
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") swipe.current = { x: event.clientX, y: event.clientY, by: 0, on: true, moved: false };
        }}
        onPointerMove={(event) => {
          const s = swipe.current;
          if (!s.on) return;
          s.by = Math.min(0, event.clientX - s.x);
          if (s.by < -8) s.moved = true;
          if (s.moved) pull(s.by);
        }}
        onPointerUp={end}
        onPointerCancel={() => {
          swipe.current.by = 0;
          end();
        }}
        onClickCapture={(event) => {
          if (!swipe.current.moved) return;
          swipe.current.moved = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <Tag data-news="" {...(item.href ? { href: item.href } : { type: "button" as const })} onClick={onOpen} className="flex w-full items-start gap-3 py-3.5 pr-14 pl-4 text-left -outline-offset-2 outline-none group-hover/row:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
          <span className="relative mt-0.5 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-foreground">{item.picture}</span>
          <span className="min-w-0 text-sm leading-5.5">
            <span className="font-semibold">{item.from}</span> <span className="text-popover-foreground/80">{item.text}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-foreground/70">
              {item.unread && <span className="size-2 rounded-full bg-primary" />}
              {item.unread && <span className="sr-only">New,</span>}
              {item.time}
            </span>
          </span>
        </Tag>
        <button
          type="button"
          aria-label={`Put away: ${item.from} ${item.text}`}
          onClick={onAway}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-foreground/75 opacity-0 outline-none group-hover/row:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:opacity-100"
        >
          <ArchiveIcon size={18} />
        </button>
      </div>
    </li>
  );
}
