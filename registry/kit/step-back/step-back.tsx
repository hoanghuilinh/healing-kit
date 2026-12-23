"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StepBackPicture {
  src: string;
  /** What is in it. */
  alt: string;
  /** On the label, once you walk up to it. */
  title: string;
  /** The small line on the label, such as what it is made of. */
  note?: string;
  /** Width divided by height. */
  ratio?: number;
  /** How big it hangs next to the others. */
  size?: number;
  /** Color of its frame. */
  frame?: string;
}

export interface StepBackProps extends React.ComponentProps<"section"> {
  /** The first one is where you stand at the start. The others hang around it by themselves. */
  pictures: StepBackPicture[];
  /** Shown over the first picture, until you move. */
  opening?: React.ReactNode;
  /** Written on the wall, next to the pictures. */
  children?: React.ReactNode;
  /** How much the first picture is darkened behind those words, from 0 to 1. */
  shade?: number;
  /** Scroll distance until you see the whole wall, in screens. */
  length?: number;
  /** A white border between the picture and its frame. */
  mat?: boolean;
  /** A floor and a bench, for a sense of size. */
  room?: boolean;
}

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** What you see of the wall: the middle of it, and how much of it from left to right. */
interface View {
  x: number;
  y: number;
  w: number;
}

/** Pictures are laid out this much larger and then made smaller, so the frames stay exact when you come close. */
const FINE = 4;
const FRAME = 0.045;
const MAT = 0.13;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** Hangs the pictures close around the first one, always where the wall stays nearest to the shape it should have. */
function hang(pictures: StepBackPicture[], border: number, shape: number) {
  const gap = 0.17;
  const spots: Spot[] = [];
  for (const { ratio = 1, size = spots.length ? 1 : 1.75 } of pictures) {
    const [w, h] = [size * Math.sqrt(ratio) + border * 2, size / Math.sqrt(ratio) + border * 2];
    let best: Spot = { x: -w / 2, y: -h / 2, w, h };
    let least = spots.length ? Infinity : 0;
    // Beside something, over or under something, or in line with an edge or a middle.
    const xs = spots.flatMap((one) => [one.x - gap - w, one.x + one.w + gap, one.x, one.x + one.w - w, one.x + (one.w - w) / 2]);
    const ys = spots.flatMap((one) => [one.y - gap - h, one.y + one.h + gap, one.y, one.y + one.h - h, one.y + (one.h - h) / 2]);
    for (const x of xs) {
      for (const y of ys) {
        const tight = spots.some((one) => x < one.x + one.w + gap - 1e-6 && one.x < x + w + gap - 1e-6 && y < one.y + one.h + gap - 1e-6 && one.y < y + h + gap - 1e-6);
        if (tight) continue;
        const { width, height } = around([...spots, { x, y, w, h }]);
        const cost = Math.max(width / shape, height) + (width / shape + height) * 0.35 + Math.hypot((x + w / 2) / shape, y + h / 2) * 0.55;
        if (cost < least - 1e-6) [best, least] = [{ x, y, w, h }, cost];
      }
    }
    spots.push(best);
  }
  const { left, top, width, height } = around(spots);
  return { width, height, spots: spots.map((one) => ({ x: (one.x - left) / width, y: (one.y - top) / height, w: one.w / width, h: one.h / height })) };
}
function around(spots: Spot[]) {
  const [left, top] = [Math.min(...spots.map((one) => one.x)), Math.min(...spots.map((one) => one.y))];
  return { left, top, width: Math.max(...spots.map((one) => one.x + one.w)) - left, height: Math.max(...spots.map((one) => one.y + one.h)) - top };
}

/** Where something is on the wall, wherever the camera happens to be. */
function spot(node: HTMLElement, wall: HTMLElement): Spot {
  const [box, whole] = [node.getBoundingClientRect(), wall.getBoundingClientRect()];
  const scale = whole.width / wall.offsetWidth;
  return { x: (box.left - whole.left) / scale, y: (box.top - whole.top) / scale, w: box.width / scale, h: box.height / scale };
}
const part = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`[data-part=${name}]`)!;
const shots = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>("[data-shot]")];
const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

