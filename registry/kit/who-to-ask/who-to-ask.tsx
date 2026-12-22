"use client";

import * as React from "react";
import { Combobox } from "@base-ui/react/combobox";
import { MagnifierIcon } from "@healing-icons/react";
import { UsersIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface WhoPerson {
  id: string;
  name: string;
  role: string;
  /** The `id` of the person they report to. The one at the top has none. */
  boss?: string;
  /** What to come to them for. The search looks in here too. */
  about?: string;
  /** Where to reach them, such as "mailto:ines@example.com". */
  href?: string;
  photo?: string;
}

export interface WhoToAskProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  people: WhoPerson[];
  /** The person in the middle. */
  who?: string;
  defaultWho?: string;
  onWhoChange?: (id: string) => void;
  placeholder?: string;
  /** Stands before what somebody can help with. */
  ask?: string;
}

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  o: number;
}

// One color for each branch, so you can tell where somebody belongs from anywhere on the chart.
const colors = ["#0b7a72", "#b2481c", "#3f5fc0", "#8a5d00", "#9c3f87", "#54714a", "#5f5c58"];
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const gap = 12;

function Face({ person, color }: { person: WhoPerson; color?: string }) {
  return person.photo ? (
    <img src={person.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white", !color && "bg-foreground text-background")} style={{ backgroundColor: color }}>
      {person.name.split(" ").map((one) => one[0]).join("").slice(0, 2)}
    </span>
  );
}

/** An org chart with somebody in the middle: the people above, the people next to them, the team below. Pick anyone and they move to the middle, or ask it who to go to. */
export function WhoToAsk({ ref, people, who, defaultWho, onWhoChange, placeholder = "Who do I ask about…", ask = "Ask about", className, ...props }: WhoToAskProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const board = React.useRef<HTMLDivElement>(null);
  const spots = React.useRef(new Map<string, Spot>());
  const placed = React.useRef("");
  const byHand = React.useRef(false);
  const [own, setOwn] = React.useState(defaultWho ?? people.find((one) => !one.boss)?.id ?? people[0].id);
  const [width, setWidth] = React.useState(0);
  const [query, setQuery] = React.useState("");
  const me = who ?? own;
  const [last, setLast] = React.useState(me);
  const [leaving, setLeaving] = React.useState<string[]>([]);

  const chart = React.useMemo(() => {
    const byId = new Map(people.map((one) => [one.id, one]));
    const team = new Map<string, WhoPerson[]>();
    for (const one of people) if (one.boss) team.set(one.boss, [...(team.get(one.boss) ?? []), one]);
    const above = (id: string) => {
      const line: WhoPerson[] = [];
      for (let up = byId.get(byId.get(id)?.boss ?? ""); up && !line.includes(up); up = byId.get(up.boss ?? "")) line.unshift(up);
      return line;
    };
    const top = people.filter((one) => !one.boss).flatMap((one) => (team.get(one.id) ?? []).map((under) => under.id));
    const color = (id: string) => {
      const at = top.indexOf([...above(id).map((one) => one.id), id].find((one) => top.includes(one)) ?? "");
      return at < 0 ? undefined : colors[at % colors.length];
    };
    const count = (id: string): number => (team.get(id) ?? []).reduce((sum, one) => sum + 1 + count(one.id), 0);
    return { byId, team, above, color, count };
  }, [people]);

  /** Who stands where, for somebody in the middle and a board this wide. */
  const lay = React.useCallback(
    (id: string, wide: number) => {
      const plan = new Map<string, Spot>();
      const person = chart.byId.get(id)!;
      const mid = wide / 2;
      let y = 0;
      const line = chart.above(id);
      const small = Math.min(wide, 232);
      for (const one of line) {
        plan.set(one.id, { x: mid - small / 2, y, w: small, h: 56, o: 1 });
        y += 56 + 22;
      }
      const [w, h] = [Math.min(wide, 340), person.about ? 120 : person.href ? 116 : 64];
      plan.set(id, { x: mid - w / 2, y, w, h, o: 1 });
      const beside = person.boss ? (chart.team.get(person.boss) ?? []) : [];
      const at = beside.indexOf(person);
      const side = 164;
      const each = wide < 640 ? 0 : Math.floor((mid - w / 2 - 12) / (side + gap));
      const [before, after] = [beside.slice(Math.max(0, at - each), Math.max(0, at)), beside.slice(at + 1, at + 1 + each)];
      before.forEach((one, i) => plan.set(one.id, { x: mid - w / 2 - 24 - (before.length - i) * side - (before.length - i - 1) * gap, y: y + h / 2 - 28, w: side, h: 56, o: 1 }));
      after.forEach((one, i) => plan.set(one.id, { x: mid + w / 2 + 24 + i * (side + gap), y: y + h / 2 - 28, w: side, h: 56, o: 1 }));
      y += h;
      const team = chart.team.get(id) ?? [];
      if (team.length) {
        const most = Math.max(1, Math.floor((wide - 32 + gap) / (190 + gap)));
        // No row with one person left over, if the others can move up a little.
        const across = Math.ceil(team.length / Math.ceil(team.length / most));
        const cell = Math.min(most > 1 ? 224 : wide, (wide - 32 - (across - 1) * gap) / across);
        const tray = across * cell + (across - 1) * gap + 32;
        const rows = Math.ceil(team.length / across);
        plan.set("line", { x: mid - 0.5, y: 28, w: 1, h: y, o: 1 });
        y += 28;
        plan.set("tray", { x: mid - tray / 2, y, w: tray, h: rows * 60 + (rows - 1) * gap + 32, o: 1 });
        team.forEach((one, i) => {
          const row = Math.floor(i / across);
          const inRow = Math.min(across, team.length - row * across);
          plan.set(one.id, { x: mid - (inRow * cell + (inRow - 1) * gap) / 2 + (i % across) * (cell + gap), y: y + 16 + row * (60 + gap), w: cell, h: 60, o: 1 });
        });
        y += rows * 60 + (rows - 1) * gap + 32;
      } else if (line.length) plan.set("line", { x: mid - 0.5, y: 28, w: 1, h: y - 60, o: 1 });
      return { plan, high: y, line, team, beside: [...before, ...after] };
    },
    [chart],
  );
  const now = React.useMemo(() => lay(me, width || 900), [lay, me, width]);

  // Whoever is not on the new board fades out where they stood.
  if (last !== me) {
    setLast(me);
    setLeaving([...lay(last, width || 900).plan.keys()].filter((id) => !now.plan.has(id)));
  }

  React.useEffect(() => {
    const watch = new ResizeObserver(([entry]) => entry.contentRect.width && setWidth(Math.round(entry.contentRect.width)));
    watch.observe(board.current!);
    return () => watch.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    if (!width) return;
    const box = board.current!;
    const nodes = [...box.querySelectorAll<HTMLElement>("[data-spot]")];
    const was = new Map(spots.current);
    const tall = was.size ? box.offsetHeight : now.high;
    const still = placed.current === me || !was.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    placed.current = me;
    const draw = (part: number) => {
      const eased = 1 - (1 - part) ** 4;
      const mix = (a: number, b: number) => a + (b - a) * eased;
      for (const node of nodes) {
        const id = node.dataset.spot!;
        const [to, from] = [now.plan.get(id), was.get(id)];
        const [a, b] = [from ?? { ...to!, y: to!.y + 18, o: 0 }, to ?? { ...from!, o: 0 }];
        if (!a || !b) continue;
        // Out first, then in, so the two never read through each other.
        const o = to && from ? mix(a.o, 1) : to ? Math.max(0, (part - 0.3) / 0.7) : from!.o * Math.max(0, 1 - part / 0.35);
        const spot = { x: mix(a.x, b.x), y: mix(a.y, b.y), w: mix(a.w, b.w), h: mix(a.h, b.h), o };
        spots.current.set(id, spot);
        Object.assign(node.style, { translate: `${spot.x.toFixed(2)}px ${spot.y.toFixed(2)}px`, width: `${spot.w.toFixed(2)}px`, height: `${spot.h.toFixed(2)}px`, opacity: o.toFixed(3) });
      }
      box.style.height = `${mix(tall, now.high)}px`;
    };
    const done = () => {
      for (const id of spots.current.keys()) if (!now.plan.has(id)) spots.current.delete(id);
      setLeaving([]);
    };
    let frame = 0;
    if (still) {
      draw(1);
      frame = requestAnimationFrame(done);
    } else {
      const start = performance.now();
      draw(0);
      const step = (time: number) => {
        const part = Math.min(1, Math.max(0, time - start) / 620);
        draw(part);
        if (part < 1) frame = requestAnimationFrame(step);
        else done();
      };
      frame = requestAnimationFrame(step);
    }
    if (byHand.current) box.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true });
    byHand.current = false;
    return () => cancelAnimationFrame(frame);
  }, [now, me, width]);

  const go = (id: string | undefined, focus = true) => {
    if (!id || id === me) return;
    byHand.current = focus;
    setOwn(id);
    onWhoChange?.(id);
  };
  const press = (event: React.KeyboardEvent) => {
    if (!(event.target as Element).matches("[data-spot] > button")) return;
    const person = chart.byId.get(me)!;
    const beside = chart.team.get(person.boss ?? "") ?? [];
    const at = beside.indexOf(person);
    const next = { ArrowUp: person.boss, ArrowDown: chart.team.get(me)?.[0]?.id, ArrowLeft: beside[at - 1]?.id, ArrowRight: beside[at + 1]?.id };
    if (!(event.key in next)) return;
    event.preventDefault();
    go(next[event.key as keyof typeof next]);
  };

  const wanted = plain(query.trim()).split(/\s+/).filter(Boolean);
  // A name first, then a job, then what somebody knows about.
  const rank = (one: WhoPerson) => {
    const [name, role, about] = [one.name, one.role, one.about ?? ""].map(plain);
    if (wanted.every((word) => ` ${name}`.includes(` ${word}`))) return 0;
    if (wanted.every((word) => ` ${role} ${name}`.includes(` ${word}`))) return 1;
    return wanted.every((word) => ` ${about} ${role} ${name}`.includes(` ${word}`)) ? 2 : 9;
  };
  const found = wanted.length ? people.filter((one) => rank(one) < 9).sort((a, b) => rank(a) - rank(b)) : people;

  const kinds = new Map<string, "above" | "me" | "beside" | "team">([...now.line.map((one) => [one.id, "above"] as const), [me, "me"], ...now.team.map((one) => [one.id, "team"] as const), ...now.beside.map((one) => [one.id, "beside"] as const)]);
  const shown = [...kinds.keys(), ...leaving.filter((id) => !kinds.has(id) && chart.byId.has(id))];

  return (
    <div ref={root} className={cn("w-full", className)} {...props}>
      <Combobox.Root items={people} filteredItems={found} autoHighlight value={null} itemToStringLabel={(one: WhoPerson) => one.name} inputValue={query} onInputValueChange={setQuery} onOpenChange={(open) => !open && setQuery("")} onValueChange={(one: WhoPerson | null) => one && go(one.id, false)}>
        <Combobox.InputGroup className="mx-auto mb-8 flex h-12 w-full max-w-sm items-center gap-3 rounded-full border bg-background px-4.5 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
          <MagnifierIcon size={18} className="shrink-0 text-muted-foreground" />
          <Combobox.Input aria-label={placeholder.replace("…", "")} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={8} className="z-50 outline-none">
            <Combobox.Popup className="max-h-[min(22rem,var(--available-height))] w-(--anchor-width) min-w-72 origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
              <Combobox.Empty className="px-4 text-sm text-muted-foreground not-empty:py-5">Nobody knows about that yet.</Combobox.Empty>
              <Combobox.List className="p-1.5 empty:hidden">
                {(one: WhoPerson) => (
                  <Combobox.Item key={one.id} value={one} className="flex min-h-12 cursor-default items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground">
                    <Face person={one} color={chart.color(one.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{one.name}</span>
                      <span className="block truncate text-muted-foreground">{wanted.length && rank(one) === 2 ? one.about : one.role}</span>
                    </span>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>

      <div ref={board} role="group" aria-label="Org chart" onKeyDown={press} className={cn("relative min-h-96", !width && "invisible")}>
        {(now.plan.has("line") || leaving.includes("line")) && <span aria-hidden data-spot="line" className="absolute top-0 left-0 bg-border" />}
        {(now.plan.has("tray") || leaving.includes("tray")) && <span aria-hidden data-spot="tray" className="absolute top-0 left-0 rounded-3xl bg-muted" />}
        {shown.map((id) => {
          const one = chart.byId.get(id)!;
          const kind = kinds.get(id);
          const [under, first] = [chart.count(id), one.name.split(" ")[0]];
          return (
            <div
              key={id}
              data-spot={id}
              inert={!kind}
              className={cn(
                "absolute top-0 left-0 overflow-hidden rounded-2xl border transition-[background-color,border-color,box-shadow] duration-300 has-[>button:focus-visible]:ring-3 has-[>button:focus-visible]:ring-ring/50",
                kind === "me" ? "z-10 border-foreground/20 bg-card text-card-foreground shadow-xl" : kind === "beside" ? "border-transparent bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground" : "bg-card text-card-foreground hover:border-foreground/30",
              )}
            >
              <button type="button" aria-current={kind === "me" || undefined} onClick={() => go(id)} className={cn("flex w-full items-center gap-3 px-3 text-left outline-none", kind === "me" ? "h-16" : "h-full")}>
                <Face person={one} color={chart.color(id)} />
                <span className="min-w-0 flex-1 text-sm leading-tight">
                  <span className={cn("block truncate font-medium", kind === "me" && "text-base")}>{one.name}</span>{" "}
                  <span className="block truncate text-muted-foreground">{one.role}</span>
                </span>
                {under > 0 && kind !== "beside" && (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
                    <UsersIcon size={14} />
                    {under}
                    <span className="sr-only"> {under === 1 ? "person" : "people"} in the team</span>
                  </span>
                )}
              </button>
              {kind === "me" && (one.about || one.href) && (
                <div className="flex w-full items-end justify-between gap-4 px-4 text-sm transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
                  {one.about && (
                    <p className="line-clamp-2 min-h-10 leading-snug text-pretty">
                      <span className="text-muted-foreground">{ask}</span> {one.about}
                    </p>
                  )}
                  {one.href && (
                    <a href={one.href} className="shrink-0 rounded-full bg-primary px-3.5 py-2 font-medium text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50">
                      Write<span className="sr-only"> to {first}</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
