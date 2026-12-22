"use client";

import * as React from "react";
import { ArrowTurnLeftIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { FollowThrough } from "@/components/ui/follow-through";
import { HoldToConfirm } from "@/components/ui/hold-to-confirm";

type Value = string | boolean;
type Values = Record<string, Value>;

export type SettingsPageField = { id: string; label: string; text?: string } & (
  | { type: "text"; value: string; prefix?: string; autoComplete?: string }
  | { type: "long"; value: string; max?: number }
  | { type: "choice"; value: string; options: string[] }
  | { type: "switch"; value: boolean }
);

export interface SettingsPageGroup {
  id: string;
  title: string;
  text?: string;
  fields: SettingsPageField[];
}

export interface SettingsPageProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  title?: string;
  /** Whose settings these are. */
  account: string;
  groups: SettingsPageGroup[];
  /** Saves what changed. Reject to show that it did not work. */
  onSave: (changed: Values) => Promise<unknown>;
  danger?: { title: string; text: string; label: string; onConfirm: () => void };
}

const start = (groups: SettingsPageGroup[]): Values => Object.fromEntries(groups.flatMap((group) => group.fields.map((field) => [field.id, field.value])));

/** Settings that keep count. Every change is listed at the bottom, one tap from being taken back, until you save them all. */
export function SettingsPage({ title = "Settings", account, groups, onSave, danger, className, ...props }: SettingsPageProps) {
  const id = React.useId();
  const [saved, setSaved] = React.useState(() => start(groups));
  const [values, setValues] = React.useState(saved);
  const [here, setHere] = React.useState(groups[0]?.id);
  const root = React.useRef<HTMLDivElement>(null);
  const fields = groups.flatMap((group) => group.fields);
  const changed = fields.filter((field) => values[field.id] !== saved[field.id]);
  // Keeps the bar standing while it says that it worked.
  const [ending, setEnding] = React.useState(false);
  const shown = changed.length > 0 || ending;

  React.useEffect(() => {
    const parts = [...root.current!.querySelectorAll("section[id]")];
    const watch = new IntersectionObserver(
      () => {
        const middle = window.innerHeight * 0.4;
        const now = parts.filter((part) => part.getBoundingClientRect().top < middle).at(-1);
        if (now) setHere(now.id);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: "0px 0px -50% 0px" },
    );
    parts.forEach((part) => watch.observe(part));
    return () => watch.disconnect();
  }, []);

  // Closing the tab with something unsaved asks first.
  const dirty = changed.length > 0;
  React.useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  const set = (key: string, value: Value) => setValues((old) => ({ ...old, [key]: value }));
  const undo = (key: string) => {
    set(key, saved[key]);
    document.getElementById(id + key)?.focus({ preventScroll: true });
  };
  const save = async () => {
    const now = values;
    await onSave(Object.fromEntries(changed.map((field) => [field.id, now[field.id]])));
    setEnding(true);
    setSaved(now);
    setTimeout(() => setEnding(false), 1600);
  };
  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const box = cn("w-full rounded-lg border bg-background px-3.5 text-base md:text-sm", ring);

  const control = (field: SettingsPageField) => {
    const own = { id: id + field.id, "aria-describedby": field.text ? `${id}${field.id}text` : undefined };
    const value = values[field.id];
    if (field.type === "long") {
      const left = field.max ? field.max - String(value).length : null;
      return (
        <div>
          <textarea {...own} rows={3} maxLength={field.max} value={String(value)} onChange={(event) => set(field.id, event.target.value)} className={cn(box, "block field-sizing-content min-h-24 resize-none py-2.5 leading-6")} />
          {left !== null && left < 40 && <p className="mt-1.5 text-right text-sm text-muted-foreground tabular-nums">{left} left</p>}
        </div>
      );
    }
    if (field.type === "choice")
      return (
        <div {...own} role="radiogroup" aria-label={field.label} tabIndex={-1} className="flex flex-wrap gap-2 outline-none">
          {field.options.map((option) => (
            <label key={option} className="flex h-11 cursor-pointer items-center rounded-lg border px-4 text-sm font-medium hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input type="radio" name={id + field.id} checked={value === option} onChange={() => set(field.id, option)} className="sr-only" />
              {option}
            </label>
          ))}
        </div>
      );
    if (field.type === "switch")
      return (
        <button {...own} type="button" role="switch" aria-checked={!!value} aria-labelledby={`${id}${field.id}label`} onClick={() => set(field.id, !value)} className={cn("group/switch relative h-7 w-12 shrink-0 rounded-full bg-foreground/45 transition-colors duration-200 after:absolute after:-inset-2 aria-checked:bg-primary motion-reduce:transition-none", ring)}>
          <span className="absolute top-1 left-1 size-5 rounded-full bg-background transition-[translate,width] duration-200 ease-out group-active/switch:w-6 group-aria-checked/switch:translate-x-5 group-active/switch:group-aria-checked/switch:translate-x-4 motion-reduce:transition-none" />
        </button>
      );
    return (
      <div className={cn("flex items-center rounded-lg border bg-background has-focus-visible:ring-3 has-focus-visible:ring-ring/50")}>
        {field.prefix && <span className="pl-3.5 text-base text-muted-foreground md:text-sm">{field.prefix}</span>}
        <input {...own} value={String(value)} autoComplete={field.autoComplete} onChange={(event) => set(field.id, event.target.value)} className={cn("h-11 w-full min-w-0 rounded-lg bg-transparent px-3.5 text-base outline-none md:text-sm", field.prefix && "pl-0.5")} />
      </div>
    );
  };

  const links = [...groups.map((group) => ({ id: group.id, title: group.title })), ...(danger ? [{ id: "danger", title: danger.title }] : [])];
  return (
    <main className={cn("min-h-svh bg-background text-foreground", className)} {...props}>
      <div className="mx-auto max-w-5xl px-5 pt-10 pb-40 md:px-10 md:pt-16">
        <header>
          <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted-foreground">{account}</p>
        </header>
        <div className="mt-10 grid gap-x-16 md:mt-14 md:grid-cols-[10rem_minmax(0,1fr)]">
          <nav aria-label="Parts" className="sticky top-10 self-start max-md:hidden">
            <ul>
              {links.map((link) => (
                <li key={link.id}>
                  <a href={`#${link.id}`} aria-current={here === link.id ? "true" : undefined} className={cn("-ml-3 flex min-h-10 items-center rounded-md px-3 text-sm text-muted-foreground hover:text-foreground aria-[current]:bg-accent aria-[current]:font-medium aria-[current]:text-accent-foreground", ring)}>
                    {link.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div ref={root} className="space-y-16">
            {groups.map((group) => (
              <section key={group.id} id={group.id} aria-labelledby={`${id}${group.id}`} className="scroll-mt-10">
                <h2 id={`${id}${group.id}`} className="text-xl font-semibold tracking-tight">
                  {group.title}
                </h2>
                {group.text && <p className="mt-1 max-w-prose leading-7 text-muted-foreground">{group.text}</p>}
                <div className="mt-5 divide-y border-y">
                  {group.fields.map((field) => {
                    const touched = values[field.id] !== saved[field.id];
                    return (
                      <div key={field.id} className={cn("relative grid gap-3 py-5 lg:gap-8", field.type === "switch" ? "grid-cols-[1fr_auto] items-center" : "lg:grid-cols-[14rem_minmax(0,1fr)]")}>
                        <div>
                          <label id={`${id}${field.id}label`} htmlFor={field.type === "choice" || field.type === "switch" ? undefined : id + field.id} className="font-medium">
                            {field.label}
                            <span aria-hidden className={cn("ml-2 inline-block size-1.5 rounded-full bg-primary align-middle transition-[scale] duration-200 motion-reduce:transition-none", !touched && "scale-0")} />
                          </label>
                          {field.text && (
                            <p id={`${id}${field.id}text`} className="mt-0.5 text-sm leading-5.5 text-muted-foreground">
                              {field.text}
                            </p>
                          )}
                        </div>
                        {control(field)}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            {danger && (
              <section id="danger" aria-labelledby={`${id}danger`} className="scroll-mt-10">
                <h2 id={`${id}danger`} className="text-xl font-semibold tracking-tight">
                  {danger.title}
                </h2>
                <p className="mt-1 mb-5 max-w-prose leading-7 text-muted-foreground">{danger.text}</p>
                <HoldToConfirm label={danger.label} onConfirm={danger.onConfirm} />
              </section>
            )}
          </div>
        </div>
      </div>

      <div inert={!shown} className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-3 md:p-5">
        <div
          role="region"
          aria-label="Unsaved changes"
          className={cn(
            "pointer-events-auto mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border bg-popover p-2.5 pl-4 text-popover-foreground shadow-xl shadow-black/15 transition-[translate,opacity,visibility] duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none",
            !shown && "invisible translate-y-[calc(100%+1.5rem)] opacity-0",
          )}
        >
          <div className="min-w-0 flex-1">
            <p role="status" className="text-sm font-medium">
              {changed.length ? `${changed.length} ${changed.length === 1 ? "change" : "changes"} to save` : "All saved"}
            </p>
            <ul className="mt-0.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {changed.map((field) => (
                <li key={field.id} className="shrink-0 transition-[opacity,scale] duration-200 motion-reduce:transition-none starting:scale-90 starting:opacity-0">
                  <button type="button" onClick={() => undo(field.id)} aria-label={`Undo ${field.label}`} className={cn("flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-sm text-foreground/80 -outline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-11", "outline-none")}>
                    {field.label}
                    <ArrowTurnLeftIcon size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <FollowThrough onPress={save} busy="Saving" done="Saved" rest={1.4} className="shrink-0">
            Save
          </FollowThrough>
        </div>
      </div>
    </main>
  );
}
