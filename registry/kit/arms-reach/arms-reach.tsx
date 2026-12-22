"use client";

import * as React from "react";
import { PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ReachAction {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface ArmsReachProps extends Omit<React.ComponentProps<"button">, "children" | "onSelect"> {
  /** The one used most comes first, and sits closest to the thumb. */
  actions: ReachAction[];
  onSelect?: (id: string) => void;
  /** Name of the round button. */
  label?: string;
  icon?: React.ReactNode;
  /** Pixels between two actions. */
  gap?: number;
  /** Milliseconds between one action and the next on the way out. */
  stagger?: number;
}

/** One round button with the things people add most. Tap it and choose, or press, slide up and let go in a single move. */
export function ArmsReach({ ref, actions, onSelect, label = "Add", icon, gap = 10, stagger = 28, className, ...props }: ArmsReachProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => button.current!);
  const [open, setOpen] = React.useState(false);
  /** The action under the thumb while it slides. */
  const [over, setOver] = React.useState<string | null>(null);
  const press = React.useRef<{ x: number; y: number; was: boolean; slid: boolean } | null>(null);
  const id = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const close = (focus: boolean) => {
    setOpen(false);
    setOver(null);
    if (focus) button.current?.focus({ preventScroll: true });
  };
  const choose = (action: string) => {
    close(true);
    onSelect?.(action);
  };
  const items = () => Array.from(root.current!.querySelectorAll<HTMLElement>("[role=menuitem]"));
  const under = (event: React.PointerEvent) => {
    // The whole row counts, and a thumb that is a little to the side still means it.
    const hit = items().find((item) => {
      const box = item.getBoundingClientRect();
      return event.clientY > box.top - gap / 2 && event.clientY < box.bottom + gap / 2 && event.clientX > box.left - 40 && event.clientX < box.right + 60;
    });
    return hit?.dataset.action ?? null;
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      return close(true);
    }
    if (event.key === "Tab" && open) return close(false);
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!step && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (!open) return setOpen(true), requestAnimationFrame(() => items()[0]?.focus());
    const all = items();
    const from = all.indexOf(document.activeElement as HTMLElement);
    all[event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : (from + step! + all.length) % all.length].focus();
  };

  return (
    <div ref={root} onKeyDown={keys} className="relative inline-grid">
      <ul id={`${id}list`} role="menu" aria-label={label} inert={!open} className="pointer-events-none absolute right-0 bottom-full flex w-max flex-col-reverse items-end pr-1" style={{ gap, paddingBottom: gap + 6 }}>
        {actions.map((action, i) => (
          <li key={action.id} role="none" className={cn("transition-[opacity,translate,scale] ease-[cubic-bezier(0.25,1.4,0.5,1)] motion-reduce:transition-none", open ? "duration-400" : "translate-y-6 scale-80 opacity-0 duration-150")} style={{ transitionDelay: open ? `${i * stagger}ms` : "0ms" }}>
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-action={action.id}
              data-over={over === action.id || undefined}
              onClick={() => choose(action.id)}
              className="group flex items-center gap-3 rounded-full outline-none"
              style={{ pointerEvents: open ? "auto" : "none" }}
            >
              <span className="rounded-full bg-popover px-3.5 py-2 text-sm font-medium text-popover-foreground shadow-md ring-1 ring-border transition-[translate] duration-150 group-hover:-translate-x-1 group-focus-visible:-translate-x-1 group-data-over:-translate-x-2 motion-reduce:transition-none">{action.label}</span>
              <span className="grid size-12 place-items-center rounded-full bg-popover text-popover-foreground shadow-md ring-1 ring-border transition-[scale,background-color,color] duration-150 group-hover:bg-accent group-focus-visible:ring-3 group-focus-visible:ring-ring group-data-over:scale-115 group-data-over:bg-primary group-data-over:text-primary-foreground motion-reduce:transition-none">{action.icon}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}list`}
        onPointerDown={(event) => {
          if (event.button) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          press.current = { x: event.clientX, y: event.clientY, was: open, slid: false };
          setOpen(true);
        }}
        onPointerMove={(event) => {
          const hold = press.current;
          if (!hold) return;
          if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 14) hold.slid = true;
          if (!hold.slid) return;
          const next = under(event);
          if (next && next !== over) navigator.vibrate?.(8);
          setOver(next);
        }}
        onPointerUp={(event) => {
          const hold = press.current;
          press.current = null;
          if (!hold) return;
          const hit = hold.slid ? under(event) : null;
          if (hit) return choose(hit);
          // A tap leaves it open. A second tap, or a slide that ends nowhere, closes it.
          if (hold.was || hold.slid) close(false);
        }}
        onPointerCancel={() => {
          press.current = null;
          close(false);
        }}
        onClick={(event) => {
          if (event.detail !== 0) return;
          setOpen(!open);
          if (!open) requestAnimationFrame(() => items()[0]?.focus());
        }}
        className={cn("grid size-14 touch-none place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/20 transition-[scale] duration-150 outline-none select-none hover:bg-primary/90 focus-visible:ring-4 focus-visible:ring-ring/50 active:scale-94 motion-reduce:transition-none", className)}
        {...props}
      >
        <span className={cn("transition-[rotate] duration-300 ease-[cubic-bezier(0.25,1.4,0.5,1)] motion-reduce:transition-none", open && "rotate-135")}>{icon ?? <PlusIcon size={26} />}</span>
      </button>
    </div>
  );
}
