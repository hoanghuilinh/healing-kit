"use client";

import * as React from "react";
import { ChevronDownIcon, MenuIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LowTideLink {
  label: string;
  /** "#id" follows that part of the page, and the small bar names it while you read it. */
  href: string;
}

export interface LowTideProps extends Omit<React.ComponentProps<"header">, "children"> {
  /** Your logo or name, usually a link home. */
  brand: React.ReactNode;
  links: LowTideLink[];
  /** Sits at the end of the wide bar, such as a button. */
  children?: React.ReactNode;
  /** Pixels to scroll before the bar gets small. */
  after?: number;
  /** Widest the bar gets, in pixels. */
  width?: number;
  /** Milliseconds from wide to small. */
  duration?: number;
}

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
type Shape = "wide" | "small" | "open";

/** A site header that pulls back to a small pill while you read down, tells you where you are, and comes back when you scroll up. */
export function LowTide({ ref, brand, links, children, after = 140, width = 1080, duration = 480, className, style, ...props }: LowTideProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [shape, setShape] = React.useState<Shape>("wide");
  const [at, setAt] = React.useState(-1);
  const [sizes, setSizes] = React.useState<Record<Shape, [number, number]> | null>(null);
  const now = React.useRef<Shape>("wide");
  const id = React.useId();
  const go = React.useCallback((next: Shape) => {
    now.current = next;
    setShape(next);
  }, []);

  // The bar glides between three layouts, so it has to know how big each of them is.
  React.useEffect(() => {
    const layers = Array.from(root.current!.querySelectorAll<HTMLElement>("[data-layer]"));
    const watch = new ResizeObserver(() => setSizes(Object.fromEntries(layers.map((node) => [node.dataset.layer, [node.offsetWidth, node.offsetHeight]])) as Record<Shape, [number, number]>));
    layers.forEach((node) => watch.observe(node));
    return () => watch.disconnect();
  }, []);

  const hrefs = JSON.stringify(links.map((link) => link.href));
  React.useEffect(() => {
    let [last, turn, frame] = [window.scrollY, window.scrollY, 0];
    const parts = (JSON.parse(hrefs) as string[]).map((href) => (href.startsWith("#") && href.length > 1 ? document.getElementById(decodeURIComponent(href.slice(1))) : null));
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const whole = document.documentElement.scrollHeight - window.innerHeight;
      root.current?.style.setProperty("--read", String(whole > 0 ? Math.min(1, Math.max(0, y / whole)) : 0));
      let current = -1;
      parts.forEach((part, i) => part && part.getBoundingClientRect().top < window.innerHeight * 0.4 && (current = i));
      setAt(current);
      // `turn` is where the direction last changed. A nudge is not a decision.
      if ((y > last && turn > last) || (y < last && turn < last)) turn = last;
      last = y;
      if (now.current === "open") {
        if (Math.abs(y - turn) > 160) go(y > after ? "small" : "wide");
      } else if (y <= after || y < turn - 70) go("wide");
      else if (y > turn + 20 && !root.current?.querySelector("[data-layer=wide] :focus-visible")) go("small");
    };
    const scrolled = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", scrolled);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", scrolled);
    };
  }, [hrefs, after, go]);

  React.useEffect(() => {
    if (shape !== "open") return;
    const list = root.current!.querySelector("[data-layer=open] nav")!;
    (list.querySelector<HTMLElement>("[aria-current]") ?? list.querySelector("a"))?.focus({ preventScroll: true });
    const away = (event: PointerEvent) => !root.current?.contains(event.target as Node) && go(window.scrollY > after ? "small" : "wide");
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [shape, after, go]);

  const close = (focusBar: boolean) => {
    go(window.scrollY > after ? "small" : "wide");
    if (focusBar) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-layer=${now.current}] [data-menu]`)?.focus());
  };
  const layer = (key: Shape, extra: string) => ({
    "data-layer": key,
    inert: shape !== key,
    className: cn("absolute top-0 left-1/2 -translate-x-1/2 transition-[opacity,filter] motion-reduce:transition-none", shape === key ? "opacity-100 duration-300 delay-100" : "opacity-0 blur-xs duration-150", extra),
  });
  const box = sizes?.[shape];

  return (
    <header
      ref={root}
      data-shape={shape}
      onKeyDown={(event) => event.key === "Escape" && shape === "open" && close(true)}
      className={cn("pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center text-foreground", className)}
      style={{ "--glide": `${duration}ms`, ...style } as React.CSSProperties}
      {...props}
    >
      <div
        className={cn(
          "pointer-events-auto relative overflow-hidden border bg-popover/90 shadow-lg shadow-black/5 backdrop-blur-xl transition-[width,height,border-radius] duration-(--glide) ease-[cubic-bezier(0.3,1.25,0.4,1)] motion-reduce:transition-none",
          shape === "open" ? "rounded-[1.75rem]" : "rounded-[2rem]",
        )}
        // Before the first measurement it is simply the wide bar.
        style={box ? { width: box[0] + 2, height: box[1] + 2 } : { width: `min(100vw - 1.5rem, ${width}px)`, height: 66 }}
      >
        <div {...layer("wide", "flex h-16 items-center gap-2 pr-2.5 pl-5")} style={{ width: `min(100vw - 1.5rem - 2px, ${width}px)` }}>
          <div className="mr-auto shrink-0">{brand}</div>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex">
              {links.map((link, i) => (
                <li key={link.href}>
                  <a href={link.href} aria-current={i === at ? "location" : undefined} className={cn("flex h-11 items-center rounded-full px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground aria-[current]:text-foreground", focus)}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {children}
          <button type="button" data-menu="" aria-label="Menu" aria-expanded={shape === "open"} aria-controls={`${id}list`} onClick={() => go("open")} className={cn("grid size-11 place-items-center rounded-full hover:bg-accent md:hidden", focus)}>
            <MenuIcon size={21} />
          </button>
        </div>

        <div {...layer("small", "w-max")}>
          <button type="button" data-menu="" aria-expanded={shape === "open"} aria-controls={`${id}list`} onClick={() => go("open")} className={cn("flex h-12 items-center gap-3 rounded-full pr-4 pl-3 text-sm font-medium hover:bg-accent", focus)}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-6 -rotate-90">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" className="opacity-15" />
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1.001" style={{ strokeDashoffset: "calc(1 - var(--read, 0))" }} />
            </svg>
            <span className="max-w-[60vw] truncate">
              <span className="sr-only">You are at </span>
              {links[at]?.label ?? "The beginning"}
            </span>
            <ChevronDownIcon size={16} className="text-muted-foreground" />
          </button>
        </div>

        <div {...layer("open", "w-[min(21rem,100vw-1.5rem-2px)] p-2")}>
          <div className="flex items-center justify-between pl-3.5">
            {brand}
            <button type="button" aria-label="Close the menu" onClick={() => close(true)} className={cn("grid size-11 place-items-center rounded-full hover:bg-accent", focus)}>
              <XmarkIcon size={20} />
            </button>
          </div>
          <nav aria-label="Parts of this page" id={`${id}list`} className="mt-1">
            <ul>
              {links.map((link, i) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={i === at ? "location" : undefined}
                    onClick={() => close(false)}
                    className={cn("flex min-h-12 items-center rounded-2xl px-3.5 text-lg font-medium text-muted-foreground hover:bg-accent hover:text-foreground aria-[current]:bg-accent aria-[current]:text-foreground", focus)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
