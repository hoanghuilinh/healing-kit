"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { ArrowLeftIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Box {
  name: string;
  /** Leave it out for a box with parts: it weighs as much as they do together. */
  value?: number;
  parts?: Box[];
}

export interface MovingBoxesProps extends Omit<React.ComponentProps<"figure">, "children" | "title"> {
  /** What all of it together is called. */
  title: string;
  boxes: Box[];
  format?: (value: number) => string;
  /** One for each of the first boxes. What is inside a box keeps its color. */
  colors?: string[];
  /** Pixels between the boxes. */
  gap?: number;
  /** Milliseconds to move in or out. */
  duration?: number;
  /** Runs with the names on the way to the open box, from the outside in. */
  onOpen?: (path: string[]) => void;
}

const DEFAULT_COLORS = ["#7d7a75", "#00958c", "#ee6832", "#4f74d9", "#b4508e", "#cf8d0c"];

type Rect = { x: number; y: number; w: number; h: number };
type Node = { id: string; name: string; value: number; color: string; rank: number; parts: Node[] };

const weigh = (box: Box): number => (box.parts?.length ? box.parts.reduce((sum, one) => sum + weigh(one), 0) : (box.value ?? 0));

/** Fills a rectangle with boxes as close to square as they get. Each row goes along the shorter side, and closes as soon as one more box would make it worse. */
function pack(nodes: Node[], area: Rect): Rect[] {
  const total = nodes.reduce((sum, one) => sum + one.value, 0);
  if (!total) return nodes.map(() => ({ ...area, w: 0, h: 0 }));
  let { x, y, w, h } = area;
  const scale = (w * h) / total;
  const out: Rect[] = [];
  for (let from = 0; from < nodes.length; ) {
    const side = Math.max(1, Math.min(w, h));
    const worst = (to: number) => {
      const row = nodes.slice(from, to).map((one) => one.value * scale);
      const deep = row.reduce((a, b) => a + b, 0) / side;
      return Math.max(...row.map((one) => Math.max((deep * deep) / one, one / (deep * deep))));
    };
    let to = from + 1;
    while (to < nodes.length && worst(to + 1) <= worst(to)) to++;
    const row = nodes.slice(from, to).map((one) => one.value * scale);
    const deep = row.reduce((a, b) => a + b, 0) / side;
    let along = 0;
    for (const one of row) {
      const long = deep ? one / deep : 0;
      out.push(w < h ? { x: x + along, y, w: long, h: deep } : { x, y: y + along, w: deep, h: long });
      along += long;
    }
    if (w < h) [y, h] = [y + deep, h - deep];
    else [x, w] = [x + deep, w - deep];
    from = to;
  }
  return out;
}

const PAD = 14;
/** Size of the words on a box, in pixels, or 0 when they would not fit. */
const lettering = (name: string, value: string, { w, h }: Rect) => {
  const size = Math.min(30, Math.sqrt(w * h) / 9, (w - PAD * 2) / (Math.max(name.length * 0.56, value.length * 0.5) + 0.2));
  const small = Math.max(13, size);
  return (w - PAD * 2) / (name.length * 0.56 + 0.2) >= 13 && h > small * 1.3 + PAD ? small : 0;
};

