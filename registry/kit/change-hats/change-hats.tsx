"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, ChevronExpandYIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Workspace {
  id: string;
  name: string;
  /** A few words, such as "12 people" or "Free plan". */
  note?: string;
  /** Color behind the first letter. White has to be readable on it. Left out, the name decides. */
  color?: string;
  image?: string;
  /** How many things wait there. The button gets a dot when they wait in another workspace. */
  news?: number;
}

export interface ChangeHatsProps extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  workspaces: Workspace[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Gets the name of a new one, typed right in the menu. Return its id to go there. Leave it out and nobody can make one. */
  onCreate?: (name: string) => string | void | Promise<string | void>;
  /** What one of them is called. */
  noun?: string;
  /** Links or buttons for the bottom of the menu. */
  children?: React.ReactNode;
}

const COLORS = ["#a8482a", "#2c6e5b", "#3a58b0", "#86478c", "#84610c", "#4c5563"];
/** Color of a workspace that has none of its own. The same name always gets the same one. */
export const hatColor = ({ name, color }: Pick<Workspace, "name" | "color">) => color ?? COLORS[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % COLORS.length];

function Mark({ of, className, ...props }: { of: Pick<Workspace, "name" | "color" | "image"> } & React.ComponentProps<"span">) {
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center overflow-clip rounded-[0.7rem] text-base font-semibold text-white", className)} style={{ background: hatColor(of) }} {...props}>
      {of.image ? <img src={of.image} alt="" className="size-full object-cover" /> : [...of.name.trim()][0]?.toUpperCase()}
    </span>
  );
}

