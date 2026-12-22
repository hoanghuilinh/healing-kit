"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface DrillMenuItem {
  label: string;
  icon?: React.ReactNode;
  /** The current choice, shown at the end of the row. */
  value?: string;
  /** More items behind this one. */
  items?: DrillMenuItem[];
  /** Makes the row a choice that is on or off. */
  checked?: boolean;
  disabled?: boolean;
  /** For actions that delete or leave. */
  danger?: boolean;
  /** Draws a line above the row. */
  divide?: boolean;
  onSelect?: () => void;
  /** What the menu does after the row is picked. Default is "close", or "stay" for a row with `checked`. */
  then?: "close" | "back" | "stay";
}

export interface DrillMenuProps extends Omit<React.ComponentProps<typeof Menu.Root>, "children"> {
  /** A button. */
  trigger: React.ReactElement;
  items: DrillMenuItem[];
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  /** Width of the menu, in pixels. */
  width?: number;
  /** Milliseconds to slide between levels. */
  duration?: number;
  /** Where the menu is added to the page. Default is the end of the body. */
  container?: React.ComponentProps<typeof Menu.Portal>["container"];
  className?: string;
}

const EASE = "cubic-bezier(0.3, 0.9, 0.2, 1)";

/** A menu with levels that slide inside one panel, so nothing flies out sideways and it works under a thumb. */
export function DrillMenu({ trigger, items, side = "bottom", align = "start", width = 288, duration = 300, container, className, onOpenChangeComplete, ...props }: DrillMenuProps) {
  const [path, setPath] = React.useState<number[]>([]);

  return (
    <Menu.Root
      onOpenChangeComplete={(open) => {
        if (!open) setPath([]);
        onOpenChangeComplete?.(open);
      }}
      {...props}
    >
      <Menu.Trigger render={trigger} />
      <Menu.Portal container={container}>
        <Menu.Positioner side={side} align={align} sideOffset={8} collisionPadding={12} className="z-50">
          <Menu.Popup
            className={cn(
              "max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-hidden rounded-2xl border bg-popover text-sm text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none",
              className,
            )}
            style={{ width }}
          >
            <Levels items={items} path={path} setPath={setPath} duration={duration} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Levels({ items, path, setPath, duration }: { items: DrillMenuItem[]; path: number[]; setPath: (path: number[]) => void; duration: number }) {
  const frame = React.useRef<HTMLDivElement>(null);
  const page = React.useRef<HTMLDivElement>(null);
  const leaving = React.useRef<HTMLDivElement>(null);
  const trip = React.useRef<{ height: number; focus: number | null } | null>(null);
  const parents = path.map((_, i) => path.slice(0, i + 1).reduce<DrillMenuItem>((at, n) => at.items![n], { label: "", items }));
  const here = parents.at(-1);
  const level = here?.items ?? items;
  const key = path.join(".");
  const depth = React.useRef(0);

  /** Moves one level. `focus` is the row to land on, or null to leave the pointer alone. */
  const go = (next: number[], focus: number | null) => {
    if (!frame.current || !page.current || !leaving.current) return;
    trip.current = { height: frame.current.offsetHeight, focus };
    // The old level leaves as a still copy, so only one real level is ever in the menu.
    leaving.current.replaceChildren(page.current.cloneNode(true));
    setPath(next);
  };

  React.useLayoutEffect(() => {
    const way = path.length > depth.current ? 1 : -1;
    depth.current = path.length;
    const from = trip.current;
    trip.current = null;
    if (!from || !frame.current || !page.current || !leaving.current) return;
    const copy = leaving.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) copy.replaceChildren();
    else {
      const timing = { duration, easing: EASE };
      const across = frame.current.offsetWidth;
      frame.current.animate([{ height: `${from.height}px` }, { height: `${frame.current.offsetHeight}px` }], timing);
      page.current.animate([{ transform: `translateX(${across * way}px)` }, { transform: "none" }], timing);
      // The level below moves less than the one on top, like two sheets of paper.
      copy.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${-across * way}px)`, opacity: 0 }], timing).onfinish = () => copy.replaceChildren();
    }
    const home = page.current.closest<HTMLElement>("[role=menu]");
    home?.focus({ preventScroll: true });
    if (from.focus === null) return;
    // A frame later the menu knows its new rows, and its highlight lands on the right one.
    const row = page.current.querySelectorAll<HTMLElement>("[data-level-row]")[from.focus];
    const land = requestAnimationFrame(() => row?.focus());
    return () => cancelAnimationFrame(land);
  }, [key, path, duration]);

  const back = (byKey: boolean) => go(path.slice(0, -1), byKey ? path.at(-1)! : null);
  const row = "flex min-h-11 w-full cursor-default items-center gap-3 rounded-xl px-3 py-2 text-left outline-none select-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground";

  return (
    <div
      ref={frame}
      className="relative overflow-hidden"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const at = Number((event.target as HTMLElement).closest<HTMLElement>("[data-level-row]")?.dataset.levelRow ?? -1);
        if (event.key === "ArrowRight" && level[at]?.items && !level[at].disabled) go([...path, at], 0);
        else if (event.key === "ArrowLeft" && path.length) back(true);
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <div ref={leaving} aria-hidden inert className="pointer-events-none absolute inset-x-0 top-0" />
      <div ref={page} key={key} className="relative max-h-[min(28rem,var(--available-height))] overflow-y-auto overscroll-contain p-1.5">
        {here && (
          <Menu.Item closeOnClick={false} label="" onClick={(event) => back(event.detail === 0)} aria-label={`Back from ${here.label}`} className={cn(row, "mb-1 font-semibold")}>
            <ChevronLeftIcon size={18} className="-ml-0.5 text-muted-foreground" />
            {here.label}
          </Menu.Item>
        )}
        <Menu.Group aria-label={here?.label}>
          {level.map((item, i) => {
            const shared = {
              "data-level-row": i,
              disabled: item.disabled,
              className: cn(row, item.danger && "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"),
            };
            const body = (
              <>
                {item.icon && <span className={cn("shrink-0", !item.danger && "text-muted-foreground")}>{item.icon}</span>}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.value && <span className="max-w-[45%] truncate text-muted-foreground">{item.value}</span>}
              </>
            );
            const after = item.then ?? (item.checked === undefined ? "close" : "stay");
            const pick = (byKey: boolean) => {
              item.onSelect?.();
              if (after === "back" && path.length) back(byKey);
            };
            return (
              <React.Fragment key={`${key}/${item.label}`}>
                {item.divide && <Menu.Separator className="mx-3 my-1.5 h-px bg-border" />}
                {item.items ? (
                  <Menu.Item {...shared} closeOnClick={false} aria-haspopup="menu" onClick={(event) => go([...path, i], event.detail === 0 ? 0 : null)}>
                    {body}
                    <ChevronRightIcon size={16} className="-mr-0.5 shrink-0 text-muted-foreground" />
                  </Menu.Item>
                ) : item.checked === undefined ? (
                  <Menu.Item {...shared} closeOnClick={after === "close"} onClick={(event) => pick(event.detail === 0)}>
                    {body}
                  </Menu.Item>
                ) : (
                  <Menu.CheckboxItem {...shared} checked={item.checked} closeOnClick={after === "close"} onClick={(event) => pick(event.detail === 0)}>
                    {body}
                    <CheckIcon size={18} className={cn("shrink-0 transition-[opacity,scale] duration-150 motion-reduce:transition-none", !item.checked && "scale-50 opacity-0")} />
                  </Menu.CheckboxItem>
                )}
              </React.Fragment>
            );
          })}
        </Menu.Group>
      </div>
    </div>
  );
}
