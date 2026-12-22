"use client";

import * as React from "react";
import { Toast } from "@base-ui/react/toast";
import { XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ToastNote {
  /** A function gets the number of times this group has fired, so five messages can become one. */
  title: React.ReactNode | ((count: number) => React.ReactNode);
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** Notes with the same group update one toast in place of adding another. */
  group?: string;
  action?: { label: string; onClick: (count: number) => void };
}

export interface ToastStackProps {
  children?: React.ReactNode;
  /** Edge the toasts come from. */
  position?: "bottom-right" | "bottom-center" | "top-center";
  /** Milliseconds before a toast leaves. 0 keeps it. */
  timeout?: number;
  /** Most toasts visible at once. */
  limit?: number;
  /** How far each toast behind the first one sticks out, in pixels. */
  peek?: number;
}

let serial = 0;

type Extra = { icon?: React.ReactNode; count: number; group?: string };

/** Wrap your app once, then call useToast anywhere inside. */
export function ToastStack({ children, position = "bottom-right", timeout = 5000, limit = 4, peek = 10 }: ToastStackProps) {
  return (
    <Toast.Provider timeout={timeout} limit={limit}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          className={cn(
            "fixed z-50 w-[calc(100vw-2rem)] max-w-96 outline-none",
            position === "bottom-right" && "right-4 bottom-4 sm:right-6 sm:bottom-6",
            position === "bottom-center" && "bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6",
            position === "top-center" && "top-4 left-1/2 -translate-x-1/2 sm:top-6",
          )}
        >
          <Stack top={position === "top-center"} peek={peek} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

/** Returns a function that shows a toast. */
export function useToast() {
  const { add, close, toasts } = Toast.useToastManager<Extra>();
  const latest = React.useRef(toasts);
  React.useEffect(() => {
    latest.current = toasts;
  }, [toasts]);

  return React.useCallback(
    ({ title, description, icon, group, action }: ToastNote) => {
      const before = group ? latest.current.find((toast) => toast.data?.group === group && toast.transitionStatus !== "ending") : undefined;
      const count = (before?.data?.count ?? 0) + 1;
      // A group that is already in front updates in place. One that got buried comes back on top.
      const front = before && latest.current[0] === before;
      if (before && !front) close(before.id);
      const id = front ? before.id : `note-${(serial += 1)}`;
      return add({
        id,
        title: typeof title === "function" ? title(count) : title,
        description,
        data: { icon, count, group },
        actionProps: action && { children: action.label, onClick: () => (action.onClick(count), close(id)) },
      });
    },
    [add, close],
  );
}

function Stack({ top, peek }: { top: boolean; peek: number }) {
  const { toasts } = Toast.useToastManager<Extra>();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={top ? ["up", "right", "left"] : ["down", "right"]}
      className={cn(
        "absolute right-0 left-0 z-[calc(100-var(--toast-index))] h-(--front) rounded-2xl border bg-popover text-popover-foreground shadow-lg outline-none select-none",
        "[--front:var(--toast-frontmost-height,var(--toast-height))] [--shrink:calc(1-max(0,1-var(--toast-index)*0.06))]",
        "transition-[transform,opacity,height] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-3 focus-visible:ring-ring/50 data-swiping:duration-0 motion-reduce:transition-none",
        "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+var(--toast-index)*var(--peek)*var(--side)))_scale(calc(1-var(--shrink)))]",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc((var(--toast-offset-y)+var(--toast-index)*0.6rem)*var(--side)+var(--toast-swipe-movement-y)))]",
        "data-limited:opacity-0 data-ending-style:opacity-0 data-starting-style:opacity-0",
        "data-starting-style:[transform:translateY(calc(120%*var(--side)*-1))]",
        "data-ending-style:[transform:translateY(calc(120%*var(--side)*-1))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+110%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-110%))]",
        // Keeps the stack open while the pointer crosses the gap between two toasts.
        "after:absolute after:inset-x-0 after:h-4",
        top ? "top-0 origin-bottom after:top-full" : "bottom-0 origin-top after:bottom-full",
      )}
      style={{ "--side": top ? 1 : -1, "--peek": `${peek}px` } as React.CSSProperties}
    >
      <Toast.Content className="flex min-h-16 items-center gap-3 overflow-hidden py-3 pr-2 pl-4 transition-opacity duration-300 data-behind:opacity-0 data-expanded:opacity-100">
        {toast.data?.icon && <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted">{toast.data.icon}</span>}
        <div className="min-w-0 flex-1">
          <Toast.Title className="text-sm font-medium">
            <span key={toast.data?.count} className="inline-block transition-[opacity,translate] duration-250 motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0">
              {toast.title}
            </span>
          </Toast.Title>
          <Toast.Description className="text-sm text-muted-foreground" />
        </div>
        <Toast.Action className="h-10 shrink-0 rounded-full px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50" />
        <Toast.Close aria-label="Dismiss" className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <XmarkIcon size={16} />
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}
