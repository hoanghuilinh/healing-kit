"use client";

import * as React from "react";
import { ArchiveIcon, ArrowLeftIcon, InboxIcon, MagnifierIcon, PaperPlaneIcon, StarIcon } from "@healing-icons/react";
import { StarIcon as StarFill } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface InboxLetter {
  id: string;
  from: string;
  email: string;
  subject: string;
  /** One entry for each paragraph. */
  body: string[];
  /** Written as it should read: "8:40", "Monday". */
  time: string;
  unread?: boolean;
  starred?: boolean;
}

export interface InboxPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  name: string;
  letters: InboxLetter[];
  onArchive?: (id: string) => void;
  onReply?: (id: string, text: string) => void | Promise<void>;
}

type Box = "inbox" | "starred" | "archive";
const INKS = ["#0b7285", "#a3470d", "#6741a5", "#2b7a3e", "#a8325e", "#3b5bb5"];

/** Mail page with a list, a letter and a quick reply. The keys J, K, E and S do most of the work, and archiving can be undone. */
export function InboxPage({ name, letters, onArchive, onReply, className, ...props }: InboxPageProps) {
  const [box, setBox] = React.useState<Box>("inbox");
  const [read, setRead] = React.useState(() => new Set(letters.filter((one) => !one.unread).map((one) => one.id)));
  const [stars, setStars] = React.useState(() => new Set(letters.filter((one) => one.starred).map((one) => one.id)));
  const [away, setAway] = React.useState(() => new Set<string>());
  const [open, setOpen] = React.useState<string | null>(null);
  const [find, setFind] = React.useState("");
  const [undo, setUndo] = React.useState<string | null>(null);
  const [replies, setReplies] = React.useState<Record<string, string[]>>({});
  const [draft, setDraft] = React.useState<Record<string, string>>({});
  const list = React.useRef<HTMLUListElement>(null);
  const paper = React.useRef<HTMLHeadingElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = React.useId();
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const inside = (one: InboxLetter, where: Box) => (where === "archive" ? away.has(one.id) : !away.has(one.id) && (where === "inbox" || stars.has(one.id)));
  const words = find.trim().toLowerCase();
  const shown = letters.filter((one) => inside(one, box) && (!words || `${one.from} ${one.subject} ${one.body.join(" ")}`.toLowerCase().includes(words)));
  const letter = letters.find((one) => one.id === open);
  const waiting = letters.filter((one) => inside(one, "inbox") && !read.has(one.id)).length;

  const flip = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    return next;
  };
  const show = (key: string | null, focus?: "row" | "paper") => {
    setOpen(key);
    if (key) setRead((was) => new Set(was).add(key));
    // Now, if the row is there: the letter that has the focus is about to go, and keys pressed in between would be lost.
    const row = () => list.current?.querySelector<HTMLElement>(`[data-row="${key}"]`);
    if (focus === "row") row()?.focus();
    requestAnimationFrame(() => {
      if (focus === "row") row()?.focus();
      if (focus === "paper") paper.current?.focus({ preventScroll: true });
    });
  };
  const archive = (key: string) => {
    const at = shown.findIndex((one) => one.id === key);
    const next = shown[at + 1] ?? shown[at - 1];
    setAway((was) => flip(was, key));
    if (!away.has(key)) {
      setUndo(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setUndo(null), 6000);
      onArchive?.(key);
    }
    show(open === key ? (next?.id ?? null) : open, "row");
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || (event.target as Element).closest("input, textarea")) return;
    const at = shown.findIndex((one) => one.id === open);
    const act: Record<string, () => void> = {
      j: () => shown.length && show(shown[Math.min(shown.length - 1, at + 1)].id, "row"),
      k: () => shown.length && show(shown[Math.max(0, at - 1)].id, "row"),
      e: () => open && archive(open),
      s: () => open && setStars(flip(stars, open)),
      Escape: () => open && show(null),
    };
    if (!act[event.key]) return;
    event.preventDefault();
    act[event.key]();
  };
  const face = (one: InboxLetter, size = "size-10") => (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full text-sm font-medium text-white", size)} style={{ background: INKS[letters.indexOf(one) % INKS.length] }}>
      {one.from
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
  const button = "grid size-11 shrink-0 place-items-center rounded-lg outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50";
  const boxes = [
    { key: "inbox", label: "Inbox", icon: <InboxIcon size={18} />, count: waiting },
    { key: "starred", label: "Starred", icon: <StarIcon size={18} />, count: 0 },
    { key: "archive", label: "Archive", icon: <ArchiveIcon size={18} />, count: 0 },
  ] as const;

  return (
    <main onKeyDown={keys} className={cn("relative grid h-svh min-h-[32rem] grid-cols-[minmax(0,1fr)] bg-background text-foreground md:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]", className)} {...props}>
      <section aria-labelledby={`${id}name`} className={cn("flex min-h-0 flex-col md:border-r", letter && "max-md:hidden")}>
        <div className="px-5 pt-5">
          <h1 id={`${id}name`} className="text-2xl font-semibold tracking-tight">
            {name}
          </h1>
          <label className="mt-4 flex h-11 items-center gap-2.5 rounded-xl bg-secondary px-3.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <MagnifierIcon size={18} className="shrink-0 text-muted-foreground" />
            <input type="search" aria-label="Search letters" placeholder="Search" value={find} onChange={(event) => setFind(event.target.value)} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm" />
          </label>
          <div role="group" aria-label="Boxes" className="mt-3 -ml-2 flex gap-1">
            {boxes.map((one) => (
              <button
                key={one.key}
                type="button"
                aria-pressed={box === one.key}
                onClick={() => {
                  setBox(one.key);
                  setOpen(null);
                }}
                className="flex h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-secondary aria-pressed:text-foreground"
              >
                {one.icon}
                {one.label}
                {one.count > 0 && (
                  <span className="font-normal">
                    {one.count}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <ul ref={list} aria-label={boxes.find((one) => one.key === box)!.label} className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-20">
          {shown.map((one) => (
            <li key={one.id}>
              <button
                type="button"
                data-row={one.id}
                aria-current={open === one.id || undefined}
                onClick={() => show(one.id, "paper")}
                className="flex w-full gap-3 rounded-xl px-3 py-3 text-left outline-none hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current]:bg-accent"
              >
                {face(one)}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className={cn("min-w-0 flex-1 truncate", !read.has(one.id) && "font-semibold")}>{one.from}</span>
                    {stars.has(one.id) && <StarFill size={14} className="shrink-0 self-center text-[#c77700] dark:text-[#ffb52e]" />}
                    <span className="shrink-0 text-xs text-muted-foreground">{one.time}</span>
                  </span>
                  <span className={cn("block truncate text-sm", !read.has(one.id) && "font-medium")}>{one.subject}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="min-w-0 flex-1 truncate">{one.body[0]}</span>
                    {!read.has(one.id) && (
                      <span className="size-2 shrink-0 rounded-full bg-[#1d6fe0] dark:bg-[#6ea8ff]">
                        <span className="sr-only">Unread</span>
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="px-3 py-10 text-center text-sm text-muted-foreground">{words ? "Nothing with those words." : "Nothing here. Go outside."}</li>}
        </ul>
      </section>

      <section aria-label="Letter" className={cn("flex min-h-0 min-w-0 flex-col", !letter && "max-md:hidden")}>
        {letter ? (
          <>
            <div className="flex h-16 shrink-0 items-center gap-1 border-b px-3 md:px-5">
              <button type="button" aria-label="Back to the list" onClick={() => show(null)} className={cn(button, "md:hidden")}>
                <ArrowLeftIcon size={20} />
              </button>
              <button type="button" aria-label={away.has(letter.id) ? "Move back to the inbox" : "Archive"} aria-keyshortcuts="e" onClick={() => archive(letter.id)} className={button}>
                {away.has(letter.id) ? <InboxIcon size={20} /> : <ArchiveIcon size={20} />}
              </button>
              <button type="button" aria-label="Star" aria-keyshortcuts="s" aria-pressed={stars.has(letter.id)} onClick={() => setStars(flip(stars, letter.id))} className={button}>
                {stars.has(letter.id) ? <StarFill size={20} className="text-[#c77700] dark:text-[#ffb52e]" /> : <StarIcon size={20} />}
              </button>
              <p className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
                {["J", "K"].map((key) => (
                  <kbd key={key} className="grid h-6 min-w-6 place-items-center rounded-md border px-1.5 font-sans">
                    {key}
                  </kbd>
                ))}
                next and back
              </p>
            </div>
            <div key={letter.id} className="min-h-0 flex-1 overflow-y-auto px-5 py-8 transition-opacity duration-200 motion-reduce:transition-none md:px-12 md:py-10 starting:opacity-0" tabIndex={0} role="region" aria-label="Text of the letter">
              <div className="mx-auto max-w-2xl">
                <h2 ref={paper} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-balance outline-none md:text-3xl">
                  {letter.subject}
                </h2>
                <div className="mt-6 flex items-center gap-3">
                  {face(letter)}
                  <p className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-medium">{letter.from}</span>
                    <span className="block truncate text-muted-foreground">{letter.email}</span>
                  </p>
                  <span className="shrink-0 text-sm text-muted-foreground">{letter.time}</span>
                </div>
                <div className="mt-8 space-y-4 leading-relaxed text-pretty">
                  {letter.body.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                {replies[letter.id]?.map((text, i) => (
                  <div key={i} className="mt-8 rounded-2xl bg-secondary p-5 whitespace-pre-line transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-4 starting:opacity-0">
                    <p className="mb-1 text-sm text-muted-foreground">You, just now</p>
                    {text}
                  </div>
                ))}
              </div>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const text = draft[letter.id]?.trim();
                if (!text) return;
                setReplies({ ...replies, [letter.id]: [...(replies[letter.id] ?? []), text] });
                setDraft({ ...draft, [letter.id]: "" });
                void onReply?.(letter.id, text);
              }}
              className="shrink-0 px-3 pb-3 md:px-12 md:pb-6"
            >
              <div className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border bg-background p-2 pl-4 shadow-sm has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/50">
                <textarea
                  rows={1}
                  aria-label={`Reply to ${letter.from}`}
                  placeholder={`Reply to ${letter.from.split(" ")[0]}`}
                  value={draft[letter.id] ?? ""}
                  onChange={(event) => setDraft({ ...draft, [letter.id]: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.form!.requestSubmit();
                  }}
                  className="field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground"
                />
                <button type="submit" aria-label="Send the reply" disabled={!draft[letter.id]?.trim()} className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40">
                  <PaperPlaneIcon size={18} />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-10 text-center">
            <p className="max-w-[26ch] text-2xl font-medium tracking-tight text-balance text-muted-foreground">{waiting ? `${waiting} ${waiting === 1 ? "letter is" : "letters are"} waiting for you` : "All read. Well done."}</p>
          </div>
        )}
      </section>

      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center md:justify-start md:px-5">
        {undo && (
          <p className="pointer-events-auto flex h-12 items-center gap-1 rounded-full bg-foreground pr-1.5 pl-5 text-sm text-background shadow-xl transition-[opacity,translate] duration-200 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
            Archived
            <button
              type="button"
              onClick={() => {
                setAway(flip(away, undo));
                show(undo, "row");
                setUndo(null);
              }}
              className="h-9 rounded-full px-3.5 font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              Undo
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
