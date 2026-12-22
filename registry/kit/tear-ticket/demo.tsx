"use client";

import * as React from "react";
import { ArrowDownIcon } from "@healing-icons/react";

import { TearTicket, type TearTicketProps } from "@/components/ui/tear-ticket";

export default function TearTicketDemo(props: Partial<TearTicketProps>) {
  const [torn, setTorn] = React.useState(false);
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted p-6">
      <TearTicket
        torn={torn}
        onTear={() => setTorn(true)}
        paperClassName="bg-[#ffe9c7] text-[#3b1d10]"
        stub={
          <span className="flex items-center justify-between px-6 pt-6 pb-5">
            <span>
              <span className="block font-semibold">Admit one</span>
              <span className="block text-sm">Pull or press to check in</span>
            </span>
            <ArrowDownIcon size={22} />
          </span>
        }
        after={
          <p>
            <span className="font-medium">You are in.</span> Doors open at 19:00.{" "}
            <button type="button" onClick={() => setTorn(false)} className="h-11 rounded-full px-3 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              Put it back
            </button>
          </p>
        }
        {...props}
      >
        <img src="/art/night.webp" alt="" className="h-44 w-full object-cover" />
        <div className="px-6 pt-5 pb-7">
          <h2 className="text-2xl font-semibold tracking-tight text-balance">Rooftop cinema: The Last Tram</h2>
          <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
            {[["Date", "Fri, June 6"], ["Row", "D"], ["Seat", "14"]].map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </TearTicket>
    </div>
  );
}
