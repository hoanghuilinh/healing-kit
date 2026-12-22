"use client";

import * as React from "react";
import { BookOpenIcon, CalendarIcon, ChartBarIcon, GearIcon, InboxIcon, MugIcon, UsersIcon } from "@healing-icons/react";

import { FoldSidebar, type FoldSidebarProps } from "@/components/ui/fold-sidebar";

const groups = [
  {
    items: [
      { label: "Orders", icon: <InboxIcon size={20} />, href: "#orders", count: 6 },
      { label: "Kiln calendar", icon: <CalendarIcon size={20} />, href: "#calendar" },
      { label: "Glazes", icon: <BookOpenIcon size={20} />, href: "#glazes" },
    ],
  },
  {
    label: "Studio",
    items: [
      { label: "Members", icon: <UsersIcon size={20} />, href: "#members", count: 2 },
      { label: "Sales", icon: <ChartBarIcon size={20} />, href: "#sales" },
      { label: "Settings", icon: <GearIcon size={20} />, href: "#settings" },
    ],
  },
];

const orders = [
  ["Six ramen bowls", "Hạnh Vũ", "Second firing", "/art/cup.webp"],
  ["Tall vase, ash glaze", "Rosa Blooms", "Drying", "/art/vase.webp"],
  ["Set of tiles", "Studio Orla", "On the wheel", "/art/blocks.webp"],
  ["Tea cups for two", "Bảo Nguyễn", "Ready", "/art/stones.webp"],
];

export default function FoldSidebarDemo(props: Partial<FoldSidebarProps>) {
  const [page, setPage] = React.useState("#orders");
  return (
    <div onClickCapture={(event) => setPage((event.target as HTMLElement).closest("a")?.getAttribute("href") ?? page)}>
      <FoldSidebar name="Clay & Co" mark={<span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><MugIcon size={18} /></span>} groups={groups} current={page} className="min-h-svh" {...props}>
        <div className="mx-auto max-w-2xl p-5 md:p-10">
          <h2 className="text-2xl font-semibold tracking-tight">Orders</h2>
          <p className="mt-1 hidden text-sm text-muted-foreground md:block">Drag the edge of the sidebar, or press Ctrl B.</p>
          <ul className="mt-6 divide-y">
            {orders.map(([what, who, state, art]) => (
              <li key={what} className="flex items-center gap-4 py-3">
                <img src={art} alt="" className="size-12 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{what}</span>
                  <span className="block text-sm text-muted-foreground">{who}</span>
                </span>
                <span className="text-sm text-muted-foreground">{state}</span>
              </li>
            ))}
          </ul>
        </div>
      </FoldSidebar>
    </div>
  );
}
