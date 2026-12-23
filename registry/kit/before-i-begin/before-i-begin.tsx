"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { CheckIcon, PencilIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Guess {
  /** What you would ask if you had to, such as `Who is going?` */
  ask: string;
  /** Why it matters for the work. */
  why?: string;
  /** Ways to finish the sentence, the likeliest first. */
  options: (string | { label: string; note?: string })[];
  /** It came from the person's own words, so there is nothing to check. */
  sure?: boolean;
}

export interface BeforeIBeginProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** What the assistant is about to do, in plain words, with `{name}` wherever it had to guess. */
  plan: string;
  guesses: Record<string, Guess>;
  /** What those choices mean for the work: how long it takes, what it will use. */
  outlook?: (answers: Record<string, string>) => React.ReactNode;
  onStart?: (answers: Record<string, string>) => void;
  /** Writes the button. It gets the number of guesses nobody has looked at. */
  startLabel?: (left: number) => string;
  /** Leads to a field in the middle of the sentence. Pass an empty string to leave it out. */
  otherLabel?: string;
  changeLabel?: string;
  /** What comes after the start, such as the answer itself. */
  children?: React.ReactNode | ((answers: Record<string, string>) => React.ReactNode);
}

const read = (option: Guess["options"][number]) => (typeof option === "string" ? { label: option, note: undefined } : option);

