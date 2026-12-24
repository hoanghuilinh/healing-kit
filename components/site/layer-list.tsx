"use client";

import * as React from "react";
import { EyeIcon, EyeSlashIcon, GripDotsVerticalIcon } from "@healing-icons/react";

import { layerKinds } from "@/lib/layer-kinds";
import { laidAs } from "@/lib/mix";
import type { Layer } from "@/lib/mix-link";
import { beside, deepOf, depthsAt, floorOf, isGroup, kidsOf, lift } from "@/lib/nest";
import { readOnly, tieNote } from "@/lib/ties";
import { cn } from "@/lib/utils";

const ROW = 48;
/** How far a layer inside another one stands in, and how far a row is dragged sideways to go in or out. */
const STEP = 18;
const inside = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

interface LayerListProps {
  /** The lowest layer first. The list shows it the other way around, the way it lies. */
  stack: Layer[];
  /** The layer whose settings are open. */
  at: number;
  onPick: (at: number) => void;
  /** Puts a layer and all that is in it on top of so many of the others, that deep inside of them. */
  onMove: (at: number, to: number, deep: number) => void;
  onHide: (at: number) => void;
  onRemove: (at: number) => void;
}
interface Spot {
  /** Over how many of the layers that stay it lies. */
  to: number;
  deep: number;
}

/** An effect that has nothing to work on, or a group with nothing in it. */
function lacks(stack: Layer[], at: number) {
  if (stack[at].off || kidsOf(stack, at).length) return "";
  if (isGroup(stack[at])) return "Nothing in it yet";
  const washes = (i: number) => layerKinds[stack[i].id].needs && !kidsOf(stack, i).length;
  return washes(at) && beside(stack, at).every((i) => i >= at || stack[i].off || washes(i)) ? "Needs a layer below it" : "";
}

