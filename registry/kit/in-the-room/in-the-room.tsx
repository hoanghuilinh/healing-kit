"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { CursorDefaultIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

/** A place on a thing, not on the screen: which element, and how far across and down it, from 0 to 1. */
export interface Spot {
  /** The `data-room` of the element. Empty is the whole room. */
  on: string;
  x: number;
  y: number;
}
export interface Person {
  id: string;
  name: string;
  color: string;
  /** Nothing for somebody whose pointer is elsewhere. */
  spot?: Spot | null;
  /** What they are saying right now. */
  says?: string;
  /** Goes up by one each time they press. */
  presses?: number;
}
export interface InTheRoomProps extends React.ComponentProps<"div"> {
  /** Everybody else. */
  people: Person[];
  /** Where the pointer of this person is, thirty times a second at most. Send it to the others. `null` when it has left. */
  onMove?: (spot: Spot | null) => void;
  onPress?: (spot: Spot) => void;
  /** What this person says, letter by letter. With it, the slash key opens a line next to the pointer, and so do two taps. */
  onSay?: (text: string) => void;
  /** The color of that line. */
  color?: string;
  /** How closely the pointers follow, from 1 to 10. */
  pace?: number;
  /** Seconds before a resting pointer lets go of its name. */
  names?: number;
}

const CSS = `
@keyframes in-the-room-ring { from { scale: 0.15; opacity: 0.6 } to { scale: 1; opacity: 0 } }
@keyframes in-the-room-in { from { scale: 0; opacity: 0 } }`;

/** Below and to the right of the pointer, or on the other side of it when there is no room. */
const CORNERS =
  "top-4.5 left-4 origin-top-left rounded-tl-sm group-data-left/who:right-1 group-data-left/who:left-auto group-data-left/who:origin-top-right group-data-left/who:rounded-tl-2xl group-data-left/who:rounded-tr-sm group-data-up/who:top-auto group-data-up/who:bottom-1.5 group-data-up/who:origin-bottom-left group-data-up/who:rounded-t-2xl group-data-up/who:rounded-bl-sm group-data-up/who:group-data-left/who:origin-bottom-right group-data-up/who:group-data-left/who:rounded-bl-2xl group-data-up/who:group-data-left/who:rounded-br-sm";

/** Light letters on a dark color, dark ones on a light one. */
const inkOn = (color: string) => `oklch(from ${color} calc(0.14 + 0.85 * clamp(0, (0.56 - l) * 1000, 1)) 0.02 h)`;
const between = (n: number, from: number, to: number) => Math.min(Math.max(n, from), Math.max(from, to));

