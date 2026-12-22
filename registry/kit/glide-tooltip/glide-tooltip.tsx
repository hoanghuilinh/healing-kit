"use client";

import * as React from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { CommandIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

interface Tip {
  label: string;
  keys?: string;
}

export interface GlideTooltipProps extends React.ComponentProps<"div"> {
  side?: "top" | "bottom" | "left" | "right";
  /** Milliseconds to wait before the first one shows. After that they follow the pointer at once. */
  delay?: number;
  /** Milliseconds to glide from one button to the next. */
  duration?: number;
  /** Space between the button and the label, in pixels. */
  gap?: number;
}

export interface GlideTipProps {
  label: string;
  /** Shortcut, such as "Mod+B". Mod is Command on a Mac and Ctrl elsewhere. */
  keys?: string;
  /** One button or link. */
  children: React.ReactElement;
}

const Handle = React.createContext<{ handle: Tooltip.Handle<Tip>; delay: number } | null>(null);
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Labels for a group of buttons. One label glides along with the pointer, and a finger can hold and slide to read them all. */
export function GlideTooltip({ ref, side = "bottom", delay = 350, duration = 320, gap = 12, className, style, children, ...props }: GlideTooltipProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [handle] = React.useState(() => Tooltip.createHandle<Tip>());

  // Touch has no hover: press and hold shows the label, sliding reads the next one, letting go presses nothing.
  React.useEffect(() => {
    const host = root.current;
    if (!host) return;
    let timer: ReturnType<typeof setTimeout>;
    let reading = false;
    let start = { x: 0, y: 0 };
    const under = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-tip]");
    const show = (tip?: HTMLElement | null) => {
      if (tip && host.contains(tip)) handle.open(tip.id);
    };
    const down = (event: TouchEvent) => {
      clearTimeout(timer);
      if (event.touches.length > 1) return;
      const { clientX: x, clientY: y } = event.touches[0];
      start = { x, y };
      timer = setTimeout(() => {
        reading = true;
        show(under(x, y));
      }, 380);
    };
    const move = (event: TouchEvent) => {
      const { clientX: x, clientY: y } = event.touches[0];
      if (reading) {
        event.preventDefault();
        show(under(x, y));
      } else if (Math.hypot(x - start.x, y - start.y) > 8) clearTimeout(timer);
    };
    const up = (event: TouchEvent) => {
      clearTimeout(timer);
      if (!reading) return;
      reading = false;
      if (event.cancelable) event.preventDefault();
      handle.close();
    };
    const quiet = (event: Event) => reading && event.preventDefault();
    host.addEventListener("touchstart", down, { passive: true });
    host.addEventListener("touchmove", move, { passive: false });
    host.addEventListener("touchend", up);
    host.addEventListener("touchcancel", up);
    host.addEventListener("contextmenu", quiet);
    return () => {
      clearTimeout(timer);
      host.removeEventListener("touchstart", down);
      host.removeEventListener("touchmove", move);
      host.removeEventListener("touchend", up);
      host.removeEventListener("touchcancel", up);
      host.removeEventListener("contextmenu", quiet);
    };
  }, [handle]);

  return (
    <Handle.Provider value={{ handle, delay }}>
      <Tooltip.Provider delay={delay} timeout={500}>
        <div ref={root} className={cn("[-webkit-touch-callout:none] select-none", className)} style={style} {...props}>
          {children}
        </div>
        <Tooltip.Root handle={handle}>
          {({ payload }) => (
            <Tooltip.Portal>
              <Tooltip.Positioner
                side={side}
                sideOffset={gap}
                collisionPadding={8}
                style={{ "--glide": `${duration}ms` } as React.CSSProperties}
                className={cn("z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] duration-(--glide) data-instant:transition-none motion-reduce:transition-none", EASE)}
              >
                <Tooltip.Popup
                  className={cn(
                    "relative h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) rounded-[10px] bg-foreground text-[0.8125rem] font-medium text-background shadow-lg transition-[width,height,opacity,scale] [transition-duration:var(--glide),var(--glide),140ms,140ms] data-ending-style:scale-90 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none",
                    EASE,
                  )}
                >
                  <Tooltip.Viewport
                    className={cn(
                      "relative size-full overflow-clip rounded-[10px] px-2.5 py-1.5 whitespace-nowrap",
                      "**:data-current:transition-[translate,opacity] **:data-previous:transition-[translate,opacity] **:data-current:duration-300 **:data-previous:duration-200",
                      "data-[activation-direction~=left]:[&_[data-current][data-starting-style]]:-translate-x-6 data-[activation-direction~=right]:[&_[data-current][data-starting-style]]:translate-x-6",
                      "data-[activation-direction~=up]:[&_[data-current][data-starting-style]]:-translate-y-4 data-[activation-direction~=down]:[&_[data-current][data-starting-style]]:translate-y-4",
                      "data-[activation-direction~=left]:[&_[data-previous][data-ending-style]]:translate-x-6 data-[activation-direction~=right]:[&_[data-previous][data-ending-style]]:-translate-x-6",
                      "data-[activation-direction~=up]:[&_[data-previous][data-ending-style]]:translate-y-4 data-[activation-direction~=down]:[&_[data-previous][data-ending-style]]:-translate-y-4",
                      "[&_[data-current][data-starting-style]]:opacity-0 [&_[data-previous][data-ending-style]]:opacity-0",
                      "motion-reduce:**:data-current:transition-none motion-reduce:**:data-previous:transition-none",
                    )}
                  >
                    {payload && (
                      <span className="flex h-5 items-center gap-2">
                        {payload.label}
                        {payload.keys && <Keys key={payload.keys} keys={payload.keys} />}
                      </span>
                    )}
                  </Tooltip.Viewport>
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          )}
        </Tooltip.Root>
      </Tooltip.Provider>
    </Handle.Provider>
  );
}

