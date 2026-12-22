"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { MenuIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface WallLink {
  label: string;
  href: string;
  /** Fills the wall while this link is pointed at. */
  art?: string;
  /** A few words that show next to the link while it is pointed at. */
  note?: string;
}

export interface WholeWallProps extends Omit<React.ComponentProps<"button">, "children"> {
  links: WallLink[];
  /** href of the page you are on. Its picture is up when the menu opens. */
  current?: string;
  label?: string;
  /** Sits at the bottom of the wall, such as an address or a phone number. */
  children?: React.ReactNode;
  /** Milliseconds for the wall to come down. */
  duration?: number;
  /** How dark the picture gets behind the words, from 0 to 1. */
  shade?: number;
}

const EASE = "ease-[cubic-bezier(0.7,0,0.15,1)]";

/** A menu that takes the whole screen. The page you point at fills the wall behind the words. */
export function WholeWall({ links, current, label = "Menu", children, duration = 650, shade = 0.55, className, ...props }: WholeWallProps) {
  const start = Math.max(0, links.findIndex((link) => link.href === current));
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState(start);
  /** Pictures that have been up, oldest first. Each one is unrolled over the last. */
  const [pile, setPile] = React.useState([start]);
  const list = React.useRef<HTMLUListElement>(null);

  const point = (index: number) => {
    setAt(index);
    if (links[index].art && pile.at(-1) !== index) setPile([...pile.filter((one) => one !== index).slice(-3), index]);
  };
  const keys = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = Array.from(list.current!.querySelectorAll("a"));
    const from = items.indexOf(document.activeElement as HTMLAnchorElement);
    items[(from + step + items.length) % items.length].focus();
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setAt(start);
          setPile([start]);
        }
      }}
    >
      <Dialog.Trigger className={cn("inline-flex h-11 items-center gap-2.5 rounded-full border bg-background px-4.5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50", className)} {...props}>
        <MenuIcon size={18} />
        {label}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup
          onKeyDown={keys}
          initialFocus={() => list.current?.querySelectorAll("a")[start]}
          style={{ "--fall": `${duration}ms` } as React.CSSProperties}
          className={cn("fixed inset-0 z-50 overflow-hidden bg-neutral-950 text-white outline-none transition-[clip-path] duration-(--fall) [clip-path:inset(0)] data-ending-style:duration-400 data-ending-style:[clip-path:inset(0_0_100%)] data-starting-style:[clip-path:inset(0_0_100%)] motion-reduce:transition-none", EASE)}
        >
          <div aria-hidden className="absolute inset-0">
            {pile.map(
              (index) =>
                links[index]?.art && (
                  <img
                    key={index}
                    src={links[index].art}
                    alt=""
                    className={cn("absolute inset-0 size-full object-cover transition-[clip-path,scale] duration-700 [clip-path:inset(0)] motion-reduce:transition-none", EASE, pile.length > 1 && "starting:scale-112 starting:[clip-path:inset(100%_0_0)]")}
                  />
                ),
            )}
            <div className="absolute inset-0 bg-black" style={{ opacity: shade * 0.75 }} />
            <div className="absolute inset-0 bg-linear-to-t from-black to-transparent sm:bg-linear-to-r" style={{ opacity: shade }} />
          </div>
          <div className="relative flex h-full flex-col overflow-y-auto overscroll-contain p-5 sm:p-8">
            <div className="flex justify-end">
              <Dialog.Title className="sr-only">{label}</Dialog.Title>
              <Dialog.Close className="inline-flex h-11 items-center gap-2.5 rounded-full bg-white px-4.5 text-sm font-medium text-black outline-none hover:bg-white/85 focus-visible:ring-3 focus-visible:ring-white/60">
                <XmarkIcon size={18} />
                Close
              </Dialog.Close>
            </div>
            <nav aria-label={label} className="mt-auto py-10">
              <ul ref={list}>
                {links.map((link, i) => (
                  <li key={link.href} className="overflow-hidden">
                    <a
                      href={link.href}
                      aria-current={link.href === current ? "page" : undefined}
                      onPointerMove={(event) => event.pointerType === "mouse" && at !== i && point(i)}
                      onFocus={() => point(i)}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "group flex w-fit items-baseline gap-5 rounded-xl py-0.5 text-[clamp(2.75rem,min(11vw,12.5svh),7rem)] leading-[1.08] font-semibold tracking-tighter outline-none focus-visible:underline focus-visible:decoration-[0.06em] focus-visible:underline-offset-[0.12em]",
                        "transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] [[data-ending-style]_&]:translate-y-0! [[data-starting-style]_&]:translate-y-full motion-reduce:transition-none",
                        at !== i && "sm:opacity-55",
                      )}
                      style={{ transitionDelay: open ? `0ms, ${duration * 0.35 + i * 45}ms` : "0ms" }}
                    >
                      {link.label}
                      {link.note && <span className={cn("hidden text-lg font-normal tracking-normal transition-[opacity,translate] duration-300 sm:inline motion-reduce:transition-none", at !== i && "-translate-x-3 opacity-0")}>{link.note}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            {children && <div className="text-sm">{children}</div>}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
