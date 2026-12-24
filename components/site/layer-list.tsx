"use client";

import * as React from "react";
import { EyeIcon, EyeSlashIcon, GripDotsVerticalIcon } from "@healing-icons/react";

import { layerKinds } from "@/lib/layer-kinds";
import { maskNote, masksIn } from "@/lib/masks";
import { laidAs } from "@/lib/mix";
import type { Layer } from "@/lib/mix-link";
import { cn } from "@/lib/utils";

const ROW = 48;
const inside = (n: number, last: number) => Math.min(last, Math.max(0, n));

interface LayerListProps {
  /** The lowest layer first. The list shows it the other way around, the way it lies. */
  stack: Layer[];
  /** The layer whose settings are open. */
  at: number;
  onPick: (at: number) => void;
  onMove: (from: number, to: number) => void;
  onHide: (at: number) => void;
  onRemove: (at: number) => void;
}

/** The layers of a mix, the top one first. Drag a row, or press the arrow keys on its handle. */
export function LayerList({ stack, at, onPick, onMove, onHide, onRemove }: LayerListProps) {
  const list = React.useRef<HTMLOListElement>(null);
  const press = React.useRef<{ row: number; y: number } | null>(null);
  const [drag, setDrag] = React.useState<{ row: number; by: number } | null>(null);
  const [said, say] = React.useState("");

  const last = stack.length - 1;
  const masks = masksIn(stack);
  const seen: Record<string, number> = {};
  const rows = stack
    .map((layer, i) => {
      seen[layer.id] = (seen[layer.id] ?? 0) + 1;
      const { title, needs } = layerKinds[layer.id];
      return { layer, i, title, key: `${layer.id} ${seen[layer.id]}`, alone: needs && !layer.off && stack.slice(0, i).every(({ id, off }) => off || layerKinds[id].needs) };
    })
    .reverse();
  const landing = drag && inside(drag.row + Math.round(drag.by / ROW), last);
  const move = (from: number, to: number) => {
    if (from === to) return;
    onMove(last - from, last - to);
    say(`${rows[from].title} is now ${to + 1} of ${stack.length}`);
  };

  const drop = (event: React.PointerEvent<HTMLLIElement>) => {
    press.current = null;
    if (!drag) return;
    const to = inside(drag.row + Math.round(drag.by / ROW), last);
    // The row is put in its new place at once, then it glides there from where it was let go.
    const rest = drag.by - (to - drag.row) * ROW;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) event.currentTarget.animate([{ transform: `translateY(${rest}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }], { duration: 160, easing: "cubic-bezier(.2,0,0,1)" });
    setDrag(null);
    move(drag.row, to);
  };

  return (
    <>
      <ol ref={list} aria-label="Layers, the top one first" className={cn("mt-1 select-none", drag && "cursor-grabbing")}>
        {rows.map(({ layer, i, title, key, alone }, row) => {
          const shift = !drag || landing === null ? 0 : row === drag.row ? drag.by : row > drag.row && row <= landing ? -ROW : row < drag.row && row >= landing ? ROW : 0;
          const held = drag?.row === row;
          const note = alone ? "Needs a layer below it" : [maskNote(stack, i), laidAs(layer)].filter(Boolean).join(", ");
          return (
            <li
              key={key}
              style={shift ? { transform: `translateY(${shift}px)` } : undefined}
              className={cn("group relative flex h-12 items-center rounded-lg", drag && !held && "transition-transform duration-150 motion-reduce:transition-none", held ? "z-10 bg-popover shadow-work" : i === at ? "bg-secondary" : "hover:bg-secondary/60")}
              onPointerDown={(event) => {
                const on = event.target as Element;
                // A finger that slides over the rows scrolls the page. Only the handle takes a row along.
                if (event.button || on.closest("[data-eye]") || (event.pointerType !== "mouse" && !on.closest("[data-handle]"))) return;
                press.current = { row, y: event.clientY };
              }}
              onPointerMove={(event) => {
                if (!press.current) return;
                const by = event.clientY - press.current.y;
                if (!drag) {
                  if (Math.abs(by) < 4) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  onPick(i);
                }
                setDrag({ row: press.current.row, by: Math.min((last - press.current.row + 0.4) * ROW, Math.max(-(press.current.row + 0.4) * ROW, by)) });
              }}
              onPointerUp={drop}
              onPointerCancel={drop}
            >
              <button
                type="button"
                data-handle
                aria-label={`Move ${title}, ${row + 1} of ${stack.length}`}
                title="Drag it, or press the up and down arrows"
                onKeyDown={(event) => {
                  const to = inside(row + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0), last);
                  if (event.key === "ArrowUp" || event.key === "ArrowDown") event.preventDefault();
                  if (to === row) return;
                  move(row, to);
                  requestAnimationFrame(() => list.current?.querySelectorAll<HTMLElement>("[data-handle]")[to]?.focus());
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
                className={cn("flex h-12 min-w-0 flex-1 items-center gap-3 text-left text-label", layer.off && !masks.has(i) && "opacity-55")}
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
