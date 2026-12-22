"use client";

import * as React from "react";
import { ArchiveIcon, CalendarCheckIcon, CloudUploadIcon } from "@healing-icons/react";

import { ToastStack, useToast, type ToastStackProps } from "@/components/ui/toast-stack";

const mail = [
  ["Trang Lê", "Photos from the opening night"],
  ["Studio Orla", "Invoice for the oak shelves"],
  ["Bảo Nguyễn", "Can we move Thursday?"],
  ["City Library", "Your hold is ready to pick up"],
  ["Ines Duarte", "Second draft, much shorter"],
];

function Inbox() {
  const toast = useToast();
  const [gone, setGone] = React.useState<string[]>([]);
  const hello = React.useEffectEvent(() => {
    toast({ icon: <CloudUploadIcon size={18} />, title: "Backup finished", description: "All 1,204 messages are safe." });
    toast({ icon: <CalendarCheckIcon size={18} />, title: "Thursday moved to 14:00", description: "Bảo has been told." });
  });
  React.useEffect(() => {
    const timer = setTimeout(() => hello(), 250);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="mx-auto w-full max-w-lg p-5 pt-[8svh]">
      <h2 className="mb-3 text-xl font-semibold tracking-tight">Inbox</h2>
      <ul>
        {mail.map(([from, subject]) => (
          <li key={from} className={gone.includes(from) ? "hidden" : "flex items-center gap-4 border-t py-2.5"}>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{from}</span>
              <span className="block truncate text-sm text-muted-foreground">{subject}</span>
            </span>
            <button
              type="button"
              aria-label={`Archive the message from ${from}`}
              onClick={() => {
                setGone((now) => [...now, from]);
                toast({
                  group: "archive",
                  icon: <ArchiveIcon size={18} />,
                  title: (count) => (count === 1 ? "1 message archived" : `${count} messages archived`),
                  action: { label: "Undo", onClick: (count) => setGone((now) => now.slice(0, -count)) },
                });
              }}
              className="grid size-11 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ArchiveIcon size={19} />
            </button>
          </li>
        ))}
      </ul>
      {gone.length === mail.length && <p className="border-t py-6 text-muted-foreground">All clear. Undo brings them back.</p>}
    </div>
  );
}

export default function ToastStackDemo(props: Partial<ToastStackProps>) {
  return (
    <div className="min-h-svh">
      <ToastStack {...props}>
        <Inbox />
      </ToastStack>
    </div>
  );
}
