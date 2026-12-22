"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FirstStepsItem {
  id: string;
  title: string;
  text?: string;
  /** Goes with the step: a link or a button. */
  action?: React.ReactNode;
  /** How long it takes, such as "2 min". */
  time?: string;
}

export interface FirstStepsProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: string;
  steps: FirstStepsItem[];
  /** Ids of the steps that are done. */
  done?: string[];
  defaultDone?: string[];
  onDoneChange?: (done: string[]) => void;
  /** What it says when everything is done. */
  finish?: string;
  /** Runs when the person puts the finished list away. Without it there is no button for that. */
  onDismiss?: () => void;
}

/** A short list to get someone started. The next step is always the open one, and it folds itself up at the end. */
export function FirstSteps({ title, steps, done: controlled, defaultDone = [], onDoneChange, finish = "All set", onDismiss, className, ...props }: FirstStepsProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultDone);
  const done = controlled ?? inner;
  const next = steps.find((step) => !done.includes(step.id))?.id ?? null;
  // Until someone opens another step, the next one is open.
  const [picked, setPicked] = React.useState<string | null | undefined>(undefined);
  const open = picked === undefined ? next : picked;
  const [small, setSmall] = React.useState(false);
  const count = steps.filter((step) => done.includes(step.id)).length;
  const all = count === steps.length;
  const folded = small || (all && picked === undefined);

  const mark = (step: string) => {
    const list = done.includes(step) ? done.filter((one) => one !== step) : [...done, step];
    setInner(list);
    onDoneChange?.(list);
    setPicked(undefined);
    setSmall(false);
  };
  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <section aria-labelledby={`${id}title`} className={cn("w-full max-w-md overflow-clip rounded-2xl border bg-card text-card-foreground", className)} {...props}>
      <header className="flex items-center gap-4 p-4">
        <Ring share={count / steps.length} text={all ? null : `${count}/${steps.length}`} />
        <div className="min-w-0 flex-1">
          <h2 id={`${id}title`} className="font-semibold">
            {all ? finish : title}
          </h2>
          <p role="status" className="truncate text-sm text-muted-foreground">
            {all ? "Nothing left to do here" : `Next: ${steps.find((step) => step.id === next)!.title}`}
          </p>
        </div>
        {all && onDismiss && (
          <button type="button" onClick={onDismiss} className={cn("h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90", ring)}>
            Close
          </button>
        )}
        <button
          type="button"
          aria-expanded={!folded}
          aria-controls={`${id}list`}
          aria-label={folded ? "Show the steps" : "Hide the steps"}
          onClick={() => {
            setSmall(!folded);
            setPicked(folded && all ? null : undefined);
          }}
          className={cn("grid size-11 shrink-0 place-items-center rounded-full hover:bg-accent", ring)}
        >
          <ChevronDownIcon size={20} className={cn("transition-[rotate] duration-250 motion-reduce:transition-none", !folded && "rotate-180")} />
        </button>
      </header>
      <Fold open={!folded} id={`${id}list`}>
        <ol className="border-t p-2">
          {steps.map((step) => {
            const ticked = done.includes(step.id);
            const on = open === step.id;
            return (
              <li key={step.id} className={cn("rounded-xl transition-colors duration-200 motion-reduce:transition-none", on && "bg-muted")}>
                <div className="flex items-center">
                  <button type="button" role="checkbox" aria-checked={ticked} aria-label={`Done: ${step.title}`} onClick={() => mark(step.id)} className={cn("group/tick grid size-12 shrink-0 place-items-center rounded-xl", ring)}>
                    <span className={cn("relative grid size-6 place-items-center rounded-full border-2 transition-colors duration-200 motion-reduce:transition-none", ticked ? "border-primary bg-primary text-primary-foreground" : "border-foreground/50 group-hover/tick:border-foreground")}>
                      <CheckIcon size={14} className={cn("transition-[clip-path] duration-250 ease-out motion-reduce:transition-none", ticked ? "[clip-path:inset(0)]" : "[clip-path:inset(0_100%_0_0)]")} />
                    </span>
                  </button>
                  <button type="button" aria-expanded={on} aria-controls={`${id}${step.id}`} onClick={() => setPicked(on ? null : step.id)} className={cn("flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl pr-4 text-left", ring)}>
                    <span className={cn("bg-linear-to-r from-current to-current bg-size-[0_1.5px] bg-position-[0_55%] bg-no-repeat transition-[background-size,color] duration-300 ease-out motion-reduce:transition-none", ticked ? "bg-size-[100%_1.5px] text-foreground/70" : "font-medium")}>{step.title}</span>
                    {step.time && !ticked && <span className="shrink-0 text-sm text-foreground/70">{step.time}</span>}
                  </button>
                </div>
                <Fold open={on} id={`${id}${step.id}`}>
                  <div className="pr-4 pb-4 pl-12">
                    {step.text && <p className="leading-6 text-foreground/75">{step.text}</p>}
                    {step.action && <div className="mt-3">{step.action}</div>}
                  </div>
                </Fold>
              </li>
            );
          })}
        </ol>
      </Fold>
    </section>
  );
}

function Fold({ open, id, children }: { open: boolean; id: string; children: React.ReactNode }) {
  return (
    <div id={id} className={cn("grid transition-[grid-template-rows,visibility] duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]")}>
      <div className="-m-1 min-h-0 overflow-clip p-1">{children}</div>
    </div>
  );
}

/** Fills up as steps get done. When it is full, it becomes the tick. */
function Ring({ share, text }: { share: number; text: string | null }) {
  const around = 2 * Math.PI * 20;
  return (
    <span aria-hidden className="relative grid size-12 shrink-0 place-items-center text-xs font-semibold tabular-nums">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-border" />
        <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-primary transition-[stroke-dashoffset] duration-600 ease-out motion-reduce:transition-none" strokeDasharray={around} strokeDashoffset={around * (1 - share)} opacity={share ? 1 : 0} />
      </svg>
      <span className={cn("absolute size-12 rounded-full bg-primary transition-[scale] duration-400 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none", share < 1 && "scale-0")} />
      {text ?? <CheckIcon size={22} className="relative text-primary-foreground transition-[scale] delay-150 duration-300 motion-reduce:transition-none starting:scale-0" />}
    </span>
  );
}
