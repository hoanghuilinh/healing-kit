"use client";

import * as React from "react";
import { ArrowsExpandDiagonalIcon, RefreshClockwiseIcon } from "@healing-icons/react";

import type { Frame } from "@/lib/pixels";
import { cn } from "@/lib/utils";

import { whenIdle } from "./load";
import type { StageOrder, StageReport } from "./preview-stage";

export const tool = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground aria-pressed:text-foreground aria-pressed:bg-secondary";

export type Post = (message: StageOrder) => void;

interface StageProps {
  title: string;
  /** Address of the page that runs alone in the frame. */
  src: string;
  /** Address to open it by itself, where a frame cannot fill the screen. */
  alone?: string;
  /** Hangs there until the live one has arrived. */
  still: React.ReactNode;
  /** The report that says the live one is worth showing. */
  until?: "ready" | "live";
  /** What the live one should be doing now. Each is sent again when it changes. */
  orders: StageOrder[];
  /** Width asked for in the address of this page, in pixels, or nothing to fill the frame. */
  width: string;
  onWidth: (width: string | null) => void;
  onReport?: (report: StageReport) => void;
  /** Says how large the page in the frame is, to itself. */
  onSize?: (size: Frame) => void;
  /** Drawn over the frame. */
  over?: React.ReactNode;
  /** Lies over the frame too, and may reach a little past its edges. */
  grip?: React.ReactNode;
  /** Hands out a way to speak to what runs in the frame. */
  post?: React.Ref<Post>;
  /** Left end of the row under the frame. */
  left?: React.ReactNode;
  tools?: React.ReactNode;
  /** Keeps the frame in sight while a long list of settings scrolls by. */
  stays?: boolean;
  /** Leaves half of the screen to what is under it. */
  low?: boolean;
  /** Clicks and drags belong to the page, not to what runs in the frame. */
  shielded?: boolean;
  /** Why this browser cannot run the live one. The still picture stays, and the words take the place of the tools. */
  stuck?: string | false;
}

