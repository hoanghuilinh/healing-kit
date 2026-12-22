"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SplitActionItem {
  id: string;
  /** Text on the button. */
  label: string;
  /** What will happen, shown in the menu. */
  hint?: string;
  icon?: React.ReactNode;
}

export interface SplitActionProps extends Omit<React.ComponentProps<"div">, "children" | "onSelect"> {
  items: SplitActionItem[];
  /** Runs when the main button is pressed. */
  onAction?: (id: string) => void;
  /** The action on the button, if you keep it yourself. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Look of the button. */
  tone?: "solid" | "quiet";
  /** Milliseconds for the label to change. */
  duration?: number;
}

/** One button, several ways to do it. Pick another way once and it stays on the button. */
export function SplitAction({ items, onAction, value, defaultValue, onValueChange, tone = "solid", duration = 320, className, ...props }: SplitActionProps) {
  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.id);
  const current = value ?? inner;
  const at = Math.max(0, items.findIndex((item) => item.id === current));
  const labels = React.useRef<HTMLSpanElement>(null);
  const [width, setWidth] = React.useState<number>();

  React.useLayoutEffect(() => {
    const row = labels.current?.children[at] as HTMLElement | undefined;
    if (!row) return;
    const resize = new ResizeObserver(() => setWidth(row.offsetWidth));
    resize.observe(row);
    return () => resize.disconnect();
  }, [at]);

  const face = cn(
    "h-12 outline-none focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50",
    tone === "solid" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  );
  return (
    <div role="group" className={cn("inline-flex gap-px", className)} {...props}>
      <button type="button" onClick={() => onAction?.(current)} className={cn(face, "relative rounded-l-full pr-4 pl-6 text-sm font-medium")}>
        <span className="sr-only">{items[at]?.label}</span>
        <span
          ref={labels}
          aria-hidden
          className="relative block h-5 overflow-y-clip transition-[width] ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none"
          style={{ width, transitionDuration: `${duration}ms` }}
        >
          {items.map((item, i) => (
            <span
              key={item.id}
              className={cn("flex h-5 w-max items-center gap-2 whitespace-nowrap transition-[translate,opacity] ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none", i !== at && "absolute top-0 left-0 opacity-0")}
              style={{ translate: `0 ${Math.sign(i - at) * 1.4}rem`, transitionDuration: `${duration}ms` }}
            >
              {item.icon}
              {item.label}
            </span>
          ))}
        </span>
      </button>
      <Menu.Root>
        <Menu.Trigger aria-label="Other ways" className={cn(face, "group/more grid w-12 place-items-center rounded-r-full pr-1")}>
          <ChevronDownIcon size={17} className="transition-[rotate] duration-200 group-data-popup-open/more:rotate-180 motion-reduce:transition-none" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={8} className="z-50">
            <Menu.Popup className="w-72 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-96 data-ending-style:opacity-0 data-starting-style:scale-96 data-starting-style:opacity-0 motion-reduce:transition-none">
              <Menu.RadioGroup
                value={current}
                onValueChange={(next: string) => {
                  setInner(next);
                  onValueChange?.(next);
                }}
              >
                {items.map((item) => (
                  <Menu.RadioItem key={item.id} value={item.id} closeOnClick className="flex cursor-default items-start gap-3 rounded-xl px-3 py-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground">
                    <span className="mt-0.5">{item.icon}</span>
                    <span className="flex-1">
                      <span className="block font-medium">{item.label}</span>
                      {item.hint && <span className="mt-0.5 block text-muted-foreground">{item.hint}</span>}
                    </span>
                    <span className="mt-0.5 size-4">
                      <Menu.RadioItemIndicator>
                        <CheckIcon size={16} />
                      </Menu.RadioItemIndicator>
                    </span>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
