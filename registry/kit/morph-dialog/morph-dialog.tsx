"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface MorphDialogProps extends Omit<React.ComponentProps<typeof Dialog.Root>, "children"> {
  /** Time to grow from the card to the dialog, in milliseconds. Closing is a third faster. */
  duration?: number;
  /** Overshoot of the movement. 0 lands flat. */
  bounce?: number;
  /** Darkness of the page behind. */
  dim?: number;
  children: React.ReactNode;
}

const Morph = React.createContext<{
  trigger: React.RefObject<HTMLButtonElement | null>;
  open: boolean;
  duration: number;
  bounce: number;
  dim: number;
} | null>(null);

function useMorph() {
  const value = React.useContext(Morph);
  if (!value) throw new Error("Use this part inside <MorphDialog>.");
  return value;
}

/** A dialog that grows out of the card you pressed, and returns to it. */
export function MorphDialog({
  duration = 420,
  bounce = 0.12,
  dim = 0.45,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: MorphDialogProps) {
  const [inner, setInner] = React.useState(defaultOpen);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const open = controlled ?? inner;
  return (
    <Morph value={{ trigger, open, duration, bounce, dim }}>
      <Dialog.Root
        open={open}
        onOpenChange={(next, details) => {
          setInner(next);
          onOpenChange?.(next, details);
        }}
        {...props}
      >
        {children}
      </Dialog.Root>
    </Morph>
  );
}

/** The card. It stays in place, hidden, while its dialog is open. */
export function MorphDialogTrigger({ className, ref, ...props }: React.ComponentProps<typeof Dialog.Trigger>) {
  const { trigger, open } = useMorph();
  React.useImperativeHandle(ref, () => trigger.current!);
  return (
    <Dialog.Trigger
      ref={trigger}
      data-lifted={open || undefined}
      className={cn(
        "block overflow-hidden rounded-2xl border bg-card text-left text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-lifted:opacity-0",
        className as string,
      )}
      {...props}
    />
  );
}

/** Writes where the dialog starts from: the place, size and corners of its card. */
function aim(card: HTMLElement | null, popup: HTMLElement | null) {
  if (!card || !popup) return;
  const box = card.getBoundingClientRect();
  // offset values ignore the running transform, so this is right even mid flight.
  const scale = box.width / popup.offsetWidth;
  const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) / scale;
  const crop = Math.max(0, popup.offsetHeight - box.height / scale);
  popup.style.setProperty("--from", `translate(${box.left - popup.offsetLeft}px, ${box.top - popup.offsetTop}px) scale(${scale})`);
  popup.style.setProperty("--crop", `inset(0 0 ${crop}px 0 round ${radius}px)`);
}

/** Hands the element to a ref that came in from outside. */
function share<T>(ref: React.Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}

export function MorphDialogContent({ className, children, ref, ...props }: React.ComponentProps<typeof Dialog.Popup>) {
  const { trigger, open, duration, bounce, dim } = useMorph();
  const popup = React.useRef<HTMLDivElement | null>(null);

  React.useLayoutEffect(() => {
    if (!open) aim(trigger.current, popup.current);
  }, [open, trigger]);

  const easing = `cubic-bezier(0.3, ${1 + bounce * 2}, 0.4, 1)`;
  const time = open ? duration : Math.round(duration * 0.67);

  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        className="fixed inset-0 z-50 bg-black transition-opacity data-ending-style:opacity-0! data-starting-style:opacity-0!"
        style={{ opacity: dim, transitionDuration: `${time}ms` }}
      />
      <Dialog.Popup
        ref={(node: HTMLDivElement | null) => {
          popup.current = node;
          share(ref, node);
          if (!node) return;
          // Measuring paints one frame at full size. Hold the transition until the start point is known.
          node.style.transitionProperty = "none";
          aim(trigger.current, node);
          node.getBoundingClientRect();
          node.style.transitionProperty = "";
        }}
        className={cn(
          "fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] origin-top-left overflow-auto rounded-3xl bg-card text-card-foreground outline-none",
          "[clip-path:inset(0_0_0_0_round_1.5rem)] [transition-property:transform,clip-path]",
          "data-ending-style:[clip-path:var(--crop)] data-ending-style:[transform:var(--from)] data-starting-style:[clip-path:var(--crop)] data-starting-style:[transform:var(--from)]",
          "motion-reduce:[transition-property:opacity] motion-reduce:data-ending-style:transform-none motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:transform-none motion-reduce:data-starting-style:opacity-0",
          className as string,
        )}
        style={{
          transitionDuration: `${time}ms`,
          transitionTimingFunction: open ? `${easing}, cubic-bezier(0.3, 0.9, 0.3, 1)` : "cubic-bezier(0.4, 0, 0.1, 1)",
        }}
        {...props}
      >
        {children}
        <Dialog.Close
          aria-label="Close"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur-sm outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XmarkIcon size={20} />
        </Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}

export const MorphDialogTitle = Dialog.Title;
export const MorphDialogDescription = Dialog.Description;
