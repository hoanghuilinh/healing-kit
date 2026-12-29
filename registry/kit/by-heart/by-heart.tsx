"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { ArrowLeftIcon, ArrowRightIcon, UndoIcon, VolumeUpIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StudyCard {
  id: string;
  /** What you see first. */
  front: string;
  /** What is on the other side. */
  back: string;
  /** A line below the answer, such as a way to remember it. */
  note?: string;
}

export interface ByHeartProps extends React.ComponentProps<"section"> {
  cards: StudyCard[];
  /** How many cards later a missed one comes back. */
  gap?: number;
  /** Language of the front, such as `vi`. A device with a voice for it gets a button to hear the words. */
  lang?: string;
  /** Called after every answer. */
  onAnswer?: (card: StudyCard, knew: boolean) => void;
  /** Called when the last card is known, with the ones that took more than one go. */
  onDone?: (missed: StudyCard[]) => void;
}

type Deck = {
  /** What is left, the top card first. */
  queue: string[];
  known: string[];
  /** How many times each card was missed. */
  missed: Record<string, number>;
};

/** How much you see of the edge of every card below the top one, how many of them you see, and how much smaller each is. */
const EDGE = 7;
const SHOWN = 6;
const SMALLER = 0.024;
/** How far you pull a card before it counts as an answer. */
const PULL = 84;

const fresh = (cards: StudyCard[]): Deck => ({ queue: cards.map((card) => card.id), known: [], missed: {} });

const voiceFor = (lang: string) => speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().replace("_", "-").split("-")[0] === lang.toLowerCase().split("-")[0]);
const onVoices = (tell: () => void) => {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", tell);
  return () => speechSynthesis.removeEventListener("voiceschanged", tell);
};

