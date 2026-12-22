"use client";

import * as React from "react";
import { DownloadIcon, KnifeForkIcon } from "@healing-icons/react";

import { PointHere, saveCode, type PointHereProps } from "@/components/ui/point-here";

export default function PointHereDemo(props: Partial<PointHereProps>) {
  const [link, setLink] = React.useState("https://example.com/tonight");
  const card = React.useRef<HTMLDivElement>(null);

  return (
    <div className="mx-auto grid min-h-svh max-w-4xl items-center gap-10 p-6 sm:grid-cols-2">
      <div ref={card} className="mx-auto w-full max-w-80 -rotate-1 rounded-3xl bg-[#fbf0e0] p-7 text-center text-[#5c2410] shadow-2xl">
        <h2 className="text-2xl font-semibold tracking-tight text-balance">Tonight at the long table</h2>
        <PointHere value={link || "https://example.com"} label="Code that opens tonight's menu" ink="#5c2410" paper="#fbf0e0" className="my-4 w-full" {...props}>
          <KnifeForkIcon />
        </PointHere>
        <p className="text-sm text-balance">Point your phone here for the menu. It changes at four.</p>
      </div>
      <div>
        <label htmlFor="where" className="font-medium">
          Where should it lead?
        </label>
        <input id="where" value={link} onChange={(event) => setLink(event.target.value.slice(0, 180))} spellCheck={false} className="mt-2 h-12 w-full rounded-xl border bg-background px-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
        <div className="mt-3 flex gap-2">
          {(["svg", "png"] as const).map((kind) => (
            <button key={kind} type="button" onClick={() => saveCode(card.current!, "tonight", kind)} className="inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
              <DownloadIcon size={17} /> {kind.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
