"use client";

import * as React from "react";
import { Drawer } from "@base-ui/react/drawer";
import { XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PeekSheetProps {
  /** The element that opens the sheet, usually a button. */
  trigger: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Picture at the top. It grows when the sheet is pulled all the way up. */
  media?: React.ReactNode;
  children?: React.ReactNode;
  /** Stays at the bottom edge, for the main action. */
  footer?: React.ReactNode;
  /** Height of the first stop, in rem. */
  peek?: number;
  /** How dark the page behind gets, from 0 to 1. */
  dim?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Extra classes for the sheet itself. */
  className?: string;
}

/** A sheet with two stops: a short look first, and the whole story when you pull it up. */
export function PeekSheet({ trigger, title, description, media, children, footer, peek = 26, dim = 0.35, open, onOpenChange, className }: PeekSheetProps) {
  const stops = React.useMemo(() => [`${peek}rem`, 1], [peek]);
  const [stop, setStop] = React.useState<Drawer.Root.SnapPoint | null>(stops[0]);
  const up = stop === 1;
  const ease = "duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";

  return (
    <Drawer.Root
      snapPoints={stops}
      snapPoint={up ? 1 : stops[0]}
      onSnapPointChange={(next) => setStop(next)}
      open={open}
      onOpenChange={(next) => {
        if (next) setStop(stops[0]);
        onOpenChange?.(next);
      }}
    >
      <Drawer.Trigger render={trigger} />
      <Drawer.Portal>
        <Drawer.Backdrop
          className={cn("fixed inset-0 z-50 bg-black transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0", ease)}
          style={{ opacity: `calc(${dim} * (1 - var(--drawer-swipe-progress, 0)))` }}
        />
        <Drawer.Viewport className="fixed inset-0 z-50 flex touch-none items-end justify-center">
          <Drawer.Popup
            data-up={up || undefined}
            className={cn(
              "group/sheet relative flex h-[calc(100dvh-1.5rem)] w-full max-w-xl touch-none flex-col rounded-t-3xl bg-popover text-popover-foreground shadow-2xl outline-none transition-transform",
              "[transform:translateY(calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y)))] data-swiping:select-none data-swiping:duration-0",
              "data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)]",
              // Covers the gap below when the sheet is pulled past its top stop.
              "after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-inherit",
              ease,
              className,
            )}
            style={{ paddingBottom: "max(0px, calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y)))" }}
          >
            <div aria-hidden className="absolute top-2.5 left-1/2 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.18)]" />
            <Drawer.Close aria-label="Close" className="absolute top-4 right-4 z-10 grid size-10 place-items-center rounded-full bg-popover/90 outline-none hover:bg-popover focus-visible:ring-3 focus-visible:ring-ring">
              <XmarkIcon size={18} />
            </Drawer.Close>
            {media && (
              <div className={cn("relative shrink-0 overflow-hidden rounded-t-3xl transition-[height] *:absolute *:inset-x-0 *:top-1/2 *:h-80 *:w-full *:-translate-y-1/2 *:object-cover", ease, up ? "h-80 max-h-[45%]" : "h-36")}>
                {media}
              </div>
            )}
            <Drawer.Content className={cn("min-h-0 flex-1 px-6 pt-5 pb-6", up ? "touch-auto overflow-y-auto overscroll-contain" : "overflow-hidden mask-b-from-[calc(100%-2.5rem)]")}>
              <Drawer.Title className={cn("origin-left text-2xl font-semibold tracking-tight text-balance transition-[scale]", ease, up && "scale-115")}>{title}</Drawer.Title>
              {description && <Drawer.Description className="mt-1.5 text-muted-foreground">{description}</Drawer.Description>}
              {children}
            </Drawer.Content>
            {!up && (
              <button type="button" onClick={() => setStop(1)} className="mx-6 mb-3 h-11 shrink-0 rounded-full text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                Show more
              </button>
            )}
            {footer && <div className="shrink-0 border-t bg-popover px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