/** The frame where one piece runs: it can be resized, started over and shown full screen. */
export function Stage({ title, src, alone = src, still, until = "ready", orders, width, onWidth, onReport, onSize, over, grip, post, left, tools, stays, low, shielded, stuck }: StageProps) {
  const wall = React.useRef<HTMLDivElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const screen = React.useRef<HTMLIFrameElement>(null);
  const [awake, setAwake] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [arrived, setArrived] = React.useState(false);
  const shown = arrived && !stuck;
  const [room, setRoom] = React.useState(0);
  const [tall, setTall] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);

  const heard = React.useEffectEvent((event: MessageEvent<StageReport>) => {
    if (event.source !== screen.current?.contentWindow || !event.data?.kit) return;
    if (event.data.kit === "ready") setReady(true);
    if (event.data.kit === until) setArrived(true);
    onReport?.(event.data);
  });
  React.useEffect(() => {
    const [outside, inside] = [wall.current!, box.current!];
    const resize = new ResizeObserver(() => {
      setRoom(outside.clientWidth);
      setTall(inside.clientHeight);
    });
    resize.observe(outside);
    resize.observe(inside);
    window.addEventListener("message", heard);
    // The picture is already there. The live demo loads once the page itself has settled.
    const stop = whenIdle(() => setAwake(true), 1200);
    return () => {
      stop();
      resize.disconnect();
      window.removeEventListener("message", heard);
    };
  }, []);

  const send: Post = (message) => screen.current?.contentWindow?.postMessage(message, location.origin);
  React.useImperativeHandle(post, () => send, []);
  const texts = orders.map((order) => JSON.stringify(order));
  const sent = React.useRef<string[]>([]);
  React.useEffect(() => {
    if (!ready) return;
    texts.forEach((text, i) => text !== sent.current[i] && send(JSON.parse(text)));
    sent.current = texts;
  });

  const asked = Math.min(1600, Math.max(280, Number(width) || 0));
  const fixed = Boolean(Number(width)) && room > 0;
  const scale = fixed ? Math.min(1, room / asked) : 1;
  const wide = fixed ? asked * scale : room;
  const tell = React.useEffectEvent((size: Frame) => onSize?.(size));
  const [inner, deep] = [fixed ? asked : room, Math.round(tall / scale)];
  React.useEffect(() => {
    if (inner && deep) tell({ width: inner, height: deep });
  }, [inner, deep]);
  const resizeTo = (next: number) => onWidth(next >= room - 8 ? null : String(Math.round(Math.max(280, next))));

  return (
    <div className={cn("relative min-w-0", stays && "max-lg:contents", stays && !low && "lg:sticky lg:top-6 lg:self-start")}>
      <div aria-hidden className={cn("spotlight pointer-events-none absolute -inset-x-[12%] -top-[20%] bottom-[-4%]", stays && "max-lg:hidden")} />
      <div ref={wall} className={cn("relative", stays && "max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:-mx-5 max-lg:md:-mx-10")}>
        <div className={cn("group/frame relative mx-auto bg-card shadow-work", low ? "h-[46svh] min-h-56" : "h-[min(38rem,72svh)] min-h-88", stays ? "max-lg:h-[36svh] max-lg:min-h-44" : "max-lg:h-[min(30rem,62svh)]")} style={{ width: fixed ? wide : undefined }}>
          <div ref={box} className={cn("absolute inset-0 overflow-hidden rounded-[3px]", stays && "max-lg:rounded-none")}>
            {!shown && still}
            <iframe ref={screen} title={`${title} preview`} src={awake ? src : undefined} allow="clipboard-write; camera" className={cn("absolute top-0 left-0 max-w-none origin-top-left transition-opacity duration-200", !shown && "opacity-0", (dragging || shielded) && "pointer-events-none")} style={{ width: fixed ? asked : "100%", height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }} />
            {over}
          </div>
          {grip}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Preview width"
            aria-orientation="horizontal"
            aria-valuemin={280}
            aria-valuemax={Math.round(room) || 1280}
            aria-valuenow={Math.round(wide) || 1280}
            aria-valuetext={`${Math.round(fixed ? asked : room)} pixels`}
            className="group absolute inset-y-0 -right-7 flex w-7 cursor-ew-resize touch-none items-center justify-center max-lg:hidden"
            onKeyDown={(event) => {
              const step = { ArrowLeft: -20, ArrowRight: 20, Home: -9999, End: 9999 }[event.key];
              if (!step) return;
              event.preventDefault();
              resizeTo(wide + step);
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging(true);
            }}
            onPointerMove={(event) => {
              if (!dragging) return;
              const box = wall.current!.getBoundingClientRect();
              resizeTo(Math.abs(event.clientX - 14 - (box.left + box.width / 2)) * 2);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <span className={cn("h-14 w-1 rounded-full bg-input transition-[background-color,height] group-hover:h-20 group-hover:bg-foreground", dragging && "h-20 bg-foreground")} />
          </div>
        </div>
      </div>

      {/* As tall as the tools were, so that nothing under it moves. */}
      {stuck && <p role="status" className="relative mt-3 flex min-h-11 items-center text-label text-pretty text-muted-foreground">{stuck}</p>}
      <div className={cn("relative mt-3 flex items-center lg:-ml-3", stuck && "hidden")}>
        {left}
        {fixed && <span className="px-3 text-label whitespace-nowrap text-muted-foreground tabular-nums max-lg:hidden">{asked} px</span>}
        <div className={cn("flex lg:ml-auto", !left && "max-lg:-ml-3")}>
          {tools}
          <button type="button" title="Run again" aria-label="Run again" onClick={() => send({ kit: "replay" })} className={tool}>
            <RefreshClockwiseIcon size={19} />
          </button>
          <button
            type="button"
            title="Full screen"
            aria-label="Full screen"
            onClick={() => {
              const node = screen.current as HTMLIFrameElement;
              if (node.requestFullscreen) node.requestFullscreen().catch(() => window.open(alone));
              else window.open(alone);
            }}
            className={tool}
          >
            <ArrowsExpandDiagonalIcon size={19} />
          </button>
        </div>
      </div>
    </div>
  );
}