/** Goes from one workspace to another. The new one drops onto the button like a hat, and a dot says when another one has news. */
export function ChangeHats({ workspaces, value, defaultValue, onValueChange, onCreate, noun = "workspace", children, className, ...props }: ChangeHatsProps) {
  const [own, setOwn] = React.useState(defaultValue ?? workspaces[0]?.id);
  const [open, setOpen] = React.useState(false);
  /** The name being typed, while someone makes a new one. */
  const [draft, setDraft] = React.useState<string>();
  const [state, setState] = React.useState<"working" | "failed">();
  const here = React.useRef<HTMLButtonElement>(null);
  const id = value ?? own;
  const now = workspaces.find((one) => one.id === id) ?? workspaces[0];
  const waiting = workspaces.filter((one) => one.news && one.id !== now?.id);

  // The one before, for as long as it takes to fall off.
  const [worn, setWorn] = React.useState({ now, before: undefined as Workspace | undefined });
  if (worn.now?.id !== now?.id) setWorn({ now, before: worn.now });

  const go = (to: string) => {
    setOpen(false);
    if (to === id) return;
    setOwn(to);
    onValueChange?.(to);
  };
  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft?.trim() || state === "working") return;
    setState("working");
    try {
      const made = await onCreate!(draft.trim());
      setState(undefined);
      setDraft(undefined);
      if (made) go(made);
    } catch {
      setState("failed");
    }
  };

  const keys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("button, a[href]")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const step = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
    const number = workspaces[Number(event.key) - 1];
    // A letter goes to the next one that starts with it.
    const letter = event.key.length === 1 && [...rows.slice(at + 1), ...rows.slice(0, at)].find((row) => row.dataset.name?.toLowerCase().startsWith(event.key.toLowerCase()));
    if (step !== undefined) rows.at(step % rows.length)?.focus();
    else if (number) go(number.id);
    else if (letter) letter.focus();
    else return;
    event.preventDefault();
  };

  const row = "flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50";
  if (!now) return null;
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next, details) => {
        // Escape gives up the new name first, and closes after that.
        if (!next && details.reason === "escape-key" && draft !== undefined) {
          details.cancel();
          return setDraft(undefined);
        }
        setOpen(next);
        setDraft(undefined);
        setState(undefined);
      }}
    >
      <Popover.Trigger className={cn("flex w-full max-w-72 items-center gap-3 rounded-2xl p-2 text-left outline-none hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-foreground/6", className)} {...props}>
        <span className="relative">
          <span className="relative block size-9 overflow-clip rounded-[0.7rem]">
            {worn.before && (
              <span key={worn.before.id} className="absolute inset-0 transition-[translate,rotate] duration-300 ease-in motion-reduce:hidden starting:translate-y-0 starting:rotate-0 translate-y-full rotate-12">
                <Mark of={worn.before} className="rounded-none" />
              </span>
            )}
            <span
              key={now.id}
              className={cn("absolute inset-0 transition-[translate,rotate] duration-600 ease-[linear(0,0.22_12%,0.86_34%,1_42%,0.93_52%,1_66%,0.985_76%,1)] motion-reduce:transition-none", worn.before && "starting:-translate-y-[115%] starting:-rotate-16")}
            >
              <Mark of={now} className="rounded-none" />
            </span>
          </span>
          {waiting.length > 0 && <span className="absolute -top-1 -right-1 size-3 rounded-full bg-[#d6402b] ring-2 ring-background" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">{noun[0].toUpperCase() + noun.slice(1)}: </span>
          <span className="block truncate font-medium">{now.name}</span>
          {now.note && <span className="block truncate text-sm text-secondary-foreground/75">{now.note}</span>}
          {waiting.length > 0 && <span className="sr-only">News in {waiting.map((one) => one.name).join(", ")}</span>}
        </span>
        <ChevronExpandYIcon size={18} className="mr-1 shrink-0 text-secondary-foreground/75" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={6} collisionPadding={12} className="z-50">
          <Popover.Popup
            initialFocus={here}
            onKeyDown={keys}
            className="flex max-h-(--available-height) w-80 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) flex-col rounded-3xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none"
          >
            <Popover.Title className="sr-only">Change {noun}</Popover.Title>
            <ul className="-m-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
              {workspaces.map((one, i) => {
                const mine = one.id === now.id;
                return (
                  <li key={one.id}>
                    <button ref={mine ? here : undefined} type="button" data-name={one.name} aria-current={mine || undefined} onClick={() => go(one.id)} className={row}>
                      <Mark of={one} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{one.name}</span>
                        {one.note && <span className="block truncate text-sm text-muted-foreground">{one.note}</span>}
                      </span>
                      {!!one.news && !mine && (
                        <span className="grid h-5.5 min-w-5.5 place-items-center rounded-full bg-[#d6402b] px-1.5 text-xs font-semibold text-white">
                          {one.news}
                          <span className="sr-only"> new</span>
                        </span>
                      )}
                      {mine ? <CheckIcon size={20} aria-hidden className="mx-0.5 shrink-0" /> : i < 9 && <kbd className="w-6 shrink-0 text-center font-sans text-sm text-muted-foreground pointer-coarse:hidden">{i + 1}</kbd>}
                    </button>
                  </li>
                );
              })}
            </ul>
            {(onCreate || children) && (
              <div className="mt-3 shrink-0 border-t pt-1.5">
                {onCreate && draft === undefined && (
                  <button type="button" onClick={() => setDraft("")} className={row}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-[0.7rem] bg-secondary">
                      <PlusIcon size={18} />
                    </span>
                    New {noun}
                  </button>
                )}
                {onCreate && draft !== undefined && (
                  <form onSubmit={create} className="flex items-center gap-3 px-2.5 py-2">
                    {/* It gets its color and its letter while the name is being typed. */}
                    {draft.trim() ? <Mark of={{ name: draft.trim() }} /> : <span className="size-9 shrink-0 rounded-[0.7rem] bg-secondary" />}
                    <input
                      autoFocus
                      value={draft}
                      onChange={(event) => {
                        setDraft(event.target.value);
                        setState(undefined);
                      }}
                      aria-label={`Name of the new ${noun}`}
                      aria-invalid={state === "failed" || undefined}
                      placeholder="Give it a name"
                      maxLength={60}
                      className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                    />
                    <button type="submit" disabled={!draft.trim() || state === "working"} className="h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40">
                      {state === "working" ? "Making it" : "Create"}
                    </button>
                  </form>
                )}
                <p role="status" className={cn("text-sm text-destructive", state === "failed" ? "px-2.5 pb-2" : "sr-only")}>
                  {state === "failed" && "That did not work. Try again in a moment."}
                </p>
                {children && (
                  <div className="*:flex *:w-full *:items-center *:gap-3 *:rounded-2xl *:px-2.5 *:py-2.5 *:text-left *:outline-none *:hover:bg-accent *:focus-visible:ring-3 *:focus-visible:ring-ring/50 [&_svg]:mx-2" onClick={() => setOpen(false)}>
                    {children}
                  </div>
                )}
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
