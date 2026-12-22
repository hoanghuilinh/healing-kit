"use client";

import * as React from "react";
import { PrintIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ResumePagePart {
  /** The first month, such as "2016-09". */
  from: string;
  /** The last month. Leave it out if it still goes on. */
  to?: string;
  title: string;
  place: string;
  /** One sentence. The short version shows nothing else. */
  text: string;
  /** What the full version adds. */
  points?: string[];
  skills?: string[];
}

export interface ResumePageProps extends Omit<React.ComponentProps<"main">, "children"> {
  name: string;
  role: string;
  intro: string;
  contacts: { label: string; href?: string }[];
  work: ResumePagePart[];
  studies?: ResumePagePart[];
  /** Short lists for the side, such as languages or prizes. */
  lists?: { title: string; lines: { label: string; text?: string }[] }[];
  /** The light that shows where a skill was used. Dark words have to be readable on it. */
  color?: string;
  /** What it prints on. It always fits on one sheet. */
  paper?: "A4" | "Letter";
}

interface Part extends ResumePagePart {
  key: string;
  start: number;
  end: number;
  open: boolean;
  study: boolean;
  lane: number;
}

const count = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const never = () => () => {};
const many = (amount: number, word: string) => `${amount} ${word}${amount === 1 ? "" : "s"}`;
/** Whole years only. Rounding up would be bragging. */
const said = (months: number) => (months < 12 ? many(months, "month") : many(Math.floor(months / 12), "year"));
const exact = (months: number) => [months >= 12 && many(Math.floor(months / 12), "year"), months % 12 > 0 && many(months % 12, "month")].filter(Boolean).join(", ");
const years = (part: Part) => (part.open ? `${part.from.slice(0, 4)} to now` : `${part.from.slice(0, 4)} to ${part.to!.slice(0, 4)}`);
const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** A life drawn to scale. Things that happened at the same time lie on top of each other. */
function Strip({ parts, from, to, lit, onNear, id }: { parts: Part[]; from: number; to: number; lit: (part: Part) => boolean | undefined; onNear?: (key: string) => void; id?: string }) {
  const at = (month: number) => `${(((month - from) / (to - from)) * 100).toFixed(3)}%`;
  const lanes = Math.max(...parts.map((part) => part.lane)) + 1;
  const first = Math.ceil(from / 12);
  return (
    <div className="@container relative" style={{ height: `${lanes * 3.125 + 1.75}rem` }}>
      {Array.from({ length: Math.floor(to / 12) - first + 1 }, (_, i) => first + i).map((year) => (
        <span key={year} aria-hidden className="absolute inset-y-0 border-l border-foreground/12" style={{ left: at(year * 12) }}>
          {year * 12 < to - 6 && <span className={cn("absolute bottom-0 left-1.5 text-xs text-foreground/70 tabular-nums", year % 4 && (year % 2 ? "hidden @4xl:block" : "hidden @lg:block"))}>{year}</span>}
        </span>
      ))}
      {parts.map((part) => {
        const on = lit(part);
        const look = cn(
          "@container absolute flex h-11 items-center overflow-hidden rounded-lg border border-transparent transition-[background-color,border-color,color] duration-300 motion-reduce:transition-none",
          // Solid, so that the lines of the years stay behind it.
          on ? "bg-(--light) text-[#1d1300]" : part.study ? "border-foreground/30 bg-background" : "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--background))]",
          on === false && "text-foreground/60",
          on === false && (part.study ? "border-foreground/15" : "bg-[color-mix(in_oklab,var(--foreground)_5%,var(--background))]"),
        );
        const style = { left: at(part.start), width: `calc(${at(part.end)} - ${at(part.start)} - 2px)`, top: `${part.lane * 3.125}rem` };
        const words = <span className="hidden truncate px-2.5 text-xs font-medium @min-[5rem]:block">{part.place.split(",")[0]}</span>;
        return onNear ? (
          <a key={part.key} href={`#${id}${part.key}`} aria-label={`${part.title}, ${part.place}, ${years(part)}`} onPointerEnter={() => onNear(part.key)} onPointerLeave={() => onNear("")} onFocus={() => onNear(part.key)} onBlur={() => onNear("")} className={cn(look, ring, "focus-visible:z-1")} style={style}>
            {words}
          </a>
        ) : (
          <span key={part.key} className={look} style={style}>
            {words}
          </span>
        );
      })}
    </div>
  );
}

/** A resume where every year has the same width, and a skill is as long as it was used. It prints on one sheet. */
export function ResumePage({ name, role, intro, contacts, work, studies = [], lists = [], color = "#ffb938", paper = "A4", className, style, ...props }: ResumePageProps) {
  const id = React.useId();
  const [full, setFull] = React.useState(true);
  const [skill, setSkill] = React.useState("");
  const [near, setNear] = React.useState("");
  const sheet = React.useRef<HTMLDivElement>(null);

  const all = [...work, ...studies];
  const known = Math.max(...all.map((part) => count(part.to ?? part.from))) + 1;
  // The server does not know which month it will be read in, so it draws up to the last date it was given.
  const now = React.useSyncExternalStore(never, () => new Date().getFullYear() * 12 + new Date().getMonth() + 1, () => known);
  const to = Math.max(known, now);
  const from = Math.floor(Math.min(...all.map((part) => count(part.from))) / 12) * 12;

  const ends: number[] = [];
  const parts = all
    .map((part, i): Part => ({ ...part, key: String(i), start: count(part.from), end: part.to ? count(part.to) + 1 : to, open: !part.to, study: i >= work.length, lane: 0 }))
    .sort((a, b) => a.start - b.start)
    .map((part) => {
      const free = ends.findIndex((end) => end <= part.start);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = part.end;
      return { ...part, lane };
    });
  const latest = [...parts].reverse();
  /** Months in which a skill was used. Two jobs at the same time do not count twice. */
  const used = (word: string) => {
    const months = new Set<number>();
    for (const part of parts) if (part.skills?.includes(word)) for (let month = part.start; month < part.end; month++) months.add(month);
    return months.size;
  };
  const skills = [...new Set(latest.flatMap((part) => part.skills ?? []))].map((word) => ({ word, months: used(word), places: parts.filter((part) => part.skills?.includes(word)).length })).sort((a, b) => b.months - a.months);
  const chosen = skills.find((one) => one.word === skill);
  const pointed = parts.find((part) => part.key === near);
  const lit = (part: Part) => (near ? (part.key === near ? true : undefined) : skill ? Boolean(part.skills?.includes(skill)) : undefined);

  React.useEffect(() => {
    const node = sheet.current!;
    // Laid out out of sight just before printing, once for each size, until the largest one that fits on the sheet is found.
    const fit = () => {
      const page = node.firstElementChild as HTMLElement;
      Object.assign(node.style, { display: "block", position: "absolute", visibility: "hidden" });
      let [small, large] = [0.5, 1.12];
      for (let i = 0; i < 9; i++) {
        const middle = (small + large) / 2;
        page.style.zoom = String(middle);
        if (page.getBoundingClientRect().height <= node.getBoundingClientRect().height) small = middle;
        else large = middle;
      }
      page.style.zoom = String(small);
      Object.assign(node.style, { display: "", position: "", visibility: "" });
    };
    window.addEventListener("beforeprint", fit);
    return () => window.removeEventListener("beforeprint", fit);
  }, []);

  const listed = (press: boolean) => (
    <ul className={press ? "-mx-3 grid" : "grid gap-2.5"}>
      {skills.map(({ word, months }) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-4">
              <span className="font-medium">{word}</span>
              <span className={cn("tabular-nums", press && "text-sm text-foreground/70")}>{said(months)}</span>
            </span>
            {/* When it was used, on the same scale as the strip. */}
            <span aria-hidden className={cn("relative mt-1.5 block h-1 overflow-hidden rounded-full bg-foreground/10", press && "mt-2 h-1.5")}>
              {parts.map((part) => part.skills?.includes(word) && <span key={part.key} className={cn("absolute inset-y-0", press && word === skill ? "bg-(--light)" : "bg-foreground")} style={{ left: `${((part.start - from) / (to - from)) * 100}%`, width: `${((part.end - part.start) / (to - from)) * 100}%` }} />)}
            </span>
          </>
        );
        return (
          <li key={word}>
            {press ? (
              <button type="button" aria-pressed={word === skill} onClick={() => setSkill(word === skill ? "" : word)} className={cn("block w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-foreground/5 aria-pressed:bg-foreground/5", ring)}>
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <main className={cn("min-h-svh bg-background text-foreground print:min-h-0", className)} style={{ "--light": color, ...style } as React.CSSProperties} {...props}>
      {/* Has no `precedence`, so it leaves with the page. The rest of the site prints the way it did. */}
      <style>{`@page{size:${paper};margin:0}@media print{html,body{background:#fff!important}}`}</style>
      <div className="mx-auto max-w-6xl px-5 pt-10 pb-24 md:px-10 md:pt-16 print:hidden">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <div>
            <h1 className="text-5xl font-semibold tracking-tighter text-balance md:text-7xl">{name}</h1>
            <p className="mt-3 text-xl text-pretty text-foreground/75 md:text-2xl">{role}</p>
          </div>
          <div className="flex items-center gap-2">
            <fieldset className="flex rounded-full border p-1">
              <legend className="sr-only">How much to show</legend>
              {["Short", "Full"].map((word) => (
                <label key={word} className="cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                  <input type="radio" name={`${id}length`} checked={full === (word === "Full")} onChange={() => setFull(word === "Full")} className="sr-only" />
                  {word}
                </label>
              ))}
            </fieldset>
            <button type="button" onClick={() => window.print()} className={cn("flex h-11.5 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:border-foreground/40", ring)}>
              <PrintIcon size={18} />
              Print
            </button>
          </div>
        </header>

        <div className="mt-10 grid gap-x-14 gap-y-5 md:mt-14 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <p className="max-w-[60ch] text-lg leading-8 text-pretty">{intro}</p>
          <ul className="grid content-start gap-1.5">
            {contacts.map((contact) => (
              <li key={contact.label}>
                {contact.href ? (
                  <a href={contact.href} className={cn("rounded-sm underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground", ring)}>
                    {contact.label}
                  </a>
                ) : (
                  contact.label
                )}
              </li>
            ))}
          </ul>
        </div>

        <section aria-label="All of it on one line" className="mt-12 md:mt-16">
          <Strip parts={parts} from={from} to={to} lit={lit} onNear={setNear} id={id} />
          <p aria-live={pointed ? "off" : "polite"} className="mt-4 min-h-12 text-pretty text-foreground/75 sm:min-h-6">
            {pointed ? (
              <>
                <span className="font-medium text-foreground">{pointed.title}</span>, {pointed.place}. {years(pointed)}, {exact(pointed.end - pointed.start)}.
              </>
            ) : chosen ? (
              <>
                <span className="font-medium text-foreground">{chosen.word}</span>, {said(chosen.months)} in {chosen.places} {chosen.places === 1 ? "place" : "places"}.
              </>
            ) : (
              `${said(to - parts[0].start)} to scale. Press a skill to see where it was used.`
            )}
          </p>
        </section>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-14 md:mt-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <aside className="grid content-start gap-12 lg:sticky lg:top-10 lg:col-start-2 lg:self-start">
            <section aria-label="Skills">
              <h2 className="mb-2 text-xl font-semibold tracking-tight">Skills</h2>
              {listed(true)}
            </section>
            {lists.map((list) => (
              <section key={list.title} className="max-lg:hidden">
                <h2 className="mb-3 text-xl font-semibold tracking-tight">{list.title}</h2>
                <ul className="grid gap-1.5">
                  {list.lines.map((line) => (
                    <li key={line.label}>
                      {line.label}
                      {line.text && <span className="text-foreground/70">, {line.text}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </aside>
          <div className="grid content-start gap-14 lg:col-start-1 lg:row-start-1">
            {[false, true].map((study) => {
              const these = latest.filter((part) => part.study === study);
              return (
                these.length > 0 && (
                  <section key={String(study)}>
                    <h2 className="mb-6 text-xl font-semibold tracking-tight">{study ? "Studies" : "Work"}</h2>
                    <ol className="grid">
                      {these.map((part) => {
                        const on = lit(part);
                        return (
                          <li key={part.key} id={`${id}${part.key}`} className="grid scroll-mt-10 gap-x-8 gap-y-1 border-t py-6 md:grid-cols-[9rem_minmax(0,1fr)]">
                            <p className="flex items-baseline gap-2.5 text-sm text-foreground/70 tabular-nums md:block md:leading-7">
                              {years(part)}
                              <span className="md:block">{full && exact(part.end - part.start)}</span>
                            </p>
                            <div>
                              <h3 className="text-lg font-semibold tracking-tight">
                                <span className={cn("rounded-md bg-[linear-gradient(var(--light),var(--light))] bg-[length:0%_100%] bg-no-repeat box-decoration-clone transition-[background-size,color] duration-400 ease-out motion-reduce:transition-none", on && "bg-[length:100%_100%] text-[#1d1300] ring-4 ring-(--light)")}>{part.title}</span>
                              </h3>
                              <p className="text-foreground/75">{part.place}</p>
                              <p className="mt-3 max-w-[62ch] leading-7 text-pretty">{part.text}</p>
                              <div inert={!full} className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-out motion-reduce:transition-none", full ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                                <div className="min-h-0 overflow-hidden">
                                  {part.points && (
                                    <ul className="max-w-[62ch] list-disc space-y-1.5 pt-3 pl-5 leading-7 marker:text-foreground/40">
                                      {part.points.map((point) => (
                                        <li key={point} className="text-pretty">
                                          {point}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                  {part.skills && <p className="pt-3 text-sm text-foreground/70">{part.skills.join(", ")}</p>}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                )
              );
            })}
            {lists.map((list) => (
              <section key={list.title} className="lg:hidden">
                <h2 className="mb-3 text-xl font-semibold tracking-tight">{list.title}</h2>
                <ul className="grid gap-1.5">
                  {list.lines.map((line) => (
                    <li key={line.label}>
                      {line.label}
                      {line.text && <span className="text-foreground/70">, {line.text}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>

      {/* The same thing for paper: always light, and as large as one sheet allows. */}
      <div ref={sheet} aria-hidden className={cn("hidden overflow-hidden print:block", paper === "A4" ? "h-[296mm] w-[210mm]" : "h-[278mm] w-[215.9mm]")} style={{ "--background": "#fff", "--foreground": "#111", colorScheme: "light", color: "#111", background: "#fff", printColorAdjust: "exact" } as React.CSSProperties}>
        <div className="px-12 py-11 text-[13px] leading-[1.5]">
          <div className="flex items-end justify-between gap-8">
            <div>
              <p className="text-[40px] leading-none font-semibold tracking-tighter">{name}</p>
              <p className="mt-2 text-[17px]">{role}</p>
            </div>
            <ul className="text-right">
              {contacts.map((contact) => (
                <li key={contact.label}>{contact.label}</li>
              ))}
            </ul>
          </div>
          <p className="mt-5 max-w-[78ch] text-pretty">{intro}</p>
          <div className="mt-6">
            <Strip parts={parts} from={from} to={to} lit={() => undefined} />
          </div>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_11.5rem] gap-9">
            <div className="grid content-start gap-5">
              {[false, true].map((study) => (
                <div key={String(study)}>
                  <p className="mb-2 text-[15px] font-semibold">{study ? "Studies" : "Work"}</p>
                  {latest
                    .filter((part) => part.study === study)
                    .map((part) => (
                      <div key={part.key} className="grid grid-cols-[6.25rem_minmax(0,1fr)] gap-x-4 border-t border-[#111]/15 py-2.5">
                        <p className="tabular-nums">{years(part)}</p>
                        <div>
                          <p>
                            <span className="font-semibold">{part.title}</span>, {part.place}
                          </p>
                          <p className="mt-0.5 text-pretty">{part.text}</p>
                          {full && part.points && (
                            <ul className="mt-1 list-disc pl-4">
                              {part.points.map((point) => (
                                <li key={point} className="text-pretty">
                                  {point}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ))}
            </div>
            <div className="grid content-start gap-5">
              <div>
                <p className="mb-2 text-[15px] font-semibold">Skills</p>
                {listed(false)}
              </div>
              {lists.map((list) => (
                <div key={list.title}>
                  <p className="mb-1.5 text-[15px] font-semibold">{list.title}</p>
                  {list.lines.map((line) => (
                    <p key={line.label}>
                      {line.label}
                      {line.text && `, ${line.text}`}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
