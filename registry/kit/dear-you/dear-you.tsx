"use client";

import * as React from "react";
import { ArrowRightIcon, ChevronDownIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface DearYouField {
  name: string;
  /** For screen readers and for messages: "Your name". */
  label: string;
  /** Shown in the gap. */
  hint: string;
  type?: "text" | "email" | "choice";
  options?: string[];
  autoComplete?: string;
  optional?: boolean;
}

export interface DearYouProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: string;
  /** The letter: sentences with gaps in them. */
  letter: (string | DearYouField)[];
  /** Return a promise to wait for it. Throw, and the letter stays as it was. */
  onSend?: (values: Record<string, string>) => void | Promise<void>;
  action?: string;
  /** After it is sent. */
  thanks?: string;
  /** Next to the button. */
  aside?: React.ReactNode;
}

/** Contact section written as a letter with gaps. People finish the sentence instead of filling in a form. */
export function DearYou({ title, letter, onSend, action = "Send the letter", thanks = "It is on its way. We answer within two days.", aside, className, ...props }: DearYouProps) {
  const id = React.useId();
  const fields = letter.filter((part) => typeof part !== "string");
  const empty = Object.fromEntries(fields.map((field) => [field.name, ""]));
  const [values, setValues] = React.useState<Record<string, string>>(empty);
  const [asked, setAsked] = React.useState(false);
  const [state, setState] = React.useState<"writing" | "busy" | "sent" | "failed">("writing");
  const again = React.useRef<HTMLButtonElement>(null);
  const form = React.useRef<HTMLFormElement>(null);

  const wrong = (field: DearYouField) => {
    const value = values[field.name].trim();
    if (!value) return field.optional ? "" : `${field.label} is missing.`;
    if (field.type === "email" && !/^\S+@\S+\.\S+$/.test(value)) return `${field.label} needs an @ and a dot after it.`;
    return "";
  };
  const problems = fields.map((field) => ({ field, text: wrong(field) })).filter((one) => one.text);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (state === "busy") return;
    if (problems.length) {
      form.current!.querySelector<HTMLElement>(`[name="${problems[0].field.name}"]`)!.focus();
      return;
    }
    setState("busy");
    try {
      await onSend?.(values);
      setState("sent");
      requestAnimationFrame(() => again.current?.focus({ preventScroll: true }));
    } catch {
      setState("failed");
    }
  };

  const gap = (field: DearYouField) => {
    const value = values[field.name];
    const bad = asked && Boolean(wrong(field));
    const own = {
      name: field.name,
      "aria-label": field.label,
      "aria-invalid": bad || undefined,
      "aria-describedby": bad ? `${id}wrong` : undefined,
      value,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues({ ...values, [field.name]: event.target.value }),
    };
    const words = "col-start-1 row-start-1 [font:inherit] tracking-[inherit]";
    return (
      // The gap is as wide as what is in it: a hidden copy of the words holds it open.
      <span key={field.name} className={cn("relative inline-grid max-w-full border-b-2 border-foreground/35 align-baseline transition-colors duration-200 hover:border-foreground focus-within:border-primary focus-within:bg-accent", bad && "border-destructive")}>
        <span aria-hidden className={cn(words, "invisible min-w-0 overflow-hidden whitespace-pre", field.type === "choice" && "pr-[1.1em]")}>
          {value || field.hint}
        </span>
        {field.type === "choice" ? (
          <>
            <select {...own} className={cn(words, "w-0 min-w-full cursor-pointer appearance-none truncate bg-transparent pr-[1.1em] outline-none", !value && "text-muted-foreground")}>
              <option value="" disabled>
                {field.hint}
              </option>
              {field.options?.map((option) => (
                <option key={option} className="bg-background text-base text-foreground">
                  {option}
                </option>
              ))}
            </select>
            <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-0 size-[0.8em] -translate-y-1/2" />
          </>
        ) : (
          <input {...own} type={field.type ?? "text"} autoComplete={field.autoComplete} placeholder={field.hint} className={cn(words, "w-0 min-w-full bg-transparent outline-none placeholder:text-muted-foreground placeholder:opacity-100")} />
        )}
      </span>
    );
  };

  const sent = state === "sent";
  return (
    <section aria-labelledby={`${id}title`} className={cn("relative grid w-full overflow-clip", className)} {...props}>
      <form
        ref={form}
        noValidate
        inert={sent}
        onSubmit={send}
        className={cn("col-start-1 row-start-1 origin-top transition-[translate,rotate,scale,opacity] duration-700 ease-[cubic-bezier(0.6,0,0.3,1)] motion-reduce:transition-none", sent && "-translate-y-1/2 scale-40 -rotate-6 opacity-0")}
      >
        <h2 id={`${id}title`} className="text-lg text-muted-foreground">
          {title}
        </h2>
        <p className="mt-6 text-3xl leading-[1.65] font-medium tracking-tight text-pretty md:text-[2.75rem] md:leading-[1.6]">
          {letter.map((part, i) =>
            typeof part === "string" ? (
              <React.Fragment key={i}>{i ? part.replace(/^[^\s\w]+/, "") : part}</React.Fragment>
            ) : (
              // A comma or a full stop stays on the line of its gap.
              <span key={i} className="whitespace-nowrap">
                {gap(part)}
                {String(letter[i + 1] ?? "").match(/^[^\s\w]+/)?.[0]}
              </span>
            ),
          )}
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <button type="submit" aria-disabled={state === "busy"} className="inline-flex h-13 items-center gap-2.5 rounded-full bg-primary px-7 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 aria-disabled:opacity-70">
            {state === "busy" ? "Sending" : action}
            <ArrowRightIcon size={20} />
          </button>
          <p id={`${id}wrong`} role="status" className="text-muted-foreground">
            {state === "failed" ? <span className="text-destructive">That did not go through. Your letter is still here.</span> : asked && problems.length ? <span className="text-destructive">{problems[0].text}</span> : aside}
          </p>
        </div>
      </form>
      <div inert={!sent} className={cn("col-start-1 row-start-1 grid content-center justify-items-start transition-[opacity,translate] motion-reduce:transition-none", sent ? "delay-300 duration-500" : "translate-y-8 opacity-0")}>
        <p role="status" className="max-w-[20ch] text-3xl leading-tight font-medium tracking-tight text-balance md:text-5xl">
          {sent && thanks}
        </p>
        <button
          ref={again}
          type="button"
          onClick={() => {
            setValues(empty);
            setAsked(false);
            setState("writing");
          }}
          className="mt-8 inline-flex h-12 items-center rounded-full border px-6 font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Write another
        </button>
      </div>
    </section>
  );
}
