"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CopyIcon, MinusIcon, PlusIcon, PrintIcon, TimerIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

/** One word, or one for a single thing and one for more: ["onion", "onions"]. */
type Word = string | [string, string];

export interface RecipePageIngredient {
  id: string;
  name: Word;
  /** What to look for in the shop, or what to do with it first. */
  note?: string;
  /** For as many people as the recipe is written for. Left out for things like salt. */
  amount?: number;
  unit?: Word;
  /** The same for American kitchens, when it differs. */
  us?: { amount: number; unit?: Word };
  /** Only comes in one piece, like an egg. */
  whole?: boolean;
}

export interface RecipePageStep {
  title: string;
  /** Write "{oil}" to put in the right amount of the ingredient with that id. */
  text: string;
  timer?: { name: string; minutes: number };
}

export interface RecipePageProps extends Omit<React.ComponentProps<"main">, "children"> {
  name: string;
  /** One sentence under the name. */
  line: string;
  /** From the first onion to the table. */
  minutes?: number;
  /** Such as "One pan" and "No meat". */
  facts?: string[];
  /** Knows how many people eat and which step is being read, so the food can follow. */
  picture: (now: { people: number; step?: number }) => React.ReactNode;
  /** Address of a photo, for search engines. */
  photo?: string;
  /** How many people the amounts are written for. */
  people?: number;
  /** The most that fit around the pan. */
  most?: number;
  /** Starts with American measures. */
  us?: boolean;
  ingredients: RecipePageIngredient[];
  steps: RecipePageStep[];
  notes?: { title: string; text: string }[];
  back?: { label: string; href: string };
}

interface Timer {
  name: string;
  minutes: number;
  ends: number;
  over?: boolean;
}

const word = (forms: Word, many: number) => (typeof forms === "string" ? forms : forms[many > 1 ? 1 : 0]);
const PARTS = [
  [0, ""],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [1 / 2, "½"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [1, ""],
] as const;

/** Amounts as people measure them: 1⅓ onions, but 270 g and 5 eggs. */
function measure(item: RecipePageIngredient, share: number, us: boolean) {
  const { amount, unit } = (us && item.us) || item;
  if (amount === undefined) return { much: "", name: word(item.name, 1) };
  let value = amount * share;
  let text: string;
  if (item.whole || unit === "g" || unit === "ml") {
    const step = item.whole || value < 20 ? 1 : value < 100 ? 5 : 10;
    value = Math.max(1, Math.round(value / step) * step);
    text = value.toLocaleString("en");
  } else {
    const whole = Math.floor(value + 0.001);
    const [near, sign] = PARTS.reduce((best, part) => (Math.abs(part[0] - (value - whole)) < Math.abs(best[0] - (value - whole)) ? part : best));
    text = value >= 10 ? String(Math.round(value)) : `${whole + (near === 1 ? 1 : 0) || (sign ? "" : "¼")}${sign}`;
  }
  return { much: unit ? `${text}\u00a0${word(unit, value)}` : text, name: word(item.name, value) };
}

/** Lets the screen stay on, where the browser can do that. */
function useAwake(on: boolean) {
  const [awake, setAwake] = React.useState(false);
  React.useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let left = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      const got = await navigator.wakeLock.request("screen").catch(() => undefined);
      if (left) return void got?.release();
      lock = got;
      setAwake(!!got);
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      left = true;
      setAwake(false);
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [on]);
  return awake;
}

