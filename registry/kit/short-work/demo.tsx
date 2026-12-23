"use client";

import * as React from "react";
import { CalendarIcon, CheckIcon, SunriseIcon, TrashIcon } from "@healing-icons/react";

import { ShortWork, type ShortWorkProps } from "@/components/ui/short-work";

const jobs = [
  { id: "flour", title: "Pick up the flour", note: "Two sacks. The mill closes at six" },
  { id: "roof", title: "Call the roofer back", note: "About the drip above the stairs" },
  { id: "knife", title: "Get the bread knife sharpened", note: "Ask for the long one too" },
  { id: "van", title: "Book the van for Saturday", note: "The small one is enough" },
  { id: "keys", title: "Post the keys to Ines", note: "Second drawer, blue envelope" },
  { id: "lamp", title: "New bulb for the yard", note: "The old one was an E14" },
];
const right = [{ name: "Done", icon: <CheckIcon />, color: "#1f7348" }];
const left = [
  { name: "Tomorrow", icon: <SunriseIcon />, color: "#9a5b07" },
  { name: "Next week", icon: <CalendarIcon />, color: "#1d5f8a" },
  { name: "Drop it", done: "Dropped", icon: <TrashIcon />, color: "#b3271e" },
];

export default function ShortWorkDemo(props: Partial<ShortWorkProps>) {
  const [list, setList] = React.useState(jobs);
  const [away, setAway] = React.useState<string[]>([]);
  const open = list.filter((job) => !away.includes(job.id)).length;
  return (
    <div className="min-h-svh px-0 pt-[max(1.5rem,calc(50svh-17rem))] pb-6 sm:px-4">
      <section aria-labelledby="friday" className="mx-auto w-full max-w-md">
        <header className="flex items-baseline justify-between gap-4 px-5 pb-3">
          <h2 id="friday" className="text-xl font-semibold tracking-tight">
            Friday
          </h2>
          <p className="text-sm text-muted-foreground tabular-nums">{open ? `${open} to go` : "All done"}</p>
        </header>
        <ul className="divide-y overflow-hidden border-y sm:rounded-2xl sm:border">
          {list.map((job) => (
            <ShortWork
              key={job.id}
              hint={job === jobs[0]}
              name={job.title}
              right={right}
              left={left}
              onAct={(action) => setAway((now) => (action ? [...now, job.id] : now.filter((id) => id !== job.id)))}
              onSettled={() => setList((now) => now.filter((one) => one.id !== job.id))}
              {...props}
            >
              <div className="px-5 py-3.5">
                <p className="font-medium">{job.title}</p>
                <p className="text-sm text-muted-foreground">{job.note}</p>
              </div>
            </ShortWork>
          ))}
          {!list.length && (
            <li className="flex items-center justify-between gap-4 px-5 py-4">
              That was short work.
              <button
                type="button"
                className="h-10 cursor-pointer rounded-lg px-3 text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onClick={() => {
                  setList(jobs);
                  setAway([]);
                }}
              >
                Start over
              </button>
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
