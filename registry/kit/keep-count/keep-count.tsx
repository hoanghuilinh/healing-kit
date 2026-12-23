"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface KeepCountStat {
  value: number;
  label: string;
  /** One of them worth telling about. Its mark gets its own color. */
  tale?: { at: number; text: string };
}

export interface KeepCountProps extends Omit<React.ComponentProps<"section">, "children"> {
  heading?: React.ReactNode;
  /** Under the heading. Says by itself what a mark stands for. */
  caption?: React.ReactNode;
  stats: KeepCountStat[];
  /** What one mark stands for, the same in every row. Left out, it goes up once there are too many to draw. */
  each?: number;
  /** Height of a mark, in pixels. */
  size?: number;
  color?: string;
  locale?: string;
}

const luck = (seed: number) => ((Math.imul(seed + 1, 2654435761) >>> 9) % 1000) / 1000 - 0.5;

/** Some ways a hand writes five: four down, one across. */
const HANDS = Array.from({ length: 7 }, (_, hand) =>
  Array.from({ length: 5 }, (_, stroke) => {
    const off = (n: number, by: number) => luck(hand * 53 + stroke * 11 + n) * by;
    const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    if (stroke === 4) return `M${at(1.6 + off(1, 1.6), 17 + off(2, 4))}Q${at(13, 12 + off(3, 3))} ${at(26 + off(4, 2), 6.5 + off(5, 4))}`;
    const x = 5 + stroke * 5.6 + off(1, 1.6);
    return `M${at(x + off(2, 1.6), 2.5 + off(3, 2.4))}Q${at(x + off(4, 2.4), 12)} ${at(x + off(5, 1.6), 21.5 + off(6, 2.4))}`;
  }),
);
const hand = (group: number) => Math.floor((luck(group * 7) + 0.5) * HANDS.length);

