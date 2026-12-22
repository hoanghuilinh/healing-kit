"use client";

import * as React from "react";
import Link from "next/link";

import { HoldToConfirm } from "@/components/ui/hold-to-confirm";

import { CopyButton } from "./copy-button";
import { Knob } from "./knobs";
import { useTaken } from "./use-url";

/** One component on the bench, to show in five seconds that tuned values end up in the code. */
export function TryIt() {
  const [duration, setDuration] = React.useState(1200);
  const [tone, setTone] = React.useState<"destructive" | "primary">("destructive");
  const [label, setLabel] = React.useState("Hold to delete");
  const [, take] = useTaken();
  const lines = [`<HoldToConfirm`, `  label=${JSON.stringify(label)}`, `  duration={${duration}}`, `  tone="${tone}"`, `/>`];

  return (
    <section aria-labelledby="tune" className="relative mt-32 grid items-center gap-x-14 gap-y-10 lg:grid-cols-2">
      <div>
        <h2 id="tune" className="text-title font-medium text-balance">What you tune is what you copy</h2>
        <p className="mt-4 max-w-md text-lead text-pretty text-muted-foreground">Move a setting and it is written into the code. No config file to translate afterwards.</p>
        <div className="mt-8 max-w-sm space-y-1">
          <Knob control={{ prop: "duration", type: "range", min: 400, max: 3000, step: 100, default: 1200, unit: "ms" }} value={duration} onChange={(v) => setDuration(Number(v))} />
          <Knob control={{ prop: "tone", type: "select", options: ["destructive", "primary"], default: "destructive" }} value={tone} onChange={(v) => setTone(v as typeof tone)} />
          <Knob control={{ prop: "label", type: "text", default: "" }} value={label} onChange={(v) => setLabel(String(v))} />
        </div>
      </div>
      <div className="overflow-hidden rounded-[3px] bg-card shadow-work">
        <div className="grid h-64 place-items-center p-6">
          <HoldToConfirm label={label || "Hold"} duration={duration} tone={tone} doneLabel="Done" className="max-w-full" />
        </div>
        <div className="relative border-t">
          <pre className="overflow-x-auto p-5 font-mono text-label leading-relaxed">{lines.join("\n")}</pre>
          <CopyButton text={() => lines.join("\n")} label="Copy" onCopy={() => take("hold-to-confirm")} className="absolute top-2 right-2 h-11 rounded-full bg-card px-4 text-label hover:bg-secondary" />
        </div>
      </div>
      <p className="text-label text-muted-foreground lg:col-start-2 lg:-mt-6">
        This is <Link href="/components/hold-to-confirm" className="text-foreground underline underline-offset-4">Hold to Confirm</Link>. Every component page works like this.
      </p>
    </section>
  );
}
