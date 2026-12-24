"use client";

import * as React from "react";
import { MagnifierIcon } from "@healing-icons/react";

import { whenIdle, whenStirred } from "./load";

type Panel = typeof import("./finder-panel").FinderPanel;

/** Search from anywhere: "/" or Ctrl K. */
export function Finder() {
  const [open, setOpen] = React.useState(false);
  // The box brings the whole collection along, more than the rest of a page weighs. It comes once the page is there.
  const [Panel, setPanel] = React.useState<Panel | null>(null);
  const load = React.useCallback(() => void import("./finder-panel").then((all) => setPanel(() => all.FinderPanel)), []);

  React.useEffect(() => (matchMedia("(hover: none)").matches ? whenStirred(load) : whenIdle(load, 2500)), [load]);
  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
      if ((event.key === "/" && !typing) || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey))) {
        event.preventDefault();
        load();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [load]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={load}
        onClick={() => {
          load();
          setOpen(true);
        }}
        className="flex h-11 items-center gap-2.5 rounded-full text-label text-muted-foreground hover:text-foreground max-lg:w-11 max-lg:justify-center lg:w-60 lg:bg-secondary lg:px-4"
      >
        <MagnifierIcon size={17} />
        <span className="max-lg:sr-only">Search everything</span>
        <kbd aria-hidden className="ml-auto font-sans max-lg:hidden">/</kbd>
      </button>
      {Panel && <Panel open={open} onOpenChange={setOpen} />}
    </>
  );
}
