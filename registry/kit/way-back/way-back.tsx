"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { ChevronRightIcon, DotsIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href: string;
  icon?: React.ReactNode;
  /** Pages inside this one. They open from the arrow after it. */
  inside?: { label: string; href: string }[];
}

export interface WayBackProps extends React.ComponentProps<"nav"> {
  /** From the first page to the one you are on. */
  trail: Crumb[];
  /** Your router's link, such as `Link` from next/link. */
  linkAs?: React.ElementType;
  label?: string;
}

/** Breadcrumb that also goes sideways. Each arrow opens what else is in there, and the middle folds away when space runs out. */
export function WayBack({ ref, trail, linkAs: Link = "a", label = "Breadcrumb", className, ...props }: WayBackProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const ruler = React.useRef<HTMLSpanElement>(null);
  const [folded, setFolded] = React.useState(0);
  const here = trail.length - 1;

  React.useLayoutEffect(() => {
    const [nav, line] = [root.current!, ruler.current!];
    const measure = () => {
      const wide = Array.from(line.children, (node) => (node as HTMLElement).offsetWidth);
      const room = nav.clientWidth;
      let total = wide.reduce((sum, one) => sum + one, 0);
      let fold = 0;
      // The first and the last stay. The ones after the first go in the drawer, oldest first.
      while (total > room && fold < trail.length - 2) {
        if (!fold) total += 44;
        total -= wide[1 + fold];
        fold++;
      }
      setFolded(fold);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(nav);
    resize.observe(line);
    return () => resize.disconnect();
  }, [trail]);

  const step = "flex h-11 min-w-0 items-center gap-2 rounded-lg px-2 whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const face = (crumb: Crumb) => (
    <>
      {crumb.icon}
      <span className="truncate">{crumb.label}</span>
    </>
  );
  const popup = (children: React.ReactNode, heading?: string) => (
    <Menu.Portal>
      <Menu.Positioner align="start" alignOffset={-8} sideOffset={2} collisionPadding={8} className="z-50">
        <Menu.Popup className="max-h-(--available-height) max-w-72 min-w-44 origin-(--transform-origin) overflow-y-auto rounded-xl border bg-popover p-1.5 text-sm text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:opacity-0 data-starting-style:scale-96 data-starting-style:opacity-0 motion-reduce:transition-none">
          {heading ? (
            <Menu.Group>
              <Menu.GroupLabel className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">{heading}</Menu.GroupLabel>
              {children}
            </Menu.Group>
          ) : (
            children
          )}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
  const row = "flex min-h-10 items-center gap-2 rounded-lg px-2.5 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground aria-[current]:font-medium";
  const arrow = (crumb: Crumb, next?: Crumb) =>
    crumb.inside?.length ? (
      <Menu.Root>
        <Menu.Trigger aria-label={`Inside ${crumb.label}`} className="group/arrow grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-secondary data-popup-open:text-foreground">
          <ChevronRightIcon size={16} className="transition-transform duration-200 group-data-popup-open/arrow:rotate-90 motion-reduce:transition-none" />
        </Menu.Trigger>
        {popup(
          crumb.inside.map((page) => (
            <Menu.LinkItem key={page.href} render={<Link href={page.href} />} closeOnClick aria-current={page.href === next?.href || undefined} className={row}>
              {page.label}
              {page.href === next?.href && <span aria-hidden className="ml-auto size-1.5 rounded-full bg-current" />}
            </Menu.LinkItem>
          )),
          crumb.label,
        )}
      </Menu.Root>
    ) : (
      next && <ChevronRightIcon aria-hidden size={16} className="mx-1.5 shrink-0 text-muted-foreground" />
    );

  return (
    <nav ref={root} aria-label={label} className={cn("relative w-full text-sm", className)} {...props}>
      <ol className="flex min-w-0 items-center overflow-clip [overflow-clip-margin:4px]">
        {trail.map((crumb, i) => {
          if (i > 1 && i <= folded) return null;
          const drawer = folded > 0 && i === 1;
          return (
            <li key={crumb.href} className={cn("flex items-center", i === here || folded >= trail.length - 2 ? "min-w-0" : "shrink-0", i === 0 && "shrink-0")}>
              {drawer ? (
                <Menu.Root>
                  <Menu.Trigger aria-label={`${folded} more ${folded === 1 ? "page" : "pages"} in between`} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-secondary">
                    <DotsIcon size={18} />
                  </Menu.Trigger>
                  {popup(
                    trail.slice(1, folded + 1).map((page, depth) => (
                      <Menu.LinkItem key={page.href} render={<Link href={page.href} />} closeOnClick className={row} style={{ paddingLeft: 10 + depth * 14 }}>
                        {page.label}
                      </Menu.LinkItem>
                    )),
                  )}
                </Menu.Root>
              ) : i === here ? (
                <Link href={crumb.href} aria-current="page" className={cn(step, "font-medium")}>
                  {face(crumb)}
                </Link>
              ) : (
                <Link href={crumb.href} className={cn(step, "text-muted-foreground hover:text-foreground")}>
                  {face(crumb)}
                </Link>
              )}
              {arrow(drawer ? trail[folded] : crumb, trail[(drawer ? folded : i) + 1])}
            </li>
          );
        })}
      </ol>
      <span className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden" aria-hidden>
        <span ref={ruler} className="flex w-max">
          {trail.map((crumb, i) => (
            <span key={crumb.href} className={cn(step, i < here || crumb.inside?.length ? "pr-9" : "", i === here && "font-medium")}>
              {face(crumb)}
            </span>
          ))}
        </span>
      </span>
    </nav>
  );
}
