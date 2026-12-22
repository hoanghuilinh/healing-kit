"use client";

import * as React from "react";
import { PlusIcon } from "@healing-icons/react";

import { NothingYet, type NothingYetProps } from "@/components/ui/nothing-yet";

const places = [
  { name: "The pier at low tide", note: "Bring the wide lens", image: "/art/tide.webp" },
  { name: "Up on the red dunes", note: "Two hours on foot", image: "/art/dunes.webp" },
  { name: "The meadow behind the mill", note: "Ask for the gate code", image: "/art/meadow.webp" },
];

function Place({ name, note, image }: (typeof places)[number]) {
  return (
    <div className="flex items-center gap-4 border-b py-3 last:border-0">
      <span data-part="" className="size-14 shrink-0 overflow-hidden rounded-xl">
        <img data-part="" src={image} alt="" className="size-full object-cover" />
      </span>
      <span className="grid justify-items-start gap-1">
        <span data-part="" className="leading-5 font-medium">{name}</span>
        <span data-part="" className="text-sm leading-4.5 text-muted-foreground">{note}</span>
      </span>
    </div>
  );
}

const button = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function NothingYetDemo(props: Partial<NothingYetProps>) {
  const [saved, setSaved] = React.useState(0);
  const add = React.useRef<HTMLButtonElement>(null);
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h2 className="mb-3 text-2xl font-semibold tracking-tight">Places to photograph</h2>
        <NothingYet
          empty={!saved}
          example={<Place {...places[0]} />}
          text="Keep the ones you want to go back to, with a note about the light."
          action={
            <button
              type="button"
              className={`${button} bg-primary text-primary-foreground hover:bg-primary/90`}
              onClick={() => {
                setSaved(1);
                requestAnimationFrame(() => add.current?.focus());
              }}
            >
              <PlusIcon size={18} />
              Add a place
            </button>
          }
          {...props}
        >
          <ul>
            {places.slice(0, saved).map((place) => (
              <li key={place.name}>
                <Place {...place} />
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <button ref={add} type="button" disabled={saved === places.length} onClick={() => setSaved(saved + 1)} className={`${button} bg-primary text-primary-foreground disabled:opacity-40`}>
              <PlusIcon size={18} />
              Add another
            </button>
            <button type="button" onClick={() => setSaved(0)} className={`${button} hover:bg-secondary`}>
              Clear the list
            </button>
          </div>
        </NothingYet>
      </div>
    </div>
  );
}
