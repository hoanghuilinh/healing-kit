"use client";

import * as React from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { CheckIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface ThinkTwiceQuestion {
  title: string;
  /** What will be gone. One short line each. */
  goes: React.ReactNode[];
  /** What people may fear to lose, but will not. */
  stays?: React.ReactNode[];
  /** Says what the button does, such as "Delete 214 photos". Never just "OK". */
  action: string;
  /** The way back. */
  keep?: string;
  /** Said while there is still time to undo, such as "Deleting 214 photos". */
  doing?: string;
  /** Something to know it by, shown small. */
  picture?: React.ReactNode;
  /** For the big ones: has to be typed before the button works. */
  type?: string;
  /** Comes back as `going` while it is on its way out, so the page can already hide it. */
  id?: string;
}

export interface ThinkTwiceProps {
  children?: React.ReactNode;
  /** Seconds to change your mind after saying yes. 0 for none. */
  grace?: number;
  /** Of the dialog, in pixels. */
  width?: number;
}

type Asked = ThinkTwiceQuestion & { settle: (sure: boolean) => void };

const Twice = React.createContext<{ ask: (question: ThinkTwiceQuestion) => Promise<boolean>; going?: string } | null>(null);

/** `await ask({...})` is true once the time to undo has run out, and false if anything was kept. */
export function useThinkTwice() {
  const twice = React.useContext(Twice);
  if (!twice) throw new Error("useThinkTwice needs <ThinkTwice> around it");
  return twice;
}

const RING = 2 * Math.PI * 12;
const button = "h-11 rounded-full px-5 text-sm font-medium outline-none transition-[scale,background-color,opacity] focus-visible:ring-3 focus-visible:ring-ring/80 active:scale-[0.98] motion-reduce:transition-none";
const struck = "bg-[linear-gradient(currentColor,currentColor)] bg-size-[0%_1.5px] bg-position-[0_58%] bg-no-repeat transition-[background-size] duration-300 ease-out group-has-[[data-act]:hover]/ask:bg-size-[100%_1.5px] group-has-[[data-act]:focus-visible]/ask:bg-size-[100%_1.5px] motion-reduce:transition-none";

/** Wrap your app once, then ask anywhere inside with useThinkTwice. */
export function ThinkTwice({ children, grace = 6, width = 420 }: ThinkTwiceProps) {
  const [asked, setAsked] = React.useState<Asked>();
  const [open, setOpen] = React.useState(false);
  const [waiting, setWaiting] = React.useState<{ asked: Asked; from: DOMRect[]; kept?: boolean }>();
  const [typed, setTyped] = React.useState("");
  const popup = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLInputElement>(null);
  const keep = React.useRef<HTMLButtonElement>(null);
  const picture = React.useRef<HTMLSpanElement>(null);
  /** Whoever still waits for an answer. */
  const owed = React.useRef<Asked>(undefined);
  // Gone before the time was up: nothing was deleted.
  React.useEffect(() => () => owed.current?.settle(false), []);

  const going = waiting?.kept ? undefined : waiting?.asked.id;
  const twice = React.useMemo(
    () => ({
      going,
      ask: (question: ThinkTwiceQuestion) =>
        new Promise<boolean>((settle) => {
          // One at a time. What was still counting down is done now.
          owed.current?.settle(true);
          setWaiting(undefined);
          owed.current = { ...question, settle };
          setAsked(owed.current);
          setTyped("");
          setOpen(true);
        }),
    }),
    [going],
  );

  const answer = (of: Asked, sure: boolean) => {
    of.settle(sure);
    if (owed.current === of) owed.current = undefined;
  };
  const same = (text: string) => text.trim().toLocaleLowerCase();
  const locked = !!asked?.type && same(typed) !== same(asked.type);
  const agree = (event: React.FormEvent) => {
    event.preventDefault();
    if (!asked || !open) return;
    if (locked) return field.current?.focus();
    setOpen(false);
    if (grace > 0) setWaiting({ asked, from: [popup.current, picture.current].flatMap((part) => (part ? [part.getBoundingClientRect()] : [])) });
    else answer(asked, true);
  };

  return (
    <Twice.Provider value={twice}>
      {children}
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && asked) answer(asked, false);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-250 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <AlertDialog.Viewport className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto overscroll-contain p-4">
            <AlertDialog.Popup
              ref={popup}
              initialFocus={(how) => (how === "touch" ? true : (field.current ?? keep.current))}
              className={cn(
                "group/ask w-full rounded-[1.75rem] bg-popover p-6 text-popover-foreground shadow-2xl ring-1 ring-foreground/10 outline-none",
                // Once agreed, the pill at the bottom takes over its shape.
                waiting && "invisible",
                "transition-[opacity,scale,translate] duration-250 ease-out data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:translate-y-3 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none",
              )}
              style={{ maxWidth: width }}
            >
              {asked && (
                <form onSubmit={agree}>
                  <div className="flex items-start gap-4">
                    <AlertDialog.Title className="min-w-0 flex-1 text-xl leading-7 font-semibold tracking-tight text-balance break-words">{asked.title}</AlertDialog.Title>
                    {asked.picture && (
                      <span ref={picture} aria-hidden className="size-14 shrink-0 overflow-hidden rounded-xl transition-[rotate,filter] duration-300 ease-out group-has-[[data-act]:focus-visible]/ask:rotate-6 group-has-[[data-act]:focus-visible]/ask:grayscale group-has-[[data-act]:hover]/ask:rotate-6 group-has-[[data-act]:hover]/ask:grayscale motion-reduce:transition-none *:size-full *:object-cover">
                        {asked.picture}
                      </span>
                    )}
                  </div>
                  <AlertDialog.Description render={<div />} className="mt-4 space-y-4 text-sm leading-6">
                    {[
                      { name: "Gone for good", list: asked.goes, Icon: XmarkIcon, line: struck },
                      { name: "Stays", list: asked.stays ?? [], Icon: CheckIcon, line: "text-muted-foreground" },
                    ].map(
                      ({ name, list, Icon, line }) =>
                        list.length > 0 && (
                          <div key={name}>
                            <p className="font-medium">{name}</p>
                            <ul className="mt-1 space-y-1">
                              {list.map((item, i) => (
                                <li key={i} className="flex gap-2.5">
                                  <Icon size={16} className={cn("mt-1 shrink-0", Icon === XmarkIcon ? "text-destructive" : "text-muted-foreground")} />
                                  <span className="min-w-0 text-pretty">
                                    <span className={line}>{item}</span>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ),
                    )}
                  </AlertDialog.Description>
                  {asked.type && (
                    <label className="mt-5 block text-sm">
                      Type <strong className="font-semibold">{asked.type}</strong> to go on
                      <input ref={field} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="mt-2 h-11 w-full rounded-xl border border-input bg-transparent px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                    </label>
                  )}
                  <div className="mt-6 flex flex-col-reverse gap-2 min-[26rem]:flex-row min-[26rem]:justify-end">
                    <AlertDialog.Close ref={keep} type="button" className={cn(button, "border bg-transparent hover:bg-accent")}>
                      {asked.keep ?? "Keep it"}
                    </AlertDialog.Close>
                    <button data-act type="submit" aria-disabled={locked} className={cn(button, "bg-destructive text-white hover:bg-destructive/90 aria-disabled:bg-muted aria-disabled:text-muted-foreground aria-disabled:active:scale-100 dark:text-black dark:aria-disabled:text-muted-foreground")}>
                      {asked.action}
                    </button>
                  </div>
                </form>
              )}
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      {waiting && (
        <Last
          {...waiting}
          grace={grace}
          onAnswer={(sure) => {
            answer(waiting.asked, sure);
            if (!sure) setWaiting({ ...waiting, kept: true });
          }}
          onLeave={() => setWaiting((now) => (now?.asked === waiting.asked ? undefined : now))}
        />
      )}
    </Twice.Provider>
  );
}

/** What is left of the dialog: a pill with the time there still is. */
function Last({ asked, from, kept, grace, onAnswer, onLeave }: { asked: Asked; from: DOMRect[]; kept?: boolean; grace: number; onAnswer: (sure: boolean) => void; onLeave: () => void }) {
  const pill = React.useRef<HTMLDivElement>(null);
  const rest = React.useRef(grace);
  const [left, setLeft] = React.useState(grace);
  const [gone, setGone] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const shape = React.useEffectEvent(() => from);

  React.useLayoutEffect(() => {
    const [box, before] = [pill.current!, shape()];
    if (!before[0] || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = box.getBoundingClientRect();
    const [was, photo] = before;
    const [skin, thumb, words] = ["skin", "thumb", "words"].map((part) => box.querySelector(`[data-${part}]`));
    const how = { duration: 520, easing: "cubic-bezier(0.32, 0.9, 0.25, 1)" };
    const at = thumb?.getBoundingClientRect();
    const moves = [
      skin!.animate([{ inset: `${was.top - to.top}px ${to.right - was.right}px ${to.bottom - was.bottom}px ${was.left - to.left}px`, borderRadius: "28px" }, { inset: "0px", borderRadius: `${to.height / 2}px` }], how),
      words!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], how),
      at && photo && thumb!.animate([{ transformOrigin: "0 0", transform: `translate(${photo.left - at.left}px, ${photo.top - at.top}px) scale(${photo.width / at.width})`, borderRadius: "8px" }, { transformOrigin: "0 0", transform: "none" }], how),
    ];
    return () => moves.forEach((move) => move?.cancel());
  }, []);

  const counting = !kept && !gone;
  const settle = React.useEffectEvent((sure: boolean) => {
    if (!counting) return;
    onAnswer(sure);
    setGone(sure);
  });
  React.useEffect(() => {
    if (!counting || held) return;
    let last = performance.now();
    const clock = setInterval(() => {
      const now = performance.now();
      // A tab nobody looks at does not use up the time.
      if (!document.hidden) rest.current -= (now - last) / 1000;
      last = now;
      setLeft(rest.current);
      if (rest.current <= 0) settle(true);
    }, 100);
    return () => clearInterval(clock);
  }, [counting, held]);
  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]");
      if (typing || event.shiftKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      settle(false);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  const leave = React.useEffectEvent(onLeave);
  React.useEffect(() => {
    if (counting) return;
    const clock = setTimeout(() => (gone ? leave() : setGone(true)), gone ? 250 : 1600);
    return () => clearTimeout(clock);
  }, [counting, gone]);

  return (
    <div
      ref={pill}
      // Not onPointerEnter: React misses it when the backdrop goes away right under the pointer.
      onPointerOver={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={cn("fixed inset-x-4 bottom-4 z-50 mx-auto flex h-14 w-fit max-w-[calc(100%-2rem)] items-center gap-3 pr-2 pl-3 text-sm text-background transition-[opacity,translate] duration-250 ease-in motion-reduce:transition-none sm:bottom-6", gone && "translate-y-3 opacity-0")}
    >
      <span data-skin aria-hidden className="absolute inset-0 -z-10 rounded-full bg-foreground shadow-xl" />
      {asked.picture && (
        <span data-thumb aria-hidden className="size-8 shrink-0 overflow-hidden rounded-full *:size-full *:object-cover">
          {asked.picture}
        </span>
      )}
      <div data-words className={cn("flex min-w-0 items-center gap-3", !asked.picture && "pl-2")}>
        <p className="min-w-0 truncate font-medium">{kept ? "Nothing was deleted" : (asked.doing ?? asked.action)}</p>
        {kept ? (
          <CheckIcon size={18} className="mr-2 shrink-0" />
        ) : (
          <>
            <span aria-hidden className="relative grid size-7 shrink-0 place-items-center text-xs font-medium tabular-nums">
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="absolute inset-0 -rotate-90">
                <circle cx={14} cy={14} r={12} className="opacity-20" />
                <circle cx={14} cy={14} r={12} strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.max(0, left) / grace)} />
              </svg>
              {Math.max(1, Math.ceil(left))}
            </span>
            <button type="button" aria-keyshortcuts="Control+Z Meta+Z" onClick={() => settle(false)} className="h-10 shrink-0 rounded-full bg-background px-4 font-medium text-foreground outline-none hover:bg-background/85 focus-visible:ring-3 focus-visible:ring-ring">
              Undo
            </button>
          </>
        )}
      </div>
      <span role="status" className="sr-only">
        {kept ? "Nothing was deleted" : `${asked.doing ?? asked.action} in ${grace} seconds. Control Z to undo.`}
      </span>
    </div>
  );
}