/** Everybody's pointer, live. Each one stays on the thing it points at, whatever the window of the person watching looks like. */
export function InTheRoom({ ref, people, onMove, onPress, onSay, color = "#1b1a17", pace = 5, names = 3, className, style, children, ...props }: InTheRoomProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const nodes = React.useRef(new Map<string, HTMLElement>());
  /** Where each pointer is drawn right now. */
  const drawn = React.useRef(new Map<string, { x: number; y: number }>());
  const wake = React.useRef(() => {});
  /** This person's own pointer, and what is being said next to it. */
  const mine = React.useRef<{ x: number; y: number } | null>(null);
  const line = React.useRef<HTMLSpanElement>(null);
  const [talk, setTalk] = React.useState<{ x: number; y: number; text: string } | null>(null);
  /** Puts the line next to the pointer, on the side with more room. */
  const place = (at: { x: number; y: number }) => {
    const [node, room] = [line.current, root.current!];
    if (!node) return;
    const flip = at.x > room.clientWidth / 2;
    node.style.translate = `${at.x}px ${at.y}px`;
    node.style.setProperty("--room", `${Math.round((flip ? at.x : room.clientWidth - at.x) - 22)}px`);
    node.toggleAttribute("data-left", flip);
    node.toggleAttribute("data-up", at.y > room.clientHeight - 64 && at.y > 64);
  };
  const beside = React.useEffectEvent(place);
  const fade = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const read = React.useEffectEvent(() => ({ people, pace }));
  React.useEffect(() => {
    const room = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** Whatever the room can scroll in, or is cut off by. */
    const frames: Element[] = [];
    for (let up = room.parentElement; up; up = up.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflow)) frames.push(up);
    let next = 0;
    let last = 0;

    const draw = (time: number) => {
      next = 0;
      const { people, pace } = read();
      const box = room.getBoundingClientRect();
      const seen = { left: Math.max(box.left, 0), top: Math.max(box.top, 0), right: Math.min(box.right, innerWidth), bottom: Math.min(box.bottom, innerHeight) };
      for (const frame of frames) {
        const edge = frame.getBoundingClientRect();
        seen.left = Math.max(seen.left, edge.left);
        seen.top = Math.max(seen.top, edge.top);
        seen.right = Math.min(seen.right, edge.right);
        seen.bottom = Math.min(seen.bottom, edge.bottom);
      }
      if (seen.right <= seen.left || seen.bottom <= seen.top) return;
      const [left, top, right, bottom] = [seen.left - box.left, seen.top - box.top, seen.right - box.left, seen.bottom - box.top];
      const goals = people.flatMap(({ id, spot, says }) => {
        const node = nodes.current.get(id);
        if (!node || !spot) return [];
        let thing = (spot.on && room.querySelector(`[data-room="${window.CSS.escape(spot.on)}"]`)) || room;
        // What is not shown here is closest to whatever it would have been in.
        while (thing !== room && !thing.getClientRects().length) thing = thing.parentElement!;
        const on = thing.getBoundingClientRect();
        return { id, node, says, x: on.left - box.left + spot.x * on.width, y: on.top - box.top + spot.y * on.height };
      });
      const step = calm.matches ? 1 : 1 - Math.exp((-pace * (last ? time - last : 16)) / 400);
      let busy = false;
      for (const { id, node, says, x, y } of goals) {
        const was = drawn.current.get(id);
        const at = was ? { x: was.x + (x - was.x) * step, y: was.y + (y - was.y) * step } : { x, y };
        if (Math.hypot(x - at.x, y - at.y) < 0.25) [at.x, at.y] = [x, y];
        const moved = !was || Math.hypot(at.x - was.x, at.y - was.y) > 0.05;
        if (moved) busy = true;
        drawn.current.set(id, at);
        // Somebody who is out of sight waits at the edge, as a small sign that points the way.
        const out = at.x < left - 6 || at.x > right + 6 || at.y < top - 6 || at.y > bottom + 6;
        const inset = out ? 24 : 0;
        const [px, py] = [between(at.x, left + inset, right - inset), between(at.y, top + inset, bottom - inset)];
        node.style.translate = `${px.toFixed(2)}px ${py.toFixed(2)}px`;
        node.style.visibility = "visible";
        if (out) node.style.setProperty("--to", `${Math.atan2(at.y - py, at.x - px).toFixed(3)}rad`);
        node.toggleAttribute("data-out", out);
        node.toggleAttribute("data-moving", moved);
        // The label goes where there is room for it, and is no wider than that.
        const flip = px > right - (says ? 230 : 110) && px - left > right - px;
        node.toggleAttribute("data-left", flip);
        node.toggleAttribute("data-up", py > bottom - (says ? 96 : 52) && py - top > bottom - py);
        node.style.setProperty("--room", `${Math.round((flip ? px - left : right - px) - 22)}px`);
      }
      if (busy) next = requestAnimationFrame(draw);
      // The time in which nobody moved does not count.
      last = busy ? time : 0;
    };
    const look = () => {
      next ||= requestAnimationFrame(draw);
    };
    // With less motion, the others are where they are twice a second, and not on their way.
    let turn: ReturnType<typeof setTimeout> | undefined;
    wake.current = () => {
      if (!calm.matches) return look();
      turn ??= setTimeout(() => ((turn = undefined), look()), Math.max(0, 500 - performance.now() + last));
    };
    const watch = new ResizeObserver(look);
    watch.observe(room);
    window.addEventListener("resize", look);
    window.addEventListener("scroll", look, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(next);
      clearTimeout(turn);
      watch.disconnect();
      window.removeEventListener("resize", look);
      window.removeEventListener("scroll", look, { capture: true });
    };
  }, []);
  React.useEffect(() => wake.current(), [people]);

  const tell = React.useEffectEvent((spot: Spot | null) => onMove?.(spot));
  const press = React.useEffectEvent((spot: Spot) => onPress?.(spot));
  const open = React.useEffectEvent((at: { x: number; y: number }) => {
    if (!onSay) return false;
    clearTimeout(fade.current);
    setTalk({ ...at, text: "" });
    return true;
  });
  React.useEffect(() => {
    const room = root.current!;
    let latest: Spot | null | undefined;
    let pause: ReturnType<typeof setTimeout> | undefined;
    let gone: ReturnType<typeof setTimeout> | undefined;
    // The first move goes out at once, the last one always does, and the ones between take turns.
    const flush = () => {
      pause = undefined;
      if (latest === undefined) return;
      tell(latest);
      latest = undefined;
      pause = setTimeout(flush, 33);
    };
    const send = (spot: Spot | null) => {
      latest = spot;
      if (!pause) flush();
    };
    const spotOf = (event: PointerEvent): Spot => {
      const near = (event.target as Element).closest<HTMLElement>("[data-room]");
      const on = near && room.contains(near) ? near : room;
      const box = on.getBoundingClientRect();
      return { on: on === room ? "" : on.dataset.room!, x: (event.clientX - box.left) / (box.width || 1), y: (event.clientY - box.top) / (box.height || 1) };
    };
    const move = (event: PointerEvent) => {
      clearTimeout(gone);
      const box = room.getBoundingClientRect();
      const at = { x: event.clientX - box.left, y: event.clientY - box.top };
      mine.current = at;
      beside(at);
      send(spotOf(event));
    };
    const down = (event: PointerEvent) => {
      finger = event.pointerType === "touch";
      move(event);
      press(spotOf(event));
    };
    const leave = (event: PointerEvent) => {
      // A finger is gone as soon as it has pointed at something. Leave the others a moment to see what.
      gone = setTimeout(
        () => {
          mine.current = null;
          send(null);
        },
        event.pointerType === "mouse" ? 0 : 2000,
      );
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).closest?.("input, textarea, select, [contenteditable]")) return;
      // Said where the pointer is, or without one, where the focus is.
      let at = mine.current;
      const focus = document.activeElement;
      if (!at && focus && focus !== document.body && (room.contains(focus) || focus.contains(room))) {
        const [box, on] = [room.getBoundingClientRect(), focus.getBoundingClientRect()];
        at = { x: on.left - box.left + Math.min(24, on.width / 2), y: on.top - box.top + on.height / 2 };
      }
      if (at && open(at)) event.preventDefault();
    };
    let tap = { x: 0, y: 0, time: -1000 };
    let finger = false;
    const click = (event: MouseEvent) => {
      if (!finger || !mine.current || (event.target as Element).closest("a, button, input, textarea, select")) return;
      const was = tap;
      tap = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (tap.time - was.time > 400 || Math.hypot(tap.x - was.x, tap.y - was.y) > 24) return;
      // The keyboard of a phone only comes for a focus that is part of the tap.
      flushSync(() => open(mine.current!));
    };
    room.addEventListener("pointermove", move);
    room.addEventListener("pointerdown", down);
    room.addEventListener("click", click);
    room.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", key);
    return () => {
      for (const wait of [pause, gone, fade.current]) clearTimeout(wait);
      room.removeEventListener("pointermove", move);
      room.removeEventListener("pointerdown", down);
      room.removeEventListener("click", click);
      room.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", key);
    };
  }, []);

  const hush = (wait: number) => {
    clearTimeout(fade.current);
    fade.current = setTimeout(() => {
      setTalk(null);
      onSay?.("");
    }, wait);
  };
  /** Rolls the page to somebody who is out of sight. */
  const find = (id: string) => {
    const at = drawn.current.get(id);
    if (!at) return;
    const mark = document.createElement("i");
    mark.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px`;
    root.current!.append(mark);
    mark.scrollIntoView({ block: "center", inline: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    mark.remove();
  };

  const said = people
    .filter((person) => person.says)
    .map(({ name, says }) => `${name}: ${says}`)
    .join(". ");
  const [heard, setHeard] = React.useState("");
  // Read out once a sentence is there, not at every letter of it.
  React.useEffect(() => {
    const wait = setTimeout(() => setHeard(said), 900);
    return () => clearTimeout(wait);
  }, [said]);

  return (
    <div ref={root} className={cn("relative isolate overflow-clip", className)} style={{ "--names": `${names}s`, touchAction: onSay && "manipulation", ...style } as React.CSSProperties} {...props}>
      <style href="in-the-room" precedence="component">
        {CSS}
      </style>
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-50">
        {people.map(
          (person) =>
            person.spot && (
              <Pointer
                key={person.id}
                person={person}
                onFind={() => find(person.id)}
                ref={(node) => {
                  const [all, places, { id }] = [nodes.current, drawn.current, person];
                  all.set(id, node!);
                  return () => {
                    all.delete(id);
                    if (!node!.isConnected) places.delete(id);
                  };
                }}
              />
            ),
        )}
      </div>
      {talk && (
        <span
          ref={(node) => {
            line.current = node;
            place(mine.current ?? talk);
          }}
          className="group/who pointer-events-none absolute top-0 left-0 z-50"
        >
          <span className={cn("absolute grid w-max max-w-[min(28rem,var(--room))] rounded-2xl px-3 py-2 text-sm font-medium shadow-lg pointer-coarse:text-base", CORNERS)} style={{ background: color, color: inkOn(color) }}>
            {/* The line is as long as what is on it. */}
            <span aria-hidden className="invisible overflow-hidden [grid-area:1/1] whitespace-pre">
              {talk.text || "Say something"}{" "}
            </span>
            <input
              autoFocus
              size={1}
              maxLength={80}
              aria-label="Say something"
              placeholder="Say something"
              value={talk.text}
              onChange={(event) => {
                setTalk({ ...talk, text: event.target.value });
                onSay?.(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") hush(0);
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              onBlur={() => hush(talk.text ? 4000 : 0)}
              className="w-full min-w-0 bg-transparent outline-none [grid-area:1/1] placeholder:text-current/65"
            />
          </span>
        </span>
      )}
      <p role="status" className="sr-only">
        {heard}
      </p>
    </div>
  );
}

function Pointer({ person: { name, color, says, presses }, onFind, ref }: { person: Person; onFind: () => void; ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="group/who absolute top-0 left-0" style={{ visibility: "hidden", "--who": color, "--on": inkOn(color) } as React.CSSProperties}>
      {!!presses && <span key={presses} className="absolute -top-7 -left-7 size-14 animate-[in-the-room-ring_.55s_cubic-bezier(.2,.6,.3,1)_both] rounded-full bg-(--who) motion-reduce:hidden" />}
      <span className="absolute top-0 left-0 origin-top-left motion-safe:animate-[in-the-room-in_.25s_cubic-bezier(.3,1.5,.5,1)] group-data-out/who:hidden">
        <CursorDefaultIcon size={24} className="absolute -top-[3px] -left-[3px] overflow-visible text-(--who) drop-shadow-sm [paint-order:stroke] [&_*]:stroke-white [&_*]:stroke-3 [&_*]:[paint-order:stroke]" />
        <span
          className={cn(
            "absolute w-max max-w-[clamp(4rem,var(--room),13rem)] rounded-2xl bg-(--who) px-2.5 py-1 text-xs leading-snug font-semibold text-(--on) shadow-md transition-[opacity,scale] duration-200 motion-reduce:duration-0",
            // The sharp corner is the one next to the pointer.
            CORNERS,
            // The name goes once the pointer has rested, but nobody is cut off while talking.
            !says && "scale-75 opacity-0 delay-(--names) group-data-moving/who:scale-100 group-data-moving/who:opacity-100 group-data-moving/who:delay-0",
          )}
        >
          {name}
          {says && <span className="block text-sm font-medium text-pretty">{says}</span>}
        </span>
      </span>
      <button
        type="button"
        tabIndex={-1}
        title={`Go to ${name}`}
        onClick={onFind}
        className="pointer-events-auto absolute -top-3.5 -left-3.5 hidden size-7 place-items-center rounded-full bg-(--who) text-xs font-bold text-(--on) shadow-md group-data-out/who:grid before:absolute before:-inset-2"
      >
        {Array.from(name)[0]}
        <span className="absolute inset-0 rotate-(--to)">
          <span className="absolute top-1/2 left-full -ml-px -translate-y-1/2 border-y-5 border-l-6 border-y-transparent border-l-(--who)" />
        </span>
      </button>
    </div>
  );
}
