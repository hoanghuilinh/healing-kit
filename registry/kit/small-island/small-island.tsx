"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface IslandActivity {
  id: string;
  icon: React.ReactNode;
  /** What is going on, in a few words. */
  title: string;
  /** The part that keeps changing, such as the time left. */
  value?: string;
  /** 0 to 1 draws a ring around the icon. */
  progress?: number;
  /** A second line, once it is open. */
  note?: React.ReactNode;
  /** Buttons, once it is open. */
  actions?: { label: string; icon?: React.ReactNode; onClick: () => void }[];
  /** Color of the icon and its ring. */
  color?: string;
}

export interface SmallIslandProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Everything that is going on right now. An empty list hides the island. */
  activities: IslandActivity[];
  /** Milliseconds from one shape to the next. */
  duration?: number;
  /** 0 glides into place, 1 wobbles. */
  bounce?: number;
  /** Milliseconds something new keeps its name showing before the island gets small. */
  linger?: number;
}

/** A spring, written as a CSS easing. */
const spring = (bounce: number) => {
  const damp = 1 - Math.min(1, Math.max(0, bounce)) * 0.62;
  const speed = 6.2 / damp;
  const swing = speed * Math.sqrt(Math.max(0.0001, 1 - damp * damp));
  const at = (t: number) => 1 - Math.exp(-damp * speed * t) * (Math.cos(swing * t) + ((damp * speed) / swing) * Math.sin(swing * t));
  return `linear(${Array.from({ length: 41 }, (_, i) => (i === 40 ? 1 : at(i / 40).toFixed(4))).join(", ")})`;
};

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/80";
const [HIGH, GAP] = [44, 10];

