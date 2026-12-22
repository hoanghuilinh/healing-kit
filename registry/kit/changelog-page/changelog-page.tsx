"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { CopyChip } from "@/components/ui/copy-chip";

export interface ChangelogRelease {
  version: string;
  /** Such as "2026-06-03". */
  date: string;
  title: string;
  lead?: React.ReactNode;
  picture?: { src: string; alt: string };
  /** What people have to do themselves before they can move on. */
  act?: React.ReactNode[];
  added?: React.ReactNode[];
  better?: React.ReactNode[];
  fixed?: React.ReactNode[];
}

export interface ChangelogPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  brand: string;
  links?: { label: string; href: string }[];
  /** The newest one first. */
  releases: ChangelogRelease[];
  /** The version somebody has. Leave out to start with the one before the newest. */
  since?: string;
  /** Turns a version into the command that gets it. */
  upgrade?: (version: string) => string;
  /** The question in front of the version. */
  lead?: string;
  locale?: string;
}

const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const kinds = [
  ["act", "Do first"],
  ["added", "New"],
  ["better", "Better"],
  ["fixed", "Fixed"],
] as const;

// The version somebody picked stays in the browser, so next time the page starts from there.
const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const listen = (tell: () => void) => {
  window.addEventListener("storage", tell);
  window.addEventListener("changelog", tell);
  return () => {
    window.removeEventListener("storage", tell);
    window.removeEventListener("changelog", tell);
  };
};

