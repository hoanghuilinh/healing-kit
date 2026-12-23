"use client";

import * as React from "react";
import { BowlFoodIcon, BusIcon, Camera2Icon, CoffeeIcon, GreekTempleIcon, LanguageIcon, MusicNoteIcon, PinIcon, PlaneIcon, SuitcaseIcon, SunCloudIcon, TicketIcon, TrainIcon, UmbrellaBeachIcon, WalletIcon, BedIcon } from "@healing-icons/react";

import { TooManyTabs, type OpenTab, type TooManyTabsProps } from "@/components/ui/too-many-tabs";

const [sea, clay, ochre, moss, brick] = ["#2f7f95", "#c05f3a", "#c4921f", "#5f8a4c", "#b23f3f"];

const trip: (OpenTab & { text: string })[] = [
  { id: "flights", title: "Flights", icon: <PlaneIcon />, color: sea, note: "Out on the 9th", text: "Out on the 9th at 7:15, back on the 16th at 18:40. Window seats both ways, and one bag to share." },
  { id: "sleep", title: "Where to sleep", icon: <BedIcon />, color: clay, note: "Two places", text: "Three nights up in Alfama with the bells, then four by the river with a kitchen and a proper table." },
  { id: "tram", title: "Tram 28 without the crowd", icon: <BusIcon />, color: ochre, note: "Before nine", text: "Get on at Campo de Ourique, not at Martim Moniz, and go before nine. Sit on the right for the view." },
  { id: "eat", title: "Where to eat", icon: <BowlFoodIcon />, color: brick, note: "Eleven places", text: "Sardines on paper, clams in garlic, a pork roll eaten standing up. Book the one with the blue door." },
  { id: "sintra", title: "A day in Sintra", icon: <TrainIcon />, color: moss, note: "Forty minutes by train", text: "Forty minutes by train from Rossio. Start at the far palace and walk down through the garden." },
  { id: "tiles", title: "The tile museum", icon: <GreekTempleIcon />, color: sea, note: "Closed on Mondays", text: "Closed on Mondays. Go late, when the light comes in low over the courtyard and the groups have left." },
  { id: "words", title: "A few words", icon: <LanguageIcon />, color: clay, note: "Bom dia", text: "Bom dia. Por favor. A conta, se faz favor. The rest is pointing, and nobody minds." },
  { id: "weather", title: "Weather in May", icon: <SunCloudIcon />, color: ochre, note: "Bring a jacket", text: "Warm at noon, windy at the water, cool after ten. A light jacket, and shoes that hold on wet stone." },
  { id: "beach", title: "Which beach", icon: <UmbrellaBeachIcon />, color: sea, note: "Take the ferry", text: "Take the ferry to Cacilhas and the bus from there. The sand goes on for miles, so keep walking." },
  { id: "fado", title: "Fado on a Tuesday", icon: <MusicNoteIcon />, color: brick, note: "Small room", text: "The small room behind the grocery. No stage, no microphone, and no talking once it starts." },
  { id: "bags", title: "Packing list", icon: <SuitcaseIcon />, color: moss, note: "Half done", text: "Half done. Still missing: sunscreen, the good adapter, and a book that is not about work." },
  { id: "view", title: "Best view at sunset", icon: <Camera2Icon />, color: clay, note: "Bring a bottle", text: "Senhora do Monte, up the last stairs. Everybody claps when the sun is gone, so join in." },
  { id: "castle", title: "Castle tickets", icon: <TicketIcon />, color: ochre, note: "Not yet booked", text: "Not booked yet. The first hour is the quiet one, with the peacocks still asleep in the trees." },
  { id: "cafe", title: "Coffee, but where", icon: <CoffeeIcon />, color: moss, note: "Four of them", text: "Ask for a bica at the counter. Sitting down costs more, and you would miss the talk." },
  { id: "money", title: "What it costs", icon: <WalletIcon />, color: brick, note: "So far", text: "Flights and beds are paid. For the rest, a round sum each into the jar, and nobody counts." },
];

export default function TooManyTabsDemo(props: Partial<TooManyTabsProps>) {
  const [tabs, setTabs] = React.useState<OpenTab[]>(trip);
  const [open, setOpen] = React.useState<string | undefined>("sintra");
  const added = React.useRef(0);
  return (
    <main className="grid min-h-svh grid-cols-[minmax(0,1fr)] bg-[#e3ddd2] p-3 sm:p-8 dark:bg-[#0e0d0c]">
      <TooManyTabs
        tabs={tabs}
        onTabsChange={setTabs}
        value={open}
        onValueChange={setOpen}
        onAdd={() => {
          const id = `new-${++added.current}`;
          setTabs([...tabs, { id, title: "New note", icon: <PinIcon />, color: sea, note: "Empty" }]);
          setOpen(id);
        }}
        label="Lisbon in May"
        {...props}
      >
        {(tab) => (
          <article key={tab.id} className="relative flex h-full min-h-80 flex-col justify-end overflow-clip rounded-[inherit] p-6 transition-opacity duration-200 motion-reduce:transition-none sm:p-10 starting:opacity-0">
            <span aria-hidden className="absolute top-6 right-6 text-[color-mix(in_oklab,var(--tint)_38%,var(--paper))] *:size-[min(46svh,62vw)] sm:top-10 sm:right-10">
              {tab.icon}
            </span>
            <h2 className="max-w-[14ch] text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">{tab.title}</h2>
            <p className="mt-5 max-w-lg text-lg text-pretty text-foreground/80">{trip.find((one) => one.id === tab.id)?.text ?? "Nothing here yet. Start with the thing you would forget."}</p>
          </article>
        )}
      </TooManyTabs>
    </main>
  );
}
