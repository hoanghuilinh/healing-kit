"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { HeatCalendar } from "@/components/ui/heat-calendar";
import { NumberRoll } from "@/components/ui/number-roll";
import { ScrubChart } from "@/components/ui/scrub-chart";
import { SlidingTabs } from "@/components/ui/sliding-tabs";

export interface StudioDashboardDay {
  /** Like "2026-03-14". */
  date: string;
  sales: number;
  orders: number;
  visits: number;
}

export interface StudioDashboardProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  title: string;
  /** Oldest first, one entry a day. A year or more gives the calendar something to show. */
  days: StudioDashboardDay[];
  /** Things that sell, for the whole period shown. */
  products: { name: string; image?: string; share: number }[];
  /** Orders that need someone, newest first. */
  waiting: { id: string; who: string; what: string; since: string }[];
  /** Buttons at the top right. */
  actions?: React.ReactNode;
  onOpenOrder?: (id: string) => void;
  currency?: string;
  locale?: string;
  /** Any CSS color for the marks in the charts. */
  accent?: string;
}

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

/** Morning view for a small shop: what came in, what moved, and who is waiting for you. */
export function StudioDashboard({ title, days, products, waiting, actions, onOpenOrder, currency = "USD", locale = "en-US", accent = "var(--primary)", className, ...props }: StudioDashboardProps) {
  const [range, setRange] = React.useState("30");
  const span = Number(range);
  const now = days.slice(-span);
  const before = days.slice(-span * 2, -span);
  const sum = (list: StudioDashboardDay[], key: "sales" | "orders" | "visits") => list.reduce((total, day) => total + day[key], 0);
  const money = { style: "currency", currency, maximumFractionDigits: 0 } as const;
  const day = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });

  const orders = sum(now, "orders");
  const visits = sum(now, "visits");
  const figures = [
    { name: "Orders", value: orders, was: sum(before, "orders") },
    { name: "Visits", value: visits, was: sum(before, "visits") },
    { name: "An average order", value: orders ? sum(now, "sales") / orders : 0, was: sum(before, "sales") / (sum(before, "orders") || 1), format: money },
  ];

  return (
    <main className={cn("@container min-h-svh bg-background text-foreground", className)} {...props}>
      <div className="mx-auto max-w-6xl px-5 py-8 @3xl:px-10 @3xl:py-12">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <div className="flex flex-wrap items-center gap-3">
            <SlidingTabs aria-label="Time range" items={RANGES} value={range} onValueChange={setRange} className="w-auto" />
            {actions}
          </div>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 @4xl:grid-cols-[minmax(0,1fr)_18rem]">
          <section aria-label="Sales">
            <ScrubChart title={`Sales a day, last ${span} days`} data={now.map((entry) => ({ label: day.format(new Date(`${entry.date}T00:00:00Z`)), value: entry.sales }))} format={money} locale={locale} color={accent} height={280} />
            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-t pt-6 @xl:grid-cols-3">
              {figures.map(({ name, value, was, format }) => {
                const change = was ? value / was - 1 : 0;
                const Arrow = change < 0 ? ArrowDownIcon : ArrowUpIcon;
                return (
                  <div key={name}>
                    <dt className="text-sm text-muted-foreground">{name}</dt>
                    <dd>
                      <NumberRoll value={value} locale={locale} format={format} className="mt-1 text-2xl font-semibold tracking-tight" />
                      <span className="mt-1 flex items-center gap-1 text-sm">
                        <Arrow size={15} /> {percent.format(Math.abs(change))} {change < 0 ? "less" : "more"} <span className="sr-only @xl:not-sr-only">than before</span>
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section aria-labelledby="waiting">
            <h2 id="waiting" className="text-lg font-semibold">
              {waiting.length ? `${waiting.length} waiting for you` : "Nobody is waiting"}
            </h2>
            <ul className="mt-3">
              {waiting.map((order) => (
                <li key={order.id} className="border-t">
                  <button type="button" onClick={() => onOpenOrder?.(order.id)} className="group flex w-full items-baseline justify-between gap-4 rounded-md py-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="min-w-0">
                      <span className="block font-medium underline-offset-4 group-hover:underline">{order.who}</span>
                      <span className="block truncate text-sm text-muted-foreground">{order.what}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground">{order.since}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="rhythm" className="min-w-0">
            <h2 id="rhythm" className="mb-5 text-lg font-semibold">
              Orders, day by day
            </h2>
            <HeatCalendar color={accent} data={Object.fromEntries(days.map((entry) => [entry.date, entry.orders]))} end={days.at(-1)?.date ?? "2026-01-01"} locale={locale} describe={(value) => (value === 1 ? "1 order" : `${value || "No"} orders`)} aria-label="Orders by day" />
          </section>

          <section aria-labelledby="products">
            <h2 id="products" className="text-lg font-semibold">
              What sells
            </h2>
            <ul className="mt-4 space-y-4">
              {products.map((product) => (
                <li key={product.name} className="flex items-center gap-3">
                  {product.image && <img src={product.image} alt="" className="size-11 rounded-xl object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{product.name}</span>
                      <span className="tabular-nums">{percent.format(product.share)}</span>
                    </p>
                    <div aria-hidden className="mt-2 h-1.5 rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${product.share * 100}%`, background: accent }} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