/** One small island at the top of the screen for whatever is still going on. It changes shape to fit, splits when there are two things, and opens when you tap it. */
export function SmallIsland({ ref, activities, duration = 550, bounce = 0.35, linger = 2600, className, style, ...props }: SmallIslandProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const goo = React.useId();
  const [front, setFront] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [named, setNamed] = React.useState(false);
  const [near, setNear] = React.useState(false);

  // Whatever is new comes to the front and says its name.
  const ids = activities.map((one) => one.id).join("\n");
  const [known, setKnown] = React.useState("");
  if (ids !== known) {
    const before = known.split("\n");
    const fresh = activities.filter((one) => !before.includes(one.id)).at(-1);
    setKnown(ids);
    if (fresh) setFront(fresh.id);
    if (fresh) setNamed(true);
    if (!activities.some((one) => one.id === front)) setOpen(false);
  }
  const at = Math.max(0, activities.findIndex((one) => one.id === front));
  const main = activities[at] as IslandActivity | undefined;
  const rest = activities.length - 1;
  const next = rest > 0 ? activities[(at + 1) % activities.length] : undefined;
  const shape = !main ? "none" : open ? "open" : named || near ? "long" : "short";
  const split = Boolean(next) && !open;

  React.useEffect(() => {
    if (!named) return;
    const timer = setTimeout(() => setNamed(false), linger);
    return () => clearTimeout(timer);
  }, [named, front, linger]);

  // The outline glides, so it has to know how big the next shape is.
  React.useLayoutEffect(() => {
    const node = root.current!;
    const layer = node.querySelector<HTMLElement>("[data-on]");
    const fit = () => {
      node.style.setProperty("--w", `${layer?.offsetWidth ?? HIGH}px`);
      node.style.setProperty("--h", `${layer?.offsetHeight ?? HIGH}px`);
    };
    fit();
    if (!layer) return;
    const watch = new ResizeObserver(fit);
    watch.observe(layer);
    return () => watch.disconnect();
  }, [shape, main?.id]);

  const close = React.useCallback((back = false) => {
    setOpen(false);
    if (back) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-pill]")?.focus());
  }, []);
  // An action may end the thing it belongs to, and take the focused button with it.
  const act = (run: () => void) => {
    run();
    requestAnimationFrame(() => document.activeElement === document.body && root.current?.querySelector<HTMLElement>("[data-pill]")?.focus());
  };
  React.useEffect(() => {
    if (!open) return;
    root.current!.querySelector<HTMLElement>("[data-less]")?.focus({ preventScroll: true });
    const away = (event: PointerEvent) => !root.current?.contains(event.target as Node) && close();
    const leave = (event: KeyboardEvent) => event.key === "Escape" && close(true);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", leave);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", leave);
    };
  }, [open, close]);

  const ring = (one: IslandActivity, size: number) => (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size, color: one.color }}>
      {one.progress !== undefined && (
        <svg aria-hidden viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
          <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="3" className="opacity-25" />
          <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1 2" strokeDashoffset={1 - Math.min(1, Math.max(0, one.progress))} className="transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none" />
        </svg>
      )}
      <span className="grid size-[56%] place-items-center [&>svg]:size-full">{one.icon}</span>
    </span>
  );
  const glide = "[transition-duration:var(--time)] [transition-timing-function:var(--spring)] motion-reduce:transition-none";
  const layer = (key: string) => ({
    "data-on": shape === key ? "" : undefined,
    inert: shape !== key,
    className: cn("absolute top-0 left-1/2 w-max -translate-x-1/2 transition-[opacity,filter,scale] motion-reduce:transition-none", shape === key ? "scale-100 opacity-100 delay-75 duration-300 starting:scale-90 starting:opacity-0 starting:blur-sm" : "scale-90 opacity-0 blur-sm duration-150"),
  });
  const black = "bg-neutral-950 dark:bg-neutral-800";

  return (
    <div
      ref={root}
      data-shape={shape}
      className={cn("fixed top-3 left-1/2 z-50 size-0 text-white", className)}
      style={{ "--time": `${duration}ms`, "--spring": spring(bounce), ...style } as React.CSSProperties}
      {...props}
    >
      <p role="status" className="sr-only">
        {main?.title}
      </p>
      <svg aria-hidden className="absolute size-0">
        <filter id={goo} x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="4.5" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11" />
        </filter>
      </svg>

      <div className={cn("absolute transition-[translate]", glide)} style={{ translate: split ? `${-(HIGH + GAP) / 2}px` : "0px" }}>
        {/* The outlines alone go through the filter, so they pull apart like two drops and the words stay sharp. */}
        <div aria-hidden style={{ filter: `url(#${goo}) drop-shadow(0 6px 16px rgb(0 0 0 / .22))` }}>
          <div
            className={cn("absolute top-0 left-0 -translate-x-1/2 transition-[width,height,opacity,scale,border-radius]", black, glide, shape === "none" && "scale-0 opacity-0")}
            style={{ width: "var(--w)", height: "var(--h)", borderRadius: open ? 30 : HIGH / 2 }}
          />
          <div className={cn("absolute top-0 rounded-full transition-[left,scale,opacity]", black, glide, !split && "scale-50")} style={{ width: HIGH, height: HIGH, left: split ? `calc(var(--w) / 2 + ${GAP}px)` : `calc(var(--w) / 2 - ${HIGH}px)` }} />
        </div>

        <div
          className={cn("absolute top-0 left-0 -translate-x-1/2 overflow-hidden transition-[width,height,border-radius]", glide)}
          style={{ width: "var(--w)", height: "var(--h)", borderRadius: open ? 30 : HIGH / 2 }}
          onPointerEnter={(event) => setNear(event.pointerType === "mouse")}
          onPointerLeave={() => setNear(false)}
        >
          {main && (
            <React.Fragment key={main.id}>
              <button
                type="button"
                data-pill=""
                aria-expanded={open}
                inert={open}
                onClick={() => setOpen(true)}
                className={cn("absolute inset-0 rounded-[inherit]", focus, "focus-visible:ring-inset")}
              >
                <span className="sr-only">
                  {main.title} {main.value}
                </span>
              </button>
              {(["short", "long"] as const).map((key) => (
                <div key={key} aria-hidden {...layer(key)} style={{ pointerEvents: "none" }}>
                  <div className="flex items-center gap-2.5 pr-4 pl-1.5 text-sm font-medium" style={{ height: HIGH }}>
                    {ring(main, 32)}
                    {(key === "long" || !main.value) && <span className="max-w-[52vw] truncate">{main.title}</span>}
                    {main.value && <span className={cn("tabular-nums", key === "long" && "text-white/65")}>{main.value}</span>}
                  </div>
                </div>
              ))}
              <div {...layer("open")}>
                <div className="w-[min(22rem,100vw-1.5rem)] p-3.5">
                  <button type="button" data-less="" aria-expanded={open} onClick={() => close(true)} className={cn("flex w-full items-center gap-3.5 rounded-2xl p-1 text-left", focus)}>
                    {ring(main, 52)}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold">{main.title}</span>
                      {main.note && <span className="block text-sm text-white/70">{main.note}</span>}
                    </span>{" "}
                    {main.value && <span className="text-2xl font-semibold tracking-tight">{main.value}</span>}
                  </button>
                  {main.actions?.length ? (
                    <div className="mt-3.5 flex gap-2">
                      {main.actions.map(({ label, icon, onClick }, i) => (
                        <button key={i} type="button" onClick={() => act(onClick)} className={cn("flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/12 px-3 text-sm font-medium hover:bg-white/20", focus)}>
                          {icon}
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </React.Fragment>
          )}
        </div>

        <button
          type="button"
          inert={!split}
          onClick={() => {
            setFront(next!.id);
            setNamed(true);
          }}
          className={cn("absolute top-0 grid place-items-center rounded-full transition-[left,scale,opacity]", glide, focus, !split && "scale-50 opacity-0")}
          style={{ width: HIGH, height: HIGH, left: split ? `calc(var(--w) / 2 + ${GAP}px)` : `calc(var(--w) / 2 - ${HIGH}px)` }}
        >
          {next && (
            <React.Fragment key={next.id}>
              {ring(next, 32)}
              <span className="sr-only">
                Bring forward: {next.title}
                {rest > 1 && `, and ${rest - 1} more`}
              </span>
            </React.Fragment>
          )}
        </button>
      </div>
    </div>
  );
}
