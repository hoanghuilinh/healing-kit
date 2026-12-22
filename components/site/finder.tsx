"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { MagnifierIcon, XmarkIcon } from "@healing-icons/react";
import { useRouter } from "next/navigation";

import { catalog, categories } from "@/lib/catalog";
import { search } from "@/lib/search";
import { cn } from "@/lib/utils";

/** Search from anywhere: "/" or Ctrl K. */
export function Finder() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [at, setAt] = React.useState(0);
  const list = React.useRef<HTMLUListElement>(null);
  const found = React.useMemo(() => search(catalog, query), [query]);
  const id = React.useId();

  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
      if ((event.key === "/" && !typing) || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey))) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const go = (slug: string) => {
    setOpen(false);
    router.push(`/components/${slug}`);
  };
  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = (at + step + found.entries.length) % found.entries.length;
      setAt(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter" && found.entries[at]) go(found.entries[at].slug);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setQuery("");
        setAt(0);
      }}
    >
      <Dialog.Trigger className="flex h-11 items-center gap-2.5 rounded-full text-label text-muted-foreground hover:text-foreground max-md:w-11 max-md:justify-center md:w-60 md:bg-secondary md:px-4">
        <MagnifierIcon size={17} />
        <span className="max-md:sr-only">Search components</span>
        <kbd aria-hidden className="ml-auto font-sans max-md:hidden">/</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-background/80 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[min(34rem,75vh)] max-w-xl flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-work outline-none transition-[opacity,translate] duration-150 data-ending-style:-translate-y-2 data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:opacity-0">
          <Dialog.Title className="sr-only">Search components</Dialog.Title>
          <div className="flex items-center gap-3 border-b px-5">
            <MagnifierIcon size={18} className="text-muted-foreground" />
            <input
              role="combobox"
              aria-label="Search components"
              aria-expanded
              aria-controls={`${id}list`}
              aria-activedescendant={found.entries[at] ? `${id}${found.entries[at].slug}` : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder="Name or purpose"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setAt(0);
              }}
              onKeyDown={move}
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            <Dialog.Close aria-label="Close search" className="-mr-3 grid h-11 min-w-11 place-items-center rounded-full text-label text-muted-foreground hover:text-foreground">
              <kbd className="font-sans max-md:hidden">Esc</kbd>
              <XmarkIcon size={18} className="md:hidden" />
            </Dialog.Close>
          </div>
          {!found.exact && <p className="px-5 pt-4 text-label text-muted-foreground">Nothing is called “{query}”. The closest ones:</p>}
          <ul ref={list} id={`${id}list`} role="listbox" aria-label="Components" className="overflow-y-auto overscroll-contain p-2">
            {found.entries.map((entry, i) => (
              <li
                key={entry.slug}
                id={`${id}${entry.slug}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => setAt(i)}
                onClick={() => go(entry.slug)}
                className={cn("flex cursor-pointer items-center gap-4 rounded-lg p-2.5", i === at && "bg-secondary")}
              >
                <img src={`/thumbs/small/${entry.slug}-light.webp`} alt="" loading="lazy" className="h-10 w-13 shrink-0 rounded-[3px] object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-medium">{entry.title}</span>
                  <span className="block truncate text-label text-muted-foreground first-letter:uppercase">{entry.kind}</span>
                </span>
                <span className="text-label text-muted-foreground max-sm:hidden">{categories[entry.category]}</span>
              </li>
            ))}
          </ul>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
