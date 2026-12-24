"use client";

import * as React from "react";
import { ChevronDownIcon, XmarkIcon } from "@healing-icons/react";

import { layerKinds } from "@/lib/layer-kinds";
import { search } from "@/lib/search";
import { groupKeys, shaderGroups, type ShaderGroup } from "@/lib/shader-groups";
import { cn } from "@/lib/utils";

import { SearchField } from "./filters";

const place = (id: string, group: ShaderGroup) => {
  const at = shaderGroups[group].first.indexOf(id);
  return at < 0 ? 99 : at;
};
const kinds = Object.entries(layerKinds)
  .map(([id, { title, kind, group, tags }]) => ({ id, title, kind, group, tags: [...tags, shaderGroups[group].title] }))
  .sort((a, b) => place(a.id, a.group) - place(b.id, b.group) || a.title.localeCompare(b.title));
const groups = groupKeys.filter((key) => kinds.some(({ group }) => group === key));

interface LayerPickerProps {
  title: string;
  /** Something is under the pointer or has the focus: show how it would look. */
  onTry: (id: string | null) => void;
  onPick: (id: string) => void;
  onClose: () => void;
}

/** Every shader that can be a layer. Pointing at one shows it in the mix right away. */
export function LayerPicker({ title, onTry, onPick, onClose }: LayerPickerProps) {
  const [query, setQuery] = React.useState("");
  const [group, setGroup] = React.useState<ShaderGroup | "">("");
  const box = React.useRef<HTMLElement>(null);
  const soon = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  /** A pointer on its way to somewhere else should not set off everything it passes. */
  const aim = (id: string | null) => {
    clearTimeout(soon.current);
    soon.current = setTimeout(() => onTry(id), 140);
  };
  React.useEffect(() => {
    // On a phone this would bring up the keyboard, over the shaders.
    if (matchMedia("(hover: hover)").matches) box.current!.querySelector("input")!.focus({ preventScroll: true });
    return () => clearTimeout(soon.current);
  }, []);

  const inScope = kinds.filter((kind) => !group || kind.group === group);
  const found = search(inScope, query);
  const sections = (query ? [""] : groups.filter((key) => !group || key === group)).map((key) => ({ key, list: query ? found.entries : inScope.filter((kind) => kind.group === key) }));

  return (
    <section ref={box} aria-label={title} onKeyDown={(event) => event.key === "Escape" && !query && onClose()} className="flex flex-col lg:max-h-[min(38rem,72svh)]">
      <div className="flex h-11 items-center">
        <h2 className="mr-auto text-body font-medium">{title}</h2>
        <button type="button" aria-label="Close" title="Close" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground">
          <XmarkIcon size={18} />
        </button>
      </div>
      <div className="z-20 flex gap-2 py-2 max-lg:sticky max-lg:top-[max(36svh,11rem)] max-lg:bg-background">
        <div className="min-w-0 flex-1"><SearchField query={query} onQuery={(q) => setQuery(q ?? "")} label="Search layers by name or purpose" /></div>
        <span className="relative shrink-0">
          <select aria-label="Group" value={group} onChange={(event) => setGroup(event.target.value as ShaderGroup | "")} className="h-11 w-28 appearance-none truncate rounded-full bg-secondary pr-8 pl-4 text-base lg:text-label [&_option]:bg-popover">
            <option value="">All</option>
            {groups.map((key) => <option key={key} value={key}>{shaderGroups[key].title}</option>)}
          </select>
          <ChevronDownIcon size={15} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground" />
        </span>
      </div>
      <div className="min-h-0 flex-1 overscroll-contain lg:-mx-2 lg:overflow-y-auto lg:px-2" onPointerLeave={() => aim(null)}>
        {query && <p role="status" className="py-2 text-label text-muted-foreground">{found.exact ? `${found.entries.length} found` : `Nothing is called “${query}”. These come closest.`}</p>}
        {sections.map(({ key, list }) => (
          <section key={key || "found"} aria-label={key ? shaderGroups[key as ShaderGroup].title : "Found"} className="pb-5">
            {key && (
              <h3 className="py-2 text-label">
                <span className="font-medium">{shaderGroups[key as ShaderGroup].title}</span>
                <span className="block text-muted-foreground">{shaderGroups[key as ShaderGroup].line}</span>
              </h3>
            )}
            <ul className="grid grid-cols-3 gap-x-2 gap-y-3 sm:max-lg:grid-cols-5">
              {list.map(({ id, title, kind }) => (
                <li key={id}>
                  <button
                    type="button"
                    title={kind}
                    onPointerEnter={(event) => event.pointerType === "mouse" && aim(id)}
                    onFocus={(event) => event.target.matches(":focus-visible") && aim(id)}
                    onClick={() => onPick(id)}
                    className="group block w-full text-left text-label"
                  >
                    <img src={`/shaders/small/${id}.webp`} alt="" width={400} height={300} loading="lazy" decoding="async" className="aspect-4/3 w-full rounded-[3px] bg-secondary object-cover outline-offset-2 outline-foreground group-hover:outline-2" />
                    <span className={cn("mt-1.5 block truncate text-muted-foreground group-hover:text-foreground")}>{title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
