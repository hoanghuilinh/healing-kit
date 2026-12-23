"use client";

import * as React from "react";
import { ArrowUpIcon, ChevronDownIcon, MsgIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LendAnEarPerson {
  name: string;
  /** Where the desk is, such as "Europe/Lisbon". */
  timeZone: string;
  /** On the clock over there, such as "9:00-17:30". */
  hours: string;
  /** 1 is Monday, 7 is Sunday. Monday to Friday by default. */
  days?: number[];
  photo?: string;
}

export interface LendAnEarAnswer {
  question: string;
  answer: React.ReactNode;
  /** Other words people use for it. */
  words?: string;
}

export interface LendAnEarMessage {
  id: string;
  /** "you", or the name of the one who wrote it. */
  from: string;
  text: React.ReactNode;
  /** When, in milliseconds. */
  at?: number;
}

export interface LendAnEarProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Who answers. The first one who is there gives the button its name. */
  team: LendAnEarPerson[];
  /** Answers that are there day and night. They come up while someone is writing. */
  answers?: LendAnEarAnswer[];
  messages: LendAnEarMessage[];
  /** What someone wrote, and who is at their desk to read it. */
  onSend: (text: string, here: string[]) => void;
  /** Asks for an address when nobody is there to answer. */
  onEmail?: (email: string) => void;
  /** The name of someone who is writing an answer. */
  typing?: string | null;
  /** How long an answer takes when someone is there. */
  within?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "right" | "left";
  /** The color of the house. White has to be readable on it. */
  color?: string;
  /** A message that is not finished is kept in the browser under this name. */
  keep?: string;
  locale?: string;
  /** Another moment than now, in milliseconds. */
  moment?: number;
}

const DAY = 86_400_000;

/** What the clock on the wall says in another place, written down as if it were UTC. */
const wall = (timeZone: string, moment: number) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(moment).map((part) => [part.type, Number(part.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
};

/** Whether someone is at their desk, and if not, the moment they are back. */
function desk({ timeZone, hours, days = [1, 2, 3, 4, 5] }: LendAnEarPerson, moment: number) {
  const clock = wall(timeZone, moment);
  const [from, to] = hours.split("-").map((one) => {
    const [hour, minute = 0] = one.split(":").map(Number);
    return (hour * 60 + minute) * 60_000;
  });
  const long = to > from ? to - from : to - from + DAY;
  const midnight = Math.floor(clock / DAY) * DAY;
  for (let day = -1; day < 15; day++) {
    const start = midnight + day * DAY + from;
    if (!days.includes(new Date(midnight + day * DAY).getUTCDay() || 7) || start + long <= clock) continue;
    if (start <= clock) return { here: true, clock };
    // The clocks over there may change before that.
    const guess = start - (clock - moment);
    return { here: false, clock, back: start - (wall(timeZone, guess) - guess) };
  }
  return { here: false, clock };
}

const everyMinute = (tell: () => void) => {
  const clock = setInterval(tell, 5000);
  return () => clearInterval(clock);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);
/** What the server says. Not 0, because clocks in test tools take that for now. */
const unknown = () => 1;
const noop = () => () => {};

/** Too common to say what a question is about. */
const common = new Set("what when where does will with have this that your from they there which about would could should".split(" "));
const wordsIn = (text: string) =>
  (text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]{4,}/gu) ?? []).filter((word) => !common.has(word));