function Row({ stat, each, id, color, locale }: { stat: KeepCountStat; each: number; id: string; color: string; locale: string }) {
  const { value, label, tale } = stat;
  const wall = React.useRef<HTMLDivElement>(null);
  const [seen, setSeen] = React.useState(false);
  /** The group someone is pointing at. */
  const [at, setAt] = React.useState<{ group: number; x: number; y: number }>();
  React.useEffect(() => {
    const eye = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      eye.disconnect();
    });
    eye.observe(wall.current!);
    return () => eye.disconnect();
  }, []);

  const marks = value / each;
  const groups = Math.ceil(marks / 5);
  const special = tale ? Math.ceil(tale.at / each) - 1 : -1;
  const written = React.useMemo(
    () =>
      Array.from({ length: groups }, (_, group) => {
        const own = Math.floor(special / 5) === group;
        const left = marks - group * 5;
        return (
          <svg
            key={group}
            data-group={group}
            viewBox="0 -3 30 30"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="h-[calc(var(--mark)*1.25)] w-[calc(var(--mark)*1.25)] opacity-[clamp(0.22,calc(var(--at,99999)-var(--i)+1),1)] motion-safe:[clip-path:inset(0_100%_0_0)] motion-safe:in-data-seen:animate-[keep-count_var(--beat)_linear_calc(var(--i)*var(--pace))_forwards] noscript:[clip-path:none]"
            style={{ "--i": group, rotate: `${Math.round(luck(group * 3) * 9)}deg`, translate: `0 ${Math.round(luck(group * 13) * 3)}px` } as React.CSSProperties}
          >
            {own || left < 5 ? (
              HANDS[hand(group)].slice(0, Math.ceil(left)).map((path, stroke) => {
                const mine = own && special % 5 === stroke;
                // What does not make a whole mark is as long as its share of one.
                return <path key={stroke} d={path} pathLength={1} strokeDasharray={left - stroke < 1 ? `${left - stroke} 2` : undefined} stroke={mine ? color : undefined} strokeWidth={mine ? 3 : undefined} />;
              })
            ) : (
              <use href={`#${id}${hand(group)}`} />
            )}
          </svg>
        );
      }),
    [groups, marks, special, id, color],
  );

  const point = (mark: Element | null | undefined) => {
    const group = mark?.closest("[data-group]");
    if (!group) return;
    const [box, spot] = [wall.current!, group].map((node) => node.getBoundingClientRect());
    setAt({ group: Number(group.getAttribute("data-group")), x: spot.x - box.x + spot.width * 0.45, y: spot.y - box.y });
  };
  const own = at?.group === Math.floor(special / 5) && tale;
  // A long count is written faster, but still takes longer than a short one.
  const time = 500 + 330 * Math.log2(groups + 1);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-2 border-t py-7 @3xl:grid-cols-[13rem_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr]">
      <dt className="row-start-2 text-base leading-snug text-pretty text-muted-foreground">{label}</dt>
      <dd className="row-start-1 text-5xl leading-none font-semibold tracking-[-0.04em]">{value.toLocaleString(locale)}</dd>
      <dd className="mt-2 min-w-0 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 @3xl:mt-0">
        <div
          ref={wall}
          aria-hidden
          data-seen={seen || undefined}
          className="relative -my-[calc(var(--mark)*0.125)] flex touch-pan-y flex-wrap"
          style={{ "--pace": `${time / groups}ms`, "--beat": `${Math.max(60, time / groups)}ms`, "--at": at?.group } as React.CSSProperties}
          onPointerMove={(event) => point(document.elementFromPoint(event.clientX, event.clientY))}
          onPointerDown={(event) => point(event.target as Element)}
          onPointerLeave={() => setAt(undefined)}
          onPointerCancel={() => setAt(undefined)}
        >
          {written}
          {at && (
            <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-full bg-foreground px-2 py-1 text-xs leading-none font-medium text-background tabular-nums" style={{ left: at.x, top: at.y }}>
              {(own ? tale.at : Math.min((at.group + 1) * 5 * each, value)).toLocaleString(locale)}
            </span>
          )}
        </div>
        {tale && (
          <p className="mt-3 flex w-fit gap-2 text-sm text-muted-foreground" onPointerEnter={(event) => event.pointerType === "mouse" && point(wall.current!.querySelector(`[data-group="${Math.floor(special / 5)}"]`))} onPointerLeave={() => setAt(undefined)}>
            <svg aria-hidden viewBox="0 0 8 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" className="h-5 shrink-0">
              <path d="M4.6 4Q3.4 12 4 20" />
            </svg>
            {tale.text}
          </p>
        )}
      </dd>
    </div>
  );
}

/** Numbers for people who want to see it. Every one of them is a mark on the wall, and you can count along. */
export function KeepCount({ heading, caption, stats, each, size = 22, color = "#e4572e", locale = "en", className, style, ...props }: KeepCountProps) {
  const id = React.useId();
  const most = Math.max(...stats.map((stat) => stat.value));
  const one = each ?? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 1e4, 1e5, 1e6].find((many) => most / many <= 2000) ?? 1e7;
  return (
    <section aria-labelledby={heading ? `${id}title` : undefined} className={cn("@container w-full text-foreground", className)} style={{ "--size": `${size}px`, ...style } as React.CSSProperties} {...props}>
      <style href="keep-count" precedence="default">{`@keyframes keep-count { from { clip-path: polygon(-5% 0, 0 0, -20% 100%, -5% 100%) } to { clip-path: polygon(-5% 0, 125% 0, 105% 100%, -5% 100%) } }`}</style>
      <svg aria-hidden className="absolute size-0">
        {HANDS.map((strokes, i) => (
          <path key={i} id={`${id}${i}`} d={strokes.join("")} />
        ))}
      </svg>
      {heading && (
        <h2 id={`${id}title`} className="text-3xl leading-tight font-semibold tracking-tight text-balance @3xl:text-4xl">
          {heading}
        </h2>
      )}
      <p className="mt-2 text-base text-muted-foreground">{caption ?? `Every mark is ${one === 1 ? "one" : one.toLocaleString(locale)}.`}</p>
      <dl className="mt-8 border-b [--mark:calc(var(--size)*0.8)] @3xl:[--mark:var(--size)]">
        {stats.map((stat) => (
          <Row key={stat.label} stat={stat} each={one} id={id} color={color} locale={locale} />
        ))}
      </dl>
    </section>
  );
}