/** The layers of a mix, the top one first. Drag a row up and down, or sideways to put it into the layer above it. The arrow keys on its handle do the same. */
export function LayerList({ stack, at, onPick, onMove, onHide, onRemove }: LayerListProps) {
  const list = React.useRef<HTMLOListElement>(null);
  const press = React.useRef<{ i: number; x: number; y: number } | null>(null);
  const [drag, setDrag] = React.useState<{ i: number; x: number; y: number } | null>(null);
  const [said, say] = React.useState("");

  const last = stack.length - 1;
  const sources = readOnly(stack);
  const seen: Record<string, number> = {};
  const rows = stack
    .map((layer, i) => {
      seen[layer.id] = (seen[layer.id] ?? 0) + 1;
      return { layer, i, title: layerKinds[layer.id].title, key: `${layer.id} ${seen[layer.id]}`, alone: lacks(stack, i) };
    })
    .reverse();

  /** Where a layer comes to lie once it is moved by so many rows and so many steps to the side. */
  const landing = (i: number, down: number, steps: number): Spot => {
    const { rest } = lift(stack, i);
    const to = inside(floorOf(stack, i) - down, 0, rest.length);
    const [least, most] = depthsAt(stack, i, to);
    return { to, deep: inside(deepOf(stack, i) + steps, least, most) };
  };
  const move = (i: number, { to, deep }: Spot) => {
    const { block, rest } = lift(stack, i);
    if (to === floorOf(stack, i) && deep === deepOf(stack, i)) return;
    onMove(i, to, deep);
    const row = rest.length - to;
    const holder = rest.slice(to).find((j) => deepOf(stack, j) < deep);
    say(`${layerKinds[stack[i].id].title}${block.length > 1 ? " and what is in it" : ""} is now ${row + 1} of ${stack.length}${holder === undefined ? "" : `, inside ${layerKinds[stack[holder].id].title}`}`);
    return row;
  };

  /** The open layer, or the one that is dragged, and the lowest of what is in it. They look like one piece. */
  const lead = drag ? drag.i : at;
  const lowest = floorOf(stack, lead);
  const block = drag ? lift(stack, drag.i).block : [];
  const spot = drag && landing(drag.i, Math.round(drag.y / ROW), Math.trunc(drag.x / STEP));
  /** How many rows further down a layer is shown, to make room for the ones that are dragged past it. */
  const aside = (i: number) => {
    if (!drag || !spot) return 0;
    const under = i < drag.i ? i : i - block.length;
    return i - (under < spot.to ? under : under + block.length);
  };

  const drop = () => {
    press.current = null;
    if (!drag || !spot) return;
    // The rows are put in their new place at once, then they glide there from where they were let go.
    const first = last - drag.i;
    const gap = drag.y - (floorOf(stack, drag.i) - spot.to) * ROW;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) for (const row of [...list.current!.children].slice(first, first + block.length)) row.animate([{ transform: `translateY(${gap}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }], { duration: 160, easing: "cubic-bezier(.2,0,0,1)" });
    setDrag(null);
    move(drag.i, spot);
  };

  return (
    <>
      <ol ref={list} aria-label="Layers, the top one first" className={cn("mt-1 select-none", drag && "cursor-grabbing")}>
        {rows.map(({ layer, i, title, key, alone }, row) => {
          const held = block.includes(i);
          const shift = held ? drag!.y : aside(i) * ROW;
          const deep = deepOf(stack, i) + (held ? spot!.deep - deepOf(stack, drag!.i) : 0);
          const note = alone || [tieNote(stack, i), laidAs(layer)].filter(Boolean).join(", ");
          const along = i <= lead && i >= lowest;
          const [head, foot] = [i === lead, i === lowest];
          return (
            <li
              key={key}
              // Rows that are dragged together cast one shadow, so each keeps its own out of the others.
              style={{ transform: shift ? `translateY(${shift}px)` : undefined, clipPath: held ? `inset(${head ? "-60px" : 0} -60px ${foot ? "-60px" : 0})` : undefined }}
              className={cn("group relative flex h-12 items-center rounded-lg", drag && !held && "transition-transform duration-150 motion-reduce:transition-none", held ? "z-10 bg-popover shadow-work" : i === at ? "bg-secondary" : along ? "bg-secondary/50 hover:bg-secondary/75" : "hover:bg-secondary/60", along && !head && "rounded-t-none", along && !foot && "rounded-b-none")}
              onPointerDown={(event) => {
                const on = event.target as Element;
                // A finger that slides over the rows scrolls the page. Only the handle takes a row along.
                if (event.button || on.closest("[data-eye]") || (event.pointerType !== "mouse" && !on.closest("[data-handle]"))) return;
                press.current = { i, x: event.clientX, y: event.clientY };
              }}
              onPointerMove={(event) => {
                const from = press.current;
                if (!from) return;
                const [x, y] = [event.clientX - from.x, event.clientY - from.y];
                if (!drag) {
                  if (Math.abs(y) < 4 && Math.abs(x) < 10) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  onPick(i);
                }
                const above = last - from.i;
                const below = floorOf(stack, from.i);
                setDrag({ i: from.i, x, y: inside(y, -(above + 0.4) * ROW, (below + 0.4) * ROW) });
              }}
              onPointerUp={drop}
              onPointerCancel={drop}
            >
              <button
                type="button"
                data-handle
                aria-label={`Move ${title}, ${row + 1} of ${stack.length}`}
                title="Drag it, or press the arrow keys. Left and right move it out of another layer and into one"
                onKeyDown={(event) => {
                  const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
                  if (!step) return;
                  event.preventDefault();
                  const next = move(i, landing(i, step[0], step[1]));
                  if (next !== undefined) requestAnimationFrame(() => list.current?.querySelectorAll<HTMLElement>("[data-handle]")[next]?.focus());
                }}
                className={cn("grid h-12 w-8 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground max-lg:w-11", held && "cursor-grabbing")}
              >
                <GripDotsVerticalIcon size={16} />
              </button>
              <button
                type="button"
                data-row
                aria-current={i === at || undefined}
                onClick={() => onPick(i)}
                onKeyDown={(event) => (event.key === "Delete" || event.key === "Backspace") && (event.preventDefault(), onRemove(i))}
                style={{ paddingLeft: deep * STEP }}
                className={cn("flex h-12 min-w-0 flex-1 items-center gap-3 text-left text-label", drag && "transition-[padding] duration-150 motion-reduce:transition-none", layer.off && !sources.has(i) && "opacity-55")}
              >
                <img src={`/shaders/small/${layer.id}.webp`} alt="" width={40} height={30} draggable={false} className="h-7.5 w-10 shrink-0 rounded-[3px] object-cover" />
                <span className="min-w-0">
                  <span className={cn("block truncate", i === at && "font-medium")}>{title}</span>
                  {note && <span className={cn("block truncate leading-tight", alone ? "text-foreground" : "text-foreground/70")}>{note}</span>}
                </span>
              </button>
              <button type="button" data-eye aria-pressed={!layer.off} aria-label={`Show ${title}`} title={layer.off ? "Show" : "Hide"} onClick={() => onHide(i)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground">
                {layer.off ? <EyeSlashIcon size={17} /> : <EyeIcon size={17} />}
              </button>
            </li>
          );
        })}
      </ol>
      <p role="status" className="sr-only">{said}</p>
    </>
  );
}
