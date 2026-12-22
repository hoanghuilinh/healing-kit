"use client";

import * as React from "react";
import { LinkIcon, ListTodoIcon, QuoteIcon, TextBoldIcon, TextHighlightIcon, TextItalicIcon, TextUnderlineIcon } from "@healing-icons/react";

import { GlideTip, GlideTooltip, type GlideTooltipProps } from "@/components/ui/glide-tooltip";

const tools = [
  { label: "Bold", keys: "Mod+B", icon: TextBoldIcon },
  { label: "Italic", keys: "Mod+I", icon: TextItalicIcon },
  { label: "Underline", keys: "Mod+U", icon: TextUnderlineIcon },
  { label: "Highlight in yellow", keys: "Mod+Shift+H", icon: TextHighlightIcon },
  { label: "Add a link", keys: "Mod+K", icon: LinkIcon },
  { label: "Checklist", icon: ListTodoIcon },
  { label: "Quote", icon: QuoteIcon },
];

export default function GlideTooltipDemo(props: Partial<GlideTooltipProps>) {
  const [on, setOn] = React.useState(["Highlight in yellow"]);
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-16 p-3">
      <GlideTooltip role="toolbar" aria-label="Text style" className="flex rounded-2xl border bg-card p-1 text-card-foreground shadow-sm" {...props}>
        {tools.map(({ label, keys, icon: Icon }) => (
          <GlideTip key={label} label={label} keys={keys}>
            <button
              type="button"
              aria-label={label}
              aria-pressed={on.includes(label)}
              onClick={() => setOn(on.includes(label) ? on.filter((name) => name !== label) : [...on, label])}
              className="grid size-11 place-items-center rounded-xl text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-accent aria-pressed:text-foreground"
            >
              <Icon size={20} />
            </button>
          </GlideTip>
        ))}
      </GlideTooltip>
      <p className="max-w-xs text-center text-sm text-balance text-muted-foreground">
        <span className="pointer-coarse:hidden">Move along the row. Press the shortcut to see its keys go down.</span>
        <span className="hidden pointer-coarse:inline">Hold a button, then slide your finger along the row.</span>
      </p>
    </div>
  );
}