function Release({ release, had, first, now, locale }: { release: ChangelogRelease; had: boolean; first: boolean; now?: string; locale: string }) {
  const [asked, setAsked] = React.useState(false);
  const [was, setWas] = React.useState(had);
  if (was !== had) {
    setWas(had);
    setAsked(false);
  }
  const id = React.useId();
  const open = !had || asked;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(release.date));
  return (
    <li id={`v${release.version}`} className="scroll-mt-6">
      {/* The line between what is new to you and what you have. It opens where it belongs. */}
      <div aria-hidden={!first} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none", first ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <div className="overflow-hidden">
          <p className="flex items-center gap-4 pt-10 pb-4 text-sm font-medium">
            <span className="h-0.5 w-8 rounded-full bg-foreground" />
            {now ? "You have everything from here on" : "And before that"}
            <span className="h-0.5 flex-1 rounded-full bg-foreground" />
          </p>
        </div>
      </div>
      <article aria-labelledby={`${id}title`} className={cn("grid border-t md:grid-cols-[12rem_minmax(0,1fr)] md:gap-x-8", first && "border-transparent")}>
        <div className={cn("flex items-baseline gap-3 transition-[padding] duration-500 ease-out motion-reduce:transition-none md:sticky md:top-0 md:block md:self-start", open ? "pt-10 md:pb-10" : "pt-4 md:pb-4")}>
          <a href={`#v${release.version}`} className={cn("-mx-1.5 rounded-md px-1.5 font-semibold tracking-tight transition-[font-size,line-height,color] duration-500 ease-out hover:underline hover:decoration-2 hover:underline-offset-4 motion-reduce:transition-none", open ? "text-3xl leading-9" : "text-lg leading-9 text-muted-foreground", ring)}>
            {release.version}
          </a>
          <time dateTime={release.date} className={cn("block text-sm text-muted-foreground", !open && "md:hidden")}>
            {date}
          </time>
        </div>
        <div className={cn("min-w-0 transition-[padding] duration-500 ease-out motion-reduce:transition-none", open ? "pt-3 pb-12 md:pt-10" : "pb-4 md:pt-4")}>
          <h2 id={`${id}title`} className={cn("transition-[font-size,line-height] duration-500 ease-out motion-reduce:transition-none", open ? "text-2xl leading-9 font-semibold tracking-tight text-balance" : "text-lg leading-9")}>
            {had ? (
              <button type="button" aria-expanded={open} aria-controls={`${id}body`} onClick={() => setAsked(!asked)} className={cn("-mx-1.5 flex w-[calc(100%+0.75rem)] items-center justify-between gap-4 rounded-md px-1.5 text-left", ring)}>
                {release.title}
                <ChevronDownIcon size={18} className={cn("shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180")} />
              </button>
            ) : (
              release.title
            )}
          </h2>
          <div id={`${id}body`} inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
            <div className="overflow-hidden">
              {release.lead && <div className="mt-2 max-w-[60ch] text-lg leading-7 text-pretty text-muted-foreground">{release.lead}</div>}
              {release.picture && <img src={release.picture.src} alt={release.picture.alt} loading="lazy" className="mt-6 aspect-[2/1] w-full rounded-2xl object-cover" />}
              <dl className="mt-3">
                {kinds.map(([kind, label]) =>
                  release[kind]?.length ? (
                    <div key={kind} className="mt-5 grid gap-x-6 gap-y-1 sm:grid-cols-[5rem_minmax(0,1fr)]">
                      <dt className={cn("text-sm leading-7 font-medium", kind === "act" ? "text-[#b3400c] dark:text-[#ff9d66]" : "text-muted-foreground")}>{label}</dt>
                      <dd>
                        <ul className="grid gap-2.5">
                          {release[kind].map((one, i) => (
                            <li key={i} className="max-w-[60ch] leading-7 text-pretty">
                              {one}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ) : null,
                )}
              </dl>
            </div>
          </div>
        </div>
      </article>
    </li>
  );
}

/** A list of changes that starts where you are. Say which version you have, and it shows what is new to you and what to do before you move. */
export function ChangelogPage({ brand, links = [], releases, since, upgrade, lead = "What changed since", locale = "en", className, ...props }: ChangelogPageProps) {
  const id = React.useId();
  const key = `changelog:${brand}`;
  const kept = React.useSyncExternalStore(listen, () => recall(key), () => null);
  const [ticked, setTicked] = React.useState<string[]>([]);
  const newest = releases[0].version;
  const known = (version?: string | null) => releases.some((one) => one.version === version) || version === "";
  const mine = known(kept) ? kept! : known(since) ? since! : (releases[1]?.version ?? newest);

  const at = mine ? releases.findIndex((one) => one.version === mine) : releases.length;
  const ahead = releases.slice(0, at);
  // The oldest one first, because that is the order to do it in.
  const jobs = ahead.toReversed().flatMap((one) => (one.act ?? []).map((text, i) => ({ key: `${one.version}.${i}`, version: one.version, text })));
  const left = jobs.filter((job) => !ticked.includes(job.key)).length;
  const sum = (kind: "added" | "better" | "fixed") => ahead.reduce((total, one) => total + (one[kind]?.length ?? 0), 0);
  const many = (count: number, one: string, more: string) => count > 0 && `${count} ${count === 1 ? one : more}`;
  const facts = [many(ahead.length, "release", "releases"), many(sum("added"), "new thing", "new things"), many(sum("better"), "improvement", "improvements"), many(sum("fixed"), "repair", "repairs")].filter(Boolean);
  const pick = (version: string) => {
    setTicked([]);
    try {
      localStorage.setItem(key, version);
    } catch {}
    window.dispatchEvent(new Event("changelog"));
  };

  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      <div className="mx-auto max-w-5xl px-5 pb-24 md:px-10">
        <header className="flex h-18 items-center justify-between gap-6">
          <span className="text-lg font-semibold tracking-tight">{brand}</span>
          <nav aria-label="Main" className="-mr-3 flex text-[15px]">
            {links.map((one) => (
              <a key={one.href} href={one.href} className={cn("rounded-lg px-3 py-2.5 text-muted-foreground hover:text-foreground", ring)}>
                {one.label}
              </a>
            ))}
          </nav>
        </header>

        <h1 className="mt-10 max-w-[13ch] text-[clamp(2.5rem,7.4vw,5.25rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance md:mt-16">
          {lead}{" "}
          <span className="relative inline-flex items-center rounded-2xl whitespace-nowrap underline decoration-[0.06em] underline-offset-[0.12em] has-hover:text-muted-foreground has-focus-visible:ring-4 has-focus-visible:ring-ring/50">
            <span aria-hidden>{mine || "the start"}</span>
            <ChevronDownIcon size={40} className="ml-[0.1em] size-[0.5em] shrink-0" />
            <select aria-label="The version you have" value={mine} onChange={(event) => pick(event.target.value)} className="absolute inset-0 size-full cursor-pointer text-base opacity-0">
              {releases.map((one) => (
                <option key={one.version} value={one.version}>
                  {one.version}
                </option>
              ))}
              <option value="">the start</option>
            </select>
          </span>
        </h1>
        <p role="status" className="mt-6 text-xl leading-8 text-pretty text-muted-foreground">
          {ahead.length ? `${facts.length > 1 ? `${facts.slice(0, -1).join(", ")} and ${facts.at(-1)}` : facts[0]}.` : `Nothing. ${newest} is the newest one, and you have it.`}
          {jobs.length > 0 && ` ${many(jobs.length, "thing needs", "things need")} a hand from you first.`}
        </p>

        {ahead.length > 0 && (jobs.length > 0 || upgrade) && (
          <section aria-labelledby={`${id}jobs`} className="mt-10 rounded-3xl bg-muted p-5 sm:p-7">
            <h2 id={`${id}jobs`} className="text-lg font-semibold tracking-tight">
              {jobs.length ? `Before you go to ${newest}` : `Straight to ${newest}`}
            </h2>
            {jobs.length > 0 && (
              <ul className="mt-2">
                {jobs.map((job) => {
                  const done = ticked.includes(job.key);
                  return (
                    <li key={job.key}>
                      <label className="-mx-2 flex cursor-pointer items-start gap-4 rounded-xl p-2 leading-7 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                        <input type="checkbox" checked={done} onChange={() => setTicked(done ? ticked.filter((one) => one !== job.key) : [...ticked, job.key])} className="peer sr-only" />
                        <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-foreground/30 bg-background text-transparent transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background">
                          <CheckIcon size={16} />
                        </span>
                        <span className={cn("min-w-0 flex-1 text-pretty transition-opacity", done && "opacity-70")}>{job.text}</span>
                        <span className="shrink-0 text-sm leading-7 text-foreground/70 tabular-nums">
                          <span className="sr-only">since </span>
                          {job.version}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
            {upgrade && (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                <CopyChip value={upgrade(newest)} className="bg-background" />
                {jobs.length > 0 && (
                  <span role="status" className="text-sm text-foreground/70">
                    {left ? `${left} to do before this` : "Ready when you are"}
                  </span>
                )}
              </div>
            )}
          </section>
        )}

        <ol className="mt-10 [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:whitespace-nowrap">
          {releases.map((one, i) => (
            <Release key={one.version} release={one} had={i >= at} first={i === at} now={mine} locale={locale} />
          ))}
        </ol>
      </div>
    </main>
  );
}
