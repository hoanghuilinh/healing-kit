"use client";

import * as React from "react";
import { BookOpenIcon, BoxIcon, CalendarIcon, CreditCardIcon, EnvelopeIcon, InvoiceIcon, StarIcon, TruckIcon } from "@healing-icons/react";

import { PluggedIn, type PluggedInProps } from "@/components/ui/plugged-in";

const apps = [
  { id: "reader", name: "Card reader", line: "Takes the money", icon: <CreditCardIcon size={22} /> },
  { id: "kitchen", name: "Kitchen", line: "Orders print by the oven", icon: <InvoiceIcon size={22} /> },
  { id: "stock", name: "Stock room", line: "Counts down as you sell", icon: <BoxIcon size={22} /> },
  { id: "books", name: "The books", line: "Every sale, written up", icon: <BookOpenIcon size={22} /> },
  { id: "post", name: "Email", line: "Receipts nobody loses", icon: <EnvelopeIcon size={22} /> },
  { id: "rota", name: "Rota", line: "Who is on today", icon: <CalendarIcon size={22} /> },
  { id: "delivery", name: "Delivery", line: "Someone comes for it", icon: <TruckIcon size={22} /> },
  { id: "regulars", name: "Regulars", line: "The tenth coffee is free", icon: <StarIcon size={22} /> },
];

export default function PluggedInDemo(props: Partial<PluggedInProps>) {
  const [on, setOn] = React.useState(["reader", "stock", "post", "delivery"]);

  return (
    <div className="grid min-h-svh content-center bg-background p-4 sm:p-8">
      <div className="mx-auto w-full max-w-6xl">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Plug in the rest of the shop</h2>
        <PluggedIn apps={apps} value={on} onValueChange={setOn} className="mt-8 sm:mt-12" {...props}>
          <p className="text-2xl font-semibold tracking-tight">Tally</p>
          <p className="text-background/70">The till in the middle</p>
          <p className="mt-6 text-5xl font-semibold tracking-tighter tabular-nums">{on.length}</p>
          <p className="text-background/70">of {apps.length} plugged in</p>
        </PluggedIn>
      </div>
    </div>
  );
}
