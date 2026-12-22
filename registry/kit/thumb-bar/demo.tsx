"use client";

import * as React from "react";
import { BellIcon, CompassIcon, HouseIcon, UserIcon } from "@healing-icons/react";
import { BellIcon as BellFillIcon, CompassIcon as CompassFillIcon, HouseIcon as HouseFillIcon, UserIcon as UserFillIcon } from "@healing-icons/react/fill";

import { ThumbBar, type ThumbBarProps } from "@/components/ui/thumb-bar";

const walks = [
  ["ridges", "The three ridges", "14 km, start early"],
  ["tide", "Low tide", "5 km, check the clock"],
  ["dunes", "Dunes, no path", "7 km, take water"],
  ["meadow", "Moth meadow", "3 km, after dark"],
  ["stones", "Stone river", "9 km, wet feet"],
];
const words: Record<string, [string, string[]]> = {
  home: ["This week", ["ridges", "tide", "dunes", "meadow", "stones"]],
  near: ["Near you", ["dunes", "stones", "ridges", "tide"]],
  news: ["What changed", ["tide", "meadow", "stones"]],
  you: ["Walked", ["meadow", "ridges", "stones", "dunes"]],
};

export default function ThumbBarDemo(props: Partial<ThumbBarProps>) {
  const [tab, setTab] = React.useState("home");
  const [title, list] = words[tab];
  return (
    <div className="mx-auto min-h-svh w-full max-w-md px-5 pt-8 pb-28">
      <h2 className="mb-5 text-3xl font-semibold tracking-tight">{title}</h2>
      <ul className="space-y-6">
        {list.map((id) => {
          const walk = walks.find((one) => one[0] === id)!;
          return (
            <li key={id}>
              <img src={`/art/${id}.webp`} alt="" className="aspect-[16/10] w-full rounded-2xl object-cover" />
              <p className="mt-3 font-semibold">{walk[1]}</p>
              <p className="text-sm leading-6 text-muted-foreground">{walk[2]}</p>
            </li>
          );
        })}
      </ul>
      <ThumbBar
        value={tab}
        onValueChange={(id) => {
          setTab(id);
          window.scrollTo({ top: 0 });
        }}
        items={[
          { id: "home", label: "Walks", icon: <HouseIcon />, activeIcon: <HouseFillIcon /> },
          { id: "near", label: "Near", icon: <CompassIcon />, activeIcon: <CompassFillIcon /> },
          { id: "news", label: "News", icon: <BellIcon />, activeIcon: <BellFillIcon />, badge: tab === "news" ? undefined : 3 },
          { id: "you", label: "You", icon: <UserIcon />, activeIcon: <UserFillIcon /> },
        ]}
        {...props}
      />
    </div>
  );
}
