"use client";

import * as React from "react";
import { ArrowUpIcon, PlusIcon } from "@healing-icons/react";

import { RoomLeft, type RoomPart, type RoomLeftProps } from "@/components/ui/room-left";

const start: RoomPart[] = [
  { id: "rules", label: "Instructions", tokens: 6200, color: "#64748b" },
  { id: "files", label: "Three recipes, one spreadsheet", tokens: 58400, color: "#0d9488", action: "Remove" },
  { id: "old", label: "Earlier messages", tokens: 91300, color: "#6366f1", action: "Shorten" },
  { id: "new", label: "Last ten messages", tokens: 14800, color: "#f59e0b" },
];

export default function RoomLeftDemo(props: Partial<RoomLeftProps>) {
  const [parts, setParts] = React.useState(start);
  const free = async (id: string) => {
    await new Promise((done) => setTimeout(done, 700));
    setParts((all) => (id === "files" ? all.filter((part) => part.id !== id) : all.map((part) => (part.id === id ? { ...part, tokens: 9400, action: undefined } : part))));
  };
  return (
    <div className="flex min-h-svh flex-col items-center justify-end gap-6 p-5 pb-10 sm:pb-16">
      <p className="w-full max-w-xl text-pretty text-muted-foreground">We have been at this menu since Monday. If answers start to forget the walnuts, make some room first.</p>
      <form onSubmit={(event) => event.preventDefault()} className="w-full max-w-xl rounded-3xl border bg-card p-2 shadow-sm focus-within:border-ring">
        <textarea aria-label="Message" rows={2} placeholder="Ask about the menu" className="block w-full resize-none bg-transparent px-3 pt-2.5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Add a file" className="grid size-11 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"><PlusIcon size={20} /></button>
          <RoomLeft parts={parts} limit={200000} onFree={free} {...props} className="ml-auto" />
          <button type="submit" aria-label="Send" className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"><ArrowUpIcon size={20} /></button>
        </div>
      </form>
    </div>
  );
}
