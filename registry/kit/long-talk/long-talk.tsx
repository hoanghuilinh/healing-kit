"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { ArrowDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TalkMessage {
  id: string;
  /** "you" is the person reading. */
  from: "you" | "them";
  content: React.ReactNode;
  /** Short version of a question for the list. Needed when `content` is not plain text. */
  brief?: string;
}

export interface LongTalkProps extends Omit<React.ComponentProps<"div">, "children"> {
  messages: TalkMessage[];
  /** True while an answer is still arriving. */
  busy?: boolean;
  /** What stays at the bottom, usually the message box. */
  children?: React.ReactNode;
  /** Shows a mark for each question, to jump back to it. */
  marks?: boolean;
  /** Name of the conversation for screen readers. */
  label?: string;
}

/** A conversation that follows the answer while you are at the end, and leaves you alone while you read further up. */
export function LongTalk({ messages, busy = false, children, marks = true, label = "Conversation", className, ...props }: LongTalkProps) {
  const view = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef(true);
  const [away, setAway] = React.useState(false);
  const [fresh, setFresh] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const asked = messages.filter((one) => one.from === "you");
  const newest = asked.at(-1)?.id;

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toEnd = (smooth: boolean) => {
    const node = view.current!;
    follow.current = true;
    node.scrollTo({ top: node.scrollHeight, behavior: smooth && !calm() ? "smooth" : "instant" });
  };

  const scrolled = (node: HTMLElement) => {
    const left = node.scrollHeight - node.scrollTop - node.clientHeight;
    const end = left < 40;
    // Only the reader lets go of the end. Text that arrives between two frames does not count.
    if (end) follow.current = true;
    setAway(left > 120);
    if (end) setFresh(false);
    const line = node.getBoundingClientRect().top + node.clientHeight * 0.4;
    const spots = Array.from(node.querySelectorAll<HTMLElement>("[data-asked]"));
    setAt(end ? spots.length - 1 : Math.max(0, spots.findLastIndex((spot) => spot.getBoundingClientRect().top < line)));
  };

  const look = React.useEffectEvent((node: HTMLElement) => scrolled(node));
  React.useEffect(() => {
    const [node, box] = [view.current!, inner.current!];
    let height = 0;
    const grow = new ResizeObserver(() => {
      if (!view.current) return;
      const next = box.offsetHeight;
      if (follow.current) node.scrollTop = node.scrollHeight;
      else if (next > height + 1) setFresh(true);
      height = next;
      look(node);
    });
    grow.observe(box);
    grow.observe(node);
    return () => grow.disconnect();
  }, []);

  // Your own message always brings you back to the end.
  React.useEffect(() => {
    follow.current = true;
    view.current!.scrollTop = view.current!.scrollHeight;
  }, [newest]);

  const letGo = () => {
    const node = view.current!;
    if (node.scrollHeight > node.clientHeight) follow.current = false;
  };
  const jump = (index: number) => {
    const spot = view.current!.querySelectorAll<HTMLElement>("[data-asked]")[index];
    letGo();
    setOpen(false);
    spot.scrollIntoView({ block: "start", behavior: calm() ? "instant" : "smooth" });
    spot.focus({ preventScroll: true });
  };
  const brief = (one: TalkMessage) => one.brief ?? (typeof one.content === "string" ? one.content : "Question");

  return (
    <div className={cn("relative flex h-full min-h-0 w-full flex-col", className)} {...props}>
      <div className="relative min-h-0 flex-1">
        <div
          ref={view}
          role="log"
          aria-label={label}
          aria-busy={busy}
          tabIndex={0}
          onScroll={(event) => scrolled(event.currentTarget)}
          onWheel={(event) => event.deltaY < 0 && letGo()}
          onTouchMove={letGo}
          onKeyDown={(event) => ["ArrowUp", "PageUp", "Home"].includes(event.key) && letGo()}
          onPointerDown={(event) => event.target === event.currentTarget && letGo()}
          className="size-full overflow-y-auto overscroll-contain outline-none [overflow-anchor:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <div ref={inner} className={cn("flex flex-col gap-6 px-5 pt-6 pb-10", marks && asked.length > 1 && "pr-12")}>
            {messages.map((one) =>
              one.from === "you" ? (
                <div key={one.id} data-asked="" tabIndex={-1} className="max-w-[85%] scroll-mt-5 self-end rounded-3xl rounded-br-md bg-secondary px-4.5 py-2.5 text-pretty text-secondary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  <span className="sr-only">You asked: </span>
                  {one.content}
                </div>
              ) : (
                <div key={one.id} className="leading-relaxed text-pretty">
                  {one.content}
                </div>
              ),
            )}
          </div>
        </div>

        <button
          type="button"
          inert={!away}
          onClick={() => {
            toEnd(true);
            view.current!.focus({ preventScroll: true });
          }}
          className={cn(
            "absolute bottom-3 left-1/2 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium shadow-lg transition-[translate,opacity] duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
            !away && "translate-y-3 opacity-0",
          )}
        >
          <ArrowDownIcon size={18} />
          {fresh ? (busy ? "Still writing below" : "New below") : "Latest"}
        </button>

        {marks && asked.length > 1 && (
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger openOnHover delay={80} closeDelay={150} aria-label={`Your ${asked.length} questions`} className="absolute top-1/2 right-0 flex min-h-11 w-11 -translate-y-1/2 flex-col items-end justify-center gap-2 rounded-l-xl py-3 pr-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {asked.map((one, i) => (
                <span key={one.id} className={cn("h-0.5 rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none", i === at ? "w-5 bg-foreground" : "w-3 bg-foreground/30")} />
              ))}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner side="left" sideOffset={-30} collisionPadding={8} className="z-50">
                <Popover.Popup className="w-72 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
                  <Popover.Title className="px-3 pt-2 pb-1 text-xs text-muted-foreground">You asked</Popover.Title>
                  <ol className="max-h-72 overflow-y-auto overscroll-contain">
                    {asked.map((one, i) => (
                      <li key={one.id}>
                        <button type="button" aria-current={i === at || undefined} onClick={() => jump(i)} className="flex min-h-11 w-full items-center rounded-xl px-3 py-2 text-left text-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent aria-current:font-medium aria-current:text-foreground">
                          <span className="line-clamp-2">{brief(one)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        )}
      </div>
      {children}
    </div>
  );
}
