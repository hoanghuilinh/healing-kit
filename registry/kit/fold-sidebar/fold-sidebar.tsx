"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Tooltip } from "@base-ui/react/tooltip";
import { MenuIcon, SidebarLeftIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FoldSidebarItem {
  label: string;
  icon: React.ReactNode;
  href: string;
  /** A number to notice. Becomes a dot when the sidebar is folded. */
  count?: number;
}

export interface FoldSidebarProps extends Omit<React.ComponentProps<"div">, "title"> {
  name: string;
  /** Your mark, about 28 pixels. It stays in place when the sidebar folds. */
  mark: React.ReactNode;
  groups: { label?: string; items: FoldSidebarItem[] }[];
  /** The `href` of the page people are on. */
  current?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width to start with when open, in pixels. People can drag it. */
  width?: number;
  /** Letter that folds it together with Ctrl or Command. */
  hotkey?: string;
  /** Your router link. Default is a plain anchor. */
  link?: React.ElementType;
}

const FOLDED = 68;
const [LEAST, MOST] = [190, 360];
const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** App sidebar you fold by dragging its edge. Icons never move, so the eye keeps its place. */
export function FoldSidebar({ name, mark, groups, current, open: controlled, defaultOpen = true, onOpenChange, width = 248, hotkey = "b", link = "a", className, children, ...props }: FoldSidebarProps) {
  const [inner, setInner] = React.useState(defaultOpen);
  const open = controlled ?? inner;
  const [size, setSize] = React.useState<number | null>(null);
  const [drag, setDrag] = React.useState<number | null>(null);
  const full = size ?? width;
  const shown = drag !== null ? (drag < LEAST - 50 ? FOLDED : Math.min(MOST, Math.max(LEAST, drag))) : open ? full : FOLDED;
  const wide = shown > FOLDED;
  const aside = React.useRef<HTMLElement>(null);

  const setOpen = (next: boolean) => {
    setInner(next);
    onOpenChange?.(next);
  };
  const flip = React.useEffectEvent(() => setOpen(!open));
  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== hotkey || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      flip();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [hotkey]);

  const drop = () => {
    if (drag === null) return;
    if (wide) setSize(shown);
    if (wide !== open) setOpen(wide);
    setDrag(null);
  };

  return (
    <div className={cn("@container/shell w-full", className)} {...props}>
      <div className="flex min-h-[inherit] flex-col @2xl/shell:flex-row">
        <div className="flex h-16 shrink-0 items-center gap-1 border-b px-3 @2xl/shell:hidden">
          <Drawer>{(close) => <Nav {...{ name, mark, groups, current, link }} wide onPick={close} />}</Drawer>
          <span className="font-semibold">{name}</span>
        </div>
        <aside
          ref={aside}
          data-folded={!wide || undefined}
          style={{ width: shown }}
          className={cn("sticky top-0 hidden h-svh max-h-full shrink-0 self-start border-r bg-muted/40 @2xl/shell:block", drag === null && "transition-[width] duration-300 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none")}
        >
          <Nav {...{ name, mark, groups, current, link }} wide={wide} onFold={() => setOpen(!open)} hotkey={hotkey} />
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Sidebar width"
            aria-valuemin={FOLDED}
            aria-valuemax={MOST}
            aria-valuenow={Math.round(shown)}
            tabIndex={0}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              setDrag(shown);
            }}
            onPointerMove={(event) => drag !== null && setDrag(event.clientX - aside.current!.getBoundingClientRect().left)}
            onPointerUp={drop}
            onPointerCancel={() => setDrag(null)}
            onDoubleClick={() => setOpen(!open)}
            onKeyDown={(event) => {
              const by = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
              if (event.key !== "Enter" && !by) return;
              if (!by || (!open && by > 0)) setOpen(!open);
              else if (!open) return;
              else if (full + by < LEAST) setOpen(false);
              else setSize(Math.min(MOST, full + by));
              event.preventDefault();
            }}
            className="group absolute inset-y-0 -right-2 z-10 w-4 cursor-col-resize touch-none outline-none"
          >
            <span className={cn("absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ring opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100", drag !== null && "opacity-100")} />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

interface NavProps extends Pick<FoldSidebarProps, "name" | "mark" | "groups" | "current" | "link"> {
  wide: boolean;
  hotkey?: string;
  onFold?: () => void;
  onPick?: () => void;
}

