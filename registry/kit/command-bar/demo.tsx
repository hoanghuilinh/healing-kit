"use client";

import * as React from "react";
import { BellSlashIcon, CalendarPlusIcon, FileContentIcon, MapPinIcon, MoonIcon, UserPlusIcon, UsersIcon } from "@healing-icons/react";

import { CommandBar, type CommandBarProps } from "@/components/ui/command-bar";

const items = [
  { id: "trip", label: "Plan a new trip", icon: <CalendarPlusIcon size={18} />, group: "Do something", keywords: ["add", "create"] },
  { id: "invite", label: "Invite someone", icon: <UserPlusIcon size={18} />, group: "Do something", keywords: ["share", "friend"] },
  { id: "quiet", label: "Mute until Monday", icon: <BellSlashIcon size={18} />, group: "Do something", keywords: ["notifications", "silence"] },
  { id: "dark", label: "Switch to dark", icon: <MoonIcon size={18} />, group: "Do something", keywords: ["theme", "night"] },
  { id: "danang", label: "Đà Nẵng in March", hint: "4 days", icon: <MapPinIcon size={18} />, group: "Trips" },
  { id: "hue", label: "Huế by train", hint: "2 days", icon: <MapPinIcon size={18} />, group: "Trips" },
  { id: "pack", label: "Packing list, rainy season", hint: "Note", icon: <FileContentIcon size={18} />, group: "Trips" },
  { id: "crew", label: "People on Đà Nẵng in March", hint: "6 people", icon: <UsersIcon size={18} />, group: "Trips" },
];

export default function CommandBarDemo(props: Partial<CommandBarProps>) {
  const [picked, setPicked] = React.useState("");
  return (
    <div className="flex min-h-svh flex-col items-center justify-start bg-muted p-5 pt-[9svh]">
      <CommandBar items={items} onSelect={(item) => setPicked(item.label)} className="max-w-xl" {...props} />
      <p role="status" className="mt-5 text-sm text-foreground/75">{picked ? `You picked “${picked}”.` : "Try “danang”, “theme” or just “mum”."}</p>
    </div>
  );
}
