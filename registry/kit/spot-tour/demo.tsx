"use client";

import * as React from "react";
import { BookmarkIcon, PlusIcon } from "@healing-icons/react";

import { SpotTour, type SpotTourProps } from "@/components/ui/spot-tour";

const recipes = [
  ["Phở gà", "40 min", "/art/meadow.webp"],
  ["Leek and potato pie", "1 h 10", "/art/dunes.webp"],
  ["Cold sesame noodles", "15 min", "/art/arches.webp"],
];

const steps = [
  { target: "#shelf", title: "Your recipes live here", body: "Newest first. The time is what it really takes, chopping included." },
  { target: "#save-1", title: "Save one for later", body: "Go on, press it.", tryIt: true },
  { target: "#new", title: "Add your own", body: "Paste a link or a photo of a page. We turn it into steps." },
];

export default function SpotTourDemo(props: Partial<SpotTourProps>) {
  const [open, setOpen] = React.useState(true);
  const [saved, setSaved] = React.useState<string[]>([]);
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-2xl flex-col p-5">
      <header className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Tonight</h2>
        <button id="new" type="button" className="flex h-11 items-center gap-2 rounded-full bg-primary pr-5 pl-4 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <PlusIcon size={18} /> New recipe
        </button>
      </header>
      <ul id="shelf" className="divide-y rounded-2xl border bg-card text-card-foreground">
        {recipes.map(([name, time, art], i) => (
          <li key={name} className="flex items-center gap-4 p-2.5">
            <img src={art} alt="" className="size-12 rounded-xl object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              <span className="block text-sm text-muted-foreground">{time}</span>
            </span>
            <button
              id={`save-${i}`}
              type="button"
              aria-label={`Save ${name}`}
              aria-pressed={saved.includes(name)}
              onClick={() => setSaved(saved.includes(name) ? saved.filter((item) => item !== name) : [...saved, name])}
              className="grid size-11 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              <BookmarkIcon size={20} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setOpen(true)} className="mt-5 h-11 self-start rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
        Show me around
      </button>
      <SpotTour steps={steps} open={open} onOpenChange={setOpen} {...props} />
    </div>
  );
}
