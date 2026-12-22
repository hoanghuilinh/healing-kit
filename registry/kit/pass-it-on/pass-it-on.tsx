"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, CopyIcon, EnvelopeIcon, GripDotsIcon, QrcodeIcon, ShareRight3Icon } from "@healing-icons/react";

import { PointHere } from "@/components/ui/point-here";
import { cn } from "@/lib/utils";

export interface PassItOnPlace {
  name: string;
  icon: React.ReactNode;
  /** Where the press leads, made from the link and the title. */
  href: (link: string, title: string) => string;
}

export interface PassItOnProps extends Omit<React.ComponentProps<"button">, "title"> {
  /** Name of the page, as people will see it. */
  title: string;
  /** What to share. Leave it out for the page people are on. */
  href?: string;
  /** Picture of the page. */
  image?: string;
  /** A line of your own, for emails and for the share sheet of a phone. */
  text?: string;
  /** More ways to send it, next to email and the code. */
  places?: PassItOnPlace[];
  /** On a phone, open the share sheet people already know. */
  native?: boolean;
  /** Runs each time it is sent, with the way it went. */
  onPass?: (way: string) => void;
}

const tile = "flex h-17 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-accent";

/** A share button. It opens the card the other person will get: copy it, scan it, or drag it straight into a chat. */
export function PassItOn({ title, href, image, text, places = [], native = true, onPass, children = "Share", className, ...props }: PassItOnProps) {
  const [open, setOpen] = React.useState(false);
  const [link, setLink] = React.useState("");
  const [code, setCode] = React.useState(false);
  const [state, setState] = React.useState<"idle" | "done" | "failed">("idle");
  const card = React.useRef<HTMLDivElement>(null);
  const copy = React.useRef<HTMLButtonElement>(null);
  const twin = React.useRef<HTMLDivElement>(null);
  const address = React.useRef<HTMLParagraphElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const change = async (next: boolean) => {
    if (!next) return setOpen(false);
    const url = new URL(href ?? location.href, location.href).href;
    setLink(url);
    setCode(false);
    setState("idle");
    const data = { title, text, url };
    if (native && window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
        return onPass?.("phone");
      } catch (error) {
        // Closing the sheet is an answer too. Anything else gets the card.
        if ((error as Error).name === "AbortError") return;
      }
    }
    setOpen(true);
  };

  const take = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      setCode(false);
      setState("failed");
      // The browser said no, so have it ready for a copy by hand.
      if (address.current) getSelection()?.selectAllChildren(address.current);
      return;
    }
    setState("done");
    onPass?.("copy");
    timer.current = setTimeout(() => setState("idle"), 2200);
    const [from, to, ghost] = [card.current, copy.current, twin.current];
    if (!from || !to || !ghost || code || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A second card leaves the first one and lands in the button: that is what a copy is.
    const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const down = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.style.height = `${from.offsetHeight}px`;
    ghost.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 1, transform: `translateY(${down * 0.3}px) rotate(-3deg) scale(.86)`, offset: 0.4, easing: "cubic-bezier(.5,0,.8,.4)" },
        { opacity: 0.2, transform: `translateY(${down}px) rotate(0deg) scale(.12)` },
      ],
      { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
  };

  const drag = (event: React.DragEvent) => {
    const tag = document.createElement("a");
    tag.href = link;
    tag.textContent = title;
    event.dataTransfer.effectAllowed = "copyLink";
    event.dataTransfer.setData("text/uri-list", link);
    event.dataTransfer.setData("text/html", tag.outerHTML);
    event.dataTransfer.setData("text/plain", link);
  };

  const face = (
    <>
      {image && <img src={image} alt="" draggable={false} className="aspect-video w-full object-cover" />}
      <div className="px-4 pt-3 pb-3.5">
        <p className="leading-5.5 font-semibold text-balance">{title}</p>
        <p ref={address} className="mt-0.5 truncate text-sm text-secondary-foreground/75 select-text">
          {link}
        </p>
      </div>
    </>
  );
  const mail = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent([text, link].filter(Boolean).join("\n\n"))}`;

  return (
    <Popover.Root open={open} onOpenChange={(next) => void change(next)}>
      <Popover.Trigger
        className={cn("inline-flex h-12 items-center gap-2.5 rounded-full bg-primary px-6 font-medium text-primary-foreground outline-offset-2 outline-ring transition-[scale] focus-visible:outline-3 active:scale-97 motion-reduce:transition-none", className)}
        {...props}
      >
        <ShareRight3Icon size={19} />
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={10} collisionPadding={12} className="z-50">
          <Popover.Popup className="relative w-80 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) rounded-3xl border bg-popover p-2 text-popover-foreground shadow-xl outline-none transition-[opacity,scale,translate] duration-300 ease-[cubic-bezier(0.25,1.3,0.45,1)] data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-150 data-ending-style:ease-in data-starting-style:-translate-y-2 data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="sr-only">Share {title}</Popover.Title>
            <div className="grid transition-[grid-template-rows] duration-450 ease-[cubic-bezier(0.3,0,0,1)] motion-reduce:transition-none" style={{ gridTemplateRows: code ? "0fr 1fr" : "1fr 0fr" }}>
              <div inert={code} className={cn("min-h-0 overflow-clip rounded-2xl transition-opacity duration-300 motion-reduce:transition-none", code && "opacity-0")}>
                <div ref={card} draggable onDragStart={drag} onDragEnd={(event) => event.dataTransfer.dropEffect !== "none" && onPass?.("drag")} className="group relative cursor-grab overflow-clip rounded-2xl bg-secondary text-secondary-foreground active:cursor-grabbing">
                  {face}
                  <span className="pointer-events-none absolute top-2 right-2 hidden h-8 items-center gap-1 rounded-full bg-neutral-950/70 pr-3 pl-2 text-xs font-medium text-white backdrop-blur-sm pointer-fine:flex">
                    <GripDotsIcon size={16} /> Drag it anywhere
                  </span>
                </div>
              </div>
              <div inert={!code} className={cn("min-h-0 overflow-clip rounded-2xl transition-opacity duration-300 motion-reduce:transition-none", !code && "opacity-0")}>
                <PointHere value={link} label={`Code for ${link}`} className="w-full" />
              </div>
            </div>
            {/* The copy that flies. It is only ever seen on the way. */}
            <div ref={twin} aria-hidden className="pointer-events-none absolute inset-x-2 top-2 overflow-clip rounded-2xl bg-secondary text-secondary-foreground opacity-0 shadow-lg">
              {image ? <img src={image} alt="" className="size-full object-cover" /> : null}
            </div>
            <button
              ref={copy}
              type="button"
              onClick={take}
              className="relative mt-2 grid h-12 w-full place-items-center overflow-clip rounded-2xl bg-primary font-medium text-primary-foreground outline-offset-2 outline-ring focus-visible:outline-3 [&>span]:col-start-1 [&>span]:row-start-1 [&>span]:flex [&>span]:items-center [&>span]:gap-2 [&>span]:transition-[translate,opacity] [&>span]:duration-300 motion-reduce:[&>span]:transition-none"
            >
              <span aria-hidden={state === "done"} className={cn(state === "done" && "-translate-y-6 opacity-0")}>
                <CopyIcon size={18} /> Copy link
              </span>
              <span aria-hidden className={cn(state === "done" ? "delay-200" : "translate-y-6 opacity-0")}>
                <CheckIcon size={18} /> Copied
              </span>
            </button>
            <p role="status" className={cn("text-center text-sm text-muted-foreground", state === "failed" ? "px-3 pt-3 pb-1" : "sr-only")}>
              {state === "done" ? "Copied" : state === "failed" ? "Copying is blocked here. The address is selected, so copy it by hand." : ""}
            </p>
            <div className="mt-1 grid auto-cols-fr grid-flow-col gap-1">
              <a href={mail} onClick={() => onPass?.("email")} className={tile}>
                <EnvelopeIcon size={21} /> Email
              </a>
              {places.map((place) => (
                <a key={place.name} href={place.href(link, title)} target="_blank" rel="noreferrer" onClick={() => onPass?.(place.name)} className={tile}>
                  {place.icon} {place.name}
                </a>
              ))}
              <button type="button" aria-pressed={code} onClick={() => setCode(!code)} className={tile}>
                <QrcodeIcon size={21} /> Code
              </button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
