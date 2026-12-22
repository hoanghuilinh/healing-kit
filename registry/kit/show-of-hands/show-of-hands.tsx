"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ShowOfHandsProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue"> {
  question: string;
  /** What can be answered, with the votes so far. Leave the vote of this visitor out. */
  options: { label: string; votes: number }[];
  /** Place in the list of the answer this visitor gave. */
  vote?: number | null;
  defaultVote?: number | null;
  onVote?: (index: number) => void;
  /** Shows the result and takes no more votes. */
  closed?: boolean;
  /** People who said the same as you. */
  color?: string;
  /** How many dots stand on top of each other. */
  high?: number;
}

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where it is going, and how long it still thinks about it. */
  to: [number, number];
  wait: number;
  /** How quick it is. People are not all the same. */
  pull: number;
  group: number;
  size: number;
}
/** The same scatter every time, so a new size of the window does not shuffle the crowd. */
const luck = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** A poll where every dot is a person. Give your answer, and the crowd walks over to where it stands. */
export function ShowOfHands({ question, options, vote, defaultVote = null, onVote, closed = false, color = "#00958c", high = 3, className, style, ...props }: ShowOfHandsProps) {
  const id = React.useId();
  const [own, setOwn] = React.useState(defaultVote);
  const mine = vote === undefined ? own : vote;
  const open = closed || mine !== null;
  const list = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLCanvasElement>(null);
  /** Where the finger was. That is where your own dot comes from. */
  const press = React.useRef<[number, number]>(null);
  const [near, setNear] = React.useState(-1);
  const [each, setEach] = React.useState(1);
  const crowd = React.useRef<{ dots: Dot[]; paint?: () => void; near: number }>({ dots: [], near: -1 });

  const votes = options.map((option, i) => option.votes + (i === mine ? 1 : 0));
  const total = votes.reduce((sum, count) => sum + count, 0);
  const share = (count: number) => Math.round((count / Math.max(1, total)) * 100);
  const counts = options.map((option) => option.votes).join();

  React.useEffect(() => {
    const [board, box, hall] = [field.current!, list.current!, crowd.current];
    const pen = board.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sizes = counts.split(",").map(Number);
    let [frame, last, seen, ink, soft] = [0, 0, true, "", ""];

    const paint = () => {
      const dots = Math.min(2, window.devicePixelRatio);
      pen.setTransform(dots, 0, 0, dots, 0, 0);
      pen.clearRect(0, 0, board.width, board.height);
      hall.dots.forEach((dot, i) => {
        const you = i === hall.dots.length - 1 && mine !== null;
        pen.beginPath();
        pen.arc(dot.x, dot.y, you ? dot.size * 1.25 : dot.size, 0, 7);
        pen.fillStyle = you ? ink : mine !== null && dot.group === mine ? color : soft;
        pen.globalAlpha = you || (mine !== null && dot.group === mine) ? 1 : open ? 0.55 : hall.near === dot.group ? 0.75 : 0.4;
        pen.fill();
        if (!you) return;
        // A ring says which one is you.
        pen.globalAlpha = 1;
        pen.beginPath();
        pen.arc(dot.x, dot.y, dot.size * 1.25 + 3, 0, 7);
        pen.lineWidth = 1.5;
        pen.strokeStyle = ink;
        pen.stroke();
      });
      pen.globalAlpha = 1;
    };
    /** Small steps, or a spring this quick would shoot past where it is going. */
    const walk = (step: number) => {
      let busy = false;
      for (const dot of hall.dots) {
        if (dot.wait > 0) {
          [dot.wait, busy] = [dot.wait - step, true];
          continue;
        }
        const [dx, dy] = [dot.to[0] - dot.x, dot.to[1] - dot.y];
        dot.vx += (dx * dot.pull * dot.pull - dot.vx * dot.pull * 1.75) * step;
        dot.vy += (dy * dot.pull * dot.pull - dot.vy * dot.pull * 1.75) * step;
        dot.x += dot.vx * step;
        dot.y += dot.vy * step;
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dot.vx) + Math.abs(dot.vy) > 0.4) busy = true;
        else [dot.x, dot.y, dot.vx, dot.vy] = [dot.to[0], dot.to[1], 0, 0];
      }
      return busy;
    };
    const tick = (now: number) => {
      const past = Math.min(0.25, (now - last) / 1000);
      last = now;
      const steps = Math.max(1, Math.ceil(past / 0.02));
      let busy = false;
      for (let i = 0; i < steps; i++) busy = walk(past / steps);
      paint();
      frame = busy && seen ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (frame || !seen) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    /** Gives every dot its place. */
    const place = (jump: boolean) => {
      const dots = Math.min(2, window.devicePixelRatio);
      const frame = box.getBoundingClientRect();
      if (!frame.width) return;
      [board.width, board.height] = [frame.width * dots, frame.height * dots];
      const strips = [...box.querySelectorAll<HTMLElement>("[data-strip]")].map((strip) => {
        const { x, y, width, height } = strip.getBoundingClientRect();
        return { x: x - frame.x, y: y - frame.y, width, height };
      });
      const { width, height } = strips[0];
      // One dot is one person, until they no longer fit. Then it is 2 of them, 5, 10 and so on.
      const most = Math.floor(width / 7) * high;
      const per = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 1e5, 1e6].find((many) => Math.max(...sizes) / many <= most - 1)!;
      const groups = sizes.flatMap((size, group) => Array.from({ length: Math.round(size / per) }, (_, spot) => [group, spot]));
      if (mine !== null) groups.push([mine, Math.round(sizes[mine] / per)]);
      const pitch = Math.min(height / high, width / Math.ceil((Math.max(...sizes) / per + 1) / high));
      setEach(per);
      const old = hall.dots;
      const you = mine !== null ? old[old.length - 1] : undefined;
      const had = old.length === groups.length;
      hall.dots = groups.map(([group, spot], i): Dot => {
        const last = mine !== null && i === groups.length - 1;
        // Before the vote the crowd stands spread over all the answers alike. It gives nothing away.
        const row = open ? group : i % strips.length;
        const { x, y } = strips[row];
        const to: [number, number] = open ? [x + (Math.floor(spot / high) + 0.5) * pitch, y + height - ((spot % high) + 0.5) * pitch] : [x + (0.02 + 0.96 * luck(i + 1)) * width, y + (0.12 + 0.76 * luck(i + 400)) * height];
        const from = last ? (had ? you : undefined) : old[i];
        const start = from ?? (last && press.current ? { x: press.current[0], y: press.current[1] } : undefined);
        return {
          x: jump || !start ? to[0] : start.x,
          y: jump || !start ? to[1] : start.y,
          vx: from?.vx ?? 0,
          vy: from?.vy ?? 0,
          to,
          wait: from && Math.hypot(from.to[0] - to[0], from.to[1] - to[1]) > 1 ? 0.04 + (last ? 0 : luck(i + 9) * 0.22 + (Math.floor(spot / high) / 60) * 0.35) : 0,
          pull: last ? 9 : 7 + luck(i + 77) * 6,
          group: row,
          size: pitch * 0.36,
        };
      });
      paint();
      if (!jump) run();
    };
    const theme = () => {
      const look = getComputedStyle(board);
      [ink, soft] = [look.color, look.borderTopColor];
      paint();
    };
    [ink, soft] = [getComputedStyle(board).color, getComputedStyle(board).borderTopColor];
    place(calm.matches || !hall.dots.length);
    hall.paint = paint;

    let wide = box.clientWidth;
    const resize = new ResizeObserver(() => {
      if (box.clientWidth !== wide || board.clientHeight * Math.min(2, window.devicePixelRatio) !== board.height) place(true);
      wide = box.clientWidth;
    });
    resize.observe(box);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && hall.dots.some((dot) => dot.x !== dot.to[0] || dot.y !== dot.to[1])) run();
    });
    watch.observe(box);
    const look = new MutationObserver(theme);
    look.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      look.disconnect();
    };
  }, [counts, mine, open, color, high]);
  React.useEffect(() => {
    crowd.current.near = near;
    crowd.current.paint?.();
  }, [near]);

  const answer = (index: number, event: React.MouseEvent) => {
    if (closed || index === mine) return;
    const [box, { x, y, width, height }] = [list.current!.getBoundingClientRect(), event.currentTarget.getBoundingClientRect()];
    press.current = event.detail ? [event.clientX - box.x, event.clientY - box.y] : [x + width / 2 - box.x, y + height / 2 - box.y];
    setOwn(index);
    onVote?.(index);
  };

  return (
    <div className={cn("@container w-full", className)} style={{ "--mine": color, ...style } as React.CSSProperties} {...props}>
      <h2 id={id} className="text-2xl font-semibold tracking-tight text-balance">
        {question}
      </h2>
      <div ref={list} role="group" aria-labelledby={id} className="relative mt-5 grid gap-2" onPointerLeave={() => setNear(-1)}>
        {options.map((option, i) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={i === mine}
            aria-disabled={closed || undefined}
            onClick={(event) => answer(i, event)}
            onPointerEnter={() => setNear(i)}
            className={cn("block rounded-2xl border bg-card px-4.5 pt-3.5 pb-4 text-left text-card-foreground outline-none transition-[border-color,scale] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none", i === mine && "border-(--mine)", closed ? "cursor-default" : "hover:not-aria-pressed:border-foreground/40 active:scale-[0.99]")}
          >
            <span className="flex items-baseline justify-between gap-4">
              <span className="font-medium">{option.label}</span>
              <span className={cn("shrink-0 text-sm tabular-nums transition-opacity duration-500 motion-reduce:transition-none", open ? "opacity-100 delay-300" : "invisible opacity-0")}>
                <span className="mr-2 text-muted-foreground @max-md:sr-only">
                  {votes[i].toLocaleString("en-US")} {votes[i] === 1 ? "person" : "people"}
                </span>
                <span className="text-base font-semibold">{share(votes[i])}%</span>
              </span>
            </span>
            <span data-strip className="mt-2.5 block" style={{ height: high * 11 }} />
          </button>
        ))}
        <canvas ref={field} aria-hidden className="pointer-events-none absolute inset-0 size-full border-0 border-muted-foreground text-foreground" />
      </div>
      <p aria-live="polite" className="mt-4 text-sm text-pretty text-muted-foreground">
        {closed ? `${total.toLocaleString("en-US")} people answered. This one is closed.` : mine === null ? `${total.toLocaleString("en-US")} people are waiting for you. You see what they said once you have answered.` : votes[mine] === 1 ? "You are the first one to say so." : `${(votes[mine] - 1).toLocaleString("en-US")} others said the same. Changed your mind? Press another one.`}
        {each > 1 && ` One dot is ${each.toLocaleString("en-US")} people.`}
      </p>
    </div>
  );
}
