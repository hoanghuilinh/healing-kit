"use client";

import * as React from "react";
import { PreviewCard } from "@base-ui/react/preview-card";

import { cn } from "@/lib/utils";

export interface LinkPeekProps extends Omit<React.ComponentProps<"a">, "title"> {
  href: string;
  /** Name of the page behind the link. */
  title: string;
  /** One or two lines about it. */
  text?: string;
  /** A picture of it. */
  image?: string;
  /** Small text under the rest, such as the address or how long it takes to read. */
  note?: React.ReactNode;
  side?: "top" | "bottom";
  /** How long to rest on the link before the card shows, in milliseconds. */
  delay?: number;
  /** How far the card leans when the pointer moves, in degrees. 0 keeps it straight. */
  lean?: number;
}

/** A link that shows what is behind it. The card follows your pointer along the words, like a tag on a string. */
export function LinkPeek({ href, title, text, image, note, side = "top", delay = 180, lean = 8, className, children, ref, ...props }: LinkPeekProps) {
  const link = React.useRef<HTMLAnchorElement>(null);
  React.useImperativeHandle(ref, () => link.current!);
  const card = React.useRef<HTMLDivElement>(null);
  // A link can break over two lines. The card belongs to the line you are on.
  const [line, setLine] = React.useState(0);
  const anchor = React.useMemo(
    () => ({
      getBoundingClientRect: () => link.current?.getClientRects()[line] ?? link.current?.getBoundingClientRect() ?? new DOMRect(),
    }),
    [line],
  );
  const swing = React.useRef({ to: 0, x: 0, turn: 0, frame: 0, last: 0 });

  const move = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const lines = Array.from(event.currentTarget.getClientRects());
    const at = Math.max(0, lines.findIndex((one) => event.clientY >= one.top && event.clientY <= one.bottom && event.clientX >= one.left - 2 && event.clientX <= one.right + 2));
    setLine(at);
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = lines[at];
    const s = swing.current;
    s.to = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1)) * Math.min(48, box.width / 4);
    if (s.frame) return;
    s.last = performance.now();
    const step = (now: number) => {
      const by = Math.min(40, now - s.last) / 1000;
      s.last = now;
      const before = s.x;
      s.x += (s.to - s.x) * (1 - Math.exp(-by * 11));
      const speed = by ? (s.x - before) / by : 0;
      s.turn += (Math.max(-1, Math.min(1, speed / 260)) * lean - s.turn) * (1 - Math.exp(-by * 9));
      const settled = Math.abs(s.to - s.x) < 0.1 && Math.abs(s.turn) < 0.05;
      if (settled) s.turn = 0;
      if (card.current) card.current.style.transform = `translateX(${s.x.toFixed(2)}px) rotate(${s.turn.toFixed(2)}deg)`;
      s.frame = settled ? 0 : requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  };
  React.useEffect(() => {
    const s = swing.current;
    return () => cancelAnimationFrame(s.frame);
  }, []);

  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger
        ref={link}
        href={href}
        delay={delay}
        closeDelay={140}
        onPointerMove={move}
        className={cn("rounded-sm font-medium underline decoration-foreground/35 decoration-2 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:decoration-foreground", className)}
        {...props}
      >
        {children}
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner anchor={anchor} side={side} sideOffset={10} collisionPadding={16} className="z-50">
          <PreviewCard.Popup className="origin-(--transform-origin) transition-[opacity,scale,translate] duration-250 ease-[cubic-bezier(0.25,1.3,0.45,1)] data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-120 data-ending-style:ease-in data-starting-style:translate-y-2 data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none">
            <div ref={card} className={cn("w-72 max-w-[calc(100vw-2rem)] rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl", side === "top" ? "origin-bottom" : "origin-top")}>
              {image && <img src={image} alt="" className="h-36 w-full rounded-xl object-cover" />}
              <div className="px-3 pt-3 pb-2.5">
                <p className="font-semibold">{title}</p>
                {text && <p className="mt-1 text-sm leading-5.5 text-popover-foreground/80">{text}</p>}
                {note && <p className="mt-2.5 truncate text-sm text-muted-foreground">{note}</p>}
              </div>
            </div>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