/** You start with your nose to a picture. Scroll to step back and see the wall it hangs on, then press any picture to walk up to it. */
export function StepBack({ ref, pictures, opening, children, shade = 0.35, length = 1.6, mat = true, room = true, className, style, ...props }: StepBackProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  /** The picture you walked up to, or -1. */
  const [near, setNear] = React.useState(-1);
  const view = React.useRef<View>(undefined);
  const swipe = React.useRef<number>(undefined);
  const trip = React.useRef<{ from?: View; began: number; top: number }>({ began: 0, top: 0 });

  const walk = (to: number) => {
    if (to === near) return;
    trip.current = { from: view.current, began: performance.now(), top: window.scrollY };
    setNear(to);
  };
  const leave = (node: HTMLElement) => {
    if (part(node, "label").contains(document.activeElement)) shots(node)[near]?.focus({ preventScroll: true });
    walk(-1);
  };

  const paint = React.useEffectEvent((node: HTMLElement, time: number) => {
    const [stage, wall] = [part(node, "stage"), part(node, "wall")];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [width, height] = [stage.clientWidth, stage.clientHeight];
    const all = shots(node);
    const raw = clamp(-node.getBoundingClientRect().top / (height * length));
    const p = calm ? Math.round(raw) : raw;
    // Every step back shows the same share more of the wall, so the speed feels even all the way.
    const first = spot(all[0].querySelector("img")!, wall);
    const start = { x: first.x + first.w / 2, y: first.y + first.h / 2, w: Math.min(first.w, (first.h * width) / height) / 1.02 };
    const w = start.w * (width / start.w) ** ((p + p * p * (3 - 2 * p)) / 2);
    const far = clamp((w - start.w) / (width - start.w));
    let next: View = p === 1 ? { x: width / 2, y: height / 2, w: width } : { x: start.x + (width / 2 - start.x) * far, y: start.y + (height / 2 - start.y) * far, w };
    if (near >= 0 && all[near]) {
      const one = spot(all[near], wall);
      const label = part(node, "label").offsetHeight;
      const edge = Math.min(width, height) * 0.06;
      const scale = Math.min((width - edge * 2) / one.w, (height - label - edge * 2) / one.h);
      next = { x: one.x + one.w / 2, y: one.y + one.h / 2 + label / 2 / scale, w: width / scale };
    }
    const { from, began } = trip.current;
    const t = from && !calm ? clamp((time - began) / 950) : 1;
    if (from && t < 1) {
      // From one picture to another nobody walks along with their nose to the wall.
      const back = Math.max(0, Math.hypot(next.x - from.x, next.y - from.y) - Math.abs(next.w - from.w)) * 0.7;
      const s = smooth(t);
      next = { x: from.x + (next.x - from.x) * s, y: from.y + (next.y - from.y) * s, w: from.w + (next.w - from.w) * s + back * 4 * s * (1 - s) };
    }
    view.current = next;
    const scale = width / next.w;
    wall.style.transform = `translate(${width / 2 - next.x * scale}px, ${height / 2 - next.y * scale}px) scale(${scale})`;
    stage.dataset.ready = "";
    const hello = part(node, "opening");
    hello.style.opacity = `${near < 0 ? clamp(1 - p * 9) : 0}`;
    hello.inert = p > 0.1 || near >= 0;
    return t < 1;
  });
  const scrolled = React.useEffectEvent((node: HTMLElement) => {
    // The page may move a little by itself when a picture gets the focus. Anything after that is someone leaving.
    if (performance.now() - trip.current.began < 250) trip.current.top = window.scrollY;
    else if (near >= 0 && Math.abs(window.scrollY - trip.current.top) > 40) leave(node);
  });

  React.useEffect(() => {
    const node = root.current!;
    let frame = 0;
    let visible = true;
    const loop = (time: number) => {
      frame = 0;
      if (paint(node, time)) ask();
    };
    const ask = () => {
      if (visible) frame ||= requestAnimationFrame(loop);
    };
    const onScroll = () => {
      scrolled(node);
      ask();
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      ask();
    });
    const resize = new ResizeObserver(ask);
    seen.observe(node);
    resize.observe(node);
    window.addEventListener("scroll", onScroll, { passive: true });
    ask();
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [near, length, mat, room, pictures]);

  /** All the way back, for whoever gets to the words on the wall by keyboard. */
  const finish = () => {
    walk(-1);
    const node = root.current!;
    const box = node.getBoundingClientRect();
    if (box.bottom > window.innerHeight * 1.5) window.scrollTo({ top: window.scrollY + box.top + part(node, "stage").clientHeight * length });
  };
  const beside = (dx: number, dy: number) => {
    const wall = part(root.current!, "wall");
    const all = shots(wall).map((shot) => spot(shot, wall));
    const here = all[near];
    let [best, least] = [-1, Infinity];
    all.forEach((one, i) => {
      const [x, y] = [one.x + one.w / 2 - here.x - here.w / 2, one.y + one.h / 2 - here.y - here.h / 2];
      const [along, off] = [x * dx + y * dy, Math.abs(x * dy) + Math.abs(y * dx)];
      if (i !== near && along > 8 && off < along * 2.5 && along + off * 1.5 < least) [best, least] = [i, along + off * 1.5];
    });
    if (best >= 0) walk(best);
  };
  /** The next one along the wall. Down the wall, when it is taller than wide. */
  const along = (step: number) => {
    const tall = window.innerHeight > window.innerWidth;
    const order = shots(root.current!)
      .map((shot, i) => ({ i, at: tall ? shot.offsetTop * 9 + shot.offsetLeft : shot.offsetLeft * 9 + shot.offsetTop }))
      .sort((a, b) => a.at - b.at)
      .map((one) => one.i);
    walk(order[(order.indexOf(near) + step + order.length) % order.length]);
  };

  const border = FRAME + (mat ? MAT : 0);
  const [wide, tall] = React.useMemo(() => [hang(pictures, border, 1.5), hang(pictures, border, 0.86)], [pictures, border]);
  const [shown, setShown] = React.useState(pictures[0]);
  if (near >= 0 && pictures[near] && pictures[near] !== shown) setShown(pictures[near]);

  return (
    <section
      ref={root}
      className={cn("relative bg-muted text-foreground", className)}
      style={{ ...style, height: `${(length + 1.3) * 100}svh` }}
      onKeyDown={(event) => {
        if (near < 0) return;
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (event.key === "Escape") leave(event.currentTarget);
        else if (way) beside(way[0], way[1]);
        else return;
        event.preventDefault();
      }}
      {...props}
    >
      <div
        data-part="stage"
        className={cn("group/stage sticky top-0 h-svh overflow-clip bg-inherit [container-type:size]", near >= 0 && "touch-pan-y")}
        onPointerDown={(event) => (swipe.current = event.pointerType === "touch" && near >= 0 ? event.clientX : undefined)}
        onPointerUp={(event) => {
          const far = swipe.current === undefined ? 0 : event.clientX - swipe.current;
          if (Math.abs(far) > 48) along(far < 0 ? 1 : -1);
        }}
      >
        <div
          data-part="wall"
          className="absolute inset-0 flex origin-top-left items-center justify-center gap-[5cqw] px-[4cqw] pt-[3cqh] pb-[15cqh] opacity-0 group-data-ready/stage:opacity-100 portrait:flex-col portrait:gap-[3.5cqh] portrait:pb-[9cqh] noscript:opacity-100"
          style={{ "--wide": wide.width / wide.height, "--tall": tall.width / tall.height, "--space": children ? "62cqw" : "88cqw", "--height": children ? "54cqh" : "80cqh" } as React.CSSProperties}
          onClick={() => near >= 0 && leave(root.current!)}
        >
          {/* Light from the ceiling, and the floor. Both go on past the edges, in case you stand near one. */}
          <div aria-hidden className="absolute -inset-x-full top-0 h-[70%] bg-radial-[ellipse_30%_100%_at_50%_0%] from-white/60 to-transparent dark:from-white/6" />
          {room && (
            <div aria-hidden className="absolute -inset-x-full top-[89%] h-full portrait:top-[94%]">
              <div className="absolute inset-0 bg-black/13 dark:bg-black/45" />
              <div className="absolute inset-x-0 top-0 h-[11%] bg-radial-[ellipse_22%_100%_at_50%_0%] from-white/55 to-transparent dark:from-white/8" />
              <div className="absolute inset-x-0 bottom-full h-[1.6cqh] bg-white/45 shadow-[0_-1px_0_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.25)] dark:bg-white/6" />
              {/* The bench. */}
              <div className="absolute top-[-3.4cqh] left-1/2 h-[8.6cqh] w-[max(17cqw,28cqh)] -translate-x-1/2 portrait:top-[-1.8cqh] portrait:h-[5cqh] portrait:w-[32cqw]">
                <div className="absolute inset-x-[-4%] -bottom-[8%] h-[18%] rounded-[50%] bg-black/35 blur-[0.8cqh]" />
                <div className="absolute inset-y-[12%] right-[84%] left-[8%] rounded-b-[2px] bg-[#2e2620]" />
                <div className="absolute inset-y-[12%] right-[8%] left-[84%] rounded-b-[2px] bg-[#2e2620]" />
                <div className="absolute inset-x-0 top-0 h-[30%] rounded-[0.5cqh] bg-linear-to-b from-[#a67c52] from-40% to-[#6b4a2d] to-45%" />
              </div>
            </div>
          )}
          {children && (
            <div
              className="relative w-[23cqw] max-w-md min-w-52 shrink-0 portrait:order-last portrait:w-[min(86cqw,calc(var(--height)*var(--tall)))] portrait:max-w-none"
              onFocus={(event) => event.target.matches(":focus-visible") && finish()}
            >
              {children}
            </div>
          )}
          <div className="relative aspect-(--wide) w-[min(var(--space),calc(70cqh*var(--wide)))] shrink-0 portrait:aspect-(--tall) portrait:w-[min(86cqw,calc(var(--height)*var(--tall)))]">
            <div className="absolute top-0 left-0 origin-top-left [container-type:size]" style={{ width: percent(FINE), height: percent(FINE), scale: 1 / FINE }}>
              {pictures.map((picture, i) => {
                const [a, b] = [wide.spots[i], tall.spots[i]];
                return (
                  <button
                    key={picture.src + i}
                    type="button"
                    data-shot
                    aria-label={`${picture.title}: ${picture.alt}`}
                    aria-pressed={near === i}
                    onClick={(event) => {
                      event.stopPropagation();
                      // Not every browser does this by itself, and the arrow keys need it.
                      event.currentTarget.focus({ preventScroll: true });
                      if (near === i) leave(root.current!);
                      else walk(i);
                    }}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible") && !part(root.current!, "label").contains(event.relatedTarget)) walk(i);
                    }}
                    className={cn(
                      "absolute top-(--y) left-(--x) h-(--h) w-(--w) [--unit:calc(100cqw/var(--units))] portrait:top-(--ty) portrait:left-(--tx) portrait:h-(--th) portrait:w-(--tw) portrait:[--unit:calc(100cqw/var(--tall-units))]",
                      "group/shot rounded-[4px] outline-none before:absolute before:-inset-[45%] before:-z-10 before:bg-radial-[closest-side] before:from-white/50 before:to-transparent dark:before:from-[#ffdcae]/18",
                      near === i ? "cursor-zoom-out" : "cursor-zoom-in",
                    )}
                    style={
                      {
                        "--x": percent(a.x),
                        "--y": percent(a.y),
                        "--w": percent(a.w),
                        "--h": percent(a.h),
                        "--tx": percent(b.x),
                        "--ty": percent(b.y),
                        "--tw": percent(b.w),
                        "--th": percent(b.h),
                        "--units": wide.width.toFixed(4),
                        "--tall-units": tall.width.toFixed(4),
                        "--frame": picture.frame ?? "#23201d",
                      } as React.CSSProperties
                    }
                  >
                    <span
                      className="block size-full rounded-[4px] bg-(--frame) shadow-[inset_0_0_0_2px_rgb(255_255_255/0.16),0_calc(var(--unit)*0.02)_calc(var(--unit)*0.03)_rgb(0_0_0/0.3),0_calc(var(--unit)*0.13)_calc(var(--unit)*0.18)_calc(var(--unit)*-0.03)_rgb(0_0_0/0.4)] group-focus-visible/shot:outline-12 group-focus-visible/shot:outline-offset-12 group-focus-visible/shot:outline-ring"
                      style={{ padding: `calc(var(--unit) * ${FRAME})` }}
                    >
                      <span className={cn("block size-full", mat && "bg-[#faf8f4] shadow-[inset_0_calc(var(--unit)*0.012)_calc(var(--unit)*0.03)_rgb(0_0_0/0.35)]")} style={{ padding: mat ? `calc(var(--unit) * ${MAT})` : undefined }}>
                        <img src={picture.src} alt="" draggable={false} className="size-full object-cover" />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        {/* The first picture from up close, for the moment before the wall is there. */}
        <img src={pictures[0].src} alt="" fetchPriority="high" className="pointer-events-none absolute inset-0 size-full scale-102 object-cover group-data-ready/stage:hidden noscript:hidden" />
        <div data-part="opening" className="pointer-events-none absolute inset-0 text-white *:pointer-events-auto" style={{ background: opening ? `rgb(0 0 0 / ${shade})` : undefined }}>
          {opening}
        </div>
        <div data-part="label" inert={near < 0} className={cn("absolute inset-x-0 bottom-0 flex justify-center px-4 pb-6 transition-[translate,opacity] duration-400 ease-out motion-reduce:transition-none", near < 0 && "translate-y-8 opacity-0")}>
          <div className="flex w-full max-w-md items-center gap-1 rounded-2xl bg-background py-2 pr-2 pl-5 shadow-lg">
            <div aria-live="polite" className="min-w-0 flex-1 py-1">
              <p className="truncate font-medium">{shown.title}</p>
              {shown.note && <p className="truncate text-sm text-muted-foreground">{shown.note}</p>}
            </div>
            {([[-1, "Previous picture", ArrowLeftIcon], [1, "Next picture", ArrowRightIcon]] as const).map(([step, name, Icon]) => (
              <button key={name} type="button" aria-label={name} onClick={() => along(step)} className="grid size-11 shrink-0 place-items-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
                <Icon className="size-5" />
              </button>
            ))}
            <button type="button" onClick={() => leave(root.current!)} className="ml-1 h-11 shrink-0 rounded-lg bg-foreground px-4 text-sm font-medium text-background outline-none focus-visible:ring-3 focus-visible:ring-ring">
              Step back
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
