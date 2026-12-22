"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, MsgIcon, SquarePointerIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface QuickWordPlace {
  /** What it is, such as Button or Picture. */
  kind: string;
  /** What it says. */
  name: string;
  /** A CSS path that finds it again. */
  selector: string;
  box: { x: number; y: number; width: number; height: number };
}

export interface QuickWordProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Gets the words, the address of the page and the thing that was pointed at. Return a promise to show that it is on its way; if it fails, the words stay. */
  onSend: (word: { text: string; page: string; about?: QuickWordPlace }) => unknown;
  /** On the button in the corner. */
  label?: string;
  question?: string;
  placeholder?: string;
  thanks?: string;
  side?: "left" | "right";
}

const controls = "button, a[href], input, select, textarea, summary, label, [role=button], [role=link], [role=tab], [role=switch], [role=checkbox], [role=slider]";
const kinds: [string, string][] = [
  ["button, summary, [role=button]", "Button"],
  ["a[href], [role=link]", "Link"],
  ["input, select, textarea, label, [role=switch], [role=checkbox], [role=slider]", "Field"],
  ["img, picture, video, canvas, svg", "Picture"],
  ["h1, h2, h3, h4, h5, h6", "Heading"],
];
const short = (text: string) => (text.length > 42 ? `${text.slice(0, 40).trimEnd()}…` : text);

/** What somebody means when they point: the whole button and not the word inside it, the paragraph and not one bold word. */
const meant = (hit: Element): Element | null => {
  let one = hit.closest(controls) ?? hit.closest("svg");
  if (!one) for (one = hit; one.parentElement && !one.matches("img, video, canvas") && getComputedStyle(one).display.startsWith("inline"); ) one = one.parentElement;
  return one === document.body || one === document.documentElement ? null : one;
};

/** Plain words are as wide as they are, not as wide as the line they sit on. */
const boxOf = (one: Element) => {
  if (one.childElementCount || one.matches(`${controls}, img, video, canvas, svg`) || !one.textContent?.trim()) return one.getBoundingClientRect();
  const words = document.createRange();
  words.selectNodeContents(one);
  return words.getBoundingClientRect();
};

const describe = (one: Element) => {
  const kind = kinds.find(([match]) => one.matches(match))?.[1];
  const said = one.getAttribute("aria-label") || one.getAttribute("alt") || (one as HTMLInputElement).labels?.[0]?.textContent || (kind ? "" : one.querySelector("h1, h2, h3, h4, h5, h6")?.textContent) || (one as HTMLElement).innerText || one.getAttribute("placeholder") || "";
  return { kind: kind ?? (one.childElementCount ? "Part" : "Text"), name: short(said.replace(/\s+/g, " ").trim()) };
};
const pathTo = (one: Element): string => {
  if (one.id) return `#${CSS.escape(one.id)}`;
  const tag = one.tagName.toLowerCase();
  if (!one.parentElement || one === document.body) return tag;
  const same = [...one.parentElement.children].filter((other) => other.tagName === one.tagName);
  return `${pathTo(one.parentElement)} > ${tag}${same.length > 1 ? `:nth-of-type(${same.indexOf(one) + 1})` : ""}`;
};

/** A small copy of the thing itself, so there is no doubt about what is meant and no screenshot to take. */
function Look({ of: thing }: { of: Element }) {
  const frame = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const box = frame.current!;
    const [style, { width, height }] = [getComputedStyle(thing), boxOf(thing)];
    const copy = thing.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("script, style, iframe, video, audio, [data-quick-word]").forEach((one) => one.remove());
    // Nothing in the copy may answer to a name, a label or a form.
    for (const one of [copy, ...copy.querySelectorAll("*")]) for (const name of ["id", "name", "for", "autofocus", "aria-describedby", "aria-labelledby"]) one.removeAttribute(name);
    const scale = Math.min(1, (box.clientWidth - 24) / width, 88 / height);
    Object.assign(copy.style, { width: `${Math.ceil(width) + 1}px`, height: `${height}px`, margin: "0", padding: thing.childElementCount || thing.matches(controls) ? style.padding : "0", position: "relative", inset: "auto", display: style.display, transform: "none", translate: "none", animation: "none", transition: "none" });
    const sheet = document.createElement("div");
    // What it had from its parents comes along.
    Object.assign(sheet.style, { font: style.font, letterSpacing: style.letterSpacing, color: style.color, textAlign: style.textAlign, whiteSpace: style.whiteSpace, width: `${Math.ceil(width) + 1}px`, height: `${height}px`, zoom: String(scale) });
    let ground: Element | null = thing;
    while (ground && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(ground).backgroundColor)) ground = ground.parentElement;
    box.style.backgroundColor = ground ? getComputedStyle(ground).backgroundColor : "";
    sheet.append(copy);
    box.replaceChildren(sheet);
    return () => box.replaceChildren();
  }, [thing]);
  return <div ref={frame} aria-hidden inert className="grid max-h-28 w-full place-items-center overflow-hidden rounded-xl border p-3" />;
}

