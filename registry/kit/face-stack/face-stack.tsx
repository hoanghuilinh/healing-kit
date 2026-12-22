"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";

export interface Face {
  name: string;
  /** A picture. Without one the first letters of the name show. */
  image?: string;
  /** Small text next to the name in the list. */
  note?: string;
  /** Shows a dot. */
  here?: boolean;
}

export interface FaceStackProps extends React.ComponentProps<"button"> {
  people: Face[];
  /** How many faces show before the rest becomes a number. */
  max?: number;
  /** Width of one face, in pixels. */
  size?: number;
  /** How much one face covers the next, from 0 to 0.6. */
  overlap?: number;
  /** Heading of the list, and what a screen reader calls the group. */
  title?: string;
}

const INKS = ["#0f766e", "#b4532a", "#4a5fc1", "#8a3d74", "#6b6a1e", "#9a3b3b", "#2f6b3c", "#7a5230"];
/** The same name gets the same color on every page, unless the person before already has it. */
const inks = (people: Face[]) => {
  let last = -1;
  return people.map(({ name }) => {
    const sum = Array.from(name).reduce((all, letter) => (Math.imul(all, 31) + letter.codePointAt(0)!) >>> 0, 7);
    const at = Math.imul(sum, 2654435761) >>> 29;
    last = at === last ? (at + 1) % INKS.length : at;
    return INKS[last];
  });
};
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase();
};

function Portrait({ person, size, ink }: { person: Face; size: number; ink: string }) {
  return person.image ? (
    <img src={person.image} alt="" className="size-full rounded-full object-cover" />
  ) : (
    <span className="grid size-full place-items-center rounded-full font-semibold text-white" style={{ background: ink, fontSize: size * 0.33 }}>
      {initials(person.name)}
    </span>
  );
}

/** A row of faces that makes room for the one you point at. Press it to see everybody by name. */
export function FaceStack({ people, max = 5, size = 48, overlap = 0.24, title = "People", className, style, ...props }: FaceStackProps) {
  const [near, setNear] = React.useState<number | null>(null);
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  const more = people.length - shown.length;
  const tones = inks(people);
  const step = size * (1 - overlap);
  const wide = step * (shown.length + (more ? 1 : 0) - 1) + size;
  // Faces next to the open one step aside, and the ones further off a little less.
  const aside = (i: number) => (near === null || i === near ? 0 : Math.sign(i - near) * size * overlap * 0.62 * Math.max(0.35, 1 - 0.3 * (Math.abs(i - near) - 1)));
  const face = "absolute top-0 left-0 rounded-full bg-background p-[3px] transition-[translate,scale] duration-300 ease-[cubic-bezier(0.25,1.4,0.4,1)] motion-reduce:transition-none";

  return (
    <Popover.Root>
      <Popover.Trigger
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          // Judged by where the faces rest, so they never run from the pointer.
          setNear(Math.max(0, Math.min(shown.length - (more ? 0 : 1), Math.floor(x / step))));
        }}
        onPointerLeave={() => setNear(null)}
        className={cn("relative block rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
        style={{ width: wide, height: size, ...style }}
        {...props}
      >
        <span className="sr-only">{`${title}: ${people.slice(0, 3).map((one) => one.name).join(", ")}${people.length > 3 ? ` and ${people.length - 3} more` : ""}`}</span>
        {shown.map((person, i) => (
          <span key={person.name} aria-hidden className={cn(face, near === i && "z-10")} style={{ width: size, height: size, translate: `${i * step + aside(i)}px ${near === i ? -size * 0.08 : 0}px`, scale: near === i ? 1.14 : 1 }}>
            <Portrait person={person} size={size} ink={tones[i]} />
            {person.here && <span className="absolute bottom-[2%] left-[4%] size-[24%] rounded-full border-2 border-background bg-emerald-500" />}
          </span>
        ))}
        {more > 0 && (
          <span aria-hidden className={cn(face, near === shown.length && "z-10")} style={{ width: size, height: size, translate: `${shown.length * step + aside(shown.length)}px ${near === shown.length ? -size * 0.08 : 0}px`, scale: near === shown.length ? 1.14 : 1 }}>
            <span className="grid size-full place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground tabular-nums" style={{ fontSize: size * 0.32 }}>
              +{more}
            </span>
          </span>
        )}
        {shown.map((person, i) => (
          <span
            key={person.name}
            aria-hidden
            className={cn("pointer-events-none absolute left-0 rounded-full bg-foreground px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background transition-[opacity,scale] duration-150 motion-reduce:transition-none", near === i ? "delay-60" : "scale-90 opacity-0")}
            style={{ top: size + 8, transform: `translateX(calc(${i * step + size / 2}px - 50%))` }}
          >
            {person.name}
          </span>
        ))}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={12} collisionPadding={12} className="z-50">
          <Popover.Popup className="w-72 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) rounded-2xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.25,1.3,0.45,1)] data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:scale-92 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="px-4 pt-3.5 pb-2 text-sm font-semibold">
              {title} <span className="font-normal text-muted-foreground">{people.length}</span>
            </Popover.Title>
            <ul tabIndex={0} aria-label={title} className="max-h-72 overflow-y-auto overscroll-contain rounded-b-2xl px-2 pb-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
              {people.map((person, i) => (
                <li key={person.name} className="flex items-center gap-3 px-2 py-1.5">
                  <span aria-hidden className="relative size-9 shrink-0">
                    <Portrait person={person} size={36} ink={tones[i]} />
                    {person.here && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-popover bg-emerald-500" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{person.name}</span>
                    {(person.note || person.here) && <span className="block truncate text-xs leading-4.5 text-muted-foreground">{[person.here && "Here now", person.note].filter(Boolean).join(", ")}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
