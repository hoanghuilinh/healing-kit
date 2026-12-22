"use client";

import * as React from "react";
import { BookmarkIcon } from "@healing-icons/react";

import { SkeletonSwap, type SkeletonSwapProps } from "@/components/ui/skeleton-swap";

interface Walk {
  title: string;
  text: string;
  by: string;
  image?: string;
}

const walks: Walk[] = [
  { title: "Up to the pass before breakfast", text: "Two hours of steps, then a view that makes everyone stop talking. Bring a dry shirt.", by: "Quỳnh, 6 km", image: "/art/ridges.webp" },
  { title: "The beach nobody signs", text: "Turn left at the blue boat. If you reach the lighthouse you have gone too far.", by: "Marta, 3 km", image: "/art/tide.webp" },
];

// The same card draws the real walks and the grey shapes.
function WalkCard({ title, text, by, image }: Walk) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <img src={image} alt="" className="aspect-3/2 w-full bg-muted object-cover" />
      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg leading-snug font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 mb-5 text-pretty text-muted-foreground">{text}</p>
        <div className="mt-auto flex items-center justify-between text-sm">
          <span>{by}</span>
          <button type="button" aria-label={`Keep ${title}`} className="-m-1.5 grid size-9 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring">
            <BookmarkIcon size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

const blank: Walk[] = [
  { title: "A title of the usual length", text: "Around two lines of text, which is what most of them have when they come from people.", by: "Someone, 0 km" },
  { title: "A slightly shorter title", text: "Another two lines, a little shorter than the first so that it looks real.", by: "A name, 0 km" },
];

const list = (items: Walk[]) => (
  <div className="grid gap-4 sm:grid-cols-2">
    {items.map((walk) => (
      <WalkCard key={walk.title} {...walk} />
    ))}
  </div>
);

export default function SkeletonSwapDemo(props: Partial<SkeletonSwapProps>) {
  const [loading, setLoading] = React.useState(true);
  return (
    <div className="flex min-h-svh items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-2xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="text-2xl font-semibold tracking-tight">Walks near you</p>
          <button type="button" onClick={() => setLoading(!loading)} className="h-11 shrink-0 rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring">
            {loading ? "Let it arrive" : "Load again"}
          </button>
        </div>
        <SkeletonSwap loading={loading} sample={list(blank)} {...props}>
          {list(walks)}
        </SkeletonSwap>
      </div>
    </div>
  );
}
