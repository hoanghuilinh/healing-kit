"use client";

import * as React from "react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface Company {
  name: string;
  /** Anything that takes the color of the text around it: an SVG, or the name in the right letters. */
  logo: React.ReactNode;
  /** What they say about you, and who says it. Left out, the logo is only a logo. */
  words?: string;
  by?: string;
}

export interface GoodCompanyProps extends Omit<React.ComponentProps<"section">, "children"> {
  companies: Company[];
  heading?: string;
  note?: string;
  /** How many logos are on the wall at once. The others take turns. */
  places?: number;
  /** Seconds until the next logo changes. */
  every?: number;
}

const calmNow = () => window.matchMedia("(prefers-reduced-motion: reduce)");

/** One place on the wall. The next logo comes up from below and takes the last one out at the top. */
function Place({ company, on, off, ...props }: { company: Company; on: boolean; off: boolean } & React.ComponentProps<"button">) {
  const [{ now, old }, setPair] = React.useState<{ now: Company; old?: Company }>({ now: company });
  if (now !== company) setPair({ now: company, old: now });
  const Tag = company.words ? "button" : "div";
  return (
    <Tag
      {...(props as object)}
      {...(company.words && { type: "button" })}
      className={cn("group relative grid h-24 w-full place-items-center overflow-clip bg-background px-3 outline-none transition-colors duration-300 @2xl:h-28", on && "bg-accent", company.words && "focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset")}
    >
      {[old, now].map(
        (one) =>
          one && (
            <span
              key={one.name}
              aria-hidden={one !== now}
              className={cn(
                "col-start-1 row-start-1 transition-[translate,opacity,filter] duration-600 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none",
                one === now ? "starting:translate-y-10 starting:opacity-0 starting:blur-sm" : "-translate-y-10 opacity-0 blur-sm",
              )}
            >
              <span className={cn("block transition-[opacity,scale] duration-300 motion-reduce:transition-none", on ? "scale-106" : off ? "opacity-25" : "opacity-75")}>{one.logo}</span>
            </span>
          ),
      )}
    </Tag>
  );
}

/** A wall of logos that take turns. Point at one, and the words above turn into what that company has to say. */
export function GoodCompany({ companies, heading = "In good company", note, places = 8, every = 2.4, className, ref, ...props }: GoodCompanyProps) {
  const box = React.useRef<HTMLElement>(null);
  const finger = React.useRef(false);
  React.useImperativeHandle(ref, () => box.current!);
  const calm = React.useSyncExternalStore(
    (tell) => {
      calmNow().addEventListener("change", tell);
      return () => calmNow().removeEventListener("change", tell);
    },
    () => calmNow().matches,
    () => false,
  );
  // Whoever wants less movement gets all of them at once.
  const count = calm ? companies.length : Math.min(places, companies.length);
  const [turns, setTurns] = React.useState(0);
  const [stopped, setStopped] = React.useState(false);
  const [near, setNear] = React.useState(false);
  const [seen, setSeen] = React.useState(false);
  const [at, setAt] = React.useState<string | null>(null);
  const id = React.useId();
  const moving = !calm && !stopped && !near && seen && at === null && companies.length > count;

  React.useEffect(() => {
    const eye = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  React.useEffect(() => {
    if (!moving) return;
    const clock = setInterval(() => setTurns((turn) => turn + 1), every * 1000);
    return () => clearInterval(clock);
  }, [moving, every]);

  // Every turn one place gets the logo that has waited the longest. The places are far apart, so the wall never looks like a row of dominoes.
  const wall = Array.from({ length: count }, (_, i) => i);
  const waiting = companies.map((_, i) => i).slice(count);
  const stride = [Math.round(count * 0.62), 5, 3, 7, 1].find((one) => one > 0 && Array.from({ length: count }, (_, i) => (i * one) % count).filter((x) => x === 0).length === 1) ?? 1;
  if (waiting.length)
    for (let turn = 0; turn < turns; turn++) {
      const place = (turn * stride) % count;
      waiting.push(wall[place]);
      wall[place] = waiting.shift()!;
    }

  const layer = "col-start-1 row-start-1 transition-[opacity,translate,filter] duration-400 ease-out motion-reduce:transition-none";
  const away = "translate-y-2 opacity-0 blur-[3px]";
  return (
    <section
      ref={box}
      aria-labelledby={`${id}title`}
      onPointerEnter={(event) => event.pointerType === "mouse" && setNear(true)}
      onPointerLeave={() => setNear(false)}
      className={cn("@container w-full", className)}
      {...props}
    >
      {/* Everything that can be said here lies in one place, so the longest of it sets the height and nothing jumps. */}
      <div className="grid items-end">
        <div className={cn(layer, at !== null && away)}>
          <h2 id={`${id}title`} className="text-3xl font-semibold tracking-tight text-balance @2xl:text-4xl">
            {heading}
          </h2>
          {note && <p className="mt-2 text-muted-foreground">{note}</p>}
        </div>
        {companies.map(
          ({ name, words, by }, i) =>
            words && (
              // Read out with its logo, so it does not have to be found up here as well.
              <div key={name} id={`${id}${i}`} aria-hidden className={cn(layer, "pointer-events-none", at !== name && away)}>
                <p className="text-2xl leading-snug font-medium tracking-tight text-balance @2xl:text-3xl @2xl:leading-snug">{words}</p>
                {by && <p className="mt-2 text-muted-foreground">{by}</p>}
              </div>
            ),
        )}
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-px overflow-clip rounded-3xl border bg-border @lg:grid-cols-3 @2xl:grid-cols-4" onPointerDown={(event) => void (finger.current = event.pointerType !== "mouse")} onPointerLeave={(event) => event.pointerType === "mouse" && setAt(null)}>
        {wall.map((one, i) => {
          const company = companies[one];
          return (
            <li key={i}>
              <Place
                company={company}
                on={at === company.name}
                off={at !== null && at !== company.name}
                {...(company.words && {
                  "aria-label": company.name,
                  "aria-describedby": `${id}${one}`,
                  onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setAt(company.name),
                  onFocus: (event: React.FocusEvent) => event.currentTarget.matches(":focus-visible") && setAt(company.name),
                  onBlur: () => setAt(null),
                  // A finger cannot point, so a tap shows it and another tap puts it away.
                  onClick: () => setAt(finger.current && at === company.name ? null : company.name),
                })}
              />
            </li>
          );
        })}
      </ul>
      {!calm && companies.length > count && (
        <button
          type="button"
          onClick={() => setStopped(!stopped)}
          className="mt-3 -ml-3 flex h-10 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {stopped ? <MediaPlayIcon size={14} /> : <MediaPauseIcon size={14} />}
          {stopped ? "Keep changing" : "Hold still"}
        </button>
      )}
    </section>
  );
}
