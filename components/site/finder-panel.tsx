"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { MagnifierIcon, XmarkIcon } from "@healing-icons/react";
import { useRouter } from "next/navigation";

import sets from "@/data/sets.json";
import { catalog, categories } from "@/lib/catalog";
import effects from "@/lib/generated/shader-names.json";
import { search } from "@/lib/search";
import { cn } from "@/lib/utils";

const parts = catalog.map((entry) => ({ ...entry, href: `/components/${entry.slug}`, picture: `/thumbs/small/${entry.slug}-light.webp`, side: categories[entry.category] }));
const kits = sets.map(({ slug, title, line, also, cover, items }) => ({ title, kind: `Set of ${items.length} components`, description: line, tags: also, href: `/sets/${slug}`, picture: `/thumbs/small/${cover[0]}-light.webp`, side: "Sets" }));
const wall = { title: "Shaders", kind: `All ${effects.length} effects for WebGPU`, tags: ["webgl", "gpu", "canvas", "animated background"], href: "/shaders", picture: "/shaders/small/crystal.webp", side: "Shaders" };
const mixer = { title: "Shader Mixer", kind: "Stack shaders like layers", tags: ["layers", "blend", "combine", "compose", "playground"], href: "/shaders/mix", picture: "/shaders/small/mix-honey.webp", side: "Shaders" };
const shaders = effects.map(({ id, title, kind, tags }) => ({ title, kind, tags: [...tags, "shader"], href: `/shaders/${id}`, picture: `/shaders/small/${id}.webp`, side: "Shaders" }));
const things = [...parts, ...kits, wall, mixer, ...shaders];

export function FinderPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [at, setAt] = React.useState(0);
  const list = React.useRef<HTMLUListElement>(null);
  const found = React.useMemo(() => search<(typeof things)[number]>(query.trim() ? things : parts, query), [query]);
  const id = React.useId();

  const turn = (next: boolean) => {
    onOpenChange(next);
    setQuery("");
    setAt(0);
  };
  const go = (href: string) => {
    turn(false);
    router.push(href);
  };
  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = (at + step + found.entries.length) % found.entries.length;
      setAt(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter" && found.entries[at]) go(found.entries[at].href);
  };

  return (
    <Dialog.Root open={open} onOpenChange={turn}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-background/80 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[min(34rem,75vh)] max-w-xl flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-work outline-none transition-[opacity,translate] duration-150 data-ending-style:-translate-y-2 data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:opacity-0">
          <Dialog.Title className="sr-only">Search components and shaders</Dialog.Title>
          <div className="flex items-center gap-3 border-b px-5">
            <MagnifierIcon size={18} className="text-muted-foreground" />
            <input
              role="combobox"
              aria-label="Search components and shaders"
              aria-expanded
              aria-controls={`${id}list`}
              aria-activedescendant={found.entries[at] ? `${id}${at}` : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder="Name, purpose or project"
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
          <ul ref={list} id={`${id}list`} role="listbox" aria-label="Found" className="overflow-y-auto overscroll-contain p-2">
            {found.entries.map((one, i) => (
              <li
                key={one.href}
                id={`${id}${i}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => setAt(i)}
                onClick={() => go(one.href)}
                className={cn("flex cursor-pointer items-center gap-4 rounded-lg p-2.5", i === at && "bg-secondary")}
              >
                <img src={one.picture} alt="" loading="lazy" className="h-10 w-13 shrink-0 rounded-[3px] object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-medium">{one.title}</span>
                  <span className="block truncate text-label text-muted-foreground first-letter:uppercase">{one.kind}</span>
                </span>
                <span className="text-label text-muted-foreground max-sm:hidden">{one.side}</span>
              </li>
            ))}
          </ul>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
