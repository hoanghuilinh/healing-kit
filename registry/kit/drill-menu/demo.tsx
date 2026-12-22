"use client";

import * as React from "react";
import { ArrowDoorOutIcon, BellIcon, LanguageIcon, MoonIcon, TextSizeIcon, UserIcon } from "@healing-icons/react";

import { DrillMenu, type DrillMenuItem, type DrillMenuProps } from "@/components/ui/drill-menu";

export default function DrillMenuDemo(props: Partial<DrillMenuProps>) {
  const [set, setSet] = React.useState({ Theme: "Dark", "Text size": "Medium", Language: "Tiếng Việt" });
  const page = React.useRef<HTMLDivElement>(null);
  const [told, setTold] = React.useState(["Replies", "Invoices"]);

  const choice = (name: keyof typeof set, icon: React.ReactNode, options: string[]): DrillMenuItem => ({
    label: name,
    icon,
    value: set[name],
    items: options.map((option) => ({ label: option, checked: set[name] === option, then: "back", onSelect: () => setSet({ ...set, [name]: option }) })),
  });
  const items: DrillMenuItem[] = [
    { label: "Your profile", icon: <UserIcon size={19} /> },
    choice("Theme", <MoonIcon size={19} />, ["Light", "Dark", "Same as the system"]),
    choice("Text size", <TextSizeIcon size={19} />, ["Small", "Medium", "Large"]),
    choice("Language", <LanguageIcon size={19} />, ["English", "Tiếng Việt", "日本語", "Português", "Eesti"]),
    {
      label: "Notifications",
      icon: <BellIcon size={19} />,
      value: told.length ? `${told.length} on` : "Off",
      items: ["Replies", "Mentions", "Invoices", "Weekly summary"].map((name) => ({
        label: name,
        checked: told.includes(name),
        onSelect: () => setTold(told.includes(name) ? told.filter((item) => item !== name) : [...told, name]),
      })),
    },
    { label: "Sign out", icon: <ArrowDoorOutIcon size={19} />, danger: true, divide: true },
  ];

  return (
    <div ref={page} className="flex min-h-svh justify-center p-5 pt-[9svh]">
      <div className="w-72">
        <DrillMenu
          items={items}
          defaultOpen
          container={page}
          trigger={
            <button type="button" className="flex h-14 w-full items-center gap-3 rounded-2xl border bg-card px-3 text-left text-sm text-card-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
              <img src="/art/petals.webp" alt="" className="size-9 rounded-full object-cover" />
              <span>
                <span className="block font-semibold">Trang Lê</span>
                <span className="block text-muted-foreground">Studio Orla</span>
              </span>
            </button>
          }
          {...props}
        />
      </div>
    </div>
  );
}