/** Says what it understood in one sentence, marks what it guessed, and starts when you say so. */
export function BeforeIBegin({
  plan,
  guesses,
  outlook,
  onStart,
  startLabel = (left) => (left ? `Start with ${left} ${left === 1 ? "guess" : "guesses"}` : "Start"),
  otherLabel = "Say it yourself",
  changeLabel = "Change",
  className,
  children,
  ...props
}: BeforeIBeginProps) {
  const id = React.useId();
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [draft, setDraft] = React.useState<{ name: string; text: string }>();
  const [started, setStarted] = React.useState(false);
  /** Where the focus goes once the menu is gone. */
  const next = React.useRef("");

  const parts = plan.split(/\{(\w+)\}/);
  const names = parts.filter((_, i) => i % 2 && guesses[parts[i]]);
  const all = Object.fromEntries(names.map((name) => [name, answers[name] ?? read(guesses[name].options[0]).label]));
  const open = names.filter((name) => !guesses[name].sure && answers[name] === undefined);
  const focus = (what: string) => document.getElementById(`${id}-${what}`)?.focus();

  /** The next guess nobody has looked at, or the button when that was the last one. */
  const after = (name: string) => {
    const left = open.filter((one) => one !== name);
    return left.find((one) => names.indexOf(one) > names.indexOf(name)) ?? left[0] ?? "start";
  };
  const answer = (name: string, text: string) => {
    next.current = after(name);
    setAnswers((now) => ({ ...now, [name]: text }));
  };
  const finish = (go: boolean) => {
    if (!draft) return;
    const text = draft.text.trim();
    if (text) answer(draft.name, text);
    setDraft(undefined);
    if (go) setTimeout(() => focus(text ? next.current : draft.name));
  };

  if (started)
    return (
      <div className={cn("motion-safe:transition-opacity motion-safe:duration-500 motion-safe:starting:opacity-0", className)} {...props}>
        <p className="text-pretty text-muted-foreground">
          {parts.map((part, i) => (i % 2 ? (all[part] ?? "") : part)).join("")}{" "}
          <button
            type="button"
            onClick={() => {
              setStarted(false);
              setTimeout(() => focus("start"));
            }}
            className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            {changeLabel}
          </button>
        </p>
        {typeof children === "function" ? children(all) : children}
      </div>
    );

  return (
    <div className={cn("group/plan @container [--guess:#ffe07a] dark:[--guess:#6a5410]", className)} {...props}>
      <p className="text-[clamp(1.375rem,1rem+2.1cqi,2rem)] leading-[1.6] font-medium tracking-tight text-pretty">
        {parts.map((part, i) => {
          const guess = guesses[part];
          if (!(i % 2) || !guess) return part;
          const writing = draft?.name === part;
          const unsure = open.includes(part);
          return (
            <span key={i} className={cn(writing && "relative")}>
              <Menu.Root>
                <Menu.Trigger
                  id={`${id}-${part}`}
                  nativeButton={false}
                  render={<span />}
                  aria-label={`${guess.ask} ${all[part]}`}
                  className={cn(
                    "-mx-[0.08em] cursor-pointer rounded-[0.22em] box-decoration-clone bg-[linear-gradient(var(--guess),var(--guess))] bg-right bg-no-repeat px-[0.08em] py-[0.06em] underline decoration-foreground/25 decoration-2 underline-offset-[0.22em] outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring data-popup-open:decoration-foreground motion-safe:transition-[background-size,filter] motion-safe:duration-500",
                    unsure ? "bg-size-[100%_100%] group-has-[[data-start]:hover]/plan:brightness-93 dark:group-has-[[data-start]:hover]/plan:brightness-130" : "bg-size-[0%_100%]",
                    writing && "invisible whitespace-nowrap",
                  )}
                >
                  {writing ? draft.text || "\u00a0" : all[part]}
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner
                    align="start"
                    sideOffset={6}
                    collisionPadding={12}
                    // Words that break over two lines: hang from where they end.
                    anchor={() => {
                      const words = document.getElementById(`${id}-${part}`);
                      return words && { contextElement: words, getBoundingClientRect: () => [...words.getClientRects()].at(-1) ?? words.getBoundingClientRect() };
                    }}
                    className="z-50"
                  >
                    <Menu.Popup
                      finalFocus={() => document.getElementById(`${id}-${next.current || part}`) ?? true}
                      className="max-h-(--available-height) w-84 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none"
                    >
                      <Menu.RadioGroup value={all[part]} onValueChange={(text: string) => answer(part, text)}>
                        <Menu.GroupLabel className="px-3 pt-2 pb-2">
                          <span className="block font-semibold">{guess.ask}</span>
                          {guess.why && <span className="block text-sm text-pretty text-muted-foreground">{guess.why}</span>}
                        </Menu.GroupLabel>
                        {guess.options.map(read).map((option) => (
                          <Menu.RadioItem
                            key={option.label}
                            value={option.label}
                            closeOnClick
                            // Picking what is already there says that the guess was right.
                            onClick={() => answer(part, option.label)}
                            className="flex min-h-11 cursor-default items-center gap-3 rounded-xl px-3 py-2 outline-none data-highlighted:bg-accent"
                          >
                            <span className="min-w-0 grow">
                              {option.label}
                              {option.note && <span className="block text-sm text-muted-foreground">{option.note}</span>}
                            </span>
                            <Menu.RadioItemIndicator keepMounted className="data-unchecked:invisible">
                              <CheckIcon aria-hidden className="size-5" />
                            </Menu.RadioItemIndicator>
                          </Menu.RadioItem>
                        ))}
                      </Menu.RadioGroup>
                      {otherLabel && (
                        <Menu.Item
                          onClick={() => {
                            next.current = "field";
                            setDraft({ name: part, text: all[part] });
                          }}
                          className="mt-1 flex min-h-11 cursor-default items-center gap-3 rounded-xl px-3 py-2 text-muted-foreground outline-none data-highlighted:bg-accent data-highlighted:text-foreground"
                        >
                          <span className="grow">{otherLabel}</span>
                          <PencilIcon aria-hidden className="size-5" />
                        </Menu.Item>
                      )}
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
              {writing && (
                <input
                  id={`${id}-field`}
                  aria-label={guess.ask}
                  autoComplete="off"
                  value={draft.text}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setDraft({ name: part, text: event.target.value })}
                  onBlur={() => finish(false)}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === "Enter") finish(true);
                    if (event.key === "Escape") {
                      setDraft(undefined);
                      setTimeout(() => focus(part));
                    }
                  }}
                  className="absolute -inset-x-[0.08em] inset-y-0 min-w-24 rounded-[0.22em] bg-transparent px-[0.08em] ring-3 ring-ring outline-none"
                />
              )}
            </span>
          );
        })}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          id={`${id}-start`}
          type="button"
          data-start
          onClick={() => {
            setStarted(true);
            onStart?.(all);
          }}
          className="h-12 rounded-full bg-primary px-6 font-medium text-primary-foreground outline-none hover:bg-primary/88 focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          {startLabel(open.length)}
        </button>
        {outlook && (
          <p role="status" className="min-w-0 basis-52 grow text-sm text-pretty text-muted-foreground">
            {outlook(all)}
          </p>
        )}
      </div>
    </div>
  );
}
