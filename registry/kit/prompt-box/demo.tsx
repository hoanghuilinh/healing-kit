"use client";

import * as React from "react";

import { PromptBox, type PromptBoxProps } from "@/components/ui/prompt-box";

export default function PromptBoxDemo(props: Partial<PromptBoxProps>) {
  const [asked, setAsked] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const settle = () => {
    clearTimeout(timer.current);
    setBusy(false);
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5">
      <div className="w-full max-w-xl">
        <h2 className="mb-6 text-3xl font-medium tracking-tight text-balance">{asked || "What are you working on?"}</h2>
        <PromptBox
          busy={busy}
          onSend={(text) => {
            setAsked(text || "Looking at your files");
            setBusy(true);
            timer.current = setTimeout(settle, 4000);
          }}
          onStop={settle}
          {...props}
        />
        <p className="mt-3 h-5 px-3 text-sm text-muted-foreground">{busy ? "Writing an answer. Press stop to end it." : "Enter to send, Shift Enter for a new line."}</p>
      </div>
    </div>
  );
}