/** Wrap a button to give it a label. The button still needs its own `aria-label` when it only has an icon. */
export function GlideTip({ label, keys, children }: GlideTipProps) {
  const group = React.useContext(Handle);
  const id = React.useId();
  if (!group) throw new Error("Use <GlideTip> inside <GlideTooltip>.");
  return <Tooltip.Trigger handle={group.handle} delay={group.delay} id={id} data-tip="" payload={{ label, keys }} render={children} />;
}

const never = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Key caps that go down when you press the real keys. */
function Keys({ keys }: { keys: string }) {
  const mac = React.useSyncExternalStore(never, isMac, () => false);
  const [held, setHeld] = React.useState<string[]>([]);
  const parts = keys.split("+");

  React.useEffect(() => {
    const read = (event: KeyboardEvent) =>
      setHeld((now) => {
        const down = event.type === "keydown";
        const letter = event.key.toLowerCase();
        const rest = now.filter((key) => key.length === 1 && key !== letter);
        return [...(event.metaKey || event.ctrlKey ? ["mod"] : []), ...(event.shiftKey ? ["shift"] : []), ...(event.altKey ? ["alt"] : []), ...rest, ...(down ? [letter] : [])];
      });
    const clear = () => setHeld([]);
    window.addEventListener("keydown", read);
    window.addEventListener("keyup", read);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", read);
      window.removeEventListener("keyup", read);
      window.removeEventListener("blur", clear);
    };
  }, []);

  return (
    <kbd className="flex gap-0.5 font-sans">
      {parts.map((part) => (
        <kbd
          key={part}
          className={cn(
            "grid h-5 min-w-5 place-items-center rounded-[5px] bg-background/16 px-1 font-sans text-[0.6875rem] leading-none shadow-[0_1.5px_0_color-mix(in_oklab,var(--background)_38%,transparent)] transition-[translate,box-shadow,background-color] duration-75 motion-reduce:transition-none",
            held.includes(part.toLowerCase()) && "translate-y-[1.5px] bg-background/40 shadow-none",
          )}
        >
          {part !== "Mod" ? part : mac ? <CommandIcon size={11} aria-label="Command" /> : "Ctrl"}
        </kbd>
      ))}
    </kbd>
  );
}
