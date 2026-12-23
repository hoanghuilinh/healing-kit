"use client";

import * as React from "react";

import { ElbowRoom, useElbowRoom, type ElbowRoomProps } from "@/components/ui/elbow-room";

const CHAPTERS = [
  { title: "A job with the sea", text: ["The town pays me to write down the water. Twice a day I walk to the end of the pier, read the pole, and put a number in the book.", "In nineteen years I have missed eleven tides. Four of them were weddings.", "The books stand in the harbor office, on the shelf above the kettle. Steam has curled the first two. The rest are as flat as on the day I closed them.", "Nobody has ever asked for the number.", "On Thursday, somebody asked."] },
  { title: "The pole", text: ["It is four meters of larch with white rings painted on it, a hand apart. The lowest three are under mussels.", "My father painted it. I have painted it ever since, always from the same tin."] },
  { title: "Thursday", text: ["She came with wet shoes and a book of her own. Her numbers began where mine had a gap: the winter I was ill, and said I was not.", "We laid the two books side by side. They fitted like a torn page."] },
  { title: "High water", text: ["At ten past four the sea stood a hand above the highest ring. I wrote down the number.", "Then I wrote down who was standing there with me."] },
];
const NOTES = ["How many high waters are there in one winter? 174.", "He never says her name. Let the reader notice first.", "Mussels: check how fast they grow.", "The tin of paint has to come back in chapter four."];
const PICTURES = [
  ["/art/tide.webp", "Waves running out over sand"],
  ["/art/stones.webp", "Smooth stones, one on top of the other"],
  ["/art/ridges.webp", "Hills in the morning mist"],
  ["/art/night.webp", "Windows lit up in a town at night"],
];

function Chapters({ at, onPick }: { at: number; onPick: (at: number) => void }) {
  const { open } = useElbowRoom();
  return (
    <ol className="px-2 pb-2">
      {CHAPTERS.map((chapter, i) => (
        <li key={chapter.title}>
          <button
            type="button"
            aria-current={i === at || undefined}
            onClick={() => {
              onPick(i);
              open("page");
            }}
            className="flex w-full gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm leading-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-current:bg-muted aria-current:font-medium"
          >
            <span className="w-2.5 text-muted-foreground">{i + 1}</span>
            {chapter.title}
          </button>
        </li>
      ))}
    </ol>
  );
}

export default function ElbowRoomDemo(props: Partial<ElbowRoomProps>) {
  const [at, setAt] = React.useState(0);
  const { title, text } = CHAPTERS[at];
  return (
    <div className="h-svh bg-muted p-2 dark:bg-background">
      <ElbowRoom
        panels={[
          { id: "chapters", title: "Chapters", min: 170, share: 1.1, aside: CHAPTERS.length, content: <Chapters at={at} onPick={setAt} /> },
          {
            id: "page",
            title: "Page",
            min: 300,
            share: 2.6,
            stays: true,
            content: (
              <article className="mx-auto max-w-lg px-6 pt-6 pb-16 text-lg leading-8 text-pretty">
                <h3 className="mb-6 text-4xl leading-tight font-semibold tracking-tight text-balance">{title}</h3>
                {text.map((line) => (
                  <p key={line} className="mb-5">
                    {line}
                  </p>
                ))}
              </article>
            ),
          },
          {
            id: "notes",
            title: "Notes",
            min: 180,
            share: 1.2,
            aside: NOTES.length,
            content: (
              <ul className="grid gap-2 px-3 pb-3">
                {NOTES.map((note) => (
                  <li key={note} className="rounded-xl bg-[#fbe9a9] px-3.5 py-3 text-sm leading-5 text-pretty text-[#3b2f0b]">
                    {note}
                  </li>
                ))}
              </ul>
            ),
          },
          {
            id: "pictures",
            title: "Pictures",
            min: 160,
            share: 1,
            aside: PICTURES.length,
            content: (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 px-3 pb-3">
                {PICTURES.map(([src, alt]) => (
                  <img key={src} src={src} alt={alt} className="aspect-square w-full rounded-xl object-cover" />
                ))}
              </div>
            ),
          },
        ]}
        {...props}
      />
    </div>
  );
}