/** A deck to learn by heart. Cards you miss go back in a few cards down, where you can see them coming. */
export function ByHeart({ cards, gap = 3, lang, onAnswer, onDone, className, onKeyDown, ...props }: ByHeartProps) {
  const ids = cards.map((card) => card.id).join("\n");
  const [shuffled, setShuffled] = React.useState(ids);
  const [deck, setDeck] = React.useState(() => fresh(cards));
  const [past, setPast] = React.useState<Deck[]>([]);
  const [open, setOpen] = React.useState(false);
  const [pull, setPull] = React.useState(0);
  const [news, setNews] = React.useState("");
  const nodes = React.useRef(new Map<string, HTMLElement>());
  const grab = React.useRef<{ x: number; moved: boolean } | null>(null);
  const opened = React.useRef(0);
  const speaks = React.useSyncExternalStore(
    onVoices,
    () => !!lang && "speechSynthesis" in window && !!voiceFor(lang),
    () => false,
  );

  const start = (some: StudyCard[]) => {
    setDeck(fresh(some));
    setPast([]);
    setOpen(false);
    setPull(0);
    setNews("");
  };
  if (shuffled !== ids) {
    setShuffled(ids);
    start(cards);
  }

  const top = deck.queue[0];
  const total = deck.queue.length + deck.known.length;
  const missed = cards.filter((card) => deck.missed[card.id]);

  const flip = (now: number) => {
    if (!top) return;
    opened.current = now;
    setOpen(!open);
  };
  const answer = (knew: boolean, now: number) => {
    // The same button turns the card and takes the answer, so a double click must not count twice.
    if (!top || !open || now - opened.current < 250) return;
    const card = cards.find((one) => one.id === top)!;
    const rest = deck.queue.slice(1);
    const at = Math.min(gap, rest.length);
    const node = nodes.current.get(top);
    const from = node && getComputedStyle(node);
    const here = from && { translate: from.translate, rotate: from.rotate };
    flushSync(() => {
      setPast([...past, deck]);
      setDeck(knew ? { ...deck, queue: rest, known: [...deck.known, top] } : { ...deck, queue: rest.toSpliced(at, 0, top), missed: { ...deck.missed, [top]: (deck.missed[top] ?? 0) + 1 } });
      setOpen(false);
      setPull(0);
      setNews(knew ? "" : at ? `“${card.front}” comes back in ${at} ${at === 1 ? "card" : "cards"}.` : `“${card.front}” is the last one. Once more.`);
    });
    // Out to the side, and back in below the others.
    if (!knew && node && here && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const out = { translate: "-70% 12px", rotate: "-6deg", scale: "1" };
      node.animate(
        [
          { ...here, scale: "1", zIndex: 60 },
          { ...out, zIndex: 60, offset: 0.44, easing: "cubic-bezier(.45,0,.2,1)" },
          { ...out, zIndex: 40 - at, offset: 0.4401, easing: "cubic-bezier(.45,0,.2,1)" },
          { zIndex: 40 - at },
        ],
        { duration: 760, easing: "cubic-bezier(.3,.2,.3,1)" },
      );
    }
    onAnswer?.(card, knew);
    if (knew && !rest.length) onDone?.(missed);
  };
  const undo = (now: number) => {
    const before = past.at(-1);
    if (!before) return;
    setPast(past.slice(0, -1));
    setDeck(before);
    setOpen(true);
    opened.current = now;
    setNews("");
  };
  const say = (text: string) => {
    const voice = lang && voiceFor(lang);
    if (!voice) return;
    speechSynthesis.cancel();
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang, rate: 0.85 }));
  };

  const shown = cards.find((card) => card.id === top);
  const face = "absolute inset-0 flex flex-col overflow-clip rounded-xl border bg-card text-card-foreground [backface-visibility:hidden] dark:border-white/12 dark:bg-[color-mix(in_oklab,var(--card),white_9%)]";
  const button = "relative h-12 rounded-full text-base font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] motion-safe:transition-[scale,background-color]";

  return (
    <section
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.altKey) return;
        if ((event.metaKey || event.ctrlKey) && event.key === "z") undo(event.timeStamp);
        else if (open && event.key === "ArrowLeft") answer(false, event.timeStamp);
        else if (open && event.key === "ArrowRight") answer(true, event.timeStamp);
        else return;
        event.preventDefault();
      }}
      className={cn("@container grid grid-cols-[minmax(0,1fr)] overflow-clip px-8 pb-1", className)}
      {...props}
    >
      <div className="relative mx-auto mt-14 aspect-4/3 w-full max-w-90 [--pile-s:.16] [--pile-x:42%] [--pile-y:-62%] @sm:aspect-8/5 @3xl:[--pile-s:.42] @3xl:[--pile-x:93%] @3xl:[--pile-y:-29%]" style={{ marginBottom: SHOWN * EDGE }}>
        <p className="absolute bottom-full left-0 mb-3.5 font-medium">{deck.queue.length ? `${deck.queue.length} to go` : "All done"}</p>
        <p className="absolute right-[19%] bottom-full mb-3.5 font-medium whitespace-nowrap text-foreground/75 @3xl:right-auto @3xl:left-[122%] @3xl:text-foreground">{deck.known.length} known</p>
        {/* Where the known ones land. */}
        <div aria-hidden className="absolute inset-0 rounded-2xl border-6 border-dashed border-foreground/20 @3xl:border-3" style={{ translate: "var(--pile-x) var(--pile-y)", scale: "var(--pile-s)" }} />

        {!top && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center motion-safe:transition-opacity motion-safe:delay-300 motion-safe:duration-500 motion-safe:starting:opacity-0">
            <p className="text-3xl font-semibold tracking-tight text-balance">{missed.length ? "You know them all now." : "All of them, first go."}</p>
            {!!missed.length && (
              <p className="max-w-xs text-pretty text-foreground/70">
                {missed.length === 1 ? "One took a second look: " : `${missed.length} took a second look: `}
                {missed.map((card, i) => (
                  <React.Fragment key={card.id}>
                    {i > 0 && ", "}
                    <span lang={lang} className="inline-block">
                      {card.front}
                    </span>
                  </React.Fragment>
                ))}
              </p>
            )}
          </div>
        )}

        {cards.map((card) => {
          const at = deck.queue.indexOf(card.id);
          const pile = deck.known.indexOf(card.id);
          if (at < 0 && pile < 0) return null;
          const deep = Math.min(at, SHOWN);
          const isTop = at === 0;
          const again = !!deck.missed[card.id] && at > 0 && at <= SHOWN;
          return (
            <div
              key={card.id}
              ref={(node) => {
                if (node) nodes.current.set(card.id, node);
                return () => void nodes.current.delete(card.id);
              }}
              // The one on top is read below, where the answer is only told once it is turned.
              aria-hidden
              data-card={at < 0 ? "known" : at}
              onClick={isTop ? (event) => !grab.current?.moved && flip(event.timeStamp) : undefined}
              onPointerDown={isTop ? (event) => (grab.current = event.button ? null : { x: event.clientX, moved: false }) : undefined}
              onPointerMove={
                isTop && open
                  ? (event) => {
                      if (!grab.current || !event.buttons) return;
                      const by = event.clientX - grab.current.x;
                      if (!grab.current.moved && Math.abs(by) < 8) return;
                      if (!grab.current.moved) event.currentTarget.setPointerCapture(event.pointerId);
                      grab.current.moved = true;
                      setPull(by);
                    }
                  : undefined
              }
              onPointerUp={isTop ? (event) => (Math.abs(pull) > PULL ? answer(pull > 0, event.timeStamp) : setPull(0)) : undefined}
              onPointerCancel={isTop ? () => setPull(0) : undefined}
              className={cn("absolute inset-0 origin-bottom perspective-[90rem] select-none motion-safe:transition-[translate,rotate,scale] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]", isTop && "cursor-pointer touch-pan-y", isTop && open && "cursor-grab active:cursor-grabbing", pull && isTop && "transition-none!")}
              style={
                pile >= 0
                  ? // Dropped on the pile, never quite straight.
                    { translate: "var(--pile-x) calc(var(--pile-y) - (1 - var(--pile-s)) * 50%)", rotate: `${((pile * 47) % 13) - 6}deg`, scale: "var(--pile-s)", zIndex: 50 + pile }
                  : { translate: `${isTop ? pull : 0}px ${deep * EDGE}px`, rotate: `${isTop ? pull / 28 : 0}deg`, scale: 1 - deep * SMALLER, zIndex: 40 - at }
              }
            >
              {/* The tab of a card that was missed. It counts down until the card is back on top.
                  Nobody presses it, and while it is hidden it must not catch a tap meant for the button below. */}
              <span
                className={cn("pointer-events-none absolute right-[calc(100%-0.75rem)] flex h-9 items-center rounded-l-lg bg-[#eda63a] pl-2.5 text-sm font-semibold text-[#2b1d05] shadow-sm motion-safe:transition-[translate,top,opacity,width] motion-safe:duration-500", !again && "translate-x-1/2 opacity-0")}
                // Those further down are narrower, so their tab is longer. That way they all stick out as far.
                style={{ top: `${9 + Math.max(0, at - 1) * 15}%`, width: `calc(2.35rem + ${(deep * SMALLER * 50).toFixed(2)}%)` }}
              >
                {at}
              </span>
              <div className={cn("size-full transform-3d motion-safe:transition-transform motion-safe:duration-500", isTop && open && "rotate-y-180")}>
                <div className={cn(face, "items-center justify-center px-8 text-center shadow-[0_1px_2px_rgb(0_0_0/0.08),0_6px_16px_-6px_rgb(0_0_0/0.18)]")}>
                  <span lang={lang} className="text-2xl leading-snug font-semibold tracking-tight text-balance @sm:text-3xl">
                    {card.front}
                  </span>
                </div>
                {/* The back is ruled, and the words are written on the lines. */}
                <div className={cn(face, "rotate-y-180")}>
                  <span lang={lang} className="flex h-12 shrink-0 items-center border-b border-[#e0726b] px-6 text-sm font-medium text-card-foreground/70 dark:border-[#b9564f]">
                    <span className="truncate">{card.front}</span>
                  </span>
                  <span className="flex grow flex-col bg-[repeating-linear-gradient(transparent_0_calc(2rem-1px),color-mix(in_oklab,#5b94d6_38%,transparent)_calc(2rem-1px)_2rem)] px-6 leading-8">
                    <span className="text-2xl/8 font-semibold tracking-tight">{card.back}</span>
                    {card.note && <span className="text-card-foreground/75">{card.note}</span>}
                  </span>
                  {isTop && !!pull && (
                    <span className={cn("absolute bottom-3 rounded-full px-3 py-1 text-sm font-semibold", pull > 0 ? "right-3 bg-foreground text-background" : "left-3 bg-[#eda63a] text-[#2b1d05]")} style={{ opacity: Math.min(1, Math.abs(pull) / PULL) }}>
                      {pull > 0 ? "Got it" : "Not yet"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {speaks && shown && (
          <button type="button" aria-label="Hear it" onClick={() => say(shown.front)} className={cn("absolute right-2.5 bottom-2.5 z-70 grid size-11 place-items-center rounded-full text-foreground/70 outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", open && "invisible")}>
            <VolumeUpIcon className="size-5" />
          </button>
        )}
      </div>

      <p role="status" className="sr-only">
        {news} {shown && <span lang={lang}>{shown.front}</span>} {open && `${shown?.back}. ${shown?.note ?? ""}`}
      </p>

      <div className="mx-auto mt-5 w-full max-w-90">
        {top ? (
          <div className={cn("grid motion-safe:transition-[grid-template-columns,gap] motion-safe:duration-300", open ? "grid-cols-[1fr_1fr] gap-2" : "grid-cols-[0fr_1fr] gap-0")}>
            <div inert={!open} className={cn("-m-1 min-w-0 overflow-clip p-1 motion-safe:transition-opacity", !open && "opacity-0")}>
              <button type="button" onClick={(event) => answer(false, event.timeStamp)} className={cn(button, "w-full bg-foreground/10 hover:bg-foreground/15")}>
                <ArrowLeftIcon className="absolute top-1/2 left-4 hidden size-4 -translate-y-1/2 opacity-60 @sm:block" />
                Not yet
              </button>
            </div>
            <button type="button" onClick={(event) => (open ? answer(true, event.timeStamp) : flip(event.timeStamp))} className={cn(button, "bg-foreground text-background hover:bg-foreground/90")}>
              {open ? "Got it" : "Show the answer"}
              {open && <ArrowRightIcon className="absolute top-1/2 right-4 hidden size-4 -translate-y-1/2 opacity-60 @sm:block" />}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            {!!missed.length && missed.length < total && (
              <button type="button" onClick={() => start(missed)} className={cn(button, "flex-1 bg-foreground/10 px-4 hover:bg-foreground/15")}>
                Only {missed.length === 1 ? "that one" : `those ${missed.length}`}
              </button>
            )}
            <button type="button" onClick={() => start(cards)} className={cn(button, "flex-1 bg-foreground px-4 text-background hover:bg-foreground/90")}>
              Start over
            </button>
          </div>
        )}
        <button type="button" onClick={(event) => undo(event.timeStamp)} className={cn("mx-auto mt-2 flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-foreground/75 outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", !past.length && "invisible")}>
          <UndoIcon className="size-4" />
          Undo
        </button>
      </div>
    </section>
  );
}
