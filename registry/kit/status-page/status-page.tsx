"use client";

import * as React from "react";
import { CircleCheckIcon, GlobeIcon, HouseIcon, LaptopIcon, TriangleWarningIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { StillUp, type StillUpIncident, type StillUpService } from "@/components/ui/still-up";

export interface StatusIncident extends StillUpIncident {
  /** The first thing people read, such as "Uploads are slow". */
  title: string;
  /** What you have said about it so far. */
  news?: { at: string; text: string }[];
  /** When there will be word again, even if nothing has changed by then. */
  next?: string;
}

export interface StatusPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  brand: string;
  /** The way back to what people were doing. */
  home?: string;
  services: StillUpService[];
  incidents: StatusIncident[];
  /** When it was last looked at. */
  checked: string;
  /** Asks a service for any answer at all, from the browser of whoever looks. It gets null for the internet as a whole. Left out, only the connection is tried. */
  ask?: (service: string | null) => Promise<unknown>;
  /** An address for trouble that you do not know about yet. */
  report?: string;
  /** Gets the address of somebody who wants one email when it is over. Throw an error to show its message. */
  onFollow?: (email: string, incident: StatusIncident) => void | Promise<unknown>;
  /** From how many milliseconds on an answer is a slow one. */
  patience?: number;
  /** How many days the last part looks back. */
  days?: number;
  /** Another moment than now, in milliseconds. */
  moment?: number;
  locale?: string;
}

const ring = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const color = { down: "#d92d20", slow: "#d97706" };

