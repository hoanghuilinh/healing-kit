"use client";

import * as React from "react";

import { FreshCatch, type FreshCatchProps } from "@/components/ui/fresh-catch";

const LANDED = [
  { lot: 118, fish: "Mackerel", boat: "Annelise", kilos: 38 },
  { lot: 117, fish: "Plaice", boat: "Little Tern", kilos: 12 },
  { lot: 116, fish: "Brown crab", boat: "Ola Marie", kilos: 24 },
  { lot: 115, fish: "Mackerel", boat: "Storm Petrel", kilos: 51 },
  { lot: 114, fish: "Sea bass", boat: "Annelise", kilos: 9 },
  { lot: 113, fish: "Whiting", boat: "Ida", kilos: 17 },
  { lot: 112, fish: "Langoustine", boat: "Ola Marie", kilos: 6 },
  { lot: 111, fish: "Red mullet", boat: "Little Tern", kilos: 8 },
  { lot: 110, fish: "Pollock", boat: "Storm Petrel", kilos: 44 },
];
/** What the next checks bring in. The third one goes wrong. */
const NEXT = [
  [
    { lot: 120, fish: "Squid", boat: "Ida", kilos: 11 },
    { lot: 119, fish: "Turbot", boat: "Little Tern", kilos: 7 },
  ],
  [],
  null,
  [{ lot: 121, fish: "Lobster", boat: "Ola Marie", kilos: 4 }],
];

export default function FreshCatchDemo(props: Partial<FreshCatchProps>) {
  const [landed, setLanded] = React.useState(LANDED);
  const turn = React.useRef(0);

  // Here you would ask your own server.
  const check = async () => {
    await new Promise((done) => setTimeout(done, 1900));
    const more = NEXT[turn.current++ % NEXT.length];
    if (!more) throw new Error("No connection");
    setLanded((was) => [...more.filter(({ lot }) => lot > was[0].lot), ...was]);
  };

  return (
    <div className="grid min-h-dvh w-full place-items-center p-4">
      <FreshCatch heading="Landed today" onRefresh={check} className="h-128 max-h-[calc(100dvh-2rem)] w-full max-w-md rounded-3xl border" {...props}>
        <ul>
          {landed.map(({ lot, fish, boat, kilos }) => (
            <li key={lot} className="flex items-center gap-4 border-b px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{fish}</p>
                <p className="truncate text-sm text-muted-foreground">
                  Lot {lot}, from {boat}
                </p>
              </div>
              <p className="tabular-nums">{kilos} kg</p>
            </li>
          ))}
        </ul>
      </FreshCatch>
    </div>
  );
}
