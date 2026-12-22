"use client";

import * as React from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Dialog } from "@base-ui/react/dialog";
import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { ChevronDownIcon, MenuIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface MegaNavItem {
  label: string;
  href: string;
  note?: string;
  /** Picture that shows while this item is pointed at. */
  art?: string;
}

export interface MegaNavLink {
  label: string;
  href?: string;
  items?: MegaNavItem[];
}

export interface MegaNavProps extends React.ComponentProps<"header"> {
  /** Your logo, usually a link home. */
  brand: React.ReactNode;
  links: MegaNavLink[];
  /** Sits at the end, such as a sign in link and a button. */
  children?: React.ReactNode;
  /** Milliseconds for the panel to glide between menus. */
  duration?: number;
  /** Milliseconds to rest on a word before its menu opens. */
  delay?: number;
}

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** Site header with one panel that glides between menus and shows a picture of what you point at. */
export function MegaNav({ brand, links, children, duration = 350, delay = 60, className, style, ...props }: MegaNavProps) {
  return (
    <header className={cn("@container/nav w-full bg-background text-foreground", className)} style={{ "--glide": `${duration}ms`, ...style } as React.CSSProperties} {...props}>
      <div className="flex h-16 items-center gap-6 px-5">
        <div className="shrink-0">{brand}</div>
        <NavigationMenu.Root delay={delay} closeDelay={120} className="hidden @3xl/nav:block">
          <NavigationMenu.List className="flex">
            {links.map((link) => (
              <NavigationMenu.Item key={link.label}>
                {link.items ? (
                  <>
                    <NavigationMenu.Trigger className={cn("group flex h-11 items-center gap-1 rounded-full px-3.5 text-sm font-medium select-none hover:bg-accent data-popup-open:bg-accent", focus)}>
                      {link.label}
                      <ChevronDownIcon size={14} className="text-muted-foreground transition-[rotate] duration-200 group-data-popup-open:rotate-180 motion-reduce:transition-none" />
                    </NavigationMenu.Trigger>
                    <NavigationMenu.Content
                      className={cn(
                        "w-max max-w-[calc(100vw-2.5rem)] p-2 transition-[opacity,translate] duration-(--glide) motion-reduce:transition-none",
                        EASE,
                        "data-ending-style:opacity-0 data-starting-style:opacity-0",
                        "data-starting-style:data-[activation-direction=left]:-translate-x-1/3 data-starting-style:data-[activation-direction=right]:translate-x-1/3",
                        "data-ending-style:data-[activation-direction=left]:translate-x-1/3 data-ending-style:data-[activation-direction=right]:-translate-x-1/3",
                      )}
                    >
                      <Panel items={link.items} />
                    </NavigationMenu.Content>
                  </>
                ) : (
                  <NavigationMenu.Link href={link.href} className={cn("flex h-11 items-center rounded-full px-3.5 text-sm font-medium hover:bg-accent", focus)}>
                    {link.label}
                  </NavigationMenu.Link>
                )}
              </NavigationMenu.Item>
            ))}
          </NavigationMenu.List>
          <NavigationMenu.Portal>
            <NavigationMenu.Positioner
              sideOffset={8}
              align="start"
              collisionPadding={20}
              collisionAvoidance={{ side: "none" }}
              className={cn("z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-(--glide) before:absolute before:inset-x-0 before:-top-2 before:h-2 data-instant:transition-none motion-reduce:transition-none", EASE)}
              style={{ "--glide": `${duration}ms` } as React.CSSProperties}
            >
              <NavigationMenu.Popup
                className={cn(
                  "relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) rounded-3xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale,width,height] duration-(--glide) data-ending-style:scale-97 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none",
                  EASE,
                )}
              >
                <NavigationMenu.Viewport className="relative size-full overflow-hidden rounded-3xl" />
              </NavigationMenu.Popup>
            </NavigationMenu.Positioner>
          </NavigationMenu.Portal>
        </NavigationMenu.Root>
        <div className="ml-auto flex items-center gap-2">
          {children}
          <Small brand={brand} links={links} />
        </div>
      </div>
    </header>
  );
}

function Panel({ items }: { items: MegaNavItem[] }) {
  const [at, setAt] = React.useState(0);
  const hasArt = items.some((item) => item.art);
  return (
    <div className="flex gap-2">
      <ul className={cn("grid content-start", hasArt ? "w-72" : "w-80")}>
        {items.map((item, i) => (
          <li key={item.label}>
            <NavigationMenu.Link href={item.href} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} className={cn("block rounded-2xl px-3.5 py-2.5 text-sm hover:bg-accent", focus)}>
              <span className="block font-medium">{item.label}</span>
              {item.note && <span className="mt-0.5 block leading-5 text-muted-foreground">{item.note}</span>}
            </NavigationMenu.Link>
          </li>
        ))}
      </ul>
      {hasArt && (
        <div aria-hidden className="relative hidden min-h-56 w-64 overflow-hidden rounded-2xl bg-muted sm:block">
          {items.map(
            (item, i) =>
              item.art && (
                <img
                  key={item.label}
                  src={item.art}
                  alt=""
                  className={cn("absolute inset-0 size-full object-cover transition-[opacity,scale] duration-400 ease-out motion-reduce:transition-none", i === at ? "opacity-100" : "scale-106 opacity-0")}
                />
              ),
          )}
        </div>
      )}
    </div>
  );
}

/** Below 48rem the menu takes the whole screen and its groups open in place. */
function Small({ brand, links }: Pick<MegaNavProps, "brand" | "links">) {
  const [open, setOpen] = React.useState(false);
  const row = cn("flex min-h-14 w-full items-center justify-between text-left text-2xl font-semibold tracking-tight rounded-lg", focus);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Open the menu" className={cn("-mr-2 grid size-11 place-items-center rounded-full hover:bg-accent @3xl/nav:hidden", focus)}>
        <MenuIcon size={22} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-background text-foreground outline-none transition-[opacity,translate] duration-250 ease-out data-ending-style:-translate-y-3 data-ending-style:opacity-0 data-starting-style:-translate-y-3 data-starting-style:opacity-0 motion-reduce:transition-none">
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-16 shrink-0 items-center justify-between px-5">
            {brand}
            <Dialog.Close aria-label="Close the menu" className={cn("-mr-2 grid size-11 place-items-center rounded-full hover:bg-accent", focus)}>
              <XmarkIcon size={22} />
            </Dialog.Close>
          </div>
          <nav aria-label="Menu" className="px-5 pt-4 pb-10">
            <ul className="divide-y">
              {links.map((link) => (
                <li key={link.label} className="py-1">
                  {link.items ? (
                    <Collapsible.Root>
                      <Collapsible.Trigger className={cn("group", row)}>
                        {link.label}
                        <ChevronDownIcon size={20} className="text-muted-foreground transition-[rotate] duration-200 group-data-panel-open:rotate-180 motion-reduce:transition-none" />
                      </Collapsible.Trigger>
                      <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-250 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
                        <ul className="pb-4">
                          {link.items.map((item) => (
                            <li key={item.label}>
                              <a href={item.href} onClick={() => setOpen(false)} className={cn("flex min-h-14 items-center gap-3.5 rounded-xl py-2", focus)}>
                                {item.art && <img src={item.art} alt="" className="size-12 rounded-xl object-cover" />}
                                <span>
                                  <span className="block font-medium">{item.label}</span>
                                  {item.note && <span className="block text-sm text-muted-foreground">{item.note}</span>}
                                </span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </Collapsible.Panel>
                    </Collapsible.Root>
                  ) : (
                    <a href={link.href} onClick={() => setOpen(false)} className={row}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