const long = (ms: number) => {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const [d, h, m] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60];
  return [d && `${d} ${d === 1 ? "day" : "days"}`, h && `${h} h`, m && !d && `${m} min`].filter(Boolean).slice(0, 2).join(" ");
};
const took = (ms: number) => (ms === Infinity ? "No answer" : ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`);
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Asks for this very page once more. When that works, so does the connection. */
const askHere = async (service: string | null) => {
  if (service === null) await fetch(location.href, { method: "HEAD", cache: "no-store" });
};
const everyMinute = (tell: () => void) => {
  const wait = setInterval(tell, 5000);
  return () => clearInterval(wait);
};
const thisMinute = () => Math.floor(Date.now() / 60000);
const never = () => () => {};
const zoneHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

type Point = [x: number, y: number];

/** You, the internet, and everything on the other end, on one wire. Trouble shows where it is. */
function Wire({ brand, services, state, ask, report, patience }: Pick<StatusPageProps, "brand" | "services" | "ask" | "report"> & { state: (id: string) => { kind: "down" | "slow"; since: string } | undefined; patience: number }) {
  const field = React.useRef<HTMLDivElement>(null);
  const [map, setMap] = React.useState<{ stops: Point[]; ends: Point[]; wide: boolean } | null>(null);
  const [seen, setSeen] = React.useState(true);
  const [found, setFound] = React.useState<Record<string, number> | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    const root = field.current!;
    const look = new ResizeObserver(() => {
      const from = root.getBoundingClientRect();
      const spots = (name: string, side: number) =>
        [...root.querySelectorAll(`[data-spot=${name}]`)].map((node): Point => {
          const box = node.getBoundingClientRect();
          return [Math.round(box.left - from.left + box.width * side), Math.round(box.top - from.top + box.height / 2)];
        });
      const [stops, ends] = [spots("stop", 0.5), spots("end", 0.5)];
      setMap({ stops, ends, wide: stops[0][1] === stops[1][1] });
    });
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    look.observe(root);
    watch.observe(root);
    return () => {
      look.disconnect();
      watch.disconnect();
    };
  }, [services]);

  const check = async () => {
    setBusy(true);
    setFound({});
    const time = async (id: string | null) => {
      const start = performance.now();
      const enough = new Promise((_, no) => setTimeout(no, 8000));
      return Promise.race([(ask ?? askHere)(id), enough]).then(
        () => performance.now() - start,
        () => Infinity,
      );
    };
    const net = navigator.onLine ? await time(null) : Infinity;
    setFound({ net });
    if (net < Infinity && ask)
      await Promise.all(
        services.map(async ({ id }) => {
          const answer = await time(id);
          setFound((now) => ({ ...now, [id]: answer }));
        }),
      );
    setBusy(false);
  };

  const asked = services.filter(({ id }) => found?.[id] !== undefined);
  const bad = asked.filter(({ id }) => found![id] >= patience);
  const fresh = bad.filter(({ id }) => !state(id));
  const tell = (some: StillUpService[]) => list(some.map(({ id, name }) => (found![id] === Infinity ? `${name} did not answer` : `${name} took ${took(found![id])}`)));
  const verdict = () => {
    if (!found || busy) return null;
    if (found.net === Infinity) return ["It is your connection.", "Nothing on the internet answers you right now. Look at the Wi-Fi, or try another network."];
    if (!ask) return ["Your connection works.", "So if something is wrong, it is not on your side."];
    if (fresh.length) return ["We did not know about this.", `${tell(fresh)}, and nobody has told us yet.`];
    if (bad.length) return ["It is us, not you.", `${tell(bad)} just now. ${bad.length < asked.length ? "The rest answered right away." : ""}`];
    if (services.some(({ id }) => state(id))) return ["From where you are, it works.", "There is still trouble, but it does not reach everybody."];
    return ["Everything answers you.", `The slowest took ${took(Math.max(...asked.map(({ id }) => found[id])))}. If something still looks wrong, reload the page.`];
  };
  const said = verdict();
  const note = found && `mailto:${report}?subject=${encodeURIComponent(`Trouble with ${list(fresh.map(({ name }) => name))}`)}&body=${encodeURIComponent([`What I was doing:`, "", "", `Internet: ${took(found.net)}`, ...asked.map(({ id, name }) => `${name}: ${took(found[id])}`)].join("\n"))}`;

  const [you, net, us] = map?.stops ?? [];
  const branch = ([x, y]: Point) => (map!.wide ? `M${us}C${us[0] + (x - us[0]) * 0.55} ${us[1]} ${x - (x - us[0]) * 0.55} ${y} ${x} ${y}` : `M${us}V${y - 18}Q${us[0]} ${y} ${us[0] + 18} ${y}H${x}`);
  /** How far a line is filled in: all the way with an answer, half way without, and creeping along while it waits. */
  const fill = (from: boolean, answer?: number) => ({
    strokeDashoffset: !from ? 1 : answer === undefined ? 0.25 : answer === Infinity ? 0.5 : 0,
    transitionDuration: answer === undefined ? (from ? "4s" : "0s") : "250ms",
    stroke: answer === Infinity ? color.down : answer !== undefined && answer >= patience ? color.slow : "currentColor",
  });
  const any = asked.length ? Math.min(...asked.map(({ id }) => found![id])) : undefined;

  return (
    <div>
      <style href="status-page" precedence="default">{`@keyframes status-page{from{offset-distance:0%;opacity:0}6%{opacity:1}94%{opacity:1}to{offset-distance:100%;opacity:0}}@keyframes status-page-cut{from{offset-distance:0%;opacity:0}8%{opacity:1}78%{opacity:1}to{offset-distance:var(--to);opacity:0}}`}</style>
      <div className="@container">
        <div ref={field} className="relative @2xl:flex @2xl:min-h-56 @2xl:items-center">
          {map && (
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none" fill="none" strokeWidth={2} strokeLinecap="round">
              <path d={`M${you}L${us}`} className="stroke-foreground/15" />
              {services.map(({ id }, i) => {
                const kind = found?.[id] === undefined ? state(id)?.kind : undefined;
                return <path key={id} d={branch(map.ends[i])} pathLength={1} className={cn(!kind && "stroke-foreground/15")} stroke={kind && color[kind]} strokeDasharray={kind === "down" ? "0.42 0.16 1" : undefined} />;
              })}
              {found && (
                <g className="[&_path]:transition-[stroke-dashoffset] [&_path]:ease-out motion-reduce:[&_path]:transition-none" strokeDasharray="1 1">
                  <path d={`M${you}L${net}`} pathLength={1} style={fill(true, found.net)} />
                  {ask && <path d={`M${net}L${us}`} pathLength={1} style={fill(found.net < Infinity, any)} />}
                  {ask && services.map(({ id }, i) => <path key={id} d={branch(map.ends[i])} pathLength={1} style={fill(any !== undefined && any < Infinity, found[id])} />)}
                </g>
              )}
            </svg>
          )}
          {map &&
            !found &&
            services.map(({ id }, i) => {
              const kind = state(id)?.kind;
              const [x, y] = map.ends[i];
              const trunk = Math.hypot(us[0] - you[0], us[1] - you[1]);
              return (
                <span
                  key={id}
                  aria-hidden
                  className="pointer-events-none absolute top-0 left-0 size-2 rounded-full bg-foreground [animation:status-page_var(--time)_linear_infinite_both] motion-reduce:hidden"
                  style={
                    {
                      offsetPath: `path("M${you}L${us}${branch(map.ends[i]).slice(`M${us}`.length)}")`,
                      "--time": kind === "slow" ? "11s" : "4.4s",
                      "--to": `${((trunk + Math.hypot(x - us[0], y - us[1]) * 0.42) / (trunk + Math.hypot(x - us[0], y - us[1]))) * 100}%`,
                      animationName: kind === "down" ? "status-page-cut" : undefined,
                      animationDelay: `${(-i * 4.4) / services.length}s`,
                      animationPlayState: seen ? "running" : "paused",
                      background: kind && color[kind],
                    } as React.CSSProperties
                  }
                />
              );
            })}

          <ol className="grid gap-5 @2xl:contents">
            {([["You", LaptopIcon, 0], ["The internet", GlobeIcon, 0.3], [brand, HouseIcon, 0.58]] as const).map(([name, Icon, at], i) => {
              const answer = [undefined, found?.net, any][i];
              return (
                <li key={i} className="flex items-center gap-4 @2xl:absolute @2xl:top-1/2 @2xl:left-(--at) @2xl:block @2xl:h-12 @2xl:-translate-y-1/2" style={{ "--at": `calc((100% - 13rem) * ${at})` } as React.CSSProperties}>
                  <span data-spot="stop" className={cn("relative grid size-12 shrink-0 place-items-center rounded-full border-2 bg-background transition-colors [&_svg]:size-5", (answer !== undefined && answer < Infinity) || (i === 0 && found) ? "border-foreground" : "border-foreground/15")} style={answer === Infinity ? { borderColor: color.down } : undefined}>
                    <Icon aria-hidden />
                  </span>
                  <span className="text-sm font-medium whitespace-nowrap @2xl:absolute @2xl:top-full @2xl:left-6 @2xl:mt-2 @2xl:-translate-x-1/2 @2xl:text-center @2xl:first-of-type:text-left">
                    {name}
                    {i === 1 && answer !== undefined && <span className="ml-2 font-normal text-foreground/75 tabular-nums @2xl:ml-0 @2xl:block">{took(answer)}</span>}
                  </span>
                </li>
              );
            })}
          </ol>

          <ul className="mt-5 ml-12 @2xl:mt-0 @2xl:ml-auto @2xl:w-52">
            {services.map(({ id, name }) => {
              const [now, answer] = [state(id), found?.[id]];
              const kind = answer === undefined ? now?.kind : answer === Infinity ? "down" : answer >= patience ? "slow" : undefined;
              const cut = found?.net === Infinity;
              return (
                <li key={id} className="flex h-14 items-center gap-3">
                  <span data-spot="end" aria-hidden className={cn("size-3 shrink-0 rounded-full ring-4 ring-background transition-colors", cut ? "bg-[color-mix(in_oklab,var(--foreground)_25%,var(--background))]" : !kind && "bg-foreground")} style={kind && !cut ? { background: color[kind] } : undefined} />
                  <span className="min-w-0 text-sm">
                    <span className="block truncate font-medium">{name}</span>
                    <span className="block truncate text-foreground/75 tabular-nums">{cut ? "Out of reach" : answer !== undefined ? `Answered in ${took(answer)}`.replace("Answered in No", "No") : busy && ask && found?.net !== undefined && found.net < Infinity ? "Waiting" : now ? `${now.kind === "down" ? "Down" : "Slow"} for ${now.since}` : "Fine"}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-x-6 gap-y-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div role="status" className="min-h-12 text-pretty">
          <p className="flex items-center gap-2 font-medium">
            {said && (found!.net === Infinity || bad.length ? <TriangleWarningIcon aria-hidden size={18} className="shrink-0" /> : <CircleCheckIcon aria-hidden size={18} className="shrink-0" />)}
            {said ? said[0] : busy ? "Asking around." : "Is it you, or is it us?"}
          </p>
          <p className="text-sm leading-6 text-foreground/75">
            {said ? said[1] : ask ? `Every part of ${brand} gets a question from where you are, and you see who answers.` : "This tries your connection from where you are."}{" "}
            {said && fresh.length > 0 && report && (
              <a href={note!} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", ring)}>
                Tell us
              </a>
            )}
          </p>
        </div>
        <button type="button" onClick={check} aria-disabled={busy} className={cn("h-11 shrink-0 cursor-pointer rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-[scale,opacity] active:scale-97 aria-disabled:pointer-events-none aria-disabled:opacity-60 motion-reduce:transition-none", ring)}>
          {busy ? "Checking" : found ? "Check again" : "Check from here"}
        </button>
      </div>
    </div>
  );
}

/** One address, one email. */
function Follow({ incident, onFollow }: Pick<StatusPageProps, "onFollow"> & { incident: StatusIncident }) {
  const id = React.useId();
  const done = React.useRef<HTMLParagraphElement>(null);
  const [state, setState] = React.useState<"empty" | "busy" | "sent">("empty");
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    if (state === "sent") done.current?.focus();
  }, [state]);
  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "busy") return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(email ? "That address is missing something. It looks like name@example.com." : "Write your email first.");
    setError("");
    setState("busy");
    try {
      await onFollow?.(email, incident);
      setState("sent");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That did not work. Try again.");
      setState("empty");
    }
  };
  if (state === "sent")
    return (
      <p ref={done} tabIndex={-1} className="flex gap-2.5 text-sm leading-6 outline-none">
        <CircleCheckIcon aria-hidden size={18} className="mt-0.75 shrink-0" />
        One email when it is over. You will not get any others.
      </p>
    );
  return (
    <form noValidate onSubmit={send}>
      <label htmlFor={id} className="text-sm font-medium">
        Write to me once, when it is over
      </label>
      <div className="mt-2 flex gap-2">
        <input id={id} name="email" type="email" autoComplete="email" placeholder="name@example.com" aria-invalid={Boolean(error)} aria-describedby={`${id}error`} onChange={() => setError("")} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm" />
        <button type="submit" className={cn("h-10 shrink-0 cursor-pointer rounded-lg border bg-background px-4 text-sm font-medium hover:bg-accent", ring)}>
          {state === "busy" ? "Sending" : "Send"}
        </button>
      </div>
      <p id={`${id}error`} role="alert" className="mt-2 text-sm text-destructive empty:hidden">
        {error}
      </p>
    </form>
  );
}

/** Full page for when something does not work. The answer comes first, and it finds out whether it is you or them. */
export function StatusPage({ brand, home = "/", services, incidents, checked, ask, report, onFollow, patience = 1000, days = 90, moment, locale = "en-US", className, ...props }: StatusPageProps) {
  const minute = React.useSyncExternalStore(everyMinute, thisMinute, () => 1);
  // The page is built somewhere else, so times wait for the clock of whoever reads them.
  const timeZone = React.useSyncExternalStore(never, zoneHere, () => "UTC");
  const now = moment ?? (minute === 1 ? Date.parse(checked) : minute * 60000);

  const day = (at: number) => new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(at);
  const write = (at: string) => {
    const same = day(Date.parse(at)) === day(now);
    return new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit", ...(!same && { month: "short", day: "numeric" }) }).format(Date.parse(at)).replace(/\s(?=[AP]M)/, "\u00a0");
  };
  const open = incidents.filter((one) => !one.to).toSorted((a, b) => Number(b.kind === "down") - Number(a.kind === "down") || Date.parse(a.from) - Date.parse(b.from));
  const last = incidents.filter((one) => one.to).toSorted((a, b) => Date.parse(b.to!) - Date.parse(a.to!))[0];
  const hit = new Set(open.flatMap((one) => one.services));
  const state = (id: string) => {
    const one = open.find((one) => one.services.includes(id));
    return one && { kind: one.kind, since: long(now - Date.parse(one.from)) };
  };

  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      <div className="mx-auto max-w-4xl px-5 pb-20 sm:px-8">
        <header className="flex h-16 items-center justify-between gap-4 text-sm sm:h-20">
          <p className="font-semibold tracking-tight">
            {brand} <span className="font-normal text-muted-foreground">status</span>
          </p>
          <a href={home} className={cn("-mr-2 flex h-11 items-center rounded-md px-2 text-muted-foreground hover:text-foreground", ring)}>
            Back to {brand}
          </a>
        </header>

        <h1 className="mt-10 max-w-[18ch] text-4xl font-semibold tracking-tight text-balance sm:mt-16 sm:text-6xl">
          {open.length ? (
            <>
              {open.map((one) => (
                <span key={one.from} className="block">
                  <span className="underline decoration-[0.09em] underline-offset-[0.14em]" style={{ textDecorationColor: color[one.kind] }}>
                    {one.title}
                  </span>
                  .{" "}
                </span>
              ))}
              {hit.size < services.length && <span className="block text-muted-foreground">Everything else works.</span>}
            </>
          ) : (
            "Everything works."
          )}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-7 text-pretty text-muted-foreground">
          {open.length ? `Since ${write(open[0].from)}, so ${long(now - Date.parse(open[0].from))} now.` : last ? `The last trouble was ${long(now - Date.parse(last.to!)).replace(/(days).*/, "$1")} ago. It took ${long(Date.parse(last.to!) - Date.parse(last.from))}.` : `Nothing has gone wrong in the last ${days} days.`}
        </p>

        <section aria-label="Where the trouble is" className="mt-12 rounded-3xl border p-5 sm:p-8">
          <Wire brand={brand} services={services} state={state} ask={ask} report={report} patience={patience} />
        </section>

        {open.map((one) => {
          const late = one.next ? now - Date.parse(one.next) : 0;
          const told = [...(one.news ?? []), { at: one.from, text: "It began." }].toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at));
          return (
            <section key={one.from} aria-label={one.title} className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_18rem]">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-balance">{one.what}</h2>
                <ol className="mt-6">
                  {one.next && (
                    <li className="relative grid grid-cols-[5.5rem_minmax(0,1fr)] pb-6">
                      <span aria-hidden className="absolute top-2 -bottom-2 left-22 border-l-2 border-dotted border-foreground/30" />
                      <span aria-hidden className="absolute top-1.5 left-22 size-3 -translate-x-[5px] rounded-full border-2 border-foreground/50 bg-background" />
                      <time dateTime={one.next} className="text-sm leading-6 text-foreground/75">
                        {write(one.next)}
                      </time>
                      <p className="pl-6 text-foreground/75">{late > 0 ? `We promised word by now. We are ${long(late)} late, and sorry.` : `You hear from us again by then, even if nothing has changed. That is in ${long(-late)}.`}</p>
                    </li>
                  )}
                  {told.map(({ at, text }, i) => (
                    <li key={at} className="relative grid grid-cols-[5.5rem_minmax(0,1fr)] pb-6 last:pb-0">
                      {i < told.length - 1 && <span aria-hidden className="absolute top-2 -bottom-2 left-22 w-0.5 bg-foreground/15" />}
                      <span aria-hidden className={cn("absolute top-1.5 left-22 size-3 -translate-x-[5px] rounded-full ring-4 ring-background", i ? "bg-[color-mix(in_oklab,var(--foreground)_45%,var(--background))]" : "bg-foreground")} style={i === told.length - 1 ? { background: color[one.kind] } : undefined} />
                      <time dateTime={at} className="text-sm leading-6 text-foreground/75">
                        {write(at)}
                      </time>
                      <p className={cn("pl-6 text-pretty", i ? "text-foreground/75" : "font-medium")}>{text}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="self-start rounded-2xl bg-muted/60 p-5">
                <Follow incident={one} onFollow={onFollow} />
              </div>
            </section>
          );
        })}

        <StillUp heading={`The last ${days} days`} days={days} services={services} incidents={incidents} checked={checked} timeZone={timeZone} locale={locale} className="mt-20" />
      </div>
    </main>
  );
}
