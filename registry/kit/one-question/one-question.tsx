"use client";

import * as React from "react";
import { ArrowRightIcon, ArrowUpIcon, CheckIcon, EnterKeyIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Question {
  id: string;
  ask: string;
  /** A line under the question. */
  hint?: string;
  type?: "text" | "email" | "long" | "choice" | "many";
  options?: string[];
  placeholder?: string;
  /** People can go on without answering. */
  optional?: boolean;
  /** What to call the answer in the summary. */
  short?: string;
}

export type Answers = Record<string, string | string[]>;

export interface OneQuestionProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  questions: Question[];
  /** Runs at the end. Return a promise to hold the button until it is done. */
  onSend?: (answers: Answers) => void | Promise<unknown>;
  /** Heading of the last step, where every answer can be checked. */
  checkTitle?: string;
  sendLabel?: string;
  /** Shown once it is sent. */
  thanks?: React.ReactNode;
}

const text = (answer: Answers[string] | undefined) => [answer ?? ""].flat().filter(Boolean).join(", ");

/** One question at a time, answered from the keyboard, with a chance to look it all over before it is sent. */
export function OneQuestion({ questions, onSend, checkTitle = "Is this right?", sendLabel = "Send", thanks = "Thank you. That is everything.", className, ...props }: OneQuestionProps) {
  const id = React.useId();
  const stage = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState(0);
  const [back, setBack] = React.useState(false);
  const [answers, setAnswers] = React.useState<Answers>({});
  const [error, setError] = React.useState("");
  const [sending, setSending] = React.useState<"no" | "busy" | "done">("no");
  const [checked, setChecked] = React.useState(false);
  const moved = React.useRef(false);
  const last = at === questions.length;
  const now = questions[at];
  const answer = now && answers[now.id];

  // Focus follows the question, but the page does not steal it on arrival.
  React.useEffect(() => {
    if (!moved.current) return;
    const find = (what: string) => stage.current?.querySelector<HTMLElement>(what);
    (find("input:checked") ?? find("input, textarea") ?? find("h2, [role=status]"))?.focus({ preventScroll: true });
  }, [at, sending]);

  const go = (to: number) => {
    moved.current = true;
    setError("");
    setBack(to < at);
    if (to === questions.length) setChecked(true);
    setAt(to);
  };
  const next = async () => {
    if (last) {
      moved.current = true;
      setSending("busy");
      try {
        await onSend?.(answers);
        setSending("done");
      } catch {
        setSending("no");
        setError("That did not go through. Your answers are still here.");
      }
      return;
    }
    const given = text(answer);
    if (!given && !now.optional) return setError(now.type === "choice" || now.type === "many" ? "Pick one to go on." : "This one needs an answer.");
    if (given && now.type === "email" && !/^\S+@\S+\.\S+$/.test(given)) return setError("An email looks like name@example.com.");
    // After the summary has been seen, an edit goes straight back to it.
    go(checked ? questions.length : at + 1);
  };
  const put = (value: string | string[]) => {
    setError("");
    setAnswers((all) => ({ ...all, [now.id]: value }));
  };
  const pick = (option: string) => {
    if (now.type === "many") {
      const list = [answer ?? []].flat();
      put(list.includes(option) ? list.filter((one) => one !== option) : [...list, option]);
    } else put(option);
  };
  const press = (event: React.KeyboardEvent) => {
    if (sending !== "no" || !now?.options || event.metaKey || event.ctrlKey || event.altKey) return;
    const option = now.options[event.key.length === 1 ? event.key.toLowerCase().charCodeAt(0) - 97 : -1];
    if (!option) return;
    event.preventDefault();
    pick(option);
    stage.current?.querySelectorAll<HTMLElement>("input")[now.options.indexOf(option)]?.focus();
  };

  const field = now && {
    id: `${id}field`,
    "aria-labelledby": `${id}ask`,
    "aria-describedby": `${id}hint ${id}error`,
    "aria-invalid": Boolean(error),
    value: text(answer),
    placeholder: now.placeholder,
    className: "w-full resize-none border-b-2 border-input bg-transparent py-2 text-2xl tracking-tight outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground aria-invalid:border-destructive",
  };

  return (
    <form
      noValidate
      className={cn("flex min-h-104 w-full max-w-xl flex-col", className)}
      onKeyDown={press}
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        if (sending === "no") void next();
      }}
    >
      <div className="flex items-center gap-4">
        <div role="progressbar" aria-label="How far along you are" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={at} aria-valuetext={last ? "All questions answered" : `Question ${at + 1} of ${questions.length}`} className="flex flex-1 gap-1.5">
          {questions.map((question, i) => (
            <span key={question.id} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/12">
              <span className={cn("block h-full origin-left rounded-full bg-foreground transition-transform duration-500 ease-out motion-reduce:transition-none", i >= at && "scale-x-0")} />
            </span>
          ))}
        </div>
        <button type="button" aria-label="Previous question" disabled={at === 0 || sending !== "no"} onClick={() => go(at - 1)} className="-my-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:invisible">
          <ArrowUpIcon size={18} />
        </button>
      </div>

      <div ref={stage} className="relative -mx-2 flex flex-1 flex-col justify-center overflow-hidden px-2 py-8">
        <div key={sending === "done" ? "done" : at} className={cn("transition-[opacity,translate] duration-400 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none starting:opacity-0", back ? "starting:-translate-y-10" : "starting:translate-y-10")}>
          {sending === "done" ? (
            <p role="status" tabIndex={-1} className="text-3xl font-semibold tracking-tight text-balance outline-none">
              {thanks}
            </p>
          ) : last ? (
            <>
              <h2 tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">
                {checkTitle}
              </h2>
              <dl className="mt-6 border-t">
                {questions.map((question, i) => (
                  <div key={question.id} className="relative flex gap-6 border-b py-3 hover:bg-accent/60">
                    <dt className="w-2/5 shrink-0 text-muted-foreground">{question.short ?? question.ask}</dt>
                    <dd className="min-w-0 flex-1 font-medium break-words">{text(answers[question.id]) || <span className="font-normal text-muted-foreground">Left empty</span>}</dd>
                    <dd className="shrink-0 text-sm">
                      <button type="button" onClick={() => go(i)} className="rounded-sm underline underline-offset-4 outline-none after:absolute after:inset-0 focus-visible:ring-3 focus-visible:ring-ring/50">
                        Change<span className="sr-only"> {question.short ?? question.ask}</span>
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <>
              <h2 id={`${id}ask`} className="text-3xl font-semibold tracking-tight text-balance">
                {now.ask}
              </h2>
              <p id={`${id}hint`} className="mt-2 text-muted-foreground">
                {now.hint}
                {now.optional && <span> {now.hint ? "You can skip this one." : "Optional."}</span>}
              </p>
              <div className="mt-7">
                {now.options ? (
                  <div role={now.type === "many" ? "group" : "radiogroup"} aria-labelledby={`${id}ask`} aria-describedby={`${id}hint ${id}error`} className="grid gap-2 sm:grid-cols-2">
                    {now.options.map((option, i) => (
                      <label key={option} className="group flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 transition-colors hover:bg-accent has-checked:border-foreground has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                        <input type={now.type === "many" ? "checkbox" : "radio"} name={`${id}field`} checked={[answer ?? []].flat().includes(option)} onChange={() => pick(option)} className="sr-only" />
                        <kbd aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md border bg-background font-sans text-xs text-muted-foreground group-has-checked:border-foreground group-has-checked:bg-foreground group-has-checked:text-background">
                          {String.fromCharCode(65 + i)}
                        </kbd>
                        <span className="font-medium">{option}</span>
                        <CheckIcon size={18} className="ml-auto shrink-0 opacity-0 group-has-checked:opacity-100" />
                      </label>
                    ))}
                  </div>
                ) : now.type === "long" ? (
                  <textarea {...field} rows={3} onChange={(event) => put(event.target.value)} onKeyDown={(event) => event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && (event.preventDefault(), void next())} />
                ) : (
                  <input {...field} type={now.type === "email" ? "email" : "text"} autoComplete={now.type === "email" ? "email" : undefined} onChange={(event) => put(event.target.value)} />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {sending !== "done" && (
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-3">
          <button type="submit" disabled={sending === "busy"} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60">
            {sending === "busy" ? "Sending" : last ? sendLabel : now.optional && !text(answer) ? "Skip" : checked ? "Done" : "Next"}
            {!last && <ArrowRightIcon size={18} />}
          </button>
          <p id={`${id}error`} role="alert" className="text-sm text-destructive empty:hidden">
            {error}
          </p>
          {!error && (
            <p aria-hidden className="flex items-center gap-1.5 text-sm text-muted-foreground max-sm:hidden">
              or press <EnterKeyIcon size={16} /> Enter
            </p>
          )}
        </div>
      )}
    </form>
  );
}
