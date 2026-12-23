"use client";

import * as React from "react";

import { InvoicePage, type InvoicePageProps } from "@/components/ui/invoice-page";

const items = [
  { title: "Light plan for The Keeper of the Tide", text: "Nine lamps, one mirror, and two rounds of changes.", count: 3, unit: "days", price: 420 },
  { title: "Focus and cues, on site", text: "Until the storm in the second act came on time.", count: 2, unit: "days", price: 420 },
  { title: "Lamps, on loan", count: 2, unit: "weeks", price: 90 },
  { title: "Train from Ghent and back", price: 38 },
];

export default function InvoicePageDemo(props: Partial<InvoicePageProps>) {
  const [paid, setPaid] = React.useState<string>();
  const wait = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(wait.current), []);

  return (
    <InvoicePage
      number="2026-041"
      date="2026-12-04"
      due="2026-12-18"
      today="2026-12-10"
      from={{ name: "Ida Moreau", email: "ida@example.com", lines: ["Lighting design", "Lampstraat 12, 9000 Ghent", "VAT BE 0123.456.789"] }}
      to={{ name: "Halm Theatre", lines: ["Attn. Production", "Seestrasse 3, 24999 Halm"] }}
      items={items}
      tax={21}
      before={[{ label: "Paid on November 2", amount: 500 }]}
      bank={{ iban: "BE68 5390 0754 7034" }}
      note="The lamps go back on Monday. If you want to keep two of them for the spring, say so before then."
      paid={paid}
      onSent={(sent) => {
        // Here the money arrives after five seconds. Yours knows from the bank.
        clearTimeout(wait.current);
        if (sent) wait.current = setTimeout(() => setPaid("2026-12-11"), 5000);
      }}
      {...props}
    />
  );
}
