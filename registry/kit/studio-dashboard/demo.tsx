"use client";

import { FileExportIcon } from "@healing-icons/react";

import { StudioDashboard, type StudioDashboardProps } from "@/components/ui/studio-dashboard";

// Sample year for a small pottery shop: quiet in summer, busy before the holidays.
const end = Date.UTC(2026, 11, 20);
const days = Array.from({ length: 371 }, (_, i) => {
  const date = new Date(end - (370 - i) * 86_400_000);
  const noise = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const month = date.getUTCMonth();
  const season = [0.7, 0.8, 0.9, 1, 1, 0.8, 0.55, 0.6, 0.9, 1.1, 1.5, 2][month];
  const orders = Math.round((3 + noise * 6 + (date.getUTCDay() % 6 === 0 ? 4 : 0)) * season);
  return { date: date.toISOString().slice(0, 10), orders, sales: Math.round(orders * (38 + noise * 22)), visits: Math.round(orders * (22 + noise * 14)) };
});
const products = [
  { name: "Tea bowl, ash gray", image: "/art/cup.webp", share: 0.38 },
  { name: "Tall vase", image: "/art/vase.webp", share: 0.27 },
  { name: "Set of river stones", image: "/art/stones.webp", share: 0.14 },
];
const waiting = [
  { id: "1042", who: "Ngọc Trần", what: "Asks if the glaze is safe for tea", since: "9 min" },
  { id: "1039", who: "Oskar Lindh", what: "Wrong street number on the label", since: "1 hr" },
  { id: "1031", who: "Café Mưa", what: "Wants forty cups by February", since: "Yesterday" },
];

export default function StudioDashboardDemo(props: Partial<StudioDashboardProps>) {
  return (
    <StudioDashboard
      title="Good morning, Lam"
      days={days}
      products={products}
      waiting={waiting}
      accent="#d0623f"
      actions={
        <button type="button" className="flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <FileExportIcon size={17} /> Export
        </button>
      }
      {...props}
    />
  );
}
