"use client";

import * as React from "react";
import { ContextMenu } from "@base-ui/react/context-menu";
import { DotsIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface NearHandItem {
  label: string;
  icon?: React.ReactNode;
  /** The shortcut, written the way people read it, such as "⌘ D". The menu shows it and does not listen for it. */
  keys?: string;
  /** For actions that delete or leave. */
  danger?: boolean;
  disabled?: boolean;
  /** Draws a line above the row. */
  divide?: boolean;
  onSelect?: () => void;
}

export interface NearHandProps extends React.ComponentProps<"div"> {
  /** Name of the thing the menu belongs to, for the button and for screen readers. */
  label: string;
  /** The three to five actions people use most. They sit in one row, right where the pointer is. */
  quick?: NearHandItem[];
  items: NearHandItem[];
  /** Shows a small button with the same menu, for people who never right click. */
  button?: boolean;
  /** Raises the thing while its menu is open, so it is clear what the menu is about. */
  lift?: boolean;
}

const ROW = "flex min-h-10 cursor-default items-center gap-3 rounded-xl px-3 text-sm outline-none select-none data-disabled:opacity-45 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4.5";
const DANGER = "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive";

/** A menu that opens where you right click, or press and hold, with the usual actions already under your hand. */
export function NearHand({ label, quick = [], items, button = true, lift = true, className, children, ...props }: NearHandProps) {
  const [open, setOpen] = React.useState(false);
  const more = React.useRef<HTMLButtonElement>(null);
  const byButton = React.useRef(false);

  return (
    <ContextMenu.Root open={open} onOpenChange={setOpen}>
      <ContextMenu.Trigger
        render={
          <div
            data-open={open || undefined}
            className={cn("group/near relative [-webkit-touch-callout:none]", lift && "transition-[scale,filter] duration-300 ease-[cubic-bezier(0.25,1.4,0.4,1)] data-open:z-10 data-open:scale-103 data-open:drop-shadow-xl motion-reduce:transition-none", className)}
            {...props}
          />
        }
      >
        {children}
        {button && (
          <button
            ref={more}
            type="button"
            aria-label={`More for ${label}`}
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={(event) => {
              // The same menu, opened from the corner of the button.
              const box = event.currentTarget.getBoundingClientRect();
              byButton.current = true;
              event.currentTarget.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: box.left + 8, clientY: box.bottom + 4 }));
            }}
            className="absolute top-2 right-2 grid size-9 place-items-center rounded-full border bg-background text-foreground opacity-0 shadow-sm transition-opacity duration-150 outline-none group-hover/near:opacity-100 group-data-open/near:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:opacity-100"
          >
            <DotsIcon size={18} />
          </button>
        )}
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="z-50" sideOffset={2} collisionPadding={8}>
          <ContextMenu.Popup
            aria-label={label}
            finalFocus={() => {
              const back = byButton.current ? more.current : null;
              byButton.current = false;
              return back ?? true;
            }}
            onKeyDown={(event) => {
              // Left and right walk along the quick row. Up and down already work everywhere.
              const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
              const row = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-quick]:not([data-disabled])"));
              const at = row.indexOf(event.target as HTMLElement);
              if (!by || at < 0) return;
              event.preventDefault();
              event.stopPropagation();
              row[(at + by + row.length) % row.length].focus();
            }}
            className="w-60 max-w-[calc(100vw-1rem)] origin-(--transform-origin) rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.25,1.3,0.45,1)] data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-100 data-ending-style:ease-in data-starting-style:scale-80 data-starting-style:opacity-0 motion-reduce:transition-none"
          >
            {quick.length > 0 && (
              <div className="mb-1.5 flex gap-1 border-b pb-1.5">
                {quick.map((item) => (
                  <ContextMenu.Item
                    key={item.label}
                    data-quick=""
                    disabled={item.disabled}
                    onClick={item.onSelect}
                    className={cn("flex min-w-0 flex-1 cursor-default flex-col items-center gap-1 rounded-xl px-1 pt-2.5 pb-1.5 text-xs outline-none select-none data-disabled:opacity-45 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-5", item.danger && DANGER)}
                  >
                    {item.icon}
                    <span className="max-w-full truncate">{item.label}</span>
                  </ContextMenu.Item>
                ))}
              </div>
            )}
            {items.map((item) => (
              <React.Fragment key={item.label}>
                {item.divide && <ContextMenu.Separator className="mx-3 my-1.5 h-px bg-border" />}
                <ContextMenu.Item disabled={item.disabled} onClick={item.onSelect} className={cn(ROW, item.danger && DANGER)}>
                  {item.icon}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.keys && <kbd className="font-sans text-xs text-current opacity-65">{item.keys}</kbd>}
                </ContextMenu.Item>
              </React.Fragment>
            ))}
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