function Nav({ name, mark, groups, current, link: Link = "a", wide, hotkey, onFold, onPick }: NavProps) {
  // Labels keep their full width and fade, so words never wrap or get squeezed on the way.
  const label = cn("min-w-0 flex-1 truncate text-left transition-opacity duration-200 motion-reduce:transition-none", !wide && "opacity-0");
  const row = cn("relative flex h-11 w-full items-center overflow-clip rounded-xl text-sm hover:bg-accent hover:text-accent-foreground", focus);
  const icon = "relative grid size-11 shrink-0 place-items-center";
  return (
    <Tooltip.Provider delay={200}>
      <div className="flex h-full flex-col overflow-hidden px-3 py-2.5">
        <div className="flex h-11 shrink-0 items-center font-semibold">
          <span className={icon}>{mark}</span>
          <span className={cn(label, "pl-1")}>{name}</span>
        </div>
        <nav aria-label={name} className="mt-3 -mr-3 flex-1 overflow-x-hidden overflow-y-auto pr-3">
          {groups.map((group, g) => (
            <div key={group.label ?? g} role="group" aria-label={group.label}>
              {group.label && (
                <p aria-hidden className="relative flex h-9 items-end px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                  <span className={label}>{group.label}</span>
                  <span className={cn("absolute inset-x-3 top-1/2 h-px bg-border transition-opacity duration-200 motion-reduce:transition-none", wide && "opacity-0")} />
                </p>
              )}
              <ul className="grid grid-cols-1 gap-0.5">
                {group.items.map((item) => (
                  <li key={item.label}>
                    <Tooltip.Root disabled={wide}>
                      <Tooltip.Trigger
                        render={<Link href={item.href} />}
                        onClick={onPick}
                        aria-label={`${item.label}${item.count ? `, ${item.count}` : ""}`}
                        aria-current={item.href === current ? "page" : undefined}
                        className={cn(row, "text-foreground/80 aria-[current]:bg-accent aria-[current]:font-medium aria-[current]:text-accent-foreground")}
                      >
                        <span className={icon}>
                          {item.icon}
                          {!!item.count && <span className={cn("absolute top-2.5 right-2.5 size-2 rounded-full bg-primary ring-2 ring-background transition-[scale] duration-200 motion-reduce:transition-none", wide && "scale-0")} />}
                        </span>
                        <span className={label}>{item.label}</span>
                        {!!item.count && <span className={cn("px-3 text-muted-foreground tabular-nums transition-opacity duration-200 motion-reduce:transition-none", !wide && "opacity-0")}>{item.count}</span>}
                      </Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Positioner side="right" sideOffset={10} className="z-50">
                          <Tooltip.Popup className="origin-(--transform-origin) rounded-lg bg-foreground px-2.5 py-1.5 text-[0.8125rem] font-medium text-background transition-[opacity,scale] duration-100 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-95 data-starting-style:opacity-0">
                            {item.label}
                            {!!item.count && <span className="ml-2 opacity-70">{item.count}</span>}
                          </Tooltip.Popup>
                        </Tooltip.Positioner>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {onFold && (
          <button type="button" onClick={onFold} aria-expanded={wide} aria-label={wide ? "Fold the sidebar" : "Open the sidebar"} className={cn(row, "mt-2 shrink-0 text-muted-foreground")}>
            <span className={icon}>
              <SidebarLeftIcon size={20} />
            </span>
            <span className={label}>Fold</span>
            <kbd className={cn("px-3 font-sans text-xs transition-opacity duration-200 motion-reduce:transition-none", !wide && "opacity-0")}>Ctrl {hotkey?.toUpperCase()}</kbd>
          </button>
        )}
      </div>
    </Tooltip.Provider>
  );
}

/** On a phone the same list slides in over the page. */
function Drawer({ children }: { children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Open the menu" className={cn("grid size-11 place-items-center rounded-full hover:bg-accent", focus)}>
        <MenuIcon size={22} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-250 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-background text-foreground shadow-xl outline-none transition-[translate] duration-250 ease-out data-ending-style:-translate-x-full data-starting-style:-translate-x-full motion-reduce:transition-none">
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <Dialog.Close aria-label="Close the menu" className={cn("absolute top-2.5 right-2.5 z-10 grid size-11 place-items-center rounded-full hover:bg-accent", focus)}>
            <XmarkIcon size={20} />
          </Dialog.Close>
          {children(() => setOpen(false))}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