/** What a whole is made of, as boxes inside boxes. Open one and it grows to fill the frame, with everything it holds. */
export function MovingBoxes({ title, boxes, format = (value) => value.toLocaleString("en-US"), colors = DEFAULT_COLORS, gap = 4, duration = 620, onOpen, className, ...props }: MovingBoxesProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const [{ w, h, known }, setSize] = React.useState({ w: 960, h: 560, known: false });
  const [open, setOpen] = React.useState<string[]>([]);
  const [over, setOver] = React.useState("");

  React.useEffect(() => {
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ w: width, h: height, known: true });
    });
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);

  // The biggest first, on every level.
  const root = React.useMemo(() => {
    const plant = (all: Box[], parent: string, color: string): Node[] =>
      all
        .map((box, i) => ({ box, value: weigh(box), color: color || (colors[i] ?? "#7d7a75") }))
        .sort((a, b) => b.value - a.value)
        .map(({ box, value, color }, rank) => {
          const id = `${parent}/${box.name}`;
          return { id, name: box.name, value, color, rank, parts: plant(box.parts ?? [], id, color) };
        });
    const parts = plant(boxes, "", "");
    return { id: "", name: title, value: parts.reduce((sum, one) => sum + one.value, 0), color: "", rank: 0, parts };
  }, [boxes, title, colors]);

  // The way from everything to the open box.
  const path = [root as Node];
  for (const name of open) {
    const next = path[path.length - 1].parts.find((one) => one.name === name);
    if (next) path.push(next);
  }
  const here = path[path.length - 1];

  const spots = new Map<string, { node: Node; rect: Rect; role: "box" | "hint" | "gone" | "ground"; level: number }>();
  const whole = { x: 0, y: 0, w, h };
  path.forEach((node, level) => {
    if (level) {
      // Whatever is there already makes way: it moves by as much as the open box grows.
      const from = spots.get(node.id)!.rect;
      const [sx, sy] = [w / Math.max(1, from.w), h / Math.max(1, from.h)];
      spots.forEach((spot) => {
        const r = spot.rect;
        spot.rect = { x: (r.x - from.x) * sx, y: (r.y - from.y) * sy, w: r.w * sx, h: r.h * sy };
        spot.role = spot.node === node || spot.role === "ground" ? "ground" : "gone";
      });
    }
    pack(node.parts, whole).forEach((rect, i) => {
      const box = node.parts[i];
      spots.set(box.id, { node: box, rect, role: "box", level });
      // A look at what is inside, below its name.
      const size = lettering(box.name, format(box.value), rect);
      const top = size ? (size + Math.max(13, size * 0.68)) * 1.25 + PAD + 8 : PAD;
      const inner = { x: rect.x + PAD - 2, y: rect.y + top, w: rect.w - PAD * 2 + 4, h: rect.h - top - PAD + 2 };
      const room = inner.w > 40 && inner.h > 28 ? inner : { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, w: 0, h: 0 };
      pack(box.parts, room).forEach((spot, k) => spots.set(box.parts[k].id, { node: box.parts[k], rect: spot, role: "hint", level: level + 1 }));
    });
  });
  // Everything there is stays on the page, in the same order, so each box can find its way.
  const all: Node[] = [];
  const gather = (node: Node) => node.parts.forEach((one) => (all.push(one), gather(one)));
  gather(root);

  const go = (names: string[], keyboard: boolean) => {
    const back = names.length < open.length;
    const left = path[names.length + 1]?.id;
    flushSync(() => {
      setOpen(names);
      setOver("");
    });
    onOpen?.(names);
    // The box that was pressed is the floor now, so a keyboard goes on from the way back, and lands on the same box on return.
    if (keyboard) (back ? frame.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(left ?? "")}"]`) : frame.current?.previousElementSibling?.querySelector<HTMLElement>("button"))?.focus();
  };
  const shown = here.parts.find((one) => one.id === over);
  const share = (value: number, of: number) => `${of ? Math.max(1, Math.round((value / of) * 100)) : 0}%`;

  return (
    <figure
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open.length) return;
        event.stopPropagation();
        go(open.slice(0, -1), true);
      }}
      className={cn("w-full", className)}
      {...props}
    >
      <figcaption className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          {open.length > 0 && (
            <button
              type="button"
              aria-label={`Back to ${path[path.length - 2].name}`}
              onClick={(event) => go(open.slice(0, -1), !event.detail)}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground outline-offset-2 outline-ring transition-[scale,opacity] hover:bg-accent focus-visible:outline-3 active:scale-95 motion-reduce:transition-none starting:scale-50 starting:opacity-0"
            >
              <ArrowLeftIcon size={20} />
            </button>
          )}
          <div aria-live="polite" className="min-w-0">
            <p key={here.id} className="truncate text-3xl font-semibold tracking-tight transition-[opacity,translate] duration-400 motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">
              {here.name}
            </p>
          </div>
        </div>
        <p aria-hidden className="text-right text-muted-foreground">
          <span className="font-medium text-foreground">{shown ? shown.name : format(here.value)}</span> {shown ? `${format(shown.value)}, ${share(shown.value, here.value)}` : open.length ? `${share(here.value, root.value)} of all` : "in all"}
        </p>
      </figcaption>
      <div ref={frame} onPointerLeave={() => setOver("")} className="relative aspect-3/4 w-full overflow-clip rounded-3xl sm:aspect-12/7" style={{ "--time": `${duration}ms` } as React.CSSProperties}>
        {/* Which box goes where depends on the shape of the frame, so nothing shows before that is known. */}
        <div key={String(known)} className={cn("absolute inset-0", !known && "invisible")}>
          {all.map((node) => {
            const spot = spots.get(node.id);
            if (!spot) return null;
            const { rect, role, level } = spot;
            const live = role === "box";
            const more = node.parts.length > 0;
            const text = format(node.value);
            const size = live ? lettering(node.name, text, rect) : 0;
            // The same element from start to end, whatever part it plays, or it could not travel.
            const Tag = more ? "button" : "div";
            // A box inside another is a shade off, so its edge shows. Behind an open one there is only a hint of its color.
            const strength = role === "ground" ? 22 : 64 - Math.min(5, level ? node.rank : 0) * 6 - (role === "hint" ? 14 : 0);
            const edge = role === "ground" ? 0 : role === "hint" ? 3 : gap;
            return (
              <Tag
                key={node.id}
                data-id={node.id}
                data-role={role}
                {...(Tag === "button" && { type: "button" as const, onClick: (event: React.MouseEvent) => go([...path.slice(1).map((one) => one.name), node.name], !event.detail) })}
                inert={!live}
                onPointerEnter={live ? () => setOver(node.id) : undefined}
                onFocus={live ? () => setOver(node.id) : undefined}
                onBlur={live ? () => setOver("") : undefined}
                className={cn(
                  "group/box absolute overflow-clip text-left text-foreground outline-none transition-[left,top,width,height,opacity,background-color,border-radius] duration-(--time) ease-[cubic-bezier(0.45,0,0.1,1)] motion-reduce:transition-none starting:opacity-0",
                  Tag === "button" && "cursor-pointer hover:brightness-106 focus-visible:z-10 focus-visible:inset-ring-3 focus-visible:inset-ring-foreground dark:hover:brightness-125",
                )}
                style={{
                  left: `calc(${(rect.x / w) * 100}% + ${edge / 2}px)`,
                  top: `calc(${(rect.y / h) * 100}% + ${edge / 2}px)`,
                  width: `max(0px, calc(${(rect.w / w) * 100}% - ${edge}px))`,
                  height: `max(0px, calc(${(rect.h / h) * 100}% - ${edge}px))`,
                  borderRadius: role === "hint" ? 7 : role === "ground" ? 0 : Math.min(16, rect.w / 6, rect.h / 6),
                  opacity: role === "gone" ? 0 : 1,
                  backgroundColor: `color-mix(in oklab, ${node.color} ${strength}%, var(--background))`,
                }}
              >
                {live && (
                  <span key={open.join("/")} className="absolute inset-0 transition-opacity delay-(--late) duration-300 [--late:calc(var(--time)*.45)] motion-reduce:transition-none starting:opacity-0" style={{ padding: PAD - gap / 2 }}>
                    {size > 0 && (
                      <span aria-hidden className="block leading-tight" style={{ fontSize: size }}>
                        <span className="block truncate font-semibold tracking-tight">{node.name}</span>
                        {rect.h > size * 2.5 + PAD && <span className="block truncate text-[max(13px,.68em)] opacity-85">{text}</span>}
                      </span>
                    )}
                    <span className="sr-only">
                      {node.name}, {text}, {share(node.value, here.value)}
                    </span>
                    {more && rect.w > 90 && rect.h > 70 && (
                      <PlusIcon size={18} className="absolute top-3 right-3 opacity-60 transition-[opacity,rotate] duration-300 group-hover/box:rotate-90 group-hover/box:opacity-100 motion-reduce:transition-none" />
                    )}
                  </span>
                )}
              </Tag>
            );
          })}
        </div>
      </div>
    </figure>
  );
}
