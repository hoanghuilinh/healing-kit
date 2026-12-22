"use client";

import * as React from "react";
import { CalendarClockIcon, FilePenIcon, PaperPlaneIcon } from "@healing-icons/react";

import { SplitAction, type SplitActionProps } from "@/components/ui/split-action";

const ways = [
  { id: "now", label: "Send now", hint: "Goes to 48 readers right away.", icon: <PaperPlaneIcon size={17} /> },
  { id: "later", label: "Send tomorrow at 8", hint: "When most of them open their mail.", icon: <CalendarClockIcon size={17} /> },
  { id: "draft", label: "Keep as draft", hint: "Only you can see it.", icon: <FilePenIcon size={17} /> },
];
const said: Record<string, string> = { now: "Sent to 48 readers.", later: "Set for tomorrow, 8:00.", draft: "Saved with your drafts." };

export default function SplitActionDemo(props: Partial<SplitActionProps>) {
  const [note, setNote] = React.useState("Last edited a minute ago.");
  return (
    <div className="flex min-h-svh items-center justify-center p-6 pb-40">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-semibold tracking-tight text-balance">What the river left behind</h2>
        <p className="mt-2 text-muted-foreground">Letter 31, about the flood market and the man who repairs boats with tea tins.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <SplitAction items={ways} onAction={(id) => setNote(said[id])} {...props} />
          <p role="status" className="text-sm text-muted-foreground">{note}</p>
        </div>
      </div>
    </div>
  );
}