/** A way to say something about the page without leaving it. You can point at the thing you mean, and it goes along with your words. */
export function QuickWord({ ref, onSend, label = "Feedback", question = "What is on your mind?", placeholder = "Something odd, something missing, something good", thanks = "Thank you. A person reads every one of these.", side = "right", className, ...props }: QuickWordProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const sheet = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const [stage, setStage] = React.useState<"shut" | "writing" | "pointing">("shut");
  const [sending, setSending] = React.useState<"" | "going" | "gone" | "failed">("");
  const [text, setText] = React.useState("");
  const [thing, setThing] = React.useState<Element | null>(null);
  const [near, setNear] = React.useState<Element | null>(null);
  const [box, setBox] = React.useState<{ x: number; y: number; width: number; height: number; glide: boolean } | null>(null);
  const id = React.useId();

  const pointing = stage === "pointing";
  const marked = pointing ? near : stage === "writing" ? thing : null;
  React.useEffect(() => {
    if (pointing) sheet.current!.focus({ preventScroll: true });
  }, [pointing]);
  React.useEffect(() => {
    if (!marked) return;
    let frame = 0;
    const measure = (glide: boolean) => {
      const { x, y, width, height } = boxOf(marked);
      setBox({ x, y, width, height, glide });
    };
    // Moves along with the page, and glides from one thing to the next.
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measure(false));
    };
    frame = requestAnimationFrame(() => measure(true));
    document.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [marked]);
  React.useEffect(() => {
    if (sending !== "gone" || stage === "shut") return;
    const close = setTimeout(() => setStage("shut"), 2600);
    return () => clearTimeout(close);
  }, [sending, stage]);

  const ours = (one: Element) => Boolean(one.closest("[data-quick-word]"));
  const under = (x: number, y: number) => {
    const hit = document.elementsFromPoint(x, y).find((one) => !ours(one));
    return hit ? meant(hit) : null;
  };
  const choose = (one: Element | null) => {
    if (one) setThing(one);
    setStage("writing");
  };
  /** Everything on the page that can be meant, in the order it is read. */
  const all = () => {
    const found = new Set<Element>();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const from = node instanceof Element ? (node.matches(`${controls}, img, video, canvas`) ? node : null) : node.textContent?.trim() ? node.parentElement : null;
      const one = from && !ours(from) && from.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? meant(from) : null;
      const size = one?.getBoundingClientRect();
      if (one && size!.width > 4 && size!.height > 4) found.add(one);
    }
    return [...found];
  };
  const press = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" || (event.key === "Tab" && !event.shiftKey) ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "Tab" ? -1 : 0;
    if (step) {
      const things = all();
      const at = near ? things.indexOf(near) : -1;
      const next = things[(at + step + things.length) % things.length] ?? things[0];
      next?.scrollIntoView({ block: "nearest" });
      setNear(next ?? null);
    } else if (event.key === "Enter" || event.key === " ") choose(near);
    else if (event.key === "Escape") choose(null);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim() || sending === "going") return;
    setSending("going");
    try {
      const at = thing?.isConnected ? boxOf(thing) : null;
      await onSend({ text: text.trim(), page: location.href, about: thing && at ? { ...describe(thing), selector: pathTo(thing), box: { x: at.x + scrollX, y: at.y + scrollY, width: at.width, height: at.height } } : undefined });
      setSending("gone");
      setText("");
      setThing(null);
    } catch {
      setSending("failed");
    }
  };

  const [called, about] = [near && describe(near), thing && describe(thing)];
  const shown = marked && box ? box : null;

  return (
    <div ref={root} data-quick-word="" className={cn("fixed bottom-5 z-40", side === "right" ? "right-5" : "left-5", className)} {...props}>
      <Popover.Root
        open={stage === "writing"}
        onOpenChange={(open, details) => {
          // The page stays within reach while you write about it.
          if (!open && (details.reason === "outside-press" || details.reason === "focus-out")) return details.cancel();
          if (open && sending !== "going") setSending("");
          setStage(open ? "writing" : "shut");
        }}
      >
        <Popover.Trigger className={cn("flex h-12 items-center gap-2.5 rounded-full bg-primary px-5 font-medium text-primary-foreground shadow-lg transition-[opacity,scale] duration-200 outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-97 motion-reduce:transition-none", pointing && "scale-90 opacity-0")}>
          <MsgIcon size={20} />
          {label}
          {stage === "shut" && text.trim() && (
            <span className="-mr-1 size-2 rounded-full bg-current">
              <span className="sr-only">, not sent yet</span>
            </span>
          )}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="top" align={side === "right" ? "end" : "start"} sideOffset={12} collisionPadding={20} className="z-50 outline-none" data-quick-word="">
            <Popover.Popup
              initialFocus={(how) => (how === "touch" ? true : field.current)}
              finalFocus={() => (pointing ? false : true)}
              className="w-[min(21rem,calc(100vw-2.5rem))] origin-(--transform-origin) rounded-3xl border bg-popover p-4 text-popover-foreground shadow-2xl transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.2,0.9,0.3,1.1)] outline-none data-ending-style:scale-90 data-ending-style:opacity-0 data-ending-style:duration-150 data-ending-style:ease-in data-starting-style:scale-80 data-starting-style:opacity-0 motion-reduce:transition-none"
            >
              {sending === "gone" ? (
                <div role="status" className="flex items-start gap-3 py-2 pr-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none starting:scale-50">
                    <CheckIcon size={20} />
                  </span>
                  <Popover.Title className="self-center font-medium text-pretty">{thanks}</Popover.Title>
                </div>
              ) : (
                <form onSubmit={send}>
                  <div className="flex items-center justify-between pl-1">
                    <Popover.Title id={`${id}question`} className="font-semibold tracking-tight">
                      {question}
                    </Popover.Title>
                    <Popover.Close aria-label="Close" className="-my-1 -mr-1 grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                      <XmarkIcon size={18} />
                    </Popover.Close>
                  </div>
                  <textarea
                    ref={field}
                    aria-labelledby={`${id}question`}
                    aria-describedby={sending === "failed" ? `${id}failed` : undefined}
                    rows={3}
                    value={text}
                    placeholder={placeholder}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.form!.requestSubmit();
                    }}
                    className="mt-2.5 field-sizing-content max-h-44 min-h-24 w-full resize-none rounded-xl bg-muted px-3.5 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                  />
                  {thing && about && (
                    <div className="mt-2.5 transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none starting:scale-95 starting:opacity-0">
                      <Look of={thing} />
                      <div className="mt-1 flex items-center justify-between gap-2 pl-1 text-xs text-muted-foreground">
                        <p className="flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0">{about.kind}</span>
                          {about.name && <span className="truncate font-medium text-foreground">{about.name}</span>}
                        </p>
                        <button type="button" aria-label={`Leave out ${about.name || about.kind}`} onClick={() => setThing(null)} className="grid size-7 shrink-0 place-items-center rounded-full outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                          <XmarkIcon size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                  {sending === "failed" && (
                    <p role="alert" id={`${id}failed`} className="mt-2.5 px-1 text-sm text-destructive">
                      That did not go through. Your words are still here.
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNear(thing);
                        setStage("pointing");
                      }}
                      className="flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <SquarePointerIcon size={18} />
                      {thing ? "Point again" : "Point at it"}
                    </button>
                    <button type="submit" disabled={!text.trim() || sending === "going"} className="h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40">
                      {sending === "going" ? "Sending" : sending === "failed" ? "Try again" : "Send"}
                    </button>
                  </div>
                </form>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      {pointing && (
        <div
          ref={sheet}
          role="application"
          tabIndex={-1}
          aria-label="Pick the thing you mean. Arrow keys go from one to the next, Enter picks it, Escape goes back."
          onPointerMove={(event) => setNear(under(event.clientX, event.clientY))}
          onPointerDown={(event) => setNear(under(event.clientX, event.clientY))}
          onClick={(event) => choose(under(event.clientX, event.clientY))}
          onKeyDown={press}
          className="fixed inset-0 cursor-crosshair touch-pan-y outline-none"
        >
          <span role="status" className="sr-only">
            {called && `${called.kind} ${called.name}`}
          </span>
        </div>
      )}
      <div
        aria-hidden
        className={cn("pointer-events-none fixed inset-0 overflow-hidden transition-colors duration-200", pointing && !shown && "bg-black/30")}
      >
        {shown && (
          <div
            className={cn("absolute rounded-md outline-2 outline-offset-4 outline-primary", shown.glide && "transition-[translate,width,height] duration-200 ease-out motion-reduce:transition-none", pointing ? "shadow-[0_0_0_4px_transparent,0_0_0_200vmax_rgb(0_0_0/0.3)]" : "outline-dashed")}
            style={{ translate: `${shown.x}px ${shown.y}px`, width: shown.width, height: shown.height }}
          >
            {pointing && called && (
              <span className={cn("absolute left-0 flex max-w-72 gap-1.5 rounded-md bg-primary px-2 py-1 text-xs whitespace-nowrap text-primary-foreground", shown.y > 44 ? "-top-9" : "-bottom-9")}>
                <span className="opacity-75">{called.kind}</span>
                {called.name && <span className="truncate font-medium">{called.name}</span>}
              </span>
            )}
          </div>
        )}
      </div>
      {pointing && (
        <div className="fixed inset-x-0 bottom-5 mx-auto flex h-12 w-fit items-center gap-1 rounded-full bg-primary pr-1.5 pl-5 text-sm font-medium text-primary-foreground shadow-xl transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:translate-y-4 starting:opacity-0">
          Pick the thing you mean
          <button type="button" onClick={() => choose(null)} className="ml-3 h-9 rounded-full px-4 outline-none hover:bg-primary-foreground/15 focus-visible:ring-2 focus-visible:ring-primary-foreground">
            Never mind
          </button>
        </div>
      )}
    </div>
  );
}