/** A window in the house. The blind is up and the light is on while someone is at their desk. */
function Pane({ person, at, here, time, slim, busy }: { person: LendAnEarPerson; at: number; here: boolean; time?: string; slim: boolean; busy: boolean }) {
  // One after the other, like in a street in the morning.
  const wait = { transitionDelay: `${220 + at * 150}ms` };
  return (
    <li className="w-min">
      <span className="sr-only">{`${person.name} is ${here ? "here" : "away"}${time ? `, it is ${time} in ${person.timeZone.split("/").at(-1)!.replaceAll("_", " ")}` : ""}.`}</span>
      <span aria-hidden className={cn("relative block overflow-hidden rounded-t-[0.625rem] rounded-b-xs border-3 border-[#f7f0e3] bg-[#1c2833] transition-[width,height] duration-300 motion-reduce:transition-none", slim ? "h-10 w-8.5" : "h-15 w-12.5")}>
        <span className={cn("absolute inset-0 bg-linear-to-b from-[#ffe9b8] to-[#f4b257] transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0", !here && "opacity-0")} style={wait} />
        {person.photo ? (
          <img src={person.photo} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className={cn("absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-full font-semibold text-white transition-[width,height,bottom] duration-300 motion-reduce:transition-none", slim ? "-bottom-0.5 size-6 text-xs" : "-bottom-1 size-9 text-base", busy && "motion-safe:animate-[lend-an-ear-nod_1.2s_ease-in-out_infinite]")} style={{ background: ["#2f5d8a", "#9a3f63", "#2c6e5a", "#8a5a14"][at % 4] }}>
            {person.name[0]}
          </span>
        )}
        <span
          className={cn("absolute inset-0 border-b-2 border-[#c9bb9f] bg-[repeating-linear-gradient(#f1e8d6_0_4px,#d8cbb1_4px_5px)] transition-[translate] duration-900 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none", here && "-translate-y-[84%] starting:translate-y-0")}
          style={wait}
        />
      </span>
      <span aria-hidden className="-mx-1 block h-1.25 rounded-xs bg-[#f7f0e3] shadow-[0_2px_3px_rgb(0_0_0/0.3)]" />
      <span aria-hidden className={cn("grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none", slim ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
        <span className="overflow-hidden text-xs leading-4 whitespace-nowrap">
          <span className="block pt-2 font-semibold">{person.name}</span>
          <span className="block text-white/85">{time ?? "\u200b"}</span>
        </span>
      </span>
    </li>
  );
}

function Answers({ list, name }: { list: LendAnEarAnswer[]; name: string }) {
  return list.map((one) => (
    <details
      key={one.question}
      name={name}
      className="group/answer border-b [interpolate-size:allow-keywords] last:border-0 motion-safe:[&::details-content]:h-0 motion-safe:[&::details-content]:overflow-y-clip motion-safe:[&::details-content]:transition-[height,content-visibility] motion-safe:[&::details-content]:transition-discrete motion-safe:[&::details-content]:duration-300 motion-safe:open:[&::details-content]:h-auto"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2.5 text-pretty outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {one.question}
        <ChevronDownIcon size={16} className="shrink-0 text-muted-foreground transition-transform duration-300 group-open/answer:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pr-7 pb-4 text-pretty text-muted-foreground">{one.answer}</div>
    </details>
  ));
}

/** Help in the corner of a page. It says who is there and when an answer comes, before anyone has to ask. */
export function LendAnEar({ team, answers = [], messages, onSend, onEmail, typing, within = "a few minutes", open: given, defaultOpen = false, onOpenChange, side = "right", color = "#93402c", keep = "lend-an-ear", locale = "en-US", moment, className, style, ...props }: LendAnEarProps) {
  const id = React.useId();
  const box = React.useRef<HTMLDialogElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const view = React.useRef<HTMLDivElement>(null);
  const pressed = React.useRef(false);

  const [own, setOwn] = React.useState(defaultOpen);
  const open = given ?? own;
  const show = (next: boolean) => {
    pressed.current = true;
    setOwn(next);
    onOpenChange?.(next);
  };

  const tick = React.useSyncExternalStore(everyMinute, thisMinute, unknown);
  const now = moment ?? tick * 60_000;
  const known = now > 60_000;
  const time = (at: number, how?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", ...how }).format(at);
  const people = React.useMemo(() => team.map((person) => ({ person, ...(known ? desk(person, now) : { here: false, clock: undefined, back: undefined }) })), [team, known, now]);
  const here = people.filter((one) => one.here).map((one) => one.person.name);
  const next = people.filter((one) => one.back).sort((one, two) => one.back! - two.back!)[0];
  const names = here.length > 2 ? `${here.slice(0, 2).join(", ")} and ${here.length - 2} more` : here.join(" and ");
  /** "tomorrow at 9:00 AM", on the clock of the one who is reading. */
  const when = (at: number) => {
    const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY);
    return `${days === 0 ? "" : days === 1 ? "tomorrow " : `on ${new Intl.DateTimeFormat(locale, { weekday: "long" }).format(at)} `}at ${time(at)}`;
  };

  // What someone was writing is still there after the page is loaded again.
  const kept = React.useSyncExternalStore(
    noop,
    () => {
      try {
        return localStorage.getItem(keep);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [typed, setTyped] = React.useState<string>();
  const text = typed ?? kept ?? "";
  const write = (next: string) => {
    setTyped(next);
    try {
      if (next) localStorage.setItem(keep, next);
      else localStorage.removeItem(keep);
    } catch {}
  };
  const send = () => {
    field.current!.focus();
    if (!text.trim()) return;
    onSend(text.trim(), here);
    write("");
  };

  const [email, setEmail] = React.useState("");
  const [address, setAddress] = React.useState<string>();

  // What came in while it was closed.
  const [seen, setSeen] = React.useState(messages.length);
  const [quiet, setQuiet] = React.useState(0);
  if ((open || messages.length < seen) && seen !== messages.length) setSeen(messages.length);
  const fresh = messages.slice(seen).filter((one) => one.from !== "you");
  const newest = fresh.at(-1);

  const wanted = wordsIn(text);
  const scored = answers
    .map((one) => {
      const has = wordsIn(`${one.question} ${one.words ?? ""}`);
      return { one, fit: wanted.filter((word) => has.some((other) => other.startsWith(word) || (other.length > 4 && word.startsWith(other)))).length };
    })
    .filter(({ fit }) => fit)
    .sort((a, b) => b.fit - a.fit)
    .map(({ one }) => one);
  const talking = messages.length > 0;
  const last = messages.at(-1);
  const waiting = last?.from === "you" && !typing;

  React.useEffect(() => {
    const [node, from] = [box.current!, button.current!];
    if (open && !node.open) {
      node.style.setProperty("--from", `${from.offsetWidth}px`);
      // On a phone it covers the page, so the page has to wait. Anywhere else both can be used.
      const small = window.matchMedia("(width < 40rem)").matches;
      if (small) node.showModal();
      else node.open = true;
      if (pressed.current && window.matchMedia("(pointer: fine)").matches) field.current!.focus();
      else if (pressed.current || small) node.focus();
    } else if (!open && node.open) {
      const inside = node.contains(document.activeElement);
      node.close();
      if (inside) from.focus();
    }
  }, [open]);

  // The keyboard of a phone takes half of the screen. What is left is for the talk.
  React.useEffect(() => {
    const [node, screen] = [box.current!, window.visualViewport];
    if (!open || !screen) return;
    const fit = () => {
      if (screen.scale > 1.01) return;
      node.style.setProperty("--high", `${screen.height}px`);
      node.style.setProperty("--top", `${screen.offsetTop}px`);
    };
    fit();
    screen.addEventListener("resize", fit);
    screen.addEventListener("scroll", fit);
    return () => {
      screen.removeEventListener("resize", fit);
      screen.removeEventListener("scroll", fit);
    };
  }, [open]);

  React.useEffect(() => {
    const node = view.current!;
    node.scrollTo({ top: node.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [messages.length, typing]);

  const label = (
    <>
      {text.trim() ? "Keep writing" : here.length ? `Ask ${here[0]}` : "Leave a note"}
      <span className="relative">
        <MsgIcon size={20} />
        {here.length > 0 && <span className="absolute -top-0.75 -right-0.75 size-2.25 rounded-full bg-[#ffcf66] ring-2 ring-(--wall)" />}
      </span>
    </>
  );
  const face = "flex h-13 items-center gap-2.5 rounded-[1.125rem] bg-(--wall) pr-4 pl-5 font-medium whitespace-nowrap text-white";
  const shut = side === "right" ? "inset(calc(100% - 3.75rem) 0.5rem 0.5rem calc(100% - 0.5rem - var(--from, 10rem)) round 1.125rem)" : "inset(calc(100% - 3.75rem) calc(100% - 0.5rem - var(--from, 10rem)) 0.5rem 0.5rem round 1.125rem)";

  return (
    <div className={cn("text-base text-foreground [--wall:var(--tint)] dark:[--wall:color-mix(in_oklab,var(--tint)_82%,black)]", className)} style={{ "--tint": color, "--shut": shut, ...style } as React.CSSProperties} {...props}>
      <style href="lend-an-ear" precedence="default">{`@keyframes lend-an-ear-nod{0%,100%{translate:-50% 0}40%{translate:-50% -3px}}@keyframes lend-an-ear-dot{0%,60%,100%{opacity:.3}30%{opacity:1}}`}</style>

      {newest && quiet !== messages.length && (
        <div className={cn("fixed bottom-20 z-50 w-72 rounded-2xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,translate] duration-300 motion-reduce:transition-none sm:bottom-22 starting:translate-y-3 starting:opacity-0", side === "right" ? "right-4 sm:right-6" : "left-4 sm:left-6")}>
          <button type="button" onClick={() => show(true)} className="block w-full rounded-2xl py-3.5 pr-12 pl-4 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <span className="block font-medium">{newest.from}</span>
            <span className="mt-0.5 line-clamp-3 text-muted-foreground">{newest.text}</span>
          </button>
          <button type="button" aria-label="Hide the message" onClick={() => setQuiet(messages.length)} className="absolute top-1 right-1 grid size-10 place-items-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            <XmarkIcon size={16} />
          </button>
        </div>
      )}
      <span role="status" className="sr-only">
        {newest ? `New message from ${newest.from}` : ""}
      </span>

      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        inert={open}
        onClick={() => show(true)}
        className={cn(face, "fixed bottom-4 z-50 shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-98 sm:bottom-6", side === "right" ? "right-4 sm:right-6" : "left-4 sm:left-6")}
      >
        {label}
        {fresh.length > 0 && (
          <span className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full bg-foreground px-1.5 text-xs font-semibold text-background ring-2 ring-background">
            {fresh.length}
            <span className="sr-only"> new</span>
          </span>
        )}
      </button>

      <dialog
        ref={box}
        tabIndex={-1}
        aria-labelledby={`${id}title`}
        onClose={() => open && show(false)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          show(false);
        }}
        className={cn(
          "group/ear fixed inset-auto z-50 m-0 max-h-none max-w-none overflow-visible bg-transparent p-0 text-foreground outline-none backdrop:bg-black/30 backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-300 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
          "max-sm:top-[calc(var(--top,0px)+0.5rem)] max-sm:h-[calc(var(--high,100dvh)-1rem)] max-sm:w-[calc(100vw-1rem)] sm:bottom-4 sm:h-[min(36.5rem,100dvh-2rem)] sm:w-96",
          "transition-[display,overlay] transition-discrete duration-300",
          side === "right" ? "right-2 sm:right-4" : "left-2 sm:left-4",
        )}
      >
        <div aria-hidden className="absolute inset-0 rounded-[1.625rem] opacity-0 shadow-2xl transition-opacity duration-100 group-open/ear:opacity-100 group-open/ear:delay-250 group-open/ear:duration-300 motion-reduce:transition-none starting:group-open/ear:opacity-0" />
        <div className="relative flex h-full flex-col overflow-hidden rounded-[1.625rem] border bg-background transition-[clip-path,opacity] duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-safe:[clip-path:var(--shut)] motion-safe:group-open/ear:[clip-path:inset(0_round_1.625rem)] group-open/ear:duration-450 motion-reduce:opacity-0 motion-reduce:duration-150 motion-reduce:group-open/ear:opacity-100 motion-safe:starting:group-open/ear:[clip-path:var(--shut)]">
          <div className="relative shrink-0 bg-(--wall) px-5 pt-5 pb-4.5 text-white">
            {/* Boards, like on a house by the sea. */}
            <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(transparent_0_11px,rgb(0_0_0/0.16)_11px_12px,rgb(255_255_255/0.07)_12px_13px)] mask-[linear-gradient(black_30%,transparent_75%)]" />
            <ul aria-label="Who answers" className="relative flex gap-5 pr-10">
              {people.slice(0, 4).map(({ person, here, clock }, i) => (
                <Pane key={person.name} person={person} at={i} here={here} time={clock === undefined ? undefined : time(clock, { timeZone: "UTC" })} slim={talking} busy={typing === person.name} />
              ))}
            </ul>
            <h2 id={`${id}title`} className={cn("relative font-semibold text-balance transition-[font-size,margin] duration-300 motion-reduce:transition-none", talking ? "mt-3 text-base" : "mt-4 text-xl tracking-tight")}>
              {!known ? "How can we help?" : here.length ? `${names} ${here.length > 1 ? "are" : "is"} here` : "Nobody is at their desk"}
            </h2>
            <p className={cn("relative text-sm text-pretty text-white/90", talking && here.length > 0 && "sr-only")}>
              {!known ? "\u200b" : here.length ? `An answer usually takes ${within}.` : `${next ? `${next.person.name} is back ${when(next.back!)}.` : ""}${talking ? "" : ` Write now, the answer comes ${next ? "then" : "later"}.`}`}
            </p>
            <button type="button" aria-label="Close" onClick={() => show(false)} className="absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-xl outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/70">
              <XmarkIcon size={18} />
            </button>
          </div>

          <div ref={view} tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 text-sm outline-none">
            {talking ? (
              <div role="log" aria-label="Messages" className="mt-auto flex flex-col gap-1.5 pt-6 pb-4 text-base">
                {messages.map((one, i) => {
                  const mine = one.from === "you";
                  const first = messages[i - 1]?.from !== one.from;
                  return (
                    <div key={one.id} className={cn("max-w-[86%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0", mine ? "self-end" : "self-start", first && i > 0 && "mt-3")}>
                      {mine ? <span className="sr-only">You: </span> : first && <span className="mb-1 block pl-0.5 text-xs text-muted-foreground">{`${one.from}${one.at ? `, ${time(one.at)}` : ""}`}</span>}
                      <div className={cn("w-fit rounded-[1.125rem] px-4 py-2.5 text-pretty wrap-anywhere whitespace-pre-line", mine ? "ml-auto rounded-br-sm bg-(--wall) text-white" : "rounded-bl-sm bg-muted")}>{one.text}</div>
                    </div>
                  );
                })}
                {typing && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    {typing} is writing
                    <span aria-hidden className="flex gap-1 pt-1">
                      {[0, 1, 2].map((dot) => (
                        <span key={dot} className="size-1.25 rounded-full bg-current motion-safe:animate-[lend-an-ear-dot_1.2s_infinite]" style={{ animationDelay: `${dot * 160}ms` }} />
                      ))}
                    </span>
                  </p>
                )}
                {waiting && <p className="mt-0.5 self-end text-right text-xs text-pretty text-muted-foreground">{here.length ? `${here[0]} has it. An answer usually takes ${within}.` : next ? `It is on the desk of ${next.person.name}, who is back ${when(next.back!)}.` : "It is on the desk."}</p>}
                {waiting && !here.length && onEmail && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (address) return setAddress(undefined);
                      setAddress(email);
                      onEmail(email);
                    }}
                    className="mt-4 rounded-[1.125rem] border p-3.5 text-sm"
                  >
                    {address ? (
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="wrap-anywhere">The answer goes to {address}</span>
                        <button className="min-h-8 rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">Change</button>
                      </p>
                    ) : (
                      <>
                        <label htmlFor={`${id}email`} className="font-medium">
                          Where should the answer go?
                        </label>
                        <div className="mt-2 flex gap-2">
                          <input id={`${id}email`} type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50" />
                          <button className="h-10 rounded-lg bg-foreground px-4 font-medium text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50">Save</button>
                        </div>
                      </>
                    )}
                  </form>
                )}
              </div>
            ) : (
              answers.length > 0 && (
                <div className="py-4 text-base">
                  <h3 aria-live="polite" className="text-sm text-muted-foreground">
                    {!wanted.length ? "People often ask" : scored.length ? "Maybe this is it" : here.length ? `Nothing written about that yet. ${here[0]} will know.` : "Nothing written about that yet. Send it, and someone will know."}
                  </h3>
                  <div className="mt-1">
                    <Answers list={wanted.length ? scored : answers} name={`${id}answers`} />
                  </div>
                </div>
              )
            )}
          </div>

          {talking && scored.length > 0 && (
            <div className="max-h-48 shrink-0 overflow-y-auto overscroll-contain border-t px-5 py-1 transition-opacity duration-300 starting:opacity-0">
              <h3 className="sr-only">Maybe this is it</h3>
              <Answers list={scored.slice(0, 2)} name={`${id}answers`} />
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
            className="m-2 mt-0 flex shrink-0 items-end rounded-[1.125rem] border bg-background p-1.25 transition-shadow focus-within:ring-3 focus-within:ring-ring/50"
          >
            <textarea
              ref={field}
              rows={1}
              value={text}
              aria-label="Your message"
              placeholder={here.length ? `Write to ${here[0]}` : "Leave a note"}
              onChange={(event) => write(event.target.value)}
              onKeyDown={(event) => {
                // On a phone there is no other key for a new line.
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) return;
                event.preventDefault();
                send();
              }}
              className="field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-6 outline-none placeholder:text-muted-foreground"
            />
            <button type="submit" aria-label="Send" className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--wall) text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
              <ArrowUpIcon size={18} />
            </button>
          </form>

          {/* While it opens and closes, it is still the button. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-(--wall) transition-opacity duration-200 group-open/ear:opacity-0 group-open/ear:duration-250 motion-reduce:hidden starting:group-open/ear:opacity-100">
            <div className={cn(face, "absolute bottom-[calc(0.5rem-1px)]", side === "right" ? "right-[calc(0.5rem-1px)]" : "left-[calc(0.5rem-1px)]")}>{label}</div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
