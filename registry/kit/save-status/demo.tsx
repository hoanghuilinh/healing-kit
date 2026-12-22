"use client";

import * as React from "react";

import { SaveStatus, useAutosave, type SaveStatusProps } from "@/components/ui/save-status";

const START = "Bread: the dark rye, sliced.\nAsk Hạnh about the long table.\nTwo candles, not three.";

export default function SaveStatusDemo(props: Partial<SaveStatusProps>) {
  const [note, setNote] = React.useState(START);
  const [broken, setBroken] = React.useState(false);

  // Stands in for your server. It takes a moment, and fails while the switch is on.
  const save = () => new Promise<void>((done, fail) => setTimeout(() => (broken ? fail(new Error("No answer")) : done()), 900));
  const { state, savedAt, retry } = useAutosave(note, save);

  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border bg-card p-5 text-card-foreground md:p-6">
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4">
            <label htmlFor="note" className="text-lg font-semibold tracking-tight">
              Sunday dinner
            </label>
            <SaveStatus state={state} savedAt={savedAt} onRetry={retry} {...props} />
          </div>
          <textarea id="note" value={note} onChange={(event) => setNote(event.target.value)} rows={6} className="mt-3 w-full resize-none bg-transparent text-base leading-relaxed outline-none" />
        </div>
        <label className="mt-4 flex min-h-11 items-center gap-3 px-1 text-sm text-muted-foreground">
          <input type="checkbox" checked={broken} onChange={(event) => setBroken(event.target.checked)} className="size-4 accent-primary" />
          Pretend the server is down, then type something
        </label>
      </div>
    </div>
  );
}
