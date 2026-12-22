"use client";

import * as React from "react";
import { ArrowUpIcon } from "@healing-icons/react";

import { CallByName, CalledText, Face, type Called, type CallByNameProps } from "@/components/ui/call-by-name";

const people = [
  { id: "ana", name: "Ana Lima", note: "Glazes", color: "#d9623a" },
  { id: "kofi", name: "Kofi Mensah", note: "Runs the kiln", color: "#4f74d9" },
  { id: "hanh", name: "Hạnh Vũ", note: "Shop and orders", color: "#2f8f78" },
  { id: "ines", name: "Inês Rocha", note: "Photos", color: "#b4508e" },
  { id: "tomas", name: "Tomás Rey", note: "Throwing", color: "#b98412" },
  { id: "yuki", name: "Yuki Mori", note: "Learning since May", color: "#6b7785" },
];
const first = "@Ana Lima the neck came out thinner than the drawing. Could you ask @Kofi Mensah before it goes in again?";
const draft: Called = { text: first, mentions: [{ id: "ana", start: 0, end: 9 }, { id: "kofi", start: first.indexOf("@K"), end: first.indexOf("@K") + 12 }] };

export default function CallByNameDemo(props: Partial<CallByNameProps>) {
  const [value, setValue] = React.useState(draft);
  const [sent, setSent] = React.useState<Called[]>([]);
  const told = people.filter((person) => value.mentions.some((one) => one.id === person.id));

  return (
    <div className="mx-auto grid min-h-svh max-w-2xl content-center gap-6 p-5 sm:p-8">
      <div className="flex items-center gap-4">
        <img src="/art/vase.webp" alt="" className="h-20 w-16 rounded-xl object-cover" />
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Tall vase, second try</h2>
          <p className="text-muted-foreground">Out of the kiln this morning</p>
        </div>
      </div>
      {sent.map((one, i) => (
        <p key={i} className="rounded-2xl bg-secondary p-4 leading-7 whitespace-pre-wrap">
          <CalledText value={one} people={people} />
        </p>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!value.text.trim()) return;
          setSent([...sent.slice(-1), value]);
          setValue({ text: "", mentions: [] });
        }}
      >
        <CallByName people={people} value={value} onValueChange={setValue} aria-label="Your comment" placeholder="Write something. Type @ to call someone." {...props} />
        <div className="mt-3 flex items-center gap-3">
          <span className="flex -space-x-2">
            {told.map((person) => (
              <Face key={person.id} person={person} className="ring-2 ring-background" />
            ))}
          </span>
          <p role="status" className="flex-1 text-sm text-muted-foreground">
            {told.length ? `${new Intl.ListFormat("en").format(told.map((one) => one.name.split(" ")[0]))} will get a note` : "Nobody gets a note yet"}
          </p>
          <button type="submit" aria-label="Send" className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50">
            <ArrowUpIcon size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}