function Left({ ends }: { ends: number }) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(clock);
  }, []);
  const seconds = Math.max(0, Math.ceil((ends - now) / 1000));
  return (
    <span className="tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/80";
const round = cn("grid size-11 place-items-center rounded-full border transition-colors hover:bg-accent aria-disabled:cursor-default aria-disabled:text-muted-foreground/60 aria-disabled:hover:bg-transparent", focus);

/** A recipe that does the arithmetic, follows along in the picture, and turns into big letters once you cook. */
export function RecipePage({ name, line, minutes, facts = [], picture, photo, people = 2, most = 4, us = false, ingredients, steps, notes = [], back, className, ...props }: RecipePageProps) {
  const id = React.useId();
  const [eaters, setEaters] = React.useState(people);
  const [american, setAmerican] = React.useState(us);
  const [have, setHave] = React.useState<string[]>([]);
  const [copied, setCopied] = React.useState(false);
  const [reading, setReading] = React.useState<number>();
  const [cooking, setCooking] = React.useState(false);
  const [step, setStep] = React.useState(0);
  const [timers, setTimers] = React.useState<Timer[]>([]);
  const list = React.useRef<HTMLOListElement>(null);
  const next = React.useRef<HTMLButtonElement>(null);
  const sound = React.useRef<AudioContext>(undefined);
  const awake = useAwake(cooking);

  const share = eaters / people;
  const amounts = Object.fromEntries(ingredients.map((item) => [item.id, measure(item, share, american)]));
  const write = (text: string) =>
    text.split(/\{(\w+)\}/).map((part, i) =>
      i % 2 && amounts[part] ? (
        <strong key={i} className="font-semibold text-foreground transition-colors duration-300 motion-reduce:transition-none lg:in-data-off:text-muted-foreground">
          {`${amounts[part].much} ${amounts[part].name}`.trim()}
        </strong>
      ) : (
        part
      ),
    );
  const shopping = ingredients.filter((item) => !have.includes(item.id));

  // The picture shows the food at the step in the middle of the screen.
  React.useEffect(() => {
    const seen = new Set<number>();
    const eye = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen[entry.isIntersecting ? "add" : "delete"](Number(entry.target.getAttribute("data-step")));
        const [first] = [...seen].sort((a, b) => a - b);
        // Past the last step everything is done, above the first one it shows what you will get.
        setReading(first);
      },
      { rootMargin: "-50% 0px -49% 0px" },
    );
    for (const item of list.current!.children) eye.observe(item);
    return () => eye.disconnect();
  }, []);

  const ring = React.useEffectEvent(() => {
    const audio = sound.current;
    if (!audio) return;
    for (const [i, tone] of [784, 988, 784, 988, 1175].entries()) {
      const [voice, loud] = [audio.createOscillator(), audio.createGain()];
      const at = audio.currentTime + i * 0.28;
      voice.type = "triangle";
      voice.frequency.value = tone;
      loud.gain.setValueAtTime(0, at);
      loud.gain.linearRampToValueAtTime(0.25, at + 0.015);
      loud.gain.exponentialRampToValueAtTime(0.001, at + 0.9);
      voice.connect(loud).connect(audio.destination);
      voice.start(at);
      voice.stop(at + 1);
    }
  });
  React.useEffect(() => {
    const clocks = timers
      .filter((timer) => !timer.over)
      .map((timer) =>
        setTimeout(() => {
          ring();
          setTimers((now) => now.map((one) => (one === timer ? { ...one, over: true } : one)));
        }, timer.ends - Date.now()),
      );
    return () => clocks.forEach(clearTimeout);
  }, [timers]);
  const stop = (timer: string) => setTimers((now) => now.filter((one) => one.name !== timer));
  const start = (timer: { name: string; minutes: number }) => {
    // Browsers only let a page make a sound after someone pressed something. This is that moment.
    sound.current ??= new AudioContext();
    void sound.current.resume();
    setTimers((now) => [...now.filter((one) => one.name !== timer.name), { ...timer, ends: Date.now() + timer.minutes * 60000 }]);
  };

  const clock = (timer: RecipePageStep["timer"], big?: boolean) => {
    if (!timer) return null;
    const now = timers.find((one) => one.name === timer.name);
    return (
      <button
        type="button"
        onClick={() => (now ? stop(timer.name) : start(timer))}
        className={cn("flex w-fit items-center gap-2 rounded-full border font-medium transition-colors hover:bg-accent print:hidden", now && "border-transparent bg-primary text-primary-foreground hover:bg-primary/85", big ? "mt-10 h-14 px-6 text-lg" : "mt-4 h-11 px-4 text-sm", focus)}
      >
        <TimerIcon size={big ? 22 : 18} />
        {!now ? `Start ${timer.minutes} min` : now.over ? "Time is up" : <Left ends={now.ends} />}
        {now && <span className="sr-only">{now.over ? "Put away" : "left. Stop the timer"}</span>}
      </button>
    );
  };
  /** Timers stay in sight, wherever you are. The one of the step on screen already has its place. */
  const shown = timers.filter((timer) => !cooking || timer.over || timer.name !== steps[step].timer?.name);
  const shelf = shown.length > 0 && (
    <ul aria-label="Timers" className={cn("pointer-events-none z-50 flex flex-wrap justify-center gap-2 px-4 print:hidden", cooking ? "pb-3" : "fixed inset-x-0 bottom-4")}>
      {shown.map((timer) => (
        <li key={timer.name} className={cn("pointer-events-auto flex h-12 items-center gap-2.5 rounded-full pr-1 pl-4 text-sm font-medium shadow-lg transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0", timer.over ? "bg-destructive text-white dark:text-black" : "bg-foreground text-background")}>
          <TimerIcon size={18} />
          <span role={timer.over ? "alert" : undefined}>
            {timer.name}: {timer.over ? "time is up" : <Left ends={timer.ends} />}
          </span>
          <button type="button" aria-label={`Put away the timer for ${timer.name}`} onClick={() => stop(timer.name)} className="grid size-10 place-items-center rounded-full outline-none hover:bg-background/15 focus-visible:ring-3 focus-visible:ring-current">
            <XmarkIcon size={18} />
          </button>
        </li>
      ))}
    </ul>
  );

  const now = steps[step];
  const go = (to: number) => (to < 0 ? undefined : to < steps.length ? setStep(to) : setCooking(false));
  const heading = "text-2xl font-semibold tracking-tight";
  const facet = { name, description: line, image: photo, totalTime: minutes && `PT${minutes}M`, recipeYield: `${people} people`, recipeIngredient: ingredients.map((item) => Object.values(measure(item, 1, us)).join(" ").trim()), recipeInstructions: steps.map((one) => ({ "@type": "HowToStep", name: one.title, text: one.text.replace(/\{(\w+)\}/g, (_, key) => Object.values(measure(ingredients.find((item) => item.id === key)!, 1, us)).join(" ")) })) };
  return (
    <main className={cn("bg-background text-foreground lg:grid lg:grid-cols-2", className)} {...props}>
      {/* Search engines show a recipe as a recipe when they can read it as one. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Recipe", ...facet }).replace(/</g, "\\u003c") }} />
      <div className="relative h-[86vw] max-h-[70svh] w-full overflow-hidden lg:sticky lg:top-0 lg:h-svh lg:max-h-none print:hidden">{picture({ people: eaters, step: reading })}</div>

      <div className="mx-auto w-full max-w-xl px-5 pb-32 lg:px-10">
        <header className="flex flex-col justify-center pt-8 lg:min-h-svh lg:py-16">
          {back && (
            <a href={back.href} className={cn("-ml-2 flex h-11 w-fit items-center gap-2 rounded-full px-2 text-sm text-muted-foreground hover:text-foreground print:hidden", focus)}>
              <ArrowLeftIcon size={18} />
              {back.label}
            </a>
          )}
          <h1 className="mt-2 text-5xl leading-[1.02] font-semibold tracking-tight text-balance lg:text-6xl">{name}</h1>
          <p className="mt-5 text-lg leading-7 text-pretty text-muted-foreground">{line}</p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
            {[...(minutes ? [`${minutes} minutes`] : []), ...facts].map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 print:hidden">
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setCooking(true);
              }}
              className={cn("h-13 rounded-full bg-primary px-7 font-medium text-primary-foreground transition-[background-color,scale] hover:bg-primary/85 active:scale-[0.98] motion-reduce:transition-none", focus)}
            >
              Start cooking
            </button>
            <div role="group" aria-label="How many eat" className="flex items-center gap-3">
              <button type="button" aria-label="One less" aria-disabled={eaters <= 1} onClick={() => setEaters(Math.max(1, eaters - 1))} className={round}>
                <MinusIcon size={18} />
              </button>
              <p role="status" className="min-w-18 text-center text-sm font-medium">
                {eaters} {eaters === 1 ? "person" : "people"}
              </p>
              <button type="button" aria-label="One more" aria-disabled={eaters >= most} onClick={() => setEaters(Math.min(most, eaters + 1))} className={round}>
                <PlusIcon size={18} />
              </button>
            </div>
          </div>
        </header>

        <section aria-labelledby={`${id}need`} className="pt-14 lg:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={`${id}need`} className={heading}>
              For {eaters} {eaters === 1 ? "person" : "people"}
            </h2>
            <fieldset className="flex rounded-full bg-muted p-1 text-sm print:hidden">
              <legend className="sr-only">Measures</legend>
              {[false, true].map((one) => (
                <label key={String(one)} className="relative flex h-9 cursor-pointer items-center rounded-full px-3.5 text-foreground/70 transition-colors has-checked:bg-background has-checked:font-medium has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/80">
                  <input type="radio" name={`${id}measures`} checked={american === one} onChange={() => setAmerican(one)} className="absolute inset-0 cursor-pointer opacity-0" />
                  {one ? "US" : "Metric"}
                </label>
              ))}
            </fieldset>
          </div>
          <ul className="mt-4 divide-y border-y">
            {ingredients.map((item) => (
              <li key={item.id}>
                <label className="group/item flex min-h-12 cursor-pointer items-center gap-4 py-2">
                  <input type="checkbox" checked={have.includes(item.id)} onChange={() => setHave((all) => (all.includes(item.id) ? all.filter((one) => one !== item.id) : [...all, item.id]))} className="peer sr-only" />
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-foreground/40 text-transparent transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/80 motion-reduce:transition-none">
                    <CheckIcon size={14} />
                  </span>
                  <span className="min-w-0 flex-1 transition-colors peer-checked:text-muted-foreground peer-checked:line-through motion-reduce:transition-none">
                    <span className="font-semibold">{amounts[item.id].much}</span> {amounts[item.id].name}
                    {item.note && <span className="text-muted-foreground">, {item.note}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(shopping.map((item) => `${amounts[item.id].much} ${amounts[item.id].name}${item.note ? `, ${item.note}` : ""}`.trim()).join("\n"));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className={cn("flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:bg-accent", focus)}
            >
              {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
              {copied ? "Copied" : have.length ? "Copy what is missing" : "Copy as a shopping list"}
            </button>
            <span role="status" className="sr-only">
              {copied && "Copied"}
            </span>
            <button type="button" onClick={() => window.print()} className={cn("flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium hover:bg-accent", focus)}>
              <PrintIcon size={18} />
              Print
            </button>
          </div>
        </section>

        <section aria-labelledby={`${id}do`} className="pt-20">
          <h2 id={`${id}do`} className={heading}>
            How it is done
          </h2>
          <ol ref={list} className="mt-2">
            {steps.map((one, i) => (
              <li key={one.title} data-step={i} data-off={(reading !== undefined && reading !== i) || undefined} className="flex gap-5 py-7 transition-colors duration-300 motion-reduce:transition-none lg:min-h-[38svh] lg:data-off:text-muted-foreground">
                <span aria-hidden className="w-7 shrink-0 text-2xl leading-7 font-semibold text-muted-foreground">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg leading-7 font-semibold">{one.title}</h3>
                  <p className="mt-1.5 text-lg leading-8 text-pretty text-foreground/75 transition-colors duration-300 motion-reduce:transition-none lg:in-data-off:text-muted-foreground">{write(one.text)}</p>
                  {clock(one.timer)}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {notes.length > 0 && (
          <section aria-labelledby={`${id}know`} className="pt-14">
            <h2 id={`${id}know`} className={heading}>
              Good to know
            </h2>
            <dl className="mt-4 divide-y border-y">
              {notes.map((note) => (
                <div key={note.title} className="py-4">
                  <dt className="font-medium">{note.title}</dt>
                  <dd className="mt-1 text-pretty text-muted-foreground">{note.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      {!cooking && shelf}

      <Dialog.Root open={cooking} onOpenChange={setCooking}>
        <Dialog.Portal>
          <Dialog.Popup
            initialFocus={next}
            onKeyDown={(event) => (event.key === "ArrowRight" ? go(Math.min(steps.length - 1, step + 1)) : event.key === "ArrowLeft" && go(step - 1))}
            className="fixed inset-0 z-50 overflow-hidden bg-background text-foreground outline-none transition-[opacity,scale] duration-300 ease-out data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0 motion-reduce:transition-none lg:grid lg:grid-cols-2"
          >
            <div className="relative overflow-hidden max-lg:hidden">{picture({ people: eaters, step })}</div>
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex items-center gap-4 px-5 pt-4 lg:px-10 lg:pt-8">
                <div aria-hidden className="flex flex-1 gap-1.5">
                  {steps.map((one, i) => (
                    <span key={one.title} className={cn("h-1 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none", i <= step ? "bg-foreground" : "bg-foreground/15")} />
                  ))}
                </div>
                <Dialog.Close aria-label="Stop cooking" className={cn("grid size-11 place-items-center rounded-full hover:bg-accent", focus)}>
                  <XmarkIcon size={22} />
                </Dialog.Close>
              </div>
              {/* Reads out each new step, but not the timer as it runs. */}
              <div aria-live="polite" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8 lg:px-10">
                <div key={step} className="my-auto transition-[opacity,translate] duration-400 ease-out motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">
                  <Dialog.Title className="font-medium text-muted-foreground">
                    <span className="sr-only">
                      Step {step + 1} of {steps.length}:{" "}
                    </span>
                    {now.title}
                  </Dialog.Title>
                  <p className="mt-3 text-3xl leading-[1.35] font-medium tracking-tight text-pretty text-foreground/80 sm:text-4xl sm:leading-[1.35]">{write(now.text)}</p>
                  <div aria-live="off">{clock(now.timer, true)}</div>
                </div>
              </div>
              {shelf}
              {awake && <p className="px-5 pb-3 text-center text-sm text-muted-foreground">The screen stays on while you cook.</p>}
              {/* Big enough for an elbow. */}
              <div className="grid grid-cols-[1fr_2fr] gap-2 px-5 pb-5 lg:px-10 lg:pb-8">
                <button type="button" aria-disabled={step === 0} onClick={() => go(step - 1)} className={cn("flex h-18 items-center justify-center gap-2 rounded-3xl bg-muted font-medium hover:bg-accent aria-disabled:cursor-default aria-disabled:text-muted-foreground/60", focus)}>
                  <ArrowLeftIcon size={20} />
                  Back
                </button>
                <button ref={next} type="button" onClick={() => go(step + 1)} className={cn("flex h-18 min-w-0 items-center justify-between gap-3 rounded-3xl bg-primary px-6 font-medium text-primary-foreground hover:bg-primary/85", focus)}>
                  <span className="line-clamp-2 text-left leading-tight text-balance">{steps[step + 1]?.title ?? "Eat"}</span>
                  <ArrowRightIcon size={20} className="shrink-0" />
                </button>
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}
