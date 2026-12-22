"use client";

import * as React from "react";

import { PaperPop, type PaperPopProps } from "@/components/ui/paper-pop";

const jobs = ["Send the last invoice", "Water the fig tree", "Call grandma back"];

export default function PaperPopDemo(props: Partial<PaperPopProps>) {
  const [done, setDone] = React.useState([true, true, true]);
  const [fire, setFire] = React.useState(1);
  const all = done.every(Boolean);

  const toggle = (i: number) => {
    const next = done.map((value, n) => (n === i ? !value : value));
    setDone(next);
    if (next.every(Boolean)) setFire(fire + 1);
  };

  return (
    <PaperPop fire={fire} className="flex min-h-svh items-center justify-center p-5" {...props}>
      <div className="w-full max-w-sm">
        <h2 className="text-3xl font-semibold tracking-tight">{all ? "That was all of it" : "Before the weekend"}</h2>
        <p className="mt-1 text-muted-foreground">{all ? "Close the laptop. It is Friday." : `${done.filter((value) => !value).length} to go`}</p>
        <ul className="mt-6 divide-y border-y">
          {jobs.map((job, i) => (
            <li key={job}>
              <label className="flex min-h-14 cursor-pointer items-center gap-4 text-base">
                <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} className="size-5 accent-primary" />
                <span className={done[i] ? "text-muted-foreground line-through" : undefined}>{job}</span>
              </label>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => (all ? setFire(fire + 1) : (setDone([true, true, true]), setFire(fire + 1)))} className="mt-6 h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring">
          {all ? "Celebrate again" : "Finish everything"}
        </button>
      </div>
    </PaperPop>
  );
}
