"use client";

import * as React from "react";
import { MoonIcon, SunIcon } from "@healing-icons/react";

import { isDark, SmallWorld, useMinute, type SmallWorldProps } from "@/components/ui/small-world";

const team = [
  { id: "mai", who: "Mai", name: "Đà Nẵng", at: [16.05, 108.2], zone: "Asia/Ho_Chi_Minh" },
  { id: "tomas", who: "Tomás", name: "Lisbon", at: [38.72, -9.14], zone: "Europe/Lisbon" },
  { id: "ama", who: "Ama", name: "Accra", at: [5.6, -0.19], zone: "Africa/Accra" },
  { id: "yuki", who: "Yuki", name: "Sapporo", at: [43.06, 141.35], zone: "Asia/Tokyo" },
  { id: "noor", who: "Noor", name: "Montréal", at: [45.5, -73.57], zone: "America/Toronto" },
  { id: "ines", who: "Inés", name: "Valparaíso", at: [-33.05, -71.61], zone: "America/Santiago" },
] satisfies { id: string; who: string; name: string; at: [number, number]; zone: string }[];

export default function SmallWorldDemo(props: Partial<SmallWorldProps>) {
  const [at, setAt] = React.useState<string | null>(null);
  const now = useMinute();

  return (
    <div className="mx-auto grid min-h-svh max-w-6xl items-center gap-x-12 gap-y-6 p-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <SmallWorld places={team} routes={[["mai", "tomas"], ["tomas", "noor"], ["yuki", "mai"]]} value={at} onValueChange={setAt} aria-label="Where the team is" className="mx-auto max-w-80 md:order-2 md:max-w-none" {...props} />
      <div>
        <h2 className="mb-5 text-3xl font-semibold tracking-tight">Who is up right now</h2>
        <ul className="border-t">
          {team.map((one) => (
            <li key={one.id} className="border-b">
              <button type="button" aria-pressed={at === one.id} onClick={() => setAt(at === one.id ? null : one.id)} className="flex min-h-14 w-full items-center gap-3 px-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-accent">
                <span className="text-muted-foreground">{now > 0 && isDark(one.at, now) ? <MoonIcon size={18} /> : <SunIcon size={18} />}</span>
                <span className="font-medium">{one.who}</span>
                <span className="text-muted-foreground">{one.name}</span>
                <span className="ml-auto">{now > 0 && new Intl.DateTimeFormat("en-GB", { timeZone: one.zone, hour: "2-digit", minute: "2-digit" }).format(now)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
