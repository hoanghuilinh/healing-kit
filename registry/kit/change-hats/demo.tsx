"use client";

import * as React from "react";
import { ExitDoorIcon, UserPlusIcon } from "@healing-icons/react";

import { ChangeHats, hatColor, type Workspace, type ChangeHatsProps } from "@/components/ui/change-hats";

const start: (Workspace & { today: string; items: string[] })[] = [
  { id: "clay", name: "Clay & Co", note: "12 people", color: "#a8482a", today: "The kiln opens at four", items: ["Six ramen bowls for Hạnh", "Glaze test, row two", "Tiles for the bakery"] },
  { id: "rosa", name: "Rosa Blooms", note: "3 people", color: "#86478c", news: 2, today: "Two weddings on Saturday", items: ["Order more eucalyptus", "Call the venue about water", "Forty small vases"] },
  { id: "orla", name: "Studio Orla", note: "Just you", color: "#2c6e5b", today: "Nothing due before Monday", items: ["Sketch the second poster", "Send the invoice", "Water the fig"] },
];

export default function ChangeHatsDemo(props: Partial<ChangeHatsProps>) {
  const [list, setList] = React.useState(start);
  const [id, setId] = React.useState("clay");
  const now = list.find((one) => one.id === id)!;

  return (
    <div className="flex min-h-svh flex-col bg-[color-mix(in_oklab,var(--tint)_14%,var(--background))] transition-colors duration-500 sm:flex-row motion-reduce:transition-none" style={{ "--tint": hatColor(now) } as React.CSSProperties}>
      <div className="p-3 sm:w-72 sm:p-4">
        <ChangeHats
          workspaces={list}
          value={id}
          onValueChange={(to) => {
            setId(to);
            setList(list.map((one) => (one.id === to ? { ...one, news: 0 } : one)));
          }}
          onCreate={async (name) => {
            await new Promise((done) => setTimeout(done, 700));
            const made = `new-${list.length}`;
            setList([...list, { id: made, name, note: "Just you", today: "A clean desk", items: ["Invite someone", "Write down the first thing to do"] }]);
            setId(made);
          }}
          {...props}
        >
          <a href="#invite">
            <UserPlusIcon size={20} />
            Invite people
          </a>
          <a href="#leave">
            <ExitDoorIcon size={20} />
            Sign out
          </a>
        </ChangeHats>
      </div>
      <div className="m-3 mt-0 flex-1 rounded-3xl bg-background p-6 sm:m-3 sm:ml-0 sm:p-10">
        <h2 className="max-w-md text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">{now.today}</h2>
        <ul className="mt-8 divide-y text-lg">
          {now.items.map((item) => (
            <li key={item} className="py-3.5">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
