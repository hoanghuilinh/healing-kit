"use client";

import * as React from "react";

import { InTheRoom, type Person, type Spot, type InTheRoomProps } from "@/components/ui/in-the-room";
import { cn } from "@/lib/utils";

/** What the other two do, over and over: where they go, how far along it they read, and what they say about it. */
interface Act {
  on: string;
  x: number;
  y: number;
  to?: number;
  stay: number;
  says?: string;
  press?: boolean;
}
const OTHERS: { person: Person; acts: Act[] }[] = [
  {
    person: { id: "mai", name: "Mai", color: "#e98a6b" },
    acts: [
      { on: "torch", x: 0.2, y: 0.6, to: 0.5, stay: 3600, says: "The good one, this time" },
      { on: "photo", x: 0.62, y: 0.47, stay: 1600, press: true },
      { on: "title", x: 0.15, y: 0.7, to: 0.9, stay: 1700 },
      { on: "rain", x: 0.3, y: 0.5, stay: 2300 },
      { on: "soup", x: 0.15, y: 0.6, to: 0.55, stay: 2100, press: true },
    ],
  },
  {
    person: { id: "theo", name: "Theo", color: "#8fb2e0" },
    acts: [
      { on: "photo", x: 0.24, y: 0.62, to: 0.34, stay: 2600 },
      { on: "rain", x: 0.1, y: 0.7, to: 0.75, stay: 3400, says: "We say this every year" },
      { on: "ball", x: 0.35, y: 0.5, stay: 1500, press: true },
      { on: "meet", x: 0.2, y: 0.4, to: 0.8, stay: 1900 },
      { on: "torch", x: 0.7, y: 0.5, stay: 1500 },
    ],
  },
];
function at(time: number): Person[] {
  return OTHERS.map(({ person, acts }) => {
    const round = acts.reduce((sum, act) => sum + act.stay, 0);
    let left = time % round;
    let presses = Math.floor(time / round) * acts.filter((act) => act.press).length;
    for (const act of acts) {
      if (left < act.stay) {
        const read = Math.min(1, Math.max(0, (left - 400) / (act.stay * 0.6)));
        return {
          ...person,
          spot: { on: act.on, x: act.x + ((act.to ?? act.x) - act.x) * read, y: act.y },
          says: act.says?.slice(0, Math.floor(Math.max(0, left - 500) / 55)),
          presses: presses + (act.press && left > 700 ? 1 : 0),
        };
      }
      left -= act.stay;
      if (act.press) presses++;
    }
    return person;
  });
}

/** One plan, laid out twice. The words are the same, their places are not. */
function Plan({ wide }: { wide?: boolean }) {
  const things = [
    ["soup", "Soup, in the big pot", "Mai"],
    ["torch", "Torch", "Theo"],
    ["ball", "A ball with air in it", "You"],
  ];
  return (
    <div className={cn("bg-card text-card-foreground", wide ? "grid grid-cols-[1.35fr_1fr] gap-x-[5%] gap-y-4 p-5 sm:p-7" : "flex flex-col gap-4 p-4")}>
      <header className={cn(wide && "col-span-2")}>
        <h2 data-room="title" className={cn("w-fit font-semibold tracking-tight", wide ? "text-xl sm:text-3xl" : "text-xl leading-tight")}>
          Saturday at the lake
        </h2>
        <p data-room="meet" className="mt-1 w-fit text-sm text-muted-foreground">
          Nine o’clock at the bakery, the one with the good rolls.
        </p>
      </header>
      <ul className={cn("divide-y text-sm", wide && "order-1 self-center")}>
        {things.map(([id, what, who]) => (
          <li key={id} data-room={id} className="py-2.5">
            <span className="block font-medium">{what}</span>
            <span className="text-muted-foreground">{who}</span>
          </li>
        ))}
      </ul>
      <img data-room="photo" src="/art/tide.webp" alt="Low sun over calm water" draggable={false} className={cn("w-full rounded-lg object-cover", wide ? "h-full min-h-32" : "aspect-4/3")} />
      <p data-room="rain" className={cn("rounded-lg bg-secondary px-3.5 py-3 text-sm text-secondary-foreground", wide && "order-2 col-span-2")}>
        If it rains, we go anyway.
      </p>
    </div>
  );
}

export default function InTheRoomDemo(props: Partial<InTheRoomProps>) {
  const wall = React.useRef<HTMLDivElement>(null);
  const [others, setOthers] = React.useState(() => at(2600));
  const [me, setMe] = React.useState<{ in: string; spot: Spot | null; says: string; presses: number }>({ in: "", spot: null, says: "", presses: 0 });

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let time = 2600;
    let tick: ReturnType<typeof setInterval> | undefined;
    const watch = new IntersectionObserver(([entry]) => {
      clearInterval(tick);
      if (entry.isIntersecting) tick = setInterval(() => setOthers(at((time += 50))), 50);
    });
    watch.observe(wall.current!);
    return () => {
      watch.disconnect();
      clearInterval(tick);
    };
  }, []);

  /** Whoever points in one of the two is seen in the other. */
  const room = (name: string, plan: React.ReactNode) => (
    <InTheRoom
      color="#f2bf4e"
      people={me.in && me.in !== name ? [...others, { id: "you", name: "You", color: "#f2bf4e", spot: me.spot, says: me.says, presses: me.presses }] : others}
      onMove={(spot) => setMe((was) => ({ ...was, in: name, spot }))}
      onPress={() => setMe((was) => ({ ...was, presses: was.presses + 1 }))}
      onSay={(says) => setMe((was) => ({ ...was, says }))}
      {...props}
    >
      {plan}
    </InTheRoom>
  );
  return (
    <div className="grid min-h-svh content-center bg-secondary/60 p-4 sm:p-8">
      <div ref={wall} className="mx-auto grid w-full max-w-5xl items-center gap-5 sm:gap-8 md:grid-cols-[1fr_16rem]">
        <figure>
          <div className="overflow-hidden rounded-xl shadow-xl ring-1 ring-foreground/8">{room("laptop", <Plan wide />)}</div>
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">
            On a laptop. <span className="pointer-coarse:hidden">Point at something, or press / to say something.</span>
            <span className="hidden pointer-coarse:inline">Tap something. Tap twice to say something.</span>
          </figcaption>
        </figure>
        <figure>
          <div tabIndex={0} aria-label="The same plan on a phone" role="region" className="h-104 overflow-y-auto overscroll-contain rounded-[1.75rem] shadow-xl ring-6 ring-foreground/85 outline-none [scrollbar-width:none] focus-visible:ring-ring max-md:mx-auto max-md:h-80 max-md:w-64">
            {room("phone", <Plan />)}
          </div>
          <figcaption className="mt-3 text-center text-sm text-muted-foreground">The same plan on a phone</figcaption>
        </figure>
      </div>
    </div>
  );
}
