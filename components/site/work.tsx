"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ENGINES, type Entry } from "@/lib/categories";
import { cn } from "@/lib/utils";

import { picture, whenIdle, whenStirred } from "./load";
import type { StageReport } from "./preview-stage";
import { useDark, useTaken } from "./use-url";

export type TileEntry = Pick<Entry, "slug" | "title" | "kind" | "engine" | "tile"> & { size: string };

// Tối đa 6 tác phẩm chạy cùng lúc, trong đó 2 dùng card đồ hoạ. Hết chỗ thì tác phẩm chờ và vẫn hiện ảnh.
const running = new Map<symbol, boolean>();
const waiting = new Set<() => void>();
function claim(heavy: boolean, retry: () => void) {
  if (running.size >= 6 || (heavy && [...running.values()].filter(Boolean).length >= 2)) {
    waiting.add(retry);
    return null;
  }
  const id = Symbol();
  running.set(id, heavy);
  return () => {
    running.delete(id);
    for (const next of [...waiting]) {
      waiting.delete(next);
      next();
    }
  };
}

/**
 * Says when one piece should be running: under the pointer, or in the middle of a touch screen,
 * and only while there is room for one more. `heavy` ones draw on the graphics card.
 */
export function useTurn(box: React.RefObject<HTMLElement | null>, run: "hover" | "seen", heavy: boolean) {
  const [wanted, setWanted] = React.useState(false);
  const [live, setLive] = React.useState(false);

  React.useEffect(() => {
    const node = box.current!;
    const touch = matchMedia("(hover: none)").matches;
    if (run === "seen" || touch) {
      // Trên cảm ứng, chỉ tác phẩm ở giữa màn hình được chạy.
      const seen = new IntersectionObserver(([hit]) => setWanted(hit.isIntersecting), touch ? { rootMargin: "-35% 0px -35% 0px" } : { threshold: 0.4 });
      const start = () => seen.observe(node);
      // Điện thoại vừa mở trang thì chưa chạy gì, để trang hiện nhanh và đỡ tốn pin. Chạm hoặc cuộn lần đầu mới bắt đầu.
      const stop = touch ? whenStirred(start) : whenIdle(start, 2500);
      return () => {
        stop();
        seen.disconnect();
      };
    }
    const card = node.closest<HTMLElement>("[data-work]") ?? node;
    let timer: ReturnType<typeof setTimeout>;
    const enter = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setWanted(true), 80);
    };
    const leave = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setWanted(false), 160);
    };
    const events = [["pointerenter", enter], ["pointerleave", leave], ["focusin", enter], ["focusout", leave]] as const;
    for (const [type, act] of events) card.addEventListener(type, act);
    return () => {
      clearTimeout(timer);
      for (const [type, act] of events) card.removeEventListener(type, act);
    };
  }, [box, run]);

  React.useEffect(() => {
    if (!wanted) return;
    let release: (() => void) | null = null;
    const start = () => {
      release = claim(heavy, start);
      if (release) setLive(true);
    };
    start();
    return () => {
      waiting.delete(start);
      release?.();
      setLive(false);
    };
  }, [wanted, heavy]);

  return live;
}

interface FrameProps {
  entry: TileEntry;
  /** Size the demo is drawn at, before it is scaled to fit. */
  width?: number;
  height?: number;
  /** Folder of the still picture. */
  still?: string;
  /** "hover" runs under the pointer, "seen" runs whenever it is on screen. */
  run?: "hover" | "seen";
  className?: string;
  eager?: boolean;
  /** How wide the frame is on the page, for picking a picture. */
  sizes?: string;
}

/** A framed component: a still picture that comes alive. */
export function Frame({ entry, width = entry.tile, height = width * 0.75, still = "/thumbs", run = "hover", className, eager, sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" }: FrameProps) {
  const router = useRouter();
  const dark = useDark();
  const box = React.useRef<HTMLDivElement>(null);
  const screen = React.useRef<HTMLIFrameElement>(null);
  const live = useTurn(box, run, entry.engine === "webgl" || entry.engine === "webgpu");
  const [ready, setReady] = React.useState(false);
  const [scale, setScale] = React.useState(0);

  React.useEffect(() => {
    const node = box.current!;
    const resize = new ResizeObserver(() => setScale(node.offsetWidth / width));
    resize.observe(node);
    return () => resize.disconnect();
  }, [width]);

  React.useEffect(() => {
    if (!live) return;
    const listen = (event: MessageEvent<StageReport>) => {
      if (event.source !== screen.current?.contentWindow) return;
      if (event.data?.kit === "ready") setReady(true);
      if (event.data?.kit === "open") router.push(`/components/${entry.slug}`);
    };
    window.addEventListener("message", listen);
    return () => {
      window.removeEventListener("message", listen);
      setReady(false);
    };
  }, [live, router, entry.slug]);

  return (
    <div ref={box} className={cn("relative cursor-pointer overflow-hidden rounded-[3px] bg-card shadow-work", className)} style={{ aspectRatio: `${width} / ${height}` }} onClick={() => router.push(`/components/${entry.slug}`)}>
      {(["light", "dark"] as const).map((theme) => (
        <img key={theme} {...picture(still, entry.slug, theme)} sizes={sizes} alt="" width={width} height={height} loading={eager && theme === "light" ? "eager" : "lazy"} fetchPriority={eager && theme === "light" ? "high" : undefined} decoding="async" className={cn("absolute inset-0 size-full object-cover", theme === "light" ? "dark:hidden" : "not-dark:hidden")} />
      ))}
      {live && scale > 0 && (
        <iframe
          ref={screen}
          title={`${entry.title}, running`}
          tabIndex={-1}
          src={`/preview/${entry.slug}?tile&theme=${dark ? "dark" : "light"}`}
          className={cn("absolute top-0 left-0 max-w-none origin-top-left transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}
          style={{ width, height, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}

/** The wall label: name, what it is made of, and a red dot once you have taken it. */
export function Placard({ entry, as: Tag = "h3", describe = false }: { entry: TileEntry; as?: "h2" | "h3"; describe?: boolean }) {
  const [taken] = useTaken();
  return (
    <div className="relative mt-4 flex gap-4 text-label">
      <div className="min-w-0 flex-1">
        <Tag className="font-medium">
          <Link href={`/components/${entry.slug}`} className="inline-block rounded-sm py-0.5 underline-offset-4 outline-offset-4 hover:underline">
            {entry.title}
          </Link>
        </Tag>
        <p className="text-pretty text-muted-foreground">{describe ? entry.kind[0].toUpperCase() + entry.kind.slice(1) : `${ENGINES[entry.engine]}, ${entry.size}`}</p>
      </div>
      {taken.has(entry.slug) && (
        <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-dot" role="img" aria-label="You have taken this one" title="You have taken this one" />
      )}
    </div>
  );
}

export function Work({ entry, className, describe, heading, ...frame }: FrameProps & { describe?: boolean; heading?: "h2" | "h3" }) {
  return (
    <article data-work className={cn("relative", className)}>
      <div aria-hidden className="spotlight pointer-events-none absolute -inset-x-[18%] -top-[24%] bottom-0" />
      <Frame entry={entry} {...frame} />
      <Placard entry={entry} describe={describe} as={heading} />
    </article>
  );
}
