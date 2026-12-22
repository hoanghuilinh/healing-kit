"use client";

import * as React from "react";
import { CalendarIcon, TruckIcon } from "@healing-icons/react";

import { NewsTray, type NewsTrayItem, type NewsTrayProps } from "@/components/ui/news-tray";

const photo = (name: string) => <img src={`/art/${name}.webp`} alt="" draggable={false} className="size-full object-cover" />;
const start: NewsTrayItem[] = [
  { id: "1", from: "Hạnh", text: "left a note on Glaze tests: the blue one, please.", time: "5 min ago", picture: photo("petals"), unread: true },
  { id: "2", from: "Clay delivery", text: "is two streets away.", time: "20 min ago", picture: <TruckIcon size={18} />, unread: true },
  { id: "3", from: "Tomas", text: "booked wheel two for Saturday.", time: "1 hour ago", picture: photo("stones") },
  { id: "4", from: "Open studio", text: "moved to Friday at three.", time: "Yesterday", picture: <CalendarIcon size={18} /> },
  { id: "5", from: "Mai", text: "sent four photos of the kiln.", time: "Yesterday", picture: photo("vase") },
];
const more = [
  ["Oskar", "is asking if the kiln is still warm.", "cup"],
  ["Lan", "finished the bowls. All six.", "arches"],
  ["Hạnh", "changed her mind. The green one.", "petals"],
];

export default function NewsTrayDemo(props: Partial<NewsTrayProps>) {
  const [items, setItems] = React.useState(start);
  const sent = React.useRef(0);
  return (
    <div className="min-h-svh p-4 md:p-10">
      <div className="mx-auto max-w-2xl">
        <header className="flex h-16 items-center justify-between rounded-2xl border pr-2.5 pl-5">
          <span className="font-semibold">Wheel & Kiln</span>
          <NewsTray items={items} onItemsChange={setItems} defaultOpen {...props} />
        </header>
        <button
          type="button"
          onClick={() => {
            const [from, text, art] = more[sent.current++ % more.length];
            setItems((old) => [{ id: `n${sent.current}`, from, text, time: "Just now", picture: photo(art), unread: true }, ...old]);
          }}
          className="mt-4 h-11 rounded-full bg-secondary px-5 text-sm font-medium text-secondary-foreground outline-none hover:bg-secondary/80 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Send one
        </button>
      </div>
    </div>
  );
}
